# Full-site design review, 2026-12-08: Stage 1, typography

Reviewer: `summit-design-type`. Date: 2026-12-08. Scope: the site as it stands (dist v43), served at http://127.0.0.1:4175/. Report only; no site files were edited.

**Verdict: RETURN to fix.** No blockers. The fonts themselves are right everywhere on the web pages: Oswald 500 for every heading checked, Work Sans for everything else, no all-caps headings, no faux italics, no horizontal scroll at 320px. What's wrong is the system around them. There's no shared type scale, the legal and reading pages run 80–146 characters a line, form help text drops to 12–13px, and the five PDFs use a different typeface pair from the site.

## How this was checked

- Rendered every route below in headless Chrome at 1440 and 390 wide, and the 13 core routes at 1024 and 320 as well (80 page renders). Read computed styles from the live DOM: font family actually used, size, line height, weight, tracking, case, numeral style, line length (characters per line), one-word last lines in headings, text under 14px, and horizontal overflow. Also looked at screenshots.
- Ran the calculators with sample inputs to check numerals in results.
- Read the five PDFs in `dist/downloads/` and their source, `tools/downloads/build-downloads.mjs`.
- Routes: `/`, `/mortgage-loans/fha-loans/`, `/mortgage-loans/conventional-loans/`, `/va-home-loans/`, `/refinance/`, `/reverse-mortgage/`, `/mortgage-rates/` (quote tool), `/home-plan/`, `/quote-review/`, `/compare-loan-estimates/`, `/learn/`, `/learn/utah-closing-costs/`, `/learn/buying-before-you-sell/`, `/utah/bountiful/`, `/utah/centerville/`, `/utah/box-elder-county/`, `/about-us/team/`, `/team_member/alan-blood/`, `/team_member/carol-roth/`, `/realtors/`, `/realtors/appraisal-prep/`, `/reviews/`, `/get-started/` (contact), `/privacy-policy/`, `/terms-and-conditions/`, `/disclosures/`, `/licensing/`, `/accessibility/`, `/first-time-buyers/`, `/buy-before-you-sell/`, `/affordability/`, `/rate-assumptions/`, `/client-help/`, `/about/`.
- Skipped: homepage-options, city-creek-examples, rocket-examples, realtors/events, realtors/training, portal.

**Brand-source conflict to note:** the `summit-web-style` skill says Source Serif 4 and Source Sans 3. The project's `AGENTS.md` (rule 6) and `visual-system.md` say Oswald and Work Sans. I reviewed against Oswald and Work Sans, the project rule. Alan should settle which one is current.

**The handoff doc is out of date:** `visual-system.md` says only 10 pages get Oswald and Work Sans and the rest fall back to Manrope/Inter. That's no longer true. `summit-modern-system.css` now applies Oswald and Work Sans to every `body.atlas` page, and every route checked rendered with them.

## What's working (keep it)

- Oswald 500 for every H1–H4 checked, sentence case, tracking −0.012em (except T9). No 600/700 headings.
- Work Sans 400 body at 16px/1.6 in reading text. Phone body and inputs are never under 16px.
- Tabular numerals on tool results: Home Plan totals, buy-before-you-sell (31 figures checked), the quote table in `wizard.css`, HECM and affordability results (through `.plan-totals dd`), and the homepage sample comparison.
- `font-display: swap` with metric-matched fallback faces (`Summit Oswald Fallback`, `Summit Work Sans Fallback`) in `summit-modern-system.css`.
- `text-wrap: balance` on h1–h3 for every page.
- No horizontal overflow at 320, 390, 1024 or 1440 on any route.

## Findings

Counts: **0 blocker, 8 major, 9 minor, 4 polish.**

### Major

**T1. There's no shared type scale. Every template sets its own heading sizes.** All routes, all viewports.
- What you see: at 1440 the H1 comes in 11 sizes: 64, 70.4, 75.2, 77.8, 79.2, 80, 83.2, 86.4, 89.6, 90.7 and 100.8px. H2 comes in about 20 sizes, from 26px to 70px. Side by side:
  - Get Started: 64px H1.
  - Rates: 100.8px H1.
  - Learn articles: 38px section H2s.
  - Policies: 70px section H2s.
- Why it matters: going from one page to the next, the site feels stitched together from different projects, not like one local business. Readers also lose the cue for "this is a main section."
- Fix: put tokens in `summit-modern-system.css` and point every hero and section rule at them. Then delete the per-template `font-size: clamp(...)` on h1/h2 in `architecture.css`, `resource-library.css`, `fieldguide.css`, `summit-interior.css`, `quote-review/quote-review.css`, `mortgage-rates/rates.css`, `team-directory.css` and `learn/learn.css`.
  ```css
  :root{
    --fs-display: clamp(2.6rem, 2rem + 3.6vw, 5.25rem);   /* page H1, ~42px phone → 84px desktop */
    --fs-h2:      clamp(1.9rem, 1.5rem + 1.9vw, 3.25rem); /* section H2, ~30 → 52px */
    --fs-h2-read: clamp(1.6rem, 1.35rem + 1vw, 2.25rem);  /* H2 inside articles, policies, loan pages */
    --fs-h3:      clamp(1.25rem, 1.1rem + .6vw, 1.6rem);
    --fs-h4:      1.125rem;
  }
  body.atlas h1{font-size:var(--fs-display);line-height:1.03}
  body.atlas h2{font-size:var(--fs-h2);line-height:1.08}
  body.atlas :is(.prose,.learn-body,.summit-policy-body,.city-help,.resource-library main) h2{font-size:var(--fs-h2-read);line-height:1.12}
  body.atlas h3{font-size:var(--fs-h3);line-height:1.15}
  ```
  Keep the homepage hero H1 (75px) and the Rates hero as the only named exceptions.

**T2. Policy and other reading pages use poster-size H2s.** `/privacy-policy/`, `/terms-and-conditions/`, `/disclosures/`, `/licensing/`, `/accessibility/`, `/client-help/`, `/about/`, `/compare-loan-estimates/`, at 1440 and 1024.
- What you see: section H2s are 69.6px under an 83px H1, a ratio of 1.2. A one-line paragraph sits between 70px headings. The source is `architecture.css` `.route-section h2{font-size:clamp(2.3rem,5vw,4.35rem)}`.
- Why it matters: legal pages read like ads. A borrower scanning for "Who we share it with" can't tell a page title from a section title.
- Fix: `.summit-policy-body h2, body.atlas .route-section.prose h2{font-size:var(--fs-h2-read);line-height:1.12;margin:2.4rem 0 .6rem}`. Until T1 lands, use `clamp(1.6rem,1.35rem + 1vw,2.25rem)`. Client Help and About can take `--fs-h2`.

**T3. Reading text runs 80–146 characters per line.** At 1440 (and 1024 where checked):
  - City guide `dd` text: 94–99 cpl. Box Elder County `dd`: 146 cpl. `.city-help` intro: 137 cpl.
  - Loan pages (FHA, conventional, VA, refinance, reverse), `<details>` FAQ answers: 82–98 cpl.
  - Policies: 85–98 cpl.
  - Rate Assumptions: 122 cpl.
  - Client Help: 93 cpl.
  - Realtors prose: 99 cpl.
  - Learn articles: 78–84 cpl.
  - Homepage `.expert-results-intro`: 92 cpl.
- Why it matters: past about 75 characters the eye loses its place going back to the start of the next line. These are the pages where people read every word: loan rules, program eligibility, privacy terms.
- Fix: `body.atlas :is(.prose,.learn-body,.summit-policy-body,.city-help,.resource-library main,.rates-assumptions,details,dd) :is(p,li){max-width:68ch}`. Also add `body.atlas dd{max-width:68ch}`. Keep 55–70ch for long-form, per `visual-system.md`.

**T4. Interior H1s crowd the line under them (11–12px gap).** Loan pages, city and county guides, Learn, Realtors, appraisal prep, reviews, team, bios, policies, compare-loan-estimates. All viewports.
- What you see: an 80–86px Oswald H1 with only 11.2px (`.7rem`) before the lede. The descenders in "FHA home loans" and "Buying a home in Bountiful" nearly touch the paragraph. The source is `resource-library.css:3` `.resource-hero h1{margin:.57rem 0 .7rem}`, plus the same pattern on the team, policy and learn heroes. Home, Rates, Home Plan and Quote Review already use 20–31px.
- Why it matters: the first screen of most of the site looks cramped, and the promise line reads as part of the heading.
- Fix: `body.atlas main h1{margin-bottom:.3em}` (about 24px at desktop, 12px on phone). Then remove the `.7rem` and `.75rem` bottom margins in `resource-library.css`, `team-directory.css` and `learn/learn.css`.

**T5. Form help text in the tools drops to 12–13px.** At 1440 and 390:
  - Home Plan: `<small>` field hints at 12.48px, such as "What actually lands in your account after taxes…"
  - Buy-before-you-sell: `<small>` hints at 13.6px.
  - Appraisal prep: 13.76px.
  - Rates wizard: stepper labels ("1. Your loan") at 12.32px.
- Why it matters: these hints are what tell people which number to enter. At 12px on a phone, the buyers who need them most skip them.
- Fix: `body.atlas :is(form,.plan-sheet,.qw,.move-tool,.appraisal-prep) :is(small,.hint,.field-help){font-size:.9375rem;line-height:1.4;color:#48535C}` (15px). Stepper: `.qw-steps li{font-size:.875rem}` minimum.

**T6. The homepage hero action cards: helper text is small, bold, and wraps badly.** `/` at 1440, 1024 and 390.
- What you see: each of the three action cards has its title (`span`, 650) and helper line (`small`, about 13.4–13.8px) both bold, so the two lines don't separate. At 1440 and 1024, "Call us for a secure application link." leaves "link." alone on its own line, so the Apply card is taller and its title sits about 10px higher than the other two.
- Why it matters: the helper lines are where the real destination is labeled ("Call us…", "Nothing gets booked."), which the voice doc requires. They should be easy to read, and the three paths should line up evenly.
- Fix (`summit-reviewed-type.css`):
  ```css
  .summit-start-choice small{font-size:.9375rem;font-weight:450;line-height:1.35;text-wrap:pretty}
  .summit-start-actions{align-items:stretch}
  .summit-start-choice{align-content:start}
  ```
  Or shorten the copy to "Call for a secure application link."

**T7. Desktop navigation shrinks to 12.2px at 1024.** `/` and all pages at 1024.
- What you see: `.masthead nav a{font-size:clamp(.76rem,1.18vw,.87rem)}`, set in both `summit-modern-system.css:150` and `summit-reviewed-type.css:35`, gives 12.16px links at 1024 and 13.9px at 1440.
- Why it matters: the main navigation is the hardest text to read on the page, on tablets and small laptops. Realtors often use iPads in landscape.
- Fix: `.masthead nav a{font-size:max(.875rem, min(1.18vw, .9375rem))}` (14–15px), and delete the duplicate rule. If six links plus Client help plus Call Summit don't fit at 14px at 1024, switch to the menu button below 1100px. Don't shrink the type.

**T8. The five PDFs use P052 (a Palatino-style serif) and Inter, not Oswald and Work Sans.** `dist/downloads/*.pdf`: compare-loan-estimates worksheet, first-home checklist, move-up planning worksheet, refinance checklist, reverse mortgage checklist.
- What you see: serif headings and Inter body text. The source is `tools/downloads/build-downloads.mjs:119–130`. A visitor who downloads from an Oswald page gets a document that looks like it's from a different company.
- Why it matters: `visual-system.md` makes Summit printouts Oswald and Work Sans. Realtors forward these PDFs to buyers, so they're brand touchpoints.
- Fix in the builder, then rebuild (stage 2 should check all five):
  ```css
  @font-face{font-family:"Oswald";src:url(dist/fonts/oswald-preview.woff);font-weight:200 700}
  @font-face{font-family:"Work Sans";src:url(dist/fonts/worksans-preview.woff);font-weight:100 900}
  body{font:10pt/1.45 "Work Sans",Arial,sans-serif}
  h1{font:500 26pt/1.06 Oswald,"Arial Narrow",sans-serif;letter-spacing:-.005em;color:#183146}
  h2{font:500 15.5pt/1.15 Oswald,"Arial Narrow",sans-serif;color:#183146;margin:12pt 0 5pt}
  .field,th,.lines strong{font-weight:600}
  table{font-variant-numeric:tabular-nums}
  ```
  Use ink `#183146` (the site token) instead of `#12304a`. After that, `P052-*.otf`, `inter-latin.woff2` and `manrope-latin.woff2` are no longer used by any live page or PDF and can leave `dist/fonts/`.

### Minor

**T9. Home Plan and first-time-buyers H1s are tracked too tight (−0.05em).** `/home-plan/` and `/first-time-buyers/`, all widths.
- What you see: computed −3.9px at 78px. The source is `summit-interior.css:39`, which beats the global −0.012em on specificity. Oswald is already condensed, so letters in "Home Plan" start to touch.
- Fix: change the `letter-spacing` in `.atlas.summit-interior .j-hero h1,.atlas.summit-interior .plan-hero h1` to `-.012em`. Do the same in `home-plan/plan.css:5` (`-.04em` → `-.012em`) and `team-directory.css:2`.

**T10. Text sits directly on textures.**
- Where:
  - City and county heroes (wavy plaster) at 1440.
  - Loan-page heroes (plaster).
  - The "How Summit can help" / "Before you buy in…" side panels, where 16px body text sits on a woven texture.
  - The footer, where 14px links sit on a dark wood texture.
- Why it matters: the imagery plan says to never put body text on a texture. The pattern lowers effective contrast and makes the lede and side-panel copy fuzzy, especially on lower-quality screens.
- Fix: give the text block a plain panel, e.g. `.resource-aside,.city-aside{background:#FCFAF7}` with the texture only on a 6px top band. Or cap the texture opacity at 4% behind text. On city and loan heroes, put the lede on `background:#FCFAF7e6;padding:.75rem 1rem;max-width:60ch`, or move the texture to the right-hand image side only.

**T11. Quote Review H1 lines collide.** `/quote-review/` at 1440.
- What you see: three lines at `line-height:.97` (`quote-review/quote-review.css`). The "q" descender in "a quote?" nearly touches the apostrophe in "Let's".
- Fix: `.summit-quote-review h1{line-height:1.04}`. Also drop its `letter-spacing:-.045em`; computed is already −0.012em, so the rule is dead and only confuses.

**T12. A stray system font on Compare Loan Estimates.** `/compare-loan-estimates/`, all widths.
- What you see: the row labels "Monthly payment", "Lender fees" and "Cash to close" render in system-ui. The source is `fieldguide.css:60` `.atlas .quote-row strong{font-family:system-ui,sans-serif}`.
- Fix: `.atlas .quote-row strong{font-family:inherit;letter-spacing:0}`.

**T13. Font files load late and use the larger format.** Sitewide.
- What you see:
  - Fonts are `.woff` (Oswald 33.8KB, Work Sans 57.2KB), not `.woff2`.
  - Work Sans is never preloaded. Oswald is preloaded on only 24 pages (team, bios, about).
  - The homepage has 25 stylesheets ahead of font discovery.
- Why it matters: on phones the first screen paints in the fallback face, then swaps. The metric fallbacks soften the shift, but the swap is still visible on the hero.
- Fix:
  - Convert both variable fonts to woff2, subset to Basic Latin + Latin-1 + `’ ‘ “ ” – — • · …` + `$ % #`, keeping the `wght` axis. Expect about 22KB and 38KB.
  - Add to every page head: `<link rel="preload" href="/fonts/oswald.woff2" as="font" type="font/woff2" crossorigin>` and the same for Work Sans.
  - Use `src:url(...woff2) format("woff2"), url(...woff) format("woff")` in the single `@font-face` (see T14).

**T14. The same fonts are declared in four places, under two family names.**
- Where:
  - `summit-modern-system.css` (with the metric fallbacks).
  - `summit-reviewed-type.css` (duplicate).
  - `booking-preview/preview.css` (duplicate, no fallbacks).
  - `buyer-resources/resources.css`. This one uses the family names "Summit Preview Oswald" and "Summit Preview Work Sans", has no metric fallbacks, and sets the `.study-hero h1` in all caps at weight 550, against the "no all-caps headings" rule.
- Fix: keep only the `summit-modern-system.css` declarations. Remove the duplicates. In `resources.css`, delete lines 22–25 and set `.study-hero h1{text-transform:none;font-weight:500}`. Buyer Resources wasn't rendered in this pass; stage 2 should check it.

**T15. The live homepage's type depends on experiment folders.** `/`.
- What you see: `index.html` loads `/city-creek-examples/city.css` and `/homepage-options/editorial/style.css`. Those folders are marked as experiments.
- Why it matters: deleting or editing an experiment would silently change the live homepage.
- Fix: move the rules the homepage uses into `summit-homepage.css` and drop the two links.

**T16. The "Example only" label is the site's only all-caps text, and it's small.** `/` sample comparison.
- What you see: `p.home-compare-flag` at 13.1px, uppercase, +0.04em. The neighboring APR figures and disclaimer are 13.3–13.8px.
- Why it matters: this text is what keeps sample pricing clearly labeled (hard rule 3), so it can't be the hardest text to read.
- Fix: `.home-compare-flag{font-size:.875rem;letter-spacing:.06em}`. Raise the comparison's disclaimer `p` and the APR `span` to `.875rem` (14px).

**T17. Homepage hero lede leading is tight on phones.** `/` at 390 and 320.
- What you see: 16px with 22.7px leading (1.42), light text on a dark photo.
- Fix: `@media (max-width:600px){body.atlas .cc-stage>p{line-height:1.5}}`. Then recheck that all three actions still end above the fold at 320×568; stage 2 should measure this, since `visual-system.md` notes there's no spare room.

### Polish

**T18. One-word last lines in headlines.**
- Where:
  - "Want a second / opinion?" (home, 1440).
  - "Common mortgage / questions" (home, 320).
  - First-time buyers H1 ends on "home?" (390).
  - "Licensing and / disclosures" (licensing H1, 390).
  - "Equal Housing / Opportunity" (disclosures and licensing, 390).
  - "Nearby city / guides" (Bountiful, 1024).
  - "Make the / introduction" (realtors, 320).
  - "Cookies and / analytics" (privacy, 320).
- Cause: `text-wrap:balance` is set, but `max-width: 13ch/14ch` caps on those headings force the break.
- Fix: loosen the caps to `max-width:18ch` on `.summit-hybrid .home-reviews h2`, `.summit-interior .j-hero h1` and `.whole-section-text h2`. Add `text-wrap:pretty` as the fallback for h2/h3 inside reading pages.

**T19. Legal-page sibling links are 12px on phones.** Policy pages at 390 and 320.
- What you see: the related-page links (Privacy Policy, Terms…) at 12px.
- Fix: set them to `.875rem` minimum and give them a 44px tap height.

**T20. City-page small print.** `/utah/*` at all widths.
- What you see: "Open" and "Paused" status pills at 12.5px, and the `.city-help-source` line at 14px running 136 cpl.
- Fix: pills `.8125rem` with weight 600; `.city-help-source{max-width:75ch}`.

**T21. Compare-loan-estimates PDF: no room to answer the last question.**
- What you see: "What accounts for the biggest difference?" has its single answer line sitting on the footer rule, so it reads as a double line with no space to write.
- Fix in `build-downloads.mjs`: give that worksheet `lines(..., 2)` and `footer{margin-top:max(auto,14pt)}`, or cut row padding to `td{padding:6.5pt 10pt}` to free space.

## Not verified

- **Keyboard-only pass:** focus visibility on text links and the hero actions. The focus styles exist in CSS, but I didn't run a keyboard pass this session. Stage 2 should tab through home, Rates, Home Plan and one policy page.
- **Layout shift from the font swap:** not measured. Stage 2 should read CLS at 390 with throttled network.
- **Rates wizard results:** I didn't complete the wizard to its results screen. Tabular figures are only confirmed in CSS (`wizard.css` `.qw-table-wrap table`). Stage 2 should run a sample quote and inspect the result table.
- **Apostrophes in the PDF text layer:** extracting the PDF text gives `ʼ` (U+02BC) for the apostrophes, even though the builder source uses `’`. It may only be how Skia maps Inter's glyphs. Copying text from a PDF and searching for "you'll" would show whether it's real.
- **The subset sizes in T13 are estimates.** I didn't run the conversion.
- **Text on textures (T10):** contrast numbers are for `summit-design-visual` and QC to measure. I judged readability from screenshots only.

## Verdict (stage 1, typography)

**RETURN to fix.** T1–T8 should be fixed before shipping. T1 (scale tokens) and T3 (measure) cover most pages with two small CSS additions. T8 needs a PDF rebuild. The minor items are cheap and can ride along. Polish items can be follow-ups.
