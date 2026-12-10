// TEST FIXTURES ONLY. Two clearly fake lenders with made-up ladders, grids, fees and MI.
// Nothing here is a real lender, price, LLPA, MI rate or fee, and nothing here may be loaded outside tests.
import { SHEET_SCHEMA } from '../src/lender-sheet.mjs';

export const NOW = new Date('2026-12-08T17:00:00Z');
const RATES = [6, 6.125, 6.25, 6.375, 6.5, 6.625, 6.75, 6.875, 7, 7.125, 7.25];

/** Ladder rows: price = start − 0.375 per 0.125 rate step; the 45-day lock costs 0.125 more. */
export function ladder(start, rates = RATES, locks = [30, 45]) {
  return locks.flatMap((lockDays, li) => rates.map((ratePct, k) => ({ ratePct, lockDays, price: Math.round((start - 0.375 * k + 0.125 * li) * 1000) / 1000 })));
}

export const ficoLtvGrid = (override = {}) => ({
  id: 'conv-fico-ltv', kind: 'grid',
  appliesTo: { productId: ['CONV30-FIXED'] },
  axes: [
    { key: 'fico', bands: [[300, 679], [680, 739], [740, 850]] },
    { key: 'ltv', bands: [[0, 80], [80.01, 95], [95.01, 97]] },
  ],
  values: [[1.5, 2, null], [0.5, 1, 1.25], [0, 0.25, 0.5]],
  waivedWhen: ['ftb-ami-waiver', 'homeready', 'homepossible'],
  source: { page: 3, table: 'Test credit score / LTV grid' },
  ...override,
});

const product = (variant, start, extra = {}) => ({
  productId: 'CONV30-FIXED', lenderProgramName: `Test conforming 30 fixed (${variant})`, variant,
  termMonths: 360, amortization: 'fixed', loanAmount: { min: 50000, max: 766550 }, maxLtv: 97, ladder: ladder(start), ...extra,
});

/** lender-test-a: wider ladder (to 7.25%), a flat 0.125 adjustment, comp cap 2.75%, standard + HomeReady. */
export function sheetA(override = {}) {
  return {
    schema: SHEET_SCHEMA, lenderId: 'lender-test-a', states: ['UT'], rawSha256: 'a'.repeat(64),
    intake: { channel: 'manual', enteredBy: 'test-fixture', senderAuthenticated: null },
    parser: { kind: 'manual', adapter: 'manual-entry', version: '1' },
    effectiveAt: '2026-12-08T15:00:00Z', expiresAt: '2026-12-09T00:00:00Z', priceConvention: 'points',
    products: [product('standard', 0.75), product('homeready', 0.75)],
    adjustments: [ficoLtvGrid(), { id: 'test-flat', kind: 'flat', value: 0.125, appliesTo: { productId: ['CONV30-FIXED'] }, source: { table: 'Test flat adjuster' } }],
    lenderLimits: { maxLpcPct: 2.75, maxLpcDollars: null, maxRebatePct: 3 },
    ...override,
  };
}

/** lender-test-b: 0.25 better ladder that stops at 7.000%, no flat adjustment, no comp cap, standard only. */
export function sheetB(override = {}) {
  return {
    ...sheetA(),
    lenderId: 'lender-test-b', rawSha256: 'b'.repeat(64),
    effectiveAt: '2026-12-08T16:00:00Z', expiresAt: '2026-12-08T23:00:00Z',
    products: [product('standard', 0.5, { ladder: ladder(0.5, RATES.slice(0, 9)) })],
    adjustments: [ficoLtvGrid()],
    lenderLimits: { maxLpcPct: null, maxLpcDollars: null, maxRebatePct: null },
    ...override,
  };
}

export const profiles = () => ({
  'lender-test-a': { fees: [{ label: 'Test underwriting', category: 'lender', amount: 1000, aprCharge: true }] },
  'lender-test-b': { fees: [{ label: 'Test underwriting', category: 'lender', amount: 1500, aprCharge: true }] },
});

export const scenario = (override = {}) => ({
  option: 'CONV5', productId: 'CONV30-FIXED', purpose: 'purchase', occupancy: 'primary', units: 1, propertyType: 'single-family', state: 'UT',
  firstTimeBuyer: true, price: 400000, fico: 760,
  annualTax: 2400, annualInsurance: 1200, monthlyHoa: 25,
  mi: { annualPct: 0.5, months: 96, basis: 'original-base', upfrontPct: 0, financeUpfront: false },
  ...override,
});

export const testFees = () => [
  { label: 'Test title services', category: 'title', amount: 650, aprCharge: false },
  { label: 'Test recording', category: 'recording', amount: 40, aprCharge: false },
];
export const feeTables = () => ({ UT: testFees });
