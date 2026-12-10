// Dated agency numbers the live pricing code needs. Each one names its source and the day it was checked.
// A year that isn't listed here is refused, never carried forward.

/** FHFA one-unit baseline conforming limit by year. Checked 2026-12-08. */
export const CONFORMING_BASELINE = Object.freeze({ 2026: 832750, 2027: 855400 });

/**
 * HUD FHA one-unit limits by year: the national floor (the lowest limit anywhere) and the counties checked so far.
 * Checked 2026-12-08. Any other county uses the floor, which can only refuse a loan, never overstate a limit.
 */
export const FHA_LIMITS = Object.freeze({
  2026: Object.freeze({ floor: 541287, counties: Object.freeze({ 49011: 744050, 49057: 744050, 49029: 744050, 49003: 541287, 49005: 541287 }) }),
  2027: Object.freeze({ floor: 556010, counties: Object.freeze({ 49011: 745200, 49057: 745200, 49029: 745200, 49003: 556010, 49005: 556010 }) }),
});

/** Calendar year in Utah, the year the limit tables go by. */
export const limitYear = (date) => Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', year: 'numeric' }).format(date));

/** FHA one-unit limit for a county (FIPS) on a date, or null when that year's table isn't loaded. */
export function fhaLimit(date, countyFips) {
  const table = FHA_LIMITS[limitYear(date)];
  return table ? table.counties[countyFips] ?? table.floor : null;
}

/**
 * FHA mortgage insurance for a term over 15 years. HUD Mortgagee Letter 2023-05 (read 2026-12-09):
 * 1.75% upfront; annual 0.50% at 95% loan-to-value or less, 0.55% above; base loans over $726,200 pay 0.70% and 0.75%;
 * 11 years at 90% or less, otherwise the full term.
 */
export function fhaMip({ baseLoan, ltv }) {
  const large = baseLoan > 726200;
  return {
    annualPct: ltv > 95 ? (large ? 0.75 : 0.55) : (large ? 0.7 : 0.5), months: ltv <= 90 ? 132 : 360,
    basis: 'scheduled-average', upfrontPct: 1.75, financeUpfront: true,
  };
}
