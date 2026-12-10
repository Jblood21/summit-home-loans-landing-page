# Summit Home Loans visual system

This is the design handoff for the private Summit site at source revision `745ab956ec0da4ae2ef41e7ced0223057ffd86ef`. Start with the approved homepage and what is already built, not one of the older mockups or an empty template.

## The decision

**Warm Mountain Modern.** Use the warmth of a locally run business, with the layout discipline of a good service site. Real people and recognizable places do the work. The office materials make Summit feel specific; clean type, plain controls and direct copy make the site easy to use.

- Keep “Hometown service. Wholesale pricing.” as the two-line homepage headline. The next sentence should tell borrowers what they’ll get: help comparing a payment and the cash they need to close.
- Keep the current family image and its approved framing, the three hero paths, the Google proof rail, the rate-prep block just after the hero, and the quote-review block on the office brick. Refine composition, not the whole story.
- Draw from [The Mortgage Expert](https://www.themortgageexpert.com/) for Oswald and Work Sans, visible service paths, and a human host. Don’t import its all-caps headings, duplicate header actions, wrapping desktop navigation, old brand links, or long opening paragraph.
- Draw from [City Creek](https://citycreekmortgage.com/) for the question order, compact form, and showing useful numbers before requesting a meeting. Do not copy a light-on-light contrast treatment, styling, lender promises or live quotes. The private preview returns a clearly labeled hypothetical comparison and browser-generated PDF. An approved live engine and actual rate assumptions are separate work.

## Type, color, and layout

| Role | Use |
| --- | --- |
| Current reviewed headings | **Oswald 500** in sentence/title case, tight but readable (roughly 1.03–1.12 line height). Use the local variable `/fonts/oswald-preview.woff` (200–700). The first and second lines of the hero both use normal Oswald, not italics. Major interior titles should end up at 500 even if an older component asks for 700. |
| Body (approved 2026-12-08) | **Source Sans 3** 400, 450 on dark surfaces, 600 for emphasis and H4; self-hosted woff2. See `docs/design/font-study/recommendation.md`. About 18px/27 on a landing introduction; 16px/24 minimum on phone body and in forms. Keep line lengths around 40–55 characters for hero copy and 55–70 for long-form reading. |
| Actual cascade | `summit-modern-system.css` establishes the material roles and an older Manrope/Inter pair. On the reviewed homeowner routes, `summit-reviewed-type.css` loads later and supplies Oswald/Work Sans. Booking uses those local assets in its own stylesheet. The reviewed pair is the direction for the next pass, **not a claim that all pages already match** (10 files reference the override at this snapshot; 110 reference the older shared sheet). Older variants retain other fonts. Verify computed styles before removing fallbacks or standardizing more pages. Keep OFL notices and allow self-hosted fonts through each page's CSP. |
| Warm base | True white `#FFFFFF` for the main homepage; warm paper `#FCFAF7` and stone `#F4F2EE` for supporting bands or utility tools. Rules `#DAD4CA`; quiet hover `#EEEAE3`. No pale green card backgrounds. |
| Brand and utility | Summit ink `#183146` for headings/nav; muted `#48535C` for secondary text; charcoal `#242320` for short dark material bands; logo blue `#286CB5`. On the current hero, blue CTA `#195480` with light text; darker `#103C5D` hover. Use existing accent lime `#D3E65D` sparingly where it marks a primary action in an existing component, never as a surface or decoration. Warm metal `#866649` is an edge/accent, not body text. |
| Shape and hierarchy | Center homepage content on the shared rails (up to 1230px, roughly 48px gutters at wide desktop / 18px at small phone). One strong subject per image; an obvious next action; reusable label, field, result and link patterns. Favor editorial image/copy pairs and lined lists. Use a grid only when it helps compare distinct actions or options. |
| Controls | 44px minimum hit area, clear focus treatment on dark and light backgrounds, labeled inputs and status/results that don’t rely on color. Use cards for 1–3 distinct choices, quiet links for secondary navigation, and tabular numerals in money comparisons. Use browser print styles for estimates/worksheets. Keep useful information visible when animations are off. |

## Photography and materials

| File / current use | Keep, and avoid |
| --- | --- |
| `dist/images/city-tour.webp` / homepage family hero | Keep the approved family/crop and the dark-to-clear gradient. On desktop protect the people on the right; on phone crop to leave them above text and fit all three actions. The current HTML treats it as decorative. The checkout doesn’t establish the family's identity, real customer status, or a stock license, so don't name them and confirm provenance before public reuse. |
| `dist/images/summit-brick.webp` / brick behind second opinion | This is the approved actual Summit office surface per the design record. Keep as one full-width frame behind a white editorial panel; avoid obvious seams or repeating it sitewide. The office's ownership of the building/material doesn’t by itself document a photographer's rights. |
| `dist/images/summit-quote-review.webp` / quote-review detail | The image illustrates people looking at paperwork; do not pass it off as an actual customer or completed loan. Keep the example table readable; show a single complete example rather than overlaying tiny live-looking numbers. Confirm the original source/rights before launch if not in Alan's records. |
| `dist/images/layton-neighborhood.webp` / Home Plan and region | Real Layton neighborhood, by D Sharon Pruitt (Wikimedia Commons, CC BY 2.0); preserve creator/source/license and crop note already present in relevant footers. Don’t substitute an unlabeled photo or imply it shows a home Summit financed. |
| `dist/images/summit-polished-concrete.svg`, `summit-wall-panels.svg` | Mineral concrete and light oak/slat ideas are quiet CSS assets. Use only where the framing improves the section. No fake crack in concrete; no fake office labels. Avoid loud repetition, overlays behind small type, or new textures for their own sake. |
| `dist/images/summit-logo.svg`, `dist/images/team/`, verified individual portraits | Use the actual Summit mark, without redrawing or recoloring it to suit a template. Keep real portraits paired with the right people and use directory-approved roles. Confirm Summit’s reuse rights for each portrait before moving to a new public host; an image being on an existing website is not a license grant. |
| `summit-foothills.webp`, `quote-table.webp`, and older variants | Earlier explorations, not instructions to replace the approved homepage. Where an original/generated image is kept as an illustration, never present it as an actual named landmark, client, or advisor. Keep samples private or retire them if not needed. |

## Flow and acceptance

1. **First screen:** one-line desktop masthead where practical; on small screens use the menu with Call Summit accessible. Keep the hero promise and the exact paths: **Apply Here**, **Ask a Question**, **Meet with an Advisor**. No text over faces. Show the sample-booking note with its action while the live seat/booking connection is pending. Allow a description to wrap rather than shrinking below comfortable phone size.
2. **Next scroll:** retain the proof rail ("Read our Google reviews"; no review count, per Alan Dec 8, 2026). Open the quote-prep section directly after it, with **See rate assumptions**, early links to buying situations/team, and three steps: your loan, the property, credit and costs. Keep Back useful and never invent a rate when current data isn’t available.
3. **Show the work:** keep the brick-backed second-opinion section and review proof. Use actual review text only from an authorized source; the current carousel is deliberately a layout preview, with a link to real reviews. Don’t swap in marketing copy styled as real testimonials or add fake counts/stars.
4. **Serve the decision:** use buyer questions to surface first-time, move-up, VA, reverse and investor paths. Home Plan, calculators, worksheets and videos should solve or explain a decision, not hide the answer behind a form. Keep real staff visible. Existing clients get a separate utility route, without any invented borrower portal. Loan options, local routes and learning keep their place below useful first actions.
5. **QA at 1440, 1024, 390 and 320px.** Prior review found all three CTAs fit at 390×844 and 320×568 (last action ended around screen y=536 and y=567, respectively); the smallest layout has no margin for bigger header/copy. Confirm no horizontal scrolling, no clipped labels or broken paths, visible keyboard focus, a readable reflowed table, and real asset/weight loading rather than system fallbacks. Check home, one buyer page, rate flow, Home Plan and booking as a family.

Avoid editorial eyebrows, fake seals, glass or neumorphism, noisy cards, low-contrast beige copy, a third competing hero CTA style, or glossy mountain/lodge clichés. Keep the Summit look even when borrowing a good interaction.


## Quote comparison layout

Use a one-page portrait US Letter report branded with Summit’s logo, Oswald and Source Sans 3. Put loan assumptions above separate monthly-payment and cash-to-close grids, give rate and estimated APR equal prominence, and add a short scenario-specific takeaway. The on-screen result uses the same amounts and sections. Do not put customer names or street addresses into the bundled example.
