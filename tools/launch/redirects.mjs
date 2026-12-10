// Old-site → new-site redirect map: load docs/launch/redirects.csv, check it, and write the host forms.
// - docs/launch/redirects.csv is the source the owner edits (one row per old URL from the crawl)
// - _redirects (Cloudflare Pages) and redirects.json (the same map for checks and scripts)
// Usage: node tools/launch/redirects.mjs            → writes docs/launch/_redirects and docs/launch/redirects.json
//        node tools/launch/redirects.mjs --check    → validates only (exit 1 on problems)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const REDIRECTS_CSV = 'docs/launch/redirects.csv';
export const CRAWL_CSV = 'docs/launch/old-site-crawl.csv';
export const MANIFEST_CSV = 'docs/handoff/route-manifest.csv';
// Design-history and sample routes that never go public: nothing may redirect into them.
export const EXCLUDED = /^\/(homepage-options|city-creek-examples|rocket-examples|booking-preview)(\/|$)/;
// Sample events and trainings (with their calendar files, QR codes and deck) and the staff QR sheet.
export const SAMPLES = /^\/realtors\/(?:(?:events|training)\/(?:files\/)?sample-|qr-sheet(?:\/|$))/;
// Crawl statuses that mean the old site had a page there, including the ones it already breaks (500).
export const OLD_PAGE = /^(200|301|302|307|308|500)$/;
// keep     = same path exists on the new site; no redirect
// redirect = permanent redirect to new_path
// decide   = no clear match; new_path is a proposal for the owner, used until the owner decides
//            (an empty new_path on a decide row proposes "gone")
// drop     = gone: the new site answers with its 404 page (_redirects can't send a 410)
export const ACTIONS = ['keep', 'redirect', 'decide', 'drop'];

export function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f.replace(/\r$/, '')); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((x) => x !== ''));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}
export const csvCell = (v) => (/[",\n]/.test(String(v ?? '')) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v ?? ''));
export const readCsv = (file) => parseCsv(fs.readFileSync(file, 'utf8'));

// Paths compare with a trailing slash for directory-style URLs (WordPress and the new site both use them).
export function normPath(p) {
  let s = String(p || '').trim();
  try { if (/^https?:/i.test(s)) s = new URL(s).pathname; } catch { /* keep as is */ }
  s = s.replace(/[?#].*$/, '');
  if (!s.startsWith('/')) s = '/' + s;
  s = s.replace(/\/{2,}/g, '/');
  if (!/\.[a-z0-9]{2,5}$/i.test(s) && !s.endsWith('/')) s += '/';
  return s;
}

export function newSiteRoutes(dist = 'dist') {
  const out = new Set();
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'index.html') { const rel = path.relative(dist, dir).split(path.sep).join('/'); out.add(rel ? '/' + rel + '/' : '/'); }
    }
  })(dist);
  return out;
}

// Files (not pages) the new site serves, e.g. /images/summit-logo.svg, so a redirect to an asset is valid.
const isFileTarget = (p, dist) => /\.[a-z0-9]{2,5}$/i.test(p) && fs.existsSync(path.join(dist, p));

// Returns a list of problems; an empty list means the map is safe to ship.
export function validate(rows, {routes, crawl = [], dist = 'dist'} = {}) {
  const problems = [];
  const seen = new Map();
  for (const r of rows) {
    const from = normPath(r.old_path);
    if (!ACTIONS.includes(r.action)) problems.push(`${r.old_path}: unknown action "${r.action}"`);
    if (seen.has(from)) problems.push(`${from}: listed twice`);
    seen.set(from, r);
  }
  const live = (p) => routes.has(p) || isFileTarget(p, dist);
  for (const r of rows) {
    const from = normPath(r.old_path);
    if (r.action === 'keep') {
      if (!routes.has(from)) problems.push(`${from}: marked keep, but the new site has no page there`);
      if (EXCLUDED.test(from)) problems.push(`${from}: marked keep on a design-history route`);
      continue;
    }
    if (r.action === 'drop' || (r.action === 'decide' && !r.new_path)) continue;
    const to = r.new_path;
    if (!to) { problems.push(`${from}: ${r.action} with no new_path`); continue; }
    if (!/^\/(?!\/)/.test(to)) { problems.push(`${from}: target ${to} is off-site or protocol-relative`); continue; }
    const t = normPath(to);
    if (t === from) problems.push(`${from}: redirects to itself`);
    if (EXCLUDED.test(t) || SAMPLES.test(t)) problems.push(`${from}: redirects to removed design-history route ${t}`);
    if (!live(t)) problems.push(`${from}: target ${t} does not exist on the new site`);
    const next = seen.get(t);
    if (next && next.action !== 'keep' && next.action !== 'drop') problems.push(`${from}: chain ${from} → ${t} → ${next.new_path}`);
    if (!['301', '308', ''].includes(String(r.status || ''))) problems.push(`${from}: status ${r.status} is not a permanent redirect`);
  }
  // Every page the crawl found on the old site has a row.
  for (const c of crawl) {
    const p = normPath(c.path || c.url);
    if (!seen.has(p)) problems.push(`${p}: found by the crawl (status ${c.status}) but missing from redirects.csv`);
  }
  return problems;
}

export const isGone = (r) => r.action === 'drop' || (r.action === 'decide' && !r.new_path);
export const active = (rows) => rows.filter((r) => r.action === 'redirect' || (r.action === 'decide' && r.new_path))
  .map((r) => ({from: normPath(r.old_path), to: normPath(r.new_path), status: Number(r.status || 301), decide: r.action === 'decide', note: r.note || ''}))
  .sort((a, b) => a.from.localeCompare(b.from));

export function redirectsFile(rows) {
  // Cloudflare matches the path exactly, so each directory address is listed with and without its final slash.
  const list = active(rows).flatMap((r) => (r.from.endsWith('/') && r.from !== '/' ? [r, {...r, from: r.from.slice(0, -1)}] : [r]));
  const pad = Math.max(...list.map((r) => r.from.length), 10) + 2;
  return ['# Generated by tools/launch/redirects.mjs from docs/launch/redirects.csv. Edit the CSV, not this file.',
    '# One hop each. www, http and the pages.dev address are handled in Cloudflare (docs/launch/host-headers.md).',
    ...list.map((r) => `${r.from.padEnd(pad)}${r.to}  ${r.status}`), ''].join('\n');
}

export function redirectsJson(rows) {
  const map = {};
  for (const r of active(rows)) map[r.from] = {to: r.to, status: r.status, ...(r.decide ? {decide: true} : {})};
  return JSON.stringify({
    note: 'Generated by tools/launch/redirects.mjs from docs/launch/redirects.csv. Look up the request path as-is, then with a trailing slash added. Targets are same-site paths only.',
    redirects: map,
    gone: rows.filter(isGone).map((r) => normPath(r.old_path)).sort(),
  }, null, 2) + '\n';
}

// Looks up one path in redirects.json: returns {to, status} or null.
export function lookup(json, pathname) {
  const m = json.redirects || {};
  const p = String(pathname || '/').replace(/[?#].*$/, '');
  return m[p] || m[p.endsWith('/') ? p : p + '/'] || null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = readCsv(REDIRECTS_CSV);
  const crawl = fs.existsSync(CRAWL_CSV) ? readCsv(CRAWL_CSV).filter((c) => OLD_PAGE.test(c.status)) : [];
  const problems = validate(rows, {routes: newSiteRoutes('dist'), crawl});
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  if (!process.argv.includes('--check')) {
    fs.writeFileSync('docs/launch/_redirects', redirectsFile(rows));
    fs.writeFileSync('docs/launch/redirects.json', redirectsJson(rows));
  }
  const n = (a) => rows.filter((r) => r.action === a).length;
  console.log(`redirects.csv OK: ${rows.length} old URLs — keep ${n('keep')}, redirect ${n('redirect')}, owner to decide ${n('decide')}, drop ${n('drop')}`);
}
