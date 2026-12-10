# Copy-review legal flags: verdicts and edits

December 9, 2026, `summit-legal-checker`. Not Summit's lawyer; working answers with sources, checked 2026-12-09 unless noted. Covers L1–L6, L9–L14, L16 and Stage 3 Major 4 from `docs/content/reviews/2026-12-09-copy-review.md`. Nothing in `dist/` was changed here.

| Flag | Verdict | Edit |
|---|---|---|
| L1 | RESOLVED | Scope text rewritten to match the tool |
| L2 | RESOLVED | New description |
| L3 | RESOLVED (Alan decided the titles 2026-12-08) | Titles made the same everywhere |
| L4 | RESOLVED | None: the byline is already right |
| L5 | RESOLVED | Two sentences |
| L6 | RESOLVED | Sentence case; licensing page is "Licensing" |
| L9 | RESOLVED | Strip the notes in the production build |
| L10/L11/L16 | RESOLVED | Remove from both FAQ answers; keep the note under the programs |
| L12 | RESOLVED | Keep one line of three |
| L13 | RESOLVED; one HUD rule still to read | Keep the card; cut two repeats |
| L14 | RESOLVED | Keep on `/licensing/`; `/disclosures/` links to it |
| Major 4 | RESOLVED | Keep the pricing-service text; list rate quotes as not on yet |

0 for counsel. One fact check for Alan (end of this file).

## L1. What the quote comparison covers

**Why.** The page says one loan type in two counties, and says it uses location and credit score "to look for a match". The tool takes purchase and refinance, 10- to 30-year terms and any ZIP, and its sample rates use only the loan option and term (`dist/mortgage-rates/sample-engine.mjs`). A wrong description is the problem: Utah bars "false or misleading advertising" ([61-2c-301(2)(l)](https://le.utah.gov/xcode/Title61/Chapter2C/C61-2c-S301_2025050720250507.html)).

**`dist/rate-assumptions/index.html`** (same text in `docs/handoff/page-copy/rate-assumptions.md`):

1. Old: `<h2 id="loan-scope">The loans we’re testing</h2>`
   New: `<h2 id="loan-scope">What the comparison covers</h2>`
2. Old: `<p>The first comparison covers 30-year fixed purchase loans on a one-unit, single-family primary home in Davis or Weber County, Utah. We use the home price, property location, estimated credit score and other details you enter to look for a match.</p>`
   New: `<p>The comparison covers purchase and refinance loans with 30-, 20-, 15- or 10-year fixed terms. It uses the price, down payment or loan amount, term and monthly costs you enter. The sample rates don’t change with your credit score, the home’s location or type, or how you’ll use it.</p><!-- launch-check: when live pricing goes on, rewrite this section to match exactly what the live tool prices (purpose, terms, property types, counties), and have the tool offer only those choices (12 CFR 1026.24(a)) -->`
3. Old: `<li><strong>FHA:</strong> 3.5% down if the program requirements are met.`
   New: `<li><strong>FHA, to buy a home:</strong> 3.5% down or more if the program requirements are met.`
4. Old: `<li><strong>Conventional:</strong> 3% down for the first-time buyer option we’re testing, or 5% down for the other option.`
   New: `<li><strong>Conventional, to buy a home:</strong> 3% down or more. Loans with 3% down can have program requirements, such as being a first-time buyer.`
5. After that bullet, add: `<li><strong>Each comparison:</strong> up to three sample mixes of rate and points for the loan you choose.</li>` (Changed later on 2026-12-09: the sample tool now shows three mixes for purchases too. It was a refinance-only bullet.)
6. `<time datetime="2026-12-07">December 7, 2026</time>` → `<time datetime="2026-12-09">December 9, 2026</time>`

Also bring the page-copy file's "When the rate was effective" and "What you’d need at closing" sections up to the live page text; both are out of date.

No change to `rate-service/templates/rate-assumptions-content.html` or `rate-service/public/rate-assumptions.html`: they describe that service's own narrower pilot and don't build this page.

**At launch:** a live tool may advertise only terms "that actually are or will be arranged or offered" ([12 CFR 1026.24(a)](https://www.consumerfinance.gov/rules-policy/regulations/1026/24/)), so the page and the choices are set together then.

## L2. Rate assumptions description

The body says the comparison doesn't show cash to close. Same rule as L1.

- **`dist/rate-assumptions/index.html`**, `<meta name="description">`, and `docs/handoff/route-manifest.csv` line 42:
  - Old: `See the loan, rate, APR, payment and cash-to-close assumptions behind Summit’s estimates.`
  - New: `See the loan, rate, APR, points and payment assumptions behind Summit’s estimates.`
- `tools/seo/site-seo.mjs` refreshes the og, twitter and JSON-LD copies.

## L3. Partner titles

**Settled by Alan, 2026-12-08** (`docs/alan-decisions.md`, Team item 4): Dillan is "President · Mortgage Advisor", with "Partner" and "Principal Lending Manager (Utah)" on his team page. Alan is "Partner · Mortgage Advisor", with "Lending Manager (Utah)" on his. The pages were never updated.

**Why "principal broker" goes.** Utah's mortgage licenses are principal, associate and branch lending manager ([R162-2c-102](https://www.law.cornell.edu/regulations/utah/Utah-Admin-Code-R162-2c-102)); "principal broker" isn't on that list. A license title Dillan doesn't hold would be misleading (61-2c-301(2)(l)). "Founder" isn't in Alan's title plan, and a directory names another co-founder. The other titles passed on 2026-12-08 (`docs/social/reviews/2026-12-08-channels-and-assistant/legal.md`, Q3).

**`dist/index.html`** (and `docs/handoff/page-copy/homepage.md` lines 331 and 336):
- `<p>Summit founder and principal broker</p>` → `<p>President · Mortgage Advisor</p>`
- `<p>Summit partner · 30 years in mortgage lending</p>` → `<p>Partner · Mortgage Advisor</p>`

**`content/team/dillan-lewis.json`:**
- `"title": "President · Principal Lending Manager",` → `"title": "President · Mortgage Advisor",`
- `"highlights": [],` → `"highlights": ["Partner · Principal Lending Manager (Utah)"],`

**`content/team/alan-blood.json`** (keeps his reverse mortgage title and the 30 years):
- `"title": "Managing Partner · Mortgage Advisor, Reverse Mortgage Advisor",` → `"title": "Partner · Mortgage Advisor",`
- highlights `"30 years in mortgage lending"` → `"Reverse Mortgage Advisor · Lending Manager (Utah)", "30 years in mortgage lending"`

Then run `node tools/team/build-team-pages.mjs`. It rewrites both team pages (description, social tags, JSON-LD `jobTitle`) and their cards on `/about-us/team/`. By hand: `docs/handoff/page-copy/about-us/team.md` lines 14–15, `page-copy/team_member/alan-blood.md` and `dillan-lewis.md` line 12 (plus the new highlight lines), and `route-manifest.csv` lines 62 and 72.

`dist/rocket-examples/` still has "Summit principal broker" in alt text. The production build leaves those pages out, so no edit.

## L4. Guide bylines: no change

"Mortgage Advisor" is half of Alan's approved title, and no rule found requires a byline to carry the full title. The line already has his name, his NMLS number and Summit's. After L3 it matches his bio. Files: the 26 `dist/learn/*/index.html` guides with `class="learn-byline"`.

## L5. How sensitive numbers reach Summit

The site now links straight to the online application (homepage and `/get-started/`), so "we’ll send you a link" is incomplete. California's privacy-policy law and the FTC Act both turn on a site doing what its policy says.

- **`dist/privacy-policy/index.html`** and `docs/handoff/page-copy/privacy-policy.md` line 32:
  - Old: `If we need them, we’ll send you a secure application link.`
  - New: `Give us your Social Security and account numbers only in our secure online loan application or through a secure link your advisor sends you.`
- **`dist/terms-and-conditions/index.html`** and `docs/handoff/page-copy/terms-and-conditions.md` line 26:
  - Old: `Black out Social Security numbers and full account numbers unless your advisor asks for them through a secure application link.`
  - New: `Black out Social Security numbers and full account numbers. Give us those only in our secure online loan application or through a secure link your advisor sends you.`
- Terms effective date: `<time datetime="2026-12-07">December 7, 2026</time>` → `<time datetime="2026-12-09">December 9, 2026</time>` (and page-copy).
- Same fact, chat file `docs/chat/knowledge-added/summit-chat-quick-facts.md` line 35: `To apply: call 801-855-8535 for a secure application link.` → `To apply: start the secure application online from the Get started page, or call 801-855-8535.`

## L6. Titles and headings

No rule sets the case. California needs only that the homepage link "includes the word 'privacy'" ([Bus. & Prof. Code 22577(b)(3)(A)](https://california.public.law/codes/ca_bus_and_prof_code_section_22577), unofficial copy); the footer's "Privacy policy" does. Use sentence case.

| File | `<title>` (before " \| Summit Home Loans") | H1 |
|---|---|---|
| `dist/privacy-policy/index.html` | Privacy Policy → Privacy policy | Privacy Policy → Privacy policy |
| `dist/terms-and-conditions/index.html` | Terms and Conditions → Terms and conditions | Terms and Conditions → Terms and conditions |
| `dist/document-retention/index.html` | Document Retention → Document retention | no change |
| `dist/rate-assumptions/index.html` | Rate Assumptions → Rate assumptions | no change |
| `dist/licensing/index.html` | Licensing and Disclosures → Licensing | Licensing and disclosures → Licensing |

- Link labels: in `<nav class="policy-links">` on those five pages plus `/disclosures/` and `/accessibility/`, and in the policy links on `dist/sitemap/index.html`: `>Privacy Policy</a>` → `>Privacy policy</a>` and `>Terms and Conditions</a>` → `>Terms and conditions</a>`.
- `dist/document-retention/index.html` line 50, mid-sentence: `>Privacy Policy</a> for more` → `>privacy policy</a> for more`.
- Keep in step: titles and H1s in the matching `docs/handoff/page-copy/` files and `route-manifest.csv` lines 28, 40, 42, 84 and 139.
- **Don't change** `dist/lead-consent.mjs`, `portal/lib/agent-accounts.mjs` or `portal/public/index.html`. That is versioned consent wording.
- After `site-seo.mjs`, run `node tools/seo/llms.mjs` to refresh `dist/llms.txt`.
- Don't run `tools/seo/apply-meta.mjs`: `content/meta-fixes.json` lines 57–62 still hold the old Marriott-Slaterville and Washington Terrace titles and would undo the approved ones.

## L9. Internal notes in the page source

No rule bars them, but they're working notes, some about open license checks, and shouldn't be public. Keep them in `dist/` as the launch list and strip them from the production copy. 41 lines on 6 pages carry them.

**`tools/build-production.mjs`** line 77 (cutover team's file; hand over):
- Old: `const applied = applyAgentAccounts(raw); // agent account links: live address, or left out while switched off`
- New: `const applied = applyAgentAccounts(raw).replace(/<!-- (?:launch-check|confirm):[\s\S]*?-->/g, ''); // agent account links: live address, or left out while switched off; internal launch notes never ship`

The notes still have to be worked through before launch; stripping doesn't close them.

## L10, L11, L16. City guides: down payment program disclaimer

**One instance is enough.** Reg N bars misrepresenting a government tie or someone's likelihood of getting a loan; it requires no disclaimer ([12 CFR 1014.3(n), (q)](https://www.law.cornell.edu/cfr/text/12/1014.3)). The note under the programs block stays: "Summit Home Loans doesn’t run these programs and can’t promise eligibility or funding." The answers already say "may be able to" and "for buyers who qualify".

- **All 44 city guides, `dist/utah/<city>/index.html`:** delete this exact string, with its leading space. It appears 4 times a page (2 FAQ answers, 2 JSON-LD copies), 176 in all. The 5 county pages don't have it.
  - ` Programs set their own rules and funding changes; Summit Home Loans doesn’t run them or guarantee eligibility. Check the linked source on this page.`
- **`tools/seo/city-help.mjs`:** delete line 22 (`const QUALIFIER = …`) and both ` + QUALIFIER` (lines 74 and 78).
- Use the string delete, not a rerun of `city-help.mjs`: whether a rerun keeps the copy team's edits wasn't checked.

## L12. Home Plan

No rule requires an estimate line on a planning calculator (12 CFR 1026.24 and 1014.3 have none). Keep the one beside the results: "Planning estimates, not a loan quote or approval."

**`dist/home-plan/index.html`** (and `docs/handoff/page-copy/home-plan.md` lines 106 and 181):
- Line 91: delete ` This is a budget, not a lending decision.`
- Line 175: delete ` <p class="plan-hint">The Home Plan is a planning estimate, not a loan quote, approval or rate lock.</p>`

## L13. Reverse mortgage calculator

Keep the card "It’s an estimate, not an offer", which is the fullest version and sits right under the results. Keep the example note ("made-up rates… aren’t today’s rates or a quote"): without it the example could read as real rates.

**`dist/reverse-mortgage/index.html`** (and `docs/handoff/page-copy/reverse-mortgage.md` lines 16 and 24):
- Line 20: delete ` It is a planning estimate, not a loan offer.`
- Line 92: delete `<p class="plan-hint">These figures come from HUD’s rules, not from a lender. A lender’s rate, margin, fees, appraisal and any required set-aside for taxes and insurance will change them.</p>`

**Update, same day:** still not a requirement. The letter was read in full and is addressed to approved mortgagees; the HECM part of the current handbook (Update 18, August 12, 2026) still couldn't be opened. See `2026-12-09-full-pass-gates.md`, "HECM ads".

**Open, separate from this flag.** HUD [Mortgagee Letter 2014-10](https://www.hud.gov/sites/documents/14-10ml.pdf) required HECM ads to say they "are not from HUD or FHA" and weren't approved by a government agency. HUD lists that letter as [superseded in full](https://www.hud.gov/hudclips/sfhsuperseded) by Handbook 4000.1. The current handbook was too large to open here, so whether the line carried over, and whether it reaches a broker, is unknown. The site has no such line. Not a requirement until the current text is read. To settle it, search the current Handbook 4000.1 for "not from HUD or FHA". If it applies, add to that card: "This page isn’t from HUD or FHA, and no government agency approved it."

## L14. State licenses and the Texas notice

**One page is enough.** Texas lets the notice sit on "a linked webpage with the link… displayed on the initial or home page" ([7 TAC 56.200(c)](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-200)). The homepage footer links to `/licensing/` (checked), so the notice must stay there and that footer link must stay. No rule was found that requires a second copy.

**`dist/disclosures/index.html`** (and `docs/handoff/page-copy/disclosures.md`):
1. Replace everything from line 22 (`<p>Check our licenses in …`) through line 33 (the Texas notice and its comment) with:
   `<p>We’re licensed in Utah, Idaho, California, Texas and Florida. See <a href="/licensing/#state-licenses">our state licenses, the agency that licenses us in each state and the Texas complaint notice</a>, or check our licenses in <a href="https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/1790749">NMLS Consumer Access</a>.</p>`
2. Line 67: `<a href="#state-licenses">` → `<a href="/licensing/#state-licenses">`
3. Effective date → `<time datetime="2026-12-09">December 9, 2026</time>`

**`dist/licensing/index.html`** (and `docs/handoff/page-copy/licensing.md`):
1. `Texas consumer complaint and recovery fund notice` → `Texas consumer complaint notice` (the state's current form has no recovery-fund paragraph). Keep `id="texas-notice"` and the notice itself word for word.
2. In the `confirm` comment: `add them here and on /disclosures/` → `add them here`
3. Updated date → `<time datetime="2026-12-09">December 9, 2026</time>`

## Stage 3 Major 4. Privacy policy: pricing service

**Keep the pricing-service paragraph and bullet.** The policy is written for launch, and Alan decided on 2026-12-08 that the site doesn't launch without live rates, so the paragraph will be true for every public visitor. The only gap is that the policy's "aren’t turned on yet" list leaves out rate quotes. Stage 3's swap would have to be undone at launch, and forgetting would leave a false "aren’t sent to Summit" promise, which is the worse error.

**`dist/privacy-policy/index.html`** line 21 (and `docs/handoff/page-copy/privacy-policy.md` line 15):
- Old: `Some features described here, such as document upload, Realtor accounts and chat, aren’t turned on yet.`
- New: `Some features described here, such as live rate quotes, document upload, Realtor accounts and chat, aren’t turned on yet. Today’s sample quotes run in your browser.`
- Old comment on that line: `<!-- launch-check: remove or reword the section for any feature that is not live on the day this policy is published -->`
- New: `<!-- launch-check: remove or reword the section for any feature that is not live on the day this policy is published; when live pricing goes on, drop "live rate quotes" and the "Today’s sample quotes" sentence, and add any new detail the quote asks for (income, household size, street address) to the rate quote paragraph -->`

## After the edits

Run in this order: `node tools/team/build-team-pages.mjs`, `node tools/seo/site-seo.mjs dist`, `node tools/seo/llms.mjs`, `node tools/chat/build-knowledge.mjs`, `npm test`.

## Only Alan can answer

**NMLS check.** "Open NMLS Consumer Access and look up #103895 (you) and #1337516 (Dillan). Does each show an active license sponsored by Summit Home Loans LLC, and in which states?" The repo records a public profile showing your number under CFG Home Loans. If that is still so, fix the sponsorship before launch: "Mortgage Advisor" and the guide bylines depend on it. The L3 edits can go into the private preview now.

## Not verified

- Both partners' NMLS records: the site needs a person to pass its check. Web searches found no official record, only an old directory listing for #103895 with a different company.
- The wording of Utah Code 61-2c-102 and 61-2f-102 (statute pages didn't load); the mortgage license list comes from R162-2c-102.
- Current Handbook 4000.1 on HECM advertising (L13).
- Bus. & Prof. Code 22577 was read on an unofficial copy.
- None of these edits has been applied or tested.
