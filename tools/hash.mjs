import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
const root=process.argv[2]; let n=0,bad=0;
for (const line of fs.readFileSync(path.join(root,'SHA256-STATIC-SITE.txt'),'utf8').split(/\r?\n/)) {
  if(!line.trim()||line.startsWith('#')) continue; const m=line.match(/^([0-9a-f]{64})\s+\*?(.+)$/); if(!m) continue;
  let p=path.join(root,m[2]); if(!fs.existsSync(p)) p=path.join(root,'dist',m[2]); n++;
  if(!fs.existsSync(p)||crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')!==m[1]){bad++;console.log('MISMATCH',m[2]);}
}
console.log(n,'files,',bad,'mismatches');
