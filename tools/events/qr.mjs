// Small QR code encoder (ISO/IEC 18004), byte mode, versions 1–10, no dependencies.
// Used at build time only (tools/events/build-events.mjs); nothing here ships to visitors.
// Checked by tools/tests/realtor-events.test.mjs against published vectors (Reed–Solomon,
// format and version bits) and by decoding the generated matrix back to the URL.

// [ecCodewordsPerBlock, group1Blocks, group1DataCodewords, group2Blocks, group2DataCodewords]
// Per version (index 1–10) and level. Totals cross-checked against module counts in blockLayout().
const BLOCKS = {
  L: [null, [7, 1, 19, 0, 0], [10, 1, 34, 0, 0], [15, 1, 55, 0, 0], [20, 1, 80, 0, 0], [26, 1, 108, 0, 0], [18, 2, 68, 0, 0], [20, 2, 78, 0, 0], [24, 2, 97, 0, 0], [30, 2, 116, 0, 0], [18, 2, 68, 2, 69]],
  M: [null, [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]],
  Q: [null, [13, 1, 13, 0, 0], [22, 1, 22, 0, 0], [18, 2, 17, 0, 0], [26, 2, 24, 0, 0], [18, 2, 15, 2, 16], [24, 4, 19, 0, 0], [18, 2, 14, 4, 15], [22, 4, 18, 2, 19], [20, 4, 16, 4, 17], [24, 6, 19, 2, 20]],
  H: [null, [17, 1, 9, 0, 0], [28, 1, 16, 0, 0], [22, 2, 13, 0, 0], [16, 4, 9, 0, 0], [22, 2, 11, 2, 12], [28, 4, 15, 0, 0], [26, 4, 13, 1, 14], [26, 4, 14, 2, 15], [24, 4, 12, 4, 13], [28, 6, 15, 2, 16]],
};
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const FORMAT_LEVEL = {L: 1, M: 0, Q: 3, H: 2};
export const MAX_VERSION = 10;

// ---------- GF(256), polynomial 0x11D ----------
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x; LOG[x] = i;
  x <<= 1; if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
export const gfMul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
export const gfExp = i => EXP[i % 255];

function generator(n) {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) {
      next[j] ^= g[j];
      next[j + 1] ^= gfMul(g[j], EXP[i]);
    }
    g = next;
  }
  return g; // highest degree first, g[0] = 1
}

/** Reed–Solomon error correction codewords for one block. */
export function reedSolomon(data, n) {
  const g = generator(n);
  const rem = new Array(n).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem.shift();
    rem.push(0);
    for (let i = 0; i < n; i++) rem[i] ^= gfMul(g[i + 1], factor);
  }
  return rem;
}

export const sizeOf = version => 17 + 4 * version;

export function blockLayout(version, level) {
  const [ec, b1, d1, b2, d2] = BLOCKS[level][version];
  const blocks = [];
  for (let i = 0; i < b1; i++) blocks.push(d1);
  for (let i = 0; i < b2; i++) blocks.push(d2);
  return {ec, blocks, dataCodewords: b1 * d1 + b2 * d2, totalCodewords: (b1 + b2) * ec + b1 * d1 + b2 * d2};
}

/** Raw (non-function) module count, used to check the block table. */
export function rawModules(version) {
  let n = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const a = Math.floor(version / 7) + 2;
    n -= (25 * a - 10) * a - 55;
    if (version >= 7) n -= 36;
  }
  return n;
}

// ---------- data encoding ----------
export function encodeData(bytes, version, level) {
  const {dataCodewords} = blockLayout(version, level);
  const bits = [];
  const put = (value, len) => { for (let i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  put(0b0100, 4);
  put(bytes.length, version < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  const capacity = dataCodewords * 8;
  if (bits.length > capacity) return null;
  put(0, Math.min(4, capacity - bits.length));
  while (bits.length % 8) bits.push(0);
  const out = [];
  for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let pad = 0xec; out.length < dataCodewords; pad ^= 0xec ^ 0x11) out.push(pad);
  return out;
}

export function interleave(data, version, level) {
  const {ec, blocks} = blockLayout(version, level);
  const dataBlocks = [];
  let at = 0;
  for (const len of blocks) { dataBlocks.push(data.slice(at, at + len)); at += len; }
  const ecBlocks = dataBlocks.map(b => reedSolomon(b, ec));
  const out = [];
  const longest = Math.max(...blocks);
  for (let i = 0; i < longest; i++) for (const b of dataBlocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < ec; i++) for (const b of ecBlocks) out.push(b[i]);
  return out;
}

// ---------- matrix ----------
export function formatBits(level, mask) {
  const data = (FORMAT_LEVEL[level] << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

export function versionBits(version) {
  let rem = version;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  return (version << 12) | rem;
}

export const MASKS = [
  (r, c) => (r + c) % 2 === 0,
  r => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

/** Which modules are function patterns (finders, timing, alignment, format, version, dark module). */
export function functionMap(version) {
  const size = sizeOf(version);
  const fn = Array.from({length: size}, () => new Array(size).fill(false));
  const mark = (r, c) => { if (r >= 0 && r < size && c >= 0 && c < size) fn[r][c] = true; };
  for (const [r0, c0] of [[0, 0], [0, size - 7], [size - 7, 0]])
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) mark(r0 + r, c0 + c);
  for (let i = 0; i < size; i++) { mark(6, i); mark(i, 6); }
  const pos = ALIGN[version];
  for (const r of pos) for (const c of pos) {
    if ((r === 6 && c === 6) || (r === 6 && c === pos.at(-1)) || (r === pos.at(-1) && c === 6)) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) mark(r + dr, c + dc);
  }
  for (let i = 0; i < 9; i++) { mark(8, i); mark(i, 8); }
  for (let i = 0; i < 8; i++) { mark(8, size - 1 - i); mark(size - 1 - i, 8); }
  if (version >= 7) for (let i = 0; i < 18; i++) { mark(size - 11 + (i % 3), Math.floor(i / 3)); mark(Math.floor(i / 3), size - 11 + (i % 3)); }
  return fn;
}

function drawFunctionPatterns(m, version) {
  const size = sizeOf(version);
  const set = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) m[r][c] = v; };
  for (const [r0, c0] of [[0, 0], [0, size - 7], [size - 7, 0]])
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const d = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      set(r0 + r, c0 + c, d !== 2 && d !== 4);
    }
  for (let i = 8; i < size - 8; i++) { m[6][i] = i % 2 === 0; m[i][6] = i % 2 === 0; }
  const pos = ALIGN[version];
  for (const r of pos) for (const c of pos) {
    if ((r === 6 && c === 6) || (r === 6 && c === pos.at(-1)) || (r === pos.at(-1) && c === 6)) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) m[r + dr][c + dc] = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
  }
  if (version >= 7) {
    const bits = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const v = ((bits >>> i) & 1) === 1;
      m[Math.floor(i / 3)][size - 11 + (i % 3)] = v;
      m[size - 11 + (i % 3)][Math.floor(i / 3)] = v;
    }
  }
}

export function drawFormat(m, level, mask) {
  const size = m.length;
  const bits = formatBits(level, mask);
  const bit = i => ((bits >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) m[i][8] = bit(i);
  m[7][8] = bit(6);
  m[8][8] = bit(7);
  m[8][7] = bit(8);
  for (let i = 9; i < 15; i++) m[8][14 - i] = bit(i);
  for (let i = 0; i < 8; i++) m[8][size - 1 - i] = bit(i);
  for (let i = 8; i < 15; i++) m[size - 15 + i][8] = bit(i);
  m[size - 8][8] = true; // dark module
}

/** Data module positions in placement order (two-column zigzag from the bottom right). */
export function dataPositions(version) {
  const size = sizeOf(version);
  const fn = functionMap(version);
  const out = [];
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - vert : vert;
        if (!fn[r][c]) out.push([r, c]);
      }
    }
  }
  return out;
}

function penalty(m) {
  const size = m.length;
  let score = 0;
  const runs = line => {
    let s = 0, len = 1;
    for (let i = 1; i <= line.length; i++) {
      if (i < line.length && line[i] === line[i - 1]) len++;
      else { if (len >= 5) s += 3 + (len - 5); len = 1; }
    }
    return s;
  };
  const finder = line => {
    let s = 0;
    const str = line.map(v => (v ? '1' : '0')).join('');
    for (let i = str.indexOf('1011101'); i !== -1; i = str.indexOf('1011101', i + 1)) {
      const before = str.slice(Math.max(0, i - 4), i);
      const after = str.slice(i + 7, i + 11);
      if ((i < 4 || before === '0000') || (i + 11 > str.length || after === '0000')) s += 40;
    }
    return s;
  };
  let dark = 0;
  for (let i = 0; i < size; i++) {
    const row = m[i], col = m.map(r => r[i]);
    score += runs(row) + runs(col) + finder(row) + finder(col);
    for (const v of row) if (v) dark++;
  }
  for (let r = 0; r < size - 1; r++) for (let c = 0; c < size - 1; c++) {
    const v = m[r][c];
    if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
  }
  score += 10 * Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5);
  return score;
}

/**
 * Encode text as a QR matrix (array of rows, true = dark).
 * Picks the smallest version that fits and the mask with the lowest penalty, unless given.
 */
export function encodeQr(text, {level = 'M', version: forceVersion, mask: forceMask} = {}) {
  const bytes = [...new TextEncoder().encode(text)];
  let version = forceVersion, data = null;
  for (let v = forceVersion || 1; v <= (forceVersion || MAX_VERSION); v++) {
    data = encodeData(bytes, v, level);
    if (data) { version = v; break; }
  }
  if (!data) throw new Error(`Text is too long for a version ${MAX_VERSION} QR code at level ${level} (${bytes.length} bytes)`);
  const codewords = interleave(data, version, level);
  const size = sizeOf(version);
  const base = Array.from({length: size}, () => new Array(size).fill(false));
  drawFunctionPatterns(base, version);
  const positions = dataPositions(version);
  positions.forEach(([r, c], i) => {
    if (i < codewords.length * 8) base[r][c] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
  });
  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    if (forceMask != null && mask !== forceMask) continue;
    const m = base.map(row => row.slice());
    for (const [r, c] of positions) if (MASKS[mask](r, c)) m[r][c] = !m[r][c];
    drawFormat(m, level, mask);
    const score = penalty(m);
    if (!best || score < best.score) best = {modules: m, score, mask};
  }
  return {version, level, mask: best.mask, size, modules: best.modules};
}

/** SVG with a 4-module quiet zone. One path, crisp edges, black on white. */
export function qrSvg(qr, {title = '', moduleSize = 8} = {}) {
  const q = 4, n = qr.size + 2 * q, px = n * moduleSize;
  let d = '';
  qr.modules.forEach((row, r) => {
    let c = 0;
    while (c < row.length) {
      if (!row[c]) { c++; continue; }
      let end = c;
      while (end < row.length && row[end]) end++;
      d += `M${c + q} ${r + q}h${end - c}v1h-${end - c}z`;
      c = end;
    }
  });
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img"${title ? ` aria-label="${esc(title)}"` : ''}>` +
    (title ? `<title>${esc(title)}</title>` : '') +
    `<rect width="${n}" height="${n}" fill="#fff"/><path fill="#000" d="${d}"/></svg>\n`;
}
