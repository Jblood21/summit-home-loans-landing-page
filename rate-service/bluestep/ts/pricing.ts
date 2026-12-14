// @ts-nocheck
// Ported from summit-website/rate-service/src by bluestep/port.mjs. Do not edit here.
import { calculate, dollars, productInfo, TERM_MONTHS, timestamp, validateFeeRows, validateMiTerms } from './quote';
import { US_STATES, UNKNOWN, splitLadder, validateLenderSheet, micro } from './lender-sheet';
import { FEE_TABLES } from './fee-tables';
import { fhaLimit, fhaMip } from './reference-tables';
import {
LENDER_PAID_COMP_PCT, AMBIGUOUS_ZIP_POLICY, HIDE_LENDER_CREDIT, FICO_BAND_POLICY, DEFAULT_LOCK_DAYS,
SUPPORTED_PURPOSES, SUPPORTED_OCCUPANCIES, SUPPORTED_UNITS, SUPPORTED_PROPERTY_TYPES, STANDARD_97_FIRST_TIME_LTV, NO_MI_LTV, MI_END_LTV,
HEADLINE_TARGET_PCT, LOWER_RATE_TARGET_PCT, LOWER_RATE_MAX_PCT,
} from './pricing-config';
export const FALLBACK_MESSAGE = 'No current pricing sheet is available. Please call Summit.';
export const CALL_MESSAGE = 'We can’t price this loan online. Call 801-855-8535 and we’ll go over your options.';
export const INPUT_MESSAGE = 'Check the loan details and try again, or call Summit.';
const messageFor = (reason) => (reason === 'no-usable-sheet' || reason === 'invalid-time' ? FALLBACK_MESSAGE : reason === 'invalid-input' ? INPUT_MESSAGE : CALL_MESSAGE);
const PURPOSES = ['purchase', 'refinance', 'cash-out'], OCCUPANCIES = ['primary', 'second-home', 'investment'];
const PROPERTY_TYPES = ['single-family', 'townhome', 'condo', 'manufactured', '2-4-unit', 'other'];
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
const optionalMoney = (v, hi) => v === undefined || v === null || money(v, 0, hi);
const cents = (v) => Math.round(v * 100);
const unavailable = (reason, extra = {}) => ({ status: 'unavailable', reason, message: messageFor(reason), options: [], ...extra });
export function pricingFico(scenario) {
if (int(scenario.fico, 300, 850) && scenario.ficoBand === undefined) return scenario.fico;
const band = scenario.ficoBand;
if (scenario.fico === undefined && Array.isArray(band) && band.length === 2 && int(band[0], 300, 850) && int(band[1], band[0], 850)) {
if (FICO_BAND_POLICY === 'lower-bound') return band[0];
}
return null;
}
export const pricingLtv = (baseLoan, price) => Math.ceil(Math.round(baseLoan / price * 1e10) / 1e6) / 100;
function readScenario(s) {
if (!object(s)) return { error: 'invalid-input' };
if (!PURPOSES.includes(s.purpose) || !OCCUPANCIES.includes(s.occupancy) || !int(s.units, 1, 4) || !PROPERTY_TYPES.includes(s.propertyType) || !US_STATES.includes(s.state))
return { error: 'invalid-input' };
if (!SUPPORTED_PURPOSES.includes(s.purpose) || !SUPPORTED_OCCUPANCIES.includes(s.occupancy) || !SUPPORTED_UNITS.includes(s.units) ||
!SUPPORTED_PROPERTY_TYPES.includes(s.propertyType)) return { error: 'unsupported-scenario' };
const product = productInfo(s.option);
if (!product) return { error: 'invalid-input' };
const fico = pricingFico(s);
const lockDays = s.lockDays ?? DEFAULT_LOCK_DAYS;
if (fico === null || typeof s.productId !== 'string' || !money(s.price, 1000) || !int(lockDays, 1, 365) ||
!optionalMoney(s.annualTax, 1000000) || !optionalMoney(s.annualInsurance, 1000000) || !optionalMoney(s.monthlyHoa, 100000) ||
(s.zipAmbiguous !== undefined && typeof s.zipAmbiguous !== 'boolean') || (s.firstTimeBuyer !== undefined && typeof s.firstTimeBuyer !== 'boolean') ||
(s.countyFips !== undefined && !/^\d{5}$/.test(s.countyFips)) ||
(s.eligibility !== undefined && (!object(s.eligibility) || !Object.values(s.eligibility).every((v) => ELIGIBILITY.has(v)))) ||
(s.miByVariant !== undefined && !object(s.miByVariant))) return { error: 'invalid-input' };
try {
if (s.mi !== undefined) validateMiTerms(s.mi, s.option, 'scenario');
for (const [v, mi] of Object.entries(s.miByVariant ?? {})) validateMiTerms(mi, s.option, `scenario.miByVariant.${v}`);
} catch { return { error: 'invalid-input' }; }
const least = Math.ceil(Math.round(s.price * product.downPct * 1e4) / 1e4) / 100;
const downPayment = s.downPayment ?? least;
if (!money(downPayment, 0, s.price - 0.01)) return { error: 'invalid-input' };
if (downPayment < least) return { error: 'down-payment-too-low' };
const baseLoan = dollars(s.price - downPayment), ltv = pricingLtv(baseLoan, s.price);
const downPct = Math.round((100 - ltv) * 100) / 100;
return { product: { label: `${s.option === 'FHA35' ? 'FHA' : 'Conventional'} · ${downPct}% down`, downPct }, fico, lockDays, downPayment, baseLoan, ltv };
}
export function variantPlan(scenario) {
if (scenario.option === 'FHA35') return FHA_VARIANTS.map((v) => ({ ...v, used: true, reason: 'program' }));
return CONVENTIONAL_VARIANTS.map((v) => {
if (v.variant === 'standard') return { ...v, used: true, reason: 'standard' };
if (scenario.zipAmbiguous && AMBIGUOUS_ZIP_POLICY === 'variants-not-applied') return { ...v, used: false, reason: 'ambiguous-zip' };
const status = scenario.eligibility?.[v.variant] ?? 'unknown';
if (v.variant === 'ftb-ami-waiver' && status === 'eligible' && scenario.firstTimeBuyer !== true) return { ...v, used: false, reason: 'not-first-time-buyer' };
return { ...v, used: status === 'eligible', reason: status === 'eligible' ? 'eligible' : status === 'ineligible' ? 'ineligible' : 'eligibility-unknown' };
});
}
function bandIndex(bands, value) {
return bands.findIndex(([low, high]) => value >= low - 1e-9 && value <= high + 1e-9);
}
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
if (value === null) return { ok: false, reason: `ineligible:${a.id}` };
const waived = !!waiver && (a.waivedWhen ?? []).includes(waiver);
applied.push({ id: a.id, points: value, waived, source: a.source });
if (!waived) totalMicro += micro(value);
}
return { ok: true, applied, totalMicro };
}
export const compUnknown = (limits) => limits.maxLpcPct === UNKNOWN || limits.maxLpcDollars === UNKNOWN;
export function compAllowed(limits, baseLoan) {
if (compUnknown(limits)) return false;
if (limits.maxLpcPct !== null && micro(LENDER_PAID_COMP_PCT) > micro(limits.maxLpcPct)) return false;
if (limits.maxLpcDollars !== null && cents(baseLoan * LENDER_PAID_COMP_PCT / 100) > cents(limits.maxLpcDollars)) return false;
return true;
}
function betterAtRate(a, b) {
return a.closingCostCents - b.closingCostCents || micro(a.option.aprPct) - micro(b.option.aprPct) ||
cents(a.option.monthlyKnownTotal) - cents(b.option.monthlyKnownTotal) || (a.lenderId < b.lenderId ? -1 : a.lenderId > b.lenderId ? 1 : 0) ||
a.order - b.order;
}
export function bestExecutionLadder(candidates) {
const byRate = new Map();
for (const c of candidates) {
const key = micro(c.option.ratePct);
const held = byRate.get(key);
if (!held || betterAtRate(c, held) < 0) byRate.set(key, c);
}
return [...byRate.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c);
}
export function selectOptions(ladder) {
if (!ladder.length) return [];
const cost = (r) => micro(r.discountCostPct), apr = (r) => micro(r.option.aprPct), rate = (r) => micro(r.option.ratePct);
const closest = (rungs, target) => rungs.reduce((best, r) => {
if (!best) return r;
const d = Math.abs(cost(r) - target) - Math.abs(cost(best) - target);
return (d || cost(r) - cost(best) || apr(r) - apr(best) || rate(r) - rate(best)) < 0 ? r : best;
}, null);
const affordable = ladder.filter((r) => cost(r) <= micro(LOWER_RATE_MAX_PCT));
const headline = closest(affordable, micro(HEADLINE_TARGET_PCT));
const lowerCost = ladder.filter((r) => cost(r) <= 0).reduce((best, r) => (!best || rate(r) < rate(best) ? r : best), null);
const lowerRate = closest(affordable, micro(LOWER_RATE_TARGET_PCT));
const picked = [['headline', headline], ['lower-cost', lowerCost], ['lower-rate', lowerRate]];
const seen = new Set(), kept = new Map();
for (const [role, rung] of picked) {
if (!rung || seen.has(rate(rung))) continue;
seen.add(rate(rung)); kept.set(role, rung);
}
return ['lower-rate', 'headline', 'lower-cost'].filter((role) => kept.has(role)).map((role) => ({ role, rung: kept.get(role) }));
}
export function miCardRate(card, { fico, ltv, variant }) {
const rows = (card?.rows ?? []).filter((r) => (r.variants ?? ['standard']).includes(variant));
const hits = rows.filter((r) => fico >= r.fico[0] && fico <= r.fico[1] && ltv >= r.ltv[0] - 1e-9 && ltv <= r.ltv[1] + 1e-9);
return hits.length === 1 ? hits[0].annualPct : null;
}
export function miMonths(baseLoan, price, ratePct) {
const r = ratePct / 1200, payment = dollars(baseLoan * r / -Math.expm1(-TERM_MONTHS * Math.log1p(r)));
let balance = baseLoan, n = 0;
while (balance > price * MI_END_LTV / 100 + 1e-9 && n < TERM_MONTHS) { balance = dollars(balance + dollars(balance * r) - payment); n++; }
return n;
}
const NO_MI = Object.freeze({ annualPct: 0, months: 0, basis: 'original-base', upfrontPct: 0, financeUpfront: false });
function missingFacts(excluded) {
const out = new Set();
for (const { lenderId, reason } of excluded) {
if (reason === 'comp-limit-unknown') out.add(`${lenderId}: compensation limit`);
if (reason === 'no-lender-fee') out.add(`${lenderId}: lender fee`);
if (reason === 'mortgage-insurance-unknown') out.add('Conventional mortgage insurance rate card');
}
return [...out].sort();
}
export function priceScenario({ sheets, profiles = {}, scenario, now = new Date(), feeTables = FEE_TABLES, miCard = null }) {
const clock = now instanceof Date ? now.getTime() : timestamp(now);
if (!Number.isFinite(clock)) return unavailable('invalid-time');
const s = readScenario(scenario);
if (s.error) return unavailable(s.error);
if (!Object.hasOwn(feeTables, scenario.state)) return unavailable('no-fee-table');
const plan = variantPlan(scenario);
const variants = plan.map(({ variant, used, reason }) => ({ variant, used, reason }));
const excluded = [];
const byLender = new Map();
for (const sheet of Array.isArray(sheets) ? sheets : []) {
const id = sheet?.lenderId ?? '(unknown)';
if (!validateLenderSheet(sheet, { now: new Date(clock) }).ok) { excluded.push({ lenderId: id, reason: 'invalid-sheet' }); continue; }
if (!sheet.states.includes(scenario.state)) { excluded.push({ lenderId: id, reason: 'other-state' }); continue; }
if (!(timestamp(sheet.effectiveAt) <= clock && clock < timestamp(sheet.expiresAt))) { excluded.push({ lenderId: id, reason: 'not-current' }); continue; }
const held = byLender.get(id);
if (!held || timestamp(sheet.effectiveAt) > timestamp(held.effectiveAt)) byLender.set(id, sheet);
else if (timestamp(sheet.effectiveAt) === timestamp(held.effectiveAt)) byLender.set(id, null);
}
for (const [id, sheet] of byLender) if (sheet === null) { excluded.push({ lenderId: id, reason: 'conflicting-sheets' }); byLender.delete(id); }
if (!byLender.size) return unavailable('no-usable-sheet', { variants, excluded });
const fha = scenario.option === 'FHA35';
if (fha) {
const limit = fhaLimit(new Date(clock), scenario.zipAmbiguous ? undefined : scenario.countyFips);
if (limit === null) return unavailable('no-limit-table', { variants, excluded });
if (s.baseLoan > limit) return unavailable('loan-amount', { variants, excluded });
}
const fhaMi = fha ? scenario.mi ?? fhaMip({ baseLoan: s.baseLoan, ltv: s.ltv }) : null;
const noteAmount = fhaMi?.financeUpfront ? dollars(s.baseLoan + Math.floor(dollars(s.baseLoan * fhaMi.upfrontPct / 100))) : s.baseLoan;
const stateFees = feeTables[scenario.state]({ noteAmount, baseLoan: s.baseLoan, price: scenario.price });
const facts = { fico: s.fico, ltv: s.ltv, loanAmount: s.baseLoan, noteAmount };
const input = { price: scenario.price, annualTax: scenario.annualTax ?? null, annualInsurance: scenario.annualInsurance ?? null, monthlyHoa: scenario.monthlyHoa ?? null };
const candidates = [];
let order = 0;
for (const lenderId of [...byLender.keys()].sort()) {
const sheet = byLender.get(lenderId);
const profile = object(profiles[lenderId]) ? profiles[lenderId] : {};
const limits = { ...sheet.lenderLimits, ...(profile.compLimits ?? {}) };
if (compUnknown(limits)) { excluded.push({ lenderId, reason: 'comp-limit-unknown' }); continue; }
if (!compAllowed(limits, s.baseLoan)) { excluded.push({ lenderId, reason: 'comp-cap' }); continue; }
let offered = 0;
for (const v of plan.filter((x) => x.used)) {
const product = sheet.products.find((p) => p.productId === scenario.productId && p.variant === v.productVariant);
const where = { lenderId, variant: v.variant };
if (!product) { excluded.push({ ...where, reason: 'product-not-offered' }); continue; }
if (product.termMonths !== 360 || product.amortization !== 'fixed') { excluded.push({ ...where, reason: 'unsupported-term' }); continue; }
if (s.baseLoan < product.loanAmount.min || s.baseLoan > product.loanAmount.max) { excluded.push({ ...where, reason: 'loan-amount' }); continue; }
if (s.ltv > product.maxLtv) { excluded.push({ ...where, reason: 'ltv' }); continue; }
if (!fha && v.productVariant === 'standard' && s.ltv > STANDARD_97_FIRST_TIME_LTV && scenario.firstTimeBuyer !== true) { excluded.push({ ...where, reason: 'first-time-buyer-required' }); continue; }
const lenderFees = Array.isArray(profile.fees) ? profile.fees
: product.lenderFee !== undefined ? [{ label: 'Underwriting', category: 'lender', amount: product.lenderFee, aprCharge: true }] : null;
if (!lenderFees) { excluded.push({ ...where, reason: 'no-lender-fee' }); continue; }
const fees = [...lenderFees, ...stateFees];
try { validateFeeRows(fees, `lender ${lenderId}`); } catch { excluded.push({ ...where, reason: 'invalid-fees' }); continue; }
const adj = adjustmentsFor(sheet, product, v.waiver, facts);
if (!adj.ok) { excluded.push({ ...where, reason: adj.reason }); continue; }
const rows = splitLadder(product.ladder.filter((r) => r.lockDays === s.lockDays)).kept;
if (!rows.length) { excluded.push({ ...where, reason: `no-${s.lockDays}-day-lock` }); continue; }
const givenMi = fha ? fhaMi : s.ltv <= NO_MI_LTV ? NO_MI : scenario.miByVariant?.[v.variant] ?? scenario.mi ?? null;
const cardPct = givenMi ? null : miCardRate(miCard, { fico: s.fico, ltv: s.ltv, variant: v.productVariant });
if (!givenMi && cardPct === null) { excluded.push({ ...where, reason: 'mortgage-insurance-unknown' }); continue; }
const maxRebate = product.maxRebatePct ?? sheet.lenderLimits.maxRebatePct;
for (const row of rows) {
const mi = givenMi ?? { annualPct: cardPct, months: miMonths(s.baseLoan, scenario.price, row.ratePct), basis: 'original-base', upfrontPct: 0, financeUpfront: false };
const lenderMicro = micro(row.price) + adj.totalMicro;
const capped = maxRebate !== null && lenderMicro < -micro(maxRebate);
const costMicro = (capped ? -micro(maxRebate) : lenderMicro) + micro(LENDER_PAID_COMP_PCT);
if (!HIDE_LENDER_CREDIT) throw new Error('Showing lender credits is not modeled yet.');
const pointsPct = Math.max(0, costMicro) / 1e6;
const option = calculate({ product: scenario.option, ratePct: row.ratePct, pointsPct, mi, fees }, input, s.product, s.downPayment, s.baseLoan);
if (!option) continue;
const lenderFeeCents = option.fees.slice(0, lenderFees.length).reduce((t, f) => t + cents(f.amount), 0);
candidates.push({
lenderId, variant: v.variant, productId: product.productId, order: order++, option,
discountCostPct: costMicro / 1e6, creditHiddenPct: costMicro < 0 ? -costMicro / 1e6 : 0,
closingCostCents: cents(option.points) + lenderFeeCents, pointsPct,
sheet: { effectiveAt: sheet.effectiveAt, expiresAt: sheet.expiresAt, rawSha256: sheet.rawSha256 },
priceBuildUp: { sheetPrice: row.price, adjustments: adj.applied, ...(capped ? { maxRebatePct: maxRebate } : {}), compPct: LENDER_PAID_COMP_PCT, borrowerPoints: costMicro / 1e6 },
});
offered++;
}
}
if (!offered && !excluded.some((x) => x.lenderId === lenderId)) excluded.push({ lenderId, reason: 'no-price' });
}
const ladder = bestExecutionLadder(candidates);
const picks = selectOptions(ladder);
const missing = missingFacts(excluded);
if (!picks.length) return unavailable('no-matching-pricing', { variants, excluded, missing });
return {
status: 'available', lockDays: s.lockDays, fico: s.fico, ltv: s.ltv,
ratesAsOf: new Date(Math.min(...picks.map(({ rung }) => timestamp(rung.sheet.effectiveAt)))).toISOString(),
options: picks.map(({ role, rung }) => ({
role, ...rung.option, pointsPct: rung.pointsPct,
internal: { lenderId: rung.lenderId, variant: rung.variant, productId: rung.productId, discountCostPct: rung.discountCostPct,
creditHiddenPct: rung.creditHiddenPct, closingCostCents: rung.closingCostCents, sheet: rung.sheet, priceBuildUp: rung.priceBuildUp },
})),
ladder: ladder.map((r) => ({ ratePct: r.option.ratePct, aprPct: r.option.aprPct, discountCostPct: r.discountCostPct, lenderId: r.lenderId, variant: r.variant })),
variants, excluded, missing,
};
}
