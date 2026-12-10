// HECM estimator: checks the math against HUD's own figures and hand calculations.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  estimateHecm, principalLimitFactor, maxOriginationFee, monthlyPayment, presentValueAnnuityDue,
  firstYearLimit, tenureMonths, mcaLimit, mcaLimitForDate,
} from '../../dist/reverse-mortgage/hecm.mjs';
import { PLF_GENERAL, PLF_SPECIAL, PLF_RATE_COUNT } from '../../dist/reverse-mortgage/hecm-data.mjs';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('PLF table is complete: ages 18-99, 128 rate steps, factors between 0 and 1', () => {
  for (let age = 62; age <= 99; age++) assert.equal(PLF_GENERAL[age].split(',').length, PLF_RATE_COUNT, `general ${age}`);
  for (let age = 18; age <= 61; age++) assert.equal(PLF_SPECIAL[age].split(',').length, PLF_RATE_COUNT, `special ${age}`);
  for (const t of [PLF_GENERAL, PLF_SPECIAL]) for (const r of Object.values(t)) for (const n of r.split(',').map(Number)) assert.ok(n > 0 && n < 1000);
});

test('PLFs match HUD slides for the 10/2/2017 table (ages 62, 72, 82, 92)', () => {
  // HUD "HECM Program: Selected Principal Limit Factors", Aug. 2017, effective 10/2/2017 row.
  const hud = {
    62: [0.524, 0.470, 0.410, 0.357, 0.312], 72: [0.588, 0.524, 0.467, 0.416, 0.372],
    82: [0.658, 0.605, 0.556, 0.511, 0.471], 92: [0.750, 0.715, 0.682, 0.650, 0.620],
  };
  for (const [age, factors] of Object.entries(hud)) factors.forEach((f, i) => assert.equal(principalLimitFactor(Number(age), 3 + i).factor, f, `${age} @ ${3 + i}%`));
});

test('PLF lookup: 1/8% steps round down, rates under 3% use the 3% column, out-of-table returns null', () => {
  assert.deepEqual(principalLimitFactor(72, 6.2), { factor: 0.411, tableRate: 6.125, table: 'general', floored: false });
  assert.equal(principalLimitFactor(72, 6.375).tableRate, 6.375);
  assert.equal(principalLimitFactor(72, 2.5).factor, 0.588);
  assert.equal(principalLimitFactor(72, 2.5).floored, true);
  assert.equal(principalLimitFactor(99, 18.875).factor, 0.48);
  assert.equal(principalLimitFactor(72, 19), null);
  assert.equal(principalLimitFactor(100, 6), null);
  assert.equal(principalLimitFactor(17, 6), null);
  assert.equal(principalLimitFactor(61, 3).table, 'special');
  assert.equal(principalLimitFactor(61, 3).factor, 0.517);
});

test('maximum claim amount limits: 2026 ML 2025-22 and 2027 press release 26-103', () => {
  assert.equal(mcaLimit('2026').limit, 1_249_125);
  assert.equal(mcaLimit('2027').limit, 1_283_100);
  assert.equal(mcaLimitForDate('2026-12-07').id, '2026');
  assert.equal(mcaLimitForDate('2027-01-01').id, '2027');
  assert.equal(mcaLimitForDate('2028-01-01'), null);
});

test('origination fee ceiling follows 24 CFR 206.31(a)(1)', () => {
  assert.equal(maxOriginationFee(100_000), 2_500);   // 2% = 2,000, floor 2,500
  assert.equal(maxOriginationFee(125_000), 2_500);
  assert.equal(maxOriginationFee(150_000), 3_000);   // 2% of 150,000
  assert.equal(maxOriginationFee(300_000), 5_000);   // 4,000 + 1% of 100,000
  assert.equal(maxOriginationFee(400_000), 6_000);   // 4,000 + 2,000
  assert.equal(maxOriginationFee(1_249_125), 6_000); // capped
});

test('annuity-due formula reproduces HUD Handbook 4235.1 5-7B example ($25 x 300 months at 8.25% = $3,192.58)', () => {
  near(presentValueAnnuityDue(25, 0.0825 / 12, 300), 3192.58, 0.005);
  // monthlyPayment is its inverse: i = (expected rate + 0.5% MIP) / 12.
  near(monthlyPayment(3192.5767, 7.75, 300), 25, 0.0001);
});

test('first-year limit is the greater of 60% PL or mandatory obligations + 10% PL, capped at PL', () => {
  assert.equal(firstYearLimit(200_000, 50_000), 120_000);
  assert.equal(firstYearLimit(200_000, 150_000), 170_000);
  assert.equal(firstYearLimit(200_000, 195_000), 200_000);
  assert.equal(tenureMonths(72), 336);
  assert.equal(tenureMonths(97), 60);
});

test('worked example: age 72, $500,000 home, $100,000 payoff, $4,000 other costs', () => {
  const r = estimateHecm({ age: 72, homeValue: 500_000, payoff: 100_000, otherCosts: 4_000, mcaYear: '2026',
    fixedRate: 6.5, noteIndex: 4, margin: 2, tenYearCmt: 4.25, termYears: 10 });
  assert.equal(r.ok, true);
  assert.equal(r.mca, 500_000);
  assert.equal(r.initialMip, 10_000);   // 2% x 500,000
  assert.equal(r.origination, 6_000);   // 4,000 + 3,000 capped at 6,000
  assert.equal(r.upfront, 20_000);
  assert.equal(r.mandatory, 120_000);
  // Fixed 6.5%: PLF 0.393 -> PL 196,500; limit = max(117,900, 120,000 + 19,650) = 139,650; cash 19,650.
  assert.equal(r.fixed.factor, 0.393);
  assert.equal(r.fixed.principalLimit, 196_500);
  assert.equal(r.fixed.firstYearLimit, 139_650);
  assert.equal(r.fixed.cashFirstYear, 19_650);
  // Adjustable: expected 4.25 + 2 = 6.25% -> PLF 0.405 -> PL 202,500; limit = max(121,500, 140,250).
  const a = r.adjustable;
  assert.equal(a.expectedRate, 6.25);
  assert.equal(a.noteRate, 6);
  assert.equal(a.principalLimit, 202_500);
  assert.equal(a.firstYearLimit, 140_250);
  assert.equal(a.cashFirstYear, 20_250);
  assert.equal(a.laterAccess, 62_250);
  assert.equal(a.netPrincipalLimit, 82_500);
  // Line grows at (6% + 0.5%) / 12 per month: 82,500 x (1.00541667)^12.
  near(a.lineAfter12Months, 82_500 * Math.pow(1 + 0.065 / 12, 12));
  // Tenure: i = 6.75%/12, m = 336; P = NPL (1+i)^m i / ((1+i)^(m+1) - (1+i)).
  const i = 0.0675 / 12, g = Math.pow(1 + i, 336);
  near(a.tenure.payment, 82_500 * g * i / (g * (1 + i) - (1 + i)));
  near(a.tenure.payment, 544.10);
  near(a.term.payment, 942.00);
  assert.equal(a.tenure.firstYearPayment, null);
});

test('home above the limit uses the limit; younger non-borrowing spouse sets the age', () => {
  const r = estimateHecm({ age: 75, spouseAge: 60, homeValue: 2_000_000, otherCosts: 5_000, fixedRate: 7 });
  assert.equal(r.mca, 1_249_125);
  assert.equal(r.plfAge, 60);
  assert.equal(r.fixed.table, 'special');
  assert.equal(r.fixed.principalLimit, Math.round(1_249_125 * principalLimitFactor(60, 7).factor * 100) / 100);
});

test('costs above the principal limit show a shortfall and no cash', () => {
  const r = estimateHecm({ age: 62, homeValue: 300_000, payoff: 200_000, otherCosts: 3_000, fixedRate: 7 });
  // PLF 0.312 -> PL 93,600; obligations 6,000 + 5,000 + 3,000 + 200,000 = 214,000.
  assert.equal(r.fixed.principalLimit, 93_600);
  assert.equal(r.fixed.shortfall, 120_400);
  assert.equal(r.fixed.cashFirstYear, 0);
});

test('first-year payment cap applies when monthly payments would pass the first-year limit', () => {
  const r = estimateHecm({ age: 90, homeValue: 400_000, payoff: 120_000, otherCosts: 3_000, noteIndex: 4, margin: 2, tenYearCmt: 4, termYears: 5 });
  // PL 247,200; year-one room = 161,720 - 137,000 = 24,720 -> $2,060 a month in year one.
  const a = r.adjustable;
  assert.ok(a.term.payment * 12 > a.cashFirstYear);
  assert.equal(a.term.firstYearPayment, 2_060);
});

test('out-of-table inputs report "unavailable" instead of a made-up factor', () => {
  const r = estimateHecm({ age: 72, homeValue: 400_000, otherCosts: 3_000, fixedRate: 19.5 });
  assert.equal(r.fixed.available, false);
  assert.deepEqual(estimateHecm({ age: 61, homeValue: 400_000, otherCosts: 0 }).errors, ['age']);
});

test('page wires the estimator without inline script or style and stays noindex', () => {
  const html = fs.readFileSync('dist/reverse-mortgage/index.html', 'utf8');
  assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  assert.match(html, /<script type="module" src="\/reverse-mortgage\/hecm-page.mjs"><\/script>/);
  assert.doesNotMatch(html, /\sstyle="/);
  assert.doesNotMatch(html, /<script>(?!\s*$)/);
  for (const id of ['hecm-form', 'hecm-results', 'fixed-cash', 'arm-cash', 'arm-tenure', 'arm-term', 'hecm-notes-title']) assert.match(html, new RegExp(`id="${id}"`));
});

test('a shortfall or an out-of-table age leaves no monthly payment or line growth to show', () => {
  const input = { homeValue: 300_000, otherCosts: 4_000, noteIndex: 4, margin: 2, tenYearCmt: 4.25, termYears: 10 };
  const short = estimateHecm({ ...input, age: 72, payoff: 290_000 }).adjustable;
  assert.ok(short.shortfall > 0); assert.equal(short.tenure, undefined); assert.equal(short.lineAfter12Months, undefined);
  const old = estimateHecm({ ...input, age: 100 }).adjustable;
  assert.equal(old.available, false); assert.equal(old.lineAfter12Months, undefined);
  // The page hides the whole sentence, not just the number.
  const html = fs.readFileSync('dist/reverse-mortgage/index.html', 'utf8');
  assert.match(html, /<span id="arm-tenure-note"> Figured over <span id="arm-tenure-months"><\/span> months\.<\/span>/);
});

test('page explains who qualifies and offers a call before the calculator', () => {
  const html = fs.readFileSync('dist/reverse-mortgage/index.html', 'utf8');
  const at = s => { const i = html.indexOf(s); assert.ok(i > 0, s); return i; };
  const main = at('<main'), call = html.indexOf('href="tel:+18018558535">Call Summit</a>', main);
  assert.ok(call > main && call < at('Can you get a reverse mortgage?'));
  assert.ok(at('Can you get a reverse mortgage?') < at('id="hecm-form"'));
  assert.equal(html.split('Can you get a reverse mortgage?').length, 2);
  at('id="reverse-request"');
});
