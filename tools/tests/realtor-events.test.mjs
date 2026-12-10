// Realtor events and training: event build (past/upcoming split, pages, .ics), QR codes (published vectors and
// decoding the generated files back to their URLs), and the event_rsvp / training_download lead forms.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {build, loadData, splitEvents, zonedToUtc, whenText, buildIcs, foldLine, qrUrl, updateManifest} from '../events/build-events.mjs';
import {reedSolomon, formatBits, versionBits, blockLayout, rawModules, encodeQr, functionMap, gfMul, gfExp, MAX_VERSION} from '../events/qr.mjs';
import {handleLead, validateLead, buildContact, buildTags, buildNote, memoryRateStore} from '../../server/lead-handler.mjs';
import {FORMS, FIELDS, EVENTS, TRAININGS} from '../../dist/lead-forms.mjs';
import {CONSENTS, consentVersion} from '../../dist/lead-consent.mjs';

const dist = path.resolve('dist');
const read = rel => fs.readFileSync(path.join(dist, rel), 'utf8');

// ---------- time and the past/upcoming split ----------
test('Mountain time converts to UTC across daylight saving time', () => {
  assert.equal(zonedToUtc('2027-01-14T09:00').toISOString(), '2027-01-14T16:00:00.000Z'); // MST, UTC-7
  assert.equal(zonedToUtc('2027-07-15T09:00').toISOString(), '2027-07-15T15:00:00.000Z'); // MDT, UTC-6
  assert.equal(zonedToUtc('2027-03-14T12:00').toISOString(), '2027-03-14T18:00:00.000Z'); // DST starts that morning
  assert.equal(whenText(zonedToUtc('2027-02-11T12:00'), zonedToUtc('2027-02-11T12:45')), 'Thursday, February 11, 2027, 12:00–12:45 p.m. Mountain Time');
  assert.equal(whenText(zonedToUtc('2027-02-11T11:30'), zonedToUtc('2027-02-11T13:00')), 'Thursday, February 11, 2027, 11:30 a.m.–1:00 p.m. Mountain Time');
  assert.throws(() => zonedToUtc('2027-02-11 9am'));
});

test('split: an event is upcoming until it ends, then past; ordering', () => {
  const ev = (slug, s, e) => ({slug, startUtc: zonedToUtc(s), endUtc: zonedToUtc(e)});
  const list = [ev('a', '2027-01-14T09:00', '2027-01-14T10:00'), ev('b', '2027-02-01T09:00', '2027-02-01T10:00'), ev('c', '2026-11-01T09:00', '2026-11-01T10:00'), ev('d', '2026-12-01T09:00', '2026-12-01T10:00')];
  const during = splitEvents(list, zonedToUtc('2027-01-14T09:30'));
  assert.deepEqual(during.upcoming.map(e => e.slug), ['a', 'b'], 'an event in progress is still upcoming');
  assert.deepEqual(during.past.map(e => e.slug), ['d', 'c'], 'past is most recent first');
  const after = splitEvents(list, zonedToUtc('2027-01-14T10:00'));
  assert.deepEqual(after.upcoming.map(e => e.slug), ['b']);
  assert.deepEqual(after.past.map(e => e.slug), ['a', 'd', 'c']);
});

test('build: pages move to "Past trainings" by date, with no registration form once past', () => {
  const {events} = loadData();
  const later = new Date(Math.max(...events.map(e => +e.endUtc)) + 1);
  const early = new Date(Math.min(...events.map(e => +e.startUtc)) - 1);
  for (const now of [early, later, new Date('2026-12-08T12:00:00Z')]) {
    const r = build({now, write: false});
    const index = r.files.get('realtors/events/index.html');
    const upcoming = index.slice(index.indexOf('id="upcoming"'), index.indexOf('id="past"'));
    const past = index.slice(index.indexOf('id="past"'));
    for (const e of events) {
      const isPast = +e.endUtc <= +now;
      assert.equal(r.past.includes(e) || r.past.some(p => p.slug === e.slug), isPast, e.slug);
      assert.equal(upcoming.includes(`/realtors/events/${e.slug}/"`), !isPast, `${e.slug} in upcoming at ${now.toISOString()}`);
      assert.equal(past.includes(`/realtors/events/${e.slug}/"`), isPast, `${e.slug} in past at ${now.toISOString()}`);
      const pageHtml = r.files.get(`realtors/events/${e.slug}/index.html`);
      assert.equal(pageHtml.includes('data-lead-form="event_rsvp"'), !isPast && e.seatsLeft !== 0, e.slug + ' form');
      assert.equal(pageHtml.includes('This training has ended'), isPast, e.slug + ' ended note');
      if (e.sample) assert.match(pageHtml, /class="rev-tag">Sample event</, e.slug + ' sample tag');
    }
    if (!r.upcoming.length) assert.match(index, /No trainings are scheduled right now/);
    else assert.match(index, /<table class="rev-cal">/);
  }
});

test('build output in dist matches the content files', () => {
  const {events, trainings} = loadData();
  assert.deepEqual(Object.keys(EVENTS).sort(), events.map(e => e.slug).sort(), 'rerun node tools/events/build-events.mjs');
  assert.deepEqual(Object.keys(TRAININGS).sort(), trainings.map(t => t.slug).sort(), 'rerun node tools/events/build-events.mjs');
  for (const e of events) {
    assert.equal(EVENTS[e.slug].start, e.startUtc.toISOString());
    assert.equal(EVENTS[e.slug].sample, e.sample);
    for (const f of ['index.html', `${e.slug}.ics`, 'qr.svg']) assert.ok(fs.existsSync(path.join(dist, 'realtors/events', e.slug, f)), `${e.slug}/${f}`);
  }
  for (const t of trainings) {
    assert.ok(fs.existsSync(path.join(dist, 'realtors/training', t.slug, 'index.html')), t.slug);
    assert.ok(fs.existsSync(path.join(dist, 'realtors/training', t.slug, 'qr.svg')), t.slug + ' qr');
    if (t.deck) assert.ok(fs.existsSync(path.join(dist, 'realtors/training/files', t.deck.file)), t.deck.file);
    if (t.sample) assert.match(read(`realtors/training/${t.slug}/index.html`), /Sample training/);
  }
  // Every seeded sample is labeled in the data; real events must not borrow a sample's slug prefix.
  for (const x of [...events, ...trainings]) assert.equal(x.slug.startsWith('sample-'), x.sample, x.slug);
});

test('new pages are noindex, keep network calls blocked and load only the scripts they need', () => {
  const routes = ['realtors/events/', 'realtors/training/', 'realtors/qr-sheet/', ...Object.keys(EVENTS).map(s => `realtors/events/${s}/`), ...Object.keys(TRAININGS).map(s => `realtors/training/${s}/`)];
  for (const r of routes) {
    const h = read(r + 'index.html');
    assert.match(h, /<meta name="robots" content="noindex,nofollow">/, r);
    const csp = h.match(/Content-Security-Policy" content="([^"]*)"/)[1];
    assert.ok(!/connect-src [^;]*'self'/.test(csp), r + ' connect-src must stay closed while leads are off');
    assert.match(h, /<link rel="canonical" href="https:\/\/summithomeloans\.com\//, r);
  }
  for (const s of Object.keys(TRAININGS)) assert.match(read(`realtors/training/${s}/index.html`), /src="\/realtors\/training\/training-gate\.mjs"/);
  // The QR sheet is unlisted: no page links to it.
  for (const f of fs.readdirSync(dist, {recursive: true}).filter(f => f.endsWith('.html')))
    if (!f.replace(/\\/g, '/').startsWith('realtors/qr-sheet/')) assert.ok(!read(f).includes('/realtors/qr-sheet/'), f + ' links to the QR sheet');
  // Realtors page and the shared footer link to the new pages.
  const realtors = read('realtors/index.html');
  assert.ok(realtors.includes('href="/realtors/events/"') && realtors.includes('href="/realtors/training/"'));
  assert.match(read('index.html'), /<a href="\/realtors\/events\/">Realtor trainings<\/a>/);
});

// ---------- .ics ----------
function unfold(ics) { return ics.replace(/\r\n /g, ''); }

test('.ics files are valid RFC 5545 calendars', () => {
  const {events, updated} = loadData();
  for (const e of events) {
    const ics = read(`realtors/events/${e.slug}/${e.slug}.ics`);
    assert.equal(ics, buildIcs(e, {updated}), e.slug + ' is stale: rerun the build');
    assert.ok(ics.endsWith('\r\n'));
    assert.ok(!/[^\r]\n/.test(ics), 'every line ends in CRLF');
    for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, `line over 75 octets: ${line}`);
    const lines = unfold(ics).split('\r\n').filter(Boolean);
    assert.deepEqual([lines[0], lines.at(-1)], ['BEGIN:VCALENDAR', 'END:VCALENDAR']);
    const props = Object.fromEntries(lines.map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1)]));
    assert.equal(props.VERSION, '2.0');
    assert.ok(props.PRODID);
    assert.equal(lines.filter(l => l === 'BEGIN:VEVENT').length, 1);
    assert.equal(lines.filter(l => l === 'END:VEVENT').length, 1);
    assert.equal(props.UID, `${e.slug}@summithomeloans.com`);
    for (const k of ['DTSTAMP', 'DTSTART', 'DTEND']) assert.match(props[k], /^\d{8}T\d{6}Z$/, k);
    const t = s => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(9, 11), +s.slice(11, 13));
    assert.equal(t(props.DTSTART), +e.startUtc);
    assert.equal(t(props.DTEND), +e.endUtc);
    // Text values: commas, semicolons and newlines escaped; unescaping gives the original text back.
    assert.ok(!/(?<!\\)[,;]/.test(props.SUMMARY + props.LOCATION + props.DESCRIPTION));
    const unescape = s => s.replace(/\\n/g, '\n').replace(/\\([,;\\])/g, '$1');
    assert.equal(unescape(props.SUMMARY), (e.sample ? 'SAMPLE: ' : '') + e.title);
    assert.ok(unescape(props.DESCRIPTION).includes(e.summary));
    assert.equal(props.URL, `https://summithomeloans.com/realtors/events/${e.slug}/`);
  }
});

test('line folding never splits a multi-byte character', () => {
  const line = 'SUMMARY:' + 'Buyers’ cash – down payment ’'.repeat(6);
  const folded = foldLine(line);
  for (const part of folded.split('\r\n')) assert.ok(new TextEncoder().encode(part).length <= 75);
  assert.equal(folded.replace(/\r\n /g, ''), line);
});

// ---------- QR ----------
test('QR: Reed–Solomon, format and version bits match published vectors', () => {
  // ISO 18004 / thonky.com "HELLO WORLD" 1-M data codewords and their 10 error correction codewords.
  assert.deepEqual(reedSolomon([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17], 10), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  const FORMAT = {
    L: ['111011111000100', '111001011110011', '111110110101010', '111100010011101', '110011000101111', '110001100011000', '110110001000001', '110100101110110'],
    M: ['101010000010010', '101000100100101', '101111001111100', '101101101001011', '100010111111001', '100000011001110', '100111110010111', '100101010100000'],
  };
  for (const [level, list] of Object.entries(FORMAT)) list.forEach((bits, mask) => assert.equal(formatBits(level, mask).toString(2).padStart(15, '0'), bits, `${level}${mask}`));
  assert.equal(versionBits(7), 0x07c94);
  assert.equal(versionBits(8), 0x085bc);
  assert.equal(versionBits(9), 0x09a99);
  assert.equal(versionBits(10), 0x0a4d3);
  for (const level of ['L', 'M', 'Q', 'H']) for (let v = 1; v <= MAX_VERSION; v++)
    assert.equal(blockLayout(v, level).totalCodewords, Math.floor(rawModules(v) / 8), `block table ${v}-${level}`);
});

// Independent reader: finds the format bits, unmasks, walks the zigzag, checks every block's
// Reed–Solomon syndromes are zero (without using the encoder's RS code) and parses the byte segment.
function decodeMatrix(m) {
  const size = m.length;
  const version = (size - 17) / 4;
  assert.ok(Number.isInteger(version) && version >= 1);
  const finderAt = (r0, c0) => {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      const d = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      assert.equal(m[r0 + r][c0 + c], d !== 2, `finder at ${r0},${c0}`);
    }
  };
  finderAt(0, 0); finderAt(0, size - 7); finderAt(size - 7, 0);
  for (let i = 8; i < size - 8; i++) assert.equal(m[6][i], i % 2 === 0, 'timing');
  let raw = 0;
  const fb = [...[0, 1, 2, 3, 4, 5].map(i => m[i][8]), m[7][8], m[8][8], m[8][7], ...[9, 10, 11, 12, 13, 14].map(i => m[8][14 - i])];
  fb.forEach((b, i) => { if (b) raw |= 1 << i; });
  const fmt = raw ^ 0x5412;
  let rem = fmt >>> 10;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  assert.equal(fmt & 0x3ff, rem & 0x3ff, 'format BCH');
  const level = ['M', 'L', 'H', 'Q'][fmt >>> 13];
  const mask = (fmt >>> 10) & 7;
  const maskFn = [(r, c) => (r + c) % 2 === 0, r => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => (r * c) % 2 + (r * c) % 3 === 0,
    (r, c) => ((r * c) % 2 + (r * c) % 3) % 2 === 0, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2 === 0][mask];
  const fn = functionMap(version);
  const bits = [];
  let up = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let k = 0; k < size; k++) {
      const r = up ? size - 1 - k : k;
      for (const c of [col, col - 1]) if (!fn[r][c]) bits.push(m[r][c] !== maskFn(r, c) ? 1 : 0);
    }
    up = !up;
  }
  const {ec, blocks, totalCodewords} = blockLayout(version, level);
  const words = [];
  for (let i = 0; i < totalCodewords; i++) words.push(bits.slice(i * 8, i * 8 + 8).reduce((a, b) => (a << 1) | b, 0));
  const dataBlocks = blocks.map(() => []), ecBlocks = blocks.map(() => []);
  let at = 0;
  for (let i = 0; i < Math.max(...blocks); i++) blocks.forEach((len, b) => { if (i < len) dataBlocks[b].push(words[at++]); });
  for (let i = 0; i < ec; i++) blocks.forEach((_, b) => ecBlocks[b].push(words[at++]));
  blocks.forEach((_, b) => {
    const cw = [...dataBlocks[b], ...ecBlocks[b]];
    for (let i = 0; i < ec; i++) {
      const x = gfExp(i);
      const s = cw.reduce((acc, c) => gfMul(acc, x) ^ c, 0);
      assert.equal(s, 0, `block ${b} syndrome ${i}`);
    }
  });
  const data = dataBlocks.flat();
  const stream = data.flatMap(w => [7, 6, 5, 4, 3, 2, 1, 0].map(i => (w >>> i) & 1));
  let p = 0;
  const take = n => { let v = 0; for (let i = 0; i < n; i++) v = (v << 1) | stream[p++]; return v; };
  assert.equal(take(4), 0b0100, 'byte mode');
  const len = take(version < 10 ? 8 : 16);
  const out = [];
  for (let i = 0; i < len; i++) out.push(take(8));
  return {text: new TextDecoder().decode(new Uint8Array(out)), version, level, mask};
}

function svgToMatrix(svg) {
  const n = +svg.match(/viewBox="0 0 (\d+) \d+"/)[1];
  const size = n - 8;
  const m = Array.from({length: size}, () => new Array(size).fill(false));
  for (const [, x, y, w] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g))
    for (let i = 0; i < +w; i++) m[+y - 4][+x - 4 + i] = true;
  return m;
}

test('QR: encoded matrices decode back to the text at every mask and several versions', () => {
  for (const text of ['https://summithomeloans.com/', 'Summit Home Loans – Kaysville', 'x'.repeat(150)]) {
    for (let mask = 0; mask < 8; mask++) {
      const qr = encodeQr(text, {mask});
      const d = decodeMatrix(qr.modules);
      assert.equal(d.text, text);
      assert.equal(d.mask, mask);
      assert.equal(d.level, 'M');
    }
  }
  assert.ok(encodeQr('x'.repeat(150)).version >= 7, 'covers the version-information area');
  assert.throws(() => encodeQr('x'.repeat(400)), /too long/);
});

test('QR: every generated SVG opens its page with ?src=qr and the UTM tags', () => {
  const {events, trainings} = loadData();
  const checks = [...trainings.map(t => [`realtors/training/${t.slug}/qr.svg`, qrUrl('training', t.slug), t.slug]),
    ...events.map(e => [`realtors/events/${e.slug}/qr.svg`, qrUrl('event', e.slug), e.slug])];
  for (const [file, url, slug] of checks) {
    assert.equal(decodeMatrix(svgToMatrix(read(file))).text, url, file);
    const u = new URL(url);
    assert.equal(u.origin, 'https://summithomeloans.com');
    assert.equal(u.searchParams.get('src'), 'qr');
    assert.equal(u.searchParams.get('utm_source'), 'qr');
    assert.equal(u.searchParams.get('utm_medium'), 'event');
    assert.equal(u.searchParams.get('utm_campaign'), slug);
  }
  const sheet = read('realtors/qr-sheet/index.html');
  for (const t of trainings) assert.ok(sheet.includes(`/realtors/training/${t.slug}/qr.svg`), t.slug);
});

test('route manifest rows are regenerated, not duplicated', () => {
  const text = fs.readFileSync('docs/handoff/route-manifest.csv', 'utf8');
  const rows = text.split(/\r?\n/).filter(l => l.startsWith('/realtors/events/') || l.startsWith('/realtors/training/') || l.startsWith('/realtors/qr-sheet/'));
  assert.equal(new Set(rows.map(r => r.split(',')[0])).size, rows.length);
  assert.ok(rows.some(r => r.startsWith('/realtors/qr-sheet/,') && /,no,dist\/realtors\/qr-sheet\/index\.html,$/.test(r)));
  const again = updateManifest(text, [['/realtors/events/', 'Main site', 'T', 'H', 'D', 'yes', 'dist/realtors/events/index.html', '']]);
  assert.equal(again.split(/\r?\n/).filter(l => l.startsWith('/realtors/events/,')).length, 1);
});

// ---------- lead forms ----------
const ENV = {LEADS_ENABLED: 'true', HIGHLEVEL_TOKEN: 'test-token', HIGHLEVEL_LOCATION_ID: 'loc-test',
  HIGHLEVEL_PIPELINE_REALTOR_ID: 'pipe-r', HIGHLEVEL_STAGE_REALTOR_NEW_ID: 'stage-r', ALLOWED_ORIGINS: 'https://summithomeloans.com'};
const NOW = Date.UTC(2026, 11, 8, 17);
const consent = key => ({key, version: consentVersion(key), accepted: true});
function mockFetch() {
  const calls = [];
  const fn = async (url, init = {}) => {
    const u = String(url);
    calls.push({url: u, body: init.body ? JSON.parse(init.body) : null});
    if (u.includes('/contacts/upsert')) return Response.json({new: true, contact: {id: 'c-1'}}, {status: 201});
    if (u.endsWith('/tags')) return Response.json({tags: []}, {status: 201});
    if (u.endsWith('/notes')) return Response.json({note: {id: 'n-1'}}, {status: 201});
    if (u.endsWith('/contacts/c-1')) return Response.json({succeeded: true, contact: {id: 'c-1'}});
    if (u.includes('/opportunities/')) return Response.json({opportunity: {id: 'o-1'}}, {status: 201});
    return new Response('not found', {status: 404});
  };
  fn.calls = calls;
  return fn;
}
async function post(body) {
  const fetch = mockFetch();
  const res = await handleLead(new Request('https://summithomeloans.com/api/lead', {method: 'POST', headers: {'content-type': 'application/json', origin: 'https://summithomeloans.com'}, body: JSON.stringify(body)}),
    ENV, {fetch, ip: '203.0.113.9', now: () => NOW, rateStore: memoryRateStore(), log: () => {}});
  return {res, data: await res.json(), fetch};
}
// A real (non-sample) event and training for these tests only; the shipped catalog has samples only.
function withTestCatalog(fn) {
  return async () => {
    EVENTS['test-real-event'] = {title: 'Test event', start: '2027-03-04T16:00:00.000Z', end: '2027-03-04T17:00:00.000Z', date: '2027-03-04', when: 'Thursday, March 4, 2027, 9:00–10:00 a.m. Mountain Time', sample: false};
    EVENTS['test-ended-event'] = {...EVENTS['test-real-event'], start: '2026-11-04T16:00:00.000Z', end: '2026-11-04T17:00:00.000Z'};
    TRAININGS['test-real-training'] = {title: 'Test training', sample: false};
    try { await fn(); } finally { delete EVENTS['test-real-event']; delete EVENTS['test-ended-event']; delete TRAININGS['test-real-training']; }
  };
}
const rsvp = (extra = {}) => ({
  formId: 'event_rsvp', page: '/realtors/events/test-real-event/',
  fields: {firstName: 'Pat', lastName: 'Example', email: 'name@example.com', phone: '801-555-0123', brokerage: 'Example Realty', eventSlug: 'test-real-event', ...extra.fields},
  consents: extra.consents || [consent('event_rsvp_notice')], timing: {elapsedMs: 9000}, website: '',
});

test('event_rsvp: tags, catalog details from the server, no opportunity, phone texts blocked without consent', withTestCatalog(async () => {
  const {res, fetch} = await post(rsvp());
  assert.equal(res.status, 200);
  assert.deepEqual(fetch.calls.map(c => c.url.replace('https://services.leadconnectorhq.com', '')), ['/contacts/upsert', '/contacts/c-1/tags', '/contacts/c-1/notes', '/contacts/c-1']);
  const up = fetch.calls[0].body;
  const cf = Object.fromEntries(up.customFields.map(f => [f.key, f.fieldValue]));
  assert.equal(cf.sh_event_slug, 'test-real-event');
  assert.equal(cf.sh_event_title, 'Test event');
  assert.equal(cf.sh_event_start, '2027-03-04T16:00:00.000Z');
  assert.equal(cf.sh_event_date, '2027-03-04');
  assert.equal(cf.sh_brokerage, 'Example Realty');
  assert.equal(cf.sh_contact_role, 'Realtor');
  assert.equal(cf.sh_consent_text_version, 'event-rsvp-2026-12-v1');
  assert.equal(up.dndSettings, undefined);
  assert.deepEqual(fetch.calls[3].body, {dndSettings: {sms: {status: 'active'}}});
  assert.equal(up.phone, '+18015550123');
  assert.deepEqual(fetch.calls[1].body.tags.sort(), ['event-rsvp', 'event:test-real-event', 'realtor']);
  const note = fetch.calls[2].body.body;
  assert.match(note, /Event: Test event \(test-real-event\)/);
  assert.match(note, /Event time: Thursday, March 4, 2027/);
  assert.match(note, /Not ticked: \[sms-event-reminder-2026-12-v1\]/);
}));

test('event_rsvp: reminder-text box gives event-only text consent, not general consent-sms', withTestCatalog(async () => {
  const {res, fetch} = await post(rsvp({consents: [consent('event_rsvp_notice'), consent('sms_event_reminder')]}));
  assert.equal(res.status, 200);
  const up = fetch.calls[0].body;
  const cf = Object.fromEntries(up.customFields.map(f => [f.key, f.fieldValue]));
  assert.equal(cf.sh_consent_sms_event, 'Yes');
  assert.equal(cf.sh_consent_sms, undefined);
  assert.equal(up.dndSettings, undefined);
  const tags = fetch.calls[1].body.tags;
  assert.ok(tags.includes('consent-sms-event-reminders'));
  assert.ok(!tags.includes('consent-sms'));
}));

test('event_rsvp: sample, ended, unknown or forged events are refused', withTestCatalog(async () => {
  const sampleSlug = Object.keys(EVENTS).find(s => EVENTS[s].sample);
  assert.equal(validateLead(rsvp({fields: {eventSlug: sampleSlug}}), {now: NOW}).fields.eventSlug, 'sample_event');
  assert.equal(validateLead(rsvp({fields: {eventSlug: 'test-ended-event'}}), {now: NOW}).fields.eventSlug, 'event_closed');
  assert.equal(validateLead(rsvp({fields: {eventSlug: 'no-such-event'}}), {now: NOW}).fields.eventSlug, 'invalid');
  assert.equal(validateLead(rsvp({fields: {eventSlug: '__proto__'}}), {now: NOW}).fields.eventSlug, 'invalid');
  const extra = validateLead(rsvp({fields: {eventTitle: 'Free lunch'}}), {now: NOW});
  assert.equal(extra.fields.eventTitle, 'not_allowed', 'title and date come from the catalog, never the browser');
  const noPhone = validateLead(rsvp({fields: {phone: ''}}), {now: NOW});
  assert.equal(noPhone.fields.phone, 'required');
  const {res, fetch} = await post(rsvp({fields: {eventSlug: sampleSlug}}));
  assert.equal(res.status, 422);
  assert.equal(fetch.calls.length, 0);
}));

test('training_download: tags and title; sample trainings refused', withTestCatalog(async () => {
  const body = {formId: 'training_download', page: '/realtors/training/test-real-training/', fields: {firstName: 'Pat', email: 'name@example.com', brokerage: 'Example Realty', trainingSlug: 'test-real-training'},
    consents: [consent('training_notice')], timing: {elapsedMs: 9000}, website: ''};
  const {res, fetch} = await post(body);
  assert.equal(res.status, 200);
  assert.equal(fetch.calls.length, 3, 'no opportunity');
  const cf = Object.fromEntries(fetch.calls[0].body.customFields.map(f => [f.key, f.fieldValue]));
  assert.equal(cf.sh_training_title, 'Test training');
  assert.equal(fetch.calls[0].body.dndSettings, undefined, 'no phone, no DND change');
  assert.deepEqual(fetch.calls[1].body.tags.sort(), ['realtor', 'training-download', 'training:test-real-training']);
  const sampleSlug = Object.keys(TRAININGS).find(s => TRAININGS[s].sample);
  assert.equal(validateLead({...body, fields: {...body.fields, trainingSlug: sampleSlug}}, {now: NOW}).fields.trainingSlug, 'sample_training');
  assert.equal(validateLead({...body, consents: []}, {now: NOW}).fields['consent:training_notice'], 'required');
}));

test('new forms are wired to existing fields and consents; consent texts render', () => {
  for (const id of ['event_rsvp', 'training_download']) {
    const f = FORMS[id];
    for (const k of [...f.required, ...f.optional]) assert.ok(FIELDS[k], `${id}.${k}`);
    for (const k of [...f.consents.required, ...f.consents.optional]) assert.ok(CONSENTS[k], `${id} consent ${k}`);
    assert.equal(f.opportunity, undefined, id + ' creates no opportunity');
  }
  assert.equal(CONSENTS.sms_event_reminder.kind, 'checkbox');
  for (const s of Object.keys(EVENTS)) {
    const h = read(`realtors/events/${s}/index.html`);
    if (!h.includes('data-lead-form="event_rsvp"')) continue;
    assert.match(h, /<div data-consent="sms_event_reminder"><\/div>/, 'reminder box is optional (no data-required)');
    assert.match(h, new RegExp(`<input type="hidden" name="eventSlug" value="${s}">`));
  }
  // buildTags/buildNote stay usable without the catalog fields
  const lead = validateLead({formId: 'newsletter', fields: {email: 'name@example.com'}, consents: [consent('newsletter')]}).lead;
  assert.deepEqual(buildTags(lead).sort(), ['consent-email-only', 'sh_newsletter']);
  assert.ok(buildNote(lead, {consentAt: 't', requestId: 'r'}).includes('newsletter'));
  assert.ok(buildContact(lead, {locationId: 'l', consentAt: 't'}));
});

test('switch-on: form pages get connect-src self only when leads are enabled', async () => {
  const {formCsp} = await import('../events/build-events.mjs');
  const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; base-uri 'none'">`;
  assert.equal(formCsp(csp, ['/lead-capture.mjs'], false), csp);
  assert.match(formCsp(csp, ['/lead-capture.mjs'], true), /connect-src 'self';/);
  assert.match(formCsp(csp, ['/realtors/training/training-gate.mjs'], true), /connect-src 'self';/);
  assert.equal(formCsp(csp, [], true), csp, 'pages without a form stay closed');
});
