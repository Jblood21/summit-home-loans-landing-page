// AmWest Funding wholesale rate sheet pickup.
// AmWest's daily email ("Wholesale Rate Sheet - MM/DD/YYYY") links to a public PDF whose name is the date:
//   https://pipeline.amwestwholesale.com/Documents/Rate%20Sheet/Wholesale%20Rate%20Sheet_MMDDYY.pdf
// No login. A day that is not posted yet answers 200 with an HTML error page, so the content type is checked.
// A midday reprice is detected by the file's Last-Modified time changing (same name).
// Only the newest sheet is kept (Alan, 2026-12-08).
//
//   node src/intake/amwest.mjs     check once and save a new sheet if there is one
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pdfText } from './pdf-text.mjs';
import { pruneOlderSheets, stamp } from './provident.mjs';

export const LENDER = 'amwest';
const SHEET_BASE = 'https://pipeline.amwestwholesale.com/Documents/Rate%20Sheet/Wholesale%20Rate%20Sheet_';
const SOURCE_ZONE = 'America/Los_Angeles'; // AmWest names the file by its own (Pacific) date
const MIN_PDF_BYTES = 300_000;  // real sheets are 1.5–4 MB
const MIN_RATE_ROWS = 200;      // a real sheet has thousands of rate cells
const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = join(HERE, '..', '..', 'var', 'sheets', 'amwest');

const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const isPdf = (b) => b.length > 5 && b.subarray(0, 5).toString('latin1') === '%PDF-';

/** YYYY-MM-DD in AmWest's time zone. */
export function sourceDay(now) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: SOURCE_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** Public PDF address for a day (YYYY-MM-DD). */
export function sheetUrl(day) {
  const [y, m, d] = day.split('-');
  return `${SHEET_BASE}${m}${d}${y.slice(2)}.pdf`;
}

/** Day announced by an AmWest rate sheet email (also when forwarded), or null. */
export function matchAmwestEmail({ subject = '', body = '' } = {}) {
  const m = subject.match(/Wholesale Rate Sheet\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/i);
  if (!m || !/amwest/i.test(body)) return null;
  return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

/** Date, posted time and pricing basis printed at the top of the sheet. */
export function readSheetHeader(text) {
  const m = text.match(/Wholesale Rate sheet - (Consumer|Lender) Paid\s*\n\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*\n\s*(\d{1,2}:\d\d [AP]M P[SD]T)/i);
  if (!m) return null;
  return {
    paidBy: m[1].toLowerCase() === 'consumer' ? 'borrower' : 'lender',
    day: `${m[4]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`,
    postedTime: m[5],
  };
}

/** Problems that make a downloaded sheet unusable. Empty list = fine. */
export function checkAmwestSheet({ pdf, text, expectedDay }) {
  const problems = [];
  if (!isPdf(pdf)) return ['Download is not a PDF'];
  if (pdf.length < MIN_PDF_BYTES) problems.push(`PDF is only ${pdf.length} bytes (looks incomplete)`);
  const header = readSheetHeader(text);
  if (!header) problems.push('Sheet header (date and posted time) not found');
  else {
    if (header.day !== expectedDay) problems.push(`Sheet is dated ${header.day}, expected ${expectedDay}`);
    if (header.paidBy !== 'borrower') problems.push('Sheet is not the borrower-paid (Consumer Paid) sheet');
  }
  const rateRows = (text.match(/^\d\.\d{3}$/gm) ?? []).length;
  if (rateRows < MIN_RATE_ROWS) problems.push(`Only ${rateRows} rate cells found, need ${MIN_RATE_ROWS}`);
  return problems;
}

async function readState(root) {
  try { return JSON.parse(await readFile(join(root, 'state.json'), 'utf8')); } catch { return null; }
}

/**
 * One check. Saves the sheet only when it is new (new day, or same day with a new Last-Modified time) and passes its checks.
 * Returns { status: 'new' | 'unchanged' | 'not-posted', ... }. Throws when a posted sheet fails its checks.
 */
export async function pickupAmwest({ root = DEFAULT_ROOT, fetchImpl = fetch, now = new Date() } = {}) {
  const day = sourceDay(now);
  const url = sheetUrl(day);
  const state = await readState(root);
  const res = await fetchImpl(url, { headers: { 'User-Agent': 'SummitRateSheetPickup/1.0' } });
  const type = res.headers.get('content-type') ?? '';
  if (res.status === 404 || (res.status === 200 && !type.includes('pdf'))) return { status: 'not-posted', day, url };
  if (res.status !== 200) throw new Error(`AmWest sheet answered ${res.status}`);
  const lastModified = res.headers.get('last-modified') ?? null;
  if (state && state.day === day && lastModified && state.lastModified === lastModified) {
    return { status: 'unchanged', day, lastModified };
  }
  const pdf = Buffer.from(await res.arrayBuffer());
  const text = pdfText(pdf);
  const problems = checkAmwestSheet({ pdf, text, expectedDay: day });
  if (problems.length) {
    const err = new Error(`AmWest sheet for ${day} not saved:\n- ${problems.join('\n- ')}`);
    err.problems = problems;
    throw err;
  }
  if (state && state.sha256 === sha256(pdf)) {
    await writeFile(join(root, 'state.json'), JSON.stringify({ ...state, lastModified }, null, 2));
    return { status: 'unchanged', day, lastModified };
  }
  const header = readSheetHeader(text);
  const folder = stamp(now).day;
  const dir = join(root, folder);
  await mkdir(dir, { recursive: true });
  const name = `AmWest_${day}_${stamp(now).hhmm}.pdf`;
  await writeFile(join(dir, name), pdf);
  const manifestName = `AmWest_${day}_${stamp(now).hhmm}_manifest.json`;
  const manifest = {
    lender: LENDER, day, postedTime: header.postedTime, paidBy: header.paidBy, url, lastModified,
    firstSeenAt: now.toISOString(), file: name, bytes: pdf.length, sha256: sha256(pdf),
  };
  await writeFile(join(dir, manifestName), JSON.stringify(manifest, null, 2));
  await writeFile(join(root, 'state.json'), JSON.stringify({ day, lastModified, sha256: manifest.sha256, file: name, folder, savedAt: now.toISOString() }, null, 2));
  const removed = await pruneOlderSheets(root, folder, new Set([name, manifestName]));
  return { status: 'new', day, postedTime: header.postedTime, folder: dir, file: name, removed };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  pickupAmwest().then((r) => {
    if (r.status === 'new') console.log(`Saved AmWest sheet for ${r.day} (posted ${r.postedTime}) as ${r.file}${r.removed.length ? `; removed ${r.removed.join(', ')}` : ''}`);
    else if (r.status === 'unchanged') console.log(`AmWest sheet for ${r.day} unchanged.`);
    else console.log(`AmWest has not posted a sheet for ${r.day} yet.`);
  }).catch((e) => { console.error(e.message); process.exitCode = 1; });
}
