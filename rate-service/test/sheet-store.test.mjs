import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore, saveDraft, publishDraft, suspendLender, resumeLender, setPaused, usableSheets, loadStore, saveStore, StoreError } from '../src/sheet-store.mjs';
import { priceScenario } from '../src/pricing.mjs';
import { sheetId } from '../src/lender-sheet.mjs';
import { manualSheetFromEntry } from '../src/manual-sheet.mjs';
import { NOW, sheetA, sheetB, ladder, profiles, scenario } from './pricing-fixtures.mjs';

const live = { approval: 'PUBLISH', parityRef: 'TEST parity log 1', now: NOW, liveEnabled: true };
const code = (c) => (e) => e instanceof StoreError && e.code === c;
function published(...sheets) {
  let state = createStore();
  for (const s of sheets) {
    state = saveDraft(state, s, { now: NOW }).state;
    state = publishDraft(state, s.lenderId, live);
  }
  return state;
}

test('a new store is empty, not paused, and has nothing usable', () => {
  assert.deepEqual(createStore(), { version: 1, paused: false, lenders: {}, history: [] });
  assert.deepEqual(usableSheets(createStore(), NOW), []);
});

test('drafts: hard failures are refused with their errors; a valid sheet is saved per lender without publishing', () => {
  const bad = sheetA(); bad.products[0].ladder[2].price = 5;
  assert.throws(() => saveDraft(createStore(), bad, { now: NOW }), (e) => code('invalid-sheet')(e) && e.details.some((d) => /price must fall/.test(d)));
  const { state, warnings } = saveDraft(createStore(), sheetA(), { now: NOW });
  assert.deepEqual(warnings, []);
  assert.equal(state.lenders['lender-test-a'].draft.sheetId, sheetId(sheetA()));
  assert.equal(state.lenders['lender-test-a'].published, null);
  assert.deepEqual(usableSheets(state, NOW), []);
});

test('publishing is manual and typed, needs live mode, and a parity reference for the first sheet', () => {
  const { state } = saveDraft(createStore(), sheetA(), { now: NOW });
  assert.throws(() => publishDraft(state, 'lender-test-a', { ...live, liveEnabled: false }), code('live-disabled'));
  assert.throws(() => publishDraft(state, 'lender-test-a', { approval: 'publish' }), code('live-disabled'));
  assert.throws(() => publishDraft(state, 'lender-test-a', { ...live, approval: 'yes' }), code('approval'));
  assert.throws(() => publishDraft(state, 'lender-test-a', { ...live, parityRef: '' }), code('parity'));
  assert.throws(() => publishDraft(state, 'lender-test-b', live), code('no-draft'));
  assert.throws(() => publishDraft(state, 'lender-test-a', { ...live, now: new Date('2026-12-08T14:30:00Z') }), code('not-effective'));
  const next = publishDraft(state, 'lender-test-a', live);
  assert.equal(next.lenders['lender-test-a'].draft, null);
  assert.equal(next.history.at(-1).event, 'published');
  assert.equal(next.history.at(-1).parityRef, 'TEST parity log 1');
  assert.equal(state.lenders['lender-test-a'].published, null, 'inputs are not mutated');
});

test('second sheet: same adapter needs no parity ref; warnings must be acknowledged; immutable ids; never older over newer', () => {
  const first = published(sheetA());
  const later = sheetA({ effectiveAt: '2026-12-08T16:30:00Z', rawSha256: 'c'.repeat(64) });
  const s2 = saveDraft(first, later, { now: NOW }).state;
  assert.equal(publishDraft(s2, 'lender-test-a', { ...live, parityRef: '' }).lenders['lender-test-a'].published.effectiveAt, '2026-12-08T16:30:00Z');
  const moved = sheetA({ effectiveAt: '2026-12-08T16:30:00Z' }); moved.products[0].ladder = ladder(2.25);
  const { state: s3, warnings } = saveDraft(first, moved, { now: NOW });
  assert.equal(warnings.length, 2);
  assert.throws(() => publishDraft(s3, 'lender-test-a', live), (e) => code('warnings')(e) && e.details.length === 2);
  assert.ok(publishDraft(s3, 'lender-test-a', { ...live, acknowledged: warnings.map((w) => w.id) }).lenders['lender-test-a'].published);
  const again = saveDraft(first, sheetA(), { now: NOW }).state;
  assert.throws(() => publishDraft(again, 'lender-test-a', live), code('duplicate'));
  const older = saveDraft(first, sheetA({ effectiveAt: '2026-12-08T14:00:00Z', rawSha256: 'd'.repeat(64) }), { now: NOW }).state;
  assert.throws(() => publishDraft(older, 'lender-test-a', live), code('older'));
  const newAdapter = saveDraft(first, { ...later, parser: { kind: 'manual', adapter: 'manual-entry', version: '2' } }, { now: NOW }).state;
  assert.throws(() => publishDraft(newAdapter, 'lender-test-a', { ...live, parityRef: '' }), code('parity'));
});

test('latest published sheet per lender; publishing one lender leaves the others alone', () => {
  const both = published(sheetA(), sheetB());
  assert.deepEqual(usableSheets(both, NOW).map((s) => s.lenderId), ['lender-test-a', 'lender-test-b']);
  const newer = sheetB({ effectiveAt: '2026-12-08T16:45:00Z', rawSha256: 'e'.repeat(64) });
  const updated = publishDraft(saveDraft(both, newer, { now: NOW }).state, 'lender-test-b', live);
  assert.deepEqual(usableSheets(updated, NOW).map((s) => [s.lenderId, s.effectiveAt]),
    [['lender-test-a', '2026-12-08T15:00:00Z'], ['lender-test-b', '2026-12-08T16:45:00Z']]);
  assert.deepEqual(updated.lenders['lender-test-a'], both.lenders['lender-test-a']);
});

test('usable only while effectiveAt ≤ now < expiresAt, not suspended and not paused', () => {
  const both = published(sheetA(), sheetB());
  assert.deepEqual(usableSheets(both, new Date('2026-12-08T23:00:00Z')).map((s) => s.lenderId), ['lender-test-a']);
  assert.deepEqual(usableSheets(both, new Date('2026-12-09T00:00:00Z')), []);
  assert.deepEqual(usableSheets(both, new Date('2026-12-08T15:30:00Z')).map((s) => s.lenderId), ['lender-test-a']);
  assert.throws(() => suspendLender(both, 'lender-test-a', { reason: ' ', now: NOW }), code('reason'));
  const suspended = suspendLender(both, 'lender-test-a', { reason: 'Reprice notice without a sheet', now: NOW });
  assert.deepEqual(usableSheets(suspended, NOW).map((s) => s.lenderId), ['lender-test-b']);
  assert.throws(() => resumeLender(suspended, 'lender-test-a', { approval: 'resume', now: NOW }), code('approval'));
  assert.deepEqual(usableSheets(resumeLender(suspended, 'lender-test-a', { approval: 'RESUME', now: NOW }), NOW).length, 2);
  assert.throws(() => setPaused(both, true, { approval: 'RESUME', now: NOW }), code('approval'));
  const paused = setPaused(both, true, { approval: 'PAUSE', now: NOW });
  assert.deepEqual(usableSheets(paused, NOW), []);
  assert.equal(usableSheets(setPaused(paused, false, { approval: 'RESUME', now: NOW }), NOW).length, 2);
});

test('store → engine: an expired sheet drops out, and with none left the result is the call-Summit fallback', () => {
  const both = published(sheetA(), sheetB());
  const at = (iso) => priceScenario({ sheets: usableSheets(both, new Date(iso)), profiles: profiles(), scenario: scenario(), now: new Date(iso) });
  assert.deepEqual([...new Set(at('2026-12-08T23:30:00Z').ladder.map((x) => x.lenderId))], ['lender-test-a']);
  const none = at('2026-12-09T00:00:00Z');
  assert.deepEqual([none.status, none.reason, none.options], ['unavailable', 'no-usable-sheet', []]);
});

test('manual entry can be keyed, drafted and published like any sheet', () => {
  const entry = { lenderId: 'lender-test-a', enteredBy: 'test-fixture', effectiveAt: '2026-12-08T08:00:00-07:00', expiresAt: '2026-12-08T17:00:00-07:00',
    priceConvention: 'price-100', products: [{ productId: 'CONV30-FIXED', lenderProgramName: 'Test 30 fixed', variant: 'standard',
      loanAmount: { min: 50000, max: 766550 }, maxLtv: 97,
      ladderTable: { lockDays: [30], rows: [[6, 99.25], [6.125, 99.625], [6.25, 100], [6.375, 100.375], [6.5, 100.75], [6.625, 101.125]] } }] };
  const state = publishDraft(saveDraft(createStore(), manualSheetFromEntry(entry), { now: NOW }).state, 'lender-test-a', live);
  assert.equal(usableSheets(state, NOW)[0].parser.kind, 'manual');
});

test('persists atomically and reloads the same state; refuses a malformed store', () => {
  const dir = mkdtempSync(join(tmpdir(), 'summit-sheet-store-'));
  try {
    const file = join(dir, 'nested', 'sheets.json');
    assert.deepEqual(loadStore(file), createStore());
    const state = published(sheetA());
    saveStore(file, state);
    assert.deepEqual(loadStore(file), state);
    saveStore(file, { version: 99 });
    assert.throws(() => loadStore(file), code('invalid-store'));
    assert.ok(readFileSync(file, 'utf8').length > 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
