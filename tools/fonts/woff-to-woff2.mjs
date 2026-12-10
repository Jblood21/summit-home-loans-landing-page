// Dev-only: convert a WOFF 1.0 font to WOFF 2.0 with Node's built-in Brotli. No dependencies.
// Tables are stored with the null transform (glyf/loca version 3, others version 0), which the WOFF2 spec
// allows; that keeps the converter small and lossless. No subsetting: every glyph and the wght axis stay.
// Usage: node tools/fonts/woff-to-woff2.mjs dist/fonts/oswald-preview.woff dist/fonts/oswald.woff2
import fs from 'node:fs';
import zlib from 'node:zlib';

const KNOWN = ['cmap','head','hhea','hmtx','maxp','name','OS/2','post','cvt ','fpgm','glyf','loca','prep','CFF ','VORG','EBDT','EBLC','gasp','hdmx','kern','LTSH','PCLT','VDMX','vhea','vmtx','BASE','GDEF','GPOS','GSUB','EBSC','JSTF','MATH','CBDT','CBLC','COLR','CPAL','SVG ','sbix','acnt','avar','bdat','bloc','bsln','cvar','fdsc','feat','fmtx','fvar','gvar','hsty','just','lcar','mort','morx','opbd','prop','trak','Zapf','Silf','Glat','Gloc','Feat','Sill'];

function base128(n) {
  const out = [];
  do { out.unshift(n & 0x7f); n >>>= 7; } while (n > 0);
  for (let i = 0; i < out.length - 1; i++) out[i] |= 0x80;
  return out;
}

export function woffToWoff2(woff) {
  if (woff.toString('latin1', 0, 4) !== 'wOFF') throw new Error('not a WOFF 1.0 file');
  const flavor = woff.readUInt32BE(4);
  const numTables = woff.readUInt16BE(12);
  const tables = [];
  for (let i = 0; i < numTables; i++) {
    const o = 44 + i * 20;
    const tag = woff.toString('latin1', o, o + 4);
    const off = woff.readUInt32BE(o + 4), comp = woff.readUInt32BE(o + 8), orig = woff.readUInt32BE(o + 12);
    const raw = woff.subarray(off, off + comp);
    const data = comp < orig ? zlib.inflateSync(raw) : Buffer.from(raw);
    if (data.length !== orig) throw new Error('bad table length for ' + tag);
    tables.push({tag, data});
  }
  tables.sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0));
  const dir = [];
  for (const t of tables) {
    const idx = KNOWN.indexOf(t.tag);
    const xform = t.tag === 'glyf' || t.tag === 'loca' ? 3 : 0; // null transform
    dir.push((xform << 6) | (idx < 0 ? 63 : idx));
    if (idx < 0) dir.push(...Buffer.from(t.tag, 'latin1'));
    dir.push(...base128(t.data.length));
  }
  const stream = Buffer.concat(tables.map((t) => t.data));
  const compressed = zlib.brotliCompressSync(stream, {params: {
    [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT,
    [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
    [zlib.constants.BROTLI_PARAM_SIZE_HINT]: stream.length,
  }});
  const sfntSize = 12 + 16 * tables.length + tables.reduce((s, t) => s + ((t.data.length + 3) & ~3), 0);
  const headerLen = 48;
  const unpadded = headerLen + dir.length + compressed.length;
  const total = (unpadded + 3) & ~3;
  const out = Buffer.alloc(total);
  out.write('wOF2', 0, 'latin1');
  out.writeUInt32BE(flavor, 4);
  out.writeUInt32BE(total, 8);
  out.writeUInt16BE(tables.length, 12);
  out.writeUInt32BE(sfntSize, 16);
  out.writeUInt32BE(compressed.length, 20);
  out.writeUInt16BE(woff.readUInt16BE(24), 24); // major version from the WOFF
  out.writeUInt16BE(woff.readUInt16BE(26), 26);
  Buffer.from(dir).copy(out, headerLen);
  compressed.copy(out, headerLen + dir.length);
  return out;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const [src, dst] = process.argv.slice(2);
  const out = woffToWoff2(fs.readFileSync(src));
  fs.writeFileSync(dst, out);
  console.log(`${src} ${fs.statSync(src).size} B -> ${dst} ${out.length} B`);
}
