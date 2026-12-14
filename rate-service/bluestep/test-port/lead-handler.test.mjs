import { ShimResponse, ShimRequest } from '../web-shim.mjs';
// Lead capture: server handler (mocked fetch, no network) and the "nothing leaves
// the browser while off" guarantees on the pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {handleLead, validateLead, buildContact, buildTags, buildNote, normalizePhone, memoryRateStore} from '../lead/lead-handler.mjs';
import {LEADS_ENABLED} from '../../../dist/lead-config.mjs';
import {CONSENTS, consentText, consentVersion} from '../../../dist/lead-consent.mjs';
import {FORMS, FIELDS, DOWNLOADS, SAMPLE_LOANS} from '../../../dist/lead-forms.mjs';
import {sampleProducts} from '../../../dist/mortgage-rates/sample-engine.mjs';

const ENV = {
  LEADS_ENABLED: 'true', HIGHLEVEL_TOKEN: 'test-token', HIGHLEVEL_LOCATION_ID: 'loc-test',
  HIGHLEVEL_PIPELINE_BORROWER_ID: 'pipe-b', HIGHLEVEL_STAGE_BORROWER_NEW_ID: 'stage-b',
  HIGHLEVEL_PIPELINE_REALTOR_ID: 'pipe-r', HIGHLEVEL_STAGE_REALTOR_NEW_ID: 'stage-r',
  ALLOWED_ORIGINS: 'https://summithomeloans.com',
};
const EMAIL = 'test.person@example.com';

function mockFetch(overrides = {}) {
  const calls = [];
  const fn = (url, init = {}) => {
    const u = String(url);
    calls.push({url: u, method: init.method || 'GET', init, body: init.body?.pairs ? Object.fromEntries(init.body.pairs) : init.body ? JSON.parse(init.body) : null});
    // Override keys are part of the URL, optionally after a method: 'DELETE /tags'.
    for (const [key, reply] of Object.entries(overrides)) {
      const [, method, part] = key.match(/^(?:(GET|PUT|DELETE|POST) )?(.*)$/);
      if (u.includes(part) && (!method || method === init.method)) return reply();
    }
    if (u.includes('/contacts/upsert')) return ShimResponse.json({new: true, contact: {id: 'c-123'}}, {status: 201});
    if (u.endsWith('/tags')) return ShimResponse.json({tags: [], tagsAdded: []}, {status: 201});
    if (u.includes('/opportunities/')) return ShimResponse.json({opportunity: {id: 'o-1'}}, {status: 201});
    if (u.endsWith('/notes')) return ShimResponse.json({note: {id: 'n-1'}}, {status: 201});
    if (u.endsWith('/contacts/c-123')) return ShimResponse.json({succeeded: true, contact: {id: 'c-123', tags: []}});
    if (u.includes('turnstile')) return ShimResponse.json({success: true});
    return new ShimResponse('not found', {status: 404});
  };
  fn.calls = calls;
  return fn;
}

const consent = key => ({key, version: consentVersion(key), accepted: true});
const downloadBody = (extra = {}) => ({
  formId: 'email_download', page: '/refinance/',
  fields: {firstName: 'Test', email: EMAIL, asset: 'refinance-checklist'},
  consents: [consent('download_email')],
  attribution: {landingPage: '/refinance/', utm_source: 'google'},
  timing: {elapsedMs: 9000}, website: '', ...extra,
});
const req = (body, headers = {}) => new ShimRequest('https://summithomeloans.com/api/lead', {
  method: 'POST', headers: {'content-type': 'application/json', origin: 'https://summithomeloans.com', ...headers},
  body: typeof body === 'string' ? body : JSON.stringify(body),
});
const run = async (body, {env = ENV, fetch = mockFetch(), headers, rateStore = memoryRateStore()} = {}) => {
  const logs = [];
  const res = await handleLead(req(body, headers), env, {fetch, ip: '203.0.113.9', now: () => Date.UTC(2026, 11, 7, 17), rateStore, log: e => logs.push(e)});
  return {res, data: await res.json(), fetch, logs};
};

test('LEADS_ENABLED is off in the shipped config', () => {
  assert.equal(LEADS_ENABLED, false);
});

test('server refuses everything unless LEADS_ENABLED=true in its env', async () => {
  const f = mockFetch();
  const {res, data} = await run(downloadBody(), {env: {...ENV, LEADS_ENABLED: 'false'}, fetch: f});
  assert.equal(res.status, 503);
  assert.equal(data.code, 'disabled');
  assert.equal(f.calls.length, 0);
  const missing = await run(downloadBody(), {env: {LEADS_ENABLED: 'true'}, fetch: f});
  assert.equal(missing.res.status, 503);
  assert.equal(f.calls.length, 0);
});

test('download request: upsert, tags, note; no opportunity; correct headers', async () => {
  const {res, data, fetch} = await run(downloadBody());
  assert.equal(res.status, 200);
  assert.equal(data.ok, true);
  const urls = fetch.calls.map(c => c.url);
  assert.deepEqual(urls, [
    'https://services.leadconnectorhq.com/contacts/upsert',
    'https://services.leadconnectorhq.com/contacts/c-123/tags',
    'https://services.leadconnectorhq.com/contacts/c-123/notes',
  ]);
  for (const c of fetch.calls) {
    assert.equal(c.init.method, 'POST');
    assert.equal(c.init.headers.authorization, 'Bearer test-token');
    assert.equal(c.init.headers.version, 'v3');
  }
  const upsert = fetch.calls[0].body;
  assert.equal(upsert.locationId, 'loc-test');
  assert.equal(upsert.email, EMAIL);
  assert.equal(upsert.firstName, 'Test');
  assert.equal(upsert.tags, undefined, 'upsert must not send tags (it would replace existing ones)');
  assert.equal(upsert.dndSettings, undefined);
  const cf = Object.fromEntries(upsert.customFields.map(f => [f.key, f.fieldValue]));
  assert.equal(cf.sh_loan_purpose, 'Refinance');
  assert.equal(cf.sh_consent_email, 'Yes');
  assert.equal(cf.sh_consent_email_at, '2026-12-07T17:00:00.000Z');
  assert.equal(cf.sh_consent_text_version, 'download-email-2026-12-v2');
  assert.equal(cf.sh_consent_page, '/refinance/');
  assert.equal(cf.sh_consent_ip, '203.0.113.9');
  assert.equal(cf.sh_utm_source, 'google');
  const tags = fetch.calls[1].body.tags;
  assert.ok(tags.includes('sh_download_refinance_checklist'));
  assert.ok(tags.includes('refinance'));
  assert.ok(!tags.includes('sh_newsletter'));
  const note = fetch.calls[2].body.body;
  assert.match(note, /Refinance checklist/);
  assert.ok(note.includes(consentText('download_email', {item: 'the refinance checklist'})));
});

test('email-me forms show one checkbox (Alan, 2026-12-09)', () => {
  const src = fs.readFileSync('dist/lead-capture.mjs', 'utf8');
  for (const fn of ['mountEmailMe', 'mountComparisonEmail']) {
    const body = src.slice(src.indexOf('export function ' + fn)).split('\n}\n')[0];
    assert.equal((body.match(/'data-consent':/g) || []).length, 1, fn);
  }
});

test('rate comparison: opportunity in the borrower pipeline, sample note, mapped values', async () => {
  const body = {
    formId: 'email_comparison', page: '/mortgage-rates/',
    fields: {firstName: 'Test', email: EMAIL, purpose: 'purchase', firstTime: 'yes', occupancy: 'Primary home', term: '30', zip: '84037', property: 'Townhome', price: '450000', creditBand: '740–759', loansCompared: ['FHA35', 'CONV5']},
    consents: [consent('comparison_email')], timing: {elapsedMs: 20000}, website: '',
  };
  const {res, fetch} = await run(body);
  assert.equal(res.status, 200);
  const opp = fetch.calls.find(c => c.url.endsWith('/opportunities/')).body;
  assert.deepEqual({p: opp.pipelineId, s: opp.pipelineStageId, c: opp.contactId, st: opp.status, l: opp.locationId}, {p: 'pipe-b', s: 'stage-b', c: 'c-123', st: 'open', l: 'loc-test'});
  const cf = Object.fromEntries(fetch.calls[0].body.customFields.map(f => [f.key, f.fieldValue]));
  assert.equal(cf.sh_loan_purpose, 'Purchase');
  assert.equal(cf.sh_first_time_buyer, 'Yes');
  assert.equal(cf.sh_price_or_value, '450000');
  assert.deepEqual(cf.sh_loans_compared, ['FHA', 'Conventional 5% minimum']);
  const tags = fetch.calls.find(c => c.url.endsWith('/tags')).body.tags;
  for (const t of ['sh_email_rate_comparison', 'web-quote-wizard', 'purchase', 'first-time-buyer']) assert.ok(tags.includes(t), t);
  assert.match(fetch.calls.find(c => c.url.endsWith('/notes')).body.body, /hypothetical sample/);
});

test('realtor signup goes to the realtor pipeline; duplicate opportunity is not an error', async () => {
  const f = mockFetch({'/opportunities/': () => ShimResponse.json({code: 'OPPORTUNITY_NO_DUPLICATE', meta: {existingId: 'o-0'}}, {status: 400})});
  const body = {
    formId: 'realtor_signup', page: '/realtors/',
    fields: {firstName: 'Agent', lastName: 'Example', email: 'agent@example.com', brokerage: 'Example Realty', partnerTools: ['LoanBaseCamp']},
    consents: [consent('contact_notice')], timing: {elapsedMs: 15000}, website: '',
  };
  const {res, fetch, logs} = await run(body, {fetch: f});
  assert.equal(res.status, 200);
  assert.equal(fetch.calls.find(c => c.url.endsWith('/opportunities/')).body.pipelineId, 'pipe-r');
  assert.ok(logs.some(l => l.event === 'hl_opportunity_exists'));
});

test('reverse mortgage request: borrower pipeline, Reverse purpose, home value and balance', async () => {
  const body = {
    formId: 'reverse_mortgage', page: '/reverse-mortgage/',
    fields: {firstName: 'Test', email: EMAIL, zip: '84037', askingFor: 'A parent or family member', price: '520000', mortgageBalance: '85000', timeline: '3–6 months'},
    consents: [consent('contact_notice')], timing: {elapsedMs: 20000}, website: '',
  };
  const {res, fetch} = await run(body);
  assert.equal(res.status, 200);
  assert.equal(fetch.calls.find(c => c.url.endsWith('/opportunities/')).body.pipelineId, 'pipe-b');
  const cf = Object.fromEntries(fetch.calls[0].body.customFields.map(f => [f.key, f.fieldValue]));
  assert.equal(cf.sh_loan_purpose, 'Reverse');
  assert.equal(cf.sh_asking_for, 'A parent or family member');
  assert.equal(cf.sh_price_or_value, '520000');
  assert.equal(cf.sh_mortgage_balance, '85000');
  const tags = fetch.calls.find(c => c.url.endsWith('/tags')).body.tags;
  for (const t of ['web-lead', 'web-reverse-mortgage', 'reverse']) assert.ok(tags.includes(t), t);
});

// ---------- text consent ----------
const textBody = (...boxes) => ({
  formId: 'quote_review', page: '/quote-review/', fields: {firstName: 'Test', email: EMAIL, phone: '(801) 555-0142'},
  consents: ['contact_notice', ...boxes].map(consent), timing: {elapsedMs: 9000}, website: '',
});
// A contact HighLevel already has, with this SMS status and these tags.
const existing = (contact, more = {}) => mockFetch({
  '/contacts/upsert': () => ShimResponse.json({new: false, contact: {id: 'c-123'}}),
  'GET /contacts/c-123': () => ShimResponse.json({contact: {id: 'c-123', ...contact}}),
  ...more,
});
const changes = fetch => fetch.calls.filter(c => ['PUT', 'DELETE'].includes(c.method));
const fieldsOf = call => Object.fromEntries(call.body.customFields.map(f => [f.key, f.fieldValue]));
const addedTags = fetch => fetch.calls.find(c => c.method === 'POST' && c.url.endsWith('/tags')).body.tags;

test('new contact: phone without a text box blocks texts after the lead is saved; with a box nothing is blocked', async () => {
  const a = await run(textBody());
  assert.equal(a.fetch.calls[0].body.dndSettings, undefined, 'never in the upsert: HighLevel refuses it after a STOP');
  assert.equal(a.fetch.calls[0].body.phone, '+18015550142');
  assert.deepEqual(changes(a.fetch).map(c => [c.method, c.body]), [['PUT', {dndSettings: {sms: {status: 'active'}}}]]);
  assert.equal(a.fetch.calls.at(-1).method, 'PUT');
  const b = await run(textBody('sms_question'));
  assert.equal(changes(b.fetch).length, 0);
  const noPhone = await run({...textBody(), fields: {firstName: 'Test', email: EMAIL}});
  assert.equal(changes(noPhone.fetch).length, 0);
});

test('each text box has its own tag and fields', async () => {
  const cases = [
    [['sms_question'], ['consent-sms'], ['sh_consent_sms']],
    [['sms_loan_updates'], ['consent-sms-loan'], ['sh_consent_sms_loan']],
    [['sms_question', 'sms_loan_updates'], ['consent-sms', 'consent-sms-loan'], ['sh_consent_sms', 'sh_consent_sms_loan']],
  ];
  for (const [boxes, tags, fields] of cases) {
    const {fetch} = await run(textBody(...boxes));
    assert.deepEqual(addedTags(fetch).filter(t => t.startsWith('consent-sms')).sort(), tags);
    const cf = fieldsOf(fetch.calls[0]);
    assert.deepEqual(Object.keys(cf).filter(k => /^sh_consent_sms(_loan|_event)?$/.test(k)).sort(), fields);
    for (const f of fields) { assert.equal(cf[f], 'Yes'); assert.equal(cf[f + '_at'], '2026-12-07T17:00:00.000Z'); }
  }
});

test('texted STOP before (permanent): the request is saved and nothing about texts changes', async () => {
  for (const boxes of [[], ['sms_question']]) {
    const {res, fetch, logs} = await run(textBody(...boxes), {fetch: existing({tags: ['consent-sms-loan'], dndSettings: {sms: {status: 'permanent'}}})});
    assert.equal(res.status, 200);
    assert.equal(changes(fetch).length, 0);
    assert.ok(fetch.calls.some(c => c.url.endsWith('/opportunities/')));
    assert.ok(logs.some(l => l.event === 'hl_text_consent_ok' && l.result === 'opted_out'));
  }
});

test('texts blocked, box ticked now: only that consent comes back, and texts are unblocked last', async () => {
  const {fetch} = await run(textBody('sms_question'), {fetch: existing({tags: ['consent-sms', 'consent-sms-loan'], dndSettings: {sms: {status: 'active'}}})});
  const [del, put, ...rest] = changes(fetch);
  assert.equal(rest.length, 0);
  assert.equal(del.method, 'DELETE');
  assert.deepEqual(del.body.tags, ['consent-sms-loan', 'consent-sms-event-reminders']);
  assert.deepEqual(fieldsOf(put), {sh_consent_sms_loan: 'No', sh_consent_sms_event: 'No'});
  assert.deepEqual(put.body.dndSettings, {sms: {status: 'inactive'}});
  // If the old tags can't be removed, texts stay blocked and the lead still succeeds.
  const f = existing({dndSettings: {sms: {status: 'active'}}}, {'DELETE /tags': () => new ShimResponse('{}', {status: 500})});
  const bad = await run(textBody('sms_question'), {fetch: f});
  assert.equal(bad.res.status, 200);
  assert.ok(!changes(f).some(c => c.method === 'PUT'));
  assert.ok(bad.logs.some(l => l.event === 'hl_text_consent_failed' && l.step === 'end_tags'));
});

test('everything blocked by the global switch: the switch is left alone', async () => {
  const {fetch} = await run(textBody('sms_loan_updates'), {fetch: existing({dnd: true, tags: ['consent-sms']})});
  const put = changes(fetch).find(c => c.method === 'PUT').body;
  assert.equal(put.dnd, undefined);
  assert.equal(put.dndSettings, undefined);
  const none = await run(textBody(), {fetch: existing({dnd: true})});
  assert.equal(changes(none.fetch).length, 0);
});

test('existing contact, no box ticked: earlier consent is kept; without one, texts are blocked', async () => {
  for (const tag of ['consent-sms', 'consent-sms-loan', 'consent-sms-event-reminders']) {
    const kept = await run(textBody(), {fetch: existing({tags: [tag]})});
    assert.equal(changes(kept.fetch).length, 0, tag);
  }
  const blocked = await run(textBody(), {fetch: existing({tags: ['web-lead']})});
  assert.deepEqual(changes(blocked.fetch).map(c => c.body), [{dndSettings: {sms: {status: 'active'}}}]);
  const already = await run(textBody(), {fetch: existing({dndSettings: {sms: {status: 'active'}}})});
  assert.equal(changes(already.fetch).length, 0);
});

test('text consent step failing never fails the lead', async () => {
  for (const reply of [() => new ShimResponse('{}', {status: 401}), () => { throw new TypeError('network'); }, () => ShimResponse.json({})]) {
    const {res, fetch, logs} = await run(textBody('sms_question'), {fetch: existing({}, {'GET /contacts/c-123': reply})});
    assert.equal(res.status, 200);
    assert.equal(changes(fetch).length, 0);
    assert.ok(logs.some(l => l.event === 'hl_text_consent_failed'));
    for (const secret of [EMAIL, '555', 'test-token']) assert.ok(!JSON.stringify(logs.map(({requestId, ...l}) => l)).includes(secret));
  }
});

test('sh_new_request goes on every form with an opportunity, and only those', () => {
  for (const [id, form] of Object.entries(FORMS)) {
    const tags = buildTags({formId: id, form, values: {}, consents: []});
    assert.equal(tags.includes('sh_new_request'), Boolean(form.opportunity), id);
  }
});

test('validation: required fields, unknown fields, stale consent, sms without phone', () => {
  const r1 = validateLead({formId: 'email_download', fields: {email: 'nope', asset: 'refinance-checklist', extra: 'x'}, consents: []});
  assert.equal(r1.ok, false);
  assert.equal(r1.status, 422);
  assert.equal(r1.fields.firstName, 'required');
  assert.equal(r1.fields.email, 'invalid');
  assert.equal(r1.fields.extra, 'not_allowed');
  assert.equal(r1.fields['consent:download_email'], 'required');
  const r2 = validateLead({formId: 'email_download', fields: {firstName: 'A', email: EMAIL, asset: 'refinance-checklist'}, consents: [{key: 'download_email', version: 'old', accepted: true}]});
  assert.equal(r2.fields['consent:download_email'], 'stale_version');
  const r3 = validateLead({formId: 'contact', fields: {firstName: 'A', email: EMAIL}, consents: [consent('contact_notice'), consent('sms_question')]});
  assert.equal(r3.fields.phone, 'required_for_sms');
  assert.equal(validateLead({formId: 'nope'}).code, 'unknown_form');
  assert.equal(validateLead({formId: 'email_download', fields: {firstName: 'A', email: EMAIL, asset: '../../etc'}, consents: [consent('download_email')]}).fields.asset, 'invalid');
});

test('spam: honeypot and too-fast submits answer ok and send nothing', async () => {
  const f1 = mockFetch();
  const a = await run(downloadBody({website: 'http://spam.example'}), {fetch: f1});
  assert.equal(a.res.status, 200);
  assert.equal(f1.calls.length, 0);
  const f2 = mockFetch();
  const b = await run(downloadBody({timing: {elapsedMs: 400}}), {fetch: f2});
  assert.equal(b.res.status, 200);
  assert.equal(f2.calls.length, 0);
});

test('rate limit: sixth post from one IP in 10 minutes gets 429', async () => {
  const store = memoryRateStore();
  let last;
  for (let i = 0; i < 6; i++) last = await run(downloadBody(), {rateStore: store});
  assert.equal(last.res.status, 429);
});

test('origin, method, content type and size are checked', async () => {
  assert.equal((await run(downloadBody(), {headers: {origin: 'https://evil.example'}})).res.status, 403);
  assert.equal((await run(downloadBody(), {headers: {'content-type': 'text/plain'}})).res.status, 415);
  assert.equal((await run('{bad json')).res.status, 400);
  assert.equal((await run(downloadBody({pad: 'x'.repeat(20000)}))).res.status, 413);
  const get = await handleLead(new ShimRequest('https://summithomeloans.com/api/lead'), ENV, {log() {}});
  assert.equal(get.status, 405);
});

test('Turnstile: verified when a secret is set; failure blocks the lead', async () => {
  const ok = mockFetch();
  const a = await run(downloadBody({turnstileToken: 'tok'}), {env: {...ENV, TURNSTILE_SECRET_KEY: 'secret'}, fetch: ok});
  assert.equal(a.res.status, 200);
  assert.equal(ok.calls[0].url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(ok.calls[0].body.response, 'tok');
  const bad = mockFetch({turnstile: () => ShimResponse.json({success: false})});
  const b = await run(downloadBody({turnstileToken: 'tok'}), {env: {...ENV, TURNSTILE_SECRET_KEY: 'secret'}, fetch: bad});
  assert.equal(b.res.status, 403);
  assert.equal(bad.calls.length, 1);
});

test('HighLevel failures: upsert or tags failing returns 502; note failing still succeeds', async () => {
  assert.equal((await run(downloadBody(), {fetch: mockFetch({'/contacts/upsert': () => new ShimResponse('{}', {status: 401})})})).res.status, 502);
  assert.equal((await run(downloadBody(), {fetch: mockFetch({'/tags': () => new ShimResponse('{}', {status: 422})})})).res.status, 502);
  assert.equal((await run(downloadBody(), {fetch: mockFetch({'/notes': () => new ShimResponse('{}', {status: 500})})})).res.status, 200);
  assert.equal((await run(downloadBody(), {fetch: () => { throw new TypeError('network'); }})).res.status, 502);
});

test('logs never contain personal data or the token', async () => {
  const all = [];
  for (const body of [downloadBody(), downloadBody({fields: {email: EMAIL}}), downloadBody({website: 'x'})]) {
    const {logs} = await run(body);
    all.push(...logs);
  }
  const {logs} = await run(downloadBody(), {fetch: mockFetch({'/contacts/upsert': () => new ShimResponse('{}', {status: 500})})});
  all.push(...logs);
  const text = JSON.stringify(all);
  assert.ok(all.length > 0);
  for (const secret of [EMAIL, 'Test', '203.0.113.9', 'test-token']) assert.ok(!text.includes(secret), secret);
});

test('custom field ids override keys when configured', () => {
  const lead = validateLead(downloadBody()).lead;
  const c = buildContact(lead, {locationId: 'l', consentAt: 't', fieldIds: {sh_loan_purpose: 'id-1'}});
  assert.ok(c.customFields.some(f => f.id === 'id-1' && f.fieldValue === 'Refinance' && !f.key));
});

test('phone normalization', () => {
  assert.equal(normalizePhone('801-555-0100'), '+18015550100');
  assert.equal(normalizePhone('1 (801) 555 0100'), '+18015550100');
  assert.equal(normalizePhone('555'), null);
  assert.equal(normalizePhone('0015550100'), null);
});

test('catalog: every form field exists, every PDF exists, sample loans match the engine', () => {
  for (const [id, form] of Object.entries(FORMS)) {
    for (const f of [...form.required, ...form.optional]) assert.ok(FIELDS[f], `${id}.${f}`);
    for (const k of [...form.consents.required, ...form.consents.optional]) assert.ok(CONSENTS[k], `${id} consent ${k}`);
  }
  for (const d of Object.values(DOWNLOADS)) {
    assert.ok(fs.existsSync(path.join('dist', d.pdf)), d.pdf);
    assert.match(d.tag, /^sh_download_[a-z_]+$/);
  }
  for (const [id, label] of Object.entries(SAMPLE_LOANS)) assert.equal(sampleProducts[id]?.label, label, id);
  assert.equal(Object.keys(SAMPLE_LOANS).length, Object.keys(sampleProducts).length);
});

test('consent wording matches docs/compliance/policy-notes.md', () => {
  const doc = fs.readFileSync('docs/compliance/policy-notes.md', 'utf8').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  const norm = s => s.replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  for (const key of ['contact_notice', 'sms_question', 'sms_marketing', 'upload_notice', 'upload_review', 'newsletter']) {
    assert.ok(norm(doc).includes(norm(consentText(key))), key);
  }
});

test('form pages load the module, keep downloads open and still block network calls', () => {
  const pages = {
    'buyer-resources': 5, refinance: 1, 'reverse-mortgage': 1, 'quote-review': 1, 'mortgage-rates': 0, 'get-started': 0,
  };
  for (const [route, slots] of Object.entries(pages)) {
    const html = fs.readFileSync(path.join('dist', route, 'index.html'), 'utf8');
    assert.ok(html.includes('<script type="module" src="/lead-capture.mjs"></script>'), route);
    assert.ok(html.includes('href="/lead-capture.css"'), route);
    assert.equal((html.match(/data-lead-email-me=/g) || []).length, slots, route);
    const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
    assert.match(csp, /script-src 'self'/, route);
    assert.ok(!/connect-src [^;]*'self'/.test(csp), `${route}: connect-src must stay closed while leads are off`);
    for (const m of html.matchAll(/data-lead-email-me="([^"]+)"/g)) {
      assert.ok(html.includes(`href="${DOWNLOADS[m[1]].pdf}" download`), `${route}: open download link for ${m[1]}`);
    }
  }
  assert.ok(fs.readFileSync('dist/mortgage-rates/index.html', 'utf8').includes('data-lead-email-comparison'));
});

test('get-started has the contact form with both text boxes, optional, and keeps the phone and email links', () => {
  const html = fs.readFileSync('dist/get-started/index.html', 'utf8');
  const card = html.slice(html.indexOf('<section id="question"'), html.indexOf('<section id="advisor"'));
  assert.match(card, /<form [^>]*data-lead-form="contact"[^>]*hidden>/);
  for (const k of ['sms_question', 'sms_loan_updates', 'contact_notice']) assert.ok(card.includes(`<div data-consent="${k}"></div>`), k);
  assert.ok(card.includes('href="tel:+18018558535"') && card.includes('href="mailto:'));
  const form = FORMS.contact;
  for (const [, name] of card.matchAll(/ name="([^"]+)"/g)) assert.ok([...form.required, ...form.optional].includes(name), name);
  for (const [, v] of card.matchAll(/<option value="([^"]+)"/g)) assert.ok(FIELDS.loanPurpose.options.includes(v), v);
});

test('no secrets in the repo files for leads', () => {
  const ex = fs.readFileSync('.env.example', 'utf8');
  assert.match(ex, /^LEADS_ENABLED=false$/m);
  for (const line of ex.split('\n').filter(l => /^[A-Z_]+=/.test(l))) {
    const v = line.split('=').slice(1).join('=');
    assert.ok(!v || /placeholder|^false$|^v3$|summithomeloans\.com/.test(v), line);
  }
  const client = ['dist/lead-capture.mjs', 'dist/lead-config.mjs', 'dist/lead-forms.mjs'].map(f => fs.readFileSync(f, 'utf8')).join('\n');
  assert.ok(!/leadconnectorhq|HIGHLEVEL_TOKEN|Bearer/.test(client), 'no HighLevel endpoint or token in browser code');
});

test('a $0 mortgage balance is accepted; a $0 home value is not (N19)', () => {
  const send = fields => validateLead({formId: 'reverse_mortgage', fields: {firstName: 'Test', email: EMAIL, ...fields}, consents: [consent('contact_notice')]});
  const ok = send({mortgageBalance: '0'});
  assert.equal(ok.ok, true, JSON.stringify(ok));
  assert.equal(ok.lead.values.mortgageBalance, 0);
  assert.equal(send({mortgageBalance: '-1'}).fields.mortgageBalance, 'invalid');
  assert.equal(send({price: '0'}).fields.price, 'invalid');
});

test('note and tags helpers are stable for the newsletter form', () => {
  const lead = validateLead({formId: 'newsletter', fields: {email: EMAIL}, consents: [consent('newsletter')]}).lead;
  assert.deepEqual(buildTags(lead).sort(), ['consent-email-only', 'sh_newsletter']);
  assert.match(buildNote(lead, {consentAt: 't', requestId: 'r'}), /newsletter-2026-12-v2/);
});

test('first-touch attribution keeps ad click ids and drops email-like values', async () => {
  const {data, fetch} = await run(downloadBody({attribution: {
    landingPage: '/refinance/', utm_source: 'google', utm_campaign: 'name@example.com',
    gbraid: 'g-123', wbraid: 'w-456', msclkid: 'm-789', fbclid: 'not-kept',
  }}));
  assert.equal(data.ok, true);
  const cf = Object.fromEntries(fetch.calls[0].body.customFields.map(f => [f.key, f.fieldValue]));
  assert.equal(cf.sh_gbraid, 'g-123');
  assert.equal(cf.sh_wbraid, 'w-456');
  assert.equal(cf.sh_msclkid, 'm-789');
  assert.equal(cf.sh_utm_campaign, undefined, 'email-like UTM value must be dropped');
  assert.equal(cf.sh_fbclid, undefined, 'keys outside the allowlist are ignored');
});

test('homepage newsletter signup uses the HighLevel lead path, not the old preview stub', () => {
  const html = fs.readFileSync('dist/index.html', 'utf8');
  assert.ok(html.includes('<script type="module" src="/lead-capture.mjs"></script>'));
  assert.ok(!html.includes('/summit-newsletter.mjs'));
  assert.match(html, /<form data-lead-form="newsletter"[^>]*hidden>/);
  assert.match(html, /name="email"/);
  assert.ok(html.includes('data-consent="newsletter"'));
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(!/connect-src [^;]*'self'/.test(csp), 'connect-src stays closed while leads are off');
});
