// Copies the tested pricing and sheet-reading modules into bluestep/lib (Node-runnable, for the parity
// tests) and bluestep/ts (the same code as BlueStep script files). Only the Node built-ins change:
// they come from shim.mjs. Run: node bluestep/port.mjs
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, '..', 'src');
const WEB = join(HERE, '..', '..', 'dist', 'mortgage-rates');
const WEB_MODULES = ['sample-engine.mjs', 'quote-report.mjs'];
const MODULES = [
  'quote.mjs', 'pricing.mjs', 'pricing-config.mjs', 'lender-sheet.mjs', 'fee-tables.mjs', 'reference-tables.mjs',
  'lender-facts.mjs', 'live-quote.mjs',
  'intake/sheet-reading.mjs', 'intake/pdf-layout.mjs', 'intake/pdf-text.mjs',
  'intake/amwest-reader.mjs', 'intake/provident-reader.mjs', 'intake/amwest.mjs', 'intake/provident.mjs',
];

function port(rel, text) {
  const shim = rel.includes('/') ? '../shim.mjs' : './shim.mjs';
  let t = text;
  // Node built-ins the BlueStep runtime lacks: hashing and inflate from the shim; files, paths and URLs dropped.
  t = t.replace(/^import \{[^}]*\} from 'node:crypto';$/m, (m) =>
    m.includes('createHash') ? `import { createHash } from '${shim}';` : '');
  t = t.replace(/^import \{ inflateSync \} from 'node:zlib';$/m, `import { inflateSync, latin1 } from '${shim}';`);
  t = t.replace(/^import [^;]* from 'node:(fs|fs\/promises|path|url|os)';$/gm, '');
  t = t.replace(/^const HERE = .*$/m, '');
  t = t.replace(/^export const DEFAULT_ROOT = .*$/m, "export const DEFAULT_ROOT = '';");
  t = t.replace(/^if \(process\.argv\[1\][\s\S]*$/m, '');
  t = t.replace(/^async function main\(argv\)[\s\S]*$/m, '');
  // Buffer-only calls: bytes are a Uint8Array on BlueStep.
  t = t.replace(/(\w+)\.toString\('latin1'\)/g, 'latin1($1)');
  t = t.replace(/inflateSync\(([^)]*)\)\)\.toString\('latin1'\)/g, 'latin1(inflateSync($1)))');
  t = t.replace(/filters\.reduce\(\(b\) => inflateSync\(b\), obj\.stream\)\.toString\('latin1'\)/,
    'latin1(filters.reduce((b) => inflateSync(b), obj.stream))');
  t = t.replace(/(\w+)\.subarray\(0, 5\)\.toString\('latin1'\)/g, 'latin1($1.subarray(0, 5))');
  t = t.replace(/(\w+)\.toString\('utf8'\)/g, 'utf8Text($1)');
  // Every shim helper a file now calls gets imported (once).
  const need = ['latin1', 'utf8Text'].filter((h) => t.includes(h + '(') && !new RegExp(`import \\{[^}]*\\b${h}\\b[^}]*\\} from`).test(t));
  if (need.length) t = `import { ${need.join(', ')} } from '${shim}';\n` + t;
  t = t.replace("from '../../dist/mortgage-rates/sample-engine.mjs'", "from './web/sample-engine.mjs'");
  t = t.replace(/structuredClone\(/g, 'cloneJson(');
  if (rel === 'live-quote.mjs') {
    t = t.replace(/^import \{ usableSheets \} from .*$/m, '');
    t = t.replace(/\/\*\* Full internal result[\s\S]*?\n}\n/, '');
  }
  if (t.includes('cloneJson(')) t = t.replace(/^(import [^\n]*\n)*/m, (m) => m + 'const cloneJson = (v) => JSON.parse(JSON.stringify(v));\n');
  return t;
}

// Shrink for upload: drop whole-line comments, comment blocks and indentation. The parity tests run on the shrunk lib/ copy.
function shrink(t) {
  const out = []; let inBlock = false;
  for (const line of t.split(/\r?\n/)) {
    const x = line.trim();
    if (inBlock) { if (x.includes('*/')) inBlock = false; continue; }
    if (x.startsWith('/*')) { if (!x.includes('*/')) inBlock = true; continue; }
    if (x === '' || x.startsWith('//')) continue;
    out.push(x);
  }
  return out.join('\n') + '\n';
}

const toTs = (t) => '// @ts-nocheck\n// Ported from summit-website/rate-service/src by bluestep/port.mjs. Do not edit here.\n' +
  t.replace(/from '(\.\.?\/[^']+)\.mjs'/g, "from '$1'");

for (const out of ['lib', 'ts']) rmSync(join(HERE, out), { recursive: true, force: true });
for (const rel of MODULES) {
  const ported = shrink(port(rel, readFileSync(join(SRC, rel), 'utf8')));
  for (const [out, body] of [['lib', ported], ['ts', toTs(ported)]]) {
    const file = join(HERE, out, out === 'ts' ? rel.replace(/\.mjs$/, '.ts') : rel);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, body);
  }
}
for (const name of WEB_MODULES) {
  const body = shrink(readFileSync(join(WEB, name), 'utf8'));
  for (const [out, b] of [['lib', body], ['ts', toTs(body)]]) {
    const file = join(HERE, out, 'web', out === 'ts' ? name.replace(/\.mjs$/, '.ts') : name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, b);
  }
}
const shim = readFileSync(join(HERE, 'shim.mjs'), 'utf8');
writeFileSync(join(HERE, 'lib', 'shim.mjs'), shim);
writeFileSync(join(HERE, 'ts', 'shim.ts'), toTs(shrink(shim)));
for (const f of ['snapshot-build', 'pickup-core']) writeFileSync(join(HERE, 'ts', f + '.ts'), toTs(shrink(readFileSync(join(HERE, f + '.mjs'), 'utf8')).replace(/from '\.\/lib\//g, "from './")));
const snap = shrink(readFileSync(join(HERE, 'snapshot.mjs'), 'utf8')).replace(/from '\.\/lib\//g, "from './").replace(/\.mjs'/g, "'");
writeFileSync(join(HERE, 'ts', 'snapshot.ts'), toTs(snap));
console.log('ported', MODULES.length, 'modules');

// Lead path: copy the site's lead handler with stand-ins for the web classes GraalJS lacks, then port to ts/lead/.
const SITE = join(HERE, '..', '..');
rmSync(join(HERE, 'lead', 'realtors'), { recursive: true, force: true });
mkdirSync(join(HERE, 'lead', 'realtors'), { recursive: true });
let handler = readFileSync(join(SITE, 'server', 'lead-handler.mjs'), 'utf8').replace(/from '\.\.\/dist\//g, "from './");
handler = "import { ShimResponse, ShimParams } from '../web-shim.mjs';\n" + handler
  .replace(/new Response\(/g, 'new ShimResponse(').replace(/new URLSearchParams\(/g, 'new ShimParams(').replace(/AbortSignal\.timeout\([^)]*\)/g, 'undefined')
  // BlueStep scripts run in order and the docs say nothing about delayed (async) code, so the copy runs in order:
  // every awaited call in the handler is a network call or a body read, which the stand-ins answer at once.
  .replace(/res\.json\(\)\.catch\(\(\) => \(\{\}\)\)/g, '(() => { try { return res.json(); } catch { return {}; } })()')
  .replace(/\basync (function|hit\(|\()/g, '$1').replace(/\bawait /g, '');
if (/\basync\b|\bawait\b|\.then\(/.test(handler)) throw new Error('lead-handler copy still has delayed code');
writeFileSync(join(HERE, 'lead', 'lead-handler.mjs'), handler);
for (const f of ['lead-forms.mjs', 'lead-consent.mjs', 'realtors/realtor-catalog.mjs']) writeFileSync(join(HERE, 'lead', f), readFileSync(join(SITE, 'dist', f), 'utf8'));
mkdirSync(join(HERE, 'ts', 'lead', 'realtors'), { recursive: true });
const tsOf = (src) => toTs(shrink(src).replace(/\.mjs'/g, "'"));
writeFileSync(join(HERE, 'ts', 'web-shim.ts'), tsOf(readFileSync(join(HERE, 'web-shim.mjs'), 'utf8')));
writeFileSync(join(HERE, 'ts', 'cors.ts'), tsOf(readFileSync(join(HERE, 'cors.mjs'), 'utf8')));
writeFileSync(join(HERE, 'ts', 'social-check.ts'), tsOf(readFileSync(join(HERE, 'social-check.mjs'), 'utf8')));
writeFileSync(join(HERE, 'ts', 'portal-core.ts'), tsOf(readFileSync(join(HERE, 'portal-core.mjs'), 'utf8')));
for (const f of ['lead-handler', 'lead-forms', 'lead-consent', 'lead-intake', 'realtors/realtor-catalog']) writeFileSync(join(HERE, 'ts', 'lead', f + '.ts'), tsOf(readFileSync(join(HERE, 'lead', f + '.mjs'), 'utf8')));
console.log('ported the lead path');

// The site's 33 lead tests, pointed at the in-order copy, with in-order stand-ins for fetch, Response and Request.
let leadTest = readFileSync(join(SITE, 'tools', 'tests', 'lead-handler.test.mjs'), 'utf8')
  .replace("'../../server/lead-handler.mjs'", "'../lead/lead-handler.mjs'").replace(/'\.\.\/\.\.\/dist\//g, "'../../../dist/")
  .replace('init.body instanceof URLSearchParams ? Object.fromEntries(init.body)', 'init.body?.pairs ? Object.fromEntries(init.body.pairs)')
  .replace('const fn = async (url, init = {}) =>', 'const fn = (url, init = {}) =>').replace('fetch: async () => { throw', 'fetch: () => { throw')
  .replace(/\bResponse\.json\(/g, 'ShimResponse.json(').replace(/new Response\(/g, 'new ShimResponse(').replace(/new Request\(/g, 'new ShimRequest(');
leadTest = "import { ShimResponse, ShimRequest } from '../web-shim.mjs';\n" + leadTest;
writeFileSync(join(HERE, 'test-port', 'lead-handler.test.mjs'), leadTest);
