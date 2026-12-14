// @ts-nocheck
// Ported from summit-website/rate-service/src by bluestep/port.mjs. Do not edit here.
import { latin1, utf8Text } from '../shim';
import { createHash } from '../shim';
export const ENDPOINT = 'https://pfloans.provident.com/v2/api/download/file';
export const STATES = Object.freeze({ UT: 'Utah', ID: 'Idaho', CA: 'California', TX: 'Texas', FL: 'Florida' });
export const PROGRAMS = Object.freeze({
A1001: 'Conf10', A1020: 'Conf15', A1015: 'Conf20', A1025: 'Conf25', A1010: 'Conf30',
H1010: 'Conf30-HomePossible', H2010: 'Conf30-HomeReady', A5029: 'SuperConf15', A5019: 'SuperConf30',
});
export const TIME_ZONE = 'America/Denver';
const MIN_ROWS_PER_PROGRAM = 6; // matches SHEET_LIMITS.minLadderRows
const MIN_PDF_BYTES = 20_000;   // a post that does not exist comes back as an empty ~6.5 KB PDF
const MAX_PROBE_AHEAD = 25;
const USER = { UserId: 0, Dir: 'brokers', DeptId: 0, DivisionId: 2 };
export const DEFAULT_ROOT = '';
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
const isPdf = (b) => latin1(b.subarray(0, 5)) === '%PDF-';
const sha256 = (b) => createHash('sha256').update(b).digest('hex');
export async function postExists(n, { fetchImpl = fetch } = {}) {
const { status } = await post(fetchImpl, csvRequestBody('UT', n));
if (status === 200) return true;
if (status === 404) return false;
throw new Error(`Provident answered ${status} when checking post ${n}`);
}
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
export function stamp(date) {
const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
}).formatToParts(date).map((p) => [p.type, p.value]));
return { day: `${parts.year}-${parts.month}-${parts.day}`, hhmm: `${parts.hour}${parts.minute}` };
}
export const sheetFileName = (state, date, ext) => { const s = stamp(date); return `Provident_${state}_${s.day}_${s.hhmm}.${ext}`; };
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
export async function pickupRates({ root = DEFAULT_ROOT, fetchImpl = fetch, now = new Date(), startPost, lastPost } = {}) {
const state = await readState(root);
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
const csvText = csv.utf8Text(bytes);
const p = csv.status !== 200 ? [`CSV answered ${csv.status}`] : checkStateSheet({ csvText, pdf: pdf.bytes });
if (p.length) problems.push(...p.map((x) => `${st}: ${x}`));
picked.push({ st, csvText, csv: csv.bytes, pdf: pdf.bytes });
}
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
const removed = [];
for (const entry of await readdir(join(root, 'adjustments'), { withFileTypes: true })) {
if (entry.isDirectory() && entry.name !== day) {
await rm(join(root, 'adjustments', entry.name), { recursive: true, force: true });
removed.push(`adjustments/${entry.name}/`);
}
}
return { folder: dir, files, removed };
}
