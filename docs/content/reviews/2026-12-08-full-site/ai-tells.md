# AI tells and hidden characters: full-site review, stage 1

Reviewer: `summit-content-humanizer` (stage 1, report only). Date: December 8, 2026. No site files were edited.

**Scope.** 146 live HTML pages in `dist/` (skipped: homepage-options, city-creek-examples, rocket-examples, `dist/realtors/events/`, `dist/realtors/training/`, `portal/`). Also `tools/downloads/build-downloads.mjs`, the text and metadata of the 5 PDFs in `dist/downloads/`, the 10 files in `docs/crm/emails/` and `docs/marketing/nurture-sequences.md`. The hidden-character scan covered every text file in `dist/` (291 files, excluded folders included) plus those sources.

**Method.** Visible text, titles, meta descriptions and alt text were pulled from each page with header and footer split out. Each page was counted for the tells below, then the main pages, a sample of each template (city, learn, loan, team) and every email were read in full. Characters were matched by code point (U+200B–200F, 2028/2029, 202A–202E, 2060–2064, 2066–2069, FEFF, 00AD, 00A0, 202F, 2000–200A, 3000, 180E, 034F, 115F/1160/3164/FFA0, 2800, FE00–FE0F, E0000–E007F, C0 controls, Cyrillic, Greek and fullwidth letters next to Latin ones), plus HTML entities for the same characters.

## Summary

The copy is mostly clean. Earlier passes removed the stock vocabulary: no "delve", "seamless", "unlock", "navigate", "journey", "dream home" or "whether you're…or…" anywhere, and no em dashes in visible copy. The hidden-character scan found nothing that marks the text as machine-made: no zero-width characters, soft hyphens, stray non-breaking spaces, BOMs, bidi controls, tag characters or homoglyphs.

What still reads as machine-written is structural: boilerplate stamped onto every page of a template, research notes left in public copy, and the same crutch phrases repeated across dozens of pages. There are also three fingerprint and leak problems outside the visible copy (shipped JS, HTML comments and PDF metadata), and one PDF has lost its compliance footer.

| Severity | Findings | Instances |
|---|---|---|
| Blocker | 1 | Refinance PDF footer clipped (EHO line and no-offer disclaimer missing) |
| Major | 8 | 79 stamped hedges, 14 research-log lines, 39 internal comments, 1 ChatGPT-host fingerprint, city template (~25 trivia/spun intros, 88 repeated disclaimers), homepage and rates copy |
| Minor | 9 | 136 "before you count on it", 15 "actually", 81 "Start with", 13 "talk through", email patterns |
| Polish | 7 | 3 non-breaking hyphens, 85 straight apostrophes, PDF Creator metadata, others |

**Worst 10 pages** (judged by severity, not raw count):

1. `/learn/keeping-your-home-as-a-rental/`: 7 research-log lines ("We couldn't open this file when we checked…").
2. `/learn/utah-closing-costs/`: the transfer-tax answer is a research note ("We couldn't find an official Utah source") followed by an unrelated stamped hedge. It also has 3 stamped hedges in total.
3. `/privacy-policy/`: 15 internal `launch-check` comments in the page source, which name vendors and open compliance items.
4. `/disclosures/`: 7 internal comments, including the `confirm:` note that NMLS Consumer Access "could not be opened in this session".
5. `/mortgage-rates/`: H1 "Customize your live rate quote" over sample-only pricing, the "jumping through hoops" opener, "personalized" in the meta description, and the `chatgpt.site` host in its `wizard.mjs`.
6. `/` (homepage): the meta description uses the voice guide's banned "talk through", plus "There's a lot that goes into…", "more stable future for your family", "make it yours" and 2 internal comments.
7. `/buy-before-you-sell/`: 4 research-log lines and 2 "talk through" lines.
8. `/utah/davis-county/`: 14 city cards, each opening "<City> incorporated in <year>."
9. `/learn/utah-first-time-home-buyer-programs/`: 4 stamped "full scenario" hedges.
10. `/utah/cache-county/`: 5 card intros that spin one "drive the routes" sentence five ways.

Verdict at the end.

---

## 1. Hidden characters and fingerprints

### 1a. Invisible and unusual Unicode: exact counts

| Character | Count | Where |
|---|---|---|
| Zero-width space/joiner/non-joiner (U+200B–200D), word joiner (U+2060), BOM (U+FEFF) | **0** | — |
| Soft hyphen (U+00AD), literal NBSP (U+00A0), narrow NBSP (U+202F), other spaces (U+2000–200A, 3000) | **0** | — |
| Bidi controls (U+200E/F, 202A–202E, 2066–2069) | **0** | — |
| Tag characters (U+E0000–E007F), variation selectors (U+FE00–FE0F) | **0** | — |
| Homoglyphs (Cyrillic, Greek or fullwidth letters inside Latin words) | **0** | — |
| C0 control characters | **0** in source files (the 5 form feeds in extracted PDF text are page breaks added by the extractor, not file content) | — |
| **Non-breaking hyphen U+2011** | **3** | `dist/utah/davis-county/index.html` L15 C3248 ("I‑15"); `dist/utah/fruit-heights/index.html` L15 C17811 ("US‑89"); `dist/utah/west-bountiful/index.html` L15 C314 ("I‑15") |
| `&nbsp;` entity | **2** | `tools/downloads/build-downloads.mjs` L112 C50 and C57 (spacing around "\|" in the PDF footer; intentional) |
| Minus sign U+2212 | 8 | Code and figures only: `buy-before-you-sell/move-tool.mjs` L8, `home-plan/plan.mjs` L134, `invest/index.html` L22 (×2, "−$1,650", "−$400"), `payment.mjs` L25, `site.js` L1, `summit-team.css` L13, `utah/city-place-details.css` L8. Correct typography; no action. |
| Em dash U+2014 | 2, both outside visible copy | `summit-modern-system.css` L2 (comment), `mortgage-rates/sample-pdf.mjs` L11 (regex). **0 in any page text, email or PDF.** |

The other non-ASCII characters are ordinary typography: ’ ×3,041, · ×294, © ×153, – ×56 (number ranges), “ ” ×25, … ×11, plus é and ó in two names and ▶ as a play icon.

### 1b. Findings

**BLOCKER: refinance PDF has lost its compliance footer.** `dist/downloads/refinance-checklist.pdf`. The page is a fixed 11 inches with `overflow:hidden` (`build-downloads.mjs` `.page`). The refinance content is the longest of the five, so the footer gets pushed off the page. The rendered PDF shows the links row cut in half and has **no Equal Housing Opportunity mark and no "For education only. This is not a loan offer…" line**. The "My biggest question" writing line is missing too. The other four PDFs are complete.
- Current: footer ends after the address and email row.
- New: shorten the refinance body so the footer fits. Suggested cuts: merge the two "Compare the new loan" field rows into one row of three (`New loan balance`, `New rate and term`, `New monthly payment`) plus `Closing costs and cash due at closing` as one field, and drop the third "Before you call" item ("Ask for a Loan Estimate. Compare the new term, fees and when you'd break even."), which repeats the box above it. Then rebuild and check that the EHO line and disclaimer print. Also add a build check that fails when the footer overflows.
- Why: the EHO statement and the no-offer line are required on every PDF (AGENTS.md hard rule 3; policy notes E4). This is a design and legal item as much as copy, so it goes to `summit-legal-checker` and the design process.

**MAJOR: ChatGPT-host fingerprint and CFG name in shipped JS.** `dist/mortgage-rates/wizard.mjs` L8:
- Current: `const validHost=host=>['localhost','127.0.0.1','[::1]','summit-referral-homepage-preview.cfg-home-loa-4885.chatgpt.site'].includes(host);`
- New: `const validHost=host=>['localhost','127.0.0.1','[::1]'].includes(host);` (plus the approved preview host if one is needed, and nothing else).
- Why: anyone who opens this public file sees that the site was built on a `chatgpt.site` preview, under a name containing "cfg-home-loa" (CFG is the old employer the voice guide says never to reference). The line also gates the sample pricing, so it goes to the developer. It is not a copy edit.

**MAJOR: 39 internal notes in live page source.** These are HTML comments. Visitors don't see them on the page, but anyone can read them with View Source, and some name vendors (HighLevel, ARIVE, LoanBaseCamp, GA4) or open compliance work ("written information security program exists (required by 16 CFR 314.4)").

| File | Lines | Type |
|---|---|---|
| `dist/privacy-policy/index.html` | L19, 27, 43, 47–53, 67, 69, 70, 79, 85 (15) | `launch-check:` |
| `dist/disclosures/index.html` | L29 (`confirm:` "NMLS Consumer Access could not be opened in this session…"), L31, 44, 48, 50, 57, 61 (7) | `confirm:` / `launch-check:` |
| `dist/document-retention/index.html` | L22, 23, 24, 26, 27, 36 (6) | `launch-check:` |
| `dist/licensing/index.html` | L28 (`confirm:`), L30 (2) | |
| `dist/accessibility/index.html` | L28, L31 (2) | `launch-check:` |
| `dist/terms-and-conditions/index.html` | L20, L39 (2) | `launch-check:` |
| `dist/index.html` | L223 `QUOTE UPLOAD DESTINATION (not connected)`, L256 `HIGHLEVEL REVIEWS WIDGET MOUNT POINT (not connected)` (2) | dev notes |
| `dist/client-help/index.html` | L25 `ARIVE BORROWER PORTAL LINK: not verified yet…`, L26 `LIVE UPLOAD URL…` (2) | dev notes |
| `dist/realtors/sign-in/index.html` | L42 `LIVE PORTAL URL…` (1) | dev notes |

- New: move every note into `docs/launch-plan.md` (or the policy notes) and strip all HTML comments at deploy time. The build markers on every page (`summit-seo` ×146 pairs, `city-help` ×49, `summit-team:profile` ×22, `summit-team:bio` ×1) are harmless but can go at the same time.
- Why: the "this session" wording in particular is an AI-workflow fingerprint, and the comments show unfinished compliance work to regulators and competitors.

**POLISH: PDF generator metadata.** All 5 PDFs carry `/Creator (Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36)` and `/Producer (Skia/PDF m158)`. Titles are fine (e.g. "Is it worth refinancing? | Summit Home Loans").
- New: after printing, set Creator and Producer to `Summit Home Loans` (and Author to `Summit Home Loans LLC`) in a post-processing step, or leave them as they are. "HeadlessChrome" says the file was printed by a script; it doesn't say AI.

**POLISH: non-breaking hyphens.** 3× U+2011 (table above).
- Current: `I‑15` / `US‑89`. New: `I-15` / `US-89` with an ASCII hyphen.
- Why: someone searching the page for "I-15" won't find it, and the character is a common fingerprint of pasted generator output. Every other "I-15" on the site uses an ASCII hyphen.

**POLISH: straight apostrophes mixed with curly ones.** 85 straight `'` against 3,041 curly ’ in visible copy, on 52 pages. Nearly all come from two city-template sentences ("isn't required", "doesn't need to be repaid", "isn't being offered"), plus `booking-preview` ("isn't live yet"), `high-balance-loans` ("year's limit") and Alan's bio ("I'll explain"). New: use curly ’ to match the rest. Why: mixed quote styles show text pasted from different generators.

---

## 2. Visible-copy findings

### MAJOR 1. Stamped "full scenario" hedges on 26 learn articles (79 instances)

Every article in `/learn/` except the two move-up ones has three FAQ answers ending with one of three fixed sentences. `/learn/utah-first-time-home-buyer-programs/` has four. They are stuck onto answers they don't fit:

- "How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself." (26 pages)
- "The final answer depends on your full scenario and the lender's review of it." (26)
- "It depends on your full scenario, so have us check the details before you count on it." (26, +1)

The page-level disclaimer ("General information, not tax, legal or loan advice… approval isn't guaranteed") is already on every article, which makes three more hedges a hedging stack. Example from `/learn/utah-closing-costs/`:

| Question | Current answer ending | New |
|---|---|---|
| Does Utah have a real estate transfer tax? | "…list every tax and government fee that applies to your purchase. How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself." | Delete the last sentence (see Major 2 for the answer itself). |
| Can I roll closing costs into my loan? | "…a seller credit or a higher rate with a lender credit can cover some of them. The final answer depends on your full scenario and the lender's review of it." | "…a seller credit or a higher rate with a lender credit can cover some of them. Ask us which one costs you less over the time you'll keep the loan." |
| Why is my escrow deposit so large? | "…plus a cushion the rules allow. It depends on your full scenario, so have us check the details before you count on it." | "…plus a cushion the rules allow. Your Loan Estimate shows the amount in section G." |

Rule for the other 25 pages: delete the stamped sentence. Keep a hedge only where the answer really does turn on the borrower's file, and then name the factor ("It depends on your credit score and down payment."). Why: the same three sentences on 26 pages are the clearest machine fingerprint on the site, and they fail the portability test.

### MAJOR 2. Research-log sentences in public copy (14 instances, 6 pages)

An advisor doesn't tell readers which files he couldn't open. These read as an AI research agent's notes.

| Page | Current | New |
|---|---|---|
| `/learn/utah-closing-costs/` FAQ | "Does Utah have a real estate transfer tax? We couldn't find an official Utah source that lists one. Your Loan Estimate and Closing Disclosure list every tax and government fee that applies to your purchase." | "Does Utah have a real estate transfer tax? No. Utah doesn't charge one. The county charges a recording fee, and your Loan Estimate lists it with every other government fee." (accuracy to confirm the "No") |
| `/learn/keeping-your-home-as-a-rental/` | "It depends on the loan program, and Summit has to confirm it for your loan. Here's what we could verify:" | "It depends on the loan program. Here's how Fannie Mae handles it today:" |
| same | "When those rules apply. They came with Fannie Mae Announcement SEL-2026-08 (September 2, 2026). We couldn't open the announcement itself, and secondary reports give different start dates, so we haven't confirmed when lenders must use them. Ask us which rules apply to your application date." | "When those rules apply. They came with Fannie Mae Announcement SEL-2026-08 (September 2, 2026). Lenders may start using them on different dates, so ask us which rules apply on your application date." |
| same | "Freddie Mac, FHA, VA and others. We didn't confirm the current official text for these programs when we wrote this, so we aren't stating their rules here. They can differ from Fannie Mae's, and we'll check the one that fits your loan." | "Freddie Mac, FHA, VA and others. Each has its own rules for rent from the home you're leaving. Tell us which loan you're considering and we'll check that program." |
| same, Sources | "Fannie Mae Announcement SEL-2026-08, issued September 2, 2026. We couldn't open this file when we checked, so we haven't confirmed its effective dates." | "Fannie Mae Announcement SEL-2026-08, issued September 2, 2026." (or remove it if nobody has read it) |
| same, Sources | "…Linked above; we didn't summarize specific deadlines." | "…Linked above." |
| `/buy-before-you-sell/` rental note | "(dated September 2, 2026; we checked it December 7, 2026)" | "(dated September 2, 2026)". The "checked" date belongs in Sources. |
| same | "We couldn't open the announcement itself, so we haven't confirmed when lenders must start using these rules. Freddie Mac, FHA, VA and other programs have their own rules, which we haven't summarized here." | "Lenders may adopt these rules on different dates. Freddie Mac, FHA and VA have their own rules; ask us which one applies to your loan." |
| `/utah/logan/`, `/utah/morgan/`, `/utah/morgan-county/`, `/utah/mountain-green/` | "We didn't find a city or county down payment program for <City> as of December 7, 2026." | "There's no city or county down payment program for <City> right now (checked December 7, 2026)." |

Legal-sensitive: the Fannie Mae wording affects qualifying claims, so `summit-legal-checker` and `summit-content-accuracy` should see it.

### MAJOR 3. City-guide template (49 pages): trivia openers, spun advice, stacked disclaimers

**3a. Encyclopedia openers.** 15 city intros (shown again on the Davis County and Weber County hub cards) open with "<City> incorporated in <year>.": Bountiful, Centerville, Clearfield, Farmington, Fruit Heights, Huntsville, Kaysville, Layton, North Salt Lake, South Weber, Sunset, Syracuse, West Bountiful, West Point, Woods Cross, plus Clinton's "became an incorporated city in 1936". The date tells a buyer nothing. Lead with the fact that changes something for them, which several pages already have.

| Page | Current | New |
|---|---|---|
| `/utah/kaysville/` (Summit's home town) | "Kaysville incorporated in 1868. Its city parks include Wilderness Park, where foothill trails and picnic areas are a short trip from town." | "Kaysville is where our office is, on Main Street. Kaysville City runs its own electric utility, so check the power setup for any address here." (confirm the utility fact; if it isn't true, lead with secondary water) |
| `/utah/layton/` | "Layton incorporated in 1937. The city has its own FrontRunner station and public parks including Ellison Park on the west side." | "Layton has its own FrontRunner station, so a Salt Lake commute doesn't have to mean I-15. Ellison Park is on the west side." |
| `/utah/west-bountiful/` | "West Bountiful incorporated in 1948. City Park sits by Pages Lane next to I‑15." | "West Bountiful's City Park is by Pages Lane, next to I-15. [One fact a buyer should know about West Bountiful: utilities, commute or zoning, from Alan.]" |
| `/utah/farmington/` | "Farmington incorporated in 1892 and is the Davis County seat. Farmington's FrontRunner station and the Main Street county offices are two distinct landmarks." | "Farmington is the Davis County seat, so the county offices on Main Street are close if you need a recorded document. It also has a FrontRunner station." |
| `/utah/bountiful/` | "Bountiful incorporated in 1892. The city runs its own electric utility, so setting up power here looks different from setting it up in many nearby cities." | "Bountiful runs its own electric utility, so you'll set up power with the city, not Rocky Mountain Power." |

Same rule for the other 10: drop the incorporation year and open with the useful fact already in the second sentence.

**3b. One sentence spun eleven ways.** Eleven city intros give the same tip ("drive your routes when you tour"), each worded differently to hide the template. That is synonym cycling.

| Page | Current |
|---|---|
| `/utah/logan/` | "When you visit, try the routes you'd use on an ordinary weekday as well as the ones you'd take on a weekend." |
| `/utah/hyde-park/` | "…drive the routes you'll use most often before you decide between them." |
| `/utah/north-logan/` | "Elk Ridge Park gives you a useful stop when you're trying out the routes between the homes you're seeing, work, and everyday errands." |
| `/utah/providence/` | "Visit Von Baer Park and drive to the errands and appointments that matter to you." |
| `/utah/smithfield/` | "When you tour, try your Logan commute and spend a little time around Mack Park or another place you'd use regularly." |
| `/utah/perry/` | "…add a stop at Centennial Park and try your usual drive up or down the corridor." |
| `/utah/tremonton/` | "A walk around downtown is a good counterpart to driving the routes you'll actually use." |
| `/utah/hyrum/` | "Take a drive to the reservoir as well as the places you'll go every week to see how the location works for you." |
| `/utah/nibley/` | "…two stops to make if you want to see more of the city than the street where you're touring." |
| `/utah/morgan/` | "A stop at Riverside Park gives you a better feel for town than a drive straight from the freeway to the house." |
| `/utah/willard/` | "It's worth seeing both the part of town you'd live in and the state park while you're there." |

New: keep the tip on one or two pages where it's specific (Smithfield's Logan commute is the best of these), and replace it elsewhere with something only that city has. Pattern: "[City-specific fact a buyer would act on, from Alan or a sourced city page]". For example, Tremonton: "Tremonton is [drive time] from Brigham City on I-15; time the drive at commute hour before you buy for work." Where there's nothing specific, cut the sentence. Don't invent local facts. These go back to `summit-content-accuracy` for the local facts.

**3c. Three disclaimers per city page (88 + 49).**
- "Programs set their own rules and funding changes; Summit Home Loans doesn't run them or guarantee eligibility. Check the linked source on this page." is in both FAQ answers on 44 pages (88 times).
- "Summit Home Loans doesn't run these programs and can't promise eligibility or funding." is in the program section on all 49.

New: keep the program-section sentence once per page. Delete it from both FAQ answers and end them on the answer. For example, Kaysville "Is there down payment assistance in Kaysville right now?":
- Current: "…helps first-time buyers of newly built homes. Programs set their own rules and funding changes; Summit Home Loans doesn't run them or guarantee eligibility. Check the linked source on this page."
- New: "…helps first-time buyers of newly built homes."

"Check the linked source on this page" is also metadiscourse. Legal-sensitive (disclaimer frequency), so this goes to `summit-legal-checker` for a PASS before it ships.

### MAJOR 4. Homepage

| Location | Current | New | Why |
|---|---|---|---|
| Meta description | "Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental." | "Summit Home Loans is an independent mortgage broker in Kaysville, Utah. Compare a quote, plan cash to close, or see if you can buy before you sell." | "Talk through… with someone in Kaysville" is on the voice guide's avoid list. The new version names the brokerage and leads with tools. |
| Rate section intro (`#rate-quote`, also `/mortgage-rates/`) | "There's a lot that goes into finding the right rate. You should be able to get a real quote you can use to start looking at homes, without jumping through hoops." | "Pick up to three loans and see what each would cost a month and at closing. The rates here are samples; call us for a real quote." | It repeats the shape of the approved hero opener ("There's a lot to think about…"), uses a stock idiom, and promises a "real quote" above a sample-only form. |
| Rate section heading | "Customize your live rate quote" | "Compare sample loan options" | The form is labeled "Sample pricing only" right below the heading. Calling it "live" contradicts that. Legal-sensitive (pricing claim). |
| Affordability intro | "Buying a home can help build a more stable future for your family. Start with what you actually take home, spend, and save." | "Start with what you take home, spend and save." | The first sentence fits any lender's site. "actually" is a crutch (see Minor 2). |
| Process step "Move in!" | "Sign your closing documents, get the keys, and make it yours." | "Sign your closing documents and get the keys." | "make it yours" is a stock kicker. |
| Video blurbs | "…we'll help you compare the costs and decide what fits." / "…and which financing options fit." / "…work out what fits each month…" | Keep one "fits"; e.g. "…and which loans work for the property." | Same word three times in a row. |

### MAJOR 5. `/mortgage-rates/`

| Location | Current | New |
|---|---|---|
| Meta description | "Put the details for a personalized Summit Home Loans mortgage quote in one place." | "Compare up to three sample loan options from Summit Home Loans, then call for a real quote." |
| H1 and intro | Same as homepage Major 4 | Same rewrites |

"personalized" is on the voice guide's avoid list ("streamlined and personalized"). Legal-sensitive.

---

## 3. Minor findings (crutch phrases and patterns)

**Minor 1. "before you count on it" / "before counting on it": 136 instances across the site**, 87 of them the exact phrase, on 75 pages. Every city page has 2–3. Keep it where it's the point of the sentence (the program-section lead). Elsewhere use the plain verb. Examples:
- `/utah/*/` intro: "…so confirm with the program before you count on it." → "…so check with the program first."
- `/learn/*/` FAQ: delete it together with the Major 1 stamp.
- `/utah/brigham-city/` etc.: "Confirm the exact address on USDA's map before you count on it." → "Check the exact address on USDA's map."

**Minor 2. "actually": 15 instances on 9 pages**, nearly all in "what actually lands in / hits your account":
- `/` and `/affordability/`: "Use the amounts that actually hit your bank account." → "Use the amounts that land in your bank account."
- `/buyer-resources/`: "Take what actually lands in your account each month." → "Take what lands in your account each month."; "Try again with the costs you'd actually pay…" → "Try again with the costs for the home you're considering."
- `/home-plan/` (4): "What actually lands in your account after taxes and payroll deductions" → "What lands in your account after taxes and payroll deductions"; "Start with your take-home pay and what you actually spend." → "Start with your take-home pay and what you spend."; "Start with what you actually spend, not what you hope to spend after moving." keep (here "actually" carries the contrast); "Use the amount that actually reaches your account each month." → "Use the amount that reaches your account each month."
- `/buy-before-you-sell/`: "Plan around when you can actually use the proceeds from your sale." → "Plan around the day the sale proceeds reach you."
- `/compare-loan-estimates/`: "check the amount you would actually bring after deposits and credits." → "check what you'd bring after deposits and credits."
- `/utah/sunset/`, `/utah/tremonton/` (×2 incl. "who really supplies"), `/utah/box-elder-county/`: drop "actually" / "really".

**Minor 3. "Start with…" openers: 81 times on 61 pages.** The worst run is `/loan-options/`, where card blurbs open "Start here", "Start with what you want to change", "Start by looking at what it costs", "Start with who will occupy", "Start with the situation", then the closing CTA "Start with what you want to do". New: vary the verb by content. For example, the commercial card: "Buying a building for your business and buying one for its rental income are different deals. Tell us who will occupy it, how it'll be paid for and when the money has to be there." Close with: "Not sure which loan fits? Tell us what you want to do and what you can pay each month, and we'll narrow it down."

**Minor 4. "talk through": 13 instances on 11 pages** (buttons "Talk through my budget/move/numbers/a rental deal", headings "Talk through your first purchase", "Talk through a rural property", "Ready to talk it through?", "Want to talk it through?"). The voice guide avoids "talk through the numbers with someone in Kaysville". New buttons: "Call about my budget", "Call about my move", "Call about my first home", "Call about a rental"; headings: "Ask about your first purchase", "Questions about a rural property?", "Want a second set of eyes?" (Home Plan already uses this phrase in its body).

**Minor 5. Portable and generic lines.**

| Page | Current | New |
|---|---|---|
| `/team_member/alan-blood/` | "I'll explain what your options actually cost, take care of the details, and help you decide what makes sense for you." | "I'll show you what each option costs, in dollars, and tell you which one I'd pick." (Alan to approve; it's his first-person voice) |
| same | "helping other families put down roots in Utah is one of my favorite parts of this work" | "helping other families buy here is the part of this work I like best" |
| `/loan-options/`, `/mortgage-loans/more/` | "Buying a rental, changing homes before a sale, or qualifying with income from your own business each calls for a different conversation." | "A rental, a move before your sale closes and self-employed income each need different paperwork." |
| `/learn/keeping-your-home-as-a-rental/` | "…changes how a lender looks at your next loan. Here's what it takes." | "…changes how a lender looks at your next loan." (cut the teaser) |
| `/utah/brigham-city/` | "…for a completely different view." | "…for a different view." |

**Minor 6. Verdict-word answer openers: 6 FAQ answers on 6 pages** open "Not necessarily." (`/`, `/home-buying-guide/`, `/first-time-buyers/`, `/refinance/` and others) and "Possibly." (`/home-buying-guide/`, `/va-home-loans/`). Keep one or two. Elsewhere lead with the fact: "Do I need 20% down?" → "No. Some loans let you put down less…" (a plain "No" is direct and accurate here). Hedge stack on `/mortgage-loans/doctor-loans/`: "Yes, some may. Fannie Mae has rules for eligible employment offers and contracts that may require specific documents or funds on hand." → "Yes. Fannie Mae allows it for some employment contracts, with extra documents or cash on hand."

**Minor 7. "Key takeaways" on 26 learn articles.** "Key takeaways" plus "Questions we hear" plus "Sources" on every article is a recognizable generated-article frame. Rename to "Short answer" or "What to do", or fold the bullets into the opening paragraph on the shorter articles (polish-level unless SEO wants the structure).

**Minor 8. Email drafts (`docs/crm/emails/`, `docs/marketing/nurture-sequences.md`).** These are clean overall: no banned words or em dashes, plain sentences. Patterns:
- All 5 download emails use the same 3-message frame, and Message 0 opens "Here's the [worksheet/checklist] you asked for." There are 30 "Here's…" setups across the drafts ("Here's what happens next.", "Here's what we'll look at:", "Here's why it matters."). New: open with the link line, then the useful sentence. Example, `download-move-up-worksheet.md` Message 0: "Here's the worksheet you asked for." → delete. Start with the download link, then "What happens if your sale closes a month after your purchase? This sheet is built around that question."
- Staccato run in `download-move-up-worksheet.md` follow-up 1: "Why those three? Thirty days is a short delay. Ninety days is your stress test." → "Why those three? Thirty days is a short delay, and ninety is the stress test."
- Paired-fragment subject alternates: "Two closings, one plan", "One call, an actual quote" → "Planning two closings", "Get an actual quote by phone".
- "Thanks for reaching out." (nurture A0 and K) → "Thanks for your question."
- Text drafts "Happy to go over it by phone." / "Happy to take a fresh look." → "I can go over it by phone." / "I can take a fresh look."
- Accuracy: every email signs "Summit Home Loans | NMLS #[Alan's individual NMLS #]", but Alan's NMLS #103895 is on the site and in the nurture rules. Fill it in.

**Minor 9. Meta description copied word for word as the page's intro on 11 pages** (`/buy/`, `/compare-loan-estimates/`, `/loan-options/`, `/reviews/`, `/tools/`, `/utah/`, and the 5 county hubs). A summary that repeats itself is a tell. Hand this to `summit-content-seo` to rewrite one of each pair.

## 4. Polish

- Hero headline "Hometown service. Wholesale pricing." and "Get the home without the hassle." are paired fragments of the kind the voice guide rejects, but Alan approved them. **Keep them**; this is noted only so nobody "fixes" them.
- `/learn/` index: all 30 summaries have the same "X, Y and Z." fragment shape (sentence-length variation 0.23, the lowest on the site). Vary 4–5 of them into full sentences, e.g. "Where can you use a USDA loan in northern Utah?" → "Most of Morgan, Box Elder and Cache counties qualify, Davis mostly doesn't; here's the income test and the fees." (accuracy to confirm).
- `/buy/`, `/buyer-prep/`, `/tools/`: the shared block "Find a short budget walkthrough, printable worksheets, and guides you can come back to as you shop." → "Printable checklists and worksheets to take house hunting."
- `/buyer-prep/`: four imperative headings with full stops ("Set a budget you can live with." / "Work out what you need up front." / "Know your options before you tour." / "Run the numbers on the actual home."), each followed by a one-line lead and two lines. Drop the periods and vary one, e.g. "What will you need up front?"

## 5. Routed to other specialists

- `summit-legal-checker`: the refinance PDF footer (blocker); "live rate quote" heading; city disclaimer reduction; the Fannie Mae wording in Major 2; and, outside this specialty, `/realtors/sign-in/` "Co-branded pre-approval letters and loan comparison reports your Summit loan officer shares with you", which sits against policy notes C1 item 2 (no co-branded output).
- `summit-content-accuracy`: the Utah transfer-tax "No"; the Kaysville and Tremonton local facts proposed in Major 3; the USDA summary in Polish.
- Developer: `wizard.mjs` host list; stripping comments at deploy; PDF metadata; the PDF overflow check.

## Not verified

- That Utah has no real estate transfer tax: check the Utah State Tax Commission or a Utah title company before using "No."
- That Kaysville City supplies power (the Kaysville page says to "confirm city power", which suggests it does): check before using the proposed Kaysville opener. The Tremonton drive time is a placeholder.
- That the other four PDFs show complete footers on every printer: only the extracted text and the refinance render were checked.
- Whether the production deploy strips HTML comments: the deploy pipeline wasn't read.

## Verdict

**RETURN.** One blocker (the refinance PDF's missing EHO and no-offer footer) and two fingerprint leaks (the `chatgpt.site` host in shipped JS and 39 internal comments) must be fixed before launch. Fix the stamped hedges, research-log lines and city-template spin in the same pass. The voice is otherwise in good shape: there is no stock AI vocabulary and no hidden characters, and most pages read like a local advisor wrote them.

---

## Per-page counts

Columns: stamped "full scenario" hedges · research-log lines · repeated program disclaimers · "count on it" variants · "actually" · "Start with/by/here" · "talk through" · trivia/spun city intros ("incorporated in", route tips) · other generic lines (make it yours, stable future, jumping through hoops, "There's a lot that goes into", personalized, "calls for a different conversation", put down roots, "Not necessarily."/"Possibly." openers, "Key takeaways", "Here's what it takes") · straight apostrophes · internal HTML comments · U+2011. Invisible-character count is 0 on every page, so it has no column.

| Page | Hedge append | Research log | Disclaimer repeats | Count-on-it | "actually" | "Start with" | "talk through" | Spun/trivia intro | Generic lines | Straight apostrophes | Dev comments | U+2011 | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| / | 0 | 0 | 0 | 0 | 2 | 2 | 1 | 0 | 5 | 0 | 2 | 0 | 12 |
| /about-us/team/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /about/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /accessibility/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 2 |
| /affordability/ | 0 | 0 | 0 | 0 | 1 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 3 |
| /booking-preview/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 1 |
| /buy-before-you-sell/ | 0 | 4 | 0 | 0 | 1 | 1 | 2 | 0 | 0 | 0 | 0 | 0 | 8 |
| /buy/ | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| /buyer-prep/ | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| /buyer-resources/ | 0 | 0 | 0 | 0 | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 4 |
| /client-help/ | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 2 | 0 | 3 |
| /compare-loan-estimates/ | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| /disclosures/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 7 |
| /document-retention/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 6 | 0 | 6 |
| /first-time-buyers/ | 0 | 0 | 0 | 0 | 0 | 1 | 2 | 0 | 1 | 0 | 0 | 0 | 4 |
| /get-started/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /home-buying-guide/ | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 3 | 0 | 0 | 0 | 4 |
| /home-plan/ | 0 | 0 | 0 | 0 | 4 | 3 | 1 | 0 | 0 | 0 | 0 | 0 | 8 |
| /invest/ | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 2 |
| /learn/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /learn/basement-apartment-income-to-qualify/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/buying-a-home-with-a-well-in-utah/ | 3 | 0 | 0 | 1 | 0 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 6 |
| /learn/buying-before-you-sell/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 |
| /learn/california-first-time-home-buyer-programs/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/credit-score-to-buy-a-house-utah/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/fha-condo-approval-utah/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/first-time-homebuyer-definition/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/florida-hometown-heroes-and-homestead/ | 3 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 6 |
| /learn/gift-funds-for-down-payment/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/how-to-remove-pmi-or-fha-mip/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/idaho-first-time-home-buyer-programs/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/keeping-your-home-as-a-rental/ | 0 | 7 | 0 | 0 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 9 |
| /learn/mortgage-preapproval-and-rate-shopping/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/radon-testing-when-buying-a-home-in-utah/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/self-employed-mortgage-utah/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/seller-concessions-limits/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/texas-cash-out-refinance-rules/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/texas-homestead-exemption-and-escrow/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/usda-loans-northern-utah/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/utah-20000-new-construction-assistance/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/utah-closing-costs/ | 3 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 6 |
| /learn/utah-first-time-home-buyer-programs/ | 4 | 0 | 0 | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 | 7 |
| /learn/utah-housing-firsthome-vs-fha/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/utah-loan-limits-2027/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/utah-primary-residential-exemption/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/utah-repc-appraisal-and-financing-deadlines/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /learn/va-loans-hill-air-force-base/ | 3 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 6 |
| /learn/what-if-the-appraisal-comes-in-low/ | 3 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 5 |
| /licensing/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 2 |
| /loan-options/ | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 | 1 | 0 | 0 | 0 | 6 |
| /mortgage-loans/commercial-loans/ | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| /mortgage-loans/construction-loans/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 |
| /mortgage-loans/conventional-loans/ | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| /mortgage-loans/doctor-loans/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /mortgage-loans/fha-loans/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /mortgage-loans/high-balance-loans/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 1 |
| /mortgage-loans/jumbo-loans/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /mortgage-loans/more/ | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 1 | 0 | 0 | 0 | 3 |
| /mortgage-loans/usda-loans/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /mortgage-rates/ | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 3 | 0 | 0 | 0 | 4 |
| /privacy-policy/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 15 | 0 | 15 |
| /quote-review/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /rate-assumptions/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /realtors/ | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| /realtors/appraisal-prep/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /realtors/qr-sheet/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /realtors/sign-in/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 1 |
| /refinance/ | 0 | 0 | 0 | 0 | 0 | 1 | 1 | 0 | 1 | 0 | 0 | 0 | 3 |
| /reverse-mortgage/ | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| /reviews/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /sitemap/ | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| /team_member/alan-blood/ | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 | 1 | 0 | 0 | 3 |
| /team_member/brandt-bennett/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/brayden-chilcote/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/carol-roth/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/christian-hall/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/colleen-ford/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/dane-langpap/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/daniel-bui/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/david-boyd/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/david-luna/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/dillan-lewis/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/hunter-roybal/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/james-blood/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/jill-hardman/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/kelly-sansom/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/levi-oconnor/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/lynette-blood/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/marissa-dansie/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/mckenzie-fredrickson/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/natalia-rose/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/ridge-lewis/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /team_member/tonya-allen/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /terms-and-conditions/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 2 |
| /tools/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /utah/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| /utah/bountiful/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /utah/box-elder-county/ | 0 | 0 | 1 | 2 | 1 | 0 | 0 | 2 | 0 | 1 | 0 | 0 | 7 |
| /utah/brigham-city/ | 0 | 0 | 5 | 3 | 0 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 10 |
| /utah/cache-county/ | 0 | 0 | 1 | 2 | 0 | 0 | 0 | 5 | 0 | 1 | 0 | 0 | 9 |
| /utah/centerville/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /utah/clearfield/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /utah/clinton/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/davis-county/ | 0 | 0 | 1 | 2 | 0 | 0 | 0 | 14 | 0 | 2 | 0 | 1 | 20 |
| /utah/farmington/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /utah/farr-west/ | 0 | 0 | 5 | 2 | 0 | 1 | 0 | 0 | 0 | 2 | 0 | 0 | 10 |
| /utah/fruit-heights/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 1 | 11 |
| /utah/harrisville/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/hooper/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/huntsville/ | 0 | 0 | 5 | 3 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 11 |
| /utah/hyde-park/ | 0 | 0 | 5 | 2 | 0 | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 10 |
| /utah/hyrum/ | 0 | 0 | 5 | 3 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 9 |
| /utah/kaysville/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /utah/layton/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /utah/logan/ | 0 | 1 | 5 | 2 | 0 | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 11 |
| /utah/marriott-slaterville/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/morgan-county/ | 0 | 1 | 1 | 2 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 5 |
| /utah/morgan/ | 0 | 1 | 5 | 3 | 0 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 11 |
| /utah/mountain-green/ | 0 | 1 | 5 | 3 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 10 |
| /utah/nibley/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 8 |
| /utah/north-logan/ | 0 | 0 | 5 | 2 | 0 | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 10 |
| /utah/north-ogden/ | 0 | 0 | 5 | 2 | 0 | 1 | 0 | 0 | 0 | 2 | 0 | 0 | 10 |
| /utah/north-salt-lake/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /utah/ogden-valley/ | 0 | 0 | 5 | 3 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 10 |
| /utah/ogden/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/perry/ | 0 | 0 | 5 | 3 | 0 | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 11 |
| /utah/plain-city/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/pleasant-view/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/providence/ | 0 | 0 | 5 | 2 | 0 | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 10 |
| /utah/riverdale/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/roy/ | 0 | 0 | 5 | 2 | 0 | 1 | 0 | 0 | 0 | 2 | 0 | 0 | 10 |
| /utah/smithfield/ | 0 | 0 | 5 | 3 | 0 | 0 | 0 | 1 | 0 | 1 | 0 | 0 | 10 |
| /utah/south-ogden/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/south-weber/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /utah/sunset/ | 0 | 0 | 5 | 2 | 1 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 11 |
| /utah/syracuse/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /utah/tremonton/ | 0 | 0 | 5 | 3 | 1 | 1 | 0 | 1 | 0 | 1 | 0 | 0 | 12 |
| /utah/uintah/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/washington-terrace/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/weber-county/ | 0 | 0 | 1 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 6 |
| /utah/west-bountiful/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 1 | 11 |
| /utah/west-haven/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 9 |
| /utah/west-point/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /utah/willard/ | 0 | 0 | 5 | 3 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 9 |
| /utah/woods-cross/ | 0 | 0 | 5 | 2 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 10 |
| /va-home-loans/ | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 |

Totals across the 146 pages: stamped hedges 79 · research-log 16 matches (14 distinct lines) · program disclaimers 225 (all three wordings) · count-on-it 136 · actually 15 · Start with 40 matched at sentence start (81 including mid-sentence) · talk through 13 · trivia/spun intros 44 (including the hub-card repeats) · other generic 46 · straight apostrophes 85 · internal comments 39 · U+2011 3 · invisible characters 0.

Non-page sources: `tools/downloads/build-downloads.mjs`: 2 `&nbsp;`, 0 invisible characters, 0 em dashes; 5 PDFs: 0 invisible characters, Creator/Producer fingerprint on all 5, refinance footer clipped; `docs/crm/emails/` (10 files) and `docs/marketing/nurture-sequences.md`: 0 invisible characters, 0 em dashes, 0 banned words, 30 "Here's…" setups, 2 "Thanks for reaching out", 2 "Happy to…" text fragments, unfilled Alan NMLS placeholder in every email sign-off.
