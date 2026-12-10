import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSampleQuote, purchasePrograms, fhaAnnualMip } from '../dist/mortgage-rates/sample-engine.mjs';

const at = new Date('2026-12-07T22:20:00Z');
const input = (override = {}) => ({ purpose: 'purchase', price: 400000, refiAmount: null, term: 30,
  zip: '84037', county: 'Davis County', fico: null, annualTax: 2400, annualInsurance: 1200, monthlyHoa: 0,
  program: 'FHA35', downMode: 'percent', downValue: 3.5, ...override });
const balanced = (override) => makeSampleQuote(input(override), at).options[1];

test('every program and a refinance return lower rate, balanced and lower cost, in that order, with only a generation timestamp', () => {
  assert.deepEqual(purchasePrograms, ['FHA35','CONV3','CONV5']);
  const ladders = {
    FHA35: [[5,2],[5.375,.875],[5.875,0]], CONV3: [[5.5,1.875],[5.875,.75],[6.375,0]], CONV5: [[5.375,1.75],[5.75,.625],[6.25,0]],
    refinance: [[5.25,1.875],[5.625,.75],[6.125,0]],
  };
  for (const [key, ladder] of Object.entries(ladders)) {
    const q = makeSampleQuote(key === 'refinance' ? input({purpose:key,refiAmount:310000}) : input({program:key,downValue:5}), at);
    assert.deepEqual(q.options.map((o) => [o.role,o.label]), [['lower-rate','Lower rate'],['balanced','Balanced'],['lower-cost','Lower cost']]);
    assert.deepEqual(q.options.map((o) => [o.ratePct,o.pointsPct]), ladder);
    assert.equal(new Set(q.options.map((o) => o.downPayment + '/' + o.baseLoan)).size, 1);
    assert.equal(q.program, {FHA35:'FHA',refinance:null}[key] === undefined ? 'Conventional' : {FHA35:'FHA',refinance:null}[key]);
    assert.equal(q.generatedAt, '2026-12-07T22:20:00.000Z');
    assert.equal(q.isSample, true);
    assert.equal(q.effectiveAt, undefined);
  }
});

test('FHA annual premium follows HUD Mortgagee Letter 2023-05 on both sides of every line', () => {
  const base = 726200, over = 726200.01;
  const table = [ // base, LTV, term in months, annual %, payments it lasts
    [base,.9,360,.5,132],[base,.9001,360,.5,360],[base,.95,360,.5,360],[base,.9501,360,.55,360],
    [over,.9,360,.7,132],[over,.9001,360,.7,360],[over,.95,360,.7,360],[over,.9501,360,.75,360],
    [base,.9,180,.15,132],[base,.9001,180,.4,180],
    [over,.78,180,.15,132],[over,.7801,180,.4,132],[over,.9,180,.4,132],[over,.9001,180,.65,180],
    [base,.95,240,.5,240],[base,.9,120,.15,120],
  ];
  for (const [amount, ltv, months, annualPct, lasts] of table) {
    const r = fhaAnnualMip(amount, ltv, months);
    assert.ok(Math.abs(r.annualPct - annualPct) < 1e-12, `${amount} ${ltv} ${months}: ${r.annualPct}`);
    assert.equal(r.months, lasts, `${amount} ${ltv} ${months}`);
  }
  // Through the engine: $400,000 at exactly 95% and one dollar over.
  assert.equal(balanced({downMode:'dollars',downValue:20000}).monthlyMi, 157.34);
  assert.equal(balanced({downMode:'dollars',downValue:19999}).monthlyMi, 173.08);
  assert.equal(balanced({downMode:'dollars',downValue:40000}).monthlyMiMonths, 132);
  assert.equal(balanced({downMode:'dollars',downValue:39999}).monthlyMiMonths, 360);
});

test('equivalent down amounts match; FHA upfront insurance is financed with cash for any fraction', () => {
  const pct = balanced();
  const dollars = balanced({downMode:'dollars',downValue:14000});
  assert.deepEqual(dollars,pct);
  assert.deepEqual([pct.downPayment,pct.downPct,pct.baseLoan,pct.upfrontMi,pct.financedLoan], [14000,3.5,386000,6755,392755]);
  assert.ok(pct.monthlyMi > 0);
  assert.equal(pct.cashToClose, Math.round((pct.downPayment + pct.points + pct.feesTotal) * 100) / 100);
  const fraction = balanced({price:400100});
  assert.equal(fraction.upfrontMi,6756.69);
  assert.equal(fraction.financedUpfrontMi,6756);
  assert.equal(fraction.upfrontMiCash,.69);
  const custom = balanced({program:'CONV5',downMode:'dollars',downValue:100000});
  assert.deepEqual([custom.downPct,custom.baseLoan,custom.monthlyMi,custom.upfrontMi],[25,300000,0,0]);
});

test('shorter term recalculates amortization and regular-period APR reconciles to discounted payments', () => {
  const long = balanced({program:'CONV5',downValue:25});
  const short = balanced({program:'CONV5',downValue:25,term:15});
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
  const q = makeSampleQuote(input({purpose:'refinance',refiAmount:310000}),at);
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

test('refuses invalid input and names the field, so the form can show the message there', () => {
  for (const [override, field] of [[{price:Infinity},'price'],[{price:400000.555},'price'],[{term:25},'term'],[{zip:'1234'},'zip'],[{fico:'740'}],
    [{annualTax:-10},'annualTax'],[{monthlyHoa:100001},'monthlyHoa'],[{program:undefined},'program'],[{program:'REFI_LOW_RATE'},'program'],
    [{program:'CONV_CUSTOM'},'program'],[{downValue:2},'down'],[{program:'CONV5',downMode:'dollars',downValue:400000},'down'],
    [{purpose:'refinance',refiAmount:500000},'refiAmount'],[{purpose:'refinance',refiAmount:1500},'refiAmount']])
    assert.throws(()=>makeSampleQuote(input(override),at),(e)=>e instanceof RangeError && e.field===field,JSON.stringify(override));
  assert.throws(()=>makeSampleQuote(input({annualInsurance:-1}),at),
    {message:'Enter taxes, insurance and dues as 0 or more, or leave them blank if you don’t know.'});
});
