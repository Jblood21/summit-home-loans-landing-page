// Builds the five printable checklists in dist/downloads/ from the content below.
// Edit the wording here, then run: node tools/downloads/build-downloads.mjs
// Prints with the local Google Chrome in headless mode (Edge's launcher exits before printing). No network access needed.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { pathToFileURL } from 'url';

const REVIEWED = 'December 2026';
const root = path.resolve('.');
const out = path.join(root, 'dist', 'downloads');
const fileUrl = (p) => pathToFileURL(path.join(root, p)).href;
const browser = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].find((p) => fs.existsSync(p));
if (!browser) throw new Error('No Chrome found to print the PDFs.');

const CFPB = { href: 'https://www.consumerfinance.gov/owning-a-home/loan-estimate/', text: 'CFPB: How to read a Loan Estimate' };
const HUD = { href: 'https://www.hud.gov/hud-partners/single-family-hecmhome', text: 'HUD: HECM information and counselor directory' };

// Building blocks
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const h2 = (t) => `<h2>${esc(t)}</h2>`;
const p = (t, cls = '') => `<p${cls ? ` class="${cls}"` : ''}>${esc(t)}</p>`;
const checks = (items) => `<ul class="checks">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
const inline = (items) => `<ul class="checks inline">${items.map((i) => `<li>${esc(i)}</li>`).join('')}<li class="other">Other:<span></span></li></ul>`;
const fields = (labels, cols = 2) => `<div class="fields c${cols}">${labels.map((l) => `<div class="field">${esc(l)}</div>`).join('')}</div>`;
const note = (title, body) => `<aside class="note"><strong>${esc(title)}</strong>${body}</aside>`;
const lines = (label, n = 2) => `<div class="lines">${label ? `<strong>${esc(label)}</strong>` : ''}${'<span></span>'.repeat(n)}</div>`;

const docs = [
  {
    file: 'refinance-checklist.pdf', title: 'Is it worth refinancing?', source: CFPB, compact: true,
    lede: 'Use this worksheet to compare what you have now with what you’d get next.',
    body: [
      h2('What do you want to change?'),
      inline(['Lower my payment', 'Pay off the loan sooner', 'Take cash out', 'Switch to a fixed rate']),
      h2('Write down your current loan'),
      fields(['Remaining balance', 'Current interest rate', 'Principal and interest each month', 'Years left on the loan', 'Total payment, including any escrow', 'How long I expect to keep the home'], 3),
      h2('Compare the new loan'),
      fields(['New loan balance', 'New interest rate and term', 'New monthly payment'], 3),
      fields(['Closing costs, even if financed', 'Cash due at closing']),
      note('How long to earn back the cost?', p('For a lower-payment refinance, divide net refinancing costs by monthly savings. Exclude escrow deposits and include costs rolled into the loan. A longer term can still cost more overall.')),
      h2('Before you call'),
      checks(['Find your current mortgage statement, tax bill and insurance amount.', 'Ask which income and asset records your advisor needs and how to send them securely.', 'Ask for a Loan Estimate. Compare the new term, fees and when you’d break even.']),
      lines('My biggest question', 1),
    ],
  },
  {
    file: 'reverse-mortgage-checklist.pdf', title: 'Is a reverse mortgage right for you?', source: HUD,
    lede: 'Use this checklist to prepare for a conversation about an FHA-insured Home Equity Conversion Mortgage (HECM).',
    body: [
      h2('Start with the people who live there'),
      checks(['Talk with the people you want involved. What happens if you move, need long-term care or die?', 'Ask what the loan would mean for a spouse, anyone else in the home, and your heirs.', 'Schedule the required session with a HUD-approved reverse mortgage counselor.']),
      p('HECM borrowers must be at least 62. Ask the counselor about a younger spouse.', 'indent'),
      h2('Compare how you’d get the money'),
      p('A fixed-rate HECM pays one lump sum. An adjustable-rate HECM can offer a line of credit, monthly advances, or both. Ask how much you could access upfront and later.'),
      note('Compare the cost, not just the proceeds', p('Ask for estimated upfront costs and what you could owe over time. Compare staying put without borrowing, downsizing, and other ways to use your home equity.')),
      h2('Budget for the home you want to keep'),
      p('You still need to live in the home as your primary residence, keep it in good repair, and stay current on property taxes, homeowners insurance and any other required property charges.'),
      h2('Find these for your conversation'),
      checks(['Current mortgage or home equity statement, if you have one.', 'Property tax bill, insurance amount and any HOA dues.', 'Names on the property title and any trust documents, if they apply.']),
      lines('What do I want to ask my counselor?', 1),
    ],
  },
  {
    file: 'first-home-checklist.pdf', title: 'Before you buy your first home', source: CFPB,
    lede: 'Write down what you can spend, then check what you’ll need before you make an offer.',
    body: [
      h2('Set your numbers'),
      fields(['Monthly payment I’m comfortable with', 'Cash I have set aside', 'Cash I want left after closing', 'When I’d like to move']),
      h2('Before you make an offer'),
      checks(['Add taxes, insurance, any HOA dues and mortgage insurance to the payment.', 'Estimate cash to close. Keep moving costs and a repair cushion separate.', 'Ask a lender what they need to verify for preapproval and when to update it.', 'Ask your agent what earnest money is due and when it’s due.', 'Check inspection, appraisal and financing dates with your agent before you sign.', 'Ask how to get a written Loan Estimate once you’ve picked a property.']),
      lines('What do I need answered next?', 3),
    ],
  },
  {
    file: 'move-up-planning-worksheet.pdf', title: 'Buy your next home',
    lede: 'Put the sale and purchase side by side. See what changes if the dates don’t line up.',
    body: [
      h2('Write down both sides'),
      fields(['Expected sale price', 'Target purchase price', 'Mortgage payoff and estimated selling costs', 'Cash to close on the next home', 'Expected cash left from the sale', 'Cash available before the sale closes', 'Current full monthly housing payment', 'Next full monthly housing payment']),
      h2('Compare three ways to move'),
      checks(['Sell first. What will I do if I need temporary housing?', 'Make the offer contingent on selling. What dates do both contracts need?', 'Buy first. Could I carry both homes if the sale takes longer than expected?']),
      note('Extra current-home payments if I buy first', '<p class="blanks">30 days: $<span></span> 60 days: $<span></span> 90 days: $<span></span></p>'),
      lines('What would make me change plans?', 1),
    ],
  },
  {
    file: 'compare-loan-estimates-worksheet.pdf', title: 'Compare two Loan Estimates', source: CFPB, compact: true,
    lede: 'Start with the same loan amount, term and rate type. Check the quote date and whether each rate is locked.',
    body: [
      `<table><thead><tr><th>What to compare</th><th>Estimate A</th><th>Estimate B</th></tr></thead><tbody>${[
        'Lender and date issued', 'Loan amount, term and fixed or adjustable rate (p. 1)', 'Interest rate and rate lock status (p. 1)',
        'Estimated total monthly payment (p. 1)', 'Taxes, insurance or HOA paid separately (p. 1)', 'Points and other origination charges (p. 2)',
        'Lender credits (p. 2)', 'Estimated cash to close (p. 2)', 'APR (p. 3)', 'Total paid in 5 years (p. 3)', 'Principal paid in 5 years (p. 3)',
      ].map((r) => `<tr><td>${esc(r)}</td><td></td><td></td></tr>`).join('')}</tbody></table>`,
      p('If you expect to keep the loan for about five years, subtract the principal paid from the total paid in five years to compare borrowing costs over that time.'),
      p('For an adjustable-rate mortgage, the form assumes the rate won’t change.', 'small'),
      fields(['Estimated five-year cost: A', 'Estimated five-year cost: B']),
      lines('What accounts for the biggest difference?', 1),
    ],
  },
];

// Equal Housing Opportunity mark, drawn here (house with an equals sign).
const eho = `<svg class="eho" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 2 17h5v19h26V17h5z" fill="none" stroke="#183146" stroke-width="3"/><rect x="12" y="19" width="16" height="3.5" fill="#183146"/><rect x="12" y="26" width="16" height="3.5" fill="#183146"/></svg>`;

const footer = (doc) => `<footer>
  <div class="row"><strong>Summit Home Loans LLC &nbsp;|&nbsp; NMLS #1790749</strong><a href="tel:+18018558535">801-855-8535</a></div>
  <div class="row"><span>375 N Main St, Suite 201, Kaysville, UT 84037</span><a href="mailto:myloanteam@summithomeloans.com">myloanteam@summithomeloans.com</a></div>
  <div class="row links"><a href="https://summithomeloans.com/">summithomeloans.com</a>${doc.source ? `<a href="${doc.source.href}">${doc.source.text}</a>` : ''}<a href="https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/1790749">NMLS Consumer Access</a></div>
  <div class="legal">${eho}<p><strong>Equal Housing Opportunity.</strong> For education only. This is not a loan offer, approval, commitment to lend or rate lock. Loan terms and approval depend on credit, income, assets, property and program guidelines, and can change. Reviewed ${REVIEWED}.</p></div>
</footer>`;

const css = `
@font-face{font-family:"Oswald";font-weight:200 700;src:url("${fileUrl('dist/fonts/oswald.woff2')}")}
@font-face{font-family:"Source Sans 3";font-weight:200 900;src:url("${fileUrl('dist/fonts/source-sans-3.woff2')}")}
@page{size:Letter;margin:0}
*{box-sizing:border-box}
html,body{margin:0}
body{font:10.5pt/1.4 "Source Sans 3",Arial,sans-serif;color:#2c4257;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:8.5in;height:11in;overflow:hidden;padding:.45in .75in 0;display:flex;flex-direction:column}
.brand{border-bottom:2px solid #286cb5;padding-bottom:9pt;margin-bottom:12pt}
.brand img{height:46pt;display:block}
h1{font:500 27pt/1.15 Oswald,"Arial Narrow",sans-serif;color:#12304a;margin:0 0 6pt}
.lede{font-size:11.5pt;color:#4a5f72;margin:0 0 6pt}
h2{font:500 15.5pt/1.25 Oswald,"Arial Narrow",sans-serif;color:#12304a;margin:10pt 0 5pt}
p{margin:0 0 6pt}
.indent{margin-left:18pt}
.small{font-size:9pt}
.checks{list-style:none;padding:0;margin:0 0 4pt}
.checks li{position:relative;padding-left:20pt;margin:0 0 7pt}
.checks li::before{content:"";position:absolute;left:0;top:2pt;width:10pt;height:10pt;border:1.2pt solid #286cb5}
.checks.inline{display:grid;grid-template-columns:repeat(3,1fr);gap:2pt 12pt}
.checks.inline .other{grid-column:span 2;display:flex;gap:6pt}
.checks.inline .other span{flex:1;border-bottom:.8pt solid #b8c7d4}
.fields{display:grid;gap:0 28pt;margin-bottom:4pt}
.fields.c2{grid-template-columns:1fr 1fr}.fields.c3{grid-template-columns:1fr 1fr 1fr}
.field{font-weight:700;color:#12304a;font-size:9.5pt;padding-bottom:17pt;border-bottom:.8pt solid #c8d4de;margin-bottom:7pt}
.note{background:#f4f2ee;border-left:4pt solid #286cb5;padding:9pt 12pt;margin:10pt 0}
.note strong{display:block;color:#12304a;margin-bottom:3pt}
.note p{margin:0}
.blanks span{display:inline-block;width:68pt;border-bottom:.8pt solid #2c4257;margin-right:14pt}
.lines{margin-top:10pt}
.lines strong{display:block;color:#12304a}
.lines span{display:block;height:20pt;border-bottom:.8pt solid #c8d4de}
table{width:100%;border-collapse:collapse;margin:6pt 0 10pt;font-size:9.5pt}
th{background:#12304a;color:#fff;text-align:left;padding:7pt 10pt}
td{padding:8pt 10pt;border-bottom:.6pt solid #d7e0e8}
td+td{border-left:.6pt solid #d7e0e8;width:24%}
tbody tr:nth-child(odd){background:#f6f3ee}
.compact h2{margin:7pt 0 3pt}.compact .checks li{margin-bottom:4pt}.compact .note{margin:5pt 0;padding:7pt 12pt}.compact .field{padding-bottom:15pt;margin-bottom:5pt}.compact .lines{margin-top:6pt}
footer{margin-top:auto;border-top:.8pt solid #c8d4de;padding:7pt 0 .35in;font-size:8.5pt;color:#2c4257}
footer .row{display:flex;justify-content:space-between;gap:12pt;margin-bottom:2pt}
footer .row strong{color:#12304a}
footer a{color:#286cb5;text-decoration:none;font-weight:600}
footer .links{justify-content:flex-start;gap:16pt;margin-top:3pt}
.legal{display:flex;gap:8pt;align-items:flex-start;margin-top:6pt;font-size:7.5pt;line-height:1.35;color:#4a5f72}
.legal p{margin:0}
.eho{width:20pt;height:20pt;flex:none}
`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'summit-downloads-'));
for (const doc of docs) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(doc.title)} | Summit Home Loans</title><style>${css}</style></head>
<body><div class="page${doc.compact ? ' compact' : ''}"><header class="brand"><img src="${fileUrl('dist/images/summit-logo.svg')}" alt="Summit Home Loans"></header>
<h1>${esc(doc.title)}</h1><p class="lede">${esc(doc.lede)}</p>
${doc.body.join('\n')}
${footer(doc)}</div><script>
Promise.all([document.fonts.load('500 20px Oswald'), document.fonts.load('400 14px "Source Sans 3"')]).then((sets) => {
  const page = document.querySelector('.page'), root = document.documentElement;
  root.setAttribute('data-over', Math.ceil(document.querySelector('footer').getBoundingClientRect().bottom - page.getBoundingClientRect().bottom));
  root.setAttribute('data-fonts', sets.every((s) => s.length > 0));
});
</script></body></html>`;
  const src = path.join(tmp, doc.file.replace('.pdf', '.html'));
  fs.writeFileSync(src, html);
  const target = path.join(out, doc.file);
  // Each sheet is one page with hidden overflow, so extra content would cut off the footer (it did once). Measure first and stop.
  const dom = execFileSync(browser, ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(tmp, 'profile')}`,
    '--virtual-time-budget=5000', '--dump-dom', pathToFileURL(src).href], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const [, over, fonts] = dom.match(/data-over="(-?\d+)" data-fonts="(\w+)"/) || [];
  if (fonts !== 'true') throw new Error(`${doc.file}: couldn't measure the page or load its fonts.`);
  if (Number(over) > 0) throw new Error(`${doc.file} is ${over}px too tall for one page. Shorten it; the footer would be cut off.`);
  fs.rmSync(target, { force: true });
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--user-data-dir=${path.join(tmp, 'profile')}`,
    `--print-to-pdf=${target}`, pathToFileURL(src).href], { stdio: 'ignore' });
  console.log('built', doc.file, fs.statSync(target).size);
}
try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }); } catch { /* Chrome may still hold its profile; the OS temp cleanup removes it */ }
