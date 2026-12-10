# Full-site design review, stage 1: motion and interaction

- **Reviewer:** `summit-design-motion` (stage 1 analyst)
- **Date:** 2026-12-08
- **Build reviewed:** `dist/` as served at http://127.0.0.1:4175/ (v43 preview)
- **Scope:** homepage; Buy, Refinance, Loan options, FHA; quote tool (`/mortgage-rates/`); Home Plan; Compare loan estimates; Quote review; Learn index and `/learn/utah-closing-costs/`; city guide `/utah/kaysville/`; team directory and Alan Blood's bio; Realtors and Appraisal prep; About (contact); Reviews; Get started; Tools.
- **Out of scope:** `homepage-options/`, `city-creek-examples/`, `rocket-examples/`, `realtors/events/`, `realtors/training/`, `portal/`.
- **Report only.** No site files were edited.

## How this was checked

- The built-in browser had reached its tab limit and the other tabs belong to other sessions, so they were left alone. Instead, the same local server was driven with a separate headless Edge over the DevTools protocol.
- Every page was loaded at 1440, 1024, 390 and 320px. Layout shift (CLS) was recorded at each width. Screenshots were taken at 1440 and 390.
- Every computed `transition` and `animation` on each page was inventoried. Hover and focus rules were matched against each interactive element.
- On 10 page groups, the pointer was moved over each control, then pressed, and computed styles were compared before, at 20ms and at 450ms.
- Keyboard: real Tab presses through the first 14 stops on the homepage, quote tool, Home Plan and the bio page.
- `prefers-reduced-motion: reduce` was emulated on 6 pages.
- Also tested: the mobile menu (open, Escape, tap outside), the city-guide place dialog, the team filter, quote-tool step heights, and numerals in live results.

## Current state in one paragraph

The site has almost no motion. Across all 20 pages there are only two transitions: a 160ms background fade on the lime `.whole-action` button, and a 200ms 1.02 zoom on the homepage video thumbnails. Every other hover, selection, menu, accordion, dialog and step change happens instantly. That is a calm, safe base: no entrance animation, no scroll reveals hiding content, no sticky header, and CLS near zero everywhere. The problems are about consistency and feedback, not excess:

- the same kind of button reacts in different ways on different pages;
- nothing reacts when pressed, which leaves phone taps with no feedback;
- several controls have no hover state at all;
- the mobile menu and the bio video overlay need work.

### What already passes (keep)

| Check | Result |
|---|---|
| Layout shift on load | CLS ≤ 0.0032 on all 20 pages at all four widths, with font swap the only source. Pass. |
| First screen | No hero entrance animation and nothing delayed or hidden before JS runs. Pass. Keep it this way. |
| Scroll reveals | None. Content never depends on JS or an observer to become visible. Pass. |
| Reduced motion | `summit-modern-system.css` collapses all durations on `body.atlas` (all 20 pages carry `atlas`). `html` scroll-behavior falls back from `smooth` to `auto`. The video zoom has its own guard. Pass. |
| Keyboard focus | One consistent ring: 3px `#286CB5`, offset 3px. It turns white on dark bands, and the hero choices get a cream ring plus a 6px ink halo. It appears instantly with no animation. Pass. |
| Sticky header | None. The masthead scrolls away and no tool page needs it. Keep it non-sticky. Do not add hide-on-scroll. |
| Form sending state | Lead forms disable the button (opacity .6, `cursor:wait`) and say "Sending…" in a polite live region. Focus moves to the success message. Pass, and it should be the pattern for every form. |
| Step focus | The quote tool moves focus to each step's `h3` (tabindex −1). Home Plan focuses the result heading after calculating, and restoring a saved plan uses `preventScroll`. Pass. |

## Motion spec

Add once, to `summit-modern-system.css`, which every page loads. Everything below uses these tokens.

```css
:root{
  /* durations */
  --motion-instant:60ms;    /* press feedback */
  --motion-micro:120ms;     /* hover, color, border, underline */
  --motion-standard:200ms;  /* accordion content, menu, dialog, chevrons, chips */
  --motion-large:320ms;     /* number crossfade, result panels (opacity only) */
  /* easing */
  --ease-standard:cubic-bezier(.2,0,0,1);  /* state changes */
  --ease-out:cubic-bezier(0,0,.2,1);       /* things entering */
  --ease-in:cubic-bezier(.4,0,1,1);        /* things leaving (JS-driven only) */
  /* distance and scale limits */
  --motion-shift-sm:4px;    /* content fading in under a summary */
  --motion-shift-md:8px;    /* menu, dialog entrance */
  --motion-press-scale:.98; /* buttons */
  --motion-media-scale:1.02;/* image hover, the only zoom allowed */
  /* interaction colors (one value per role) */
  --summit-blue:#195480;       --summit-blue-hover:#103C5D;  --summit-blue-press:#0B2E48;
  --summit-lime:#D3E65D;       --summit-lime-hover:#E1F17D;  --summit-lime-press:#C9DC52;
  --summit-hover:#EEEAE3;      --summit-press:#E4DFD6;       /* quiet buttons, rows, cards */
}
```

**Rules for every page:**

1. Animate only `opacity` and `transform`, plus color properties (`background-color`, `border-color`, `color`, `text-decoration-color`, `box-shadow`) on hover. Never animate `padding`, `margin`, `width`, `height`, `top` or `left`, and never use `transition:all`.
2. Hover and focus color changes take `--motion-micro`. Press is `--motion-instant` and must never be slower than hover. Focus rings never transition: they appear at once.
3. Content entering (menu, dialog, accordion body) uses `--motion-standard` with `--ease-out` and travels at most 8px. Closing is instant, unless JS is already involved.
4. No motion on page load. No scroll-triggered reveals. No parallax, no autoplay, no looping animation.
5. Numbers that update live use `font-variant-numeric:tabular-nums`. They may crossfade (opacity) but never count up, and never change the size of their box.
6. Hover styles apply only to `:not(:disabled)` controls and only behind `@media (hover:hover)`, so a touch phone does not keep a sticky hover after a tap.
7. Every motion is covered by the existing reduced-motion block, extended below so it also removes the press scale and the media zoom.

### Shared interaction rules (add after the tokens)

```css
/* 1. one transition for every interactive surface */
body.atlas :is(a,button,summary,.qw-choice,label:has(>input[type=radio]),label:has(>input[type=checkbox])){
  transition:background-color var(--motion-micro) var(--ease-standard),
             border-color var(--motion-micro) var(--ease-standard),
             color var(--motion-micro) var(--ease-standard),
             text-decoration-color var(--motion-micro) var(--ease-standard),
             box-shadow var(--motion-micro) var(--ease-standard),
             transform var(--motion-instant) var(--ease-standard);
  -webkit-tap-highlight-color:transparent; /* replaced by the :active states below */
}

/* 2. hover only where a real pointer exists, never on disabled */
@media (hover:hover){
  body.atlas :is(.atlas-button:not(.lime):not(.quiet),.summit-start-choice,.plan-button:not(:disabled):not(.lime),.budget-primary:not(:disabled),.advisor-actions .atlas-button):hover{background-color:var(--summit-blue-hover);border-color:var(--summit-blue-hover)}
  body.atlas :is(.whole-action,.atlas-button.lime,.action-lime,a.plan-button):hover{background-color:var(--summit-lime-hover);border-color:var(--summit-lime-hover)}
  body.atlas :is(.plan-link,.budget-quiet,.ap-quiet,.route-card,.roster-item a,.resource-grid li>a,.qw-choice):not(:disabled):hover{background-color:var(--summit-hover)}
  body.atlas main a:not([class]):hover,body.atlas :is(.whole-text-link,.learn-link,.expert-guide-link,.crumb,.mast-client,.resource-phone,.city-place-source,.advisor-directions,.summit-map-link):hover{text-decoration-line:underline;text-decoration-thickness:2px}
}

/* 3. press feedback (phones get this even without hover) */
body.atlas :is(.atlas-button,.whole-action,.summit-start-choice,.plan-button,.budget-button,button.plan-link,.ap-primary,.ap-quiet,.lead-actions button,.mast-call,.mobile-links summary,.advisor-play,.home-video-thumb):active:not(:disabled){transform:scale(var(--motion-press-scale));transition-duration:var(--motion-instant)}
body.atlas :is(.atlas-button:not(.lime):not(.quiet),.summit-start-choice,.plan-button:not(.lime),.budget-primary):active:not(:disabled){background-color:var(--summit-blue-press)}
body.atlas :is(.whole-action,.atlas-button.lime,.action-lime):active{background-color:var(--summit-lime-press)}
body.atlas :is(.plan-link,.budget-quiet,.ap-quiet,.route-card,.fg-path-card,.fg-path-line,.roster-item a,.resource-grid li>a,.qw-choice,main details>summary):active:not(:disabled){background-color:var(--summit-press)}
/* cards: no scale (it moves text), a 1px nudge only */
body.atlas :is(.route-card,.fg-path-card,.fg-path-line,.roster-item a,.resource-grid li>a):active{transform:translateY(1px)}

/* 4. reduced motion: extend the existing block */
@media (prefers-reduced-motion:reduce){
  body.atlas :is(a,button,summary,.qw-choice):active{transform:none!important}
  body.atlas *{animation:none!important}
  .home-video-thumb:hover img{transform:none}
}
```

### Per-component rules

| Component | Hover / focus | Press | Open / change | Reduced motion |
|---|---|---|---|---|
| Primary blue button (`.summit-start-choice`, `.atlas-button`, `.plan-button`, `.budget-primary`, `.advisor-actions .atlas-button`) | bg to `--summit-blue-hover`, 120ms; underline the label on `.summit-start-choice` only (as today) | scale .98 plus bg `--summit-blue-press`, 60ms | n/a | color change only |
| Lime action (`.whole-action`, `.atlas-button.lime`, `.action-lime`) | bg to `--summit-lime-hover`, 120ms | scale .98 plus `--summit-lime-press` | n/a | color only |
| Quiet button / row (`.plan-link`, `.budget-quiet`, `.ap-quiet`) | bg `--summit-hover` | bg `--summit-press` | n/a | color only |
| Card links (`.route-card`, `.fg-path-*`, roster cards, resource grid) | bg or border as today, 120ms | translateY(1px) plus `--summit-press` | n/a | color only |
| Text links | underline to 2px thickness, 120ms | none | n/a | same |
| Choice cards (`.qw-choice`, `.plan-mode label`) | bg `--summit-hover` | `--summit-press` | checked: border plus bg, 120ms | color only |
| Accordion (`main details`) | summary bg `--summit-hover`; chevron | `--summit-press` | chevron rotates 200ms; body fades in 200ms, 4px | instant |
| Mobile menu | summary bg `--summit-hover` | scale .98 | panel fades and drops 8px, 200ms; scrim fades; label "Menu" changes to "Close" | instant |
| Dialog (city places) | n/a | n/a | fade plus 8px rise, 200ms; backdrop fades | instant |
| Video poster (`.home-video-thumb`, `.advisor-play`) | image 1.02 zoom, 200ms; chip bg to hover | scale .98 | swap to iframe at once | no zoom |
| Live result numbers | n/a | n/a | tabular figures; optional 320ms opacity crossfade; never a count-up | no fade |
| Tool step change (quote, Home Plan) | n/a | n/a | swap at once, focus to the step heading (keep as is), optional 200ms fade on the new step | instant |
| Forms | field border to `--summit-blue` on hover, 120ms | n/a | Sending… (disabled .6) changes to success with focus | same |

## Findings

Severity follows `docs/design/review-process.md`. Count: **0 blocker, 4 major, 6 minor, 4 polish.**

### MOT-01 · Major · All pages · No shared motion system; the same button reacts differently by page

- **Now:** Only `.whole-action` (lime) has a transition (`background .16s ease`, `whole.css`). The hero choices (`.summit-start-choice`), `.atlas-button`, `.plan-button`, `.budget-button`, `.route-card`, `.fg-path-card`, roster cards and `.plan-link` all snap instantly. The homepage video zoom uses `.2s ease`, a second unrelated timing. No duration or easing tokens exist.
- **Why:** On the homepage, three hero buttons snap but the lime buttons a scroll below fade. That reads as two different sites and undercuts the "one system" polish the director is looking for.
- **Fix:** Add the tokens and the "shared interaction rules" block above to `summit-modern-system.css`. Then delete `transition:background .16s` from `.atlas .whole-action` (`whole.css` line 6) and change `.home-video-thumb img{transition:transform .2s ease}` (`home-sections.css` line 78) to `transition:transform var(--motion-standard) var(--ease-standard)`.

### MOT-02 · Major · All pages, worst at 390/320 · No pressed state anywhere

- **Now:** Zero `:active` rules across the in-scope stylesheets. Pressing any control changes nothing (verified with a real mouse-down on 70+ controls). On a phone there is no hover, so a tap gives no feedback until the next page loads. Buttons that don't navigate give none at all: Continue, Show my sample quote, Compare my budget, See my plan, Save on this device.
- **Why:** A tap that doesn't visibly register gets double-tapped. On the quote tool that can skip a step, and it makes the tools feel unresponsive on slow phones.
- **Fix:** Block 3 of the shared rules: scale .98 plus a press color in 60ms for buttons, and translateY(1px) plus a press color for cards. Add `-webkit-tap-highlight-color:transparent` only together with these states (block 1).

### MOT-03 · Major · `/team_member/alan-blood/` · Video play overlay shows two play buttons and a colliding label

- **Now:** The poster image already has a play icon baked into the inset portrait. The JS button `.advisor-play` covers the whole player and centers its own white ▶ circle plus "Play Alan's introduction". The result is two play icons, and the label overlaps the inset portrait frame (see 1440 screenshot). On hover only the small circle changes color, with no transition. The homepage videos use a different pattern: a "Play video" chip in the bottom-right corner.
- **Why:** This is the main video of the managing partner. Two play targets and overlapping text look broken, and the pattern doesn't match the homepage.
- **Fix:** Use the homepage chip pattern. Keep the whole poster clickable and let the baked-in icon be the visual cue.

  ```css
  .advisor-player .advisor-play{place-items:end end;padding:.6rem;background:none}
  .advisor-player .advisor-play-icon{display:none}
  .advisor-player .advisor-play>span:last-child{padding:.4rem .7rem;border-radius:.35rem;background:var(--summit-blue);font-weight:690;font-size:.92rem;transition:background-color var(--motion-micro) var(--ease-standard)}
  .advisor-player .advisor-poster{transition:transform var(--motion-standard) var(--ease-standard)}
  @media (hover:hover){.advisor-player .advisor-play:hover>span:last-child{background:var(--summit-blue-hover)}.advisor-player:hover .advisor-poster{transform:scale(var(--motion-media-scale))}}
  @media (prefers-reduced-motion:reduce){.advisor-player:hover .advisor-poster{transform:none}}
  ```

  Alternatively, re-export the poster without the baked-in icon and keep the centered circle. Either way, there must be one play target. Imagery owns the poster file.

### MOT-04 · Major · All pages at < 768px · The mobile menu has no open state and won't close the expected ways

- **Now:** `<details class="mobile-links">`. Tapping "Menu" drops a full-width panel over the content instantly, with no scrim. The label stays "Menu" and nothing else marks the open state. Escape doesn't close it, and neither does tapping the page below. Only another tap on "Menu" closes it. The summary has no hover or press state.
- **Why:** This is the main navigation for most visitors. Without a "Close" label or Escape, keyboard and screen-magnifier users have to find their way back to the summary. A panel over unscrimmed content looks like a rendering glitch.
- **Fix:** CSS (in `architecture.css` next to `.mobile-links nav`):

  ```css
  .mobile-links nav{z-index:3}
  .mobile-links[open] nav{animation:summit-drop var(--motion-standard) var(--ease-out)}
  .mobile-links[open]::after{content:"";position:fixed;inset:0;z-index:1;background:rgb(16 37 58 / .32);animation:summit-fade var(--motion-standard) var(--ease-out)}
  .masthead{position:relative;z-index:4}
  .mobile-links summary{border-radius:4px}
  @media (hover:hover){.mobile-links summary:hover{background:var(--summit-hover)}}
  @keyframes summit-drop{from{opacity:0;transform:translateY(calc(-1 * var(--motion-shift-md)))}}
  @keyframes summit-fade{from{opacity:0}}
  ```

  Add a small module loaded on every page (for example `/mobile-menu.mjs`):

  ```js
  const m=document.querySelector('.mobile-links');
  if(m){const s=m.querySelector('summary');
    m.addEventListener('toggle',()=>{s.textContent=m.open?'Close':'Menu';});
    addEventListener('keydown',e=>{if(e.key==='Escape'&&m.open){m.open=false;s.focus();}});
    addEventListener('click',e=>{if(m.open&&!m.contains(e.target))m.open=false;});}
  ```

  The scrim sits below the masthead (z-index 1 vs 4), so "Call Summit" stays tappable. Closing stays instant.

### MOT-05 · Minor · Sitewide · The same button role has five different hover colors

- **Now:** Measured hover colors:
  - **Blue buttons** go to `#103C5D` (hero choices, `summit-start.css`), `#103B5B` (bio `.atlas-button`), `#173C60` (`style.css` `button`), `#194571` (`.plan-button` Save), or *lighter* `#235275` (`.atlas-button.quiet`).
  - **Lime buttons** go lighter to `#E1F17D` (`.whole-action`, `.plan-button`) or `#E2EF96` (`.atlas-button.lime`), but *darker* to `#C4D550` (`.action-lime`, `style.css`).
- **Why:** Hover is how people learn what's clickable. Inconsistent direction (lighter on one page, darker on another) is visible when the tools are used side by side.
- **Fix:** Use the role tokens (`--summit-blue-hover`, `--summit-lime-hover`, `--summit-hover`) from the shared rules, then delete the per-file hover colors: `architecture.css` (`.atlas-button.lime:hover`, `.atlas-button.quiet:hover`), `style.css` (`.button:hover,button:hover`, `.action-lime:hover`), `summit-advisor.css`, `summit-start.css`, `home-affordability.css`, `whole.css` (`.whole-action:hover`), and the `--home-button-hover` use in `summit-homepage.css`.

### MOT-06 · Minor · Several pages · Controls with no hover change at all

Verified with a real pointer, these show no change on hover:

- **Header:** "Client help" and "Call Summit". The nav links beside them do underline.
- **Homepage:** the rate-section jump links "Explore by situation" and "Meet the Summit team" (`.home-quote-jumps a`); "More about our reviews" and "Open Summit's Google reviews" on the dark reviews band; the `.expert-guide-link` links; the "Play video" chips.
- **Quote tool:** every choice card (`.qw-choice`) and radio label.
- **Text links:** Learn index article links; city guide utility and phone links; FHA page HUD links; "Get office directions" on the bio.
- **Accordions:** 29 of 32 accordion summaries. Only three summaries anywhere have hover.

- **Why:** These controls go silent on hover while their neighbors respond, so they read as less clickable. The quote-tool choice cards are the main input of the main tool.
- **Fix:** Shared rules block 2 (2px underline for text links, `--summit-hover` for cards and choices, chip color for video). For the dark reviews band add `.summit-reviews .whole-text-link:hover{color:#fff;text-decoration-thickness:2px}`. For the header: `.mast-client:hover{text-decoration-thickness:2px}` and `.mast-call:hover{background:var(--summit-hover)}`.

### MOT-07 · Minor · `/home-plan/`, `/realtors/appraisal-prep/` · Disabled buttons still react to hover

- **Now:** With no saved plan, "Resume saved plan" and "Delete saved plan" are disabled but still turn `#EEEAE3` on hover. `body.atlas :is(...,.plan-link,...):hover` (specificity 0,4,1) beats `.home-plan .plan-store-actions button:disabled` (0,3,1). The same applies to the Appraisal prep `.ap-quiet.ap-danger`.
- **Why:** A disabled control that lights up looks clickable, and then nothing happens.
- **Fix:** Add `:not(:disabled)` to the hover selectors in `summit-modern-system.css` (`body.atlas :is(.budget-quiet,.rates-button):hover` and `body.atlas :is(.fg-tool-bento .route-card,.plan-link,.prep-jumps a,.quote-row output):hover`), as the shared rules already do.

### MOT-08 · Minor · Homepage, Home Plan, Learn articles, loan pages, city guide · Accordions use the browser triangle with no state motion

- **Now:** All `main details` use the default `disclosure-closed` marker. There is no hover, no press, and the open content appears instantly. The one custom disclosure ("Meet the rest of the team / Hide", `.summit-team-disclosure`) looks completely different, so accordions on one page have two visual languages.
- **Why:** The FAQs are one of the most used patterns on the site (homepage buyer questions, mortgage-payment FAQ, Home Plan spending groups). A consistent chevron and a subtle reveal make open and closed state obvious without layout tricks.
- **Fix:** No height animation (it moves layout); fade and slide the content only.

  ```css
  body.atlas main details:not(.summit-team-disclosure):not(.mobile-links)>summary{list-style:none;display:flex;justify-content:space-between;align-items:center;gap:1rem;cursor:pointer}
  body.atlas main details>summary::-webkit-details-marker{display:none}
  body.atlas main details:not(.summit-team-disclosure)>summary:not(.whole-action)::after{content:"";flex:none;width:.55rem;height:.55rem;margin:-.2rem .25rem 0 0;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);transition:transform var(--motion-standard) var(--ease-standard)}
  body.atlas main details[open]:not(.summit-team-disclosure)>summary:not(.whole-action)::after{transform:rotate(225deg);margin-top:.2rem}
  body.atlas main details[open]>*:not(summary){animation:summit-reveal var(--motion-standard) var(--ease-out)}
  @keyframes summit-reveal{from{opacity:0;transform:translateY(calc(-1 * var(--motion-shift-sm)))}}
  @media (hover:hover){body.atlas main details>summary:not(.whole-action):hover{background:var(--summit-hover)}}
  ```

  Check `.qw-ownership` and `.home-aff-property` summaries after the change. Typography or visual may prefer a plus/minus to a chevron; the motion rule is the same.

### MOT-09 · Minor · Home Plan, homepage affordability, quote result · Live numbers use proportional figures

- **Now:** Home Plan budget figures: 4 `dd` use `tabular-nums`, 3 use `normal`. The homepage affordability margin (`p.aff-margin`) and the quote result `strong` values use `normal`. Compare and Buy-before-you-sell already use tabular figures.
- **Why:** Proportional digits change width as values update, so totals wiggle while someone types. Comparisons are also harder to scan.
- **Fix:**

  ```css
  body.atlas :is(.budget-figures dd,.plan-totals dd,.plan-result dd,.aff-margin,.qw-result strong,.qw-result td,output){font-variant-numeric:tabular-nums}
  ```

  If a change cue is wanted, crossfade the value only: `@keyframes summit-value{from{opacity:.35}}`, applied by a short `data-updated` toggle with `--motion-large`. Never count up and never resize the box.

### MOT-10 · Minor · `/mortgage-rates/` and homepage quote · Step progress shifts text, and step heights jump

- **Now:** The current step label in `.qw-progress` switches to `font-weight:720`, which re-wraps the label at 320–390px. The step panels swap instantly: form heights are 946px, 651px and 575px for steps 1–3. Focus moves to the step heading, which is correct.
- **Why:** The bolding reflow is a small, visible jitter on every step. The height drop is expected, but it reads as abrupt because nothing ties the new step to the old one.
- **Fix:** Keep the weight constant and mark the current step with color and the bar:

  ```css
  .qw-progress li[aria-current]{font-weight:inherit;color:#17364d;border-top-width:3px;border-color:var(--summit-blue)}
  .qw-progress li{transition:border-color var(--motion-standard) var(--ease-standard),color var(--motion-standard) var(--ease-standard)}
  [data-step]:not([hidden]){animation:summit-fade var(--motion-standard) var(--ease-out)}
  ```

  Opacity only, with no slide. Keep `h3.focus()`. Add `scroll-margin-top:1rem` to `[data-step] h3` so focus lands with breathing room.

### MOT-11 · Polish · `/utah/kaysville/` (all city guides) · The place dialog pops with no transition

- **Now:** `showModal()` with no animation on the dialog or the `::backdrop` (`rgba(16,43,69,.7)`). Focus goes to Close (good).
- **Fix:**

  ```css
  .city-place-dialog[open]{animation:summit-dialog-in var(--motion-standard) var(--ease-out)}
  .city-place-dialog[open]::backdrop{animation:summit-fade var(--motion-standard) var(--ease-out)}
  @keyframes summit-dialog-in{from{opacity:0;transform:translateY(var(--motion-shift-md)) scale(.98)}}
  ```

  Closing stays instant.

### MOT-12 · Polish · Homepage · Video chip doesn't join the hover

- **Now:** Hovering a video thumbnail zooms the image (1.02, 200ms) but the "Play video" chip (`.home-video-label`) stays the same.
- **Fix:**

  ```css
  .home-video-label{transition:background-color var(--motion-micro) var(--ease-standard)}
  @media (hover:hover){.home-video-thumb:hover .home-video-label{background:var(--summit-blue-hover)}}
  .home-video-thumb:focus-visible .home-video-label{background:var(--summit-blue-hover)}
  ```

### MOT-13 · Polish · `/about-us/team/` · The filter collapses the page in one jump

- **Now:** Typing "al" in the roster search removes non-matching cards instantly and the footer moves up about 976px. It doesn't count as CLS (it follows input), and the "No one matches…" status message works.
- **Fix:** Optional. Fade in the remaining cards with `animation:summit-fade var(--motion-micro)` when the list re-renders, and give the results area `min-height:min(60vh,40rem)` so the footer doesn't leap on each keystroke.

### MOT-14 · Polish · `whole.css` · Latent rule animates layout

- **Now:** `.atlas .whole-index a{transition:padding .16s,background .16s}` with `:hover{padding-inline:.7rem}` animates padding, which triggers layout. No in-scope page uses `.whole-index` today.
- **Fix:** Before it's reused, replace it with `transition:background-color var(--motion-micro) var(--ease-standard)`, drop the padding change, and if a nudge is wanted use `.whole-index a:hover>*{transform:translateX(var(--motion-shift-sm))}`.

## Inconsistency inventory (today)

| Pattern | Variants found |
|---|---|
| Hover timing | 160ms ease (`.whole-action`), 200ms ease (video img), instant (everything else) |
| Blue hover color | `#103C5D`, `#103B5B`, `#173C60`, `#194571`, `#235275` |
| Lime hover color | `#E1F17D`, `#E2EF96`, `#C4D550` (darker) |
| Press state | none anywhere |
| Accordion | browser triangle (31) vs custom button disclosure (1) |
| Video overlay | bottom-right chip (homepage) vs centered circle plus label over a baked-in icon (bio) |
| Disabled hover | Home Plan and Appraisal prep quiet buttons still highlight |
| Live numerals | tabular (Compare, Buy-before-you-sell, 4 Home Plan values) vs proportional (3 Home Plan values, affordability, quote result) |
| Overlays | menu: no motion, no scrim; dialog: no motion, has scrim |

## Not verified

- Behavior in Safari/iOS (tap highlight, `:active` on links without `ontouchstart`). Check on an iPhone after the fixes.
- Tab presses past the first 14 stops on each tool. The full quote-tool and Home Plan flows were not stepped through with real values; step heights were read by toggling panels in the inspector.
- INP was not measured under a throttled CPU. No long tasks were observed, but a Lighthouse run with 4× CPU slowdown on `/home-plan/` and `/mortgage-rates/` would confirm it.
- The built-in browser pane was not used (tab limit reached by other sessions). The results come from headless Edge against the same server and may differ slightly from the pane's rendering.

## Verdict (stage 1, motion)

**RETURN TO FIX.** There are no blockers, and the base is calm and CLS-clean. Fix the four majors (no shared motion tokens, no press feedback, the bio video's double play target, the mobile menu's open state and closing) before QC. Fold the minors into the same pass, since most of them disappear once the shared token block lands.
