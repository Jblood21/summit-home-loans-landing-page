import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLenderSheet, splitLadder, normalizePrice, sheetId, SHEET_SCHEMA } from '../lib/lender-sheet.mjs';
import { NOW, sheetA, ladder, ficoLtvGrid } from '../../test/pricing-fixtures.mjs';

const errorsOf = (sheet, opts = {}) => validateLenderSheet(sheet, { now: NOW, ...opts }).errors;
const fails = (sheet, pattern, opts) => {
  const errors = errorsOf(sheet, opts);
  assert.ok(errors.some((e) => pattern.test(e)), `expected ${pattern} in ${JSON.stringify(errors)}`);
};
const withProduct = (update) => { const s = sheetA(); Object.assign(s.products[0], update); return s; };
const withGrid = (update) => sheetA({ adjustments: [ficoLtvGrid(update), sheetA().adjustments[1]] });

test('fixture sheet passes with no warnings; null grid cells are valid (ineligible, not zero)', () => {
  const result = validateLenderSheet(sheetA(), { now: NOW });
  assert.deepEqual(result, { ok: true, errors: [], warnings: [] });
  assert.equal(sheetA().adjustments[0].values[0][2], null);
  assert.equal(sheetA().schema, SHEET_SCHEMA);
});

test('schema, identity, intake and time checks are hard failures', () => {
  fails(sheetA({ schema: 'summit.pricing.sheet/2' }), /^schema/);
  fails(sheetA({ lenderId: 'Lender A' }), /^lenderId/);
  fails(sheetA({ rawSha256: 'abc' }), /^rawSha256/);
  for (const states of [undefined, [], ['Utah'], ['UT', 'UT'], 'UT', ['ut']]) fails(sheetA({ states }), /^states/);
  fails(sheetA({ intake: { channel: 'lender-site', sourceUrl: 'http://lender.example/' }, parser: { kind: 'pdf', adapter: 'x', version: '1' } }), /sourceUrl/);
  fails(sheetA({ extra: 1 }), /extra: unknown field/);
  fails(sheetA({ intake: { channel: 'email', senderAuthenticated: false } }), /senderAuthenticated/);
  fails(sheetA({ intake: { channel: 'manual', enteredBy: ' ' } }), /enteredBy/);
  fails(sheetA({ effectiveAt: '2026-12-08T15:00:00' }), /effectiveAt: explicit UTC/);
  fails(sheetA({ effectiveAt: '2026-12-08T08:00:00-07:00' }), /effectiveAt: explicit UTC/);
  fails(sheetA({ effectiveAt: '2026-02-30T15:00:00Z' }), /effectiveAt: explicit UTC/);
  fails(sheetA({ expiresAt: '2026-12-08T15:00:00Z' }), /must follow/);
  fails(sheetA({ expiresAt: '2026-12-09T15:00:01Z' }), /within 24 hours/);
  fails(sheetA({ effectiveAt: '2026-12-08T18:00:01Z', expiresAt: '2026-12-08T23:00:00Z' }), /more than 1 hour in the future/);
  assert.equal(errorsOf(sheetA({ effectiveAt: '2026-12-08T18:00:00Z', expiresAt: '2026-12-08T23:00:00Z' })).length, 0);
  fails(sheetA({ priceConvention: 'price-100' }), /priceConvention/);
  fails(sheetA({ lenderLimits: { maxLpcPct: '2', maxLpcDollars: null, maxRebatePct: null } }), /lenderLimits/);
  fails(sheetA({ notes: ['line\u0007bell'] }), /notes/);
});

test('ladder: price strictly falls as rate rises, 0.125 steps, at least 6 rows, unique rates, ±6 points', () => {
  const inverted = sheetA(); inverted.products[0].ladder[3].price = inverted.products[0].ladder[2].price; // one flat step = fail
  fails(inverted, /price must fall as rate rises/);
  fails(withProduct({ ladder: ladder(0.75).map((r) => (r.ratePct === 6.25 ? { ...r, ratePct: 6.2 } : r)) }), /not a multiple of 0.125/);
  assert.equal(errorsOf(withProduct({ rateStep: 0.025, ladder: ladder(0.75).map((r) => (r.ratePct === 6.25 ? { ...r, ratePct: 6.2 } : r)) })).length, 0);
  fails(withProduct({ ladder: ladder(0.75, [6, 6.125, 6.25, 6.375, 6.5]) }), /at least 6 rates/);
  const dup = sheetA(); dup.products[0].ladder.push({ ...dup.products[0].ladder[0] });
  fails(dup, /listed twice/);
  fails(withProduct({ ladder: ladder(6.25) }), /outside -6…6 points/);
  fails(withProduct({ ladder: [{ ratePct: 6, lockDays: 30, price: '0.5' }] }), /ratePct, lockDays, price/);
});

test('a higher rate that pays less credit is dropped with a warning; the same reversal on the cost side still fails', () => {
  const prices = (list) => withProduct({ ladder: list.map((price, k) => ({ ratePct: 6 + k * 0.125, lockDays: 30, price })) });
  const credit = validateLenderSheet(prices([0.5, 0.1, -0.4, -0.9, -1.4, -1.2, -1.4, -1.9]), { now: NOW });
  assert.deepEqual([credit.errors, credit.warnings.map((w) => w.id)], [[], ['credit-reversal:CONV30-FIXED@standard:6.625%, 6.75%']]);
  // 6.625% pays less than 6.500%, and 6.750% only matches it: both are dropped. 6.875% pays more and stays.
  const { kept, dropped, errors } = splitLadder(prices([0.5, 0.1, -0.4, -0.9, -1.4, -1.2, -1.4, -1.9]).products[0].ladder);
  assert.deepEqual([kept.map((r) => r.ratePct), dropped.map((r) => r.ratePct), errors], [[6, 6.125, 6.25, 6.375, 6.5, 6.875], [6.625, 6.75], []]);
  fails(prices([0.5, 0.6, -0.4, -0.9, -1.4, -1.5, -1.6]), /price must fall as rate rises \(6% → 6\.125%\)/);
  fails(prices([0.5, 0.1, -0.4, 0.2, -1.4, -1.5, -1.6]), /price must fall/); // credit back to a cost
  fails(prices([0.5, 0.1, -0.4, -0.9, -1.4, -1.2]), /at least 6 rates required, found 5/); // dropped rows don't count
});

test('a longer lock is never cheaper than a shorter one at the same rate', () => {
  const s = sheetA();
  const row45 = s.products[0].ladder.find((r) => r.lockDays === 45 && r.ratePct === 6.5);
  row45.price -= 0.25;
  fails(s, /45-day lock is cheaper than 30-day at 6.5%/);
});

test('grids cover 300–850 FICO and 0–max LTV with no gaps or overlaps; values within ±5 or null; rule kind refused', () => {
  const axes = (fico, ltv) => [{ key: 'fico', bands: fico }, { key: 'ltv', bands: ltv }];
  const ltvOk = [[0, 80], [80.01, 95], [95.01, 97]];
  fails(withGrid({ axes: axes([[300, 679], [681, 739], [740, 850]], ltvOk) }), /gap between 679 and 681/);
  fails(withGrid({ axes: axes([[300, 680], [680, 739], [740, 850]], ltvOk) }), /overlap at 680/);
  fails(withGrid({ axes: axes([[300, 679], [680, 739], [740, 849]], ltvOk) }), /must cover 300–850/);
  fails(withGrid({ axes: axes([[300, 679], [680, 739], [740, 850]], [[0, 80], [80.01, 95], [95.01, 96]]) }), /must cover 0–97/);
  fails(withGrid({ axes: axes([[300, 679], [680, 739], [740, 850]], [[0, 80], [80.02, 95], [95.01, 97]]) }), /gap between 80 and 80.02/);
  fails(withGrid({ values: [[1.5, 2, null], [0.5, 1, 1.25], [0, 0.25, 5.5]] }), /within -5…5 or null/);
  fails(withGrid({ values: [[1.5, 2, null], [0.5, 1, 1.25]] }), /match the axis band counts/);
  fails(withGrid({ kind: 'rule' }), /rule adjustments are not supported/);
  fails(withGrid({ axes: [{ key: 'units', bands: [[1, 4]] }] }), /axes\[0\]\.key/);
  fails(withGrid({ source: undefined }), /source/);
  fails(withGrid({ waivedWhen: ['always'] }), /waivedWhen/);
  fails(withGrid({ appliesTo: { productId: ['FHA30-FIXED'] } }), /appliesTo.productId/);
  fails(sheetA({ adjustments: [ficoLtvGrid(), ficoLtvGrid()] }), /unique/);
});

test('soft warnings vs the previous sheet: par move, structure change, adjustment move, missing product', () => {
  const previous = sheetA();
  assert.deepEqual(validateLenderSheet(sheetA(), { now: NOW, previous }).warnings, []);
  const moved = sheetA(); moved.products[0].ladder = ladder(0.75 + 1.5); // par 6.25% → 6.75%
  const parWarnings = validateLenderSheet(moved, { now: NOW, previous }).warnings;
  assert.deepEqual(parWarnings.map((w) => w.id), ['par-move:CONV30-FIXED@standard@30', 'par-move:CONV30-FIXED@standard@45']);
  const small = sheetA(); small.products[0].ladder = ladder(0.75 + 0.75); // par moves 0.25%: no warning
  assert.deepEqual(validateLenderSheet(small, { now: NOW, previous }).warnings, []);
  const restructured = withGrid({ axes: [{ key: 'fico', bands: [[300, 739], [740, 850]] }, { key: 'ltv', bands: [[0, 80], [80.01, 95], [95.01, 97]] }],
    values: [[1, 1.5, null], [0, 0.25, 0.5]] });
  assert.deepEqual(validateLenderSheet(restructured, { now: NOW, previous }).warnings.map((w) => w.id), ['structure-change:conv-fico-ltv']);
  const cell = withGrid({ values: [[1.5, 2, null], [0.5, 1, 1.25], [0, 0.25, 1.25]] });
  assert.deepEqual(validateLenderSheet(cell, { now: NOW, previous }).warnings.map((w) => w.id), ['adjustment-move:conv-fico-ltv']);
  const nowEligible = withGrid({ values: [[1.5, 2, 2.5], [0.5, 1, 1.25], [0, 0.25, 0.5]] });
  assert.deepEqual(validateLenderSheet(nowEligible, { now: NOW, previous }).warnings.map((w) => w.code), ['adjustment-move']);
  const missing = sheetA({ products: [sheetA().products[0]] });
  assert.deepEqual(validateLenderSheet(missing, { now: NOW, previous }).warnings.map((w) => w.id), ['missing-product:CONV30-FIXED@homeready']);
  assert.ok(errorsOf(sheetA(), { previous: { ...previous, lenderId: 'lender-test-b' } }).some((e) => /different lender/.test(e)));
});

test('price conventions normalize to points to the borrower', () => {
  assert.equal(normalizePrice(0.375, 'points'), 0.375);
  assert.equal(normalizePrice(101.25, 'price-100'), -1.25);
  assert.equal(normalizePrice(99.125, 'price-100'), 0.875);
  assert.equal(normalizePrice(1.25, 'rebate'), -1.25);
  assert.equal(normalizePrice(-0.5, 'rebate'), 0.5);
  assert.throws(() => normalizePrice(1, 'basis-points'), /unknown price convention/);
  assert.throws(() => normalizePrice(NaN, 'points'), /finite/);
});

test('sheet ids are content hashes: stable across key order, different when a price changes', () => {
  const a = sheetA(), reordered = Object.fromEntries(Object.entries(sheetA()).reverse());
  assert.equal(sheetId(a), sheetId(reordered));
  assert.match(sheetId(a), /^lender-test-a:[a-f0-9]{32}$/);
  const b = sheetA(); b.products[0].ladder[0].price = 0.875;
  assert.notEqual(sheetId(a), sheetId(b));
});
