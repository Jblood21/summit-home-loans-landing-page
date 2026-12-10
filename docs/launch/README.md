# Launch cutover kit

Prepared 2026-12-09 for launch plan section 3. Nothing here is live: no DNS change, deploy or publish has been made, and each of those waits for Alan's yes.

| File | What it is |
|---|---|
| `old-site-crawl.csv` | Every address on today's summithomeloans.com: status, title, where it redirects, how it was found. A copy of each page's HTML is in the git-ignored `.claude/scratch/old-site/`. |
| `redirects.csv` | The source map, one row per old address: `keep` (same address on the new site), `redirect` or `drop` (gone: the new site answers with its 404 page). `decide` is for an address that needs Alan; there are none now. Edit this file only. |
| `redirect-decisions.md` | How the 45 old addresses with no clear match were settled on 2026-12-09. |
| `_redirects`, `redirects.json` | Generated from the CSV. Cloudflare Pages reads `_redirects`; `redirects.json` is the same map for checks. |
| `host-headers.md` | Cloudflare Pages setup: headers, redirects, www, and when HSTS goes on. |
| `rollback.md` | How to go back to the last version or to the old site, and the DNS steps before launch. |

## Commands

```powershell
node tools/launch/crawl-old-site.mjs
```
Re-crawls the live site, read-only (robots.txt honoured, one request per second). Rewrites `old-site-crawl.csv`.

```powershell
node tools/launch/redirects.mjs
```
Checks `redirects.csv` (no chains, every crawled address handled, no target that is missing, design-history or off-site) and regenerates `_redirects` and `redirects.json`.

```powershell
node tools/build-production.mjs
```
Writes the indexable copy to `build/production/` (git-ignored). It stops if `dist/` or another file it builds from has uncommitted changes, so a release always comes from one saved version. To check work in progress, add `--test-copy`: that writes to `build/test-copy/`, which is never published.

Only pages marked `yes` in `docs/handoff/route-manifest.csv` lose `noindex`, get a self-canonical and go in `sitemap.xml`; `/homepage-options/`, `/city-creek-examples/`, `/rocket-examples/` and `/booking-preview/` are left out, and so are the sample Realtor events and trainings, the staff QR sheet, internal notes in the HTML and files no page uses. Also writes `llms.txt`, `robots.txt`, `_headers`, `_redirects` and `redirects.json`. It only writes inside `build/`.

`npm test` runs the redirect and build checks (`tools/tests/launch-redirects.test.mjs`).

## Still open before launch

- Search Console pages and links export (needs access; decision list Hosting #4), to catch old addresses the crawl can't see, such as ones only linked from other sites.
- Cloudflare: the account, the Pages project, and www, http and the `pages.dev` address sent to `https://summithomeloans.com` (`host-headers.md`).
- The route manifest decides what is indexable. Of the team pages only Alan's is listed; of the Utah pages, `/utah/` and 13 local guides. The preview itself keeps `noindex` everywhere.
