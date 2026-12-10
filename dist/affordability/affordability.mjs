const MAX = 20_000_000;
const valid = (value, limit = MAX) => Number.isFinite(value) && value >= 0 && value <= limit;
export const terms = [15, 20, 30];
export function roomForHousing({ takeHome, debt, living, savings }) {
  if (![takeHome, debt, living, savings].every(n => valid(n))) return null;
  const remaining = takeHome - debt - living - savings;
  return { available: Math.max(0, remaining), shortfall: Math.max(0, -remaining), remaining };
}
export function housingSnapshot({ budget, taxes, insurance, hoa, utilities, maintenance, mi, down, rate, term, price }) {
  const costs = { taxes, insurance, hoa, utilities, maintenance, mi };
  if (![...Object.values(costs), down].every(n => valid(n)) ||
      (rate !== null && !valid(rate, 25)) ||
      (price !== null && !valid(price)) || !terms.includes(term)) return null;
  const other = Object.values(costs).reduce((sum, n) => sum + n, 0);
  const n = term * 12, r = rate === null ? null : rate / 1200;
  const factor = r === null ? null : r === 0 ? 1/n : r / -Math.expm1(-n * Math.log1p(r));
  const loan = price === null ? null : Math.max(0, price-down);
  const principalAndInterest = loan === 0 ? 0 : loan === null || factor === null ? null : loan*factor;
  const actualMi = loan === 0 ? 0 : mi;
  const total = principalAndInterest === null ? null : principalAndInterest + other - mi + actualMi;
  const principalRoom = budget ? budget.remaining - other : null;
  const priceRoom = factor !== null && principalRoom !== null && principalRoom > 0
    ? Math.floor((principalRoom / factor + down)/1000)*1000 : null;
  return {
    other, principalAndInterest, total, actualMi, principalRoom,
    priceRoom,
    margin: budget && total !== null ? budget.remaining-total : null
  };
}

const documentPresent = typeof document !== 'undefined';
const household = documentPresent && document.querySelector('#household-form');
const property = documentPresent && document.querySelector('#property-form');
if (household && property) {
  const byId = id => document.getElementById(id);
  const set = (id, txt) => { byId(id).textContent = txt; };
  const money = v => new Intl.NumberFormat('en-US', {style:'currency',currency:'USD',maximumFractionDigits:0}).format(v);
  // Money fields are type="text" data-money (money-input.mjs), so "$450,000" works; the rate stays a number field.
  const num = el => el.type === 'number' ? el.valueAsNumber : (s => s === '' || s === '.' ? NaN : Number(s))(el.value.replace(/[$,\s]/g, ''));
  const read = (form, key, empty = null) => { const el = form.elements[key]; return (el.value.trim() === '' && !el.validity.badInput) ? empty : num(el); };
  const householdValues = () => Object.fromEntries(['takeHome','debt','living','savings'].map(key => [key, read(household,key)]));
  const propertyValues = () => ({
    ...Object.fromEntries(['taxes','insurance','hoa','utilities','maintenance','mi','down'].map(key => [key, read(property,key,0)])),
    term:Number(property.elements.term.value), rate:read(property,'rate'), price:read(property,'price')
  });
  let budget = null;
  let propertyStarted = false;
  const clearProperty = () => {
    byId('property-results').hidden = true;
    set('property-status', 'Enter the monthly costs, then add a rate or home price if you have one.');
  };
  const renderProperty = () => {
    const data = housingSnapshot({ budget, ...propertyValues() });
    if (!data) { clearProperty(); return; }
    const {other, principalAndInterest, total, principalRoom, priceRoom, margin} = data;
    const v = propertyValues();
    byId('property-results').hidden = false;
    set('property-status', total !== null ? 'Here’s the monthly estimate for this home.' : 'Here’s what the home would cost before principal and interest.');
    set('operating-costs', money(other - v.mi + (v.price !== null && v.price <= v.down ? 0 : v.mi)));
    set('mortgage-cost', principalAndInterest === null ? 'Not entered' : money(principalAndInterest));
    set('housing-total', total === null ? 'Not calculated' : money(total));
    set('mortgage-room', principalRoom === null ? 'Set a budget above' : principalRoom <= 0 ? '$0' : money(principalRoom));
    set('price-range', priceRoom !== null && priceRoom > 0 ? 'About '+money(priceRoom) : 'Not calculated');
    set('margin-detail', margin === null ? '' : margin < 0 ? money(-margin)+' over the monthly budget you set.' : money(margin)+' left within the monthly budget you set.');
    let detail = '';
    if (principalRoom !== null && principalRoom <= 0) {
      detail = 'Your estimated home expenses use up the room in your budget before a mortgage payment. Try a different property or revisit the amounts you entered.';
    } else if (priceRoom !== null && priceRoom > 0) {
      detail = 'The price estimate combines your entered down payment and estimated mortgage amount. Taxes, insurance and mortgage insurance can change with the price.';
    } else if (budget === null) {
      detail = 'Use Part 1 to compare this home against your household budget.';
    } else if (v.rate === null) {
      detail = 'Add an interest rate to estimate a purchase price or calculate the mortgage on a specific home.';
    }
    set('price-detail', detail);
    if (v.price !== null && total === null) set('property-status','Add an interest rate to calculate the payment on this home.');
  };
  const renderBudget = () => {
    budget = roomForHousing(householdValues());
    if (!budget) {
      set('housing-budget','Not calculated');
      set('budget-status','Enter your monthly take-home pay, debt, spending and savings.');
      byId('budget-jump').hidden = true;
    } else {
      set('housing-budget',money(budget.available));
      set('budget-status',budget.shortfall > 0
        ? 'Your current commitments are '+money(budget.shortfall)+' higher than your take-home pay, before housing.'
        : budget.available === 0
        ? 'Your other commitments use all of your take-home pay, before housing.'
        : 'This is what’s left each month for all housing costs after the expenses and savings you entered.');
      byId('budget-jump').hidden = false;
    }
    if (propertyStarted && property.checkValidity()) renderProperty();
  };
  household.addEventListener('submit', e => {e.preventDefault(); renderBudget(); byId('budget-heading').focus();});
  household.addEventListener('input', () => { if (budget || household.checkValidity()) renderBudget(); });
  property.addEventListener('submit', e => {e.preventDefault(); propertyStarted=true; renderProperty(); byId('property-heading').focus();});
  property.addEventListener('input', () => {if (!propertyStarted) return; if (property.checkValidity()) renderProperty(); else clearProperty();});
  byId('aff-example').addEventListener('click', () => {
    for (const [key,value] of Object.entries({takeHome:8000,debt:500,living:3400,savings:900})) household.elements[key].value=value;
    renderBudget();
    for (const [key,value] of Object.entries({taxes:250,insurance:100,hoa:0,utilities:250,maintenance:200,mi:0,down:100000,price:450000,rate:6.5,term:30})) property.elements[key].value=value;
    propertyStarted=true;
    renderProperty();
    byId('budget-heading').focus();
  });
}
