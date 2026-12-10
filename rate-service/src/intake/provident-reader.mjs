// Provident reading recipe: one state's CSV and PDF plus the saved adjustment PDFs → one summit.pricing.sheet/1 draft.
// Base prices come from the CSV. The PDF's 21- and 30-day columns must equal base + the lock adds, or nothing is returned.
// Priced: Conf 30 (A1010), HomeReady (H2010) and Home Possible (H1010).
import { createHash } from 'node:crypto';
import { SHEET_SCHEMA, UNKNOWN, canonicalSha256 } from '../lender-sheet.mjs';
import { CONFORMING_BASELINE } from '../reference-tables.mjs';
import { pdfPages, joinCells, pageRows } from './pdf-layout.mjs';
import { ENDPOINT, STATES, parseProvidentCsv } from './provident.mjs';
import { ReadError, add, cent, dollarsOf, fail, isoDay, only, points, rateTable, zonedTime } from './sheet-reading.mjs';

export const PROVIDENT_ADAPTER = Object.freeze({ kind: 'csv', adapter: 'provident-csv-pdf', version: '1' });
/** Code → our variant, and the program name printed at the top of its adjustments PDF. */
export const READ_PROGRAMS = Object.freeze({
  A1010: { variant: 'standard', title: 'Conf 30', grid: true },
  H2010: { variant: 'homeready', title: 'Conf 30 HomeReady', grid: false },
  H1010: { variant: 'homepossible', title: 'Conf 30 Home Possible', grid: true, cap: true },
});
const HEADERS = [/^Rate$/, /^Base Pricing$/, /^21 Day$/, /^30 Day$/];
const MAX_LTV = 97;   // the grid's last column is "> 95% and <= Max"; 97% is the most the program allows
const MIN_FICO = 620; // the grid's last row is "Min to 639" and Min isn't printed
const CLOSE = { time: '5:00 PM', zone: 'America/Denver' }; // no closing time printed: design §7.3 default
const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const cellsOf = (pdf, what) => {
  try { return pdfPages(pdf).map((p) => joinCells(p.items)); } catch (e) { throw new ReadError(`${what} could not be opened: ${e.message}`); }
};

// Sections this recipe knows. A new heading means a new kind of adjustment, so reading stops until a person looks.
const SECTIONS = new Set(['Lock Period Adjustments', 'Loan Size Adjustment', 'FICO/LTV Adjustment', 'Secondary Financing Adjustments', 'Conforming Matrix Adjustment',
  'Units Adjustment', 'Impounds/Escrow Adjustment', 'Lender Fee In Adjustment', 'Credit Fee Cap Adjustment', 'HomeReady Housing Counseling Adjustment']);

/** One program's adjustments PDF: lock adds, loan size bands and (when printed) the purchase credit score grid. */
export function readProvidentAdjustments(pdf, code) {
  const want = READ_PROGRAMS[code], what = `${code} adjustments`;
  const pages = cellsOf(pdf, what);
  const rows = pages.flatMap((cells, i) => pageRows(cells, 2).map((r) => ({ ...r, page: i + 1 })));
  if (rows[0]?.text !== want.title) fail(`${what}: title is "${rows[0]?.text}", expected "${want.title}"`);
  const headingSize = rows.find((r) => r.text === 'Lock Period Adjustments')?.items[0].size ?? fail(`${what}: lock section not found`);
  const sections = rows.slice(1).filter((r) => Math.abs(r.items[0].size - headingSize) < 0.5).map((r) => r.text);
  const unknown = sections.find((s) => !SECTIONS.has(s));
  if (unknown) fail(`${what}: new section "${unknown}"`);
  if (sections.includes('FICO/LTV Adjustment') !== want.grid || sections.includes('Credit Fee Cap Adjustment') !== !!want.cap) fail(`${what}: sections changed`);
  const printed = rows.map((r) => /^This page was generated (\d{1,2}\/\d{1,2}\/\d{4}) /.exec(r.text)?.[1]).find(Boolean) ?? fail(`${what}: printed date not found`);

  const locks = {};
  for (const r of rows) {
    const m = /^(\d\d) day lock (?:\(purchase only\) )?add (\.\d+)$/.exec(r.text);
    if (m) locks[m[1]] = Number(m[2]);
  }
  if (Object.keys(locks).join() !== '21,30,45,60' || !rows.some((r) => r.text === '(all adds are to the quoted base pricing)')) fail(`${what}: lock adds changed`);

  const size = { bands: [], values: [] };
  for (const r of rows) {
    const m = /^(\$[\d,]+\.\d\d) (\$[\d,]+\.\d\d|Max) (-?\d\.\d{3}%)$/.exec(r.text);
    if (!m) continue;
    const from = dollarsOf(m[1]);
    size.bands.push([from === 0 ? 0 : cent(from + 0.01), m[2] === 'Max' ? Infinity : dollarsOf(m[2])]);
    size.values.push(points(m[3], `${what} loan size`));
  }
  if (size.bands.length < 2 || size.bands.at(-1)[1] !== Infinity) fail(`${what}: loan size table not read to "Max"`);

  let grid = null;
  if (want.grid) {
    const columns = (cells) => [...'CDEFGHIJK'].map((c, i) => {
      const head = only(cells, new RegExp(`^\\(${c}\\) LTV `), `${what} column ${c}`);
      const below = cells.filter((it) => it.y > head.y + 2 && it.y - head.y < 14 && it.x2 > head.x && it.x < head.x2);
      const text = [head, ...below].map((it) => it.str).join(' ');
      const m = i === 0 ? /LTV <= (30)%$/.exec(text) : /LTV > (\d+)% and <= (?:(\d+)%|Max)$/.exec(text);
      if (!m) fail(`${what}: column heading "${text}" not understood`);
      return { x2: head.x2, band: i === 0 ? [0, 30] : [cent(Number(m[1]) + 0.01), m[2] ? Number(m[2]) : MAX_LTV] };
    });
    const fico = [], values = [];
    let ltv = null;
    for (const r of rows) {
      const m = /^Purchase (?:(\d{3}) to (\d{3}|Max)|Min to (\d{3})) /.exec(r.text);
      if (!m) continue;
      // The table runs over two pages and repeats its headings on each; both must match.
      const cols = columns(pages[r.page - 1]);
      ltv ??= cols.map((c) => c.band);
      if (JSON.stringify(ltv) !== JSON.stringify(cols.map((c) => c.band))) fail(`${what}: column headings differ between pages`);
      const cells = r.items.slice(-cols.length);
      values.push(cols.map((c, i) => (cells[i] && Math.abs(cells[i].x2 - c.x2) < 8 ? points(cells[i].str, `${what} ${r.text}`) : fail(`${what}: a value is out of its column in "${r.text}"`))));
      fico.push(m[3] ? [MIN_FICO, Number(m[3])] : [Number(m[1]), m[2] === 'Max' ? 850 : Number(m[2])]);
    }
    if (!fico.length || fico[0][1] !== 850 || fico.at(-1)[0] !== MIN_FICO) fail(`${what}: purchase score rows not read from "Max" to "Min"`);
    fico.push([300, MIN_FICO - 1]);
    values.push(ltv.map(() => null));
    grid = { fico, ltv, values };
  }
  if (want.cap && !rows.some((r) => r.text === 'Conf 30 Home Possible AMI % less than or equal to 80% 0.000%')) fail(`${what}: credit fee cap changed`);
  return { printedDay: isoDay(printed), locks, size, grid };
}

/** The state PDF: posted time, lender fee and the printed base, 21-day and 30-day prices. */
export function readProvidentStatePdf(pdf, state) {
  const what = `${state} rate sheet PDF`, pages = cellsOf(pdf, what), all = pages.flat();
  const one = (test, name) => {
    const found = new Set(all.map((it) => test.exec(it.str)?.[1]).filter(Boolean));
    return found.size === 1 ? [...found][0] : fail(`${what}: ${name} found ${found.size} times, expected 1`);
  };
  one(new RegExp(`^(Wholesale - Provident Funding \\(${state}\\))$`), 'state title');
  const day = isoDay(one(/^Posted: (\S+)$/, 'posted date')), time = one(/^at (\d{1,2}:\d\d:\d\d [AP]M) PT$/, 'posted time');
  // Texas prints separate purchase and refinance totals; only purchases are priced.
  const lenderFee = dollarsOf(one(new RegExp(`Total Lender Fees for ${STATES[state]}: (?:Purchase: )?(\\$[\\d,]+\\.\\d\\d)(?: Refinance: \\$[\\d,]+\\.\\d\\d)?$`), 'total lender fee'));
  const tables = {};
  for (const code of Object.keys(READ_PROGRAMS)) {
    const label = new RegExp(`^${code}$`), page = pages.find((cells) => cells.some((it) => label.test(it.str))) ?? fail(`${what}: ${code} not found`);
    tables[code] = rateTable(page, only(page, label, `${what} ${code}`), HEADERS, { what: `${what} ${code}` });
  }
  return { postedAt: zonedTime({ day, time, zone: 'America/Los_Angeles' }), day, lenderFee, tables };
}

/**
 * Reads one state. `adjustments` is { A1010: pdfBytes, H2010: …, H1010: … }.
 * Throws ReadError when a file doesn't match the recipe or the CSV and the PDF disagree.
 */
export function readProvidentSheet({ state, csv, pdf, adjustments = {} }) {
  if (!Object.hasOwn(STATES, state)) fail(`unknown state ${state}`);
  const csvText = csv.toString('utf8');
  if (!csvText.includes(`PF Wholesale Ratesheet for ${state} `)) fail(`CSV is not the ${state} sheet`);
  const printed = readProvidentStatePdf(pdf, state);
  const year = Number(printed.day.slice(0, 4)), max = CONFORMING_BASELINE[year] ?? fail(`no conforming loan limit on file for ${year}`);
  const { rows } = parseProvidentCsv(csvText);
  const products = [], out = [], hashes = { csv: sha256(csv), pdf: sha256(pdf) };
  let adjustmentsDay = null;
  for (const [code, { variant, title }] of Object.entries(READ_PROGRAMS)) {
    if (!adjustments[code]) fail(`${code} adjustments PDF is missing`);
    hashes[code] = sha256(adjustments[code]);
    const { locks, size, grid, printedDay } = readProvidentAdjustments(adjustments[code], code);
    adjustmentsDay = adjustmentsDay && adjustmentsDay < printedDay ? adjustmentsDay : printedDay;
    const base = rows.filter((r) => r.code === code), table = printed.tables[code];
    const agree = base.length === table.length && base.every((r, i) => r.ratePct === table[i].ratePct && r.basePrice === table[i].prices[0] &&
      add(r.basePrice, locks[21]) === table[i].prices[1] && add(r.basePrice, locks[30]) === table[i].prices[2]);
    if (!agree) fail(`${code}: the CSV, the PDF and the lock adds don't agree`);
    products.push({
      productId: 'CONV30-FIXED', lenderProgramName: `${code} ${title}`, variant, termMonths: 360, amortization: 'fixed',
      loanAmount: { min: 0, max }, maxLtv: MAX_LTV, lenderFee: printed.lenderFee,
      ladder: base.flatMap((r) => Object.entries(locks).map(([days, plus]) => ({ ratePct: r.ratePct, lockDays: Number(days), price: add(r.basePrice, plus) }))),
    });
    const appliesTo = { productId: ['CONV30-FIXED'], variant: [variant] };
    out.push({ id: `${variant}-loan-size`, kind: 'grid', appliesTo, axes: [{ key: 'loanAmount', bands: size.bands.map(([a, b]) => [a, Math.min(b, max)]) }], values: size.values,
      source: { page: 1, table: `${title}: Loan Size Adjustment` } });
    if (grid) {
      out.push({ id: `${variant}-fico-ltv`, kind: 'grid', appliesTo, axes: [{ key: 'fico', bands: grid.fico }, { key: 'ltv', bands: grid.ltv }], values: grid.values,
        ...(variant === 'homepossible' ? { waivedWhen: ['homepossible'] } : {}), source: { page: 1, table: `${title}: FICO/LTV Adjustment, purchase` } });
    } else {
      // No score pricing printed for this program, so only the score floor applies.
      out.push({ id: `${variant}-score-floor`, kind: 'grid', appliesTo, axes: [{ key: 'fico', bands: [[300, MIN_FICO - 1], [MIN_FICO, 850]] }], values: [null, 0],
        source: { table: `Not printed: scores below ${MIN_FICO} are not priced` } });
    }
  }
  const expiresAt = zonedTime({ day: printed.day, ...CLOSE });
  if (Date.parse(expiresAt) <= Date.parse(printed.postedAt)) fail('posted after 5:00 PM Mountain Time: wait for the next sheet');
  return {
    schema: SHEET_SCHEMA, lenderId: 'provident', states: [state], rawSha256: canonicalSha256(hashes),
    intake: { channel: 'lender-site', sourceUrl: ENDPOINT, senderAuthenticated: null }, parser: { ...PROVIDENT_ADAPTER },
    effectiveAt: printed.postedAt, expiresAt, priceConvention: 'points', products, adjustments: out,
    lenderLimits: { maxLpcPct: UNKNOWN, maxLpcDollars: UNKNOWN, maxRebatePct: null },
    notes: [`Adjustments printed ${adjustmentsDay}.`, 'Assumes no second mortgage, full escrows, and the lender fee paid in cash.', `Scores below ${MIN_FICO} are not priced: the sheet prints "Min" without a number.`],
  };
}
