# Workstream plans

One plan per workstream. Start a session from its plan, not from chat history. When a step finishes, check it off here and in `admin/launch-checklist.json` if it has an id there. Everything waiting on Alan lives in `../waiting-on-alan.md`.

| Plan | Done when | Blocked on |
|---|---|---|
| [Rate tool](rate-tool.md) | Live quotes from approved lender sheets on the staging site, with a call-Summit fallback | Lender answers (P8–P11), Microsoft app, hosting approval |
| [Forms and HighLevel](forms-highlevel.md) | Every form sends a test lead into the Kaysville HighLevel location and the right workflow runs | HighLevel token and setup answers, Alan's yes to collect data |
| [Analytics](analytics.md) | GA4, Ads, Meta and Clarity report from the production build, matching the privacy policy | Meta login, Ads labels, reconcile the consent-bar branch |
| [Cutover and launch](cutover-launch.md) | summithomeloans.com serves the new site with redirects, headers and Search Console verified | Everything above, Cloudflare account, launch date |

Rules for every plan:
- Save each workstream on its own branch when Alan says to save it.
- Reviews: legal for consent, disclosures, tracking and claims; design director for visible changes; editor-in-chief for wording. Launch also needs the full design and content process.
- Nothing goes public, collects data or costs money without Alan's yes for that action.
