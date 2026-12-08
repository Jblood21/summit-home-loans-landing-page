# Summit UI, UX, speed and indexing review (Dec 7 2026)

Builds on `docs/research/design-review.md` (font split, 24 stylesheets, contrast defects, token proposal), `docs/design/imagery-and-textures-plan.md` and `dist/summit-textures.css`. Those findings are not repeated here unless the status changed.

**Bottom line.** The site now reads as one brand: every page renders Oswald 500 headings and Work Sans body (it was 13 pages before, 105 still on Manrope/Inter). The phone header overlap on Home Plan, the 1.65:1 link on Mortgage Rates, the 41px "Call Summit" button, the 23px footer links and the font-swap layout jump on Client help are fixed in shared CSS. The biggest remaining speed cost is request count (homepage: 26 render-blocking stylesheets plus an `@import` chain) and unsized photos on phones (297 KB hero, 100–216 KB JPEG video thumbnails). Fixing those needs edits in files other agents own; exact changes are in section 6.

How measured: a separate headless Chrome 158 driven over the DevTools protocol (the shared browser pane was at its tab cap and other agents' tabs had to stay open), cache disabled, against http://127.0.0.1:4175. Numbers come from `performance.getEntriesByType('resource' | 'navigation' | 'paint')` plus buffered `largest-contentful-paint` and `layout-shift` observers. Loopback timings are noisy (±100 ms); byte counts, request counts and CLS are the stable numbers. Screenshots were taken at 320, 390, 768, 900, 1024, 1280 and 1440px.

---

## 1. What I changed (shared files only)

| File | Change | Why |
|---|---|---|
| `dist/summit-modern-system.css:1-56` | Replaced the Manrope/Inter `@font-face` pair with Oswald/Work Sans (same family names and files as `summit-reviewed-type.css`, so pages loading both download each font once). Added token variables (`--summit-action`, `--summit-ink-deep`, `--summit-logo-blue`, radii `--summit-r-sm/md/lg`, elevations `--summit-e-1/2`, motion durations). | One type system sitewide (section 2.1). Tokens give the planned consolidation one place to start. |
| `dist/summit-modern-system.css:20-35` | Metric-matched fallback faces (`Summit Oswald Fallback`, `Summit Work Sans Fallback`: local Arial/Helvetica/Roboto with `size-adjust` 86.8% / 111.6% and ascent/descent overrides measured from the real fonts in Chrome). | The font swap moved headings and buttons. CLS on /client-help/ at 1280px went **0.168 → 0**; /privacy-policy/ 0.0145 → 0; /learn/buying-before-you-sell/ 0.0144 → 0. |
| `dist/summit-modern-system.css` heading rules | h1–h4 now Oswald 500, letter-spacing −.012em (was Manrope 650/700, −.037em; hero h1 750, −.05em). | Matches the approved homepage treatment. |
| `dist/summit-modern-system.css:131-158` | Shared header/footer/focus block: `.mast-utilities` layout and `.mast-client` hidden under 900px (this rule only existed in `whole.css`, which Home Plan doesn't load); `.mast-call` 44px; one `:focus-visible` ring (3px logo blue, white on dark bands); footer links 44px rows under 760px; 761–1080px masthead squeeze rules moved here from `summit-reviewed-type.css`; `text-wrap: balance` on h1–h3 and `pretty` on body copy; a sitewide `prefers-reduced-motion` guard. | Fixes the "Client help" link sitting on the logo at 390px on Home Plan; Fitts/WCAG 2.2 target size; no orphaned single words in headings ("Before you buy in / Kaysville"). |
| `dist/summit-reviewed-type.css:3` | Added the fallback faces to its font stacks. | Same CLS fix on the 13 pages that load it. |
| `dist/architecture.css:1` | Removed the two P052 `@font-face` rules; `--display` now points at the Oswald token. | City and About pages were downloading **P052-Roman.otf (108 KB, OpenType, no compression)** on first paint because headings briefly matched the old `--display` before the last stylesheet arrived. The file stays on disk; `tools/downloads/build-downloads.mjs` still uses it for PDFs. |
| `dist/architecture.css:25,65`, `dist/fieldguide.css:42,58`, `dist/journeys.css:7` | Hard offset "sticker" shadows (`5px 6px 0 #d8cfbd`, `9px 10px 0 …`, `10px 13px 0 …`) → one soft elevation `0 8px 24px rgba(24,49,70,.14)`. | Design review defect 10: three shadow eras on one page read as a template kit. |
| `dist/rate-assumptions.css` (last 2 lines) | `.rates-hero .summit-rate-assumptions-link a` white, underlined. | "See rate assumptions" on the navy rates hero was **1.65:1**; now ~13:1. |
| `dist/team_member/*/index.html` (9 pages with a photo) | The above-the-fold advisor photo: `loading="lazy"` → `fetchpriority="high"`. | It was the LCP element and lazy-loading delayed it. /team_member/alan-blood/ LCP at 1280: 320 → 172 ms. |
| `dist/team_member/*/index.html`, `dist/about/index.html`, `dist/about-us/team/index.html` | `<link rel="preload" href="/fonts/oswald-preview.woff" as="font" type="font/woff" crossorigin>` before the first stylesheet. | The h1 is the LCP element on these pages; the heading font now starts with the HTML. |

Before/after screenshots (kept in the session scratchpad, not committed):
- **Home Plan, 390px.** Before: "Client help" link drawn over the Summit logo, header cramped. After: logo, "Call Summit" (44px) and Menu only, same as every other page.
- **Kaysville city page, 390 and 1280px.** Before: Manrope 650, tight geometric heading, side-card heading broke as "Before you buy / in Kaysville" in a different face from the homepage. After: Oswald 500, same voice as the homepage hero; side-card heading balanced.
- **Mortgage Rates, 390px.** Before: Manrope heading, blue "See rate assumptions" nearly invisible on navy. After: Oswald heading matching the homepage wizard heading, white underlined link.
- **Buy before you sell, 1280px.** Before: "Start with these numbers" card with a tan hard-offset shadow. After: soft ink-tinted shadow; card reads as a panel, not a sticker.
- **Team page, 1280px.** Now Oswald names and h1; layout unchanged.
- **All pages, 320px.** No horizontal scroll on any of the 14 pages checked; homepage hero still fits all three paths above the fold.

`npm test`: all groups passed after my changes. A later run shows two failures from other agents' in-progress work, not from these files: `tools/tests/seo.test.mjs:85` (the /learn/ description changed in `dist/learn/index.html`) and `portal/test/portal.test.mjs:92` (account lockout).

---

## 2. Visual system review

### 2.1 Type: Oswald 500 + Work Sans, everywhere (decided and shipped)
- **Why this pair:** it's the approved direction in `docs/handoff/visual-system.md` and a hard rule in `AGENTS.md` ("Preserve … Oswald/Work Sans"); it's Alan's existing pair from The Mortgage Expert, so it carries his recognition; Oswald's narrow width keeps long mortgage headings ("Customize your live rate quote", "Reverse mortgages for homeowners 62 and older") to two or three lines at 320px.
- **Conflict to settle:** the `summit-web-style` skill says *Source Serif 4 headlines / Source Sans 3 body* for all Summit work. The project rules and approved handoff say Oswald/Work Sans. I followed the project rules. Alan should pick one and update the other source; if he picks Source Serif/Sans, the token change is two `@font-face` rules and two variables in `summit-modern-system.css` now.
- **Scale:** headings are still sized per page sheet (about 20 different h1/h2 clamps). Adopt the fluid scale from design-review section 4 (`--fs-display` … `--fs-small`) during consolidation; don't retrofit page by page.
- **Money:** add `font-variant-numeric: tabular-nums` to every result figure (already on inputs and plan totals).

### 2.2 Color, spacing, radii, elevation
- Tokens now exist in `summit-modern-system.css` but most page sheets still hard-code hex values (566 unique per the earlier review). Map old variables (`--navy`, `--blue`, `--night`, `--deep`) onto the tokens in the consolidated base sheet so old rules inherit the right values without edits.
- Radii: four values (4/8/16/pill). Shadows: none by default, `--summit-e-1` for linked cards, `--summit-e-2` for floating panels. Hard offset shadows are gone from the shared sheets; one remains in page sheets (search `px 0 #` when consolidating).

### 2.3 Buttons, links, forms
- Five button looks on the homepage (lime 7px/720, lime 7px/750, paper 5px/700, white 3px/700, ghost) plus the hero path cards. Keep three: **primary** (action blue fill, white), **accent** (lime, ink text, one per view, only on navy or charcoal), **secondary** (1.5px ink outline). On light backgrounds lime is not the highest-contrast element (ink on lime is fine, but lime against stone/paper is 1.3:1 as a shape), so on light bands the primary should be action blue; Home Plan, Realtors and Buy-before-you-sell use lime on beige.
- Quote wizard: the loan-purpose radios use `accent-color` 16px dots inside 47px rows (`dist/mortgage-rates/wizard.css:25-28`). Replace with a segmented choice (both options 48px, selected = ink fill + check) as specified in design-review section 5.
- Labels sit above inputs and inputs are 48px: good. The team "Find someone by name" field has no placeholder or helper; fine, but it needs a visible result count (`aria-live`) so typing is acknowledged within 400ms.

### 2.4 Iconography, imagery, textures
- Almost no icons: keep it that way. The Google "G" in the proof rail is a styled letter, not the Google mark: good for trademark reasons.
- **Team page placeholder tiles** (initials "CF", "TA", "BB" on beige) are the most "template" element on the site. Until photos arrive, set the tile background to the brick texture at low opacity with Oswald initials, or drop the tile and use the lined-list pattern for people without photos.
- **Oak-slat strip on tool cards** (`summit-textures.css:28-32`, lead's file): at 320–390px the 160px-tall slat image is cropped to a thin band and reads as a dashed loading bar above "Estimate what a HECM could provide" and the Home Plan tool. Proposal for the lead: at `max-width:600px` set the strip height to 10px and `background-size:auto 60px`, or hide it under 600px.
- **Rug-border strip:** reads well above the footer and under the homepage hero.
- **Realtors "Sign in and tools" band** is still pale blue (`#e9eef4`-ish), outside the palette. Change to stone `#F4F2EE` in the Realtors sheet (portal agent).

### 2.5 Motion
- Very little motion, which is right. `html{scroll-behavior:smooth}` (`style.css:2`) is now neutralised under reduced motion by the new guard in `summit-modern-system.css`. No animation delays content.

### 2.6 Template vs custom: specific premium moves (warm mountain modern)
1. One type voice everywhere (done).
2. Real office brick behind the second-opinion panel and team strip: keep, and add it behind the "Visit the office" block on About.
3. Replace the beige initials tiles with photos (shot list in the textures plan).
4. Charcoal footer with the rug border: done; add the office address as a small map-style line drawing of Main St, Kaysville (original SVG, under 5 KB) instead of a generic map link.
5. Numbers set in Oswald with tabular figures on every result panel (Home Plan, HECM, BBYS, wizard) so the tools look like one instrument set.
6. Drop the lime-on-beige combination on light bands (section 2.3); lime becomes the "one action on dark" signature.

### 2.7 Page notes

| Page | Notes |
|---|---|
| Homepage | Strongest page. 26 stylesheets including two experiment sheets (`dist/index.html:25`, `city-creek-examples/city.css`, `homepage-options/editorial/style.css`). Hero photo has no `srcset`. Reviews card on charcoal reads well. Six video thumbnails are 1280×720 JPEGs, 74–216 KB each. |
| Home Plan | Header fixed. Lime primary on stone; make it action blue. LCP is the Layton photo (221 KB, `fetchpriority="high"` set, good) at 1680px wide; add a 960px variant for phones. |
| Rate quote wizard (/#rate-quote, /mortgage-rates/) | Headline says "Customize your live rate quote" while the panel says "Sample pricing only": the word "live" contradicts the label (AGENTS rule 3). Suggest "Build a sample rate quote" until pricing is live. Radio pattern (2.3). Mortgage Rates now loads 11 stylesheets and 11 scripts (was 10 and 7 an hour earlier: lead-capture work in progress). |
| Buy before you sell | Clean. Card shadow fixed. CLS 0.009 at 1280. |
| Reverse mortgage / HECM | CLS 0.032–0.044 at 1280 from the estimate panel growing after its script runs (`SECTION.plan-work.hecm-tool`). Reserve the result height (`min-height` on the results block) in `reverse.css`. Slat strip at 320 (2.4). |
| City pages (/utah/…) | Lined-list pattern works and is genuinely useful. Contours texture is quiet and local. Phone numbers next to links are 24px tall; give `.resource-phone` `padding-block:.6rem` for 44px rows. |
| /learn/ articles | Clean reading measure; LCP is text (good). Add a visible "Updated" date near the h1 (helps trust and freshness signals). |
| Team / About | Initials tiles (2.4). Team photos have `alt=""` beside the name heading: acceptable, since the name is the heading. |
| Realtors | Pale blue band (2.4). The h1 "Help your buyers make a better offer." runs one line at 1280; fine. |
| Client help | CLS fixed. One primary action in view; good. |
| Policies | Long pages read well in Oswald h2s. Add an in-page table of contents for privacy (7,000px tall at 390). |

---

## 3. UX and accessibility (WCAG 2.2 AA)

- **Navigation:** 7 top-level items (Buy, Refinance, Rates, Tools, For Realtors, About, Client help) plus "Client help" and "Call Summit" in the utilities. Alan's standard is 5. Suggest: Buy · Refinance · Rates & tools · Realtors · About, with Client help kept as the utility link only. Needs Alan's call (IA change).
- **Mobile header:** logo, Call Summit (44px now), Menu. Menu is a native `<details>`: works without JS and is crawlable. Add `aria-current` styling inside the open menu and close it on Escape (small script, optional).
- **Tap targets:** footer and header fixed. Remaining under 44px on phones: "Read Summit's 618 Google reviews" (21px, homepage), "Watch on YouTube" rows (24px), city resource links (24–26px), Home Plan tab buttons "Monthly budget/Cash to close/Purchase timing" (26px), HECM FAQ summaries (35px). All pass WCAG 2.2's 24px minimum; they miss Alan's 44px rule.
- **Focus:** one visible ring sitewide now (3px logo blue, white on dark). Keyboard-only run through the wizard and Home Plan was not done (Not verified).
- **Landmarks/headings:** every page has one `<header>`, one `<main>`, a `<footer>`, labelled navs, exactly one h1. Homepage heading order is sound (h1 → h2 sections → h3).
- **Contrast:** automated scan of home, rates, realtors, Home Plan, Kaysville, client help and team found one failure (the rates link, fixed). The homepage reviews card hit was a false positive (light card over a texture image).
- **Forms:** labels above fields, 48px inputs. Postel: confirm money inputs accept "$450k" (calculators test suite passes; not checked by hand).

---

## 4. Speed

### 4.1 Per page, 1280px, cache disabled

| Page | CSS req | JS req | Fonts | Total req / KB before | Total req / KB after | LCP element | LCP ms before → after | CLS before → after |
|---|---|---|---|---|---|---|---|---|
| / | 26 (25 in head + `@import`) | 12 | 89.5 KB | 47 / 1072 | 47 / 1075 | hero photo `city-tour.webp` (297 KB) | 712 → 272–468 | 0.0035 → 0.0003 |
| /home-plan/ | 10 | 4 | 89.5 | 21 / 474 | 21 / 476 | Layton photo (221 KB) | 540 → 276 | 0.009 → 0.009 |
| /mortgage-rates/ | 10 → 11* | 7 → 11* | 71.7 → 89.5 | 22 / 351 | 27 / 404* | h1 | 304 → 192 | 0.018 → 0 |
| /buy-before-you-sell/ | 10 | 2 | 89.5 | 17 / 212 | 17 / 214 | h1 | 404 → 392 | 0.009 → 0.009 |
| /reverse-mortgage/ | 10 → 11* | 3 → 7* | 89.5 | 22 / 275 | 27 / 310* | h1 | 396 → 176 | 0.044 → 0.032 |
| /utah/kaysville/ | 9 | 1 | 71.7 (+108 KB P052 on phones) → 89.5 | 17 / 182 (390px: 297) | 17 / 202 (390px: 202) | h1 | 424 → 340 | 0.0005 → 0.003 |
| /learn/buying-before-you-sell/ | 9 | 0 | 89.5 | 14 / 173 | 14 / 175 | h1 | 340 → 140 | 0.014 → 0 |
| /about/ | 7 | 1 | 71.7 (+108 KB P052 on phones) → 89.5 | 13 / 150 (390px: 266) | 13 / 170 (390px: 170) | h1 | 268 → 244 | 0 → 0.003 |
| /about-us/team/ | 7 | 1 | 71.7 → 89.5 | 22 / 390 | 22 / 410 | h1 | 2896† → 252 | 0.001 → 0.002 |
| /team_member/alan-blood/ | 8 | 1 | 71.7 → 89.5 | 16 / 297 | 16 / 318 | portrait / video poster | 320 → 172 | 0.001 → 0 |
| /realtors/ | 7 | 0 | 71.7 → 89.5 | 12 / 149 | 12 / 169 | (text) | — → 260 | 0 → 0.006 |
| /client-help/ | 7 | 0 | 71.7 → 89.5 | 12 / 149 | 12 / 170 | h1 | 204 → 128 | **0.168 → 0** |
| /privacy-policy/ | 8 | 0 | 71.7 → 89.5 | 13 / 150 | 13 / 171 | first h2 | 140 → 124 | 0.0145 → 0 |
| /affordability/ | 8 | 1 | 71.7 → 89.5 | 16 / 173 | 16 / 193 | tool section | 252 → 296 | 0.010 → 0.003 |

\* Changed by the lead-capture agent during the review, not by me. † One-off outlier in the before run.

Reading the table honestly:
- **Font bytes went up 17.8 KB** on the ~105 pages that used Manrope/Inter (both woff2) because Oswald and Work Sans ship as plain **woff** (`fonts/oswald-preview.woff` 34 KB, `worksans-preview.woff` 57 KB). Converting both to subset woff2 (section 5, step 2) should bring the pair to roughly 45–55 KB, below the old pair. Phones on city and About pages also stopped downloading the 108 KB P052 OTF, so those pages are net **−95 KB** at 390px.
- **CLS** is now under 0.01 on every page checked except reverse mortgage (script-driven, see 2.7).
- **Render-blocking CSS:** every page blocks on 7–25 stylesheets in `<head>`, and `summit-modern-system.css:1` `@import`s `summit-textures.css`, adding a second round trip before first paint on all 118 pages. Total CSS is small (41–122 KB uncompressed); the cost is the number of requests and the chain, not bytes.
- **Images:** all 154 `<img>` tags have width/height (no CLS from images); 126 have no `loading` attribute, but the scan found no below-the-fold image without lazy loading on the 14 pages measured. No `srcset` anywhere. Video thumbnails are JPEG at 1280×720 (74–216 KB each, 6 on the homepage) shown at about 360px wide.
- **Unused CSS:** the homepage ships rules for Home Plan, affordability, mortgage-rates, City Creek and the editorial experiment. Coverage wasn't measured with the Coverage panel (Not verified), but `/homepage-options/editorial/style.css` and `/city-creek-examples/city.css` are wholly experiment sheets.
- **JS:** vanilla ES modules, 0–12 per page, all `type="module"` (deferred). Not a bottleneck.

### 4.2 CSS consolidation plan

Today: 45 CSS files; homepage 25 `<link>` + 1 `@import`; typical interior page 7–9.

Target: **three files per page, never more.**

| Layer | File | Contents (in this cascade order) | Loaded by |
|---|---|---|---|
| 1. Base (critical) | `/css/summit-base.css` | tokens + `@font-face` (from `summit-modern-system.css`), the reset and base type from `style.css` lines 1–3, `architecture.css`, header/footer from `whole.css`, `summit-contact.css`, `summit-textures.css` (inlined, no `@import`), `summit-reviewed-type.css` hero rules, shared buttons/forms/focus | every page |
| 2. Family | `/css/summit-content.css` | `resource-library.css`, `utah/city-help.css`, `utah/city-place-details.css`, `team-directory.css`, `summit-advisor.css`, `summit-policy.css`, `fieldguide.css`, `journeys.css`, `buyer-guide.css`, `learn/learn.css` | city, learn, team, policy, loan pages |
| 2. Family | `/css/summit-tools.css` | `home-plan/plan.css`, `budget.css`, `progress.css`, `mortgage-rates/rates.css`, `wizard.css`, `affordability/affordability.css`, `home-quote.css`, `home-affordability.css`, `rate-assumptions.css`, `summit-interior.css`, `summit-start.css` | homepage, Home Plan, rates, affordability, BBYS, HECM, quote review |
| 3. Page | the page's own sheet (`reverse.css`, `move.css`, `summit-homepage.css` + `home-sections.css` + reviews/newsletter/expert-results merged into `summit-home.css`) | one page only |

Drop from production: `homepage-options/editorial/style.css`, `city-creek-examples/city.css` (move any rule the homepage still needs into `summit-home.css` first), `summit-modern-system.css`'s Manrope/Inter leftovers (already gone), the Manrope/Inter/P052 font files once nothing references them (keep P052 for the PDF builder).

**Build step: worth it, and small.** `tools/build-css.mjs` (Node, no dependencies):
1. Read a manifest (`tools/css-bundles.json`) listing the source files per bundle in cascade order.
2. Concatenate, strip comments and whitespace (a 20-line minifier is enough for this CSS; or add `lightningcss` if Alan approves a dependency), write `dist/css/<bundle>.<hash8>.css`.
3. Rewrite each page's `<link rel="stylesheet">` block to the 2–3 bundle links, and add `<link rel="preload" as="font">` for Oswald only (the LCP heading font).
4. Run inside `tools/build-production.mjs` (security agent owns that file), keep sources in `dist/` untouched for preview, and add a test that every page links at most 3 stylesheets and no `@import` remains.

Expected effect: homepage 26 → 3 CSS requests; interior pages 7–9 → 2–3; one fewer round trip everywhere (no `@import`). Bytes roughly flat (compression across one file is slightly better).

---

## 5. SEO and indexing (design side)

The generators (`tools/seo/*.mjs`) output looks right: canonical, Open Graph and Twitter tags on every page; `BreadcrumbList` JSON-LD on every page except the homepage (correct); `FinancialService`, `FAQPage` and `WebPage` on city pages; `sitemap.xml` with 88 URLs; `llms.txt` with company facts and sample-pricing caveats. `noindex,nofollow` is still on every page (intentional for the private preview; AGENTS rule 1).

- **Heading hierarchy:** one h1 per page on all 119 pages; no skipped levels in the pages sampled.
- **Crawlable navigation:** header, mobile menu (`<details>`) and footer are plain `<a href>` links in the HTML; no JS needed. Good.
- **Breadcrumbs:** visible crumb links exist on city, reverse and team pages ("Davis County", "Loan options", "About Summit"), but they show only the parent. Make them full trails on deep pages (`Home › Utah › Davis County › Kaysville`) as an `<nav aria-label="Breadcrumb"><ol>` so the visible trail matches the JSON-LD.
- **Content without JS:** all body text is server-rendered HTML. Tool results need JS (expected). The homepage reviews card says reviews "will appear here", which is honest.
- **Images:** descriptive file names for photos (`layton-neighborhood.webp`, team names); `city-tour.webp` is a misleading name for the family hero; video thumbs have `alt=""` next to a visible title (fine). Add `srcset` for LCP photos (section 6).
- **Core Web Vitals:** LCP under 0.5 s and CLS under 0.05 on loopback for every page checked; real-network values depend on hosting (Not verified).
- **Mobile-first parity:** same content at 320 and 1280; nothing hidden on phones except the duplicate "Client help" utility link (still in the Menu and footer).
- **No `robots.txt`** in `dist/`. Add one at launch with the sitemap URL (the security/launch owner should do it with the noindex removal).

---

## 6. Ranked list: remaining improvements (impact vs effort)

| # | Change | Impact | Effort | Owner / exact change |
|---|---|---|---|---|
| 1 | **CSS bundles + build step** (section 4.2), and remove the `@import` at `dist/summit-modern-system.css:1` by linking `summit-textures.css` directly (or bundling it). | High (render-blocking requests 26 → 3 on home; one fewer round trip sitewide) | Medium | Lead + security agent (`tools/build-production.mjs`). Interim, the lead can replace the `@import` with `<link rel="stylesheet" href="/summit-textures.css">` right before `summit-modern-system.css` on each page. |
| 2 | **Convert fonts to subset woff2.** `pyftsubset oswald-preview.woff --flavor=woff2 --layout-features='*' --unicodes='U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212'` (same for Work Sans), then change both `@font-face` `src` lines in `summit-modern-system.css`, `summit-reviewed-type.css`, `booking-preview/preview.css`, `buyer-resources/resources.css` to `.woff2` / `format("woff2")`. | High (≈ −35–45 KB on every first visit) | Low (needs Python fontTools installed; not on this machine) | Anyone; I didn't install tools without approval. |
| 3 | **Homepage: drop experiment sheets** `dist/index.html:25` (`/city-creek-examples/city.css`, `/homepage-options/editorial/style.css`) after moving any rule still used into `summit-homepage.css`. | Medium-high (2 requests, removes risky dependency) | Low-medium | Homepage agent. |
| 4 | **Responsive hero and poster images.** Export `city-tour` at 640/960/1536 WebP and use `<img class="cc-photo" fetchpriority="high" src="/images/city-tour-1536.webp" srcset="/images/city-tour-640.webp 640w, /images/city-tour-960.webp 960w, /images/city-tour-1536.webp 1536w" sizes="100vw" width="1536" height="1024" alt="">`. Same for `layton-neighborhood.webp` on Home Plan (`sizes="(max-width:760px) 100vw, 50vw"`). Convert `images/video-thumbs/*.jpg` to 640w WebP (expect ~25–40 KB each vs 74–216 KB). | High on phones (≈ −200 KB hero at 390px, −500 KB thumbnails on home) | Low-medium | Homepage agent (home, Home Plan), me or lead for the image files. |
| 5 | **Wizard copy and controls:** "live rate quote" → "sample rate quote" while pricing is sample; segmented choice for loan purpose (`wizard.css:25-28`). | High (trust, AGENTS rule 3) | Low | Lead-capture agent; copy needs Alan's OK. |
| 6 | **One button system** (section 2.3): primary action blue on light bands, lime only on dark. Pages: Home Plan, Realtors, BBYS, Client help. | Medium (squint test: CTA lands first) | Low once bundled | Whoever owns each page; or a shared `.atlas-button.lime` override on light bands in the base sheet after agents agree. |
| 7 | **Navigation to 5 items** (section 3). | Medium | Low (HTML in ~118 headers, generator-friendly) | Alan decides; then a scripted header replace. |
| 8 | **Team initials tiles** → brick-backed monogram or photos. | Medium (most "template" element) | Low | `team-directory.css` (shared; I left it for the photo decision). |
| 9 | **Slat strip on phones** `summit-textures.css:28-32`: add `@media(max-width:600px){#rate-quote::before,.plan-work::before,.realtor-tools::before,.bbys-tool::before,.hecm-tool::before{height:10px;background-size:auto 60px}}`. | Low-medium | Trivial | Lead (owns textures). |
| 10 | **Realtors band** to stone `#F4F2EE`. | Low | Trivial | Portal agent. |
| 11 | **HECM CLS:** reserve result height in `reverse.css`. | Low | Trivial | Lead-capture agent. |
| 12 | **44px rows** for homepage review link and YouTube rows, city `.resource-phone`, Home Plan tabs. | Low-medium | Trivial | Homepage agent / `resource-library.css` (shared). |
| 13 | **Full visible breadcrumbs** on city and learn pages. | Low-medium (SEO + wayfinding) | Low | City generator owner (`tools/seo/city-help.mjs` or the city guide generator; run in a scratch copy per AGENTS rule 5). |
| 14 | `robots.txt` with sitemap at launch. | Medium at launch | Trivial | Launch owner, with Alan's approval. |

---

## Not verified

- Real-network Core Web Vitals (only loopback, headless, cache disabled). A Lighthouse run on the hosted preview would check them.
- Font-swap behaviour on Safari/iOS and Android: the fallback faces use `local("Arial")`/`local("Roboto")`; Safari supports `size-adjust` from 17. Checking on a real iPhone and Android phone would confirm.
- Keyboard-only flow through the wizard, Home Plan and the mobile Menu (focus ring was checked visually only on links).
- Unused-CSS percentages (DevTools Coverage was not run).
- woff2 savings estimate (fontTools isn't installed here; the estimate is from typical woff→woff2 ratios).
- Whether the lead-capture agent's added stylesheet/scripts on Mortgage Rates and Reverse Mortgage are final.
- The 9 advisor pages: only Alan Blood's page was measured after the `fetchpriority` change; the other 8 have the same markup.
