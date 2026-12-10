// Reads the newest lender files already saved on disk into drafts. Never downloads anything and never publishes.
//
//   node src/intake/load-drafts.mjs     read the saved Provident and AmWest sheets into var/lender-sheets.json
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { saveDraft, suspendLender, updateStore } from '../sheet-store.mjs';
import { readAmwestSheet } from './amwest-reader.mjs';
import { READ_PROGRAMS, readProvidentSheet } from './provident-reader.mjs';
import { STATES } from './provident.mjs';
import { ReadError, fail } from './sheet-reading.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const VAR = join(HERE, '..', '..', 'var');
export const DEFAULT_STORE = join(VAR, 'lender-sheets.json');
const DATED = /^\d{4}-\d\d-\d\d$/;
const sha256 = (b) => createHash('sha256').update(b).digest('hex');

const newestFolder = (root) => {
  const day = existsSync(root) ? readdirSync(root).filter((n) => DATED.test(n)).sort().at(-1) : null;
  return day ? join(root, day) : fail('no saved sheet');
};
function manifestIn(dir) {
  const names = readdirSync(dir).filter((n) => n.endsWith('_manifest.json'));
  return names.length === 1 ? JSON.parse(readFileSync(join(dir, names[0]), 'utf8')) : fail(`${names.length} manifests in the newest folder, expected 1`);
}
/** A saved file, only if it is still exactly what the pickup recorded. */
function verified(dir, name, expected) {
  if (typeof name !== 'string' || /[\\/]/.test(name) || !existsSync(join(dir, name))) fail(`${name} is missing`);
  const bytes = readFileSync(join(dir, name));
  return sha256(bytes) === expected ? bytes : fail(`${name} changed after it was saved`);
}

const readers = {
  provident(dataDir) {
    const root = join(dataDir, 'provident'), dir = newestFolder(root), manifest = manifestIn(dir);
    const adjDir = newestFolder(join(root, 'adjustments')), names = readdirSync(adjDir), adjustments = {};
    for (const code of Object.keys(READ_PROGRAMS)) {
      const name = names.filter((n) => n.includes(`_${code}_`) && n.endsWith('.pdf'));
      if (name.length === 1) adjustments[code] = readFileSync(join(adjDir, name[0]));
    }
    return Object.keys(STATES).map((state) => [state, () => {
      const file = (ext) => {
        const entry = manifest.files?.find((x) => x.state === state && x.name.endsWith(`.${ext}`)) ?? fail(`${state} ${ext} is not in the manifest`);
        return verified(dir, entry.name, entry.sha256);
      };
      return readProvidentSheet({ state, csv: file('csv'), pdf: file('pdf'), adjustments });
    }]);
  },
  amwest(dataDir) {
    const dir = newestFolder(join(dataDir, 'amwest')), manifest = manifestIn(dir);
    return [['UT', () => readAmwestSheet(verified(dir, manifest.file, manifest.sha256), { state: 'UT', sourceUrl: manifest.url })]];
  },
};
export const READABLE_LENDERS = Object.freeze(Object.keys(readers));

/**
 * Reads the saved files and stores drafts. Returns { [lenderId]: [{ state, status: 'saved' | 'unchanged' | 'failed', error? }] }.
 * With `suspendOnFailure`, a lender whose newest sheet can't be read stops quoting until a person resumes it.
 */
export function loadSavedSheets({ dataDir = join(VAR, 'sheets'), storeFile = DEFAULT_STORE, lenders = READABLE_LENDERS, now = new Date(), suspendOnFailure = false, actor = 'operator' } = {}) {
  const result = {};
  for (const lenderId of lenders) {
    const sheets = [], rows = result[lenderId] = [];
    const attempt = (state, read) => {
      try { return read(); } catch (e) {
        // Only a reading failure is worth showing as is; anything else stays generic (no paths).
        rows.push({ state, status: 'failed', error: e instanceof ReadError ? e.message : 'The saved sheet could not be read.' });
        return null;
      }
    };
    for (const [state, read] of attempt('all', () => readers[lenderId](dataDir)) ?? []) {
      const sheet = attempt(state, read);
      if (sheet) sheets.push([state, sheet]);
    }
    updateStore(storeFile, (store) => {
      let next = store;
      for (const [state, sheet] of sheets) {
        try {
          const r = saveDraft(next, sheet, { now, actor });
          if (r.saved) next = r.state;
          rows.push({ state, status: r.saved ? 'saved' : 'unchanged' });
        } catch (e) { rows.push({ state, status: 'failed', error: [e.message, ...(e.details ?? []).slice(0, 3)].join(' ') }); }
      }
      const failed = rows.find((r) => r.status === 'failed');
      if (suspendOnFailure && failed) next = suspendLender(next, lenderId, { reason: `New sheet could not be read (${failed.state}): ${failed.error}`, now, actor });
      return next;
    });
  }
  return result;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const [lender, rows] of Object.entries(loadSavedSheets({ storeFile: process.env.SUMMIT_SHEET_STORE || DEFAULT_STORE }))) {
    for (const r of rows) console.log(`${lender} ${r.state}: ${r.status}${r.error ? ` — ${r.error}` : ''}`);
  }
}
