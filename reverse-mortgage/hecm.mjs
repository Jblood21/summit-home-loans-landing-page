// Pure HECM estimate math. No DOM, no network. Data and sources live in hecm-data.mjs.
import {
  MCA_LIMITS, INITIAL_MIP_RATE, ANNUAL_MIP_RATE, ORIGINATION_FEE, FIRST_YEAR, TENURE,
  PLF_RATE_MIN, PLF_RATE_STEP, PLF_RATE_COUNT, PLF_GENERAL, PLF_SPECIAL,
} from './hecm-data.mjs';

const MAX_MONEY = 100_000_000;
const cents = n => Math.round(n * 100) / 100;
const money = (n, max = MAX_MONEY) => Number.isFinite(n) && n >= 0 && n <= max;
const rateOk = n => Number.isFinite(n) && n >= 0 && n <= 30;
const parsed = {};
const row = (table, age) => {
  const key = (table === PLF_GENERAL ? 'g' : 's') + age;
  if (!parsed[key]) parsed[key] = table[age].split(',').map(Number);
  return parsed[key];
};

/** The maximum claim amount limit entry for a year id ('2026' or '2027'). */
export function mcaLimit(year) {
  return MCA_LIMITS.find(m => m.id === String(year)) || null;
}

/** Limit that applies to a case number assigned on an ISO date (YYYY-MM-DD), or null if none is on file. */
export function mcaLimitForDate(iso) {
  return MCA_LIMITS.find(m => iso >= m.from && iso <= m.to) || null;
}

/**
 * HUD origination fee ceiling, 24 CFR 206.31(a)(1): greater of $2,500 or
 * 2% of the first $200,000 of the MCA + 1% of the rest, capped at $6,000.
 */
export function maxOriginationFee(mca) {
  const f = ORIGINATION_FEE;
  const tiered = f.firstRate * Math.min(mca, f.firstTier) + f.aboveRate * Math.max(0, mca - f.firstTier);
  return cents(Math.min(f.cap, Math.max(f.floor, tiered)));
}

/**
 * Principal limit factor from HUD's table effective 10/2/2017.
 * age: whole years (HUD rounds to the nearest birthday as of the first day of the closing month).
 * rate: expected rate in percent. Rates are taken down to the table's 1/8% step; rates under
 * 3.000% use the 3.000% column, the lowest the table publishes.
 * Returns null outside the table (age under 18 or over 99, or rate above 18.875%).
 */
export function principalLimitFactor(age, rate) {
  if (!Number.isInteger(age) || !rateOk(rate)) return null;
  const table = age >= 62 && age <= 99 ? PLF_GENERAL : age >= 18 && age <= 61 ? PLF_SPECIAL : null;
  if (!table) return null;
  const floored = rate < PLF_RATE_MIN;
  // Small epsilon so 6.375 typed by a person is not read as 6.37499999.
  const step = floored ? 0 : Math.floor((rate - PLF_RATE_MIN) / PLF_RATE_STEP + 1e-9);
  if (step >= PLF_RATE_COUNT) return null;
  return {
    factor: row(table, age)[step] / 1000,
    tableRate: PLF_RATE_MIN + step * PLF_RATE_STEP,
    table: table === PLF_GENERAL ? 'general' : 'special',
    floored,
  };
}

/**
 * Level monthly payment, HUD Handbook 4235.1 appendix 22, eq. 6 with k = 1:
 * P = NPL x (1+i)^m x i / [(1+i)^(m+1) - (1+i)], payments at the start of each month,
 * i = (expected rate + annual MIP rate) / 12.
 */
export function monthlyPayment(netPrincipalLimit, expectedRate, months) {
  if (!(netPrincipalLimit > 0) || !(months > 0)) return 0;
  const i = (expectedRate / 100 + ANNUAL_MIP_RATE) / 12;
  if (i === 0) return netPrincipalLimit / months;
  const g = Math.pow(1 + i, months);
  return netPrincipalLimit * g * i / (g * (1 + i) - (1 + i));
}

/** Present value of a level monthly amount paid at the start of each month (inverse of monthlyPayment). */
export function presentValueAnnuityDue(amount, monthlyRate, months) {
  const g = Math.pow(1 + monthlyRate, months);
  return amount * (g * (1 + monthlyRate) - (1 + monthlyRate)) / (monthlyRate * g);
}

/** Tenure term in months, 24 CFR 206.25(f)(1). */
export function tenureMonths(age) {
  return 12 * (TENURE.endAge - Math.min(age, TENURE.ageCap));
}

/** First-12-month limit, ML 2013-27 / 24 CFR 206.25(a): greater of 60% PL or MO + 10% PL, capped at PL. */
export function firstYearLimit(principalLimit, mandatoryObligations) {
  return Math.min(principalLimit, Math.max(FIRST_YEAR.share * principalLimit, mandatoryObligations + FIRST_YEAR.aboveMandatory * principalLimit));
}

function program({ age, mca, expectedRate, mandatory }) {
  const plf = principalLimitFactor(age, expectedRate);
  if (!plf) return { available: false, expectedRate };
  const principalLimit = cents(mca * plf.factor);
  const limit = cents(firstYearLimit(principalLimit, mandatory));
  const shortfall = cents(Math.max(0, mandatory - principalLimit));
  return {
    available: true, expectedRate, ...plf, principalLimit, firstYearLimit: limit, shortfall,
    netPrincipalLimit: cents(Math.max(0, principalLimit - mandatory)),
    cashFirstYear: shortfall ? 0 : cents(Math.max(0, limit - mandatory)),
  };
}

/**
 * Estimate both HECM types.
 * Inputs (money in dollars, rates in percent):
 *   age               youngest borrower, whole years, 62+
 *   spouseAge         eligible non-borrowing spouse, whole years, or null
 *   homeValue, payoff (existing liens), otherCosts (third-party closing costs, counseling)
 *   originationFee    null = HUD maximum
 *   mcaYear           '2026' | '2027'
 *   fixedRate         fixed note rate, or null to skip
 *   noteIndex, margin, tenYearCmt   adjustable inputs, or null to skip
 *   termYears         term payment length for the adjustable, or null
 */
export function estimateHecm(input) {
  const { age, spouseAge = null, homeValue, payoff = 0, otherCosts = 0, originationFee = null,
    mcaYear = '2026', fixedRate = null, noteIndex = null, margin = null, tenYearCmt = null, termYears = null } = input;
  const errors = [];
  if (!Number.isInteger(age) || age < 62 || age > 120) errors.push('age');
  if (spouseAge !== null && (!Number.isInteger(spouseAge) || spouseAge < 0 || spouseAge > 120)) errors.push('spouseAge');
  if (!money(homeValue) || homeValue === 0) errors.push('homeValue');
  if (!money(payoff)) errors.push('payoff');
  if (!money(otherCosts)) errors.push('otherCosts');
  if (originationFee !== null && !money(originationFee)) errors.push('originationFee');
  const limitEntry = mcaLimit(mcaYear);
  if (!limitEntry) errors.push('mcaYear');
  if (fixedRate !== null && !rateOk(fixedRate)) errors.push('fixedRate');
  for (const [k, v] of Object.entries({ noteIndex, margin, tenYearCmt })) if (v !== null && !rateOk(v)) errors.push(k);
  if (termYears !== null && !(Number.isInteger(termYears) && termYears >= 1 && termYears <= 40)) errors.push('termYears');
  if (errors.length) return { ok: false, errors };

  const plfAge = spouseAge !== null ? Math.min(age, spouseAge) : age;
  const mca = Math.min(homeValue, limitEntry.limit);
  const maxFee = maxOriginationFee(mca);
  const origination = cents(originationFee === null ? maxFee : originationFee);
  const initialMip = cents(mca * INITIAL_MIP_RATE);
  const upfront = cents(initialMip + origination + otherCosts);
  // 24 CFR 206.25(b): Mandatory Obligations include initial MIP, origination fee, closing costs and lien payoffs.
  const mandatory = cents(upfront + payoff);
  const base = { ok: true, plfAge, mca, mcaLimit: limitEntry, homeValue, origination, maxOrigination: maxFee,
    originationOverMax: origination > maxFee, initialMip, otherCosts, upfront, payoff, mandatory };

  let fixed = null;
  if (fixedRate !== null) fixed = { noteRate: fixedRate, ...program({ age: plfAge, mca, expectedRate: fixedRate, mandatory }) };

  let adjustable = null;
  if (margin !== null && tenYearCmt !== null) {
    const expectedRate = Math.round((tenYearCmt + margin) * 1e6) / 1e6;
    const noteRate = noteIndex === null ? null : Math.round((Math.max(0, noteIndex) + margin) * 1e6) / 1e6;
    const p = program({ age: plfAge, mca, expectedRate, mandatory });
    adjustable = { noteRate, ...p };
    if (p.available && !p.shortfall) {
      adjustable.laterAccess = cents(p.principalLimit - p.firstYearLimit);
      // Line of credit growth: the unused line grows at 1/12 of (Note rate + annual MIP) each month (24 CFR 206.3, 206.25(g)).
      if (noteRate !== null) {
        const growth = (noteRate / 100 + ANNUAL_MIP_RATE) / 12;
        adjustable.lineGrowthRate = noteRate + ANNUAL_MIP_RATE * 100;
        adjustable.lineAfter12Months = cents(p.netPrincipalLimit * Math.pow(1 + growth, 12));
      }
      const tenureTerm = tenureMonths(plfAge);
      const tenure = monthlyPayment(p.netPrincipalLimit, expectedRate, tenureTerm);
      const yearOneRoom = p.cashFirstYear;
      const cap = m => (m * 12 > yearOneRoom ? cents(yearOneRoom / 12) : null);
      adjustable.tenure = { months: tenureTerm, payment: cents(tenure), firstYearPayment: cap(tenure) };
      if (termYears !== null) {
        const term = monthlyPayment(p.netPrincipalLimit, expectedRate, termYears * 12);
        adjustable.term = { months: termYears * 12, payment: cents(term), firstYearPayment: cap(term) };
      }
    }
  }
  return { ...base, fixed, adjustable };
}
