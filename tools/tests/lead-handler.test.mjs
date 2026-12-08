// Lead capture: server handler (mocked fetch, no network) and the "nothing leaves
// the browser while off" guarantees on the pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {handleLead, validateLead, buildContact, buildTags, buildNote, normalizePhone, memoryRateStore} from '../../server/lead-handler.mjs';
import {LEADS_ENABLED} from '../../dist/lead-config.mjs';
import {CONSENTS, consentText, consentVersion} from '../../dist/lead-consent.mjs';
import {FORMS, FIELDS, DOWNLOADS, SAMPLE_LOANS} from '../../dist/lead-forms.mjs';
import {sampleProducts} from '../../dist/mortgage-rates/sample-engine.mjs';

const ENV = {
  LEADS_ENABLED: 'true', HIGHLEVEL_TOKEN: 'test-token', HIGHLEVEL_LOCATION_ID: 'loc-test',
  HIGHLEVEL_PIPELINE_BORROWER_ID: 'pipe-b', HIGHLEVEL_STAGE_BORROWER_NEW_ID: 'stage-b',
  HIGHLEVEL_PIPELINE_REALTOR_ID: 'pipe-r', HIGHLEVEL_STAGE_REALTOR_NEW_ID: 'stage-r',
  ALLOWED_ORIGINS: 'https://summithomeloans.com',
};
const EMAIL = 'test.person@example.com';

function mockFetch(overrides = {}) {
  const calls = [];
  const fn = async (url, init = {}) => {
    const u = String(url);
    calls.push({url: u, init, body: init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : init.body ? JSON.parse(init.body) : null});
    for (const [part, reply] of Object.entries(overrides)) if (u.includes(part)) return reply();
    if (u.includes('/contacts/upsert')) return Response.json({new: true, contact: {id: 'c-123'}}, {status: 201});
    if (u.endsWith('/tags')) return Response.json({tags: [], tagsAdded: []}, {status: 201});
    if (u.includes('/opportunities/')) return Response.json({opportunity: {id: 'o-1'}}, {status: 201});
    if (u.endsWith('/notes')) return Response.json({note: {id: 'n-1'}}, {status: 201});
    if (u.includes('turnstile')) return Response.json({success: true});
    return new Response('not found', {status: 404});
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
const req = (body, headers = {}) => new Request('https://summithomeloans.com/api/lead', {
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
  assert.equal(cf.sh_consent_text_version, 'download-email-2026-12-v1');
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

test('newsletter box on a download adds sh_newsletter', async () => {
  const {fetch} = await run(downloadBody({consents: [consent('download_email'), consent('newsletter')]}));
  assert.ok(fetch.calls[1].body.tags.includes('sh_newsletter'));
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
  assert.match(fetch.calls.at(-1).body.body, /hypothetical sample/);
});

test('realtor signup goes to the realtor pipeline; duplicate opportunity is not an error', async () => {
  const f = mockFetch({'/opportunities/': () => Response.json({code: 'OPPORTUNITY_NO_DUPLICATE', meta: {existingId: 'o-0'}}, {status: 400})});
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

test('phone without SMS consent blocks texts; with consent records it', async () => {
  const base = {formId: 'quote_review', page: '/quote-review/', fields: {firstName: 'Test', email: EMAIL, phone: '(801) 555-0142'}, timing: {elapsedMs: 9000}, website: ''};
  const a = await run({...base, consents: [consent('contact_notice')]});
  assert.deepEqual(a.fetch.calls[0].body.dndSettings, {sms: {status: 'active'}});
  assert.equal(a.fetch.calls[0].body.phone, '+18015550142');
  const b = await run({...base, consents: [consent('contact_notice'), consent('sms_question')]});
  assert.equal(b.fetch.calls[0].body.dndSettings, undefined);
  const cf = Object.fromEntries(b.fetch.calls[0].body.customFields.map(f => [f.key, f.fieldValue]));
  assert.equal(cf.sh_consent_sms, 'Yes');
  assert.ok(b.fetch.calls[1].body.tags.includes('consent-sms'));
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
  const get = await handleLead(new Request('https://summithomeloans.com/api/lead'), ENV, {log() {}});
  assert.equal(get.status, 405);
});

test('Turnstile: verified when a secret is set; failure blocks the lead', async () => {
  const ok = mockFetch();
  const a = await run(downloadBody({turnstileToken: 'tok'}), {env: {...ENV, TURNSTILE_SECRET_KEY: 'secret'}, fetch: ok});
  assert.equal(a.res.status, 200);
  assert.equal(ok.calls[0].url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(ok.calls[0].body.response, 'tok');
  const bad = mockFetch({turnstile: () => Response.json({success: false})});
  const b = await run(downloadBody({turnstileToken: 'tok'}), {env: {...ENV, TURNSTILE_SECRET_KEY: 'secret'}, fetch: bad});
  assert.equal(b.res.status, 403);
  assert.equal(bad.calls.length, 1);
});

test('HighLevel failures: upsert or tags failing returns 502; note failing still succeeds', async () => {
  assert.equal((await run(downloadBody(), {fetch: mockFetch({'/contacts/upsert': () => new Response('{}', {status: 401})})})).res.status, 502);
  assert.equal((await run(downloadBody(), {fetch: mockFetch({'/tags': () => new Response('{}', {status: 422})})})).res.status, 502);
  assert.equal((await run(downloadBody(), {fetch: mockFetch({'/notes': () => new Response('{}', {status: 500})})})).res.status, 200);
  assert.equal((await run(downloadBody(), {fetch: async () => { throw new TypeError('network'); }})).res.status, 502);
});

test('logs never contain personal data or the token', async () => {
  const all = [];
  for (const body of [downloadBody(), downloadBody({fields: {email: EMAIL}}), downloadBody({website: 'x'})]) {
    const {logs} = await run(body);
    all.push(...logs);
  }
  const {logs} = await run(downloadBody(), {fetch: mockFetch({'/contacts/upsert': () => new Response('{}', {status: 500})})});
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
    'buyer-resources': 5, refinance: 1, 'reverse-mortgage': 1, 'quote-review': 1, 'mortgage-rates': 0,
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

test('note and tags helpers are stable for the newsletter form', () => {
  const lead = validateLead({formId: 'newsletter', fields: {email: EMAIL}, consents: [consent('newsletter')]}).lead;
  assert.deepEqual(buildTags(lead).sort(), ['consent-email-only', 'sh_newsletter']);
  assert.match(buildNote(lead, {consentAt: 't', requestId: 'r'}), /newsletter-2026-12-v1/);
});
