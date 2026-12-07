// Applies content/meta-fixes.json to page <title> and meta description. Idempotent.
import fs from 'fs'; import path from 'path';
const root=path.resolve(process.argv[2]||'dist');
const fixes=JSON.parse(fs.readFileSync(new URL('../../content/meta-fixes.json',import.meta.url),'utf8'));
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
let changed=0;
for(const [route,fix] of Object.entries(fixes)){
  const file=path.join(root,route,'index.html'); let h=fs.readFileSync(file,'utf8'); const before=h;
  if(fix.title)h=h.replace(/<title>[^<]*<\/title>/,'<title>'+esc(fix.title)+'</title>');
  if(fix.description){
    const tag='<meta name="description" content="'+esc(fix.description)+'">';
    if(/<meta name="description" content="[^"]*">/.test(h))h=h.replace(/<meta name="description" content="[^"]*">/,tag);
    else h=h.replace(/(<title>[^<]*<\/title>)/,tag+'\n$1');
  }
  if(h!==before){fs.writeFileSync(file,h);changed++;}
}
console.log('meta fixes applied to',changed,'pages');
