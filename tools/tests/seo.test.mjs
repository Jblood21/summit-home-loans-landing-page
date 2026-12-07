import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { HISTORY, ORIGIN, visibleFaqs } from '../seo/site-seo.mjs';

const dist = path.resolve('dist');
const pages = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name === 'index.html') pages.push(p); } })(dist);
const routeOf = (f) => { const r = path.relative(dist, path.dirname(f)).split(path.sep).join('/'); return r ? '/' + r + '/' : '/'; };
const live = pages.map((f) => ({ f, route: routeOf(f), html: fs.readFileSync(f, 'utf8') })).filter((p) => !HISTORY.test(p.route));
const text = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('every live page has one canonical that matches its route', () => {
  for (const p of live) {
    const c = [...p.html.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map((m) => m[1]);
    assert.deepEqual(c, [ORIGIN + p.route], p.route);
  }
});

test('JSON-LD parses and the business node appears once per page at most', () => {
  for (const p of live) {
    const blocks = [...p.html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const ids = JSON.stringify(blocks).match(/"@id":"https:\/\/summithomeloans\.com\/#business","@type"/g) || [];
    assert.ok(ids.length <= 1, p.route + ' has ' + ids.length + ' business nodes');
  }
});

test('FAQ schema only describes questions shown on the page', () => {
  for (const p of live) {
    const m = p.html.match(/<script type="application\/ld\+json" data-summit-seo>([\s\S]*?)<\/script>/);
    if (!m) continue;
    const faq = JSON.parse(m[1])['@graph'].find((n) => n['@type'] === 'FAQPage');
    if (!faq) continue;
    const shown = visibleFaqs(p.html).map((x) => x.q);
    for (const q of faq.mainEntity) assert.ok(shown.includes(q.name), p.route + ': ' + q.name);
  }
});

test('titles and descriptions fit search result limits', () => {
  for (const p of live) {
    const title = (p.html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
    const desc = (p.html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
    assert.ok(title.length > 10 && title.length <= 60, p.route + ' title ' + title.length);
    assert.ok(desc.length >= 70 && desc.length <= 160, p.route + ' description ' + desc.length);
  }
});

test('preview pages stay noindex', () => {
  for (const p of pages) assert.match(fs.readFileSync(p, 'utf8'), /<meta name="robots" content="noindex/, routeOf(p));
});

test('every city and county page has dated down payment help, FAQ and nearby links', () => {
  const programs = JSON.parse(fs.readFileSync('content/city-programs.json', 'utf8'));
  const slugs = [...Object.values(programs.counties).flat(), ...Object.keys(programs.countyPages)];
  assert.equal(slugs.length, 49);
  for (const s of slugs) {
    const h = fs.readFileSync(path.join(dist, 'utah', s, 'index.html'), 'utf8');
    assert.match(h, /<!-- city-help -->[\s\S]*Down payment help and low- or no-down-payment loans in[\s\S]*<!-- \/city-help -->/, s);
    assert.match(h, new RegExp('<time datetime="' + programs.checked + '">'), s);
    if (programs.countyPages[s]) continue;
    assert.ok(visibleFaqs(h).length === 4, s + ' FAQ');
    assert.match(h, /class="city-help-nearby"/, s);
  }
});

test('paused programs are never labeled open', () => {
  const h = fs.readFileSync(path.join(dist, 'utah', 'ogden', 'index.html'), 'utf8');
  assert.match(text(h), /Own in Ogden Paused/);
  assert.doesNotMatch(text(h), /Own in Ogden Open/);
});

test('city help overlay is idempotent', () => {
  const out = execFileSync(process.execPath, ['tools/seo/city-help.mjs', 'dist'], { encoding: 'utf8' });
  assert.match(out, /updated on 0 pages/);
});

test('llms.txt lists the business and only production routes', () => {
  const t = fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8');
  assert.match(t, /NMLS #1790749/);
  assert.doesNotMatch(t, /homepage-options|city-creek-examples|rocket-examples|booking-preview/);
});

test('social tags match the page title and description', () => {
  const un = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  for (const p of live) {
    const og = (p.html.match(/<meta property="og:description" content="([^"]*)"/) || [])[1];
    const desc = (p.html.match(/<meta name="description" content="([^"]*)"/) || [])[1];
    if (og !== undefined) assert.equal(un(og), un(desc), p.route);
  }
});
