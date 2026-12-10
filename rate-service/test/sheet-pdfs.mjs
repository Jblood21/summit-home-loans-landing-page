// TEST FIXTURES ONLY. Builds small PDFs laid out like the lenders' sheets, filled with made-up prices.
// Nothing here is a real lender price. Real sheets stay in the git-ignored rate-service/var/.
import { deflateSync } from 'node:zlib';

// The test font has no widths, so the reader uses half an em per letter. Spaces are drawn narrower, as in real text.
const step = (c) => (c === ' ' ? 0.3 : 0.5);
const width = (str, size) => [...str].reduce((t, c) => t + step(c), 0) * size;
/** One text item; `center` places it by its middle. */
export const at = (x, y, str, size = 6) => ({ x, y, str, size });
export const mid = (cx, y, str, size = 6) => at(cx - width(str, size) / 2, y, str, size);

/** Pages of text items → PDF bytes. `letters` draws one letter per operator, the way Provident's files do. */
export function makePdf(pages, { w = 612, h = 1008, letters = false } = {}) {
  const objects = [];
  const add = (body) => objects.push(body) && objects.length;
  const stream = (text) => { const d = deflateSync(Buffer.from(text, 'latin1')); return Buffer.concat([Buffer.from(`<< /Length ${d.length} /Filter /FlateDecode >>\nstream\n`), d, Buffer.from('\nendstream')]); };
  const encode = (s) => s.replace(/≤/g, '\x01').replace(/≥/g, '\x02').replace(/[\\()]/g, '\\$&');
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add(''); // page list, filled in below
  const uni = add(stream('beginbfchar\n<01> <2264>\n<02> <2265>\nendbfchar'));
  const font = add(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /ToUnicode ${uni} 0 R >>`);
  const kids = pages.map((items) => {
    const show = ({ x, y, str, size }) => (letters ? [...str].map((c, i) => [x + width(str.slice(0, i), size), c]).filter(([, c]) => c !== ' ') : [[x, str]])
      .map(([px, s]) => `BT /F1 ${size} Tf 1 0 0 1 ${px.toFixed(3)} ${(h - y).toFixed(3)} Tm (${encode(s)}) Tj ET`).join('\n');
    const content = add(stream(items.map(show).join('\n')));
    return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`);
  });
  objects[1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] >>`;
  return Buffer.concat([Buffer.from('%PDF-1.4\n'), ...objects.flatMap((o, i) => [Buffer.from(`${i + 1} 0 obj\n`), Buffer.from(o), Buffer.from('\nendobj\n')]), Buffer.from('trailer << /Root 1 0 R >>\n%%EOF')]);
}

const paren = (v) => (v < 0 ? `(${(-v).toFixed(3)})` : v.toFixed(3));
const LTV = ['≤30', '30.01-60', '60.01-70', '70.01-75', '75.01-80', '80.01-85', '85.01-90', '90.01-95', '>95'];
const SCORES = ['≥800', '780-799', '760-779', '740-759', '720-739', '700-719', '680-699', '660-679', '640-659', '620-639'];

/** Made-up 30-day prices; the 45-day column is 0.125 more. 7.375% pays less than 7.250%, as real sheets sometimes do. */
export const AMWEST_TEST_PRICES = [[6.5, 0.9], [6.625, 0.4], [6.75, -0.1], [6.875, -0.6], [7, -1.1], [7.125, -1.6], [7.25, -2.1], [7.375, -1.9], [7.5, -2.5]];
/** Made-up grid: row number × 0.1 plus column number × 0.01, so every cell is different. */
export const amwestTestCell = (row, col) => Math.round((row * 0.1 + col * 0.01) * 1000) / 1000;

const head = ({ paid, day }) => [at(170, 78, `Wholesale Rate sheet - ${paid} Paid`), at(365, 78, 'Effective:'), at(400, 78, day), at(445, 78, '8:00 AM PST'), mid(306, 980, 'Lock Hours until 5:00 PM PST')];
const rates = (x, y, label, prices, shift = 0) => [mid(x + 50, y, label), mid(x + 10, y + 8, 'RATE'), mid(x + 50, y + 8, '30 Days'), mid(x + 90, y + 8, '45 days'),
  ...prices.flatMap(([rate, price], i) => [mid(x + 10, y + 16 + i * 7.3, rate.toFixed(3)), mid(x + 50, y + 16 + i * 7.3, paren(price + shift)), mid(x + 90, y + 16 + i * 7.3, paren(price + shift + 0.125))])];
const grid = (y, title) => [mid(170, y, title), mid(60, y + 10, 'FICO/LTV'), ...LTV.map((c, i) => mid(95 + i * 30, y + 10, c, 5)),
  ...SCORES.flatMap((s, r) => [mid(60, y + 20 + r * 9.8, s), ...LTV.map((_, c) => mid(95 + c * 30, y + 20 + r * 9.8, paren(amwestTestCell(r, c)), 5))])];
const other = (y) => [at(400, y, 'Loan Amt $50,000- $74,999'), at(560, y, '1.400'), at(400, y + 8, 'Loan Amt $75,000 to $99,999'), at(560, y + 8, '0.700'), at(400, y + 16, 'Loan Amt $100,000 to $149,999'), at(560, y + 16, '0.200')];
const states = (y, title, rows) => [at(400, y, title), at(520, y, '30/20Y'), ...rows.flatMap(([code, v], i) => [at(405, y + 9 + i * 8, `Group ${i + 1}`), at(450, y + 9 + i * 8, code), at(520, y + 9 + i * 8, paren(v))])];
const cap = (y, name, value) => [at(450, y, 'Cumulative LLPA Caps'), at(430, y + 12, name), at(560, y + 14, value)];

/** An AmWest-style sheet. `change(pages)` can edit the items before the PDF is built. */
export function amwestPdf({ paid = 'Consumer', day = '12/8/2026', change = () => {} } = {}) {
  const top = () => head({ paid, day });
  const pages = {
    cover: [at(50, 50, 'Test cover page')],
    conv: [...top(), ...rates(20, 440, '(FFT30) 30 YR', AMWEST_TEST_PRICES, -0.5), ...rates(20, 600, '(FCF30) 30 YR', AMWEST_TEST_PRICES), ...rates(135, 600, '(FCF20) 20 YR', AMWEST_TEST_PRICES, 1),
      mid(540, 300, 'MAX PRICE ON FIXED PROG'), mid(540, 309, '3.50%'), at(480, 650, 'MINIMUM L.A- $50,000'), at(480, 670, '1 UNIT'), at(560, 670, '$855,400'), at(480, 678, '2 UNIT'), at(560, 678, '$1,095,250'),
      at(100, 970, 'Lender Fees: CONVENTIONAL $1,111 Lock Extensions: 2 bps')],
    llpa: [...top(), mid(306, 170, 'AGENCY LLPAs (DU/LP) - FIXED & ARM (Incl. HomeOne, RefiNow)'), ...grid(185, 'Purchase(Loan terms > 15 years)'), ...grid(330, 'Rate&Term (Loan terms > 15 years)'),
      ...other(500), ...states(560, 'State Adjuster (FIXED Program)', [['TX', -0.1]]), ...cap(640, 'AMI & FTHB', '0.000')],
    income: [...top(), ...rates(20, 170, '(FCF30HR) 30 YR', AMWEST_TEST_PRICES, 0.2), ...rates(20, 320, '(FM30HP) 30 YR', AMWEST_TEST_PRICES, 0.3), ...grid(445, 'Purchase(Loan terms > 15 YR)'), ...other(600),
      ...states(660, 'State Adjuster (FIXED Program)', [['TX', -0.1]]), ...cap(740, 'HomeReady & HomePossible', '0.000'), mid(540, 200, 'MAX PRICE ON FIXED PROG'), mid(540, 209, '3.50%'),
      at(100, 970, 'Lender Fees: CONVENTIONAL $1,111 Lock Extensions: 2 bps')],
    gov: [...top(), mid(306, 150, 'GOVERNMENT FIXED PROGRAMS'), ...rates(20, 180, '(FHA30) 30 YR', AMWEST_TEST_PRICES, -0.4), mid(540, 600, 'MAX PRICE'), mid(540, 609, 'FIXED'), mid(540, 617, '5.50%'),
      at(50, 640, 'Note Loan Amount<=$99,999 (FHA/VA /USDA)'), at(220, 640, '0.900'), at(50, 648, 'Note Loan Amount $100k to $149,999 (FHA/VA/USDA)'), at(220, 648, '0.300'),
      at(280, 620, 'FICO ADJUSTMENTS'), ...[['>=760', -0.3], ['740-759', -0.2], ['720-739', -0.1], ['700-719', 0], ['680-699', 0.1], ['660-679', 0.2], ['640-659', 0.6], ['620-639', 1.1], ['*600-619', 1.3]]
        .flatMap(([s, v], i) => [at(265, 640 + i * 8, s), at(350, 640 + i * 8, paren(v))]),
      ...states(760, 'State Adjuster for Govt - FIXED', [['TX', -0.1], ['FL', -0.15]]), at(60, 970, 'Lender Fees: VA ,FHA & USDA $1,222, FHA STREAMLINES/VA-IRRRL $700')],
  };
  change(pages);
  return makePdf(Object.values(pages));
}

const percent = (v) => `${v.toFixed(3)}%`;
/** Made-up base prices by program. */
export const PROVIDENT_TEST_BASE = {
  A1010: [[6.375, 0.75], [6.5, 0.25], [6.625, -0.125], [6.75, -0.75], [6.875, -1.375], [7, -1.875], [7.125, -2.125]],
  H1010: [[6.375, 1.25], [6.5, 0.75], [6.625, 0.375], [6.75, -0.25], [6.875, -0.875], [7, -1.375], [7.125, -1.625]],
  H2010: [[6.375, 1.125], [6.5, 0.625], [6.625, 0.25], [6.75, -0.375], [6.875, -1], [7, -1.5], [7.125, -1.75]],
};
export const providentCsv = (state = 'UT', base = PROVIDENT_TEST_BASE) => Buffer.from([`"PF Wholesale Ratesheet for ${state} as of Monday, January 01 0001 12:00:00 AM"`,
  ...Object.entries(base).flatMap(([code, rows]) => rows.map(([r, p]) => `${code},Test,"${r.toFixed(3)} ","${p.toFixed(3)} "`))].join('\r\n'));

export function providentStatePdf({ state = 'UT', name = 'Utah', fee = '$999.00', time = '1:13:44 PM', base = PROVIDENT_TEST_BASE, lock30 = 0.2 } = {}) {
  const program = (code, x) => [mid(x + 75, 129, code, 8), ...['Rate', 'Base Pricing', '21 Day', '30 Day'].map((t, i) => mid(x + i * 45, 142, t, 7)),
    ...base[code].flatMap(([r, p], i) => [r, p, p + 0.1, p + lock30].map((v, c) => mid(x + c * 45, 156 + i * 12.4, percent(v), 7)))];
  const top = [at(510, 36, 'Posted: 12/08/2026', 7), at(195, 44, `Wholesale - Provident Funding (${state})`, 10), at(530, 44, `at ${time} PT`, 7), at(100, 85, `Conforming Products (base pricing)) Total Lender Fees for ${name}: ${fee}`, 9)];
  return makePdf([[...top, ...program('A1010', 70)], [...top, ...program('H1010', 70), ...program('H2010', 330)]], { h: 792, letters: true });
}

const TITLES = { A1010: 'Conf 30', H2010: 'Conf 30 HomeReady', H1010: 'Conf 30 Home Possible' };
/** Made-up purchase grid: row × 0.125 + column × 0.01. */
export const providentTestCell = (row, col) => Math.round((row * 0.125 + col * 0.01) * 1000) / 1000;
export function providentAdjustmentsPdf(code, { extraSection } = {}) {
  const section = (y, t) => at(31, y, t, 12);
  const first = [at(31, 43, TITLES[code], 17), section(79, 'Lock Period Adjustments'), at(41, 102, '21 day lock add .1', 9), at(41, 114, '30 day lock add .2', 9), at(41, 127, '45 day lock add .3', 9),
    at(41, 140, '60 day lock (purchase only) add .5', 9), at(41, 153, '(all adds are to the quoted base pricing)', 7), section(200, 'Loan Size Adjustment'),
    ...[['$0.00', '$100,000.00', -0.9], ['$100,000.00', '$200,000.00', -0.3], ['$200,000.00', 'Max', 0]].flatMap(([a, b, v], i) => [at(34, 280 + i * 18, a, 8), at(297, 280 + i * 18, b, 8), at(727, 280 + i * 18, percent(v), 8)]),
    at(30, 570, 'This page was generated 12/8/2026 11:06 AM. Adjustments are subject to change at any time.', 9)];
  const pages = [first];
  if (TITLES[code] !== 'Conf 30 HomeReady') {
    first.push(section(390, 'FICO/LTV Adjustment'));
    const right = (c) => 190 + c * 70, cell = (c, y, t) => at(right(c) - width(t, 8), y, t, 8);
    const heads = (y) => ['30', '60', '70', '75', '80', '85', '90', '95', 'Max'].flatMap((hi, c, all) => [cell(c, y, c ? `(${'CDEFGHIJK'[c]}) LTV > ${all[c - 1]}%` : '(C) LTV <='), cell(c, y + 9, c ? `and <= ${hi}${hi === 'Max' ? '' : '%'}` : '30%')]);
    const row = (r, y, t) => [at(34, y, 'Purchase', 8), at(80, y, t, 8), ...Array.from({ length: 9 }, (_, c) => cell(c, y, percent(providentTestCell(r, c))))];
    first.push(...heads(451), ...row(0, 480, '740 to Max'), ...row(1, 498, '680 to 739'));
    pages.push([...heads(35), ...row(2, 63, 'Min to 679')]);
  }
  if (code === 'H1010') pages.push([section(255, 'Credit Fee Cap Adjustment'), at(34, 361, 'Conf 30 Home Possible', 8), at(260, 361, 'AMI % less than or equal to 80%', 8), at(727, 361, '0.000%', 8)]);
  if (extraSection) pages.push([section(50, extraSection)]);
  return makePdf(pages, { w: 792, h: 612, letters: true });
}
export const providentAdjustments = () => Object.fromEntries(Object.keys(TITLES).map((c) => [c, providentAdjustmentsPdf(c)]));
