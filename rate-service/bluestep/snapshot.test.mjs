// The BlueStep snapshot gives the same public quote as the Node path, and blocks sheets the same way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readAmwestSheet } from '../src/intake/amwest-reader.mjs';
import { readProvidentSheet } from '../src/intake/provident-reader.mjs';
import { priceScenario } from '../src/pricing.mjs';
import { publicQuote, toScenario } from '../src/live-quote.mjs';
import { NOW } from '../test/pricing-fixtures.mjs';
import { buildSnapshot, slotStatus, answerQuote } from './snapshot.mjs';

const VAR = join(dirname(fileURLToPath(import.meta.url)), '..', 'var');
const real = (p) => join(VAR, 'sheets', p);
const EXPECTED = join(VAR, 'expected', '2026-12-08.json');
const have = existsSync(EXPECTED) && existsSync(real('amwest/2026-12-08')) && existsSync(real('provident/adjustments/2026-12-08'));
const find = (dir, re) => readFileSync(join(real(dir), readdirSync(real(dir)).find((n) => re.test(n))));

function realSheets() {
  const adjustments = Object.fromEntries(['A1010', 'H1010', 'H2010'].map((c) => [c, find('provident/adjustments/2026-12-08', new RegExp(`_${c}_`))]));
  return {
    amwest: readAmwestSheet(find('amwest/2026-12-08', /\.pdf$/), { sourceUrl: 'https://lender.example/sheet.pdf' }),
    provident: readProvidentSheet({ state: 'UT', csv: find('provident/2026-12-08', /_UT_.*csv$/), pdf: find('provident/2026-12-08', /_UT_.*pdf$/), adjustments }),
  };
}
const noLimit = { compLimits: { maxLpcPct: null, maxLpcDollars: null } };
const profiles = { amwest: noLimit, provident: noLimit };

test('snapshot quote equals the Node quote on the saved 12/08 sheets', { skip: have ? false : 'saved sheets missing' }, () => {
  const s = realSheets();
  const now = NOW;
  const { snapshot } = buildSnapshot({ rows: [{ status: 'Approved', sheet: s.amwest }, { status: 'Approved', sheet: s.provident }], profiles, now });
  const snap = JSON.parse(JSON.stringify(snapshot)); // as stored in the memo field
  for (const q of JSON.parse(readFileSync(EXPECTED, 'utf8')).quotes) {
    const request = { ...q.request, state: 'UT', purpose: 'purchase', occupancy: 'primary', units: 1, propertyType: 'single-family' };
    const want = publicQuote(priceScenario({ sheets: [s.amwest, s.provident], profiles, scenario: toScenario(request), now }), request);
    assert.deepEqual(answerQuote(snap, request, now), [200, want], q.why);
    assert.equal(want.status, 'available', q.why);
  }
  assert.equal(answerQuote(snap, { option: 'FHA35', name: 'x' }, now)[0], 400, 'contact details refused');
});

test('blocking rules match the sheet store', () => {
  const sheet = (effectiveAt, expiresAt) => ({ lenderId: 'amwest', states: ['UT'], effectiveAt, expiresAt });
  const a = sheet('2026-12-08T15:00:00Z', '2026-12-09T15:00:00Z'), b = sheet('2026-12-08T18:00:00Z', '2026-12-09T18:00:00Z');
  const at = (t) => new Date(t);
  const snap = (rows, extra = {}) => buildSnapshot({ rows, ...extra }).snapshot;
  assert.equal(slotStatus(snap([{ status: 'Approved', sheet: a }]), 'amwest', 'UT', at('2026-12-08T16:00:00Z')), 'usable');
  assert.equal(slotStatus(snap([{ status: 'Approved', sheet: a }]), 'amwest', 'UT', at('2026-12-09T16:00:00Z')), 'not-current');
  assert.equal(slotStatus(snap([{ status: 'Approved', sheet: a }, { status: 'Draft', sheet: b }]), 'amwest', 'UT', at('2026-12-08T17:00:00Z')), 'usable');
  assert.equal(slotStatus(snap([{ status: 'Approved', sheet: a }, { status: 'Draft', sheet: b }]), 'amwest', 'UT', at('2026-12-08T19:00:00Z')), 'superseded');
  assert.equal(slotStatus(snap([{ status: 'Approved', sheet: a }, { status: 'Rejected', sheet: b }]), 'amwest', 'UT', at('2026-12-08T19:00:00Z')), 'superseded');
  assert.equal(slotStatus(snap([{ status: 'Approved', sheet: a }, { status: 'Approved', sheet: b }]), 'amwest', 'UT', at('2026-12-08T19:00:00Z')), 'usable');
  assert.equal(slotStatus(snap([{ status: 'Approved', sheet: a }], { paused: true }), 'amwest', 'UT', at('2026-12-08T16:00:00Z')), 'paused');
  assert.equal(slotStatus(snap([{ status: 'Approved', sheet: a }], { suspended: ['amwest'] }), 'amwest', 'UT', at('2026-12-08T16:00:00Z')), 'suspended');
  assert.equal(slotStatus(snap([{ status: 'Draft', sheet: a }]), 'amwest', 'UT', at('2026-12-08T16:00:00Z')), 'none');
});

test('with live quotes off: call-Summit for loan details, refusal for anything else', async () => {
  const { answerOff } = await import('./snapshot.mjs');
  const { FALLBACK_MESSAGE } = await import('../src/pricing.mjs');
  assert.deepEqual(answerOff({ option: 'CONV5', price: 450000, downPayment: 90000, fico: 760, state: 'UT' }), [200, { status: 'unavailable', reason: 'call-summit', message: FALLBACK_MESSAGE, options: [] }]);
  assert.equal(answerOff({ email: 'name@example.com' })[0], 400);
  assert.equal(answerOff(null)[0], 400);
});
