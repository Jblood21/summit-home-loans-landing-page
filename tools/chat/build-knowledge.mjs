// Builds the knowledge files for the HighLevel Conversation AI chat bot.
//
// Reads the private preview site in dist/, keeps only the readable page content
// (no navigation, footer, forms, quote tools or sample rate output), and writes
// one markdown file per topic to docs/chat/knowledge/, each with its source URLs.
//
//   node tools/chat/build-knowledge.mjs            (writes docs/chat/knowledge/)
//   node tools/chat/build-knowledge.mjs --check    (builds in memory, reports, writes nothing)
//
// No dependencies. Safe to rerun: it replaces the generated files and nothing else.
// Never paste these files into HighLevel without rereading them: dist/ is the source
// of truth, and a page that changed since the last build changes what the bot says.

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {applyAgentAccounts} from '../agent-accounts.mjs';

export const ORIGIN = 'https://summithomeloans.com';
// Preview and experiment pages: never part of the bot's knowledge.
export const SKIP = /^\/(homepage-options|city-creek-examples|rocket-examples)\//;
// Pages with nothing the bot should use: demo calendar, Realtor sign-in screen, site map.
export const SKIP_EXACT = new Set(['/booking-preview/', '/realtors/sign-in/', '/sitemap/']);
// Realtor events and training pages show sample events (Dec 2026). Leave them out until
// Alan confirms real dates, or the bot would announce a sample event as real.
export const SKIP_SECTIONS = /^\/realtors\/(events|training|qr-sheet)\//;
// Target size per knowledge file. HighLevel doesn't publish a character limit for
// Conversation AI knowledge; smaller, single-topic files retrieve more precisely.
export const MAX_CHARS = 18000;

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..', '..');

const ENTITIES = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–', hellip: '…', middot: '·', copy: '©', reg: '®', trade: '™', times: '×', rarr: '→', larr: '←', bull: '•', deg: '°', frac12: '½'};
export function decode(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z0-9]+);/gi, (m, n) => (n in ENTITIES ? ENTITIES[n] : m));
}

// Remove whole elements, including nested copies of the same tag.
function dropElements(html, tag, once = false) {
  const open = new RegExp(`<${tag}\\b[^>]*>`, 'i');
  let out = html;
  for (let guard = 0; guard < 500; guard++) {
    const m = open.exec(out);
    if (!m) break;
    const start = m.index;
    let depth = 1;
    const re = new RegExp(`<${tag}\\b[^>]*>|</${tag}\\s*>`, 'gi');
    re.lastIndex = start + m[0].length;
    let end = out.length;
    let t;
    while ((t = re.exec(out))) {
      depth += t[0][1] === '/' ? -1 : 1;
      if (depth === 0) { end = t.index + t[0].length; break; }
    }
    out = out.slice(0, start) + ' ' + out.slice(end);
    if (once) break;
  }
  return out;
}

// Remove elements by a class or attribute marker on their opening tag (e.g. hidden sample output).
function dropMarked(html, marker) {
  const re = new RegExp(`<([a-z0-9]+)\\b[^>]*${marker}[^>]*>`, 'i');
  let out = html;
  for (let guard = 0; guard < 200; guard++) {
    const m = re.exec(out);
    if (!m) break;
    const tag = m[1].toLowerCase();
    if (['img', 'input', 'br', 'hr', 'meta', 'link', 'source'].includes(tag)) { out = out.slice(0, m.index) + out.slice(m.index + m[0].length); continue; }
    const rest = dropElements(out.slice(m.index), tag, true);
    out = out.slice(0, m.index) + rest;
  }
  return out;
}

export function pageInfo(html) {
  const title = decode((html.match(/<title>([^<]*)<\/title>/i) || [, ''])[1]).replace(/\s*\|\s*Summit Home Loans\s*$/i, '').trim();
  const description = decode((html.match(/<meta name="description" content="([^"]*)"/i) || [, ''])[1]).trim();
  const h1 = decode(((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [, ''])[1]).replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  const crumb = decode(((html.match(/<a class="crumb"[^>]*>([\s\S]*?)<\/a>/i) || [, ''])[1]).replace(/<[^>]+>/g, '')).trim();
  return {title, description, h1, crumb};
}

const NOISE = [
  /^details$/i, /^close$/i, /^official information$/i, /^watch on youtube$/i, /^▶/, /^back$/i, /^continue$/i,
  /^enable javascript/i, /^step \d of \d/i, /^\d+% complete$/i, /^(learn|loan options|davis county|weber county|morgan county|box elder county|cache county)$/i,
];

// Clean main-content HTML into markdown-ish text.
export function htmlToText(html) {
  let h = (html.match(/<main\b[\s\S]*<\/main>/i) || [null])[0];
  if (!h) {
    h = (html.match(/<body\b[\s\S]*<\/body>/i) || [html])[0];
    for (const t of ['header', 'footer', 'nav']) h = dropElements(h, t);
  }
  h = h.replace(/<!--[\s\S]*?-->/g, ' ');
  // Quote and calculator forms are dropped below, but their "sample only" notice must
  // survive: without it, a heading like "Customize your live rate quote" reads as real pricing.
  h = h.replace(/<form\b[^>]*>([\s\S]*?)<\/form>/gi, (m, inner) => {
    const note = (inner.match(/<p\b[^>]*>(?:(?!<\/p>)[\s\S])*?(?:sample|hypothetical)(?:(?!<\/p>)[\s\S])*?<\/p>/i) || [''])[0];
    return note ? `<p>${note.replace(/<[^>]+>/g, '')}</p>` : ' ';
  });
  for (const t of ['script', 'style', 'svg', 'template', 'noscript', 'form', 'dialog', 'button', 'select', 'output', 'figure', 'iframe', 'video', 'canvas', 'nav']) h = dropElements(h, t);
  // Hidden blocks and the sample rate/quote result panels.
  h = dropMarked(h, '\\shidden(?=[\\s>=])');
  h = dropMarked(h, 'aria-hidden="true"');
  h = dropMarked(h, 'class="[^"]*(?:quote-result|sample-result|rate-result|comparison-result|crumb|hero-call|resource-hero-actions|home-city-credits)[^"]*"');
  // Keep email addresses and phone numbers that only live in a link's href.
  const fmtTel = (t) => { const d = t.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : t; };
  h = h
    .replace(/<a\b[^>]*href="mailto:([^"?]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi, (m, addr, txt) => (txt.includes(addr) ? txt : `${txt} (${addr})`))
    .replace(/<a\b[^>]*href="tel:([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (m, tel, txt) => (/\d{3}.?\d{4}/.test(txt) ? txt : `${txt} (${fmtTel(tel)})`));
  h = h
    .replace(/<h1\b[^>]*>/gi, '\n\n## ').replace(/<h2\b[^>]*>/gi, '\n\n### ').replace(/<h3\b[^>]*>/gi, '\n\n#### ').replace(/<h[4-6]\b[^>]*>/gi, '\n\n##### ')
    .replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<summary\b[^>]*>/gi, '\n\nQ: ').replace(/<\/summary>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<tr\b[^>]*>/gi, '\n').replace(/<\/t[hd]>/gi, ' | ').replace(/<caption\b[^>]*>/gi, '\nTable: ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(p|div|section|article|details|ul|ol|table|tbody|thead|dl|dt|dd|blockquote|figcaption|caption|aside|header|footer)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  h = decode(h).replace(/\(opens in a new tab\)/gi, '').replace(/\u00a0/g, ' ');
  const lines = [];
  for (let line of h.split('\n')) {
    line = line.replace(/[ \t]+/g, ' ').replace(/\s+\|\s*$/, '').trim();
    if (/^-\s*$/.test(line) || /^Q:\s*$/.test(line)) continue;
    if (!line) { if (lines.length && lines[lines.length - 1] !== '') lines.push(''); continue; }
    if (NOISE.some((r) => r.test(line.replace(/^[-#Q:\s]+/, '')))) continue;
    if (lines.length && lines[lines.length - 1] === line) continue;
    lines.push(line);
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// Anything that reads like a live rate, APR or payment figure must never reach the bot.
export const RATE_LIKE = /\b\d{1,2}\.\d{2,3}\s?%\s*(?:APR|interest|rate|fixed)|\bAPR\s*(?:of\s*)?\d{1,2}\.\d{1,3}\s?%|\$\s?[\d,]+(?:\.\d\d)?\s*(?:\/|per)\s*(?:mo|month)\b/i;

export function routeOf(distDir, file) {
  const r = path.relative(distDir, path.dirname(file)).split(path.sep).join('/');
  return r ? '/' + r + '/' : '/';
}

export function listPages(distDir) {
  const pages = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, {withFileTypes: true})) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'index.html') pages.push(p);
    }
  })(distDir);
  return pages.map((f) => ({file: f, route: routeOf(distDir, f)})).filter((p) => !SKIP.test(p.route) && !SKIP_EXACT.has(p.route) && !SKIP_SECTIONS.test(p.route)).sort((a, b) => a.route.localeCompare(b.route));
}

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Which topic file a page belongs to.
export function topicFor(route, info) {
  const fixed = [
    [/^\/$|^\/about\/$|^\/get-started\/$|^\/reviews\/$/, 'summit-about-and-contact', 'About Summit Home Loans, how to reach us, getting started'],
    [/^\/about-us\/team\/$|^\/team_member\//, 'summit-team', 'The Summit team'],
    [/^\/client-help\/$/, 'current-clients-help', 'Help for current Summit clients'],
    [/^\/(licensing|disclosures)\/$/, 'licensing-and-disclosures', 'Licensing, states and disclosures'],
    [/^\/(privacy-policy|terms-and-conditions|document-retention|accessibility)\/$/, 'policies', 'Privacy, terms, document retention and accessibility'],
    [/^\/(buy|buyer-prep|first-time-buyers|home-buying-guide|buyer-resources)\/$/, 'buying-a-home', 'Buying a home and first-time buyers'],
    [/^\/(home-plan|affordability|tools)\/$/, 'planning-tools', 'Home Plan, affordability and calculators'],
    [/^\/buy-before-you-sell\/$/, 'buy-before-you-sell', 'Buying before you sell'],
    [/^\/(mortgage-rates|rate-assumptions|quote-review|compare-loan-estimates)\/$/, 'quotes-and-loan-estimates', 'How quotes work, quote review and comparing Loan Estimates (no live rates)'],
    [/^\/(loan-options|mortgage-loans\/[^/]+)\/$/, 'loan-programs', 'Loan programs Summit can help with'],
    [/^\/va-home-loans\/$/, 'va-home-loans', 'VA home loans'],
    [/^\/reverse-mortgage\/$/, 'reverse-mortgage', 'Reverse mortgages (HECM)'],
    [/^\/refinance\/$/, 'refinance', 'Refinancing'],
    [/^\/invest\/$/, 'rental-property', 'Rental and investment property'],
    [/^\/realtors\/(?:appraisal-prep\/)?$/, 'for-realtors', 'For real estate agents'],
    [/^\/learn\/$/, 'learn-index', 'Guides index'],
  ];
  for (const [re, id, title] of fixed) if (re.test(route)) return {id, title};
  let m = route.match(/^\/learn\/([^/]+)\/$/);
  if (m) return {id: 'guide-' + m[1], title: 'Guide: ' + (info.h1 || info.title)};
  m = route.match(/^\/utah\/([^/]+-county)\/$/);
  if (m) {
    const county = m[1].split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
    return {id: 'utah-' + m[1], title: `Utah: ${county} overview`};
  }
  m = route.match(/^\/utah\/([^/]+)\/$/);
  if (m) {
    // One file per city, named with its county so the files sort together.
    const county = /county/i.test(info.crumb) ? info.crumb : 'Northern Utah';
    const city = (info.h1.match(/in\s+(.+?),\s*Utah/i) || [, m[1]])[1];
    return {id: `utah-${slug(county)}-${m[1]}`, title: `Utah: ${city} (${county}) city guide`};
  }
  if (route === '/utah/') return {id: 'utah-overview', title: 'Northern Utah overview'};
  return {id: 'other-' + slug(route) || 'other', title: info.title || route};
}

// Team pages: keep name, role, NMLS and bio, but none of the booking/contact UI text.
function trimTeam(text) {
  return text.split('\n').filter((l) => !/^(Meet the Summit team|Ask a Question|Ask a question|Contact \w+|Call the Summit office|Call Summit|Call to set a time|Email \w+|Call us to choose a time.*|Email Summit|Try booking preview|Get office directions|Sample calendar|LinkedIn|Facebook|Instagram|YouTube|TikTok|Play .* introduction|Watch .* on YouTube|Meet with \w+|See how to choose a time.*|Email the Summit team with your question.*)$/i.test(l.replace(/^[-#\s]+/, ''))).join('\n').replace(/\n{3,}/g, '\n\n');
}

export function buildKnowledge(distDir, {date = new Date().toISOString().slice(0, 10)} = {}) {
  const topics = new Map();
  for (const {file, route} of listPages(distDir)) {
    const html = applyAgentAccounts(fs.readFileSync(file, 'utf8')); // no agent account text while accounts are switched off
    const info = pageInfo(html);
    let text = htmlToText(html);
    if (route.startsWith('/team_member/')) text = trimTeam(text);
    if (!text) continue;
    const t = topicFor(route, info);
    if (!topics.has(t.id)) topics.set(t.id, {id: t.id, title: t.title, pages: []});
    topics.get(t.id).pages.push({route, url: ORIGIN + route, info, text});
  }
  const files = [];
  for (const t of [...topics.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    // Split into parts at page boundaries, then at headings, to stay under MAX_CHARS.
    const blocks = [];
    for (const p of t.pages) {
      const head = `\n\n---\n\nSource: ${p.url}\n${p.info.description ? 'Page summary: ' + p.info.description + '\n' : ''}`;
      const body = p.text;
      if (head.length + body.length <= MAX_CHARS - 1500) { blocks.push({url: p.url, text: head + '\n' + body}); continue; }
      const sections = body.split(/\n(?=### )/);
      let cur = head + '\n';
      for (const s of sections) {
        if (cur.length + s.length > MAX_CHARS - 1500 && cur.length > head.length + 1) { blocks.push({url: p.url, text: cur}); cur = head + '(continued)\n\n'; }
        cur += (cur.endsWith('\n') ? '' : '\n') + s + '\n';
      }
      blocks.push({url: p.url, text: cur});
    }
    const parts = [];
    let cur = [];
    let len = 0;
    for (const b of blocks) {
      if (len + b.text.length > MAX_CHARS - 1000 && cur.length) { parts.push(cur); cur = []; len = 0; }
      cur.push(b); len += b.text.length;
    }
    if (cur.length) parts.push(cur);
    parts.forEach((blocksOfPart, i) => {
      const name = parts.length > 1 ? `${t.id}-${i + 1}.md` : `${t.id}.md`;
      const urls = [...new Set(blocksOfPart.map((b) => b.url))];
      const header = `# ${t.title}${parts.length > 1 ? ` (part ${i + 1} of ${parts.length})` : ''}\n\nSummit Home Loans LLC, NMLS #1790749, Kaysville, Utah. Text taken from summithomeloans.com pages on ${date}. The pages are the source of truth; link the visitor to the source page when it helps.\n\nSources:\n${urls.map((u) => '- ' + u).join('\n')}\n`;
      files.push({name, title: t.title, urls, content: (header + blocksOfPart.map((b) => b.text).join('')).replace(/\n{3,}/g, '\n\n').trim() + '\n'});
    });
  }
  return files;
}

export function indexFile(files, date) {
  const rows = files.map((f) => `| ${f.name} | ${f.title} | ${f.content.length.toLocaleString('en-US')} | ${f.urls.length} |`).join('\n');
  return `# Knowledge files for the Summit chat assistant\n\nGenerated ${date} by \`node tools/chat/build-knowledge.mjs\` from the pages in \`dist/\`. Don't edit these files by hand: change the page, then rebuild. Preview and experiment pages (homepage-options, city-creek-examples, rocket-examples), the demo booking page, the Realtor sign-in screen and the site map are left out. Quote forms, sample rate output and hidden blocks are stripped, so no sample rate, APR or payment figure reaches the bot.\n\nTo load: in HighLevel, AI Agents > Knowledge Base, add each file (paste as text, or save as .docx/.pdf if the upload asks for those formats). Leave this README out. Re-run the simulation set after every rebuild.\n\n| File | Topic | Characters | Pages |\n|---|---|---|---|\n${rows}\n`;
}

function main() {
  const check = process.argv.includes('--check');
  const date = new Date().toISOString().slice(0, 10);
  const files = buildKnowledge(path.join(ROOT, 'dist'), {date});
  const bad = files.filter((f) => RATE_LIKE.test(f.content));
  if (check) {
    for (const f of files) console.log(`${f.content.length.toString().padStart(7)}  ${f.name}`);
  } else {
    const out = path.join(ROOT, 'docs', 'chat', 'knowledge');
    fs.mkdirSync(out, {recursive: true});
    for (const old of fs.readdirSync(out)) if (old.endsWith('.md')) fs.unlinkSync(path.join(out, old));
    for (const f of files) fs.writeFileSync(path.join(out, f.name), f.content);
    fs.writeFileSync(path.join(out, 'README.md'), indexFile(files, date));
    console.log(`Wrote ${files.length} knowledge files to ${path.relative(ROOT, out)}`);
  }
  if (bad.length) { console.error('Rate-like text found in: ' + bad.map((f) => f.name).join(', ')); process.exit(1); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
