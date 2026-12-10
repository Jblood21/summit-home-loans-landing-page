// Launch cutover: the old-site redirect map (docs/launch/redirects.csv) and the production build's
// noindex, canonical and sitemap rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  EXCLUDED, SAMPLES, OLD_PAGE, REDIRECTS_CSV, CRAWL_CSV, readCsv, normPath, newSiteRoutes, validate, active, isGone,
  redirectsFile, redirectsJson, lookup,
} from '../launch/redirects.mjs';
import { build, approvedRoutes, setCanonical, dropSamples, UNUSED } from '../build-production.mjs';
import { llmsLine } from '../seo/llms.mjs';
import { buildGraph, listPages, pageFacts } from '../seo/site-seo.mjs';

const rows = readCsv(REDIRECTS_CSV);
const crawl = readCsv(CRAWL_CSV);
const routes = newSiteRoutes('dist');
const byFrom = new Map(rows.map((r) => [normPath(r.old_path), r]));
const handled = crawl.filter((c) => OLD_PAGE.test(c.status));

test('the crawl found the old site and every row is well formed', () => {
  assert.ok(crawl.length > 50, 'old-site-crawl.csv looks empty');
  for (const r of rows) {
    assert.ok(['keep', 'redirect', 'decide', 'drop'].includes(r.action), r.old_path + ' action ' + r.action);
    assert.match(r.old_path, /^\//, r.old_path);
    assert.ok(r.match_basis, r.old_path + ' needs a match_basis');
  }
});

test('every old URL from the crawl is handled (including pages the old site already breaks)', () => {
  const missing = handled.map((c) => normPath(c.path)).filter((p) => !byFrom.has(p));
  assert.deepEqual(missing, []);
  assert.deepEqual(validate(rows, { routes, crawl: handled }), []);
});

test('no redirect chains: every target is a final page, never another old URL that moves', () => {
  for (const r of active(rows)) {
    const next = byFrom.get(r.to);
    assert.ok(!next || next.action === 'keep', `chain: ${r.from} → ${r.to} → ${next && next.new_path}`);
    assert.ok(!lookup(JSON.parse(redirectsJson(rows)), r.to), `target ${r.to} would redirect again`);
    assert.notEqual(r.from, r.to, r.from + ' redirects to itself');
  }
});

test('no redirect to a removed or missing route, and none off-site', () => {
  for (const r of active(rows)) {
    assert.ok(!EXCLUDED.test(r.to), `${r.from} → removed design-history route ${r.to}`);
    assert.ok(routes.has(r.to), `${r.from} → ${r.to}, which the new site does not have`);
    assert.match(r.to, /^\/(?!\/)/, r.from + ' target must be a same-site path');
  }
  for (const r of rows.filter((x) => x.action === 'keep')) assert.ok(routes.has(normPath(r.old_path)), r.old_path + ' kept but missing on the new site');
});

test('no "send everything to home": only the home page maps to /', () => {
  for (const r of active(rows)) assert.notEqual(r.to, '/', `${r.from} is sent to the home page`);
  const counts = {};
  for (const r of active(rows)) counts[r.to] = (counts[r.to] || 0) + 1;
  // Many-to-one is allowed only to a topic match (e.g. every old city construction page → construction loans).
  for (const [to, n] of Object.entries(counts)) if (n > 5) assert.ok(['/mortgage-loans/construction-loans/', '/utah/', '/about-us/team/'].includes(to), `${n} old URLs all go to ${to}`);
});

test('settled 2026-12-09: old bios go to the team page, other cities to /utah/, sample posts are gone', () => {
  assert.equal(rows.filter((r) => r.action === 'decide').length, 0);
  const settled = rows.filter((r) => /settled 2026-12-09/.test(r.note));
  const count = (re, action, to) => settled.filter((r) => re.test(r.old_path) && r.action === action && r.new_path === to).length;
  assert.deepEqual([count(/^\/team_member\//, 'redirect', '/about-us/team/'), count(/^\/ut\//, 'redirect', '/utah/'), count(/^\/blog\//, 'drop', '')], [11, 20, 14]);
  for (const r of rows.filter((x) => /^\/team_member\//.test(x.old_path))) {
    assert.equal(r.action, routes.has(normPath(r.old_path)) ? 'keep' : 'redirect', r.old_path);
  }
  for (const p of ['/mortgage-loans/commercial-loans/', '/mortgage-loans/conventional-loans/', '/mortgage-loans/fha-loans/', '/mortgage-loans/usda-loans/',
    '/mortgage-loans/doctor-loans/', '/mortgage-loans/jumbo-loans/', '/mortgage-loans/high-balance-loans/', '/mortgage-loans/construction-loans/']) {
    assert.equal(byFrom.get(p)?.action, 'keep', p + ' keeps its address');
  }
  // Commercial must never be sent to the residential investment page (launch map).
  assert.ok(!active(rows).some((r) => r.from.startsWith('/mortgage-loans/commercial') && r.to === '/invest/'));
});

test('host files in docs/launch match the CSV', () => {
  assert.equal(fs.readFileSync('docs/launch/_redirects', 'utf8'), redirectsFile(rows), 'run: node tools/launch/redirects.mjs');
  assert.equal(fs.readFileSync('docs/launch/redirects.json', 'utf8'), redirectsJson(rows), 'run: node tools/launch/redirects.mjs');
  const json = JSON.parse(redirectsJson(rows));
  assert.deepEqual(lookup(json, '/mortgage-loans/va-loans'), { to: '/va-home-loans/', status: 301 });
  assert.deepEqual(lookup(json, '/mortgage-loans/va-loans/'), { to: '/va-home-loans/', status: 301 });
  assert.equal(lookup(json, '/buy/'), null);
  for (const r of rows.filter(isGone)) assert.ok(json.gone.includes(normPath(r.old_path)));
});

test('_redirects: every directory address with and without its final slash, both one hop to the final page', () => {
  const lines = redirectsFile(rows).split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.trim().split(/\s+/));
  for (const l of lines) assert.equal(l.length, 3, 'Cloudflare ignores a line with anything after the code: ' + l.join(' '));
  const map = new Map(lines.map(([from, to, status]) => [from, { to, status }]));
  assert.equal(map.size, lines.length, 'no address twice');
  for (const r of active(rows)) {
    for (const from of [r.from, r.from.replace(/\/$/, '')]) assert.deepEqual(map.get(from), { to: r.to, status: '301' }, from);
    assert.ok(r.to.endsWith('/') && !map.has(r.to) && !map.has(r.to.replace(/\/$/, '')), r.to + ' is final');
  }
  for (const r of rows.filter(isGone)) assert.ok(!map.has(normPath(r.old_path)));
});

test('the checker catches chains, removed targets, off-site targets and missing crawl rows', () => {
  const fake = new Set(['/', '/a/', '/homepage-options/']);
  const bad = [
    { old_path: '/x/', action: 'redirect', new_path: '/y/', status: '301' },
    { old_path: '/y/', action: 'redirect', new_path: '/a/', status: '301' },
    { old_path: '/z/', action: 'redirect', new_path: '/homepage-options/', status: '301' },
    { old_path: '/w/', action: 'redirect', new_path: '//evil.example/', status: '301' },
    { old_path: '/v/', action: 'redirect', new_path: '/a/', status: '302' },
  ];
  const p = validate(bad, { routes: fake, crawl: [{ path: '/missing/', status: '200' }] }).join('\n');
  assert.match(p, /chain \/x\/ → \/y\/ → \/a\//);
  assert.match(p, /removed design-history route/);
  assert.match(p, /off-site/);
  assert.match(p, /not a permanent redirect/);
  assert.match(p, /\/missing\/: found by the crawl/);
});

test('canonical helper leaves exactly one self-canonical', () => {
  const href = 'https://summithomeloans.com/buy/';
  const one = (h) => (h.match(/rel="canonical"/g) || []).length;
  for (const h of ['<head></head>', '<head><link rel="canonical" href="https://x.example/"></head>',
    '<head><link rel="canonical" href="/a/"><link rel="canonical" href="/b/"></head>']) {
    const out = setCanonical(h, href);
    assert.equal(one(out), 1, out);
    assert.ok(out.includes(`<link rel="canonical" href="${href}">`), out);
  }
});

test('production build: approved pages indexable with self-canonicals, everything else noindex, design history out', () => {
  fs.mkdirSync('build', { recursive: true });
  const out = fs.mkdtempSync(path.join('build', 'test-launch-'));
  try {
    const r = build({ out, testCopy: true });
    const approved = approvedRoutes();
    const read = (route) => fs.readFileSync(path.join(out, route, 'index.html'), 'utf8');
    for (const route of r.routes) {
      const h = read(route);
      const noindex = /<meta name="robots" content="noindex/.test(h);
      if (approved.has(route)) {
        assert.ok(!noindex, route + ' should be indexable');
        const c = [...h.matchAll(/<link rel="canonical" href="([^"]*)">/g)].map((m) => m[1]);
        assert.deepEqual(c, ['https://summithomeloans.com' + route], route + ' canonical');
      } else assert.ok(noindex, route + ' is not approved and must keep noindex');
      assert.ok(!EXCLUDED.test(route) && !SAMPLES.test(route), route + ' design-history or sample page in the build');
      assert.ok(!h.includes('<!--'), route + ' ships an internal note');
    }
    const missing = fs.readFileSync(path.join(out, '404.html'), 'utf8');
    assert.match(missing, /<meta name="robots" content="noindex">/);
    assert.ok(!/rel="canonical"|<!--/.test(missing));
    for (const [, u] of missing.matchAll(/(?:href|src)="([^"]+)"/g)) assert.match(u, /^(\/(?!\/)|#|tel:|https:)/, '404.html is shown at any address, so links start at the root: ' + u);
    // Samples are out, and the hubs say so.
    for (const f of fs.readdirSync(out, { recursive: true })) assert.ok(!SAMPLES.test('/' + f.split(path.sep).join('/')), f);
    for (const f of UNUSED) assert.ok(!fs.existsSync(path.join(out, f)), f);
    const hubs = [read('/realtors/events/'), read('/realtors/training/')];
    for (const h of hubs) assert.ok(!/sample|is-sample|month-view/i.test(h));
    assert.match(hubs[0], /No trainings are scheduled right now/);
    assert.match(hubs[0], /Past trainings will be listed here/);
    assert.match(hubs[1], /Slides and videos will be posted here/);
    // llms.txt: one line per approved page, word for word from that page.
    const lines = fs.readFileSync(path.join(out, 'llms.txt'), 'utf8').split('\n').filter((l) => l.startsWith('- ['));
    assert.deepEqual(lines.sort(), [...approved].map((route) => llmsLine(route, read(route))).sort());
    const sitemap = [...fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/summithomeloans\.com([^<]+)<\/loc>/g)].map((m) => m[1]);
    assert.deepEqual(new Set(sitemap), new Set([...approved]));
    assert.match(fs.readFileSync(path.join(out, 'robots.txt'), 'utf8'), /^Sitemap: https:\/\/summithomeloans\.com\/sitemap\.xml$/m);
    assert.equal(fs.readFileSync(path.join(out, '_redirects'), 'utf8'), redirectsFile(rows));
    assert.ok(JSON.parse(fs.readFileSync(path.join(out, 'redirects.json'), 'utf8')).redirects['/about-us/']);
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});

test('production build refuses to write outside build/, and a test copy never lands in build/production/', () => {
  for (const out of [path.resolve('..', 'not-here'), 'dist/prod', '.', 'build', 'docs']) assert.throws(() => build({ out, testCopy: true }), /Refusing/, out);
  assert.throws(() => build({ out: 'build/production', testCopy: true }), /Refusing/);
  assert.throws(() => build({ out: 'build/production', gtmPreview: true }), /Refusing/);
  assert.throws(() => build({ leads: true }), /test copies only/);
});

test('a release build stops on uncommitted changes and dates pages by the later of page date and commit', () => {
  fs.mkdirSync('build', { recursive: true });
  const root = fs.mkdtempSync(path.join('build', 'test-release-'));
  const git = (...a) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'core.autocrlf=false', ...a], { cwd: root, encoding: 'utf8', stdio: 'pipe', env: { ...process.env, GIT_AUTHOR_DATE: '2026-06-15T12:00:00Z', GIT_COMMITTER_DATE: '2026-06-15T12:00:00Z' } });
  const put = (f, t) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), t); };
  const html = (d) => `<html><head><title>T</title><script type="application/ld+json">{"dateModified":"${d}"}</script></head><body></body></html>`;
  try {
    put('dist/index.html', html('2026-01-01')); put('dist/new/index.html', html('2026-09-09'));
    put('docs/handoff/route-manifest.csv', 'route,category,in_proposed_production_sitemap\n/,Main,yes\n/new/,Main,yes\n');
    put('docs/launch/redirects.csv', 'old_path,action,new_path,status,match_basis,note\n/old/,redirect,/new/,301,x,\n');
    put('docs/launch/old-site-crawl.csv', 'path,status\n/old/,200\n');
    for (const f of ['tools/build-production.mjs', 'tools/agent-accounts.mjs', 'tools/launch/x', 'tools/security/x', 'tools/seo/x']) put(f, '');
    git('init', '-q');
    assert.throws(() => build({ root }), /Stopped: .* uncommitted/);
    git('add', '.'); git('commit', '-qm', 'test');
    build({ root });
    const map = fs.readFileSync(path.join(root, 'build/production/sitemap.xml'), 'utf8');
    assert.match(map, /\.com\/<\/loc><lastmod>2026-06-15/, 'commit is later');
    assert.match(map, /\/new\/<\/loc><lastmod>2026-09-09/, 'page date is later');
    put('dist/index.html', html('2026-01-02'));
    assert.throws(() => build({ root }), /Stopped: 1 uncommitted/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('a real event keeps its card and calendar day when samples are dropped', () => {
  const day = (slug) => `<td class="has-event"><span class="rev-day">4</span><a href="/realtors/events/${slug}/">x</a></td>`;
  const h = dropSamples('<section id="upcoming"><ul class="rev-list"><li class="rev-card is-sample">a</li><li class="rev-card">Real</li></ul></section>' +
    `<section class="route-section" id="month-view">${day('sample-a')}${day('real')}</section>`);
  assert.ok(h.includes('<li class="rev-card">Real</li>') && h.includes('/realtors/events/real/') && !h.includes('sample'));
  assert.equal(h.split('has-event').length, 2);
});

test('breadcrumbs only list addresses that have a page', () => {
  const pages = listPages('dist');
  const names = new Map(pages.map((p) => { const f = pageFacts(fs.readFileSync(p.file, 'utf8')); return [p.route, f.h1 || f.title]; }));
  const trail = (route) => buildGraph({ route, facts: { title: 't', types: new Set() }, html: '', names, isHome: false })['@graph']
    .find((n) => n['@type'] === 'BreadcrumbList').itemListElement.map((c) => new URL(c.item).pathname);
  for (const p of pages.filter((x) => x.route !== '/')) for (const at of trail(p.route)) assert.ok(names.has(at), `${p.route} breadcrumb to ${at}`);
  assert.deepEqual(trail('/team_member/alan-blood/'), ['/', '/about-us/team/', '/team_member/alan-blood/']);
  assert.deepEqual(trail('/mortgage-loans/fha-loans/'), ['/', '/mortgage-loans/fha-loans/']);
});
