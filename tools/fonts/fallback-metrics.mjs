// Dev-only: measure metric overrides for a local fallback face (Arial) so a web font swap doesn't reflow text.
// Uses a local headless Chrome (no npm dependencies): loads the font file through FontFace and measures with canvas.
// Usage: node tools/fonts/fallback-metrics.mjs dist/fonts/source-sans-3.woff2 [--weight 400] [--local Arial]
// Prints size-adjust, ascent-override, descent-override and line-gap-override for an @font-face block.
// size-adjust matches the average width of an English sample; ascent/descent come from the font's own line box
// (the same metrics Chrome uses to lay out lines), divided by size-adjust.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf('--' + name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const weight = opt('weight', '400');
const local = opt('local', 'Arial');
const file = args[0];
if (!file) { console.error('No font file.'); process.exit(1); }

const candidates = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean);
const chromePath = candidates.find((p) => fs.existsSync(p));
if (!chromePath) { console.error('Chrome not found; set CHROME.'); process.exit(1); }
const port = 9400 + Math.floor(Math.random() * 400);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'summit-font-'));
const chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], {stdio: 'ignore'});

async function target() {
  for (let i = 0; i < 50; i++) {
    try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const t = list.find((x) => x.type === 'page'); if (t) return t; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Chrome did not start');
}
const t = await target();
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, {once: true}));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const evaluate = (expression) => new Promise((res, rej) => {
  const i = ++id; pending.set(i, (m) => m.result?.exceptionDetails ? rej(new Error(m.result.exceptionDetails.exception?.description || 'eval failed')) : res(m.result?.result?.value));
  ws.send(JSON.stringify({id: i, method: 'Runtime.evaluate', params: {expression, awaitPromise: true, returnByValue: true}}));
});

// An everyday English sample with digits, close to the site's body text.
const sample = 'Find out how much you can put toward a home, what you will need at closing, and when to lock. Call 801-555-0123 about a $450,000 loan at 6.25% for 30 years.';
try {
  const bytes = fs.readFileSync(file).toString('base64');
  const r = await evaluate(`(async () => {
    const bin = Uint8Array.from(atob(${JSON.stringify(bytes)}), (c) => c.charCodeAt(0));
    const face = new FontFace('MeasureMe', bin.buffer, {weight: '100 900'});
    await face.load(); document.fonts.add(face);
    const c = new OffscreenCanvas(10, 10).getContext('2d');
    c.font = ${JSON.stringify(weight)} + ' 1000px MeasureMe'; const m = c.measureText(${JSON.stringify(sample)});
    c.font = ${JSON.stringify(weight)} + ' 1000px "${local}"'; const a = c.measureText(${JSON.stringify(sample)});
    return {w: m.width, asc: m.fontBoundingBoxAscent, desc: m.fontBoundingBoxDescent, wLocal: a.width};
  })()`);
  const sizeAdjust = r.w / r.wLocal;
  const pct = (v) => (v * 100).toFixed(1) + '%';
  console.log(`/* ${path.basename(file)} at ${weight} over local("${local}"), measured ${new Date().toISOString().slice(0, 10)} with tools/fonts/fallback-metrics.mjs */`);
  console.log(`size-adjust:${pct(sizeAdjust)};`);
  console.log(`ascent-override:${pct(r.asc / 1000 / sizeAdjust)};`);
  console.log(`descent-override:${pct(r.desc / 1000 / sizeAdjust)};`);
  console.log('line-gap-override:0%;');
} finally {
  ws.close(); chrome.kill();
  setTimeout(() => { try { fs.rmSync(profile, {recursive: true, force: true}); } catch {} }, 500);
}
