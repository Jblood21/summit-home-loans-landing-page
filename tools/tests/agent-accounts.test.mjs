// Agent accounts end to end against the real portal server, plus the site switch. Made-up people only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {createPortal} from '../../portal/server.mjs';
import {base32Decode, totp} from '../../portal/lib/security.mjs';
import {highLevelMailer, RESET_LINK_MS, SIGN_UP_LINK_MS, UNUSED_DAYS, TERMS_VERSION} from '../../portal/lib/agent-accounts.mjs';
import {SUMMIT_LOCATION_ID, LOANBASECAMP_URL, TOURADOOR_URL} from '../../portal/lib/agent-tools.mjs';
import {applyAgentAccounts, AGENT_ACCOUNTS_ENABLED, LOCAL_PORTAL} from '../agent-accounts.mjs';

const PW = 'quiet fixture meadow 41', PW2 = 'second fixture harbor 52';
const SIGN_UP = {name: 'Pat Example', email: 'pat@example.com', license: '0100-SA', licenseState: 'UT', agree: true};
const SNAPSHOT = {version: 1, role: 'listing', property: {address: '1 Sample St', beds: '3'}, upgrades: [{item: 'Roof', year: '2020', cost: '9000'}]};

async function start(t, opts = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'summit-agents-test-'));
  const clock = {t: Date.parse('2026-12-09T17:00:00Z')};
  const mails = [];
  const server = createPortal({encKey: randomBytes(32).toString('base64'), dataDir: dir, now: () => new Date(clock.t), scryptN: 1 << 14,
    agentAccounts: true, agentsOnly: true, onMail: m => mails.push(m), agentLimits: {perIpPerHour: 100}, ...opts});
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  t.after(async () => { await new Promise(r => server.close(r)); fs.rmSync(dir, {recursive: true, force: true}); });
  const secrets = {}; // email -> authenticator secret
  const client = () => {
    let cookie = '', csrf = '';
    const call = async (p, body) => {
      const r = await fetch(origin + p, {method: body ? 'POST' : 'GET', redirect: 'manual', body: body && JSON.stringify(body),
        headers: {...(cookie && {Cookie: cookie}), ...(body && {Origin: origin, 'X-Summit-Portal': '1', 'Content-Type': 'application/json', 'X-CSRF-Token': csrf})}});
      const jar = r.headers.get('set-cookie');
      if (jar) cookie = jar.split(';')[0];
      const data = r.headers.get('content-type')?.includes('json') ? await r.json() : await r.text();
      await server.portal.agents.mailIdle();
      return {status: r.status, data};
    };
    const refresh = async () => { csrf = (await call('/api/session')).data.csrf; };
    // Codes can't be reused, so move to the next one each time.
    const code = email => { clock.t += 30_000; return totp(base32Decode(secrets[email]), clock.t); };
    return {call, code, async login(email, password) {
      const r = await call('/api/login', {email, password, code: secrets[email] && code(email)});
      if (r.status === 200) await refresh();
      return r;
    }, async setUpTwoStep(email, password) {
      secrets[email] = (await call('/api/totp/setup', {})).data.secret;
      const r = await call('/api/totp/confirm', {code: totp(base32Decode(secrets[email]), clock.t), current: password});
      await refresh();
      return r;
    }};
  };
  const linkToken = () => /#set-password=(\S+)/.exec(mails.at(-1).text)[1];
  const join = async (extra = {}, password = PW) => {
    const c = client(), email = extra.email || SIGN_UP.email;
    assert.equal((await c.call('/api/agent/sign-up', {...SIGN_UP, ...extra})).status, 200);
    const r = await c.call('/api/agent/set-password', {token: linkToken(), password});
    assert.deepEqual(r, {status: 200, data: {ok: true, created: true}});
    assert.equal((await c.login(email, password)).data.stage, 'mfa');
    assert.equal((await c.call('/api/packets')).status, 403, 'no access before two-step sign-in is set up');
    assert.equal((await c.setUpTwoStep(email, password)).data.stage, 'full');
    return c;
  };
  const users = () => JSON.parse(fs.readFileSync(path.join(dir, 'accounts.json'), 'utf8')).users;
  return {dir, clock, mails, server, origin, client, linkToken, join, users};
}

test('sign up, confirm, save work, sign out, sign in again and reopen it', async t => {
  const site = await start(t);
  const a = await site.join();
  const saved = await a.call('/api/packets', {snapshot: SNAPSHOT});
  assert.equal(saved.status, 200);
  assert.equal((await a.call('/api/logout', {})).status, 200);
  assert.equal((await a.call('/api/packets')).status, 401, 'signed out');
  const again = site.client();
  assert.equal((await again.call('/api/login', {email: SIGN_UP.email, password: PW})).data.needCode, true);
  assert.equal((await again.login(SIGN_UP.email, PW)).status, 200);
  const {data} = await again.call('/api/packets/' + saved.data.packet.id);
  assert.equal(data.packet.snapshot.property.address, '1 Sample St');
  assert.equal(data.packet.snapshot.upgrades[0].item, 'Roof');
  const page = await again.call('/agent/appraisal-prep/');
  assert.doesNotMatch(page.data, /agent-accounts|create one free/); // signed-in agents aren't told to sign in
  assert.ok(!page.data.includes('sends nothing anywhere'), 'the signed-in tool can save to Summit, so it must not say it sends nothing');
  assert.equal((await again.call('/api/totp/disable', {current: PW, currentCode: again.code(SIGN_UP.email)})).status, 403, 'agents keep two-step on');
  const u = site.users()[0];
  assert.deepEqual(u.license, {number: '0100-SA', state: 'UT', checkedAt: null});
  assert.equal(u.terms.version, TERMS_VERSION);
  // Another agent can't open it.
  const b = await site.join({email: 'lee@example.com', name: 'Lee Example'}, PW2);
  assert.equal((await b.call('/api/packets/' + saved.data.packet.id)).status, 404);
  assert.deepEqual((await b.call('/api/packets')).data.packets, []);
});

test('no account exists until the emailed link is used; links are stored hashed, work once and expire', async t => {
  const site = await start(t);
  const c = site.client();
  await c.call('/api/agent/sign-up', SIGN_UP);
  assert.equal((await c.login(SIGN_UP.email, PW)).status, 401);
  const link = site.linkToken();
  assert.ok(!fs.readFileSync(path.join(site.dir, 'agent-links.json'), 'utf8').includes(link));
  assert.equal((await c.call('/api/agent/set-password', {token: link, password: 'short'})).status, 400);
  const both = await Promise.all([c.call('/api/agent/set-password', {token: link, password: PW}), site.client().call('/api/agent/set-password', {token: link, password: PW2})]);
  assert.deepEqual(both.map(r => r.status).sort(), [200, 400], 'the same link sent twice works once');
  assert.equal(site.users().length, 1);
  await c.call('/api/agent/sign-up', {...SIGN_UP, email: 'late@example.com'});
  site.clock.t += SIGN_UP_LINK_MS + 1;
  assert.equal((await c.call('/api/agent/set-password', {token: site.linkToken(), password: PW})).data.code, 'link');
  site.server.portal.agents.purgeAgents({dryRun: false});
  assert.equal(fs.readFileSync(path.join(site.dir, 'agent-links.json'), 'utf8').trim(), '[]', 'unconfirmed details are deleted');
});

test('sign-up checks its fields and does not reveal who has an account', async t => {
  const site = await start(t);
  const c = site.client();
  for (const bad of [{name: ''}, {email: 'nope'}, {license: ''}, {license: 'abc'}, {licenseState: 'ZZ'}, {agree: false}, {agree: 'yes'}])
    assert.equal((await c.call('/api/agent/sign-up', {...SIGN_UP, ...bad})).status, 400, JSON.stringify(bad));
  assert.equal((await c.call('/api/agent/sign-up', {...SIGN_UP, website: 'spam'})).status, 200);
  assert.equal(site.mails.length, 0, 'honeypot sends nothing');
  await site.join();
  const known = await c.call('/api/agent/sign-up', SIGN_UP);
  assert.match(site.mails.at(-1).subject, /already have/);
  assert.ok(!site.mails.at(-1).text.includes('set-password='));
  assert.deepEqual(await c.call('/api/agent/sign-up', {...SIGN_UP, email: 'new@example.com'}), known);
  const n = site.mails.length;
  assert.deepEqual(await c.call('/api/agent/forgot', {email: 'nobody@example.com'}), await c.call('/api/agent/forgot', {email: SIGN_UP.email}));
  assert.equal(site.mails.length, n + 1);
});

test('password reset: one hour, one use, signs out other sessions, keeps two-step sign-in', async t => {
  const site = await start(t);
  const a = await site.join();
  const c = site.client();
  site.clock.t += 2 * 3600_000; // a new hour for the per-email limit
  const b = site.client();
  await b.login(SIGN_UP.email, PW);
  await c.call('/api/agent/forgot', {email: SIGN_UP.email});
  const first = site.linkToken();
  await c.call('/api/agent/forgot', {email: SIGN_UP.email});
  const second = site.linkToken();
  assert.equal((await c.call('/api/agent/set-password', {token: first, password: PW2})).status, 400, 'a newer link replaces the older one');
  assert.deepEqual((await c.call('/api/agent/set-password', {token: second, password: PW2})).data, {ok: true, created: false});
  assert.equal((await c.call('/api/agent/set-password', {token: second, password: PW})).status, 400);
  for (const x of [a, b]) assert.equal((await x.call('/api/packets')).status, 401, 'earlier sessions ended');
  assert.equal((await c.login(SIGN_UP.email, PW)).status, 401, 'old password');
  assert.equal((await c.call('/api/login', {email: SIGN_UP.email, password: PW2})).data.needCode, true);
  assert.equal((await c.login(SIGN_UP.email, PW2)).data.stage, 'full');
  site.clock.t += 2 * 3600_000;
  await c.call('/api/agent/forgot', {email: SIGN_UP.email});
  site.clock.t += RESET_LINK_MS + 1;
  assert.equal((await c.call('/api/agent/set-password', {token: site.linkToken(), password: PW})).status, 400);
});

test('Summit team passwords and disabled agents cannot be reset by email', async t => {
  const site = await start(t);
  await site.server.portal.createUser({email: 'staff@example.com', name: 'Test Staff', role: 'staff', password: PW, mustChange: false});
  await site.join();
  const f = path.join(site.dir, 'accounts.json');
  const a = JSON.parse(fs.readFileSync(f, 'utf8'));
  a.users.find(u => u.role === 'agent').disabled = true;
  fs.writeFileSync(f, JSON.stringify(a));
  const n = site.mails.length;
  await site.client().call('/api/agent/forgot', {email: 'staff@example.com'});
  await site.client().call('/api/agent/forgot', {email: SIGN_UP.email});
  assert.equal(site.mails.length, n);
});

test('requests are limited per connection and per email', async t => {
  const site = await start(t, {agentLimits: {perIpPerHour: 5}});
  const codes = [];
  for (let i = 0; i < 6; i++) codes.push((await site.client().call('/api/agent/forgot', {email: 'x@example.com'})).status);
  assert.deepEqual(codes, [200, 200, 200, 200, 200, 429]);
  const site2 = await start(t);
  for (let i = 0; i < 5; i++) await site2.client().call('/api/agent/sign-up', SIGN_UP);
  assert.equal(site2.mails.length, 3);
});

test('staff see the license and mark it checked; agents cannot', async t => {
  const site = await start(t);
  const a = await site.join();
  const id = site.users()[0].id;
  assert.equal((await a.call('/api/staff/accounts/' + id + '/license-checked', {})).status, 404);
  await site.server.portal.createUser({email: 'staff@example.com', name: 'Test Staff', role: 'staff', password: PW2, mustChange: false});
  const s = site.client();
  await s.login('staff@example.com', PW2);
  await s.setUpTwoStep('staff@example.com', PW2);
  assert.equal((await s.call('/api/staff/accounts')).data.accounts[0].license.number, '0100-SA');
  assert.ok((await s.call('/api/staff/accounts/' + id + '/license-checked', {})).data.license.checkedAt);
});

test('tools: each agent gets links only for their own ready tools; staff set them and the log records it', async t => {
  const site = await start(t);
  const a = await site.join(), b = await site.join({email: 'sam@example.com', name: 'Sam Example', license: '0101-SA'});
  const [idA, idB] = site.users().map(u => u.id);
  await site.server.portal.createUser({email: 'staff@example.com', name: 'Test Staff', role: 'staff', password: PW2, mustChange: false});
  const s = site.client();
  await s.login('staff@example.com', PW2);
  await s.setUpTwoStep('staff@example.com', PW2);
  const ID = 'TESTlocationFake0001', url = id => '/api/staff/accounts/' + id + '/tools';
  const set = (id, highLevelReady, highLevelLocationId, touradoorReady) => s.call(url(id), {highLevelReady, highLevelLocationId, touradoorReady});
  const tools = async c => (await c.call('/api/session')).data.tools;
  const log = () => site.server.portal.readAudit(500).filter(x => x.action === 'account.tools');

  assert.deepEqual(await tools(a), {loanBaseCamp: LOANBASECAMP_URL}, 'nothing about tools that are not ready');
  assert.equal(await tools(s), undefined, 'staff get no agent tools');
  assert.equal((await a.call(url(idA), {highLevelReady: true, highLevelLocationId: ID, touradoorReady: true})).status, 404, 'agents cannot set tools');

  // Only a bare sub-account ID is accepted, never an address, and never Summit's own sub-account.
  for (const bad of ['', 'https://evil.example/', '../../' + ID, ID + '/x', ID + '?a=1', ID.slice(1), 'javascript:alert(1)aa', SUMMIT_LOCATION_ID]) {
    const r = await set(idA, true, bad, false);
    assert.equal(r.status, 400, bad);
    assert.equal(r.data.field, 'highLevelLocationId');
  }
  assert.equal((await s.call(url(idA), {highLevelReady: 'true', highLevelLocationId: ID, touradoorReady: false})).status, 400);
  assert.equal(log().length, 0, 'refused changes save nothing');

  assert.equal((await set(idA, false, ID, true)).status, 200);
  assert.deepEqual(await tools(a), {loanBaseCamp: LOANBASECAMP_URL, touradoor: TOURADOOR_URL}, 'an ID alone does not show the HighLevel card');
  assert.equal((await set(idA, true, ID, true)).status, 200);
  assert.deepEqual(await tools(a), {loanBaseCamp: LOANBASECAMP_URL, touradoor: TOURADOOR_URL, highLevel: 'https://app.gohighlevel.com/v2/location/' + ID + '/dashboard'});
  assert.deepEqual(await tools(b), {loanBaseCamp: LOANBASECAMP_URL}, 'another agent is unaffected');
  assert.ok(!JSON.stringify((await b.call('/api/session')).data).includes(ID));
  assert.equal((await b.call('/api/staff/accounts')).status, 404);
  assert.equal((await set(idB, true, ID, false)).status, 400, 'one sub-account belongs to one agent');
  assert.equal((await set(site.users()[2].id, false, '', false)).status, 400, 'staff accounts have no tools');

  await set(idA, true, ID, true); // no change, no entry
  assert.equal(log().length, 2);
  assert.ok(log().every(x => x.actor === 'staff@example.com' && x.target === idA && !x.detail.includes(ID)));
  assert.equal((await set(idA, false, '', false)).status, 200);
  assert.deepEqual(await tools(a), {loanBaseCamp: LOANBASECAMP_URL});
  assert.deepEqual(site.users()[0].tools, {highLevel: {ready: false, locationId: ''}, touradoor: {ready: false}}, 'only a status and an ID are stored');
  assert.ok(site.server.portal.verifyAuditChain());
});

test('tools: the HighLevel address is one configured https origin, and half signed-in agents get no links', async t => {
  for (const bad of ['http://crm.example.com', 'https://crm.example.com/path', 'https://user@crm.example.com', 'javascript:alert(1)'])
    assert.throws(() => createPortal({encKey: randomBytes(32).toString('base64'), dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'summit-agents-test-')), agentHighLevelOrigin: bad}), /AGENT_HIGHLEVEL_ORIGIN/);
  const site = await start(t);
  const c = site.client();
  await c.call('/api/agent/sign-up', SIGN_UP);
  await c.call('/api/agent/set-password', {token: site.linkToken(), password: PW});
  assert.equal((await c.login(SIGN_UP.email, PW)).data.stage, 'mfa');
  assert.equal((await c.call('/api/session')).data.tools, undefined);
});

test('closing an account needs the password and a code, and deletes the account and its packets', async t => {
  const site = await start(t);
  const a = await site.join();
  await a.call('/api/packets', {snapshot: SNAPSHOT});
  assert.equal(fs.readdirSync(path.join(site.dir, 'packets')).length, 1);
  assert.equal((await a.call('/api/agent/close', {current: 'wrong'})).status, 400);
  assert.equal((await a.call('/api/agent/close', {current: PW})).data.needCode, true);
  assert.equal(site.users().length, 1);
  assert.equal((await a.call('/api/agent/close', {current: PW, currentCode: a.code(SIGN_UP.email)})).status, 200);
  assert.equal(site.users().length, 0);
  assert.equal(fs.readdirSync(path.join(site.dir, 'packets')).length, 0);
  assert.equal((await a.call('/api/packets')).status, 401);
});

test('agent accounts unused for two years are deleted; team accounts and active agents are not', async t => {
  const site = await start(t);
  const a = await site.join();
  await a.call('/api/packets', {snapshot: SNAPSHOT});
  await site.server.portal.createUser({email: 'staff@example.com', name: 'Test Staff', role: 'staff', password: PW});
  site.clock.t += (UNUSED_DAYS - 1) * 864e5;
  assert.equal(site.server.portal.agents.purgeAgents({dryRun: false}).due.length, 0);
  site.clock.t += 2 * 864e5;
  assert.equal(site.server.portal.agents.purgeAgents().due.length, 1);
  assert.equal(site.users().length, 2, 'dry run deletes nothing');
  site.server.portal.agents.purgeAgents({dryRun: false});
  assert.deepEqual(site.users().map(u => u.role), ['staff']);
  assert.equal(fs.readdirSync(path.join(site.dir, 'packets')).length, 0);
});

test('security log entries go after 12 months and the integrity check still works', async t => {
  const site = await start(t);
  const {audit, purgeAudit, readAudit, verifyAuditChain, files} = site.server.portal;
  audit({actor: 'old@example.com', action: 'login.ok'});
  site.clock.t += 200 * 864e5;
  audit({actor: 'mid', action: 'login.ok'});
  assert.equal(purgeAudit(), 0);
  site.clock.t += 166 * 864e5;
  assert.equal(purgeAudit(), 1);
  assert.ok(!fs.readFileSync(files.audit, 'utf8').includes('old@example.com'));
  audit({actor: 'new', action: 'login.ok'});
  assert.equal(readAudit().length, 2);
  assert.equal(verifyAuditChain(), true);
  site.clock.t += 400 * 864e5;
  assert.equal(purgeAudit(), 2);
  audit({actor: 'later', action: 'login.ok'});
  assert.equal(verifyAuditChain(), true, 'still checks out after every old entry is gone');
  fs.writeFileSync(files.audit, fs.readFileSync(files.audit, 'utf8').replace('later', 'edited'));
  assert.equal(verifyAuditChain(), false);
  site.clock.t += 400 * 864e5;
  assert.equal(purgeAudit(), 0, 'a tampered log is never trimmed');
});

test('off by default: no sign-up or reset; agents-only closes the upload and loan officer areas', async t => {
  const off = await start(t, {agentAccounts: false});
  for (const p of ['sign-up', 'forgot', 'set-password']) assert.equal((await off.client().call('/api/agent/' + p, SIGN_UP)).status, 503);
  assert.equal((await off.client().call('/api/session')).data.features.signUp, false);
  assert.ok(!fs.existsSync(path.join(off.dir, 'agent-links.json')));
  for (const p of ['/upload/', '/lo/', '/lo-admin/']) assert.equal((await off.client().call(p)).status, 404, p);
  assert.equal((await off.client().call('/api/uploads', {})).status, 404);
});

test('a public address needs https, secure cookies and real email settings', () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'summit-agents-test-'));
  const base = {encKey: randomBytes(32).toString('base64'), dataDir, agentAccounts: true, env: {}};
  assert.throws(() => createPortal({...base, publicOrigin: 'http://agents.example.com', secureCookies: true}), /https/);
  assert.throws(() => createPortal({...base, publicOrigin: 'https://agents.example.com'}), /secure cookies/);
  assert.throws(() => createPortal({...base, publicOrigin: 'https://agents.example.com', secureCookies: true}), /HIGHLEVEL_TOKEN/);
  fs.rmSync(dataDir, {recursive: true, force: true});
});

test('HighLevel email: contact without tags, then one email', async () => {
  const calls = [];
  const send = highLevelMailer({env: {HIGHLEVEL_TOKEN: 'test', HIGHLEVEL_LOCATION_ID: 'loc', AGENT_MAIL_FROM: 'agents@example.com'},
    fetchImpl: async (url, o) => { calls.push([url, JSON.parse(o.body)]); return Response.json({contact: {id: 'c1'}}); }});
  await send({to: 'pat@example.com', name: 'Pat', subject: 'S', text: 'Open <this>\n\nhttps://agents.example.com/#set-password=abc'});
  assert.deepEqual(calls.map(c => new URL(c[0]).pathname), ['/contacts/upsert', '/conversations/messages']);
  assert.ok(!('tags' in calls[0][1]));
  assert.equal(calls[1][1].type, 'Email');
  assert.match(calls[1][1].html, /Open &lt;this&gt;.*<a href="https:\/\/agents\.example\.com\/#set-password=abc">/);
});

const PAGES = ['dist/realtors/index.html', 'dist/realtors/sign-in/index.html', 'dist/realtors/appraisal-prep/index.html'];
test('site switch: off leaves accounts out of the live pages, on uses the live address', () => {
  assert.equal(AGENT_ACCOUNTS_ENABLED, false, 'Alan turns this on');
  for (const f of PAGES) {
    const html = fs.readFileSync(f, 'utf8');
    assert.ok(!/available yet|opening soon|once it opens/i.test(html), f);
    const off = applyAgentAccounts(html), on = applyAgentAccounts(html, {enabled: true, origin: 'https://agents.example.com'});
    assert.ok(!/Summit agent account|127\.0\.0\.1/.test(off), f + ' off');
    assert.ok(/Summit agent account/.test(on) && !/127\.0\.0\.1|agent-accounts -->/.test(on), f + ' on');
  }
  assert.ok(fs.readFileSync(PAGES[1], 'utf8').includes(LOCAL_PORTAL + '/#sign-up'));
  assert.throws(() => applyAgentAccounts('', {enabled: true, origin: ''}), /AGENT_PORTAL_ORIGIN/);
  assert.throws(() => applyAgentAccounts(`<a href="${LOCAL_PORTAL}/">x</a>`), /outside/);
});
