# Analytics, ad tags, session recording and call tracking: what to send and how to switch them on

Everything is built and switched off except GA4 (Summit's own account, `G-H90YQL8882`), which runs through Tag Manager (`GTM-NWFKCCML`). Each tool stays off until its ID is in `dist/analytics-config.mjs`, and nothing goes live without Alan's yes. The design is in `docs/analytics/tag-plan.md`; the legal conditions are in `docs/compliance/tracking-legal-review.md` (T1 to T9). Every account below must be Summit-owned (not The Mortgage Expert or Capital Financial Group).

## How the pieces fit

- `dist/consent.mjs` is the only loader. It loads tools only in consent state `on`: not when the visitor turned tracking off in **Cookie settings**, and never when the browser sends Global Privacy Control or Do Not Track. Turning off clears every tool's cookies and reloads the page.
- **With `GTM_ID` set:** only Google Tag Manager loads. consent.mjs first sets Google consent mode (granted in the US; denied for the EEA, UK and Switzerland), blocks Custom HTML tags and Custom JavaScript variables, and pushes the IDs as `summit_config`. Every vendor tag lives in the container.
- **With `GTM_ID` empty:** GA4, Google Ads and Meta load directly, as before. Clarity, LinkedIn and Microsoft UET only load through GTM, so they stay off.
- Site code reports events through `dist/track.mjs`; consent.mjs drops any event or parameter not on its allowlist. A lead is counted only after the server accepts the form (`generate_lead`), never on a bare submit.
- A phone tap counts as a call (`phone_click`) only for the numbers in `SUMMIT_TEL`, or for any number on a `/team_member/` page. Utility, city and regulator numbers don't count.
- `tools/build-production.mjs` adds `/consent.mjs` to every page and, per page, only the security-policy (CSP) origins of the tools that run there. With every ID empty the CSP is unchanged.

## Per-tool checklist

Tick each line before that tool's ID goes in. "Legal" means the condition in `tracking-legal-review.md`.

### 1. Google Tag Manager (`GTM_ID`, looks like `GTM-ABC1234`)

- [x] Create a Tag Manager account and a **Web** container for summithomeloans.com under Summit's Google login.
- [ ] Users: Alan and Dillan are the only people with **Publish** rights (Legal T7).
- [ ] Admin → Container settings: leave Custom HTML unused (the site blocks it anyway).
- [ ] Variables (Data Layer Variable, version 2): `summit_config.ga4_id`, `.ads_id`, `.ads_labels.call` … `.ads_labels.partner`, `.meta_id`, `.clarity_id`, `.linkedin_id`, `.linkedin_conversions.partner_signup` / `.event_rsvp` / `.training_download`, `.uet_id`, `.page_location`, and the event parameters `form_id`, `lead_tier`, `click_location`, `page_type`, `purpose`, `step`, `tool_location`, `file_name`, `loan_count`, `plan_section`, `video_id`, `error_count`, `error_fields`.
- [ ] Every vendor tag's trigger has the condition "its ID variable does not equal (empty)". Then an empty ID in the repo switches that tag off even after the container is published.
- [ ] Non-Google tags (Meta, LinkedIn, UET): Advanced settings → Consent settings → require `ad_storage`. Clarity: require `analytics_storage`.
- [ ] Before publishing any new tag, trigger or event: a `summit-legal-checker` PASS and a matching privacy policy line (Legal T7, T8).
- [ ] Export the container (Admin → Export container) after each publish and save it as `docs/analytics/gtm-container.json`.
- [ ] To test in GTM Preview, build a test copy: `node tools/build-production.mjs build/gtm-test --gtm-preview`. Never publish a `--gtm-preview` build.

### 2. Google Analytics 4 (`GA4_ID`, set)

- [x] `G-H90YQL8882`, account "Summit Home Loans", retention 14 months.
- [ ] Data streams → the stream → Enhanced measurement: turn off **Form interactions**, **Site search** and **File downloads** (the site sends `form_start` and `file_download` itself). Leave **Google signals** off.
- [x] Built by `node tools/analytics/build-gtm-container.mjs` (one event tag covers every allowed event). In GTM: Google tag with the `ga4_id` variable; config parameters `page_location` = `summit_config.page_location`, `allow_google_signals` = false, `allow_ad_personalization_signals` = false. One GA4 Event tag per event in tag-plan.md section 4, with its parameters.
- [ ] Key events: `phone_click`, `apply_click`, `booking_click`, `generate_lead`, `quote_complete`, `quote_pdf_download`. Custom dimensions (event scope): `form_id`, `lead_tier`, `click_location`, `page_type`, `purpose`, `step`, `tool_location`, `file_name`.
- [ ] Link GA4 to Google Ads and to Search Console.

### 3. Google Ads (`GOOGLE_ADS_ID` `AW-123456789` and `GOOGLE_ADS_LABELS`)

- [ ] Goals → Conversions: one **Website** conversion action, counted **One**, per label. Send the part after the slash in `send_to` (`AW-123456789/AbC-dEfGh12` → `AbC-dEfGh12`).

  | Label key | Action | Primary or secondary |
  | --- | --- | --- |
  | `call` | tap on a phone number | primary |
  | `apply` | tap on an Apply link | primary |
  | `booking` | tap on a booking link | primary |
  | `lead` | contact, quote review, reverse mortgage or Home Plan form accepted | primary |
  | `nurture` | newsletter, "Email it to me", "Email me this comparison" accepted | secondary |
  | `quote` | sample quote shown in the rate tool | secondary |
  | `partner` | Realtor signup accepted (optional) | secondary |

- [ ] In GTM: a **Conversion Linker** tag, and one Google Ads Conversion Tracking tag per label (trigger: the event in tag-plan.md, plus `ad_free` equals false).
- [ ] Call assets on the ads use **Google forwarding numbers**; conversion "Calls from ads", 60 seconds minimum.
- [ ] Not allowed (Legal T5): enhanced conversions with user data, Customer Match lists, or HighLevel uploads that carry contact details or loan status. Not built.
- [ ] Targeting (Legal T6): no age, gender, parental status, marital status or ZIP targeting for housing and credit ads.

### 4. Meta pixel (`META_PIXEL_ID`, numbers only)

- [ ] Events Manager → the pixel → Settings: turn off **Automatic advanced matching** and **Track events automatically without code**.
- [ ] In GTM (gallery template): `autoConfig` off, no user data. Events: **PageView** on every page and **Lead** only (Legal T6). No custom events, no parameters.
- [ ] Ads Manager: every campaign in the **Housing** / credit Special Ad Category.

### 5. Microsoft Clarity (`CLARITY_ID`, session recording)

- [x] Project "Summit Home Loans", masking **Strict**. No unmasked elements, ever (Legal T1).
- [x] Cookies **off**, bot detection on. Google Analytics, Google Ads and Microsoft Ads integrations not connected. No `identify` calls.
- [x] `CLARITY_OFF_PATHS` in `dist/analytics-config.mjs` lists the pages where it never loads. A test fails if a page with a form is missing.
- [x] Tag Manager workspace: tag "Microsoft Clarity" (official gallery template, ID from `summit_config.clarity_id`, once per page, requires `analytics_storage`), trigger "Clarity pages only" (Window Loaded, ID equals Summit's project ID). If the project ID changes, change the trigger too.
- [ ] Publish that workspace change (Alan approves).
- [x] `consent.mjs` allows the `sandboxedScripts` class. Without it, Tag Manager blocks every gallery template along with Custom HTML. Meta, LinkedIn and UET templates need it too.
- [ ] `docs/analytics/gtm-container.json` is GA4 only. Import it with **Merge**, never **Overwrite**, or the Clarity tag is deleted.

### 6. LinkedIn Insight Tag (`LINKEDIN_PARTNER_ID`, `LINKEDIN_CONVERSIONS`)

- [ ] Only if Summit runs LinkedIn ads to Realtors. Campaign Manager linked to Summit's company page.
- [ ] Send the partner ID and the conversion IDs for `partner_signup`, `event_rsvp`, `training_download`.
- [ ] In GTM: LinkedIn Insight template; it gets an ID only on `LINKEDIN_PATHS` (`/realtors/`), so it runs nowhere else. Conversions fire on `generate_lead` with `lead_tier` = `partner` and the matching `form_id`.
- [ ] Targeting (Legal T6): no age or gender targeting or exclusions; no Matched Audiences lists (Legal T5).

### 7. Microsoft Advertising UET (`MS_UET_ID`, optional)

- [ ] Only if Summit opens a Microsoft Ads account. Send the UET tag ID.
- [ ] In GTM: UET template; goals mirror the Google Ads labels. Never on `AD_FREE_PATHS`.

### 8. Call tracking (HighLevel number pool: `CALL_TRACKING_SRC`, `CALL_TRACKING_COOKIE`)

- [ ] Alan approves the monthly cost of the pool numbers (money).
- [ ] HighLevel → Phone numbers → Number pools: numbers owned by Summit's HighLevel account, forwarding to Summit (a number shown next to an advisor rings that advisor or the team) (Legal T3).
- [ ] Set the pool to swap **only Summit's main number** (801-855-8535), never regulator numbers or the Texas SML notice.
- [ ] Send the pool script URL (https). Load the site once with `?gclid=test`, find the pool's cookie name in the browser (F12 → Application → Cookies) and put its prefix in `CALL_TRACKING_COOKIE`.
- [ ] Add every number in the pool to `SUMMIT_TEL` in `dist/analytics-config.mjs`, or taps on a swapped number won't be counted.
- [ ] The site loads the script only for visitors who came from a paid ad (an ad click ID or `utm_medium` of cpc, ppc, paid, paid_search, paid_social, display or cpm), only in consent state `on`, and never on `CALL_TRACKING_OFF_PATHS` (licensing, disclosures, privacy policy, terms).
- [ ] Call recording: off at launch. If turned on, the greeting in Legal T2 plays first on every number, the privacy policy keeps the "Calls to Summit are recorded" sentence and `/document-retention/` keeps the call recordings line; otherwise remove both.

### 9. Free, no site change

- [ ] Google Search Console for summithomeloans.com (HTML-file verification, no DNS change), linked to GA4.
- [ ] Bing Webmaster Tools (import from Search Console).
- [ ] Google Business Profile website link tagged `?utm_source=gbp&utm_medium=organic`.

## How to switch a tool on

1. The privacy policy's "Cookies, analytics and advertising" section must match what is switched on: remove the lines (marked `launch-check`) for any tool that isn't launching.
2. Do that tool's account settings above.
3. Put the ID in `dist/analytics-config.mjs`. Leave any you don't have as `''`.
4. Run `npm test`, then `node tools/build-production.mjs`. It stops if anything it builds from isn't committed; `--test-copy` makes a copy for checking only, in `build/test-copy/`. The last line lists the tools on, e.g. `analytics gtm+ga4+ads+meta+clarity`.
5. Publish `build/production/`, not `dist/` (Alan's call). The preview in `dist/` never loads tags.
6. On the live site, open a page and check: GA4 Realtime shows you; Meta Test events shows PageView; Clarity shows a recording with all text masked; the browser console (F12) shows no "Content Security Policy" errors. If one appears, add that address to `ANALYTICS_SOURCES` in `tools/security/site-policy.mjs` and rebuild.

## Files

`dist/analytics-config.mjs` (IDs), `dist/consent.mjs` and `dist/consent.css` (loader and Cookie settings), `dist/track.mjs` (event dispatcher), `tools/build-production.mjs` and `tools/security/site-policy.mjs` (CSP), `tools/tests/consent.test.mjs` (checks).
