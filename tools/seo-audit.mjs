// Reports SEO tag coverage across dist/. Usage: node tools/seo-audit.mjs [dir]
import fs from 'fs'; import path from 'path';
const dist=path.resolve(process.argv[2]||'dist'); const pages=[];
(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p);else if(e.name==='index.html')pages.push(p);}})(dist);
const has=(h,re)=>re.test(h); const rows=[]; const titles=new Map(), descs=new Map();
for(const f of pages){
  const h=fs.readFileSync(f,'utf8'); const route='/'+path.relative(dist,path.dirname(f)).split(path.sep).join('/')+'/';
  const r=route==='//'?'/':route;
  const title=(h.match(/<title>([^<]*)<\/title>/)||[])[1]||''; const desc=(h.match(/<meta name="description" content="([^"]*)"/)||[])[1]||'';
  titles.set(title,[...(titles.get(title)||[]),r]); descs.set(desc,[...(descs.get(desc)||[]),r]);
  rows.push({r,titleLen:title.length,descLen:desc.length,canonical:has(h,/rel="canonical"/),og:has(h,/property="og:title"/),twitter:has(h,/name="twitter:card"/),
    jsonld:(h.match(/application\/ld\+json/g)||[]).length,h1:(h.match(/<h1[\s>]/g)||[]).length,noindex:has(h,/noindex/),lang:has(h,/<html lang=/),
    imgNoAlt:(h.match(/<img(?![^>]*\salt=)[^>]*>/g)||[]).length,breadcrumb:has(h,/BreadcrumbList/)});
}
const count=k=>rows.filter(x=>x[k]).length;
console.log(`pages ${rows.length} | canonical ${count('canonical')} | og ${count('og')} | twitter ${count('twitter')} | json-ld ${rows.filter(x=>x.jsonld).length} | breadcrumb schema ${count('breadcrumb')} | noindex ${count('noindex')}`);
console.log('title >60:',rows.filter(x=>x.titleLen>60).length,'| desc missing:',rows.filter(x=>!x.descLen).length,'| desc >160:',rows.filter(x=>x.descLen>160).length,'| desc <70:',rows.filter(x=>x.descLen&&x.descLen<70).length);
console.log('h1 != 1:',rows.filter(x=>x.h1!==1).map(x=>x.r+'('+x.h1+')').join(' ')||'none');
console.log('img without alt:',rows.filter(x=>x.imgNoAlt).map(x=>x.r+'('+x.imgNoAlt+')').join(' ')||'none');
console.log('duplicate titles:',[...titles].filter(([,v])=>v.length>1).map(([t,v])=>t+' -> '+v.join(',')).join(' | ')||'none');
console.log('duplicate descriptions:',[...descs].filter(([d,v])=>d&&v.length>1).map(([,v])=>v.join(',')).join(' | ')||'none');
