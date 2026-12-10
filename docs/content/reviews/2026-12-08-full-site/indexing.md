# Full-site review, December 8, 2026: indexing and technical SEO (stage 1)

Reviewer: `summit-content-indexing`. Scope: the site as it stands today, through the production build (`node tools/build-production.mjs` → `build/production/`, 145 pages, 119 in `sitemap.xml` at 09:08; a rebuild at the end gave 153 and 121 because the events and training pages landed meanwhile, and the findings below still held). Other agents edited `dist/` during this review; nothing here was reverted or touched. Skipped because they are being built now: `/realtors/events/`, `/realtors/training/`, `portal/`. Target host: Cloudflare Pages. Current preview: Render, every page `noindex`.

Report only. No site file was edited. The SEO tools were run on a scratch copy of `dist/` (`apply-meta.mjs`, `site-seo.mjs`, `llms.mjs`): they would change **nothing** (0 meta fixes, 0 of 167 pages, llms.txt identical). `tools/seo-audit.mjs` on the build: 145/145 pages have a canonical, OG, Twitter and JSON-LD; no duplicate titles or descriptions; no title over 60 or description outside 70–160 characters; every page has exactly one h1; no image without alt. Every JSON-LD block parses. No broken internal links; every page is reachable from `/` within 3 clicks.

**Counts: 2 blocker, 6 major, 9 minor, 6 polish.**

Copy changes below go through `content/meta-fixes.json` (titles and descriptions) or the page HTML, and `docs/handoff/page-copy/` must be kept in step. Items marked *legal* also go to `summit-legal-checker`.

---

## Blockers (fix before cutover; none affects the private preview)

### B1. Redirect map from the old site is a two-line draft

- **Where:** `tools/build-production.mjs` lines 87–91 → `build/production/_redirects`.
- **Current:**
  ```
  /index.html  /  301
  /about-us/   /about/  301
  ```
- **New:** a one-hop map built from a crawl of the live site plus a Search Console pages export (`docs/launch-plan.md` line 36–37). The launch map already names these; at minimum:
  ```
  /mortgage-loans/                       /loan-options/        301
  /mortgage-loans/va-loans/              /va-home-loans/       301
  /mortgage-loans/reverse-mortgage-loans/ /reverse-mortgage/   301
  /mortgage-loans/refinance-loans/       /refinance/           301
  /about-us                              /about/               301
  /about-us/                             /about/               301
  /contact-us/                           /about/               301   (after contact parity, per launch map)
  /contact-us                            /about/               301
  /ut/<city>/mortgage-loans/             /utah/<city>/         301   (one line per city that exists on both; construction variants to /mortgage-loans/construction-loans/ or the city page, case by case)
  ```
  Drop `/index.html / 301`: Cloudflare Pages already strips `index.html` on its own.
- **Why:** `/mortgage-loans/` has no page in the new build (only its children), so the old hub 404s on cutover. The old VA, reverse and refinance URLs and the `/ut/<city>/mortgage-loans/` pages are indexed today (`whole-site-launch-map.md`); without one-hop 301s their rankings and links are lost. `/about-us` without the slash is not covered by the current rule.

### B2. All 22 team profiles become `noindex,nofollow` in production

- **Where:** `docs/handoff/route-manifest.csv`, the 22 `/team_member/<slug>/` rows, column `in_proposed_production_sitemap`; the build keeps `<meta name="robots" content="noindex,nofollow">` on them.
- **Current:** `no` for every `/team_member/` row.
- **New:** `yes` for the 21 NMLS licensees (James Blood too, if Alan wants his contact page found; he has no booking path either way). The pages then lose `noindex`, enter `sitemap.xml` and `llms.txt`.
- **Why:** `whole-site-launch-map.md` says the `/team_member/<name>/` pages are indexed on the live site and must be kept intact; `launch-plan.md` line 37 repeats it. The build would deindex them at cutover, losing advisor-name searches. It also undercuts the 29 Learn guides: their byline and `Article.author.url` point to `/team_member/alan-blood/` (28 links from indexable pages), and `nofollow` stops those pages passing anything on. Publishing decision for Alan: confirm the profile text is approved (the roster doc notes some old bios were pending; the new profiles use documented contact details only). Also confirm the new slugs match the old live slugs; any that differ need a 301 in B1.

---

## Major

### M1. City pages are near-duplicates of each other

- **Where:** the 49 pages under `/utah/<city>/` (44 cities, 5 counties).
- **Current:** after swapping the city name, only 8 of 92 sentences on `/utah/clinton/` differ from `/utah/south-weber/`. Across all pairs, 5-word shingle overlap averages 57% (top pairs 77–78%: Clinton/South Weber, Harrisville/Washington Terrace, West Bountiful/West Point). Unique share per page is 5–20%; county pages are thinnest (Morgan County 5%, Box Elder 6%, Cache 6%). The same four FAQ questions, with the city name swapped, are on every city page and in each page's `FAQPage` schema.
- **New (pick one; content owner decides):**
  1. Move the shared blocks (down payment answer, loan-limit FAQ, property-tax method, "Before you buy" checklist) to the county page, and on each city page replace them with one line: "Loan limits, property taxes and down payment help for Davis County →" linking `/utah/davis-county/`. Keep on the city page only what is local: utilities, schools, parks, secondary water, the city's own sources.
  2. Index only the cities with real local content (today the most distinct are Mountain Green, Ogden, Brigham City, Logan, Layton, Ogden Valley and Kaysville, at 15–20% unique text) and keep the rest `noindex` and out of `sitemap.xml` until each has at least three sections no other city page has.
- **Why:** 49 pages that differ mostly by name read as a scaled template. Google tends to leave such pages "crawled, not indexed" and can discount the whole set, including the good ones. Option 1 also makes the county pages worth indexing.

### M2. The production `*.pages.dev` address and `www` will serve a second indexable copy

- **Where:** Cloudflare Pages project settings / Cloudflare rules (not in the repo); `tools/security/site-policy.mjs` lists both apex and `www` in `SITE_ORIGINS`, but nothing redirects between them.
- **Current:** no host redirect. The build removes `noindex`, so `https://<project>.pages.dev/` and `https://www.summithomeloans.com/` would serve the same indexable pages (canonicals point to the apex, which helps but isn't a directive).
- **New:** at cutover, a Cloudflare redirect rule (or Bulk Redirect) sending `www.summithomeloans.com/*` and `<project>.pages.dev/*` to `https://summithomeloans.com/$1` with 301, path and query kept. If the `pages.dev` host can't be redirected, add `X-Robots-Tag: noindex` for that host only in a small Pages Function middleware. Add both to the launch checklist in `docs/launch-plan.md`.
- **Why:** duplicate hosts split signals and can surface the `pages.dev` URL in results. The `_redirects` file can't do this: it matches paths, not hosts.

### M3. The Learn guides are barely linked from the rest of the site

- **Where:** loan pages, `/first-time-buyers/`, `/refinance/`, `/va-home-loans/`, the city pages.
- **Current:** 22 of 29 guides have two or fewer internal links in (most only `/learn/` and `/sitemap/`). `/mortgage-loans/fha-loans/`, `/usda-loans/`, `/conventional-loans/`, `/jumbo-loans/`, `/va-home-loans/`, `/first-time-buyers/`, `/refinance/` and every city page link to **no** guide. Only `/buy-before-you-sell/` does.
- **New:** the "next pass" in `docs/research/content-gap-survey.md` §7, as a short "Read more" list on each page:
  - `/mortgage-loans/fha-loans/` → "Utah Housing FirstHome vs. FHA", "FHA loans on condos in Utah", "How to remove PMI or FHA mortgage insurance"
  - `/mortgage-loans/usda-loans/` → "USDA loans in northern Utah", "Buying a home with a well in Utah"
  - `/va-home-loans/` → "VA loans near Hill Air Force Base"
  - `/mortgage-loans/conventional-loans/` → "Can basement apartment rent help you qualify?", "Using gift money for a down payment"
  - `/mortgage-loans/jumbo-loans/` and `/high-balance-loans/` → "2027 loan limits in northern Utah"
  - `/first-time-buyers/` → "Utah first-time homebuyer programs", "Utah $20,000 first-time buyer help", "Who counts as a first-time homebuyer?"
  - `/refinance/` → "How to remove PMI or FHA mortgage insurance", "Texas cash-out refinance rules"
  - each city page's down payment section → "Utah first-time homebuyer programs"
- **Why:** one link from a hub tells search engines a page is unimportant. These guides target the questions the gap survey ranked highest; they need links from the pages that already get traffic.

### M4. `/reviews/` is in the sitemap but has almost no content, and its description promises what isn't there

- **Where:** `/reviews/` (route manifest `yes`; `content/meta-fixes.json` or page head for the description).
- **Current:** 36 words in `<main>`: the h1 "Summit’s Google reviews", one line, and "Read full reviews on Google". Description: "Read what clients wrote in full, including what they were buying or refinancing and how their loan went."
- **New:** set the manifest to `no` (keeps `noindex`, out of the sitemap) until an approved review display is live. If Alan wants it indexed anyway, the description becomes: "See Summit Home Loans’ client reviews on Google, in each client’s own words." (76 characters)
- **Why:** a thin page whose snippet promises full reviews invites a short visit and a bounce, and is a soft-404 candidate. *legal* (reviews and marketing claims).

### M5. City hero photos are 300–410 KB JPEGs with no smaller sizes

- **Where:** `/images/cities/*.jpg`, used as the `fetchpriority="high"` hero on all 49 city pages (the likely LCP element).
- **Current:** e.g. `<img src="/images/cities/clinton.jpg" width="1280" height="960" … fetchpriority="high">`, one 1280×960 JPEG per page, 300–410 KB each, no `srcset`, no WebP or AVIF.
- **New:** WebP (or AVIF with WebP fallback) at 640, 960 and 1280 wide, about 60–150 KB each, with `srcset` and `sizes` matching the layout; keep `width`/`height` and `fetchpriority="high"`.
- **Why:** a phone downloads the full 1280-wide JPEG before the hero paints. Cutting ~250 KB from the LCP image is the biggest single speed win on 49 indexable pages. (Static analysis; not measured in a browser this session.)

### M6. The homepage blocks rendering on 25 stylesheets, two from design-history folders

- **Where:** `/` (`dist/index.html` head).
- **Current:** 25 `<link rel="stylesheet">` tags (~114 KB unminified), including `/city-creek-examples/city.css` and `/homepage-options/editorial/style.css`; no font preload although the h1 is set in Oswald.
- **New:** in `tools/build-production.mjs`, concatenate the homepage's stylesheets in their current order into one `/home.bundle.css` (no visual change), and add `<link rel="preload" href="/fonts/oswald-preview.woff" as="font" type="font/woff" crossorigin>` as the about and team pages already do. Move the two history-folder rules into a live stylesheet when convenient.
- **Why:** every stylesheet must arrive before the first paint; 25 round trips on a slow phone network delay LCP on the most important landing page. The history-folder dependency is fragile: removing those folders would break the homepage. (Not measured; confirm with Lighthouse on the build.)

---

## Minor

### m1. Every `lastmod` in `sitemap.xml` is 2026-12-07

- **Where:** `tools/build-production.mjs` `lastmod()`.
- **Current:** pages without a `dateModified` take their last git commit date; the bulk commits put all 119 URLs on the same day. Uncommitted edits (e.g. today's `dist/index.html` changes) aren't reflected.
- **New:** keep the page's own `dateModified`; otherwise compute a hash of the page's `<main>` and only move `lastmod` when that hash changes (store hashes in `build/lastmod.json`), and run the production build from a clean commit.
- **Why:** search engines ignore `lastmod` once it proves unreliable; accurate dates speed up recrawl of guides that change (loan limits, programs).

### m2. Breadcrumb schema points at a redirect and a 404

- **Where:** `tools/seo/site-seo.mjs` `crumbs()`.
- **Current:** `/about-us/team/` lists `/about-us/` (301 to `/about/`); all 22 team profiles list `/team_member/` (no page, 404).
- **New:** in `crumbs()`, skip a path segment that has no page (`if (!names.has(at)) continue;`), so team profiles read Summit Home Loans → Meet the Summit team (`/about-us/team/`) → name, by mapping `/team_member/` to `/about-us/team/`.
- **Why:** breadcrumb items should be live 200 pages; matters once B2 makes the profiles indexable.

### m3. Homepage description uses a phrase the voice guide bans

- **Where:** `/`, `<meta name="description">` in `dist/index.html`.
- **Current:** "Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental."
- **New:** "Independent mortgage broker in Kaysville, Utah. See what you’d pay each month and at closing to buy a home, move up, refinance or buy a rental." (143 characters)
- **Why:** `voice-and-decisions.md` lists "talk through the numbers…" as a phrase to avoid; the new line leads with the outcome buyers compare. It also carries into OG, Twitter and `llms.txt` (rerun `site-seo.mjs` and `llms.mjs`).

### m4. `/mortgage-rates/` has a weak description and mostly repeats the homepage

- **Where:** `/mortgage-rates/` (description; h1).
- **Current:** description "Put the details for a personalized Summit Home Loans mortgage quote in one place." (82 characters). 73% of the page's text also appears on the homepage (the same rate wizard). The h1 is "Customize your live rate quote" while the page says "Sample pricing only… hypothetical, not available Summit pricing."
- **New:** description "Compare up to three sample loan options: monthly payment, APR and cash to close. Sample pricing only; call Summit for a real quote." (131 characters). Ask the accuracy and legal reviewers whether the h1 should drop "live" until live pricing is approved (decision D2).
- **Why:** the description should say what the page does and that the pricing is a sample; "live" next to hypothetical pricing is a mismatch a search snippet can't explain. *legal*.

### m5. `/disclosures/` and `/licensing/` repeat each other

- **Where:** `/disclosures/`, `/licensing/`.
- **Current:** 60% of `/licensing/`'s text (state licenses, regulators, Texas notice) also appears on `/disclosures/`; titles "Disclosures" and "Licensing and Disclosures".
- **New:** keep the full state list and Texas notice on `/licensing/` (the page the footer and Texas rule point to); on `/disclosures/` replace the repeated list with one line linking to it. Title for `/licensing/`: "State licenses and NMLS | Summit Home Loans".
- **Why:** two pages competing for the same queries; one clear home for licensing facts. *legal* (Texas notice placement must still satisfy 7 TAC 56.200).

### m6. `llms.txt` says Utah only and lists the homepage in the middle

- **Where:** `tools/seo/llms.mjs` (summary paragraph and title stripping).
- **Current:** "It helps Utah homebuyers and homeowners compare…"; the homepage appears 11th under "Main site" as "Summit Home Loans | Kaysville, Utah Mortgage Broker" (the suffix regex only strips a trailing "| Summit…").
- **New:** "It helps homebuyers and homeowners in Utah, Idaho, California, Texas and Florida compare…" (states per `policy-notes.md`); put the homepage first as "[Summit Home Loans home page](https://summithomeloans.com/)".
- **Why:** the site has Idaho, California, Texas and Florida guides that state Summit is licensed there; AI answer engines quote this file directly. *Accuracy* to confirm the state list wording.

### m7. Web fonts are WOFF, not WOFF2, and preloaded on only 24 pages

- **Where:** `/fonts/oswald-preview.woff` (34 KB), `/fonts/worksans-preview.woff` (57 KB); `@font-face` in `summit-modern-system.css`, `summit-reviewed-type.css`, `buyer-resources/resources.css`, `booking-preview/preview.css`.
- **New:** convert both to WOFF2 (same glyph subset), list WOFF2 first in each `src`, and preload Oswald on every page whose h1 is the LCP element.
- **Why:** about a quarter smaller on every first visit; the metric-matched fallbacks already keep layout shift low.

### m8. Structured data names a smaller service area than the site covers

- **Where:** `tools/seo/site-seo.mjs` `business.areaServed` and `LOAN_ROUTES` (`areaServed: Utah`).
- **Current:** five Utah counties; each loan product "Utah".
- **New:** keep the five counties and add `{ "@type": "State", "name": "Idaho" }` and the other licensed states to `business.areaServed`; leave loan products at Utah unless Summit offers them in the other states.
- **Why:** the schema should match the licensing page and the state guides. *Accuracy* to confirm which products are offered where.

### m9. Two pages target "review my mortgage quote"

- **Where:** `/compare-loan-estimates/` (h1 "Compare your mortgage quote") and `/quote-review/` (h1 "Already have a quote?").
- **Current titles:** "Compare your mortgage quote" and "Mortgage Quote Review".
- **New:** `/compare-loan-estimates/` title "Compare two Loan Estimates side by side | Summit Home Loans" (the self-serve comparison); keep `/quote-review/` as the ask-Summit page and link each to the other.
- **Why:** near-identical titles split one query between two short pages (177 and 180 words).

---

## Polish

- **p1.** Every Learn guide's `Article.image` and every page's `og:image` is the same share image. A guide-specific 1200×630 image would make shared links and Discover cards distinct.
- **p2.** Seven guide titles end "| Summit" and twenty-two "| Summit Home Loans" (shortened to stay under 60). Fine; pick one rule when titles are next edited.
- **p3.** `/rate-assumptions/` is `noindex,nofollow` though five indexable pages link to it and it backs the sample-rate disclosures. Consider indexing it; for pages kept out on purpose, use `noindex` alone so links still pass.
- **p4.** `/images/summit-foothills.webp` on the homepage is 619 KB (lazy-loaded). Re-encode to under 200 KB.
- **p5.** The Organization `logo` is an SVG. Add a square PNG (at least 112×112) for Google's logo guidelines.
- **p6.** City FAQ "What are the 2026 loan limits in Davis County?" already gives 2027 figures in the answer; from January 1 make the question "What are the 2027 loan limits in Davis County?" (template in the city generator; *accuracy*).

## Checked and fine

- `robots.txt`: search, AI answer and (per Alan's decision) AI training crawlers allowed; scrapers blocked; `/api/` and host internals disallowed; sitemap line present. `ai.txt` mirrors the training decision. `Disallow: /.netlify/` is harmless on Cloudflare.
- `noindex` is only where intended: 26 pages (team profiles per B2, `/booking-preview/`, `/get-started/`, `/rate-assumptions/`, `/realtors/sign-in/`); sitemap and robots meta agree on all 145 pages; every page has one self-referencing apex canonical.
- No `hreflang` anywhere: correct for an English-only, single-country site.
- No `Review` or `AggregateRating` markup anywhere. FAQ schema only on visible `<details>` FAQs (86 pages; Google limits FAQ rich results to government and health sites, so this is for AI answer engines, not snippets).
- Design-history pages are dropped from the build and not linked from any live page.
- All images on indexable pages have `width`/`height`; heroes use `fetchpriority="high"`, not lazy loading.
- `llms.txt` (dist) already lists `/realtors/events/` and `/realtors/training/` (manifest `yes`); they were skipped here and will need this review once built.

## Not verified

- Old-site URL inventory and which `/team_member/` and `/ut/<city>/` URLs are indexed: needs the live-site crawl and a Search Console export.
- That Cloudflare Pages adds `X-Robots-Tag: noindex` only to preview deployments, not to the production `pages.dev` host, and that `/*.css`-style patterns work in its `_headers`: check Cloudflare's Pages docs before cutover.
- Core Web Vitals: no browser run this session. Run Lighthouse (mobile) on `/`, one city page and one guide from `build/production` served locally.
- The Render preview's response headers (whether it adds `X-Robots-Tag` for PDFs and images): fetch a PDF from the preview and read the headers.

## Verdict

**RETURN for launch; no action needed for the private preview.** The build is clean on the basics (canonicals, sitemap, robots, schema validity, titles). Before cutover, B1 and B2 must be fixed or they will drop pages that rank today, and M1–M2 should be settled so the new site doesn't start with a duplicate-content problem.
