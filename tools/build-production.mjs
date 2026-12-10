// Builds an indexable copy of the site for launch review. It does NOT deploy anything, and it refuses to write
// anywhere but a folder inside this project (never dist/, never a server path).
// - stops unless dist/ and the other build inputs are committed, so a release comes from one saved version.
//   --test-copy skips that check and writes to build/test-copy/ by default, never to build/production/
// - copies dist/ without the design-history and sample pages (EXCLUDED and SAMPLES in tools/launch/redirects.mjs)
//   and the files no page uses (UNUSED below); the Realtor hubs show their empty state while only samples exist
// - approved public URLs = route-manifest rows with in_proposed_production_sitemap = yes. Only those lose
//   noindex and go in sitemap.xml and llms.txt; every other page, and 404.html, keeps noindex
// - every approved page gets exactly one self-canonical (https://summithomeloans.com + its route)
// - removes the HTML comments (internal launch notes) and, while agent accounts are off, their links
// - writes robots.txt, sitemap.xml, llms.txt, ai.txt, /.well-known/security.txt and _headers
//   (policy: tools/security/site-policy.mjs)
// - writes _redirects and redirects.json from docs/launch/redirects.csv (checked: one hop, on-site, live target)
// Usage: node tools/build-production.mjs [outDir] [--test-copy] [--hsts=off|launch|full|preload]
//   --hsts  off (default) until HTTPS is confirmed on every subdomain, then launch (1 day) for two weeks, then
//           full (1 year). preload only with Alan's approval.
// Forms: every page with a form, or a slot where lead-capture.mjs builds one, may send to the same-origin /api/lead.
//   With LEADS_ENABLED in dist/lead-config.mjs, every page also loads /lead-capture.mjs, so the first page and
//   campaign of a visit are known when a form is sent later.
// Turnstile: the CSP allows challenges.cloudflare.com only when dist/lead-config.mjs has a TURNSTILE_SITE_KEY.
// Analytics and ad tags: with every ID in dist/analytics-config.mjs empty, nothing changes.
//   With an ID set, every page gets /consent.css and /consent.mjs (tags load on page open, with a footer
//   "Cookie settings" opt-out), and its CSP allows only the origins of the tools that run on that page
//   (pageTags() in dist/consent.mjs: GTM, GA4, Google Ads, Meta, Clarity, LinkedIn, Microsoft UET, call tracking;
//   ad-free pages drop the ad sets, LinkedIn only on its paths, call tracking never on the policy pages).
//   _headers carries the union. docs/analytics-setup.md. --analytics-config=<file> is for test copies.
//   --gtm-preview adds the GTM Preview / Tag Assistant origins, for a test copy only (never for the live site).
// No other third-party script is added to any page by this build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { ORIGIN } from './seo/site-seo.mjs';
import { llmsTxt } from './seo/llms.mjs';
import { headersFile, robotsTxt, aiTxt, securityTxt, TURNSTILE_ORIGIN, analyticsSources } from './security/site-policy.mjs';
import { applyAgentAccounts } from './agent-accounts.mjs';
import { EXCLUDED, SAMPLES, MANIFEST_CSV, REDIRECTS_CSV, CRAWL_CSV, OLD_PAGE, readCsv, validate, redirectsFile, redirectsJson } from './launch/redirects.mjs';
import { ids as analyticsIds, anyId, pageTags } from '../dist/consent.mjs';
import * as SITE_ANALYTICS from '../dist/analytics-config.mjs';

export const RELEASE_DIR = 'build/production';
// What a release is made from. All of it must be committed before a build that isn't a test copy.
const INPUTS = ['dist', MANIFEST_CSV, REDIRECTS_CSV, CRAWL_CSV, 'tools/build-production.mjs', 'tools/agent-accounts.mjs', 'tools/launch', 'tools/security', 'tools/seo'];
// Kept in dist/ (the PDF builder and the portal read the fonts there) but used by no page. The build stops if a
// page, stylesheet or script starts using one.
export const UNUSED = ['fonts/P052-Italic.otf', 'fonts/P052-Roman.otf', 'fonts/inter-latin.woff2', 'fonts/manrope-latin.woff2',
  'images/quote-table.webp', 'images/summit-wall-panels.svg',
  ...['contours', 'leather', 'limestone', 'oak-slats', 'oatmeal', 'plaster', 'timber'].map((n) => `images/textures/${n}.webp`)];

const TOOL_KEYS = ['gtm', 'ga4', 'ads', 'meta', 'clarity', 'linkedin', 'uet', 'callTracking'];
const CSP_META = /(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/;

export function approvedRoutes(manifestFile = MANIFEST_CSV) {
  return new Set(readCsv(manifestFile).filter((r) => r.in_proposed_production_sitemap === 'yes').map((r) => r.route));
}

// Exactly one canonical per page, pointing at the page itself.
export function setCanonical(html, href) {
  const tag = `<link rel="canonical" href="${href}">`;
  const re = /<link rel="canonical" href="[^"]*">/g;
  const n = (html.match(re) || []).length;
  if (n === 1) return html.replace(re, tag);
  if (n > 1) html = html.replace(/<link rel="canonical" href="[^"]*">\s*/g, '');
  return html.replace(/<\/head>/i, tag + '\n</head>');
}
export const dropNoindex = (html) => html.replace(/<meta name="robots" content="noindex[^"]*">\s*/g, '');

// A page that sends leads: a form in the HTML, or a slot where dist/lead-capture.mjs builds one.
export const hasLeadForm = (h) => /<form[\s>]|data-lead-email-me=|data-lead-email-comparison/.test(h);

// Adds sources to one CSP directive ('none' goes, since it can't be combined with a source).
export const allow = (csp, directive, source) => {
  const parts = csp.split(';').map((p) => p.trim()).filter(Boolean);
  const i = parts.findIndex((p) => p.split(' ')[0] === directive);
  if (i < 0) parts.push(directive + ' ' + source);
  else if (!parts[i].split(' ').includes(source)) parts[i] = parts[i].split(' ').filter((t) => t !== "'none'").concat(source).join(' ');
  return parts.join('; ');
};

// /realtors/events/ and /realtors/training/ without their sample items. Real items stay. The empty-state
// sentences are the ones tools/events/build-events.mjs writes when there is nothing to list.
export function dropSamples(html) {
  let h = html.replace(/<li class="rev-card is-sample">[\s\S]*?<\/li>/g, '')
    .replace(/<li><span class="rev-tag">Sample event<\/span>[\s\S]*?<\/li>/g, '')
    .replace(/<td class="has-event">([\s\S]*?)<\/td>/g, (m, cell) => {
      const rest = cell.replace(/<a href="\/realtors\/events\/sample-[^"]*">[\s\S]*?<\/a>/g, '');
      return (rest.includes('<a ') ? '<td class="has-event">' : '<td>') + rest + '</td>';
    });
  if (/id="upcoming"[\s\S]*?<ul class="rev-list"><\/ul>/.test(h)) {
    h = h.replace('<ul class="rev-list"></ul>', '<p class="rev-empty">No trainings are scheduled right now. Call <a href="tel:+18018558535">801-855-8535</a> to hear about the next one.</p>')
      .replace(/<section[^>]*id="month-view"[\s\S]*?<\/section>\s*/, '').replace('<li><a href="#month-view">Month view</a></li>', '');
  }
  return h.replace('<ul class="rev-list"></ul>', '<p class="rev-empty">Slides and videos will be posted here after each training.</p>')
    .replace('<ul class="rev-past"></ul>', '<p>Past trainings will be listed here.</p>');
}

// Uncommitted build inputs, one per line ('' when everything is saved).
function unsaved(root) {
  return execFileSync('git', ['status', '--porcelain', '--', ...INPUTS], { encoding: 'utf8', cwd: root }).trimEnd();
}

// leads: true is for tests only; normally it is read from dist/lead-config.mjs.
export function build({ src = 'dist', out, hsts = 'off', root = process.cwd(), testCopy = false, analyticsConfig = SITE_ANALYTICS, gtmPreview = false, leads } = {}) {
  testCopy = testCopy || gtmPreview;
  root = path.resolve(root); src = path.resolve(root, src);
  const release = path.resolve(root, RELEASE_DIR);
  out = path.resolve(root, out || (testCopy ? 'build/test-copy' : RELEASE_DIR));
  const rel = path.relative(root, out).split(path.sep).join('/');
  if (!rel.startsWith('build/') || path.isAbsolute(rel)) {
    throw new Error(`Refusing to write ${out}: the build only writes to a folder inside build/ in this project (default ${RELEASE_DIR}).`);
  }
  if (testCopy && (out === release || out.startsWith(release + path.sep))) throw new Error(`Refusing to write a test copy to ${RELEASE_DIR}, the folder that gets published.`);
  if (!testCopy) {
    if (analyticsConfig !== SITE_ANALYTICS || leads !== undefined) throw new Error('Changed settings are for test copies only (--test-copy).');
    const dirty = unsaved(root);
    if (dirty) {
      const lines = dirty.split('\n');
      throw new Error(`Stopped: ${lines.length} uncommitted change(s) in the files a release is built from. Commit them first, or use --test-copy for a copy that is never published.\n` + lines.slice(0, 10).join('\n'));
    }
  }

  // Read as text, so a build never runs the form code.
  const leadConfig = fs.existsSync(path.join(src, 'lead-config.mjs')) ? fs.readFileSync(path.join(src, 'lead-config.mjs'), 'utf8') : '';
  const turnstile = /^export const TURNSTILE_SITE_KEY\s*=\s*['"][^'"]+['"]/m.test(leadConfig);
  const leadsOn = leads ?? /^export const LEADS_ENABLED\s*=\s*true\b/m.test(leadConfig);
  const tagsOn = anyId(analyticsIds(analyticsConfig));
  const preview = gtmPreview && !!analyticsIds(analyticsConfig).gtm;
  // The tools that run on one route; analyticsSources() turns this into CSP origins.
  const toolsFor = (route) => (tagsOn ? { ...pageTags(analyticsConfig, route), gtmPreview: preview } : {});
  const today = new Date().toISOString().slice(0, 10);

  const listed = approvedRoutes(path.join(root, MANIFEST_CSV));
  for (const r of listed) {
    if (EXCLUDED.test(r) || SAMPLES.test(r)) throw new Error(`Route manifest approves a design-history or sample route: ${r}`);
    if (!fs.existsSync(path.join(src, r, 'index.html'))) throw new Error(`Approved route has no page: ${r}`);
  }

  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(src, out, {
    recursive: true,
    // Design-history pages are dropped, but their stylesheets stay: some live pages still load them.
    // Sample events, sample trainings and the staff QR sheet go with all their files.
    filter: (p) => {
      const r = '/' + path.relative(src, p).split(path.sep).join('/');
      return !SAMPLES.test(r) && !(path.basename(p) === 'index.html' && EXCLUDED.test(r)) && !UNUSED.includes(r.slice(1));
    },
  });
  // A preview sitemap or host file left in dist/ must not leak into the production copy.
  for (const f of ['sitemap.xml', 'llms.txt', '_redirects', '_headers', 'robots.txt', 'redirects.json']) fs.rmSync(path.join(out, f), { force: true });

  const routes = [];
  const files = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      files.push(p);
      if (e.name === 'index.html') {
        const r = path.relative(out, dir).split(path.sep).join('/');
        routes.push(r ? '/' + r + '/' : '/');
      }
    }
  })(out);

  // Every page goes through the same steps; 404.html is a page that is never listed.
  const pages = routes.map((route) => ({ route, file: path.join(out, route, 'index.html') }));
  if (fs.existsSync(path.join(out, '404.html'))) pages.push({ route: '/404.html', file: path.join(out, '404.html') });
  const analytics = {}; // union of every page's tools, for the site-wide header
  for (const { route, file } of pages) {
    let h = applyAgentAccounts(fs.readFileSync(file, 'utf8')); // agent account links: live address, or left out while off
    h = h.replace(/<!--[\s\S]*?-->/g, ''); // internal launch notes and generator markers never ship
    if (/^\/realtors\/(events|training)\/$/.test(route)) h = dropSamples(h);
    if (listed.has(route)) h = setCanonical(dropNoindex(h), ORIGIN + route); // the rest keep noindex until the manifest says otherwise
    const csp = (change) => { h = h.replace(CSP_META, (m, a, policy, b) => a + change(policy) + b); };

    if (leadsOn && !/<script[^>]*src="\/lead-capture\.mjs"/.test(h)) {
      h = h.replace('</head>', '<script type="module" src="/lead-capture.mjs"></script>\n</head>');
      csp((c) => allow(c, 'script-src', "'self'"));
    }
    // Leads go to the same-origin /api/lead function. Without this the browser blocks every one once forms go on.
    if (hasLeadForm(h)) {
      csp((c) => allow(allow(c, 'connect-src', "'self'"), 'form-action', "'self'"));
      if (turnstile) csp((c) => allow(allow(c, 'script-src', TURNSTILE_ORIGIN), 'frame-src', TURNSTILE_ORIGIN));
    }
    // With an analytics or ad ID set: Cookie settings on every page, and the matching origins in each page's CSP.
    if (tagsOn) {
      const tools = toolsFor(route);
      for (const k of [...TOOL_KEYS, 'gtmPreview']) if (tools[k]) analytics[k] = tools[k];
      csp((c) => {
        // consent.mjs and consent.css are Summit's own files; two pages had no script-src at all.
        c = allow(allow(c, 'script-src', "'self'"), 'style-src', "'self'");
        for (const [directive, list] of Object.entries(analyticsSources(tools))) for (const s of list) c = allow(c, directive, s);
        return c;
      });
      if (!/<script[^>]*src="\/consent\.mjs"/.test(h)) {
        h = h.replace('</head>', '<link rel="stylesheet" href="/consent.css"><script type="module" src="/consent.mjs"></script>\n</head>');
      }
    }
    fs.writeFileSync(file, h);
  }

  // Nothing that ships may use a file or page that was left out.
  for (const f of files.filter((x) => /\.(html|css|mjs|js)$/.test(x))) {
    const text = fs.readFileSync(f, 'utf8');
    const name = path.relative(out, f).split(path.sep).join('/');
    for (const u of UNUSED) if (text.includes(path.posix.basename(u))) throw new Error(`${name} uses ${u}, which the build leaves out. Take it off UNUSED in tools/build-production.mjs.`);
    if (!name.endsWith('.html')) continue;
    for (const [, href] of text.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
      if (SAMPLES.test(href) || (EXCLUDED.test(href) && href.endsWith('/'))) throw new Error(`${name} links to ${href}, which the build leaves out.`);
    }
  }

  const keep = routes.filter((r) => listed.has(r)).sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));
  // The later of the page's own date and its last commit.
  const lastmod = (r) => {
    const own = (fs.readFileSync(path.join(out, r, 'index.html'), 'utf8').match(/"dateModified":"(\d{4}-\d{2}-\d{2})"/) || [])[1] || '';
    let saved = '';
    try { saved = execFileSync('git', ['log', '-1', '--format=%cs', '--', path.join(src, r, 'index.html')], { encoding: 'utf8', cwd: root }).trim(); } catch { saved = ''; }
    return [own, saved].sort().at(-1) || today;
  };
  fs.writeFileSync(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    keep.map((r) => `  <url><loc>${ORIGIN}${r}</loc><lastmod>${lastmod(r)}</lastmod></url>`).join('\n') + '\n</urlset>\n');
  fs.writeFileSync(path.join(out, 'llms.txt'), llmsTxt(out, path.join(root, MANIFEST_CSV)).text);

  // ---- Security and crawler files (policy: tools/security/site-policy.mjs) ----
  fs.writeFileSync(path.join(out, 'robots.txt'), robotsTxt());
  fs.writeFileSync(path.join(out, 'ai.txt'), aiTxt());
  fs.mkdirSync(path.join(out, '.well-known'), { recursive: true });
  fs.writeFileSync(path.join(out, '.well-known', 'security.txt'), securityTxt());
  // Browsers enforce these and each page's meta CSP. The header CSP is site-wide, so it carries the union of
  // every page's tools; each page's meta CSP narrows it.
  fs.writeFileSync(path.join(out, '_headers'), headersFile({ hsts, turnstile, analytics }));

  // ---- Redirects: old-site map (docs/launch/redirects.csv), checked before anything is written ----
  const redirectRows = readCsv(path.join(root, REDIRECTS_CSV));
  const crawl = readCsv(path.join(root, CRAWL_CSV)).filter((c) => OLD_PAGE.test(c.status));
  const problems = validate(redirectRows, { routes: new Set(routes), crawl, dist: out });
  if (problems.length) throw new Error('Redirect map problems:\n' + problems.join('\n'));
  fs.writeFileSync(path.join(out, '_redirects'), redirectsFile(redirectRows));
  fs.writeFileSync(path.join(out, 'redirects.json'), redirectsJson(redirectRows));

  return { out: rel, routes, keep, hsts, turnstile, leads: leadsOn, testCopy, tools: TOOL_KEYS.filter((k) => analytics[k]), gtmPreview: preview, redirects: redirectRows.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const flag = (name) => (args.find((a) => a.startsWith('--' + name + '=')) || '').split('=').slice(1).join('=');
  const config = flag('analytics-config');
  try {
    const r = build({
      out: args.find((a) => !a.startsWith('--')), hsts: flag('hsts') || 'off', testCopy: args.includes('--test-copy'), gtmPreview: args.includes('--gtm-preview'),
      ...(config ? { analyticsConfig: await import(pathToFileURL(path.resolve(config)).href) } : {}),
    });
    console.log(`${r.out}${r.testCopy ? ' (TEST COPY, never publish)' : ''}: ${r.routes.length} pages, ${r.keep.length} indexable and in sitemap; ${r.redirects} old URLs mapped; HSTS ${r.hsts}; forms ${r.leads ? 'ON' : 'off'}; Turnstile CSP ${r.turnstile ? 'ON' : 'off'}; analytics ${r.tools.length ? r.tools.join('+') + (r.gtmPreview ? ' (GTM PREVIEW ORIGINS)' : '') : 'off'}`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
