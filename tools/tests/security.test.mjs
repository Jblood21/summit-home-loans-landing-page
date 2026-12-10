// Security checks: page CSP, inline code, mixed content, DOM XSS sinks, secrets in client files, local-only
// servers, and the production build's _headers / robots.txt / ai.txt / llms.txt / security.txt.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {CRAWLERS, AI_TRAINING, FRAME_HOSTS, TURNSTILE_ORIGIN, ORIGIN, HSTS, robotsTxt, aiTxt, headersFile, hostConfigFiles, HOST_DIR, securityTxt}
  from '../security/site-policy.mjs';
import {checkRequest, checkBotSignals, verifyTurnstile, validPhone, validName, HONEYPOT_FIELD, STARTED_FIELD}
  from '../security/form-guard.mjs';

const dist = path.resolve('dist');
const walk = (dir, keep, out = []) => {
  for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, keep, out); else if (keep(p)) out.push(p);
  }
  return out;
};
const rel = (f) => '/' + path.relative(dist, f).split(path.sep).join('/');
// Google Search Console verification files are plain text, exactly as Google issues them.
const isGoogleVerify = (p) => /^\/google[0-9a-f]+\.html$/.test(p.route) && p.html.trim() === 'google-site-verification: ' + p.route.slice(1);
const pages = walk(dist, (p) => p.endsWith('.html')).map((f) => ({f, route: rel(f), html: fs.readFileSync(f, 'utf8')})).filter((p) => !isGoogleVerify(p));
const scripts = walk(dist, (p) => /\.(m?js)$/.test(p));

// Pages whose owner has the CSP fix in docs/security/security-review.md. The production _headers CSP still
// covers them; remove the entry once the page has its own meta CSP.
const CSP_PENDING = new Set(['/home-buying-guide/index.html']);

const cspOf = (html) => [...html.matchAll(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/gi)].map((m) => m[1]);
const directives = (csp) => Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).filter((d) => d[0]).map(([k, ...v]) => [k, v]));

test('every page has one strict CSP meta tag', () => {
  const allowedFrames = new Set(["'self'", ...FRAME_HOSTS, TURNSTILE_ORIGIN]);
  for (const p of pages) {
    const list = cspOf(p.html);
    if (CSP_PENDING.has(p.route) && !list.length) continue;
    assert.equal(list.length, 1, p.route + ' needs exactly one CSP meta tag');
    const d = directives(list[0]);
    assert.deepEqual(d['default-src'], ["'none'"], p.route + ' default-src');
    assert.ok(d['object-src'] || d['default-src'][0] === "'none'", p.route + ' object-src');
    assert.deepEqual(d['base-uri'], ["'none'"], p.route + ' base-uri');
    assert.ok(d['form-action'], p.route + ' form-action');
    for (const [k, v] of Object.entries(d)) {
      for (const s of v) assert.ok(!/unsafe-|^\*$|^data:$|^blob:$|^http:|^https:$/.test(s), `${p.route} ${k} ${s}`);
    }
    for (const s of d['frame-src'] || []) assert.ok(allowedFrames.has(s), p.route + ' frame-src ' + s);
    for (const s of d['script-src'] || []) assert.ok(s === "'self'" || s === TURNSTILE_ORIGIN, p.route + ' script-src ' + s);
  }
});

test('no inline script, inline style, event handler or javascript: URL', () => {
  for (const p of pages) {
    const h = p.html;
    assert.ok(!/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/i.test(h), p.route + ' inline <script>');
    assert.ok(!/<style[\s>]/i.test(h), p.route + ' <style>');
    assert.ok(!/\sstyle="/i.test(h), p.route + ' style attribute');
    assert.ok(!/<[^>]+\son[a-z]+\s*=/i.test(h), p.route + ' on* handler');
    assert.ok(!/(?:href|src|action)="\s*javascript:/i.test(h), p.route + ' javascript: URL');
  }
});

test('no mixed content; third-party scripts and styles carry SRI; new tabs use noopener', () => {
  for (const p of pages) {
    const h = p.html;
    assert.ok(!/(?:src|action|poster|data)="http:\/\//i.test(h), p.route + ' http:// subresource');
    assert.ok(!/<link[^>]+href="http:\/\//i.test(h), p.route + ' http:// link');
    for (const tag of h.match(/<(?:script|link)\b[^>]*(?:src|href)="(?:https?:)?\/\/[^"]+"[^>]*>/gi) || []) {
      if (/<link/i.test(tag) && !/rel="(?:stylesheet|preload|modulepreload)"/i.test(tag)) continue;
      assert.match(tag, /\sintegrity="sha(?:256|384|512)-/, p.route + ' missing SRI: ' + tag);
      assert.match(tag, /\scrossorigin=/, p.route + ' missing crossorigin: ' + tag);
    }
    for (const a of h.match(/<a\b[^>]*target="_blank"[^>]*>/gi) || []) assert.match(a, /rel="[^"]*noopener/, p.route + ' ' + a);
  }
});

test('site scripts have no HTML-injection or code-eval sinks', () => {
  const sinks = /\.innerHTML\s*[+]?=|\.outerHTML\s*=|insertAdjacentHTML|document\.write|\beval\(|new Function\(|setTimeout\(\s*['"`]|setInterval\(\s*['"`]|createContextualFragment|\.srcdoc\s*=/;
  for (const f of scripts) {
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    lines.forEach((l, i) => assert.ok(!sinks.test(l), `${rel(f)}:${i + 1} uses an HTML/eval sink; build nodes with textContent/createElement`));
  }
});

test('no secrets in files served to browsers', () => {
  const roots = ['dist', 'portal/public', 'admin/public', 'rate-service/public'].filter((d) => fs.existsSync(d));
  const files = roots.flatMap((d) => walk(path.resolve(d), (p) => /\.(m?js|html|css|json|txt|xml|webmanifest)$/.test(p)));
  const patterns = [
    [/sk_(?:live|test)_[A-Za-z0-9]{10,}/, 'Stripe-style secret key'],
    [/AKIA[0-9A-Z]{16}/, 'AWS access key'],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
    [/\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/, 'JWT / API token'],
    [/\bpit-[0-9a-f]{8}-[0-9a-f]{4}-/i, 'HighLevel private integration token'],
    [/(?:SECRET|PASSWORD|PRIVATE_KEY|API_KEY|ENC_KEY)\w*\s*[:=]\s*['"][^'"\s]{8,}['"]/, 'hard-coded secret'],
  ];
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    for (const [re, what] of patterns) assert.ok(!re.test(t), `${path.relative('.', f)} looks like it holds a ${what}`);
  }
});

test('local servers listen on 127.0.0.1 only and check the Host header', () => {
  for (const f of ['admin/server.mjs', 'portal/server.mjs', 'rate-service/src/server.mjs', 'tools/serve.mjs'].filter((x) => fs.existsSync(x))) {
    const s = fs.readFileSync(f, 'utf8');
    const listens = [...s.matchAll(/\.listen\(([^)]*)\)/g)].map((m) => m[1]);
    assert.ok(listens.length, f + ' has no listen call');
    for (const l of listens) assert.match(l, /'127\.0\.0\.1'/, f + ' listen(' + l + ')');
    if (!f.startsWith('tools/')) assert.match(s, /127\\\.0\\\.0\\\.1\|localhost/, f + ' must reject other Host headers (DNS rebinding)');
  }
});

// ---- Production build ----
// The build only writes inside the project, so the test copy goes in the git-ignored build/ folder.
fs.mkdirSync('build', {recursive: true});
const out = fs.mkdtempSync(path.join('build', 'test-prod-'));
let built = false;
const build = () => {
  if (!built) { execFileSync(process.execPath, ['tools/build-production.mjs', out, '--test-copy'], {encoding: 'utf8'}); built = true; }
  return (f) => fs.readFileSync(path.join(out, f), 'utf8');
};
test.after(() => fs.rmSync(out, {recursive: true, force: true}));

function headerBlock(text, pattern) {
  const lines = text.split('\n'); const i = lines.indexOf(pattern); const h = {};
  for (let j = i + 1; j < lines.length && /^\s+\S/.test(lines[j]); j++) { const [k, ...v] = lines[j].trim().split(':'); h[k] = v.join(':').trim(); }
  return h;
}

test('production _headers carry the security headers', () => {
  const h = headerBlock(build()('_headers'), '/*');
  const csp = directives(h['Content-Security-Policy']);
  assert.deepEqual(csp['frame-ancestors'], ["'none'"]);
  assert.deepEqual(csp['object-src'], ["'none'"]);
  assert.deepEqual(csp['base-uri'], ["'none'"]);
  assert.ok('upgrade-insecure-requests' in csp);
  assert.ok(!/unsafe-/.test(h['Content-Security-Policy']));
  assert.ok(!h['Content-Security-Policy'].includes(TURNSTILE_ORIGIN), 'Turnstile must stay off until Alan approves it');
  assert.ok(!('Strict-Transport-Security' in h), 'HSTS is off until HTTPS is confirmed on every subdomain (--hsts=launch)');
  assert.equal(headerBlock(headersFile({hsts: 'launch'}), '/*')['Strict-Transport-Security'], HSTS.launch);
  assert.match(HSTS.launch, /^max-age=86400; includeSubDomains$/, 'no preload without approval');
  assert.throws(() => headersFile({hsts: 'nope'}), /hsts must be/);
  assert.equal(h['X-Content-Type-Options'], 'nosniff');
  assert.equal(h['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.equal(h['X-Frame-Options'], 'DENY');
  assert.equal(h['Cross-Origin-Opener-Policy'], 'same-origin');
  assert.ok(h['Cross-Origin-Resource-Policy']);
  assert.ok(!('Cross-Origin-Embedder-Policy' in h), 'COEP would break the YouTube embed');
  for (const f of ['camera', 'microphone', 'geolocation', 'payment', 'browsing-topics']) assert.match(h['Permissions-Policy'], new RegExp(f + '=\\(\\)'));
  assert.ok(!/interest-cohort/.test(h['Permissions-Policy']));
});

test('_headers: scripts and styles are rechecked every visit, and the file fits Cloudflare limits', () => {
  const text = build()('_headers');
  for (const p of ['/*.css', '/*.mjs', '/*.js']) assert.equal(headerBlock(text, p)['Cache-Control'], 'public, max-age=0, must-revalidate', p);
  // Cloudflare joins a header set by two matching rules, which would garble Cache-Control.
  const rules = text.split('\n').filter((l) => l.startsWith('/') && headerBlock(text, l)['Cache-Control']);
  const hit = (rule, p) => new RegExp('^' + rule.split('*').map((s) => s.replace(/[.]/g, '\\.')).join('.*') + '$').test(p);
  for (const f of walk(out, () => true)) {
    const p = '/' + path.relative(out, f).split(path.sep).join('/');
    assert.ok(rules.filter((r) => hit(r, p)).length <= 1, p + ' matches two Cache-Control rules');
  }
  // 2,000 characters a line, with every tool and Turnstile on too.
  const all = headersFile({hsts: 'preload', turnstile: true, analytics: {ga4: true, ads: true, meta: true, gtm: true, clarity: true, linkedin: true, uet: true, callTracking: 'https://calls.example.com/dni.js'}});
  for (const line of (text + all).split('\n')) assert.ok(line.length <= 2000, line.length + ' characters: ' + line.slice(0, 60));
});

// Minimal RFC 9309 matcher: pick the group naming the agent (else *), longest matching rule wins, Allow on ties.
function allowed(robots, agent, url) {
  const groups = []; let cur = null; let lastWasAgent = false;
  for (const raw of robots.split('\n')) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const [k, ...v] = line.split(':'); const key = k.trim().toLowerCase(); const val = v.join(':').trim();
    if (key === 'user-agent') { if (!lastWasAgent) groups.push(cur = {agents: [], rules: []}); cur.agents.push(val.toLowerCase()); lastWasAgent = true; continue; }
    lastWasAgent = false;
    if (cur && (key === 'allow' || key === 'disallow')) cur.rules.push([key, val]);
  }
  const g = groups.find((x) => x.agents.includes(agent.toLowerCase())) || groups.find((x) => x.agents.includes('*'));
  if (!g) return true;
  let best = ['allow', ''];
  for (const r of g.rules) if (r[1] && url.startsWith(r[1]) && (r[1].length > best[1].length || (r[1].length === best[1].length && r[0] === 'allow'))) best = r;
  return best[0] === 'allow';
}

test('robots.txt: search and answer bots in, scrapers out, training bots follow the decision', () => {
  const robots = build()('robots.txt');
  assert.equal(robots, robotsTxt());
  for (const [ua] of [...CRAWLERS.search, ...CRAWLERS.answer]) {
    assert.ok(allowed(robots, ua, '/'), ua + ' should crawl /');
    assert.ok(allowed(robots, ua, '/utah/layton/'), ua + ' should crawl city pages');
    assert.ok(!allowed(robots, ua, '/api/lead'), ua + ' should skip /api/');
  }
  for (const [ua] of CRAWLERS.training) assert.equal(allowed(robots, ua, '/'), AI_TRAINING === 'allow', ua);
  for (const [ua] of CRAWLERS.blocked) assert.ok(!allowed(robots, ua, '/'), ua);
  assert.ok(allowed(robots, 'SomeNewBot', '/'));
  assert.match(robots, new RegExp('^Sitemap: ' + ORIGIN + '/sitemap.xml$', 'm'));
  const block = robotsTxt({training: 'block'});
  for (const [ua] of CRAWLERS.training) assert.ok(!allowed(block, ua, '/'), ua + ' blocked when Alan chooses block');
  for (const [ua] of CRAWLERS.answer) assert.ok(allowed(block, ua, '/'), ua + ' stays allowed when training is blocked');
});

test('ai.txt, llms.txt and the sitemap agree with robots.txt', () => {
  const read = build();
  const robots = read('robots.txt');
  assert.equal(read('ai.txt'), aiTxt());
  assert.match(read('ai.txt'), AI_TRAINING === 'allow' ? /^Allow: \/$/m : /^Disallow: \/$/m);
  const sitemap = new Set([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  const llms = [...read('llms.txt').matchAll(/\]\((https:\/\/summithomeloans\.com[^)]*)\)/g)].map((m) => m[1]);
  assert.ok(llms.length > 10);
  for (const u of llms) {
    assert.ok(sitemap.has(u), 'llms.txt lists a page that is not in the sitemap: ' + u);
    const p = new URL(u).pathname;
    for (const [ua] of [...CRAWLERS.search, ...CRAWLERS.answer]) assert.ok(allowed(robots, ua, p), ua + ' blocked from ' + p);
    const html = read(path.join(p, 'index.html'));
    assert.ok(!/<meta name="robots" content="noindex/.test(html), 'llms.txt lists a noindex page: ' + p);
  }
  for (const u of sitemap) {
    const html = read(path.join(new URL(u).pathname, 'index.html'));
    assert.ok(!/<meta name="robots" content="noindex/.test(html), 'sitemap lists a noindex page: ' + u);
  }
});

test('security.txt is valid and current', () => {
  const t = build()('.well-known/security.txt');
  assert.match(t, /^Contact: (mailto:|tel:|https:)/m);
  const exp = Date.parse(t.match(/^Expires: (\S+)$/m)[1]);
  assert.ok(exp > Date.now() && exp < Date.now() + 365 * 864e5, 'Expires must be within a year');
  assert.match(t, /^Canonical: https:\/\/summithomeloans\.com\/\.well-known\/security\.txt$/m);
  assert.ok(securityTxt({now: new Date('2026-01-01T00:00:00Z')}).includes('Expires: 2026-06-30T00:00:00Z'));
});

test('production build drops design-history pages and has no off-site redirects', () => {
  const read = build();
  for (const d of ['homepage-options', 'city-creek-examples', 'rocket-examples', 'booking-preview']) assert.ok(!fs.existsSync(path.join(out, d, 'index.html')), d);
  for (const line of read('_redirects').split('\n').filter((l) => l.trim() && !l.startsWith('#'))) assert.match(line.trim().split(/\s+/)[1], /^\/(?!\/)/);
});

test('host config files in docs/security/host match the policy', () => {
  for (const [name, text] of Object.entries(hostConfigFiles())) {
    assert.equal(fs.readFileSync(path.join(HOST_DIR, name), 'utf8'), text, name + ' is stale: run node tools/security/site-policy.mjs --write-host-config');
  }
});

// ---- Form guard ----
test('form guard: request shape, honeypot, timing, Turnstile', async () => {
  const origins = ['https://summithomeloans.com'];
  const ok = {origin: 'https://summithomeloans.com', 'content-type': 'application/json', 'content-length': '300'};
  assert.equal(checkRequest({method: 'POST', headers: ok, allowedOrigins: origins}).ok, true);
  assert.equal(checkRequest({method: 'POST', headers: {...ok, origin: 'https://evil.example'}, allowedOrigins: origins}).status, 403);
  assert.equal(checkRequest({method: 'POST', headers: {...ok, 'content-type': 'text/plain'}, allowedOrigins: origins}).status, 415);
  assert.equal(checkRequest({method: 'POST', headers: {...ok, 'content-length': '999999'}, allowedOrigins: origins}).status, 413);
  assert.equal(checkRequest({method: 'GET', headers: ok, allowedOrigins: origins}).status, 405);
  const now = 1_800_000_000_000;
  assert.equal(checkBotSignals({[STARTED_FIELD]: now - 20_000, name: 'Pat'}, now).ok, true);
  assert.equal(checkBotSignals({[STARTED_FIELD]: now - 20_000, [HONEYPOT_FIELD]: 'x'}, now).silent, true);
  assert.equal(checkBotSignals({[STARTED_FIELD]: now - 500}, now).retry, true);
  assert.equal(checkBotSignals({}, now).silent, true);
  assert.equal(checkBotSignals({[STARTED_FIELD]: now - 20_000, note: 'http://a http://b http://c'}, now).silent, true);
  assert.ok(validPhone('(801) 555-0123') && validPhone('+1 801 555 0123') && !validPhone('555-0123'));
  assert.ok(validName('Pat Doe') && !validName('Visit https://spam.example'));
  assert.deepEqual(await verifyTurnstile({token: '', secret: ''}), {ok: true, skipped: true});
  const fake = (body) => async () => ({json: async () => body});
  const args = {token: 't', secret: 's', expectedHostnames: ['summithomeloans.com'], expectedAction: 'lead'};
  assert.equal((await verifyTurnstile({...args, fetchImpl: fake({success: true, hostname: 'summithomeloans.com', action: 'lead'})})).ok, true);
  assert.equal((await verifyTurnstile({...args, fetchImpl: fake({success: true, hostname: 'evil.example', action: 'lead'})})).reason, 'hostname');
  assert.equal((await verifyTurnstile({...args, fetchImpl: fake({success: false, 'error-codes': ['timeout-or-duplicate']})})).ok, false);
  assert.equal((await verifyTurnstile({...args, fetchImpl: async () => { throw new Error('down'); }})).reason, 'verify-unavailable');
});
