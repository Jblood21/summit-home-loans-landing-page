import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSnapshot, quote } from '../src/quote.mjs';

const at = new Date('2026-12-07T18:00:00Z');
const input = (override = {}) => ({ countyFips: '49011', price: 400000, fico: 740,
  propertyType: 'single-family', occupancy: 'primary', units: 1, firstTimeBuyer: true,
  annualTax: 2400, annualInsurance: 1200, monthlyHoa: 25, ...override });
const fees = () => [
  { label: 'Title services', category: 'title', amount: 650, aprCharge: false },
  { label: 'Lender charge', category: 'lender', amount: 800, aprCharge: true },
  { label: 'Recording', category: 'recording', amount: 40, aprCharge: false },
];
const record = (product, override = {}) => ({ product, countyFips: '49011', propertyType: 'single-family',
  minFico: 720, maxFico: 759, minBaseLoan: 100000, maxBaseLoan: 750000,
  maxLtv: { FHA35: 96.5, CONV3: 97, CONV5: 95 }[product], requireFirstTimeBuyer: product === 'CONV3',
  ratePct: { FHA35: 5.5, CONV3: 6, CONV5: 6 }[product], pointsPct: 1,
  mi: product === 'FHA35' ? { annualPct: .55, months: 360, basis: 'scheduled-average', upfrontPct: 1.75, financeUpfront: true } :
    { annualPct: .50, months: 96, basis: 'original-base', upfrontPct: 0, financeUpfront: false },
  fees: fees(), ...override });
const snapshot = (records = ['FHA35', 'CONV3', 'CONV5'].map(x => record(x)), override = {}) => ({
  id: 'TEST-fixture-dec-7', mode: 'test', sourceRef: 'synthetic values for automated fixture only', reviewedBy: 'test-fixture',
  effectiveAt: '2026-12-07T16:00:00Z', expiresAt: '2026-12-08T00:00:00Z', lockDays: 30, records, ...override,
});

test('prices only matched 30-year purchase scenarios and returns expected line items', () => {
  const snap = snapshot(); assert.equal(validateSnapshot(snap), snap);
  const q = quote(snap, input(), at);
  assert.deepEqual([q.status, q.lockDays, q.expiresAt], ['available', 30, snap.expiresAt]);
  assert.deepEqual(q.options.map(x => x.product), ['FHA35', 'CONV3', 'CONV5']);
  const [fha, conv3, conv5] = q.options;
  assert.deepEqual([fha.downPayment, fha.baseLoan, fha.upfrontMi, fha.financedLoan], [14000, 386000, 6755, 392755]);
  assert.equal(fha.monthlyPi, 2230.02);
  assert.equal(fha.monthlyMi, 175.84);
  assert.equal(fha.monthlyTotal, 2730.86);
  assert.equal(fha.cashToClose, 19350);
  assert.equal(conv3.downPayment, 12000);
  assert.deepEqual([conv5.baseLoan, conv5.upfrontMi, conv5.monthlyPi, conv5.monthlyMi, conv5.monthlyTotal, conv5.cashToClose],
    [380000, 0, 2278.29, 158.33, 2761.62, 25290]);
  assert.equal(q.options[0].fees.length, 3);
  assert.equal(q.options[0].feesTotal, 1490);
  assert.ok(fha.aprPct > fha.ratePct);
  assert.ok(conv5.aprPct > conv5.ratePct);
});

test('APR discounts the scheduled conventional MI stream, points and APR fees only', () => {
  const [option] = quote(snapshot([record('CONV5')]), input(), at).options;
  const i = option.aprPct / 1200;
  let pv = 0;
  for (let month = 1; month <= 360; month++) pv += (option.monthlyPi + (month <= 96 ? option.monthlyMi : 0)) / (1 + i) ** month;
  assert.ok(Math.abs(pv - (option.financedLoan - option.points - 800)) < 60, 'APR rounding is within half of its 0.001% reporting increment');
  const shorter = record('CONV5'); shorter.mi.months = 12;
  assert.ok(quote(snapshot([shorter]), input(), at).options[0].aprPct < option.aprPct);
  const biggerCost = record('CONV5'); biggerCost.fees[0].amount += 500;
  assert.equal(quote(snapshot([biggerCost]), input(), at).options[0].aprPct, option.aprPct);
});

test('FHA upfront premium when paid in cash does not enter loan principal; fractional financed remainder is cash', () => {
  const fha = record('FHA35'); fha.mi.financeUpfront = false;
  const [cash] = quote(snapshot([fha]), input(), at).options;
  assert.equal(cash.financedLoan, cash.baseLoan);
  assert.equal(cash.cashToClose, 26105);
  const [fraction] = quote(snapshot([record('FHA35')]), input({ price: 400100 }), at).options;
  assert.equal(fraction.upfrontMi, 6756.69);
  assert.equal(fraction.financedUpfrontMi, 6756);
  assert.equal(fraction.upfrontMiCash, .69);
});

test('positive and explicit scope: first-time buyer gate, unsupported occupancy/units, no nearest county, FICO, property, or lending amount', () => {
  assert.deepEqual(quote(snapshot(), input({ firstTimeBuyer: false }), at).options.map(o => o.product), ['FHA35','CONV5']);
  for (const details of [{ occupancy:'investment' },{ units:2 },{ countyFips:'49057' },{ fico:760 },{ fico:719 },
    { propertyType:'condo' },{ price:999999 },{ termMonths:180 },{ purpose:'refinance' }]) {
    assert.deepEqual(quote(snapshot(), input(details), at).options, [], JSON.stringify(details));
  }
  assert.equal(quote(snapshot(), input({ fico:720 }), at).options.length, 3);
  assert.equal(quote(snapshot(), input({ fico:759 }), at).options.length, 3);
  assert.deepEqual(quote(snapshot([record('FHA35',{maxLtv:96.49})]), input(), at).options, []);
});

test('bands with matching endpoints overlap and withhold all options, without withholding non-overlapping times', () => {
  const ambiguous = snapshot([record('CONV5'), record('CONV5',{minFico:740,maxFico:770}), record('FHA35')]);
  assert.deepEqual(quote(ambiguous, input(), at), {status:'unavailable',reason:'ambiguous-pricing',options:[]});
  assert.deepEqual(quote(ambiguous, input({fico:739}), at).options.map(o => o.product), ['FHA35','CONV5']);
});

test('strict date and input failures return no numbers', () => {
  const s = snapshot();
  assert.equal(quote(s,input(),new Date(s.effectiveAt)).status,'available');
  assert.equal(quote(s,input(),new Date(s.expiresAt)).reason,'expired');
  assert.equal(quote(s,input(),new Date('2026-12-07T15:00:00Z')).reason,'not-yet-effective');
  assert.equal(quote(s,input(),new Date('bogus')).reason,'invalid-time');
  for (const details of [{ price:'400000' }, { price:Infinity }, { fico:740.1 }, { annualTax:NaN }, { annualInsurance:undefined },
    { monthlyHoa:-1 }, { monthlyHoa:20.001 }, { firstTimeBuyer:'yes' }, { countyFips:49011 }, { units:'1' }]) {
    assert.deepEqual(quote(s,input(details),at).options, []);
  }
  for (const bad of [snapshot(undefined,{ effectiveAt:'2026-02-30T16:00:00Z' }), snapshot(undefined,{ effectiveAt:'2026-12-07' }), snapshot(undefined,{ reviewedBy:' ' })]) {
    assert.throws(() => validateSnapshot(bad), /Invalid pricing snapshot/);
    assert.equal(quote(bad,input(),at).reason,'invalid-snapshot');
  }
});

test('required fees and MI cannot be inferred; explicit zero fees are valid', () => {
  for (const row of [record('CONV5',{ fees:fees().slice(1) }), record('CONV5',{ fees:[...fees(), fees()[0]] }), record('CONV5',{ pointsPct:-1 }),
    record('FHA35',{mi:undefined}), record('CONV5',{mi:{annualPct:.25,months:72,basis:'original-base',upfrontPct:1,financeUpfront:false}})]) {
    assert.throws(() => validateSnapshot(snapshot([row])), /Invalid pricing snapshot/);
    assert.deepEqual(quote(snapshot([row]),input(),at).options,[]);
  }
  const zero = fees().map(x => ({...x, amount:0}));
  assert.equal(quote(snapshot([record('CONV5',{fees:zero})]),input(),at).options[0].feesTotal,0);
});

test('rate-per-thousand title fees respond to applicable geography pricing basis and flow into cash/APR', () => {
  const conv = record('CONV5');
  conv.fees[0] = {...conv.fees[0], amount: 100, perThousand: 2.5, basis: 'purchase-price', aprCharge: true};
  const s = snapshot([conv]);
  const [small] = quote(s, input(), at).options;
  const [large] = quote(s, input({price:500000}), at).options;
  assert.equal(small.fees[0].amount, 1100);
  assert.equal(large.fees[0].amount, 1350);
  assert.equal(small.fees[0].flatAmount, 100);
  assert.equal(small.cashToClose, 25740);
  const noApr = structuredClone(conv); noApr.fees[0].aprCharge = false;
  const [notApr] = quote(snapshot([noApr]), input(), at).options;
  assert.equal(notApr.cashToClose, small.cashToClose);
  assert.ok(small.aprPct > notApr.aprPct);
  const fha = record('FHA35');
  fha.fees[0] = {...fha.fees[0], amount:0, perThousand:2.5,basis:'base-loan'};
  const [base] = quote(snapshot([fha]),input(),at).options;
  assert.equal(base.fees[0].amount, 965);
  fha.fees[0].basis = 'note-balance';
  const [note] = quote(snapshot([fha]),input(),at).options;
  assert.equal(note.fees[0].amount, 981.89);
});

test('incomplete fee formulas, missing high-LTV MI and disabled CONV3 first-timer requirements fail closed', () => {
  for (const update of [{perThousand:2}, {basis:'base-loan'}, {perThousand:-2,basis:'base-loan'},
    {perThousand:'2',basis:'base-loan'}, {perThousand:2,basis:'market-value'}, {perThousand:undefined,basis:'base-loan'}]) {
    const bad = record('CONV5'); Object.assign(bad.fees[0],update);
    assert.throws(() => validateSnapshot(snapshot([bad])), /fee formula/);
    assert.deepEqual(quote(snapshot([bad]),input(),at).options, []);
  }
  const noMi = record('CONV5'); noMi.mi.annualPct = noMi.mi.months = 0;
  assert.throws(() => validateSnapshot(snapshot([noMi])), /conventional MI/);
  const ungated = record('CONV3',{requireFirstTimeBuyer:false});
  assert.throws(() => validateSnapshot(snapshot([ungated])), /first-time eligibility/);
  assert.deepEqual(quote(snapshot([ungated]),input({firstTimeBuyer:false}),at).options, []);
});
