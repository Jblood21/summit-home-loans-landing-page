# Full-site content review, stage 1: SEO and GEO

Reviewer: `summit-content-seo`. Date: December 8, 2026. Site: `dist/` (v43 preview, every page `noindex,nofollow`). Report only; no site file was edited.

Scope: homepage, `/buy/`, `/first-time-buyers/`, `/buy-before-you-sell/`, `/loan-options/`, every `/mortgage-loans/*`, `/va-home-loans/`, `/refinance/`, `/reverse-mortgage/`, `/mortgage-rates/`, `/compare-loan-estimates/`, `/quote-review/`, `/home-buying-guide/`, `/buyer-resources/`, `/learn/` and its 28 guides, `/utah/` with 5 county and 44 city pages, `/about/`, `/about-us/team/`, `/team_member/*`, `/realtors/`, `/reviews/`, `/get-started/`, `/client-help/`, plus `tools/seo/*.mjs`, `dist/sitemap.xml` and `dist/llms.txt`. Skipped: `homepage-options/`, `city-creek-examples/`, `rocket-examples/`, `realtors/events/`, `realtors/training/`, `portal/`, `booking-preview/`.

This builds on `docs/research/content-gap-survey.md`. The survey's guides exist and are well built: answer-first ledes, a byline, Article and FAQPage schema, dated sources. What's missing is the rest of the site pointing at them, and the pillar and city pages doing their own jobs for Utah searches. Most findings below are about that.

"Blocker" here means: fix before `noindex` comes off. Nothing is live today.

## Totals

| Severity | Count |
|---|---|
| Blocker | 2 |
| Major | 14 |
| Minor | 10 |
| Polish | 3 |
| **Total** | **29** |

## Target queries by page (Utah first)

| Page | Primary query | Long-tail it should win | Answers it now? |
|---|---|---|---|
| `/` | summit home loans; mortgage broker kaysville utah | independent mortgage broker davis county; second opinion on mortgage quote utah | Partly. No visible sentence says what Summit is or where it works (S6). |
| `/loan-options/` | utah mortgage loan options | fha vs conventional utah | Yes, but no Utah signal and no guide links (S3). |
| `/mortgage-loans/fha-loans/` | fha loan utah | fha loan limit davis county 2027; fha vs utah housing firsthome | No. No Utah mention, no limit, no guide links (S3). |
| `/mortgage-loans/conventional-loans/` | conventional loan utah | conventional loan less than 20% down utah; remove pmi | Generic (S3). |
| `/va-home-loans/` | va loan utah | va loan hill air force base; utah veteran homebuyer grant | No Hill AFB, no grant, no guide link (S3). |
| `/mortgage-loans/usda-loans/` | usda loan utah | usda eligible areas northern utah | Generic; competes with the USDA guide (S11). |
| `/mortgage-loans/jumbo-loans/` | jumbo loan utah | jumbo loan limit utah 2027 | Doesn't give the number (S3). |
| `/mortgage-loans/high-balance-loans/` | high balance loan | high balance loan limit utah | Misleading for northern Utah (S22). |
| `/refinance/` | refinance utah | when does refinancing pay off; remove fha mip refinance | Generic (S3). |
| `/reverse-mortgage/` | reverse mortgage utah | hecm limit 2027 | Yes; add Utah signal (S3). |
| `/first-time-buyers/` | first time home buyer utah | how much cash to buy first home utah | Answers the cash question only; no Utah, no programs link (S12). |
| `/buy-before-you-sell/` | buy before you sell calculator | sell first or buy first utah | Yes; title overlaps the guide (S11). |
| `/home-buying-guide/` | how to buy a house in utah | utah repc deadlines lender | No Utah content or guide links (S15). |
| `/mortgage-rates/` | utah mortgage rates; mortgage quote kaysville | compare rate points apr | Can't, while pricing is sample-only (S8). |
| `/compare-loan-estimates/` | compare loan estimates | loan estimate comparison worksheet | Yes; title targets the wrong phrase (S11). |
| `/quote-review/` | mortgage quote second opinion | review my loan estimate utah | Yes; thin description (S20). |
| `/learn/` | utah mortgage guides | utah first time homebuyer guide | Yes, but nothing links to it (S1). |
| `/learn/*` (28) | see survey section 5 | see survey section 5 | Yes. Fix boilerplate FAQ endings (S4). |
| `/utah/` | northern utah home buying guides | down payment assistance by city utah | No. Copy is about utilities (S14). |
| `/utah/<county>/` | davis county down payment assistance | davis county loan limits 2027 | Content yes; title, description and FAQ no (S14). |
| `/utah/<city>/` | buying a home in kaysville utah | kaysville down payment assistance; layton va loan hill afb | Content yes; lede is trivia, 84% shared text (S5, S7). |
| `/about/` | summit home loans contact; address; phone | summit home loans kaysville office hours | NAP yes; no hours, title doesn't say contact (S19). |
| `/about-us/team/`, `/team_member/*` | [advisor name] mortgage | [advisor name] nmls | Thin; author entity inconsistent (S10). |
| `/realtors/` | mortgage lender for realtors davis county | utah repc financing deadline lender | Missing the guides agents send most (S13). |
| `/reviews/` | summit home loans reviews | summit home loans google reviews | No. 46 words; description promises reviews that aren't there (S9). |

## Findings

### Blockers

**S1. Blocker. The 28 guides and the `/learn/` hub are orphaned from the main site.**
- Where: header nav, footer, homepage, `/buy/`, `/buyer-resources/`, `/home-buying-guide/`, `/tools/`, `/loan-options/`, every loan page, every city and county page.
- Current: `/learn/` is linked only from the 28 guides themselves and `/sitemap/`. The homepage links two guides; no pillar page or city page links any. 11 guides (credit score, loan limits, closing costs, FHA condos, first-time definition, ADU income, self-employed, and the Idaho, California, Florida and Texas homestead guides) have no inbound link from any page except `/learn/` and `/sitemap/`. The survey's section 7 "Read more" plan was not carried out.
- New:
  - Footer "Explore" column, after "Tools": add `<a href="/learn/">Guides</a>`.
  - Homepage, end of the "Expert Results" intro paragraph, add: "Rather read? [Our Utah homebuying guides](/learn/) answer the questions we hear most, with sources."
  - `/buyer-resources/`, "Guides and common questions": add a card. Heading "Utah homebuying guides". Text "Programs, loan limits, closing costs, appraisals and the new purchase contract, with sources and dates." Link "Read the guides" → `/learn/`.
  - `/tools/` and `/loan-options/` "Not sure which loan fits?": add "Read our [Utah homebuying guides](/learn/)."
  - Loan, city and Realtor links: see S3, S7 and S13.
- Why: the guides are the site's strongest answer-first content and the only pages with Article schema and a named author. With no internal links, search engines and AI crawlers rank and cite them poorly, and the pillars get none of their authority.

**S2. Blocker. `sitemap.xml` leaves out every `/learn/` route.**
- Where: `dist/sitemap.xml`, `scripts/build-production-sitemap.py`.
- Current: 91 URLs, none under `/learn/`. The route manifest marks all 29 learn routes `in_proposed_production_sitemap=yes`. The build script's `ROUTES` has no `/learn/` and its glob only covers `utah` and `mortgage-loans`.
- New: add `'learn'` to the glob tuple (`for key in ('utah','mortgage-loans','learn')`) and rebuild. Add `/team_member/alan-blood/` too (see S10). Owner: `summit-content-indexing`, which should confirm.
- Why: with no nav links (S1) and no sitemap entry, the guides have almost no discovery path at launch.

### Major

**S3. Major. Loan pages carry no Utah signal, no definition and no links to their guides.**
- Where: `/mortgage-loans/fha-loans/`, `/conventional-loans/`, `/usda-loans/`, `/jumbo-loans/`, `/va-home-loans/`, `/refinance/`, `/reverse-mortgage/`.
- Current: visible copy never says Utah, northern Utah or a county (only the meta descriptions do). There's no "An FHA loan is…" sentence for AI answers to quote. Each page has two FAQs and no guide links. VA never mentions Hill Air Force Base.
- New (titles keep ≤ 60 characters; H1 changes need the page-copy entry under `docs/handoff/page-copy/mortgage-loans/` and `va-home-loans.md` kept in step):

| Page | Title | H1 |
|---|---|---|
| FHA | FHA loans in Utah \| Summit Home Loans | FHA home loans in Utah |
| Conventional | Conventional loans in Utah \| Summit Home Loans | Conventional home loans in Utah |
| VA | VA home loans in Utah \| Summit Home Loans | VA home loans in Utah |
| USDA | USDA loans in Utah \| Summit Home Loans | USDA guaranteed home loans in Utah |
| Jumbo | Jumbo loans in Utah \| Summit Home Loans | Jumbo home loans in Utah |
| Refinance | Refinance your Utah mortgage \| Summit Home Loans | Refinance your mortgage (keep) |

  Lede changes (definition first, then the existing advice):
  - FHA. Current: "FHA is worth comparing if a bigger down payment is holding you back or your credit makes a conventional loan harder to qualify for. FHA allows a smaller down payment than many buyers expect, and HUD sets the minimum based on your credit score." New: "An FHA loan is a mortgage insured by the Federal Housing Administration and made by a private lender, for a home you'll live in. It's worth comparing if a bigger down payment is holding you back or your credit makes a conventional loan harder to qualify for. HUD sets the minimum down payment based on your credit score."
  - FHA, "Check the county limit". Add: "For 2027 the one-unit FHA limit is $745,200 in Davis, Weber and Morgan counties and $556,010 in Box Elder and Cache. See [2027 loan limits in northern Utah](/learn/utah-loan-limits-2027/)." (Figures are from that guide's FHFA/HUD sources.)
  - VA. After the current lede add: "Buying near Hill Air Force Base? Our [guide for Hill AFB buyers](/learn/va-loans-hill-air-force-base/) covers the funding fee, seller credits and Utah's veteran first-home grant."
  - USDA. After the current lede add: "In northern Utah that usually means towns in Morgan, Box Elder and Cache counties and Ogden Valley; Davis County cities are generally outside the eligible area. See [where USDA works in northern Utah](/learn/usda-loans-northern-utah/)." (Same wording as that guide's lede.)
  - Jumbo. After the first sentence add: "In Davis, Weber, Morgan, Box Elder and Cache counties, a one-unit loan above $855,400 is jumbo in 2027."
  - Reverse. In "Who this loan may fit", link "the 2027 HECM limit" to `/learn/utah-loan-limits-2027/`.
  - New block on each page, before "How Summit can help". H2 "Read more for Utah buyers", then a short list:
    - FHA: [Utah Housing FirstHome or a regular FHA loan?](/learn/utah-housing-firsthome-vs-fha/) · [Can you use FHA on a Utah condo?](/learn/fha-condo-approval-utah/) · [When FHA mortgage insurance ends](/learn/how-to-remove-pmi-or-fha-mip/) · [Credit score to buy a house in Utah](/learn/credit-score-to-buy-a-house-utah/)
    - Conventional: [How to remove PMI](/learn/how-to-remove-pmi-or-fha-mip/) · [Gift money for a down payment](/learn/gift-funds-for-down-payment/) · [Basement apartment rent to qualify](/learn/basement-apartment-income-to-qualify/) · [Self-employed income](/learn/self-employed-mortgage-utah/) · [Seller credit limits](/learn/seller-concessions-limits/)
    - VA: [VA loans near Hill Air Force Base](/learn/va-loans-hill-air-force-base/) · [Seller credit limits](/learn/seller-concessions-limits/) · [Who counts as a first-time buyer](/learn/first-time-homebuyer-definition/)
    - USDA: [USDA in northern Utah](/learn/usda-loans-northern-utah/) · [Buying a home with a well](/learn/buying-a-home-with-a-well-in-utah/)
    - Jumbo and high-balance: [2027 loan limits in northern Utah](/learn/utah-loan-limits-2027/)
    - Refinance: [How to remove PMI or FHA mortgage insurance](/learn/how-to-remove-pmi-or-fha-mip/) · [Texas cash-out refinance rules](/learn/texas-cash-out-refinance-rules/)
- Why: these pages should win "FHA loan Utah"-type searches and hand off to the deeper guides. Today a Utah reader, or an AI answer engine, finds nothing local on them. Don't quote down payment percentages here: those are Regulation Z trigger terms (policy notes E2).

**S4. Major. 104 guide FAQ answers end with the same three rotating disclaimers, including answers to plain facts.**
- Where: all 26 bylined `/learn/` guides, the visible FAQ and the FAQPage schema built from it, and the copies in `docs/chat/knowledge/guide-*.md`.
- Current (example, `/learn/utah-primary-residential-exemption/`): "When is Davis County property tax due? November 30, according to the Davis County Treasurer, moved to the next business day if it falls on a weekend. The final answer depends on your full scenario and the lender's review of it." Each of these sentences appears 26 times: "How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself." / "The final answer depends on your full scenario and the lender's review of it." / "It depends on your full scenario, so have us check the details before you count on it."
- New: drop the sentence wherever the answer is a date, a definition, a fee or a rule (for example, due dates, the 12-day Texas wait, the 3-day rescission, who can give a gift). Where the answer really turns on the borrower's file (qualifying, combining programs), keep one plain line written for that answer, e.g. "We'd need to see your income and the program's rules to say for sure." Every guide already ends with "General information, not tax, legal or loan advice, and not an offer to lend. Programs, limits and guidelines change; approval isn't guaranteed.", which covers the rest.
- Why: AI answers quote FAQ text as-is, and a tax due date that "depends on the lender's review" reads as unreliable. Repeating one sentence 104 times also looks templated to quality systems. Route to `summit-legal-checker` before removing, since these were probably added as approval qualifiers.

**S5. Major. City pages are 66 to 84% identical text, and each opens with town trivia instead of the answer.**
- Where: all 44 `/utah/<city>/` pages; generator `tools/seo/city-help.mjs` and the city guide generator.
- Current: Kaysville shares 84% of its sentences with Layton (same county) and 66% with Hyrum (another county). The repeated part is the statewide programs list, the VA/USDA text, the limits and the FAQ. Lede: "Kaysville incorporated in 1868. Its city parks include Wilderness Park, where foothill trails and picnic areas are a short trip from town."
- New:
  - Answer-first lede built from the city's own data, ahead of the history line. Template: "Buying in {City}? As of {checked date}, {open local programs, or "no city or county down payment program is open here"}{; paused programs}. Utah Housing's statewide down payment loan is open, {USDA sentence by status}, and the 2027 one-unit FHA limit in {County} is {FHA 2027}." Kaysville output: "Buying in Kaysville? As of December 7, 2026, no city or county down payment program is open here, and the Davis County Homeownership Program is paused until July 1, 2027. Utah Housing's statewide down payment loan is open, USDA loans usually don't apply inside Kaysville, and the 2027 one-unit FHA limit in Davis County is $745,200."
  - On city pages keep the local programs, USDA status, limits and FAQ. Replace the full statewide list (6 programs) with one paragraph: "Statewide help, including Utah Housing's down payment loan and the $20,000 new-construction program, is the same in every Utah city. See [Utah first-time homebuyer programs](/learn/utah-first-time-home-buyer-programs/) or the [{County} guide](/utah/{county}/) for the full list with sources." Keep the full list on the five county pages.
- Why: 44 near-identical pages compete with each other and with the county pages for the same county queries, and search engines may fold them together or treat them as doorway pages. A lede that answers "can I get help buying in {city}" is what an AI answer will quote.

**S6. Major. The homepage never says in plain words what Summit is, and its description uses a phrase the voice brief rejects.**
- Where: `/`, the meta description and the "Meet the Summit team" section, which has no intro paragraph.
- Current: H1 "Hometown service. Wholesale pricing." (keep, approved). Description: "Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental."
- New:
  - Description (150 characters): "Summit Home Loans is an independent mortgage broker in Kaysville, Utah. Compare loans, get a second opinion on a quote and plan your cash to close."
  - Intro under the H2 "Meet the Summit team": "Summit Home Loans is an independent mortgage broker at 375 N Main St in Kaysville. We compare loans from wholesale lenders for buyers and homeowners in Davis, Weber, Morgan, Box Elder and Cache counties, and we're licensed in Utah, Idaho, California, Texas and Florida."
- Why: entity clarity. AI answers and knowledge panels need one quotable sentence tying the name, the business type, the town and the area served. The brief lists "talk through the numbers with someone in Kaysville" as a phrase to avoid. Facts come from the footer, `llms.txt` and the policy notes (five licensed states).

**S7. Major. City pages link to no guide, and Hill AFB towns never mention Hill AFB.**
- Where: `/utah/<city>/` via `tools/seo/city-help.mjs` (`helpSection`, "Comparing options?" line).
- Current: "Comparing options? See FHA loans, conventional loans and the first-time buyer cash estimate." Only `/utah/roy/` mentions Hill Air Force Base; Layton and Clearfield don't.
- New: build the line from the page's data. "Comparing options? See FHA loans, conventional loans and [Utah first-time homebuyer programs](/learn/utah-first-time-home-buyer-programs/)." Then add, when they apply:
  - USDA status eligible or partial: "Read [where USDA works in northern Utah](/learn/usda-loans-northern-utah/)."
  - Layton, Clearfield, Roy, Syracuse, Sunset, Clinton, South Weber, Riverdale and Kaysville (the survey's VA cluster plus Hill-adjacent towns): "Buying near Hill Air Force Base? Read [VA loans near Hill AFB](/learn/va-loans-hill-air-force-base/)."
  - Morgan, Box Elder, Cache and Ogden Valley pages: "On a rural lot? Read [buying a home with a well](/learn/buying-a-home-with-a-well-in-utah/)."
  - Every page, in the limits block: "See all [2027 loan limits in northern Utah](/learn/utah-loan-limits-2027/)."
- Why: this is survey section 7, still undone. City pages are the most numerous local entry points and the natural path into the guides.

**S8. Major. "Customize your live rate quote" on a page that only shows sample pricing.**
- Where: `/mortgage-rates/` (H1) and the homepage (H2 of `#rate-quote`); `/mortgage-rates/` title and description.
- Current: H1 "Customize your live rate quote" next to "Sample pricing only… The rates and APRs are hypothetical, not available Summit pricing." Title "Mortgage Rates & Quotes | Summit Home Loans". Description "Put the details for a personalized Summit Home Loans mortgage quote in one place."
- New, while pricing stays sample-only (launch decision D2):
  - H1 and homepage H2: "Compare up to three loan options"
  - Title: "Compare mortgage options side by side | Summit Home Loans"
  - Description: "Try a side-by-side comparison of up to three loan options with sample pricing, then call Summit at 801-855-8535 for an actual quote."
  - If live pricing is approved later, go back to a rate title only once the feed is verified.
- Why: a page titled "Mortgage Rates" that shows no real rates fails the searcher's intent and invites quick exits, and "live" contradicts the page's own disclaimer (AGENTS.md rule 3). Route to `summit-legal-checker`: an advertised rate must say it could change (Fla. Stat. 494.00165).

**S9. Major. `/reviews/` is a 46-word page whose description promises full reviews.**
- Where: `/reviews/`.
- Current: description "Read what clients wrote in full, including what they were buying or refinancing and how their loan went." The page has one sentence and a link to Google.
- New, until the verified feed is live: description "Summit Home Loans' client reviews are on Google. See how to read them and how we ask every closed client for a review." Add body copy from the homepage's approved text: "Our clients leave their reviews on Google, in their own words. We don't rewrite, trim or pick out quotes." Then one line on how Summit asks for reviews (growth doc, item E12: same ask to every closed client, no incentive, no gating). Alternative: keep `/reviews/` out of the sitemap until the feed is connected. Don't add AggregateRating schema until the count and rating come from the verified feed.
- Why: "Summit Home Loans reviews" is a high-intent brand query, and a page that says less than its own snippet is a thin-content signal. Route the review-practice line to `summit-legal-checker` (FTC 16 CFR 465).

**S10. Major. The author entity behind all 26 guides is thin, left out of the sitemap and titled three different ways.**
- Where: `/team_member/alan-blood/`, the guide bylines, the homepage team cards, `/team_member/dillan-lewis/`.
- Current: Alan is "Summit partner · 30 years in mortgage lending" (homepage), "Managing Partner · Mortgage Advisor, Reverse Mortgage Advisor" (profile) and "Mortgage Advisor" (every byline). Dillan is "Summit founder and principal broker" (homepage) and "President · Principal Lending Manager" (profile). Team pages are marked "no" for the sitemap. Alan's profile has 220 words and doesn't list the guides he wrote.
- New:
  - Byline: "By Alan Blood, Managing Partner, NMLS #103895, Summit Home Loans (NMLS #1790749)."
  - Homepage card: "Managing partner · 30 years in mortgage lending".
  - Dillan's homepage card: "President and principal lending manager" (the Utah license role; "principal broker" is a real estate term). `summit-content-accuracy` should confirm "founder".
  - Alan's profile: add an H2 "Guides by Alan" listing the 26 guides by title, grouped as on `/learn/`.
  - Put `/team_member/alan-blood/` in the sitemap (S2).
- Why: Article schema points to this page as the author. A consistent name, role and NMLS, plus a list of the author's work, is the expertise signal search engines and AI tools use to trust YMYL guides.

**S11. Major. Pages compete for the same queries.**
- Where and new titles:
  - `/buy-before-you-sell/` ("Buy before you sell") vs `/learn/buying-before-you-sell/` ("Buy before you sell: costs to plan for"). Tool: "Sell first or buy first? Compare the costs \| Summit Home Loans". Guide: "Carrying two homes when you buy before you sell \| Summit".
  - `/mortgage-loans/usda-loans/` vs `/learn/usda-loans-northern-utah/`. Pillar: "USDA loans in Utah" (S3). Guide: "USDA eligible areas in northern Utah \| Summit Home Loans" (the survey's keyword).
  - `/compare-loan-estimates/` (title "Compare your mortgage quote") vs `/quote-review/` vs the homepage second-opinion block. Compare page title "Compare two Loan Estimates side by side \| Summit Home Loans", H1 "Compare two Loan Estimates". Quote review title "Get a second opinion on your mortgage quote \| Summit" (S20).
  - "Will shopping lenders hurt my credit?" is answered on `/home-buying-guide/` (FAQ), `/learn/mortgage-preapproval-and-rate-shopping/` and `/learn/credit-score-to-buy-a-house-utah/`. Keep the full answer in the preapproval guide. Shorten the other two to two sentences ending "[How rate shopping affects your credit](/learn/mortgage-preapproval-and-rate-shopping/)".
- Why: when two pages share a head term, neither ranks well. Each page should target the intent it actually serves.

**S12. Major. `/first-time-buyers/` doesn't mention Utah or the Utah programs.**
- Where: `/first-time-buyers/` title, description and the "Do I need 20% down?" section.
- Current: title "First-time homebuyers | Summit Home Loans". Description "Estimate how much cash you might need to buy your first home, and plan your monthly budget before making an offer."
- New:
  - Title: "First-time homebuyers in Utah \| Summit Home Loans"
  - Description: "Estimate the cash you'd need for your first Utah home, then see which Utah Housing and state programs could lower it before you make an offer."
  - New section after "Do I need 20% down?". H2 "Is there help for first-time buyers in Utah?" Text: "Yes. Utah Housing pairs its first mortgages with a down payment loan, the state adds up to $20,000 on a newly built home of $450,000 or less, and some cities run their own programs. Read [Utah first-time homebuyer programs](/learn/utah-first-time-home-buyer-programs/), check [who counts as a first-time buyer](/learn/first-time-homebuyer-definition/), and compare [FirstHome with a regular FHA loan](/learn/utah-housing-firsthome-vs-fha/)."
  - Keep the H1 (approved journey copy).
- Why: "first time home buyer Utah" is the cluster the survey ranks first. This pillar should own it and send readers to the program guides. Facts are from the programs guide.

**S13. Major. The Realtor page leaves out the guides agents send most.**
- Where: `/realtors/`, "Send the page that answers their question".
- Current: four tool cards (cash, buy before sell, payment, two quotes).
- New, four more cards:
  - "What do the new REPC deadlines mean for financing?" → `/learn/utah-repc-appraisal-and-financing-deadlines/`. "Explain the 2027 appraisal and financing deadlines from the lender's side."
  - "What if the appraisal comes in low?" → `/learn/what-if-the-appraisal-comes-in-low/`. "Walk a buyer through renegotiating, covering the gap or cancelling."
  - "How much can the seller pay?" → `/learn/seller-concessions-limits/`. "Check a seller credit against the loan's limit before you write it."
  - "Does this new build qualify for the $20,000?" → `/learn/utah-20000-new-construction-assistance/`. "Check the price cap and residency rule before a buyer signs."
- Why: agents searching "Utah REPC financing deadline lender" are a core audience, and these guides are written for exactly those questions.

**S14. Major. The `/utah/` hub and county pages are described as utility directories, not homebuying guides.**
- Where: `/utah/` and the five county pages.
- Current: `/utah/` H1 "Northern Utah city guides", lede "Get to know the city you're considering. Find local utility contacts, links to schools, and what to verify at a specific address before you buy." 101 words. County descriptions end "Find the city you're considering for local utility contacts, schools, and places to visit." County pages have no FAQ.
- New:
  - `/utah/` title "Northern Utah homebuying guides by city \| Summit Home Loans". Description: "Down payment help, 2027 loan limits, USDA status, property taxes and utilities for 44 cities in Davis, Weber, Morgan, Box Elder and Cache counties." Lede: "Pick a city to see which down payment programs cover it, whether USDA applies, the 2027 loan limits, a property tax example and who to call for utilities. Summit Home Loans is based in Kaysville and works across all five counties."
  - County title, e.g. "Davis County, Utah: down payment help and loan limits \| Summit" (59). Description: "Davis County down payment programs and their status, 2027 conforming and FHA limits, property taxes and a guide to each of its 15 cities." Do the same for each county, with its own city count.
  - County FAQ: call the existing `faq()` in `city-help.mjs` for county pages too, with the county as the place.
- Why: the pages are mostly down payment and loan-limit content, but every title and description says utilities, so they don't match the queries they could win.

**S15. Major. `/home-buying-guide/` ("How to buy a home") has nothing Utah-specific.**
- Where: `/home-buying-guide/`, "How we'll get you to closing".
- Current: generic steps. No mention of the Utah REPC, closing costs, appraisal, radon or the property tax exemption. No guide links.
- New:
  - Title "How to buy a home in Utah \| Summit Home Loans".
  - Under "Get clear to close" add: "In Utah, your purchase contract sets separate deadlines for due diligence, the appraisal and financing. Read [how the REPC deadlines work](/learn/utah-repc-appraisal-and-financing-deadlines/), [what to do if the appraisal comes in low](/learn/what-if-the-appraisal-comes-in-low/) and [whether to test for radon](/learn/radon-testing-when-buying-a-home-in-utah/)."
  - Under "Set your budget" add: "See [what Utah closing costs include](/learn/utah-closing-costs/)."
  - Under "Move in!" add: "Apply for Utah's [primary residential exemption](/learn/utah-primary-residential-exemption/) so your taxes, and your payment, don't jump after the first year."
- Why: "how to buy a house in Utah" is a head query. This page should be the hub for the process cluster.

**S16. Major. The homepage FAQ repeats four of five questions from `/home-buying-guide/`.**
- Where: `/` "Common mortgage questions" (FAQPage schema).
- Current: "When should I get preapproved?", "Do I need 20% down?", "What's the difference between closing costs and cash to close?" and "Can Summit look at a quote I already have?" appear word for word on both pages and in both FAQPage graphs.
- New: keep "Where do I make my mortgage payment?" (required by the brief) and "Can Summit look at a quote I already have?". Replace the other three with entity questions only the homepage should answer:
  - "Is Summit a lender or a broker?" "Summit Home Loans is an independent mortgage broker. We compare loans from wholesale lenders, help you choose one, and handle the file through closing. The lender you choose funds the loan."
  - "Where does Summit work?" "Our office is at 375 N Main St, Suite 201, in Kaysville. We help buyers and homeowners across Davis, Weber, Morgan, Box Elder and Cache counties, and we're licensed in Utah, Idaho, California, Texas and Florida."
  - "Do you offer Utah Housing loans?" "Yes. Summit offers Utah Housing first mortgages and their down payment loan. See [Utah first-time homebuyer programs](/learn/utah-first-time-home-buyer-programs/)."
  - Link "See all buyer questions" to `/home-buying-guide/#faqs`.
- Why: duplicate FAQ blocks split relevance between two pages, and the homepage is the right place to answer "who is Summit". The broker description should be checked by `summit-content-accuracy`. The Utah Housing claim is already on the city pages.

### Minor

**S17. Minor. City FAQ asks about 2026 limits in December 2026.**
- Where: `tools/seo/city-help.mjs` line 79, all 44 city pages.
- Current: "What are the 2026 loan limits in Davis County?"
- New: question "What are the 2027 loan limits in {County}?" Answer: "For a one-unit home, the 2027 conforming loan limit is {conf 2027} and the FHA limit is {FHA 2027}, up from {conf 2026} and {FHA 2026} in 2026."
- Why: searchers type the coming year from late November on. Same data, reordered.

**S18. Minor. Title suffixes are inconsistent.**
- Where: 9 guides use "| Summit" (ADU income, California, PMI, seller concessions, exemption, REPC, low appraisal and two others); `/utah/marriott-slaterville/` and `/utah/washington-terrace/` use "Buying a Home in …, UT | Summit".
- New: "Buying a home in Marriott-Slaterville \| Summit Home Loans" and "Buying a home in Washington Terrace \| Summit Home Loans". For guides where the full suffix pushes the title past 60 characters, shorten the topic, not the brand. Example: "Basement apartment rent to qualify \| Summit Home Loans".
- Why: a consistent brand string helps the entity. The two city titles also break the city pattern.

**S19. Minor. `/about/` is the de facto contact page but isn't titled that way, and no page shows office hours.**
- Where: `/about/` (footer link text is "About and contact").
- Current: title "Meet Summit Home Loans | Summit Home Loans" (brand twice). No opening hours anywhere, and none in schema.
- New: title "About and contact \| Summit Home Loans, Kaysville". Description: "Summit Home Loans is an independent mortgage broker at 375 N Main St, Suite 201, Kaysville, Utah. Call 801-855-8535 or find the advisor who referred you." Add hours under "Visit our Kaysville office" once Alan supplies them ([office hours]), and add `openingHoursSpecification` to the business node in `tools/seo/site-seo.mjs` from the same source.
- Why: "Summit Home Loans phone / address / hours" are common brand queries. Hours must match the Google Business Profile. NAP is otherwise consistent: every live page uses "375 N Main St, Suite 201" and 801-855-8535.

**S20. Minor. Short or vague descriptions on intent pages.**
- `/quote-review/`. Current: "Ask Summit Home Loans to review a mortgage quote or Loan Estimate with you." New: "Have a quote or Loan Estimate from another lender? Summit will check the rate, APR, points and fees and show you our numbers on the same loan."
- `/get-started/`. Current: "Start a mortgage application, ask a question, or arrange to meet a Summit Home Loans advisor." New: "Call 801-855-8535 for a secure application link, ask a mortgage question, or set up a call or a visit at our Kaysville office."
- `/tools/`. Current: "See the numbers for yourself before you decide what to do. No form to fill out to use a calculator." New: "Free mortgage calculators: monthly budget, cash to close, buy before you sell, rental cash flow and two-quote comparison. No form to fill out."
- `/learn/`. Title "Utah mortgage and homebuying guides \| Summit Home Loans". H1 "Utah mortgage and homebuying guides".
- Why: descriptions become the snippet. These say what the page lets you do.

**S21. Minor. Advisor page descriptions are formulaic.**
- Where: 22 `/team_member/*` descriptions, e.g. "Contact Alan Blood, Managing Partner · Mortgage Advisor, Reverse Mortgage Advisor at Summit Home Loans in Kaysville, Utah."
- New pattern: "{Name}, {role} at Summit Home Loans in Kaysville, Utah (NMLS #{n}). Ask a question or call the office at 801-855-8535." Include the NMLS only where the profile shows one.
- Why: people search advisors by name plus NMLS. A middle dot in a description reads as a data dump.

**S22. Minor. The high-balance page and its links don't say that no northern Utah county has a high-balance limit.**
- Where: `/mortgage-loans/high-balance-loans/`; the CTA "See high-balance loans" on `/learn/utah-loan-limits-2027/`.
- Current: "Do all Utah counties have a high-balance option? No. The higher limit is available only where FHFA sets a county and unit limit above the baseline."
- New answer: "No. In Davis, Weber, Morgan, Box Elder and Cache counties the 2027 one-unit limit is the $855,400 baseline, so a larger loan there is usually jumbo. Higher limits apply only in counties FHFA lists as high-cost; check the address." In the loan-limits guide, replace "See high-balance loans" with "See jumbo loans" (`/mortgage-loans/jumbo-loans/`).
- Why: a northern Utah reader shouldn't be pointed at a product that doesn't apply where they're buying. `summit-content-accuracy` should confirm which Utah counties, if any, are high-cost for 2027.

**S23. Minor. The schema and `llms.txt` describe a Utah-only business, while the guides say Summit is licensed in five states.**
- Where: `tools/seo/site-seo.mjs` `business.areaServed`; `tools/seo/llms.mjs` intro.
- Current: `areaServed` lists five Utah counties only. `llms.txt` says "It helps Utah homebuyers and homeowners…"
- New: keep the five counties and add `{ '@type': 'State', name: 'Utah' }`, plus Idaho, California, Texas and Florida. `llms.txt`: "It helps homebuyers and homeowners in northern Utah's Davis, Weber, Morgan, Box Elder and Cache counties, and is licensed in Utah, Idaho, California, Texas and Florida, to compare …"
- Why: the Idaho, California, Texas and Florida guides need the business entity to agree that Summit serves those states.

**S24. Minor. Alan's Person schema links social accounts named for The Mortgage Expert.**
- Where: `/team_member/alan-blood/` (`sameAs` from `ul.advisor-social`): Instagram `alanblood.themortgageexpert`, YouTube `@AlanBloodTheMortgageExpert`, TikTok `alanblood.mortgageexpert`.
- New: decision for Alan. Rename the handles, or leave them out of `sameAs` and keep them as plain visible links.
- Why: `sameAs` tells search engines and AI models that these profiles are the same person, which ties the author of Summit's guides to the CFG brand AGENTS.md keeps Summit separate from.

**S25. Minor. Weber County's description runs 159 characters and gets cut off.** Fixed by the S14 rewrite.

**S26. Minor. `/realtors/sign-in/` is in `sitemap.xml`.** A sign-in page has no search value. Owner: `summit-content-indexing`. Remove it when the S2 rebuild runs.

### Polish

**S27. Polish. "Northern Utah" and "northern Utah" both appear.** The homepage H2 "Get to know Northern Utah" and `/utah/` title use the capital; the guides use lowercase. Pick lowercase ("northern Utah"); it's a region, not a proper name. The voice editor decides.

**S28. Polish. Loan page H2s are template labels.** "Who this loan may fit" and "What to compare" repeat on 11 pages. Question headings get quoted more often. FHA example: "Who is an FHA loan for?" and "What should you compare on an FHA loan?" Use the same pattern on each page.

**S29. Polish. The `/learn/` index has no schema beyond WebPage.** Optional: an `ItemList` of the 28 guide URLs in `site-seo.mjs`, built only from the links visible on the page.

## Checked and fine

- Guides: answer-first ledes of 40 to 60 words, question H2s, byline with NMLS, dated sources, visible FAQ matching FAQPage schema, Article built only from visible facts.
- NAP consistent on every live route. The "375 N Main St #201" variant appears only in the skipped experiment folders.
- Every reviewed page has one H1, a unique title and a description. No titles over 60 characters.
- FAQPage schema is generated only from visible `<details>` FAQs. No hidden or stuffed questions.
- Descriptive anchor text throughout. No "click here" or "read more" links.
- `llms.txt` lists the guides and carries the sample-pricing note.

## Route to other reviewers

- `summit-legal-checker`: S4 (removing qualifiers), S8 ("live" and rate wording), S9 (review-practice line). Also outside SEO: the guides quote program down payment minimums ("3.5% down with a 580 score", "3% down"), and the policy notes (E2) treat down payment percentages as Reg Z trigger terms. Confirm that educational program descriptions are exempt.
- `summit-content-accuracy`: S10 (titles, "founder"), S16 (broker description), S22 (Utah high-cost counties).
- `summit-content-indexing`: S2, S26.
- `summit-content-voice`: S6 and S12 replace phrasing close to "talk through"; S27.

## Not verified

- Live rank order and search volume for the target queries: no rank tracker was used. Check in Search Console after launch.
- Whether any Utah county has a 2027 high-balance limit (S22): check FHFA's 2027 county table.
- Summit's office hours (S19): ask Alan, then match the Google Business Profile.
- Dillan Lewis as "founder" (S10): taken from the homepage card, not confirmed.
- How Google and AI engines will treat the 44 near-duplicate city pages (S5): the 84% and 66% figures are sentence overlap measured here, not a search-engine score.

## Verdict (stage 1, SEO and GEO)

**RETURN.** The guides are ready. The site around them isn't: fix the two blockers (links into `/learn/`, guides in the sitemap) and the 14 majors before `noindex` comes off. Most of the majors are link and wording changes, and two generator edits (`city-help.mjs` for S5, S7, S14 and S17; the sitemap script for S2) cover all 49 local pages.
