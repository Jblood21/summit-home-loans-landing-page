# Tag plan: Google Tag Manager, pixels, session recording and call tracking

Tracking architect, 2026-12-09. Status: design only. Nothing here is switched on; every tag stays off until its ID is in `dist/analytics-config.mjs` and Alan says go. Read with `docs/analytics-setup.md` (how IDs are switched on) and `docs/orchestration/team-rules.md` (file ownership).

## 1. Decisions in one screen

| Topic | Decision |
|---|---|
| Container | One Google Tag Manager **web** container (`GTM-XXXXXXX`) holds every vendor tag. No server-side container now (section 8). |
| Who loads GTM | `dist/consent.mjs` stays the only loader. It loads GTM only in state `on`. In `off`, `gpc` and `decline` GTM is never requested, so no Google cookieless pings either. |
| Direct tags | When `GTM_ID` is set, consent.mjs stops loading gtag.js and fbevents.js itself (no double page views). With `GTM_ID` empty, today's direct GA4/Ads/Meta path keeps working unchanged, so nothing breaks while the container is built. |
| Where IDs live | Still `dist/analytics-config.mjs`. consent.mjs pushes them into the dataLayer as `summit_config`; GTM tags read them from Data Layer Variables. The repo stays the one source of truth for IDs, the build reads the same IDs for CSP, and the GTM container stays generic. |
| Consent Mode v2 | In state `on`: default `granted` for the US, `denied` for EEA/UK/CH (no banner exists there, so those visitors are simply not tracked). Section 3. |
| Site code to vendor code | Site modules never call `gtag`, `fbq` or any vendor. They call `track(name, params)` from a new `dist/track.mjs`, which only dispatches a DOM event. consent.mjs turns allowed events into dataLayer pushes, after a parameter allowlist. |
| Lead counting fix | Today consent.mjs counts a lead on any `submit` of `form[data-lead-form]`, even when validation fails or while `LEADS_ENABLED` is false. New: the lead event fires only from lead-capture.mjs after the server answers `ok`. |
| Personal data | None in any event. Hashed email/phone ("enhanced conversions") is built behind a switch that stays **off** and goes to Alan (section 6). Meta never gets advanced matching. |
| New tools | Microsoft Clarity (session recording, free), LinkedIn Insight Tag, Microsoft Ads UET (free, optional), HighLevel number-pool call tracking (paid numbers, Alan's call), Google Ads call assets with Google forwarding numbers (free). |
| Governance | GTM blocks Custom HTML tags and Custom JavaScript variables (`gtm.blocklist`), so the CSP never needs `'unsafe-inline'` or `'unsafe-eval'`. Container exports are kept in the repo. Only Alan (or Dillan) publishes a container version. |

## 2. Tag stack

| Tool | Purpose for a lead-gen and nurture site | Loads via | ID in config | Fires on |
|---|---|---|---|---|
| Google Analytics 4 | Funnel, sources, key events | GTM Google tag (GA4 config) | `GA4_ID` (set) | Initialization; all events in section 4 |
| Google Ads | Conversion bidding, remarketing to borrowers | GTM Google Ads conversion + Conversion Linker | `GOOGLE_ADS_ID`, `GOOGLE_ADS_LABELS` | Conversions in section 4 |
| Meta pixel | Housing special ad category ads, retargeting | GTM Meta template (autoConfig off, no advanced matching) | `META_PIXEL_ID` | PageView, Lead, Contact, Schedule, two custom |
| LinkedIn Insight Tag | Realtor partner recruiting, events and training (B2B audience) | GTM LinkedIn template | `LINKEDIN_PARTNER_ID` (new), `LINKEDIN_CONVERSIONS` (new) | Page view; partner conversions only |
| Microsoft Ads UET | Cheap second search channel (import Google campaigns); `msclkid` is already captured | GTM UET template | `MS_UET_ID` (new) | Page view; same conversions as Google Ads |
| Microsoft Clarity | Session recording and heatmaps to find where people stall in the quote tool, Home Plan and forms | GTM Clarity template, Strict masking | `CLARITY_ID` (new) | Window Loaded |
| HighLevel number pool | Which ad or campaign produced a phone call; calls land in HighLevel with source | HighLevel DNI script, loaded by consent.mjs only for paid sessions (section 5) | `CALL_TRACKING_SRC` (new) | Window Loaded, paid sessions only |
| Google forwarding numbers | Calls straight from ads (call assets), no site change | Google Ads account setting | none | in Google Ads |

Free tools that are not tags but belong in the same plan: Google Search Console (link to GA4), GA4 ↔ Google Ads link, UTM tags on Google Business Profile links (`utm_source=gbp&utm_medium=organic`), and HighLevel offline conversion import keyed on `gclid` (section 6).

Not added, with reason: TikTok, Reddit, Nextdoor pixels (no campaign planned; each is another privacy-policy line and CSP origin); Meta Conversions API and server-side GTM (section 8); visitor-identification tools (policy-notes item 4 forbids them).

## 3. How GTM coexists with consent.mjs

States stay exactly as today (`off | gpc | decline | on`). New behaviour per state:

| State | What loads | dataLayer |
|---|---|---|
| `off` (no IDs at all) | nothing | not created |
| `gpc` (Global Privacy Control or Do Not Track) | nothing (GTM, Clarity, call tracking all off; default phone number shown) | not created |
| `decline` | nothing | not created |
| `on` | GTM (and HighLevel DNI for paid sessions) | created, see order below |

Order of pushes in state `on`, before `gtm.js` is requested:

```js
window.dataLayer = window.dataLayer || [];
function gtag(){ dataLayer.push(arguments); }          // arguments object, as Google requires
gtag('consent', 'default', {                           // EEA, UK, CH: no banner, so denied
  ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
  region: [/* EEA country codes */, 'GB', 'CH'] });
gtag('consent', 'default', {                           // everyone else: the City Creek method
  ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted',
  functionality_storage: 'granted', security_storage: 'granted' });
gtag('set', 'ads_data_redaction', false);
dataLayer.push({ 'gtm.blocklist': ['html', 'customScripts'] }); // no Custom HTML, no Custom JS variables
dataLayer.push({ event: 'summit_config', summit_config: {
  ga4_id, ads_id, ads_labels, meta_id, linkedin_id, linkedin_conversions, uet_id, clarity_id,
  ad_free: isAdFree(pathname), page_location: cleanLocation(href) } });
// then <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-XXXX">
```

Rules:

- Every vendor tag in the container has a trigger condition "its ID variable is not empty", and ad tags also "`ad_free` is false". An empty ID in the repo therefore turns a tag off even after the container is published.
- Every non-Google tag (Meta, LinkedIn, UET, Clarity) uses GTM's "Require additional consent" = `ad_storage` (Clarity: `analytics_storage`), so the EEA default keeps them off too.
- GA4 Google tag settings stay as today: `allow_google_signals: false`, `allow_ad_personalization_signals: false`, `page_location` from `summit_config` (UTMs and click ids only, no fragment).
- Opt-out while tags run: unchanged flow (store `decline`, clear cookies, reload). `TAG_COOKIES` widens to `^(_ga|_gid|_gat|_gcl|_fbp|_fbc|_clck|_clsk|_uetsid|_uetvid|_uetmsclkid|li_fat_id|_lfa)` plus the HighLevel DNI cookie once its name is known. Third-party cookies (LinkedIn `bcookie`, Clarity `MUID`) can't be cleared from the page; the reload stops them being refreshed.
- `ad_personalization` is granted for the US so Google Ads remarketing lists work (nurture). The legal checker confirms this against Google's personalized advertising policy for housing and credit before launch (Not verified list).

## 4. dataLayer event spec

One push shape: `{event: '<name>', ...params}`. Every param is on an allowlist in consent.mjs; anything else is dropped before the push. Values are enums, slugs or small integers. No field values, names, emails, phone numbers, ZIPs, prices, loan amounts or credit bands, ever.

Shared params (added by consent.mjs, never by the caller): `page_type` (from the route: `home`, `rates`, `home_plan`, `loan_page`, `guide`, `realtor`, `advisor`, `policy`, `other`). `/team_member/` pages are `advisor`, `/va-home-loans/` is `loan_page`, and `/utah/` and `/compare-loan-estimates/` are `guide`.

Platform columns: **GA4** = event (★ = marked as key event). **Ads** = Google Ads conversion label key in `GOOGLE_ADS_LABELS` (P primary, S secondary). **Meta** = pixel event. **LI** = LinkedIn conversion key. **UET** = Microsoft goal (same keys as Ads).

### Contact and apply intent (clicks)

| Event | When (source) | Params | GA4 | Ads | Meta | LI | UET |
|---|---|---|---|---|---|---|---|
| `phone_click` | tap on a Summit number (`SUMMIT_TEL`), or on any number on a `/team_member/` page (consent.mjs click listener) | `click_location`: `header` `footer` `main` `form_status` `advisor`; `advisor_slug` on team pages | ★ | `call` P | `Contact` | – | `call` |
| `apply_click` | link matching `APPLY_LINKS` (my1003app) | `click_location` | ★ | `apply` P | custom `ApplyClick` | – | `apply` |
| `booking_click` | link matching `BOOKING_LINKS` | `click_location`, `advisor_slug` | ★ | `booking` P | `Schedule` | – | `booking` |
| `booking_complete` | reserved: HighLevel calendar confirmation once a real calendar replaces `/booking-preview/` | `advisor_slug` | ★ | `booking` P (then `booking_click` becomes S) | `Schedule` | – | `booking` |
| `email_click` | `a[href^="mailto:"]` | `click_location` | yes | – | – | – | – |

### Lead forms (lead-capture.mjs, after the server answers `ok` only)

One event, `generate_lead` (GA4 recommended name), with `form_id` (a key of `FORMS` in `dist/lead-forms.mjs`) and `lead_tier` from the table below. GTM routes by tier.

| `form_id` | Where | `lead_tier` | GA4 | Ads | Meta | LI | UET |
|---|---|---|---|---|---|---|---|
| `contact` | contact form | `hot` | ★ | `lead` P | `Lead` | – | `lead` |
| `quote_review` | /quote-review/ second opinion | `hot` | ★ | `lead` P | `Lead` | – | `lead` |
| `reverse_mortgage` | /reverse-mortgage/ | `hot` | ★ | `lead` P | `Lead` | – | `lead` |
| `home_plan` | /home-plan/ "send my plan" | `hot` | ★ | `lead` P | `Lead` | – | `lead` |
| `email_comparison` | /mortgage-rates/ "Email me this comparison" | `nurture` | ★ | `nurture` S (new label) | custom `NurtureSignup` | – | `nurture` |
| `email_download` | "Email it to me" for a PDF (+ `asset` slug) | `nurture` | ★ | `nurture` S | custom `NurtureSignup` | – | `nurture` |
| `newsletter` | home page newsletter | `nurture` | ★ (also `sign_up` with `method: 'newsletter'`) | `nurture` S | custom `NurtureSignup` | – | – |
| `realtor_signup` | /realtors/ | `partner` | ★ | `partner` S (optional) | – | `partner_signup` | – |
| `event_rsvp` | realtor events (+ `event_slug`) | `partner` | ★ | – | – | `event_rsvp` | – |
| `training_download` | realtor training (+ `training_slug`) | `partner` | ★ | – | – | `training_download` | – |

Params for `generate_lead`: `form_id`, `lead_tier`, and only where listed `asset`, `event_slug`, `training_slug` (catalog slugs, not personal). Meta gets the event name only, no params (Housing category; Meta Business Tools terms bar sending financial details).

Upload ("quote upload" on the home page, `#quote-upload-form`): it sends nothing yet. When a destination is approved, its success handler calls `track('generate_lead', {form_id: 'quote_upload', lead_tier: 'hot'})`, and `quote_upload` is added to the allowlist and to `FORMS`.

### Form funnel (GA4 only, never to ad platforms)

| Event | When | Params |
|---|---|---|
| `form_start` | first `focusin` inside a lead form, once per form per page view | `form_id` |
| `form_error` | a submit that fails validation (client) or gets 422 (server) | `form_id`, `error_count` (integer), `error_fields` (field **names** from `FIELDS`, e.g. `email,phone`; never values) |
| `form_send_failed` | network or 5xx failure | `form_id` |

### Quote tool, Home Plan and downloads (nurture engagement)

| Event | When (source) | Params | GA4 | Ads | Meta | others |
|---|---|---|---|---|---|---|
| `quote_step` | wizard moves to step 2 or 3 (`wizard.mjs` `move()`) | `step` (1–3), `purpose` (`purchase`/`refinance`), `tool_location` (`rates` or `home`) | yes | – | – | – |
| `quote_complete` | sample quote shown (`showQuote`) | `purpose`, `loan_count` (1–3), `tool_location` | ★ | `quote` S (new label) | custom `QuoteViewed` (no params) | UET `quote` |
| `quote_pdf_download` | `#qw-download` succeeds | `purpose`, `tool_location` | ★ | – | – | – |
| `home_plan_calculate` | Home Plan check computed (`plan.mjs` submit, after validation) | `plan_section` (`cash`, `budget`, `payment`) | yes | – | – | – |
| `home_plan_print` | `#print`, `#plan-print-summary`, `#plan-print-handoff` | `plan_section` | yes | – | – | – |
| `file_download` | click on `a[href^="/downloads/"]` (consent.mjs click listener) | `file_name` (slug from `DOWNLOADS`) | yes | – | – | – |
| `video_play` | click-to-load YouTube in `home-sections.mjs` | `video_id` (public YouTube id) | yes | – | – | – |

`purpose` is the only answer from a form that leaves the browser, it goes to GA4 only (aggregate, Google signals off), and it is not personal on its own. Price, ZIP, credit, down payment and loan amounts never do.

### GA4 settings that go with this

- Enhanced measurement: page views, scrolls, outbound clicks on; **form interactions, site search and file downloads off** (form interactions would duplicate `form_start` and can read form names; downloads are sent by the site).
- Key events: the ★ rows. Custom dimensions (event scope): `form_id`, `lead_tier`, `click_location`, `page_type`, `purpose`, `step`, `tool_location`, `file_name`.

## 5. Call tracking

Recommendation: HighLevel number pool (Alan already has HighLevel; calls and their source land in the CRM next to form leads), plus Google forwarding numbers on Google Ads call assets (free).

- **Swap only for paid sessions.** consent.mjs loads the HighLevel DNI script only in state `on` and only when the first-touch record (sessionStorage `summit.firstTouch.v1`, already written by lead-capture.mjs) has `gclid`, `gbraid`, `wbraid`, `msclkid`, `fbclid`, `li_fat_id` or `utm_medium` in `cpc|paid|paid_social`. Organic and direct visitors, Google's crawler, the JSON-LD, the footer NAP and the Google Business Profile all keep 801-855-8535, so local search consistency isn't touched.
- The `phone_click` event fires on swapped numbers only when the pool's numbers are in `SUMMIT_TEL` (`dist/analytics-config.mjs`). Add them when the pool is switched on, so GA4 and Google Ads keep counting taps.
- Calls from ads: Google Ads call assets with Google forwarding numbers, conversion "calls from ads", 60-second minimum.
- **Call recording:** if Alan turns on HighLevel call recording for tracking numbers, every recorded line plays "This call may be recorded" first. California (Penal Code 632) and Florida (Fla. Stat. 934.03(2)(d)) require all-party consent; Summit is licensed in Florida. Without recording, no announcement is needed.
- Pool size and cost: HighLevel bills each number monthly plus minutes. Alan decides (question 2).
- Privacy policy: one line that ad visitors may see a tracking number that forwards to Summit.

## 6. Personal data: enhanced conversions, offline conversions, Meta

- **Enhanced conversions (hashed email/phone to Google Ads): built, switched off.** Alan decided "form contents are never sent" (docs/alan-decisions.md, 2026-12-09), and the launch legal review already lists Reg P as an accepted risk for the bare lead signal (12 CFR 1016.3(e)(2)(ii), 1016.3(q)(2)(i)(C)). Sending a hashed email of someone who just asked about a loan is a disclosure of personally identifiable financial information to a non-affiliated third party; the service-provider exception (12 CFR 1016.13) needs a contract limiting use and the initial notice, which the site doesn't give at form time. So it is Alan's decision plus a legal-checker PASS. If he says yes: `ENHANCED_CONVERSIONS = true` in config; lead-capture.mjs, after `ok` only and only for `hot` forms, pushes `user_data: {sha256_email_address, sha256_phone_number}` (normalized, SHA-256 in the browser via `crypto.subtle`); GTM sends it to the Google Ads conversion tag only, never GA4, Meta, LinkedIn or UET.
- **Recommended instead: offline conversion import.** `gclid`/`gbraid`/`wbraid`/`msclkid` are already sent with every lead to HighLevel (`attribution` in the lead body). HighLevel stages (application, funded) are imported to Google Ads as conversions keyed on the click id. No personal data leaves the site, and bidding learns from funded loans instead of form sends. This is the best single improvement for lead quality.
- **Meta:** no advanced matching, no Conversions API, `autoConfig` false (stops automatic button and page-data collection). Ads run in the Housing special ad category (targeting limits in policy-notes.md).

## 7. Session recording (Microsoft Clarity)

Alan asked for it on 2026-12-09, replacing "session recording stays off". How it runs:

- Clarity project masking set to **Strict** (all text and every input masked; only layout, clicks and scrolls recorded). The site adds `data-clarity-mask="true"` on every `form`, the quote results, the Home Plan results and the client-help page body as a second guard.
- Loaded by GTM on Window Loaded, only in state `on`, with "require `analytics_storage`" (so EEA/UK/CH stay off; Clarity requires a consent signal there).
- Clarity "cookies" setting **off** (Alan, 2026-12-09), so each page view is its own recording. `_clck` and `_clsk` stay in the opt-out clear list.
- Not linked to Google Ads or GA4 in the Clarity project settings (no identity joins), and no `clarity('identify', …)` call anywhere.
- **Legal gate:** session replay is the strongest form of the wiretap exposure already accepted for pixels (Cal. Penal Code 631(a), Fla. Stat. 934.03(2)(d); docs/compliance/launch-legal-review.md section 5). `summit-legal-checker` must PASS this plan before the Clarity ID goes in, and the privacy policy needs a session-recording line (Legal owns `dist/privacy-policy/`). If a chat widget is added later, it must render outside the recorded DOM or be masked, per the chat recording notice rule (docs/compliance/chat-text-ai.md).

## 8. Server-side GTM: not now

No. It costs a hosting bill and an always-on service to maintain, and its main gains (longer first-party cookies, Meta Conversions API, hiding vendor endpoints) mostly mean sending more identity from a server, which runs into the same Reg P point as enhanced conversions. Revisit when monthly ad spend is large enough that measured signal loss matters, or if Alan approves enhanced conversions and Meta CAPI. The offline-import path in section 6 gets most of the bidding benefit without it.

## 9. CSP and build changes

`tools/security/site-policy.mjs` `ANALYTICS_SOURCES` gains these sets; `analyticsSources()` takes the new flags. Origins to verify against each vendor's current CSP page when IDs arrive (the existing step 6 in analytics-setup.md covers the console check).

| Set | script-src | connect-src | img-src | frame-src |
|---|---|---|---|---|
| `gtm` | `https://www.googletagmanager.com` | `https://www.googletagmanager.com` | `https://www.googletagmanager.com` | – |
| `ga4`, `ads`, `meta` | unchanged | unchanged | unchanged | unchanged |
| `clarity` | `https://www.clarity.ms` `https://*.clarity.ms` | `https://*.clarity.ms` `https://c.bing.com` | `https://*.clarity.ms` `https://c.bing.com` | – |
| `linkedin` | `https://snap.licdn.com` | `https://px.ads.linkedin.com` | `https://px.ads.linkedin.com` | – |
| `uet` | `https://bat.bing.com` | `https://bat.bing.com` | `https://bat.bing.com` | – |
| `callTracking` | origin of `CALL_TRACKING_SRC` (read from the URL in config) | same origin | – | – |

- No `'unsafe-inline'` and no `'unsafe-eval'`: GTM is loaded by consent.mjs (no inline snippet) and the container blocks Custom HTML tags and Custom JavaScript variables. Templates (Meta, LinkedIn, Clarity, UET) run in GTM's sandbox and don't need either.
- GTM **Preview / Tag Assistant** needs `tagmanager.google.com`, `www.gstatic.com`, `ssl.gstatic.com` and Google Fonts origins. Only a `--gtm-preview` build flag adds them, for a test copy; the default build never does.
- `build-production.mjs`: reads `GTM_ID` through the same `ids()` (`/^GTM-[A-Z0-9]{4,10}$/`); `anyId()` counts it; with `GTM_ID` set, every page gets `/consent.mjs` (as today) and the CSP union of `gtm` plus the sets whose IDs are set; ad-free paths drop the ad sets as today. With every ID empty the build output is byte-identical to today. The summary line prints e.g. `analytics gtm+ga4+ads+meta+clarity`.
- The `dist/` preview never loads tags (unchanged).

## 10. Performance budget

- Nothing render-blocking: consent.mjs is a module (deferred); GTM is inserted `async`; vendor tags other than the Google tag fire on Window Loaded.
- Third-party JavaScript on a first page view: at most 300 KB compressed with every tag on (measure with the IDs set on a test copy).
- Lighthouse mobile on `/`, `/mortgage-rates/`, `/home-plan/`: Performance score drops by no more than 5 points versus tags off; LCP unchanged within 100 ms; Total Blocking Time up by no more than 150 ms; INP under 200 ms.
- Click listeners stay passive and capture-phase on `document` (one each for click, submit, focusin), as today.
- If the budget is blown, Clarity moves to a 5-second idle delay first, then LinkedIn and UET load only on realtor pages and ad sessions respectively.

## 11. Files and owners

| Change | File | Owner (team-rules.md) |
|---|---|---|
| New IDs (`GTM_ID`, `CLARITY_ID`, `LINKEDIN_PARTNER_ID`, `LINKEDIN_CONVERSIONS`, `MS_UET_ID`, `CALL_TRACKING_SRC`, `ENHANCED_CONVERSIONS=false`), new labels `nurture`, `quote`, `partner` | `dist/analytics-config.mjs` | Cookie bar and analytics |
| GTM loader, consent defaults, allowlist, `summit:track` listener, wider cookie clear, DNI loader, lead-count fix | `dist/consent.mjs` | Cookie bar and analytics |
| `track(name, params)` dispatcher (no vendor code) | `dist/track.mjs` (new) | Cookie bar and analytics |
| `generate_lead`, `form_start`, `form_error`, `form_send_failed` calls | `dist/lead-capture.mjs` | unassigned in team-rules; tag team edits it, coordinator notified |
| `quote_step`, `quote_complete`, `quote_pdf_download` | `dist/mortgage-rates/wizard.mjs` | Rate tool (request via hand-over note) |
| `home_plan_calculate`, `home_plan_print` | `dist/home-plan/plan.mjs`, `unified-plan.mjs` | unassigned; tag team, minimal lines |
| `video_play` | `dist/home-sections.mjs` | unassigned; tag team, minimal lines |
| `data-clarity-mask` attributes | page HTML with forms | Copy team owns page text; attribute-only edits, coordinated |
| CSP sets | `tools/security/site-policy.mjs` | Cutover (request via hand-over note) |
| GTM injection and summary line | `tools/build-production.mjs` | Cutover (request via hand-over note) |
| Tests | `tools/tests/consent.test.mjs`, new `tools/tests/track.test.mjs` | Cookie bar and analytics |
| Container export (import file for GTM) | `docs/analytics/gtm-container.json` | Cookie bar and analytics |
| Privacy policy lines (GTM, Clarity, LinkedIn, Microsoft, call tracking numbers) | `dist/privacy-policy/` | Legal |

Tests to add: allowlist drops unknown params and anything shaped like an email or phone; `generate_lead` fires only after `ok`; no event and no GTM request in `off`/`gpc`/`decline`; with `GTM_ID` set no gtag.js or fbevents.js is added directly; DNI loads only for paid first-touch; build output unchanged with all IDs empty; CSP gets exactly the sets for the IDs set.

## Not verified

- Vendor CSP origins in section 9 (Clarity, LinkedIn, UET, HighLevel DNI): from memory of vendor docs; check each vendor's CSP page and the browser console on a test copy.
- HighLevel number pool script URL, cookie name and whether it can be told to swap only on paid sessions: check in the HighLevel account (Phone numbers → Number pools).
- HighLevel offline conversion import to Google Ads (native or via workflow): check in HighLevel's Google Ads integration.
- Google personalized advertising policy for housing and credit (US): whether remarketing lists and Customer Match are allowed; read the current policy page before granting `ad_personalization` in production.
- LinkedIn and Microsoft Ads housing or credit targeting limits: read each platform's policy; the plan uses LinkedIn for Realtor (B2B) audiences only.
- Clarity's Strict masking scope and its EEA consent requirement: check the Clarity settings page and docs.
- Performance numbers in section 10 are targets, not measurements.
- Server-side GTM cost: not priced.
