import test from 'node:test';
import assert from 'node:assert/strict';
import { isCheckTime, runCloudPickup, BASE } from '../src/intake/run-provident-cloud.mjs';
import { PROGRAMS } from '../src/intake/provident.mjs';

// Made-up test prices only.
const csv = (st) => [`"PF Wholesale Ratesheet for ${st}"`, ...Object.keys(PROGRAMS).flatMap((c) =>
  Array.from({ length: 7 }, (_, i) => `${c},T,"${(6 + i / 8).toFixed(3)} ","${(1 - i / 2).toFixed(3)} "`))].join('\n');
const fakeFetch = (newest) => async (_u, init) => {
  const b = JSON.parse(init.body); const jd = JSON.parse(b.jsonData);
  const reply = (status, bytes) => ({ status, arrayBuffer: async () => bytes });
  if (b.type.name === 'Rate Export') return jd.PostNumber > newest ? reply(404, new ArrayBuffer(0)) : reply(200, Buffer.from(csv(jd.State)));
  return reply(200, Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(40000)]));
};
function fakeDrive(files = {}) {
  return {
    files,
    upload: async (p, b) => { files[p] = Buffer.from(b); },
    download: async (p) => files[p] ?? null,
    list: async (p) => {
      const kids = new Map();
      for (const k of Object.keys(files)) if (k.startsWith(p + '/')) { const rest = k.slice(p.length + 1).split('/'); kids.set(rest[0], rest.length > 1); }
      return [...kids].map(([name, isFolder]) => ({ name, isFolder }));
    },
    remove: async (p) => { for (const k of Object.keys(files)) if (k === p || k.startsWith(p + '/')) delete files[k]; },
  };
}

test('check times follow Mountain Time on weekdays only', () => {
  assert.equal(isCheckTime(new Date('2026-12-08T15:00:00Z')), true);  // Tue 08:00 MST
  assert.equal(isCheckTime(new Date('2026-12-08T16:35:00Z')), true);  // 09:35 MST
  assert.equal(isCheckTime(new Date('2026-12-08T16:00:00Z')), false); // 09:00 MST
  assert.equal(isCheckTime(new Date('2026-07-07T14:00:00Z')), true);  // Tue 08:00 MDT
  assert.equal(isCheckTime(new Date('2026-12-12T15:00:00Z')), false); // Saturday
});

test('cloud run saves to SharePoint, keeps only the newest, leaves adjustments', async () => {
  const drive = fakeDrive({
    [`${BASE}/Adjustments/a.pdf`]: Buffer.from('x'),
    [`${BASE}/2026-12-07/Provident_UT_2026-12-07_0800.csv`]: Buffer.from('old'),
    [`${BASE}/pickup-state.json`]: Buffer.from(JSON.stringify({ lastPost: 700 })),
  });
  const log = () => {};
  const r = await runCloudPickup({ drive, now: new Date('2026-12-08T15:02:00Z'), fetchImpl: fakeFetch(701), log });
  assert.equal(r.post, 701);
  const names = Object.keys(drive.files);
  assert.ok(names.includes(`${BASE}/Adjustments/a.pdf`));
  assert.ok(!names.some((n) => n.includes('2026-12-07')));
  assert.equal(names.filter((n) => n.includes('/2026-12-08/')).length, 11);
  assert.equal(JSON.parse(drive.files[`${BASE}/pickup-state.json`]).lastPost, 701);
  const again = await runCloudPickup({ drive, now: new Date('2026-12-08T16:31:00Z'), fetchImpl: fakeFetch(701), log });
  assert.equal(again.status, 'unchanged');
  const skipped = await runCloudPickup({ drive, now: new Date('2026-12-08T18:00:00Z'), fetchImpl: fakeFetch(702), log });
  assert.equal(skipped.status, 'skipped');
});
