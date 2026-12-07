import fs from 'fs'; import path from 'path';
const dist=process.argv[2]; const pages=[]; let bad=0, checked=0;
(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name); e.isDirectory()?walk(p):p.endsWith('.html')&&pages.push(p);}})(dist);
const ids=new Map(); const idsOf=f=>{if(!ids.has(f)){const h=fs.readFileSync(f,'utf8');ids.set(f,new Set([...h.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])));}return ids.get(f);};
for(const f of pages){const h=fs.readFileSync(f,'utf8');
 for(const m of h.matchAll(/(?:href|src)="([^"]+)"/g)){let u=m[1]; if(/^(https?:|mailto:|tel:|data:|javascript:|#$)/.test(u)) continue;
  let [p,hash]=u.split('#'); p=p.split('?')[0]; let target;
  if(!p) target=f; else { let abs=p.startsWith('/')?path.join(dist,p):path.join(path.dirname(f),p); if(p.endsWith('/')||(fs.existsSync(abs)&&fs.statSync(abs).isDirectory())) abs=path.join(abs,'index.html'); target=abs; }
  checked++; if(!fs.existsSync(target)){bad++;console.log('MISSING',path.relative(dist,f),'->',u);continue;}
  if(hash&&target.endsWith('.html')&&!idsOf(target).has(decodeURIComponent(hash))){bad++;console.log('NO ANCHOR',path.relative(dist,f),'->',u);}
 }}
console.log(pages.length,'pages,',checked,'local refs,',bad,'problems');
