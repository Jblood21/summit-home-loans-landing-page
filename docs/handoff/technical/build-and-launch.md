# Technical and launch handoff

**Canonical snapshot:** December 7, 2026 · private version 43 · source revision `745ab956ec0da4ae2ef41e7ced0223057ffd86ef`.
Use the host root `dist/` from the **Current Build** ZIP. Built from static directory/index routes, root-relative assets, CSS layers and small vanilla ES modules. Site identity, host credentials, platform repository information, earlier private data and external secrets are intentionally not exported. The existing private preview and public company domain are not altered.

## Build and smoke test

1. Verify `dist/` against `SHA256-STATIC-SITE.txt` where useful. Serve at the domain root (not a nested directory unless URLs are deliberately rebased). Match URLs ending in `/` to that directory’s `index.html`. Test requests using an ordinary HTTP server, not the `file:` protocol.
2. From the unpacked site folder, run: `python scripts/check-links.py`, `node scripts/check-tools.mjs`, `node scripts/home-budget.test.mjs`, `node scripts/home-plan-seller-credit.test.mjs`, and `node --test scripts/rate-wizard.test.mjs`. Use Python 3 and recent Node. No dependencies are needed to serve the site or run these checks. Source builders for PDFs or videos may need their own optional toolchain (e.g. ReportLab, Pillow, ffmpeg and fonts), author assets, or specific inputs. The ready-to-serve versions are included.
3. Spot-check `/`, `/#rate-quote`, `/mortgage-rates/`, `/home-plan/`, `/buyer-resources/`, `/about-us/team/`, `/rate-assumptions/`, and `/licensing/`. Verify keyboard navigation, calculator math, the actual generated quote PDF, other print controls, label/target match, 320/390px fit, and links to real calls and public sources. Reference asset rights and validate external media on the intended site before a public launch.
4. Do not blindly replay historical generators. `content/` drives some guide pages; direct edits and ordered overlays landed afterward. Preserve routed `dist/` snapshots and review generator output in a scratch folder first.

### Key rendered paths and input boundaries

- Quote preview: the rate-widget assets in `dist/mortgage-rates/` support the homepage and dedicated forms. Use the exact shipped modules and ZIP map from `dist/`, not a late rebuild of an older summary-only script. Owner preview models 1–3 explicitly selected options in order, separate down amount or percentage per purchase option, conservative local ZIP-to-county matching (match / ambiguous / unknown, no manual county prompt), a side-by-side sample, and a downloadable generated PDF. A user-entered ZIP is not a geolocation API call. No lender request, no lead capture, no applicant intake, and no live pricing.
- Home Plan: uses explicit browser-local save; preserve save/resume/delete mechanics and offline state handling. Test with a clean browser origin when starting a separate site.
- Sample booking: `dist/booking-preview/`, with a small allowlist of named advisor examples. No real times, booking submissions, calendar network calls, messages or data retention.
- External videos: consent-by-action lazy embed where built; preserve direct fallback and narrow CSP. Do not broaden CSP to allow everything.
- Policy pages and dated quote assumptions describe what the preview does as of December 7; fictional terms are not a market comparison or an effective pricing date. Future actual pricing timestamps must come from the authorized snapshot, not the page date.

### Sample comparison and PDF checks

1. Run a purchase with one, two and three chosen options and reorder/change them; both renderers must use precisely that order. For a $500,000 price, $50,000 and 10% both yield $450,000 before financed amounts; another option using 5% yields $475,000 before financed amounts. A 100% or larger down amount must not yield a loan result. Test refinance separately: use its proposed loan amount, do not retain purchase down payment or first-time assumptions, and keep its own sample/unsupported-program wording.
2. Test ZIP behavior with a uniquely mapped pilot ZIP, a multi-county/ambiguous result where covered in the local data, and an unmapped or invalid ZIP. No user-entered county, inferred lender eligibility, or network geocoder. Surface uncertainty rather than selecting a county or applying county-specific assumptions to an unresolved ZIP.
3. Verify the preview and the downloaded PDF display hypothetical interest rate and estimated APR where the fictional inputs support them, lock and term assumptions where modeled, any modeled points/credit, principal and interest, applicable MI, recurring taxes/insurance/HOA, and itemized closing costs, prepaids and estimated cash required where known. The PDF must open in a standard viewer and use the same order and amounts as the screen. Validate against the shipped synthetic fixture, not a lender quote. Blank expenses stay unknown, not zero. Explicitly identify partial numbers and excluded charges; unknown MI or fees must not masquerade as a complete payment, cash-to-close figure or APR. Escrow/prepaids are not automatically lender fees; never substitute zero when a rate or APR cannot be honestly derived even for the fictional example.
4. On mobile and keyboard, editing inputs cannot leave an old PDF or stale result framed as the new one. Save a PDF only by explicit user action; the flow needs no form POST, identity capture, live API call or external host. Verify no lender, application, CRM or payment action under success or error. Don’t package customer files, active rates, credentials or temporary test routes.

## Activation matrix: not enabled in this snapshot

| Component | State | Decision or evidence still needed |
|---|---|---|
| Live quote results | Disabled; only the private owner preview and loopback show labeled fictional comparisons with sample PDFs | Verify and approve contemporary lender pricing/reprices, scenario eligibility, title/MI/credits/prepaids/escrow, rate/APR and payment parity, secure runtime and release approval. Use current quotes only; expire unmatched/old ones. |
| ARIVE application and borrower login | Not connected | Use separate Summit-owned destinations for team new applications and returning borrowers; verify ownership, branding and assignment. Do not default public leads to one originator or an older CFG link. |
| Quote-document upload | Not connected | Test authorized Summit secure upload before collecting anything; do not request documents by regular email or use generic contact forms. |
| HighLevel scheduling | Sample only | Confirm real team/advisor links, Summit Kaysville location and confirmation pathway before replacing example appointments. No SMS or automated follow-up changes. |
| Google reviews | Real listing link, clearly labeled carousel placeholder | Verify authorized access to Summit Kaysville's Google listing (not CFG), review behavior, data/attribution, count and rating before public display. |
| Newsletter | Form preview, no captured subscription | Verify Summit-owned list, delivery and permission, test with an approved address first. |
| Licensing and privacy | Dated preview copy | Verify exact company state records and applicable notices; recheck privacy/terms when real data collection, application, analytics or pricing turns on. |
| DNS, redirects, sitemap submission and tracking | Not launched | Inventory the existing public slugs; set a verified separate cutover plan, privacy/measurement checks, and explicit launch approval. The preview's noindex and unsubmitted production-style sitemap are intentional. |

The pricing service in this handoff is a separate, loopback-only Node prototype without real prices or secrets. The sample review does not unlock lender pricing, publish an active rate snapshot, or turn on ARIVE. Its own README explains operator controls, fixture tests and the lender-parity release gate. Never expose it through a public proxy as-is. It is **not** a public hosting or launch recipe.

## Acceptance summary

Match the final packaged tree to the confirmed hosted archive except provider-generated metadata. Record actual release checks with the version stamp; the preceding snapshot’s link/asset totals and quote-wizard counts are not evidence for this release. Separately test local calculators, booking preview, generated PDF download, and disclosure/route integrity. Click or enter real external services only after the owner authorizes that action. This is not verification of live rates, real bookings or every YouTube video playing end-to-end.


## Latest acceptance checks

The quote wizard shows the current step and 0%, 33%, 67%, or 100% completion. The native FICO dropdown uses 780+, 760–779, 740–759, 720–739, 700–719, 680–699, 660–679, 640–659, 620–639, 600–619, and 599 & below, with Not sure available. The selected range prints as an assumption and does not change hypothetical prices.

City guides retain all original places and add 18 official-source stops across 15 guides. “Places to get to know” opens details in the current page, with an optional official-source link in a separate tab. With JavaScript off, use the inline details. Utility, school and public-service links are separate. If regenerating city guides, rerun scripts/install-summit-city-places.py after the guide generator.

Check the actual downloaded portrait PDF, compare a payment and closing amount against the screen, navigate the city popup by keyboard, close it with Escape and verify focus returns to the same place. Verify locations and both quote entrances on narrow phones.
