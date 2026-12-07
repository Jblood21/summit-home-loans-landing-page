// Builds an indexable copy of the site in build/production/ for launch review. It does NOT deploy anything.
// - copies dist/ without the design-history pages (shared CSS stays)
// - removes noindex only from pages the route manifest puts in the production sitemap; the rest keep it
// - writes robots.txt, sitemap.xml (lastmod from the page's own date, else its last commit), _headers
//   and a draft _redirects
// Usage: node tools/build-production.mjs [outDir]
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { HISTORY, ORIGIN } from './seo/site-seo.mjs';

const src = path.resolve('dist');
const out = path.resolve(process.argv[2] || 'build/production');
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

fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);

// Static-host headers (Netlify / Cloudflare Pages format). The page-level CSP meta tags stay as a fallback.
fs.writeFileSync(path.join(out, '_headers'), `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  X-Frame-Options: DENY

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/images/*
  Cache-Control: public, max-age=2592000
/*.css
  Cache-Control: public, max-age=86400
/*.mjs
  Cache-Control: public, max-age=86400
/llms.txt
  Content-Type: text/plain; charset=utf-8
`);

// Draft redirects: old-site paths must be mapped from a crawl of the live site before launch.
fs.writeFileSync(path.join(out, '_redirects'), `# DRAFT. Build the full old-to-new 301 map from a crawl of the live site before launch.
/index.html  /  301
/about-us/   /about/  301
`);

console.log(`build/production: ${routes.length} pages, ${keep.length} in sitemap`);
