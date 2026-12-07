// Builds an indexable copy of the site in build/production/ for launch review. It does NOT deploy anything.
// - copies dist/ without the design-history pages (their shared CSS stays)
// - removes the noindex robots meta from every page
// - writes robots.txt, sitemap.xml (with lastmod), _headers and a draft _redirects
// Usage: node tools/build-production.mjs [outDir]
import fs from 'fs';
import path from 'path';
import { HISTORY, ORIGIN } from './seo/site-seo.mjs';

const src = path.resolve('dist');
const out = path.resolve(process.argv[2] || 'build/production');
const today = new Date().toISOString().slice(0, 10);

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, {
  recursive: true,
  // History pages are dropped, but their stylesheets stay: some live pages still load them.
  filter: (p) => !(path.basename(p) === 'index.html' && HISTORY.test('/' + path.relative(src, p).split(path.sep).join('/'))),
});

const routes = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') {
      let h = fs.readFileSync(p, 'utf8');
      h = h.replace(/<meta name="robots" content="noindex[^"]*">/g, '');
      fs.writeFileSync(p, h);
      const rel = path.relative(out, path.dirname(p)).split(path.sep).join('/');
      routes.push(rel ? '/' + rel + '/' : '/');
    }
  }
})(out);

// Sitemap: routes the manifest marks for the production sitemap, plus pages added since that exist on disk.
const manifest = fs.readFileSync('docs/handoff/route-manifest.csv', 'utf8').replace(/^﻿/, '').split(/\r?\n/).slice(1);
const listed = new Set(manifest.filter((l) => /,yes,/.test(l)).map((l) => l.split(',')[0]));
const keep = routes.filter((r) => listed.has(r) && r !== '/booking-preview/').sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));
const lastmod = (r) => {
  const h = fs.readFileSync(path.join(out, r, 'index.html'), 'utf8');
  return (h.match(/"dateModified":"(\d{4}-\d{2}-\d{2})"/) || [])[1] || today;
};
fs.writeFileSync(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  keep.map((r) => `  <url><loc>${ORIGIN}${r}</loc><lastmod>${lastmod(r)}</lastmod></url>`).join('\n') + '\n</urlset>\n');

fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /booking-preview/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);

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

// Draft redirects: old-site paths that need checking against the live site before launch (launch plan T-items).
fs.writeFileSync(path.join(out, '_redirects'), `# DRAFT. Confirm each old URL against the live site before launch; nothing here is active until deployed.
/index.html  /  301
/about-us/   /about/  301
`);

console.log(`build/production: ${routes.length} pages, ${keep.length} in sitemap`);
