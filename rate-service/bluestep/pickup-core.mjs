// One scheduled rate sheet pickup, synchronous, with the network passed in so it runs the same on BlueStep
// (B.net.httpRequester) and in tests. Same steps and checks as src/intake/amwest.mjs pickupAmwest() and
// src/intake/provident.mjs pickupRates(); it saves nothing itself. Each result becomes one Rate Sheet entry.
//   http(url, { method, headers, body }) -> { status, header(name) -> string|null, bytes: Uint8Array }
import { sourceDay, sheetUrl, checkAmwestSheet } from './lib/intake/amwest.mjs';
import { csvRequestBody, pdfRequestBody, adjustmentsRequestBody, checkStateSheet, ENDPOINT, STATES } from './lib/intake/provident.mjs';
import { pdfText } from './lib/intake/pdf-text.mjs';
import { readAmwestSheet } from './lib/intake/amwest-reader.mjs';
import { readProvidentSheet } from './lib/intake/provident-reader.mjs';
import { validateLenderSheet } from './lib/lender-sheet.mjs';
import { sha256Hex, utf8Text } from './lib/shim.mjs';

export const MAX_PROBE_AHEAD = 25;
export const ADJUSTMENT_CODES = Object.freeze(['A1010', 'H1010', 'H2010']); // the ones readProvidentSheet uses
const UA = { 'User-Agent': 'SummitRateSheetPickup/1.0' };
const PF = { 'Content-Type': 'application/json', Accept: 'application/octet-stream' };
const message = (e) => (e && e.message) || String(e);

/** Reader output checked like a new draft; problems from the reader or the checks, never a throw. */
function readAndCheck(read, now) {
  try {
    const sheet = read();
    const { errors } = validateLenderSheet(sheet, { now });
    return errors.length ? { sheet: null, problems: errors } : { sheet, problems: [] };
  } catch (e) { return { sheet: null, problems: [message(e)] }; }
}

export function pickupAmwest({ http, state = {}, now = new Date() }) {
  const day = sourceDay(now), url = sheetUrl(day);
  const r = http(url, { method: 'GET', headers: UA });
  const type = r.header('content-type') ?? '';
  if (r.status === 404 || (r.status === 200 && !type.includes('pdf'))) return { status: 'not-posted', state };
  if (r.status !== 200) return { status: 'failed', state, results: [], problems: [`AmWest sheet answered ${r.status}`] };
  const lastModified = r.header('last-modified');
  if (state.day === day && lastModified && state.lastModified === lastModified) return { status: 'unchanged', state };
  const pdf = r.bytes, sha = sha256Hex(pdf);
  const fileProblems = checkAmwestSheet({ pdf, text: pdfText(pdf), expectedDay: day });
  if (!fileProblems.length && state.sha256 === sha) return { status: 'unchanged', state: { ...state, lastModified } };
  const { sheet, problems } = fileProblems.length ? { sheet: null, problems: fileProblems } : readAndCheck(() => readAmwestSheet(pdf, { sourceUrl: url }), now);
  const result = { lender: 'AmWest', lenderId: 'amwest', states: sheet ? sheet.states : ['UT'], source: url, sourceTime: sheet?.effectiveAt ?? '',
    rawSha256: sha, files: [{ name: `AmWest_${day}.pdf`, bytes: pdf }], sheet, problems };
  // A file that failed its checks is recorded once, then retried only when AmWest changes it.
  return { status: problems.length ? 'failed' : 'new', state: { day, lastModified, sha256: sha }, results: [result], problems };
}

function postExists(http, n) {
  const r = http(ENDPOINT, { method: 'POST', headers: PF, body: csvRequestBody('UT', n) });
  if (r.status === 200) return true;
  if (r.status === 404) return false;
  throw new Error(`Provident answered ${r.status} when checking post ${n}`);
}

export function pickupProvident({ http, state = {}, now = new Date() }) {
  const last = state.lastPost;
  if (!Number.isInteger(last)) return { status: 'failed', state, results: [], problems: ['Provident: no starting post number in Pickup state ({"provident":{"lastPost":<n>}}).'] };
  let newest;
  try {
    if (!postExists(http, last)) return { status: 'failed', state, results: [], problems: [`Provident post ${last} no longer answers; check the source before going on.`] };
    newest = last;
    for (let n = last + 1; n <= last + MAX_PROBE_AHEAD; n++) { if (!postExists(http, n)) break; newest = n; }
  } catch (e) { return { status: 'failed', state, results: [], problems: [message(e)] }; }
  if (newest === last && state.saved) return { status: 'unchanged', state };

  const post = (body) => http(ENDPOINT, { method: 'POST', headers: PF, body });
  const picked = [], problems = [];
  for (const st of Object.keys(STATES)) {
    const csv = post(csvRequestBody(st, newest)), pdf = post(pdfRequestBody(st, newest));
    const p = csv.status !== 200 ? [`CSV answered ${csv.status}`] : checkStateSheet({ csvText: utf8Text(csv.bytes), pdf: pdf.bytes });
    problems.push(...p.map((x) => `${st}: ${x}`));
    picked.push({ st, csv: csv.bytes, pdf: pdf.bytes });
  }
  const adjustments = {};
  for (const code of ADJUSTMENT_CODES) {
    const r = post(adjustmentsRequestBody(code));
    if (r.status !== 200) problems.push(`Adjustments ${code}: status ${r.status}`);
    adjustments[code] = r.bytes;
  }
  // All-or-nothing, as pickupRates(): a half-saved post would price some states off an older sheet.
  if (problems.length) return { status: 'failed', state, results: [], problems: [`Provident post ${newest} not saved:`, ...problems] };
  const results = picked.map(({ st, csv, pdf }) => {
    const { sheet, problems: p } = readAndCheck(() => readProvidentSheet({ state: st, csv, pdf, adjustments }), now);
    return { lender: 'Provident', lenderId: 'provident', states: [st], source: `Provident post ${newest}`, sourceTime: sheet?.effectiveAt ?? '',
      rawSha256: sha256Hex(csv) + ':' + sha256Hex(pdf), files: [{ name: `Provident_${st}_post${newest}.csv`, bytes: csv }, { name: `Provident_${st}_post${newest}.pdf`, bytes: pdf }], sheet, problems: p };
  });
  const failed = results.filter((r) => r.problems.length);
  return { status: failed.length ? 'failed' : 'new', state: { lastPost: newest, saved: true }, results, problems: failed.flatMap((r) => r.problems.map((x) => `${r.states[0]}: ${x}`)) };
}

/** Both lenders. state is the Pickup state memo ({ amwest, provident }); returns the new one. */
export function pickupAll({ http, state = {}, now = new Date(), paused = false }) {
  if (paused) return { state, outcomes: { paused: true } };
  const amwest = pickupAmwest({ http, state: state.amwest ?? {}, now });
  const provident = pickupProvident({ http, state: state.provident ?? {}, now });
  return { state: { ...state, amwest: amwest.state, provident: provident.state }, outcomes: { amwest, provident } };
}
