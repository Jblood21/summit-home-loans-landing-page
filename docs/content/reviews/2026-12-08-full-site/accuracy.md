# Stage 1: accuracy and completeness (summit-content-accuracy)

Full-site review of `dist/` as it stands on December 8, 2026 (v43 preview). Report only; no site files were edited.

**Scope read:** homepage, `/mortgage-rates/`, `/rate-assumptions/`, `/quote-review/`, `/compare-loan-estimates/`, `/loan-options/` and every `/mortgage-loans/*` page, `/va-home-loans/`, `/refinance/`, `/reverse-mortgage/` (HECM estimator copy), `/first-time-buyers/`, `/buy-before-you-sell/`, `/buy/`, `/buyer-prep/`, `/buyer-resources/`, `/home-buying-guide/`, `/home-plan/`, `/affordability/`, `/tools/`, `/invest/`, `/learn/` and all 29 articles, `/utah/` hub, all 5 county pages, Kaysville, Layton and Ogden read in full, the repeated facts on all 44 city pages compared by script, `/about/`, `/about-us/team/` and all 22 profiles, `/reviews/`, `/client-help/`, `/get-started/`, `/realtors/`, `/realtors/sign-in/`, `/realtors/appraisal-prep/`, `/realtors/qr-sheet/`, `/licensing/`, `/disclosures/`, `/privacy-policy/`, `/terms-and-conditions/`, `/document-retention/`, `/accessibility/`, `llms.txt`, and the 5 PDFs' copy in `tools/downloads/build-downloads.mjs`. Skipped as instructed: `/realtors/events/`, `/realtors/training/`, `portal/`, experiment folders.

**Checks run:** every internal link and `#anchor` in `dist/` resolves (0 broken). 407 external links fetched: 351 return 200; most of the 41 "403"s are bot-blocking on government sites (several re-confirmed by hand); the real breaks are listed below. Footer NAP (Summit Home Loans LLC, 375 N Main St, Suite 201, Kaysville, UT 84037, 801-855-8535, Company NMLS #1790749) is identical on every page and in JSON-LD and the PDFs. Team NMLS numbers match between the directory, each profile, its NMLS Consumer Access link and `docs/handoff/page-copy/team_member/`.

## Counts

| Severity | Count |
|---|---|
| Blocker | 2 |
| Major | 14 |
| Minor | 17 |
| Polish | 3 |

Legal-sensitive findings that also go to `summit-legal-checker`: B1, B2, M1, M2, M3, M13, m15, m17.

---

## Blockers

### B1. `/realtors/sign-in/`, "Agent tools (LoanBaseCamp)" card
- **Current:** "Co-branded pre-approval letters and loan comparison reports your Summit loan officer shares with you." plus a live "Create an account" link to `loanbasecamp.com/login?mode=register` and a live ARIVE agent sign-in link (`1790749.myagentloans.com`).
- **New:** "Pre-approval letters and loan comparison reports your Summit loan officer shares with you. They carry Summit’s name and NMLS number." Hold both outbound sign-in/sign-up links (or mark them "opening soon") until Alan approves the destinations.
- **Why:** Policy notes C1, condition 2 (checked 2026-12-08) makes Summit-only branding a condition of the RESPA Section 8 safe practice: "Summit does not pay for output that carries the agent’s name, photo, logo or contact details (co-branded flyers, pages or share links)." The page advertises exactly that. AGENTS.md hard rule 2 bars live integrations until approved; `policy-notes.md` says ARIVE and LoanBaseCamp are not live, and `/client-help/` still treats the ARIVE borrower link as unverified. Legal checker.

### B2. Alan Blood’s NMLS sponsorship, all 27 Learn bylines, homepage and `/team_member/alan-blood/`
- **Current:** "By Alan Blood, Mortgage Advisor, NMLS #103895, Summit Home Loans (NMLS #1790749)."
- **New:** No wording change if the record is right. Before publishing, Alan confirms on NMLS Consumer Access (INDIVIDUAL/103895) that his current sponsoring company is Summit Home Loans LLC and that he is licensed in every state the Learn articles cover (Utah, Idaho, California, Texas, Florida).
- **Why:** A public agent-profile page found on 2026-12-08 shows NMLS 103895 under "CFG Home Loans", Farmington, UT (newest review January 26, 2026). It may simply be stale, but an originator byline under the wrong sponsor on every guide is a licensing problem. Utah Admin. Code R162-2c-301a (policy notes) requires originators to advertise only in the sponsoring entity’s name. Not verified: NMLS Consumer Access requires a human check.

---

## Major

### M1. "Licensed to make mortgage loans" vs "licensed mortgage broker"
- **Pages:** `/learn/idaho-first-time-home-buyer-programs/`, `/learn/texas-cash-out-refinance-rules/`, `/learn/texas-homestead-exemption-and-escrow/`, `/learn/california-first-time-home-buyer-programs/`, `/learn/florida-hometown-heroes-and-homestead/` (license box near the end).
- **Current:** "Summit Home Loans is licensed to make mortgage loans in Idaho." (same for Texas, California, Florida)
- **New:** "Summit Home Loans LLC is licensed as a mortgage broker in Idaho, Company NMLS #1790749. See license details on NMLS Consumer Access." Adjust the license type per state once it is read from NMLS; Texas should match the mortgage company license the `/licensing/` launch-check expects.
- **Why:** `/disclosures/` says "Summit Home Loans LLC is a licensed mortgage broker… The lender you choose makes the final credit decision and funds the loan." `llms.txt` and `/about/` say the same. "Make mortgage loans" claims a lender role. Use the legal name, as the policy pages do. Legal checker.

### M2. Down-payment percentages and other Reg Z trigger terms still in Learn and rate pages
- **Pages and current text:**
  - `/learn/utah-first-time-home-buyer-programs/`: "FHA allows 3.5% down with a credit score of 580 or higher. Fannie Mae’s HomeReady and Freddie Mac’s Home Possible allow 3% down…"
  - `/learn/utah-housing-firsthome-vs-fha/`: answer box "A regular FHA loan allows 3.5% down from a 580 score…", key takeaway "580 for 3.5% down", card "3.5% down with a 580 score, 10% down from 500 to 579."
  - `/learn/credit-score-to-buy-a-house-utah/`: answer box "FHA allows 3.5% down with a 580 score and 10% down from 500 to 579", FAQ "with an FHA loan and 3.5% down".
  - `/learn/idaho-first-time-home-buyer-programs/`: "FHA allows 3.5% down with a 580 score… allow 3% down…"
  - `/learn/fha-condo-approval-utah/`: "With 3% to 5% down, conventional can be a close alternative".
  - `/rate-assumptions/`: "FHA: 3.5% down… Conventional: 3% down… or 5% down".
  - `/mortgage-loans/high-balance-loans/`: "$94,000 down… Putting $70,000 down".
  - `/first-time-buyers/` calculator loads with price 450000 and "Down payment (%)" 5, showing "Illustrative cash needed: $32,000".
  - Rate shown without APR: `/affordability/` and the homepage budget tool ("its 6.5% rate is for illustration").
- **New (pattern):** use the wording already approved for the FHA page in policy-notes E3: "FHA allows a smaller down payment than many buyers expect, and HUD sets the minimum based on your credit score." Credit-score minimums can stay as scores ("580 or higher for FHA’s maximum financing; 500 to 579 needs a larger down payment"). For the calculator, load with blank fields or a price only. Leave the rule descriptions in the PMI, VA funding-fee and seller-concession tables for the legal checker to rule on.
- **Why:** Policy notes E2/E3 removed "3.5% down" and the "5%" example from the loan pages under 12 CFR 1026.24(d) ("Only 5% down" is the commentary’s own trigger example). The same terms survive in 6 Learn articles and the rate pages. The calculator preload is the open "Not verified" item in policy-notes. Legal checker.

### M3. "Live rate quote" on a sample-only tool
- **Pages:** homepage `#rate-quote` and `/mortgage-rates/`.
- **Current:** "Customize your live rate quote" / "You should be able to get a real quote you can use to start looking at homes… we’ll compare up to three options…"
- **New:** "Compare sample loan options" / "Tell us a little about the loan and we’ll lay out up to three options side by side, so you can see how the payment and cash to close change. The rates are samples for now. Call us for a real quote."
- **Why:** The same block says "Sample pricing only… The rates and APRs are hypothetical, not available Summit pricing." AGENTS.md hard rule 3 and `voice-and-decisions.md` ("Do not pass either off as a working…") forbid presenting samples as live. Legal checker (Fla. Stat. 494.00165, misleading ads).

### M4. `/rate-assumptions/` coverage contradicts the quote form
- **Current:** "The first comparison covers 30-year fixed purchase loans on a one-unit, single-family primary home in Davis or Weber County, Utah."
- **New:** either limit the form to that scenario, or say: "The sample works for any scenario you enter, but the rates aren’t tied to it. When live pricing starts, it will cover 30-year fixed purchase loans on one-unit primary homes in Davis and Weber counties first." Also drop "We use the home price, property location, estimated credit score… to look for a match", because the form itself says the score "won’t change the sample rates".
- **Why:** The form offers refinance, 20/15/10-year terms, second homes, investment property, condos, manufactured and 2–4 unit homes, and any ZIP. The voice doc says "the UI must not imply broader program or geography coverage than the pricing engine supports."

### M5. `/learn/utah-20000-new-construction-assistance/`: unsupported repayment claim
- **Current:** "If you keep the home for the full 30-year term, Utah Housing says no repayment is due."
- **New:** delete the sentence, or cite a source that says it. Keep: "When you sell or refinance, you repay the lesser of the amount you received or 50% of your equity."
- **Why:** The cited Utah Housing FAQ (updated 7/16/26, read 2026-12-08) has no such statement. Everything else on the page checks out: $20,000, 0%, no monthly payment, never-occupied new build, $450,000, 12-month residency, 60-day move-in, UHC first mortgage, lesser of the amount or 50% of equity, combines with the UHC second but not the veteran or officer grants, $80 million appropriated.

### M6. `/learn/florida-hometown-heroes-and-homestead/`: funding status likely stale
- **Current:** "Its 2025–26 money was fully committed by February 2026, so confirm current funding." Meta and `llms.txt`: "its 2026 funding status".
- **New:** after Florida Housing confirms: "Florida Housing opened 2026–27 Hometown Heroes funding on July 13, 2026. Money goes first come, first served, so check that funds remain before you count on it." Re-check now and again each July.
- **Why:** The 2025–26 facts are confirmed (Florida Housing release of 02/27/2026: opened Aug 18, 2025, fully committed "in just six months"). Secondary sources report a 2026–27 reopening on July 13, 2026, which the page doesn’t mention. Not verified against Florida Housing directly.

### M7. Team roster may not match the real team
- **Page:** `/about-us/team/` and the homepage team list.
- **Current:** 21 people. Summit’s live site also lists RJ Colosimo, Brian D. Wilkes, Kierra Allen, Ladd Van Brocklin, Scott Charleston (spelled "Charlseon" there), Justin Riley, Mitch Wilkes and Emilie Anderton, plus processors. None of them is in the preview.
- **Update (Alan, 2026-12-08):** RJ Colosimo is no longer with Summit. Do not add him. Dillan is Principal Lending Manager (Utah); Alan holds a Utah lending manager license; both are partners and mortgage advisors. Check the other names with Alan.
- **New:** Alan confirms the current roster and each person’s licensed status, then adds or removes profiles.
- **Why:** A referred buyer looking up their loan officer by name will not find them. Source: summithomeloans.com team page, read 2026-12-08 by search tool. Also a gap: 20 of 22 profiles have no bio (only Alan’s has one).

### M8. Dillan Lewis’s and Alan Blood’s titles differ between pages
- **Current:** homepage "Dillan Lewis, Summit founder and principal broker" and "Alan Blood, Summit partner · 30 years in mortgage lending"; directory and profile "President · Principal Lending Manager" and "Managing Partner · Mortgage Advisor, Reverse Mortgage Advisor".
- **New:** one title per person, everywhere, confirmed by Alan. For example: "Dillan Lewis, Co-founder and President" and "Alan Blood, Managing Partner".
- **Why:** Dillan’s own public profile says "Co-Founder, President, and Principal Broker". Summit’s live team page gives "Principal Lending Manager" to RJ Colosimo, not Dillan. A business directory lists two co-founders (Dillan Lewis and Kyle Koller, 2018), so "founder" alone may be wrong. Principal lending manager is a licensed designation in Utah, and "principal broker" is a real-estate license term, so the title must match the license record.

### M9. `/reverse-mortgage/`: counselor link is broken
- **Current:** "Find a HUD-approved housing counselor" → `https://www.hud.gov/housing-counseling` (HTTP 404, checked twice on 2026-12-08).
- **New:** "Find a HUD-approved HECM counselor" → `https://entp.hud.gov/idapp/html/hecm_agency_look.cfm` (200), or `https://www.hud.gov/counseling` (200).
- **Why:** Counseling is the required first step the page describes. Readers include relatives and advisers who would use this link.

### M10. USDA income-limit link broken on 49 city and county pages
- **Current:** "USDA income limits" → `https://eligibility.sc.egov.usda.gov/eligibility/incomeEligibilityAction.do` (HTTP 400).
- **New:** `https://eligibility.sc.egov.usda.gov/eligibility/incomeEligibilityAction.do?pageAction=state` (200).
- **Why:** This is the source for the $138,600 and $128,950 limits shown on every city page. Fix it once in the city-help generator data (`content/city-financing.json`) and rerun as AGENTS.md rule 5 describes.

### M11. Credit-shopping window: pages disagree
- **Current:** `/learn/credit-score-to-buy-a-house-utah/`, `/learn/mortgage-preapproval-and-rate-shopping/` (and its `llms.txt` line): "The CFPB says mortgage credit checks within 45 days count as one inquiry… Get all of your quotes within 45 days." `/home-buying-guide/`: "The exact window varies by model, so keep hard checks close together."
- **New (both Learn pages):** "The CFPB says several mortgage credit checks in a short shopping window count as one inquiry. Newer scores use 45 days, but some scores lenders still use count only 14 days, so keep your applications within about two weeks."
- **Why:** The CFPB page is quoted correctly, but mortgage lenders mostly pull older Classic FICO versions, which group inquiries over 14 days. A buyer who spreads applications over 45 days on the site’s advice can take several hits. Not re-verified this session: the scoring-model windows are from industry knowledge, so the QC stage should check FICO’s own page.

### M12. "Summit Home Loans offers Utah Housing loans"
- **Pages:** `/learn/utah-first-time-home-buyer-programs/`, `/learn/utah-20000-new-construction-assistance/` (answer box and FAQ), and every city page’s Utah Housing card ("Summit Home Loans offers Utah Housing loans and can check which option fits your scenario").
- **New:** if confirmed: "Summit Home Loans can arrange Utah Housing loans through a participating lender." Otherwise: "Utah Housing loans come through participating lenders; ask us whether we can arrange one for you."
- **Why:** This is a business fact with no source in the repo. Utah Housing lends through approved participating lenders, and Summit is a broker. Alan confirms how Summit originates UHC loans.

### M13. Alan’s profile links to "The Mortgage Expert"–branded channels
- **Page:** `/team_member/alan-blood/`.
- **Current:** Instagram `alanblood.themortgageexpert`, YouTube `@AlanBloodTheMortgageExpert`, TikTok `@alanblood.mortgageexpert`, Facebook `AlanBloodMortgage`.
- **New:** keep only channels that present Alan under Summit Home Loans, or drop the links until they are renamed.
- **Why:** AGENTS.md hard rule 2: "Never point visitors at The Mortgage Expert / CFG… apps or reviews." Utah R162-2c-301a: originators market only in the sponsoring entity’s name. Also confirm that the six homepage "Expert Results" videos and Alan’s intro video sit on a Summit-appropriate channel (the voice doc asks to confirm presenter and branding before reuse). Legal checker.

### M14. `/learn/keeping-your-home-as-a-rental/` and `/buy-before-you-sell/`: effective date of the Fannie Mae rule
- **Current:** "We couldn’t open the announcement itself… so we haven’t confirmed when lenders must start using these rules."
- **New:** "Fannie Mae’s Selling Guide shows these rules as of September 2, 2026. Industry reports say lenders must use them for applications dated on or after December 1, 2026; ask us which rules apply to your application date." Re-check against SEL-2026-08 in a browser.
- **Why:** The rule details are confirmed against B3-3.8-05 (dated 09/02/2026): 75% of gross rent, "Lease agreements are not permitted", 6 months of PITIA reserves under 12 months of experience. The announcement PDF returns 403 to automated tools. Secondary sources say it was reissued September 23 with a December 1, 2026 start. That date has passed, so it now matters to every reader.

---

## Minor

- **m1. `/licensing/` and `/disclosures/`, Texas heading.** Current: "Texas consumer complaint and recovery fund notice". New: "Texas consumer complaint notice". Why: the recovery-fund paragraph was removed to match SML’s current 7 TAC 56.200(c) form (policy-notes change 1).
- **m2. `/learn/seller-concessions-limits/`, FHA section.** Current: "HUD sets its own limit on what a seller and other interested parties can pay". New: "FHA caps seller and other interested-party contributions at 6% of the sales price; amounts above that reduce the price the loan is based on." Why: a gap; readers come for the number. Source: HUD Handbook 4000.1 II.A.4.a; not re-read this session.
- **m3. `/learn/seller-concessions-limits/`, answer box.** Current: "6% from 10% to 25% down, and 9% above that". New: "6% with 10% to just under 25% down, and 9% with 25% or more down". Why: matches the LTV table on the same page (75% LTV or less = 9%).
- **m4. `/mortgage-loans/high-balance-loans/`.** Gap: add "In Davis, Weber, Morgan, Box Elder and Cache counties the 2027 limit is the $855,400 baseline, so there is no high-balance tier there." Why: FHFA/HUD county rows checked 2026-12-08 show all five at baseline, yet `/learn/utah-loan-limits-2027/` sends readers to "See high-balance loans".
- **m5. All 49 city/county pages, loan-limit sources.** Current source: "FHFA 2026 conforming loan limits" only, beside 2027 figures. New: add "FHFA 2027 conforming loan limits (Nov. 24, 2026)" and "HUD No. 26-103 (Dec. 4, 2026)". The 2027 figures themselves are correct.
- **m6. City FAQ "What are the 2026 loan limits in [county]?"** Stale from January 1, 2027. New: "What are the 2027 loan limits in Davis County? For a one-unit home, the 2027 conforming limit is $855,400 and the FHA limit is $745,200 (2026: $832,750 and $744,050)." Re-check each late November.
- **m7. `/utah/ogden/`, Own in Ogden.** Current: "expected to reopen January 1, 2027". Re-check on January 2, 2027. `/learn/utah-first-time-home-buyer-programs/` says only "paused": add "and Ogden expects to reopen it January 1, 2027" so the two pages agree.
- **m8. Form 305 attributions** (`/learn/utah-first-time-home-buyer-programs/`, `/learn/first-time-homebuyer-definition/`). The 3-year no-ownership wording isn’t on Form 305 (rev. 06/01/2025), and "repaid monthly" is implied, not stated ("30-year fixed rate Second Mortgage"). New: "FirstHome is for first-time buyers, with exceptions for single parents and veterans (Utah Housing Form 305). Most programs define first-time as no home owned in the past 3 years." Everything else on Form 305 checks out (660/620/680, education for Freddie HFA, 6% and 3.5% capped at $27,500).
- **m9. `/learn/gift-funds-for-down-payment/`.** Current: "since February 2026 its list of eligible donors includes…". New: "Fannie Mae’s Selling Guide (updated February 4, 2026) lists eligible donors as…". Why: the guide section confirms the donors but doesn’t say the list was expanded then.
- **m10. `/learn/utah-primary-residential-exemption/`.** Current: "including a transfer into or out of a trust". New: "including deed transfers, trust transfers and name updates". Why: the Tax Commission’s wording; the rest (55%, 45%, TC-473A, September 15, no late filings, 183 days) is confirmed.
- **m11. `/utah/sunset/` and `/utah/logan/`, broken links.** `https://www.sunsetut.gov/utilities-info/` and `https://loganschools.org/boundariesandbusstops` return 404. Replace with the working pages on `sunsetut.gov` and `loganschools.org` (both home pages return 200) after finding the current utilities and boundary pages.
- **m12. `llms.txt`, credit-score line.** It says the article covers "FHA, conventional, VA, USDA and Utah Housing"; the article has no USDA section. Add a USDA entry to the article (USDA has no regulatory minimum; lenders commonly look for 640 for automated GUS approval; confirm against USDA HB-1-3555 ch. 10) or drop "USDA" from `llms.txt`.
- **m13. `/learn/first-time-homebuyer-definition/`.** Current: "hasn’t held an ownership interest in another property in the three years before the case number is assigned" and "Count back three years from your application or case number". Not verified: I couldn’t open the glossary entry. Check the HUD 4000.1 glossary (latest 8/12/2026) for whether the look-back ends at the case number or the purchase date, and quote it.
- **m14. `compare-loan-estimates-worksheet.pdf`** (`build-downloads.mjs` line 101). Current: "For an adjustable-rate mortgage, the form assumes the rate won’t change." New: "For an adjustable-rate mortgage, the five-year figures assume the index stays where it is today; your rate can still change." Why: Reg Z’s "In 5 Years" figures for ARMs follow the index-at-consummation method, which can include scheduled adjustments.
- **m15. `/mortgage-loans/more/`, `/mortgage-loans/commercial-loans/`, `/invest/`.** "BluRidge Funding, our commercial financing partner". Gap: say what the relationship is (referral only, affiliated company, any compensation). If Summit or its owners have an ownership tie or receive referral pay, the legal checker decides what disclosure is needed. Not verified.
- **m16. `/about/`, `/get-started/`.** Gap: no office hours anywhere on the site, though the About page invites in-person visits and `/disclosures/` refers to "business hours". Add hours once Alan confirms them.
- **m17. Learn articles that link competitors’ product pages as examples** (`/mortgage-loans/more/`: Angel Oak, Kiavi; `/mortgage-loans/doctor-loans/`: Truist). Accurate, but the Angel Oak links return 403 to automated checks, and naming another lender’s program as "an example" can read as an offer Summit can’t place. Ask the legal checker whether to keep them; otherwise cite Fannie Mae/CFPB only.

## Polish

- **p1. Every Learn FAQ.** Each answer ends with "How this applies to you depends on your full scenario…" or "The final answer depends…", including fixed facts such as "When is Davis County property tax due? November 30…". New: keep the caveat only on answers about eligibility. Voice team to confirm.
- **p2. `reverse-mortgage-checklist.pdf`** (line 59). Current: "An adjustable-rate HECM can offer a line of credit, monthly advances, or both." New: "An adjustable-rate HECM can pay a lump sum, a line of credit, monthly advances or a mix, within the first-year limit." Matches the `/reverse-mortgage/` estimator copy.
- **p3. `/learn/utah-closing-costs/`, transfer tax FAQ.** Current: "We couldn’t find an official Utah source that lists one." New, once a source is cited (Utah Code or Tax Commission): "No. Utah has no state or local real estate transfer tax. You’ll still pay county recording fees." Not verified this session.

---

## Checked and correct (sources and dates)

- 2027 conforming $855,400 (2026 $832,750), ceiling $1,283,100; none of the five northern counties above baseline. FHFA release of Nov 24, 2026; HUD lookup, both checked 2026-12-08.
- FHA 2027: Davis, Weber, Morgan $745,200 (2026 $744,050); Box Elder and Cache at the $556,010 floor (2026 $541,287); HECM $1,283,100 (2026 $1,249,125). HUD No. 26-103 (Dec 4, 2026) and the HUD lookup, checked 2026-12-08.
- USDA FY2027 fees 1.00% upfront, 0.35% annual (bulletin of Sep 16, 2026).
- Utah median sale price $521,000, October 2026 (UAR Monthly Indicators, Nov 10, 2026), and the homepage example: $2,533 and $2,600 payments, 6.170% and 6.480% APRs, $115,195 and $117,770 cash to close all recompute.
- City property-tax examples recompute for all five county rates. Loan limits, USDA status and limits, and Davis/Weber/BRAG program statuses are consistent across all 49 pages.
- HUD ML 2026-11 (Oct 8, 2026) exists and says minimums are unchanged; Fannie DU minimum-score removal (SEL-2025-09, Nov 2025; 620/640 manual); Utah veteran grant terms; REPC effective Nov 1, 2026 / Jan 1, 2027, 3(b), 3(c)(i) 50% default, 4(c)/4(d) (the 2023 URL path serves the new form); IHFA 8%, $170,000, $500, Finally Home!; CalHFA MyHome and Dream For All dates; Texas $140,000 + $60,000; Idaho 50% up to $125,000; Utah DEQ "approximately 30%". All checked 2026-12-08.
- Stated from the reviewer’s knowledge, not re-fetched this session: VA funding fee table, FHA MIP (ML 2023-05), HPA 80%/78% and midpoint, Texas 50(a)(6) rules, 401(k) loan cap, HECM 2% upfront / 0.5% annual MIP and 60% first-year rule. No errors found.

## Not verified

- Alan’s NMLS sponsor and every state license number and type (B2, M1): open NMLS Consumer Access in a browser.
- 18 of 21 personal NMLS numbers. Public pages confirm only Dillan Lewis 1337516, Ridge Lewis 1982653 and McKenzie Fredrickson 1882507; Jill Hardman 1998082 and Brandt Bennett 2396753 appear only in search snippets. None was found wrong. Alan’s NMLS pages will settle the rest.
- Roster, titles and co-founder history (M7, M8): Alan.
- Florida 2026–27 Hometown Heroes reopening (M6): Florida Housing site.
- SEL-2026-08 effective date (M14): the announcement PDF in a browser.
- Mortgage-scoring inquiry windows (M11): FICO’s published guidance.
- Summit’s Utah Housing participation (M12), BluRidge relationship (m15), office hours (m16) and the `myloanteam@summithomeloans.com` inbox: Alan.
- USDA town-wide eligibility statements for west Weber and north Davis towns (Hooper, Plain City, West Haven, Farr West, West Point, Syracuse): spot-check on the USDA map before launch.

## Verdict

**RETURN.** Fix B1 and B2 before anything ships. M1–M3 and M13 also go to `summit-legal-checker`. The program facts, limits and math hold up well. The weak spots are the licensing and role statements, leftover trigger terms, and claims that present samples or unapproved tools as live.
