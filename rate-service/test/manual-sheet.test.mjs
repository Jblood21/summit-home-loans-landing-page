import test from 'node:test';
import assert from 'node:assert/strict';
import { manualSheetFromEntry, MANUAL_ADAPTER } from '../src/manual-sheet.mjs';
import { validateLenderSheet } from '../src/lender-sheet.mjs';
import { NOW, ficoLtvGrid } from './pricing-fixtures.mjs';

const entry = (over = {}) => ({
  lenderId: 'lender-test-b', states: ['UT'], enteredBy: 'test-fixture',
  effectiveAt: '2026-12-08T09:00:00-07:00', expiresAt: '2026-12-08T17:00:00-07:00',
  priceConvention: 'price-100',
  products: [{
    productId: 'CONV30-FIXED', lenderProgramName: 'Test conforming 30 fixed', variant: 'standard',
    loanAmount: { min: 50000, max: 766550 }, maxLtv: 97,
    ladderTable: { lockDays: [30, 45], rows: [[6, 99.25, 99.125], [6.125, 99.625, 99.5], [6.25, 100, 99.875], [6.375, 100.375, 100.25],
      [6.5, 100.75, 100.625], [6.625, 101.125, 101], [6.75, 101.5, null]] },
  }],
  adjustments: [ficoLtvGrid()],
  lenderLimits: { maxLpcPct: 2.75 },
  ...over,
});

test('a keyed table becomes a valid normalized sheet in points, UTC times and manual provenance', () => {
  const sheet = manualSheetFromEntry(entry());
  assert.deepEqual(validateLenderSheet(sheet, { now: NOW }), { ok: true, errors: [], warnings: [] });
  assert.equal(sheet.effectiveAt, '2026-12-08T16:00:00.000Z');
  assert.equal(sheet.expiresAt, '2026-12-09T00:00:00.000Z');
  assert.deepEqual(sheet.parser, MANUAL_ADAPTER);
  assert.deepEqual(sheet.intake, { channel: 'manual', enteredBy: 'test-fixture', senderAuthenticated: null });
  assert.equal(sheet.priceConvention, 'points');
  assert.deepEqual(sheet.lenderLimits, { maxLpcPct: 2.75, maxLpcDollars: 'unknown', maxRebatePct: null }, 'a limit nobody entered is unknown, not "no limit"');
  const thirty = sheet.products[0].ladder.filter((r) => r.lockDays === 30);
  assert.deepEqual(thirty.map((r) => [r.ratePct, r.price]), [[6, 0.75], [6.125, 0.375], [6.25, 0], [6.375, -0.375], [6.5, -0.75], [6.625, -1.125], [6.75, -1.5]]);
  // A blank 45-day cell is skipped, not invented.
  assert.equal(sheet.products[0].ladder.filter((r) => r.lockDays === 45).length, 6);
  assert.match(sheet.rawSha256, /^[a-f0-9]{64}$/);
  assert.equal(manualSheetFromEntry(JSON.stringify(entry())).rawSha256, sheet.rawSha256);
});

test('row-list ladders and the rebate convention also normalize', () => {
  const rows = [6, 6.125, 6.25, 6.375, 6.5, 6.625].map((ratePct, k) => ({ ratePct, lockDays: 30, price: -0.75 + 0.375 * k }));
  const sheet = manualSheetFromEntry(entry({ priceConvention: 'rebate', products: [{ ...entry().products[0], ladderTable: undefined, ladder: rows }] }));
  assert.deepEqual(sheet.products[0].ladder.map((r) => r.price), [0.75, 0.375, 0, -0.375, -0.75, -1.125]);
  assert.equal(validateLenderSheet(sheet, { now: NOW }).ok, true);
});

test('unusable entries are refused; content problems are left to validation', () => {
  assert.throws(() => manualSheetFromEntry('{nope'), /not valid JSON/);
  assert.throws(() => manualSheetFromEntry([]), /must be an object/);
  assert.throws(() => manualSheetFromEntry(entry({ effectiveAt: '2026-12-08T09:00:00' })), /time zone/);
  assert.throws(() => manualSheetFromEntry(entry({ priceConvention: 'basis' })), /unknown price convention/);
  assert.throws(() => manualSheetFromEntry(entry({ products: [{ ...entry().products[0], ladderTable: { lockDays: [30], rows: [[6]] } }] })), /one price per lock/);
  const noName = manualSheetFromEntry(entry({ enteredBy: undefined }));
  assert.ok(validateLenderSheet(noName, { now: NOW }).errors.some((e) => /enteredBy/.test(e)));
  const inverted = entry(); inverted.products[0].ladderTable.rows[3][1] = 99.5;
  assert.ok(validateLenderSheet(manualSheetFromEntry(inverted), { now: NOW }).errors.some((e) => /price must fall/.test(e)));
});
