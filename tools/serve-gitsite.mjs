// Serves build/gitsite the way a BlueStep GitSite does: files under /spa/, the entry page for any address
// without a file extension, 404 for anything else. Usage: node tools/serve-gitsite.mjs [dir] [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, resolve, normalize } from 'node:path';

const dir = resolve(process.argv[2] || 'build/gitsite');
const port = Number(process.argv[3] || 4174);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.txt': 'text/plain', '.xml': 'application/xml', '.mp4': 'video/mp4' };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    let file;
    if (path.startsWith('/spa/')) file = join(dir, normalize(path.slice(5)));
    else if (!extname(path)) file = join(dir, 'gitsite-shell.html');
    if (!file || !file.startsWith(dir)) throw new Error('404');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
}).listen(port, () => console.log(`GitSite preview on http://localhost:${port}/`));
