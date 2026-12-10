import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pdfText } from '../src/intake/pdf-text.mjs';
import { checkAmwestSheet, matchAmwestEmail, pickupAmwest, readSheetHeader, sheetUrl, sourceDay } from '../src/intake/amwest.mjs';
import { htmlToText } from '../src/intake/mailbox.mjs';
import { runIntake, inBusinessHours } from '../src/intake/run-intake.mjs';
import { loadStore } from '../src/sheet-store.mjs';

// Made-up test sheet: AmWest-style header plus kerned TJ rate cells. Not real AmWest pricing.
function fakeAmwestPdf({ day = '12/8/2026', paid = 'Consumer', cells = 260, pad = 320_000 } = {}) {
  const lines = ['BT', '[(1)6( )-4(o)-5(f 12)] TJ', '(Wholesale Rate sheet - ' + paid + ' Paid) Tj', `[(${day.split('/')[0]})6(/${day.split('/')[1]}/${day.split('/')[2]})] TJ`, '(8:00 AM PST) Tj'];
  for (let i = 0; i < cells; i++) lines.push(`[(${(5 + (i % 20) * 0.125).toFixed(3).slice(0, 1)})6(.)-4(${(5 + (i % 20) * 0.125).toFixed(3).slice(2)})] TJ`);
  lines.push('ET');
  const stream = deflateSync(Buffer.from(lines.join('\n'), 'latin1'));
  return Buffer.concat([
    Buffer.from('%PDF-1.4\n1 0 obj\n<< /Length ' + stream.length + ' /Filter /FlateDecode >>\nstream\n'),
    stream, Buffer.from('\nendstream\nendobj\n'), Buffer.alloc(pad), Buffer.from('%%EOF'),
  ]);
}

function fakeFetch({ pdf = fakeAmwestPdf(), lastModified = 'Tue, 08 Dec 2026 16:46:03 GMT', posted = true } = {}) {
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    const headers = new Map(posted ? [['content-type', 'application/pdf'], ['last-modified', lastModified]] : [['content-type', 'text/html; charset=utf-8']]);
    return { status: 200, headers: { get: (k) => headers.get(k.toLowerCase()) ?? null }, arrayBuffer: async () => (posted ? pdf : Buffer.from('<html>')) };
  };
  return { impl, calls };
}

const at = new Date('2026-12-08T22:00:00Z'); // 3 PM Mountain, 2 PM Pacific

test('PDF text reader joins kerned TJ pieces into lines', () => {
  const t = pdfText(fakeAmwestPdf());
  assert.match(t, /^1 of 12$/m);
  assert.match(t, /^12\/8\/2026$/m);
  assert.deepEqual(readSheetHeader(t), { paidBy: 'borrower', day: '2026-12-08', postedTime: '8:00 AM PST' });
});

test('sheet address uses AmWest\'s own date', () => {
  assert.equal(sourceDay(new Date('2026-12-09T06:30:00Z')), '2026-12-08'); // 10:30 PM Pacific the day before
  assert.equal(sheetUrl('2026-12-08'), 'https://pipeline.amwestwholesale.com/Documents/Rate%20Sheet/Wholesale%20Rate%20Sheet_120826.pdf');
});

test('AmWest email is recognized, also when forwarded', () => {
  assert.equal(matchAmwestEmail({ subject: 'Fw: Wholesale Rate Sheet - 12/08/2026', body: 'From: AmWest Funding Corp <donotreply@amwestfunding.com>' }), '2026-12-08');
  assert.equal(matchAmwestEmail({ subject: 'Wholesale Rate Sheet - 12/08/2026', body: 'someone else' }), null);
  assert.equal(matchAmwestEmail({ subject: 'Union Home Mortgage pricing for 12-08-2026', body: 'amwest' }), null);
});

test('sheet checks catch wrong day, lender-paid, too few rates and non-PDF', () => {
  const ok = fakeAmwestPdf();
  assert.deepEqual(checkAmwestSheet({ pdf: ok, text: pdfText(ok), expectedDay: '2026-12-08' }), []);
  const old = fakeAmwestPdf({ day: '12/7/2026' });
  assert.match(checkAmwestSheet({ pdf: old, text: pdfText(old), expectedDay: '2026-12-08' })[0], /dated 2026-12-07/);
  const lpc = fakeAmwestPdf({ paid: 'Lender' });
  assert.match(checkAmwestSheet({ pdf: lpc, text: pdfText(lpc), expectedDay: '2026-12-08' }).join(), /Consumer Paid/);
  const thin = fakeAmwestPdf({ cells: 10 });
  assert.match(checkAmwestSheet({ pdf: thin, text: pdfText(thin), expectedDay: '2026-12-08' }).join(), /rate cells/);
  assert.deepEqual(checkAmwestSheet({ pdf: Buffer.from('<html>'), text: '', expectedDay: '2026-12-08' }), ['Download is not a PDF']);
});

test('pickup saves once, skips an unchanged file, saves a reprice and keeps only the newest', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'amw-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  assert.equal((await pickupAmwest({ root, fetchImpl: fakeFetch({ posted: false }).impl, now: at })).status, 'not-posted');
  const first = await pickupAmwest({ root, fetchImpl: fakeFetch().impl, now: at });
  assert.equal(first.status, 'new');
  assert.equal(first.file, 'AmWest_2026-12-08_1500.pdf');
  assert.equal((await pickupAmwest({ root, fetchImpl: fakeFetch().impl, now: at })).status, 'unchanged');
  const later = new Date('2026-12-08T22:30:00Z');
  const reprice = await pickupAmwest({ root, fetchImpl: fakeFetch({ pdf: fakeAmwestPdf({ cells: 270 }), lastModified: 'Tue, 08 Dec 2026 22:20:00 GMT' }).impl, now: later });
  assert.equal(reprice.status, 'new');
  assert.equal(reprice.removed.length, 2);
  assert.deepEqual((await readdir(join(root, '2026-12-08'))).sort(), ['AmWest_2026-12-08_1530.pdf', 'AmWest_2026-12-08_1530_manifest.json']);
});

test('a bad sheet is refused and nothing is saved', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'amw-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await assert.rejects(pickupAmwest({ root, fetchImpl: fakeFetch({ pdf: fakeAmwestPdf({ day: '12/7/2026' }) }).impl, now: at }), /not saved/);
  await assert.rejects(readdir(join(root, '2026-12-08')));
});

test('email body HTML becomes text with link addresses kept', () => {
  assert.equal(htmlToText('<p>View <a href="https://x.test/?a=1&amp;b=2"><b>Today\'s Rates</b></a></p><div>AmWest &amp; co</div>'),
    "View Today's Rates (https://x.test/?a=1&b=2)\nAmWest & co");
});

test('intake pass: one lender failing does not stop the other; mail announcements are recorded', async (t) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'intake-'));
  t.after(() => rm(dataDir, { recursive: true, force: true }));
  const fetchImpl = async (url, init) => {
    if (String(url).includes('amwestwholesale')) return fakeFetch().impl(url);
    return { status: 500, arrayBuffer: async () => new ArrayBuffer(0) }; // Provident down
  };
  const mail = { newPosts: async () => [{ id: 'p1', subject: 'Fw: Wholesale Rate Sheet - 12/08/2026', receivedAt: '2026-12-08T16:00:00Z', from: 'ridge@example.com', text: 'AmWest Funding Corp', attachments: [] }] };
  const r = await runIntake({ dataDir, now: at, fetchImpl, mail, providentStartPost: 500 });
  assert.equal(r.lenders.amwest.status, 'new');
  assert.equal(r.lenders.provident.status, 'failed');
  assert.deepEqual(r.mail.matched, [{ lender: 'amwest', day: '2026-12-08', receivedAt: '2026-12-08T16:00:00Z' }]);
});

test('intake with a sheet store: a new sheet that fails its checks or can’t be read stops that lender only', async (t) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'intake-'));
  t.after(() => rm(dataDir, { recursive: true, force: true }));
  const sheetStore = join(dataDir, 'lender-sheets.json');
  const run = (pdf) => runIntake({ dataDir, sheetStore, now: at, providentStartPost: 500,
    fetchImpl: async (url) => (String(url).includes('amwestwholesale') ? fakeFetch({ pdf }).impl(url) : { status: 500, arrayBuffer: async () => new ArrayBuffer(0) }) });
  const wrongDay = await run(fakeAmwestPdf({ day: '12/7/2026' }));
  assert.equal(wrongDay.lenders.amwest.status, 'failed');
  let store = loadStore(sheetStore);
  assert.match(store.history.at(-1).reason, /failed its checks: Sheet is dated 2026-12-07/);
  assert.deepEqual([store.lenders.amwest.suspended, store.lenders.provident], [true, undefined], 'a site that is down is not a new sheet');
  const unreadable = await run(fakeAmwestPdf()); // passes the pickup checks but has no page layout to read
  assert.deepEqual([unreadable.lenders.amwest.status, unreadable.lenders.amwest.drafts[0].status], ['new', 'failed']);
  store = loadStore(sheetStore);
  assert.match(store.history.at(-1).reason, /New sheet could not be read/);
});

test('business hours are weekdays 6:00–18:00 Mountain', () => {
  assert.equal(inBusinessHours(new Date('2026-12-08T15:00:00Z')), true);  // Tue 8 AM MT
  assert.equal(inBusinessHours(new Date('2026-12-09T02:00:00Z')), false); // Tue 7 PM MT
  assert.equal(inBusinessHours(new Date('2026-12-12T18:00:00Z')), false); // Saturday
});
