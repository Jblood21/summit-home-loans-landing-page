import {creditBands} from './quote-report.mjs';
// Private design sample only. These fixed teaching assumptions are fictitious and not market pricing.
export const sampleProducts = Object.freeze({
  FHA35: Object.freeze({ label: 'FHA', downPct: 3.5, purpose: 'purchase' }),
  CONV3: Object.freeze({ label: 'Conventional 3% minimum', downPct: 3, purpose: 'purchase' }),
  CONV5: Object.freeze({ label: 'Conventional 5% minimum', downPct: 5, purpose: 'purchase' }),
  CONV_CUSTOM: Object.freeze({ label: 'Conventional custom', downPct: 10, purpose: 'purchase' }),
  REFI_LOW_RATE: Object.freeze({ label: 'Lower rate, higher points', downPct: 0, purpose: 'refinance' }),
  REFI_BALANCED: Object.freeze({ label: 'Middle rate and points', downPct: 0, purpose: 'refinance' }),
  REFI_LOW_COST: Object.freeze({ label: 'Higher rate, no points', downPct: 0, purpose: 'refinance' }),
});
const scenarios = Object.freeze({
  FHA35: { rate: 5.375, points: .875, minDown: 3.5 }, CONV3: { rate: 5.875, points: .75, minDown: 3 },
  CONV5: { rate: 5.75, points: .625, minDown: 5 }, CONV_CUSTOM: { rate: 5.625, points: .5, minDown: 3 },
  REFI_LOW_RATE: { rate: 5.25, points: 1.875 }, REFI_BALANCED: { rate: 5.625, points: .75 },
  REFI_LOW_COST: { rate: 6.125, points: 0 },
});
const costKeys = ['annualTax', 'annualInsurance', 'monthlyHoa'];
const allowedTerms = new Set([10, 15, 20, 30]);
const num = (v, low, high) => typeof v === 'number' && Number.isFinite(v) && v >= low && v <= high;
const cents = (v) => Math.round((v + Math.sign(v) * Number.EPSILON * Math.max(1, Math.abs(v))) * 100) / 100;
const missing = (v) => v === null || v === undefined;
const isMoney = (v, low, high) => num(v, low, high) && Math.abs(v - cents(v)) < 1e-7;
const error = (message) => { throw new RangeError(message); };

function minDown(price, pct) {
  return Math.ceil((price * pct - 1e-8)) / 100;
}

function pmt(principal, ratePct, months) {
  const r = ratePct / 1200;
  return cents(principal * r / -Math.expm1(-months * Math.log1p(r)));
}

function openingBalances(principal, ratePct, pi, months) {
  const result = [];
  let balance = principal;
  for (let i = 0; i < months; i++) {
    result.push(balance);
    balance = Math.max(0, cents(balance + cents(balance * ratePct / 1200) - pi));
  }
  return result;
}

function estimateMi({ fha, base, principal, ratePct, price, pi, months }) {
  const streams = Array(months).fill(0);
  const ltv = base / price;
  if (!fha && ltv <= .800000001) return streams;
  const balance = openingBalances(principal, ratePct, pi, months);
  if (!fha) {
    const sampleAnnual = ltv > .95 ? .68 : ltv > .9 ? .53 : .35;
    const firstMonth = cents(base * sampleAnnual / 1200);
    for (let i = 0; i < months && balance[i] > price * .78; i++) streams[i] = firstMonth;
    return streams;
  }
  const sampleAnnual = months <= 15 * 12 ? (ltv > .9 ? .4 : .15) : .55;
  const mipMonths = ltv <= .900000001 ? Math.min(132, months) : months;
  for (let start = 0; start < mipMonths; start += 12) {
    const year = balance.slice(start, start + 12);
    const average = year.reduce((sum, v) => sum + v, 0) / year.length;
    const mip = cents(average * base / principal * sampleAnnual / 1200);
    streams.fill(mip, start, Math.min(start + 12, mipMonths));
  }
  return streams;
}

function estimateApr(amountFinanced, monthlyPi, monthlyMi) {
  if (amountFinanced <= 0) error('The loan is too small for this sample fee structure. Try a higher loan amount.');
  const pv = (rate) => {
    const discount = 1 / (1 + rate);
    let total = 0, power = discount;
    for (const mi of monthlyMi) { total += power * (monthlyPi + mi); power *= discount; }
    return total;
  };
  let low = 0, high = 1;
  if (pv(low) < amountFinanced || pv(high) > amountFinanced) error('The sample APR cannot be estimated for these figures.');
  for (let i = 0; i < 75; i++) {
    const mid = (low + high) / 2;
    if (pv(mid) > amountFinanced) low = mid; else high = mid;
  }
  return Math.round((low + high) * 600000) / 1000;
}

function fixedSampleFees(price, base, refinance) {
  // Mock amounts, not title-company, county, lender or recording schedules.
  const mockTitle = refinance ? cents(500 + base / 1000 * .72) : cents(575 + price / 1000 * .86);
  return [
    { label: 'Lender fee', category: 'lender', amount: 1145, aprCharge: true },
    { label: 'Title and settlement fees', category: 'title', amount: mockTitle, aprCharge: false },
    { label: 'Recording fees', category: 'recording', amount: 105, aprCharge: false },
    { label: 'Appraisal estimate', category: 'other', amount: 550, aprCharge: false },
  ];
}

export function makeSampleQuote(data, now = new Date()) {
  if (!data || typeof data !== 'object') error('Add your loan details to see a sample.');
  const { purpose, price, refiAmount, zip, county = null, fico = null, creditBand = null, loans } = data;
  if (purpose !== 'purchase' && purpose !== 'refinance') error('Choose whether you’re buying or refinancing.');
  if (!isMoney(price, 1000, 100000000)) error(`Enter a ${purpose === 'purchase' ? 'purchase price' : 'home value'} of at least $1,000.`);
  const refi = purpose === 'refinance';
  if (refi && !isMoney(refiAmount, 1, price)) error('Enter a refinance loan amount greater than $0 and no higher than the home value.');
  const term = typeof data.term === 'string' && /^(?:10|15|20|30)$/.test(data.term) ? Number(data.term) : data.term;
  if (!allowedTerms.has(term)) error('Choose a 10-, 15-, 20-, or 30-year term to compare payments.');
  if (typeof zip !== 'string' || !/^\d{5}$/.test(zip)) error('Enter a five-digit property ZIP code.');
  if (county !== null && (typeof county !== 'string' || county.length > 120 || !county.trim())) error('Choose a county or leave it blank.');
  if (fico !== null && (!num(fico, 300, 850) || !Number.isInteger(fico))) error('Enter a credit score from 300 to 850, or leave it blank.');
  if (creditBand !== null && !creditBands.includes(creditBand)) error('Choose one of the listed FICO ranges or select Not sure.');
  const missingMonthlyCosts = costKeys.filter((key) => missing(data[key]));
  if (!costKeys.every((key) => missing(data[key]) || isMoney(data[key], 0, key === 'monthlyHoa' ? 100000 : 1000000))) {
    error('Monthly cost inputs must be valid nonnegative amounts, or left blank if unknown.');
  }
  if (!Array.isArray(loans) || loans.length < 1 || loans.length > 3) error('Choose between one and three loans to compare.');
  if (!Array.from(loans).every((loan) => loan && Object.hasOwn(sampleProducts, loan.product) && sampleProducts[loan.product].purpose === purpose)) {
    error('Choose loan options that match whether you’re buying or refinancing.');
  }
  if (new Set(loans.map(({ product }) => product)).size !== loans.length) error('Choose a different product for each loan option.');
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) error('The sample could not record its generation time.');
  const monthlyTax = missing(data.annualTax) ? null : cents(data.annualTax / 12);
  const monthlyInsurance = missing(data.annualInsurance) ? null : cents(data.annualInsurance / 12);
  const monthlyHoa = missing(data.monthlyHoa) ? null : data.monthlyHoa;
  const months = term * 12;

  const options = loans.map(({ product, downMode, downValue }) => {
    const plan = sampleProducts[product], scenario = scenarios[product];
    let downPayment = 0, downPct = 0;
    if (!refi) {
      if (!((downMode === 'percent' && num(downValue, 0, 99.99)) || (downMode === 'dollars' && isMoney(downValue, 0, price - .01)))) {
        error(`Enter a valid down payment for ${plan.label}.`);
      }
      if (downMode === 'percent' && downValue < scenario.minDown) error(`${plan.label} requires at least ${scenario.minDown}% down in this sample.`);
      downPayment = downMode === 'percent' ? Math.max(minDown(price, scenario.minDown), cents(price * downValue / 100)) : cents(downValue);
      if (downPayment >= price) error('Enter a down payment that is smaller than the purchase price.');
      if (downPayment < minDown(price, scenario.minDown)) error(`${plan.label} requires at least ${scenario.minDown}% down in this sample.`);
      downPct = Math.round(downPayment / price * 100000000) / 1000000;
    }
    const baseLoan = refi ? refiAmount : cents(price - downPayment);
    const fha = product === 'FHA35';
    const upfrontMi = fha ? cents(baseLoan * .0175) : 0;
    const financedUpfrontMi = Math.floor(upfrontMi);
    const upfrontMiCash = cents(upfrontMi - financedUpfrontMi);
    const financedLoan = cents(baseLoan + financedUpfrontMi);
    const ratePct = scenario.rate - (term === 15 ? .375 : term === 10 ? .5 : term === 20 ? .125 : 0);
    const monthlyPi = pmt(financedLoan, ratePct, months);
    const mi = estimateMi({ fha, base: baseLoan, principal: financedLoan, ratePct, price, pi: monthlyPi, months });
    const monthlyMi = mi[0];
    const fees = fixedSampleFees(price, baseLoan, refi);
    const points = cents(baseLoan * scenario.points / 100);
    const aprFees = fees.reduce((sum, fee) => sum + (fee.aprCharge ? fee.amount : 0), 0);
    const aprPct = estimateApr(cents(financedLoan - upfrontMi - points - aprFees), monthlyPi, mi);
    const monthlyKnownTotal = cents(monthlyPi + monthlyMi + (monthlyTax ?? 0) + (monthlyInsurance ?? 0) + (monthlyHoa ?? 0));
    const monthlyTotal = missingMonthlyCosts.length ? null : monthlyKnownTotal;
    const feesTotal = cents(fees.reduce((sum, fee) => sum + fee.amount, 0));
    const cashToClose = cents(downPayment + points + feesTotal + upfrontMiCash);
    return { product, label: plan.label, downPct, downPayment, baseLoan, upfrontMi, financedUpfrontMi, upfrontMiCash, financedLoan,
      ratePct, aprPct, monthlyPi, monthlyMi, monthlyMiMonths: mi.filter((amount) => amount > 0).length,
      monthlyTax, monthlyInsurance, monthlyHoa, monthlyTotal, monthlyKnownTotal,
      points, pointsPct: scenario.points, fees, feesTotal, cashToClose };
  });
  return { generatedAt: now.toISOString(), zip, county, purpose, price, term, creditBand, annualTax:data.annualTax??null, annualInsurance:data.annualInsurance??null, monthlyHoa, isSample: true, missingMonthlyCosts, options };
}
