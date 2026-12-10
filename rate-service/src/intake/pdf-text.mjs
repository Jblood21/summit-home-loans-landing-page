// Plain-text pull from a PDF's content streams (no dependencies). Good enough to read dates, headings and
// numbers from lender rate sheets whose fonts map to plain characters (AmWest). It does not place text by
// position: each text-showing operator (Tj / TJ) becomes one line, in drawing order.
// Linear scanner on purpose: regexes over large content streams can stall.
import { inflateSync } from 'node:zlib';

/** Decompressed content of every Flate stream in the file, joined. Streams that are not Flate are skipped. */
export function pdfStreams(buf) {
  const s = buf.toString('latin1');
  const out = [];
  let at = 0;
  for (;;) {
    const i = s.indexOf('stream', at);
    if (i < 0) break;
    if (s.startsWith('endstream', i - 3)) { at = i + 6; continue; }
    let start = i + 6;
    if (s[start] === '\r') start++;
    if (s[start] === '\n') start++;
    const end = s.indexOf('endstream', start);
    if (end < 0) break;
    try { out.push(inflateSync(buf.subarray(start, end)).toString('latin1')); } catch { /* not Flate or not content */ }
    at = end + 9;
  }
  return out;
}

const ESCAPES = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' };

/** Text lines from one content stream: the strings of each Tj / TJ operator, concatenated. */
export function contentLines(content) {
  const lines = [];
  let parts = [];
  let i = 0;
  const n = content.length;
  while (i < n) {
    const c = content[i];
    if (c === '(') {
      let depth = 1, str = '';
      i++;
      while (i < n && depth > 0) {
        const d = content[i];
        if (d === '\\') {
          const e = content[i + 1];
          if (e in ESCAPES) { str += ESCAPES[e]; i += 2; continue; }
          if (e >= '0' && e <= '7') {
            let oct = '';
            let j = i + 1;
            while (j < n && oct.length < 3 && content[j] >= '0' && content[j] <= '7') oct += content[j++];
            str += String.fromCharCode(parseInt(oct, 8));
            i = j;
            continue;
          }
          i += 2;
          continue;
        }
        if (d === '(') depth++;
        else if (d === ')' && --depth === 0) { i++; break; }
        str += d;
        i++;
      }
      parts.push(str);
      continue;
    }
    if (c === 'T' && (content[i + 1] === 'j' || content[i + 1] === 'J')) {
      if (parts.length) lines.push(parts.join(''));
      parts = [];
      i += 2;
      continue;
    }
    if (c === "'" || c === '"') { // also show text
      if (parts.length) lines.push(parts.join(''));
      parts = [];
    }
    i++;
  }
  return lines;
}

/** All text lines in the PDF, in drawing order. */
export function pdfText(buf) {
  return pdfStreams(buf).flatMap(contentLines).join('\n');
}
