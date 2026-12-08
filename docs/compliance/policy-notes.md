# Policy pages: notes, status of review items and consent text

**Draft for review by counsel.** Nothing here or on the policy pages is legal advice. Written December 7, 2026 for the private preview (v43); review pass the same day, after Alan confirmed Summit Home Loans LLC (NMLS #1790749) is licensed in Utah, Idaho, California, Texas and Florida. None of these features is live yet: document upload, Realtor login, ARIVE links, LoanBaseCamp, HighLevel forms/newsletter/texts, AI chat, Google reviews widget, analytics.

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
  - `<!-- confirm: ... -->` still needs someone: license numbers, the current Texas form, and the RESPA counsel item. `grep -rn "confirm:" dist`
  - `<!-- launch-check: ... -->` is a fact Alan (or whoever sets up the vendor) checks on launch day; no lawyer needed. `grep -rn "launch-check:" dist`

## Status of review items

**Totals: 13 RESOLVED, 37 RESOLVED-BUSINESS, 2 COUNSEL.**

- **RESOLVED**: settled by a well-established rule, checked against the official source on December 7, 2026; the page or doc was fixed.
- **RESOLVED-BUSINESS**: Summit's own choice, not a legal question. The conservative industry default was applied; Alan can change it. Rows marked *launch fact* are a setting or vendor detail Alan confirms on launch day (the page carries a `launch-check` comment).
- **COUNSEL**: genuinely needs a lawyer; the question to ask is given.

### Privacy Policy

| # | Item | Status | What changed / decision | Source (checked 2026-12-07 unless noted) |
|---|---|---|---|---|
| 1 | Remove sections for features not live | RESOLVED-BUSINESS (launch fact) | Page already says unlaunched features collect nothing; remove or reword each section on publish day. | — |
| 2 | GLBA consumer privacy notice | RESOLVED | Initial notice is due no later than when the customer relationship starts (loan origination); no rule requires posting it on the website, so it isn't. An opt-out is only needed for sharing outside the Reg P exceptions; Summit's default is no such sharing, so no opt-out. Page text unchanged; comment removed. Use the Reg P model form for the notice given at application. | [12 CFR 1016.4](https://www.consumerfinance.gov/rules-policy/regulations/1016/4/), [1016.14](https://www.consumerfinance.gov/rules-policy/regulations/1016/14/), [1016.15](https://www.consumerfinance.gov/rules-policy/regulations/1016/15/) |
| 3 | Agent sign-in vendor, password storage | RESOLVED-BUSINESS (launch fact) | — | — |
| 4 | No ad pixels or "sale"/targeted-ad sharing | RESOLVED-BUSINESS (launch fact) | Decision: no ad pixels, no visitor-identification tools, no data sales. Check scripts at launch. | — |
| 5 | HighLevel owner, data location, subprocessors | RESOLVED-BUSINESS (launch fact) | Account must be Summit-owned (AGENTS.md rule 2). | — |
| 6 | ARIVE agent portal: borrower consent to share status | RESOLVED | Showing a borrower's status to their agent is allowed with the borrower's consent or direction (Reg P exception); record the borrower's direction before the agent sees anything. Comment updated to say so. | [12 CFR 1016.15(a)(1)](https://www.consumerfinance.gov/rules-policy/regulations/1016/15/) |
| 7 | Upload vendor encryption, access roles | RESOLVED-BUSINESS (launch fact) | — | — |
| 8 | LoanBaseCamp: any borrower data | RESOLVED-BUSINESS (launch fact) | Default: no borrower data in agent tools. | — |
| 9 | Chat vendor, model provider, no-training term | RESOLVED-BUSINESS (launch fact) | Recording/wiretap question split out as C2 below. | — |
| 10 | Host and analytics tool | RESOLVED-BUSINESS (launch fact) | — | — |
| 11 | Reviews widget vendor, cookies | RESOLVED-BUSINESS (launch fact) | — | — |
| 12 | Analytics cookies, retention, consent banner | RESOLVED-BUSINESS (launch fact) | Default: no banner while analytics is aggregate-only and GPC is honored. | — |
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
| 22 | License type, states, numbers, state notices | RESOLVED (numbers pending) | State list with each licensing agency added to `/licensing/` and `/disclosures/`; Texas complaint and recovery fund notice added to both (`/licensing/` is linked from the home page footer, as Texas requires). Idaho requires the NMLS identifier on websites: shown in the footer of every page. License numbers **not found**: NMLS Consumer Access couldn't be opened (no browser tab available; automated fetch refused, 403). Pages say "see NMLS Consumer Access" with a `confirm` comment. California license type not stated for the same reason. | [7 TAC 56.200](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-200) (website notice, eff. 11/23/2024); notice text from [SML's official figure](https://www.sml.texas.gov/wp-content/uploads/2021/07/rmlo_80_200_b_recovery_fund_notice.pdf); [Idaho Code 26-31-320](https://legislature.idaho.gov/statutesrules/idstat/title26/t26ch31/sect26-31-320/); regulator sites below |
| 23 | Third-party list matches launch | RESOLVED-BUSINESS (launch fact) | — | — |
| 24 | RESPA Section 8: free agent tools and portal | **COUNSEL** | See C1. Page keeps its `confirm` comment. | — |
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
| E7 | TCPA consent wording | RESOLVED | The consent texts below are separate, unchecked, not a condition of purchase, and name the seller and number, as "prior express written consent" requires. Conservative practice (business): treat any reasonable "stop" as stopping all texts, honor within 10 business days at most, text only 8 a.m.–8 p.m. recipient time, no more than 3 texts in 24 hours (Florida Telephone Solicitation Act, not re-read). | [47 CFR 64.1200(f)(9)](https://www.law.cornell.edu/cfr/text/47/64.1200) |
| E8 | Utah AI disclosure for chat | RESOLVED-BUSINESS | The chat opening message below discloses AI at the start of every chat; keep it when chat launches. | Utah Code 13-77-103 (summary only; text not read) |
| E9 | Chat recording and vendor access | **COUNSEL** | See C2. | — |
| E10 | Browsewrap vs clickwrap | RESOLVED-BUSINESS | Site terms stay browsewrap; agent accounts use clickwrap (item 18). | — |
| E11 | HMDA | RESOLVED-BUSINESS | Treated as the lender's report, since the lender makes the credit decision. Not re-read this session. | 12 CFR 1003 (not checked) |
| E12 | Reviews (FTC) | RESOLVED-BUSINESS | Ask every closed client the same way, no incentive, no review gating (growth doc). | 16 CFR 465 (not checked) |

## Still for counsel

1. **C1. Free agent tools, agent portal and co-marketing (RESPA Section 8).** Ask: "Are LoanBaseCamp tools, saved scenarios and ARIVE portal access, given free to Realtors, a 'thing of value' for referrals under 12 U.S.C. 2607 and 12 CFR 1024.14? If so, what structure (agent pays fair market value, or access limited to shared transactions) makes them safe, and does the same apply to share links and co-branded pages?" Why a lawyer: this turns on facts and CFPB enforcement posture, not a bright-line rule.
2. **C2. Chat recording and vendor access (before chat launches).** Ask: "Does recording chat sessions, and letting the chat vendor and its AI provider process them, need consent beyond our opening message under California's Invasion of Privacy Act and other two-party-consent wiretap laws, for visitors outside Utah?" Why a lawyer: active litigation area with unsettled case law.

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
| RESPA Section 8 | No fee, kickback or thing of value for referrals. | Not checked this session |

## Not verified

- Summit's state license numbers and California license type: open https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/1790749 and copy them into `/licensing/` and `/disclosures/`.
- Current Texas website notice wording under 7 TAC 56.200(c): download SML's form (updated 12/6/2024) and compare word for word; also confirm Summit's Texas license is a mortgage company license.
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
> ☐ Text me about my question at the number above. Message frequency varies. Message and data rates may apply. Reply STOP to stop, HELP for help. Not required to get any service. [Disclosures](/disclosures/#text-messages)

### Quote or document upload
> Upload only documents that are yours to share. Please black out Social Security numbers and full account numbers. Files are encrypted and only Summit staff can open them. Uploading doesn't start an application or lock a rate. We keep uploads as described in our [document retention summary](/document-retention/).
>
> ☐ I agree that Summit Home Loans LLC may review these documents and contact me about them by phone or email.

### Newsletter
> ☐ Email me Summit's mortgage news and rate updates. You can unsubscribe from any email. See our [Privacy Policy](/privacy-policy/).

### Text messages (marketing, separate checkbox)
> ☐ I agree that Summit Home Loans LLC may send me marketing text messages, including rate updates and news, at the number above. Texts may be sent by automated technology. Agreeing isn't required to buy anything or get a loan. Message frequency varies. Message and data rates may apply. Reply STOP to stop, HELP for help. [Terms](/terms-and-conditions/#messages) · [Privacy](/privacy-policy/#your-choices)

### Chat opening message
> Hi, I'm Summit's automated assistant. I use AI, I can be wrong, and I can't give advice, quotes or loan decisions. Please don't share your Social Security number or account numbers. Type "person" any time to reach our team. We keep chats as described in our [disclosures](/disclosures/#chat).
