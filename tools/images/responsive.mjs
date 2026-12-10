// Dev-only: make responsive WebP sizes of photos with a local headless Chrome (no npm dependencies).
// Chrome decodes the source and encodes WebP through OffscreenCanvas.convertToBlob.
// Usage: node tools/images/responsive.mjs --widths 480,800,1200 [--quality 0.72] dist/images/a.jpg dist/images/b.webp
// Writes <name>-<width>.webp next to each source and never upscales: widths above the source width are skipped.
// Set CHROME=<path> if Chrome or Edge isn't in the usual place. Record every new image in docs/design/image-sources.md.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf('--' + name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const widths = opt('widths', '480,800,1200').split(',').map(Number);
const quality = Number(opt('quality', '0.72'));
const files = args;
if (!files.length) { console.error('No input files.'); process.exit(1); }

const candidates = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean);
const chromePath = candidates.find((p) => fs.existsSync(p));
if (!chromePath) { console.error('Chrome not found; set CHROME.'); process.exit(1); }
const port = 9400 + Math.floor(Math.random() * 400);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'summit-img-'));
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

try {
  for (const file of files) {
    const bytes = fs.readFileSync(file).toString('base64');
    const type = file.endsWith('.png') ? 'image/png' : file.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
    const out = await evaluate(`(async () => {
      const bin = Uint8Array.from(atob(${JSON.stringify(bytes)}), (c) => c.charCodeAt(0));
      const bmp = await createImageBitmap(new Blob([bin], {type: ${JSON.stringify(type)}}));
      const res = {width: bmp.width, height: bmp.height, outputs: []};
      for (const w of ${JSON.stringify(widths)}) {
        if (w > bmp.width) continue;
        const h = Math.round(bmp.height * w / bmp.width);
        const c = new OffscreenCanvas(w, h); const g = c.getContext('2d');
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, w, h);
        const blob = await c.convertToBlob({type: 'image/webp', quality: ${quality}});
        const buf = new Uint8Array(await blob.arrayBuffer()); let s = '';
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        res.outputs.push({w, h, data: btoa(s)});
      }
      return res;
    })()`);
    const base = file.replace(/\.(jpe?g|png|webp)$/i, '');
    const made = out.outputs.map(({w, data}) => { const f = `${base}-${w}.webp`; fs.writeFileSync(f, Buffer.from(data, 'base64')); return `${w}w ${Math.round(fs.statSync(f).size / 1024)}KB`; });
    console.log(`${file} (${out.width}x${out.height}, ${Math.round(fs.statSync(file).size / 1024)}KB): ${made.join(', ') || 'no sizes (source too small)'}`);
  }
} finally {
  ws.close(); chrome.kill();
  setTimeout(() => { try { fs.rmSync(profile, {recursive: true, force: true}); } catch {} }, 500);
}
