// Adds "Down payment help and 100% financing", county loan numbers, a visible FAQ and nearby-city links
// to every city and county page under dist/utah/. Data: content/city-programs.json, content/city-financing.json.
// Idempotent: the block sits between <!-- city-help --> markers and is rebuilt on each run.
// Usage: node tools/seo/city-help.mjs [dist]   (then rerun tools/seo/site-seo.mjs so the FAQ schema updates)
import fs from 'fs';
import path from 'path';

const root = path.resolve(process.argv[2] || 'dist');
const read = (f) => JSON.parse(fs.readFileSync(new URL('../../content/' + f, import.meta.url), 'utf8'));
const programs = read('city-programs.json');
const fin = read('city-financing.json');
const photos = read('city-photos.json');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pct = (n) => n + '%';
const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="visually-hidden"> (opens in a new tab)</span></a>`;
const STATUS = { active: ['open', 'Open'], paused: ['paused', 'Paused'], check: ['check', 'Confirm funding'] };
const START = '<!-- city-help -->', END = '<!-- /city-help -->';
const CSS = '<link rel="stylesheet" href="/utah/city-help.css">';
const EXAMPLE_PRICE = 500000;
const HILL_AFB = new Set(['layton', 'clearfield', 'roy', 'syracuse', 'sunset', 'clinton', 'south-weber', 'riverdale']);

const countyOf = new Map();
for (const [county, slugs] of Object.entries(programs.counties)) for (const s of slugs) countyOf.set(s, county);

function localFor(slug, county) {
  return programs.local.filter((p) => !p.areas.includes('!' + slug) &&
    (p.areas.includes(slug) || p.areas.includes('county:' + county)))
    .sort((a, b) => (a.status === 'active' ? 0 : 1) - (b.status === 'active' ? 0 : 1));
}

function programItem(p) {
  const [cls, label] = STATUS[p.status];
  return `<div><dt>${esc(p.name)} <span class="city-help-status ${cls}">${label}</span></dt>` +
    `<dd><p>${esc(p.summary)}</p><p><strong>Who it’s for:</strong> ${esc(p.who)}</p>` +
    (p.statusNote ? `<p><strong>Status:</strong> ${esc(p.statusNote)}</p>` : '') +
    `<p class="city-help-source">Source: ${link(p.source, p.sourceLabel)}</p></dd></div>`;
}

function usdaText(place, status) {
  if (status === 'eligible') return `USDA’s eligibility map shows ${place} inside its eligible rural area, so a USDA guaranteed loan with no down payment may work here if your household income is under the limit below. Confirm the exact address on USDA’s map before you count on it.`;
  if (status === 'partial') return `Only part of ${place} is inside USDA’s eligible rural area, mostly toward the edges of town. Check the exact address on USDA’s map; if it qualifies, a USDA guaranteed loan with no down payment may work.`;
  if (status === 'ineligible') return `USDA’s eligibility map places ${place} inside its ineligible area, so USDA financing usually isn’t an option here. Some homes outside town limits may still qualify; check any address on USDA’s map.`;
  return `USDA eligibility depends on the exact address. Check it on USDA’s map.`;
}

function taxExample(county) {
  const rate = fin.propertyTax.counties[county];
  const yearly = EXAMPLE_PRICE * 0.55 * rate / 100;
  return { rate, yearly, monthly: yearly / 12 };
}

function numbers(county) {
  const lim = fin.loanLimits.counties[county], next = fin.loanLimits.next;
  const usda = fin.usda.limits[county], tax = taxExample(county);
  return `<h3 id="city-help-numbers">${esc(county)} loan limits and property taxes</h3><dl class="resource-dl city-help-numbers">` +
    `<div><dt>Conforming loan limit, one-unit home</dt><dd>${usd(lim.conforming)} in 2026 (${usd(next.conforming)} for 2027). Above this, a loan is usually a jumbo.</dd></div>` +
    `<div><dt>FHA loan limit, one-unit home</dt><dd>${usd(lim.fha)} in 2026 (${usd(next.fha[county])} for 2027).</dd></div>` +
    `<div><dt>USDA guaranteed income limit</dt><dd>${usd(usda.small)} for households of 1 to 4 people and ${usd(usda.large)} for 5 to 8 people (adjusted household income, effective July 13, 2026).</dd></div>` +
    `<div><dt>Property tax</dt><dd>Utah taxes a primary residence on 55% of its market value. The typical 2025 rate in ${esc(county)} was ${pct(tax.rate)}, so a ${usd(EXAMPLE_PRICE)} home would owe about ${usd(tax.yearly)} a year. Estimate only, not part of a loan quote; your exact rate depends on the tax area and the county’s tax notice sets the amount.</dd></div>` +
    `</dl><p class="city-help-source">Sources: ${fin.loanLimits.sources.map((s) => link(s.url, s.label)).join(', ')}, ${link(fin.usda.incomeUrl, 'USDA income limits')}, ${link(fin.propertyTax.source, 'Utah State Tax Commission 2025 tax rates')}, ${link(fin.propertyTax.exemptionSource, 'primary residential exemption')}.</p>`;
}

function faq(place, county, local, usdaStatus) {
  const lim = fin.loanLimits.counties[county], tax = taxExample(county);
  const open = local.filter((p) => p.status === 'active');
  const paused = local.filter((p) => p.status === 'paused');
  const zeroDown = (usdaStatus === 'eligible' ? `A USDA guaranteed loan may also work, since USDA’s map shows ${place} in its eligible area.` :
    usdaStatus === 'partial' ? `A USDA guaranteed loan may work for some addresses in ${place}; check the address on USDA’s map.` :
    `USDA loans usually don’t apply inside ${place}.`);
  const qa = [
    [`Can I buy a home in ${place} with no down payment?`,
      `Eligible veterans and service members may be able to buy with a VA loan and no down payment. ${zeroDown} Utah Housing’s second mortgage can help with the FHA down payment for buyers who qualify.`],
    [`Is there down payment assistance in ${place} right now?`,
      (open.length ? `Yes. ${open.map((p) => p.name).join(' and ')} ${open.length > 1 ? 'are' : 'is'} open as of ${programs.checkedLabel}. ` : `No local program for ${place} was open as of ${programs.checkedLabel}. `) +
      (paused.length ? `${paused.map((p) => p.name).join(' and ')} ${paused.length > 1 ? 'are' : 'is'} paused. ` : '') +
      `Utah Housing’s statewide down payment second mortgage is open, and the state’s $20,000 program helps first-time buyers of newly built homes.`],
    [`What are the 2027 loan limits in ${county}?`,
      `For a one-unit home, the 2027 conforming loan limit is ${usd(fin.loanLimits.next.conforming)} and the FHA limit is ${usd(fin.loanLimits.next.fha[county])}, up from ${usd(lim.conforming)} and ${usd(lim.fha)} in 2026.`],
    [`How are property taxes figured in ${place}?`,
      `Utah taxes a primary residence on 55% of its market value. At ${county}’s typical 2025 rate of ${pct(tax.rate)}, a ${usd(EXAMPLE_PRICE)} home would owe about ${usd(tax.yearly)} a year. This is an estimate, not part of a loan quote; the county’s tax notice sets the amount.`]
  ];
  return `<section class="resource-faq city-faq" aria-labelledby="city-faq-title"><h2 id="city-faq-title">Common questions about buying in ${esc(place)}</h2>` +
    qa.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('') + '</section>';
}

// Nearest guides by straight-line distance (any county), so every city gets sibling links.
function nearby(slug, county, names) {
  const countySlug = Object.entries(programs.countyPages).find(([, c]) => c === county)[0];
  const [la, lo] = programs.coords[slug];
  const dist = (s) => { const [a, b] = programs.coords[s]; return (a - la) ** 2 + ((b - lo) * Math.cos(la * Math.PI / 180)) ** 2; };
  const others = [...names.keys()].filter((s) => s !== slug).sort((a, b) => dist(a) - dist(b)).slice(0, 6);
  return `<nav class="city-help-nearby" aria-labelledby="city-nearby-title"><h2 id="city-nearby-title">Nearby city guides</h2><ul>` +
    others.map((s) => `<li><a href="/utah/${s}/">${esc(names.get(s))}</a></li>`).join('') +
    `<li><a href="/utah/${countySlug}/">All ${esc(county)} guides</a></li></ul></nav>`;
}

function helpSection(place, county, local, usdaStatus, headingId, nearHill = false) {
  return `<section class="city-help" aria-labelledby="${headingId}"><h2 id="${headingId}">Down payment help and low- or no-down-payment loans in ${esc(place)}</h2>` +
    `<p>These programs and loan types can lower or remove the down payment for a home in ${esc(place)}. Each program sets its own income, price and credit rules and can change or run out of funds, so confirm with the program before you count on it. Last checked <time datetime="${programs.checked}">${programs.checkedLabel}</time>.</p>` +
    `<nav class="city-help-jump" aria-label="In this section"><ul><li><a href="#city-help-loans">Loan types</a></li><li><a href="#city-help-local">Local programs</a></li><li><a href="#city-help-statewide">Statewide programs</a></li><li><a href="#city-help-numbers">Loan limits and taxes</a></li></ul></nav>` +
    `<h3 id="city-help-loans">Loans with no down payment requirement</h3><dl class="resource-dl">` +
    `<div><dt>VA home loan</dt><dd><p>Eligible veterans, service members and some surviving spouses with full entitlement have no VA loan limit, and VA doesn’t require a down payment when the appraisal supports the price. The lender still has to approve the amount.</p>${nearHill ? '<p>Buying near Hill Air Force Base? Read <a href="/learn/va-loans-hill-air-force-base/">VA loans near Hill AFB</a>.</p>' : ''}<p class="city-help-source">Source: ${link(fin.va.source, 'VA home loan limits')}. More: <a href="/va-home-loans/">VA home loans with Summit</a></p></dd></div>` +
    `<div><dt>USDA guaranteed loan</dt><dd><p>${esc(usdaText(place, usdaStatus))}</p><p class="city-help-source">Check an address: ${link(fin.usda.mapUrl, 'USDA eligibility map')}. More: <a href="/mortgage-loans/usda-loans/">USDA loans with Summit</a></p></dd></div></dl>` +
    (local.length ? `<h3 id="city-help-local">Local programs</h3><dl class="resource-dl">${local.map(programItem).join('')}</dl>` :
      `<h3 id="city-help-local">Local programs</h3><p>No city or county down payment program for ${esc(place)} was open as of ${programs.checkedLabel}. The statewide programs below still apply.</p>`) +
    `<h3 id="city-help-statewide">Statewide programs</h3><dl class="resource-dl">${programs.statewide.map(programItem).join('')}</dl>` +
    `<p>Comparing options? See <a href="/mortgage-loans/fha-loans/">FHA loans</a>, <a href="/mortgage-loans/conventional-loans/">conventional loans</a>, <a href="/learn/utah-first-time-home-buyer-programs/">Utah first-time homebuyer programs</a> and the <a href="/first-time-buyers/">first-time buyer cash estimate</a>.</p>` +
    numbers(county) +
    `<p class="city-help-note">Summit Home Loans doesn’t run these programs and can’t promise eligibility or funding. Summit can show how a program would change your payment and cash to close. Call <a href="tel:+18018558535">801-855-8535</a>.</p></section>`;
}

// City descriptions name what the page now covers. Kept within 160 characters.
function describe(html, place, county) {
  let d = `Buying a home in ${place}, Utah: down payment help, ${county} loan limits, property taxes, utilities and schools, with sources.`;
  if (d.length > 160) d = `Buying in ${place}, Utah: down payment help, loan limits, property taxes and local utilities, with sources.`;
  return html.replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(d) + '">');
}

// Hero photo from content/city-photos.json. Licenses that require credit (CC BY, CC BY-SA) get a visible credit: title, author, license and changes.
const FREE = /^(CC0|Public domain|PD)/i;
function heroPhoto(html, slug) {
  html = html.replace(/<div class="layout city-hero-grid"><div class="city-hero-text">([\s\S]*?)<\/div><figure class="city-photo">[\s\S]*?<\/figure>/, '<div class="layout">$1');
  const p = photos[slug];
  if (!p) return html;
  const credit = FREE.test(p.license) ? '' :
    `<figcaption>Photo: <a href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">“${esc(p.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, ''))}”</a> by ${esc(String(p.author).replace(/^User:/, ''))}, <a href="${esc(p.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(p.license)}</a>, resized and cropped</figcaption>`;
  // Responsive WebP sizes made by tools/images/responsive.mjs (design review 2026-12-08, imagery M3).
  const base = p.file.replace(/\.(jpe?g|png|webp)$/i, '');
  const sizes = (fs.existsSync(path.join(root, base + '-1120.webp')) ? [480, 800, 1120] : [480, 800, 1200]).filter((w) => fs.existsSync(path.join(root, base + '-' + w + '.webp')));
  const srcset = sizes.length ? ` srcset="${sizes.map((w) => esc(base + '-' + w + '.webp') + ' ' + w + 'w').join(', ')}" sizes="(min-width: 900px) 553px, calc(100vw - 36px)"` : '';
  const fig = `<figure class="city-photo"><img${srcset} src="${esc(p.file)}" width="${p.width}" height="${p.height}" alt="${esc(p.alt)}" fetchpriority="high" decoding="async">${credit}</figure>`;
  return html.replace(/(<section class="resource-hero city-hero"><div class="layout)(">[\s\S]*?)(<\/div><\/section>)/, (m, a, b, c) => a + ' city-hero-grid' + b.replace(/^">/, '"><div class="city-hero-text">') + '</div>' + fig + c);
}

function upsert(html, block, insertBefore) {
  html = html.replace(new RegExp(START + '[\\s\\S]*?' + END), '');
  if (!html.includes(CSS)) html = html.replace('</head>', CSS + '</head>');
  html = html.replace('<section class="resource-hero">', '<section class="resource-hero city-hero">'); // plain stone city hero (summit-system.css)
  const at = insertBefore(html);
  if (at < 0) throw new Error('insertion point not found');
  return html.slice(0, at) + START + block + END + html.slice(at);
}

const names = new Map();
for (const slug of countyOf.keys()) {
  const h = fs.readFileSync(path.join(root, 'utah', slug, 'index.html'), 'utf8');
  names.set(slug, h.match(/<h1[^>]*>Buying a home in ([^<]+?), Utah/)[1]);
}

let changed = 0;
for (const [slug, county] of countyOf) {
  const file = path.join(root, 'utah', slug, 'index.html');
  const before = fs.readFileSync(file, 'utf8'), place = names.get(slug);
  const local = localFor(slug, county), usdaStatus = fin.usda.areas[programs.usdaName?.[slug] ?? place];
  const block = helpSection(place, county, local, usdaStatus, 'city-help-title', HILL_AFB.has(slug)) + faq(place, county, local, usdaStatus) + nearby(slug, county, names);
  const after = heroPhoto(describe(upsert(before, block, (h) => h.indexOf('<section class="resource-sources">')), place, county), slug);
  if (after !== before) { fs.writeFileSync(file, after); changed++; }
}
for (const [slug, county] of Object.entries(programs.countyPages)) {
  const file = path.join(root, 'utah', slug, 'index.html');
  const before = fs.readFileSync(file, 'utf8');
  const local = programs.local.filter((p) => p.areas.includes('county:' + county));
  const block = helpSection(county, county, local, null, 'city-help-title').replace(
    /<div><dt>USDA guaranteed loan<\/dt><dd><p>[\s\S]*?<\/p>/,
    `<div><dt>USDA guaranteed loan</dt><dd><p>USDA eligibility depends on the exact address. Each city guide in ${esc(county)} says whether USDA’s map shows that city as eligible.</p>`);
  const after = heroPhoto(upsert(before, block, (h) => {
    const list = h.indexOf('<section class="resource-list">');
    return list < 0 ? -1 : h.indexOf('</section>', list) + '</section>'.length;
  }), slug);
  if (after !== before) { fs.writeFileSync(file, after); changed++; }
}
console.log('city help sections updated on', changed, 'pages');
