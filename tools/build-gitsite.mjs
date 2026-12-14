// Builds the site for a BlueStep GitSite (BlueStep Docs: "Set up a GitSite", "Serve an app from a GitSite").
// A GitSite serves the repository's files under /spa/ and answers every page address (no file extension)
// with one entry page. This site has many pages, so:
//   - every file is copied as is, with each absolute file address ("/style.css", "/images/x.webp") moved
//     under /spa/ ("/spa/style.css"); page addresses ("/about/") stay clean;
//   - the entry page (gitsite-shell.html) loads the page for the address in the bar from
//     /spa/<address>/index.html (or /spa/404.html) and draws it, so addresses stay the same as on the site.
// Usage: node tools/build-gitsite.mjs [out-dir]   (default build/gitsite). Reads dist/.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'dist');
const out = resolve(root, process.argv[2] || 'build/gitsite');

const FILE_EXT = 'mjs|js|css|json|webp|avif|png|jpe?g|gif|svg|ico|pdf|woff2?|ttf|otf|txt|xml|webmanifest|mp4|webm|vtt|html';
// "/path/file.ext" after a quote, bracket, space or comma; not "//host", not already under /spa/.
const FILE_REF = new RegExp(`(^|["'\`(\\s,=])(\\/(?!\\/|spa\\/)[A-Za-z0-9_\\-./%@]*\\.(?:${FILE_EXT}))(?=$|[?#"'\`)\\s,])`, 'gm');
const REWRITE = new Set(['.html', '.css', '.js', '.mjs', '.json', '.webmanifest', '.svg']);
const SKIP = new Set(['_headers', '_redirects']); // Cloudflare-only files

export function moveFileRefs(text) {
  return text.replace(FILE_REF, (_m, lead, path) => `${lead}/spa${path}`);
}

const SHELL = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Summit Home Loans</title>
<style>html{background:#f6f2ea}</style>
</head>
<body>
<noscript>This site needs JavaScript turned on.</noscript>
<script>
(function () {
  var path = location.pathname;
  if (path.charAt(path.length - 1) !== '/') path += '/';
  function get(url) {
    return fetch(url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) {
      return r.ok ? r.text() : null;
    });
  }
  function draw(html) {
    document.open();
    document.write(html);
    document.close();
    if (location.hash) {
      setTimeout(function () {
        var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (el) el.scrollIntoView();
      }, 0);
    }
  }
  get('/spa' + path + 'index.html')
    .then(function (html) { return html || get('/spa/404.html'); })
    .then(function (html) { draw(html || '<p>Page not found.</p>'); })
    .catch(function () { draw('<p>The page could not load. Check your connection and try again.</p>'); });
})();
</script>
</body>
</html>
`;

function walk(dir, list = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, list);
    else list.push(p);
  }
  return list;
}

function build() {
  if (!existsSync(join(src, 'index.html'))) throw new Error('dist/index.html is missing.');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  let rewritten = 0;
  let copied = 0;
  for (const file of walk(src)) {
    const rel = file.slice(src.length + 1);
    if (SKIP.has(rel)) continue;
    const dest = join(out, rel);
    mkdirSync(dirname(dest), { recursive: true });
    if (REWRITE.has(extname(file).toLowerCase())) {
      writeFileSync(dest, moveFileRefs(readFileSync(file, 'utf8')));
      rewritten += 1;
    } else {
      cpSync(file, dest);
      copied += 1;
    }
  }
  writeFileSync(join(out, 'gitsite-shell.html'), SHELL);
  console.log(`GitSite build in ${out}: ${rewritten} files rewritten, ${copied} copied, entry page gitsite-shell.html.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build();
