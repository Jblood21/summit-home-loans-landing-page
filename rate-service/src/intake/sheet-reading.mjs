// Shared pieces for the lender reading recipes: find a table by its printed label, then read its cells by position.
// Anything missing, doubled or unreadable throws ReadError. A recipe never fills a gap.
export class ReadError extends Error {}
export const fail = (message) => { throw new ReadError(message); };

export const center = (it) => (it.x + it.x2) / 2;
const overlaps = (it, col, slack) => center(it) >= col.x - slack && center(it) <= col.x2 + slack;

/** The only item matching `test`, or a failure that names what was looked for. */
export function only(items, test, what) {
  const hits = items.filter((it) => test.test(it.str));
  if (hits.length !== 1) fail(`${what}: found ${hits.length}, expected 1`);
  return hits[0];
}

/** "(0.321)" → -0.321, "0.987" → 0.987, "-0.625%" → -0.625, "N/A" → null. Anything else fails. */
export function points(text, what) {
  if (text === 'N/A') return null;
  const m = /^(?:\((\d{1,2}\.\d{3})\)|(-?)(\d{1,2}\.\d{3})%?)$/.exec(text);
  if (!m) fail(`${what}: "${text}" is not a price`);
  const v = m[1] !== undefined ? -Number(m[1]) : Number(m[3]) * (m[2] ? -1 : 1);
  return v + 0;
}

/**
 * Reads the rate table printed under `label`. `headers` are the column headings in order, starting with the rate column.
 * Returns [{ ratePct, prices: [...] }]. Rows stop at the first gap taller than `maxGap`.
 */
export function rateTable(items, label, headers, { maxGap = 16, what } = {}) {
  const heads = items.filter((it) => headers[0].test(it.str) && it.y > label.y && it.y - label.y < 30);
  let cols = null;
  for (const head of heads) {
    const right = items.filter((it) => Math.abs(it.y - head.y) < 2.5 && it.x > head.x).sort((a, b) => a.x - b.x).slice(0, headers.length - 1);
    const all = [head, ...right];
    if (all.length !== headers.length || !all.every((it, i) => headers[i].test(it.str))) continue;
    if (center(label) < head.x || center(label) > all.at(-1).x2) continue;
    if (cols) fail(`${what}: more than one table under its label`);
    cols = all;
  }
  if (!cols) fail(`${what}: column headings not found under its label`);
  const rows = [];
  let y = cols[0].y;
  for (const cell of items.filter((it) => it.y > cols[0].y + 2 && overlaps(it, cols[0], 4)).sort((a, b) => a.y - b.y)) {
    if (cell.y - y > maxGap || !/^\d{1,2}\.\d{3}%?$/.test(cell.str)) break;
    const prices = cols.slice(1).map((col, i) => {
      const hits = items.filter((it) => Math.abs(it.y - cell.y) < 3.2 && overlaps(it, col, 6));
      if (hits.length !== 1) fail(`${what}: ${cell.str} has ${hits.length} values in column ${i + 2}`);
      const v = points(hits[0].str, `${what} ${cell.str}`);
      return v === null ? fail(`${what}: ${cell.str} has no price`) : v;
    });
    rows.push({ ratePct: Number(cell.str.replace('%', '')), prices });
    y = cell.y;
  }
  if (rows.length < 6) fail(`${what}: only ${rows.length} rates read`);
  return rows;
}

/** UTC time for a wall-clock time ("8:00 AM", "1:13:44 PM") in a US time zone. */
export function zonedTime({ day, time, zone }) {
  const m = /^(\d{1,2}):(\d\d)(?::(\d\d))? ?([AP])M$/i.exec(time);
  if (!m) fail(`time "${time}" not understood`);
  const hour = Number(m[1]) % 12 + (m[4].toUpperCase() === 'P' ? 12 : 0);
  const wall = Date.parse(`${day}T${String(hour).padStart(2, '0')}:${m[2]}:${m[3] ?? '00'}Z`);
  if (!Number.isFinite(wall)) fail(`date "${day}" not understood`);
  const format = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const shown = (ms) => {
    const p = Object.fromEntries(format.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
  };
  let ms = wall + (wall - shown(wall));
  ms += wall - shown(ms);
  return new Date(ms).toISOString();
}

export const isoDay = (text) => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : fail(`date "${text}" not understood`);
};
export const dollarsOf = (text) => {
  const m = /^\$\s?(\d{1,3}(?:,\d{3})*|\d+)(\.\d\d)?$/.exec(String(text).trim());
  return m ? Number(m[1].replace(/,/g, '') + (m[2] ?? '')) : fail(`"${text}" is not a dollar amount`);
};
export const cent = (v) => Math.round(v * 100) / 100;
/** Adds points without float noise. */
export const add = (...v) => v.reduce((t, x) => t + Math.round(x * 1e6), 0) / 1e6 + 0;
