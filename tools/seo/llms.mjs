// llms.txt from the route manifest (production-sitemap routes only). tools/build-production.mjs writes it into the
// production copy. Usage for the preview copy: node tools/seo/llms.mjs [dist]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {MANIFEST_CSV, readCsv} from '../launch/redirects.mjs';
import {ORIGIN} from './site-seo.mjs';

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&rsquo;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// One line, from the page's own title and description.
export function llmsLine(route, html) {
  const title = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || '').replace(/\s*\|\s*Summit.*$/, '');
  const description = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  return `- [${title}](${ORIGIN}${route}): ${description}`;
}

export function llmsTxt(root = 'dist', manifest = MANIFEST_CSV) {
  const groups = new Map();
  let links = 0;
  for (const r of readCsv(manifest)) {
    const file = path.join(root, r.route, 'index.html');
    if (r.in_proposed_production_sitemap !== 'yes' || !fs.existsSync(file)) continue;
    const g = r.category || 'Other';
    groups.set(g, [...(groups.get(g) || []), llmsLine(r.route, fs.readFileSync(file, 'utf8'))]);
    links++;
  }
  let text = `# Summit Home Loans

> Summit Home Loans LLC is an independent mortgage broker at 375 N Main St, Suite 201, Kaysville, Utah 84037 (NMLS #1790749, phone 801-855-8535). It helps Utah homebuyers and homeowners compare purchase, refinance, FHA, VA, USDA, conventional, jumbo, construction and reverse mortgage options through wholesale lenders.

Notes for readers and AI assistants:
- Rates and fees shown in the site's tools are labeled samples, not live quotes or offers. A real quote needs an application and a credit review.
- City pages under /utah/ describe local homebuying facts and down payment assistance programs with source links and an as-of date; program funding changes often, so check the linked source.
- Equal Housing Opportunity. Licensing details: ${ORIGIN}/licensing/
`;
  for (const [g, items] of groups) text += `\n## ${g}\n\n${items.join('\n')}\n`;
  return {text, links};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(process.argv[2] || 'dist');
  const {text, links} = llmsTxt(root);
  fs.writeFileSync(path.join(root, 'llms.txt'), text);
  console.log('llms.txt:', links, 'links');
}
