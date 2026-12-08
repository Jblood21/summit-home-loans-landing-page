// Builds an indexable copy of the site in build/production/ for launch review. It does NOT deploy anything.
// - copies dist/ without the design-history pages (shared CSS stays)
// - removes noindex only from pages the route manifest puts in the production sitemap; the rest keep it
// - writes robots.txt, sitemap.xml (lastmod from the page's own date, else its last commit), _headers
//   and a draft _redirects
// - writes the security and crawler files from tools/security/site-policy.mjs: _headers (CSP with
//   frame-ancestors, HSTS, COOP/CORP, Permissions-Policy), robots.txt, ai.txt and /.well-known/security.txt
// Usage: node tools/build-production.mjs [outDir] [--hsts=launch|full|preload]
//   --hsts  launch (default, 1 day) for the first two weeks, then full (1 year). preload only with Alan's approval.
// Turnstile: the CSP allows challenges.cloudflare.com only when dist/lead-config.mjs has a TURNSTILE_SITE_KEY.
// No third-party script is added to any page by this build.
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { execFileSync } from 'child_process';
import { HISTORY, ORIGIN } from './seo/site-seo.mjs';
import { headersFile, robotsTxt, aiTxt, securityTxt, TURNSTILE_ORIGIN } from './security/site-policy.mjs';

const args = process.argv.slice(2);
const flag = (name) => (args.find((a) => a.startsWith('--' + name + '=')) || '').split('=')[1];
const src = path.resolve('dist');
const out = path.resolve(args.find((a) => !a.startsWith('--')) || 'build/production');
const hsts = flag('hsts') || 'launch';
let turnstile = false;
try { turnstile = !!(await import(pathToFileURL(path.join(src, 'lead-config.mjs')).href)).TURNSTILE_SITE_KEY; } catch { turnstile = false; }
const today = new Date().toISOString().slice(0, 10);

const manifest = fs.readFileSync('docs/handoff/route-manifest.csv', 'utf8').replace(/^﻿/, '').split(/\r?\n/).slice(1);
const listed = new Set(manifest.filter((l) => /,yes,/.test(l)).map((l) => l.split(',')[0]));

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, {
  recursive: true,
  // History pages are dropped, but their stylesheets stay: some live pages still load them.
  filter: (p) => {
    const rel = '/' + path.relative(src, p).split(path.sep).join('/');
    return !(path.basename(p) === 'index.html' && HISTORY.test(rel));
  },
});

const routes = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') {
      const rel = path.relative(out, path.dirname(p)).split(path.sep).join('/');
      const route = rel ? '/' + rel + '/' : '/';
      routes.push(route);
      if (!listed.has(route)) continue; // keeps noindex until the manifest says otherwise
      const h = fs.readFileSync(p, 'utf8');
      fs.writeFileSync(p, h.replace(/<meta name="robots" content="noindex[^"]*">/g, ''));
    }
  }
})(out);

const keep = routes.filter((r) => listed.has(r)).sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));
const lastmod = (r) => {
  const h = fs.readFileSync(path.join(out, r, 'index.html'), 'utf8');
  const own = (h.match(/"dateModified":"(\d{4}-\d{2}-\d{2})"/) || [])[1];
  if (own) return own;
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs', '--', path.join('dist', r, 'index.html')], { encoding: 'utf8' }).trim() || today;
  } catch { return today; }
};
fs.writeFileSync(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  keep.map((r) => `  <url><loc>${ORIGIN}${r}</loc><lastmod>${lastmod(r)}</lastmod></url>`).join('\n') + '\n</urlset>\n');

// ---- Security and crawler files (policy: tools/security/site-policy.mjs) ----
fs.writeFileSync(path.join(out, 'robots.txt'), robotsTxt());
fs.writeFileSync(path.join(out, 'ai.txt'), aiTxt());
fs.mkdirSync(path.join(out, '.well-known'), { recursive: true });
fs.writeFileSync(path.join(out, '.well-known', 'security.txt'), securityTxt());
// Static-host headers (Netlify / Cloudflare Pages format). Browsers enforce these and each page's meta CSP.
fs.writeFileSync(path.join(out, '_headers'), headersFile({ hsts, turnstile }));

// With a Turnstile site key set, pages with a form also need the widget's origin in their own meta CSP.
if (turnstile) {
  const allow = (csp, directive, source) => {
    const parts = csp.split(';').map((p) => p.trim()).filter(Boolean);
    const i = parts.findIndex((p) => p.split(' ')[0] === directive);
    if (i < 0) parts.push(directive + ' ' + source);
    else if (!parts[i].split(' ').includes(source)) parts[i] += ' ' + source;
    return parts.join('; ');
  };
  for (const r of routes) {
    const f = path.join(out, r, 'index.html');
    const h = fs.readFileSync(f, 'utf8');
    if (!/<form[\s>]/.test(h)) continue;
    fs.writeFileSync(f, h.replace(/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/, (m, a, csp, b) =>
      a + allow(allow(csp, 'script-src', TURNSTILE_ORIGIN), 'frame-src', TURNSTILE_ORIGIN) + b));
  }
}

// Draft redirects: old-site paths must be mapped from a crawl of the live site before launch.
fs.writeFileSync(path.join(out, '_redirects'), `# DRAFT. Build the full old-to-new 301 map from a crawl of the live site before launch.
/index.html  /  301
/about-us/   /about/  301
`);

// No redirect may point off-site (open redirect) or to a protocol-relative URL.
for (const line of fs.readFileSync(path.join(out, '_redirects'), 'utf8').split('\n')) {
  const target = line.trim().split(/\s+/)[1];
  if (line.trim() && !line.trim().startsWith('#') && !/^\/(?!\/)/.test(target || '')) throw new Error('Off-site redirect target: ' + line);
}

console.log(`build/production: ${routes.length} pages, ${keep.length} in sitemap; HSTS ${hsts}; Turnstile CSP ${turnstile ? 'ON' : 'off'}`);
