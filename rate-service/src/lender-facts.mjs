// Facts the rate sheets don't print: each lender's compensation limit and the conventional mortgage insurance card.
// A person records them with a source and a name. Nothing is assumed: a missing fact leaves that price out.
import { randomUUID } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export const FACTS_VERSION = 1;
export class FactsError extends Error {}

const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v, min, max) => typeof v === 'string' && v.trim().length >= min && v.length <= max && !/[\u0000-\u001F\u007F]/.test(v);
const need = (ok, message) => { if (!ok) throw new FactsError(message); };
const signed = ({ source, recordedBy }) => {
  need(text(source, 3, 200), 'Say where this comes from (document, email date or person).');
  need(text(recordedBy, 2, 80), 'Enter your name.');
  return { source: source.trim(), recordedBy: recordedBy.trim() };
};

export const emptyFacts = () => ({ version: FACTS_VERSION, lenders: {}, miCard: null });

export function loadFacts(file) {
  if (!existsSync(resolve(file))) return emptyFacts();
  const facts = JSON.parse(readFileSync(resolve(file), 'utf8'));
  need(facts?.version === FACTS_VERSION && object(facts.lenders) && (facts.miCard === null || Array.isArray(facts.miCard?.rows)), 'Invalid lender facts file.');
  return facts;
}

export function saveFacts(file, facts) {
  const at = resolve(file), temp = join(dirname(at), `.write-${randomUUID()}`);
  mkdirSync(dirname(at), { recursive: true, mode: 0o700 });
  writeFileSync(temp, JSON.stringify(facts, null, 2), { encoding: 'utf8', mode: 0o600, flag: 'wx' });
  renameSync(temp, at);
  chmodSync(at, 0o600);
}

/** Records a lender's compensation limit. `null` means the lender confirmed there is no limit of that kind. */
export function recordCompLimit(facts, lenderId, entry, now = new Date()) {
  need(typeof lenderId === 'string' && /^[a-z0-9][a-z0-9-]{1,63}$/.test(lenderId), 'Choose a lender.');
  need(object(entry), 'Enter the compensation limit.');
  const { maxLpcPct, maxLpcDollars } = entry;
  need(maxLpcPct === null || num(maxLpcPct, 0.001, 10), 'Enter the percent limit from 0.001 to 10, or mark it as no limit.');
  need(maxLpcDollars === null || num(maxLpcDollars, 1, 1000000), 'Enter the dollar limit, or mark it as no limit.');
  const next = structuredClone(facts);
  next.lenders[lenderId] = { compLimits: { maxLpcPct, maxLpcDollars }, ...signed(entry), at: now.toISOString() };
  return next;
}

const band = (cell, lo, hi, what) => {
  const m = /^(\d{1,3}(?:\.\d{1,2})?)\s?[-–]\s?(\d{1,3}(?:\.\d{1,2})?)$/.exec(cell);
  need(m && num(Number(m[1]), lo, hi) && num(Number(m[2]), Number(m[1]), hi), `${what} "${cell}" should look like ${what === 'Score range' ? '740-759' : '90.01-95'}.`);
  return [Number(m[1]), Number(m[2])];
};
const overlap = (a, b) => a[0] <= b[1] && b[0] <= a[1];

/**
 * Reads a pasted mortgage insurance card. First line: "LTV" then score ranges. Each next line: a loan-to-value range, then
 * the annual percent for each score range. Commas or tabs between cells. A blank cell stays unknown.
 */
export function parseMiCard(pasted) {
  need(typeof pasted === 'string' && pasted.length <= 10000, 'Paste the mortgage insurance table.');
  const lines = pasted.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(/[\t,]/).map((c) => c.trim()));
  need(lines.length >= 2 && lines[0].length >= 2, 'The table needs a heading line and at least one row.');
  const scores = lines[0].slice(1).map((c) => band(c, 300, 850, 'Score range'));
  need(scores.every((s) => s.every(Number.isInteger)), 'Score ranges use whole numbers.');
  const rows = [];
  for (const line of lines.slice(1)) {
    need(line.length === scores.length + 1, `The ${line[0]} row has ${line.length - 1} values; the heading has ${scores.length}.`);
    const ltv = band(line[0], 80.01, 97, 'Loan-to-value range');
    line.slice(1).forEach((cell, i) => {
      if (cell === '') return;
      const annualPct = /^\d(?:\.\d{1,4})?%?$/.test(cell) ? parseFloat(cell) : NaN;
      need(num(annualPct, 0.01, 5), `"${cell}" is not an annual percent from 0.01 to 5.`);
      rows.push({ fico: scores[i], ltv, annualPct });
    });
  }
  need(rows.length > 0, 'The table has no rates.');
  need(!rows.some((a, i) => rows.some((b, j) => j > i && overlap(a.fico, b.fico) && overlap(a.ltv, b.ltv))), 'Two cells cover the same score and loan-to-value.');
  return rows;
}

/** Records the card for the programs it covers: 'standard', 'homeready' and 'homepossible' can have different cards. */
export function recordMiCard(facts, entry, now = new Date()) {
  need(object(entry), 'Paste the mortgage insurance table.');
  const variants = entry.variants;
  need(Array.isArray(variants) && variants.length > 0 && variants.every((v) => ['standard', 'homeready', 'homepossible'].includes(v)), 'Choose which programs the card covers.');
  const rows = parseMiCard(entry.table).map((r) => ({ ...r, variants: [...new Set(variants)] }));
  const kept = (facts.miCard?.rows ?? []).map((r) => ({ ...r, variants: r.variants.filter((v) => !variants.includes(v)) })).filter((r) => r.variants.length);
  const next = structuredClone(facts);
  next.miCard = { rows: [...kept, ...rows], ...signed(entry), at: now.toISOString() };
  return next;
}

/** The `profiles` and `miCard` arguments for priceScenario(). */
export const pricingFacts = (facts) => ({ profiles: structuredClone(facts.lenders), miCard: facts.miCard });
