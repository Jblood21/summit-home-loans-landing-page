import { track } from '../track.mjs';
const left = (goal, funds) => Math.max(0, goal - funds);
const term = n => `${n} month${n === 1 ? '' : 's'}`;

export function principalAndInterest(amount, rate, years) {
  if (amount === 0) return 0;
  const monthlyRate = rate / 1200, payments = years * 12;
  return monthlyRate === 0 ? amount / payments :
    amount * monthlyRate / -Math.expm1(-payments * Math.log1p(monthlyRate));
}

export function calculate(v) {
  const savings = v.saved + v.monthly * v.months;
  const inMonths = goal => goal <= v.saved ? 0 : v.monthly > 0 ? Math.ceil((goal - v.saved) / v.monthly) : null;
  const scenario = price => {
    const down = price * v.down / 100, closing = price * v.closing / 100;
    const appliedSellerCredit = Math.min(closing, Math.max(0,v.sellerCredit ?? 0));
    const atClosing = down + closing - appliedSellerCredit, goal = atClosing + v.cushion;
    const housing = rate => principalAndInterest(price - down, rate, v.years) + (v.other ?? 0);
    return { price, down, closing, appliedSellerCredit, atClosing, goal, short: left(goal, savings), ready: inMonths(goal),
      payment: v.rate === null ? null : housing(v.rate),
      rateStress: v.rate === null || v.rate + 1 > 25 ? null : housing(v.rate + 1) };
  };
  const low = scenario(v.low), high = scenario(v.high ?? v.low);
  const downsides = [1, 2, 3].map(m => {
    const extra = v.current === null ? null : v.current * m;
    const total = extra === null ? null : v.newCost !== null ? extra + v.newCost * m : v.rate !== null && v.other !== null ? extra + high.payment * m : null;
    return { months: m, extra, total, buyGap: extra === null ? null : left(high.goal + extra, savings) };
  });
  return { savings, low, high, downsides,
    sellGap: v.proceeds === null ? null : left(high.goal, savings + v.proceeds),
    lowerSaleGap: v.proceeds === null || v.saleHit === null ? null : left(high.goal, savings + v.proceeds - v.saleHit),
    checkpoints: [1, 2, 3].map(m => ({months: m, savings: v.saved + v.monthly * m})) };
}

if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  const form = $('plan-form');
  const fmt = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD',maximumFractionDigits:0});
  const money = n => fmt.format(n);
  const num = n => new Intl.NumberFormat('en-US', {maximumFractionDigits: 3}).format(n);
  const range = (a,b) => Math.round(a) === Math.round(b) ? money(a) : `${money(a)} to ${money(b)}`;
  const val = name => form.elements.namedItem(name);
  const value = name => val(name).value.trim() === '' ? null : Number(val(name).value);
  const move = () => val('path').value === 'move';
  const say = (id, text) => { $(id).textContent = text; };
  const initial = $('result-summary').textContent;
  const sync = () => {
    $('move-fields').hidden = !move();
    $('move-fields').disabled = !move();
    $('result-data').hidden = true;
    delete $('result-data').dataset.planHighCashGoal;
    $('plan-error').hidden = true;
    say('result-summary', initial);
  };

  const moneyGap = n => n > 0 ? `${money(n)} still needed` : 'projected cash covers your goal';
  const timing = n => n === 0 ? 'Now' : n === null ? 'Set a monthly savings amount' : `In ${term(n)}`;
  const populateTable = rows => $('overlap').replaceChildren(...rows.map(row => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = `${30 * row.months} days`;
    tr.append(th);
    for (const amount of [row.extra, row.buyGap]) {
      const td = document.createElement('td');
      td.textContent = money(amount);
      tr.append(td);
    }
    return tr;
  }));
  const populateActions = (v,r) => {
    const a = move() ? [
      'Ask your Realtor for a range for your sale proceeds after the payoff and selling costs.',
      'Compare closing dates with your Realtor and Summit. Find out what happens if your sale slips past your purchase deadline.',
      'Run the plan again with lower sale proceeds and a 90-day overlap before counting on the money from your sale.'
    ] : [
      'Separate your cash for closing from the amount you want to keep for moving and repairs.',
      'Check taxes, insurance and any HOA dues on a home in your range.',
      'Check your plan against an actual home price and ask what Summit still needs to verify before you make an offer.'
    ];
    $('actions-list').replaceChildren(...r.checkpoints.map((step,i) => {
      const item = document.createElement('li');
      const heading = document.createElement('span');
      heading.textContent = `Day ${30 * step.months}: ${money(step.savings)} in projected savings`;
      item.append(heading, a[i]);
      return item;
    }));
    if (r.high.short > 0) {
      const extra = Math.ceil(r.high.short / v.months);
      say('next-step', `${move() ? 'Without using your sale proceeds, saving' : 'Saving'} ${money(extra)} more each month would close the gap ${r.low.price === r.high.price ? 'at this price' : 'for the high end of your range'} by month ${v.months}.`);
    } else {
      say('next-step', 'Your projected savings reach the cash goal. Update your plan when you have a price and closing-cost estimate for a specific home.');
    }
  };

  form.addEventListener('input', sync);
  form.addEventListener('change', sync);
  sync();
  form.addEventListener('submit', event => {
    event.preventDefault();
    $('plan-error').hidden = true;
    const firstInvalid = [...form.elements].find(field => field.willValidate && !field.validity.valid);
    if (firstInvalid) {
      const details = firstInvalid.closest('details');
      if (details) details.open = true;
      firstInvalid.reportValidity();
      return;
    }
    const v = Object.fromEntries(['low','high','saved','monthly','months','down','closing','sellerCredit','cushion','rate','years','other','newCost','proceeds','current','saleHit'].map(name => [name,value(name)]));
    v.monthly ??= 0;
    v.sellerCredit ??= 0;
    if (!move()) [v.proceeds, v.current, v.saleHit] = [null, null, null];
    if (v.high !== null && v.high < v.low) {
      say('plan-error', 'The high end of your price range needs to be at least as high as the low end.');
      $('plan-error').hidden = false;
      val('high').focus();
      return;
    }
    const result = calculate(v);
    const {low,high,savings,downsides,sellGap,lowerSaleGap} = result;
    const same = low.price === high.price;
    const saleNote = move() ? ' before counting any sale proceeds' : '';
    const check = high.short === 0 ? `You’re on track to reach your cash goal by month ${v.months}${saleNote}.` :
      low.short === 0 ? `By month ${v.months}, you’ll have enough for the low end, but would need ${money(high.short)} more for the high end${saleNote}.` :
      `By month ${v.months}, you’d need ${range(low.short,high.short)} more${saleNote}.`;
    say('result-summary', check);
    say('plan-inputs-used', `${range(low.price,high.price)} home price · ${num(v.down)}% down · ${num(v.closing)}% for closing costs · ${money(v.saved)} saved today · ${money(v.monthly)} saved per month`);
    say('cash-close', range(low.atClosing,high.atClosing));
    say('cash', range(low.goal,high.goal));
    say('target-label', `Projected savings in ${term(v.months)}`);
    say('projected', money(savings));
    say('ready', same || low.ready === high.ready ? timing(high.ready) : `${timing(low.ready)} (low) / ${timing(high.ready)} (high)`);
    const sellerDetail = v.sellerCredit > 0 ?
      ` − ${range(low.appliedSellerCredit,high.appliedSellerCredit)} in estimated seller credit` : '';
    const sellerLimit = v.sellerCredit > low.appliedSellerCredit ?
      ' The credit is capped at estimated closing costs. It doesn’t reduce your down payment or cushion.' : '';
    say('cash-detail', `${range(low.down,high.down)} down + ${range(low.closing,high.closing)} in closing costs and prepaids${sellerDetail}. Your cash goal also includes ${money(v.cushion)} for moving and a cushion.${sellerLimit}`);

    $('payment-result').hidden = v.rate === null && v.newCost === null;
    if (v.rate === null && v.newCost !== null) {
      say('payment-base', `You entered an estimated payment of ${money(v.newCost)} a month.`);
      say('payment-stress', 'Add an interest rate you want to test to compare payment scenarios.');
    } else if (v.rate !== null) {
      const label = v.other === null ? 'principal and interest only' : `including ${money(v.other)} a month for other housing costs`;
      say('payment-base', `At ${num(v.rate)}% for ${v.years} years: ${range(low.payment,high.payment)} a month (${label}).`);
      const stress = high.rateStress === null ? 'Enter a rate at or below 24% to compare a rate one percentage point higher.' :
        `At ${num(v.rate+1)}%: ${range(low.rateStress,high.rateStress)} a month. On ${same ? 'this home' : 'the higher-priced home'}, that’s ${money(high.rateStress-high.payment)} more a month.`;
      say('payment-stress', stress);
    }

    $('move-result').hidden = !move();
    if (move()) {
      const goal = same ? 'your cash goal' : 'the high end of your price range';
      const start = `At month ${v.months}, for ${goal}`;
      say('sell-first', sellGap === null ? `${start}, add your estimated sale proceeds to see what the sale would cover. Leave room for temporary housing if the dates don’t line up.` :
        `${start}, with ${money(v.proceeds)} from the sale: ${moneyGap(sellGap)}.`);
      say('contingent', sellGap === null ? 'Count the proceeds only if your sale closes in time for your purchase. Ask your Realtor what the contingency lets you do if your sale slips.' :
        `If the sale closes in time to use the proceeds: ${moneyGap(sellGap)}. Without those proceeds by the original deadline: ${moneyGap(high.short)} before any overlap costs. Ask your Realtor what happens if your sale misses the deadline.`);
      say('buy-first', `${start}, without the sale proceeds: ${moneyGap(high.short)} before overlapping payments.`);
      say('sale-stress', lowerSaleGap === null ? '' : `If you net ${money(v.saleHit)} less from the sale: ${moneyGap(lowerSaleGap)} for ${goal}.`);
      const have = v.current !== null;
      $('overlap-table').hidden = !have;
      $('overlap-assumptions').hidden = !have;
      if (have) {
        populateTable(downsides);
        say('overlap-note', downsides[2].total === null ?
          'The table counts your current payment for one, two or three months. Add a full new monthly payment to see the total for both homes.' :
          `Budget ${money(downsides[2].total / 3)} per month for both homes${v.newCost !== null ? ' using the full new payment you entered' : !same ? ' using the high end of your range' : ''}. Across 90 days, that’s ${money(downsides[2].total)} in total payments.`);
      } else {
        say('overlap-note', 'Add your current monthly payment to compare a 30-, 60- or 90-day delay if you buy first.');
      }
    }
    populateActions(v,result);
    $('result-data').dataset.planHighCashGoal = high.goal.toFixed(2);
    $('result-data').hidden = false;
    if(!form.dataset.planRestoring) $('result-title').focus();
    if(!form.dataset.planRestoring) track('home_plan_calculate', {plan_section: 'plan'}); // dist/track.mjs: that it ran, no values
  });

  $('example').addEventListener('click', () => {
    const base = {low:425000,high:500000,saved:15000,monthly:1500,months:12,down:5,closing:3,sellerCredit:'',cushion:5000,rate:6.5,years:30,other:420,newCost:''};
    const example = move() ? {...base, low:550000, high:625000, saved:48000,monthly:2200,down:10,proceeds:80000,current:1800,saleHit:10000} : base;
    for (const [name,n] of Object.entries(example)) val(name).value = String(n);
    form.requestSubmit();
  });
  $('print').addEventListener('click', () => window.print());
}
