// AmWest reading recipe: the saved "Consumer Paid" PDF → one summit.pricing.sheet/1 draft.
// Reads by page position: each table is found by its printed product code or heading, never by page number.
// Priced: FCF30 (standard), FCF30HR (HomeReady), FM30HP (Home Possible) and FHA30. Everything else on the sheet is left out,
// including Fast Track (FFT30), whose limits on jobs, borrowers and properties the quote form doesn't ask about.
import { createHash } from 'node:crypto';
import { SHEET_SCHEMA, UNKNOWN } from '../lender-sheet.mjs';
import { pdfPages } from './pdf-layout.mjs';
import { ReadError, center, cent, dollarsOf, fail, isoDay, only, points, rateTable, zonedTime } from './sheet-reading.mjs';

export const AMWEST_ADAPTER = Object.freeze({ kind: 'pdf', adapter: 'amwest-pdf', version: '1' });
const PACIFIC = 'America/Los_Angeles';
const HEADERS = [/^RATE$/, /^30 Days$/i, /^45 Days$/i];
const LTV_COLUMNS = ['≤30', '30.01-60', '60.01-70', '70.01-75', '75.01-80', '80.01-85', '85.01-90', '90.01-95', '>95'];
const LTV_BANDS = [[0, 30], [30.01, 60], [60.01, 70], [70.01, 75], [75.01, 80], [80.01, 85], [85.01, 90], [90.01, 95], [95.01, 97]];
const MIN_FICO = 620;
const NOT_PRICED = [300, MIN_FICO - 1];

function pageWith(pages, test, what) {
  const hits = pages.filter((p) => p.items.some((it) => test.test(it.str)));
  return hits.length === 1 ? hits[0].items : fail(`${what}: found on ${hits.length} pages, expected 1`);
}
const pageNumber = (pages, items) => pages.findIndex((p) => p.items === items) + 1;
const sameRow = (items, it, tolerance = 2.5) => items.filter((x) => x !== it && Math.abs(x.y - it.y) < tolerance).sort((a, b) => a.x - b.x);

/** Header every priced page must share: borrower-paid, the sheet's date and time, and the lock desk's closing time. */
function pageHeader(items) {
  const title = only(items, /^Wholesale Rate sheet - /, 'sheet title');
  if (title.str !== 'Wholesale Rate sheet - Consumer Paid') fail(`sheet is "${title.str}", not the borrower-paid (Consumer Paid) sheet`);
  const row = sameRow(items, title);
  const text = row.map((it) => it.str).join(' ');
  const m = /(\d{1,2}\/\d{1,2}\/\d{4})\s+(\d{1,2}:\d\d [AP]M) P[SD]T/.exec(text);
  if (!m) fail('effective date and time not found beside the title');
  const close = /^Lock Hours until (\d{1,2}:\d\d [AP]M) P[SD]T$/.exec(only(items, /^Lock Hours until/, 'lock hours').str);
  if (!close) fail('lock desk closing time not understood');
  return { day: isoDay(m[1]), time: m[2], close: close[1] };
}

function ladder(items, code) {
  const label = only(items, new RegExp(`^\\(\\s*${code}\\)\\s+30 YR$`), `${code} table`);
  return rateTable(items, label, HEADERS, { what: code }).flatMap(({ ratePct, prices }) => prices.map((price, i) => ({ ratePct, lockDays: [30, 45][i], price })));
}

const ficoBand = (text) => {
  const top = /^(?:≥|>=)\s?(\d{3})$/.exec(text);
  if (top) return [Number(top[1]), 850];
  const m = /^(\d{3})-(\d{3})$/.exec(text);
  return m ? [Number(m[1]), Number(m[2])] : null;
};

/** Printed score rows must run from 850 down to 620 without a gap. Below that nothing is priced. */
function withScoreFloor(bands, values, none, what) {
  if (!bands.length || bands[0][1] !== 850 || bands.at(-1)[0] !== MIN_FICO || bands.some((b, i) => i && b[1] !== bands[i - 1][0] - 1))
    fail(`${what}: score rows don't run from 850 down to ${MIN_FICO}`);
  return { bands: [...bands, NOT_PRICED], values: [...values, none] };
}

/** The "Purchase (Loan terms > 15 …)" credit score × loan-to-value grid on one page. */
function purchaseGrid(items) {
  const title = only(items, /^Purchase\s?\(Loan terms > 15 (?:years|YR)\)$/i, 'purchase grid');
  const corner = items.filter((it) => it.str === 'FICO/LTV' && it.y > title.y).sort((a, b) => a.y - b.y)[0] ?? fail('purchase grid headings not found');
  if (corner.y - title.y > 20) fail('purchase grid headings are not under their title');
  const cols = sameRow(items, corner).filter((it) => it.x > corner.x).slice(0, LTV_COLUMNS.length);
  if (cols.map((c) => c.str.replace(/\s/g, '')).join('|') !== LTV_COLUMNS.join('|')) fail(`purchase grid columns changed: ${cols.map((c) => c.str).join(' ')}`);
  const bands = [], values = [];
  let y = corner.y;
  for (const it of items.filter((x) => x.y > corner.y + 2 && Math.abs(center(x) - center(corner)) < 12).sort((a, b) => a.y - b.y)) {
    const band = ficoBand(it.str);
    if (!band || it.y - y > 16) break;
    const row = sameRow(items, it);
    bands.push(band);
    values.push(cols.map((c) => {
      const hits = row.filter((x) => Math.abs(center(x) - center(c)) < 12);
      return hits.length === 1 ? points(hits[0].str, `purchase grid ${it.str} ${c.str}`) : fail(`purchase grid ${it.str} ${c.str}: found ${hits.length} values`);
    }));
    y = it.y;
  }
  return withScoreFloor(bands, values, LTV_COLUMNS.map(() => null), 'purchase grid');
}

/** Value printed to the right of a row label. */
function rowValue(items, test, what) {
  const label = only(items, test, what);
  const value = sameRow(items, label).find((it) => it.x > label.x2 && /^\(?\d+\.\d{3}\)?$/.test(it.str));
  return value ? points(value.str, what) : fail(`${what}: no value`);
}

/** Loan amount add-ons are printed for $50,000–$149,999. Larger loans have no row, so no add-on. */
function loanAmounts(items, max) {
  return {
    bands: [[50000, 74999.99], [75000, 99999.99], [100000, 149999.99], [150000, max]],
    values: [rowValue(items, /^Loan Amt \$50,000\s?- \$74,999$/, 'loan amount $50,000–$74,999'), rowValue(items, /^Loan Amt \$75,000 to \$99,999$/, 'loan amount $75,000–$99,999'),
      rowValue(items, /^Loan Amt \$100,000 to \$149,999$/, 'loan amount $100,000–$149,999'), 0],
  };
}

/** 30-year state adjuster for one state, or null when no printed group lists it. */
function stateAdjuster(items, state, what) {
  const title = only(items, /^State Adjuster /, what);
  const listed = items.filter((it) => it.y > title.y && it.y - title.y < 50 && it.x > title.x - 25 && it.x < title.x2 + 90 && /^[A-Z]{2}(?:\s?,\s?[A-Z]{2})*$/.test(it.str));
  if (!listed.length) fail(`${what}: no states found under its title`);
  const mine = listed.filter((it) => it.str.split(/\s?,\s?/).includes(state));
  if (mine.length > 1) fail(`${what}: ${state} is listed twice`);
  if (!mine.length) return null;
  const value = sameRow(items, mine[0]).find((it) => it.x > mine[0].x2);
  return value ? points(value.str, what) : fail(`${what}: no value for ${state}`);
}

/** Percent printed just under a heading (the largest total credit the lender pays). */
function percentUnder(items, label, maxDrop, what) {
  const hit = items.filter((it) => it.y > label.y && it.y - label.y < maxDrop && Math.abs(center(it) - center(label)) < 12 && /^\d\.\d\d%$/.test(it.str)).sort((a, b) => a.y - b.y)[0];
  return hit ? Number(hit.str.slice(0, -1)) : fail(`${what}: not found`);
}

/** The cumulative caps that zero out score pricing must still print 0.000. */
function capIsZero(items, label, what) {
  const title = only(items, /^Cumulative LLPA Caps$/, what), name = only(items, label, what);
  const cap = items.filter((it) => /^\d\.\d{3}$/.test(it.str) && it.x > name.x2 && Math.abs(it.y - name.y) < 12 && it.y > title.y);
  if (name.y < title.y || cap.length !== 1 || cap[0].str !== '0.000') fail(`${what}: expected one cap of 0.000`);
}

function lenderFee(items, test, what) {
  const line = only(items, /^Lender Fees:/, what);
  const m = test.exec([line, ...sameRow(items, line)].map((it) => it.str).join(' ').replace(/\s+/g, ' '));
  return m ? dollarsOf(m[1]) : fail(`${what}: not understood`);
}

/** Reads the PDF bytes for one state. Throws ReadError when anything isn't where the recipe expects it. */
export function readAmwestSheet(pdf, { state = 'UT', sourceUrl } = {}) {
  let pages;
  try { pages = pdfPages(pdf); } catch (e) { throw new ReadError(`PDF could not be opened: ${e.message}`); }
  const conv = pageWith(pages, /^\(\s*FCF30\)\s+30 YR$/, 'Fannie Mae conforming page');
  const llpa = pageWith(pages, /^AGENCY LLPAs \(DU\/LP\) - FIXED & ARM/, 'agency adjustments page');
  const income = pageWith(pages, /^\(\s*FCF30HR\)\s+30 YR$/, 'HomeReady and Home Possible page');
  const gov = pageWith(pages, /^GOVERNMENT FIXED PROGRAMS$/, 'government page');
  const heads = [conv, llpa, income, gov].map(pageHeader);
  if (heads.some((h) => JSON.stringify(h) !== JSON.stringify(heads[0]))) fail('pages carry different dates or times');
  const [{ day, time, close }] = heads;

  const unit = only(conv, /^1 UNIT$/, 'one-unit loan limit');
  const max = dollarsOf(sameRow(conv, unit).find((it) => it.x > unit.x2)?.str);
  const min = dollarsOf(/(\$[\d,]+)$/.exec(only(conv, /^MINIMUM L\.A/, 'minimum loan amount').str)?.[1]);
  if (min !== 50000) fail(`minimum loan amount changed to $${min}`);
  const fixedCap = (items) => percentUnder(items, only(items, /^MAX PRICE ON FIXED PROG$/, 'maximum price'), 16, 'maximum price');
  const govCap = only(gov, /^MAX PRICE$/, 'government maximum price');
  const govFixed = only(gov.filter((it) => it.y > govCap.y && it.y - govCap.y < 24 && Math.abs(center(it) - center(govCap)) < 10), /^FIXED$/, 'government maximum price, fixed');

  const convFee = (items) => lenderFee(items, /CONVENTIONAL (\$[\d,]*\d)/, 'conventional lender fee');
  const product = (items, productId, code, variant, name, extra) => ({
    productId, lenderProgramName: `${code} ${name}`, variant, termMonths: 360, amortization: 'fixed', loanAmount: { min, max }, maxLtv: 97, ladder: ladder(items, code), ...extra,
  });
  const products = [
    product(conv, 'CONV30-FIXED', 'FCF30', 'standard', 'Fannie Mae conforming 30-year fixed', { maxRebatePct: fixedCap(conv), lenderFee: convFee(conv) }),
    product(income, 'CONV30-FIXED', 'FCF30HR', 'homeready', 'Fannie Mae HomeReady 30-year fixed', { maxRebatePct: fixedCap(income), lenderFee: convFee(income) }),
    product(income, 'CONV30-FIXED', 'FM30HP', 'homepossible', 'Freddie Mac Home Possible 30-year fixed', { maxRebatePct: fixedCap(income), lenderFee: convFee(income) }),
    product(gov, 'FHA30-FIXED', 'FHA30', 'fha', 'FHA 30-year fixed', { loanAmount: { min: 0, max }, maxLtv: 96.5,
      maxRebatePct: percentUnder(gov, govFixed, 14, 'government maximum price'), lenderFee: lenderFee(gov, /VA ?, ?FHA & USDA (\$[\d,]*\d)/, 'government lender fee') }),
  ];

  capIsZero(llpa, /^AMI & FTHB$/, 'first-time buyer waiver cap');
  capIsZero(income, /^HomeReady & HomePossible$/, 'HomeReady and Home Possible cap');
  const adjustments = [];
  const conventional = (items, id, variant, waivedWhen) => {
    const page = pageNumber(pages, items), grid = purchaseGrid(items), size = loanAmounts(items, max), st = stateAdjuster(items, state, 'state adjuster');
    const appliesTo = { productId: ['CONV30-FIXED'], variant };
    adjustments.push({ id: `${id}-fico-ltv`, kind: 'grid', appliesTo, axes: [{ key: 'fico', bands: grid.bands }, { key: 'ltv', bands: LTV_BANDS }], values: grid.values, waivedWhen, source: { page, table: 'Purchase (loan terms > 15 years)' } });
    adjustments.push({ id: `${id}-loan-amount`, kind: 'grid', appliesTo, axes: [{ key: 'loanAmount', bands: size.bands }], values: size.values, source: { page, table: 'Loan amount adjustments' } });
    if (st !== null) adjustments.push({ id: `${id}-state`, kind: 'flat', appliesTo, value: st, source: { page, table: 'State Adjuster (fixed), 30-year' } });
  };
  conventional(llpa, 'conv', ['standard'], ['ftb-ami-waiver']);
  conventional(income, 'income', ['homeready', 'homepossible'], ['homeready', 'homepossible']);

  const page = pageNumber(pages, gov), appliesTo = { productId: ['FHA30-FIXED'] };
  const scoreTitle = only(gov, /^FICO ADJUSTMENTS$/, 'government score adjustments');
  const bands = [], values = [];
  // Rows printed with an asterisk (below 620) carry conditions the sheet doesn't spell out, so they aren't priced.
  for (const it of gov.filter((x) => x.y > scoreTitle.y && x.y - scoreTitle.y < 110 && x.x > scoreTitle.x - 60 && x.x2 < scoreTitle.x2 && ficoBand(x.str)).sort((a, b) => a.y - b.y)) {
    const value = sameRow(gov, it).find((x) => x.x > it.x2);
    bands.push(ficoBand(it.str));
    values.push(value ? points(value.str, `government score ${it.str}`) : fail(`government score ${it.str}: no value`));
  }
  const score = withScoreFloor(bands, values, null, 'government score adjustments');
  adjustments.push({ id: 'fha-fico', kind: 'grid', appliesTo, axes: [{ key: 'fico', bands: score.bands }], values: score.values, source: { page, table: 'FICO adjustments, all government programs' } });
  adjustments.push({ id: 'fha-note-amount', kind: 'grid', appliesTo, axes: [{ key: 'noteAmount', bands: [[0, 99999.99], [100000, 149999.99], [150000, cent(max * 1.02)]] }],
    values: [rowValue(gov, /^Note Loan Amount\s?<=\s?\$99,999\b/, 'note amount to $99,999'), rowValue(gov, /^Note Loan Amount \$100k to \$149,999\b/, 'note amount $100,000–$149,999'), 0],
    source: { page, table: 'Government price adjustments' } });
  const govState = stateAdjuster(gov, state, 'government state adjuster');
  if (govState !== null) adjustments.push({ id: 'fha-state', kind: 'flat', appliesTo, value: govState, source: { page, table: 'State Adjuster for Govt (fixed), 30-year' } });

  return {
    schema: SHEET_SCHEMA, lenderId: 'amwest', states: [state], rawSha256: createHash('sha256').update(pdf).digest('hex'),
    intake: { channel: 'lender-site', sourceUrl, senderAuthenticated: null }, parser: { ...AMWEST_ADAPTER },
    effectiveAt: zonedTime({ day, time, zone: PACIFIC }), expiresAt: zonedTime({ day, time: close, zone: PACIFIC }),
    priceConvention: 'points', products, adjustments,
    lenderLimits: { maxLpcPct: UNKNOWN, maxLpcDollars: UNKNOWN, maxRebatePct: null },
    notes: ['Assumes no second mortgage, no temporary buydown, and more than one year of tax returns when self-employed.', `Scores below ${MIN_FICO} are not priced.`],
  };
}
