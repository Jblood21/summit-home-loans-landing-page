// @ts-nocheck
// Ported from summit-website/rate-service/src by bluestep/port.mjs. Do not edit here.
export const CONFORMING_BASELINE = Object.freeze({ 2026: 832750, 2027: 855400 });
export const FHA_LIMITS = Object.freeze({
2026: Object.freeze({ floor: 541287, counties: Object.freeze({ 49011: 744050, 49057: 744050, 49029: 744050, 49003: 541287, 49005: 541287 }) }),
2027: Object.freeze({ floor: 556010, counties: Object.freeze({ 49011: 745200, 49057: 745200, 49029: 745200, 49003: 556010, 49005: 556010 }) }),
});
export const limitYear = (date) => Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', year: 'numeric' }).format(date));
export function fhaLimit(date, countyFips) {
const table = FHA_LIMITS[limitYear(date)];
return table ? table.counties[countyFips] ?? table.floor : null;
}
export function fhaMip({ baseLoan, ltv }) {
const large = baseLoan > 726200;
return {
annualPct: ltv > 95 ? (large ? 0.75 : 0.55) : (large ? 0.7 : 0.5), months: ltv <= 90 ? 132 : 360,
basis: 'scheduled-average', upfrontPct: 1.75, financeUpfront: true,
};
}
