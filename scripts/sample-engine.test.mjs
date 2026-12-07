import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSampleQuote, sampleProducts } from '../dist/mortgage-rates/sample-engine.mjs';

const at = new Date('2026-12-07T22:20:00Z');
const loan = (product, downMode = 'percent', downValue = sampleProducts[product].downPct) => ({ product, downMode, downValue });
const input = (override = {}) => ({ purpose: 'purchase', price: 400000, refiAmount: null, term: 30,
  zip: '84037', county: 'Davis County', fico: null, annualTax: 2400, annualInsurance: 1200, monthlyHoa: 0,
  loans: [loan('FHA35')], ...override });
const refiOptions = ['REFI_LOW_RATE','REFI_BALANCED','REFI_LOW_COST'].map((key) => loan(key));

test('returns one or three options in the supplied order, with only a generation timestamp', () => {
  const one = makeSampleQuote(input(), at);
  const three = makeSampleQuote(input({loans: [loan('CONV5'), loan('FHA35'), loan('CONV3')]}), at);
  assert.equal(one.options.length, 1);
  assert.deepEqual(three.options.map((o) => o.product), ['CONV5','FHA35','CONV3']);
  assert.equal(three.generatedAt, '2026-12-07T22:20:00.000Z');
  assert.equal(three.isSample, true);
  assert.equal(three.effectiveAt, undefined);
});

test('equivalent down amounts match; FHA upfront insurance is financed with cash for any fraction', () => {
  const [pct] = makeSampleQuote(input({loans:[loan('FHA35','percent',3.5)]}),at).options;
  const [dollars] = makeSampleQuote(input({loans:[loan('FHA35','dollars',14000)]}),at).options;
  assert.deepEqual(dollars,pct);
  assert.deepEqual([pct.downPayment,pct.downPct,pct.baseLoan,pct.upfrontMi,pct.financedLoan], [14000,3.5,386000,6755,392755]);
  assert.ok(pct.monthlyMi > 0);
  assert.equal(pct.cashToClose, Math.round((pct.downPayment + pct.points + pct.feesTotal) * 100) / 100);
  const [fraction] = makeSampleQuote(input({price:400100}),at).options;
  assert.equal(fraction.upfrontMi,6756.69);
  assert.equal(fraction.financedUpfrontMi,6756);
  assert.equal(fraction.upfrontMiCash,.69);
  const [custom] = makeSampleQuote(input({loans:[loan('CONV_CUSTOM','dollars',100000)]}),at).options;
  assert.deepEqual([custom.downPct,custom.baseLoan,custom.monthlyMi,custom.upfrontMi],[25,300000,0,0]);
});

test('shorter term recalculates amortization and regular-period APR reconciles to discounted payments', () => {
  const req = input({loans:[loan('CONV_CUSTOM','percent',25)]});
  const [long] = makeSampleQuote(req,at).options;
  const [short] = makeSampleQuote({...req,term:15},at).options;
  assert.ok(short.monthlyPi > long.monthlyPi);
  assert.ok(short.ratePct < long.ratePct);
  for (const [row, months] of [[long,360],[short,180]]) {
    assert.ok(row.aprPct > row.ratePct);
    const mo = row.aprPct / 1200;
    const pv = row.monthlyPi * (1 - (1 + mo) ** -months) / mo;
    const amountFinanced = row.financedLoan - row.points - row.fees.filter((x)=>x.aprCharge).reduce((s,x)=>s+x.amount,0);
    assert.ok(Math.abs(pv - amountFinanced) < 55);
  }
});

test('refinance uses one principal and illustrates the note-rate, payment and point trade-off', () => {
  const q = makeSampleQuote(input({purpose:'refinance',refiAmount:310000,loans:refiOptions}),at);
  const [low,mid,high] = q.options;
  assert.ok(low.ratePct < mid.ratePct && mid.ratePct < high.ratePct);
  assert.ok(low.points > mid.points && mid.points > high.points);
  assert.ok(low.monthlyPi < mid.monthlyPi && mid.monthlyPi < high.monthlyPi);
  assert.ok(low.cashToClose > mid.cashToClose && mid.cashToClose > high.cashToClose);
  assert.ok(q.options.every((r)=>r.financedLoan===310000 && r.downPayment===0 && r.monthlyMi===0 && r.aprPct>r.ratePct));
});

test('missing monthly costs are unknown, not zero; observed zero can yield complete full payment', () => {
  const q = makeSampleQuote(input({annualTax:null,annualInsurance:0,monthlyHoa:null,county:null}),at);
  const [row] = q.options;
  assert.deepEqual(q.missingMonthlyCosts,['annualTax','monthlyHoa']);
  assert.equal(row.monthlyTotal,null);
  assert.equal(row.monthlyTax,null);
  assert.equal(row.monthlyHoa,null);
  assert.equal(row.monthlyInsurance,0);
  assert.equal(row.monthlyKnownTotal,Math.round((row.monthlyPi+row.monthlyMi)*100)/100);
  const full=makeSampleQuote(input(),at).options[0];
  assert.equal(full.monthlyTotal,full.monthlyKnownTotal);
  assert.ok(full.monthlyTotal > row.monthlyKnownTotal);
});

test('refuses invalid amounts, mismatched purpose, guessed terms, duplicate or too many products', () => {
  for (const override of [{price:Infinity},{term:25},{zip:'1234'},{fico:'740'},{annualTax:-10},{loans:[]},{loans:Array(1)},
    {loans:[loan('CONV3'),loan('CONV3')]},{loans:[...refiOptions,loan('CONV3')]},{loans:[loan('REFI_LOW_RATE')]},
    {loans:[loan('FHA35','percent',2)]},{loans:[loan('CONV5','dollars',400000)]},
    {purpose:'refinance',refiAmount:500000,loans:refiOptions}]) assert.throws(()=>makeSampleQuote(input(override),at),RangeError);
});
