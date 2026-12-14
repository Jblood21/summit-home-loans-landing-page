import { compare, FIELDS, CHOICES, STORE_KEY, cleanSnapshot, parseSnapshot } from './move-math.mjs';

const $ = id => document.getElementById(id);
const form = $('move-form');
if (form) {
  const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const money = n => fmt.format(Math.round(n) === 0 ? 0 : n);
  const signed = n => (n < 0 ? '−' : '') + money(Math.abs(n));
  const num = n => new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(n);
  const months = n => `${n} month${n === 1 ? '' : 's'}`;
  const field = name => form.elements.namedItem(name);
  const status = $('move-status'), output = $('move-output');
  const labelOf = name => {
    const el = name === 'downSource' ? null : field(name);
    const label = el && el.closest('label');
    return label ? label.firstChild.textContent.trim() : name;
  };

  const read = () => {
    const v = {};
    for (const key of Object.keys(FIELDS)) {
      const raw = String(field(key).value).trim();
      v[key] = raw === '' ? NaN : Number(raw);
    }
    v.downSource = form.querySelector('input[name="downSource"]:checked')?.value;
    return v;
  };

  const fill = (article, key, text) => { const el = article.querySelector(`[data-k="${key}"]`); if (el) el.textContent = text; };

  const render = () => {
    const v = read();
    const r = compare(v);
    if (r.errors.length) {
      output.hidden = true;
      const rates = r.errors.filter(k => k === 'currentRate' || k === 'newRate');
      if (rates.length && rates.length === r.errors.length && rates.every(k => field(k).value.trim() === '')) {
        status.textContent = 'Type your current loan rate and the rate from your quote to see results.';
      } else if (r.errors.includes('horizon') && r.errors.length === 1) {
        status.textContent = 'Pick a comparison period at least as long as the time until your sale closes.';
      } else {
        status.textContent = 'Check these entries: ' + r.errors.map(labelOf).join('; ') + '.';
      }
      return;
    }
    const H = v.horizon, P = r.paths;
    $('move-used').textContent = `Estimate only, not a loan offer. New loan of ${money(r.newLoan)} at ${num(v.newRate)}% for ${v.newYears} years: ${money(r.newPI)} principal and interest, ${money(r.newMonthly)} a month with taxes, insurance and HOA. Your sale nets about ${signed(r.proceeds)} after ${money(r.sellingCosts)} in selling costs and a ${money(r.balanceAtSale)} payoff.`;

    const rows = {
      sellFirst: { overlap: P.sellFirst.overlapMonths ? `${money(P.sellFirst.overlapMonthly)} for ${months(P.sellFirst.overlapMonths)}` : 'No gap planned' },
      contingent: { overlap: 'None planned' },
      buyFirst: { overlap: v.saleMonths ? `${money(P.buyFirst.overlapMonthly)} for ${months(v.saleMonths)}` : 'No overlap planned', borrowed: money(P.buyFirst.borrowed) },
      keepRent: { overlap: `${money(P.keepRent.overlapMonthly)} in year one`, borrowed: money(P.keepRent.borrowed) }
    };
    const gap = r.saleShortfall, gapNote = `Includes ${money(gap)} your sale wouldn’t cover for your loan payoff and selling costs.`;
    const notes = {
      sellFirst: gap > 0 ? gapNote : P.sellFirst.leftFromSale > 0 ? `About ${money(P.sellFirst.leftFromSale)} of your sale money left after closing.` : 'Your sale money doesn’t cover the whole closing; savings make up the rest.',
      contingent: (gap > 0 ? gapNote + ' ' : '') + (v.contingentExtra > 0 ? `Includes ${money(v.contingentExtra)} extra offered to the seller.` : 'Assumes the seller accepts your sale contingency at this price.'),
      buyFirst: P.buyFirst.leftFromSale < 0 ? `Your sale wouldn’t cover your loan payoff${P.buyFirst.borrowed > 0 ? ', selling costs and what you borrowed' : ' and selling costs'}. You’d need ${money(-P.buyFirst.leftFromSale)} more when it closes.` : `About ${money(P.buyFirst.leftFromSale)} from your sale once anything borrowed is repaid.`,
      keepRent: `Rental cash flow in year one: ${signed(P.keepRent.rentalMonthly.cashFlow)} a month.`
    };
    for (const [name, p] of Object.entries(P)) {
      const a = form.ownerDocument.querySelector(`[data-path="${name}"]`);
      fill(a, 'upFront', money(p.upFront));
      fill(a, 'fromSale', money(p.fromSale));
      fill(a, 'borrowed', rows[name].borrowed ?? '');
      fill(a, 'overlap', rows[name].overlap);
      fill(a, 'totalLabel', `Total spent over ${months(H)}`);
      fill(a, 'total', money(p.total));
      fill(a, 'note', (p.shortBy > 0 ? `That’s ${money(p.shortBy)} more than the cash you have set aside. ` : '') + notes[name]);
    }

    $('move-years').replaceChildren(...P.keepRent.projections.map(y => {
      const box = document.createElement('article');
      const h = document.createElement('h4');
      h.textContent = y.years === 1 ? 'After 1 year' : `After ${y.years} years`;
      const dl = document.createElement('dl');
      for (const [term, val] of [['Home value', money(y.homeValue)], ['Loan balance', money(y.balance)], ['Equity', signed(y.equity)], ['Equity after selling costs', signed(y.equityAfterSelling)], [`Cash flow in year ${y.years}`, signed(y.yearCashFlow)], ['Total cash flow so far', signed(y.cumulativeCashFlow)]]) {
        const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = term; dd.textContent = val; row.append(dt, dd); dl.append(row);
      }
      box.append(h, dl);
      return box;
    }));

    const lowest = Object.entries({ 'Selling first': P.sellFirst.total, 'A contingent offer': P.contingent.total, 'Buying first': P.buyFirst.total }).sort((a, b) => a[1] - b[1])[0];
    const extraBuyFirst = P.buyFirst.total - P.contingent.total;
    const tips = [
      `${lowest[0]} spends the least over ${months(H)} in this estimate, before you count convenience, stress or the chance of losing the home you want.`,
      v.saleMonths && extraBuyFirst > 0 ? `Buying first costs about ${money(extraBuyFirst)} more than a contingent offer over ${months(H)}, mostly from carrying both homes. Change “Months until your sale closes” to see what a slower sale does.` : 'With no months until the sale closes, buying first and a contingent offer look close. Try a slower sale before relying on it.',
      `Selling first ${gap > 0 ? 'avoids' : 'lets you use your sale money at closing without'} carrying two payments, but you move twice and pay ${money(P.sellFirst.overlapMonthly)} a month for temporary housing and storage.`,
      'A contingent offer avoids two payments, but sellers can turn it down or ask for more, and you’ll have deadlines to meet.',
      P.keepRent.rentalMonthly.cashFlow < 0 ? `Keeping the home as a rental costs you about ${money(-P.keepRent.rentalMonthly.cashFlow)} a month in year one, after the house payment and costs. You keep the equity, but you also keep the risk.` : `Keeping the home as a rental brings in about ${money(P.keepRent.rentalMonthly.cashFlow)} a month in year one after costs. Repairs and empty months can turn that negative quickly.`,
      'Expect a lender to count both house payments when you buy first or keep the home, unless the rules for your loan let rent offset the old one. Summit will confirm what applies to you.'
    ];
    $('move-tradeoffs').replaceChildren(...tips.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));

    const L = r.lenderExample;
    $('move-lender-example').textContent = L.addedToDebts > 0
      ? `Using one agency’s method as an example: 75% of ${money(L.grossRent)} rent is ${money(L.counted)}. That’s ${money(L.addedToDebts)} short of the ${money(L.payment)} payment, so about ${money(L.addedToDebts)} a month would count against you as a debt.`
      : `Using one agency’s method as an example: 75% of ${money(L.grossRent)} rent is ${money(L.counted)}, which covers the ${money(L.payment)} payment. The payment wouldn’t count against you, but the extra rent wouldn’t count as income either.`;

    output.hidden = false;
    status.textContent = `Estimate updated for ${months(H)}. Cash from savings up front: sell first ${money(P.sellFirst.upFront)}, buy first ${money(P.buyFirst.upFront)}.`;
  };

  let timer;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(render, 250); };
  const goError = $('move-go-error');
  const clearGoError = () => {
    goError.hidden = true;
    const marked = form.querySelector('[aria-invalid]');
    if (marked) { marked.removeAttribute('aria-invalid'); marked.removeAttribute('aria-describedby'); }
  };
  form.addEventListener('input', () => { clearGoError(); schedule(); });
  form.addEventListener('change', schedule);
  form.addEventListener('submit', e => {
    e.preventDefault();
    clearTimeout(timer);
    render();
    clearGoError();
    if (output.hidden) {
      const el = field(compare(read()).errors[0]);
      el.closest('label').after(goError);
      goError.textContent = status.textContent;
      goError.hidden = false;
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', 'move-go-error');
      el.focus();
      return;
    }
    const title = $('move-results-title');
    title.setAttribute('tabindex', '-1');
    title.focus();
  });

  // Browser-only save, same pattern as the Home Plan.
  const save = $('move-save'), resume = $('move-resume'), remove = $('move-delete'), say = t => { $('move-store-status').textContent = t; };
  let storage;
  try { storage = window.localStorage; } catch { storage = null; }
  const hasSave = () => { try { return storage ? storage.getItem(STORE_KEY) !== null : false; } catch { return false; } };
  const refresh = () => { const s = hasSave(); resume.disabled = !s; remove.disabled = !s; };
  save.addEventListener('click', () => {
    const fields = Object.fromEntries(Object.keys(FIELDS).map(k => [k, String(field(k).value).trim()]));
    fields.downSource = form.querySelector('input[name="downSource"]:checked')?.value;
    try {
      if (!storage) throw Error('Storage unavailable');
      storage.setItem(STORE_KEY, JSON.stringify(cleanSnapshot({ version: 1, fields })));
      say('Saved on this device. Saving again replaces this copy.');
    } catch { say('Your browser couldn’t save these numbers. They’re still on this page.'); }
    refresh();
  });
  resume.addEventListener('click', () => {
    let snap;
    try { snap = storage && parseSnapshot(storage.getItem(STORE_KEY)); } catch { say('Your browser couldn’t open the saved numbers.'); return; }
    if (!snap) { say('There are no readable saved numbers on this device.'); refresh(); return; }
    for (const key of Object.keys(FIELDS)) field(key).value = snap.fields[key];
    for (const key of Object.keys(CHOICES)) { const r = form.querySelector(`input[name="${key}"][value="${snap.fields[key]}"]`); if (r) r.checked = true; }
    $('move-example').hidden = true;
    clearGoError();
    render();
    say('Saved numbers restored.');
  });
  remove.addEventListener('click', () => {
    try {
      if (!storage) throw Error('Storage unavailable');
      storage.removeItem(STORE_KEY);
      if (document.activeElement === remove) save.focus({ preventScroll: true });
      say('Deleted the saved copy. The numbers on this page haven’t changed.');
    } catch { say('Your browser couldn’t delete the saved numbers.'); }
    refresh();
  });
  window.addEventListener('storage', e => { if (e.key === STORE_KEY || e.key === null) refresh(); });
  refresh();
  render();
}
