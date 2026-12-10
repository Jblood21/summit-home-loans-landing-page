# Full-site design review, 2026-12-08: Stage 1, UX and experience design

Reviewer: `summit-design-ux` (stage 1 analyst). Date: 2026-12-08. Report only; no site files were edited.

## Scope and method

- **Site:** `dist/` as served at http://127.0.0.1:4175/ (v43 preview).
- **Routes reviewed (32):** `/`, `/buy/`, `/refinance/`, `/reverse-mortgage/`, `/first-time-buyers/`, `/loan-options/`, `/mortgage-loans/fha-loans/`, `/va-home-loans/`, `/mortgage-rates/` (quote tool), `/home-plan/`, `/compare-loan-estimates/`, `/quote-review/`, `/learn/`, `/learn/utah-closing-costs/`, `/learn/buying-before-you-sell/`, `/utah/kaysville/`, `/utah/layton/`, `/utah/davis-county/`, `/about-us/team/`, `/team_member/alan-blood/`, `/team_member/james-blood/`, `/realtors/`, `/realtors/sign-in/`, `/reviews/`, `/get-started/` (contact), `/about/`, `/client-help/`, `/tools/`, `/privacy-policy/`, `/disclosures/`, `/accessibility/`, `/licensing/`.
- **Skipped as instructed:** `homepage-options/`, `city-creek-examples/`, `rocket-examples/`, `realtors/events/`, `realtors/training/`, `portal/`.
- **How:** Headless Chrome, driven page by page at 1440×900, 1024×768, 390×844 (mobile, touch) and 320×568 (mobile, touch). On every route I measured horizontal overflow, headings, landmarks, tap targets, form labels, font sizes, contrast, fixed overlays and console errors. I walked the first 25 Tab stops at 1440 and 390 and checked the page with reduced motion turned on. I also clicked through the homepage quote wizard, the Home Plan, the mobile menu, the team search, the refinance email form and the homepage quote upload. (I used a separate headless browser so I wouldn't disturb the other reviewers' tabs.)
- **Rules applied:** `AGENTS.md`, `docs/handoff/visual-system.md`, `docs/handoff/voice-and-decisions.md`, `docs/design/imagery-and-textures-plan.md`, alan-web-build-standards (Hick, Fitts, Doherty, Postel, Miller, one primary CTA per viewport, 44px targets), and WCAG 2.2 AA.

## What already works (keep it)

- No horizontal scrolling on any of the 32 routes at 320px.
- Every page has a skip link to `#main`, one `main`, a header, a footer and a single H1.
- The 3px focus ring shows on every Tab stop tested except the one listed in M14.
- Reduced motion is honored: no running animations, and no content stays hidden while it waits for a scroll reveal.
- No banners, pop-ups or dialogs block any page on load.
- The three homepage hero actions fit inside the first screen at 390×844 and at 320×568 (the last one ends at y=567).
- The lead forms (`lead-forms.mjs`) handle errors well: an error summary with `role=alert`, links to each field, and `aria-invalid` plus `aria-describedby`. Use them as the model for the quote wizard (M8).
- The team search has a good empty state ("No one matches that name…"), announced through a live region.
- James Blood has no booking path ("Contact James" only), as the rule requires.

## Findings

Severity follows `docs/design/review-process.md`. Each finding gives the page and viewport, what you see, why it matters, and the fix.

### Blocker

**B1. First-time buyers: the "What makes up your cash to close" card is unreadable**
- **Where:** `/first-time-buyers/`, hero card. Seen at 1440, 390 and 320.
- **What you see:** The labels "Down payment" and "Closing costs and prepaids" print on top of their descriptions. The label column computes to 0px wide (`grid-template-columns: 0px 355px`).
- **Why it matters:** This is the first thing a first-time buyer reads, and the words overlap into nonsense.
- **Cause:** `summit-interior.css:88` sets `.summit-interior .j-feature .j-rows>div{grid-template-columns:minmax(0,1fr) auto}`. That rule was written for short numbers. With sentence-length descriptions, the `auto` column takes all the width.
- **Fix:** Add, after line 88:
  ```css
  .summit-interior .j-feature-card .j-rows>div{grid-template-columns:minmax(6.5rem,.8fr) minmax(0,1.6fr)}
  .summit-interior .j-feature-card .j-rows dd{text-align:left}
  @media (max-width:420px){.summit-interior .j-feature-card .j-rows>div{grid-template-columns:1fr;gap:.2rem}}
  ```
  Then recheck any other `.j-feature` card that holds numbers. Those can keep `minmax(0,1fr) auto` through a modifier class.

### Major

**M1. The rate tool is titled "live", but it shows sample pricing**
- **Where:** Homepage H2 and `/mortgage-rates/` H1, "Customize your live rate quote". All viewports.
- **What you see:** The intro says "You should be able to get a real quote you can use to start looking at homes". The box directly below says "Sample pricing only… The rates and APRs are hypothetical."
- **Why it matters:** A borrower reads "live" and "real", then finds hypothetical numbers. That is the kind of promise the voice rules forbid, and it costs trust at the moment of decision.
- **Fix:** Retitle both to something that matches what the tool does, such as "Compare sample loan options". Replace the "real quote" sentence with what the tool actually returns: payment and cash to close for up to three options, sample pricing, and a call for an actual quote. Route the new copy through `summit-legal-checker`, since it is a rate claim.

**M2. Reverse-mortgage families and the Learn guides have no way in from navigation**
- **Where:** Sitewide; tested at 1440 and 390.
- **What you see:**
  - Reverse: `/reverse-mortgage/` is not in the header, the mobile menu or the footer. On the homepage at 390, the first link to it is about y≈6,800, roughly eight screens down. `/buy/`, `/refinance/`, `/tools/` and `/about/` don't link to it at all.
  - Learn: `/learn/` (31 guides) is linked only from `/sitemap/`. Header, footer, Buy, Refinance and Tools all leave it out.
- **Why it matters:** A reverse-mortgage family can't find its next step within one screen, and the guides are effectively hidden.
- **Fix, cheap now:** In the footer "Explore" column, add `<a href="/reverse-mortgage/">Reverse mortgages</a>` and `<a href="/learn/">Guides</a>` on every page. On `/refinance/` and `/loan-options/`, add a row link "62 or older? Compare a reverse mortgage". In the homepage "How do I…?" grid, move "…tell whether a reverse mortgage would help?" into the first three cards.
- **Fix, structural:** See M3.

**M3. The header has more than five top-level items**
- **Where:** All pages, 1440 and 1024.
- **What you see:** Buy, Refinance, Rates, Tools, For Realtors, About, plus Client help and Call Summit. That is 6 primary items and 2 utility items.
- **Why it matters:** It breaks Alan's 5-item rule (Hick), and it still leaves out Reverse and Learn.
- **Fix:** A proposal for Alan to decide. Primary nav: **Buy · Refinance & reverse · Rates & tools · Guides · About**. Utility row: Realtors, Client help, Call Summit. Until Alan decides, ship the M2 footer links.

**M4. Several pages have no next step in the first screen**
- **Where:** `/refinance/`, `/mortgage-loans/fha-loans/`, `/va-home-loans/`, `/learn/` articles and the city guides. Seen at 1440 and 390.
- **What you see:** No button or action anywhere in the first viewport. On `/refinance/`, the first action is a 26px-tall "Prepare for a rate quote" text link, well below the fold.
- **Why it matters:** A refinance shopper doesn't see where to go next.
- **Fix:** Under the H1 lead of `/refinance/` and the loan pages, add the same pattern `/first-time-buyers/` already uses:
  ```html
  <div class="j-buttons">
    <a class="atlas-button lime" href="/#rate-quote">Compare sample refinance options</a>
    <a class="atlas-button quiet" href="tel:+18018558535">Call Summit</a>
  </div>
  ```
  If possible, preselect Refinance in the wizard through `?purpose=refinance`. For city and Learn pages, one quiet text link is enough ("Talk to a local advisor").

**M5. On a phone, the quote result is hard to compare and opens in the middle**
- **Where:** Homepage wizard and `/mortgage-rates/`, at 390.
- **What you see:**
  - The payment and cash-to-close tables are 497px wide inside a 320px box. Loan 2 and Loan 3 sit off to the right, with no cue to swipe, and the row labels scroll away with the data.
  - After "Show my sample quote", focus moves to the 2,651px-tall `#sample-quote-result`. The page lands with its top at −863px, partway down the payment table.
- **Why it matters:** Comparing options is the whole point of the tool, and here it takes two hands and guesswork.
- **Fix:**
  - At `max-width:640px`, make the row header sticky: `.qw-result th[scope=row]{position:sticky;left:0;background:inherit;z-index:1}`.
  - Add a visible hint above each table: "Swipe to see Loan 2 and Loan 3 →".
  - Better: render one card per loan, stacked.
  - On show, call `q('qw-result-title').setAttribute('tabindex','-1'); q('qw-result-title').focus(); result.scrollIntoView({block:'start'})` instead of focusing the whole section.

**M6. On phones, form fields under 16px make iOS zoom in when tapped**
- **Where:** Measured at 390:
  - `/first-time-buyers/` cash form inputs: 14.08px
  - `/compare-loan-estimates/` inputs: 14.08px
  - Email-me forms on `/refinance/` and `/reverse-mortgage/`: 15.2px
  - Reverse calculator selects and the homepage wizard select: 15.04px
- **Why it matters:** iOS Safari zooms in on any field under 16px. The borrower then has to pinch back out on every field.
- **Fix:** `@media (max-width:760px){.atlas input:not([type=checkbox]):not([type=radio]),.atlas select,.atlas textarea{font-size:16px}}` in the shared sheet that loads last (`summit-modern-system.css`).

**M7. Money fields won't take the formats people actually type**
- **Where:** Homepage "How much home fits your budget?", `/home-plan/` and the wizard price field. All viewports.
- **What you see:** These are `type="number"` fields, yet their placeholders show commas ("450,000", "8,000", "3,400"). A number field won't accept "$" or ",".
- **Why it matters:** Typing what the placeholder shows, or "$450k", fails. That breaks the Postel rule.
- **Fix:** Change these to `type="text" inputmode="decimal" autocomplete="off"`. Normalize on input and blur: strip `$`, `,` and spaces, turn `k` into ×1,000, then show the formatted value. Keep validation in JS, with a message such as "Enter an amount like 450,000". Placeholders should be examples ("e.g. 450,000"), never "0".

**M8. Quote wizard errors are brief browser pop-ups, not Summit messages**
- **Where:** Homepage and `/mortgage-rates/` wizard. All viewports.
- **What you see:** `verify()` uses `setCustomValidity`/`reportValidity`. The messages are "Please fill out this field." and "Choose at least one loan option to compare." They show as browser bubbles that disappear after a moment. `#qw-error` (`role=alert`) stays hidden, and fields never get `aria-invalid`. In testing, pressing Continue on step 1 with nothing chosen gave no lasting feedback.
- **Why it matters:** It breaks the Doherty rule (an unacknowledged click), and the errors don't tell people how to fix the problem in Summit's voice.
- **Fix:** For each failed check, write a plain message into `#qw-error`, unhide it, and set `aria-invalid="true"` and `aria-describedby="qw-error"` on the field. Focus the first bad field. Reuse the error-summary pattern from `lead-forms.mjs`. Example message: "Pick at least one loan to compare. FHA and Conventional 3% are a good start."

**M9. Homepage "How do I…?" cards look tappable, but only a tiny link works**
- **Where:** Homepage `#loan-paths` (7 cards) and the Expert Results guide links, at 390.
- **What you see:** Each card is bordered and looks like a button. Only the inner link (about 19px tall) responds.
- **Fix:** `.loan-path-card{position:relative} .loan-path-card a::after{content:"";position:absolute;inset:0}`, using the real card class, and keep the visible link text as is. Do the same for `.expert-guide-link`, or give it `min-height:44px;display:inline-flex;align-items:center`.

**M10. On the Realtors page, the main actions look like plain text**
- **Where:** `/realtors/`, the "Realtor sign-in" and "Appraisal prep tool" buttons. 1440 and 390.
- **What you see:** They use `.atlas-button` with no modifier class. That class has a transparent background and a transparent border (`architecture.css`), so the "buttons" look like bold labels.
- **Fix:** Add `quiet-light` styling or the class `atlas-button outline` with `.atlas-button.outline{background:#fff;border:1px solid #195480;color:#183146}` and hover `#EEEAE3`. Apply it to every bare `.atlas-button` sitewide.

**M11. "Realtor sign-in" has nothing to sign in to**
- **Where:** `/realtors/sign-in/`. All viewports.
- **What you see:** The title promises sign-in, but the page says "Summit agent accounts are opening soon." The only action is a phone number inside a paragraph.
- **Why it matters:** An agent who taps "Realtor sign-in" hits a dead end.
- **Fix:** Put the status in the first screen: "Agent accounts open soon. Call 801-855-8535 and we'll set yours up." Add a lime "Call to set up my account" `tel:` button, and an ARIVE link only once that destination is verified (AGENTS.md hard rule 2). On `/realtors/`, label the action "Realtor sign-in (opening soon)".

**M12. The homepage quote upload takes a file, name and phone, then tells you nothing was sent**
- **Where:** Homepage `#quote-upload`. All viewports.
- **What you see:** The visitor picks a file, types a name and phone, ticks consent and submits. Only then does the page say "Uploads aren't switched on yet… Please call us." The preview note sits under the submit button. Meanwhile `/quote-review/` gives a different route for the same task (call first).
- **Why it matters:** It wastes the borrower's effort and gives two different instructions for one job.
- **Fix:** Until a Summit-owned destination is approved, replace the form with the `/quote-review/` pattern: one lime button "Ask how to send my quote securely" (`tel:`), with the three "What happens next" steps kept. If the form must stay for the preview, move `.home-upload-note` above the drop zone and disable the submit button with a visible reason.

**M13. Too many lime "primary" buttons on the homepage, so none stands out**
- **Where:** Homepage, all viewports.
- **What you see:** 16 sections and about 17,500px of scrolling at 390. Roughly 20 lime buttons, often two per screen:
  - "Build my Home Plan" + "Explore buyer resources"
  - "Explore loan options", "See all buyer questions", "Explore city guides", stacked a few hundred px apart
- **Why it matters:** It breaks the Von Restorff rule and the one-primary-per-screen rule.
- **Fix:**
  - Keep lime for: Continue / Show my sample quote, Send/Go over my quote, Build my Home Plan, Set my budget, Subscribe.
  - Change "Explore buyer resources", "Explore loan options", "See all buyer questions", "Explore city guides" and "Call a local advisor" (inside the wizard aside) to the quiet outline style from M10.
  - Leave the Alan-approved matching pair "Go over my quote" / "Meet the Summit team" as is.

**M14. One Home Plan field shows no focus outline**
- **Where:** `/home-plan/`, "Purchase month" (`input[name=buyDate]`, `type=month`). 390, keyboard.
- **What you see:** When the field has focus, the outline is `none`.
- **Why it matters:** Keyboard users lose their place. This fails WCAG 2.4.7.
- **Fix:** `.atlas input[type=month]:focus-within,.atlas input[type=date]:focus-within{outline:3px solid #286CB5;outline-offset:3px}`. Also note that `type=month` falls back to a plain text field in desktop Safari and Firefox. Add `placeholder="YYYY-MM"` and parse that format, or use two selects (month and year).

### Minor

**m1. Mobile menu**
- **Where:** All pages, 390/320.
- **What you see:** Escape doesn't close the `<details>` menu. The label stays "Menu" when open. There's no scrim or bottom edge, so the list runs into the page. Items are 13.3px.
- **Fix:**
  - Close on Escape and on link click (a small script on `header details`).
  - Swap the summary text to "Close" when open: `details[open] summary .label-open{display:inline}`.
  - Add `box-shadow:0 12px 24px #18314626;border-bottom:1px solid #DAD4CA` to the panel.
  - Set item font-size to 1rem.

**m2. Homepage hero at 390: the headline sits over the family**
- **What you see:** The headline overlaps the people in the photo, which the "no text over faces" rule forbids.
- **Fix:** At ≤480px, set `.cc-hero img{object-position:72% 18%}` and put a 30–35% band of image above the text (or crop the image to a top band). Check that all three actions still end above y=568 at 320. The imagery reviewer may own this one.

**m3. Desktop navigation targets are small**
- **What you see:** Nav links are 23px tall at 1440 and 19px tall with 12.16px text at 1024. Spacing just about passes WCAG 2.5.8, but they miss the 44px house rule.
- **Fix:** `.desktop-links a{min-height:44px;display:inline-flex;align-items:center;font-size:.95rem}`. At 1024, move "Client help" into the menu so the row fits.

**m4. Standalone small links**
- **What you see:**
  - Breadcrumb `.crumb` links are 16–19px tall.
  - CFPB/HUD/VA resource lists on loan pages are 19px tall.
  - `.city-help-source` links are 16px.
  - The homepage review-rail link is 21px at 390.
  - Footer "Tools" and "Terms" are 36–43px wide.
- **Fix:** `.crumb, .resource-list li a, .city-help-source a{display:inline-block;padding-block:.65rem}` and footer links `min-width:44px`.

**m5. Breadcrumbs are inconsistent and read like eyebrows**
- **What you see:** A "Summit Home Loans" crumb sits above Buy, Compare, Reviews, About and Tools. "Buy a home" sits above the Learn index, and "Loan options" above Refinance and Reverse. None of them is marked up as a breadcrumb.
- **Fix:** Use `<nav aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">…</li></ol></nav>`. The Learn index's parent is Home; articles go Home › Guides. Drop the crumb on top-level pages.

**m6. Heading skip on the rate tool**
- **Where:** `/mortgage-rates/`.
- **What you see:** The headings jump from H1 to H3 ("What are you looking to do?").
- **Fix:** On that page, make the wizard step titles H2, or add a visually plain H2 "Your sample comparison" above the wizard.

**m7. Home Plan empty states**
- **What you see:** "Resume saved plan" and "Delete saved plan" show even when nothing is saved. Placeholders of "0" look like entered values.
- **Fix:** Hide `#plan-resume` and the delete button until the storage key exists, and show "No saved plan on this device yet." Use blank placeholders, or "e.g. 6,500".

**m8. Quote result buttons use three different styles**
- **What you see:** The result actions are a lime fill, an outline, and an outline that is also underlined ("Call Summit for an actual quote").
- **Fix:** Lime for "Download comparison PDF". The M10 outline style, with no underline, for "Edit my options" and "Call Summit for an actual quote". "See rate assumptions" stays a text link.

**m9. Small text**
- **What you see:**
  - Legal page body is 14.88px. Footer copyright is 10.9px.
  - Wizard progress labels are 12.3px; APR sub-labels 12.1px at 390; Home Plan hints about 12.5px.
- **Fix:** Policy body 1rem. Copyright .8rem. Hint text no smaller than .875rem.

**m10. Reviews page**
- **What you see:** `/reviews/` has two links to the same place: "Read reviews on Google" and "Read full reviews on Google".
- **Fix:** Keep the lime button and drop the second link. (Real review text is still an open decision; nothing to add until then.)

**m11. Console errors**
- **What you see:** `/mortgage-rates/` and `/quote-review/` request `/realtors/realtor-catalog.mjs` and get a 404. That may be tied to Realtor work in progress. `/favicon.ico` returns 404 on every page.
- **Fix:** Remove or guard the import. Add `<link rel="icon" href="/images/summit-favicon.svg">` (asset to supply).

**m12. Alan's bio**
- **What you see:** The note "Sample calendar" sits after the "Meet with Alan" button and reads as a label for "Call the Summit office". The video poster shows two play symbols.
- **Fix:** Put the note under the button as helper text ("Sample calendar. Nothing gets booked."). Remove the play symbol baked into the poster image and keep the overlay button.

**m13. Autofill**
- **What you see:** The newsletter email field has `autocomplete="off"`. The wizard form has `autocomplete="off"` on the whole form, and ZIP has no hint.
- **Fix:** Use `autocomplete="email"` for the newsletter. Remove the form-level `off` and set `autocomplete="postal-code"` on ZIP.

**m14. The Realtor sign-in page has the rug border above the header**
- **What you see:** The stripe pushes the header 30px down on this one page. The textures plan puts the rug border above the footer.
- **Fix:** Remove the top border from `realtors/sign-in/sign-in.css` (the `body`-level rule).

### Polish

**p1. Homepage at 1440:** about 100px of empty stone band below the reviews pill before "Customize your…". Trim the top padding of `#rate-quote` by about 48px.

**p2. Hero action heights don't match:** the three actions are 91/84/91px tall, and "Ask a Question" sits 3px lower. Set `.summit-start-choice{align-self:stretch}` on the row.

**p3. Duplicate video actions:** each Expert Results video has both a "Play video" button and a 24px "Watch on YouTube" link. Keep the button, and make the YouTube link a 44px-tall row or drop it.

**p4. Too many stylesheets:** interior pages load 9 stylesheets, which slows perceived speed. Combining them is a later performance task, not a design change.

## Counts

| Severity | Count |
|---|---|
| Blocker | 1 |
| Major | 14 |
| Minor | 14 |
| Polish | 4 |

## Open decision for Alan (not a defect)

The global `summit-web-style` skill names Source Serif 4 / Source Sans 3. This project's `AGENTS.md` hard rule 6 and `visual-system.md` require Oswald / Work Sans, which every reviewed page renders. I reviewed against the project rule. The type reviewer should confirm which one wins.

## Not verified

- **iOS zoom and number-field behavior on a real iPhone.** The 16px threshold and number-field input rejection are known browser behavior; I measured font sizes but didn't test on a device. Check: tap the fields in M6 and M7 on an iPhone.
- **Screen reader output.** NVDA/VoiceOver weren't run. Check: VoiceOver on the wizard steps and the result.
- **Layout shift and load timing.** Not measured. Handed to stage 2 QC.
- **The 1024px pages were measured but not screenshotted.** Check: eyeball home, rates and Home Plan at 1024.
- **Pages not in this scope:** `/affordability/`, `/buy-before-you-sell/`, `/booking-preview/`, `/home-buying-guide/`, `/buyer-resources/`.
- **The `realtor-catalog.mjs` 404** may be temporary while other agents work on Realtor pages. Check: rerun after their work lands.

## Verdict (stage 1, UX)

**RETURN TO FIX.** B1 must be fixed before anything ships. M1 also needs the legal check. M2 and M3 need Alan's navigation decision; the footer links in M2 can go in now. The rest have exact fixes above and can be done in the fix step, then go to stage 2 QC.
