// Server-side spam and abuse checks for Summit's form endpoint (/api/lead). Reference implementation for the
// lead-capture server function: import it there, or copy it. No dependencies; runs in Node 22, Cloudflare
// Workers/Pages Functions and Netlify Functions. Nothing here calls a vendor unless a Turnstile secret is passed.
//
// Order in the handler:  checkRequest -> parse body -> checkBotSignals -> verifyTurnstile (if enabled) ->
// the handler's own field validation -> send to HighLevel. Host rules (docs/security/host/) rate-limit first.

export const HONEYPOT_FIELD = 'company_website'; // hidden, off-screen, tabindex=-1, autocomplete=off
export const STARTED_FIELD = 'form_started';     // ms since epoch, set by the browser when the form is first shown
export const MIN_FILL_MS = 2500;                  // faster than this is a script (autofill + send still takes longer)
export const MAX_FILL_MS = 6 * 3600_000;          // older than this is a replayed or stale page
export const MAX_BODY_BYTES = 20_000;             // lead forms only; uploads have their own limit
export const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// Same-origin POST with a JSON body, from one of Summit's own origins, under the size limit.
export function checkRequest({method, headers, allowedOrigins}) {
  const get = (k) => (typeof headers?.get === 'function' ? headers.get(k) : headers?.[k]) ?? '';
  if (method !== 'POST') return {ok: false, status: 405, reason: 'method'};
  if (!allowedOrigins.includes(get('origin'))) return {ok: false, status: 403, reason: 'origin'};
  if (get('content-type').split(';')[0].trim().toLowerCase() !== 'application/json') return {ok: false, status: 415, reason: 'content-type'};
  const length = Number(get('content-length'));
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) return {ok: false, status: 413, reason: 'size'};
  return {ok: true};
}

// Honeypot and time-to-submit. `silent` means: answer 200 "received" and drop it, so a bot learns nothing.
// `retry` means: probably a fast human; ask them to press send again (the second try passes).
export function checkBotSignals(body, now = Date.now()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {ok: false, status: 400, reason: 'body'};
  if (typeof body[HONEYPOT_FIELD] === 'string' && body[HONEYPOT_FIELD].trim() !== '') return {ok: false, silent: true, reason: 'honeypot'};
  const started = Number(body[STARTED_FIELD]);
  if (!Number.isFinite(started)) return {ok: false, silent: true, reason: 'no-start-time'};
  const elapsed = now - started;
  if (elapsed > MAX_FILL_MS || elapsed < -60_000) return {ok: false, retry: true, reason: 'stale'};
  if (elapsed < MIN_FILL_MS) return {ok: false, retry: true, reason: 'too-fast'};
  const text = Object.values(body).filter((v) => typeof v === 'string').join(' ');
  if ((text.match(/https?:\/\//gi) || []).length > 2) return {ok: false, silent: true, reason: 'links'};
  return {ok: true};
}

// Field helpers for the handler's own validation.
export const cleanText = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
export const validPhone = (v) => typeof v === 'string' && v.length <= 30 && /^[0-9+().\-\s]+$/.test(v) && v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length === 10;
export const validEmail = (v) => typeof v === 'string' && v.length <= 254 && /^[^\s@<>"]{1,64}@[^\s@<>"]{1,180}\.[a-z]{2,24}$/i.test(v);
export const validName = (v) => typeof v === 'string' && v.trim().length >= 1 && v.length <= 100 && !/https?:|www\.|[<>]/i.test(v);

// Cloudflare Turnstile server check. Off unless the function's environment has TURNSTILE_SECRET_KEY.
// Tokens are single-use and expire after 5 minutes; always check hostname and action.
export async function verifyTurnstile({token, secret, remoteip, expectedHostnames, expectedAction, fetchImpl = fetch, timeoutMs = 5000}) {
  if (!secret) return {ok: true, skipped: true};
  if (typeof token !== 'string' || !token || token.length > 2048) return {ok: false, reason: 'missing-token'};
  const form = new URLSearchParams({secret, response: token});
  if (remoteip) form.set('remoteip', remoteip);
  let data;
  try {
    const res = await fetchImpl(TURNSTILE_VERIFY_URL, {method: 'POST', body: form, signal: AbortSignal.timeout(timeoutMs)});
    data = await res.json();
  } catch {
    return {ok: false, reason: 'verify-unavailable'}; // fail closed; the page tells people to call instead
  }
  if (!data?.success) return {ok: false, reason: 'failed', codes: data?.['error-codes'] || []};
  if (expectedHostnames && !expectedHostnames.includes(data.hostname)) return {ok: false, reason: 'hostname'};
  if (expectedAction && data.action !== expectedAction) return {ok: false, reason: 'action'};
  return {ok: true};
}
