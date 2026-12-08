# Policy pages: notes, open items and consent text

**Draft for review by counsel.** Nothing here or on the policy pages is legal advice. Written December 7, 2026 for the private preview (v43). None of the features below is live yet: document upload, Realtor login, ARIVE links, LoanBaseCamp, HighLevel forms/newsletter/texts, AI chat, Google reviews widget, analytics.

## Pages

| Route | Status | Copy |
|---|---|---|
| `/privacy-policy/` | Rewritten | `docs/handoff/page-copy/privacy-policy.md` |
| `/terms-and-conditions/` | Rewritten | `docs/handoff/page-copy/terms-and-conditions.md` |
| `/disclosures/` | New | `docs/handoff/page-copy/disclosures.md` |
| `/document-retention/` | New | `docs/handoff/page-copy/document-retention.md` |
| `/accessibility/` | New | `docs/handoff/page-copy/accessibility.md` |
| `/licensing/` | Direct NMLS company link and links to the new pages | unchanged text |

- No separate cookie policy page: the site sets no cookies today and the planned set is small, so cookies are a section of the Privacy Policy. Add a page only if a consent banner with categories is adopted.
- The site-wide footer still links only Privacy, Terms and Licensing. Someone who owns the shared footer should add Disclosures and Accessibility (and `sitemap.xml` / `/sitemap/` / `llms.txt` need the three new routes; `llms.txt` still has the old privacy description). The new pages are linked from each policy page's "Related policies" row.
- Every statement that depends on a vendor, setting or decision not yet made has an HTML comment `<!-- confirm: ... -->` next to it. Find them with `grep -rn "confirm:" dist/privacy-policy dist/terms-and-conditions dist/disclosures dist/document-retention dist/accessibility`.

## Open "confirm" items

### Privacy Policy
1. Remove or reword the section for any feature that isn't live on the day the policy is published.
2. GLBA consumer privacy notice: current text, whether Summit shares in any way that needs an opt-out, and whether to post it on the site.
3. Agent sign-in: which vendor hosts it and how passwords are stored.
4. No ad pixels or data sharing that a state law would treat as a "sale" or targeted advertising.
5. HighLevel: account owned by Summit, data location, subprocessors.
6. ARIVE: what the agent portal shows and how borrower consent to share loan status with the agent is captured.
7. Upload vendor: encryption in transit and at rest, staff access roles.
8. LoanBaseCamp: whether any borrower information enters it.
9. Chat: vendor, AI model provider, contract term that conversations aren't used for training.
10. Hosting and analytics tool (GA4 planned, launch decision D7).
11. Google reviews widget: vendor and whether it sets cookies.
12. Analytics cookie names, retention setting, and whether a consent banner is used.
13. "No advertising or cross-site tracking cookies" still true after HighLevel, chat and reviews scripts are added.
14. Global Privacy Control handling is built before analytics goes live.
15. Written information security program exists; encryption and MFA claims match each vendor.
16. Counsel confirms Summit is under the UCPA and CCPA thresholds in every licensed state.

### Terms and Conditions
17. Sample-pricing wording, once launch decision D2 (live vs sample pricing) is made.
18. Who can get an agent account and how it's approved.
19. ARIVE and LoanBaseCamp are the providers at launch.
20. Liability cap ($100 placeholder) and wording.
21. Venue in Davis County courts.

### Disclosures
22. License type and states (launch plan lists UT, ID, FL, TX, CA), state license numbers, and required state notices, including the Texas SML complaint notice.
23. Third-party list matches what is actually linked at launch.
24. RESPA Section 8 review of free agent tools and the agent portal.
25. No affiliated business arrangement (if there is one, an AfBA disclosure is required).
26. Chat hours and human handoff method.
27. Text wording matches the registered 10DLC campaign.
28. Regulator name and contact for each licensed state.

### Document retention
29. 12 months for uploads that never become a loan file.
30. Summit doesn't service loans; Utah's 4-year period is the longest that applies; lender-held records are the lender's.
31. 2-year cleanup of contact records can be set up in HighLevel.
32. Chat vendor supports 12-month deletion.
33. 5 years for consent records.
34. 90-day deletion after an agent account closes.
35. GA4 data retention setting (2 or 14 months).
36. Backup roll-off period for each vendor.

### Accessibility
37. Whether a WCAG audit has been done (page says "aim to" meet WCAG 2.2 AA).
38. Check every calculator and image before publishing the "What we do" claims.
39. Caption status of embedded videos and PDF tagging.
40. 5-business-day response commitment.

## Rules cited

Checked December 7, 2026 unless marked "not checked".

| Rule | What it says (as used here) | Source |
|---|---|---|
| Utah Code 61-2c-302 | Utah mortgage licensees keep required records 4 years from the last of: final entry on the loan; payoff/end of servicing (if servicing); closing (if not servicing). | [le.utah.gov, version effective 5/8/2018](https://le.utah.gov/xcode/Title61/Chapter2C/C61-2c-S302_2018050820180508.html). Confirm no later version. |
| Utah Admin. Code R162-2c-302 | Entity keeps records for the 61-2c-302 period; a 2023 change points disposal to R162-2f-302. | [Cornell LII](https://www.law.cornell.edu/regulations/utah/Utah-Admin-Code-R162-2c-302). Summary from search results; text not read. |
| FTC Safeguards Rule, 16 CFR 314.4(c)(6) | Secure disposal of customer information no later than 2 years after last use, unless needed for business, required by law, or not feasible. | [Cornell LII](https://www.law.cornell.edu/cfr/text/16/314.4) |
| 16 CFR 314.4(j) | Notify the FTC within 30 days of discovering a notification event involving 500+ consumers. | same |
| Regulation B, 12 CFR 1002.12(b) | Creditor keeps application records 25 months after notice of action taken. | [Cornell LII](https://www.law.cornell.edu/cfr/text/12/1002.12) |
| Regulation Z, 12 CFR 1026.25(a), (c)(2) | Creditors: 2 years general. Loan originator organizations: compensation records and agreements 3 years after each receipt or payment. | [Cornell LII](https://www.law.cornell.edu/cfr/text/12/1026.25) |
| Utah Consumer Privacy Act, Utah Code 13-61-102 | Applies only with $25M+ annual revenue **and** 100,000+ Utah consumers (or 25,000+ and 50%+ revenue from selling data). Doesn't apply to GLBA financial institutions or GLBA-covered data. Version effective 1/1/2027 (amended 2026). | [le.utah.gov](https://le.utah.gov/xcode/Title13/Chapter61/C13-61-S102_2026050620270101.html) |
| Utah AI Policy Act, Utah Code 13-77-103 (SB 226, 2025; effective 5/7/2025; sunset extended to July 2027 by SB 332) | Licensed (regulated) occupations must prominently disclose generative AI in "high-risk" interactions (e.g. collecting sensitive personal or financial data, personalized advice relied on for significant decisions). Safe harbor if the AI discloses it's nonhuman at the start. | [SB 226 enrolled](https://le.utah.gov/Session/2025/bills/enrolled/SB0226.pdf); [Perkins Coie summary](https://perkinscoie.com/insights/update/new-utah-ai-laws-change-disclosure-requirements-and-identity-protections-target). Section text not read (PDF unreadable). |
| TCPA, 47 U.S.C. 227; 47 CFR 64.1200 | Prior express written consent for automated marketing texts. FCC consent-revocation rules: "revoke all" delayed, then narrowed by an order adopted 9/30/2026, reported effective 11/25/2026. | [FCC DA 26-12](https://docs.fcc.gov/public/attachments/DA-26-12A1.pdf); [Troutman summary](https://www.troutman.com/insights/fcc-revises-tcpa-revocation-of-consent-rules-that-were-set-to-go-into-effect-in-january/). Effective date from secondary sources only. |
| CAN-SPAM, 15 U.S.C. 7701; 16 CFR 316 | Unsubscribe in every commercial email, honored within 10 business days; physical address. | Not checked this session. |
| GLBA privacy (Regulation P, 12 CFR 1016) | Initial and annual privacy notices to customers; opt-out before sharing NPI with nonaffiliated third parties outside exceptions. | Not checked this session. |
| HMDA (Regulation C, 12 CFR 1003) | Brokers that don't make the credit decision generally don't report; the lender does. | Not checked this session; listed as N/A pending counsel. |
| Utah Code 13-44 (Protection of Personal Information Act) | Breach notice and destruction of records with personal information. | Not checked this session. |
| RESPA Section 8, 12 U.S.C. 2607; 12 CFR 1024.14 | No fee, kickback or thing of value for referrals of settlement business. | Not checked this session. |

## What a lawyer should check

1. **Agent access to loan status (GLBA).** Showing a borrower's loan status to their Realtor through ARIVE is sharing nonpublic personal information with a nonaffiliated party. Needs documented borrower consent or a valid exception.
2. **Free agent tools (RESPA Section 8).** LoanBaseCamp tools, saved scenarios and portal access given free to Realtors could be a "thing of value" tied to referrals. Review against CFPB guidance; decide whether agents pay or access is limited to shared transactions.
3. **AI chat (Utah AIPA and UDAP).** Mortgage chat likely counts as "high-risk". The disclosure must show at the start of every chat, not only on this page. Check chat recording and vendor monitoring under wiretap laws for out-of-state visitors (e.g. California).
4. **Retention periods.** Whether Summit is a Reg B "creditor" for record-keeping, the current 61-2c-302 / R162-2c-302 / R162-2f-302 text, and the proposed periods (12 months for stray uploads, 2 years CRM, 12 months chat, 5 years consent).
5. **TCPA/text consent.** Wording below, current FCC revocation rules, Utah and other state telephone solicitation laws, quiet hours.
6. **State licensing notices.** Each licensed state's required website disclosures (Texas SML notice, California license ID, Idaho, Florida).
7. **UCPA/CCPA.** Confirm thresholds aren't met; decide whether the voluntary rights section stays.
8. **Terms.** Liability cap, venue, enforceability of browsewrap acceptance; whether agent accounts need clickwrap.
9. **Equal housing statement** and whether to add the EHO logo.

## Consent text for forms

Use these as written. Each checkbox starts unchecked and is separate from the submit button. Don't make text consent a condition of sending the form. Store the exact text shown, the date and time, the page, the phone or email, and the IP address with each consent.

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
