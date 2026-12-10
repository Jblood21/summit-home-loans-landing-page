# Tracking stack: legal review (GTM, session recording, call tracking, ad pixels)

**Legal checker, December 9, 2026.** Working answers with sources, not legal advice; the checker is not Summit's lawyer. Covers Alan's direction of 2026-12-09: Google Tag Manager, session recording, LinkedIn, call tracking, Meta and other ad tags on the lead-gen and nurture site. Summit Home Loans LLC, NMLS #1790749, licensed in UT, ID, CA, TX, FL. Nothing here is live: every tool stays off while its ID is empty. Keeps the City Creek method (tags load on page open, no banner, footer "Cookie settings", GPC honored) and the risks Alan already accepted in `launch-legal-review.md` section 5 (pixels loading before consent; the form-sent lead signal under Reg P).

Practices listed under a verdict are conditions: if one is dropped, that item goes back to counsel.

## Verdicts at a glance

| # | Question | Verdict | Gate |
|---|---|---|---|
| T1 | Session recording (Microsoft Clarity) without a banner | RESOLVED WITH SAFE PRACTICE | PASS WITH CHANGES (Strict masking, see conditions) |
| T2 | Call recording on tracking numbers and outbound calls | RESOLVED WITH SAFE PRACTICE | PASS WITH CHANGES (greeting below) |
| T3 | Dynamic number insertion vs licensed contact details | RESOLVED | PASS WITH CHANGES (scope limits) |
| T4 | Meta, LinkedIn, Google Ads, Microsoft Ads tags under state privacy laws | RESOLVED | PASS |
| T5 | Customer lists, enhanced conversions, loan-stage conversion uploads (Reg P) | RESOLVED WITH SAFE PRACTICE | BLOCK for list/PII uploads; PASS for on-site events |
| T6 | Platform policies (Meta, Google, LinkedIn) for a mortgage advertiser | RESOLVED | PASS WITH CHANGES (event and targeting limits) |
| T7 | Google Tag Manager | RESOLVED WITH SAFE PRACTICE | PASS WITH CHANGES (container controls) |
| T8 | Privacy policy `#cookies` and related lines | RESOLVED | PASS WITH CHANGES (wording below) |
| T9 | Is "Cookie settings" + GPC enough? | RESOLVED | PASS (extend to every new tool) |

## T1. Session recording (Microsoft Clarity): RESOLVED WITH SAFE PRACTICE

**Question.** Can Summit run session replay on page open with no banner, and does masking change the answer?

**Answer.** Yes, if Clarity runs in **Strict** masking mode and stays inside the existing opt-out. No statute or regulation in the five states names session replay or requires a banner for it. The only exposure is the all-party wiretap laws (California, Florida), and those reach the **contents** of a communication. With inputs and page text masked in the browser, Clarity never receives anything the visitor typed or the visitor's own loan figures, which takes away the contents element and the "sensitive financial information" fact the Ninth Circuit flagged.

**Rule.**
- Cal. Penal Code 631(a): reading or learning the contents of a message in transit "without the consent of all parties"; 637.2 gives $5,000 per violation, and actual damages are "not a necessary prerequisite" (637.2(c)).
- Popa v. Microsoft Corp., 153 F.4th 784 (9th Cir. Aug. 26, 2025), No. 24-14: no Article III standing for a Clarity replay of clicks, mouse movements and pages; the court noted the result could differ for "sensitive medical or financial information". Federal standing only: a California state-court suit is not bound by it.
- Capability test: some federal courts treat a vendor that can use the data for its own purposes as a third-party eavesdropper (Ambriz v. Google, N.D. Cal. No. 23-cv-05437, order of Feb. 10, 2025). Microsoft says it may use Clarity data for its own products and advertising (its sample disclosure: "we and Microsoft can collect and use this data"), so masking, not the vendor's role, is what keeps Summit safe.
- Florida 934.03: session-replay claims were dismissed where the recordings held no contents (Goldstein v. Costco Wholesale Corp., No. 21-cv-80601, S.D. Fla. Sept. 9, 2021); pixel claims carrying a "substantive message" survived (W.W. v. Orlando Health, No. 6:24-cv-1068, M.D. Fla. Mar. 6, 2025, health data).
- Clarity: "Content in the input boxes is masked in all modes"; masked content is "never uploaded to Clarity". Strict mode masks all page text.
- California Penal Code 632.7 covers recording calls between telephones (cellular/cordless); it is a call-recording rule (T2), not a website rule.

**Conditions (Summit must keep all):**
1. Clarity masking mode = **Strict** for the whole project. No `data-clarity-unmask` anywhere and no "unmask" selectors in the Clarity settings.
2. Clarity loads only when the consent state is `on` (never under GPC or after "Turn off" in Cookie settings), like the other tags.
3. Clarity's Microsoft Advertising and Google Analytics integrations stay off.
4. Not on `/admin`, the rate service admin, any signed-in agent or borrower page, or inside the chat widget (C2 condition 1: nothing captured before Start chat; masked inputs meet it).
5. The privacy policy names Clarity and links the Microsoft Privacy Statement (T8).

**Back to counsel if** Summit wants unmasked text or inputs, or recording on signed-in pages.

**Sources (checked 2026-12-09):** [Cal. Penal Code 631](https://california.public.law/codes/ca_penal_code_section_631), [637.2](https://california.public.law/codes/ca_penal_code_section_637.2) (public.law copies; leginfo and Justia returned 403); [Popa v. Microsoft, 9th Cir. opinion PDF](https://cdn.ca9.uscourts.gov/datastore/opinions/2025/08/26/24-14.pdf) (PDF would not render; quotes taken from the excerpts in [Goldman's blog](https://blog.ericgoldman.org/archives/2025/08/ninth-circuit-dismisses-session-replay-lawsuit-popa-v-microsoft.htm)); Ambriz via [Goodwin](https://www.goodwinlaw.com/en/insights/publications/2025/02/alerts-practices-dpc-ftec-ai-voice-products-subject-to-california-invasion-of-privacy-claims) (order not opened); [Goldstein v. Costco, Justia docket](https://law.justia.com/cases/federal/district-courts/florida/flsdce/9:2021cv80601/589550/53/) (order not opened); W.W. v. Orlando Health via [Sidley](https://www.sidley.com/en/insights/newsupdates/2025/03/florida-federal-court-puts-floridas-security-of-communications-act-in-play-in-the); [Clarity masking](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking) and [Clarity privacy disclosure](https://learn.microsoft.com/en-us/clarity/setup-and-installation/privacy-disclosure) (both updated 2025-12-05). Clarity Terms of Use at clarity.microsoft.com/terms did not load (page rendered only its title); its EU-only consent clause is known from search snippets.

## T2. Call recording: RESOLVED WITH SAFE PRACTICE

**Question.** What is required to record calls to tracking numbers (and outbound calls) when callers may be in California or Florida?

**Answer.** Every recorded call needs a recording notice **before anyone speaks**, on inbound and outbound calls alike. Caller area codes don't reliably show where a person is, so apply it to all calls. Utah, Idaho and Texas are one-party states, but California and Florida law follows their residents (Kearney v. Salomon Smith Barney, 39 Cal. 4th 95 (2006), applied California law to a Georgia firm recording calls with California clients; not re-read this session).

**Rule.**
- Cal. Penal Code 632(a): recording a confidential communication needs consent of all parties; a call is not confidential where parties may reasonably expect it "may be overheard or recorded" (632(c)).
- Cal. Penal Code 632.7(a): recording a call involving a cellular or cordless phone "without the consent of all of the parties", with no confidentiality element. Smith v. LoanMe, Inc., 11 Cal. 5th 183 (2021): applies to a party to the call, in a suit against a lender (summaries; opinion not opened).
- Fla. Stat. 934.03(2)(d): lawful where all parties "have given prior consent" (read 2026-12-08).
- AI transcription or summaries by the phone vendor: the capability theory (Ambriz, T1) is aimed at exactly this. Naming transcription in the greeting brings it inside the caller's consent.

**Greeting (inbound, plays before the call connects to a person):**
> Thanks for calling Summit Home Loans. This call is recorded, and our phone provider may transcribe it.

**Outbound recorded calls:** the HighLevel recording announcement plays when the call is answered, or the advisor says first: "This is [name] with Summit Home Loans. This call is recorded." If neither can be guaranteed, outbound recording stays off.

**Conditions:** greeting on every tracking number and the main line if recorded; if a caller objects, stop recording (or call back on an unrecorded line); recordings kept in Summit's HighLevel account only, deleted no later than 2 years after last use unless needed for a loan file (16 CFR 314.4(c)(6)); no recording of calls that are transferred to a third party without re-announcing.

**Sources (checked 2026-12-09):** [Cal. Penal Code 632](https://california.public.law/codes/ca_penal_code_section_632), [632.7](https://california.public.law/codes/ca_penal_code_section_632.7) (public.law copy, verified current by the site 2026-12-07); Smith v. LoanMe via [Seyfarth](https://seyfarth.com/news-insights/california-supreme-courts-holds-that-recording-cell-phone-calls-without-consent-is-unlawful-and-subjects-recorders-to-class-action-exposure.html); [Fla. Stat. 934.03](https://www.flsenate.gov/Laws/Statutes/2026/934.03); [16 CFR 314.4](https://www.law.cornell.edu/cfr/text/16/314.4).

## T3. Dynamic number insertion (call tracking): RESOLVED

**Question.** Does showing a tracking number instead of Summit's main number break any licensing or advertising rule?

**Answer.** No. None of the five states' mortgage advertising rules requires a particular phone number in an ad or on a website; they require the company name and NMLS ID (shown in every footer) and, in Texas, the website. What the rules do forbid is misleading advertising, so every tracking number must truly reach Summit.

**Rule.**
- Texas 7 TAC 56.203(c): company name and NMLS ID, website, and the originator's name and NMLS ID; no phone or address requirement.
- Utah R162-2c-301a(1)(a)(i): market only in the sponsoring entity's name; contact information required only in for-sale-by-owner and brokerage co-ads ((1)(e)(iii)-(iv)).
- Fla. Stat. 494.00165: no required phone; bars "unfair, deceptive, or misleading advertising".
- Idaho Code 26-31-320: NMLS identifier on ads (in place). California 10 CCR 1550 / 2773: identifier or DRE license number (L1 still open), no phone.

**Conditions:**
1. Tracking numbers belong to Summit's own HighLevel account and ring Summit; a number shown next to an advisor's name rings that advisor or the Summit team. Never a number of The Mortgage Expert or Capital Financial Group.
2. DNI swaps only Summit's main number in marked page elements. It never touches regulator numbers (the Texas SML notice, the regulator list) and doesn't run on `/licensing/`, `/disclosures/`, `/privacy-policy/` or `/terms-and-conditions/`.
3. The DNI script follows the consent state: under GPC or "Turn off", the page shows the main number.
4. Ads keep their 4-year retention (S1) whatever number they show.

**Sources (checked 2026-12-09):** [7 TAC 56.203](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-203); [Utah R162-2c-301a](https://www.law.cornell.edu/regulations/utah/Utah-Admin-Code-R162-2c-301a); [Fla. Stat. 494.00165](https://www.flsenate.gov/Laws/Statutes/2026/494.00165). 12 CFR part 1008 (SAFE Act state licensing) not read this session; no ad-content rule in it is known to the checker.

## T4. Ad tags and state privacy laws (CCPA "sharing", TX, UT, FL, ID): RESOLVED

**Question.** Do Meta, LinkedIn, Google Ads (and Microsoft Ads UET) remarketing tags trigger an opt-out or consent duty under state privacy law?

**Answer.** Not for Summit at its size. Each comprehensive law either excludes Summit or sits above its thresholds. California's online privacy policy law applies regardless and is already met.

**Rule.**
- **California CCPA/CPRA:** applies only to a business with $26.625M+ revenue (effective Jan. 1, 2025), or that buys, sells or shares personal information of 100,000+ California consumers or households, or earns 50%+ of revenue from that. Remarketing tags are "sharing" (cross-context behavioral advertising), and the AG treated tracker-for-ads exchanges as a "sale" (Sephora settlement, Aug. 24, 2022, $1.2M). **Launch fact:** Alan confirms revenue under the threshold and that fewer than 100,000 California visitors a year reach the site (GA4, Users by region). If either ever changes: the current setup already fits the no-link route in 1798.135(b) and 11 CCR 7025(g) (GPC honored without a pop-up, and the Cookie settings panel shows the GPC status), but the privacy policy would need the CCPA "sale/share" disclosures, so it goes to counsel then.
- **Texas TDPSA:** excludes financial institutions subject to GLBA Title V (Bus. & Com. Code 541.002(b)(2), checked 2026-12-09 in `launch-legal-review.md`).
- **Utah UCPA:** excludes GLBA financial institutions (13-61-102).
- **Florida Digital Bill of Rights:** a "controller" must make over $1 billion in global revenue (501.702(9)(a)5).
- **Idaho:** no comprehensive consumer privacy law found (2026 session ended without one, per secondary sources).
- **California CalOPPA (B&P 22575(b)(5)-(6)):** state how the site responds to Do Not Track and whether other parties track visitors across sites. Already in the policy; keep it when tools are added.
- **Wiretap exposure of pixels:** unchanged from the risk Alan accepted (launch review section 5). W.W. v. Orlando Health shows Florida courts let pixel claims go forward when pages carry a "substantive message"; Summit's limits under T6 (no loan details in URLs or events) keep its signals generic.

**Sources (checked 2026-12-09):** [CPPA FAQ](https://cppa.ca.gov/faq.html); [Cal. Civ. Code 1798.135](https://california.public.law/codes/ca_civ_code_section_1798.135); [11 CCR 7025 (Cornell, 2023 text)](https://law.cornell.edu/regulations/california/11-CCR-7025) (the Jan. 1, 2026 amendment requiring display of opt-out status read from secondary summaries; the CPPA PDFs would not open); [Sephora settlement, Cal. AG](https://oag.ca.gov/node/556528) (snippet only); [Fla. Stat. 501.702](https://m.flsenate.gov/Statutes/501.702); [Utah Code 13-61-102](https://le.utah.gov/xcode/Title13/Chapter61/C13-61-S102_2026050620270101.html) (checked 2026-12-07).

## T5. Lists, enhanced conversions and loan-stage conversions (Reg P): RESOLVED WITH SAFE PRACTICE

**Question.** Can the nurture setup send Google, Meta or LinkedIn hashed emails/phones (Customer Match, Custom Audiences, Matched Audiences, enhanced conversions, Conversions API with user data), or upload "application started / loan funded" conversions from HighLevel?

**Answer.** Not without counsel. A person who gives Summit information to learn whether they may qualify is a "consumer" (12 CFR 1016.3(e)(2)(ii)); the fact that someone is a customer is protected (1016.3(q)(2)(i)(C)). Giving that to an ad platform fits Reg P only under the service-provider exception, which needs both the initial privacy notice first and a contract that "prohibits the third party from disclosing or using the information" beyond Summit's purpose (1016.13(a)(1)). Leads haven't had the notice, and whether each platform's data terms meet that contract test is unsettled.

**Practice (condition):** only the on-site events already approved go to ad platforms (page view, call/apply/booking taps, form sent). No advanced matching, no enhanced conversions with user data, no list uploads, no server-side or HighLevel-to-platform conversion uploads that carry contact details or loan status. Email and text nurture inside HighLevel to people who consented is unaffected.

**Back to counsel if** Alan wants list-based audiences or loan-stage conversion uploads (question in policy-notes "Still for counsel").

**Sources (checked 2026-12-09):** [12 CFR 1016.13](https://www.consumerfinance.gov/rules-policy/regulations/1016/13/); [12 CFR 1016.3](https://www.consumerfinance.gov/rules-policy/regulations/1016/3/).

## T6. Platform policies for a mortgage advertiser: RESOLVED

- **Meta Business Tools Terms (effective Nov. 3, 2025):** 1.h(iv) bars sending data that "includes or is based on" financial information, and event names may not reflect it; 3.c requires a clear notice on each page with the pixel, linking to an explanation of third-party tracking and how to opt out. Summit meets 3.c with the footer Privacy policy and Cookie settings links on every page. Conditions: PageView and Lead only, `autoConfig` off, no advanced matching, no custom events or parameters naming loan types, amounts, credit scores or statuses, and no such data in page URLs.
- **Meta Special Ad Category and Google housing/credit targeting:** as settled in S1 (policy-notes). Google (US): no targeting by gender, age, parental status, marital status or ZIP for housing and credit ads; advertiser-curated audiences can't be used in sensitive-interest categories such as negative financial status.
- **LinkedIn:** advertisers certify they won't discriminate in housing or credit ads; the Advertising Policies (rev. Dec. 16, 2024) require ads to follow anti-discrimination laws for credit and housing. Same targeting limits as Meta and Google: no age or gender targeting or exclusions for loan ads.
- **Microsoft Clarity:** not for sites aimed at under-18s (Summit's site is for adults).

**Sources (checked 2026-12-09):** [Meta Business Tools Terms](https://www.facebook.com/legal/technology_terms); [Google restricted targeting](https://support.google.com/adspolicy/answer/143465?hl=en), [Google HEC FAQ](https://support.google.com/adspolicy/answer/9997418?hl=en); [LinkedIn Ads and discrimination](https://www.linkedin.com/help/linkedin/answer/86856), [LinkedIn Advertising Policies](https://members.linkedin.com/legal/ads-policy) (summaries; pages not opened).

## T7. Google Tag Manager: RESOLVED WITH SAFE PRACTICE

No rule addresses a tag manager as such. The risk is that tags added later in the GTM screen skip this gate and make the privacy policy untrue (CalOPPA requires the policy to say who tracks visitors; a false policy is a deceptive practice).

**Conditions:** the container loads only in consent state `on`; every tag, trigger or Custom HTML added in GTM goes through the legal gate first and is named in the privacy policy; publish rights limited to Alan and one named admin in Summit's own Google account; no tag in GTM may set advanced matching, enhanced conversions with user data or Meta automatic events (T5, T6).

## T8. Privacy policy changes: RESOLVED (PASS WITH CHANGES)

Required because each new vendor and the call recording must be described accurately (CalOPPA 22575(b)(6); Meta 3.c; Clarity's disclosure guidance), and the "we don't sell" line is open to challenge once ad pixels run (the Cal. AG treated tracker-for-ads exchanges as a sale in Sephora). Apply only the parts for tools that actually launch; each part carries a `launch-check`.

**`/privacy-policy/`, sentence under "How we use it"** (currently "We don’t sell your personal information. Google and Meta receive the limited website activity…"), new:
> We don’t sell your name, contact details or loan information. Google, Microsoft, Meta and LinkedIn receive the limited website activity described under <a href="#cookies">Cookies, analytics and advertising</a>, never what you type into a form.

**`#who-we-share-with`, first bullet** (currently "…and sends our email and text follow-up."), new:
> **Customer relationship and messaging system:** keeps contact form entries and newsletter signups, sends our email and text follow-up, and provides our call-tracking phone numbers and call recordings.

**`#who-we-share-with`, the "Google Analytics, Google Ads and Meta" bullet**, new:
> **Google, Microsoft, Meta and LinkedIn:** see <a href="#cookies">Cookies, analytics and advertising</a>.

**`#cookies` list**, replace the three bullets with:
> - **Necessary cookies** to keep you signed in and protect forms from abuse.
> - **Google Tag Manager**, a Google tool that loads the tools below.
> - **Google Analytics** to count visits and see which pages are used, in total.
> - **Microsoft Clarity** to see how people use our pages (clicks, scrolling, mouse movement and the pages visited), shown to us as recordings and heat maps. Clarity hides everything typed into forms, and the words on the page, before anything leaves your browser. Microsoft may also use this information as described in the <a href="https://www.microsoft.com/privacy/privacystatement">Microsoft Privacy Statement</a>.
> - **Google Ads, Microsoft Advertising, Meta (Facebook and Instagram) and LinkedIn advertising tags** to measure and show our ads. They tell these companies when someone who may have seen our ads visits our site, taps a phone number or an Apply or booking link, or sends a form.
> - **Call tracking:** some phone numbers on this site are tracking numbers from HighLevel, our customer-management provider. They ring our team and show us which page or ad led to the call. HighLevel records the number you call from and the time and length of the call. Calls to Summit are recorded and may be transcribed; you’ll hear a notice when the call starts.

(Drop "Microsoft Advertising" if UET isn't installed; drop the Clarity bullet if session recording isn't launched.)

**`#cookies` paragraph after the list**, new:
> These tools load when you open a page. They never receive what you type into a form. Google, Microsoft, Meta and LinkedIn can connect this activity with other information they have about you, including your activity on other sites, and use it under their own privacy policies.

**"Your choices" paragraph**: keep as is, and (a) after "…to turn these tools off in that browser." add "When they’re off, the site shows our main phone number."; (b) after "Meta’s ad preferences," add `<a href="https://www.linkedin.com/help/linkedin/answer/a1397243">LinkedIn’s ad settings</a>,` with `<!-- launch-check: LinkedIn guest opt-out link still on this help page -->`.

**Cookie settings panel GPC text** (`dist/consent.mjs`, analytics team): "…so analytics and ad cookies stay off…" becomes "…so analytics, session recording, call tracking and ad tools stay off on this site."

**Cookie settings panel default text** (`dist/consent.mjs`, revised 2026-12-09 after the editor's review): built from the tools that are switched on, never a fixed list. "We use [companies] tools to [purposes]. They never receive what you type into a form." Purposes, joined like the company names: "count visits" (GA4, GTM, Google Ads or Meta set); "see how our pages are used" (GTM and Clarity set); "measure our ads" (Google Ads, Meta, GTM with LinkedIn or UET, or call tracking set). When the visitor has turned tracking off, add "They’re off in this browser." With only GA4 set it reads: "We use Google tools to count visits. They never receive what you type into a form."

**`/document-retention/`** (business practice under 16 CFR 314.4(c)(6)): add "Call recordings: up to 2 years after the call, unless they’re part of a loan file." (revised 2026-12-09; was "up to 2 years in HighLevel, unless part of a loan file").

## T9. Is "Cookie settings" + GPC enough? RESOLVED

Yes. No law that applies to Summit requires prior consent or a banner for these tools (T4); the wiretap exposure is the risk Alan accepted, reduced for session replay and calls by T1 and T2. Condition: every new tool (GTM container, Clarity, LinkedIn, Microsoft UET, DNI script) obeys the same state machine: nothing loads under `gpc` or `decline`, and "Turn off" clears its cookies. Tests in `tools/tests/consent.test.mjs` should cover each new ID.

## Re-check of the built result (December 9, 2026)

The legal checker read the current `dist/privacy-policy/index.html`, `dist/consent.mjs`, `dist/analytics-config.mjs`, `dist/document-retention/index.html` and `docs/analytics/tag-plan.md` sections 6-7. No shell was available, so this checks the files as they are now, not a git diff. **Gate: PASS** (one wording fix made).

- **T8 privacy policy:** sale sentence, CRM bullet, vendor bullet, `#cookies` list (GTM, GA, Clarity, ad tags, call tracking), the paragraph after it, "main phone number" sentence and LinkedIn opt-out link all match T8 word for word, each with its `launch-check`. `/document-retention/` call-recordings line is in place. Nothing added beyond T8.
- **T9 / GPC:** every tool loads only in state `on`. With GTM set, only GTM loads and Clarity, LinkedIn and UET go through it. With GTM empty, those three stay off. Call tracking is also gated by `on`. "Turn off" clears the listed cookies and the paid-visit flag, then reloads. The GPC panel text matches T8.
- **T1 Clarity:** loads only through GTM, so only in `on`. Forms, tool results and `/client-help/` are marked `data-clarity-mask` as a second guard. There is no unmask attribute and no `identify` call. The built site has no admin or signed-in pages yet. `/realtors/sign-in/` is the login form, and Strict masking covers its inputs. Condition 4 carries forward: when signed-in or admin pages are added, the Clarity trigger in GTM (or a path list in `consent.mjs`) must exclude them before they ship.
- **T3 call tracking:** off on `/licensing/`, `/disclosures/`, `/privacy-policy/` and `/terms-and-conditions/`, so the Texas SML notice and regulator list are never on a page where numbers swap. The swap runs only for visits that come from a paid ad (narrower than T3 requires; the policy's "some phone numbers" stays true). `CALL_TRACKING_COOKIE` is empty until the cookie name is known, so "Turn off" can't clear that cookie yet. Launch fact: fill it in before `CALL_TRACKING_SRC` is set (T9).
- **T5 / T6:** no user data reaches any platform (`fbq('init')` has no matching argument, `autoConfig` is false, events go through an allowlist, and `summit_config` carries IDs and page type only). The Meta events are PageView and Lead. No site code writes loan figures into page URLs (searched `dist` for `history.*State`, `searchParams.set` and amount/price/loan/credit/score query keys: none found).
- **T7 GTM:** Custom HTML and Custom JavaScript are blocked in the dataLayer, and publishing is limited to Alan and Dillan, as T7 requires.
- **Fix made:** in the Cookie settings panel's default text (`dist/consent.mjs`), "Nothing you type in a form is sent." became "They never receive what you type into a form." The old sentence could be read as saying forms aren't sent at all. The new one matches the privacy policy.

## Editor fix-up gate (December 9, 2026)

The editor-in-chief returned REVISE (narrow) on the tracking text. The legal checker reviewed and applied the five changes the editor routed to it. **Gate: PASS.**

1. **Cookie settings default text (`dist/consent.mjs`): PASS WITH CHANGES, applied.** The old text ("…cookies to count visits and measure our ads.") was untrue with only GA4 set, and the panel is the disclosure next to the opt-out, so it must describe only what runs (a false statement about tracking is the deceptive-practice risk named in T7). New text is built by `panelText()` from the tools that are on (wording in T8 above). One addition to the editor's list: call tracking alone also counts as "measure our ads", since it runs only for visits from paid ads. Tests added in `tools/tests/consent.test.mjs` for GA4 only (no "ads"), GTM with Clarity, every tool, and the turned-off state.
2. **Turned-off state: PASS, applied.** "They’re off in this browser." is added before the Privacy policy link when the visitor has turned tracking off.
3. **Ad-tags bullet: PASS (grammar only).** "taps a phone number or an Apply or booking link" replaces "taps a phone number, apply or booking link". Same meaning; T8 updated.
4. **Texting sentence: PASS.** "We don’t sell or share your mobile number, or your consent to get texts, with anyone for their own marketing." Same two promises as before (no sale or sharing of the number, none of the consent, for others' marketing), which is what 10DLC campaign review looks for; no statute sets this wording. `policy-notes.md` change 3 updated.
5. **Call-recordings retention line: PASS.** "up to 2 years after the call, unless they’re part of a loan file." 16 CFR 314.4(c)(6)(i) sets disposal no later than two years after the last date the information "is used in connection with the provision of a product or service"; the call is the earliest that date can be, so "after the call" is never later than the rule allows. The launch-check now says to set HighLevel deletion to 2 years after the call.

Also applied, no legal question: `docs/analytics-setup.md` GTM Preview line given a verb; `docs/handoff/page-copy/privacy-policy.md` and `document-retention.md` copied from the built pages with their launch-checks.

**Source (checked 2026-12-09):** [16 CFR 314.4, Cornell LII](https://www.law.cornell.edu/cfr/text/16/314.4).

## For counsel

Nothing open. Back to counsel only if:
- Summit wants Customer Match / Custom Audience / Matched Audience list uploads, enhanced conversions or Conversions API with user data, or loan-stage conversion uploads (T5).
- Summit wants Clarity unmasked anywhere or on signed-in pages (T1), or call recording without a pre-call greeting (T2).
- Summit crosses a CCPA threshold (T4).

## Not verified

- Clarity Terms of Use full text (page didn't load): open clarity.microsoft.com/terms in a browser and check for any US notice or consent clause.
- Popa, Ambriz, Goldstein, Smith v. LoanMe, Kearney: read through excerpts and summaries, not the full opinions.
- 11 CCR 7025 as amended Jan. 1, 2026 (status display): CPPA PDFs wouldn't open.
- Cal. Penal Code text read from public.law, not leginfo (403).
- LinkedIn guest opt-out link location: launch-check.
- HighLevel can play a recording announcement on outbound calls and record the caller number for DNI: check in the HighLevel phone settings.
