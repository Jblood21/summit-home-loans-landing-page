import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore, saveDraft, publishDraft, suspendLender, resumeLender, setPaused, usableSheets, discardDraft, getSlot, slotStatus, updateStore, loadStore, saveStore, StoreError } from '../src/sheet-store.mjs';
import { priceScenario } from '../src/pricing.mjs';
import { sheetId } from '../src/lender-sheet.mjs';
import { manualSheetFromEntry } from '../src/manual-sheet.mjs';
import { NOW, sheetA, sheetB, ladder, profiles, scenario, feeTables } from './pricing-fixtures.mjs';

const live = { approval: 'PUBLISH', parityRef: 'TEST parity log 1', now: NOW, liveEnabled: true };
const usable = (state, now) => usableSheets(state, 'UT', now);
const code = (c) => (e) => e instanceof StoreError && e.code === c;
function published(...sheets) {
  let state = createStore();
  for (const s of sheets) {
    state = saveDraft(state, s, { now: NOW }).state;
    state = publishDraft(state, s.lenderId, 'UT', live);
  }
  return state;
}

test('a new store is empty, not paused, and has nothing usable', () => {
  assert.deepEqual(createStore(), { version: 2, paused: false, lenders: {}, history: [] });
  assert.deepEqual(usable(createStore(), NOW), []);
});

test('drafts: hard failures are refused with their errors; a valid sheet is saved per lender without publishing', () => {
  const bad = sheetA(); bad.products[0].ladder[2].price = 5;
  assert.throws(() => saveDraft(createStore(), bad, { now: NOW }), (e) => code('invalid-sheet')(e) && e.details.some((d) => /price must fall/.test(d)));
  const { state, warnings } = saveDraft(createStore(), sheetA(), { now: NOW });
  assert.deepEqual(warnings, []);
  assert.equal(state.lenders['lender-test-a'].states.UT.draft.sheetId, sheetId(sheetA()));
  assert.equal(state.lenders['lender-test-a'].states.UT.published, null);
  assert.deepEqual(usable(state, NOW), []);
});

test('publishing is manual and typed, needs live mode, and a parity reference for the first sheet', () => {
  const { state } = saveDraft(createStore(), sheetA(), { now: NOW });
  assert.throws(() => publishDraft(state, 'lender-test-a', 'UT', { ...live, liveEnabled: false }), code('live-disabled'));
  assert.throws(() => publishDraft(state, 'lender-test-a', 'UT', { approval: 'publish' }), code('live-disabled'));
  assert.throws(() => publishDraft(state, 'lender-test-a', 'UT', { ...live, approval: 'yes' }), code('approval'));
  assert.throws(() => publishDraft(state, 'lender-test-a', 'UT', { ...live, parityRef: '' }), code('parity'));
  assert.throws(() => publishDraft(state, 'lender-test-b', 'UT', live), code('no-draft'));
  assert.throws(() => publishDraft(state, 'lender-test-a', 'UT', { ...live, now: new Date('2026-12-08T14:30:00Z') }), code('not-effective'));
  const next = publishDraft(state, 'lender-test-a', 'UT', live);
  assert.equal(next.lenders['lender-test-a'].states.UT.draft, null);
  assert.equal(next.history.at(-1).event, 'published');
  assert.equal(next.history.at(-1).parityRef, 'TEST parity log 1');
  assert.equal(state.lenders['lender-test-a'].states.UT.published, null, 'inputs are not mutated');
});

test('second sheet: same adapter needs no parity ref; warnings must be acknowledged; immutable ids; never older over newer', () => {
  const first = published(sheetA());
  const later = sheetA({ effectiveAt: '2026-12-08T16:30:00Z', rawSha256: 'c'.repeat(64) });
  const s2 = saveDraft(first, later, { now: NOW }).state;
  assert.equal(publishDraft(s2, 'lender-test-a', 'UT', { ...live, parityRef: '' }).lenders['lender-test-a'].states.UT.published.effectiveAt, '2026-12-08T16:30:00Z');
  const moved = sheetA({ effectiveAt: '2026-12-08T16:30:00Z' }); moved.products[0].ladder = ladder(2.25);
  const { state: s3, warnings } = saveDraft(first, moved, { now: NOW });
  assert.equal(warnings.length, 2);
  assert.throws(() => publishDraft(s3, 'lender-test-a', 'UT', live), (e) => code('warnings')(e) && e.details.length === 2);
  assert.ok(publishDraft(s3, 'lender-test-a', 'UT', { ...live, acknowledged: warnings.map((w) => w.id) }).lenders['lender-test-a'].states.UT.published);
  assert.deepEqual([saveDraft(first, sheetA(), { now: NOW }).saved, getSlot(first, 'lender-test-a', 'UT').draft], [false, null], 'the published sheet is not drafted again');
  const again = saveDraft(publishDraft(s2, 'lender-test-a', 'UT', live), sheetA(), { now: NOW }).state;
  assert.throws(() => publishDraft(again, 'lender-test-a', 'UT', live), code('duplicate'));
  const older = saveDraft(first, sheetA({ effectiveAt: '2026-12-08T14:00:00Z', rawSha256: 'd'.repeat(64) }), { now: NOW }).state;
  assert.throws(() => publishDraft(older, 'lender-test-a', 'UT', live), code('older'));
  const newAdapter = saveDraft(first, { ...later, parser: { kind: 'manual', adapter: 'manual-entry', version: '2' } }, { now: NOW }).state;
  assert.throws(() => publishDraft(newAdapter, 'lender-test-a', 'UT', { ...live, parityRef: '' }), code('parity'));
});

test('latest published sheet per lender; publishing one lender leaves the others alone', () => {
  const both = published(sheetA(), sheetB());
  assert.deepEqual(usable(both, NOW).map((s) => s.lenderId), ['lender-test-a', 'lender-test-b']);
  const newer = sheetB({ effectiveAt: '2026-12-08T16:45:00Z', rawSha256: 'e'.repeat(64) });
  const updated = publishDraft(saveDraft(both, newer, { now: NOW }).state, 'lender-test-b', 'UT', live);
  assert.deepEqual(usable(updated, NOW).map((s) => [s.lenderId, s.effectiveAt]),
    [['lender-test-a', '2026-12-08T15:00:00Z'], ['lender-test-b', '2026-12-08T16:45:00Z']]);
  assert.deepEqual(updated.lenders['lender-test-a'], both.lenders['lender-test-a']);
});

test('usable only while effectiveAt ≤ now < expiresAt, not suspended and not paused', () => {
  const both = published(sheetA(), sheetB());
  assert.deepEqual(usable(both, new Date('2026-12-08T23:00:00Z')).map((s) => s.lenderId), ['lender-test-a']);
  assert.deepEqual(usable(both, new Date('2026-12-09T00:00:00Z')), []);
  assert.deepEqual(usable(both, new Date('2026-12-08T15:30:00Z')).map((s) => s.lenderId), ['lender-test-a']);
  assert.throws(() => suspendLender(both, 'lender-test-a', { reason: ' ', now: NOW }), code('reason'));
  const suspended = suspendLender(both, 'lender-test-a', { reason: 'Reprice notice without a sheet', now: NOW });
  assert.deepEqual(usable(suspended, NOW).map((s) => s.lenderId), ['lender-test-b']);
  assert.throws(() => resumeLender(suspended, 'lender-test-a', { approval: 'resume', now: NOW }), code('approval'));
  assert.deepEqual(usable(resumeLender(suspended, 'lender-test-a', { approval: 'RESUME', now: NOW }), NOW).length, 2);
  assert.throws(() => setPaused(both, true, { approval: 'RESUME', now: NOW }), code('approval'));
  const paused = setPaused(both, true, { approval: 'PAUSE', now: NOW });
  assert.deepEqual(usable(paused, NOW), []);
  assert.equal(usable(setPaused(paused, false, { approval: 'RESUME', now: NOW }), NOW).length, 2);
});

test('store → engine: an expired sheet drops out, and with none left the result is the call-Summit fallback', () => {
  const both = published(sheetA(), sheetB());
  const at = (iso) => priceScenario({ sheets: usable(both, new Date(iso)), profiles: profiles(), scenario: scenario(), feeTables: feeTables(), now: new Date(iso) });
  assert.deepEqual([...new Set(at('2026-12-08T23:30:00Z').ladder.map((x) => x.lenderId))], ['lender-test-a']);
  const none = at('2026-12-09T00:00:00Z');
  assert.deepEqual([none.status, none.reason, none.options], ['unavailable', 'no-usable-sheet', []]);
});

test('manual entry can be keyed, drafted and published like any sheet', () => {
  const entry = { lenderId: 'lender-test-a', states: ['UT'], enteredBy: 'test-fixture', effectiveAt: '2026-12-08T08:00:00-07:00', expiresAt: '2026-12-08T17:00:00-07:00',
    priceConvention: 'price-100', products: [{ productId: 'CONV30-FIXED', lenderProgramName: 'Test 30 fixed', variant: 'standard',
      loanAmount: { min: 50000, max: 766550 }, maxLtv: 97,
      ladderTable: { lockDays: [30], rows: [[6, 99.25], [6.125, 99.625], [6.25, 100], [6.375, 100.375], [6.5, 100.75], [6.625, 101.125]] } }] };
  const state = publishDraft(saveDraft(createStore(), manualSheetFromEntry(entry), { now: NOW }).state, 'lender-test-a', 'UT', live);
  assert.equal(usable(state, NOW)[0].parser.kind, 'manual');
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

test('sheets are kept by lender and state: one state never prices another', () => {
  const idaho = sheetA({ states: ['ID'], rawSha256: 'f'.repeat(64) });
  const drafted = saveDraft(published(sheetA()), idaho, { now: NOW }).state;
  assert.deepEqual([usableSheets(drafted, 'ID', NOW), usable(drafted, NOW).length], [[], 1], 'an Idaho draft leaves Utah alone');
  const both = publishDraft(drafted, 'lender-test-a', 'ID', live);
  assert.deepEqual([usableSheets(both, 'UT', NOW)[0].states, usableSheets(both, 'ID', NOW)[0].states, usableSheets(both, 'TX', NOW)], [['UT'], ['ID'], []]);
});

test('a newer sheet waiting for approval stops the older one; discarding it doesn’t bring the old price back', () => {
  const newer = saveDraft(published(sheetA()), sheetA({ effectiveAt: '2026-12-08T16:30:00Z', rawSha256: 'c'.repeat(64) }), { now: NOW }).state;
  assert.deepEqual([slotStatus(newer, 'lender-test-a', 'UT', NOW), usable(newer, NOW)], ['superseded', []]);
  assert.equal(slotStatus(newer, 'lender-test-a', 'UT', new Date('2026-12-08T16:29:59Z')), 'usable');
  assert.throws(() => discardDraft(newer, 'lender-test-a', 'UT', { approval: 'yes', now: NOW }), code('approval'));
  const discarded = discardDraft(newer, 'lender-test-a', 'UT', { approval: 'DISCARD', now: NOW });
  assert.deepEqual([getSlot(discarded, 'lender-test-a', 'UT').draft, slotStatus(discarded, 'lender-test-a', 'UT', NOW)], [null, 'superseded']);
  assert.throws(() => publishDraft(newer, 'lender-test-a', 'UT', { ...live, expectedId: 'lender-test-a:other' }), code('draft-changed'));
  assert.equal(slotStatus(publishDraft(newer, 'lender-test-a', 'UT', live), 'lender-test-a', 'UT', NOW), 'usable');
});

test('updateStore saves under a lock, releases it on failure and skips an unchanged store', () => {
  const dir = mkdtempSync(join(tmpdir(), 'summit-sheet-lock-')), file = join(dir, 'sheets.json');
  try {
    updateStore(file, (s) => s);
    assert.throws(() => readFileSync(file), /ENOENT/);
    assert.throws(() => updateStore(file, () => { throw new Error('stop'); }), /stop/);
    updateStore(file, (s) => saveDraft(s, sheetA(), { now: NOW }).state);
    assert.ok(getSlot(loadStore(file), 'lender-test-a', 'UT').draft);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
