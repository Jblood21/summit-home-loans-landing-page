// Normalized lender rate sheet `summit.pricing.sheet/1` and its publish checks (design §2.3–§2.5).
// One sheet = one lender at one effective time. Prices are points to the borrower before compensation:
// positive = borrower cost, negative = lender credit, % of base loan. `null` in a grid = ineligible, never 0.
import { createHash } from 'node:crypto';
import { timestamp } from './quote.mjs';

export const SHEET_SCHEMA = 'summit.pricing.sheet/1';
export const PRICE_CONVENTIONS = Object.freeze(['points', 'price-100', 'rebate']);
export const PRODUCT_VARIANTS = Object.freeze(['standard', 'homeready', 'homepossible', 'fha', 'va', 'usda']);
export const WAIVER_KEYS = Object.freeze(['ftb-ami-waiver', 'homeready', 'homepossible']);
const PARSER_KINDS = new Set(['xlsx', 'pdf', 'csv', 'assisted', 'manual']);
export const US_STATES = Object.freeze(('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK ' +
  'OR PA RI SC SD TN TX UT VT VA WA WV WI WY').split(' '));
/** A compensation limit nobody has confirmed yet. It is not the same as null (no limit): a lender with an unknown limit isn't priced. */
export const UNKNOWN = 'unknown';
const AMORTIZATIONS = new Set(['fixed', 'arm']);
// Grid axes: value range each must cover and the band resolution used to detect gaps/overlaps.
const AXES = Object.freeze({
  fico: { step: 1, decimals: 0 },
  ltv: { step: 0.01, decimals: 2 },
  loanAmount: { step: 0.01, decimals: 2 },
  noteAmount: { step: 0.01, decimals: 2 }, // base loan plus financed upfront premium (FHA)
});
const TOP_KEYS = new Set(['schema', 'lenderId', 'states', 'rawSha256', 'intake', 'parser', 'effectiveAt', 'expiresAt',
  'priceConvention', 'products', 'adjustments', 'lenderLimits', 'notes']);
const HOUR = 3600_000;

// Hard limits (design §2.5).
export const SHEET_LIMITS = Object.freeze({
  minLadderRows: 6, defaultRateStep: 0.125, ladderPriceMin: -6, ladderPriceMax: 6,
  adjustmentMin: -5, adjustmentMax: 5, ficoMin: 300, ficoMax: 850,
  effectiveLeadMs: HOUR, maxLifetimeMs: 24 * HOUR,
});
// Soft warning thresholds (design §2.5).
export const SOFT_LIMITS = Object.freeze({ parMovePct: 0.375, adjustmentCellMovePts: 0.5 });

const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const int = (v, lo, hi) => Number.isInteger(v) && num(v, lo, hi);
const money = (v, lo = 0, hi = 100000000) => num(v, lo, hi) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-5;
const str = (v, limit) => typeof v === 'string' && v.trim().length > 0 && v === v.trim() && v.length <= limit && !/[\u0000-\u001F\u007F]/.test(v);
const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const nullOr = (v, test) => v === null || test(v);
const lenderIdOk = (v) => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{1,63}$/.test(v);
const productIdOk = (v) => typeof v === 'string' && /^[A-Z0-9][A-Z0-9-]{1,39}$/.test(v);
const adjIdOk = (v) => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(v);
/** Integer millionths of a point: exact comparisons without float noise. */
export const micro = (points) => Math.round(points * 1e6) + 0; // + 0 turns -0 into 0
const fromMicro = (m) => m / 1e6 + 0;
const atStep = (value, step) => Math.abs(value / step - Math.round(value / step)) < 1e-7;

/** Converts one printed price to points to the borrower (positive = cost, negative = credit). */
export function normalizePrice(value, convention) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError('price must be a finite number');
  if (convention === 'points') return fromMicro(micro(value));
  if (convention === 'price-100') return fromMicro(micro(100 - value)); // 101.250 = 1.25 credit
  if (convention === 'rebate') return fromMicro(micro(-value)); // 1.250 = 1.25 credit, -0.500 = 0.5 cost
  throw new TypeError(`unknown price convention: ${convention}`);
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (object(value)) return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
}
/** SHA-256 of the canonical JSON (sorted keys). */
export const canonicalSha256 = (value) => createHash('sha256').update(canonical(value)).digest('hex');
/** Immutable id of a normalized sheet: the hash of its content. */
export const sheetId = (sheet) => `${sheet.lenderId}:${canonicalSha256(sheet).slice(0, 32)}`;

/** Par rate = lowest rate whose price is ≤ 0 points, per product and lock; null if none. */
function parRates(sheet) {
  const out = new Map();
  for (const p of sheet.products ?? []) {
    const byLock = new Map();
    for (const row of p.ladder ?? []) {
      if (row.price <= 0 && (!byLock.has(row.lockDays) || row.ratePct < byLock.get(row.lockDays))) byLock.set(row.lockDays, row.ratePct);
    }
    for (const [lock, rate] of byLock) out.set(`${p.productId}@${p.variant}@${lock}`, rate);
  }
  return out;
}

function checkBands(axis, bands, cover, where, errors) {
  const spec = AXES[axis];
  if (!Array.isArray(bands) || bands.length < 1 || bands.length > 60) { errors.push(`${where}: bands must be a list of 1–60 [low, high] pairs`); return; }
  for (const b of bands) {
    if (!Array.isArray(b) || b.length !== 2 || !num(b[0], -1e9, 1e9) || !num(b[1], b[0], 1e9) ||
      !atStep(b[0], spec.step) || !atStep(b[1], spec.step)) { errors.push(`${where}: each band is [low, high] with low ≤ high at ${spec.step} resolution`); return; }
  }
  const sorted = [...bands].sort((a, b) => a[0] - b[0]);
  const round = (v) => Number(v.toFixed(spec.decimals));
  for (let i = 1; i < sorted.length; i++) {
    const expected = round(sorted[i - 1][1] + spec.step);
    if (sorted[i][0] < expected) errors.push(`${where}: bands overlap at ${sorted[i][0]}`);
    else if (sorted[i][0] > expected) errors.push(`${where}: gap between ${sorted[i - 1][1]} and ${sorted[i][0]}`);
  }
  if (cover && (sorted[0][0] > cover[0] || sorted.at(-1)[1] < cover[1])) errors.push(`${where}: bands must cover ${cover[0]}–${cover[1]}`);
}

function checkGridValues(values, depth, dims, where, errors) {
  if (depth === dims.length) {
    if (!nullOr(values, (v) => num(v, SHEET_LIMITS.adjustmentMin, SHEET_LIMITS.adjustmentMax)))
      errors.push(`${where}: each value is points within ${SHEET_LIMITS.adjustmentMin}…${SHEET_LIMITS.adjustmentMax} or null (ineligible)`);
    return;
  }
  if (!Array.isArray(values) || values.length !== dims[depth]) { errors.push(`${where}: values must match the axis band counts`); return; }
  for (const v of values) checkGridValues(v, depth + 1, dims, where, errors);
}

/**
 * Splits one lock's rows into the rates worth quoting and the ones to drop. A drop is a higher rate that pays no more
 * credit than a lower one (both prices below 0). The same reversal on the cost side is a reading error, not a drop.
 */
export function splitLadder(rows) {
  const kept = [], dropped = [], errors = [];
  for (const row of [...rows].sort((a, b) => a.ratePct - b.ratePct)) {
    const last = kept.at(-1);
    if (last && micro(row.ratePct) === micro(last.ratePct)) errors.push(`rate ${row.ratePct} listed twice`);
    else if (!last || micro(row.price) < micro(last.price)) kept.push(row);
    else if (micro(row.price) < 0 && micro(last.price) < 0) dropped.push(row);
    else errors.push(`price must fall as rate rises (${last.ratePct}% → ${row.ratePct}%)`);
  }
  return { kept, dropped, errors };
}

function checkProducts(sheet, errors, warnings) {
  if (!Array.isArray(sheet.products) || sheet.products.length < 1 || sheet.products.length > 100) { errors.push('products: 1–100 products required'); return; }
  const seen = new Set();
  for (const [i, p] of sheet.products.entries()) {
    const at = `products[${i}]`;
    if (!object(p)) { errors.push(`${at}: must be an object`); continue; }
    if (!productIdOk(p.productId)) errors.push(`${at}.productId: Summit product code (A-Z, 0-9, dash)`);
    if (!str(p.lenderProgramName, 200)) errors.push(`${at}.lenderProgramName`);
    if (!PRODUCT_VARIANTS.includes(p.variant)) errors.push(`${at}.variant`);
    const key = `${p.productId}@${p.variant}`;
    if (seen.has(key)) errors.push(`${at}: duplicate product ${key}`);
    seen.add(key);
    if (!int(p.termMonths, 60, 480)) errors.push(`${at}.termMonths`);
    if (!AMORTIZATIONS.has(p.amortization)) errors.push(`${at}.amortization`);
    if (!object(p.loanAmount) || !money(p.loanAmount.min, 0) || !money(p.loanAmount.max, Math.max(1, p.loanAmount.min ?? 0))) errors.push(`${at}.loanAmount: { min, max } in dollars`);
    if (!num(p.maxLtv, 1, 100)) errors.push(`${at}.maxLtv`);
    if (p.maxRebatePct !== undefined && !num(p.maxRebatePct, 0, 10)) errors.push(`${at}.maxRebatePct: points, 0–10`);
    if (p.lenderFee !== undefined && !money(p.lenderFee, 0, 100000)) errors.push(`${at}.lenderFee: dollars printed on the sheet`);
    const step = p.rateStep ?? SHEET_LIMITS.defaultRateStep;
    if (!num(step, 0.001, 1)) errors.push(`${at}.rateStep`);
    if (!Array.isArray(p.ladder) || p.ladder.length < 1 || p.ladder.length > 2000) { errors.push(`${at}.ladder: rows required`); continue; }
    const locks = new Map();
    let rowsOk = true;
    for (const [j, r] of p.ladder.entries()) {
      if (!object(r) || !num(r.ratePct, 0.001, 30) || !int(r.lockDays, 1, 365) || !num(r.price, -1e6, 1e6)) {
        errors.push(`${at}.ladder[${j}]: { ratePct, lockDays, price } numbers`); rowsOk = false; continue;
      }
      if (!num(r.price, SHEET_LIMITS.ladderPriceMin, SHEET_LIMITS.ladderPriceMax)) errors.push(`${at}.ladder[${j}]: price ${r.price} outside ${SHEET_LIMITS.ladderPriceMin}…${SHEET_LIMITS.ladderPriceMax} points`);
      if (num(step, 0.001, 1) && !atStep(r.ratePct, step)) errors.push(`${at}.ladder[${j}]: rate ${r.ratePct} is not a multiple of ${step}`);
      if (!locks.has(r.lockDays)) locks.set(r.lockDays, []);
      locks.get(r.lockDays).push(r);
    }
    if (!rowsOk) continue;
    const reversed = new Set();
    for (const [lock, rows] of locks) {
      const { kept, dropped, errors: bad } = splitLadder(rows);
      for (const message of bad) errors.push(`${at} ${lock}-day lock: ${message}`);
      if (kept.length < SHEET_LIMITS.minLadderRows) errors.push(`${at} ${lock}-day lock: at least ${SHEET_LIMITS.minLadderRows} rates required, found ${kept.length}`);
      for (const r of dropped) reversed.add(r.ratePct);
    }
    if (reversed.size) {
      const rates = [...reversed].sort((a, b) => a - b).map((r) => `${r}%`).join(', ');
      warnings.push({ id: `credit-reversal:${key}:${rates}`, code: 'credit-reversal', message: `${p.lenderProgramName}: ${rates} pays no more credit than a lower rate, so it isn't quoted.` });
    }
    const lockList = [...locks.keys()].sort((a, b) => a - b);
    for (let s = 0; s < lockList.length; s++) {
      for (let l = s + 1; l < lockList.length; l++) {
        for (const short of locks.get(lockList[s])) {
          const long = locks.get(lockList[l]).find((r) => micro(r.ratePct) === micro(short.ratePct));
          if (long && micro(long.price) < micro(short.price))
            errors.push(`${at}: ${lockList[l]}-day lock is cheaper than ${lockList[s]}-day at ${short.ratePct}%`);
        }
      }
    }
  }
}

function checkAdjustments(sheet, errors) {
  if (!Array.isArray(sheet.adjustments) || sheet.adjustments.length > 500) { errors.push('adjustments: list of up to 500'); return; }
  const products = Array.isArray(sheet.products) ? sheet.products.filter(object) : [];
  const ids = new Set();
  for (const [i, a] of sheet.adjustments.entries()) {
    const at = `adjustments[${i}]`;
    if (!object(a)) { errors.push(`${at}: must be an object`); continue; }
    if (!adjIdOk(a.id) || ids.has(a.id)) errors.push(`${at}.id: unique lower-case id`);
    ids.add(a.id);
    const applies = a.appliesTo ?? {};
    if (!object(applies)) { errors.push(`${at}.appliesTo`); continue; }
    for (const key of Object.keys(applies)) if (key !== 'productId' && key !== 'variant') errors.push(`${at}.appliesTo.${key}: unknown key`);
    if (applies.productId !== undefined && (!Array.isArray(applies.productId) || !applies.productId.length ||
      !applies.productId.every((id) => products.some((p) => p.productId === id)))) errors.push(`${at}.appliesTo.productId: products on this sheet`);
    if (applies.variant !== undefined && (!Array.isArray(applies.variant) || !applies.variant.length ||
      !applies.variant.every((v) => PRODUCT_VARIANTS.includes(v)))) errors.push(`${at}.appliesTo.variant`);
    const targets = products.filter((p) => (!applies.productId || applies.productId.includes(p.productId)) && (!applies.variant || applies.variant.includes(p.variant)));
    if (!targets.length) errors.push(`${at}: applies to no product on this sheet`);
    if (a.waivedWhen !== undefined && (!Array.isArray(a.waivedWhen) || !a.waivedWhen.every((w) => WAIVER_KEYS.includes(w)))) errors.push(`${at}.waivedWhen: ${WAIVER_KEYS.join(', ')}`);
    if (!object(a.source) || !str(a.source.table, 200) || (a.source.page !== undefined && !int(a.source.page, 1, 10000))) errors.push(`${at}.source: { table, page? } naming where it is printed`);
    if (a.kind === 'flat') {
      if (!nullOr(a.value, (v) => num(v, SHEET_LIMITS.adjustmentMin, SHEET_LIMITS.adjustmentMax))) errors.push(`${at}.value: points within ${SHEET_LIMITS.adjustmentMin}…${SHEET_LIMITS.adjustmentMax} or null`);
    } else if (a.kind === 'grid') {
      if (!Array.isArray(a.axes) || a.axes.length < 1 || a.axes.length > 3) { errors.push(`${at}.axes: 1–3 axes`); continue; }
      const keys = new Set();
      for (const [k, axis] of a.axes.entries()) {
        if (!object(axis) || !Object.hasOwn(AXES, axis.key) || keys.has(axis.key)) { errors.push(`${at}.axes[${k}].key: one of ${Object.keys(AXES).join(', ')}, once`); continue; }
        keys.add(axis.key);
        let cover = null;
        if (axis.key === 'fico') cover = [SHEET_LIMITS.ficoMin, SHEET_LIMITS.ficoMax];
        else if (targets.length && axis.key === 'ltv') cover = [0, Math.max(...targets.map((p) => p.maxLtv))];
        else if (targets.length) cover = [Math.min(...targets.map((p) => p.loanAmount?.min ?? 0)), Math.max(...targets.map((p) => p.loanAmount?.max ?? 0))];
        checkBands(axis.key, axis.bands, cover, `${at}.axes[${k}] (${axis.key})`, errors);
      }
      if (keys.size === a.axes.length) checkGridValues(a.values, 0, a.axes.map((x) => x.bands?.length ?? 0), `${at}.values`, errors);
    } else {
      errors.push(`${at}.kind: grid or flat (rule adjustments are not supported yet)`);
    }
  }
}

function softWarnings(sheet, previous) {
  const warnings = [];
  if (!previous) return warnings;
  const add = (code, detail, message) => warnings.push({ id: `${code}:${detail}`, code, message });
  const before = parRates(previous), after = parRates(sheet);
  for (const [key, rate] of after) {
    if (before.has(key) && Math.abs(rate - before.get(key)) > SOFT_LIMITS.parMovePct + 1e-9)
      add('par-move', key, `Par rate for ${key} moved from ${before.get(key)}% to ${rate}% (more than ${SOFT_LIMITS.parMovePct}%).`);
  }
  for (const p of previous.products ?? []) {
    if (!sheet.products.some((x) => x.productId === p.productId && x.variant === p.variant))
      add('missing-product', `${p.productId}@${p.variant}`, `Product ${p.productId} (${p.variant}) was on the previous sheet and is missing.`);
  }
  const prevAdj = new Map((previous.adjustments ?? []).map((a) => [a.id, a]));
  const nextAdj = new Map(sheet.adjustments.map((a) => [a.id, a]));
  for (const id of new Set([...prevAdj.keys(), ...nextAdj.keys()])) {
    const a = prevAdj.get(id), b = nextAdj.get(id);
    if (!a || !b) { add('structure-change', id, `Adjustment ${id} was ${a ? 'removed' : 'added'}; check the adapter.`); continue; }
    const shape = (x) => canonical({ kind: x.kind, axes: x.axes ?? null, appliesTo: x.appliesTo ?? null });
    if (shape(a) !== shape(b)) { add('structure-change', id, `Adjustment ${id} changed rows, columns or scope; check the adapter.`); continue; }
    const cellsA = [a.kind === 'flat' ? a.value : a.values].flat(4), cellsB = [b.kind === 'flat' ? b.value : b.values].flat(4);
    if (cellsA.some((v, k) => (v === null) !== (cellsB[k] === null) || (v !== null && Math.abs(v - cellsB[k]) > SOFT_LIMITS.adjustmentCellMovePts + 1e-9)))
      add('adjustment-move', id, `Adjustment ${id} has a cell that changed eligibility or moved more than ${SOFT_LIMITS.adjustmentCellMovePts} points.`);
  }
  return warnings;
}

/**
 * Validates a normalized sheet. Hard errors block a draft; warnings block publish until acknowledged.
 * @returns {{ ok: boolean, errors: string[], warnings: {id: string, code: string, message: string}[] }}
 */
export function validateLenderSheet(sheet, { now = new Date(), previous = null } = {}) {
  const errors = [], found = [];
  if (!object(sheet)) return { ok: false, errors: ['sheet must be an object'], warnings: [] };
  for (const key of Object.keys(sheet)) if (!TOP_KEYS.has(key)) errors.push(`${key}: unknown field`);
  if (sheet.schema !== SHEET_SCHEMA) errors.push(`schema must be ${SHEET_SCHEMA}`);
  if (!lenderIdOk(sheet.lenderId)) errors.push('lenderId: lower-case id from the lender profile');
  if (!Array.isArray(sheet.states) || !sheet.states.length || new Set(sheet.states).size !== sheet.states.length || !sheet.states.every((s) => US_STATES.includes(s)))
    errors.push('states: list of the states this sheet prices (UT, ID, …)');
  if (typeof sheet.rawSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sheet.rawSha256)) errors.push('rawSha256: SHA-256 of the raw file or manual entry');
  const parser = sheet.parser;
  if (!object(parser) || !PARSER_KINDS.has(parser.kind) || !str(parser.adapter, 80) || !str(parser.version, 40)) errors.push('parser: { kind, adapter, version }');
  const intake = sheet.intake;
  if (!object(intake) || !['email', 'lender-site', 'manual'].includes(intake.channel)) errors.push('intake.channel: email, lender-site or manual');
  else if (intake.channel === 'lender-site' && (!str(intake.sourceUrl, 500) || !/^https:\/\//.test(intake.sourceUrl))) errors.push('intake.sourceUrl: https address the sheet was downloaded from');
  else if (intake.channel === 'email' && intake.senderAuthenticated !== true) errors.push('intake.senderAuthenticated: an emailed sheet needs a recorded sender authentication pass');
  else if (intake.channel === 'manual' && !str(intake.enteredBy, 120)) errors.push('intake.enteredBy: who keyed the sheet');
  if (object(parser) && object(intake) && (parser.kind === 'manual') !== (intake.channel === 'manual')) errors.push('parser.kind and intake.channel disagree');
  const clock = now instanceof Date ? now.getTime() : timestamp(now);
  const effective = timestamp(sheet.effectiveAt), expires = timestamp(sheet.expiresAt);
  if (!Number.isFinite(effective)) errors.push('effectiveAt: explicit UTC time (…Z)');
  if (!Number.isFinite(expires)) errors.push('expiresAt: explicit UTC time (…Z)');
  if (Number.isFinite(effective) && Number.isFinite(expires)) {
    if (expires <= effective) errors.push('expiresAt must follow effectiveAt');
    else if (expires - effective > SHEET_LIMITS.maxLifetimeMs) errors.push('expiresAt must be within 24 hours of effectiveAt');
  }
  if (!Number.isFinite(clock)) errors.push('now: invalid time');
  else if (Number.isFinite(effective) && effective > clock + SHEET_LIMITS.effectiveLeadMs) errors.push('effectiveAt is more than 1 hour in the future');
  if (sheet.priceConvention !== 'points') errors.push('priceConvention must be points after normalization');
  checkProducts(sheet, errors, found);
  checkAdjustments(sheet, errors);
  const limits = sheet.lenderLimits;
  if (!object(limits) || !nullOr(limits.maxLpcPct, (v) => v === UNKNOWN || num(v, 0, 10)) || !nullOr(limits.maxLpcDollars, (v) => v === UNKNOWN || money(v, 0, 10000000)) ||
    !nullOr(limits.maxRebatePct, (v) => num(v, 0, 10))) errors.push('lenderLimits: { maxLpcPct, maxLpcDollars, maxRebatePct } numbers, null (no limit) or "unknown" for the compensation limits');
  if (sheet.notes !== undefined && (!Array.isArray(sheet.notes) || sheet.notes.length > 50 || !sheet.notes.every((n) => str(n, 500)))) errors.push('notes: up to 50 short strings');
  if (previous !== null && (!object(previous) || previous.lenderId !== sheet.lenderId)) errors.push('previous sheet belongs to a different lender');
  const warnings = errors.length ? [] : [...found, ...softWarnings(sheet, previous)];
  return { ok: errors.length === 0, errors, warnings };
}
