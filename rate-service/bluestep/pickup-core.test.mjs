// The BlueStep pickup reads the saved 12/08 lender files to the same sheets as the Node readers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readAmwestSheet } from '../src/intake/amwest-reader.mjs';
import { readProvidentSheet } from '../src/intake/provident-reader.mjs';
const NOW = new Date('2026-12-08T23:00:00Z'); // after both 12/08 sheets were posted (15:40 and 15:41 Mountain)
import { pickupAll } from './pickup-core.mjs';

const SHEETS = join(dirname(fileURLToPath(import.meta.url)), '..', 'var', 'sheets');
const have = existsSync(join(SHEETS, 'provident', 'adjustments', '2026-12-08'));
const find = (dir, re) => readFileSync(join(SHEETS, dir, readdirSync(join(SHEETS, dir)).find((n) => re.test(n))));
const POST = 15757;

function fakeHttp(calls) {
  const ok = (buf, type) => ({ status: 200, header: (h) => (h === 'content-type' ? type : h === 'last-modified' ? 'Tue, 08 Dec 2026 15:40:00 GMT' : null), bytes: new Uint8Array(buf) });
  const missing = { status: 404, header: () => null, bytes: new Uint8Array() };
  return (url, { body } = {}) => {
    calls.push(url);
    if (url.includes('amwest') || url.endsWith('.pdf')) return ok(find('amwest/2026-12-08', /\.pdf$/), 'application/pdf');
    const env = JSON.parse(body), data = JSON.parse(env.jsonData);
    if (data.ComponentName === 'AdjustmentsPrint') return ok(find('provident/adjustments/2026-12-08', new RegExp(`_${data.ComponentParameters.ViewModel.LProgram}_`)), 'application/pdf');
    if (data.ComponentName === 'RatesheetPrintComponent') {
      const vm = data.ComponentParameters.ViewModel;
      return vm.PostNumber > POST ? missing : ok(find('provident/2026-12-08', new RegExp(`_${vm.State.Value}_.*pdf$`)), 'application/pdf');
    }
    return data.PostNumber > POST ? missing : ok(find('provident/2026-12-08', new RegExp(`_${data.State}_.*csv$`)), 'text/csv');
  };
}

test('pickup reads the saved files to the same sheets as the Node readers', { skip: have ? false : 'saved sheets missing' }, () => {
  const calls = [];
  const run = pickupAll({ http: fakeHttp(calls), state: { provident: { lastPost: POST - 1 } }, now: NOW });
  const { amwest, provident } = run.outcomes;
  assert.equal(amwest.status, 'new', amwest.problems?.join('\n'));
  assert.equal(provident.status, 'new', provident.problems?.join('\n'));
  const url = amwest.results[0].source;
  assert.deepEqual(amwest.results[0].sheet, readAmwestSheet(find('amwest/2026-12-08', /\.pdf$/), { sourceUrl: url }));
  const adjustments = Object.fromEntries(['A1010', 'H1010', 'H2010'].map((c) => [c, find('provident/adjustments/2026-12-08', new RegExp(`_${c}_`))]));
  for (const r of provident.results) {
    const st = r.states[0];
    const want = readProvidentSheet({ state: st, csv: find('provident/2026-12-08', new RegExp(`_${st}_.*csv$`)), pdf: find('provident/2026-12-08', new RegExp(`_${st}_.*pdf$`)), adjustments });
    assert.deepEqual(r.sheet, want, st);
  }
  assert.equal(provident.results.length, 5);
  assert.deepEqual(run.state.provident, { lastPost: POST, saved: true });

  // Second run: nothing new from either lender.
  const again = pickupAll({ http: fakeHttp([]), state: run.state, now: NOW });
  assert.equal(again.outcomes.amwest.status, 'unchanged');
  assert.equal(again.outcomes.provident.status, 'unchanged');
});

test('paused pickup makes no calls', () => {
  const calls = [];
  pickupAll({ http: fakeHttp(calls), state: {}, now: NOW, paused: true });
  assert.equal(calls.length, 0);
});
