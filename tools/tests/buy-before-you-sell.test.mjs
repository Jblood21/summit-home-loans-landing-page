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

test('underwater sale: the shortfall is part of the cash needed when the sale closes first', () => {
  // Worked by hand. Payoff after three payments at 3.5% (200,000 -> 199,083.33 -> 198,163.99 -> 197,241.97);
  // selling costs 7% of 150,000 = 10,500; 197,241.97 + 10,500 - 150,000 = 57,741.97 short.
  const r = compare({ ...base, value: 150000, currentRate: 3.5, newRate: 6.5 });
  near(r.balanceAtSale, 197241.97); near(r.proceeds, -57741.97); near(r.saleShortfall, 57741.97);
  const { sellFirst, contingent, buyFirst, keepRent } = r.paths;
  // Down 120,000 + closing 18,000 + shortfall + two moves (6,000) or one (3,000).
  near(sellFirst.upFront, 201741.97); near(sellFirst.shortBy, 141741.97);
  near(contingent.upFront, 198741.97); near(contingent.shortBy, 138741.97);
  // Buying first, the shortfall comes due later, at the sale. Keeping the home never triggers it.
  near(buyFirst.upFront, 141000); near(buyFirst.leftFromSale, -57741.97);
  near(keepRent.upFront, 141000);
  // Selling costs are already in the totals, so the shortfall isn't added there a second time.
  near(sellFirst.total, 1900 * 3 + 10500 + 6000 + 2450 * 2 + 18000 + r.newMonthly * 7);
  const b = compare({ ...base, value: 150000, currentRate: 3.5, downSource: 'borrow' }).paths.buyFirst;
  near(b.upFront, 18000 + 3000 + 1500); near(b.leftFromSale, -177741.97);
});

test('cash needed moves dollar for dollar with the sale price through break-even', () => {
  const at = value => compare({ ...base, value, balance: 93000, currentRate: 0, currentPI: 0, saleMonths: 0 });
  // 7% selling costs: 100,000 nets 93,000, exactly the payoff.
  near(at(100000).proceeds, 0); near(at(100000).saleShortfall, 0);
  near(at(100000).paths.sellFirst.upFront, 144000);
  near(at(90000).paths.sellFirst.upFront, 144000 + 9300);
  near(at(110000).paths.sellFirst.upFront, 144000 - 9300);
  assert.equal(compare(base).saleShortfall, 0);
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

test('dollar fields take typed amounts, and the tool has a submit button', () => {
  const pages = {
    'buy-before-you-sell': ['value', 'balance', 'currentPI', 'currentEscrow', 'price', 'newEscrow', 'newHOA', 'cash', 'moveCost', 'borrowFees', 'utilities', 'upkeep', 'tempRent', 'storage', 'contingentExtra', 'rent', 'rentalOther'],
    'first-time-buyers': ['price', 'cost', 'help'],
    'compare-loan-estimates': ['payment-a', 'payment-b', 'fees-a', 'fees-b', 'cash-a', 'cash-b'],
    invest: ['rent', 'housing', 'allowance']
  };
  for (const [route, names] of Object.entries(pages)) {
    const html = fs.readFileSync(`dist/${route}/index.html`, 'utf8');
    assert.match(html, /<script type="module" src="\/money-input\.mjs"><\/script>/, route);
    for (const name of names) assert.match(html, new RegExp(`<input name="${name}" type="text"[^>]* data-money[ >]`), `${route} ${name}`);
  }
  const html = fs.readFileSync('dist/buy-before-you-sell/index.html', 'utf8');
  assert.match(html, /<button class="move-button" type="submit">/);
  for (const name of ['currentRate', 'saleMonths', 'sellPct', 'valueGrowth']) assert.match(html, new RegExp(`name="${name}" type="number"`));
});

test('money fields clean what people type and never drop a minus sign', async () => {
  const saved = { document: globalThis.document, HTMLInputElement: globalThis.HTMLInputElement };
  let onInput;
  class Field {
    constructor(money) { this.dataset = { money }; this.value = ''; }
    hasAttribute(k) { return k === 'data-money' || this[k] !== undefined; }
    removeAttribute(k) { delete this[k]; }
  }
  globalThis.HTMLInputElement = Field;
  globalThis.document = { addEventListener: (_, fn) => { onInput = fn; } };
  try {
    await import('../../dist/money-input.mjs');
    const type = (value, field = new Field('')) => { field.value = value; onInput({ target: field }); return field; };
    const valid = f => f.pattern === undefined || new RegExp(`^(?:${f.pattern})$`).test(f.value);
    for (const [typed, want] of [['450k', '450000'], ['$450,000', '450000'], ['2,100.50', '2100.50'], ['', '']]) {
      const f = type(typed); assert.equal(f.value, want); assert.ok(valid(f), typed);
    }
    for (const typed of ['-20000', '-$20,000', '$-20,000', '−20k']) {
      const plain = type(typed); assert.equal(plain.value, '-20000', typed); assert.equal(valid(plain), false);
      const signed = type(typed, new Field('signed')); assert.equal(signed.value, '-20000'); assert.ok(valid(signed));
    }
    assert.equal(valid(type('-', new Field('signed'))), false);
    const fixed = type('500', type('-500')); assert.equal(fixed.pattern, undefined); assert.equal(fixed.title, undefined);
  } finally { Object.assign(globalThis, saved); if (saved.document === undefined) delete globalThis.document; }
});
