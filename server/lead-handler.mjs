// Portable lead handler: validates a form post from the site and sends it to
// HighLevel (API v2, services.leadconnectorhq.com). Used by
//   functions/api/lead.js          (Cloudflare Pages Functions)
//   netlify/functions/lead.mjs     (Netlify Functions)
//
// Standard Request in, standard Response out. No dependencies.
// Secrets come only from env. Logs never contain personal data: only the form id,
// the step name, HTTP status codes and a random request id.
//
// HighLevel endpoints, checked Dec 7 2026 against marketplace.gohighlevel.com/docs/ghl:
//   POST /contacts/upsert                 contacts/upsert-contact.md      (scope contacts.write)
//   POST /contacts/{contactId}/tags       contacts/add-tags.md            (scope contacts.write)
//   POST /opportunities/                  opportunities/create-opportunity.md (scope opportunities.write)
//   POST /contacts/{contactId}/notes      contacts/create-note.md         (scope contacts.write)
// Checked Dec 9 2026, for text consent on contacts that already exist:
//   GET /contacts/{contactId}             contacts/get-contact.md         (scope contacts.readonly)
//   PUT /contacts/{contactId}             contacts/update-contact.md      (scope contacts.write)
//   DELETE /contacts/{contactId}/tags     contacts/remove-tags.md         (scope contacts.write)
// All document the header "Version: v3" and "Authorization: Bearer <Private Integration Token>".
// Turnstile: developers.cloudflare.com/turnstile/get-started/server-side-validation/ (checked Dec 7 2026).

import {FORMS, FIELDS, DOWNLOADS, EVENTS, TRAININGS} from '../dist/lead-forms.mjs';
import {CONSENTS, consentText} from '../dist/lead-consent.mjs';

const HL_BASE = 'https://services.leadconnectorhq.com';
const TURNSTILE_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_BODY = 16 * 1024;
const MIN_ELAPSED_MS = 3000;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const TEXT_CONSENT_TIMEOUT_MS = 5000;
// First-touch keys the browser may send (dist/lead-capture.mjs). Each click key maps to custom field sh_<key>.
const CLICK_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'msclkid'];
export const ATTRIBUTION_KEYS = ['landingPage', 'referrer', ...CLICK_KEYS];

// ---------- rate limiting ----------
// Default store is per-instance memory: a soft limit only. Add a host-level rule
// too (Cloudflare WAF rate limiting or Netlify rate limiting) before launch.
export function memoryRateStore() {
  const hits = new Map();
  return {
    async hit(key, now) {
      const list = (hits.get(key) || []).filter(t => now - t < RATE_WINDOW_MS);
      list.push(now);
      hits.set(key, list);
      if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] >= RATE_WINDOW_MS) hits.delete(k);
      return list.length <= RATE_LIMIT;
    },
  };
}
const defaultStore = memoryRateStore();

// ---------- validation ----------
const clean = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[A-Za-z]{2,}$/;

export function normalizePhone(raw) {
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 10 && /^[2-9]/.test(digits)) return '+1' + digits;
  if (digits.length === 11 && digits[0] === '1' && /^[2-9]/.test(digits[1])) return '+' + digits;
  return null;
}

function checkField(name, value) {
  const f = FIELDS[name];
  if (value === undefined || value === null || value === '') return {empty: true};
  switch (f.type) {
    case 'text': {
      if (typeof value !== 'string') return {error: 'invalid'};
      const v = clean(value);
      if (!v) return {empty: true};
      if (v.length > f.max) return {error: 'too_long'};
      return {value: v};
    }
    case 'email': {
      const v = typeof value === 'string' ? clean(value).toLowerCase() : '';
      return v.length <= f.max && EMAIL.test(v) ? {value: v} : {error: 'invalid'};
    }
    case 'phone': {
      const v = typeof value === 'string' ? normalizePhone(value) : null;
      return v ? {value: v} : {error: 'invalid'};
    }
    case 'zip':
      return typeof value === 'string' && /^\d{5}$/.test(value.trim()) ? {value: value.trim()} : {error: 'invalid'};
    case 'money': {
      const n = Number(value);
      return Number.isFinite(n) && (n > 0 || (f.allowZero && n === 0)) && n <= 100000000 ? {value: Math.round(n)} : {error: 'invalid'};
    }
    case 'month':
      return typeof value === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(value) ? {value} : {error: 'invalid'};
    case 'enum':
      return typeof value === 'string' && f.options.includes(value) ? {value} : {error: 'invalid'};
    case 'catalog':
      return typeof value === 'string' && Object.hasOwn(f.catalog, value) ? {value} : {error: 'invalid'};
    case 'list': {
      if (!Array.isArray(value) || value.length > f.max) return {error: 'invalid'};
      if (!value.every(v => typeof v === 'string' && f.options.includes(v))) return {error: 'invalid'};
      const v = [...new Set(value)];
      return v.length ? {value: v} : {empty: true};
    }
    default:
      return {error: 'invalid'};
  }
}

// Each text box is its own consent, with its own tag and fields (47 CFR 64.1200(a)(1)(iii)). A workflow may text
// only people with the tag for that kind of text. sms_marketing is on no form, so it has no entry.
const TEXT_CONSENTS = {
  sms_question: {tag: 'consent-sms', field: 'sh_consent_sms'},
  sms_loan_updates: {tag: 'consent-sms-loan', field: 'sh_consent_sms_loan'},
  sms_event_reminder: {tag: 'consent-sms-event-reminders', field: 'sh_consent_sms_event'},
};
const textConsents = consents => consents.filter(k => Object.hasOwn(TEXT_CONSENTS, k));

// Returns {ok:true, lead} or {ok:false, status, code, fields?}
export function validateLead(body, {now = Date.now()} = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {ok: false, status: 400, code: 'bad_request'};
  const form = FORMS[body.formId];
  if (!form) return {ok: false, status: 400, code: 'unknown_form'};
  const input = body.fields && typeof body.fields === 'object' ? body.fields : {};
  const allowed = new Set([...form.required, ...form.optional]);
  const values = {};
  const errors = {};
  for (const name of Object.keys(input)) if (!allowed.has(name)) errors[name] = 'not_allowed';
  for (const name of allowed) {
    const r = checkField(name, input[name]);
    if (r.error) errors[name] = r.error;
    else if (r.empty) { if (form.required.includes(name)) errors[name] = 'required'; }
    else values[name] = r.value;
  }
  // Consents
  const given = Array.isArray(body.consents) ? body.consents : [];
  const consents = [];
  const consentKeys = new Set([...form.consents.required, ...form.consents.optional]);
  for (const c of given) {
    if (!c || !consentKeys.has(c.key)) { errors['consent:' + (c && c.key)] = 'not_allowed'; continue; }
    if (c.version !== CONSENTS[c.key].version) { errors['consent:' + c.key] = 'stale_version'; continue; }
    if (c.accepted !== true) continue;
    consents.push(c.key);
  }
  for (const key of form.consents.required) if (!consents.includes(key)) errors['consent:' + key] ||= 'required';
  if (consents.some(k => k.startsWith('sms_')) && !values.phone) errors.phone = 'required_for_sms';
  // Realtor events: no registrations for sample events or events that have ended. Sample trainings take no downloads.
  const event = values.eventSlug && EVENTS[values.eventSlug];
  if (event?.sample) errors.eventSlug = 'sample_event';
  else if (event && Date.parse(event.end) <= now) errors.eventSlug = 'event_closed';
  if (values.trainingSlug && TRAININGS[values.trainingSlug]?.sample) errors.trainingSlug = 'sample_training';
  if (Object.keys(errors).length) return {ok: false, status: 422, code: 'invalid', fields: errors};

  const page = typeof body.page === 'string' && /^\/[\w\-./]*$/.test(body.page) && body.page.length <= 200 ? body.page : '/';
  const attribution = {};
  const a = body.attribution && typeof body.attribution === 'object' ? body.attribution : {};
  for (const k of ATTRIBUTION_KEYS) {
    if (typeof a[k] === 'string' && a[k].length <= 300) {
      const v = clean(a[k]);
      // Never store something that looks like an email address in attribution fields.
      if (v && !v.includes('@')) attribution[k] = v;
    }
  }
  return {ok: true, lead: {formId: body.formId, form, values, consents, page, attribution}};
}

// ---------- HighLevel mapping ----------
function textVars(lead) {
  const asset = DOWNLOADS[lead.values.asset];
  return asset ? {item: asset.item} : {};
}

const toCustomFields = (custom, fieldIds) => Object.entries(custom).map(([key, value]) => {
  const fieldValue = Array.isArray(value) ? value : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value);
  return fieldIds[key] ? {id: fieldIds[key], fieldValue} : {key, fieldValue};
});

export function buildContact(lead, {locationId, consentAt, ip, fieldIds = {}}) {
  const {form, values, consents, page, attribution} = lead;
  const contact = {locationId, source: 'summithomeloans.com / ' + form.source};
  const custom = {};
  for (const [name, v] of Object.entries(values)) {
    const f = FIELDS[name];
    if (!f.hl) continue;
    const mapped = f.map ? f.map(v) : v;
    if (f.hl.startsWith('custom:')) custom[f.hl.slice(7)] = mapped;
    else contact[f.hl] = mapped;
  }
  Object.assign(custom, form.custom || {});
  custom.sh_contact_role = form.role;
  const asset = DOWNLOADS[values.asset];
  if (asset && asset.purpose && !custom.sh_loan_purpose) custom.sh_loan_purpose = asset.purpose;
  // Event and training details come from the catalog, never from the browser.
  const event = EVENTS[values.eventSlug];
  if (event) {
    custom.sh_event_title = event.title;
    custom.sh_event_start = event.start; // ISO time, UTC
    custom.sh_event_date = event.date; // YYYY-MM-DD, Mountain
    custom.sh_event_when = event.when; // as shown on the page
  }
  const training = TRAININGS[values.trainingSlug];
  if (training) custom.sh_training_title = training.title;
  // First-touch attribution
  if (attribution.landingPage) custom.sh_landing_page = attribution.landingPage;
  if (attribution.referrer) custom.sh_referrer = attribution.referrer;
  for (const k of CLICK_KEYS)
    if (attribution[k]) custom['sh_' + k] = attribution[k];
  // Consent record (server time, page, ip, version)
  const versions = consents.map(k => CONSENTS[k].version);
  if (versions.length) {
    custom.sh_consent_text_version = versions.join(', ');
    custom.sh_consent_page = page;
    if (ip) custom.sh_consent_ip = ip;
  }
  if (consents.includes('newsletter') || consents.includes('download_email') || consents.includes('comparison_email')) {
    custom.sh_consent_email = true;
    custom.sh_consent_email_at = consentAt;
  }
  for (const k of textConsents(consents)) {
    custom[TEXT_CONSENTS[k].field] = true;
    custom[TEXT_CONSENTS[k].field + '_at'] = consentAt;
  }
  // No dndSettings here: HighLevel refuses the whole upsert (401) when the person once texted STOP
  // (status "permanent"). syncTextConsent() handles text blocking after the lead is saved.
  contact.customFields = toCustomFields(custom, fieldIds);
  return contact;
}

export function buildTags(lead) {
  const tags = new Set(lead.form.tags);
  const {values, consents} = lead;
  const asset = DOWNLOADS[values.asset];
  if (asset) tags.add(asset.tag);
  const purpose = values.purpose || (asset && asset.purpose && asset.purpose.toLowerCase()) || (values.loanPurpose || '').toLowerCase();
  if (purpose === 'purchase') tags.add('purchase');
  if (purpose === 'refinance' || purpose === 'cash-out') tags.add('refinance');
  if (values.firstTime === 'yes') tags.add('first-time-buyer');
  if (consents.includes('newsletter')) tags.add('sh_newsletter');
  for (const k of textConsents(consents)) tags.add(TEXT_CONSENTS[k].tag);
  // Starts the new-request alert (W6), which removes it, so a repeat request alerts someone too.
  if (lead.form.opportunity) tags.add('sh_new_request');
  if (EVENTS[values.eventSlug]) tags.add('event:' + values.eventSlug);
  if (TRAININGS[values.trainingSlug]) tags.add('training:' + values.trainingSlug);
  return [...tags];
}

export function buildNote(lead, {consentAt, requestId}) {
  const {form, values, consents, page, attribution} = lead;
  const lines = [`Website: ${form.source}`, `Page: ${page}`, `Received: ${consentAt}`, `Request id: ${requestId}`, ''];
  for (const [name, v] of Object.entries(values)) {
    const f = FIELDS[name];
    if (['firstName', 'lastName', 'email', 'phone'].includes(name)) continue;
    const shown = name === 'asset' ? DOWNLOADS[v].title : f.type === 'catalog' ? `${f.catalog[v].title} (${v})` : f.map ? f.map(v) : v;
    lines.push(`${f.label}: ${Array.isArray(shown) ? shown.join(', ') : shown}`);
  }
  if (EVENTS[values.eventSlug]) lines.push(`Event time: ${EVENTS[values.eventSlug].when}`);
  if (form === FORMS.email_comparison) lines.push('', 'The comparison was a hypothetical sample. No live pricing was quoted.');
  lines.push('', 'Consent shown and accepted:');
  for (const k of consents) lines.push(`- [${CONSENTS[k].version}] "${consentText(k, textVars(lead))}"`);
  const notTicked = [...form.consents.optional].filter(k => !consents.includes(k));
  for (const k of notTicked) lines.push(`- Not ticked: [${CONSENTS[k].version}]`);
  const att = Object.entries(attribution).map(([k, v]) => `${k}=${v}`).join(', ');
  if (att) lines.push('', 'First touch: ' + att);
  return lines.join('\n');
}

// ---------- HTTP ----------
const json = (status, data, extra = {}) =>
  new Response(JSON.stringify(data), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', ...extra}});

function hlHeaders(env) {
  return {
    authorization: 'Bearer ' + env.HIGHLEVEL_TOKEN,
    version: env.HIGHLEVEL_API_VERSION || 'v3',
    'content-type': 'application/json',
    accept: 'application/json',
  };
}

async function hl(fetchImpl, env, path, body, {method = 'POST', signal} = {}) {
  const init = {method, headers: hlHeaders(env)};
  if (body) init.body = JSON.stringify(body);
  if (signal) init.signal = signal;
  const res = await fetchImpl(HL_BASE + path, init);
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return {status: res.status, ok: res.ok, data};
}

// Text blocking for a contact who gave a phone number. Runs after the lead is saved and never fails it.
// - "permanent" (HighLevel's mark for someone who texted STOP): change nothing. The API refuses it anyway.
// - A box ticked now while texts are blocked: only the ticked consents come back. The others are set to "No" and
//   their tags removed first, because STOP ended them (47 CFR 64.1200(a)(10)). Texts are unblocked last, so a
//   failed step leaves them blocked.
// - No box ticked, no earlier text consent, texts not blocked: block them.
async function syncTextConsent(fetchImpl, env, lead, {contactId, isNew, fieldIds}) {
  const path = `/contacts/${encodeURIComponent(contactId)}`;
  const call = async (step, p, body, method) => {
    const res = await hl(fetchImpl, env, p, body, {method, signal: AbortSignal.timeout(TEXT_CONSENT_TIMEOUT_MS)});
    if (!res.ok) throw Object.assign(new Error(step), {step, status: res.status});
    return res.data;
  };
  let contact = {};
  if (!isNew) {
    contact = (await call('read', path, null, 'GET'))?.contact;
    if (!contact) throw Object.assign(new Error('read'), {step: 'read'});
  }
  const status = contact.dndSettings?.sms?.status || 'inactive';
  if (status === 'permanent') return 'opted_out';
  const blocked = status === 'active' || contact.dnd === true;
  const ticked = textConsents(lead.consents);
  if (ticked.length) {
    if (!blocked) return 'unchanged';
    const ended = Object.keys(TEXT_CONSENTS).filter(k => !ticked.includes(k)).map(k => TEXT_CONSENTS[k]);
    await call('end_tags', path + '/tags', {tags: ended.map(c => c.tag)}, 'DELETE');
    const update = {customFields: toCustomFields(Object.fromEntries(ended.map(c => [c.field, false])), fieldIds)};
    if (status === 'active') update.dndSettings = {sms: {status: 'inactive'}};
    await call('unblock', path, update, 'PUT');
    return 'unblocked';
  }
  const tags = (contact.tags || []).map(t => String(t).toLowerCase());
  if (blocked || Object.values(TEXT_CONSENTS).some(c => tags.includes(c.tag))) return 'unchanged';
  await call('block', path, {dndSettings: {sms: {status: 'active'}}}, 'PUT');
  return 'blocked';
}

async function verifyTurnstile(fetchImpl, env, token, ip) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const body = new URLSearchParams({secret: env.TURNSTILE_SECRET_KEY, response: token});
  if (ip) body.set('remoteip', ip);
  const res = await fetchImpl(TURNSTILE_URL, {method: 'POST', body});
  const data = await res.json().catch(() => ({}));
  return data.success === true;
}

function parseFieldIds(env) {
  if (!env.HIGHLEVEL_CUSTOM_FIELD_IDS) return {};
  try { return JSON.parse(env.HIGHLEVEL_CUSTOM_FIELD_IDS); } catch { return {}; }
}

/**
 * @param {Request} request
 * @param {Record<string,string>} env
 * @param {{fetch?:typeof fetch, ip?:string, now?:()=>number, rateStore?:{hit(key:string, now:number):Promise<boolean>}, log?:(entry:object)=>void}} [opts]
 */
export async function handleLead(request, env = {}, opts = {}) {
  const fetchImpl = opts.fetch || globalThis.fetch;
  const now = opts.now || Date.now;
  const log = opts.log || (entry => console.log(JSON.stringify(entry)));
  const rateStore = opts.rateStore || defaultStore;
  const requestId = (globalThis.crypto?.randomUUID?.() || String(now())).slice(0, 36);
  const say = (event, extra = {}) => log({event, requestId, ...extra});

  if (request.method !== 'POST') return json(405, {ok: false, code: 'method'}, {allow: 'POST'});

  // Second switch: the server refuses everything until LEADS_ENABLED=true is set in its env.
  if (env.LEADS_ENABLED !== 'true') { say('lead_disabled'); return json(503, {ok: false, code: 'disabled'}); }
  for (const k of ['HIGHLEVEL_TOKEN', 'HIGHLEVEL_LOCATION_ID']) {
    if (!env[k]) { say('lead_misconfigured', {missing: k}); return json(503, {ok: false, code: 'disabled'}); }
  }

  const allowedOrigins = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const origin = request.headers.get('origin');
  if (allowedOrigins.length && !allowedOrigins.includes(origin)) { say('lead_bad_origin'); return json(403, {ok: false, code: 'origin'}); }
  if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return json(415, {ok: false, code: 'content_type'});

  const ip = opts.ip || request.headers.get('cf-connecting-ip') || request.headers.get('x-nf-client-connection-ip') || '';
  if (!(await rateStore.hit(ip || 'unknown', now()))) { say('lead_rate_limited'); return json(429, {ok: false, code: 'rate_limited'}, {'retry-after': '600'}); }

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json(413, {ok: false, code: 'too_large'});
  let body;
  try { body = JSON.parse(raw); } catch { return json(400, {ok: false, code: 'bad_json'}); }

  // Spam checks answer "ok" so bots learn nothing; nothing is sent to HighLevel.
  if (body && (typeof body.website === 'string' ? body.website.trim() !== '' : body.website != null)) {
    say('lead_honeypot', {formId: String(body.formId).slice(0, 40)}); return json(200, {ok: true});
  }
  const elapsed = Number(body?.timing?.elapsedMs);
  if (!Number.isFinite(elapsed) || elapsed < MIN_ELAPSED_MS) {
    say('lead_too_fast', {formId: String(body?.formId).slice(0, 40)}); return json(200, {ok: true});
  }

  if (env.TURNSTILE_SECRET_KEY) {
    let passed = false;
    try { passed = await verifyTurnstile(fetchImpl, env, body.turnstileToken, ip); } catch { passed = false; }
    if (!passed) { say('lead_turnstile_failed'); return json(403, {ok: false, code: 'verification'}); }
  }

  const v = validateLead(body, {now: now()});
  if (!v.ok) { say('lead_invalid', {formId: FORMS[body.formId] ? body.formId : 'unknown', fields: v.fields ? Object.keys(v.fields) : []}); return json(v.status, {ok: false, code: v.code, fields: v.fields}); }
  const lead = v.lead;
  const consentAt = new Date(now()).toISOString();
  const fieldIds = parseFieldIds(env);

  try {
    // 1. Upsert contact. No tags here: on update, upsert replaces every existing tag.
    const contactBody = buildContact(lead, {locationId: env.HIGHLEVEL_LOCATION_ID, consentAt, ip, fieldIds});
    const up = await hl(fetchImpl, env, '/contacts/upsert', contactBody);
    const contactId = up.data?.contact?.id;
    if (!up.ok || !contactId) { say('hl_upsert_failed', {formId: lead.formId, status: up.status}); return json(502, {ok: false, code: 'upstream'}); }
    say('hl_upsert_ok', {formId: lead.formId, status: up.status, created: up.data?.new === true});

    // 2. Add tags (these start the HighLevel workflows).
    const tagRes = await hl(fetchImpl, env, `/contacts/${encodeURIComponent(contactId)}/tags`, {tags: buildTags(lead)});
    if (!tagRes.ok) { say('hl_tags_failed', {formId: lead.formId, status: tagRes.status}); return json(502, {ok: false, code: 'upstream'}); }

    // 3. Opportunity in the right pipeline, when the form has one and ids are set.
    if (lead.form.opportunity) {
      const P = lead.form.opportunity === 'realtor'
        ? {pipelineId: env.HIGHLEVEL_PIPELINE_REALTOR_ID, stageId: env.HIGHLEVEL_STAGE_REALTOR_NEW_ID}
        : {pipelineId: env.HIGHLEVEL_PIPELINE_BORROWER_ID, stageId: env.HIGHLEVEL_STAGE_BORROWER_NEW_ID};
      if (P.pipelineId && P.stageId) {
        const name = [lead.values.firstName, lead.values.lastName].filter(Boolean).join(' ') + ' – ' + lead.form.source;
        const opp = await hl(fetchImpl, env, '/opportunities/', {
          locationId: env.HIGHLEVEL_LOCATION_ID, pipelineId: P.pipelineId, pipelineStageId: P.stageId,
          contactId, name: name.slice(0, 255), status: 'open',
        });
        const dup = opp.data?.code === 'OPPORTUNITY_NO_DUPLICATE';
        say(opp.ok ? 'hl_opportunity_ok' : dup ? 'hl_opportunity_exists' : 'hl_opportunity_failed', {formId: lead.formId, status: opp.status});
      } else say('hl_opportunity_skipped', {formId: lead.formId});
    }

    // 4. Note with the details and the exact consent text.
    const note = await hl(fetchImpl, env, `/contacts/${encodeURIComponent(contactId)}/notes`, {body: buildNote(lead, {consentAt, requestId})});
    say(note.ok ? 'hl_note_ok' : 'hl_note_failed', {formId: lead.formId, status: note.status});

    // 5. Text blocking. The lead is already saved, so a failure here is only logged.
    if (lead.values.phone) {
      try {
        const result = await syncTextConsent(fetchImpl, env, lead, {contactId, isNew: up.data?.new === true, fieldIds});
        say('hl_text_consent_ok', {formId: lead.formId, result});
      } catch (e) {
        say('hl_text_consent_failed', {formId: lead.formId, step: e?.step || 'network', status: e?.status});
      }
    }

    return json(200, {ok: true});
  } catch (e) {
    say('lead_error', {formId: lead.formId, error: e?.name || 'Error'});
    return json(502, {ok: false, code: 'upstream'});
  }
}
