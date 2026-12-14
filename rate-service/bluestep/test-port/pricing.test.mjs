import test from 'node:test';
import assert from 'node:assert/strict';
import { priceScenario, selectOptions, bestExecutionLadder, compAllowed, pricingFico, pricingLtv, miMonths, CALL_MESSAGE, FALLBACK_MESSAGE, INPUT_MESSAGE } from '../lib/pricing.mjs';
import { calculate, estimatedApr, productInfo, quote } from '../lib/quote.mjs';
import { FEE_TABLES } from '../lib/fee-tables.mjs';
import { fhaLimit, fhaMip } from '../lib/reference-tables.mjs';
import { makeSampleQuote } from '../../../dist/mortgage-rates/sample-engine.mjs';
import * as config from '../lib/pricing-config.mjs';
import { NOW, sheetA, sheetB, ficoLtvGrid, profiles, scenario, testFees, feeTables } from '../../test/pricing-fixtures.mjs';

const price = (over = {}) => priceScenario({ sheets: [sheetA(), sheetB()], profiles: profiles(), scenario: scenario(), feeTables: feeTables(), now: NOW, ...over });
const summary = (r) => r.options.map((o) => [o.role, o.ratePct, o.internal.lenderId, o.internal.variant, o.internal.discountCostPct]);

test('config defaults are single named constants', () => {
  assert.equal(config.LENDER_PAID_COMP_PCT, 2);
  assert.equal(config.AMBIGUOUS_ZIP_POLICY, 'variants-not-applied');
  assert.deepEqual(config.BEST_EX_TIE_BREAK, ['closing-cost', 'apr', 'payment', 'lender-id']);
  assert.equal(config.HIDE_LENDER_CREDIT, true);
  assert.equal(config.FICO_BAND_POLICY, 'lower-bound');
  assert.equal(config.PUBLISH_MODE, 'manual');
  assert.equal(config.AUTO_PUBLISH, false);
  assert.equal(config.DEFAULT_LOCK_DAYS, 30);
  assert.deepEqual(config.SUPPORTED_PURPOSES, ['purchase']);
});

test('calculate() and estimatedApr() are exported and are the same math quote() uses', () => {
  const fees = testFees().concat(profiles()['lender-test-a'].fees);
  const row = { product: 'CONV5', ratePct: 6.625, pointsPct: 0.875, mi: scenario().mi, fees };
  const direct = calculate(row, { price: 400000, annualTax: 2400, annualInsurance: 1200, monthlyHoa: 25 }, productInfo('CONV5'), 20000, 380000);
  const snapshot = { id: 'TEST-export', mode: 'test', sourceRef: 'synthetic fixture', reviewedBy: 'test-fixture',
    effectiveAt: '2026-12-08T15:00:00Z', expiresAt: '2026-12-09T00:00:00Z', lockDays: 30,
    records: [{ ...row, countyFips: '49011', propertyType: 'single-family', minFico: 300, maxFico: 850, minBaseLoan: 1, maxBaseLoan: 1000000,
      maxLtv: 95, requireFirstTimeBuyer: false }] };
  const viaQuote = quote(snapshot, { countyFips: '49011', price: 400000, fico: 760, propertyType: 'single-family', occupancy: 'primary',
    units: 1, firstTimeBuyer: false, annualTax: 2400, annualInsurance: 1200, monthlyHoa: 25 }, NOW).options[0];
  assert.deepEqual(direct, viaQuote);
  assert.equal(estimatedApr(direct.financedLoan - direct.points - 1000, direct.monthlyPi, Array(360).fill(0).fill(direct.monthlyMi, 0, 96)), direct.aprPct);
  assert.equal(estimatedApr(0, 100, []), null);
});

test('best execution across two lenders: per rate, lowest closing cost wins; options are cents-exact', () => {
  const r = price();
  assert.equal(r.status, 'available');
  assert.deepEqual(r.ladder.map((x) => [x.ratePct, x.lenderId.slice(-1), x.discountCostPct]), [
    [6, 'b', 2.75], [6.125, 'b', 2.375], [6.25, 'b', 2], [6.375, 'b', 1.625], [6.5, 'b', 1.25], [6.625, 'b', 0.875],
    [6.75, 'b', 0.5], [6.875, 'b', 0.125],
    // At 7.000% lender B has a 0.25 credit, shown as 0 points: $0 + $1,500 fees loses to A's $475 + $1,000.
    [7, 'a', 0.125], [7.125, 'a', -0.25], [7.25, 'a', -0.625]]);
  assert.deepEqual(summary(r), [
    ['lower-rate', 6.25, 'lender-test-b', 'standard', 2],
    ['headline', 6.625, 'lender-test-b', 'standard', 0.875],
    ['lower-cost', 7.125, 'lender-test-a', 'standard', -0.25],
  ]);
  const [rateOpt, head, low] = r.options;
  assert.deepEqual([head.ratePct, head.aprPct, head.points, head.monthlyPi, head.monthlyMi, head.monthlyTotal, head.feesTotal, head.cashToClose],
    [6.625, 7.058, 3325, 2433.18, 158.33, 2916.51, 2190, 25515]);
  assert.deepEqual([rateOpt.ratePct, rateOpt.aprPct, rateOpt.points, rateOpt.monthlyPi, rateOpt.cashToClose], [6.25, 6.792, 7600, 2339.73, 29790]);
  // Lower-cost option: the 0.25-point credit is hidden (0 points shown) and kept internal.
  assert.deepEqual([low.ratePct, low.aprPct, low.points, low.monthlyPi, low.feesTotal, low.cashToClose], [7.125, 7.46, 0, 2560.13, 1690, 21690]);
  assert.equal(low.internal.creditHiddenPct, 0.25);
  assert.deepEqual(head.internal.priceBuildUp, { sheetPrice: -1.375, compPct: 2, borrowerPoints: 0.875,
    adjustments: [{ id: 'conv-fico-ltv', points: 0.25, waived: false, source: { page: 3, table: 'Test credit score / LTV grid' } }] });
  for (const o of r.options) assert.ok(o.aprPct > o.ratePct && typeof o.ratePct === 'number', 'every option carries rate and APR');
  assert.equal(head.fees.reduce((t, f) => t + f.amount, 0), head.feesTotal);
  assert.deepEqual(r.excluded, []);
});

test('price build-up: sheet price + adjustments + 2.000% comp; 45-day lock uses its own column', () => {
  const r = price({ sheets: [sheetA()] });
  const head = r.options.find((o) => o.role === 'headline');
  // 6.750%: sheet −1.500 + grid 0.250 + flat 0.125 + comp 2.000 = 0.875
  assert.deepEqual([head.ratePct, head.internal.discountCostPct, head.points], [6.75, 0.875, 3325]);
  const lock45 = price({ sheets: [sheetA()], scenario: scenario({ lockDays: 45 }) });
  assert.equal(lock45.lockDays, 45);
  assert.deepEqual(summary(lock45).map((x) => [x[1], x[4]]), [[6.375, 2.125], [6.75, 1], [7.125, -0.125]]);
  const lock60 = price({ sheets: [sheetA()], scenario: scenario({ lockDays: 60 }) });
  assert.equal(lock60.reason, 'no-matching-pricing');
  assert.deepEqual(lock60.excluded, [{ lenderId: 'lender-test-a', variant: 'standard', reason: 'no-60-day-lock' }]);
});

test('a lender whose comp cap cannot pay 2% is excluded, by percent or by dollars', () => {
  const r = price({ sheets: [sheetA({ lenderLimits: { maxLpcPct: 1.5, maxLpcDollars: null, maxRebatePct: null } }), sheetB()] });
  assert.deepEqual(r.excluded, [{ lenderId: 'lender-test-a', reason: 'comp-cap' }]);
  assert.ok(r.ladder.every((x) => x.lenderId === 'lender-test-b'));
  const dollarsCap = price({ sheets: [sheetA({ lenderLimits: { maxLpcPct: null, maxLpcDollars: 7599.99, maxRebatePct: null } })] });
  assert.equal(dollarsCap.status, 'unavailable');
  assert.deepEqual(dollarsCap.excluded, [{ lenderId: 'lender-test-a', reason: 'comp-cap' }]);
  assert.equal(compAllowed({ maxLpcPct: 2, maxLpcDollars: 7600, maxRebatePct: null }, 380000), true);
});

test('first-time buyer waiver and HomeReady apply only when the caller says eligible', () => {
  const unknown = price({ sheets: [sheetA()] });
  assert.deepEqual(unknown.variants, [
    { variant: 'standard', used: true, reason: 'standard' },
    { variant: 'ftb-ami-waiver', used: false, reason: 'eligibility-unknown' },
    { variant: 'homeready', used: false, reason: 'eligibility-unknown' },
    { variant: 'homepossible', used: false, reason: 'eligibility-unknown' },
  ]);
  const waived = price({ sheets: [sheetA()], scenario: scenario({ eligibility: { 'ftb-ami-waiver': 'eligible' } }) });
  // The 0.250 grid cell is removed; the flat 0.125 is not waivable.
  assert.deepEqual(summary(waived), [['lower-rate', 6.25, 'lender-test-a', 'ftb-ami-waiver', 2.125],
    ['headline', 6.625, 'lender-test-a', 'ftb-ami-waiver', 1], ['lower-cost', 7, 'lender-test-a', 'ftb-ami-waiver', -0.125]]);
  assert.deepEqual(waived.options[1].internal.priceBuildUp.adjustments.map((a) => [a.id, a.waived]), [['conv-fico-ltv', true], ['test-flat', false]]);
  const ineligible = price({ sheets: [sheetA()], scenario: scenario({ eligibility: { 'ftb-ami-waiver': 'ineligible', homeready: 'unknown' } }) });
  assert.deepEqual(summary(ineligible), summary(unknown));
  assert.equal(ineligible.variants[1].reason, 'ineligible');
  const ambiguous = price({ sheets: [sheetA()], scenario: scenario({ zipAmbiguous: true, eligibility: { 'ftb-ami-waiver': 'eligible', homeready: 'eligible' } }) });
  assert.deepEqual(ambiguous.variants.slice(1).map((v) => [v.used, v.reason]), [[false, 'ambiguous-zip'], [false, 'ambiguous-zip'], [false, 'ambiguous-zip']]);
  assert.deepEqual(summary(ambiguous), summary(unknown));
  const homePossible = price({ sheets: [sheetA()], scenario: scenario({ eligibility: { homepossible: 'eligible' } }) });
  assert.deepEqual(homePossible.excluded, [{ lenderId: 'lender-test-a', variant: 'homepossible', reason: 'product-not-offered' }]);
});

test('equal closing cost at a rate: lower APR wins (HomeReady with lower test MI), then payment, then lender id', () => {
  // Grid waivable for the first-time waiver only, so standard and HomeReady cost the same at every rate.
  const sheet = sheetA({ adjustments: [ficoLtvGrid({ waivedWhen: ['ftb-ami-waiver'] })] });
  const lowerMi = { annualPct: 0.25, months: 96, basis: 'original-base', upfrontPct: 0, financeUpfront: false };
  const r = price({ sheets: [sheet], scenario: scenario({ eligibility: { homeready: 'eligible' }, miByVariant: { homeready: lowerMi } }) });
  assert.ok(r.ladder.every((x) => x.variant === 'homeready'));
  const head = r.options.find((o) => o.role === 'headline');
  assert.deepEqual([head.ratePct, head.internal.discountCostPct, head.monthlyMi, head.aprPct], [6.625, 1.125, 79.17, 6.915]);
  // Identical sheets from two lenders: everything ties, lender id decides.
  const twin = sheetA({ lenderId: 'lender-test-b', rawSha256: 'b'.repeat(64) });
  const tie = price({ sheets: [twin, sheetA()], profiles: { 'lender-test-a': profiles()['lender-test-a'], 'lender-test-b': profiles()['lender-test-a'] } });
  assert.ok(tie.ladder.every((x) => x.lenderId === 'lender-test-a'));
});

test('a null grid cell makes the lender ineligible, never priced as zero', () => {
  const r = price({ sheets: [sheetA()], scenario: scenario({ option: 'CONV3', fico: 650 }) });
  assert.equal(r.status, 'unavailable');
  assert.equal(r.reason, 'no-matching-pricing');
  assert.equal(r.message, CALL_MESSAGE);
  assert.deepEqual(r.excluded, [{ lenderId: 'lender-test-a', variant: 'standard', reason: 'ineligible:conv-fico-ltv' }]);
  // Waiver does not turn an ineligible cell into a price.
  const waived = price({ sheets: [sheetA()], scenario: scenario({ option: 'CONV3', fico: 650, eligibility: { 'ftb-ami-waiver': 'eligible' } }) });
  assert.equal(waived.status, 'unavailable');
  // Same borrower at 95% LTV is eligible (2.000-point cell).
  const conv5 = price({ sheets: [sheetA()], scenario: scenario({ fico: 650 }) });
  assert.equal(conv5.options.find((o) => o.role === 'headline').internal.priceBuildUp.adjustments[0].points, 2);
});

test('FICO band uses its lower bound; LTV rounds up to the next 0.01%', () => {
  assert.equal(pricingFico({ ficoBand: [740, 759] }), 740);
  assert.equal(pricingFico({ fico: 760 }), 760);
  assert.equal(pricingFico({ fico: 760, ficoBand: [740, 759] }), null);
  assert.equal(pricingFico({ ficoBand: [760, 740] }), null);
  const band = price({ scenario: scenario({ fico: undefined, ficoBand: [680, 739] }) });
  assert.equal(band.fico, 680);
  assert.equal(band.options.find((o) => o.role === 'headline').internal.priceBuildUp.adjustments[0].points, 1);
  assert.deepEqual([pricingLtv(380000, 400000), pricingLtv(388000, 400000), pricingLtv(385999, 400000), pricingLtv(380001, 400000)], [95, 97, 96.5, 95.01]);
});

test('headline / no-discount / ~2% selection: ties, thin ladders and duplicates', () => {
  const rung = (ratePct, discountCostPct, aprPct = ratePct + 0.3) => ({ discountCostPct, option: { ratePct, aprPct } });
  const pick = (ladder) => selectOptions(ladder).map(({ role, rung: r }) => [role, r.option.ratePct]);
  // 0.875 and 1.125 are equally close to 1.000: the lower cost (higher rate) wins.
  assert.deepEqual(pick([rung(6.5, 1.125), rung(6.625, 0.875)]), [['lower-rate', 6.5], ['headline', 6.625]]);
  // Same cost at two rates: lower APR wins.
  assert.deepEqual(pick([rung(6.5, 1, 6.9), rung(6.625, 1, 6.8)]), [['headline', 6.625]]);
  // ~2%: closest to 2.000 but not over 2.250; 2.375 is never picked even if closest.
  assert.deepEqual(pick([rung(6, 2.375), rung(6.125, 1.75), rung(6.25, 1), rung(6.375, 0)]),
    [['lower-rate', 6.125], ['headline', 6.25], ['lower-cost', 6.375]]);
  // 1.75 vs 2.25 equally close to 2.000: lower cost.
  assert.deepEqual(pick([rung(6, 2.25), rung(6.125, 1.75), rung(6.25, 1), rung(6.375, -0.5)]),
    [['lower-rate', 6.125], ['headline', 6.25], ['lower-cost', 6.375]]);
  // Lower cost = the LOWEST rate with cost ≤ 0.
  assert.deepEqual(pick([rung(6.5, 0.875), rung(6.625, 0), rung(6.75, -0.5)]), [['headline', 6.5], ['lower-cost', 6.625]]);
  // Nothing above 2.25 points is called balanced: a ladder of only expensive rates gives no option.
  assert.deepEqual(pick([rung(6, 3), rung(6.125, 2.5)]), []);
  assert.deepEqual(pick([rung(6, 2.251), rung(6.125, 2.25)]), [['headline', 6.125]]);
  // Headline and no-discount on the same rate → one option, no duplicates.
  assert.deepEqual(pick([rung(7, -0.5), rung(6.5, 3)]), [['headline', 7]]);
  assert.deepEqual(pick([]), []);
});

test('expired or not-yet-effective sheets drop out; no usable sheet gives no numbers and the call-Summit fallback', () => {
  const afterB = new Date('2026-12-08T23:00:00Z'); // B expires exactly now; A still current
  const r = price({ now: afterB });
  assert.ok(r.ladder.every((x) => x.lenderId === 'lender-test-a'));
  assert.deepEqual(r.excluded, [{ lenderId: 'lender-test-b', reason: 'not-current' }]);
  const none = price({ now: new Date('2026-12-09T00:00:00Z') });
  assert.deepEqual([none.status, none.reason, none.message, none.options], ['unavailable', 'no-usable-sheet', FALLBACK_MESSAGE, []]);
  const empty = price({ sheets: [] });
  assert.deepEqual([empty.status, empty.reason, empty.options], ['unavailable', 'no-usable-sheet', []]);
  assert.equal(price({ now: new Date('2026-12-08T15:30:00Z') }).ladder.every((x) => x.lenderId === 'lender-test-a'), true);
  const broken = sheetA(); broken.products[0].ladder[1].price = 9;
  assert.deepEqual(price({ sheets: [broken] }).excluded, [{ lenderId: 'lender-test-a', reason: 'invalid-sheet' }]);
  assert.equal(price({ now: 'yesterday' }).reason, 'invalid-time');
});

test('scenario scope: valid inputs, a lender fee and loan limits required', () => {
  for (const bad of [{ option: 'VA0' }, { price: '400000' }, { fico: 900 }, { eligibility: { homeready: 'yes' } }, { monthlyHoa: -1 },
    { mi: { annualPct: 0, months: 0, basis: 'original-base', upfrontPct: 0, financeUpfront: false } }, { zipAmbiguous: 'no' }]) {
    assert.equal(price({ scenario: scenario(bad) }).reason, 'invalid-input', JSON.stringify(bad));
  }
  const noProfile = price({ profiles: { 'lender-test-b': profiles()['lender-test-b'] } });
  assert.deepEqual(noProfile.excluded, [{ lenderId: 'lender-test-a', variant: 'standard', reason: 'no-lender-fee' }]);
  assert.deepEqual(noProfile.missing, ['lender-test-a: lender fee']);
  const big = price({ scenario: scenario({ price: 900000 }) });
  assert.equal(big.reason, 'no-matching-pricing');
  assert.ok(big.excluded.every((x) => x.reason === 'loan-amount'));
  const noTitle = price({ feeTables: { UT: () => [testFees()[1]] } });
  assert.ok(noTitle.excluded.every((x) => x.reason === 'invalid-fees'));
});

test('deterministic: same inputs in any order give identical output', () => {
  const a = price();
  const b = priceScenario({ sheets: [sheetB(), sheetA()], profiles: Object.fromEntries(Object.entries(profiles()).reverse()), scenario: scenario(), feeTables: feeTables(), now: NOW });
  assert.deepEqual(a, b);
  assert.deepEqual(price(), a);
  assert.deepEqual(bestExecutionLadder([]), []);
});

test('refusals: anything but a one-unit, single-family primary home being bought, with a call-Summit message and no numbers', () => {
  for (const other of [{ purpose: 'refinance' }, { purpose: 'cash-out' }, { occupancy: 'second-home' }, { occupancy: 'investment' }, { units: 2 }, { units: 4 },
    { propertyType: 'condo' }, { propertyType: 'townhome' }, { propertyType: 'manufactured' }, { propertyType: '2-4-unit' }]) {
    const r = price({ scenario: scenario(other) });
    assert.deepEqual([r.status, r.reason, r.message, r.options], ['unavailable', 'unsupported-scenario', CALL_MESSAGE, []], JSON.stringify(other));
  }
  // Nothing is assumed when an answer is missing.
  for (const key of ['purpose', 'occupancy', 'units', 'propertyType', 'state']) {
    const r = price({ scenario: scenario({ [key]: undefined }) });
    assert.deepEqual([r.reason, r.message, r.options], ['invalid-input', INPUT_MESSAGE, []], key);
  }
  for (const bad of [{ units: 0 }, { units: 5 }, { state: 'Utah' }, { occupancy: 'yes' }, { firstTimeBuyer: 'yes' }, { countyFips: '490' }]) assert.equal(price({ scenario: scenario(bad) }).reason, 'invalid-input', JSON.stringify(bad));
});

test('states: no fee table means call Summit, and a sheet only prices the states it lists', () => {
  const idaho = price({ sheets: [sheetA({ states: ['ID'] })], scenario: scenario({ state: 'ID' }) });
  assert.deepEqual([idaho.reason, idaho.message, idaho.options], ['no-fee-table', CALL_MESSAGE, []]);
  assert.deepEqual(Object.keys(FEE_TABLES), ['UT'], 'only Utah has an approved fee list');
  const r = price({ sheets: [sheetA({ states: ['ID'] })] });
  assert.deepEqual([r.reason, r.excluded], ['no-usable-sheet', [{ lenderId: 'lender-test-a', reason: 'other-state' }]]);
});

test('the standard 3%-down loan needs a first-time buyer; unknown is not yes', () => {
  for (const firstTimeBuyer of [false, undefined]) {
    const r = price({ sheets: [sheetA()], scenario: scenario({ option: 'CONV3', firstTimeBuyer }) });
    assert.deepEqual([r.status, r.excluded], ['unavailable', [{ lenderId: 'lender-test-a', variant: 'standard', reason: 'first-time-buyer-required' }]]);
  }
  assert.equal(price({ scenario: scenario({ option: 'CONV3' }) }).options[0].downPayment, 12000);
  assert.equal(price({ scenario: scenario({ firstTimeBuyer: false }) }).status, 'available', '5% down is open to everyone');
  assert.equal(price({ scenario: scenario({ option: 'CONV3', firstTimeBuyer: false, downPayment: 20000 }) }).status, 'available', 'so is the same loan with 5% down');
  const waiver = price({ scenario: scenario({ firstTimeBuyer: false, eligibility: { 'ftb-ami-waiver': 'eligible' } }) });
  assert.deepEqual(waiver.variants[1], { variant: 'ftb-ami-waiver', used: false, reason: 'not-first-time-buyer' });
});

test('down payment: anything at or above the minimum; at 80% or less there is no mortgage insurance', () => {
  const down = (downPayment, over = {}) => price({ scenario: scenario({ downPayment, ...over }) });
  assert.deepEqual([down(19999.99).reason, down(20000).status, down(400000).reason], ['down-payment-too-low', 'available', 'invalid-input']);
  const ten = down(40000).options[0];
  assert.deepEqual([ten.label, ten.downPct, ten.baseLoan, ten.monthlyMi], ['Conventional · 10% down', 10, 360000, 150]);
  const twenty = down(80000, { mi: undefined }).options[1];
  assert.deepEqual([twenty.label, twenty.baseLoan, twenty.monthlyMi, twenty.monthlyMiMonths], ['Conventional · 20% down', 320000, 0, 0]);
  const justUnder = down(79999.99, { mi: undefined });
  assert.deepEqual([justUnder.status, justUnder.missing], ['unavailable', ['Conventional mortgage insurance rate card']]);
  // The smallest down payment rounds up to the cent, never below the program minimum.
  assert.equal(price({ scenario: scenario({ price: 333333.33 }) }).options[0].downPayment, 16666.67);
});

test('conventional mortgage insurance comes from Summit’s card and ends at 78% of the price; no card cell means no price', () => {
  const miCard = { rows: [{ fico: [740, 850], ltv: [90.01, 95], annualPct: 0.4, variants: ['standard'] }] };
  const r = price({ sheets: [sheetA()], miCard, scenario: scenario({ mi: undefined }) });
  const head = r.options.find((o) => o.role === 'headline');
  assert.deepEqual([head.ratePct, head.monthlyMi, head.monthlyMiMonths], [6.75, 126.67, miMonths(380000, 400000, 6.75)]);
  // Independent check of the end month: closed-form balance is above 78% one payment earlier and at or below it at the end.
  const i = 0.0675 / 12, pmt = 380000 * i / (1 - (1 + i) ** -360), balance = (n) => 380000 * (1 + i) ** n - pmt * ((1 + i) ** n - 1) / i;
  assert.ok(balance(head.monthlyMiMonths) <= 312000 && balance(head.monthlyMiMonths - 1) > 312000);
  const low = price({ sheets: [sheetA()], miCard, scenario: scenario({ mi: undefined, fico: 700 }) });
  assert.deepEqual([low.status, low.excluded[0].reason], ['unavailable', 'mortgage-insurance-unknown']);
});

test('FHA: HUD mortgage insurance, county limit, and the national floor when the county isn’t known', () => {
  const fhaSheet = sheetA({ products: [{ ...sheetA().products[0], productId: 'FHA30-FIXED', variant: 'fha', maxLtv: 96.5, loanAmount: { min: 0, max: 855400 } }], adjustments: [] });
  const fha = (over = {}, now = NOW) => price({ sheets: [fhaSheet], now, scenario: scenario({ option: 'FHA35', productId: 'FHA30-FIXED', mi: undefined, ...over }) });
  const o = fha().options[1];
  assert.deepEqual([o.label, o.downPayment, o.baseLoan, o.upfrontMi, o.financedLoan, o.monthlyMiMonths], ['FHA · 3.5% down', 14000, 386000, 6755, 392755, 360]);
  assert.equal(fha({ downPayment: 40000 }).options[1].monthlyMiMonths, 132);
  assert.deepEqual([[386000, 96.5], [360000, 90], [380000, 95], [726200.01, 96.5], [726200.01, 95]].map(([baseLoan, ltv]) => { const m = fhaMip({ baseLoan, ltv }); return [m.annualPct, m.months]; }),
    [[0.55, 360], [0.5, 132], [0.5, 360], [0.75, 360], [0.7, 360]]);
  // $579,000 base loan: inside Davis County's 2026 limit, above the floor.
  assert.equal(fha({ price: 600000, countyFips: '49011' }).status, 'available');
  for (const unknown of [{}, { countyFips: '49035' }, { countyFips: '49011', zipAmbiguous: true }]) assert.equal(fha({ price: 600000, ...unknown }).reason, 'loan-amount', JSON.stringify(unknown));
  assert.deepEqual([fhaLimit(NOW, '49011'), fhaLimit(new Date('2027-01-02T12:00:00Z'), '49011'), fhaLimit(new Date('2028-01-02T12:00:00Z'), '49011')], [744050, 745200, null]);
});

test('blank tax, insurance or dues stay unknown: no full monthly total, and APR is unchanged', () => {
  const full = price().options[1];
  for (const blank of [null, undefined]) {
    const o = price({ scenario: scenario({ annualTax: blank }) }).options[1];
    assert.deepEqual([o.monthlyTax, o.monthlyTotal, o.monthlyKnownTotal, o.aprPct], [null, null, 2716.51, full.aprPct]);
  }
  assert.deepEqual([full.monthlyTotal, full.monthlyKnownTotal], [2916.51, 2916.51]);
  const zero = price({ scenario: scenario({ monthlyHoa: 0 }) }).options[1];
  assert.deepEqual([zero.monthlyHoa, zero.monthlyTotal], [0, 2891.51], 'an entered 0 is a real 0');
});

test('"Rates as of" is the oldest sheet behind the options shown', () => {
  assert.equal(price().ratesAsOf, '2026-12-08T15:00:00.000Z'); // lender A supplies the lower-cost option
  assert.equal(price({ sheets: [sheetB()] }).ratesAsOf, '2026-12-08T16:00:00.000Z');
});

test('an unconfirmed compensation limit is not "no limit"; a recorded one replaces the sheet’s', () => {
  const unknown = sheetA({ lenderLimits: { maxLpcPct: 'unknown', maxLpcDollars: 'unknown', maxRebatePct: null } });
  const r = price({ sheets: [unknown] });
  assert.deepEqual([r.status, r.excluded, r.missing], ['unavailable', [{ lenderId: 'lender-test-a', reason: 'comp-limit-unknown' }], ['lender-test-a: compensation limit']]);
  const withLimit = (compLimits) => price({ sheets: [unknown], profiles: { 'lender-test-a': { ...profiles()['lender-test-a'], compLimits } } });
  assert.equal(withLimit({ maxLpcPct: 2.75, maxLpcDollars: null }).status, 'available');
  assert.equal(withLimit({ maxLpcPct: 1.75, maxLpcDollars: null }).excluded[0].reason, 'comp-cap');
});

test('the lender’s maximum credit caps the price before compensation; the printed lender fee is itemized', () => {
  const sheet = sheetA();
  sheet.products = [{ ...sheet.products[0], maxRebatePct: 2, lenderFee: 1300 }];
  const r = price({ sheets: [sheet], profiles: {} });
  // 7.125% would be -2.625 + 0.375 = -2.250; the lender pays 2.000 at most, so compensation uses all of it.
  assert.deepEqual(r.ladder.filter((x) => x.ratePct >= 7).map((x) => [x.ratePct, x.discountCostPct]), [[7, 0.125], [7.125, 0], [7.25, 0]]);
  assert.equal(r.options.at(-1).internal.priceBuildUp.maxRebatePct, 2);
  assert.deepEqual(r.options[0].fees[0], { label: 'Underwriting', category: 'lender', amount: 1300, aprCharge: true });
  assert.equal(r.options[0].feesTotal, 1990);
});

test('Utah fees match the website’s sample list line by line, apart from the lender’s own fee', () => {
  const site = makeSampleQuote({ purpose: 'purchase', price: 400000, zip: '84041', program: 'CONV5', downMode: 'percent', downValue: 5, term: 30 }, NOW).options[0];
  assert.deepEqual(FEE_TABLES.UT({ noteAmount: 380000 }), site.fees.filter((x) => x.category !== 'lender'));
});
