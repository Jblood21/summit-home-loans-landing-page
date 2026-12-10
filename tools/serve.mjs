import http from 'http'; import fs from 'fs'; import path from 'path';
const root=path.resolve(process.argv[2]); const port=+process.argv[3]||4173;
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.pdf':'application/pdf','.mp4':'video/mp4','.xml':'application/xml','.txt':'text/plain','.ico':'image/x-icon','.webmanifest':'application/manifest+json','.ics':'text/calendar; charset=utf-8'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]); let f=path.join(root,p); if(!f.startsWith(root)){r.writeHead(403);return r.end();}
 if(fs.existsSync(f)&&fs.statSync(f).isDirectory()){ if(!p.endsWith('/')){r.writeHead(301,{Location:p+'/'});return r.end();} f=path.join(f,'index.html'); }
 if(!fs.existsSync(f)){r.writeHead(404);return r.end('404');}
 r.writeHead(200,{'Content-Type':types[path.extname(f).toLowerCase()]||'application/octet-stream'}); fs.createReadStream(f).pipe(r);
}).listen(port,'127.0.0.1',()=>console.log('serving',root,'on',port));
