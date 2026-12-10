# Design review 2026-12-08: stage 2, first-level QC

Checked 2026-12-09 by `summit-design-qc`. Report only: no site, portal or CSS file was changed.

## Verdict: RETURN

Most fixes hold. Eight major items need work first:

- **Recorded as fixed, but not fixed:** policy headings (T2/V-08) and long lines (T3).
- **Contrast:** the homepage headline at 320px, and an invisible newsletter label.
- **Layout breaks:** a covered sentence on `/realtors/`, and oversized radio buttons in the quote tool.
- **Layout shift when fonts load:** `/first-time-buyers/` at 390, and the agent page at 1024.

## How it was checked

- 36 routes at 1440x900, 1024x768, 390x844 and 320x568, in headless Chrome with its own profile. Outside sites were blocked, so no analytics ran.
- "Slow connection" means 1.6 Mbps, 150ms delay and an empty cache. "Fonts delayed" means the font files arrive 1.5 seconds late.
- The agent page ran on a local mock with a fake session. No accounts were made.
- **"Tried"** means the CSS was applied only in the test browser and re-measured. **"Not tried"** means it was not.
- Reviewed against the project's font rule (Oswald 500 and Source Sans 3, AGENTS.md). The `summit-web-style` skill still says Source Serif 4 and needs updating.

## FAIL: major

Unless noted, add each rule at the end of `dist/summit-system.css`.

### F1. Policy page headings are still poster size (T2, V-08): NOT FIXED

- **Where:** `/privacy-policy/`, `/licensing/`, `/disclosures/`, `/accessibility/`, terms and document retention.
- **Measured:** H2 is 51.4px at 1440, 43.5px at 1024 and 30.4px at 320. The claim was 26–36px.
- **Why it matters:** someone looking for one policy answer gets headings that compete with the page title.
- **Cause:** `main>section>.layout>h2` outranks the reading-page rule.
- **Fix (tried: 36px, 31.8px, 25.6px):**

```css
body.atlas:not(#_) main>section>.layout.summit-policy-body>h2{font-size:var(--fs-h2-read);line-height:var(--lh-h2-read)}
```

### F2. Reading lines are still too long (T3): NOT FIXED

- **Where and measured, longest line in characters:**
  - `/privacy-policy/`: 109 at 1440 and 1024; 29 of 37 multi-line blocks are over 75.
  - `/realtors/`: 111.
  - `/rate-assumptions/`: 133 at 1440, 124 at 1024.
- **Why it matters:** readers lose their place in the pages that explain terms and rates.
- **Cause:** the V-07 rule on line 290 (`max-width:790px`) outranks the 68ch rule. `/rate-assumptions/` isn't in the 68ch rule at all. 68ch is also about 82 characters in Source Sans 3, so use 60ch.
- **Fix (tried: longest line 74 on privacy, 71 on Realtors, 73 on rate assumptions; no overflow):**

```css
body.atlas:not(#_) main>section>.layout.prose>:is(p,ul,ol):not(#_){max-width:60ch}
body.atlas:not(#_) :is(.assumptions-intro,.assumptions-grid,.assumptions-help) :is(p,li){max-width:60ch}
```

- Also set `--measure:60ch` on line 31. Not tried sitewide.

### F3. Homepage headline runs over bright sky on phones: new

- **Where:** `/` at 320x568, and slightly at 390x844.
- **Measured against the lightest pixel in the text box:**

| Text | 320 | 390 | Needed |
|---|---|---|---|
| H1 | 1.33:1 | 2.20:1 | 3:1 |
| Intro paragraph | 2.53:1 | 7.78:1 | 4.5:1 |

- At 320, 1% of the H1 box is at or under 1.70:1, around the end of "service." At 390 only a few pixels are under 3:1. `fixes.md` recorded 9.1:1 as the lowest for the intro.
- **Why it matters:** it's the first line a buyer reads, often outdoors on a phone.
- **Likely cause at 320:** the short-phone rule (line 374) moved the headline up onto the bright part of the photo.
- **Fix (tried: H1 6.98:1 at 320 and 7.18:1 at 390; paragraph over 10:1, both measured as white text).** It darkens the photo, so the design director should look at it:

```css
@media (max-width:700px){
  body.atlas:not(#_) .cc-shade{background:linear-gradient(180deg,#10293940 0%,#102939b8 16%,#102939e8 37%,#102939 58%)}
}
@media (max-width:700px) and (max-height:700px){
  body.atlas:not(#_) .cc-shade{background:linear-gradient(180deg,#10293966 0%,#102939c7 5%,#102939e0 22%,#102939f2 37%,#102939 58%)}
}
```

### F4. Newsletter "Email address" label is invisible: new

- **Where:** `/`, all four widths.
- **Measured:** navy text on the same navy, `rgb(24,49,70)` on `rgb(24,49,70)`, 1.00:1.
- **Why it matters:** once someone types, nothing visible says what the field is. It also leaves a blank gap in the card.
- **Fix (tried: label turns cream, consent text unchanged):**

```css
body.atlas:not(#_) #summit-newsletter-form>label:first-of-type{color:#fcfaf6}
```

### F5. Button covers its description on `/realtors/`: new

- **Where:** "Sign in and tools" list at 1440 and 1024. 390 and 320 are fine.
- **Measured:** "Training slides and videos" overlaps its text by 16px and 15px, hiding the start of "Slides and recordings".
- **Why it matters:** it looks broken to the Realtors the page is meant to win.
- **Fix (tried: 31px gap at 1440, 36px at 768, phones unchanged).** Keep the media query; without it the phone layout breaks:

```css
@media (min-width:701px){
  body.atlas:not(#_) .program-list>div{grid-template-columns:minmax(0,15rem) minmax(0,1fr)}
}
```

### F6. Giant radio button in the quote tool: new

- **Where:** `/mortgage-rates/` at 1440, 1024 and 320. The homepage quote tool uses the same markup.
- **Measured:** the "Buy a home" radio is 47x48px and its label wraps to two lines. "Refinance" is 13x48px.
- **Why it matters:** it's the first control in the main lead tool, and it looks like a bug.
- **Fix (tried: both 17x17px, labels 44px tall):**

```css
body.atlas:not(#_) .rates-mode input[type=radio]{width:1.05rem;height:1.05rem;min-height:0;flex:none;padding:0}
```

### F7. `/first-time-buyers/` jumps when the font loads: new

- **Where:** 390x844.
- **Measured:** layout shift 0.1232 on the slow connection and with fonts delayed. The limit is 0.1. The hero buttons go from two rows to one and the card moves up 57px.
- **Why it matters:** a buyer can tap the wrong thing as the page moves.
- **Cause:** the bold fallback font reuses the regular font's 92.5% size. Arial Bold needs 89.1%.
- **Fix (tried: shift drops to 0; the six other page and width pairs tested were the same or better):** in `dist/summit-modern-system.css`, in the second "Summit Source Sans 3 Fallback" block (`font-weight:500 900`):

```css
size-adjust:89.1%;
ascent-override:112.3%;
descent-override:36.6%;
```

- Don't paste what `fallback-metrics.mjs --weight 600 --local "Arial Bold"` prints (99.5%). It doesn't match the direct measurement; it probably isn't loading Arial Bold.

### F8. Agent page jumps when the font loads

- **Where:** agent page (`portal/public/agent.html`) at 1024 with three tool cards.
- **Measured:** layout shift 0.258 in all six slow runs; fast runs ranged from 0.029 to 0.384. At 390 it's 0.003 or less.
- **Why it matters:** the tool buttons move as a Realtor goes to click.
- **Cause:** `portal.css` has no size-matched fallback fonts.
- **Fix (tried with three cards: 0.031 at 1024; 1440 goes from 0.019 to 0.025):** in `portal/public/portal.css`, after the two agent `@font-face` rules, and replacing the two `.agents` font-family values:

```css
@font-face{font-family:"Summit Source Sans Fallback";src:local("Arial"),local("ArialMT");font-weight:400 499;size-adjust:92.5%;ascent-override:108.1%;descent-override:35.2%;line-gap-override:0%}
@font-face{font-family:"Summit Source Sans Fallback";src:local("Arial Bold"),local("Arial-BoldMT");font-weight:500 900;size-adjust:89.1%;ascent-override:112.3%;descent-override:36.6%;line-gap-override:0%}
@font-face{font-family:"Summit Oswald Fallback";src:local("Arial"),local("ArialMT");size-adjust:86.8%;ascent-override:137.4%;descent-override:33.3%;line-gap-override:0%}
body.agents{font-family:"Summit Source Sans","Summit Source Sans Fallback",system-ui,sans-serif}
.agents :is(h1,h2,h3){font-family:"Summit Oswald","Summit Oswald Fallback","Arial Narrow",sans-serif}
```

## FAIL: minor

| # | Page and width | Measured | Why it matters | Fix |
|---|---|---|---|---|
| F9 | V-04, all widths: Learn, `/invest/`, `/buy-before-you-sell/`, advisor bio, quote tool, homepage upload box | Cool blue, gray or green backgrounds remain, e.g. `.learn-next` #dce8f3, `.j-end` #e5ede9. "Every page" is not true. | Pages feel like two different sites | Tried on Learn, invest, buy-before-you-sell and the upload box: `body.atlas:not(#_) :is(.learn-next,.j-tint,.j-end,.advisor-details,.qw-local-status,.home-drop){background:var(--surf-stone)}`. Keep the upload box's `.is-over` and `.has-file` colors. |
| F10 | 14px floor: city guides, quote result, Home Plan, `/invest/`, homepage at 320 | City photo caption 12.48px; Home Plan `.budget-figures small` 13.12px; `/invest/` `.fine` 13.28px; `.qw-assumptions dt` 13.6px; quote jump links 13.6px | Small print is hard to read on a phone | `body.atlas:not(#_) :is(.city-photo figcaption,.budget-figures small,.fine,.qw-assumptions dt){font-size:var(--fs-fine)}` (result confirmed on the caption only). In `summit-reviewed-type.css` line 47 change `.85rem` to `.875rem` (not tried). |
| F11 | MOT-03, `/team_member/alan-blood/` at 390 and 320: PARTLY FIXED | The "Play Alan's introduction" label touches the play mark in the poster at 390 and covers part of it at 320 | Looks sloppy on Alan's own page | Tried, label clears the mark at all widths: `body.atlas:not(#_) .advisor-player .advisor-play{grid-template-columns:minmax(0,1fr);place-items:end start}` |
| F12 | MOT-04, menu at 744x1133 and 700x1500: PARTLY FIXED | A tap on the dimmed area leaves the menu open | Small-tablet users expect it to close | `dist/summit-menu.mjs`, document click handler: `if (menu.open && (e.target === menu \|\| !menu.contains(e.target))) menu.open = false;` Not tried. |
| F13 | M13/V-03: PARTLY FIXED. `/home-plan/` "Compare my budget", `/buy-before-you-sell/` "Save on this device" | Older blues (#205a99, #225789) and 4px corners; the system is #195480 and 6px | Buttons don't match | `body.atlas:not(#_) :is(.budget-primary,.move-button){background:var(--btn-secondary-bg);border-color:var(--btn-secondary-bg);border-radius:var(--btn-radius)}`. Blue tried, corners not. |
| F14 | "One lime button per screen": `/home-plan/` and `/` | Lime buttons 378px apart on Home Plan; 574px and 782px apart on the homepage | Two "main" actions compete | Make the second one `is-secondary`. Not tried. |
| F15 | `/` `#estimate`, 1440 and 390 | 0px between the intro text and the calculator's top line | Text looks cut off | Padding applied in the trial: `body.atlas:not(#_) .home-aff-intro{padding-bottom:2rem}` |
| F16 | City guides (seen on Ogden) | Each place row shows "Details +" mid-row and a chevron | Two signs for one action | Tried: `body.atlas:not(#_) .city-place-open{display:none}` |
| F17 | Tap height under 44px at 390 (UX m4/p3, never claimed) | FAQ questions 26–35px, breadcrumb 26px, sidebar "Get my numbers" 26px, "Watch on YouTube" 24px, reviews pill 22px | Easy to miss with a thumb | Give each `min-height:44px` with `display:inline-flex;align-items:center`; for FAQ `summary`, `padding-block:.6rem`. Not tried. |
| F18 | `/mortgage-rates/` (UX m6, never claimed) | Headings go from H1 to H3 | Screen reader users lose the outline | Change the step `h3` to `h2` in `mortgage-rates/index.html`, plus CSS and scripts that target `h3`. Not tried. |
| F19 | Every page (T13) | `source-sans-3.woff2` is 170KB; about 29KB was planned. On the slow connection it finishes at 4.8s on the homepage. | Phones show the stand-in font longer | Replace with a Latin subset, weights 400–600, then re-measure the fallback. |
| F20 | `/` and `/first-time-buyers/` at 1440 | `summit-brick.webp` 245KB, `summit-foothills-1536.webp` 356KB | Slower first visit | Re-export each under 200KB. |
| F21 | Agent page forms and table | Fields 15.2px, so iPhones zoom in; table headings 13.12px | Annoying on a Realtor's phone | Tried, 16px and 14px: `.agents :is(input,select){font-size:1rem}.agents th{font-size:.875rem}` in `portal.css` |
| F22 | Agent page tap size at 390 | Sign out 60x26, Delete 64x36, share links 23px tall | Delete and Sign out are easy to mis-tap | `min-height:44px` with `inline-flex` on those three. Not tried. |

## FAIL: polish

- **MOT-07:** hovering the disabled "Resume saved plan" button still changes its color slightly, `rgb(239,237,232)` to `rgb(238,234,227)`. Limit that hover rule to `:not(:disabled)`.
- **Reviews widget, `/` at 390:** while the widget loads, or if it never does, keyboard users land on an invisible frame. In `reviews-widget.mjs`, set `frame.tabIndex=-1` at creation and remove it when the height message arrives. Not tried.
- **Agent cards:** the LoanBaseCamp button wraps to two lines at 320 (72px tall), and every card has an equally strong blue button. Shorten that label and keep solid blue for the most-used tool.

## PASS

| Item | Status | Measurement |
|---|---|---|
| `npm test` | PASS | All 9 groups |
| Sideways overflow | PASS | 0 on 144 of 144 page and width pairs |
| Source Sans 3 and Oswald rendering | PASS | Real web fonts on all 36 routes at 1440 and 390 |
| Regular fallback metrics | PASS | Tool output matches the CSS: 92.5 / 108.1 / 35.2 / 0% |
| Layout shift, normal load | PASS | Highest 0.0046; 0 at 390 and 320 |
| Layout shift, slow connection at 390 | PASS except F7 | 9 of 10 pages at 0.056 or less |
| Homepage at 320x568 | PASS | Actions end at 380, 446 and 531px, the same with the stand-in font |
| Homepage surfaces, slat strips (V-01, V-02) | VERIFIED | Matches the planned order; strips gone |
| Other text on photo or charcoal texture | PASS | Lowest: footer links 8.89:1, hero card lines 8.01:1, reviews intro 10.92:1, Expert Results intro 12.09:1 |
| B1 cash-to-close card | VERIFIED | Label 118px and value 235px at 1440; stacked at 390 and 320 |
| M2, M3 menu and T7 header | VERIFIED | Five items, one row from 761 to 1440, nothing wraps; 14–15px |
| M4 first-screen actions | VERIFIED | `/refinance/` and Ogden; refinance preselect works |
| M5 phone quote result | VERIFIED | Heading takes focus 98px from the top, below the 69px header; swipe hint shows; first column stays put |
| M6 field size | VERIFIED | None under 16px on the 36 public routes |
| M7 money formats | VERIFIED | `$450,000`, `450k` and `$ 450 000` become 450000 in the quote tool; `$8,000` and `8k` work in Home Plan |
| M8 error message | VERIFIED | Appears, marks and focuses the field, then clears |
| M10 Realtors outline buttons | VERIFIED | But see F5 |
| M14 month field focus | VERIFIED | 3px outline |
| M3 (imagery) hero image sizes | VERIFIED | 800 file on phones, 1200 at 1024, 1536 at 1440 |
| MOT-01, 02, 08, reduced motion | VERIFIED | Press scales to .98; accordion fades in 0.2s; no animation with reduced motion |
| MOT-04 on phones | VERIFIED | "Close" label, Escape returns focus, 44px links, panel scrolls |
| MOT-09 tabular figures | VERIFIED | On in the quote table; digits are equal width |
| Keyboard focus | PASS | 10 re-review pages at 1440 and 390, up to 110 stops each: every stop has a visible outline except the reviews frame; none hidden by the header |
| One H1 per page | PASS | 36 of 36 |
| Agent tool cards | PASS except F8, F21, F22 | No overflow with 3 or 5 cards at 4 widths; buttons line up, 46px tall; focus ring 3px on 12 stops |

## Not a real issue

- The overlaps my script flagged on "(opens in a new tab)" and the large quote mark are hidden or decorative text.
- On `/get-started/` and `/rate-assumptions/` the open menu still says "Menu". Those pages allow no scripts; `fixes.md` says so.

## Could not verify

- **Safari, Firefox and real phones.** Everything ran in headless Chrome on Windows.
- **The Google reviews widget with real content.** Outside sites were blocked. The reviews section's content also measures 17–73px taller than its box at 1024, 390 and 320; cause not found.
- **The agent page with a real account,** and the two optional cards (training, Touradoor) with real links.
- **Pages outside the 36 routes.** 152 live pages share this CSS.
- **Money formats on other calculators.** `/buy-before-you-sell/`, `/first-time-buyers/` and `/reverse-mortgage/` still use number fields in the code and don't load the money script. `fixes.md` didn't claim them.
- **All fixes applied together.** They were tried in groups, not as one final stylesheet.
- **Not checked one by one:** MOT-10 to MOT-12, and the remaining minor stage 1 items.
- **Out of scope:** new photos, headshots and PDFs.

## Director sign-off for the preview, 2026-12-10

**Verdict: APPROVE WITH NOTES** (`summit-design-director`), private noindex preview only, not launch. Blockers: none. F3's darker homepage photo approved. F1–F6 confirmed in a browser at one width each by the main session on 2026-12-10; F7 and F8 match the tried fixes in the files but weren't re-measured. Also fixed: F9–F13, F16, F18, F21 and the reviews-frame polish item. Before launch: re-measure F3 contrast and F7/F8 layout shift, run `summit-design-qc` again and `summit-design-second-review`, and finish F14, F15, F17, F19, F20, F22 and the polish list.
