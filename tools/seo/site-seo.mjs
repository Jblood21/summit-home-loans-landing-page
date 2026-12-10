// Adds canonical, social-share tags and one JSON-LD graph to every page in dist/.
// Idempotent: everything it writes sits between <!-- summit-seo --> and <!-- /summit-seo -->.
// Only facts already on the page (or the verified business details in the footer) go into schema.
// Usage: node tools/seo/site-seo.mjs [dist]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const ORIGIN = 'https://summithomeloans.com';
export const HISTORY = /^\/(homepage-options|city-creek-examples|rocket-examples)\//;
const BUSINESS_ID = ORIGIN + '/#business';
const WEBSITE_ID = ORIGIN + '/#website';
export const SHARE_IMAGE = '/images/share/summit-share.jpg';

export const business = {
  '@type': 'FinancialService',
  '@id': BUSINESS_ID,
  name: 'Summit Home Loans',
  legalName: 'Summit Home Loans LLC',
  url: ORIGIN + '/',
  logo: ORIGIN + '/images/summit-logo.svg',
  image: ORIGIN + SHARE_IMAGE,
  telephone: '+1-801-855-8535',
  identifier: { '@type': 'PropertyValue', propertyID: 'NMLS', value: '1790749' },
  address: { '@type': 'PostalAddress', streetAddress: '375 N Main St, Suite 201', addressLocality: 'Kaysville', addressRegion: 'UT', postalCode: '84037', addressCountry: 'US' },
  hasMap: 'https://www.google.com/maps/search/?api=1&query=Summit+Home+Loans%2C+375+N+Main+St%2C+Kaysville%2C+UT&query_place_id=ChIJv_x7yxgBU4cRoQVE50A9PyE',
  areaServed: ['Davis County', 'Weber County', 'Morgan County', 'Box Elder County', 'Cache County'].map((name) => ({ '@type': 'AdministrativeArea', name: name + ', Utah' })),
  knowsAbout: ['Mortgage loans', 'FHA loans', 'VA loans', 'USDA loans', 'Conventional loans', 'Jumbo loans', 'Reverse mortgages', 'Refinancing', 'Down payment assistance', 'First-time home buyers'],
};

const decode = (s) => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|’/g, '’')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const jsonForHtml = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

export function listPages(dist) {
  const out = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p); else if (e.name === 'index.html') out.push(p);
    }
  })(dist);
  return out.map((file) => {
    const rel = path.relative(dist, path.dirname(file)).split(path.sep).join('/');
    return { file, route: rel ? '/' + rel + '/' : '/' };
  }).sort((a, b) => a.route.localeCompare(b.route));
}

export function pageFacts(html) {
  const title = decode((html.match(/<title>([\s\S]*?)<\/title>/) || [])[1]);
  const description = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1]);
  const h1 = decode((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]);
  const checked = (html.match(/Last checked <time datetime="(\d{4}-\d\d-\d\d)"/) || html.match(/Updated <time datetime="(\d{4}-\d\d-\d\d)"/) || [])[1];
  const existing = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .filter((m) => !m[0].includes('data-summit-seo')).map((m) => { try { return JSON.parse(m[1]); } catch { return null; } }).filter(Boolean);
  const types = new Set(existing.flatMap((x) => [x['@type'], ...(x['@graph'] ?? []).map((g) => g['@type'])]).flat());
  return { title, description, h1, checked, types };
}

// Visible FAQs: <details><summary>Question</summary><div|p>Answer…</details> inside a FAQ-like section.
export function visibleFaqs(html) {
  const faqs = [];
  const sections = [...html.matchAll(/<section[^>]*class="[^"]*(?:buyer-faq|city-faq|faq)[^"]*"[\s\S]*?<\/section>/g)].map((m) => m[0]);
  for (const s of sections) {
    for (const m of s.matchAll(/<details[^>]*>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)) {
      const q = decode(m[1]);
      const answer = decode([...m[2].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((p) => p[1]).join(' '));
      if (q.endsWith('?') && answer) faqs.push({ q, a: answer });
    }
  }
  return faqs;
}

function crumbs(route, names) {
  const parts = route.split('/').filter(Boolean);
  const list = [{ name: 'Summit Home Loans', item: ORIGIN + '/' }];
  let at = '/';
  for (const part of parts) {
    at += part + '/';
    // Only addresses that have a page. Team profiles sit under the team page, which has its own address.
    if (at === '/team_member/') { list.push({ name: names.get('/about-us/team/'), item: ORIGIN + '/about-us/team/' }); continue; }
    if (!names.has(at)) continue;
    list.push({ name: names.get(at), item: ORIGIN + at });
  }
  return { '@type': 'BreadcrumbList', '@id': ORIGIN + route + '#breadcrumb', itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })) };
}

const LOAN_ROUTES = {
  '/mortgage-loans/fha-loans/': 'FHA loan', '/mortgage-loans/conventional-loans/': 'Conventional loan',
  '/mortgage-loans/usda-loans/': 'USDA loan', '/mortgage-loans/jumbo-loans/': 'Jumbo loan',
  '/mortgage-loans/high-balance-loans/': 'High-balance loan', '/mortgage-loans/construction-loans/': 'Construction loan',
  '/mortgage-loans/doctor-loans/': 'Physician mortgage loan', '/mortgage-loans/commercial-loans/': 'Commercial real estate loan',
  '/va-home-loans/': 'VA home loan', '/reverse-mortgage/': 'Reverse mortgage (HECM)', '/refinance/': 'Mortgage refinance',
};

export function buildGraph({ route, facts, html, names, isHome, hadBusiness = false }) {
  const url = ORIGIN + route;
  const graph = [];
  const page = {
    '@type': route === '/about/' || route === '/about-us/team/' ? 'AboutPage' : route.startsWith('/team_member/') ? 'ProfilePage' : 'WebPage',
    '@id': url + '#webpage', url, name: facts.title, description: facts.description || undefined,
    isPartOf: { '@id': WEBSITE_ID }, publisher: { '@id': BUSINESS_ID }, inLanguage: 'en-US',
    primaryImageOfPage: { '@type': 'ImageObject', url: ORIGIN + SHARE_IMAGE },
  };
  if (facts.checked) page.dateModified = facts.checked;
  if (!facts.types.has('BreadcrumbList') && !isHome) { const b = crumbs(route, names); graph.push(b); page.breadcrumb = { '@id': b['@id'] }; }
  graph.push(page);
  if (isHome) graph.push({ '@type': 'WebSite', '@id': WEBSITE_ID, url: ORIGIN + '/', name: 'Summit Home Loans', publisher: { '@id': BUSINESS_ID }, inLanguage: 'en-US' });
  // Full business node on the home, about, team and contact-type pages. Elsewhere a compact node with the same @id,
  // because search engines don't follow @id references across pages.
  if (isHome || /^\/(about|about-us\/team|client-help|licensing|reviews)\/$/.test(route)) graph.push({ ...business, '@type': 'FinancialService' });
  else {
    const { '@id': id, name, url, telephone, address, identifier } = business;
    graph.push({ '@type': 'FinancialService', '@id': id, name, url, telephone, address, identifier });
  }

  if (route.startsWith('/team_member/')) {
    const profile = html.slice(html.indexOf('<h1'));
    const job = decode((profile.match(/<\/h1>\s*<p>([\s\S]*?)<\/p>/) || [])[1]);
    const nmls = (profile.match(/NMLS #(\d{4,8})/) || [])[1];
    const photo = (html.match(/<img class="roster-photo" src="([^"]+)"/) || [])[1];
    const sameAs = [...(html.match(/<ul class="advisor-social"[\s\S]*?<\/ul>/) || [''])[0].matchAll(/href="(https:[^"]+)"/g)].map((m) => m[1]);
    graph.push({
      '@type': 'Person', '@id': url + '#person', name: facts.h1, url, jobTitle: job || undefined,
      worksFor: { '@id': BUSINESS_ID }, image: photo ? ORIGIN + photo : undefined, sameAs: sameAs.length ? sameAs : undefined,
      identifier: nmls ? { '@type': 'PropertyValue', propertyID: 'NMLS', value: nmls } : undefined,
    });
    page.mainEntity = { '@id': url + '#person' };
  }
  if (LOAN_ROUTES[route]) {
    graph.push({ '@type': 'LoanOrCredit', '@id': url + '#loan', name: LOAN_ROUTES[route], url, provider: { '@id': BUSINESS_ID },
      areaServed: { '@type': 'State', name: 'Utah' }, description: facts.description || undefined });
    page.about = { '@id': url + '#loan' };
  }
  // Learn articles with a visible byline get an Article node. Author, NMLS and dates come only from the visible byline.
  const byline = /^\/learn\/[^/]+\/$/.test(route) && (html.match(/<p class="learn-byline">([\s\S]*?)<\/p>/) || [])[1];
  if (byline) {
    const who = byline.match(/<a[^>]*href="(\/team_member\/[^"]+)"[^>]*>([^<]+)<\/a>/);
    const nmls = (byline.match(/NMLS #(\d{4,8})/) || [])[1];
    graph.push({ '@type': 'Article', '@id': url + '#article', headline: facts.h1, description: facts.description || undefined, url,
      mainEntityOfPage: { '@id': url + '#webpage' }, datePublished: facts.checked, dateModified: facts.checked, inLanguage: 'en-US',
      image: ORIGIN + SHARE_IMAGE, publisher: { '@id': BUSINESS_ID },
      author: who ? { '@type': 'Person', name: decode(who[2]), url: ORIGIN + who[1], worksFor: { '@id': BUSINESS_ID },
        identifier: nmls ? { '@type': 'PropertyValue', propertyID: 'NMLS', value: nmls } : undefined } : { '@id': BUSINESS_ID } });
    page.mainEntity = { '@id': url + '#article' };
  }
  const faqs = visibleFaqs(html);
  if (faqs.length && !facts.types.has('FAQPage')) {
    graph.push({ '@type': 'FAQPage', '@id': url + '#faq', url, isPartOf: { '@id': url + '#webpage' },
      mainEntity: faqs.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  }
  return { '@context': 'https://schema.org', '@graph': graph.map((n) => JSON.parse(JSON.stringify(n))) };
}

export function headBlock({ route, facts, graph }) {
  const url = ORIGIN + route;
  const title = facts.title.replace(/\s*\|\s*Summit Home Loans$/, '') || 'Summit Home Loans';
  const tags = [
    `<link rel="canonical" href="${attr(url)}">`,
    `<meta property="og:type" content="${route === '/' ? 'website' : 'article'}">`,
    `<meta property="og:site_name" content="Summit Home Loans">`,
    `<meta property="og:title" content="${attr(title)}">`,
    facts.description && `<meta property="og:description" content="${attr(facts.description)}">`,
    `<meta property="og:url" content="${attr(url)}">`,
    `<meta property="og:image" content="${ORIGIN + SHARE_IMAGE}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="Summit Home Loans, Kaysville, Utah">`,
    `<meta property="og:locale" content="en_US">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${attr(title)}">`,
    facts.description && `<meta name="twitter:description" content="${attr(facts.description)}">`,
    `<meta name="twitter:image" content="${ORIGIN + SHARE_IMAGE}">`,
    `<meta name="format-detection" content="telephone=no">`,
    `<script type="application/ld+json" data-summit-seo>${jsonForHtml(graph)}</script>`,
  ].filter(Boolean);
  return '<!-- summit-seo -->' + tags.join('') + '<!-- /summit-seo -->';
}

export function stripBlock(html) {
  return html.replace(/<!-- summit-seo -->[\s\S]*?<!-- \/summit-seo -->/g, '');
}

export function run(dist = 'dist') {
  const pages = listPages(dist);
  const names = new Map();
  for (const p of pages) {
    const f = pageFacts(fs.readFileSync(p.file, 'utf8'));
    names.set(p.route, (f.h1 || f.title.replace(/\s*\|.*$/, '')).slice(0, 80));
  }
  let changed = 0;
  for (const p of pages) {
    if (HISTORY.test(p.route)) continue;
    const before = fs.readFileSync(p.file, 'utf8');
    // Fold an older stand-alone business block into the single graph (same @id, verified details).
    let hadBusiness = false;
    const html = stripBlock(before).replace(/<script type="application\/ld\+json">(\{[^<]*?"@id":"https:\/\/summithomeloans\.com\/#business"[^<]*?)<\/script>/g, (m, j) => {
      try { const o = JSON.parse(j); if (o['@type'] === 'FinancialService' && !o['@graph']) { hadBusiness = true; return ''; } } catch {}
      return m;
    });
    const facts = pageFacts(html);
    const graph = buildGraph({ route: p.route, facts, html, names, isHome: p.route === '/', hadBusiness });
    const block = headBlock({ route: p.route, facts, graph });
    const after = html.replace(/<\/title>/, '</title>' + block);
    if (after !== before) { fs.writeFileSync(p.file, after); changed++; }
  }
  return { pages: pages.length, changed };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(run(process.argv[2] || 'dist'));
}
