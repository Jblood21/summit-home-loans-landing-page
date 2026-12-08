# Summit design review (Dec 7 2026)

Report-only review of the private preview (`dist/`, served at http://127.0.0.1:4175/) plus a study of The Mortgage Expert (TME) as a source of Alan's own fonts and wording. Other agents were editing the homepage, buy-before-you-sell, reverse-mortgage, realtors, client-help and policy pages during this review; findings on those pages may already be in motion.

**Bottom line:** the homepage looks like one deliberate brand (Oswald/Work Sans, navy, warm stone, real photography). Most other pages still look like a different site (Manrope/Inter, different navy, different radii). The fix is not new design. It is one token file, one small component sheet, and moving every page onto them.

---

## 1. What I measured

| Check | Finding |
|---|---|
| Stylesheets per page | Homepage loads **24** stylesheets (978 rules), including experiment folders: `/homepage-options/editorial/style.css`, `/city-creek-examples/city.css`. Home Plan 9, Mortgage Rates 9, city pages 7-8, Affordability 7, Realtors 6. 45 CSS files in `dist/`. |
| Font families shipped | Six: Oswald, Work Sans, Manrope, Inter, P052 (Palatino clone via `architecture.css`), plus Georgia/system-ui fallbacks hard-coded in `style.css`. |
| Who gets Oswald/Work Sans | Only the 10 pages that link `summit-reviewed-type.css` (home, buy, buy-before-you-sell, buyer-resources, first-time-buyers, get-started, home-plan, rate-assumptions, refinance, reverse-mortgage). **112 pages** link `summit-modern-system.css`, which renders Manrope 650 headings + Inter body. Verified computed styles: /affordability/, /mortgage-rates/, /realtors/, /utah/kaysville/ (and by extension all 50 city pages) = Manrope/Inter. |
| Colors | **566 unique hex values** across the CSS. At least seven near-identical navies (#183146, #10253A, #102B45, #112C44, #142B3D, #142C4C, #152D41). |
| Radii (homepage alone) | 15 distinct values: 2, 3, 4, 4.48, 5, 6.4, 6.72, 7, 7.2, 8, 9.6, 10.4, 16, 45px, 50%. |
| Shadows (homepage alone) | 6 different shadows, including one hard offset "sticker" shadow (`5px 6px 0 #D8CFBD`) and five soft blurs of different color/opacity. |
| Button styles (homepage) | 5 distinct fills/radii/weights (lime 7px/720, lime 7px/750, paper 5px/700, white 3px/700, ghost 7px/670) plus the hero blue cards. |
| Motion | Very little (`.16s` padding/background transitions). `prefers-reduced-motion` handled in `style.css`, `whole.css`, `architecture.css`, `reviews.mjs`. `html{scroll-behavior:smooth}` should be wrapped in a no-preference query. Good overall: motion is not a problem area. |
| Alt text | Homepage 8/8 images have alt. |
| Horizontal scroll | None at 390 or 320 on the pages checked. |
| 320×568 hero | All three hero actions fit; last ends at y=564 of 568. No margin left (as the visual system warned). |

## 2. Defects found (rank: major first)

1. **Major — invisible link, /home-plan/ (390px).** "Check my savings and timing" renders white (#FFF) on stone #F4F2EE: **1.12:1**. Needs ink #183146 (12:1) or blue #195480.
2. **Major — header overlap, /home-plan/ (390px).** The "Client help" link sits on top of the Summit logo. Hide it below ~600px (it belongs in the Menu) or give the header a grid with the logo column fixed.
3. **Major — low-contrast link, /mortgage-rates/ hero.** "See rate assumptions" is #174F78 on #112C44: **1.65:1**. On navy, links need #FFFFFF or a light tint (e.g. #CFE3F2) with underline.
4. **Major — two brands.** Interior/tool pages (rates, affordability, realtors, all city pages) use Manrope 650 with tight geometric letterforms; the homepage and buyer pages use Oswald 500. A visitor going from the hero to "Customize your live rate quote" sees the same heading in two different typefaces.
5. **Major — homepage loads experiment CSS.** `homepage-options/editorial/style.css` and `city-creek-examples/city.css` should never be dependencies of the production homepage; they also make any later cleanup risky.
6. **Minor — quote wizard radio mismatch.** The checked "Buy a home" radio renders 52×48 with a huge filled circle; the unchecked "Refinance" radio is 13px. Use one segmented-choice pattern (both options as 48px pills with a visible 20px dot).
7. **Minor — small inline targets.** 38 links on the homepage at 390px are 19-23px tall ("Watch on YouTube", "First-time buyer guide", footer links). WCAG 2.2 AA (24px) mostly passes via spacing, but the "Watch on YouTube"/guide link pairs stack tightly; give them `padding-block:.6rem` or a 44px row.
8. **Minor — hero crop on phones.** At 390 and 320 the family is pushed mostly off the right edge; the visual system asks for them to sit above the text. Set a phone `object-position` around 72% 30% and let the image take the top ~38% before the dark gradient.
9. **Minor — Realtors band color.** The "Sign in and tools" section uses a pale blue band, which is outside the palette (white / paper / stone only). Use stone #F4F2EE.
10. **Minor — shadows read as three eras.** Hard offset shadow + soft blurs + flat cards on one page. Pick one elevation system (below).
11. **Minor — "Call Summit" header button is 40px tall** at 390px. Make it 44px.

## 3. Typography decision

**Use Oswald + Work Sans everywhere and retire Manrope, Inter, P052 and Georgia.** Reasons: it is the approved direction in both handoff docs; it is Alan's existing pairing (confirmed on TME: Oswald 500, Work Sans 400/500/700, self-hosted variable fonts), so it carries his recognition; Oswald's condensed width keeps long mortgage headings ("Customize your live rate quote") on fewer lines on a phone than Manrope does.

Rules: Oswald 500 sentence case for h1-h3 (never uppercase, unlike TME); Work Sans 400 body, 600 for labels/buttons, `font-variant-numeric: tabular-nums` on every money figure. Delete the `!important` font overrides once the base sheet declares the pair; ship one `@font-face` pair; remove `manrope-latin.woff2`, `inter-latin.woff2`, `P052-*.otf` after the migration (keep OFL notices for what remains).

## 4. Token set (proposed `dist/summit-tokens.css`)

### Color

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `--ink` | #183146 | headings, nav, body on light | 13.4:1 on white, 12.0:1 on stone |
| `--ink-deep` | #103C5D | button hover, dark bands | white on it 11.5:1 |
| `--text-muted` | #48535C | secondary text | 7.9:1 white, 7.0:1 stone |
| `--action` | #195480 | primary button, links on light | white on it 8.0:1 |
| `--logo-blue` | #286CB5 | logo, focus ring, small accents | 5.4:1 on white |
| `--lime` | #D3E65D | one primary action per view, on navy | ink on lime 9.7:1 |
| `--metal` | #866649 | rules, small accent text | 5.2:1 on white |
| `--charcoal` | #242320 | short dark bands | white 15.7:1 |
| `--white` | #FFFFFF | main surface | — |
| `--paper` | #FCFAF7 | supporting band | — |
| `--stone` | #F4F2EE | utility/tool bands | — |
| `--rule` | #DAD4CA | dividers only (1.47:1, never text) | — |
| `--hover` | #EEEAE3 | quiet hover fill | — |
| `--focus` | #286CB5 on light, #FFFFFF on dark | 3px outline, 3px offset | ≥3:1 |
| `--on-dark-link` | #FFFFFF underlined | links on navy | 13:1 |

Collapse the seven navies into `--ink`/`--ink-deep`. Success/warning states: add only if a component needs them, always with an icon or word.

### Type scale (fluid, 320→1440)

| Token | Size | Line height |
|---|---|---|
| `--fs-display` (home h1) | clamp(2.5rem, 1.6rem + 4.2vw, 4.75rem) | 1.04 |
| `--fs-h1` (interior) | clamp(2.25rem, 1.7rem + 2.6vw, 3.5rem) | 1.06 |
| `--fs-h2` | clamp(1.75rem, 1.4rem + 1.6vw, 2.6rem) | 1.1 |
| `--fs-h3` | clamp(1.25rem, 1.1rem + .6vw, 1.5rem) | 1.15 |
| `--fs-lead` | clamp(1.0625rem, 1rem + .3vw, 1.1875rem) | 1.5 |
| `--fs-body` | 1rem (16px min on phones) | 1.55 |
| `--fs-small` | .875rem | 1.45 |
| `--fs-money` | clamp(2rem, 1.5rem + 2vw, 3rem), Oswald 500, tabular | 1.0 |

Measure: hero copy 40-55ch, reading 60-70ch.

### Spacing (4px base)
`--s-1` 4, `--s-2` 8, `--s-3` 12, `--s-4` 16, `--s-5` 24, `--s-6` 32, `--s-7` 48, `--s-8` 64, `--s-9` 96. Section padding `clamp(48px, 8vw, 96px)`. Rail `min(1230px, 100% - 2*clamp(18px, 4vw, 48px))`.

### Radii
`--r-sm` 4px (inputs, chips), `--r-md` 8px (buttons, cards), `--r-lg` 16px (feature panels, the quote card), `--r-pill` 999px (proof rail, segmented choices). Four values replace fifteen.

### Shadows (warm, ink-tinted; no hard offset shadows)
- `--e-0` none (default; use rules and stone bands for structure)
- `--e-1` `0 1px 2px rgba(24,49,70,.08), 0 2px 8px rgba(24,49,70,.06)` (cards, inputs on focus-within)
- `--e-2` `0 8px 24px rgba(24,49,70,.14)` (floating panels: quote card, proof rail over the hero)
- `--e-3` `0 18px 40px rgba(16,37,58,.22)` (dialogs only)

Depth comes from photography and the brick/oak materials, not from stacked shadows. No glass, no neumorphism, no 3D tilts.

### Motion
`--dur-fast` 120ms (hover/press), `--dur-base` 200ms (disclosure, tab change), `--dur-slow` 320ms (step change in wizard). Easing `cubic-bezier(.2,.7,.2,1)`. Everything inside `@media (prefers-reduced-motion: no-preference)`; smooth scroll too. Content is never hidden waiting on an animation.

## 5. Component specs (proposed `dist/summit-components.css`, ~300 lines)

- **Button** — three variants only. `primary`: `--action` fill, white Work Sans 600, 48px min height (44 compact), `--r-md`, hover `--ink-deep`. `accent`: lime fill, ink text, only on navy, max one per view. `secondary`: transparent, 1.5px ink border. Text links stay links (underlined, 4px offset). Retire the paper and white 3px variants.
- **Hero path card** (Apply / Ask / Meet): keep the current three blue cards; make them one component with `--r-md`, `--e-0`, 1px `rgba(255,255,255,.25)` border, 48px min, title Work Sans 600 + helper line.
- **Card** — white, 1px `--rule`, `--r-md`, padding `--s-5`, `--e-0`; hover adds `--e-1` only when the whole card is a link. Use for 1-3 choices.
- **Lined list** — default pattern for resources/utilities/city info: 1px top rule, title link + phone, 2-line description. Already working well on city pages; restyle only the type.
- **Form field** — label above (Work Sans 600, 15px), input 48px, `--r-sm`, 1px #8A939A border (3:1), focus 3px `--logo-blue` outline; helper text `--text-muted`; error text plus icon, never color alone.
- **Segmented choice** (replaces the radio pair in the wizard) — `--r-pill`, 48px, both states same size, selected = ink fill + white text + check.
- **Stepper** — "Step 1 of 3" + 6px bar + named steps; current step bold ink, done steps with a check.
- **Result / money block** — label (small, muted), figure in `--fs-money` tabular, note line; rate and APR same size.
- **Table** — tabular numerals, right-aligned money, header ink on stone, at <600px reflow to label/value rows.
- **Badge** — only for "Sample pricing only" and similar status: stone fill, 4px ink-left rule, Work Sans 600. No decorative eyebrows.
- **Tabs** — underline style, 44px, ink active, arrow-key support.

## 6. Imagery and iconography

- Photography is the strongest asset: the family hero, office brick, real team portraits. Keep one subject per image and warm daylight grading. The Layton neighborhood shot is flatter and cooler than the hero; give it a light warm grade so the set looks like one shoot.
- Team portraits: use a single crop ratio (4:5) and the same background treatment on every page.
- Icons: the site barely uses icons, which is right. If needed, adopt one outline set at 1.5px stroke, 20/24px, ink color (e.g. Lucide). Do not import Font Awesome (TME uses it).
- Textures (`summit-polished-concrete.svg`, `summit-wall-panels.svg`): limit to one section each; never behind small text.

## 7. The Mortgage Expert: what to bring over

**Verified from the rendered site:** Oswald 500 (uppercase headings), Work Sans 400 / 500 uppercase / 700, both variable; text #333333, near-black #191919, gold #A08639, deep green #15300E, cream #FAF8F4, tan #D6B47E; Font Awesome icons; layout = top utility bar, photo hero with Alan, three service cards (Apply Here / Ask a Question / Meet with Alan), an "I'm interested in" selector, three value blocks, "Meet the Expert", "Expert Results" tabs with FAQs, "Learn from the Expert" videos.

**Bring in (ideas and Alan's own wording, never links or branding):**
- The font pair (done on 10 pages; finish it).
- The **"I'm interested in: [Buying a home / Buying a rental / Refinancing / Reverse / Other] → Next"** selector. A compact Summit version under the proof rail would route people faster than the long situation list. Medium effort.
- The service promise written in Alan's voice. Lines worth adapting for the process section, client help and the team page:
  - "People send documents and then wait, wondering what's happening behind the scenes." → Summit: "Most people send their documents and then wait, wondering what's happening. You'll always know where your loan stands."
  - "You will never be left guessing." (short, specific, Alan's)
  - "Whether you like a quick text, a phone call, or an email" → "Text, call or email. We'll keep you posted the way you like."
  - "clear the path and show you exactly how to move forward" / "I explain the options in plain language" / "help you avoid common mistakes" → good for the Meet with an Advisor helper text and the first-time buyer page.
  - "makes sure nothing slips through the cracks" and "handle the heavy lifting" → plain, spoken; fine for the "Get clear to close" step.
  - "forcing everyone into the same box" → "Every family's situation is a little different, so we don't force everyone into the same loan."
  - "step by step, decision by decision" → fits the Expert Results intro.
  - Personal bio details (Farmington since 2003, economics at BYU, law degree at the U, "I lean red during football season", learning the banjo) are excellent for Alan's bio on the Summit team page; they make him a real person. Confirm with Alan which he wants public.
- Hero helper lines on the three cards ("Got a question? We're here to help.") read warmer than Summit's current utility lines; Summit's lines are more honest about the real destination, so keep Summit's facts and borrow the warmth: "Got a question? Call or email our local team."

**Leave behind:**
- All-caps headings and uppercase button text (dated, harder to read).
- "Streamlined & Simplified", "Personalized & Affordable", "designed for your life", "a mortgage journey"-style abstractions, and the "you're not just filling out forms… instead" construction (the voice doc bans these).
- The long opening paragraph in the hero (TME's hero is ~90 words).
- Gold #A08639 as text (3.5:1 on white fails for body). Gold/green palette generally: it is TME's identity, not Summit's.
- Duplicate header actions (phone + Apply Now in a utility bar plus a nav), wrapping desktop nav, Font Awesome.
- Stale program thresholds in the FAQs (credit 620/580, 3%/3.5% down) unless re-verified and dated.
- "29 years" / "thousands of families" belong to Alan personally; never as a Summit team claim.
- Any TME/CFG link, phone number (801-298-5887), calendar, app or review.

## 8. Prioritized plan

### Quick wins (hours, CSS-only, low risk)
1. Fix the three contrast/overlap defects (Home Plan link, Home Plan header, Mortgage Rates link).
2. Make "Call Summit" 44px; give stacked inline links a 44px row.
3. Wrap `scroll-behavior:smooth` in a reduced-motion query.
4. Realtors band to stone.
5. Phone hero `object-position` so the family stays visible.

### Medium (1-2 days)
6. Create `summit-tokens.css` (section 4) and `summit-components.css` (section 5). Map old variables (`--navy`, `--blue`, `--summit-*`) to the new tokens so old sheets inherit the right values immediately.
7. Add `summit-reviewed-type.css` behaviour into the token sheet so **every** page gets Oswald/Work Sans; verify computed styles on rates, affordability, realtors, one city page, booking.
8. Wizard: segmented choice for loan purpose, consistent stepper and field styles.
9. Normalize buttons to three variants across home, rates, Home Plan, affordability.

### Larger (a week, needs care and full `npm test` + 1440/1024/390/320 runs)
10. Cut the homepage from 24 stylesheets to 3-4 (`tokens`, `components`, `home`, and one page-specific sheet); remove the experiment-folder dependencies. Same pattern for interior pages (`tokens`, `components`, `interior`, page sheet).
11. Retire `style.css`/`whole.css`/`architecture.css` duplicates and Manrope/Inter/P052 files once nothing references them.
12. "I'm interested in" router (from TME) under the proof rail.
13. Alan bio and service-promise copy using his own lines above (needs Alan's OK on personal details).

### Page-by-page top fixes
| Page | Top fixes |
|---|---|
| Home | 24→4 stylesheets; one button system; one shadow system; phone hero crop; tighten link rows in videos/learning. |
| Quote wizard (/#rate-quote, /mortgage-rates/) | Segmented choice; Oswald headings on /mortgage-rates/; fix "See rate assumptions" contrast; sample badge as the one Badge component. |
| Home Plan | Invisible secondary link; header overlap at 390; otherwise the best-aligned interior page. |
| Affordability | Move to Oswald/Work Sans; navy hero matches rates; keep the numbered steps. |
| City pages (/utah/*) | Font swap only via tokens (50 pages, CSS change, no HTML edits); lined list pattern is good. |
| Realtors | Font swap; stone band; ensure ARIVE/LoanBaseCamp destinations are Summit-verified (content, not design). Page was being edited during review. |
| Buy before you sell, reverse, client help, policy | Were in active edit; re-review after those agents finish. |

### Suggested specialist assignments
- **CSS/design-system agent:** items 6, 7, 9, 10, 11 (tokens, components, sheet consolidation). Biggest payoff.
- **Accessibility agent:** items 1-4 and a keyboard/focus pass on the wizard and Home Plan.
- **Wizard/UX agent:** item 8 and the "I'm interested in" router (12).
- **Copy agent (alan-writing-voice):** item 13 and the TME phrase adaptations, checked against the voice doc.
- **Imagery:** phone hero crop and a light warm grade on the Layton photo; confirm photo rights per the visual system.

## Not verified
- Desktop screenshots below the first screen were unreliable in the background browser pane; desktop findings come from computed styles, not full-page visuals. A 1440px manual scroll of home and /mortgage-rates/ would confirm.
- Contrast of text over the hero photo was not measured pixel-by-pixel; the dark gradient looks sufficient by eye.
- Booking preview, about, team and loan-options pages were only checked via stylesheet links, not rendered.
- Keyboard-only flow through the wizard and Home Plan was not run.
