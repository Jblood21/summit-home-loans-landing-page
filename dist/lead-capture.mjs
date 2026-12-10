// Shared lead capture for every Summit form.
//
// Markup it looks for:
//   <form data-lead-form="contact" hidden> ... </form>    a hand-written form (fields named as in lead-forms.mjs)
//     <div data-consent="sms_question"></div>            a consent checkbox or notice, text from lead-consent.mjs
//   <div data-lead-email-me="refinance-checklist"></div>  "Email it to me" form for a PDF (built here)
//   <div data-lead-email-comparison></div>               "Email me this comparison" on /mortgage-rates/
//   <form data-lead-form="home_plan" data-lead-manual>   skipped by init(); the page calls enhanceForm(form, {extra}) itself
//
// Forms stay hidden without JavaScript; the PDF links and phone number always work.
// While LEADS_ENABLED is false (lead-config.mjs) a form checks its fields, then shows
// the preview message. Nothing is sent and nothing is stored.

import {LEADS_ENABLED, LEAD_ENDPOINT, SUMMIT_PHONE, SUMMIT_TEL, TURNSTILE_SITE_KEY} from './lead-config.mjs';
import {CONSENTS, consentVersion} from './lead-consent.mjs';
import {FORMS, FIELDS, DOWNLOADS} from './lead-forms.mjs';
import {track} from './track.mjs';

const FIRST_TOUCH_KEY = 'summit.firstTouch.v1';
// Ad click ids: gclid (Google), gbraid/wbraid (Google, iOS app and web), msclkid (Microsoft).
// Kept for a later offline-conversion import. Same list as CLICK_KEYS in server/lead-handler.mjs.
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'msclkid'];
let uid = 0;
const nextId = p => `${p}-${++uid}`;

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'text') node.textContent = v;
    else if (k === 'class') node.className = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.filter(c => c != null));
  return node;
}

// ---------- first-touch attribution (no personal data) ----------
// Landing path, external referrer (origin + path only), UTM tags and ad click ids.
// Kept in sessionStorage, so it ends with the tab. Only runs once leads are on.
export function captureFirstTouch(loc = location, doc = document, store = globalThis.sessionStorage) {
  if (!LEADS_ENABLED || !store) return null;
  try {
    const existing = store.getItem(FIRST_TOUCH_KEY);
    if (existing) return JSON.parse(existing);
    const params = new URLSearchParams(loc.search);
    const data = {landingPage: loc.pathname.slice(0, 200)};
    for (const k of UTM) {
      const v = params.get(k);
      if (v && !v.includes('@')) data[k] = v.slice(0, 120);
    }
    if (doc.referrer) {
      const r = new URL(doc.referrer);
      if (r.origin !== loc.origin) data.referrer = (r.origin + r.pathname).slice(0, 200);
    }
    store.setItem(FIRST_TOUCH_KEY, JSON.stringify(data));
    return data;
  } catch {
    return null;
  }
}

function readFirstTouch() {
  try { return JSON.parse(sessionStorage.getItem(FIRST_TOUCH_KEY) || 'null') || {}; } catch { return {}; }
}

// Field names only (never values) for the form_error event.
const errorFields = errors => [...new Set(Object.keys(errors).map(k => (k.startsWith('consent:') ? 'consent' : k)))];

// ---------- consent rendering ----------
function consentNodes(key, vars = {}) {
  return CONSENTS[key].parts.map(p => {
    if (typeof p !== 'string') return el('a', {href: p.href, text: p.link});
    return p.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  });
}

function renderConsent(slot, vars) {
  const key = slot.dataset.consent;
  const c = CONSENTS[key];
  if (!c) return;
  if (c.kind === 'notice') {
    slot.replaceChildren(el('p', {class: 'lead-notice', 'data-consent-key': key}, ...consentNodes(key, vars)));
    return;
  }
  const id = nextId('consent');
  const input = el('input', {type: 'checkbox', id, name: 'consent:' + key, value: 'yes'});
  if (slot.hasAttribute('data-required')) input.required = true;
  slot.replaceChildren(el('div', {class: 'lead-check'}, input, el('label', {for: id}, ...consentNodes(key, vars))));
}

// ---------- shared pieces ----------
function previewNote() {
  return el('p', {class: 'lead-preview'},
    'This preview doesn’t send anything yet. Call ', el('a', {href: SUMMIT_TEL, text: SUMMIT_PHONE}), '.');
}

function honeypot() {
  const id = nextId('lead-website');
  return el('div', {class: 'lead-hp', 'aria-hidden': 'true'},
    el('label', {for: id, text: 'Leave this field empty'}),
    el('input', {type: 'text', id, name: 'website', tabindex: '-1', autocomplete: 'off'}));
}

function loadTurnstile(form) {
  if (!LEADS_ENABLED || !TURNSTILE_SITE_KEY) return;
  form.querySelector('.lead-actions')?.before(el('div', {class: 'cf-turnstile', 'data-sitekey': TURNSTILE_SITE_KEY}));
  if (!document.querySelector('script[data-turnstile]')) {
    document.head.append(el('script', {src: 'https://challenges.cloudflare.com/turnstile/v0/api.js', async: true, defer: true, 'data-turnstile': true}));
  }
}

const MESSAGES = {
  required: name => ({firstName: 'Enter your first name.', lastName: 'Enter your last name.', email: 'Enter your email address.', brokerage: 'Enter your brokerage.', phone: 'Enter your mobile number.'})[name] || 'Fill in this field.',
  invalid: name => ({email: 'Enter an email address like name@example.com.', phone: 'Enter a 10-digit US phone number.', zip: 'Enter a five-digit ZIP code.', price: 'Enter a dollar amount, like 450,000.', mortgageBalance: 'Enter a dollar amount, or leave it blank if you have no mortgage.'})[name] || 'Check this entry.',
  too_long: () => 'This is too long. Please shorten it.',
  required_for_sms: () => 'Add a phone number so we can text you, or untick the text box.',
  event_closed: () => 'Registration for this event has closed.',
  sample_event: () => 'This is a sample event, so registration isn’t open.',
  sample_training: () => 'This is a sample training, so the files aren’t sent.',
};

// Browser-side check that mirrors the server's rules closely enough to help people.
export function checkValues(formId, values, consents) {
  const form = FORMS[formId];
  const errors = {};
  for (const name of [...form.required, ...form.optional]) {
    const v = values[name];
    const empty = v == null || v === '' || (Array.isArray(v) && !v.length);
    if (empty) { if (form.required.includes(name)) errors[name] = 'required'; continue; }
    const f = FIELDS[name];
    if (f.type === 'email' && !/^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[A-Za-z]{2,}$/.test(String(v).trim())) errors[name] = 'invalid';
    if (f.type === 'phone') {
      const d = String(v).replace(/\D/g, '');
      if (!(d.length === 10 || (d.length === 11 && d[0] === '1'))) errors[name] = 'invalid';
    }
    if (f.type === 'zip' && !/^\d{5}$/.test(String(v).trim())) errors[name] = 'invalid';
    if (f.type === 'money' && !((Number(v) > 0 || (f.allowZero && Number(v) === 0)) && Number(v) <= 100000000)) errors[name] = 'invalid';
    if (f.type === 'text' && String(v).trim().length > f.max) errors[name] = 'too_long';
  }
  for (const key of form.consents.required) {
    if (CONSENTS[key].kind === 'checkbox' && !consents.includes(key)) errors['consent:' + key] = 'required';
  }
  if (consents.some(k => k.startsWith('sms_')) && !values.phone) errors.phone = 'required_for_sms';
  return errors;
}

function collect(form, extra = {}) {
  const formId = form.dataset.leadForm;
  const def = FORMS[formId];
  const data = new FormData(form);
  const values = {};
  for (const name of [...def.required, ...def.optional]) {
    if (FIELDS[name].type === 'list') {
      const all = data.getAll(name).filter(Boolean);
      if (all.length) values[name] = all;
    } else {
      let v = data.get(name);
      if (v != null && FIELDS[name].type === 'money') v = String(v).replace(/[$,\s]/g, '');
      if (v != null && String(v).trim() !== '') values[name] = String(v).trim();
    }
  }
  Object.assign(values, extra);
  const consents = [];
  for (const key of [...def.consents.required, ...def.consents.optional]) {
    if (CONSENTS[key].kind === 'notice' && form.querySelector(`[data-consent-key="${key}"]`)) consents.push(key);
    else if (data.get('consent:' + key) === 'yes') consents.push(key);
  }
  return {formId, values, consents, website: String(data.get('website') || ''), turnstileToken: data.get('cf-turnstile-response') || undefined};
}

function showErrors(form, errors) {
  for (const n of form.querySelectorAll('.lead-error')) n.remove();
  for (const n of form.querySelectorAll('[aria-invalid]')) { n.removeAttribute('aria-invalid'); n.removeAttribute('aria-describedby'); }
  const summary = form.querySelector('.lead-summary');
  summary.replaceChildren();
  summary.hidden = true;
  const names = Object.keys(errors);
  if (!names.length) return;
  // The page is older than the server's consent wording. No field can fix that, so say only this.
  if (Object.values(errors).includes('stale_version')) {
    summary.append(el('p', {text: 'This page has been updated. Reload it and send the form again.'}));
    summary.hidden = false;
    summary.focus();
    return;
  }
  const list = el('ul');
  for (const name of names) {
    const input = form.querySelector(`[name="${CSS.escape(name)}"]`);
    const code = errors[name];
    const text = name.startsWith('consent:') ? 'Tick this box so we can send it.' : (MESSAGES[code] || MESSAGES.invalid)(name);
    if (input) {
      const id = nextId('lead-err');
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', id);
      const holder = input.closest('.lead-check') || input.closest('label') || input;
      holder.after(el('p', {class: 'lead-error', id, text}));
      list.append(el('li', {'data-field': name, 'data-code': code}, el('a', {href: '#' + input.id, text})));
    } else list.append(el('li', {text}));
  }
  summary.append(el('p', {text: fixLine(names.length)}), list);
  summary.hidden = false;
  summary.focus();
}

const fixLine = n => (n === 1 ? 'Please fix 1 thing:' : `Please fix ${n} things:`);

// Someone is correcting a field: take its error away and update the summary.
function clearError(form, name) {
  const summary = form.querySelector('.lead-summary');
  const line = [...(summary?.querySelectorAll('li') || [])].find(li => li.dataset.field === name);
  if (!line) return;
  line.remove();
  for (const input of form.querySelectorAll(`[name="${CSS.escape(name)}"][aria-invalid]`)) {
    document.getElementById(input.getAttribute('aria-describedby'))?.remove();
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
  }
  const left = summary.querySelectorAll('li').length;
  if (left) summary.querySelector('p').textContent = fixLine(left);
  else { summary.replaceChildren(); summary.hidden = true; }
}

function onEdit(form, event) {
  const name = event.target.name;
  if (!name) return;
  clearError(form, name);
  // Unticking the last text box also settles "add a phone number so we can text you".
  if (name.startsWith('consent:sms_') && !form.querySelector('[name^="consent:sms_"]:checked')
    && form.querySelector('.lead-summary li[data-field="phone"][data-code="required_for_sms"]')) clearError(form, 'phone');
}

// A Turnstile token works once, so a failed send needs a new one before the next try.
// This form's widget only: some pages have several forms.
function resetTurnstile(form) {
  const widget = form.querySelector('.cf-turnstile');
  if (!widget) return;
  try { window.turnstile?.reset(widget); } catch { /* the widget reports its own errors */ }
}

function setStatus(form, nodes, kind = '') {
  const status = form.querySelector('.lead-status');
  status.className = 'lead-status' + (kind ? ' lead-status-' + kind : '');
  status.replaceChildren(...nodes);
}

/**
 * Wire one form. options.extra() returns extra field values (rate comparison).
 * options.vars fills consent placeholders. options.success is the thank-you text.
 * options.onSuccess(form) runs after a successful send; options.onPreview(form) after a valid
 * submit while leads are off (the training library uses both to show its download links).
 */
export function enhanceForm(form, options = {}) {
  const formId = form.dataset.leadForm;
  if (!FORMS[formId] || form.dataset.leadReady) return null;
  form.dataset.leadReady = 'true';
  form.noValidate = true;
  form.setAttribute('method', 'post');
  for (const slot of form.querySelectorAll('[data-consent]')) renderConsent(slot, options.vars);
  // Give every field an id so the error summary can link to it.
  for (const input of form.querySelectorAll('input,select,textarea')) if (!input.id) input.id = nextId('lead-field');
  if (!form.querySelector('.lead-summary')) form.prepend(el('div', {class: 'lead-summary', role: 'alert', tabindex: '-1', hidden: true}));
  if (!form.querySelector('.lead-status')) form.append(el('div', {class: 'lead-status', role: 'status', 'aria-live': 'polite'}));
  if (!LEADS_ENABLED && !form.querySelector('.lead-preview')) form.querySelector('.lead-actions')?.after(previewNote());
  form.append(honeypot());
  loadTurnstile(form);
  const started = Date.now();
  form.hidden = false;
  // Analytics (dist/track.mjs): the form id and field names only, never what was typed.
  form.addEventListener('focusin', () => track('form_start', {form_id: formId}), {once: true});
  const failed = errors => {
    const names = errorFields(errors);
    track('form_error', {form_id: formId, error_count: names.length, error_fields: names.join(',')});
  };

  for (const type of ['input', 'change']) form.addEventListener(type, event => onEdit(form, event));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const payload = collect(form, options.extra ? options.extra() : {});
    const errors = checkValues(formId, payload.values, payload.consents);
    showErrors(form, errors);
    if (Object.keys(errors).length) { setStatus(form, []); failed(errors); return; }

    if (!LEADS_ENABLED) {
      setStatus(form, ['Everything looks right, but nothing was sent. This preview doesn’t send anything yet. Call ', el('a', {href: SUMMIT_TEL, text: SUMMIT_PHONE}), '.'], 'preview');
      options.onPreview?.(form);
      return;
    }

    const button = form.querySelector('button[type=submit]');
    if (button) button.disabled = true;
    setStatus(form, ['Sending…']);
    const body = {
      formId, page: location.pathname, fields: payload.values,
      consents: payload.consents.map(key => ({key, version: consentVersion(key), accepted: true, shownAt: new Date().toISOString()})),
      attribution: readFirstTouch(), timing: {elapsedMs: Date.now() - started},
      website: payload.website, turnstileToken: payload.turnstileToken,
    };
    try {
      const res = await fetch(LEAD_ENDPOINT, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body), credentials: 'same-origin'});
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        const done = el('div', {class: 'lead-success', tabindex: '-1', role: 'status'},
          el('p', {text: options.success || 'Thanks, we have your request. A Summit advisor will call or email you.'}),
          el('p', {}, 'Questions now? Call ', el('a', {href: SUMMIT_TEL, text: SUMMIT_PHONE}), '.'));
        form.replaceChildren(done);
        done.focus();
        // The only place a lead is counted: after the server accepted it (docs/analytics/tag-plan.md section 4).
        track('generate_lead', {form_id: formId, asset: payload.values.asset, event_slug: payload.values.eventSlug, training_slug: payload.values.trainingSlug});
        options.onSuccess?.(form);
        return;
      }
      resetTurnstile(form);
      if (res.status === 422 && data.fields) { showErrors(form, data.fields); setStatus(form, []); failed(data.fields); }
      else { setStatus(form, ['That didn’t go through. Please try again, or call ', el('a', {href: SUMMIT_TEL, text: SUMMIT_PHONE}), '.'], 'error'); track('form_send_failed', {form_id: formId}); }
    } catch {
      resetTurnstile(form);
      track('form_send_failed', {form_id: formId});
      setStatus(form, ['That didn’t go through. Please try again, or call ', el('a', {href: SUMMIT_TEL, text: SUMMIT_PHONE}), '.'], 'error');
    } finally {
      if (button) {
        button.disabled = false;
        // Disabling the button can drop keyboard focus to the page. Give it back unless something else took it.
        if (button.isConnected && document.activeElement === document.body) button.focus({preventScroll: true});
      }
    }
  });
  return form;
}

function textField(name, label, attrs = {}) {
  const id = nextId('lead-' + name);
  return el('label', {for: id, class: 'lead-field'}, el('span', {text: label}), el('input', {id, name, ...attrs}));
}

function actions(text) {
  return el('div', {class: 'lead-actions'}, el('button', {type: 'submit', class: 'whole-action', text}));
}

// ---------- "Email it to me" for a PDF ----------
export function mountEmailMe(slot) {
  const asset = DOWNLOADS[slot.dataset.leadEmailMe];
  if (!asset || slot.dataset.leadReady) return null;
  slot.dataset.leadReady = 'true';
  const form = el('form', {'data-lead-form': 'email_download', class: 'lead-form lead-form-compact', hidden: true},
    el('input', {type: 'hidden', name: 'asset', value: slot.dataset.leadEmailMe}),
    el('p', {class: 'lead-intro', text: 'The download above needs no email. If you’d like a copy in your inbox too, we’ll send the link.'}),
    textField('firstName', 'First name', {autocomplete: 'given-name', maxlength: '60', required: true}),
    textField('email', 'Email', {type: 'email', autocomplete: 'email', inputmode: 'email', maxlength: '254', required: true}),
    el('div', {'data-consent': 'download_email', 'data-required': true}),
    actions('Email it to me'));
  const details = el('details', {class: 'lead-email-me'}, el('summary', {text: 'Email it to me instead'}), form);
  slot.replaceChildren(details);
  enhanceForm(form, {vars: {item: asset.item}, success: `Thanks. Check your inbox for ${asset.item} in the next few minutes.`});
  return form;
}

// ---------- "Email me this comparison" (rate wizard) ----------
export function mountComparisonEmail(slot, wizard = document.getElementById('summit-quote-wizard')) {
  if (!wizard || slot.dataset.leadReady) return null;
  slot.dataset.leadReady = 'true';
  const form = el('form', {'data-lead-form': 'email_comparison', class: 'lead-form lead-form-compact', hidden: true},
    el('p', {class: 'lead-intro', text: 'We’ll email the details you entered and the loans you compared. The numbers are a sample, not live pricing, so the email won’t include rates. Call for an actual quote.'}),
    textField('firstName', 'First name', {autocomplete: 'given-name', maxlength: '60', required: true}),
    textField('email', 'Email', {type: 'email', autocomplete: 'email', inputmode: 'email', maxlength: '254', required: true}),
    el('div', {'data-consent': 'comparison_email', 'data-required': true}),
    actions('Email me this comparison'));
  const details = el('details', {class: 'lead-email-me'}, el('summary', {text: 'Email me this comparison'}), form);
  slot.replaceChildren(details);
  enhanceForm(form, {
    success: 'Thanks. Check your inbox in the next few minutes.',
    extra() {
      const d = new FormData(wizard);
      const out = {};
      for (const name of ['purpose', 'occupancy', 'firstTime', 'term', 'zip', 'property', 'price', 'funds', 'creditBand']) {
        const v = d.get(name);
        if (v != null && String(v).trim() !== '') out[name] = String(v).trim();
      }
      if (out.purpose === 'refinance') delete out.firstTime;
      else delete out.funds;
      const loans = [...wizard.querySelectorAll('#qw-loans input:checked')].map(i => i.value);
      if (loans.length) out.loansCompared = loans;
      return out;
    },
  });
  return form;
}

export function init(root = document) {
  captureFirstTouch();
  for (const form of root.querySelectorAll('form[data-lead-form]:not([data-lead-manual])')) enhanceForm(form, {success: form.dataset.leadSuccess});
  for (const slot of root.querySelectorAll('[data-lead-email-me]')) mountEmailMe(slot);
  for (const slot of root.querySelectorAll('[data-lead-email-comparison]')) mountComparisonEmail(slot);
  // Consent slots in forms another script runs (the home page quote upload).
  for (const slot of root.querySelectorAll('form:not([data-lead-form]) [data-consent]')) renderConsent(slot);
}

if (typeof document !== 'undefined') init();
