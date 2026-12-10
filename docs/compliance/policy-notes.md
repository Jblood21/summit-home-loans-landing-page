# Policy pages: notes, status of review items and consent text

**Draft for review by counsel.** Nothing here or on the policy pages is legal advice. Written December 7, 2026 for the private preview (v43); review pass the same day, after Alan confirmed Summit Home Loans LLC (NMLS #1790749) is licensed in Utah, Idaho, California, Texas and Florida. December 8, 2026: the legal checker re-reviewed every open question; none is left for counsel (see "December 8 review"). None of these features is live yet: document upload, Realtor login, ARIVE links, LoanBaseCamp, HighLevel forms/newsletter/texts, AI chat, Google reviews widget, analytics.

## Pages

| Route | Status | Copy |
|---|---|---|
| `/privacy-policy/` | Rewritten | `docs/handoff/page-copy/privacy-policy.md` |
| `/terms-and-conditions/` | Rewritten; $100 liability cap removed | `docs/handoff/page-copy/terms-and-conditions.md` |
| `/disclosures/` | New; state licenses, regulators and Texas notice added | `docs/handoff/page-copy/disclosures.md` |
| `/document-retention/` | New | `docs/handoff/page-copy/document-retention.md` |
| `/accessibility/` | New | `docs/handoff/page-copy/accessibility.md` |
| `/licensing/` | State licenses, regulators and Texas notice added | `docs/handoff/page-copy/licensing.md` |

- Site-wide footer "Company" column now lists Privacy policy, Terms, Disclosures, Licensing, Document retention, Accessibility and the direct NMLS Consumer Access company link; the footer's NMLS line reads "Company NMLS #1790749 · Equal Housing Opportunity" (129 pages). `/sitemap/`, `sitemap.xml` (and `scripts/build-production-sitemap.py`) and `llms.txt` include the three new routes; the privacy and licensing descriptions were updated through `content/meta-fixes.json` and the route manifest.
- No separate cookie policy page: cookies are a section of the Privacy Policy. Add a page only if a consent banner with categories is adopted.
- Page comments now come in two kinds:
  - `<!-- confirm: ... -->` still needs someone. After the December 8 review only the license numbers remain; the Texas form and RESPA comments can be removed once the wording changes in "December 8 review" below are applied. `grep -rn "confirm:" dist`
  - `<!-- launch-check: ... -->` is a fact Alan (or whoever sets up the vendor) checks on launch day; no lawyer needed. `grep -rn "launch-check:" dist`

## Status of review items

**Totals (December 9, 2026): 30 RESOLVED, 6 RESOLVED WITH SAFE PRACTICE, 37 RESOLVED-BUSINESS, 0 COUNSEL** (the earlier count of 24 plus CR7–CR12). C1 and C2 were answered from primary sources on December 8; see "December 8 review". Tracking-stack items T1–T9 were added December 9; see "Tracking stack" below and `tracking-legal-review.md`. Copy-review items CR1–CR6 were added December 9; see "Copy review legal gate" below.

- **RESOLVED**: settled by a well-established rule, checked against the official source on December 7, 2026; the page or doc was fixed.
- **RESOLVED WITH SAFE PRACTICE**: the law isn't fully settled, but a stated practice keeps the risk small. The practice is a condition: drop it and the item goes back to counsel.
- **RESOLVED-BUSINESS**: Summit's own choice, not a legal question. The conservative industry default was applied; Alan can change it. Rows marked *launch fact* are a setting or vendor detail Alan confirms on launch day (the page carries a `launch-check` comment).
- **COUNSEL**: genuinely needs a lawyer; the question to ask is given.

### Privacy Policy

| # | Item | Status | What changed / decision | Source (checked 2026-12-07 unless noted) |
|---|---|---|---|---|
| 1 | Remove sections for features not live | RESOLVED-BUSINESS (launch fact) | Page already says unlaunched features collect nothing; remove or reword each section on publish day. | — |
| 2 | GLBA consumer privacy notice | RESOLVED | Initial notice is due no later than when the customer relationship starts (loan origination); no rule requires posting it on the website, so it isn't. An opt-out is only needed for sharing outside the Reg P exceptions; Summit's default is no such sharing, so no opt-out. Page text unchanged; comment removed. Use the Reg P model form for the notice given at application. | [12 CFR 1016.4](https://www.consumerfinance.gov/rules-policy/regulations/1016/4/), [1016.14](https://www.consumerfinance.gov/rules-policy/regulations/1016/14/), [1016.15](https://www.consumerfinance.gov/rules-policy/regulations/1016/15/) |
| 3 | Agent sign-in vendor, password storage | RESOLVED-BUSINESS (launch fact) | — | — |
| 4 | No ad pixels or "sale"/targeted-ad sharing | REPLACED 2026-12-09 | Alan: Google Ads and Meta run on every page (City Creek method), disclosed in the Privacy Policy with opt-outs; no data sales, no visitor-identification tools. See docs/compliance/launch-legal-review.md. Was: no ad pixels. Check scripts at launch. | — |
| 5 | HighLevel owner, data location, subprocessors | RESOLVED-BUSINESS (launch fact) | Account must be Summit-owned (AGENTS.md rule 2). | — |
| 6 | ARIVE agent portal: borrower consent to share status | RESOLVED | Showing a borrower's status to their agent is allowed with the borrower's consent or direction (Reg P exception); record the borrower's direction before the agent sees anything. Comment updated to say so. | [12 CFR 1016.15(a)(1)](https://www.consumerfinance.gov/rules-policy/regulations/1016/15/) |
| 7 | Upload vendor encryption, access roles | RESOLVED-BUSINESS (launch fact) | — | — |
| 8 | LoanBaseCamp: any borrower data | RESOLVED-BUSINESS (launch fact) | Default: no borrower data in agent tools. | — |
| 9 | Chat vendor, model provider, no-training term | RESOLVED-BUSINESS (launch fact) | Recording/wiretap question split out as C2 below. | — |
| 10 | Host and analytics tool | RESOLVED-BUSINESS (launch fact) | — | — |
| 11 | Reviews widget vendor, cookies | RESOLVED-BUSINESS (launch fact) | — | — |
| 12 | Analytics cookies, retention, consent banner | REPLACED 2026-12-09 | Alan: no banner; tags load on page open; footer "Cookie settings" turns them off; GPC honored. See docs/compliance/launch-legal-review.md. Was: no banner while analytics is aggregate-only. | — |
| 13 | "No advertising or cross-site tracking cookies" stays true | RESOLVED-BUSINESS (launch fact) | — | — |
| 14 | Global Privacy Control built before analytics | RESOLVED-BUSINESS (launch fact) | Decision: honor GPC. | — |
| 15 | Written information security program; encryption and MFA claims | RESOLVED | A written program is required of Summit (FTC Safeguards Rule); Alan confirms it exists and the vendor settings match before launch. | [16 CFR 314.4](https://www.law.cornell.edu/cfr/text/16/314.4) |
| 16 | UCPA / CCPA thresholds | RESOLVED | UCPA doesn't apply to GLBA financial institutions. CCPA applies only at $26.625M+ revenue (2025 figure), or 100,000+ California consumers' data bought/sold/shared, or 50%+ revenue from selling data. Comment now asks Alan to confirm revenue and data volume. Texas and Florida laws: see Not verified. | [Utah Code 13-61-102](https://le.utah.gov/xcode/Title13/Chapter61/C13-61-S102_2026050620270101.html) (checked earlier today); [CPPA FAQ](https://cppa.ca.gov/faq.html) |

### Terms and Conditions

| # | Item | Status | What changed / decision | Source |
|---|---|---|---|---|
| 17 | Sample-pricing wording after launch decision D2 | RESOLVED-BUSINESS (launch fact) | If live pricing is chosen, every rate shown must also state that it could change (Florida). | [Fla. Stat. 494.00165(1)(b)](https://www.flsenate.gov/Laws/Statutes/2026/494.00165) |
| 18 | Who gets an agent account | RESOLVED-BUSINESS | Licensed agents and team members Summit approves after checking the agent's license; agent sign-up uses a clickwrap "I agree" box. Comment removed. | — |
| 19 | ARIVE and LoanBaseCamp at launch | RESOLVED-BUSINESS (launch fact) | — | — |
| 20 | Liability cap ($100) | RESOLVED-BUSINESS | $100 cap dropped. Now excludes indirect, incidental, special and consequential losses "to the extent the law allows" and preserves non-waivable rights and loan documents. | — |
| 21 | Venue | RESOLVED-BUSINESS | Utah law; state or federal courts for Davis County, "unless the law says otherwise". Comment removed. | — |

### Disclosures

| # | Item | Status | What changed / decision | Source |
|---|---|---|---|---|
| 22 | License type, states, numbers, state notices | RESOLVED (numbers pending) | State list with each licensing agency added to `/licensing/` and `/disclosures/`; Texas complaint and recovery fund notice added to both (`/licensing/` is linked from the home page footer, as Texas requires). Idaho requires the NMLS identifier on websites: shown in the footer of every page. License numbers **not found**: NMLS Consumer Access couldn't be opened (no browser tab available; automated fetch refused, 403). Pages say "see NMLS Consumer Access" with a `confirm` comment. California license type not stated for the same reason. **2026-12-08:** NMLS Consumer Access still blocked (terms checkbox plus a human-verification test, which an assistant must not complete); state lookups failed too (see "December 8 review", L1). **Texas notice:** SML's current 7 TAC 56.200(c) form was downloaded on 2026-12-08 and differs from the page: it has no recovery-fund paragraph. Replace the two notice paragraphs (wording in "December 8 review"). | [7 TAC 56.200](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-200) (website notice, eff. 11/23/2024); notice text from [SML's official figure](https://www.sml.texas.gov/wp-content/uploads/2021/07/rmlo_80_200_b_recovery_fund_notice.pdf); [Idaho Code 26-31-320](https://legislature.idaho.gov/statutesrules/idstat/title26/t26ch31/sect26-31-320/); regulator sites below |
| 23 | Third-party list matches launch | RESOLVED-BUSINESS (launch fact) | — | — |
| 24 | RESPA Section 8: free agent tools and portal | RESOLVED WITH SAFE PRACTICE (2026-12-08) | See C1 below for the practice and the new `/disclosures/` wording. | [12 CFR 1024.14](https://www.consumerfinance.gov/rules-policy/regulations/1024/14/); [CFPB RESPA FAQs](https://consumerfinance.gov/compliance/compliance-resources/mortgage-resources/real-estate-settlement-procedures-act/real-estate-settlement-procedures-act-faqs) |
| 25 | No affiliated business arrangement | RESOLVED-BUSINESS (launch fact) | Alan confirms Summit has no ownership tie to a brokerage, title company or other settlement provider; if it ever does, an AfBA disclosure is required. | 12 CFR 1024.15 (not re-read this session) |
| 26 | Chat hours and handoff | RESOLVED-BUSINESS (launch fact) | — | — |
| 27 | Text wording matches 10DLC campaign | RESOLVED-BUSINESS (launch fact) | — | — |
| 28 | Regulator name and contact per state | RESOLVED | Added: Utah Division of Real Estate; Idaho Department of Finance; California DFPI or DRE (per NMLS); Texas Department of Savings and Mortgage Lending; Florida Office of Financial Regulation. "Questions or complaints" links to the list. | [commerce.utah.gov/realestate](https://commerce.utah.gov/realestate/), [finance.idaho.gov](https://www.finance.idaho.gov/), [dfpi.ca.gov](https://dfpi.ca.gov/file-a-complaint/), [sml.texas.gov](https://www.sml.texas.gov/consumers/complaints/), [flofr.gov](https://flofr.gov/) |

### Document retention

| # | Item | Status | What changed / decision | Source |
|---|---|---|---|---|
| 29 | 12 months for uploads that never become a loan file | RESOLVED-BUSINESS | Kept: well inside the Safeguards Rule's 2-year disposal limit. | [16 CFR 314.4(c)(6)](https://www.law.cornell.edu/cfr/text/16/314.4) |
| 30 | Loan files: 4 years is the longest period | RESOLVED | Utah 4 years is longer than Reg B's 25 months and Reg Z's 3 years for loan originator compensation records (2 years general). Page says "at least 4 years". Launch fact: Summit doesn't service loans, and no other state's rule for its license type is longer. | [Utah Code 61-2c-302](https://le.utah.gov/xcode/Title61/Chapter2C/C61-2c-S302_2018050820180508.html) (2018 version; current version not re-read); [12 CFR 1002.12](https://www.consumerfinance.gov/rules-policy/regulations/1002/12/); [12 CFR 1026.25](https://www.consumerfinance.gov/rules-policy/regulations/1026/25/) |
| 31 | 2-year CRM cleanup in HighLevel | RESOLVED-BUSINESS (launch fact) | Matches the Safeguards 2-year disposal rule. | 16 CFR 314.4(c)(6) |
| 32 | Chat vendor 12-month deletion | RESOLVED-BUSINESS (launch fact) | — | — |
| 33 | 5 years for consent records | RESOLVED-BUSINESS | Kept: covers the 4-year federal limitation period for TCPA claims with a margin. Comment removed. | 28 U.S.C. 1658 (not re-read) |
| 34 | 90-day deletion after an agent account closes | RESOLVED-BUSINESS (launch fact) | — | — |
| 35 | GA4 retention | RESOLVED-BUSINESS (launch fact) | Set GA4 to 14 months to match the page. | — |
| 36 | Backup roll-off per vendor | RESOLVED-BUSINESS (launch fact) | — | — |

### Accessibility

| # | Item | Status | What changed / decision | Source |
|---|---|---|---|---|
| 37 | WCAG audit | RESOLVED-BUSINESS | Keep "aim to meet WCAG 2.2 AA" until an audit is done. Comment removed. | — |
| 38 | Check calculators and images before publishing claims | RESOLVED-BUSINESS (launch fact) | — | — |
| 39 | Video captions, PDF tagging | RESOLVED-BUSINESS (launch fact) | — | — |
| 40 | 5-business-day response | RESOLVED-BUSINESS | Kept; common and achievable. Comment removed. | — |

### Items from the research docs

| # | Item | Status | What changed / decision | Source |
|---|---|---|---|---|
| E1 | `/tools/` "$3,344 estimated monthly" example | RESOLVED | A payment amount is a Reg Z trigger term. Example numbers replaced with non-trigger text ("Enter your own numbers to see: Monthly cost… Cash to close…"). | [12 CFR 1026.24(d)](https://www.consumerfinance.gov/rules-policy/regulations/1026/24/); [comment 24(d)(1)](https://www.consumerfinance.gov/rules-policy/regulations/1026/interp-24/) |
| E2 | `/first-time-buyers/` "Down payment at 5%" example | RESOLVED | Down payment percentage and amount are trigger terms ("Only 5% down" is the commentary's own example). The "$450,000 example" card is now "What makes up your cash to close" with no figures. | same |
| E3 | `/mortgage-loans/fha-loans/` and `/loan-options/` "as little as 3.5% down" | RESOLVED | Reworded to "FHA allows a smaller down payment than many buyers expect, and HUD sets the minimum based on your credit score." FAQ is now "Is the down payment all I'll need at closing?" (page and FAQ schema). `content/loan-guides/home.json` and page-copy kept in step. | same |
| E4 | Equal Housing Opportunity statement or logo | RESOLVED-BUSINESS | "Equal Housing Opportunity" added to the footer of every page and to `/licensing/`; `/disclosures/` already had it. Logo optional (needs a design asset). | — |
| E5 | NMLS Consumer Access link | RESOLVED | Footer link now goes straight to Summit's NMLS record. NMLS ID on the website satisfies Idaho. | Idaho Code 26-31-320 |
| E6 | CAN-SPAM | RESOLVED | `/disclosures/` now says every marketing email carries an unsubscribe link and Summit's mailing address; opt-outs honored within 10 business days. | [15 U.S.C. 7704(a)(4)-(5)](https://www.law.cornell.edu/uscode/text/15/7704); [16 CFR 316.5](https://www.law.cornell.edu/cfr/text/16/316.5) |
| E7 | TCPA consent wording | RESOLVED | The consent texts below are separate, unchecked, not a condition of purchase, and name the seller and number, as "prior express written consent" requires. Conservative practice (business): treat any reasonable "stop" as stopping all texts, honor within 10 business days at most, text only 8 a.m.–8 p.m. recipient time, no more than 3 texts in 24 hours. **2026-12-08:** re-checked against eCFR (current to 2026-12-01), the FCC revocation amendments effective Nov 25, 2026, Fla. Stat. 501.059 and 501.616(6), and CTIA/10DLC norms; final wording below (C4). The 8 a.m.–8 p.m. and 3-per-24-hours limits are in Fla. Stat. 501.616(6), which applies even to sellers otherwise exempt under 501.604. | [47 CFR 64.1200 (eCFR)](https://www.ecfr.gov/current/title-47/chapter-I/subchapter-B/part-64/subpart-L/section-64.1200); [91 FR 67214](https://www.federalregister.gov/documents/2026/10/26/2026-21821/enhancing-the-ability-of-consumers-to-control-the-robocalls); [Fla. Stat. 501.059](https://www.flsenate.gov/Laws/Statutes/2026/501.059), [501.616](https://www.flsenate.gov/Laws/Statutes/2026/501.616), [501.604](https://www.flsenate.gov/Laws/Statutes/2026/501.604) |
| E8 | Utah AI disclosure for chat | RESOLVED-BUSINESS | The chat opening message below discloses AI at the start of every chat; keep it when chat launches. | Utah Code 13-77-103 (summary only; text not read) |
| E9 | Chat recording and vendor access | RESOLVED WITH SAFE PRACTICE (2026-12-08) | See C2 below and `chat-text-ai.md` section 1 (final pre-chat notice). | [Fla. Stat. 934.03(2)(d)](https://www.flsenate.gov/Laws/Statutes/2026/934.03); Javier v. Assurance IQ, No. 21-16351 (9th Cir. May 31, 2022) |
| E10 | Browsewrap vs clickwrap | RESOLVED-BUSINESS | Site terms stay browsewrap; agent accounts use clickwrap (item 18). | — |
| E11 | HMDA | RESOLVED-BUSINESS | Treated as the lender's report, since the lender makes the credit decision. Not re-read this session. | 12 CFR 1003 (not checked) |
| E12 | Reviews (FTC) | RESOLVED-BUSINESS | Ask every closed client the same way, no incentive, no review gating (growth doc). | 16 CFR 465 (not checked) |

### Tracking stack (December 9, 2026; full review in `tracking-legal-review.md`)

| # | Item | Status | Decision / condition | Source (checked 2026-12-09) |
|---|---|---|---|---|
| T1 | Session recording (Microsoft Clarity), no banner | RESOLVED WITH SAFE PRACTICE | Strict masking sitewide, no unmasking; loads only in consent state `on`; Microsoft Ads/GA integrations off; not on admin, signed-in or chat pages; named in privacy policy. | Cal. Penal Code 631, 637.2; Popa v. Microsoft, 153 F.4th 784 (9th Cir. 2025); [Clarity masking](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking) |
| T2 | Call recording | RESOLVED WITH SAFE PRACTICE | Greeting before anyone speaks on every recorded call: "Thanks for calling Summit Home Loans. This call is recorded, and our phone provider may transcribe it." Outbound: announcement or advisor says it first, else no outbound recording. Recordings deleted within 2 years of last use unless in a loan file. | Cal. Penal Code 632, 632.7; Smith v. LoanMe (Cal. 2021); [Fla. Stat. 934.03(2)(d)](https://www.flsenate.gov/Laws/Statutes/2026/934.03); 16 CFR 314.4(c)(6) |
| T3 | Dynamic number insertion | RESOLVED | No state rule requires a set phone number in ads. Numbers Summit-owned and ringing Summit; never swap regulator numbers or run on policy/licensing pages; off under GPC/opt-out. | [7 TAC 56.203](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-203); Utah R162-2c-301a; Fla. Stat. 494.00165 |
| T4 | Ad tags under state privacy laws | RESOLVED | CCPA below thresholds (launch fact: revenue < $26.625M and < 100,000 CA visitors/yr); TX, UT exempt GLBA institutions; FL $1B threshold; no Idaho law. CalOPPA disclosures kept. | [CPPA FAQ](https://cppa.ca.gov/faq.html); [Fla. Stat. 501.702](https://m.flsenate.gov/Statutes/501.702); 1798.135; 11 CCR 7025 |
| T5 | List uploads, enhanced conversions, loan-stage uploads | RESOLVED WITH SAFE PRACTICE | Only on-site events go to ad platforms; no hashed contacts, lists or loan-status uploads (Reg P service-provider exception needs prior notice and a use-limiting contract). | [12 CFR 1016.13](https://www.consumerfinance.gov/rules-policy/regulations/1016/13/), [1016.3](https://www.consumerfinance.gov/rules-policy/regulations/1016/3/) |
| T6 | Meta, Google, LinkedIn policies | RESOLVED | Meta: PageView/Lead only, autoConfig off, no financial data in events or URLs; footer links meet 3.c notice. Targeting per S1; LinkedIn same limits. | [Meta Business Tools Terms](https://www.facebook.com/legal/technology_terms); [Google 143465](https://support.google.com/adspolicy/answer/143465?hl=en) |
| T7 | Google Tag Manager | RESOLVED WITH SAFE PRACTICE | Container loads only in state `on`; every tag added in GTM passes the legal gate and is named in the policy; publish rights limited. | CalOPPA 22575(b)(6) |
| T8 | Privacy policy wording | RESOLVED | PASS WITH CHANGES; exact text in `tracking-legal-review.md` T8. | as above |
| T9 | Cookie settings + GPC sufficient | RESOLVED | Yes, if every new tool obeys the same off states. | T4 sources |

**2026-12-09 re-check of the built result:** PASS. The privacy policy, retention line, `consent.mjs` and `analytics-config.mjs` match T1-T9. One wording fix was made in the Cookie settings default text ("They never receive what you type into a form."). Carried forward: exclude future signed-in or admin pages from Clarity (T1), and fill in `CALL_TRACKING_COOKIE` before call tracking goes on (T9). Details are in `tracking-legal-review.md` under "Re-check of the built result".

**2026-12-09 editor fix-up gate:** PASS. Cookie settings default text now names only the tools and purposes that are on, and says when they're off in this browser; ad-tags bullet grammar fix; texting sentence reworded (same meaning); call-recordings retention now "up to 2 years after the call, unless they’re part of a loan file" (meets 16 CFR 314.4(c)(6)(i)). Details in `tracking-legal-review.md` under "Editor fix-up gate". Still 0 COUNSEL.

### Copy review legal gate (December 9, 2026; full record in `docs/content/reviews/2026-12-09-copy-review.md`, "Fix-up round")

| # | Item | Status | Decision | Source (checked 2026-12-09) |
|---|---|---|---|---|
| CR1 | Learn guides: per-answer "full scenario" hedges removed (L17) | RESOLVED | PASS. No rule requires a hedge on each answer. The page-level "approval isn’t guaranteed" line stays on all 26 guides. | Utah Code 61-2c-301(2)(l) |
| CR2 | Homepage and `/mortgage-rates/` rate heading and intro (L7, L15) | RESOLVED | PASS. "Live" and "real quote" removed. The sample-pricing label is unchanged. | 61-2c-301(2)(l); Fla. Stat. 494.00165 |
| CR3 | Homepage "the best loan we can offer" removed (L8) | RESOLVED | PASS. The best-price implication is removed. | same |
| CR4 | `/loan-options/` FHA, VA and USDA lines | RESOLVED | PASS. "No down payment" is not a trigger term. The VA, USDA and FHA facts were checked. | [Reg Z comment 24(d)(1)-1.ii](https://www.consumerfinance.gov/rules-policy/regulations/1026/interp-24/); [VA](https://www.va.gov/housing-assistance/home-loans/loan-types/purchase-loan/); [7 CFR 3555.103](https://www.law.cornell.edu/cfr/text/7/3555.103) |
| CR5 | `/reverse-mortgage/` HECM review sentence | RESOLVED | PASS. It points to on-page rules that match 24 CFR 206.27(c). | [24 CFR 206.27](https://www.law.cornell.edu/cfr/text/24/206.27) |
| CR6 | New shorter titles, `/loan-options/` description, `/realtors/` sign-in line | RESOLVED | PASS. No trigger terms or claims. The `/realtors/` line no longer makes a timing promise. | 61-2c-301(2)(l) |

**Remaining copy flags (December 9, 2026; exact edits in `2026-12-09-copy-flags.md`, not yet applied to `dist/`):**

| # | Item | Status | Decision | Source (checked 2026-12-09) |
|---|---|---|---|---|
| CR7 | Rate assumptions scope and description (L1, L2) | RESOLVED | Text matches what the sample tool does; rewrite with the tool when live pricing goes on. | 61-2c-301(2)(l); 12 CFR 1026.24(a) |
| CR8 | Partner titles and guide bylines (L3, L4) | RESOLVED | Alan's 2026-12-08 titles; "founder" and "principal broker" removed; byline unchanged. Alan still checks both NMLS records. | [R162-2c-102](https://www.law.cornell.edu/regulations/utah/Utah-Admin-Code-R162-2c-102); 61-2c-301(2)(l) |
| CR9 | Privacy policy and terms: sensitive numbers, pricing service (L5, Stage 3 Major 4) | RESOLVED | Names the online application; pricing-service text stays and rate quotes join the "aren’t turned on yet" list. | Launch decision 2026-12-08 |
| CR10 | Legal page titles; internal comments (L6, L9) | RESOLVED | Sentence case; `launch-check` and `confirm` comments stripped by the production build. No rule on either. | [Bus. & Prof. Code 22577](https://california.public.law/codes/ca_bus_and_prof_code_section_22577) |
| CR11 | Repeated disclaimers: city guides, Home Plan, reverse mortgage (L10–L13, L16) | RESOLVED | One instance per page. HECM "not from HUD or FHA" line: see Not verified. | [12 CFR 1014.3](https://www.law.cornell.edu/cfr/text/12/1014.3) |
| CR12 | State licenses and Texas notice on two pages (L14) | RESOLVED | Kept on `/licensing/` only, linked from the homepage footer; `/disclosures/` links there. | [7 TAC 56.200(c)](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-200) |

**Full team pass (December 9, 2026; every verdict and the exact wording in `2026-12-09-full-pass-gates.md`):** all items PASS or PASS WITH CHANGES, none blocked, 0 COUNSEL. These aren't added to the totals above.

| # | Item | Status | Decision | Source (checked 2026-12-09) |
|---|---|---|---|---|
| FP1 | Payment wording (M27, M28, N14) | RESOLVED; FHA is RESOLVED WITH SAFE PRACTICE | Say when taxes or insurance are left out. Conventional: show how long mortgage insurance lasts and the payment after it. FHA: show the payment before mortgage insurance and say the actual payment will be higher. | [12 CFR 1026.24(f)(3)](https://www.consumerfinance.gov/rules-policy/regulations/1026/24/); [comment 24(d)(2)-2.ii](https://www.consumerfinance.gov/rules-policy/regulations/1026/interp-24/) |
| FP2 | Live options and refusals (M29, B5) | RESOLVED | Show only prices actually available. A refusal says "We can’t price this loan online" and never that the person doesn't qualify. | 12 CFR 1026.24(a); [Reg B comment 2(f)-3](https://www.consumerfinance.gov/rules-policy/regulations/1002/interp-2/) |
| FP3 | Text consent records (M31, M32) | RESOLVED | Two separate consents. After STOP, only the box ticked again comes back. Automated texts to agents stay off until agents have their own consent text. | [47 CFR 64.1200(a)(1)(iii), (a)(10)](https://www.law.cornell.edu/cfr/text/47/64.1200) |
| FP4 | Review requests to designated clients (N22; updates E12) | RESOLVED WITH SAFE PRACTICE | Same message, no reward, and people aren't chosen by how happy they seem. | [FTC guide](https://www.ftc.gov/business-guidance/resources/soliciting-paying-online-reviews-guide-marketers) |
| FP5 | Checklist PDFs as Texas ads (M30) | RESOLVED | Company name, NMLS ID and website must show on each. No loan officer name needed. | [7 TAC 56.203(c), (d)](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-203) |
| FP6 | Do Not Track and privacy policy edits (M7, M8) | RESOLVED | Do Not Track is honored like GPC. Call tracking and recording wording comes out until they're on. | [Bus. & Prof. Code 22575(b)](https://california.public.law/codes/ca_bus_and_prof_code_section_22575) |
| FP7 | Photo credits (M18, N37) | RESOLVED | Title, author, license and "resized and cropped" on each photo that needs credit. | [CC BY 2.0 section 4(b)](https://creativecommons.org/licenses/by/2.0/legalcode.en) |

Note: comment 24(d)(1)-1.i limits the down-payment trigger to credit sales, so it doesn't reach Summit's loans. E3's rewording stays as a conservative choice.

## December 8 review (legal checker)

Re-review of every open question on December 8, 2026, from primary sources. The checker is not Summit's lawyer; these are working answers with sources, and the practices listed are conditions of each answer.

### C1. Free agent tools, agent portal, co-marketing (RESPA Section 8): RESOLVED WITH SAFE PRACTICE

**Answer.** Free Summit tools for agents are lawful "normal promotional and educational activities" if they aren't conditioned on referrals and don't pay an agent's own costs. Showing a borrower's loan status to the agent the borrower names is part of Summit's service on that loan, not a gift. What would break it: tying access to referrals, or Summit paying for agent-branded marketing.

**Rule.** Section 8 bars giving "any fee, kickback or other thing of value" under an agreement to refer; the agreement can be inferred from "a practice, pattern or course of conduct" (12 CFR 1024.14(b), (e)). Permitted: promotional and educational activities "not conditioned on the referral of business" that don't defray expenses the referral source would otherwise incur (1024.14(g)(1)(vi)). CFPB FAQs (Oct 7, 2020): no exception for low-value items; offers "targeted narrowly towards" referral sources suggest a condition; items carrying the provider's own branding are "less likely to defray expenses"; paying for items with the agent's name or logo likely defrays them.

**Practice Summit must keep (conditions):**
1. Agent tools (LoanBaseCamp calculators, saved scenarios) are open to any licensed agent who asks, whether or not the agent has sent Summit business. No tiers, perks, extra seats or removal based on referral volume, and no tracking of tool use against referrals.
2. Anything the tools produce for consumers carries Summit's branding and NMLS line only. Summit does not pay for output that carries the agent's name, photo, logo or contact details (co-branded flyers, pages or share links).
3. Co-branded marketing is allowed only if the agent pays a proportional share of its cost at fair market value under a written agreement, or the agent's branding is removed.
4. The ARIVE agent portal shows status only on loans where the borrower named that agent (Reg P direction already required, item 6). No general access to Summit systems.
5. No gifts, meals, event tickets, paid continuing-education fees or lead lists for agents.

**Back to counsel only if** Summit wants to pay for agent-branded co-marketing, run a marketing services agreement with an agent or brokerage, or limit tools to referral partners.

**Sources (checked 2026-12-08):** [12 CFR 1024.14](https://www.consumerfinance.gov/rules-policy/regulations/1024/14/); [CFPB RESPA FAQs, Section 8 gifts and promotional activities, MSAs](https://consumerfinance.gov/compliance/compliance-resources/mortgage-resources/real-estate-settlement-procedures-act/real-estate-settlement-procedures-act-faqs). 12 U.S.C. 2607 not re-read (the regulation tracks it).

### C2. Chat recording and vendor/AI access (CIPA, Florida ch. 934): RESOLVED WITH SAFE PRACTICE

**Answer.** Prior, express consent from the visitor defeats both laws, whoever the vendor is. The draft opening message isn't enough on its own because it appears after the chat starts; the notice must come before the first keystroke and be accepted by clicking Start chat. Final wording is in `chat-text-ai.md` section 1.

**Rule.** California Penal Code 631(a) and 632 need the consent of all parties; the Ninth Circuit held 631 requires **prior** consent, and later agreement to a privacy policy does not cure it (Javier v. Assurance IQ, No. 21-16351, May 31, 2022, unpublished). Florida makes an interception lawful when all parties "have given prior consent" (Fla. Stat. 934.03(2)(d)). California SB 690 (signed Sept. 30, 2026, effective Jan. 1, 2027) only limits private suits under the pen-register section 638.51; it does not change 631/632 chat claims, and its "commercial business purpose" exemption was dropped before passage (law-firm reports; bill text not read). Utah, Idaho and Texas are one-party states.

**Practice (conditions):** notice shown above a Start chat button; the message box stays disabled until it is clicked; the widget sends nothing (including typing previews or session replay) before that click; the notice names HighLevel and that an AI provider writes replies, and the privacy policy names the AI provider; log each acceptance (time, page, notice version) with the transcript; vendor contract bars training on chats (item 9).

**Sources (checked 2026-12-08):** [Fla. Stat. 934.03](https://www.flsenate.gov/Laws/Statutes/2026/934.03); Javier summary via [Troutman](https://www.troutman.com/insights/ninth-circuit-rejects-retroactive-consent-for-recording-website-users/) (opinion text not opened); SB 690 via [Morgan Lewis](https://www.morganlewis.com/pubs/2026/10/california-eliminates-private-right-of-action-under-cipas-pen-register-and-trap-and-trace-provision) and [Goodwin](https://www.goodwinlaw.com/en/insights/publications/2026/09/alerts-technology-cldr-california-curbs-cipa-pen-register-suits). Cal. Penal Code 631 on leginfo.legislature.ca.gov refused automated access (403).

### C3. Telephone-solicitation registration (Texas, Utah, Idaho): see `chat-text-ai.md` section 3

Texas: RESOLVED WITH SAFE PRACTICE (no registration for texts sent only to people who checked the box). Utah and Idaho: RESOLVED (no registration).

### C4. Consent texts: RESOLVED

Both texts below were re-checked on 2026-12-08 and finalized. Changes: the marketing text now makes "using automated technology" part of what the person authorizes and says "Reply STOP to opt out" (one of the FCC's standard words); the contact-form text box uses the same STOP wording; the email box names Summit Home Loans LLC. Every text sent starts with "Summit Home Loans:" so the sender is always named (CTIA practice). Requirements met: federal prior express written consent (writing, signature by checkbox/e-sign, clear authorization, the number, "not required" as a condition of purchase: 47 CFR 64.1200(f)(9)); Florida's version, which counts "checking a box" as a signature and covers texts (Fla. Stat. 501.059(1)(g)-(h), (1)(j)); CTIA/10DLC (brand, message type, frequency, rates, STOP/HELP, links to terms and privacy).

**Opt-out under the FCC rules effective Nov 25, 2026 (91 FR 67214; 47 CFR 64.1200(a)(10)-(12)):** Summit designates a reply text as its opt-out method. Every marketing text must include one of the standard words (Summit uses "Reply STOP to opt out"), and the system must treat **any** of "stop," "quit," "end," "revoke," "opt out," "cancel" or "unsubscribe" as an opt-out, honored within 10 business days (Summit: immediately). An opt-out in reply to a marketing text stops all marketing texts and calls from Summit. One confirmation text is allowed if sent within 5 minutes and contains no marketing. Safe extra: also honor a clear opt-out made by phone or email. Florida: a STOP reply must stop texts within 15 days (501.059(10)(c)).

### L1. State license numbers: NOT FOUND (lookups blocked)

- NMLS Consumer Access (company 1790749): the record sits behind a terms-of-use checkbox and a human-verification test; an assistant may not complete that. Alan must open it in a browser.
- Utah DRE lookup (secure.utah.gov/llv): search form needs a browser session; no result by direct request.
- Florida OFR (real.flofr.gov): direct search URL returned 404; it is an interactive search.
- California DFPI: site search for 1790749 returned nothing; the licensee search is interactive.
- Texas SML and Idaho DOF send license lookups to NMLS.
- Web search found no public page tying a state license number to NMLS 1790749. No number was guessed.

### S1. Social media advertising (December 8, social review): settled rules

Full verdicts: `docs/social/reviews/2026-12-08-channels-and-assistant/legal.md`. Settled for every Summit social channel, company or personal:
- Any post promoting Summit's loans is an advertisement, on any account. Originators market only in Summit's name (Utah R162-2c-301a(1)(a)(i)); the principal lending manager reviews the advertising of Summit and its originators (R162-2c-301a(2)(a)(viii)).
- Texas: each ad carries the company name and NMLS ID, website, and the originator's name and NMLS ID; on social media the profile page may carry them (7 TAC 56.203(c), (e)). So every company and loan officer profile shows them.
- Idaho: NMLS ID "clearly displayed" on every ad (26-31-320); Summit's caption line meets it.
- Keep every social ad, in the medium published (video as video), at least **4 years** (Texas 3 years, 7 TAC 56.204; Utah 4-year records; Reg N 24 months; Florida 2 years).
- Reg Z 1026.24 trigger terms and Reg N apply to posts, captions, on-image words and speech alike.
- Equal Housing logo: required only of FDIC-supervised banks (12 CFR 338.3); for Summit it's a practice, text is enough.
- "Mortgage Advisor": no rule in the five states bars it; only for people with an active Summit-sponsored license (Utah 61-2c-301(2)(t)).
- California identification depends on the license type (L1): DRE needs the license ID in the opening section of streaming video (10 CCR 2773(a)(5)); CFL needs the unique identifier in the ad, or a link for 300-character ads (10 CCR 1550).
- Housing ads: Meta Special Ad Category (18 to 65+, all genders, 15-mile radius minimum, no ZIPs, no exclusions, no lookalikes); Google housing (no age, gender, parental or marital status or ZIP targeting).

### Wording changes the site needs (main session applies)

1. **`/disclosures/` and `/licensing/`, Texas notice** (and `docs/handoff/page-copy/disclosures.md`, `licensing.md`): replace both `policy-notice` paragraphs (the "CONSUMERS WISHING TO FILE A COMPLAINT…" paragraph and the "THE DEPARTMENT MAINTAINS A RECOVERY FUND…" paragraph) with SML's current figure, word for word:
   > TEXAS RESIDENTS: CONSUMERS WISHING TO FILE A COMPLAINT AGAINST A MORTGAGE COMPANY OR RESIDENTIAL MORTGAGE LOAN ORIGINATOR LICENSED IN TEXAS SHOULD SEND A COMPLETED COMPLAINT FORM TO THE DEPARTMENT OF SAVINGS AND MORTGAGE LENDING (SML): 2601 N. LAMAR BLVD., SUITE 201, AUSTIN, TEXAS 78705; TEL: 1-877-276-5550. INFORMATION AND FORMS ARE AVAILABLE ON SML'S WEBSITE: SML.TEXAS.GOV.

   Then replace the Texas `confirm` comment with a `launch-check` that Summit's Texas license is a mortgage company license (Finance Code ch. 156); this form is for mortgage companies. Source: SML download "Mortgage Company: Required Disclosure – Consumer Complaint Notice Posted on Websites (7 TAC §56.200(c))", page modified 2024-12-06, PDF read 2026-12-08: https://www.sml.texas.gov/download/mortgage-company-complaint-recovery-fund-notice/
2. **`/disclosures/#realtors`** (and page-copy `disclosures.md`): replace "Our agent tools and the agent portal help agents follow shared clients’ loans and run numbers. They aren’t offered in exchange for referrals." with:
   > Any licensed real estate agent can use our agent tools, whether or not they send us business. The agent portal shows a loan’s status only to the agent the borrower names. Neither is offered in exchange for referrals.

   Replace its `confirm` comment with `<!-- launch-check: agent tools open to any licensed agent; tool output carries Summit branding only (policy-notes C1) -->`.
3. **`/privacy-policy/#who-we-share-with`**, after the list of service providers (needed for 10DLC registration): add
   > We don’t sell or share your mobile number, or your consent to get texts, with anyone for their own marketing.

   (Reworded 2026-12-09 for readability at the editor's request; same meaning, legal checker PASS.)
4. **`/privacy-policy/`, Chat bullet**: at launch, name the AI provider: "…The provider uses [AI provider name] to write replies; neither may use your conversations to train AI models." Add `id="chat"` to that bullet, or point the pre-chat notice at `#who-we-share-with`.
5. **Chat widget** (when built): use the pre-chat notice in `chat-text-ai.md` section 1, not the opening message alone.
6. **Forms** (when built): use the consent texts below as finalized.
7. **(2026-12-09) `/privacy-policy/` tracking wording**: apply `tracking-legal-review.md` T8 (sale sentence, CRM bullet, vendor bullet, `#cookies` list and paragraph, LinkedIn opt-out link, call tracking) for the tools that launch; `/document-retention/` call-recordings line; Cookie settings GPC text in `dist/consent.mjs`.

## Still for counsel

Nothing open as of December 9, 2026 (tracking stack, the editor's fix-up, the copy-review items CR1–CR12 and the full-pass items FP1–FP7 reviewed; nothing new for counsel). Go back to counsel only if one of these happens:
- Summit wants to pay for agent-branded marketing, sign a marketing services agreement, or limit agent tools to referral partners (C1).
- Summit wants to call or text Texas numbers for marketing without checkbox consent (cold calls, bought leads), or rely on a Texas exemption other than consent (C3).
- The chat vendor can't keep the message box closed until Start chat is clicked, or wants to use chats for its own purposes (C2).
- (Added 2026-12-09) Summit wants to send Google, Meta or LinkedIn hashed contact lists, enhanced-conversion user data or loan-stage conversions. Question to ask: "Do each platform's data terms meet 12 CFR 1016.13(a)(1)(ii), and must a Reg P initial notice reach a lead before its hashed email or loan status goes to the platform?" (T5)
- (Added 2026-12-09) Summit wants Clarity unmasked anywhere or on signed-in pages, or call recording without the pre-call greeting (T1, T2), or crosses a CCPA threshold (T4).

## Rules cited

Checked December 7, 2026 unless marked otherwise.

| Rule | What it says (as used here) | Source |
|---|---|---|
| Reg Z 12 CFR 1026.24(d) | In a closed-end credit ad, stating a down payment amount or percentage, the number of payments or repayment period, a payment amount or a finance charge requires the down payment, the repayment terms and the APR (plus that it may increase, if so). Commentary: "Only 5% down" triggers; "no downpayment" and "monthly payments to suit your needs" don't. | [regulation](https://www.consumerfinance.gov/rules-policy/regulations/1026/24/), [commentary](https://www.consumerfinance.gov/rules-policy/regulations/1026/interp-24/) |
| Utah Code 61-2c-302 | Utah mortgage licensees keep records 4 years from the last of: final entry; payoff/end of servicing (if servicing); closing (if not). | [le.utah.gov, 2018 version](https://le.utah.gov/xcode/Title61/Chapter2C/C61-2c-S302_2018050820180508.html); current version not re-read |
| Utah Admin. Code R162-2c-301a | Originators market only in the sponsoring entity's name; principal lending manager reviews advertising. No NMLS-in-ads clause found. | [Cornell LII](https://www.law.cornell.edu/regulations/utah/Utah-Admin-Code-R162-2c-301a) |
| 7 TAC 56.200 (Texas, eff. 11/23/2024; replaced 7 TAC 80.200) | Mortgage company posts SML's current complaint notice on each website (home page, or a page linked from it); NMLS ID and name on correspondence. | [Cornell LII](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-200); [SML form page](https://www.sml.texas.gov/download/mortgage-company-complaint-recovery-fund-notice) (form updated 12/6/2024, not downloadable here) |
| Idaho Code 26-31-320 | NMLS unique identifier shown on applications, solicitations and ads, including websites. | [legislature.idaho.gov](https://legislature.idaho.gov/statutesrules/idstat/title26/t26ch31/sect26-31-320/) |
| Fla. Stat. 494.00165 | No misleading ads; an advertised rate must say it could change; keep ad samples 2 years. | [flsenate.gov](https://www.flsenate.gov/Laws/Statutes/2026/494.00165) |
| FTC Safeguards Rule, 16 CFR 314.4 | Written program; disposal no later than 2 years after last use unless needed or required; FTC notice for 500+ consumer events. | [Cornell LII](https://www.law.cornell.edu/cfr/text/16/314.4) |
| Reg B 12 CFR 1002.12(b) | Creditors keep application records 25 months after notice of action. | [CFPB](https://www.consumerfinance.gov/rules-policy/regulations/1002/12/) |
| Reg Z 12 CFR 1026.25 | 2 years general; loan originator compensation records 3 years. | [CFPB](https://www.consumerfinance.gov/rules-policy/regulations/1026/25/) |
| Reg P 12 CFR 1016.4, .14, .15 | Initial notice by the time the customer relationship starts; no opt-out for processing/servicing or with the consumer's consent or direction. | [CFPB](https://www.consumerfinance.gov/rules-policy/regulations/1016/15/) |
| Utah Consumer Privacy Act, 13-61-102 | $25M revenue **and** 100,000 Utah consumers (or 25,000 and 50% from data sales); excludes GLBA financial institutions. | [le.utah.gov](https://le.utah.gov/xcode/Title13/Chapter61/C13-61-S102_2026050620270101.html) |
| CCPA | Business = $26.625M+ revenue (2025), or 100,000+ CA consumers' data bought/sold/shared, or 50%+ revenue from it. | [CPPA FAQ](https://cppa.ca.gov/faq.html) |
| TCPA 47 CFR 64.1200(f)(9) | Prior express written consent: signed (e-sign OK) agreement naming the number, with a clear disclosure, not a condition of purchase. | [Cornell LII](https://www.law.cornell.edu/cfr/text/47/64.1200) |
| CAN-SPAM 15 U.S.C. 7704 | Opt-out honored within 10 business days; ad identification, opt-out notice and physical postal address. | [Cornell LII](https://www.law.cornell.edu/uscode/text/15/7704) |
| Utah AI Policy Act, 13-77-103 | Regulated occupations disclose generative AI at the start of "high-risk" interactions. | Summary only (earlier session); text not read |
| RESPA Section 8, 12 CFR 1024.14 | No thing of value for referrals; agreement can be inferred from a pattern; normal promotional activity allowed if not conditioned on referrals and not defraying the referrer's expenses ((g)(1)(vi)). | [CFPB](https://www.consumerfinance.gov/rules-policy/regulations/1024/14/), [RESPA FAQs](https://consumerfinance.gov/compliance/compliance-resources/mortgage-resources/real-estate-settlement-procedures-act/real-estate-settlement-procedures-act-faqs) (2026-12-08) |
| FCC revocation rules, 47 CFR 64.1200(a)(10)-(12) (91 FR 67214, eff. 11/25/2026) | Caller may designate a reply-text method (7 standard words) as the exclusive opt-out if disclosed in each text; otherwise any reasonable method; honor within 10 business days; opt-out from a marketing text covers all marketing; confirmation text within 5 minutes. | [eCFR](https://www.ecfr.gov/current/title-47/chapter-I/subchapter-B/part-64/subpart-L/section-64.1200) (version current to 2026-12-01, read 2026-12-08); [Federal Register](https://www.federalregister.gov/documents/2026/10/26/2026-21821/enhancing-the-ability-of-consumers-to-control-the-robocalls) |
| Florida FTSA 501.059; Telemarketing Act 501.616(6) | Texts are "telephonic sales calls"; checkbox counts as signature; STOP then 15 days before suit; 8 a.m.–8 p.m. and 3 calls per 24 hours on the same subject, which apply even to exempt sellers (501.604). | [501.059](https://www.flsenate.gov/Laws/Statutes/2026/501.059), [501.616](https://www.flsenate.gov/Laws/Statutes/2026/501.616), [501.604](https://www.flsenate.gov/Laws/Statutes/2026/501.604) (2026-12-08) |
| Fla. Stat. 934.03(2)(d) | Interception lawful when all parties have given prior consent. | [flsenate.gov](https://www.flsenate.gov/Laws/Statutes/2026/934.03) (2026-12-08) |
| Tex. Bus. & Com. Code ch. 302, 304; AG Op. KP-0540 | See `chat-text-ai.md` section 3. | [ch. 302](https://tcss.legis.texas.gov/resources/BC/htm/BC.302.htm), [KP-0540](https://www.texasattorneygeneral.gov/sites/default/files/opinion-files/opinion/2026/kp-0540.pdf) (2026-12-08) |
| Utah Code 13-26 (Telephone Fraud Prevention Act, renumbered 5/6/2026); Idaho Code 48-1001 to -1010 | See `chat-text-ai.md` section 3. | [le.utah.gov](https://le.utah.gov/xcode/Title13/Chapter26/13-26.html), [legislature.idaho.gov](https://legislature.idaho.gov/statutesrules/idstat/title48/t48ch10/) (2026-12-08) |
| 7 TAC 56.203, 56.204 (Texas advertising) | Ads (social posts included) show company name and NMLS ID, website, originator name and NMLS ID; social media may use the profile page; ads kept 3 years in original medium. | [56.203](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-203), [56.204](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-204) (2026-12-08) |
| Reg N, 12 CFR 1014.5 | Keep commercial communications and marketing materials 24 months. | [Cornell LII](https://www.law.cornell.edu/cfr/text/12/1014.5) (2026-12-08) |
| 10 CCR 1550 (CFL), 10 CCR 2773 (DRE) | CFL: unique identifier in mortgage ads; 300-character electronic ads may link. DRE: license ID on first-contact materials, including the opening of streaming video. | [1550](https://law.cornell.edu/regulations/california/10-CCR-1550), [2773](https://www.law.cornell.edu/regulations/california/10-CCR-2773) (2026-12-08) |
| Utah Code 61-2c-301(2)(l), (t) | No false or misleading advertising; no presenting an unlicensed person as able to originate. | [le.utah.gov](https://le.utah.gov/xcode/Title61/Chapter2C/C61-2c-S301_2025050720250507.html) (2026-12-08) |
| Cal. Penal Code 631, 632, 632.7, 637.2 | All-party consent to read contents in transit (631), record confidential communications (632) or any call involving a cell/cordless phone (632.7); $5,000 per violation, no actual damages needed (637.2). | [public.law copies](https://california.public.law/codes/ca_penal_code_section_632.7) (2026-12-09; leginfo 403) |
| Popa v. Microsoft, 153 F.4th 784 (9th Cir. 2025) | No federal standing for session replay of non-sensitive browsing; may differ for sensitive financial information. | Opinion excerpts (2026-12-09) |
| Reg P 12 CFR 1016.13 | Service-provider exception (incl. marketing own products) needs the initial notice and a contract limiting the provider's use. | [CFPB](https://www.consumerfinance.gov/rules-policy/regulations/1016/13/) (2026-12-09) |
| Meta Business Tools Terms (eff. 11/3/2025) | 1.h(iv) no financial information; 3.c notice on each pixel page linking to opt-out explanation. | [facebook.com](https://www.facebook.com/legal/technology_terms) (2026-12-09) |
| Fla. Stat. 501.702(9)(a)5 | Florida privacy law controller: over $1 billion global revenue. | [flsenate.gov](https://m.flsenate.gov/Statutes/501.702) (2026-12-09) |
| 7 TAC 56.200(c) website notice (current SML figure) | Wording in "December 8 review", change 1. | [SML download](https://www.sml.texas.gov/download/mortgage-company-complaint-recovery-fund-notice/) (PDF read 2026-12-08) |

## Not verified

- Summit's state license numbers and California license type: open https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/1790749 in a browser (it needs a person to pass its check) and copy them into `/licensing/` and `/disclosures/`. Retried 2026-12-08: blocked (L1).
- Summit's Texas license is a mortgage company license (the 56.200(c) form is for mortgage companies): check on the same NMLS record. The form wording itself was verified 2026-12-08.
- (2026-12-09) Whether HUD Handbook 4000.1 still requires HECM ads to say they're "not from HUD or FHA", and whether that reaches a broker. Mortgagee Letter 2014-10 (read in full) had the rule for approved mortgagees but is superseded by the handbook. The HECM part of the current version, Update 18 (August 12, 2026), was too large to open. Not a requirement unless that text says so. How to close it: `2026-12-09-full-pass-gates.md`, "HECM ads".
- Summit has used the name "Summit Home Loans" for at least two years (matters only for the Texas and Florida current/former-customer exemptions, which Summit doesn't need to rely on).
- Javier v. Assurance IQ and Cal. Penal Code 631: read from law-firm summaries; the opinion and leginfo page weren't opened (leginfo returned 403).
- California SB 690 final text: read from law-firm reports, not the chaptered bill.
- California advertising rule for Summit's license type (DRE license ID in ads, or the California Financing Law wording): check once the license type is known.
- Texas and Florida consumer privacy laws exempt GLBA financial institutions or apply only above Summit's size: read Tex. Bus. & Com. Code ch. 541 and Fla. Stat. 501.701-.722.
- Record periods for Idaho, California, Texas and Florida licensees are no longer than 4 years.
- Utah Code 61-2c-302: confirm no version later than 2018.
- `/first-time-buyers/` cash calculator loads with example values; confirm they don't display a down payment percentage as an ad would.
- Homepage design options (`/homepage-options/bento/`, `/swiss/`) still show "$3,344"; not owned by this pass and not in the production sitemap.

## Consent text for forms

Use these as written. Each checkbox starts unchecked and is separate from the submit button. Don't make text consent a condition of sending the form or of any loan. Store the exact text shown, the date and time, the page, the phone or email, and the IP address with each consent; keep it 5 years after the last message sent under it.

### Contact form
> By sending this form, you agree that Summit Home Loans LLC may contact you by phone or email about your question. See our [Privacy Policy](/privacy-policy/).
>
> ☐ Text me about my question at the number above. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help. Not required to get any service. [Disclosures](/disclosures/#text-messages)
>
> ☐ Text me about my loan at the number above: appointments, document requests and loan updates. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help. Not required to get any service. [Disclosures](/disclosures/#text-messages)

### Quote or document upload
> Upload only documents that are yours to share. Please black out Social Security numbers and full account numbers. Files are encrypted and stored securely, and only people who need them to work on your loan can see them. Uploading doesn't start an application or lock a rate. We keep uploads as described in our [document retention summary](/document-retention/).
>
> ☐ I agree that Summit Home Loans LLC may review these documents and contact me about them by phone or email.

### Newsletter
> ☐ Email me mortgage news and rate updates from Summit Home Loans LLC. You can unsubscribe from any email. See our [Privacy Policy](/privacy-policy/).

### Text messages (marketing, separate checkbox) — final, 2026-12-08 (C4); not on any form at launch (Alan, 2026-12-09)
> ☐ I agree that Summit Home Loans LLC may send me marketing text messages, including rate updates and news, at the number above, using automated technology. Agreeing isn't required to buy anything or get a loan. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help. [Terms](/terms-and-conditions/#messages) · [Privacy](/privacy-policy/#your-choices)

Rules that go with it: the box sits next to the phone field it refers to; the form can be sent with it unchecked; keep the consent record above; texts only 8 a.m.–8 p.m. recipient time and no more than 3 marketing texts in 24 hours (Fla. Stat. 501.616(6)); every marketing text ends "Reply STOP to opt out"; treat stop, quit, end, revoke, opt out, cancel and unsubscribe as opt-outs of all marketing texts (47 CFR 64.1200(a)(10)); "rate updates" in a text are ads, so no rate or payment figure without the full Regulation Z disclosure.

### Chat opening message
> Hi, I'm Summit's automated assistant. I use AI, I can be wrong, and I can't give advice, quotes or loan decisions. Please don't share your Social Security number or account numbers. Type "person" any time to reach our team. We keep chats as described in our [disclosures](/disclosures/#chat).
