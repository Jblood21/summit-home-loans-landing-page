# Design review 2026-12-08: fix step

Fix step for the five stage-1 reviews in this folder (ux, visual, typography, imagery, motion). Date: 2026-12-08. Nothing is committed or deployed.

**Result:** every blocker and major that didn't need new photos or Alan's input is fixed, plus the font change Alan decided mid-pass (Oswald 500 + Source Sans 3). One file is still needed before the font change is complete: the Source Sans 3 woff2 (see "Font change"). `npm test` passes in all 9 groups.

## How the fixes are built

- **One new last-loaded sheet**, `dist/summit-system.css`, linked last in the head of all 152 live pages. Tokens (type, surfaces, radii, buttons, motion) and every sitewide rule live there, in 8 numbered sections. Rules use the prefix `body.atlas:not(#_)`, which outranks the older class-based sheets without `!important`.
- **`dist/summit-menu.mjs`**: the phone menu's Close label, Escape and click-outside. The menu is a native `<details>`, so it works without the script. `/get-started/` and `/rate-assumptions/` allow no scripts in their CSP, so they don't load it; the CSP was not loosened.
- **`dist/money-input.mjs`**: lets money fields take `$450,000` and `450k`. Loaded on the homepage, `/home-plan/` and `/mortgage-rates/`.
- **Dev-only tools, no new dependencies:** `tools/fonts/woff-to-woff2.mjs`, `tools/fonts/fallback-metrics.mjs`, `tools/images/responsive.mjs` (headless Chrome over CDP).
- The header, phone menu and footer links were rewritten on the 152 live pages. The experiment folders (`homepage-options`, `city-creek-examples`, `rocket-examples`) and `booking-preview` were left alone.

## Alan's decisions

| Decision | Done |
|---|---|
| 1. Remove the wood-slat strip beside the homepage reviews and the oak-slat band above the tools | Yes. Both removed; the reviews band is now charcoal with a paper card (see V-01). |
| 2. Five-item main menu | Yes. Buy · Refinance & reverse · Rates & tools · Guides · About. Placement proposal below. |
| 3. No Google review count anywhere | Yes. None on the site (checked across all live pages). `docs/launch-plan.md` item updated. `admin/launch-checklist.json` C5 still says "re-verify or remove": left for the admin owner. |
| 4. Type scale tokens with the current families | Done, then superseded by the font change below. |
| 5. (Mid-pass) Oswald 500 + Source Sans 3, per `docs/design/font-study/recommendation.md` | Done except the font file itself. See "Font change". |

### Menu placement (proposal)

| Width | Main links | Utility row |
|---|---|---|
| Over 1100px | Buy · Refinance & reverse · Rates & tools · Guides · About | Realtors · Client help · **Call Summit** button |
| 901–1100px | Same five, 14px | Realtors · Call Summit (Client help moves to the footer and phone menu) |
| 761–900px | Same five | Call Summit only |
| Phones (760px and under) | **Menu** button: five groups with their main pages under them | Logo · Call Summit · Menu. The menu's last group: For Realtors, Client help, Call Summit 801-855-8535 |

Phone menu groups: **Buy** (first-time buyers, loan options, buy before you sell) · **Refinance & reverse** (reverse mortgages) · **Rates & tools** (sample rate quote, Home Plan, compare Loan Estimates) · **Guides** (home buying guide, city guides) · **About** (our team, reviews).

- The section you're in is underlined (`is-section`, plus `aria-current` on the page itself).
- Desktop dropdowns are optional later. Every second-level page is reachable from the section page and the footer, so they aren't needed now.

## Font change (Alan, mid-pass)

**Done**

- **Families:** headings Oswald 500 (`--summit-display`); everything else Source Sans 3 (`--summit-body`). Work Sans is gone from the site's CSS and pages.
- **@font-face:** one per family in `summit-modern-system.css`. `booking-preview/preview.css` keeps its own because that page loads no other sheet.
  - Source Sans 3 is declared as variable, weight 400–600, `font-display:swap`.
  - `font-synthesis:none` on body, so the browser never fakes bold or italic.
- **Preloads:** both fonts on all 152 live pages (`/fonts/oswald.woff2`, `/fonts/source-sans-3.woff2`).
- **Fallback face:** "Summit Source Sans 3 Fallback" uses local Arial for 400 and Arial Bold for 500–600 (needed because synthesis is off).
  - The metric overrides must be measured from the real file. `node tools/fonts/fallback-metrics.mjs dist/fonts/source-sans-3.woff2` prints the four lines to paste.
  - That tool reproduces the old Work Sans fallback (111.5/83.4/21.8% vs 111.6/83.3/21.8%) and Oswald fallback values.
- **Type scale tokens** from the recommendation, in `summit-system.css`: `--fs-display`, `--fs-h2`, `--fs-h2-read`, `--fs-h3`, `--fs-h4`, `--fs-lede`, `--fs-body`, `--fs-button`, `--fs-small` (15px), `--fs-fine` (14px), line heights, `--fw-on-dark:450`.
  - The homepage hero H1 keeps its approved size.
- **Where the tokens apply:**
  - Body text: plain paragraphs, lists and fields use `--fs-body` (17–18px).
  - Ledes: the paragraph under each H1 uses `--fs-lede`.
  - H4: Source Sans 3 600.
  - Buttons: 16–17px, weight 600.
  - Tables: explicit tabular, lining figures.
- **450 on dark:** hero lede, hero card helper lines, footer text, reviews intro and Expert Results intro.
- **Nothing below 14px:** the footer column heads and legal line, all `.atlas-button` labels, the homepage compare table, city-guide links and status labels, policy sibling links, roster card text, the Home Plan step labels and tool sample text were all 10.9–13.9px.
  - A text-node sweep of 36 routes at 390 and 1440 now finds nothing under 14px.
- **Removed:** `fonts/worksans.woff2` and `fonts/worksans-preview.woff`.

**Kept, because something still uses them**

- `P052-*.otf` and `inter-latin.woff2`: the PDF builder (`tools/downloads/build-downloads.mjs`). PDFs are out of scope until the content pass.
- `manrope-latin.woff2`: `scripts/build-home-budget-video.py`.
- `OFL-WorkSans.txt`: the sample-quote PDF (`mortgage-rates/report-type.mjs`) embeds Work Sans metrics and points to this notice.
- `oswald.woff2` is the existing variable file (weights 200–700, 29.8KB), not a static 500. Cutting a static 500 subset needs a font tool that isn't installed. Optional; the variable file works.

**Still needed: the Source Sans 3 file**

- Source Sans 3 isn't on this machine (the font study loaded it from Google Fonts), and I don't download files without Alan's own OK.
- **Until it's added,** body text shows in Arial and the browser logs a 404 for the preload on every page.
- **To finish:**
  1. Put the variable woff2 (wght 400–600, Latin) at `dist/fonts/source-sans-3.woff2`. Source: Google Fonts or Adobe's GitHub release, OFL, about 29KB.
  2. Add `dist/fonts/OFL-SourceSans3.txt` from the same release.
  3. Run `node tools/fonts/fallback-metrics.mjs dist/fonts/source-sans-3.woff2` and paste its output into the 400 fallback face in `summit-modern-system.css`.
  4. Recheck the homepage at 320×568.

**Checks done with the Arial fallback** (a worst case, because Arial is wider than Source Sans 3)

- Homepage at 320×568: all three hero actions end above the fold. The third ends at 538px; before this pass it ended at 598px.
  - The fix only trims the empty space above the hero H1 on short phones (max-height 700px). The H1 size and the 390×844 layout are unchanged.
- Contrast of 450-weight text against its lightest background pixel:

| Text | Size | Lowest contrast | Background |
|---|---|---|---|
| Hero lede | 18px phone, 20px desktop | 9.1:1 | hero photo |
| Hero card helper lines | 15px | 8.0:1 | |
| Footer links | 15px | 9.6:1 | charcoal texture |
| Footer legal line | 14px | 9.8:1 | charcoal texture |
| Reviews intro | 17–18px | 11.0:1 | |
| Expert Results intro | 17–18px | 12.1:1 | |

Contrast depends on color, not the font, so these hold after the swap.

## UX (ux.md)

| Finding | What changed |
|---|---|
| **B1** cash-to-close card unreadable | `/first-time-buyers/` rows use a fixed label column and a wide value column, left-aligned, and stack under 420px. Checked at 390. |
| **M1** "live" rate quote heading | Not changed: content/legal item, per the brief. |
| **M2** no way into reverse mortgages and guides | Main menu ("Refinance & reverse", "Guides"), phone menu groups, and two new footer links (Reverse mortgages, Guides) on 152 pages. The refinance page links "62 or older? Compare a reverse mortgage". |
| **M3** more than five top-level items | Five-item menu (see above). |
| **M4** no next step in the first screen | Hero actions added (see the label list below). Refinance: "Compare sample refinance options" (opens the quote tool set to refinance) plus Call Summit. VA and the five loan pages: "Compare sample loan options" plus Call Summit. Commercial, construction, doctor and "more" loans: Call Summit. Learn articles and city guides: "Talk to a local advisor · 801-855-8535". |
| **M5** phone quote result | Swipe hint above each result table under 640px; the first column stays put; the result heading takes focus and scrolls into view (instant with reduced motion). Checked at 390. |
| **M6** fields under 16px zoom on iOS | All fields 16px or more on phones, and now `--fs-body` (17px) in main content. Audit: no field under 16px on 36 routes at 390 and 320. |
| **M7** money formats | `$450,000`, `450,000` and `450k` all become 450000 (checked in the quote tool). |
| **M8** browser pop-up errors | The quote tool shows a Summit message panel under the step, marks the field (`aria-invalid`, `aria-describedby`), focuses it, and clears the message when you fix it. Step 1 with no loan picked: "Pick at least one loan to compare." |
| **M9 / M10** tap targets | "How do I…?" cards were already whole-card links; the Expert Results guide links and the quote jump links are now at least 44px tall. Realtors and Client help: bare `.atlas-button` links are outline buttons. |
| **M11** Realtor sign-in | Not changed: content decision. |
| **M12** quote upload sends nothing | Not changed: content/legal decision. |
| **M13 / V-03** one button system | Three buttons, tokens in `summit-system.css`: lime primary (one per screen), blue secondary, white outline; a clear outline variant on dark bands. On the homepage, five extra lime buttons became outline. |
| **M14** Home Plan field with no focus outline | Month and date inputs get the standard focus outline. |

## Visual (visual.md)

| Finding | What changed |
|---|---|
| **V-01** homepage falls apart below the brick | Homepage surfaces follow one sequence: photo, stone, brick, charcoal, white, photo, paper, white, charcoal, white, stone, white, city photos, white, photo, charcoal. Reviews: charcoal with a paper card and an oak top edge. Expert Results: charcoal with paper cards. City band: stone, with an Ogden, Brigham City and Logan photo row and credits. Photo slots needing new photos are marked `IMAGE SLOT` (reviews, process, team, Kaysville). |
| **V-02** slat strips | Removed (Alan's decision 1). |
| **V-04** cool colors | The old cool tokens map onto the warm palette on every page. |
| **V-05** five interior hero looks | One content hero: plain stone, ink text, a rule under it (`.atlas-intro`, `.resource-hero`, `.roster-intro`, `.j-hero`, `.study-hero`). Learn's navy gradient is gone. City heroes have no background texture. |
| **V-06** text on textures | No body text sits on a texture; one texture per screen. |
| **V-07** column jumps | Prose sections use the full layout width; their text is capped at 790px. |
| **V-08** policy headings too big | Reading-page H2s use `--fs-h2-read` (26–36px) with space above. |
| **V-12** homepage depends on experiment CSS | `dist/summit-home-legacy.css` holds a verbatim copy of the two experiment sheets. The homepage links it in the same position. |
| **V-09** PDFs | Not changed (PDFs are rebuilt in the content pass). |
| V-10, V-11, V-14, V-16, V-18 | Need new photos; see the imagery slots. |

## Typography (typography.md)

| Finding | What changed |
|---|---|
| **T1** no shared scale | Tokens and rules in `summit-system.css` section 2 (pairing D values). |
| **T2** poster H2s on reading pages | `--fs-h2-read`. |
| **T3** long lines | 68ch maximum for reading text; 40ch for the hero lede. |
| **T4** crowded H1 gap | H1 margin-bottom is .3em. |
| **T5** 12–13px help text | 15px. |
| **T6** hero card helper text | 15px, weight 450, cards stretch to equal height. |
| **T7** 12.2px nav at 1024 | 15px; 14px between 901 and 1100px. Header checked at 1024, 1100 and 1440: one row, nothing hidden that isn't in the phone menu. |
| **T8** PDF fonts | Not changed (PDFs are out of scope). |
| **T9** tight tracking | −0.012em on all H1s. |
| **T13** late, large font files | woff2 files and preloads on every page. Font subsetting was not done (needs a font tool that isn't installed). |
| **T14** fonts declared in four places | One @font-face per family in `summit-modern-system.css`; the copies in `summit-reviewed-type.css` and `buyer-resources/resources.css` were removed. |
| **T15** | Same fix as V-12. |
| T16, T19, T20 | Covered by the 14px floor (policy sibling links 15px, city small print 14–15px). |

## Imagery (imagery.md)

| Finding | What changed |
|---|---|
| **M1** oak-slat band | Removed. |
| **M2** brick blurry on phones | At 760px and under the brick tiles at 900px wide from the top instead of being stretched. |
| **M3** no srcset | WebP sizes and `srcset`/`sizes` for the hero (480–1536), Layton (800/1600), foothills (800–1536) and all 47 city photos (480/800/1200). `tools/seo/city-help.mjs` now writes the city `srcset` itself, so regenerating keeps it. |
| **M9** contour texture on city heroes | Removed. |
| **M10** no provenance | `docs/design/image-sources.md` started, one row per served image. AI images and textures are marked "unknown" / "not cleared". |
| **m3** brick washed to mud | Reviews card is plain paper. |
| Unused rug assets | `textures/rug.webp` and `summit-textures.css` deleted. The textures were moved into `summit-modern-system.css`, which removes the `@import`. |
| M4, M5, M6, M7, M8, O1–O7 | Need new photos or a shoot. Slots are marked; nothing generated. |

`image-sources.md` lists seven texture files that no live page uses any more: contours, leather, limestone, oak-slats, oatmeal, plaster and timber. They are safe to delete once the experiment folders go.

## Motion (motion.md)

| Finding | What changed |
|---|---|
| **MOT-01** | Motion tokens (durations, easings, distances) and one shared transition rule. Only opacity and transform move; colors may fade on hover. |
| **MOT-02** | Pressed state: buttons scale to .98, cards move down 1px. |
| **MOT-03** | Bio video: one play button, label no longer collides (checked at 390). |
| **MOT-04** | Phone menu: open state, "Close" label, chevron, panel scroll, scrim, closes on Escape (focus returns to the button), outside click and link choice. Checked at 390. |
| **MOT-05 / 06** | One hover color per button role; hover only on devices that hover. |
| **MOT-07** | Disabled buttons don't react. |
| **MOT-08** | Accordion chevron turns; content fades in. |
| **MOT-09** | Tabular figures on live numbers and tables. |
| **MOT-10** | Quote steps: progress styling no longer shifts text; steps fade. |
| **MOT-11 / 12** | City place dialog fades in; the video chip joins the card hover. |
| Reduced motion | One `prefers-reduced-motion` block turns movement off. |

## Labels added (for the content team)

These are design labels added where a fix needed one. Reword freely:

- "Compare sample refinance options"
- "Compare sample loan options"
- "Talk to a local advisor · 801-855-8535"
- "62 or older? Compare a reverse mortgage"
- "Call Summit 801-855-8535"
- Phone menu group items (listed above) and "For Realtors"
- Quote tool messages: "Pick at least one loan to compare." and the swipe hint "Swipe to see Loan 2…"

## Not done, and why

- **Content or legal:** UX M1 ("live rate quote" heading), M11 (Realtor sign-in), M12 (quote upload).
- **Needs new photos or a shoot:** imagery briefs O1–O7, staff headshots (M5), Kaysville and other city reshoots (M6), video thumbnails (V-14 / M8), a 2400px seamless brick tile. Slots are commented.
- **PDFs:** V-09, T8, V-21, T21. They are rebuilt in the content pass.
- **Font subsetting and a static Oswald 500:** no font tool installed. The current files work.
- **The Source Sans 3 file:** see "Font change".
- **Dead code to clean up later:**
  - Per-template font-size rules in the older sheets are now overridden and can be deleted.
  - The generators in `scripts/*.py` still emit the old header.
  - The git-ignored `.claude/scratch/share-maker.mjs` and `thumbs-maker.mjs` still name Work Sans.

## Tests

- `npm test`: all 9 groups pass, before and after.
  - The chat knowledge was rebuilt with `node tools/chat/build-knowledge.mjs`. The builder now skips the new call links, hero actions and photo credits.
  - The SEO city overlay runs clean on a second pass.
  - Another session changed the homepage team list during this pass (10:14–10:28). The chat knowledge was rebuilt after its last change; if that session changes pages again, rerun the builder before `npm test`.
- **Private headless Chrome, 36 routes at 1440, 1024, 390 and 320:**
  - No horizontal overflow (144 of 144).
  - No field under 16px on phones.
  - No text under 14px.
  - No console errors apart from the missing-font 404.
- **Quote tool at 390:**
  - The refinance preselect works.
  - The empty-pick error appears, focuses the field, and clears.
  - `$450,000` and `450k` both become 450000.
  - The result heading takes focus, and both swipe hints show.

## Pages to re-review

- `/` at all widths: the surface sequence, city row and hero at 320×568.
- `/first-time-buyers/` (B1), `/refinance/` (M4), `/mortgage-rates/` (M5, M8), `/home-plan/` (M7, M14)
- `/realtors/` (M10), `/learn/` and one article (heroes), `/utah/ogden/` (city hero, srcset), `/privacy-policy/` (V-08)
- `/team_member/alan-blood/` (MOT-03)
- The header and phone menu on any page at 390 and 1024.
- Once the Source Sans 3 file is in: every page, for the body font.

## Not verified

- **Real Source Sans 3 rendering, the fallback metrics and the swap's layout shift.** Add the file, run the metrics tool, then measure layout shift at 390 on a throttled connection.
- **Safari and Firefox.** All checks ran in headless Chrome. Opening the homepage and quote tool in both would confirm them.
- **Whether `layton-neighborhood.webp` is really Layton.** Its source isn't recorded.
- **Whether the five new hero labels are right for compliance.** The content team checks them.
