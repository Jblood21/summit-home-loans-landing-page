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
// All four document the header "Version: v3" and "Authorization: Bearer <Private Integration Token>".
// Turnstile: developers.cloudflare.com/turnstile/get-started/server-side-validation/ (checked Dec 7 2026).

import {FORMS, FIELDS, DOWNLOADS} from '../dist/lead-forms.mjs';
import {CONSENTS, consentText} from '../dist/lead-consent.mjs';

const HL_BASE = 'https://services.leadconnectorhq.com';
const TURNSTILE_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_BODY = 16 * 1024;
const MIN_ELAPSED_MS = 3000;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;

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
      return Number.isFinite(n) && n > 0 && n <= 100000000 ? {value: Math.round(n)} : {error: 'invalid'};
    }
    case 'month':
      return typeof value === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(value) ? {value} : {error: 'invalid'};
    case 'enum':
      return typeof value === 'string' && f.options.includes(value) ? {value} : {error: 'invalid'};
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

// Returns {ok:true, lead} or {ok:false, status, code, fields?}
export function validateLead(body) {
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
  if (Object.keys(errors).length) return {ok: false, status: 422, code: 'invalid', fields: errors};

  const page = typeof body.page === 'string' && /^\/[\w\-./]*$/.test(body.page) && body.page.length <= 200 ? body.page : '/';
  const attribution = {};
  const a = body.attribution && typeof body.attribution === 'object' ? body.attribution : {};
  for (const k of ['landingPage', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid']) {
    if (typeof a[k] === 'string' && a[k].length <= 300) {
      const v = clean(a[k]);
      if (v) attribution[k] = v;
    }
  }
  return {ok: true, lead: {formId: body.formId, form, values, consents, page, attribution}};
}

// ---------- HighLevel mapping ----------
function textVars(lead) {
  const asset = DOWNLOADS[lead.values.asset];
  return asset ? {item: asset.item} : {};
}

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
  // First-touch attribution
  if (attribution.landingPage) custom.sh_landing_page = attribution.landingPage;
  if (attribution.referrer) custom.sh_referrer = attribution.referrer;
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'])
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
  const sms = consents.find(k => k.startsWith('sms_'));
  if (sms) {
    custom.sh_consent_sms = true;
    custom.sh_consent_sms_at = consentAt;
  } else if (values.phone) {
    // Phone given without SMS consent: block texts for this contact.
    contact.dndSettings = {sms: {status: 'active'}};
  }
  contact.customFields = Object.entries(custom).map(([key, value]) => {
    const fieldValue = Array.isArray(value) ? value : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value);
    return fieldIds[key] ? {id: fieldIds[key], fieldValue} : {key, fieldValue};
  });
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
  if (consents.some(k => k.startsWith('sms_'))) { tags.add('consent-sms'); tags.delete('consent-email-only'); }
  return [...tags];
}

export function buildNote(lead, {consentAt, requestId}) {
  const {form, values, consents, page, attribution} = lead;
  const lines = [`Website: ${form.source}`, `Page: ${page}`, `Received: ${consentAt}`, `Request id: ${requestId}`, ''];
  for (const [name, v] of Object.entries(values)) {
    const f = FIELDS[name];
    if (['firstName', 'lastName', 'email', 'phone'].includes(name)) continue;
    const shown = name === 'asset' ? DOWNLOADS[v].title : f.map ? f.map(v) : v;
    lines.push(`${f.label}: ${Array.isArray(shown) ? shown.join(', ') : shown}`);
  }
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
  new Response(JSON.stringify(data), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra}});

function hlHeaders(env) {
  return {
    authorization: 'Bearer ' + env.HIGHLEVEL_TOKEN,
    version: env.HIGHLEVEL_API_VERSION || 'v3',
    'content-type': 'application/json',
    accept: 'application/json',
  };
}

async function hl(fetchImpl, env, path, body) {
  const res = await fetchImpl(HL_BASE + path, {method: 'POST', headers: hlHeaders(env), body: JSON.stringify(body)});
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  return {status: res.status, ok: res.ok, data};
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

  const v = validateLead(body);
  if (!v.ok) { say('lead_invalid', {formId: FORMS[body.formId] ? body.formId : 'unknown', fields: v.fields ? Object.keys(v.fields) : []}); return json(v.status, {ok: false, code: v.code, fields: v.fields}); }
  const lead = v.lead;
  const consentAt = new Date(now()).toISOString();

  try {
    // 1. Upsert contact. No tags here: on update, upsert replaces every existing tag.
    const contactBody = buildContact(lead, {locationId: env.HIGHLEVEL_LOCATION_ID, consentAt, ip, fieldIds: parseFieldIds(env)});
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

    return json(200, {ok: true});
  } catch (e) {
    say('lead_error', {formId: lead.formId, error: e?.name || 'Error'});
    return json(502, {ok: false, code: 'upstream'});
  }
}
