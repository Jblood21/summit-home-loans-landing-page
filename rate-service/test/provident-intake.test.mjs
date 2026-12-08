import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  PROGRAMS, STATES, parseProvidentCsv, checkStateSheet, findNewestPost, pickupRates, pickupAdjustments, sheetFileName, stamp,
} from '../src/intake/provident.mjs';

// Made-up test prices only; not real Provident pricing.
function fakeCsv(state, { skip = [] } = {}) {
  const lines = [`"PF Wholesale Ratesheet for ${state} as of Monday, January 01 0001 12:00:00 AM"`];
  for (const code of Object.keys(PROGRAMS)) {
    if (skip.includes(code)) continue;
    for (let i = 0; i < 7; i++) lines.push(`${code},Test ${code},"${(6 + i * 0.125).toFixed(3)} ","${(1 - i * 0.5).toFixed(3)} "`);
  }
  lines.push('J2030,Jumbo 30,"7.000 ","0.000 "');
  return lines.join('\r\n');
}
const fakePdf = (size = 50_000) => Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(size)]);

function fakeFetch({ newest, broken = null }) {
  const calls = [];
  const impl = async (_url, init) => {
    const body = JSON.parse(init.body);
    const jd = JSON.parse(body.jsonData);
    calls.push(body.type.name);
    const reply = (status, bytes) => ({ status, arrayBuffer: async () => bytes });
    if (body.type.name === 'Rate Export') {
      if (jd.PostNumber > newest) return reply(404, new ArrayBuffer(0));
      const text = fakeCsv(jd.State, broken === jd.State ? { skip: ['A1010'] } : {});
      return reply(200, Buffer.from(text));
    }
    if (jd.ComponentName === 'AdjustmentsPrint') return reply(200, fakePdf(30_000));
    return reply(200, fakePdf());
  };
  return { impl, calls };
}

test('CSV reader keeps conventional programs and drops jumbo', () => {
  const { rows, programs } = parseProvidentCsv(fakeCsv('UT'));
  assert.equal(Object.keys(programs).length, 9);
  assert.ok(!rows.some((r) => r.code === 'J2030'));
  assert.deepEqual(rows[0], { code: 'A1001', program: 'Test A1001', ratePct: 6, basePrice: 1 });
  assert.equal(rows[6].basePrice, -2);
});

test('sheet check flags a missing program and an empty PDF', () => {
  assert.deepEqual(checkStateSheet({ csvText: fakeCsv('UT'), pdf: fakePdf() }), []);
  const p = checkStateSheet({ csvText: fakeCsv('UT', { skip: ['A1010'] }), pdf: fakePdf(6000) });
  assert.equal(p.length, 2);
  assert.match(p[0], /A1010/);
  assert.match(p[1], /looks empty/);
});

test('newest post is found by probing upward', async () => {
  const { impl } = fakeFetch({ newest: 103 });
  assert.equal(await findNewestPost(100, { fetchImpl: impl }), 103);
  await assert.rejects(findNewestPost(104, { fetchImpl: impl }), /no longer answers/);
});

test('file names use the state and Mountain Time', () => {
  const at = new Date('2026-12-08T14:20:00Z'); // 07:20 MST
  assert.deepEqual(stamp(at), { day: '2026-12-08', hhmm: '0720' });
  assert.equal(sheetFileName('UT', at, 'csv'), 'Provident_UT_2026-12-08_0720.csv');
});

test('pickup saves CSV and PDF per state, then reports unchanged', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'pf-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const { impl } = fakeFetch({ newest: 501 });
  const now = new Date('2026-12-08T14:20:00Z');
  await assert.rejects(pickupRates({ root, fetchImpl: impl, now }), /--start/);
  const r = await pickupRates({ root, fetchImpl: impl, now, startPost: 500 });
  assert.equal(r.status, 'new');
  assert.equal(r.post, 501);
  const names = (await readdir(join(root, '2026-12-08'))).sort();
  for (const st of Object.keys(STATES)) {
    assert.ok(names.includes(`Provident_${st}_2026-12-08_0720.csv`));
    assert.ok(names.includes(`Provident_${st}_2026-12-08_0720.pdf`));
  }
  const manifest = JSON.parse(await readFile(join(root, '2026-12-08', 'Provident_post501_manifest.json'), 'utf8'));
  assert.equal(manifest.files.length, 10);
  const again = await pickupRates({ root, fetchImpl: impl, now });
  assert.equal(again.status, 'unchanged');
});

test('one bad state blocks the whole post', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'pf-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const { impl } = fakeFetch({ newest: 501, broken: 'TX' });
  await assert.rejects(pickupRates({ root, fetchImpl: impl, startPost: 500 }), /TX: A1010/);
  await assert.rejects(readdir(join(root, stamp(new Date()).day)));
});

test('adjustments pull saves one named PDF per program, no jumbo', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'pf-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const { impl } = fakeFetch({ newest: 1 });
  const r = await pickupAdjustments({ root, fetchImpl: impl, now: new Date('2026-12-08T19:00:00Z') });
  assert.equal(r.files.length, 9);
  assert.ok(r.files.some((f) => f.name === 'Provident_Adjustments_Conf30_A1010_2026-12-08.pdf'));
  assert.ok(!r.files.some((f) => f.code === 'J2030'));
});

test('a new post removes older sheets but keeps adjustments', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'pf-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const day1 = new Date('2026-12-07T15:00:00Z'), day2 = new Date('2026-12-08T15:00:00Z'), later = new Date('2026-12-08T20:00:00Z');
  await pickupAdjustments({ root, fetchImpl: fakeFetch({ newest: 1 }).impl, now: day1 });
  await pickupRates({ root, fetchImpl: fakeFetch({ newest: 500 }).impl, now: day1, startPost: 500 });
  const r2 = await pickupRates({ root, fetchImpl: fakeFetch({ newest: 501 }).impl, now: day2 });
  assert.deepEqual(r2.removed, ['2026-12-07/']);
  const r3 = await pickupRates({ root, fetchImpl: fakeFetch({ newest: 502 }).impl, now: later });
  assert.equal(r3.removed.length, 11); // 10 sheet files + manifest from post 501, same day
  const left = (await readdir(join(root, '2026-12-08'))).sort();
  assert.equal(left.length, 11);
  assert.ok(left.every((n) => n.includes('_1300') || n.includes('post502')));
  assert.deepEqual(await readdir(join(root, 'adjustments')), ['2026-12-07']);
});
