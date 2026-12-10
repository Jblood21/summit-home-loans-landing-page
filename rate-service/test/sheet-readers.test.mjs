import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readAmwestSheet } from '../src/intake/amwest-reader.mjs';
import { readProvidentSheet } from '../src/intake/provident-reader.mjs';
import { ReadError, points, zonedTime } from '../src/intake/sheet-reading.mjs';
import { loadSavedSheets } from '../src/intake/load-drafts.mjs';
import { loadStore, getSlot } from '../src/sheet-store.mjs';
import { validateLenderSheet } from '../src/lender-sheet.mjs';
import { priceScenario } from '../src/pricing.mjs';
import { toScenario } from '../src/live-quote.mjs';
import { AMWEST_TEST_PRICES, PROVIDENT_TEST_BASE, amwestPdf, amwestTestCell, providentAdjustments, providentAdjustmentsPdf, providentCsv, providentStatePdf, providentTestCell } from './sheet-pdfs.mjs';

const NOW = new Date('2026-12-08T22:45:00Z');
const url = { sourceUrl: 'https://lender.example/sheet.pdf' };
const prices = (sheet, variant, lockDays) => sheet.products.find((p) => p.variant === variant).ladder.filter((r) => r.lockDays === lockDays).map((r) => [r.ratePct, r.price]);
const adjustment = (sheet, id) => sheet.adjustments.find((a) => a.id === id);
const shifted = (rows, by) => rows.map(([r, p]) => [r, Math.round((p + by) * 1000) / 1000]);
const refuses = (read, pattern) => assert.throws(read, (e) => e instanceof ReadError && (pattern.test(e.message) || assert.fail(`${e.message} does not match ${pattern}`)));
const provident = (over = {}) => readProvidentSheet({ state: 'UT', csv: providentCsv(), pdf: providentStatePdf(), adjustments: providentAdjustments(), ...over });

test('printed prices: parentheses are credits, N/A is ineligible, anything else is refused', () => {
  assert.deepEqual(['0.987', '(0.321)', '-0.625%', '0.000', 'N/A'].map((t) => points(t, 'x')), [0.987, -0.321, -0.625, 0, null]);
  for (const bad of ['', '1.2', '0.99l', '(0.214', '1.234 1.359']) refuses(() => points(bad, 'x'), /not a price/);
});

test('sheet times use the lender’s clock, winter and summer', () => {
  assert.equal(zonedTime({ day: '2026-12-08', time: '1:13:44 PM', zone: 'America/Los_Angeles' }), '2026-12-08T21:13:44.000Z');
  assert.equal(zonedTime({ day: '2026-07-08', time: '8:00 AM', zone: 'America/Los_Angeles' }), '2026-07-08T15:00:00.000Z');
  assert.equal(zonedTime({ day: '2026-12-08', time: '12:05 AM', zone: 'America/Denver' }), '2026-12-08T07:05:00.000Z');
});

test('AmWest: each product, both locks, the grids, fees and caps are read from their own place on the page', () => {
  const sheet = readAmwestSheet(amwestPdf(), url);
  const check = validateLenderSheet(sheet, { now: NOW });
  assert.deepEqual(check.errors, []);
  assert.deepEqual(check.warnings.map((w) => w.id), ['standard', 'homeready', 'homepossible'].map((v) => `credit-reversal:CONV30-FIXED@${v}:7.375%`).concat('credit-reversal:FHA30-FIXED@fha:7.375%'));
  assert.deepEqual([sheet.lenderId, sheet.states, sheet.effectiveAt, sheet.expiresAt], ['amwest', ['UT'], '2026-12-08T16:00:00.000Z', '2026-12-09T01:00:00.000Z']);
  assert.deepEqual(prices(sheet, 'standard', 30), AMWEST_TEST_PRICES, 'not the Fast Track or 20-year table beside it');
  assert.deepEqual(prices(sheet, 'standard', 45), shifted(AMWEST_TEST_PRICES, 0.125));
  assert.deepEqual(prices(sheet, 'homeready', 30), shifted(AMWEST_TEST_PRICES, 0.2));
  assert.deepEqual(prices(sheet, 'homepossible', 30), shifted(AMWEST_TEST_PRICES, 0.3));
  assert.deepEqual(prices(sheet, 'fha', 30), shifted(AMWEST_TEST_PRICES, -0.4));
  assert.deepEqual(sheet.products.map((p) => [p.variant, p.lenderFee, p.maxRebatePct]), [['standard', 1111, 3.5], ['homeready', 1111, 3.5], ['homepossible', 1111, 3.5], ['fha', 1222, 5.5]]);
  const grid = adjustment(sheet, 'conv-fico-ltv');
  for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) assert.equal(grid.values[r][c], amwestTestCell(r, c));
  assert.deepEqual([grid.axes[0].bands.at(-1), grid.values.at(-1)], [[300, 619], Array(9).fill(null)], 'below 620 is ineligible, never 0');
  assert.deepEqual(adjustment(sheet, 'conv-loan-amount').values, [1.4, 0.7, 0.2, 0]);
  assert.deepEqual(adjustment(sheet, 'fha-fico').values, [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.6, 1.1, null]);
  assert.deepEqual(adjustment(sheet, 'fha-note-amount').values, [0.9, 0.3, 0]);
  assert.deepEqual([adjustment(sheet, 'conv-state'), adjustment(sheet, 'fha-state')], [undefined, undefined], 'Utah has no state adjuster');
  assert.equal(adjustment(readAmwestSheet(amwestPdf(), { ...url, state: 'TX' }), 'conv-state').value, -0.1);
});

test('AmWest: a sheet that doesn’t match the recipe is refused, never partly read', () => {
  const read = (change, over = {}) => () => readAmwestSheet(amwestPdf({ change, ...over }), url);
  const drop = (page, str) => (p) => { p[page].splice(p[page].findIndex((i) => i.str === str), 1); };
  refuses(read(undefined, { paid: 'Lender' }), /not the borrower-paid/);
  refuses(read((p) => { p.gov.find((i) => i.str === '12/8/2026').str = '12/7/2026'; }), /different dates/);
  refuses(read((p) => { p.conv = p.conv.filter((i) => i.str !== '(0.600)'); }), /6\.875 has 0 values/);
  refuses(read((p) => { p.llpa.find((i) => i.str === '90.01-95').str = '90.01-96'; }), /columns changed/);
  refuses(read(drop('llpa', '720-739')), /score rows/);
  refuses(read((p) => { p.llpa.filter((i) => i.str === '0.000').at(-1).str = '0.250'; }), /cap of 0\.000/);
  refuses(read((p) => { delete p.gov; }), /government page: found on 0/);
  refuses(read(drop('conv', 'MINIMUM L.A- $50,000')), /minimum loan amount/);
  refuses(() => readAmwestSheet(Buffer.from('<html>'), url), /could not be opened/);
});

test('Provident: base price + lock add, size and score grids, posted time and state fee', () => {
  const sheet = provident();
  assert.deepEqual(validateLenderSheet(sheet, { now: NOW }), { ok: true, errors: [], warnings: [] });
  assert.deepEqual([sheet.effectiveAt, sheet.expiresAt, sheet.products[0].lenderFee, sheet.products[0].loanAmount.max], ['2026-12-08T21:13:44.000Z', '2026-12-09T00:00:00.000Z', 999, 832750]);
  for (const [code, variant] of [['A1010', 'standard'], ['H1010', 'homepossible'], ['H2010', 'homeready']]) {
    for (const [days, plus] of [[21, 0.1], [30, 0.2], [45, 0.3], [60, 0.5]]) assert.deepEqual(prices(sheet, variant, days), shifted(PROVIDENT_TEST_BASE[code], plus));
  }
  const grid = adjustment(sheet, 'standard-fico-ltv');
  assert.deepEqual(grid.axes[0].bands, [[740, 850], [680, 739], [620, 679], [300, 619]]);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) assert.equal(grid.values[r][c], providentTestCell(r, c));
  assert.deepEqual(grid.values[3], Array(9).fill(null));
  assert.deepEqual([adjustment(sheet, 'standard-loan-size').axes[0].bands, adjustment(sheet, 'standard-loan-size').values], [[[0, 100000], [100000.01, 200000], [200000.01, 832750]], [-0.9, -0.3, 0]]);
  assert.deepEqual([grid.waivedWhen, adjustment(sheet, 'homepossible-fico-ltv').waivedWhen], [undefined, ['homepossible']]);
  assert.deepEqual(adjustment(sheet, 'homeready-score-floor').values, [null, 0]);
  const texas = provident({ state: 'TX', csv: providentCsv('TX'), pdf: providentStatePdf({ state: 'TX', name: 'Texas', fee: 'Purchase: $1,234.00 Refinance: $1,100.00' }) });
  assert.deepEqual([texas.states, texas.products[0].lenderFee], [['TX'], 1234], 'the purchase fee');
});

test('Provident: the CSV, the PDF and the lock adds must agree; a new kind of adjustment stops the reader', () => {
  const moved = structuredClone(PROVIDENT_TEST_BASE); moved.A1010[2][1] = -0.25;
  refuses(() => provident({ csv: providentCsv('UT', moved) }), /A1010: the CSV, the PDF and the lock adds don't agree/);
  refuses(() => provident({ pdf: providentStatePdf({ lock30: 0.375 }) }), /don't agree/);
  refuses(() => provident({ csv: providentCsv('ID') }), /not the UT sheet/);
  refuses(() => provident({ pdf: providentStatePdf({ state: 'ID', name: 'Idaho' }) }), /state title/);
  refuses(() => provident({ adjustments: { ...providentAdjustments(), H2010: undefined } }), /H2010 adjustments PDF is missing/);
  refuses(() => provident({ adjustments: { ...providentAdjustments(), A1010: providentAdjustmentsPdf('A1010', { extraSection: 'Appraisal Adjustment' }) } }), /new section "Appraisal Adjustment"/);
  refuses(() => provident({ adjustments: { ...providentAdjustments(), A1010: providentAdjustmentsPdf('H1010') } }), /title is "Conf 30 Home Possible"/);
  refuses(() => provident({ pdf: providentStatePdf({ time: '4:30:00 PM' }) }), /after 5:00 PM Mountain/);
});

const sha256 = (b) => createHash('sha256').update(b).digest('hex');
function savedFolder(root, pdf = amwestPdf()) {
  const aw = join(root, 'amwest', '2026-12-08'), pv = join(root, 'provident', '2026-12-08'), adj = join(root, 'provident', 'adjustments', '2026-12-08');
  for (const d of [aw, pv, adj]) mkdirSync(d, { recursive: true });
  writeFileSync(join(aw, 'a.pdf'), pdf);
  writeFileSync(join(aw, 'a_manifest.json'), JSON.stringify({ file: 'a.pdf', sha256: sha256(pdf), url: url.sourceUrl }));
  const files = Object.entries({ UT: 'Utah', ID: 'Idaho', CA: 'California', TX: 'Texas', FL: 'Florida' }).flatMap(([state, name]) => [['csv', providentCsv(state)], ['pdf', providentStatePdf({ state, name })]]
    .map(([ext, bytes]) => { writeFileSync(join(pv, `${state}.${ext}`), bytes); return { state, name: `${state}.${ext}`, sha256: sha256(bytes) }; }));
  writeFileSync(join(pv, 'p_manifest.json'), JSON.stringify({ files }));
  for (const [code, bytes] of Object.entries(providentAdjustments())) writeFileSync(join(adj, `Test_${code}_2026-12-08.pdf`), bytes);
  return { aw, pv };
}

test('saved files become drafts per state, once; a changed file is refused and can stop the lender', () => {
  const root = mkdtempSync(join(tmpdir(), 'summit-load-')), storeFile = join(root, 'sheets.json');
  try {
    const { aw } = savedFolder(root), load = (over) => loadSavedSheets({ dataDir: root, storeFile, now: NOW, ...over });
    assert.deepEqual(load(), { provident: ['UT', 'ID', 'CA', 'TX', 'FL'].map((state) => ({ state, status: 'saved' })), amwest: [{ state: 'UT', status: 'saved' }] });
    const store = loadStore(storeFile);
    assert.deepEqual(['UT', 'ID', 'CA', 'TX', 'FL'].map((s) => getSlot(store, 'provident', s).draft.sheet.states), [['UT'], ['ID'], ['CA'], ['TX'], ['FL']]);
    assert.equal(getSlot(store, 'amwest', 'UT').published, null, 'reading never publishes');
    assert.deepEqual(load({ lenders: ['amwest'] }), { amwest: [{ state: 'UT', status: 'unchanged' }] });
    writeFileSync(join(aw, 'a.pdf'), amwestPdf({ day: '12/7/2026' }));
    assert.deepEqual(load({ lenders: ['amwest'], suspendOnFailure: true }), { amwest: [{ state: 'UT', status: 'failed', error: 'a.pdf changed after it was saved' }] });
    const stopped = loadStore(storeFile);
    assert.deepEqual([stopped.lenders.amwest.suspended, stopped.lenders.provident.suspended], [true, false]);
    assert.match(stopped.history.at(-1).reason, /could not be read \(UT\): a\.pdf changed/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// The real 12/08/2026 sheets. The files and the expected prices (keyed by hand from the rendered pages) are git-ignored,
// so this runs only on a computer that has both.
const VAR = fileURLToPath(new URL('../var/', import.meta.url)), EXPECTED = join(VAR, 'expected', '2026-12-08.json');
const real = (path) => join(VAR, 'sheets', path);
const haveReal = existsSync(EXPECTED) && existsSync(real('amwest/2026-12-08')) && existsSync(real('provident/2026-12-08')) && existsSync(real('provident/adjustments/2026-12-08'));
test('the saved 12/08/2026 Provident and AmWest sheets read to the exact prices printed on them', { skip: haveReal ? false : 'the saved 12/08/2026 sheets are not on this computer' }, () => {
  const want = JSON.parse(readFileSync(EXPECTED, 'utf8'));
  const find = (dir, test_) => readFileSync(join(real(dir), readdirSync(real(dir)).find((n) => test_.test(n))));
  const adjustments = Object.fromEntries(['A1010', 'H1010', 'H2010'].map((c) => [c, find('provident/adjustments/2026-12-08', new RegExp(`_${c}_`))]));
  const sheets = { amwest: readAmwestSheet(find('amwest/2026-12-08', /\.pdf$/), url) };
  for (const state of ['UT', 'ID', 'CA', 'TX', 'FL']) {
    sheets[`provident-${state}`] = readProvidentSheet({ state, csv: find('provident/2026-12-08', new RegExp(`_${state}_.*csv$`)), pdf: find('provident/2026-12-08', new RegExp(`_${state}_.*pdf$`)), adjustments });
  }
  for (const [key, sheet] of Object.entries(sheets)) {
    assert.deepEqual(validateLenderSheet(sheet, { now: NOW }).errors, [], key);
    const w = want[key];
    if (!w) continue;
    for (const [variant, byLock] of Object.entries(w.ladders)) for (const [lock, rows] of Object.entries(byLock)) assert.deepEqual(prices(sheet, variant, Number(lock)), rows, `${key} ${variant} ${lock}`);
    for (const [id, values] of Object.entries(w.adjustments)) assert.deepEqual(adjustment(sheet, id).values, values, `${key} ${id}`);
    assert.deepEqual([sheet.effectiveAt, sheet.expiresAt], w.times, key);
    for (const p of sheet.products) assert.equal(p.lenderFee, w.lenderFee, key);
  }
  // Priced by hand from the printed cells. The compensation limits here are test values, not the lenders' real ones.
  const noLimit = { compLimits: { maxLpcPct: null, maxLpcDollars: null } };
  for (const q of want.quotes) {
    const scenario = toScenario({ ...q.request, state: 'UT', purpose: 'purchase', occupancy: 'primary', units: 1, propertyType: 'single-family' });
    const both = [sheets.amwest, sheets['provident-UT']];
    const r = priceScenario({ sheets: both, profiles: { amwest: noLimit, provident: noLimit }, scenario, now: NOW });
    assert.deepEqual(r.options.map((o) => [o.role, o.ratePct, o.internal.lenderId, o.internal.discountCostPct, o.points]), q.options, q.why);
    const blocked = priceScenario({ sheets: both, scenario, now: NOW });
    assert.deepEqual([blocked.status, blocked.missing], ['unavailable', ['amwest: compensation limit', 'provident: compensation limit']], 'no price until the limits are recorded');
  }
});
