import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server.mjs';
import { createPublicApp } from '../src/public-server.mjs';
import { createStore, publishDraft, saveDraft, saveStore } from '../src/sheet-store.mjs';
import { FactsError, emptyFacts, parseMiCard, recordCompLimit, recordMiCard, saveFacts } from '../src/lender-facts.mjs';
import { sheetA, sheetB, ladder, NOW } from './pricing-fixtures.mjs';

const password = 'a-staging-only-fixture-password-9000';
const withFee = (sheet, lenderFee) => ({ ...sheet, products: sheet.products.map((p) => ({ ...p, lenderFee })) });
const A = () => withFee(sheetA(), 1000), B = () => withFee(sheetB(), 1500);
const CARD = 'LTV, 680-739, 740-850\n80.01-90, 0.5, 0.3\n90.01-95, 0.7, 0.4';
const request = { option: 'CONV5', price: 400000, downPayment: 80000, state: 'UT', purpose: 'purchase', occupancy: 'primary', units: 1, propertyType: 'single-family', ficoBand: [740, 759],
  firstTimeBuyer: false, annualTax: 2400, annualInsurance: 1200, monthlyHoa: 25 };

async function listen(t, server) {
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });
  t.after(() => new Promise((r) => { server.close(r); server.closeAllConnections(); }));
  return `http://127.0.0.1:${server.address().port}`;
}
function files(t) {
  const root = mkdtempSync(join(tmpdir(), 'summit-live-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return { root, storeFile: join(root, 'sheets.json'), factsFile: join(root, 'facts.json') };
}
async function publicApp(t, over = {}) {
  const { storeFile, factsFile } = files(t);
  let store = createStore();
  for (const s of [A(), B()]) store = publishDraft(saveDraft(store, s, { now: NOW }).state, s.lenderId, 'UT', { approval: 'PUBLISH', parityRef: 'TEST parity', now: NOW, liveEnabled: true });
  saveStore(storeFile, store);
  const origin = await listen(t, createPublicApp({ storeFile, factsFile, enableLive: true, now: () => NOW, ...over }));
  const post = (body, headers = {}) => fetch(`${origin}/api/live-quote`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { origin, post, storeFile, quote: async (body) => (await post(body)).json() };
}

test('public quote: three options in order, rate with APR, and only the approved fields', async (t) => {
  const { quote } = await publicApp(t);
  const q = await quote(request);
  assert.deepEqual(Object.keys(q).sort(), ['creditRange', 'lockDays', 'options', 'ratesAsOf', 'status']);
  assert.deepEqual([q.status, q.ratesAsOf, q.creditRange, q.lockDays], ['available', '2026-12-08T16:00:00.000Z', [740, 759], 30]);
  assert.deepEqual(q.options.map((o) => [o.label, o.ratePct, o.pointsPct, o.points]), [['Lower rate', 6.125, 2.125, 6800], ['Balanced', 6.5, 1, 3200], ['Lower cost', 6.875, 0, 0]]);
  for (const o of q.options) {
    assert.deepEqual(Object.keys(o).sort(), ['aprPct', 'downPayment', 'downPct', 'label', 'loanAmount', 'monthlyHoa', 'monthlyInsurance', 'monthlyKnownTotal', 'monthlyMi', 'monthlyMiMonths', 'monthlyPi',
      'monthlyTax', 'monthlyTotal', 'numberOfPayments', 'points', 'pointsPct', 'program', 'ratePct', 'role']);
    assert.ok(o.aprPct > o.ratePct);
    assert.deepEqual([o.numberOfPayments, o.downPayment, o.loanAmount, o.monthlyMi], [360, 80000, 320000, 0]);
    assert.equal(Math.round(o.monthlyTotal * 100), Math.round((o.monthlyPi + 200 + 100 + 25) * 100));
  }
  // Nothing internal anywhere in the body.
  const text = JSON.stringify(q);
  for (const word of ['lender', 'internal', 'ladder', 'excluded', 'variants', 'sheet', 'fees', 'cashToClose', 'comp', 'missing', 'credit":', 'discountCost']) assert.equal(text.includes(word), false, word);
});

test('public quote: refusals carry a plain reason and no numbers; extra details are refused', async (t) => {
  const { post, quote } = await publicApp(t);
  const refused = async (over) => { const q = await quote({ ...request, ...over }); return [q.status, q.reason, q.options, Object.keys(q).length]; };
  for (const over of [{ occupancy: 'investment' }, { units: 2 }, { propertyType: 'condo' }, { purpose: 'refinance' }, { state: 'ID' }, { state: 'TX' }, { downPayment: 20000 }, { option: 'FHA35' }])
    assert.deepEqual(await refused(over), ['unavailable', 'call-summit', [], 4], JSON.stringify(over));
  for (const over of [{ price: 'a lot' }, { state: undefined }, { downPayment: 100 }]) assert.deepEqual(await refused(over), ['unavailable', 'check-details', [], 4], JSON.stringify(over));
  for (const extra of [{ email: 'name@example.com' }, { eligibility: { homeready: 'eligible' } }, { mi: {} }, { productId: 'CONV30-FIXED' }]) assert.equal((await post({ ...request, ...extra })).status, 400, JSON.stringify(extra));
  assert.deepEqual([(await post('[]')).status, (await post('{')).status, (await post('x'.repeat(3000))).status], [400, 400, 400]);
  const blank = await quote({ ...request, annualTax: null });
  assert.deepEqual([blank.options[0].monthlyTax, blank.options[0].monthlyTotal], [null, null]);
});

test('public server: off by default, one route, no admin pages, and a broken store gives no details', async (t) => {
  const off = await publicApp(t, { enableLive: undefined });
  assert.deepEqual((await off.quote(request)).options, []);
  const { origin, post, storeFile } = await publicApp(t);
  for (const path of ['/', '/admin', '/admin/sheets', '/api/admin/sheets', '/api/meta', '/api/quote']) assert.equal((await fetch(origin + path)).status, 404, path);
  assert.equal((await fetch(`${origin}/api/live-quote`)).status, 405);
  assert.equal((await post(request, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await post(request)).headers.get('access-control-allow-origin'), null);
  writeFileSync(storeFile, '{broken');
  const broken = await post(request);
  assert.deepEqual([broken.status, (await broken.json()).reason], [503, 'call-summit']);
});

async function adminApp(t, over = {}) {
  const f = files(t);
  let clock = NOW;
  const origin = await listen(t, createApp({ adminPassword: password, file: join(f.root, 'pricing.json'), sheetStore: f.storeFile, lenderFacts: f.factsFile, sheetDir: join(f.root, 'none'), now: () => clock, ...over }));
  const auth = { Authorization: `Basic ${Buffer.from(`summit:${password}`).toString('base64')}` };
  const get = async (path, headers = auth) => fetch(origin + path, { headers });
  const act = async (action, body, headers = {}) => {
    const r = await fetch(`${origin}/api/admin/sheets/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, 'X-Summit-Admin': '1', ...auth, ...headers }, body: JSON.stringify({ name: 'Test Person', ...body }) });
    return { code: r.status, ...(await r.json()) };
  };
  return { ...f, get, act, clock: (v) => { clock = new Date(v); }, list: async () => (await get('/api/admin/sheets')).json(), compare: async (l, s = 'UT') => (await get(`/api/admin/sheets/compare?lender=${l}&state=${s}`)).json() };
}

test('sheet screen: sign-in and same-window checks cover the page, its script and every action', async (t) => {
  const { get, act, storeFile } = await adminApp(t);
  for (const path of ['/admin/sheets', '/admin/sheets.mjs', '/api/admin/sheets', '/api/admin/sheets/compare']) assert.equal((await get(path, {})).status, 401, path);
  for (const path of ['/admin/sheets', '/admin/sheets.mjs', '/api/admin/sheets']) assert.equal((await get(path)).status, 200, path);
  assert.equal((await act('pause', { approval: 'PAUSE' }, { Origin: 'https://other.example' })).code, 403);
  assert.equal((await act('pause', { approval: 'PAUSE' }, { 'X-Summit-Admin': '' })).code, 403);
  assert.deepEqual(await act('pause', { approval: 'PAUSE', name: ' ' }), { code: 400, error: 'Enter your name.', details: [] });
  assert.equal((await act('nothing', {})).code, 404);
  assert.equal((await act('load', {})).result.amwest[0].error, 'no saved sheet');
  saveStore(storeFile, saveDraft(createStore(), A(), { now: NOW }).state);
  assert.deepEqual((await act('publish', { lenderId: 'lender-test-a', state: 'UT', sheetId: 'x', acknowledged: [], approval: 'PUBLISH' })).code, 403, 'publishing is off unless live mode is on');
});

test('sheet screen: compare, publish with checks, stop, pause and the record of who did it', async (t) => {
  const { act, list, compare, storeFile } = await adminApp(t, { enableLive: true });
  saveStore(storeFile, saveDraft(createStore(), A(), { now: NOW }).state);
  const first = await compare('lender-test-a');
  assert.deepEqual([first.published, first.needsParityRef, first.draftIsCurrent, first.warnings], [null, true, true, []]);
  assert.equal(first.scenarios[0].draft.options.length, 3);
  assert.match(first.scenarios[1].draft.reason, /Missing: Conventional mortgage insurance rate card/);
  const publish = (over) => act('publish', { lenderId: 'lender-test-a', state: 'UT', sheetId: first.draft.sheetId, acknowledged: [], approval: 'PUBLISH', parityRef: 'TEST compared by hand', ...over });
  assert.equal((await publish({ approval: 'publish' })).error, 'Confirm PUBLISH.');
  assert.equal((await publish({ parityRef: '' })).error, 'Record the lender comparison before publishing.');
  assert.equal((await publish({ sheetId: 'lender-test-a:old' })).code, 409);
  assert.equal((await publish()).code, 200);

  const moved = A(); moved.effectiveAt = '2026-12-08T16:30:00Z'; moved.products[0].ladder = ladder(2.25); moved.adjustments[1].value = 0.25;
  saveStore(storeFile, saveDraft(JSON.parse(readFileSync(storeFile, 'utf8')), moved, { now: NOW }).state);
  const next = await compare('lender-test-a');
  assert.deepEqual([next.status, next.needsParityRef, next.warnings.length], ['superseded', false, 2]);
  assert.deepEqual(next.ladders[0].rows[0], { ratePct: 6, published: 0.75, draft: 2.25, notQuoted: false });
  assert.deepEqual(next.adjustmentChanges, [{ table: 'Test flat adjuster', where: '', published: 0.125, draft: 0.25 }]);
  assert.equal((await publish({ sheetId: next.draft.sheetId })).error.startsWith('Acknowledge every warning'), true);
  assert.equal((await publish({ sheetId: next.draft.sheetId, acknowledged: next.warnings.map((w) => w.id) })).code, 200);

  const status = async () => (await list()).lenders.find((l) => l.id === 'lender-test-a').states[0].status;
  assert.equal(await status(), 'usable');
  assert.equal((await act('suspend-lender', { lenderId: 'lender-test-a', reason: 'Reprice notice' })).code, 200);
  assert.equal(await status(), 'suspended');
  assert.equal((await act('resume-lender', { lenderId: 'lender-test-a', approval: 'RESUME' })).code, 200);
  assert.equal((await act('pause', { approval: 'PAUSE' })).code, 200);
  assert.equal(await status(), 'paused');
  assert.equal((await act('resume', { approval: 'RESUME' })).code, 200);
  const { history } = await list();
  assert.deepEqual(history.slice(0, 5).map((h) => [h.event, h.actor]), [['unpaused', 'Test Person'], ['paused', 'Test Person'], ['resumed', 'Test Person'], ['suspended', 'Test Person'], ['published', 'Test Person']]);
  assert.equal((await act('suspend-lender', { lenderId: 'nobody', reason: 'x' })).error, 'Unknown lender.');
});

test('recorded facts: a source and name are required, blank is never "no limit", and they turn pricing on', async (t) => {
  const { act, list } = await adminApp(t);
  assert.deepEqual((await list()).missing, ['AmWest Funding: compensation limit', 'Provident Funding: compensation limit', 'Mortgage insurance card for conventional loans with less than 20% down']);
  assert.match((await act('comp-limit', { lenderId: 'amwest', maxLpcDollars: null, source: 'TEST email' })).error, /percent limit/);
  assert.match((await act('comp-limit', { lenderId: 'amwest', maxLpcPct: 2.5, maxLpcDollars: null })).error, /where this comes from/);
  assert.equal((await act('comp-limit', { lenderId: 'amwest', maxLpcPct: 2.5, maxLpcDollars: null, source: 'TEST email' })).code, 200);
  assert.equal((await act('mi-card', { table: CARD, variants: ['standard'], source: 'TEST card' })).code, 200);
  const after = await list();
  assert.deepEqual([after.missing, after.miCard.cells, after.miCard.recordedBy], [['Provident Funding: compensation limit'], 4, 'Test Person']);
});

test('mortgage insurance card: exact cells, blanks left out, mistakes refused', () => {
  assert.deepEqual(parseMiCard(CARD)[3], { fico: [740, 850], ltv: [90.01, 95], annualPct: 0.4 });
  assert.equal(parseMiCard('LTV\t680-739\t740-850\n90.01-95\t\t0.4%').length, 1);
  for (const [bad, why] of [['', /heading line/], ['LTV,740-850\n95-90,0.4', /should look like/], ['LTV,740-850\n90.01-95,0.4,0.5', /2 values/], ['LTV,740-850\n90.01-95,free', /not an annual percent/],
    ['LTV,740-850\n90.01-95,0', /not an annual percent/], ['LTV,740-850,800-850\n90.01-95,0.4,0.3', /same score/], ['LTV,740-850\n70-80,0.4', /should look like/]])
    assert.throws(() => parseMiCard(bad), (e) => e instanceof FactsError && why.test(e.message), bad);
  const signed = { source: 'TEST', recordedBy: 'Test Person' };
  let facts = recordMiCard(emptyFacts(), { table: CARD, variants: ['standard', 'homeready'], ...signed });
  facts = recordMiCard(facts, { table: 'LTV,740-850\n90.01-95,0.2', variants: ['homeready'], ...signed });
  assert.deepEqual(facts.miCard.rows.map((r) => r.variants.join()), ['standard', 'standard', 'standard', 'standard', 'homeready'], 'a new card replaces only its own programs');
  assert.throws(() => recordCompLimit(emptyFacts(), 'amwest', { maxLpcPct: 0, maxLpcDollars: null, ...signed }), /percent limit/);
});

test('public quote uses the recorded card for less than 20% down', async (t) => {
  const { factsFile } = files(t);
  saveFacts(factsFile, recordMiCard(emptyFacts(), { table: CARD, variants: ['standard'], source: 'TEST', recordedBy: 'Test Person' }));
  const { quote } = await publicApp(t, { factsFile });
  const q = await quote({ ...request, downPayment: 20000 });
  assert.deepEqual(q.options.map((o) => [o.monthlyMi, o.downPct]), [[126.67, 5], [126.67, 5], [126.67, 5]]);
});
