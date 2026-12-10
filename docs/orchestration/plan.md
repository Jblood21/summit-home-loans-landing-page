# Summit website plan: merged reports, December 8, 2026

Written by `summit-orchestrator`, December 8, 2026, against private preview v43. This plan only orders and tracks the work. It publishes, deploys, switches on and commits nothing. Every decision that needs Alan is in `docs/alan-decisions.md`, one line each with a recommended answer.

**Sources merged:**
- **Legal:** `docs/compliance/policy-notes.md` and `chat-text-ai.md`. Counsel has nothing open; the wording changes are already applied to `/disclosures/`, `/licensing/`, `/privacy-policy/` and consent text v2.
- **HighLevel:** `docs/crm/highlevel-opportunities.md`, `events-and-training.md` and `form-wiring.md`.
- **Marketing:** `docs/marketing/growth-plan.md` and `nurture-sequences.md`.
- **Chat:** `docs/chat/simulation-results.md` and `what-we-need-from-alan.md`.
- **Portal:** `docs/portal/lo-tools.md`.
- **Design stage 1:** `docs/design/reviews/2026-12-08-full-site/*`. A fix pass and a font study are running now.
- **Content stage 1:** `docs/content/reviews/2026-12-08-full-site/*`. Not fixed yet.
- **Background:** `docs/launch-plan.md` and `docs/research/*` (the L# and A# decisions).

**Alan's decisions so far:**
- Main menu: the 5-item menu is approved.
- Review count: not shown anywhere.
- Chat: no 90-day suggest-only period; the AI launches once the simulation set passes inside HighLevel.
- Host: Cloudflare Pages is recommended but not set up yet.
- Ads: he wants ad pixels and the Google Ads tag. The IDs aren't provided yet.
- Consent bar: slim and non-blocking.
- ARIVE: he wants milestone automation. ARIVE sends no notices today.
- LO pages: loan officers can edit their own pages, with approval.
- Fonts: the design team picks. Alan likes the typography on themortgageexpert.com.

**Confirmed by Alan on 2026-12-07 (`launch-plan.md`):**
- Summit offers Utah Housing loans.
- Image rights are valid. AI office images stand in until the shoot.
- City pages use county tax rates.
- ARIVE logins are the users' own.

## How to read the tags

- **Owner** is the agent from `docs/agents.md`. "Main" means the main session, which does layout and decides.
- **Effort:** S is under half a day, M is 1 to 3 days, L is longer or waits on someone else.
- **Impact:** Leads (lead volume), Conv (conversion and trust), Risk (legal, compliance or launch risk).
- **Status:**
  - ready
  - in progress
  - needs legal (`summit-legal-checker` first)
  - needs Alan (see the decisions file)
  - blocked by vendor
- **Gates:** the review gates in `AGENTS.md` that must pass before the change ships.
  - **L** = legal checker PASS.
  - **D** = design stages 1 to 4, ending with the director's APPROVE.
  - **C** = content stages 1 to 4, ending with the editor-in-chief's APPROVE.
  - Every change also needs `npm test` green, plus a `summit-qa-tester` pass on the changed pages.

---

## 1. Conflicts and how they're resolved

The rules: a legal verdict beats every other agent's view. An Alan decision beats a reviewer's preference, but not a hard rule in `AGENTS.md` and not a legal verdict. Between two reviewers in the same gate, that gate's supervisor (design director or editor-in-chief) has the final word, and the resolution below is the recommended starting point.

| # | Conflict | Resolution | Routed to |
|---|---|---|---|
| R1 | **Homepage meta description.** Voice, SEO, humanizer and indexing each wrote a different text. All four remove "Talk through". | Use: **"Summit Home Loans is an independent mortgage broker in Kaysville, Utah. Compare loan options, get a second opinion on a quote and plan your cash to close."** (153 characters). It is SEO's entity-first text with "loans" changed to "loan options", which avoids "rates" and down-payment terms. Then rerun `tools/seo/site-seo.mjs` and `tools/seo/llms.mjs`. | C. L checks "independent" and "mortgage broker" in the R3 batch (license type is still unconfirmed; see `alan-decisions.md`, Licensing). |
| R2 | **Review count.** HighLevel #10 says keep "618 Google reviews as of <month>". Growth says drop it. Launch-plan D5, lead-gen L11 and HighLevel legal Q6 all assumed a count. | **Alan's decision: no count anywhere.** The built site already has none: there is no "618" in `dist/**/*.html` and no `AggregateRating`. The following become moot: HighLevel #10's "keep the 618 count", legal question Q6, the growth plan's two "618" rows, and D5's "re-verify". The reviews widget (if chosen) needs its **Header toggle off**, which hides the average rating and total count. No review schema. Links read "Read our Google reviews". | Integrator (widget setting); SEO (guardrail). No legal question left. |
| R3 | **"Customize your live rate quote" heading.** The tool shows sample pricing (voice blocker V-B1; A-M3, S-S8, T, I-m4, UX-M1). Five texts were proposed. SEO's has no "sample" in the heading. | **Proposed exact replacement, for legal:** homepage `#rate-quote` H2 and `/mortgage-rates/` H1 become **"Compare sample loan options"**. The intro becomes **"Pick up to three loans and see what each would cost each month and at closing. The rates here are samples, not offers. Call 801-855-8535 for a real quote."** The `/mortgage-rates/` title becomes **"Compare sample loan options \| Summit Home Loans"**. The meta becomes **"Compare up to three sample loan options side by side: monthly cost, APR and cash to close. Sample pricing only; call Summit Home Loans for a real quote."** The breadcrumb and schema name follow the new title. Delete "live", "personalized" and "real quote you can use". "Sample" must stay in the heading (hard rule 3). That rules out SEO's text and keeps the wording `launch-plan.md` already proposed. "Live" comes back only when D2 live pricing passes section 4 of the launch plan. | **L first**, then C and D (heading size and wrap). |
| R4 | **Near-duplicate city pages (47).** Indexing Option 1 moves shared blocks to the county page. Indexing Option 2 indexes only cities with real local content. SEO keeps all pages indexed with the limits FAQ kept on city pages. Voice and humanizer rewrite the pages in place. | **Combine them:** <br>(a) Keep on each city page only what is specific to that town: local program status, USDA status for that town, one sentence on the county loan limit linking to the county hub, local facts, and the answer-first lede. <br>(b) Move the statewide blocks to the 5 county hubs and give them the FAQ (S-S14). These are the 6-program list, the property-tax method, the generic down-payment answer and the "Before you buy" checklist. Each city page keeps a one-line link to its hub. <br>(c) Index a city page only when it has 3 or more sections no other city page has (indexing's bar). The rest stay `noindex` and out of the sitemap until enriched. That is today's state, so nothing changes without Alan. <br>(d) No canonicals to the hub (the intent differs) and no 301s. <br>The generator does all of it in a scratch copy (hard rule 5). | C (content), SEO. Alan approves which cities are indexed at launch (hard rule 1). |
| R5 | **Index `/reviews/`?** Voice implies indexed. SEO says index after a rewrite, or keep it out of the sitemap. Indexing says `noindex` until an approved display is live. | **Keep `noindex` and out of the sitemap** until a review display is live. The page is nearly empty (V-10) and has no count (R2). Rewrite the H1 and meta now so it's ready. Use indexing's meta: "See Summit Home Loans’ client reviews on Google, in each client’s own words." Use voice's H1: "What our clients say about working with us". | C now. Alan for display choice and indexing. |
| R6 | **Reviews display.** CRM wants the HighLevel widget. Research A4 wants a curated static selection. The homepage copy says "we don't pick out quotes". | **Recommend the HighLevel widget:** Google only, Minimum Ratings off (all ratings shown), Header off (R2), and click-to-load below a plain crawlable "Read our Google reviews" link. A curated selection would contradict the page's own promise and needs monthly upkeep. | Alan decides. L (light): privacy-policy line for embedded third-party content. |
| R7 | **Ad pixels.** Legal item 4 says "no ad pixels" and item 13 says "no advertising cookies" (both Summit's business choice, which Alan can change). Growth 5.3 and research A7 say no pixels. Alan wants pixels plus the Google Ads tag. | **Alan's decision stands; legal re-clears the conditions before any tag loads.** The privacy policy rewrites items 4, 12 and 13. The slim, non-blocking consent bar loads ad tags only after "Accept"; GPC counts as decline. No tags on pages that collect financial details: quote tool, Home Plan, forms, uploads. No form values, no advanced matching. Meta uses the Housing / credit special ad category. Ad *spend* still waits for 6 weeks of lead data (growth 5.4). Tags go in at launch so the conversion history starts. | **L** (new review); integrator and main session build behind a `TAGS_ENABLED=false` switch; D for the bar. |
| R8 | **Chat AI timing.** HighLevel #6 and legal Q4 assumed a 90-day suggest-only period. | **Alan's decision: no suggest-only.** The bot goes live once all 178 scenarios pass in **HighLevel's own test chat** (round 4 in `simulation-results.md`). The legal condition still stands: a licensed LO reviews logged chats monthly for the first 90 days (`chat-text-ai.md` §2, limit 5). That is after-the-fact review, not suggest-only. Rerun the full set after any change to the instructions or knowledge. | L confirms launch-after-sims plus monthly review (replaces Q4). |
| R9 | **Chat opening message.** The chat team's new welcome drops "I can be wrong, and I can't give advice, quotes or loan decisions". `policy-notes.md` E8 has the longer text. | **The legal text wins until the checker clears the shorter one.** The AI disclosure stays at the start of every chat either way. | L (chat batch, item 5 of `what-we-need-from-alan.md`). |
| R10 | **Pre-chat notice wording.** HighLevel #5 quotes an older draft that links to `#chat`. | **Use the final notice in `chat-text-ai.md` §1 word for word**, linking to `/privacy-policy/#who-we-share-with`. Use the site-side gate (dialog, then Start chat, then load the widget), which meets C2 conditions 1 to 5. | Integrator; L already decided. |
| R11 | **RESPA marked "still open"** in `form-wiring.md`, W9 and growth rank 9 ("until counsel rules"). | **Resolved by legal C1 (Dec 8), with conditions:**<br>- Tools are open to any licensed agent.<br>- Output carries Summit branding only.<br>- No meals, gifts or paid CE.<br>- Portal status shows only to the agent the borrower named.<br>The REPC briefing can go ahead on these terms. Co-branded output is allowed **only** if the agent pays a proportional share under a written agreement. That covers the LoanBaseCamp "co-branded" letters, the LO-portal "Co-branded Realtor flyers" and the research A10 pages. | Integrator and growth: update the docs. L for anything outside C1. |
| R12 | **LoanBaseCamp "co-branded pre-approval letters"** copy on `/realtors/sign-in/` (V-B2, A-B1, blockers). | **Rewrite now without "co-branded"**, e.g. "Pre-approval letters and loan comparison reports your Summit loan officer shares with you, with Summit's name and NMLS number." If the letters actually print agent branding, turn that off in LoanBaseCamp (C1 condition 2). Spell it "preapproval": the site uses "preapproved" everywhere (V-p2), so A-B1's "Pre-approval" is out. | L, C. Alan confirms what the letters print. |
| R13 | **"Mortgage Expert" social links.** SEO says keep them visible and leave them out of `sameAs`. Voice and accuracy say remove them. | **Remove now** (hard rule 2: never point visitors at The Mortgage Expert). Re-add each one when it's renamed to Summit. Keep LinkedIn and Facebook only if they present Alan under Summit. | C; Alan to rename. |
| R14 | **Utah Housing claim.** Accuracy calls it unsourced (A-M12). SEO wants a new homepage FAQ on it. | **Confirmed by Alan on 2026-12-07.** The claim stays and A-M12 is closed. SEO's FAQ may go ahead. | C, L (light: program claim). |
| R15 | **Credit-inquiry window.** Voice moves the guide to "45 days". Accuracy moves the Learn pages to "about two weeks". | **Accuracy's facts win** (some scores lenders still use count only 14 days). One full answer lives in the preapproval guide (SEO S-S11). The other pages give a short pointer to it. | C (accuracy verifies sources). |
| R16 | **Learn FAQ hedges** (78 to 104 stock "full scenario" sentences). Voice and humanizer say delete. SEO says legal first. Accuracy says keep them on eligibility answers. | **Legal first.** They were probably added as qualifiers. The draft rule: delete them on non-eligibility answers, and on eligibility answers keep one hedge written for that question. | **L**, then C. |
| R17 | **Down-payment and Reg Z trigger wording.** Voice wrote a new FHA line. Accuracy says reuse the approved E3 line. | **The legal-approved E3 line wins:** "FHA allows a smaller down payment than many buyers expect, and HUD sets the minimum based on your credit score." Calculators load blank or with a price only, never a preset 5%. One ruled pattern sitewide (V-M15, A-M2). | **L**, then C. |
| R18 | **Rate-tool scope.** Voice says FHA and conventional, single-family, Davis and Weber. Accuracy says any scenario, with rates not tied to it. | **Facts first.** The rate-tool engineer reads `sample-engine.mjs` and `zip-counties.mjs` and writes down what the sample actually does. Copy follows that. | Rate-tool engineer, then L and C. |
| R19 | **Fannie Mae rental-rule date.** Accuracy and humanizer wrote different text. | Use accuracy's text **only if** the SEL-2026-08 date checks out against Fannie Mae's own page. Otherwise use humanizer's no-date text. | C, L. |
| R20 | **Loan-limit FAQ timing.** Voice and SEO say switch to 2027 now; accuracy and indexing say January 1. | **Switch now** to the 2027 FHFA limits and the HUD 26-103 figures, with sources and an "effective January 1, 2027" note. People search the coming year from late November. | C. |
| R21 | **"Talk through" replacements.** Voice and humanizer wrote different texts. | **Voice's texts**, because each button names its action. The editor-in-chief can swap single lines. | C. |
| R22 | **Team profiles in the index.** SEO says Alan only. Indexing says all 21 licensees. | **Index only profiles with an approved, filled bio.** Today that's Alan. The rest stay `noindex` until their 3 facts are in. James Blood stays `noindex`. | Alan approves (hard rule 1). |
| R23 | **Which sitemap builder ships.** SEO and indexing read two different builders (`scripts/build-production-sitemap.py` with 91 URLs and no `/learn/`; `tools/build-production.mjs` with about 120). | SEO-launch picks **one** builder, deletes or retires the other, and adds `/learn/` routes. Once the builder is chosen, the content team's issue goes away. | SEO-launch. |
| R24 | **Hill AFB and USDA city link lists.** | SEO's superset for the Hill AFB towns (adds Clinton and South Weber). USDA links come from the status data, not a fixed list. | C. |
| R25 | **City ledes.** | SEO's answer-first pattern with an "as of" date. A local fact goes in only if it is sourced. Humanizer's Kaysville power line stays out until checked. Accuracy can source the three local facts from public records, so they aren't on Alan's list. | C. |
| R26 | **`/licensing/` naming.** | H1 "Licensing" (voice). Title "State licenses and NMLS \| Summit Home Loans" (indexing). Remove the content duplicated on `/disclosures/` but keep the Texas notice where 7 TAC 56.200 needs it: linked from the home page. | L, C. |
| R27 | **Design: lime button pair** ("Go over my quote" and "Meet the Summit team"). UX says Alan approved it. Visual wants the second as an outline. | **Alan's approval stands.** Visual's one-lime-per-screen rule applies everywhere else. | D. |
| R28 | **Design: textures.** Imagery says remove the contours. Visual keeps them as a material. Typography allows them on the image side at up to 4%. Imagery also says keep only faint textures because the boards' rights were unknown. | Alan confirmed image rights on 2026-12-07, so the rights worry is closed. **No texture behind any text** (all three agree on that). Contours only on the photo side at up to 4%, until imagery's USGS SVG rebuild. Visual governs colors and imagery governs photos (imagery says so itself). The reviews band is charcoal with a faint texture until the lounge photo O1 exists, then imagery's photo version. | D (director). |
| R29 | **Design: smaller splits.** Empty-headshot style, Daniel Bui's backdrop, the bio video poster, outline spec, PDF sizes, policy H2 clamp, nav at 1024, mobile menu edge, homepage "Northern Utah" band, footer navy vs charcoal. | The director picks one per pair in stage 4. Defaults:<br>- **Empty headshot:** visual's navy initials circle, since it reads as deliberate. Moot after the shoot.<br>- **Bio video poster:** UX's version (no baked play icon).<br>- **Outline button:** 1.5px.<br>- **PDF sizes:** typography's.<br>- **Policy H2 clamp:** typography's.<br>- **Nav at 1024:** menu button below 1100px.<br>- **Mobile menu edge:** scrim plus shadow.<br>- **"Northern Utah" band:** contours now, city photos after the reshoot.<br>- **Footer:** charcoal, per visual. | D. |
| R30 | **Fonts.** Three pairs are in play: the `summit-web-style` skill (Source Serif 4 / Source Sans 3), `AGENTS.md` rule 6 and the live site (Oswald / Work Sans), and the PDFs (P052 / Inter). Alan asked the design team to pick; he likes themortgageexpert.com's type. | **The design team picks** (font study in `docs/design/font-study/`; draft leans to Pairing D, Oswald 500 + Source Sans 3). Hard rule 6 names Work Sans, so a change needs Alan's one-line OK and an update to `AGENTS.md` and the style skill. The type scale (T1) and the PDF rebuild (T8) wait for the pick. We match the *feel* of themortgageexpert.com's typography, never its fonts' licenses or its copy (hard rule 2, no competitor copy). | D (director), then Alan confirms. |
| R31 | **The LO portal says the site "is hosted on Cloudflare Pages".** | It isn't set up yet. Fix the doc line when hosting is set up. Until then the portal's "publish" steps don't apply. | Main. |
| R32 | **Texas texting hold** (growth #16 "until C3 is answered"). | **Lifted for consented texts.** C3 (Dec 8): no registration is needed for marketing texts sent only to people who ticked Summit's box. No cold or bought-lead texts to any state. | Growth: update the docs. |
| R33 | **HUD counselor link.** `https://www.hud.gov/housing-counseling` returns 404 (A-M9). It is on `/reverse-mortgage/` **and** in nurture J3. | Fix both. Use the HUD HECM counselor lookup accuracy names, after checking it loads. | C, growth. |

---

## 2. Wave 1: safe now (no live data, no Alan approval needed)

Everything here stays inside the private preview or the docs. Legal-gated items are drafted now and ship only after the checker passes them.

### 1A. Legal follow-through (wording already applied)

| ID | Item | Owner | Eff | Impact | Status | Gates | Done when |
|---|---|---|---|---|---|---|---|
| W1-L1 | Verify the Dec 8 wording changes landed: Texas SML notice (word for word), `/disclosures/#realtors` agent-tools text, privacy SMS-sharing sentence, consent text v2 in `lead-consent.mjs`; `confirm:` comments replaced by `launch-check:` where policy-notes says | compliance-reviewer | S | Risk | ready | L | `grep -rn "confirm:" dist` shows only license numbers; texts match policy-notes word for word |
| W1-L2 | Legal batch 1 (copy): R1 meta, R3 rate heading, R12 LoanBaseCamp line, R16 hedges, R17 trigger pattern, R19, `/quote-review/` second-opinion text (no promise to beat a quote), `/first-time-buyers/` "$20,000" and "$450,000 or less", T-3c disclaimer once per city page, refinance PDF footer, compare-LE ARM line, `/tools/` cash-to-close links (V-M12), "Rates & tools" nav label next to sample pricing | legal-checker | M | Risk | needs legal | L | One verdict per item in `policy-notes.md`; copy team has the wording |
| W1-L3 | Legal batch 2 (chat): R8 (launch after sims + monthly review), R9 opening text, chat contact-notice phrase, typed "yes" as SMS-consent record, program rules (FHA 580/3.5%, VA fee table) as trigger terms when the bot says them, Spanish consent translation (if Alan says yes) | legal-checker | S | Risk | needs legal | L | Verdicts recorded; `bot-instructions.md` updated |
| W1-L4 | Legal batch 3 (CRM/marketing): the 10 HighLevel questions (Q4 replaced by R8, Q6 moot by R2), the 9 events questions, the 26 growth questions | legal-checker | M | Risk | needs legal | L | Each answered or marked "Alan" |
| W1-L5 | Legal batch 4 (new): R7 ad pixels + consent bar (opt-in for ad tags, GPC, excluded pages, Meta special category, privacy-policy rewrite of items 4/12/13, CCPA "sharing" check) | legal-checker | M | Risk | needs legal | L | Conditions written; privacy-policy text drafted (not live) |

### 1B. Design fix pass (running now)

The fix pass covers the no-Alan items from the stage-1 reviews. Next steps: stage 2 QC, then second review, then director.

| ID | Item | Owner | Eff | Impact | Status | Gates | Done when |
|---|---|---|---|---|---|---|---|
| W1-D1 | **Blocker:** `/first-time-buyers/` cash-to-close card text overlaps (UX B1) | main | S | Conv | in progress | D | No overlap at 1440/390/320 |
| W1-D2 | Remove slat bands; no texture behind text (I-M1, V-02, I-M9/V-06/T10 per R28) | main | S | Conv | in progress | D | No `::before` slat anywhere; nothing sits on texture |
| W1-D3 | Ship the Alan-approved 5-item main menu + footer "Explore" with Reverse and Guides (UX-M3, UX-M2) | main | M | Conv | in progress | D, C (labels), L (W1-L2 "Rates" label) | Approved nav on every page at all widths |
| W1-D4 | Mobile menu: open state, Close, Escape/outside tap, focus return (MOT-04, UX-m1) | main | M | Conv | in progress | D | Keyboard and touch checks pass |
| W1-D5 | Button system: tokens, one lime per screen (except R27 pair), `:active`, hover (V-03, UX-M13, MOT-01/02/05/06/07) | main | M | Conv | in progress | D | Tokens used; no ad-hoc transitions left |
| W1-D6 | Off-palette grays/blues to warm palette; two hero types; one left edge; radii tokens; one footer partial (V-04/05/07/13/17) | main | M | Conv | in progress | D | Computed colors match the palette; no `#E9F0F7` family |
| W1-D7 | Type: policy H2s, ≤68ch lines, H1 spacing, form text ≥15px and inputs 16px, nav 14–15px with 44px targets, tracking fixes, system-ui leak (T2–T7, T9, T11, T12, T16–T20, UX-M6) | main | M | Conv | in progress | D | Measured values match the reviews |
| W1-D8 | Quote tool on phones: sticky headers or cards, focus on result title, money fields accept "$ , k", persistent errors (UX-M5, M7, M8) | rate-tool-engineer | M | Conv | in progress | D, C (error text) | 390px test passes; `aria-invalid` + focus on the first bad field |
| W1-D9 | "How do I…?" cards fully clickable; ≥44px targets; breadcrumbs as `nav ol`; heading order on `/mortgage-rates/` (UX-M9, m4, m5, m6) | main | S | Conv | in progress | D | Axe and keyboard checks pass |
| W1-D10 | Alan's bio video: one play target (MOT-03 / UX-m12 per R29) | main | S | Conv | in progress | D | One target; no label collision |
| W1-D11 | Homepage no longer loads experiment-folder CSS; interior stylesheets combined later (V-12, T15, I-M6 indexing) | main | M | Conv/Risk | in progress | D | No `/homepage-options/` or `/city-creek-examples/` CSS on `/` |
| W1-D12 | Images: `srcset`/`sizes`, WebP 480–1600, city JPEGs to ~70–110 KB, foothills ≤190 KB (I-M3, I-m1/m2, indexing I-M5, I-p4) | main | M | Conv | in progress | D | Lighthouse image audits clean on `/` and 3 city pages |
| W1-D13 | Fonts: subset woff2 + preload, one `@font-face` set, no CSS `@import` (T13, T14, indexing I-m7). **Wait for the font pick (R30)** before subsetting | main | S | Conv | blocked (font pick) | D | Two preloaded woff2 files on every page |
| W1-D14 | Font study → pick a pair (R30) | design team (type lead) | S | Conv | in progress | D | Director APPROVE on a pair; Alan's one-line OK requested |
| W1-D15 | Image provenance log `docs/design/image-sources.md` (I-M10, V-25) | design-imagery | S | Risk | ready | D | One row per AI or stock image; unknowns marked |
| W1-D16 | Interim empty-headshot style (R29); city photo crops/one-column hero for Farr West, West Haven (I-m6, V-16) | main | S | Conv | in progress | D | No broken-looking card or hero |
| W1-D17 | CC BY/BY-SA credits complete in `content/city-photos.json` (I-m5) | design-imagery | S | Risk | ready | D, L (light) | Title, author, license, "resized" on all 14 |
| W1-D18 | Remove dead files and rules: `rug.webp`, `--tex-panels`, `quote-table.webp`, wall-panels SVG; console 404 for `realtor-catalog.mjs` (V-24, I-p1/p2, UX-m11) | main | S | Conv | in progress | D | No 404s in console except favicon (Alan) |
| W1-D19 | Policy, accessibility and minor/polish items (rows 42–79 of the design merge) | main | M | Conv | in progress | D | Director accepts or lists them as follow-ups |

### 1C. Content fix pass (no Alan needed). The full work list is in section 5.

| ID | Item | Owner | Eff | Impact | Status | Gates | Done when |
|---|---|---|---|---|---|---|---|
| W1-C1 | Content fix pass, groups C-A to C-H (section 5) | copy-editor + content team; SEO-launch for markup | L | Leads/Conv/Risk | ready (legal items wait on W1-L2) | C; L where marked; D where layout moves | Editor-in-chief APPROVE; `npm test` green |

### 1D. Indexing and technical SEO

| ID | Item | Owner | Eff | Impact | Status | Gates | Done when |
|---|---|---|---|---|---|---|---|
| W1-S1 | One sitemap builder; add `/learn/` routes; `/realtors/sign-in/` stays out (R23; S-S2 blocker) | seo-launch | S | Leads | ready | C | Production sitemap lists every approved `/learn/` URL, built by one script |
| W1-S2 | `/learn/` no longer orphaned: footer Guides link, homepage line, buyer-resources card, tools, loan-options (S-S1 blocker) | seo-launch + copy-editor | S | Leads | ready | C, D | Every guide has ≥2 inbound links besides `/learn/` and `/sitemap/` |
| W1-S3 | Redirect map draft from `whole-site-launch-map.md` (I-B1). Final needs the crawl (Wave 2) | seo-launch | M | Risk | ready (draft) | — | `_redirects` draft, one hop, no chains, every old team URL kept |
| W1-S4 | Schema: `areaServed` 5 states, loan products stay Utah; homepage first in `llms.txt`; breadcrumbs fixed (`/about-us/` 301, `/team_member/` 404); square PNG logo; `ItemList` on `/learn/`; no `AggregateRating` (R2) | seo-launch | S | Leads | ready | C | Rich-results test clean |
| W1-S5 | City-page restructure per R4 in the generator (scratch copy, diff, then `install-summit-city-places.py`) | seo-launch + copy-editor | L | Leads/Risk | ready | C, D | Shared blocks on hubs; each indexed city has ≥3 unique sections; list of cities proposed for indexing goes to Alan |
| W1-S6 | Strip internal HTML comments at deploy; remove `chatgpt.site`/"cfg-home-loa" host from `dist/mortgage-rates/wizard.mjs`; plain `noindex` instead of `noindex,nofollow` where noted (T, I-p3) | rate-tool-engineer / seo-launch | S | Risk | ready | — | No internal notes in built HTML; host list = localhost + approved preview |
| W1-S7 | Remove design-history routes from the production build (`/homepage-options/`, `/city-creek-examples/`, `/rocket-examples/`) | seo-launch | S | Risk | ready | — | Not in the production build or sitemap |
| W1-S8 | Lastmod dates per page (I-m1) | seo-launch | M | Leads | ready | — | Sitemap `lastmod` reflects real edit dates |

### 1E. HighLevel and forms, built behind switches (nothing switched on)

| ID | Item | Owner | Eff | Impact | Status | Gates | Done when |
|---|---|---|---|---|---|---|---|
| W1-H1 | Place the `form-wiring.md` snippets on the remaining pages: contact (`/client-help/`, `/get-started/`), Realtor sign-up, quote wizard email, first-time-buyers and BBYS email-me, homepage upload changed to a request form (UX-M12) | integrator + main | M | Leads | ready (L for the upload request change) | L, D, C | Forms render and show "This preview doesn't send anything yet"; CSP still blocks network |
| W1-H2 | Site-side chat gate (`chat-gate.mjs`, `CHAT_ENABLED=false`) with the R10 notice | integrator | M | Leads | ready | L (already decided), D, C | Gate opens the dialog; no HighLevel script loads before Start chat |
| W1-H3 | Consent bar and tag loader behind `TAGS_ENABLED=false`, per R7 conditions (once W1-L5 rules) | integrator + main | M | Leads/Risk | needs legal | L, D, C | No tag loads before Accept; GPC = decline; excluded pages never load tags |
| W1-H4 | Workflows W7–W13 and the event template, **written** (not built) with final email copy in `docs/crm/emails/` | integrator + growth | M | Leads | ready | L (SMS steps), C | Copy files exist; no `[Advisor]` placeholders left except merge fields |
| W1-H5 | Update docs for R2, R8, R10, R11, R32: HighLevel #6/#10 and questions, form-wiring RESPA line, growth rank 9/#16, launch-plan D5, events legal Q list | integrator + growth | S | Risk | ready | — | No doc says "keep 618", "suggest-only", "RESPA still open" or "hold Texas texts" |
| W1-H6 | ARIVE milestone automation **design**: ARIVE status → Zapier (Summit account) → HighLevel webhook (secured per #13) → stage move + sequence E emails; agent messages only with a borrower-direction record; texts wait for 10DLC | integrator | M | Conv | ready (design) | L (agent disclosures, Q6 growth) | Spec in `docs/crm/` names each milestone, field map, and the security checks |
| W1-H7 | Speed-to-lead and dashboard specs (HighLevel #11, growth §6) | integrator | S | Leads | ready | — | Dashboard widget list ready to click in |

### 1F. Chat assistant

| ID | Item | Owner | Eff | Impact | Status | Gates | Done when |
|---|---|---|---|---|---|---|---|
| W1-B1 | Keep bot instructions/knowledge in step with today's content fixes; rebuild knowledge after the content pass; rerun 178 in simulation | main (chat) | S | Conv | ready | L for instruction changes | Round 3 result holds after the content pass |
| W1-B2 | Fold in the Alan-independent items: out-of-state buyers in Utah wording once Alan answers; no provider referrals (default) | main (chat) | S | Conv | ready | L | — |

### 1G. LO portal and Realtor events

| ID | Item | Owner | Eff | Impact | Status | Gates | Done when |
|---|---|---|---|---|---|---|---|
| W1-P1 | Portal: remove the "Co-branded Realtor flyers" plan or rewrite it to C1 condition 3; fix the Cloudflare line (R31); keep the AI rewrite and imports off | main (portal) | S | Risk | ready | L (light) | Doc matches C1; switches off |
| W1-P2 | Portal builds team pages from `content/team/*.json`: add the V-M5 placeholder one-liner for empty bios and advisor meta descriptions (S-S21) | main (portal) + copy-editor | S | Conv | ready | C | `build-team-pages.mjs --check` clean; no empty bio |
| W1-P3 | Events pages: change every CE line to "No CE credit for this session", no "free food", keep "free and open to any real estate agent" (C1) | main | S | Risk | ready | L, C | Build prints 0 CE claims; samples still flagged |
| W1-P4 | Print one QR code and test-import the `.ics` files in Outlook, Google and Apple | qa-tester | S | Conv | ready | — | Codes scan on iPhone and Android; calendars import |

### 1H. Marketing drafts

| ID | Item | Owner | Eff | Impact | Status | Gates | Done when |
|---|---|---|---|---|---|---|---|
| W1-M1 | Fix the nurture drafts: HUD link (R33), Texas hold note (R32), email AI-tells (T-Minor8), fill `[Alan's individual NMLS #]` only after Alan's NMLS check | growth + copy-editor | S | Conv | ready | C, L | Drafts pass the content gate |
| W1-M2 | Page-offer proposals (growth §4) prepared as diffs for the "now" rows: hero card 3 phone line, `/quote-review/` second button, `/reviews/` closing call line | growth + copy-editor | S | Conv | ready | C, D, L (light) | Diffs ready; ship with the content pass |

---

## 3. Wave 2: needs Alan's yes (or something only Alan can provide)

Each item names its decision in `docs/alan-decisions.md`.

| ID | Item | Owner | Eff | Impact | Status | Gates | Done when |
|---|---|---|---|---|---|---|---|
| W2-1 | **Licensing facts:** Alan opens NMLS Consumer Access (company 1790749 and his own 103895) and sends state license numbers, the California license type and the Texas license type; we fill `/licensing/`, `/disclosures/` and the bylines | compliance-reviewer, copy-editor | S | Risk | needs Alan | L, C | No `confirm:` comments left; byline sponsor correct |
| W2-2 | **Team roster, titles, Principal Lending Manager, bios** (A-M7, A-M8, V-M5, V-M6) | copy-editor via LO portal | L | Conv/Risk | needs Alan | C, L (titles) | Roster matches NMLS; 3 facts per bio; PLM named as portal admin |
| W2-3 | **Hosting:** Summit-owned Cloudflare account; Pages project on a protected staging URL; headers (CSP, HSTS later), Pages Functions for `/api/lead` | main + seo-launch | M | Risk | needs Alan | — | Staging build serves with headers; `noindex` still on |
| W2-4 | **Redirect map final** from a live-site crawl and a Search Console export (I-B1) | seo-launch | M | Risk | needs Alan (access) | — | Every old URL maps one hop; tested on staging |
| W2-5 | **Ad tags:** Alan gives GA4, Google Ads (conversion ID and labels) and Meta pixel IDs from Summit-owned accounts. We wire them into W1-H3 | integrator | S | Leads | needs Alan + legal | L, D | Tags fire only after Accept on staging; conversion events = call click and lead submit only |
| W2-6 | **Photo shoot:** half-day office plus 13 headshots plus a Daniel Bui reshoot; brick original; hero master and provenance; city reshoot list | design-imagery | L | Conv | needs Alan | D | Real photos replace placeholders on About, Realtors, team, homepage |
| W2-7 | **Chat launch prerequisites:** hours, chat owner and backup, escalation owners, Spanish yes/no, programs list, document checklist, top-20 questions | main (chat) | M | Leads | needs Alan | L | Knowledge-added files written; the 21 "don't know" passes become answers |
| W2-8 | **HighLevel account:** Summit-owned sub-account (L1), fields, pipelines, W1–W13, Alan's personal booking calendar (D4) | integrator | M | Leads | needs Alan | L | End-to-end test contact runs every workflow |
| W2-9 | **LC Phone and 10DLC brand** (number choice; legal name and EIN). Campaign filing needs the public site, so it finishes in Wave 3 | integrator | L | Leads | needs Alan; blocked by vendor | L | Brand approved |
| W2-10 | **LoanBaseCamp and ARIVE links:** confirm what letters print (R12); approve the LoanBaseCamp register link, the ARIVE agent portal and the "Apply" link (D3); then `/realtors/sign-in/` stops saying "opening soon" | integrator + copy-editor | S | Leads/Risk | needs Alan | L, C, D | Verified Summit-owned destinations only |
| W2-11 | **ARIVE milestones:** Alan grants ARIVE admin and Zapier access and picks milestones. Build W1-H6 in staging | integrator | M | Conv | needs Alan | L | Test loan moves stages and sends sequence E emails to a test contact |
| W2-12 | **Social handles** renamed to Summit, and the homepage and bio videos moved to a Summit channel; then re-add links (R13) | growth | M | Risk | needs Alan | C, L | No Mortgage Expert channel linked or embedded |
| W2-13 | **Indexing choices:** which cities (R4), team profiles (R22), `/reviews/` (R5) | seo-launch | S | Leads | needs Alan | — | Manifest set; noindex is removed only at launch, with approval |
| W2-14 | **Reviews display** (R6) | integrator | S | Conv | needs Alan | L, D | Widget click-to-load under the plain link; header off |
| W2-15 | **Realtor events:** real event list, decks, and decisions on CE, food, recording and mobile number | main | S | Leads | needs Alan | L, C | No `"sample": true` left |
| W2-16 | **Nurture and offers:** Alan approves each template once (L9) and the forms turn-on order (L4); `sms_marketing` box on contact and Home Plan | growth + integrator | M | Leads | needs Alan + legal | L, C | Approved versions stored with ids |
| W2-17 | **Font confirm** (R30) and the PDF rebuild in the chosen pair (T8, V-09) | main | M | Conv | needs Alan (one line) | D | 5 PDFs rebuilt; unused fonts removed |
| W2-18 | **BluRidge relationship** and commercial route (D8, A-m15) | compliance-reviewer | S | Risk | needs Alan | L | Disclosure added or "separate company" wording confirmed |
| W2-19 | **Pricing mode at launch** (D2): labeled sample vs phone only | rate-tool-engineer | S | Risk | needs Alan | L | Matches R3 copy |

---

## 4. Wave 3: at launch and after

| ID | Item | Owner | Eff | Impact | Status | Gates | Done when |
|---|---|---|---|---|---|---|---|
| W3-1 | Launch day per `launch-plan.md` §5: deploy the approved build, redirects, headers, DNS, `noindex` removed only from approved URLs, sitemap to Search Console | main + seo-launch | M | Leads/Risk | needs Alan (D9 go) | all | Alan's explicit go for each step (hard rule 1) |
| W3-2 | www and pages.dev → apex redirects; HSTS once HTTPS is confirmed (I-M2) | seo-launch | S | Risk | needs Alan | — | One hop from every hostname |
| W3-3 | Switch on leads (`LEADS_ENABLED`) in the L4 order; speed-to-lead alerts live | integrator | S | Leads | needs Alan + legal | L | Test lead lands in HighLevel within seconds |
| W3-4 | 10DLC campaign filing (needs the public opt-in page and privacy policy), then missed-call text-back and SMS steps | integrator | L | Leads | blocked by vendor | L | "A2P Verified" on the number |
| W3-5 | Human chat on, then AI chat once round 4 (178 in HighLevel's test chat) passes; monthly LO transcript review for 90 days (R8) | integrator + main (chat) | M | Leads | needs legal | L | Round 4 column 178/178; review log started |
| W3-6 | Consent bar and ad tags live (R7); ad spend after 6 weeks of lead data | integrator + growth | S | Leads | needs Alan + legal | L, D | Tags fire after Accept only |
| W3-7 | Reviews widget live; review requests W12 (everyone, no incentive, no gating) | integrator | S | Conv | needs Alan + legal | L | First requests sent; no filter |
| W3-8 | ARIVE milestone automation live; agent texts after 10DLC | integrator | M | Conv | needs Alan + legal | L | Live loan notices go out on each milestone |
| W3-9 | LO portal accounts issued (PLM as admin); first approved bio changes deployed by a person | main (portal) | S | Conv | needs Alan | C, D | Approvals logged; deploys go through tests |
| W3-10 | First two weeks: daily Search Console and 404 checks, weekly six-number report (growth §6), team feedback loop | seo-launch + growth | M | Leads | — | — | Report every Monday |
| W3-11 | Live pricing path (launch-plan §4) | rate-tool-engineer | L | Leads | needs Alan + legal | L | Parity check and Reg Z review pass; Alan's go |
| W3-12 | Seasonal offers: self-employed Jan 5–Apr 15 (needs the upload store, L3), Davis program notice (check date in June), the April–June content calendar | growth | M | Leads | needs Alan + legal | L, C | Each offer live only in its window |
| W3-13 | Re-check Ogden "Own in Ogden" on January 2, 2027; the Florida Hometown Heroes status; loan limits on January 1 | copy-editor (accuracy) | S | Risk | — | C | Pages dated and current |

---

## 5. Content fix pass: work list that runs without Alan

**Order:**
1. C-A and C-F first: they unblock search and kill the most visible problems.
2. Then C-B, C-C, C-D and C-E.
3. C-G last, because the city generator touches 47 pages.
4. Items marked **[L]** wait for the W1-L2 verdict. Draft them, then apply.

**Coordinating with the design fix pass:**
- Don't edit `dist/index.html`, `/mortgage-rates/` or the city-generator templates while the design pass has them open.
- Take those files after the design pass hands them off. Run the generator in a scratch copy (hard rule 5).
- Keep `docs/handoff/page-copy/` in step.

**Closing out:**
- Rerun `site-seo.mjs` and `llms.mjs` and rebuild the chat knowledge after the pass.
- Every group goes through content stages 1 to 4. Groups that move layout also go through design.

### C-A. Visible trust and legal-sensitive copy [mostly L]
- R3 rate heading, intro, title, meta and breadcrumb on `/` and `/mortgage-rates/` [L].
- R12 LoanBaseCamp line on `/realtors/sign-in/` [L]. Hold the live LoanBaseCamp and ARIVE links until W2-10.
- `/quote-review/`: second-opinion intro, one call card, title "Get a second opinion on your mortgage quote | Summit" (V-M10, S-S11) [L].
- "Prepare a rate quote" buttons:
  - On VA, USDA, jumbo, high-balance, construction, doctor, commercial, `/mortgage-loans/more/` and `/home-buying-guide/`: replace with phone buttons.
  - On FHA, conventional and refinance: "Try a sample rate comparison" (V-M16).
- Reg Z trigger terms on the pages named in the content merge [L] (R17):
  - 6 guides
  - `/rate-assumptions/`
  - high-balance
  - `/invest/` −$1,650
  - first-time-buyers calculator preload
  - affordability and the homepage budget "6.5%"
- Learn hedges (R16) [L].
- City disclaimers once per page, in the program section (T-3c) [L].
- V-M12 cash-to-close link promises [L].
- "Licensed to make mortgage loans" becomes "licensed as a mortgage broker" in 5 state guides. Draft now, apply after W2-1 [L].
- R13: remove the Mortgage Expert social links and their `sameAs` entries.
- Texas notice heading "Texas consumer complaint notice" (V-m9, A-m1): check it, since the legal wording is already applied.

### C-B. Factual corrections (accuracy researches; no Alan)
- **Broken links:**
  - HUD counselor link (R33).
  - USDA income-limit link on 49 pages: `?pageAction=state` in `content/city-financing.json`.
  - Sunset and Logan city links.
- **Unsourced or stale claims:**
  - $20,000 guide: delete or source the 30-year claim.
  - Florida Hometown Heroes status.
  - Fannie Mae date (R19).
- **Seller concessions:** state the FHA 6% cap; fix the LTV wording.
- **High-balance:** no northern Utah county has a high-balance limit; the loan-limits CTA points to jumbo.
- **Ogden:** "paused" changes to the reopening status.
- **Smaller sourcing fixes:** Form 305 attributions, gift-funds date, exemption-trust wording, `llms.txt` USDA line, HUD glossary look-back.
- **PDFs:** the ARM line in the compare-LE worksheet [L]; the HECM payout line; the refinance PDF footer clipping (EHO and no-offer line) with a build check [L].
- **Utah transfer tax:** answer only with a Tax Commission or Utah Code source.
- **Credit window:** per R15.
- **Loan-limit FAQ:** move to 2027 now (R20).
- **Research-log sentences** ("we couldn't open / didn't confirm / we checked"): remove them on the rental guide, BBYS, closing costs and 4 city pages (T-Major2).

### C-C. AI-tell and voice rewrites
- "Talk through": 12–13 uses; replacements per R21.
- Incorporation-year openers: 15 cities plus the Davis and Weber hub cards. Use a sourced local fact or the answer-first lede (R25).
- The "drive your routes" tip: keep it on at most 1–2 cities.
- Repeated phrases:
  - "before you count on it" (136 uses)
  - "actually" (15)
  - "Start with…" (81; `/loan-options/` first)
  - "Not necessarily." / "Possibly." openers
  - the doctor-loans hedge stack
- Generic lines: "build a more stable future", "make it yours", the "fits" ×3, "calls for a different conversation", "Here's what it takes", "completely different view".
- Template H2s on the 11–12 loan pages; "Key takeaways" (keep it only if SEO asks); the 30 `/learn/` index summaries; the shared "budget walkthrough" block.
- Page-level fixes:
  - `/buyer-prep/`: drop the periods at the end of headings and the copy repeated from `/buy/`.
  - Two phone buttons side by side become one.
  - `/booking-preview/` opener and button label.
  - Reorder `/reverse-mortgage/` (V-M11).
  - `/realtors/` card voice; the `/learn/` closing CTA.
- Typography: curly apostrophes on 51–52 pages; remove U+2011 on 3 pages; "northern Utah" in lower case.
- Wording style: spell it "preapproval".

### C-D. Titles, meta descriptions and ledes
- Homepage meta per R1 [L light].
- Loan pages: add "in Utah" to titles and H1s, a definition-first lede, county limits and the jumbo threshold (S-S3).
- `/first-time-buyers/` title and description.
- `/utah/` hub and county titles, descriptions and ledes (S-S14), and the Weber description length.
- `/home-buying-guide/`: "How to buy a home in Utah".
- Title collisions:
  - BBYS tool vs guide.
  - USDA page vs guide.
  - `/compare-loan-estimates/`: "Compare two Loan Estimates side by side | Summit Home Loans".
- Short descriptions on `/quote-review/` [L], `/get-started/` and `/tools/`; `/learn/` title and H1.
- " | Summit Home Loans" suffix everywhere; advisor descriptions (22); `/about/` title (leave the hours text until Alan answers).
- `/licensing/` and `/disclosures/` per R26 [L].
- Meta descriptions that only repeat the intro: rewrite them on the 11 pages.
- `/reviews/` H1 and meta per R5.

### C-E. Internal links and entity copy
- `/learn/` inbound links (with W1-S2).
- "Read more" guide links on the loan pages: use SEO's superset list.
- `/first-time-buyers/` Utah programs section [L for figures].
- `/realtors/` guide cards: REPC, low appraisal, Hill AFB, seller concessions, $20,000.
- `/home-buying-guide/` Utah links.
- Homepage FAQ:
  - Dedupe it against `/home-buying-guide/`.
  - Add the Utah Housing answer (R14).
  - Write the broker answer with accuracy.
- Homepage entity sentence. The five-state claim waits for W2-1; until then say "licensed in Utah, Idaho, California, Texas and Florida (NMLS #1790749)", which is already confirmed by Alan in policy-notes.
- `/about/` "What a mortgage broker does for you" (V-M9).
- Kaysville guide mentions the office.
- "Guides by Alan" H2 on his profile.
- One full rate-shopping answer (R15).

### C-F. Indexing and technical (pairs with section 1D)
- Sitemap builder and `/learn/` (W1-S1).
- Remove internal comments (W1-S6).
- `/rate-assumptions/`: plain `noindex`.
- Breadcrumb targets.
- Same OG image everywhere: a design task (I-p1, I-m4) that waits for the share-card provenance.

### C-G. City pages (generator, one run, scratch copy)
- The R4 restructure.
- Loan-limit order and year (R20).
- USDA link.
- Guide, Hill AFB, USDA, well and limits links (R24).
- Openers and tips (C-C); disclaimers (C-A).
- Answer-first lede (S-S5); county FAQ.
- Apostrophes and U+2011.
- Remove the "We didn't find…" lines.
- Kaysville office line in "Before you buy" (V-m12).
- Then rerun `install-summit-city-places.py`, diff and test.

### C-H. Team pages (no Alan)
- Placeholder one-liner on empty bios: "[First name] is a mortgage advisor in Summit’s Kaysville office…" (V-M5), via `content/team/*.json` and `build-team-pages.mjs`.
- Advisor meta descriptions.
- Breadcrumbs.
- "Try booking preview" label (V-p7).

**Content fix pass done when:**
- The editor-in-chief has APPROVED each group.
- `npm test` is green.
- There is no "talk through" or "live rate quote" in `dist/`.
- The production sitemap includes `/learn/`.
- No broken external links (curl check).
- The chat knowledge has been rebuilt and the 178 simulation set rerun.

### Content items blocked on Alan (they don't go in the fix pass)

| Item | Waits on (see `alan-decisions.md`) |
|---|---|
| Alan's bylines (27 guides, homepage, his profile): NMLS sponsor | Team #2 (NMLS 103895 sponsor) |
| State license numbers, California license type, "licensed as a mortgage broker" final | Licensing #1 |
| Roster: 8 live-site people missing from the preview, plus processors | Team #1 |
| Titles: Dillan and Alan, "founder", PLM, reverse title | Team #3, #4, #5 |
| 21 empty bios, Alan's first-person bio rewrites | Team #7, #8 |
| Social links and video channel re-added | Team #11, #12 |
| BluRidge wording on `/mortgage-loans/more/`, commercial, `/invest/` | Licensing #3 |
| Office hours on `/about/`, `/get-started/`, schema `openingHoursSpecification` | Hours #1 |
| Review-practice line on `/reviews/` (S-S9) | Licensing #6 |
| `/reviews/` content (display) and indexing | Reviews #1, Launch #6 |
| Team profile indexing; slugs vs old URLs | Team #13; Hosting #4 |
| Founding story and years in business on `/about/` (optional) | Team #15 |
| Realtor sign-in status and links | LoanBaseCamp #1–2, ARIVE #2 |
| Program pages and bot answers for HELOC, manufactured, DSCR and so on | Programs #1–3 |
| `myloanteam@` inbox shown on pages | Team #14 |
| Events and training real content | Events #1–2 |

---

## 6. Top 10 actions now

1. **Send legal batch 1** (W1-L2): the rate heading R3, the meta R1, the LoanBaseCamp line R12, the hedges, the trigger pattern and the PDF footer. It unblocks the visible blockers in the content pass.
2. **Finish the design fix pass** through QC, second review and director, starting with the first-time-buyers blocker (UX B1).
3. **Run the content fix pass**, C-A and C-F first, sequenced behind the design pass on the shared files.
4. **Fix the sitemap and orphaned `/learn/`** (W1-S1, W1-S2). 26 guides are invisible to search today.
5. **Alan checks NMLS Consumer Access** (company and his own), which resolves the two accuracy blockers, the license numbers and the bylines (W2-1).
6. **Alan sends the roster, titles and the Principal Lending Manager name** (W2-2). It unblocks the team pages, the LO-portal admin and the ad-review owner.
7. **Set up the Summit-owned Cloudflare Pages staging site** (W2-3) and get the crawl plus Search Console access for the redirect map (W2-4).
8. **Send legal batch 4, pixels and consent bar** (W1-L5), so the ad tags can go in at launch once Alan sends the IDs (W2-5).
9. **Get the chat-launch answers from Alan:** hours, chat owner, Spanish, programs, document checklist (W2-7). Then run round 4 in HighLevel (W3-5).
10. **Book the half-day photo shoot** with the 13 headshots (W2-6). It is the longest lead time on the list, and every design review flags it.

## 7. Blocked

- **By vendor:** 10DLC campaign approval needs a public site (W3-4); NMLS Consumer Access blocks automated lookups (only Alan can open it); HighLevel embed and widget host lists are unknown until the sub-account exists.
- **By the font pick:** the type scale, the woff2 subsetting and the PDF rebuild (W1-D13, W2-17).
- **By hosting:** `/api/lead`, the staging test pass, redirects and headers.

## Not verified

- **Design fix pass scope.** I assumed it covers the no-Alan design items. The fix pass's own record in `docs/design/reviews/` would confirm it.
- **Alan's 5-item menu.** I assumed it is UX-M3's proposal (Buy · Refinance & reverse · Rates & tools · Guides · About). Check Alan's approval note.
- **Legal wording applied** to `/disclosures/`, `/licensing/`, privacy and consent v2: taken from the brief, not diffed. W1-L1 checks it.
- **No "618" anywhere.** Checked in `dist/**/*.html` only. Docs still mention it (W1-H5).
- **Font study.** Only the pairing comments in `docs/design/font-study/index.html` were read. The study's result isn't final.
- **Copy proposals.** R1 and R3 text are proposals. Character counts were made by hand.
- **Cloudflare Pages hosting.** Assumed it fits the existing `functions/api/lead.js` (Pages Functions). Check it on the staging setup.
- **ARIVE.** No public check was made on whether ARIVE has built-in milestone notifications or a native webhook (research mentions only a Zapier trigger). Check in ARIVE's admin settings.
