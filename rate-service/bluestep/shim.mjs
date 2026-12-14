// Plain-JavaScript stand-ins for the Node built-ins the pricing and sheet-reading code uses,
// so the same modules run on BlueStep (GraalVM, no Node). Checked against node:crypto and
// node:zlib by bluestep/parity.test.mjs.

// ---------- bytes ----------
const utf8 = (s) => {
  const out = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
    }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return Uint8Array.from(out);
};
const asBytes = (v) => (typeof v === 'string' ? utf8(v) : v instanceof Uint8Array ? v : Uint8Array.from(v));

/** Bytes to a latin1 string (one char per byte), as Buffer#toString('latin1'). */
export function latin1(bytes, start = 0, end = bytes.length) {
  let s = '';
  for (let i = start; i < end; i += 8192) {
    s += String.fromCharCode.apply(null, Array.prototype.slice.call(bytes, i, Math.min(end, i + 8192)));
  }
  return s;
}
/** A view of part of the bytes, as Buffer#subarray. */
export const sub = (bytes, start, end) => bytes.subarray(start, end);

// ---------- sha256 ----------
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256Hex(input) {
  const msg = asBytes(input);
  const bitLen = msg.length * 8;
  const total = ((msg.length + 9 + 63) >> 6) << 6;
  const data = new Uint8Array(total);
  data.set(msg);
  data[msg.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(total - 8, Math.floor(bitLen / 0x100000000));
  view.setUint32(total - 4, bitLen >>> 0);
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, '0')).join('');
}

/** Same call shape as node:crypto createHash('sha256').update(x).digest('hex'). */
export function createHash(alg) {
  if (alg !== 'sha256') throw new Error('Only sha256 is supported');
  const parts = [];
  const api = {
    update(x) { parts.push(asBytes(x)); return api; },
    digest(enc) {
      if (enc !== 'hex') throw new Error('Only hex digests are supported');
      const len = parts.reduce((n, p) => n + p.length, 0);
      const all = new Uint8Array(len);
      let o = 0;
      for (const p of parts) { all.set(p, o); o += p.length; }
      return sha256Hex(all);
    },
  };
  return api;
}

// ---------- inflate (zlib wrapper + raw deflate, RFC 1950/1951) ----------
const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

function huffman(lengths) {
  const counts = new Uint16Array(16);
  for (const l of lengths) counts[l]++;
  counts[0] = 0;
  const offs = new Uint16Array(16);
  for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + counts[i - 1];
  const symbols = new Uint16Array(lengths.length);
  for (let s = 0; s < lengths.length; s++) if (lengths[s]) symbols[offs[lengths[s]]++] = s;
  return { counts, symbols };
}

let FIXED_LIT = null, FIXED_DIST = null;
function fixedTables() {
  if (!FIXED_LIT) {
    const l = new Uint8Array(288);
    l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288);
    FIXED_LIT = huffman(l);
    FIXED_DIST = huffman(new Uint8Array(30).fill(5));
  }
  return [FIXED_LIT, FIXED_DIST];
}

/** Inflate zlib-wrapped deflate data, as node:zlib inflateSync. Returns a Uint8Array. */
export function inflateSync(input) {
  const src = asBytes(input);
  let pos = 0, bit = 0, bits = 0;
  const fail = (m) => { throw new Error('inflate: ' + m); };
  const need = (n) => {
    while (bits < n) {
      if (pos >= src.length) fail('unexpected end of data');
      bit |= src[pos++] << bits; bits += 8;
    }
  };
  const take = (n) => { if (!n) return 0; need(n); const v = bit & ((1 << n) - 1); bit >>>= n; bits -= n; return v; };
  const decode = (t) => {
    let code = 0, first = 0, index = 0;
    for (let len = 1; len < 16; len++) {
      code |= take(1);
      const count = t.counts[len];
      if (code - first < count) return t.symbols[index + code - first];
      index += count; first += count; first <<= 1; code <<= 1;
    }
    return fail('bad code');
  };
  // zlib header required, as node:zlib inflateSync: CM=8, window <= 32K, header check, no preset dictionary.
  if (src.length < 2 || (src[0] & 0x0f) !== 8 || (src[0] >> 4) > 7 || ((src[0] << 8) | src[1]) % 31 !== 0) fail('incorrect header check');
  if (src[1] & 0x20) fail('preset dictionary not supported');
  pos = 2;
  let out = new Uint8Array(Math.max(1024, src.length * 4)), n = 0;
  const grow = (extra) => {
    if (n + extra <= out.length) return;
    let size = out.length * 2;
    while (size < n + extra) size *= 2;
    const next = new Uint8Array(size); next.set(out.subarray(0, n)); out = next;
  };
  let last = 0;
  while (!last) {
    last = take(1);
    const type = take(2);
    if (type === 0) {
      bit = 0; bits = 0;
      if (pos + 4 > src.length) fail('bad stored block');
      const len = src[pos] | (src[pos + 1] << 8);
      pos += 4;
      if (pos + len > src.length) fail('stored block past end');
      grow(len); out.set(src.subarray(pos, pos + len), n); n += len; pos += len;
      continue;
    }
    let lit, dist;
    if (type === 1) [lit, dist] = fixedTables();
    else if (type === 2) {
      const hlit = take(5) + 257, hdist = take(5) + 1, hclen = take(4) + 4;
      const cl = new Uint8Array(19);
      for (let i = 0; i < hclen; i++) cl[CL_ORDER[i]] = take(3);
      const clt = huffman(cl);
      const lens = new Uint8Array(hlit + hdist);
      for (let i = 0; i < hlit + hdist;) {
        const sym = decode(clt);
        if (sym < 16) lens[i++] = sym;
        else {
          let rep, val = 0;
          if (sym === 16) { if (!i) fail('repeat with no previous'); val = lens[i - 1]; rep = 3 + take(2); }
          else if (sym === 17) rep = 3 + take(3);
          else rep = 11 + take(7);
          if (i + rep > hlit + hdist) fail('too many lengths');
          while (rep--) lens[i++] = val;
        }
      }
      lit = huffman(lens.subarray(0, hlit));
      dist = huffman(lens.subarray(hlit));
    } else fail('bad block type');
    for (;;) {
      const sym = decode(lit);
      if (sym < 256) { grow(1); out[n++] = sym; continue; }
      if (sym === 256) break;
      const li = sym - 257;
      if (li >= 29) fail('bad length');
      const len = LEN_BASE[li] + take(LEN_EXTRA[li]);
      const di = decode(dist);
      if (di >= 30) fail('bad distance');
      const d = DIST_BASE[di] + take(DIST_EXTRA[di]);
      if (d > n) fail('distance too far back');
      grow(len);
      for (let k = 0; k < len; k++, n++) out[n] = out[n - d];
    }
  }
  // Adler-32 trailer, as node:zlib checks it.
  pos += bits >= 8 ? -(bits >> 3) : 0; bit = 0; bits = 0;
  if (pos + 4 > src.length) fail('unexpected end of file');
  let a = 1, b2 = 0;
  for (let i = 0; i < n; i++) { a = (a + out[i]) % 65521; b2 = (b2 + a) % 65521; }
  const want = ((src[pos] << 24) | (src[pos + 1] << 16) | (src[pos + 2] << 8) | src[pos + 3]) >>> 0;
  if ((((b2 << 16) | a) >>> 0) !== want) fail('incorrect data check');
  return out.slice(0, n);
}

/** Bytes (or a string) to text, as Buffer#toString('utf8'). */
export function utf8Text(v) {
  if (typeof v === 'string') return v;
  let s = '', i = 0;
  const b = v;
  while (i < b.length) {
    const c = b[i++];
    let cp;
    if (c < 0x80) cp = c;
    else if (c >= 0xc0 && c < 0xe0 && i < b.length) cp = ((c & 31) << 6) | (b[i++] & 63);
    else if (c >= 0xe0 && c < 0xf0 && i + 1 < b.length) { cp = ((c & 15) << 12) | ((b[i] & 63) << 6) | (b[i + 1] & 63); i += 2; }
    else if (c >= 0xf0 && i + 2 < b.length) { cp = ((c & 7) << 18) | ((b[i] & 63) << 12) | ((b[i + 1] & 63) << 6) | (b[i + 2] & 63); i += 3; }
    else cp = 0xfffd;
    s += String.fromCodePoint(cp);
  }
  return s;
}
