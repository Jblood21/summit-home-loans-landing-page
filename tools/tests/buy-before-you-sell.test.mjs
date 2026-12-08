import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compare, validate, principalAndInterest, balanceAfter, rentalMonth, cleanSnapshot, parseSnapshot, FIELDS } from '../../dist/buy-before-you-sell/move-math.mjs';

// Example inputs only. None of these are quotes or market figures.
const base = {
  value: 500000, balance: 200000, currentRate: 4, currentPI: 1500, currentEscrow: 400,
  saleMonths: 3, sellPct: 7,
  price: 600000, downPct: 20, closingPct: 3, newRate: 6, newYears: 30, newEscrow: 450, newHOA: 0,
  cash: 60000, downSource: 'cash', borrowRate: 9, borrowFees: 1500,
  utilities: 250, upkeep: 150,
  moveCost: 3000, tempMonths: 2, tempRent: 2200, storage: 250, contingentExtra: 0,
  horizon: 12,
  rent: 2600, vacancyPct: 5, mgmtPct: 8, rentGrowth: 3, valueGrowth: 3, rentalOther: 100
};
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('principal and interest matches the standard formula', () => {
  near(principalAndInterest(480000, 6, 30), 2877.84, 0.01);
  near(principalAndInterest(120000, 0, 10), 1000);
  assert.equal(principalAndInterest(0, 6, 30), 0);
});

test('balance pays down and never goes negative', () => {
  const pay = principalAndInterest(100000, 5, 30);
  near(balanceAfter(100000, 5, pay, 360), 0, 0.01);
  assert.ok(balanceAfter(100000, 5, pay, 12) < 100000);
  assert.equal(balanceAfter(1000, 5, 5000, 3), 0);
  near(balanceAfter(12000, 0, 1000, 3), 9000);
});

test('validation rejects bad numbers, choices and a horizon shorter than the sale', () => {
  assert.deepEqual(validate(base), []);
  assert.ok(validate({ ...base, newRate: NaN }).includes('newRate'));
  assert.ok(validate({ ...base, saleMonths: 1.5 }).includes('saleMonths'));
  assert.ok(validate({ ...base, downSource: 'lottery' }).includes('downSource'));
  assert.ok(validate({ ...base, horizon: 2 }).includes('horizon'));
  assert.ok(compare({ ...base, price: -1 }).errors.includes('price'));
});

test('sale proceeds, down payment and new payment', () => {
  const r = compare(base);
  near(r.down, 120000); near(r.closing, 18000); near(r.newLoan, 480000);
  near(r.newMonthly, 2877.84 + 450, 0.01);
  near(r.sellingCosts, 35000);
  near(r.proceeds, 500000 - 35000 - balanceAfter(200000, 4, 1500, 3));
  near(r.currentMonthly, 1900);
});

test('sell first: two moves, short-term housing, proceeds cover the closing', () => {
  const r = compare(base), p = r.paths.sellFirst;
  near(p.cashToClose, 138000); near(p.fromSale, 138000); near(p.fromSavings, 0);
  near(p.upFront, 6000);
  near(p.overlapMonthly, 2450); assert.equal(p.overlapMonths, 2);
  near(p.total, 1900 * 3 + 35000 + 6000 + 2450 * 2 + 18000 + r.newMonthly * 7);
  near(p.leftFromSale, r.proceeds - 138000);
});

test('contingent: one move, no planned overlap, extra offered is counted', () => {
  const r = compare({ ...base, contingentExtra: 5000 }), p = r.paths.contingent;
  near(p.cashToClose, 143000); near(p.upFront, 3000); assert.equal(p.overlapMonthly, 0);
  near(p.total, 1900 * 3 + 35000 + 3000 + 18000 + 5000 + r.newMonthly * 9);
});

test('buy first with cash: carry both homes until the sale', () => {
  const r = compare(base), p = r.paths.buyFirst;
  near(p.fromSavings, 138000); near(p.upFront, 141000); near(p.shortBy, 81000);
  near(p.overlapMonthly, 1900 + r.newMonthly + 250 + 150);
  near(p.total, (1900 + 400) * 3 + 35000 + 3000 + 18000 + r.newMonthly * 12);
});

test('buy first with a borrowed down payment adds interest and fees, repaid at sale', () => {
  const r = compare({ ...base, downSource: 'borrow' }), p = r.paths.buyFirst;
  near(p.borrowed, 120000); near(r.borrowInterest, 900);
  near(p.upFront, 18000 + 3000 + 1500);
  near(p.overlapMonthly, 1900 + r.newMonthly + 400 + 900);
  near(p.leftFromSale, r.proceeds - 120000);
  near(p.total, (1900 + 400 + 900) * 3 + 35000 + 3000 + 18000 + 1500 + r.newMonthly * 12);
});

test('rental month applies vacancy, management and yearly rent increases', () => {
  const y1 = rentalMonth(base, 1);
  near(y1.collected, 2470); near(y1.management, 197.6);
  near(y1.cashFlow, 2470 - 197.6 - 1900 - 150 - 100);
  near(rentalMonth(base, 2).rent, 2678);
});

test('keep and rent: equity and cash flow at 1, 5 and 10 years', () => {
  const r = compare(base), k = r.paths.keepRent;
  assert.deepEqual(k.projections.map(p => p.years), [1, 5, 10]);
  const ten = k.projections[2];
  near(ten.homeValue, 500000 * 1.03 ** 10);
  near(ten.equity, ten.homeValue - balanceAfter(200000, 4, 1500, 120));
  near(ten.equityAfterSelling, ten.homeValue * 0.93 - ten.balance);
  let cum = 0; for (let y = 1; y <= 5; y++) cum += rentalMonth(base, y).cashFlow * 12;
  near(k.projections[1].cumulativeCashFlow, cum, 0.001);
  near(k.projections[0].yearCashFlow, rentalMonth(base, 1).cashFlow * 12);
  near(k.total, 18000 + 3000 + r.newMonthly * 12 - rentalMonth(base, 1).cashFlow * 12);
  near(k.overlapMonthly, r.newMonthly - rentalMonth(base, 1).cashFlow);
});

test('lender example uses 75% of rent against the full payment', () => {
  const a = compare(base).lenderExample;
  near(a.counted, 1950); near(a.net, 50); assert.equal(a.addedToDebts, 0);
  const b = compare({ ...base, rent: 2000 }).lenderExample;
  near(b.addedToDebts, 400);
});

test('underwater sale: proceeds can be negative and nothing is drawn from them', () => {
  const r = compare({ ...base, value: 200000 });
  assert.ok(r.proceeds < 0);
  assert.equal(r.paths.sellFirst.fromSale, 0);
  near(r.paths.sellFirst.fromSavings, 138000);
});

test('saved snapshots are cleaned before use', () => {
  const fields = Object.fromEntries(Object.keys(FIELDS).map(k => [k, String(base[k])]));
  const ok = cleanSnapshot({ version: 1, fields: { ...fields, downSource: 'borrow' } });
  assert.equal(ok.fields.price, '600000'); assert.equal(ok.fields.downSource, 'borrow');
  const bad = cleanSnapshot({ version: 1, fields: { ...fields, price: '<b>', newRate: '99', downSource: 'x' } });
  assert.equal(bad.fields.price, ''); assert.equal(bad.fields.newRate, ''); assert.equal(bad.fields.downSource, 'cash');
  assert.equal(cleanSnapshot({ version: 2, fields }), null);
  assert.equal(parseSnapshot('{not json'), null);
  assert.equal(parseSnapshot('x'.repeat(7000)), null);
  assert.equal(parseSnapshot(JSON.stringify({ version: 1, fields })).fields.rent, '2600');
});

test('page keeps noindex, labels estimates and has no live-rate hookups', () => {
  const html = fs.readFileSync('dist/buy-before-you-sell/index.html', 'utf8');
  assert.match(html, /<meta name="robots" content="noindex/);
  assert.match(html, /not a loan offer/i);
  assert.match(html, /connect-src 'none'/);
  assert.doesNotMatch(html, /style="/);
  assert.doesNotMatch(html, /<script(?![^>]*(type="module" src=|type="application\/ld\+json"))/);
  for (const name of Object.keys(FIELDS)) assert.match(html, new RegExp(`name="${name}"`), name);
  for (const route of ['learn/buying-before-you-sell', 'learn/keeping-your-home-as-a-rental', 'learn']) {
    const page = fs.readFileSync(`dist/${route}/index.html`, 'utf8');
    assert.match(page, /<meta name="robots" content="noindex/, route);
    assert.doesNotMatch(page, /style="/, route);
  }
});
