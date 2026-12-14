// Pure math for the buy-before-you-sell decision tool. No DOM, no network.
// Every figure is an estimate from the borrower's own inputs, not a loan offer.

export const FIELDS = Object.freeze({
  value: [0, 100000000], balance: [0, 100000000], currentRate: [0, 25], currentPI: [0, 1000000], currentEscrow: [0, 1000000],
  saleMonths: [0, 36, 'int'], sellPct: [0, 100],
  price: [1, 100000000], downPct: [0, 100], closingPct: [0, 100], newRate: [0, 25], newYears: [5, 40, 'int'], newEscrow: [0, 1000000], newHOA: [0, 1000000],
  cash: [0, 100000000], borrowRate: [0, 30], borrowFees: [0, 10000000],
  utilities: [0, 1000000], upkeep: [0, 1000000],
  moveCost: [0, 10000000], tempMonths: [0, 24, 'int'], tempRent: [0, 1000000], storage: [0, 1000000], contingentExtra: [0, 100000000],
  horizon: [1, 120, 'int'],
  rent: [0, 1000000], vacancyPct: [0, 100], mgmtPct: [0, 100], rentGrowth: [-20, 20], valueGrowth: [-20, 20], rentalOther: [0, 1000000]
});
export const CHOICES = Object.freeze({ downSource: ['cash', 'borrow'] });
export const FANNIE_DEPARTING_RENT_FACTOR = 0.75; // Fannie Mae Selling Guide B3-3.8-05 (09/02/2026)

export function principalAndInterest(amount, ratePct, years) {
  if (amount <= 0) return 0;
  const r = ratePct / 1200, n = years * 12;
  return r === 0 ? amount / n : amount * r / -Math.expm1(-n * Math.log1p(r));
}

// Balance after `months` payments of `payment` at `ratePct`. Never below zero.
export function balanceAfter(balance, ratePct, payment, months) {
  let b = balance;
  const r = ratePct / 1200;
  for (let m = 0; m < months && b > 0; m++) b = Math.max(0, b + b * r - payment);
  return b;
}

export function validate(input) {
  const errors = [];
  for (const [key, [min, max, kind]] of Object.entries(FIELDS)) {
    const v = input[key];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || (kind === 'int' && !Number.isInteger(v))) errors.push(key);
  }
  for (const [key, allowed] of Object.entries(CHOICES)) if (!allowed.includes(input[key])) errors.push(key);
  if (!errors.length && input.horizon < input.saleMonths) errors.push('horizon');
  return errors;
}

// Monthly property-level cash flow for a kept home in a given year (1-based).
export function rentalMonth(v, year) {
  const rent = v.rent * (1 + v.rentGrowth / 100) ** (year - 1);
  const collected = rent * (1 - v.vacancyPct / 100);
  const management = collected * v.mgmtPct / 100;
  const housing = v.currentPI + v.currentEscrow;
  return { rent, collected, management, housing, upkeep: v.upkeep + v.rentalOther,
    cashFlow: collected - management - housing - v.upkeep - v.rentalOther };
}

export function compare(v) {
  const errors = validate(v);
  if (errors.length) return { errors };
  const H = v.horizon, S = v.saleMonths;
  const currentMonthly = v.currentPI + v.currentEscrow;
  const down = v.price * v.downPct / 100, closing = v.price * v.closingPct / 100;
  const newLoan = v.price - down;
  const newPI = principalAndInterest(newLoan, v.newRate, v.newYears);
  const newMonthly = newPI + v.newEscrow + v.newHOA;
  const balanceAtSale = balanceAfter(v.balance, v.currentRate, v.currentPI, S);
  const sellingCosts = v.value * v.sellPct / 100;
  const proceeds = v.value - sellingCosts - balanceAtSale;
  const usable = Math.max(0, proceeds);
  // A sale that doesn't cover the payoff and selling costs needs this much cash before it can close.
  const saleShortfall = Math.max(0, -proceeds);
  const borrowed = v.downSource === 'borrow' ? down : 0;
  const borrowInterest = borrowed * v.borrowRate / 1200;
  const borrowFees = v.downSource === 'borrow' ? v.borrowFees : 0;

  // Sell first: live in the current home until it sells, then rent short term, then buy.
  const t = Math.min(v.tempMonths, H - S);
  const sfToClose = down + closing;
  const sfFromSale = Math.min(sfToClose, usable);
  const sfFromSavings = sfToClose - sfFromSale;
  const sellFirst = {
    cashToClose: sfToClose, fromSale: sfFromSale, fromSavings: sfFromSavings,
    oneTime: 2 * v.moveCost,
    upFront: sfFromSavings + saleShortfall + 2 * v.moveCost,
    overlapMonthly: v.tempRent + v.storage, overlapMonths: v.tempMonths,
    leftFromSale: usable - sfFromSale,
    total: currentMonthly * S + sellingCosts + 2 * v.moveCost + (v.tempRent + v.storage) * t + closing + newMonthly * Math.max(0, H - S - v.tempMonths)
  };

  // Contingent offer: both closings happen together when the sale closes.
  const ctToClose = down + closing + v.contingentExtra;
  const ctFromSale = Math.min(ctToClose, usable);
  const ctFromSavings = ctToClose - ctFromSale;
  const contingent = {
    cashToClose: ctToClose, fromSale: ctFromSale, fromSavings: ctFromSavings,
    oneTime: v.moveCost,
    upFront: ctFromSavings + saleShortfall + v.moveCost,
    overlapMonthly: 0, overlapMonths: 0,
    leftFromSale: usable - ctFromSale,
    total: currentMonthly * S + sellingCosts + v.moveCost + closing + v.contingentExtra + newMonthly * (H - S)
  };

  // Buy first: close on the new home now, carry both until the sale closes. A sale shortfall comes due
  // at that later closing, so it shows as a negative leftFromSale, not in upFront.
  const bfFromSavings = down + closing - borrowed;
  const bfOverlap = currentMonthly + newMonthly + v.utilities + v.upkeep + borrowInterest;
  const buyFirst = {
    cashToClose: down + closing, borrowed, fromSale: 0, fromSavings: bfFromSavings,
    oneTime: v.moveCost + borrowFees,
    upFront: bfFromSavings + v.moveCost + borrowFees,
    overlapMonthly: bfOverlap, overlapMonths: S,
    leftFromSale: proceeds - borrowed,
    total: (currentMonthly + v.utilities + v.upkeep + borrowInterest) * S + sellingCosts + v.moveCost + closing + borrowFees + newMonthly * H
  };

  // Keep and rent: buy now and never sell inside the horizon.
  const months = Array.from({ length: Math.max(H, 120) }, (_, i) => rentalMonth(v, Math.floor(i / 12) + 1).cashFlow);
  const sum = n => months.slice(0, n).reduce((a, b) => a + b, 0);
  const year1 = rentalMonth(v, 1);
  const projections = [1, 5, 10].map(years => {
    const homeValue = v.value * (1 + v.valueGrowth / 100) ** years;
    const balance = balanceAfter(v.balance, v.currentRate, v.currentPI, years * 12);
    return { years, homeValue, balance, equity: homeValue - balance,
      equityAfterSelling: homeValue * (1 - v.sellPct / 100) - balance,
      yearCashFlow: rentalMonth(v, years).cashFlow * 12, cumulativeCashFlow: sum(years * 12) };
  });
  const keepRent = {
    cashToClose: down + closing, borrowed, fromSale: 0, fromSavings: bfFromSavings,
    oneTime: v.moveCost + borrowFees,
    upFront: bfFromSavings + v.moveCost + borrowFees,
    overlapMonthly: newMonthly + borrowInterest - year1.cashFlow, overlapMonths: H,
    rentalMonthly: year1,
    total: closing + v.moveCost + borrowFees + (newMonthly + borrowInterest) * H - sum(H),
    projections
  };

  const counted = v.rent * FANNIE_DEPARTING_RENT_FACTOR;
  const lenderExample = { grossRent: v.rent, counted, payment: currentMonthly, net: counted - currentMonthly,
    addedToDebts: Math.max(0, currentMonthly - counted) };

  for (const p of [sellFirst, contingent, buyFirst, keepRent]) p.shortBy = Math.max(0, p.upFront - v.cash);
  return { errors: [], down, closing, newLoan, newPI, newMonthly, currentMonthly, balanceAtSale, sellingCosts, proceeds, saleShortfall,
    borrowInterest, paths: { sellFirst, contingent, buyFirst, keepRent }, lenderExample };
}

// ---- Browser-local save (same shape of checks as the Home Plan) ----
export const STORE_KEY = 'summit.moveOptions.v1';
const MAX_SAVED_CHARS = 6000;
export function cleanSnapshot(data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data) || data.version !== 1) return null;
  const f = data.fields;
  if (f === null || typeof f !== 'object' || Array.isArray(f)) return null;
  const out = {};
  for (const [key, [min, max]] of Object.entries(FIELDS)) {
    const raw = Object.hasOwn(f, key) ? f[key] : '';
    const ok = typeof raw === 'string' && raw.length <= 16 && /^-?(\d+(\.\d*)?|\.\d+)$/.test(raw) && Number(raw) >= min && Number(raw) <= max;
    out[key] = ok ? raw : '';
  }
  for (const [key, allowed] of Object.entries(CHOICES)) out[key] = allowed.includes(f[key]) ? f[key] : allowed[0];
  return { version: 1, fields: out };
}
export function parseSnapshot(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_SAVED_CHARS) return null;
  try { return cleanSnapshot(JSON.parse(raw)); } catch { return null; }
}
