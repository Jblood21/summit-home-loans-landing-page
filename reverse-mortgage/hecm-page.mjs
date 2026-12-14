// Wires the HECM estimate form to the pure math in hecm.mjs. Nothing leaves the browser.
import { estimateHecm, maxOriginationFee, mcaLimit, mcaLimitForDate } from './hecm.mjs';

const form = document.getElementById('hecm-form');
if (form) {
  const $ = id => document.getElementById(id);
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const money = v => usd.format(v);
  const pct = v => `${Number(v.toFixed(3))}%`;
  const read = name => {
    const el = form.elements[name];
    if (el.value.trim() === '' && !el.validity.badInput) return null;
    // Money fields are type="text" data-money (money-input.mjs), so "$500,000" works; ages and rates stay number fields.
    if (el.type !== 'number') { const s = el.value.replace(/[$,\s]/g, ''); return s === '' || s === '.' ? NaN : Number(s); }
    return el.valueAsNumber;
  };
  const text = (id, value) => { $(id).textContent = value; };
  const results = $('hecm-results');
  const status = $('hecm-status');
  const error = $('hecm-error');
  const initialStatus = status.textContent;
  const labels = {
    age: 'the youngest borrower’s age (62 or older, whole years)', spouseAge: 'the spouse’s age in whole years',
    homeValue: 'the home value', payoff: 'the payoff amount (0 if none)', otherCosts: 'other closing costs',
    originationFee: 'the origination fee', fixedRate: 'the fixed rate', noteIndex: 'the index rate',
    margin: 'the margin', tenYearCmt: 'the 10-year Treasury rate', termYears: 'the term length',
  };

  const programBlock = (prefix, p, kind) => {
    const box = $(`${prefix}-box`);
    box.hidden = false;
    const ok = p && p.available;
    $(`${prefix}-unavailable`).hidden = ok;
    $(`${prefix}-list`).hidden = !ok;
    if (!ok) {
      $(`${prefix}-short`).hidden = true;
      if (kind === 'arm') $(`${prefix}-growth`).hidden = true;
      text(`${prefix}-unavailable`, `Estimate unavailable for this age and rate. HUD’s table covers expected rates from 3.000% to 18.875% and ages up to 99${p ? ` (you entered an expected rate of ${pct(p.expectedRate)})` : ''}.`);
      return;
    }
    text(`${prefix}-rate`, p.tableRate === p.expectedRate ? pct(p.expectedRate) : `${pct(p.expectedRate)} (table uses ${pct(p.tableRate)})`);
    text(`${prefix}-plf`, `${(p.factor * 100).toFixed(1)}%`);
    text(`${prefix}-pl`, money(p.principalLimit));
    text(`${prefix}-limit`, money(p.firstYearLimit));
    const short = $(`${prefix}-short`);
    short.hidden = !p.shortfall;
    if (p.shortfall) short.textContent = `Costs and payoffs are ${money(p.shortfall)} more than this loan’s principal limit. You would need to bring that much to closing, and you would get no cash.`;
    text(`${prefix}-cash`, money(p.cashFirstYear));
    if (kind === 'fixed') return;
    text(`${prefix}-later`, p.shortfall ? '$0' : money(p.laterAccess));
    const growth = $(`${prefix}-growth`);
    if (p.lineAfter12Months !== undefined) {
      growth.hidden = false;
      text(`${prefix}-line`, money(p.lineAfter12Months));
      text(`${prefix}-growth-rate`, pct(p.lineGrowthRate));
    } else growth.hidden = true;
    const pay = (id, plan) => {
      if (!plan) { text(id, 'Not calculated'); return; }
      text(id, plan.firstYearPayment ? `${money(plan.payment)} (${money(plan.firstYearPayment)} in year one)` : money(plan.payment));
    };
    pay(`${prefix}-tenure`, p.tenure);
    pay(`${prefix}-term`, p.term);
    text(`${prefix}-term-label`, p.term ? `Term payment for ${p.term.months / 12} years` : 'Term payment');
    $(`${prefix}-tenure-note`).hidden = !p.tenure;
    text(`${prefix}-tenure-months`, p.tenure ? String(p.tenure.months) : '');
  };

  const values = () => ({
    age: read('age'), spouseAge: read('spouseAge'), homeValue: read('homeValue'), payoff: read('payoff') ?? 0,
    otherCosts: read('otherCosts'), originationFee: read('originationFee'), mcaYear: form.elements.mcaYear.value,
    fixedRate: read('fixedRate'), noteIndex: read('noteIndex'), margin: read('margin'), tenYearCmt: read('tenYearCmt'),
    termYears: Number(form.elements.termYears.value) || null,
  });

  // Hides the results, shows the message next to the first field it names and marks every field in `keys`.
  const show = (msg, keys = []) => {
    results.hidden = true;
    for (const el of form.querySelectorAll('[aria-invalid]')) {
      el.removeAttribute('aria-invalid');
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== error.id);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' ')); else el.removeAttribute('aria-describedby');
    }
    const fields = keys.map(k => form.elements[k]).filter(Boolean);
    for (const el of fields) {
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', [el.getAttribute('aria-describedby'), error.id].filter(Boolean).join(' '));
    }
    if (fields[0]) {
      const details = fields[0].closest('details');
      if (details) details.open = true;
      fields[0].closest('label').after(error);
    }
    error.hidden = !msg;
    error.textContent = msg || '';
    if (fields[0]) fields[0].focus();
  };
  // Any edit makes the estimate on screen out of date. Input only: a change event also fires when focus
  // moves to the new results, which would hide them.
  const stale = () => {
    if (results.hidden && error.hidden) return;
    show('');
    status.textContent = initialStatus;
  };

  const run = () => {
    const v = values();
    const missing = [];
    if (v.age === null) missing.push('age');
    if (v.homeValue === null) missing.push('homeValue');
    if (v.otherCosts === null) missing.push('otherCosts');
    const wantsAdjustable = v.margin !== null || v.tenYearCmt !== null || v.noteIndex !== null;
    if (wantsAdjustable) for (const k of ['noteIndex', 'margin', 'tenYearCmt']) if (v[k] === null) missing.push(k);
    if (missing.length) return show(`Please enter ${missing.map(k => labels[k]).join(', ')}.`, missing);
    if (v.fixedRate === null && !wantsAdjustable) return show('Enter a fixed rate, the adjustable-rate numbers, or both.', ['fixedRate']);
    const r = estimateHecm(v);
    if (!r.ok) return show(`Please check ${r.errors.map(k => labels[k] || k).join(', ')}.`, r.errors);
    show('');
    results.hidden = false;
    status.textContent = 'Here’s your estimate. It is not a loan offer.';
    text('hecm-age-used', r.plfAge === v.age ? `${r.plfAge}` : `${r.plfAge} (non-borrowing spouse)`);
    text('hecm-mca', money(r.mca));
    text('hecm-mca-note', r.mca < r.homeValue ? `Capped at the ${money(r.mcaLimit.limit)} HECM limit (${r.mcaLimit.label.toLowerCase()}).` : `Your home value, which is under the ${money(r.mcaLimit.limit)} HECM limit.`);
    text('hecm-imip', money(r.initialMip));
    text('hecm-orig', money(r.origination));
    text('hecm-orig-note', r.originationOverMax ? `More than HUD’s ${money(r.maxOrigination)} ceiling for this home. Check this number.` : `HUD ceiling for this home: ${money(r.maxOrigination)}.`);
    text('hecm-other', money(r.otherCosts));
    text('hecm-upfront', money(r.upfront));
    text('hecm-payoff', money(r.payoff));
    text('hecm-mandatory', money(r.mandatory));
    if (r.fixed) programBlock('fixed', r.fixed, 'fixed'); else $('fixed-box').hidden = true;
    if (r.adjustable) programBlock('arm', r.adjustable, 'arm'); else $('arm-box').hidden = true;
    $('hecm-results-heading').focus();
  };

  const syncFeeHint = () => {
    const home = read('homeValue');
    const limit = mcaLimit(form.elements.mcaYear.value);
    const hint = $('hecm-fee-hint');
    hint.textContent = home && home > 0 && limit
      ? `Leave blank to use HUD’s ceiling for this home: ${money(maxOriginationFee(Math.min(home, limit.limit)))}.`
      : 'Leave blank to use HUD’s ceiling: the greater of $2,500 or 2% of the first $200,000 plus 1% above that, up to $6,000.';
  };

  form.addEventListener('submit', e => { e.preventDefault(); run(); });
  form.addEventListener('input', syncFeeHint);
  form.addEventListener('input', stale);
  form.addEventListener('change', syncFeeHint);
  $('hecm-example').addEventListener('click', () => {
    const example = { age: 72, spouseAge: '', homeValue: 500000, payoff: 100000, otherCosts: 4000, originationFee: '', fixedRate: 6.5, noteIndex: 4, margin: 2, tenYearCmt: 4.25 };
    for (const [k, v] of Object.entries(example)) form.elements[k].value = v;
    form.elements.termYears.value = '10';
    syncFeeHint();
    run();
  });
  const local = new Date(); const today = `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}-${String(local.getDate()).padStart(2, "0")}`;
  const current = mcaLimitForDate(today);
  if (current) form.elements.mcaYear.value = current.id;
  syncFeeHint();
}
