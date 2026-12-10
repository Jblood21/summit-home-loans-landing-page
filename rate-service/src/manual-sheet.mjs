// Manual-entry adapter: a person keys a lender sheet as a plain object (or JSON text) before parsers exist.
// Output is a normalized `summit.pricing.sheet/1`; run validateLenderSheet() on it before saving a draft.
import { SHEET_SCHEMA, UNKNOWN, normalizePrice, canonicalSha256 } from './lender-sheet.mjs';

export const MANUAL_ADAPTER = Object.freeze({ kind: 'manual', adapter: 'manual-entry', version: '1' });

const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const fail = (message) => { throw new TypeError(`Manual sheet: ${message}`); };

function utc(value, field) {
  // Accept an explicit offset (Z or ±hh:mm) and store UTC; a time without a zone is refused.
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(value)) fail(`${field} needs a date, time and time zone`);
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) fail(`${field} is not a real time`);
  return new Date(ms).toISOString();
}

function ladderRows(product, convention, at) {
  // Either rows [{ ratePct, lockDays, price }] or a table { lockDays: [30, 45], rows: [[rate, price30, price45], …] }.
  if (Array.isArray(product.ladder)) {
    return product.ladder.map((r, j) => {
      if (!object(r)) fail(`${at}.ladder[${j}] must be an object`);
      return { ratePct: r.ratePct, lockDays: r.lockDays, price: normalizePrice(r.price, convention) };
    });
  }
  const table = product.ladderTable;
  if (!object(table) || !Array.isArray(table.lockDays) || !Array.isArray(table.rows)) fail(`${at} needs ladder or ladderTable`);
  const rows = [];
  for (const [j, row] of table.rows.entries()) {
    if (!Array.isArray(row) || row.length !== table.lockDays.length + 1) fail(`${at}.ladderTable.rows[${j}] needs a rate and one price per lock`);
    table.lockDays.forEach((lockDays, k) => {
      // A blank cell means the lender does not offer that rate at that lock; skip it rather than invent one.
      if (row[k + 1] === null || row[k + 1] === '') return;
      rows.push({ ratePct: row[0], lockDays, price: normalizePrice(row[k + 1], convention) });
    });
  }
  return rows;
}

/** Converts a keyed entry into a normalized sheet. Throws TypeError on a structurally unusable entry. */
export function manualSheetFromEntry(entry) {
  if (typeof entry === 'string') {
    try { entry = JSON.parse(entry); } catch { fail('not valid JSON'); }
  }
  if (!object(entry)) fail('entry must be an object');
  const convention = entry.priceConvention ?? 'points';
  if (!Array.isArray(entry.products)) fail('products list required');
  const products = entry.products.map((p, i) => {
    if (!object(p)) fail(`products[${i}] must be an object`);
    const out = {
      productId: p.productId, lenderProgramName: p.lenderProgramName, variant: p.variant,
      termMonths: p.termMonths ?? 360, amortization: p.amortization ?? 'fixed',
      loanAmount: p.loanAmount, maxLtv: p.maxLtv, ladder: ladderRows(p, convention, `products[${i}]`),
    };
    for (const k of ['rateStep', 'maxRebatePct', 'lenderFee']) if (p[k] !== undefined) out[k] = p[k];
    return out;
  });
  const sheet = {
    schema: SHEET_SCHEMA,
    lenderId: entry.lenderId,
    states: entry.states,
    rawSha256: canonicalSha256(entry),
    intake: { channel: 'manual', enteredBy: entry.enteredBy, senderAuthenticated: null },
    parser: { ...MANUAL_ADAPTER },
    effectiveAt: utc(entry.effectiveAt, 'effectiveAt'),
    expiresAt: utc(entry.expiresAt, 'expiresAt'),
    priceConvention: 'points',
    products,
    adjustments: entry.adjustments ?? [],
    // A compensation limit left out is unknown, never "no limit".
    lenderLimits: { maxLpcPct: UNKNOWN, maxLpcDollars: UNKNOWN, maxRebatePct: null, ...(entry.lenderLimits ?? {}) },
  };
  if (entry.notes !== undefined) sheet.notes = entry.notes;
  return sheet;
}
