# Tracker and attribution strategy (growth marketer, 2026-12-09)

Working plan for the analytics team, the cookie-bar/analytics owner, the cutover team and `summit-legal-checker`. Nothing here goes live: every tag stays off while its ID is empty, and nothing is published, deployed or committed from this document.

**Alan's direction (2026-12-09):** add Google Tag Manager, session recording, LinkedIn tags, call tracking, the Meta pixel and anything else that serves the site as a lead-gen and nurture site. This replaces "Pixels and IDs #7, other trackers: none at launch" and "session recording stays off" in `docs/alan-decisions.md`.

## 1. The short version, ranked by return

| # | System | Decision | Why it earns its place |
|---|---|---|---|
| 1 | **Lead source capture into HighLevel** (UTM, gclid/gbraid/wbraid, fbclid, msclkid, li_fat_id, landing page, first and last touch) | **Build first** | Without it no ad platform, report or offline import can tie a funded loan to a click. Costs nothing. |
| 2 | **Google Ads conversions + GA4 link + offline import of HighLevel pipeline stages** | **Yes** | Search is where mortgage intent lives. Importing "qualified", "application" and "funded" lets Google bid for loans, not form fills. |
| 3 | **Google Tag Manager** (web container, free) | **Yes, as the one loader** | One place to add or remove tags; consent.mjs keeps control of whether GTM loads at all. |
| 4 | **Call tracking with HighLevel number pools** (dynamic number insertion for paid visitors only) | **Yes** | Many mortgage leads call instead of filling a form; today a call from an ad is invisible. Built on HighLevel, which Summit already has. |
| 5 | **Google Search Console + Bing Webmaster Tools + Google Business Profile UTM** | **Yes** | Free; organic and map-pack traffic is the biggest lead source for a local lender. |
| 6 | **Meta pixel** (PageView, Lead, plus 3 intent events) | **Yes** | Retargeting of quote-tool and guide visitors inside Meta's Financial products and services / Housing rules. |
| 7 | **Microsoft Clarity** (session recording and heatmaps, free) | **Yes, strict masking, legal check first** | Shows where the quote tool and forms lose people. Picked over Hotjar and FullStory because it's free and links to GA4. |
| 8 | **LinkedIn Insight Tag** | **Yes, on Realtor pages only** | Realtor partner retargeting and conversion counts for LinkedIn ads to agents. On consumer pages it adds nothing. |
| 9 | **Microsoft UET (Bing Ads)** | **Placeholder only** | Worth it only if Summit runs Microsoft Ads (import of Google campaigns; older searchers, useful for reverse). Slot built in GTM, off. |
| — | Meta Conversions API, Google enhanced conversions, Customer Match / customer-list uploads | **Hold** pending legal (section 5, item L1) | They send hashed names, emails and phones of people who asked Summit about a loan. That conflicts with the "no advanced matching" decision and raises a GLBA question. |
| — | Server-side GTM, visitor-identity tools (RB2B and similar), TikTok/Pinterest/Reddit/Snap pixels, a separate call-tracking vendor | **Drop** | Cost or risk without a matching ad plan, or duplicates HighLevel. |

## 2. How each one is used

### 2.1 Lead source capture (first)

- A small first-party script (owned by the cookie-bar/analytics team, loaded with consent.mjs, under the same opt-out and GPC rules) reads these from the landing URL: `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`, `li_fat_id`, plus the landing page path and referrer domain.
- Stores **first touch** (never overwritten, 90 days) and **last touch** (overwritten each new campaign visit) in localStorage. Nothing typed into a form is stored.
- Every site lead form (`data-lead-form`) adds them as hidden fields; the form handler passes them to HighLevel contact custom fields: `first_source`, `first_medium`, `first_campaign`, `last_source`, `last_medium`, `last_campaign`, `last_term`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `msclkid`, `li_fat_id`, `landing_page`. HighLevel's own attribution fields fill for its calendar and chat widgets.
- Booking links to the HighLevel calendar carry the UTM values through; the ARIVE apply link does not (ARIVE won't keep them), so applications are matched in HighLevel by contact.
- When a visitor has turned tracking off or sends GPC, only `landing_page` and `utm_*` are kept (campaign tags, already allowed by `docs/analytics-setup.md`); click IDs are not stored.

### 2.2 Google Ads, GA4 and offline conversions

- **GA4** (`G-H90YQL8882`, live config) moves inside GTM. Link GA4 to Google Ads and to Search Console. Keep Google signals off and enhanced-measurement form interactions off (existing settings).
- **Conversion actions in Google Ads** (Alan creates the account; labels go in `GOOGLE_ADS_LABELS` or GTM):
  - Primary (bid on): **Lead** (form sent), **Booking** (HighLevel calendar booked, not just the link tap), **Calls from ads** (call assets with Google forwarding numbers, 60 seconds or more), **Qualified lead** (offline import).
  - Secondary (report only): Apply tap, phone-number tap, quote tool completed, Home Plan saved.
  - Offline, imported from HighLevel: **Qualified lead** (advisor marks a real conversation), **Application** (ARIVE application received, once ARIVE→HighLevel is connected), **Funded** (with one fixed value Alan sets per funded loan, never the loan amount).
- **How the import runs (free, no new product):** a HighLevel workflow on each pipeline stage change writes one row (gclid or gbraid/wbraid, conversion name, time, value) to a Summit-owned Google Sheet; Google Ads "scheduled uploads" pulls the sheet daily. No name, email or phone goes in the sheet.
- **Enhanced conversions: hold** (section 5, L1). If the legal checker clears it, it adds back clicks lost to browsers blocking cookies.
- **Google forwarding numbers on the website: no.** The site's numbers are swapped by HighLevel (2.4); running two swappers breaks both. Google's own forwarding numbers are used only inside call assets on the ads.

### 2.3 Google Tag Manager

- One web container, Summit-owned (Alan's Google login, Dillan as second admin; **only those two can publish**).
- **consent.mjs decides whether GTM loads at all** (state `on` loads it; `off`, `gpc`, `decline` load nothing). Google consent mode defaults are set to granted before GTM loads, matching the City Creek method; Cookie settings → Turn off sets them to denied and reloads, as today.
- Tags use Google's built-in tags and Community Template Gallery templates (Meta, LinkedIn, Clarity, UET), **no Custom HTML tags and no Custom JavaScript variables**, so the security policy needs no `unsafe-eval`.
- The data layer gets the existing intent events (`call`, `apply`, `booking`, `lead`) plus `quote_completed`, `home_plan_saved`, `pdf_emailed`, `newsletter_signup`, `realtor_signup`. Each event carries the page path and the loan type the visitor chose (purchase, refinance, reverse), never amounts, rates, credit range, income or anything typed.
- **Change control:** any new tag, trigger or event in GTM gets a `summit-legal-checker` PASS and a privacy policy check before publishing in GTM, the same as a code change. GTM publishing is the same as switching on live data collection, so it goes to Alan.
- `dist/analytics-config.mjs` gains `GTM_ID`. While `GTM_ID` is empty the current direct GA4/Ads/Meta loader keeps working, so nothing breaks before the container exists.

### 2.4 Call tracking (HighLevel number pool)

- **Main line 801-855-8535 stays everywhere by default**, including Google Business Profile, schema and every organic visitor (name, address and phone must match listings).
- A **HighLevel number pool** (start with 4 local numbers; size by peak concurrent paid visitors) swaps the number shown on the site **only for visitors who arrived from a paid ad** (`utm_medium=cpc|paid_social` or a click ID present). Calls forward to the main line; the call lands in HighLevel with the source of the session.
- Google Ads call assets use Google forwarding numbers (2.2). Meta ads use a separate static HighLevel number so Meta calls are counted.
- Each answered call of 60 seconds or more from a paid session becomes a "Qualified call" offline conversion through the same Sheet import, **if** HighLevel stores the click ID with the call (verify in setup; otherwise the call counts in HighLevel reports only).
- **Call recording: off at launch.** If turned on, every number plays a recording notice first (all-party consent states; L4).
- The swap script origin goes into the security policy (cutover team); the pool loads under the same consent gate as GTM.

### 2.5 Search Console, Bing, Google Business Profile

- **Search Console:** Summit-owned domain property. Verify by HTML file (no DNS change) or by the GA4 link; DNS verification only with Alan's OK.
- **Bing Webmaster Tools:** import from Search Console; add IndexNow pings to the production build (already recommended in `docs/research/growth-chat-analytics.md`).
- **Google Business Profile website link** carries `?utm_source=google&utm_medium=organic&utm_campaign=gbp` so map-pack leads are counted separately (organic, not paid, so the main number shows).

### 2.6 Meta pixel

- Loaded through GTM. Events: **PageView**, **Lead** (form sent), plus **Schedule** (booking), **Contact** (phone tap) and a custom **QuoteViewed** (quote results shown). No parameters beyond the page path; no amounts, rates or loan details.
- Automatic advanced matching and automatic event tracking stay **off** (existing settings).
- **Conversions API: hold** (L1). HighLevel's built-in Meta Conversions API action sends hashed email and phone; that is advanced matching by another route.

### 2.7 Microsoft Clarity

- One Summit-owned Clarity project, linked to GA4.
- Masking mode **Strict** (all page text and every input masked). Add `data-clarity-mask="true"` to the quote results, Home Plan and the chat launcher container as a second layer.
- The HighLevel chat widget must not be recorded. Clarity doesn't record cross-origin iframes; the setup test must confirm the widget is one. This keeps chat condition 1 in `docs/compliance/chat-text-ai.md` (C2: "no typing previews, keystroke capture or session replay" before Start chat).
- Clarity's consent API follows consent.mjs: opt-out or GPC means Clarity never loads.
- Use: weekly look at quote-tool drop-off, form abandonment, dead clicks and rage clicks on mobile. Recordings kept at Clarity's default retention; no exports.

### 2.8 LinkedIn Insight Tag

- Loaded through GTM **only on `/realtors/` and Realtor event pages**. Consumers on mortgage pages gain nothing from it.
- Conversions: Realtor sign-up (LoanBaseCamp sign-up tap), event registration.
- Audiences: Realtor-page visitors; LinkedIn ads to agents by job title (real estate agent, broker) in Summit's states. Offer is education and tools, open to every licensed agent (LoanBaseCamp #4), no CE claim, no meals (Events #3, #4). See L6.

### 2.9 Microsoft UET (placeholder)

- A UET tag slot in GTM, paused. Turned on only if Alan opens Microsoft Ads (import Google campaigns; reverse mortgage searches skew to Bing's older audience). If on, it follows the same event list as Google Ads.

## 3. Audience plans under the ad-policy limits

**Meta (Financial products and services and Housing special ad categories, required for US mortgage ads since January 2025):** age fixed 18 to 65+, no gender choice, no ZIP targeting, location radius at least 15 miles, no location, interest or detailed-targeting exclusions, **no lookalike audiences**. Website custom audiences remain usable; customer-list audiences only if Meta marks them eligible.

- What we run: (1) prospecting by state/metro radius (Davis, Weber, Salt Lake, Cache metros at 15+ miles) with no detailed targeting; (2) retargeting of quote-tool viewers without a Lead, 30 days; (3) retargeting of guide readers by topic (first-time, refinance), 60 days; (4) exclude people who sent a Lead (website custom audience exclusion is listed as supported for these categories).
- What we don't: lookalikes, customer-list uploads of past clients (L1), any age-based audience for reverse mortgage. Reverse ads go to everyone in the radius with reverse-topic creative.

**Google (Personalized advertising policy, housing and credit ads in the US and Canada):** no targeting by age, gender, marital status, parental status or ZIP code. Remarketing and Customer Match are restricted only when the list is built from those signals.

- What we run: Search (the main budget) on intent keywords by city and county; remarketing lists from the GTM events (quote viewed without lead, guide readers by topic, booking-page abandoners); Performance Max only after 30+ offline "Qualified lead" conversions exist.
- What we don't: location targeting by ZIP (use city, county, radius), demographic bid adjustments, Customer Match from client lists (L1).

**LinkedIn:** audience is Realtors (B2B), not consumers, so the housing/credit consumer rules aren't the driver; RESPA is (L6).

**Fair lending across all platforms:** audiences and exclusions are never built on neighborhood, age, family status or any protected trait, or a proxy for one (L5).

## 4. Weekly numbers (analytics side)

1. Leads by source (form + booking + qualified calls), from HighLevel first/last-touch fields.
2. Cost per qualified lead by channel (Google, Meta, LinkedIn), once spending starts.
3. Lead → qualified → application → funded counts by source (the offline import is the check).
4. Quote tool: started → results shown → lead, and the Clarity drop-off note.
5. Paid-call share of leads and answer rate within 5 minutes (speed-to-lead decision).

## 5. List for `summit-legal-checker`

Each item is a question for a cited rule, not a requirement until the checker says so.

- **L1. Hashed contact data to ad platforms** (Meta Conversions API with email/phone, Google enhanced conversions, Customer Match, Meta customer lists, offline imports). Is a lead's or client's identity, or the fact that a click became a funded loan, nonpublic personal information under Reg P (12 CFR 1016.3(q)), and does sharing it with Google or Meta fit the service-provider exception (12 CFR 1016.13) or need an opt-out notice (12 CFR 1016.10)? Also the FTC Safeguards Rule service-provider oversight (16 CFR 314.4(f)). Recommended default until answered: click-ID-only offline import (no PII), no CAPI, no enhanced conversions, no customer lists.
- **L2. Session recording (Clarity)** under Cal. Penal Code 631/632 and Fla. Stat. 934.03 with strict masking and no chat capture: does the City Creek method (privacy-policy disclosure, opt-out) suffice, or does a cited rule require prior consent for replay? Also Clarity's own terms of use (notice in the privacy policy). If prior consent is required, Clarity stays off rather than adding a banner, unless Alan chooses otherwise.
- **L3. Privacy policy `#cookies` update** to name Google Tag Manager, Microsoft Clarity, LinkedIn, Microsoft Advertising (if UET is turned on), HighLevel call tracking (caller number, call time, session source) and offline conversion uploads to Google. Also reconcile Do Not Track: `docs/analytics-setup.md` and the policy say DNT is not honored, while `docs/alan-decisions.md` (2026-12-09) says GPC and DNT are honored.
- **L4. Call tracking:** forwarded calls through HighLevel numbers, and recording if ever turned on (Cal. Penal Code 632, Fla. Stat. 934.03 all-party consent; recording notice wording). Tracking numbers in ads: any NMLS ID or state ad-content rule that requires the licensed office number (Utah, Idaho, California, Texas, Florida advertising rules).
- **L5. Ad targeting and fair lending:** ECOA / Reg B 12 CFR 1002.4(b) (discouragement) and the Fair Housing Act 42 USC 3604(c) for the audience plans in section 3, especially reverse mortgage creative and geographic radius choices.
- **L6. LinkedIn ads to Realtors and Realtor retargeting** under RESPA Section 8 (12 USC 2607, Reg X 12 CFR 1024.14): free education and tools offered to agents who are referral sources; confirm the "open to every licensed agent, no CE, no meals" conditions cover paid promotion of those events.
- **L7. Ad copy on every platform:** any rate, payment or term in an ad triggers Reg Z 12 CFR 1026.24; NMLS ID and Equal Housing Opportunity placement per state rules; the existing headline "Hometown service. Wholesale pricing." in paid ads.
- **L8. Lead source fields in HighLevel:** confirm the privacy policy's "what we collect" covers campaign tags and click IDs stored with a contact.

## 6. Hand-offs (file owners per `docs/orchestration/team-rules.md`)

| Owner | Change |
|---|---|
| Cookie bar and analytics | `GTM_ID`, `CLARITY_ID`, `LINKEDIN_PARTNER_ID`, `UET_ID`, `CALL_POOL` settings in `dist/analytics-config.mjs`; GTM loader, consent-mode defaults, Clarity consent call and source-capture script in `dist/consent.mjs`; tests in `tools/tests/consent.test.mjs`; `docs/analytics-setup.md` steps for each new ID. |
| Cutover | Security policy origins for GTM, Clarity, LinkedIn, UET and the HighLevel pool script, each added only when its ID is set (`tools/build-production.mjs`, `tools/security/site-policy.mjs`). |
| Legal | Privacy policy `#cookies` and "what we collect" (L3, L8); verdicts L1–L7. |
| Copy team | Only `data-clarity-mask` attributes and hidden source fields on forms, if the forms need markup; no visible text changes. |
| Growth (this doc) | GTM container plan, conversion list, audience plans, weekly report. |

## 7. Needs from Alan (accounts, money, facts)

1. Google Ads account: conversion ID and labels (being created now).
2. Google Tag Manager account and web container under Summit's Google login (free); confirm only Alan and Dillan may publish.
3. Meta Business Manager (Summit-owned, not The Mortgage Expert) and pixel ID.
4. Microsoft Clarity project (free) under a Summit-owned Microsoft login.
5. LinkedIn Campaign Manager account (Summit company page) and Insight Tag partner ID, only if Summit will run LinkedIn ads to agents.
6. HighLevel phone numbers for the pool (monthly cost per number plus call minutes; recommended 4 numbers plus 1 for Meta).
7. Search Console and Bing Webmaster Tools access for summithomeloans.com (HTML-file verification avoids a DNS change).
8. The fixed value per funded loan for Google Ads bidding (a business number only Alan can set).
9. Microsoft Ads: yes or not now (recommended: not now).

## Sources checked 2026-12-09

- Meta Marketing API, Special Ad Category: https://developers.facebook.com/docs/marketing-api/audiences/special-ad-category
- Google Ads policy, housing/employment/credit FAQ: https://support.google.com/adspolicy/answer/9997418
- Google Ads policy, restricted targeting in personalized advertising: https://support.google.com/adspolicy/answer/143465
- HighLevel number pools (help article): https://gohighlevelassist.freshdesk.com/support/solutions/articles/48000981393-call-tracking
- Chat consent verdict C2: `docs/compliance/chat-text-ai.md`

## Not verified

- Whether HighLevel's number pool stores the gclid with a call (check in the HighLevel phone settings during setup).
- Whether the HighLevel chat widget renders in a cross-origin iframe that Clarity can't record (check in a test recording).
- The exact Clarity terms-of-use section on privacy notice (legal checker, L2).
- Meta customer-list eligibility rules after March 2025 (only relevant if L1 clears uploads).
