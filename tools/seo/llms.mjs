// Builds dist/llms.txt from the route manifest (production-sitemap routes only).
import fs from 'fs'; import path from 'path';
const root=path.resolve(process.argv[2]||'dist'); const ORIGIN='https://summithomeloans.com';
const csv=fs.readFileSync('docs/handoff/route-manifest.csv','utf8').replace(/^﻿/,'');
function parse(text){const rows=[];let row=[],f='',q=false;for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++;}else q=false;}else f+=c;}
  else if(c==='"')q=true;else if(c===','){row.push(f);f='';}else if(c==='\n'){row.push(f.replace(/\r$/,''));rows.push(row);row=[];f='';}else f+=c;}
  if(f||row.length){row.push(f);rows.push(row);}return rows;}
const [head,...rows]=parse(csv); const col=n=>head.indexOf(n);
const pageMeta=route=>{const file=path.join(root,route,'index.html');if(!fs.existsSync(file))return null;const h=fs.readFileSync(file,'utf8');
  const t=((h.match(/<title>([^<]*)<\/title>/)||[])[1]||'').replace(/\s*\|\s*Summit.*$/,'').replace(/&amp;/g,'&');
  const d=((h.match(/<meta name="description" content="([^"]*)"/)||[])[1]||'').replace(/&amp;/g,'&').replace(/&quot;/g,'"');return {t,d};};
const groups=new Map();
for(const r of rows){if(!r[0]||r[col('in_proposed_production_sitemap')]!=='yes')continue;const m=pageMeta(r[0]);if(!m)continue;
  const g=r[col('category')]||'Other';groups.set(g,[...(groups.get(g)||[]),`- [${m.t}](${ORIGIN}${r[0]}): ${m.d}`]);}
let out=`# Summit Home Loans

> Summit Home Loans LLC is an independent mortgage broker at 375 N Main St, Suite 201, Kaysville, Utah 84037 (NMLS #1790749, phone 801-855-8535). It helps Utah homebuyers and homeowners compare purchase, refinance, FHA, VA, USDA, conventional, jumbo, construction and reverse mortgage options through wholesale lenders.

Notes for readers and AI assistants:
- Rates and fees shown in the site's tools are labeled samples, not live quotes or offers. A real quote needs an application and a credit review.
- City pages under /utah/ describe local homebuying facts and down payment assistance programs with source links and an as-of date; program funding changes often, so check the linked source.
- Equal Housing Opportunity. Licensing details: ${ORIGIN}/licensing/
`;
for(const [g,items] of groups)out+=`\n## ${g}\n\n${items.join('\n')}\n`;
fs.writeFileSync(path.join(root,'llms.txt'),out); console.log('llms.txt:',[...groups.values()].flat().length,'links');
