import {creditBands,assumedCreditBand} from './quote-report.mjs';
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
// Programs a buyer can pick: the same ids the pricing service knows. CONV_CUSTOM stays above only because the lead
// form's list must match these ids; the form no longer offers it.
export const purchasePrograms = Object.freeze(['FHA35', 'CONV3', 'CONV5']);
// Every quote shows these three, in this order (Alan, 2026-12-09).
export const optionRoles = Object.freeze([
  Object.freeze({ role: 'lower-rate', label: 'Lower rate' }),
  Object.freeze({ role: 'balanced', label: 'Balanced' }),
  Object.freeze({ role: 'lower-cost', label: 'Lower cost' }),
]);
// [rate, points] for lower rate, balanced, lower cost. Fictitious. Each purchase program keeps its earlier sample price as
// "balanced"; the other two use the refinance sample's spacing (-0.375 rate for +1.125 points; +0.5 rate for no points).
const samplePrices = Object.freeze({
  FHA35: [[5, 2], [5.375, .875], [5.875, 0]],
  CONV3: [[5.5, 1.875], [5.875, .75], [6.375, 0]],
  CONV5: [[5.375, 1.75], [5.75, .625], [6.25, 0]],
  REFINANCE: [[5.25, 1.875], [5.625, .75], [6.125, 0]],
});
const refiProducts = ['REFI_LOW_RATE', 'REFI_BALANCED', 'REFI_LOW_COST'];
const costKeys = ['annualTax', 'annualInsurance', 'monthlyHoa'];
const allowedTerms = new Set([10, 15, 20, 30]);
const num = (v, low, high) => typeof v === 'number' && Number.isFinite(v) && v >= low && v <= high;
const cents = (v) => Math.round((v + Math.sign(v) * Number.EPSILON * Math.max(1, Math.abs(v))) * 100) / 100;
const missing = (v) => v === null || v === undefined;
const isMoney = (v, low, high) => num(v, low, high) && Math.abs(v - cents(v)) < 1e-7;
// `field` names the input that caused it, so the form can show the message there.
const error = (message, field) => { throw Object.assign(new RangeError(message), { field }); };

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

// FHA annual premium (percent) and how many payments it lasts: HUD Mortgagee Letter 2023-05, Appendix 1.0 (read 2026-12-09).
export function fhaAnnualMip(base, ltv, months) {
  const over = (limit) => ltv > limit + 1e-9;
  const large = base > 726200;
  const annualPct = months > 180
    ? (over(.95) ? .55 : .5) + (large ? .2 : 0)
    : large ? (over(.9) ? .65 : over(.78) ? .4 : .15) : (over(.9) ? .4 : .15);
  return { annualPct, months: over(.9) ? months : Math.min(132, months) };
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
  const { annualPct, months: mipMonths } = fhaAnnualMip(base, ltv, months);
  for (let start = 0; start < mipMonths; start += 12) {
    const year = balance.slice(start, start + 12);
    const average = year.reduce((sum, v) => sum + v, 0) / year.length;
    const mip = cents(average * base / principal * annualPct / 1200);
    streams.fill(mip, start, Math.min(start + 12, mipMonths));
  }
  return streams;
}

function estimateApr(amountFinanced, monthlyPi, monthlyMi, refi) {
  const field = refi ? 'refiAmount' : 'price';
  if (amountFinanced <= 0) error('The loan is too small for this sample fee structure. Try a higher loan amount.', field);
  const pv = (rate) => {
    const discount = 1 / (1 + rate);
    let total = 0, power = discount;
    for (const mi of monthlyMi) { total += power * (monthlyPi + mi); power *= discount; }
    return total;
  };
  let low = 0, high = 1;
  if (pv(low) < amountFinanced || pv(high) > amountFinanced) {
    error(`We can’t work out a sample APR from these numbers. Check the ${refi ? 'home value and loan amount' : 'price and down payment'}.`, field);
  }
  for (let i = 0; i < 75; i++) {
    const mid = (low + high) / 2;
    if (pv(mid) > amountFinanced) low = mid; else high = mid;
  }
  return Math.round((low + high) * 600000) / 1000;
}

// Stewart Title Guaranty, Utah Rate Manual effective April 10, 2023: basic schedule of charges.
// Coverage rounds up to the next $10,000; one underwriter's filed rates, other Utah underwriters differ.
// Bands above $2,000,000 are lower in the manual; this sample keeps the $18.50 band there.
export function utahBasicTitleCharge(coverage) {
  const units = Math.ceil(Math.max(coverage, 1) / 10000);
  const bands = [[1, 200], [9, 49], [10, 48], [30, 37.5], [Infinity, 18.5]];
  let left = units, total = 0;
  for (const [count, rate] of bands) {
    const used = Math.min(left, count);
    total += count === 1 ? (used ? rate : 0) : used * rate;
    left -= used;
    if (!left) break;
  }
  return Math.max(total, 230);
}

// Lender's extended loan policy: 66% of the basic schedule (60% on a refinance), rounded up to the dollar.
export function lendersTitlePolicy(loanAmount, refinance) {
  return Math.ceil(utahBasicTitleCharge(loanAmount) * (refinance ? .6 : .66) - 1e-9);
}

function fixedSampleFees(price, base, refinance, noteAmount = base) {
  // Fee list and amounts supplied by Summit (Dec 7, 2026). Title insurance follows Stewart's Utah manual.
  // APR flags follow Reg Z 12 CFR 1026.4: lender and lender-required closing-agent charges count (4(b)(3), 4(a)(2));
  // credit report, appraisal, title insurance/endorsements (4(c)(7)) and recording (4(e)) do not.
  const titleInsurance = lendersTitlePolicy(noteAmount, refinance);
  return [
    { label: 'Underwriting', category: 'lender', amount: 1225, aprCharge: true },
    { label: 'Credit report', category: 'other', amount: 133, aprCharge: false },
    { label: 'Appraisal', category: 'other', amount: 620, aprCharge: false },
    { label: 'Closing / escrow', category: 'title', amount: 325, aprCharge: true },
    { label: 'Endorsements', category: 'title', amount: 55, aprCharge: false },
    { label: 'Closing protection letter', category: 'title', amount: 25, aprCharge: true },
    { label: 'Wire / courier', category: 'title', amount: 25, aprCharge: true },
    { label: 'Recording', category: 'recording', amount: 90, aprCharge: false },
    { label: 'Lender’s title insurance', category: 'title', amount: titleInsurance, aprCharge: false },
  ];
}

export function makeSampleQuote(data, now = new Date()) {
  if (!data || typeof data !== 'object') error('Add your loan details to see a sample.');
  const { purpose, price, refiAmount, zip, county = null, fico = null, creditBand = null, program, downMode, downValue } = data;
  if (purpose !== 'purchase' && purpose !== 'refinance') error('Choose whether you’re buying or refinancing.');
  if (!isMoney(price, 1000, 100000000)) error(`Enter a ${purpose === 'purchase' ? 'purchase price' : 'home value'} of at least $1,000.`, 'price');
  const refi = purpose === 'refinance';
  if (refi && !isMoney(refiAmount, 1, price)) error('Enter a refinance loan amount greater than $0 and no higher than the home value.', 'refiAmount');
  const term = typeof data.term === 'string' && /^(?:10|15|20|30)$/.test(data.term) ? Number(data.term) : data.term;
  if (!allowedTerms.has(term)) error('Choose a 10-, 15-, 20-, or 30-year term to compare payments.', 'term');
  if (typeof zip !== 'string' || !/^\d{5}$/.test(zip)) error('Enter a five-digit property ZIP code.', 'zip');
  if (county !== null && (typeof county !== 'string' || county.length > 120 || !county.trim())) error('Choose a county or leave it blank.');
  if (fico !== null && (!num(fico, 300, 850) || !Number.isInteger(fico))) error('Enter a credit score from 300 to 850, or leave it blank.');
  if (creditBand !== null && !creditBands.includes(creditBand)) error('Choose one of the listed FICO ranges or select Not sure.', 'creditBand');
  const missingMonthlyCosts = costKeys.filter((key) => missing(data[key]));
  const badCost = costKeys.find((key) => !missing(data[key]) && !isMoney(data[key], 0, key === 'monthlyHoa' ? 100000 : 1000000));
  if (badCost) error('Enter taxes, insurance and dues as 0 or more, or leave them blank if you don’t know.', badCost);
  if (!refi && !purchasePrograms.includes(program)) error('Choose a loan program.', 'program');
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) error('The sample could not record its generation time.');
  const monthlyTax = missing(data.annualTax) ? null : cents(data.annualTax / 12);
  const monthlyInsurance = missing(data.annualInsurance) ? null : cents(data.annualInsurance / 12);
  const monthlyHoa = missing(data.monthlyHoa) ? null : data.monthlyHoa;
  const months = term * 12;

  // One program and one down payment for all three options.
  const fha = !refi && program === 'FHA35';
  let downPayment = 0, downPct = 0;
  if (!refi) {
    const { label, downPct: least } = sampleProducts[program];
    const tooLow = `${label} requires at least ${least}% down in this sample.`;
    if (!((downMode === 'percent' && num(downValue, 0, 99.99)) || (downMode === 'dollars' && isMoney(downValue, 0, price - .01)))) {
      error(`Enter a valid down payment for ${label}.`, 'down');
    }
    if (downMode === 'percent' && downValue < least) error(tooLow, 'down');
    downPayment = downMode === 'percent' ? Math.max(minDown(price, least), cents(price * downValue / 100)) : cents(downValue);
    if (downPayment >= price) error('Enter a down payment that is smaller than the purchase price.', 'down');
    if (downPayment < minDown(price, least)) error(tooLow, 'down');
    downPct = Math.round(downPayment / price * 100000000) / 1000000;
  }
  const baseLoan = refi ? refiAmount : cents(price - downPayment);

  const options = optionRoles.map(({ role, label }, i) => {
    const product = refi ? refiProducts[i] : program;
    const [sampleRate, pointsPct] = samplePrices[refi ? 'REFINANCE' : program][i];
    const upfrontMi = fha ? cents(baseLoan * .0175) : 0;
    const financedUpfrontMi = Math.floor(upfrontMi);
    const upfrontMiCash = cents(upfrontMi - financedUpfrontMi);
    const financedLoan = cents(baseLoan + financedUpfrontMi);
    const ratePct = sampleRate - (term === 15 ? .375 : term === 10 ? .5 : term === 20 ? .125 : 0);
    const monthlyPi = pmt(financedLoan, ratePct, months);
    const mi = estimateMi({ fha, base: baseLoan, principal: financedLoan, ratePct, price, pi: monthlyPi, months });
    const monthlyMi = mi[0];
    const fees = fixedSampleFees(price, baseLoan, refi, financedLoan);
    const points = cents(baseLoan * pointsPct / 100);
    const aprFees = fees.reduce((sum, fee) => sum + (fee.aprCharge ? fee.amount : 0), 0);
    const aprPct = estimateApr(cents(financedLoan - upfrontMi - points - aprFees), monthlyPi, mi, refi);
    const monthlyKnownTotal = cents(monthlyPi + monthlyMi + (monthlyTax ?? 0) + (monthlyInsurance ?? 0) + (monthlyHoa ?? 0));
    const monthlyTotal = missingMonthlyCosts.length ? null : monthlyKnownTotal;
    const feesTotal = cents(fees.reduce((sum, fee) => sum + fee.amount, 0));
    const cashToClose = cents(downPayment + points + feesTotal + upfrontMiCash);
    return { product, role, label, downPct, downPayment, baseLoan, upfrontMi, financedUpfrontMi, upfrontMiCash, financedLoan,
      ratePct, aprPct, monthlyPi, monthlyMi, monthlyMiMonths: mi.filter((amount) => amount > 0).length,
      monthlyTax, monthlyInsurance, monthlyHoa, monthlyTotal, monthlyKnownTotal,
      points, pointsPct, fees, feesTotal, cashToClose };
  });
  return { generatedAt: now.toISOString(), zip, county, purpose, program: refi ? null : fha ? 'FHA' : 'Conventional', price, term, creditBand, pricedCreditBand: creditBand ?? assumedCreditBand, annualTax:data.annualTax??null, annualInsurance:data.annualInsurance??null, monthlyHoa, isSample: true, missingMonthlyCosts, options };
}
