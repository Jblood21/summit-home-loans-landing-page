// Provident Funding wholesale rate sheet pickup (conventional only; jumbo J2030 is listed but not offered).
// Rate sheets: checked on the daily schedule. Adjustments: pulled only when run by hand (they change with advance notice).
// Source: public download route on pfloans.provident.com, no login. See docs/rate-tool/live-pricing-requirements.md.
//
//   node src/intake/provident.mjs rates          check for a new post; save CSV + PDF per licensed state
//   node src/intake/provident.mjs adjustments    re-pull the per-program adjustments PDFs
//
// Files land in rate-service/var/sheets/provident/ (git-ignored working copy). SharePoint is the shared store.
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ENDPOINT = 'https://pfloans.provident.com/v2/api/download/file';
export const STATES = Object.freeze({ UT: 'Utah', ID: 'Idaho', CA: 'California', TX: 'Texas', FL: 'Florida' });
// Program code → file-name label. Jumbo J2030 left out on purpose.
export const PROGRAMS = Object.freeze({
  A1001: 'Conf10', A1020: 'Conf15', A1015: 'Conf20', A1025: 'Conf25', A1010: 'Conf30',
  H1010: 'Conf30-HomePossible', H2010: 'Conf30-HomeReady', A5029: 'SuperConf15', A5019: 'SuperConf30',
});
export const TIME_ZONE = 'America/Denver';
const MIN_ROWS_PER_PROGRAM = 6; // matches SHEET_LIMITS.minLadderRows
const MIN_PDF_BYTES = 20_000;   // a post that does not exist comes back as an empty ~6.5 KB PDF
const MAX_PROBE_AHEAD = 25;
const USER = { UserId: 0, Dir: 'brokers', DeptId: 0, DivisionId: 2 };

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = join(HERE, '..', '..', 'var', 'sheets', 'provident');

const envelope = (type, jsonData) => JSON.stringify({ type: { ...type, isEmpty: false }, jsonData: JSON.stringify(jsonData) });

export function csvRequestBody(state, post) {
  return envelope({ name: 'Rate Export', value: 16 }, {
    LoanPrograms: Object.keys(PROGRAMS), User: USER, State: state, PostNumber: post,
    IsWholesale: false, IsClp: false, IsFixed: true, DivisionName: 'Wholesale',
  });
}

export function pdfRequestBody(state, post) {
  const vm = {
    State: { Name: STATES[state], Value: state, IsEmpty: false },
    RatesheetDivision: { Abbreviation: 'whl', Name: 'Wholesale', Value: 2, IsEmpty: false },
    ShowInterimPage: true, InTraditionalMode: true, PostNumber: post, RetentionParameter: '', WhlParameter: '',
    IsPFNBEffective: null, IsLvfsWhl: false, IsRetail: false, IsLvfs: false, DeptId: 0, IsCLP: false, IsWHL: true,
    PageTitle: `Wholesale - Provident Funding (${state})`, EnvironmentDomain: 'com', DomainName: 'pfloans.provident.com',
    FullDomainName: 'https://pfloans.provident.com', User: USER, IsCFSBDirectState: false,
    NMLSInfo: 'Provident Funding Associates, L.P. (NMLS ID 3821)', ProgramSections: [], LoanPrograms: null,
    ProgramsDetails: null, ProgramsRates: null,
    LenderFees: { State: null, FirstFeeName: null, NotesAdminFee: null, FirstFee: 0, Banking: 0, PurchaseBMG: 0, RefinanceBMG: 0 },
    TotalLenderFees: '', BranchDetails: { BranchName: '', CompanyName: '', StateAbbreviation: '', Ratesheet: '' },
    RatePost: null, Notes: '', IsArchivedPricing: true,
  };
  return envelope({ name: 'Printing component', value: 9 },
    { ComponentName: 'RatesheetPrintComponent', ComponentParameters: { ViewModel: vm }, Title: '', Landscape: false, BrowserWidth: 790 });
}

export function adjustmentsRequestBody(code) {
  return envelope({ name: 'Printing component', value: 9 }, {
    ComponentName: 'AdjustmentsPrint', ComponentParameters: { ViewModel: { LProgram: code, IsClp: false, IsLvfs: false, IsRetail: false } },
    Title: '', Landscape: true, BrowserWidth: 1100,
  });
}

async function post(fetchImpl, body) {
  const r = await fetchImpl(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/octet-stream' }, body });
  return { status: r.status, bytes: Buffer.from(await r.arrayBuffer()) };
}

const isPdf = (b) => b.subarray(0, 5).toString('latin1') === '%PDF-';
const sha256 = (b) => createHash('sha256').update(b).digest('hex');

/** True when Provident has published this post number (the CSV export answers 404 for one that does not exist). */
export async function postExists(n, { fetchImpl = fetch } = {}) {
  const { status } = await post(fetchImpl, csvRequestBody('UT', n));
  if (status === 200) return true;
  if (status === 404) return false;
  throw new Error(`Provident answered ${status} when checking post ${n}`);
}

/** Newest published post at or after `lastKnown`. Post numbers are shared by all states. */
export async function findNewestPost(lastKnown, { fetchImpl = fetch } = {}) {
  if (!Number.isInteger(lastKnown) || lastKnown < 1) throw new TypeError('lastKnown must be a post number');
  if (!(await postExists(lastKnown, { fetchImpl }))) throw new Error(`Post ${lastKnown} no longer answers; check the source before going on`);
  let newest = lastKnown;
  for (let n = lastKnown + 1; n <= lastKnown + MAX_PROBE_AHEAD; n++) {
    if (!(await postExists(n, { fetchImpl }))) break;
    newest = n;
  }
  return newest;
}

/** Reads Provident's CSV export: one row per program and rate, price in points (positive = cost, negative = credit). */
export function parseProvidentCsv(text) {
  const rows = [];
  const programs = {};
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^([A-Z]\d{4}),([^,]+),"\s*(\d+\.\d+)\s*","\s*(-?\d+\.\d+)\s*"$/.exec(line.trim());
    if (!m) continue;
    const [, code, name, rate, price] = m;
    if (!(code in PROGRAMS)) continue; // jumbo or anything unknown is ignored, never priced
    rows.push({ code, program: name.trim(), ratePct: Number(rate), basePrice: Number(price) });
    programs[code] = (programs[code] ?? 0) + 1;
  }
  return { rows, programs };
}

/** Problems that make a picked-up state sheet unusable. Empty list = fine. */
export function checkStateSheet({ csvText, pdf }) {
  const problems = [];
  const { programs } = parseProvidentCsv(csvText);
  for (const code of Object.keys(PROGRAMS)) {
    if ((programs[code] ?? 0) < MIN_ROWS_PER_PROGRAM) problems.push(`${code} ${PROGRAMS[code]}: ${programs[code] ?? 0} rates, need ${MIN_ROWS_PER_PROGRAM}`);
  }
  if (!isPdf(pdf)) problems.push('PDF is not a PDF');
  else if (pdf.length < MIN_PDF_BYTES) problems.push(`PDF is only ${pdf.length} bytes (looks empty)`);
  return problems;
}

/** Local date and HHMM in Mountain Time, for file names. */
export function stamp(date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date).map((p) => [p.type, p.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hhmm: `${parts.hour}${parts.minute}` };
}

export const sheetFileName = (state, date, ext) => { const s = stamp(date); return `Provident_${state}_${s.day}_${s.hhmm}.${ext}`; };

// Only the newest sheet is kept (Alan, 2026-12-08). Removes every dated rate-sheet folder except `keepFolder`,
// and inside it every file not in `keepNames`. The adjustments folder and state.json are left alone.
export async function pruneOlderSheets(root, keepFolder, keepNames) {
  const removed = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^\d{4}-\d\d-\d\d$/.test(entry.name)) continue;
    const dir = join(root, entry.name);
    if (entry.name !== keepFolder) { await rm(dir, { recursive: true, force: true }); removed.push(`${entry.name}/`); continue; }
    for (const name of await readdir(dir)) {
      if (keepNames.has(name)) continue;
      await rm(join(dir, name), { force: true });
      removed.push(`${entry.name}/${name}`);
    }
  }
  return removed;
}

async function readState(root) {
  try { return JSON.parse(await readFile(join(root, 'state.json'), 'utf8')); } catch { return null; }
}

/**
 * One scheduled check. Saves nothing unless a newer post than the last saved one is found and every state passes its checks.
 * Returns { status: 'new' | 'unchanged', post, files, ... }. Throws on a source failure so the scheduler reports it.
 */
export async function pickupRates({ root = DEFAULT_ROOT, fetchImpl = fetch, now = new Date(), startPost, lastPost } = {}) {
  const state = await readState(root);
  // lastPost: the cloud runner passes the last post saved to SharePoint, since its own disk starts empty each run.
  const lastSaved = Number.isInteger(lastPost) ? lastPost : state?.lastPost ?? null;
  const from = lastSaved ?? startPost;
  if (!Number.isInteger(from)) throw new Error('No saved post yet: run once with a starting post number (--start <n>)');
  const newest = await findNewestPost(from, { fetchImpl });
  if (lastSaved !== null && newest === lastSaved) return { status: 'unchanged', post: newest, checkedAt: now.toISOString() };

  const picked = [];
  const problems = [];
  for (const st of Object.keys(STATES)) {
    const csv = await post(fetchImpl, csvRequestBody(st, newest));
    const pdf = await post(fetchImpl, pdfRequestBody(st, newest));
    const csvText = csv.bytes.toString('utf8');
    const p = csv.status !== 200 ? [`CSV answered ${csv.status}`] : checkStateSheet({ csvText, pdf: pdf.bytes });
    if (p.length) problems.push(...p.map((x) => `${st}: ${x}`));
    picked.push({ st, csvText, csv: csv.bytes, pdf: pdf.bytes });
  }
  // All-or-nothing: a half-saved post would leave some states priced off an older sheet without anyone noticing.
  if (problems.length) {
    const err = new Error(`Post ${newest} not saved:\n- ${problems.join('\n- ')}`);
    err.problems = problems;
    throw err;
  }

  const dir = join(root, stamp(now).day);
  await mkdir(dir, { recursive: true });
  const files = [];
  for (const x of picked) {
    for (const [ext, bytes] of [['csv', x.csv], ['pdf', x.pdf]]) {
      const name = sheetFileName(x.st, now, ext);
      await writeFile(join(dir, name), bytes);
      files.push({ state: x.st, name, bytes: bytes.length, sha256: sha256(bytes) });
    }
  }
  const manifest = {
    lender: 'provident', post: newest, previousPost: lastSaved, firstSeenAt: now.toISOString(),
    note: 'firstSeenAt is when this check found the post, not Provident\'s posted time (that is printed on the PDF).',
    programs: PROGRAMS, files,
  };
  await writeFile(join(dir, `Provident_post${newest}_manifest.json`), JSON.stringify(manifest, null, 2));
  await writeFile(join(root, 'state.json'), JSON.stringify({ lastPost: newest, savedAt: now.toISOString(), folder: stamp(now).day }, null, 2));
  const keep = new Set([...files.map((f) => f.name), `Provident_post${newest}_manifest.json`]);
  const removed = await pruneOlderSheets(root, stamp(now).day, keep);
  return { status: 'new', post: newest, previousPost: lastSaved, folder: dir, files, removed };
}

/** Manual pull of the per-program adjustments PDFs (run when Provident announces a change). */
export async function pickupAdjustments({ root = DEFAULT_ROOT, fetchImpl = fetch, now = new Date() } = {}) {
  const day = stamp(now).day;
  const got = [];
  const problems = [];
  for (const [code, label] of Object.entries(PROGRAMS)) {
    const r = await post(fetchImpl, adjustmentsRequestBody(code));
    if (r.status !== 200 || !isPdf(r.bytes) || r.bytes.length < MIN_PDF_BYTES) problems.push(`${code} ${label}: status ${r.status}, ${r.bytes.length} bytes`);
    got.push({ code, label, bytes: r.bytes });
  }
  if (problems.length) throw new Error(`Adjustments not saved:\n- ${problems.join('\n- ')}`);
  const dir = join(root, 'adjustments', day);
  await mkdir(dir, { recursive: true });
  const files = [];
  for (const g of got) {
    const name = `Provident_Adjustments_${g.label}_${g.code}_${day}.pdf`;
    await writeFile(join(dir, name), g.bytes);
    files.push({ code: g.code, name, bytes: g.bytes.length, sha256: sha256(g.bytes) });
  }
  // Keep only the newest adjustments set.
  const removed = [];
  for (const entry of await readdir(join(root, 'adjustments'), { withFileTypes: true })) {
    if (entry.isDirectory() && entry.name !== day) {
      await rm(join(root, 'adjustments', entry.name), { recursive: true, force: true });
      removed.push(`adjustments/${entry.name}/`);
    }
  }
  return { folder: dir, files, removed };
}

async function main(argv) {
  const [cmd, ...rest] = argv;
  const startAt = rest.indexOf('--start');
  const startPost = startAt >= 0 ? Number(rest[startAt + 1]) : undefined;
  if (cmd === 'rates') {
    const r = await pickupRates({ startPost });
    if (r.status === 'unchanged') console.log(`No new Provident sheet (latest is post ${r.post}).`);
    else console.log(`Saved Provident post ${r.post} for ${Object.keys(STATES).join(', ')} in ${r.folder}\n${r.files.map((f) => `  ${f.name}`).join('\n')}`);
    if (r.status === 'new' && r.removed.length) console.log(`Removed older sheets: ${r.removed.join(', ')}`);
  } else if (cmd === 'adjustments') {
    const r = await pickupAdjustments();
    console.log(`Saved ${r.files.length} adjustments PDFs in ${r.folder}\n${r.files.map((f) => `  ${f.name}`).join('\n')}`);
  } else {
    console.log('Usage: node src/intake/provident.mjs rates [--start <post>] | adjustments');
    process.exitCode = 2;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exitCode = 1; });
}
