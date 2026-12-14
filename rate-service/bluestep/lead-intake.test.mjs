// The BlueStep lead path: the endpoint's checks, and a stored lead sent through the copied handler.
import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptLead, storedRequest, syncOutcome, isDue, leadSettings, corsHeaders } from './lead/lead-intake.mjs';
import { handleLead } from './lead/lead-handler.mjs';
import { consentVersion } from './lead/lead-consent.mjs';
import { ShimResponse } from './web-shim.mjs';

const NOW = Date.UTC(2026, 11, 7, 17);
const SITE = 'https://summithomeloans.com';
const body = (extra = {}) => ({ formId: 'email_download', page: '/refinance/', fields: { firstName: 'Test', email: 'name@example.com', asset: 'refinance-checklist' },
  consents: [{ key: 'download_email', version: consentVersion('download_email'), accepted: true }], attribution: { landingPage: '/refinance/' }, timing: { elapsedMs: 9000 }, website: '', ...extra });

test('endpoint: off unless enabled, refuses junk and other sites, stores a valid lead, drops spam quietly', () => {
  assert.equal(acceptLead(JSON.stringify(body()), { now: NOW }).status, 503);
  const on = { now: NOW, enabled: true, origin: SITE, allowedOrigins: [SITE] };
  const ok = acceptLead(JSON.stringify(body()), on);
  assert.equal(ok.status, 200);
  assert.equal(ok.store.formKey, 'email_download');
  assert.equal(ok.store.hlStatus, 'Pending');
  assert.equal(ok.store.consentKey, 'download_email');
  assert.equal(ok.store.deleteAfter, '2028-12-07T17:00:00.000Z');
  assert.equal(acceptLead(JSON.stringify(body()), { ...on, origin: 'https://example.com' }).status, 403);
  assert.deepEqual([acceptLead(JSON.stringify(body({ website: 'x' })), on).store, acceptLead(JSON.stringify(body({ timing: { elapsedMs: 100 } })), on).store], [null, null]);
  assert.equal(acceptLead('{', on).status, 400);
  assert.equal(acceptLead(JSON.stringify(body({ formId: 'nope' })), on).status, 400);
  assert.equal(acceptLead('x'.repeat(17000), on).status, 413);
});

test('sync: a stored lead goes to HighLevel through the copied handler', async () => {
  const calls = [];
  const fetch = (url) => {
    calls.push(String(url));
    if (url.includes('/contacts/upsert')) return ShimResponse.json({ new: true, contact: { id: 'c-1' } }, { status: 201 });
    if (url.endsWith('/tags') || url.endsWith('/notes')) return ShimResponse.json({}, { status: 201 });
    return new ShimResponse('not found', { status: 404 });
  };
  const settings = { LEADS_ENABLED: 'true', HIGHLEVEL_TOKEN: 't', HIGHLEVEL_LOCATION_ID: 'loc', ALLOWED_ORIGINS: SITE };
  const res = await handleLead(storedRequest(JSON.stringify(body()), SITE), settings, { fetch, now: () => NOW, log() {}, rateStore: { hit: async () => true } });
  assert.equal(res.status, 200);
  assert.equal(syncOutcome(res.status, await res.json(), 0, NOW).hlStatus, 'Sent');
  assert.ok(calls.some((u) => u.includes('/contacts/upsert')));
});

test('sync: retries upstream failures with back-off, holds bad input, gives up after 10', () => {
  assert.deepEqual(syncOutcome(502, { ok: false, code: 'upstream' }, 0, NOW), { hlStatus: 'Pending', attempts: '1', nextAttemptAt: new Date(NOW + 2 * 60000).toISOString(), lastError: 'upstream' });
  assert.equal(syncOutcome(403, { ok: false, code: 'verification' }, 0, NOW).hlStatus, 'Held');
  assert.equal(syncOutcome(502, { ok: false, code: 'upstream' }, 9, NOW).hlStatus, 'Failed');
  assert.equal(isDue('Pending', new Date(NOW + 1000).toISOString(), NOW), false);
  assert.equal(isDue('Pending', '', NOW), true);
});

test('settings: built from the Integration Settings fields; cross-site headers only for the site', () => {
  const s = leadSettings({ hlConfig: JSON.stringify({ allowedOrigins: SITE, pipelineBorrowerId: 'p1', stageBorrowerNewId: 's1', customFieldIds: { a: 'f1' } }), token: 't', locationId: 'loc', enabled: true });
  assert.equal(s.LEADS_ENABLED, 'true');
  assert.equal(s.ALLOWED_ORIGINS, SITE);
  assert.equal(s.HIGHLEVEL_PIPELINE_BORROWER_ID, 'p1');
  assert.equal(s.HIGHLEVEL_CUSTOM_FIELD_IDS, '{"a":"f1"}');
  assert.equal(s.TURNSTILE_SECRET_KEY, undefined);
  assert.equal(leadSettings({ hlConfig: '{bad' }).LEADS_ENABLED, 'false');
  assert.equal(corsHeaders(SITE, SITE)['Access-Control-Allow-Origin'], SITE);
  assert.deepEqual(corsHeaders('https://example.com', SITE), {});
});

test('a live-shaped call: the handler answers through a synchronous network stand-in', async () => {
  const sent = [];
  const fetch = (url, init = {}) => { sent.push([url, init.method]); return url.includes('upsert') ? ShimResponse.json({ contact: { id: 'c-9' } }, { status: 200 }) : ShimResponse.json({}, { status: 201 }); };
  const s = leadSettings({ hlConfig: JSON.stringify({ allowedOrigins: SITE }), token: 't', locationId: 'loc', enabled: true });
  const req = { method: 'POST', headers: { get: (n) => ({ 'content-type': 'application/json', origin: SITE })[n] ?? null }, text: () => JSON.stringify(body()) };
  const res = await handleLead(req, s, { fetch, ip: '203.0.113.9', now: () => NOW, log() {} });
  assert.equal(res.status, 200);
  assert.equal(sent[0][1], 'POST');
});

test('the BlueStep copy answers in order: a finished answer, not a Promise', () => {
  const fetch = (url) => (url.includes('upsert') ? ShimResponse.json({ contact: { id: 'c-1' } }) : ShimResponse.json({}, { status: 201 }));
  const s = leadSettings({ hlConfig: JSON.stringify({ allowedOrigins: SITE }), token: 't', locationId: 'loc', enabled: true });
  const res = handleLead(storedRequest(JSON.stringify(body()), SITE), s, { fetch, now: () => NOW, log() {} });
  assert.equal(typeof res.then, 'undefined');
  assert.equal(res.status, 200);
  assert.deepEqual(res.json(), { ok: true });
});
