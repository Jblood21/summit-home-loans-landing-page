// Proves the BlueStep port (bluestep/lib) gives the same answers as the tested Node code (src).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash as nodeHash, randomBytes } from 'node:crypto';
import { deflateSync, inflateSync as nodeInflate } from 'node:zlib';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, inflateSync, latin1 } from './lib/shim.mjs';
import * as srcAmwest from '../src/intake/amwest-reader.mjs';
import * as libAmwest from './lib/intake/amwest-reader.mjs';
import * as srcProv from '../src/intake/provident-reader.mjs';
import * as libProv from './lib/intake/provident-reader.mjs';
import * as srcText from '../src/intake/pdf-text.mjs';
import * as libText from './lib/intake/pdf-text.mjs';
import * as srcCheck from '../src/intake/amwest.mjs';
import * as libCheck from './lib/intake/amwest.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SHEETS = join(HERE, '..', 'var', 'sheets');

test('sha256 matches node:crypto', () => {
  for (const n of [0, 1, 55, 56, 63, 64, 65, 1000, 100000]) {
    const b = randomBytes(n);
    assert.equal(createHash('sha256').update(b).digest('hex'), nodeHash('sha256').update(b).digest('hex'));
  }
  const s = 'Summit – “quotes” 🏔 ' + 'x'.repeat(300);
  assert.equal(createHash('sha256').update(s).digest('hex'), nodeHash('sha256').update(s).digest('hex'));
});

test('inflate matches node:zlib', () => {
  for (const n of [0, 10, 1000, 70000, 300000]) {
    const raw = Buffer.concat([randomBytes(n >> 2), Buffer.alloc(n - (n >> 2), 'summit rates ')]);
    for (const level of [0, 1, 6, 9]) {
      const z = deflateSync(raw, { level });
      assert.deepEqual(Buffer.from(inflateSync(z)), nodeInflate(z));
    }
  }
});

const files = (dir, re) => existsSync(dir) ? readdirSync(dir, { recursive: true }).filter((f) => re.test(f)).map((f) => join(dir, f)) : [];

test('AmWest reader and checks match on every saved sheet', () => {
  const pdfs = files(join(SHEETS, 'amwest'), /\.pdf$/);
  assert.ok(pdfs.length > 0, 'no saved AmWest sheets');
  for (const f of pdfs) {
    const pdf = readFileSync(f);
    assert.deepEqual(libAmwest.readAmwestSheet(new Uint8Array(pdf)), srcAmwest.readAmwestSheet(pdf), f);
    assert.equal(libText.pdfText(new Uint8Array(pdf)), srcText.pdfText(pdf), f);
    const text = srcText.pdfText(pdf);
    assert.deepEqual(libCheck.readSheetHeader(text), srcCheck.readSheetHeader(text), f);
  }
});

test('Provident reader matches on every saved state sheet', () => {
  const dir = join(SHEETS, 'provident');
  const csvs = files(dir, /_[A-Z]{2}_.*\.csv$/);
  assert.ok(csvs.length > 0, 'no saved Provident sheets');
  for (const csvFile of csvs) {
    const state = csvFile.match(/_([A-Z]{2})_/)[1];
    const pdfFile = csvFile.replace(/\.csv$/, '.pdf');
    if (!existsSync(pdfFile)) continue;
    const csv = readFileSync(csvFile), pdf = readFileSync(pdfFile);
    const args = (c, p) => ({ state, csv: c, pdf: p, adjustments: {} });
    let want, got, wantErr, gotErr;
    try { want = srcProv.readProvidentSheet(args(csv, pdf)); } catch (e) { wantErr = e.message; }
    try { got = libProv.readProvidentSheet(args(new Uint8Array(csv), new Uint8Array(pdf))); } catch (e) { gotErr = e.message; }
    assert.equal(gotErr, wantErr, csvFile);
    assert.deepEqual(got, want, csvFile);
  }
});
