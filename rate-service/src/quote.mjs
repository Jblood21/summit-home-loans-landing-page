export const TERM_MONTHS = 360;
const products = new Map([
  ['FHA35', { label: 'FHA · 3.5% down', downPct: 3.5 }],
  ['CONV3', { label: 'Conventional · 3% down', downPct: 3 }],
  ['CONV5', { label: 'Conventional · 5% down', downPct: 5 }],
]);
const feeCategories = new Set(['title', 'lender', 'recording', 'other']);
const feeBases = new Set(['purchase-price', 'base-loan', 'note-balance']);
export const dollars = (amount) => Math.round((amount + Math.sign(amount) * Number.EPSILON * Math.max(1, Math.abs(amount))) * 100) / 100;
const num = (value, low, high) => typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high;
const int = (value, low, high) => Number.isInteger(value) && num(value, low, high);
const money = (value, low = 0, high = 100000000) => num(value, low, high) && Math.abs(value * 100 - Math.round(value * 100)) < .00001;
const str = (value, limit) => typeof value === 'string' && value.trim().length > 0 && value === value.trim() && value.length <= limit && !/[\u0000-\u001F\u007F]/.test(value);
const county = (value) => typeof value === 'string' && /^(?!00)\d{5}$/.test(value) && !value.endsWith('000');
const property = (value) => typeof value === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(value);
const boolean = (value) => typeof value === 'boolean';
const object = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const requireValid = (condition, field) => { if (!condition) throw new TypeError(`Invalid pricing snapshot: ${field}`); };

/** Label and down payment for a Summit option code (FHA35, CONV3, CONV5), or null. */
export function productInfo(id) {
  const product = products.get(id);
  return product ? { ...product } : null;
}

/** Validates the mortgage-insurance block for one Summit option; throws TypeError naming `where`. */
export function validateMiTerms(mi, productId, where) {
  requireValid(object(mi) && num(mi.annualPct, 0, 10) && int(mi.months, 0, TERM_MONTHS) &&
    (mi.basis === 'scheduled-average' || mi.basis === 'original-base') &&
    num(mi.upfrontPct, 0, 10) && boolean(mi.financeUpfront), `${where}.mortgage insurance`);
  requireValid((mi.annualPct === 0) === (mi.months === 0), `${where}.mortgage insurance term`);
  if (productId === 'FHA35') {
    requireValid(mi.basis === 'scheduled-average' && mi.annualPct > 0 && mi.upfrontPct > 0, `${where}.FHA MIP`);
  } else {
    requireValid(mi.upfrontPct === 0 && mi.financeUpfront === false, `${where}.conventional MI upfront`);
    requireValid(mi.annualPct > 0 && mi.months > 0, `${where}.conventional MI for high LTV`);
  }
  return mi;
}

/** Validates itemized fee rows (title, lender, recording required); throws TypeError naming `where`. */
export function validateFeeRows(fees, where) {
  requireValid(Array.isArray(fees) && fees.length >= 3 && fees.length <= 100, `${where}.fees`);
  const categories = new Set();
  const labels = new Set();
  for (const fee of fees) {
    requireValid(object(fee) && str(fee.label, 100) && feeCategories.has(fee.category) && money(fee.amount, 0, 1000000) && boolean(fee.aprCharge), `${where}.fee row`);
    const hasRate = Object.hasOwn(fee, 'perThousand'), hasBasis = Object.hasOwn(fee, 'basis');
    requireValid(hasRate === hasBasis && (!hasRate || (num(fee.perThousand, 0, 1000) && feeBases.has(fee.basis))), `${where}.fee formula`);
    const feeKey = `${fee.category}:${fee.label.toLowerCase()}`;
    requireValid(!labels.has(feeKey), `${where}.duplicate fee row`);
    categories.add(fee.category); labels.add(feeKey);
  }
  requireValid(['title', 'lender', 'recording'].every((value) => categories.has(value)), `${where}.required fee categories`);
  return fees;
}

export function timestamp(value) {
  // Require an explicit UTC date and disallow dates JS silently rolls into the next month.
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value)) return NaN;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return NaN;
  return new Date(ms).toISOString().slice(0, 19) === value.slice(0, 19) ? ms : NaN;
}

export function validateSnapshot(snapshot) {
  requireValid(object(snapshot), 'object');
  requireValid(str(snapshot.id, 120), 'id');
  requireValid(snapshot.mode === 'test' || snapshot.mode === 'live', 'mode');
  requireValid(str(snapshot.sourceRef, 1024), 'sourceRef');
  requireValid(str(snapshot.reviewedBy, 200), 'reviewedBy');
  const effective = timestamp(snapshot.effectiveAt), expires = timestamp(snapshot.expiresAt);
  requireValid(Number.isFinite(effective) && Number.isFinite(expires) && expires > effective, 'effectiveAt/expiresAt');
  requireValid(int(snapshot.lockDays, 1, 365), 'lockDays');
  requireValid(Array.isArray(snapshot.records) && snapshot.records.length >= 1 && snapshot.records.length <= 10000, 'records');
  for (const [i, row] of snapshot.records.entries()) {
    requireValid(object(row) && products.has(row.product), `records[${i}].product`);
    requireValid(county(row.countyFips) && property(row.propertyType), `records[${i}].geography/propertyType`);
    requireValid(int(row.minFico, 300, 850) && int(row.maxFico, row.minFico, 850), `records[${i}].FICO bands`);
    requireValid(money(row.minBaseLoan, 1) && money(row.maxBaseLoan, row.minBaseLoan), `records[${i}].base loan bands`);
    requireValid(num(row.maxLtv, 1, 100) && boolean(row.requireFirstTimeBuyer), `records[${i}].LTV/first-time eligibility`);
    if (row.product === 'CONV3') requireValid(row.requireFirstTimeBuyer, `records[${i}].CONV3 first-time eligibility`);
    requireValid(num(row.ratePct, .001, 30) && num(row.pointsPct, 0, 10), `records[${i}].rate/points`);
    validateMiTerms(row.mi, row.product, `records[${i}]`);
    validateFeeRows(row.fees, `records[${i}]`);
  }
  return snapshot;
}

const none = (reason) => ({ status: 'unavailable', reason, options: [] });
function validateInput(input) {
  return object(input) && county(input.countyFips) && money(input.price, 1000) &&
    int(input.fico, 300, 850) && property(input.propertyType) && boolean(input.firstTimeBuyer) &&
    money(input.annualTax, 0, 1000000) && money(input.annualInsurance, 0, 1000000) && money(input.monthlyHoa, 0, 100000)
    && (!Object.hasOwn(input, 'termMonths') || input.termMonths === TERM_MONTHS)
    && (!Object.hasOwn(input, 'purpose') || input.purpose === 'purchase');
}

function monthlyPi(principal, annualPct) {
  const r = annualPct / 1200;
  return dollars(principal * r / -Math.expm1(-TERM_MONTHS * Math.log1p(r)));
}

function mortgageInsurance({ mi, product, ratePct }, base, financed, payment) {
  const premiums = Array(TERM_MONTHS).fill(0);
  if (mi.months === 0) return premiums;
  if (mi.basis === 'original-base') {
    premiums.fill(dollars(base * mi.annualPct / 1200), 0, mi.months);
    return premiums;
  }
  // HUD's annual average includes beginning-of-month outstanding balances and excludes financed UFMIP.
  let balance = financed;
  for (let year = 0; year < Math.ceil(mi.months / 12); year++) {
    let averageSum = 0;
    for (let i = 0; i < 12; i++) {
      averageSum += balance;
      const interest = product === 'FHA35' ? dollars(dollars(balance * ratePct) / 1200) : dollars(balance * ratePct / 1200);
      balance = Math.max(0, dollars(balance + interest - payment));
    }
    let annual = dollars(averageSum / 12 * mi.annualPct / 100);
    if (financed > base) annual = dollars(annual * base / financed);
    premiums.fill(dollars(annual / 12), year * 12, Math.min((year + 1) * 12, mi.months));
  }
  return premiums;
}

/** Actuarial APR (percent, 3 decimals) for a regular monthly stream of PI plus MI premiums; null if unsolvable. */
export function estimatedApr(amountFinanced, pi, premiums) {
  if (!(amountFinanced > 0)) return null;
  const pv = (r) => {
    const discount = 1 / (1 + r);
    let value = 0, factor = discount;
    for (const mi of premiums) { value += (pi + mi) * factor; factor *= discount; }
    return value;
  };
  // Solve the regular monthly cash-flow equation; APR is twelve times the monthly periodic rate.
  let low = 0, high = 1;
  if (pv(low) < amountFinanced || pv(high) > amountFinanced) return null;
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    if (pv(mid) > amountFinanced) low = mid; else high = mid;
  }
  return Math.round((low + high) * 600000) / 1000;
}

/**
 * Prices one option from a row { product, ratePct, pointsPct, mi, fees } (validated by the caller).
 * Returns the itemized option with rate and APR, or null when the APR cannot be solved.
 */
export function calculate(row, input, product, downPayment, baseLoan) {
  const upfrontMi = dollars(baseLoan * row.mi.upfrontPct / 100);
  // HUD allows the fractional dollar to be paid at closing; it is not part of the financed principal.
  const financedUpfrontMi = row.mi.financeUpfront ? Math.floor(upfrontMi) : 0;
  const upfrontMiCash = dollars(upfrontMi - financedUpfrontMi);
  const financedLoan = dollars(baseLoan + financedUpfrontMi);
  const pi = monthlyPi(financedLoan, row.ratePct);
  const premiums = mortgageInsurance(row, baseLoan, financedLoan, pi);
  const basisAmounts = { 'purchase-price': input.price, 'base-loan': baseLoan, 'note-balance': financedLoan };
  const fees = row.fees.map(({ label, category, amount, aprCharge, perThousand, basis }) => (basis === undefined
    ? { label, category, amount, aprCharge }
    : { label, category, amount: dollars(amount + basisAmounts[basis] / 1000 * perThousand), aprCharge, flatAmount: amount, perThousand, basis }));
  const feesTotal = dollars(fees.reduce((total, fee) => total + fee.amount, 0));
  const aprFees = dollars(fees.reduce((total, fee) => total + (fee.aprCharge ? fee.amount : 0), 0));
  const points = dollars(baseLoan * row.pointsPct / 100);
  const aprPct = estimatedApr(dollars(financedLoan - upfrontMi - points - aprFees), pi, premiums);
  if (aprPct === null) return null;
  // A blank tax, insurance or dues amount is unknown, never $0: the full monthly total is then unknown too.
  const monthlyTax = input.annualTax === null ? null : dollars(input.annualTax / 12);
  const monthlyInsurance = input.annualInsurance === null ? null : dollars(input.annualInsurance / 12);
  const monthlyHoa = input.monthlyHoa;
  const monthlyMi = premiums[0];
  const monthlyKnownTotal = dollars(pi + monthlyMi + (monthlyTax ?? 0) + (monthlyInsurance ?? 0) + (monthlyHoa ?? 0));
  return {
    product: row.product, label: product.label, downPct: product.downPct, downPayment, baseLoan,
    upfrontMi, financedUpfrontMi, upfrontMiCash, financedLoan, ratePct: row.ratePct, aprPct,
    monthlyPi: pi, monthlyMi, monthlyMiMonths: row.mi.months, monthlyTax, monthlyInsurance, monthlyHoa,
    monthlyTotal: [monthlyTax, monthlyInsurance, monthlyHoa].includes(null) ? null : monthlyKnownTotal, monthlyKnownTotal,
    fees, feesTotal, points, cashToClose: dollars(downPayment + upfrontMiCash + points + feesTotal),
  };
}

export function quote(snapshot, input, now = new Date()) {
  if (!validateInput(input)) return none('invalid-input');
  if (input.occupancy !== 'primary' || input.units !== 1) return none('unsupported-scenario');
  try { validateSnapshot(snapshot); } catch { return none('invalid-snapshot'); }
  const clock = now instanceof Date ? now.getTime() : timestamp(now);
  if (!Number.isFinite(clock)) return none('invalid-time');
  if (clock < timestamp(snapshot.effectiveAt)) return none('not-yet-effective');
  if (clock >= timestamp(snapshot.expiresAt)) return none('expired');
  const options = [];
  for (const [id, product] of products) {
    const down = dollars(input.price * product.downPct / 100);
    const base = dollars(input.price - down);
    const ltv = base / input.price * 100;
    const matches = snapshot.records.filter((row) => row.product === id && row.countyFips === input.countyFips &&
      row.propertyType === input.propertyType && input.fico >= row.minFico && input.fico <= row.maxFico &&
      base >= row.minBaseLoan && base <= row.maxBaseLoan && ltv <= row.maxLtv + .000000001 &&
      (!row.requireFirstTimeBuyer || input.firstTimeBuyer));
    if (matches.length > 1) return none('ambiguous-pricing');
    if (matches.length === 0) continue;
    const result = calculate(matches[0], input, product, down, base);
    if (!result) return none('invalid-calculation');
    options.push(result);
  }
  if (!options.length) return none('no-matching-pricing');
  return { status: 'available', effectiveAt: snapshot.effectiveAt, expiresAt: snapshot.expiresAt, lockDays: snapshot.lockDays, options };
}
