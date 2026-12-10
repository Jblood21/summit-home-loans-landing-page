# Fixes applied, December 9, 2026

Status of every item in `2026-12-09-full-pass.md`. Everything is in the working folder only: not committed, published or switched on. `noindex` is on every page in `dist/`.

"Done" means the change is in the files and was checked by the team that made it. It doesn't mean the design director or editor-in-chief approved it. **Those two gates are still open for all visible changes and wording.** Legal verdicts are in `docs/compliance/2026-12-09-full-pass-gates.md`.

## Result

| | Done | Partly done | Not done |
|---|---|---|---|
| Blockers (7) | 4 | 3 | 0 |
| Majors (38) | 35 | 3 | 0 |
| Minor and polish (42) | 36 | 6 | 0 |

**`npm test`, last run:** exit code 0, "All checks passed." All 9 groups passed: Links and anchors; Calculators; Home budget; Home Plan seller credit; Quote wizard, engine, PDF, ZIP; Quote report, SEO, Realtor tools; Rate service; Admin site; Portal.

## Blockers

| Item | Status | Notes |
|---|---|---|
| B1 | Done | |
| B2 | Done | The failed and thank-you states were simulated, because forms are off. |
| B3 | Partly done | One build script now, with the redirects. The commit needs Alan (Q1); a release build refuses to run until then. |
| B4 | Partly done | Both lender readers work on the 12/08 sheets. Nothing prices until the compensation limits are recorded. Conventional with less than 20% down also needs the mortgage insurance card. |
| B5 | Done | The refusal uses the legal gate's wording. |
| B6 | Partly done | The sheet screen and the separate quote process are built, local only and off. Hosting and connecting the form need Alan. |
| B7 | Done | |

## Majors

| Item | Status | Notes |
|---|---|---|
| M1 | Done | |
| M2 | Done | Uses the legal gate's "Each comparison" line. |
| M3 | Done | License records are still Q6. |
| M4 | Done | Cites CS/HJR 1-F, the version that passed, not CS/SJR 2-F. No official Florida Housing source was found for the July reopening, and certified vote results weren't checked. |
| M5 | Done | |
| M6 | Done | |
| M7 | Done | Code, panel and policy changed together. |
| M8 | Done | |
| M9 | Done | Dillan's California license must show on NMLS before launch (Q6). |
| M10 | Done | |
| M11 | Done | |
| M12 | Partly done | Only LinkedIn is left on Alan's page. The homepage videos wait for Q4. |
| M13 | Done | The phone number no longer breaks across two lines. |
| M14 | Done | An error triggered while the page is still scrolling can land off screen. Seen once, in a fast script. |
| M15 | Done | |
| M16 | Done | |
| M17 | Done | |
| M18 | Done | Uses the photo's full title, as legal asked. |
| M19 | Done | |
| M20 | Done | |
| M21 | Done | |
| M22 | Done | |
| M23 | Done | |
| M24 | Done | |
| M25 | Done | |
| M26 | Done | The page is still off. |
| M27 | Done | |
| M28 | Done | FHA shows the payment before mortgage insurance, the method legal chose. |
| M29 | Partly done | The form shows three fixed options, and the pricing code matches. The sample still offers choices live pricing can't price (refinance, shorter terms, other states). Q2 decides which to hide. |
| M30 | Done | Needed a compact layout as well as the three columns. |
| M31 | Done | Tested with a stand-in, not a real HighLevel account. |
| M32 | Done | Agent texts stay off. Legal still has to confirm the D0 and K3 texts. |
| M33 | Partly done | Code and setup steps are done. The alert person and backup are blank (Q5). |
| M34 | Done | |
| M35 | Done | The form is off with the others. |
| M36 | Done | |
| M37 | Done | Redirects and headers haven't been tried on Cloudflare. |
| M38 | Done | 83 pages are proposed for Google. Alan approves the list with go-live. |

## Minor and polish

| Item | Status | Notes |
|---|---|---|
| N1 | Done | |
| N2 | Done | |
| N3 | Done | |
| N4 | Done | The refinance sentence is new and needs the content gate. |
| N5 | Done | |
| N6 | Done | |
| N7 | Done | |
| N8 | Done | |
| N9 | Done | |
| N10 | Done | |
| N11 | Done | |
| N12 | Done | Recheck both Ogden pages on January 4, 2027. |
| N13 | Done | |
| N14 | Done | Uses the legal gate's wording and position. |
| N15 | Done | |
| N16 | Done | |
| N17 | Done | |
| N18 | Done | |
| N19 | Done | A $0 mortgage balance is accepted in the browser and on the server. A $0 home value is still refused. |
| N20 | Done | On the day forms go on, if uploads are still off, point "Go over my quote" to `/quote-review/#qr-request-title` and hide `#quote-upload`. |
| N21 | Done | |
| N22 | Partly done | Three new emails are drafted. They need the legal gate before use. |
| N23 | Partly done | The edits are in. The open social reviews aren't finished. |
| N24 | Done | The build removes every HTML comment. Script and CSS comments still ship; see "Left to do". |
| N25 | Done | |
| N26 | Partly done | The list's nine unused images weren't named, so nine were chosen by checking what pages use. Some CSS and scripts from the old design pages still ship. |
| N27 | Done | |
| N28 | Done | |
| N29 | Done | |
| N30 | Done | |
| N31 | Done | |
| N32 | Done | |
| N33 | Done | |
| N34 | Done | |
| N35 | Done | The live Google carousel wasn't loaded in testing. |
| N36 | Done | |
| N37 | Done | |
| N38 | Partly done | Image records and the five checklist PDFs are done. The quote PDF's body text is still Work Sans: changing it needs a font tool that isn't on this computer. |
| N39 | Done | Spot-checked, not measured on every selector. |
| N40 | Done | The `/mortgage-rates/` hero call button is solid white, not an outline. It's readable. |
| N41 | Partly done | All 153 current pages have the same footer, and only the homepage adds "Newsletter". The 15 old design and booking samples keep theirs; the build leaves them out. |
| N42 | Partly done | Favicon links are on every page, and the images are smaller. Not done: the smaller Source Sans file (same font tool). `content-visibility` was tried and left out because it broke jump links. |

## Final checks

- **Pages opened at 1440 and 390:** homepage, `/mortgage-rates/`, `/reverse-mortgage/`, `/buy-before-you-sell/`, `/realtors/`, `/privacy-policy/`, the Florida guide, Kaysville and the 404 page. No script errors or sideways scrolling. No low-contrast text where the background is a plain color. Text over photos and textures wasn't measured in this run.
- **Production test copy:** built, checked and deleted.
  - 148 HTML files; 83 have `noindex` removed, as the build is designed to do, and they match the manifest. The 404 page is there and keeps `noindex`.
  - Forms and agent accounts are off. No upload address is set.
  - Clarity isn't allowed on any excluded path or any page with a form. The tracking team reports `/get-started/` (M35) as the only change to the list. There was no earlier saved copy to compare with.
  - No HTML comments, sample pages or local addresses. 0 broken links.

## Also changed in this step

- City pages use the smaller photos. The nine larger copies they replaced were deleted; they can be made again from the JPGs.
- `scripts/build-production-sitemap.py` was deleted. `tools/build-production.mjs` replaced it.
- The sample events say "A Summit advisor" in the data and calendar files.
- Manifest titles, headings and descriptions were refreshed from the pages (106 rows).

## Left to do

1. **Design and content gates** for today's visible changes and new wording.
2. **Notes in shipped scripts and CSS.** Comments in files such as `lead-consent.mjs`, `analytics-config.mjs` and `summit-system.css` name internal documents and decisions. Anyone can read them once the site is live. Have the build remove them, and retest the built copy.
3. **`tools/events/build-events.mjs`.** Its head, menu and footer now match the site, but some page wording edited in `dist/` isn't in it. Don't run it on `dist/` until that wording is copied over.
4. **Legal gate:** the three new emails and the D0 and K3 texts. Also the "Check the loan details and try again, or call Summit." message in `rate-service/src/pricing.mjs`.
5. **HECM rule:** the HECM part of HUD Handbook 4000.1 Update 18 still hasn't been read.
6. **Alan:** Q1 to Q6 in the fix list.
