// Live pricing engine, Phase 1 (design §3.1, §3.2, §4, §5). Not wired to the website.
// Given usable lender sheets, lender profiles and one borrower scenario: build each lender's price per rate,
// keep the best execution per rate, and pick up to three options (lower cost, headline, lower rate).
// Every option is priced by quote.mjs calculate(), so it carries the same rate, APR and itemized fees.
import { calculate, dollars, productInfo, timestamp, validateFeeRows, validateMiTerms } from './quote.mjs';
import { validateLenderSheet, micro } from './lender-sheet.mjs';
import {
  LENDER_PAID_COMP_PCT, AMBIGUOUS_ZIP_POLICY, HIDE_LENDER_CREDIT, FICO_BAND_POLICY, DEFAULT_LOCK_DAYS,
  SUPPORTED_PURPOSES, HEADLINE_TARGET_PCT, LOWER_RATE_TARGET_PCT, LOWER_RATE_MAX_PCT,
} from './pricing-config.mjs';

export const FALLBACK_MESSAGE = 'No current pricing sheet is available. Please call Summit.';
// Pricing variants: which sheet product variant each uses and which waiver key it applies.
export const CONVENTIONAL_VARIANTS = Object.freeze([
  { variant: 'standard', productVariant: 'standard', waiver: null },
  { variant: 'ftb-ami-waiver', productVariant: 'standard', waiver: 'ftb-ami-waiver' },
  { variant: 'homeready', productVariant: 'homeready', waiver: 'homeready' },
  { variant: 'homepossible', productVariant: 'homepossible', waiver: 'homepossible' },
]);
const FHA_VARIANTS = Object.freeze([{ variant: 'fha', productVariant: 'fha', waiver: null }]);
const ELIGIBILITY = new Set(['eligible', 'unknown', 'ineligible']);

const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const int = (v, lo, hi) => Number.isInteger(v) && num(v, lo, hi);
const money = (v, lo = 0, hi = 100000000) => num(v, lo, hi) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-5;
const cents = (v) => Math.round(v * 100);
const unavailable = (reason, extra = {}) => ({ status: 'unavailable', reason, message: FALLBACK_MESSAGE, options: [], ...extra });

/** FICO used for pricing: an exact score, or the band's lower bound (FICO_BAND_POLICY). */
export function pricingFico(scenario) {
  if (int(scenario.fico, 300, 850) && scenario.ficoBand === undefined) return scenario.fico;
  const band = scenario.ficoBand;
  if (scenario.fico === undefined && Array.isArray(band) && band.length === 2 && int(band[0], 300, 850) && int(band[1], band[0], 850)) {
    if (FICO_BAND_POLICY === 'lower-bound') return band[0];
  }
  return null;
}

/** LTV in percent, rounded up to 0.01 so a value never lands in a lower band than the loan's. */
export const pricingLtv = (baseLoan, price) => Math.ceil(Math.round(baseLoan / price * 1e10) / 1e6) / 100;

function readScenario(s) {
  if (!object(s)) return { error: 'invalid-input' };
  const purpose = s.purpose ?? 'purchase';
  if (!SUPPORTED_PURPOSES.includes(purpose)) return { error: 'unsupported-purpose' };
  const product = productInfo(s.option);
  if (!product) return { error: 'invalid-input' };
  const fico = pricingFico(s);
  const lockDays = s.lockDays ?? DEFAULT_LOCK_DAYS;
  if (fico === null || typeof s.productId !== 'string' || !money(s.price, 1000) || !int(lockDays, 1, 365) ||
    !money(s.annualTax, 0, 1000000) || !money(s.annualInsurance, 0, 1000000) || !money(s.monthlyHoa, 0, 100000) ||
    (s.zipAmbiguous !== undefined && typeof s.zipAmbiguous !== 'boolean') || !Array.isArray(s.fees) ||
    (s.eligibility !== undefined && (!object(s.eligibility) || !Object.values(s.eligibility).every((v) => ELIGIBILITY.has(v)))) ||
    (s.miByVariant !== undefined && !object(s.miByVariant))) return { error: 'invalid-input' };
  try {
    validateMiTerms(s.mi, s.option, 'scenario');
    for (const [v, mi] of Object.entries(s.miByVariant ?? {})) validateMiTerms(mi, s.option, `scenario.miByVariant.${v}`);
  } catch { return { error: 'invalid-input' }; }
  const downPayment = dollars(s.price * product.downPct / 100);
  const baseLoan = dollars(s.price - downPayment);
  return { product, fico, lockDays, downPayment, baseLoan, ltv: pricingLtv(baseLoan, s.price) };
}

/** Which pricing variants are evaluated, each with the reason it is or isn't used (design §3.2). */
export function variantPlan(scenario) {
  if (scenario.option === 'FHA35') return FHA_VARIANTS.map((v) => ({ ...v, used: true, reason: 'program' }));
  return CONVENTIONAL_VARIANTS.map((v) => {
    if (v.variant === 'standard') return { ...v, used: true, reason: 'standard' };
    if (scenario.zipAmbiguous && AMBIGUOUS_ZIP_POLICY === 'variants-not-applied') return { ...v, used: false, reason: 'ambiguous-zip' };
    const status = scenario.eligibility?.[v.variant] ?? 'unknown';
    return { ...v, used: status === 'eligible', reason: status === 'eligible' ? 'eligible' : status === 'ineligible' ? 'ineligible' : 'eligibility-unknown' };
  });
}

function bandIndex(bands, value) {
  return bands.findIndex(([low, high]) => value >= low - 1e-9 && value <= high + 1e-9);
}

/**
 * Lender adjustments for one product and pricing variant, in micro-points.
 * Returns { ok, applied: [{id, points, waived, source}], totalMicro } or { ok: false, reason }.
 */
export function adjustmentsFor(sheet, product, waiver, facts) {
  const applied = [];
  let totalMicro = 0;
  for (const a of sheet.adjustments) {
    const scope = a.appliesTo ?? {};
    if (scope.productId && !scope.productId.includes(product.productId)) continue;
    if (scope.variant && !scope.variant.includes(product.variant)) continue;
    let value;
    if (a.kind === 'flat') value = a.value;
    else {
      let cell = a.values;
      for (const axis of a.axes) {
        const i = bandIndex(axis.bands, facts[axis.key]);
        if (i < 0) return { ok: false, reason: `outside-grid:${a.id}` };
        cell = cell[i];
      }
      value = cell;
    }
    // null = the lender does not offer this cell. A waiver removes a price, never an ineligibility.
    if (value === null) return { ok: false, reason: `ineligible:${a.id}` };
    const waived = !!waiver && (a.waivedWhen ?? []).includes(waiver);
    applied.push({ id: a.id, points: value, waived, source: a.source });
    if (!waived) totalMicro += micro(value);
  }
  return { ok: true, applied, totalMicro };
}

/** Lender-paid comp check (design §3.1): a lender whose cap can't pay the full comp is excluded. */
export function compAllowed(limits, baseLoan) {
  if (limits.maxLpcPct !== null && micro(LENDER_PAID_COMP_PCT) > micro(limits.maxLpcPct)) return false;
  if (limits.maxLpcDollars !== null && cents(baseLoan * LENDER_PAID_COMP_PCT / 100) > cents(limits.maxLpcDollars)) return false;
  return true;
}

// Best execution at one rate (BEST_EX_TIE_BREAK): closing cost, APR, payment, lender id, then stable order.
function betterAtRate(a, b) {
  return a.closingCostCents - b.closingCostCents || micro(a.option.aprPct) - micro(b.option.aprPct) ||
    cents(a.option.monthlyTotal) - cents(b.option.monthlyTotal) || (a.lenderId < b.lenderId ? -1 : a.lenderId > b.lenderId ? 1 : 0) ||
    a.order - b.order;
}

/** Collapses candidates to one per rate, sorted by rate ascending. */
export function bestExecutionLadder(candidates) {
  const byRate = new Map();
  for (const c of candidates) {
    const key = micro(c.option.ratePct);
    const held = byRate.get(key);
    if (!held || betterAtRate(c, held) < 0) byRate.set(key, c);
  }
  return [...byRate.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c);
}

/**
 * Picks up to three rungs from a best-ex ladder (design §5). Each rung needs `discountCostPct`, `option.ratePct`, `option.aprPct`.
 * Returns [{ role, rung }] in display order: lower-cost, headline, lower-rate; duplicates (same rate) dropped.
 */
export function selectOptions(ladder) {
  if (!ladder.length) return [];
  const cost = (r) => micro(r.discountCostPct), apr = (r) => micro(r.option.aprPct), rate = (r) => micro(r.option.ratePct);
  const closest = (rungs, target) => rungs.reduce((best, r) => {
    if (!best) return r;
    const d = Math.abs(cost(r) - target) - Math.abs(cost(best) - target);
    return (d || cost(r) - cost(best) || apr(r) - apr(best) || rate(r) - rate(best)) < 0 ? r : best;
  }, null);
  const headline = closest(ladder, micro(HEADLINE_TARGET_PCT));
  const lowerCost = ladder.filter((r) => cost(r) <= 0).reduce((best, r) => (!best || rate(r) < rate(best) ? r : best), null);
  const lowerRate = closest(ladder.filter((r) => cost(r) <= micro(LOWER_RATE_MAX_PCT)), micro(LOWER_RATE_TARGET_PCT));
  // Precedence for duplicates: headline, then lower cost, then lower rate.
  const picked = [['headline', headline], ['lower-cost', lowerCost], ['lower-rate', lowerRate]];
  const seen = new Set(), kept = new Map();
  for (const [role, rung] of picked) {
    if (!rung || seen.has(rate(rung))) continue;
    seen.add(rate(rung)); kept.set(role, rung);
  }
  return ['lower-cost', 'headline', 'lower-rate'].filter((role) => kept.has(role)).map((role) => ({ role, rung: kept.get(role) }));
}

/**
 * Prices one scenario across lenders.
 * @param {object} args
 * @param {object[]} args.sheets   published lender sheets (usableSheets()); unusable ones drop out here too
 * @param {object} args.profiles   { [lenderId]: { fees: [...] } } lender fee schedule (Summit-verified aprCharge flags)
 * @param {object} args.scenario   { option, productId, price, fico | ficoBand, annualTax, annualInsurance, monthlyHoa,
 *                                   purpose?, lockDays?, zipAmbiguous?, eligibility?, mi, miByVariant?, fees }
 * @param {Date|string} args.now
 */
export function priceScenario({ sheets, profiles = {}, scenario, now = new Date() }) {
  const clock = now instanceof Date ? now.getTime() : timestamp(now);
  if (!Number.isFinite(clock)) return unavailable('invalid-time');
  const s = readScenario(scenario);
  if (s.error) return unavailable(s.error);
  const plan = variantPlan(scenario);
  const variants = plan.map(({ variant, used, reason }) => ({ variant, used, reason }));
  const excluded = [];
  // Latest usable, valid sheet per lender; anything else drops out with a reason.
  const byLender = new Map();
  for (const sheet of Array.isArray(sheets) ? sheets : []) {
    const id = sheet?.lenderId ?? '(unknown)';
    if (!validateLenderSheet(sheet, { now: new Date(clock) }).ok) { excluded.push({ lenderId: id, reason: 'invalid-sheet' }); continue; }
    if (!(timestamp(sheet.effectiveAt) <= clock && clock < timestamp(sheet.expiresAt))) { excluded.push({ lenderId: id, reason: 'not-current' }); continue; }
    const held = byLender.get(id);
    if (!held || timestamp(sheet.effectiveAt) > timestamp(held.effectiveAt)) byLender.set(id, sheet);
    else if (timestamp(sheet.effectiveAt) === timestamp(held.effectiveAt)) byLender.set(id, null);
  }
  for (const [id, sheet] of byLender) if (sheet === null) { excluded.push({ lenderId: id, reason: 'conflicting-sheets' }); byLender.delete(id); }
  if (!byLender.size) return unavailable('no-usable-sheet', { variants, excluded });

  const facts = { fico: s.fico, ltv: s.ltv, loanAmount: s.baseLoan };
  const input = { price: scenario.price, annualTax: scenario.annualTax, annualInsurance: scenario.annualInsurance, monthlyHoa: scenario.monthlyHoa };
  const candidates = [];
  let order = 0;
  for (const lenderId of [...byLender.keys()].sort()) {
    const sheet = byLender.get(lenderId);
    if (!compAllowed(sheet.lenderLimits, s.baseLoan)) { excluded.push({ lenderId, reason: 'comp-cap' }); continue; }
    const profile = profiles[lenderId];
    if (!object(profile) || !Array.isArray(profile.fees)) { excluded.push({ lenderId, reason: 'no-lender-profile' }); continue; }
    const fees = [...profile.fees, ...scenario.fees];
    try { validateFeeRows(fees, `lender ${lenderId}`); } catch { excluded.push({ lenderId, reason: 'invalid-fees' }); continue; }
    let offered = 0;
    for (const v of plan.filter((x) => x.used)) {
      const product = sheet.products.find((p) => p.productId === scenario.productId && p.variant === v.productVariant);
      const where = { lenderId, variant: v.variant };
      if (!product) { excluded.push({ ...where, reason: 'product-not-offered' }); continue; }
      if (product.termMonths !== 360 || product.amortization !== 'fixed') { excluded.push({ ...where, reason: 'unsupported-term' }); continue; }
      if (s.baseLoan < product.loanAmount.min || s.baseLoan > product.loanAmount.max) { excluded.push({ ...where, reason: 'loan-amount' }); continue; }
      if (s.ltv > product.maxLtv) { excluded.push({ ...where, reason: 'ltv' }); continue; }
      const adj = adjustmentsFor(sheet, product, v.waiver, facts);
      if (!adj.ok) { excluded.push({ ...where, reason: adj.reason }); continue; }
      const rows = product.ladder.filter((r) => r.lockDays === s.lockDays);
      if (!rows.length) { excluded.push({ ...where, reason: `no-${s.lockDays}-day-lock` }); continue; }
      const mi = scenario.miByVariant?.[v.variant] ?? scenario.mi;
      for (const row of rows) {
        const costMicro = micro(row.price) + adj.totalMicro + micro(LENDER_PAID_COMP_PCT);
        if (!HIDE_LENDER_CREDIT) throw new Error('Showing lender credits is not modeled yet.');
        const pointsPct = Math.max(0, costMicro) / 1e6;
        const option = calculate({ product: scenario.option, ratePct: row.ratePct, pointsPct, mi, fees }, input, s.product, s.downPayment, s.baseLoan);
        if (!option) continue;
        const lenderFees = option.fees.slice(0, profile.fees.length).reduce((t, f) => t + cents(f.amount), 0);
        candidates.push({
          lenderId, variant: v.variant, productId: product.productId, order: order++, option,
          discountCostPct: costMicro / 1e6, creditHiddenPct: costMicro < 0 ? -costMicro / 1e6 : 0,
          closingCostCents: cents(option.points) + lenderFees,
          sheet: { effectiveAt: sheet.effectiveAt, expiresAt: sheet.expiresAt, rawSha256: sheet.rawSha256 },
          priceBuildUp: { sheetPrice: row.price, adjustments: adj.applied, compPct: LENDER_PAID_COMP_PCT, borrowerPoints: costMicro / 1e6 },
        });
        offered++;
      }
    }
    if (!offered && !excluded.some((x) => x.lenderId === lenderId)) excluded.push({ lenderId, reason: 'no-price' });
  }
  const ladder = bestExecutionLadder(candidates);
  const picks = selectOptions(ladder);
  if (!picks.length) return unavailable('no-matching-pricing', { variants, excluded });
  return {
    status: 'available', lockDays: s.lockDays, fico: s.fico, ltv: s.ltv,
    options: picks.map(({ role, rung }) => ({
      role, ...rung.option,
      internal: { lenderId: rung.lenderId, variant: rung.variant, productId: rung.productId, discountCostPct: rung.discountCostPct,
        creditHiddenPct: rung.creditHiddenPct, closingCostCents: rung.closingCostCents, sheet: rung.sheet, priceBuildUp: rung.priceBuildUp },
    })),
    ladder: ladder.map((r) => ({ ratePct: r.option.ratePct, aprPct: r.option.aprPct, discountCostPct: r.discountCostPct, lenderId: r.lenderId, variant: r.variant })),
    variants, excluded,
  };
}
