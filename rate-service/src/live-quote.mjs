// One quote from the approved lender sheets. The public server sends only publicQuote(); everything else stays internal.
import { TERM_MONTHS } from './quote.mjs';
import { priceScenario } from './pricing.mjs';
import { pricingFacts } from './lender-facts.mjs';
import { usableSheets } from './sheet-store.mjs';

export const PRODUCT_FOR = Object.freeze({ FHA35: 'FHA30-FIXED', CONV3: 'CONV30-FIXED', CONV5: 'CONV30-FIXED' });
/** Everything a visitor may send. No names, contact details, income or address. */
export const PUBLIC_FIELDS = Object.freeze(['option', 'price', 'downPayment', 'state', 'countyFips', 'zipAmbiguous', 'purpose', 'occupancy', 'units', 'propertyType',
  'fico', 'ficoBand', 'firstTimeBuyer', 'annualTax', 'annualInsurance', 'monthlyHoa']);
const ROLE_LABELS = Object.freeze({ 'lower-rate': 'Lower rate', headline: 'Balanced', 'lower-cost': 'Lower cost' });
const CHECK = new Set(['invalid-input', 'down-payment-too-low']);

export const toScenario = (request) => ({ ...request, productId: PRODUCT_FOR[request.option] ?? '' });

/** Full internal result from the published sheets for the request's state. */
export function quoteFromStore({ store, facts, request, now = new Date() }) {
  return priceScenario({ sheets: usableSheets(store, request.state, now), ...pricingFacts(facts), scenario: toScenario(request), now });
}

/**
 * What a visitor may see, built field by field so a new internal field can't leak: no lender, price build-up, ladder,
 * excluded lenders, fee list or cash to close (Alan, 2026-12-08).
 */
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
