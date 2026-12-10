# Summit font study: recommendation

Date: 2026-12-08. Prepared by `summit-design-type`, with `summit-design-visual`, signed by `summit-design-director`. Study only: no site files were changed.

Specimen: `docs/design/font-study/index.html`. Screenshots: `font-study-1440.png` and `font-study-390.png` in the same folder.

## The answer

**Keep Oswald 500 for headings. Switch the body text from Work Sans to Source Sans 3.**

- Oswald is what makes the approved hero, the share image and the brick section look like Summit. It's also the part of The Mortgage Expert's look Alan likes. Changing it would undo approved work for no gain.
- Source Sans 3 reads better on phones at the size we need. It fits about 50 characters on a phone line where Work Sans fits 45, so body text can go up from 16px to 17px and still fit more words. It also halves the body font download (about 29KB vs 50KB) and is the body font the Summit style skill already names.
- This leaves one open question for Alan (see "Decision for Alan"): the style skill says Source **Serif** 4 for headlines. This recommendation keeps Oswald instead.

## Ranking

| Rank | Pairing | Verdict |
|---|---|---|
| 1 | **D. Oswald 500 + Source Sans 3** | Recommended. Keeps the approved headline look; easier reading on phones; lighter files. |
| 2 | A. Oswald 500 + Work Sans (current) | Acceptable if Alan wants zero change. Very legible, but wide, heavier, and it's what makes the hero action cards wrap. |
| 3 | B. Source Serif 4 + Source Sans 3 (style skill) | Warm and trustworthy, but softer. It drops the confident hero Alan approved. Best kept for print and long letters, if anywhere. |
| 4 | C. Barlow Condensed + Barlow (reference-site inspired) | Same signage idea as Oswald with nothing gained. The worst number and letter shapes of the four, and the heaviest download. |

## What Alan likely likes about The Mortgage Expert

Measured from the site's stylesheet and computed styles on Dec 8, 2026, for study only:

- **It already uses the same two fonts as Summit:** Oswald for headings and Work Sans for text, loaded from Google Fonts. Summit's current pair was taken from that site (`visual-system.md` says so).
- **Confident, poster-like headlines.** Oswald 500 in ALL CAPS, very large: 71px H1 and 55px H2 at 1440 wide, 39px on a phone, with tight 1.1 line spacing. Dark forest green `#15300E` on white. This is the strong first impression.
- **Generous body text.** Work Sans 400 at 18px in the main content, dark gray `#333`.
- **Bold, simple buttons.** Rounded pill buttons in Work Sans 500, uppercase, gold `#A08639` on white or dark.
- **A clear contrast between tall, narrow headlines and wide, open text.** This contrast, more than either font alone, is what reads as "expert and approachable."

Why it may not be ideal to copy as-is:

- All-caps headlines are slower to read, especially for older readers, and the project rules already ban them.
- Text outside the main content falls back to 14px, and body line spacing is only 1.43.
- The gold link color is too light for small text.

Summit keeps the contrast and the confidence (Oswald 500, big headlines, 17–18px body) and drops the caps and the small text.

## The four pairings

All four are under the SIL Open Font License and can be self-hosted as woff2. Sizes are Google's Latin-subset woff2 files, measured Dec 8, 2026. A custom subset (see "Files") will come out close to these.

| | A. Oswald + Work Sans | B. Source Serif 4 + Source Sans 3 | C. Barlow Condensed + Barlow | D. Oswald + Source Sans 3 |
|---|---|---|---|---|
| Body size on phone | 16px | 17px | 17px | 17px |
| x-height (share of font size) | 50.0% (8.0px at 16) | 48.4% (8.2px at 17) | 51.6% (8.8px at 17) | 48.4% (8.2px at 17) |
| Characters per phone line (354px column) | 45 | 50 | 49 | 50 |
| Tabular figures | Yes (proportional by default) | Yes (tabular by default) | Yes (proportional by default) | Yes (tabular by default) |
| 1 / l / I and 0 / O told apart | Good (tailed l) | Good (tailed l) | Poor (l and I look the same; 0 and O close) | Good |
| Weights needed | Oswald 500; Work Sans 400, 600 | Serif 600; Sans 400, 600 | Cond. 600; Barlow 400, 600 | Oswald 500; Source Sans 400, 450, 600 |
| Download, woff2 | 12.7 + 50.3 (variable) ≈ **63KB** | 21.5 (static 600, no optical sizes) + 28.9 (variable) ≈ **50KB** | 22.3 + 22.2 + 22.8 (static only) ≈ **67KB** | 12.7 + 28.9 (variable) ≈ **42KB** |

Today the site ships both fonts as .woff, 91KB in total (33.8KB + 57.2KB).

### A. Oswald 500 + Work Sans (current)

- **Fit:** Good. It's the approved look, and the warmth of Work Sans suits a hometown lender.
- **Phone legibility:** Very good letter shapes. But Work Sans is wide: at 16px it fits only 45 characters on a phone line. Going to 17px would drop that to about 42, which is why the site is stuck at 16px.
- **In tools:** Numbers are clear and line up once tabular figures are switched on. Work Sans 600 in buttons and table labels reads heavy and wide.
- **With the palette:** Fine on white and stone. Its wide 600 weight looks crowded inside the blue hero cards.
- **The catch:** It's what makes "Call us for a secure application link." wrap to three lines in the hero cards at 1440 (typography review T6). The specimen shows the same wrap.

### B. Source Serif 4 + Source Sans 3 (style skill)

- **Fit:** Warm and established. It sits well on the brick and oak, and the palette board's own titles are set in a serif.
- **The problem:** It changes the hero Alan approved. "Hometown service. Wholesale pricing." loses its punch and breaks to four lines on both phone and desktop panels, where Oswald holds three. It reads more like a bank or a magazine than a local shop.
- **Phone legibility:** The body is the same as D, so very good. Serif headlines are fine at H1–H2 sizes but weak at small sizes on dark backgrounds.
- **Files:** Use static 600 only (21.5KB). The variable version with optical sizes is 122KB.
- **With the palette:** Elegant with oak and brick, softer against the photo. Best saved for print letters if Alan wants a serif somewhere.

### C. Barlow Condensed + Barlow (reference-site inspired)

- **Idea:** It takes what Alan likes on the reference site (tall condensed headline, roomy body, one family throughout) with a Western road-sign flavor.
- **Why it ranks last:**
  - It looks almost the same as Oswald in the hero, so there's nothing to gain from switching.
  - The body face has the weakest number and letter shapes: 1, l and I are nearly identical, and so are 0 and O. That's a real risk in rate tables for older readers.
  - It has no variable file, so three weights cost 67KB.
  - It reads a bit sporty and industrial next to the oak and brick.

### D. Oswald 500 + Source Sans 3 (recommended)

- **Fit:** The hero, brick and share image keep their Oswald voice. The body becomes calmer and more compact, which suits forms, tables and long city guides.
- **Phone legibility:** 17px Source Sans 3 has a slightly larger x-height than 16px Work Sans (8.2px vs 8.0px). It still fits 50 characters a line instead of 45. Clear 1/l/I and 0/O.
- **On dark surfaces:** Use weight 450 (hero lede, hero card helper text, footer). At 400 it looks a little thin on the photo and the charcoal. The specimen already does this.
- **In tools:** Figures are tabular by default and stay lined up in tables. The four money columns fit a 354px phone row without clipping. The hero card helper text fits in two lines at every width checked.
- **With the palette:** Neutral and warm. It lets the brick, oak and navy carry the character instead of competing with them. Its 600 weight sits cleanly in blue buttons and on the charcoal footer.
- **Decks and email:** Both fonts are free Google fonts, so the same pair can be used in slides and documents.

## Exact weights and files for the fix pass

| Font | Weights | File | Notes |
|---|---|---|---|
| Oswald | 500 only | `/fonts/oswald-500.woff2` (static, about 13KB) | No 600/700. No italics. |
| Source Sans 3 | 400, 450, 600 (variable `wght` 400–600) | `/fonts/source-sans-3.woff2` (variable, about 29KB or less once cut to 400–600) | No italic file. Set `font-synthesis: none` so the browser never fakes one. Emphasis uses 600. |

- Subset both to Basic Latin, Latin-1, `’ ‘ “ ” – — • · … $ % #`. Keep the `tnum` and `lnum` features and the `wght` axis.
- `font-display: swap`.
- Preload both files on every page.
- One `@font-face` per family, in `summit-modern-system.css` only (typography review T14).
- Add `OFL-SourceSans3.txt` beside the font files.
- Make a new metric-matched fallback face for Source Sans 3 (size-adjust and ascent/descent overrides measured from the new file). The Work Sans fallback's 111.6% would be wrong for it.
- Keep the existing Oswald fallback.
- Remove Work Sans, plus the old Inter, Manrope and P052 files once no page or PDF uses them.
- The PDF builder (typography review T8) should use the same two fonts.

## Type scale tokens

Phone sizes are at 390px wide; desktop sizes are at 1440px. Use `rem` (1rem = 16px).

| Token | Use | Phone | Desktop | CSS value | Line height | Font, weight |
|---|---|---|---|---|---|---|
| `--fs-display` | Page H1 | 46px (42px at 320) | 84px | `clamp(2.6rem, 2rem + 3.6vw, 5.25rem)` | 1.03 | Oswald 500, −0.012em |
| (homepage hero H1) | Named exception | 46px | 75px (as approved) | keep current | 1.03 | Oswald 500 |
| `--fs-h2` | Section H2 | 31px | 51px | `clamp(1.9rem, 1.5rem + 1.9vw, 3.25rem)` | 1.08 | Oswald 500, −0.012em |
| `--fs-h2-read` | H2 in articles, policies, loan pages, city guides | 26px | 36px | `clamp(1.6rem, 1.35rem + 1vw, 2.25rem)` | 1.12 | Oswald 500 |
| `--fs-h3` | H3 | 20px | 26px | `clamp(1.25rem, 1.1rem + .6vw, 1.6rem)` | 1.15 | Oswald 500, 0 tracking |
| `--fs-h4` | H4, card titles, table group labels | 19px | 20px | `clamp(1.1875rem, 1.15rem + .15vw, 1.25rem)` | 1.3 | **Source Sans 3 600** (Oswald gets cramped under 20px) |
| `--fs-lede` | Hero and intro paragraph | 18px | 20px | `clamp(1.125rem, 1.07rem + .25vw, 1.25rem)` | 1.5 | Source Sans 3 400 (450 on dark) |
| `--fs-body` | Body, lists, form inputs | 17px | 18px | `clamp(1.0625rem, 1.03rem + .14vw, 1.125rem)` | 1.55 | Source Sans 3 400 |
| `--fs-small` | Help text, captions, card helper lines, footer links | 15px | 15px | `.9375rem` | 1.45 | Source Sans 3 400 (450 on dark) |
| `--fs-fine` | Legal fine print, "Example only" flags only | 14px | 14px | `.875rem` | 1.45 | Source Sans 3 400/600 |

Related settings:

- **Buttons:** 16px phone, 17px desktop. Source Sans 3 600, sentence case, at least 44px tall.
- **Navigation:** 15–16px. Never under 14px (review T7).
- **Tables and tool results:** `--fs-body`, with `font-variant-numeric: tabular-nums lining-nums` set explicitly (don't rely on the default). Labels in 600.
- **Line length:** 68ch maximum for reading text (review T3); 40ch for the hero lede.
- **Never below 14px**, anywhere on the site.

These are the same heading tokens the typography review proposed in T1, with the body tokens added. The fix pass can apply T1 and this font change together.

## Decision for Alan

The `summit-web-style` skill says Source Serif 4 for headlines and Source Sans 3 for everything else. This study recommends keeping Oswald for headlines and adopting Source Sans 3 for everything else.

If Alan agrees, the skill's font line should be updated to "Oswald 500 for headlines, Source Sans 3 for everything else" so web, decks and mail stay on one set. If he prefers the serif, pairing B is the fallback. It would mean re-approving the hero and share image.

## Director sign-off

`summit-design-director`, 2026-12-08: **APPROVE WITH NOTES.**

The recommendation keeps everything Alan approved (hero, brick, share image), fixes real problems on phones (line length, small help text, card wrapping) and halves the body font weight.

Notes:

1. Alan settles the skill conflict above before the fix pass starts.
2. Stage 2 checks the homepage at 320×568: all three hero actions must still end above the fold with 17px body and 18px lede.
3. Stage 2 rechecks contrast of 450-weight text on the hero photo and the charcoal footer.

## Not verified

- **Subset file sizes:** the sizes above are Google's Latin-subset files, not our own subset. Running the subset and checking file sizes would confirm them.
- **Fallback metrics for Source Sans 3:** not computed yet. Measuring them from the subset file with a fallback-metrics tool, then checking layout shift at 390 on a throttled connection, would confirm them.
- **Homepage hero fit at 320×568 with the new sizes:** the specimen panels are not the live page. Rendering the live homepage after the change would confirm it.
- **Both fonts in Alan's deck and email tools:** Oswald and Source Sans 3 are Google fonts, but I didn't check they appear in Alan's Google Slides or email builder.
- **Live production fonts on the reference site:** read once on Dec 8, 2026. The site may change.
