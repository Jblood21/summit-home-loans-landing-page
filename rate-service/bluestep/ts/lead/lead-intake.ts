// @ts-nocheck
// Ported from summit-website/rate-service/src by bluestep/port.mjs. Do not edit here.
import { validateLead } from './lead-handler';
export { corsHeaders } from '../cors';
export const MAX_BODY = 16 * 1024;
export const MIN_ELAPSED_MS = 3000;
export const MAX_ATTEMPTS = 10;
export const KEEP_MONTHS = 24;
export function leadSettings({ hlConfig = '', token = '', locationId = '', turnstileSecret = '', enabled = false } = {}) {
let c = {};
try { c = hlConfig ? JSON.parse(hlConfig) : {}; } catch { c = {}; }
const out = { LEADS_ENABLED: enabled ? 'true' : 'false', HIGHLEVEL_TOKEN: token, HIGHLEVEL_LOCATION_ID: locationId, ALLOWED_ORIGINS: String(c.allowedOrigins || '') };
const ids = { pipelineBorrowerId: 'HIGHLEVEL_PIPELINE_BORROWER_ID', stageBorrowerNewId: 'HIGHLEVEL_STAGE_BORROWER_NEW_ID', pipelineRealtorId: 'HIGHLEVEL_PIPELINE_REALTOR_ID', stageRealtorNewId: 'HIGHLEVEL_STAGE_REALTOR_NEW_ID' };
for (const [k, name] of Object.entries(ids)) if (c[k]) out[name] = String(c[k]);
if (c.customFieldIds && typeof c.customFieldIds === 'object') out.HIGHLEVEL_CUSTOM_FIELD_IDS = JSON.stringify(c.customFieldIds);
if (turnstileSecret) out.TURNSTILE_SECRET_KEY = turnstileSecret;
return out;
}
export function acceptLead(raw, { origin = '', allowedOrigins = [], now = Date.now(), enabled = false } = {}) {
if (!enabled) return { status: 503, body: { ok: false, code: 'disabled' }, store: null };
if (allowedOrigins.length && !allowedOrigins.includes(origin)) return { status: 403, body: { ok: false, code: 'origin' }, store: null };
if (typeof raw !== 'string' || raw.length > MAX_BODY) return { status: 413, body: { ok: false, code: 'too_large' }, store: null };
let body;
try { body = JSON.parse(raw); } catch { return { status: 400, body: { ok: false, code: 'bad_json' }, store: null }; }
if (body && (typeof body.website === 'string' ? body.website.trim() !== '' : body.website != null)) return { status: 200, body: { ok: true }, store: null };
const elapsed = Number(body?.timing?.elapsedMs);
if (!Number.isFinite(elapsed) || elapsed < MIN_ELAPSED_MS) return { status: 200, body: { ok: true }, store: null };
const v = validateLead(body, { now });
if (!v.ok) return { status: v.status, body: { ok: false, code: v.code, fields: v.fields }, store: null };
const at = new Date(now), until = new Date(now);
until.setUTCMonth(until.getUTCMonth() + KEEP_MONTHS);
const consents = Array.isArray(body.consents) ? body.consents.filter((c) => c && c.accepted === true) : [];
return {
status: 200, body: { ok: true },
store: {
formKey: String(body.formId), receivedAt: at.toISOString(), fieldsJson: raw,
consentKey: consents.map((c) => String(c.key)).join(','), consentVersion: consents.map((c) => String(c.version)).join(','),
attribution: JSON.stringify({ origin, ...(body.attribution && typeof body.attribution === 'object' ? body.attribution : {}) }),
hlStatus: 'Pending', attempts: '0', deleteAfter: until.toISOString(),
},
};
}
export const storedRequest = (raw, origin) => ({
method: 'POST',
headers: { get: (n) => ({ 'content-type': 'application/json', origin: origin || null })[String(n).toLowerCase()] ?? null },
text: () => raw,
});
export function syncOutcome(status, data, attempts, now = Date.now()) {
const n = attempts + 1;
if (status === 200 && data && data.ok) return { hlStatus: 'Sent', attempts: String(n), nextAttemptAt: '', lastError: '' };
const code = (data && data.code) || `status ${status}`;
if (status >= 500 || status === 429) {
if (n >= MAX_ATTEMPTS) return { hlStatus: 'Failed', attempts: String(n), nextAttemptAt: '', lastError: `Gave up after ${n} attempts: ${code}` };
return { hlStatus: 'Pending', attempts: String(n), nextAttemptAt: new Date(now + Math.min(2 ** n, 240) * 60000).toISOString(), lastError: code };
}
return { hlStatus: 'Held', attempts: String(n), nextAttemptAt: '', lastError: code };
}
export const isDue = (hlStatus, nextAttemptAt, now = Date.now()) => hlStatus === 'Pending' && (!nextAttemptAt || Date.parse(nextAttemptAt) <= now);
