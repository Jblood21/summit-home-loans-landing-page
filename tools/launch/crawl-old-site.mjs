// Read-only, polite crawl of the current live site, for the redirect map.
// - honours robots.txt (User-agent: * group; Disallow/Allow, longest match wins)
// - one request per second, never in parallel; GET only; no forms, no query strings
// - seeds from the sitemap(s) robots.txt lists plus the home page, then follows same-host links
// - records every URL with its status, title and redirect target (redirects are not followed blindly:
//   each hop is recorded, and the target is queued like any other URL)
// Writes docs/launch/old-site-crawl.csv and saves each HTML page under .claude/scratch/old-site/ (git-ignored).
// Usage: node tools/launch/crawl-old-site.mjs [--origin=https://summithomeloans.com] [--max=1500]
import fs from 'node:fs';
import path from 'node:path';

const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=').slice(1).join('=') || d;
const ORIGIN = arg('origin', 'https://summithomeloans.com');
const MAX = Number(arg('max', '1500'));
const HOST = new URL(ORIGIN).host.replace(/^www\./, '');
const UA = 'SummitSiteMigrationCrawler/1.0 (read-only redirect inventory)';
const OUT_CSV = 'docs/launch/old-site-crawl.csv';
const SCRATCH = '.claude/scratch/old-site';
const SKIP_EXT = /\.(jpe?g|png|gif|webp|svg|ico|css|js|mjs|woff2?|ttf|eot|mp4|mov|webm|mp3|zip|json)$/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function politeFetch(url) {
  const wait = last + 1000 - Date.now();
  if (wait > 0) await sleep(wait);
  last = Date.now();
  return fetch(url, { redirect: 'manual', headers: { 'user-agent': UA, accept: 'text/html,application/xml;q=0.9,*/*;q=0.5' } });
}

// ---- robots.txt ----
function parseRobots(txt) {
  const groups = []; let cur = null; const sitemaps = [];
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const [k, ...v] = line.split(':'); const key = k.trim().toLowerCase(); const val = v.join(':').trim();
    if (key === 'sitemap') { sitemaps.push(val); continue; }
    if (key === 'user-agent') { if (!cur || cur.rules.length) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(val.toLowerCase()); continue; }
    if ((key === 'disallow' || key === 'allow') && cur) cur.rules.push({ allow: key === 'allow', path: val });
  }
  const g = groups.find((x) => x.agents.includes('*'));
  const rules = (g ? g.rules : []).filter((r) => r.path);
  const toRe = (p) => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
  return {
    sitemaps,
    allowed(pathname) {
      let best = null;
      for (const r of rules) if (toRe(r.path).test(pathname) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
      return !best || best.allow;
    },
  };
}

const norm = (href, base) => {
  try {
    const u = new URL(href, base);
    if (!/^https?:$/.test(u.protocol) || u.host.replace(/^www\./, '') !== HOST) return null;
    u.hash = ''; u.search = '';
    return u.href;
  } catch { return null; }
};
const decode = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#8211;|&ndash;/g, '–').replace(/&#8217;|&rsquo;/g, '’')
  .replace(/&#038;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const csv = (v) => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
const fileFor = (url) => { const p = new URL(url).pathname.replace(/^\/|\/$/g, '') || 'home'; return path.join(SCRATCH, p.replace(/[^a-z0-9/_-]/gi, '_') + '.html'); };

const rows = []; const seen = new Set(); const queue = []; const blocked = [];
const enqueue = (u, from) => { if (u && !seen.has(u)) { seen.add(u); queue.push({ url: u, from }); } };

const robotsRes = await politeFetch(ORIGIN + '/robots.txt');
const robots = parseRobots(robotsRes.ok ? await robotsRes.text() : '');
const sitemapUrls = robots.sitemaps.length ? robots.sitemaps : [ORIGIN + '/sitemap.xml'];

// Sitemaps (index or urlset). Only same-host .xml files.
const sitemapSeen = new Set();
for (let i = 0; i < sitemapUrls.length; i++) {
  const sm = sitemapUrls[i]; if (sitemapSeen.has(sm) || !norm(sm, ORIGIN) || !robots.allowed(new URL(sm).pathname)) continue; sitemapSeen.add(sm);
  try {
    const r = await politeFetch(sm); if (!r.ok) continue; const xml = await r.text();
    for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
      const loc = decode(m[1]);
      if (/<sitemapindex/.test(xml) || /\.xml$/i.test(loc)) sitemapUrls.push(loc); else enqueue(norm(loc, ORIGIN), 'sitemap');
    }
  } catch { /* unreachable sitemap: crawl from links only */ }
}
enqueue(norm('/', ORIGIN), 'home');

fs.mkdirSync(SCRATCH, { recursive: true });
while (queue.length && rows.length < MAX) {
  const { url, from } = queue.shift();
  const pathname = new URL(url).pathname;
  if (SKIP_EXT.test(pathname) || /\/wp-(content|includes|json|admin)\//.test(pathname) || /\/feed\/?$/.test(pathname)) continue;
  if (!robots.allowed(pathname)) { blocked.push(url); continue; }
  let r; try { r = await politeFetch(url); } catch (e) { rows.push({ url, status: 'ERR', title: '', location: '', type: '', from }); continue; }
  const status = r.status; const type = (r.headers.get('content-type') || '').split(';')[0];
  const location = r.headers.get('location') ? (norm(r.headers.get('location'), url) || r.headers.get('location')) : '';
  let title = '';
  if (status >= 300 && status < 400) { if (location && norm(location, url)) enqueue(norm(location, url), url); }
  else if (status === 200 && type === 'text/html') {
    const html = await r.text();
    title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
    const f = fileFor(url); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html);
    for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#][^"']*)["']/gi)) enqueue(norm(decode(m[1]), url), url);
  } else { await r.arrayBuffer().catch(() => {}); }
  rows.push({ url, status, title, location, type, from });
  if (rows.length % 25 === 0) console.log(`${rows.length} fetched, ${queue.length} queued`);
}

rows.sort((a, b) => a.url.localeCompare(b.url));
fs.mkdirSync(path.dirname(OUT_CSV), { recursive: true });
fs.writeFileSync(OUT_CSV, 'url,path,status,title,redirect_to,content_type,found_via\n' +
  rows.map((x) => [x.url, new URL(x.url).pathname, x.status, x.title, x.location, x.type, x.from === 'sitemap' || x.from === 'home' ? x.from : 'link'].map(csv).join(',')).join('\n') + '\n');
fs.writeFileSync(path.join(SCRATCH, '_robots-blocked.txt'), blocked.join('\n') + '\n');
console.log(`Done: ${rows.length} URLs (${rows.filter((x) => x.status === 200).length} OK), ${blocked.length} skipped by robots.txt, ${queue.length} left in queue.`);
