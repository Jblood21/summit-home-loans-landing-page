// @ts-nocheck
// Ported from summit-website/rate-service/src by bluestep/port.mjs. Do not edit here.
import { TERM_MONTHS } from './quote';
import { priceScenario } from './pricing';
import { pricingFacts } from './lender-facts';
export const PRODUCT_FOR = Object.freeze({ FHA35: 'FHA30-FIXED', CONV3: 'CONV30-FIXED', CONV5: 'CONV30-FIXED' });
export const PUBLIC_FIELDS = Object.freeze(['option', 'price', 'downPayment', 'state', 'countyFips', 'zipAmbiguous', 'purpose', 'occupancy', 'units', 'propertyType',
'fico', 'ficoBand', 'firstTimeBuyer', 'annualTax', 'annualInsurance', 'monthlyHoa']);
const ROLE_LABELS = Object.freeze({ 'lower-rate': 'Lower rate', headline: 'Balanced', 'lower-cost': 'Lower cost' });
const CHECK = new Set(['invalid-input', 'down-payment-too-low']);
export const toScenario = (request) => ({ ...request, productId: PRODUCT_FOR[request.option] ?? '' });
export function publicQuote(result, request = {}) {
if (result.status !== 'available') {
return { status: 'unavailable', reason: CHECK.has(result.reason) ? 'check-details' : 'call-summit', message: result.message, options: [] };
}
const exact = request.ficoBand === undefined;
return {
status: 'available', ratesAsOf: result.ratesAsOf, lockDays: result.lockDays, creditRange: exact ? [request.fico, request.fico] : [...request.ficoBand],
options: result.options.map((o) => ({
role: o.role, label: ROLE_LABELS[o.role], program: o.label, ratePct: o.ratePct, aprPct: o.aprPct, pointsPct: o.pointsPct, points: o.points,
downPct: o.downPct, downPayment: o.downPayment, loanAmount: o.financedLoan, numberOfPayments: TERM_MONTHS,
monthlyPi: o.monthlyPi, monthlyMi: o.monthlyMi, monthlyMiMonths: o.monthlyMiMonths, monthlyTax: o.monthlyTax, monthlyInsurance: o.monthlyInsurance,
monthlyHoa: o.monthlyHoa, monthlyTotal: o.monthlyTotal, monthlyKnownTotal: o.monthlyKnownTotal,
})),
};
}
