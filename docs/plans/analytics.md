# Analytics

**Done when:** the production build sends page views and the four intent counts (call, apply, booking, lead) to GA4 and Google Ads, PageView and Lead to Meta, Clarity runs only on allowed pages, the privacy policy matches what runs, and Realtime in GA4 shows a test visit on staging.

**Decided (City Creek method, 2026-12-09):** tags load when the page loads, no Accept bar; the footer "Cookie settings" turns them off; GPC is honored; no ad-free pages; Clarity stays off the home page and every form, quote, calculator, client help and Realtor sign-in page. This replaced the 2026-12-08 "load only after Accept" decision.

**Done already:** GA4 `G-H90YQL8882` under a Summit account (Dillan is an admin); Tag Manager `GTM-NWFKCCML` published (version 2); Clarity `zql9mup3ow` connected with cookies off; Search Console property added (unverified until launch).

## Steps

1. [ ] **Reconcile the `analytics-consent` branch** before merging: it builds an Accept/Decline bar, which the City Creek decision replaced. Keep its useful parts (production-build checks, CSP per ID) and drop the bar. Check against `dist/consent.mjs` in main.
2. [ ] **Alan:** Google Ads conversion ID and up to four labels (call, apply, booking, lead).
3. [ ] **Alan:** get the Summit Meta login, then send the Meta pixel ID; turn off automatic advanced matching first.
4. [ ] Legal: privacy policy text matches the tags that will run (it must stop saying there are no advertising cookies once Ads or Meta is on).
5. [ ] Production build check: `node tools/build-production.mjs` lists the active tags; no CSP errors on staging.
6. [ ] After launch: verify Search Console (file already in `dist/`), submit the sitemap, import into Bing.

## Waiting on

Ads labels, Meta login and pixel ID.
