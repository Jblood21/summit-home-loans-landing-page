import test from 'node:test';
import assert from 'node:assert/strict';
import { priceScenario, selectOptions, bestExecutionLadder, compAllowed, pricingFico, pricingLtv, FALLBACK_MESSAGE } from '../src/pricing.mjs';
import { calculate, estimatedApr, productInfo, quote } from '../src/quote.mjs';
import * as config from '../src/pricing-config.mjs';
import { NOW, sheetA, sheetB, ficoLtvGrid, profiles, scenario } from './pricing-fixtures.mjs';

const price = (over = {}) => priceScenario({ sheets: [sheetA(), sheetB()], profiles: profiles(), scenario: scenario(), now: NOW, ...over });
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
  const fees = scenario().fees.concat(profiles()['lender-test-a'].fees);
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
    ['lower-cost', 7.125, 'lender-test-a', 'standard', -0.25],
    ['headline', 6.625, 'lender-test-b', 'standard', 0.875],
    ['lower-rate', 6.25, 'lender-test-b', 'standard', 2],
  ]);
  const [low, head, rateOpt] = r.options;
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
  assert.deepEqual(summary(lock45).map((x) => [x[1], x[4]]), [[7.125, -0.125], [6.75, 1], [6.375, 2.125]]);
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
  assert.deepEqual(summary(waived), [['lower-cost', 7, 'lender-test-a', 'ftb-ami-waiver', -0.125],
    ['headline', 6.625, 'lender-test-a', 'ftb-ami-waiver', 1], ['lower-rate', 6.25, 'lender-test-a', 'ftb-ami-waiver', 2.125]]);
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
  assert.equal(r.message, FALLBACK_MESSAGE);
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
  assert.deepEqual(pick([rung(6.5, 1.125), rung(6.625, 0.875)]), [['headline', 6.625], ['lower-rate', 6.5]]);
  // Same cost at two rates: lower APR wins.
  assert.deepEqual(pick([rung(6.5, 1, 6.9), rung(6.625, 1, 6.8)]), [['headline', 6.625]]);
  // ~2%: closest to 2.000 but not over 2.250; 2.375 is never picked even if closest.
  assert.deepEqual(pick([rung(6, 2.375), rung(6.125, 1.75), rung(6.25, 1), rung(6.375, 0)]),
    [['lower-cost', 6.375], ['headline', 6.25], ['lower-rate', 6.125]]);
  // 1.75 vs 2.25 equally close to 2.000: lower cost.
  assert.deepEqual(pick([rung(6, 2.25), rung(6.125, 1.75), rung(6.25, 1), rung(6.375, -0.5)]),
    [['lower-cost', 6.375], ['headline', 6.25], ['lower-rate', 6.125]]);
  // Lower cost = the LOWEST rate with cost ≤ 0.
  assert.deepEqual(pick([rung(6.5, 0.875), rung(6.625, 0), rung(6.75, -0.5)]), [['lower-cost', 6.625], ['headline', 6.5]]);
  // Thin ladder: only costs above 2.25 → headline only.
  assert.deepEqual(pick([rung(6, 3), rung(6.125, 2.5)]), [['headline', 6.125]]);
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

test('scenario scope: purchase only, valid inputs, lender profile and loan limits required', () => {
  assert.equal(price({ scenario: scenario({ purpose: 'refinance' }) }).reason, 'unsupported-purpose');
  for (const bad of [{ option: 'VA0' }, { price: '400000' }, { fico: 900 }, { eligibility: { homeready: 'yes' } }, { monthlyHoa: -1 },
    { mi: { annualPct: 0, months: 0, basis: 'original-base', upfrontPct: 0, financeUpfront: false } }, { zipAmbiguous: 'no' }]) {
    assert.equal(price({ scenario: scenario(bad) }).reason, 'invalid-input', JSON.stringify(bad));
  }
  const noProfile = price({ profiles: { 'lender-test-b': profiles()['lender-test-b'] } });
  assert.deepEqual(noProfile.excluded, [{ lenderId: 'lender-test-a', reason: 'no-lender-profile' }]);
  const big = price({ scenario: scenario({ price: 900000 }) });
  assert.equal(big.reason, 'no-matching-pricing');
  assert.ok(big.excluded.every((x) => x.reason === 'loan-amount'));
  const noTitle = price({ scenario: scenario({ fees: [scenario().fees[1]] }) });
  assert.ok(noTitle.excluded.every((x) => x.reason === 'invalid-fees'));
});

test('deterministic: same inputs in any order give identical output', () => {
  const a = price();
  const b = priceScenario({ sheets: [sheetB(), sheetA()], profiles: Object.fromEntries(Object.entries(profiles()).reverse()), scenario: scenario(), now: NOW });
  assert.deepEqual(a, b);
  assert.deepEqual(price(), a);
  assert.deepEqual(bestExecutionLadder([]), []);
});
