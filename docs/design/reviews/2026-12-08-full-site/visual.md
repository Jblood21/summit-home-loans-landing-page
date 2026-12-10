# Full-site design review, stage 1: visual (graphic design, layout, color)

- Reviewer: `summit-design-visual` (stage 1 analyst)
- Date: 2026-12-08
- Build reviewed: `dist/` as served at http://127.0.0.1:4175/ (v43, Dec 7 2026)
- Viewports: 1440x900 (all routes below), 390x844 and 320x568 (overflow and tap-target sweep on home, Home Plan, compare, Kaysville, rates, a Learn article, team). Keyboard-only was not walked in this pass (see "Not verified").
- Method: rendered screenshots, plus a script that measured text contrast on solid backgrounds, horizontal overflow, small hit areas, button styles, corner radii and background images per page; static grep of the 44 in-scope stylesheets.
- Routes: `/`, `/mortgage-loans/fha-loans/`, `/va-home-loans/`, `/reverse-mortgage/`, `/refinance/`, `/mortgage-rates/`, `/home-plan/`, `/quote-review/`, `/compare-loan-estimates/`, `/learn/`, `/learn/utah-closing-costs/`, `/learn/va-loans-hill-air-force-base/`, `/utah/kaysville/`, `/utah/layton/`, `/utah/davis-county/`, `/about-us/team/`, `/team_member/alan-blood/`, `/team_member/colleen-ford/`, `/realtors/`, `/reviews/`, `/about/` (the "About and contact" page), `/client-help/`, `/privacy-policy/`, `/licensing/`, header/footer on all, 3 of 5 PDFs viewed, `images/share/summit-share.jpg`.
- Skipped as instructed: `homepage-options/`, `city-creek-examples/`, `rocket-examples/`, `realtors/events/`, `realtors/training/`, `portal/`.

## What is working

- The hero and the brick second-opinion section are the strongest part of the site and set the right direction (Alan agrees). Keep both as they are.
- No horizontal overflow at 320px on any page checked. No text on a solid background failed 4.5:1 / 3:1 on any audited page.
- Real Summit logo, used unaltered, top-left, with good clear space (165x57 in a 78px header).
- The share image matches the hero (same photo, Oswald headline, real logo, phone and NMLS).

## Owner direction folded in (Alan, via coordinator)

> The first couple of banners look great (hero image and the brick), but the vertical border isn't really working, and then the background/customization falls apart from there.

Both slat treatments are treated as removed: the wood-slat strip on the right of the homepage reviews section (`.summit-hybrid .summit-reviews::before` in `summit-reviews-refresh.css`) and the 10px oak-slat band above every tool (`#rate-quote::before, .plan-work::before, .realtor-tools::before, .bbys-tool::before, .hecm-tool::before` in `summit-textures.css`). The section-by-section surface plan below is the main deliverable of this review.

---

## Part 1. Homepage surface plan (below the brick), and shared section types

### Why it falls apart today

Measured on `/` at 1440px, top to bottom:

| # | Section (selector) | Surface today | Problem |
|---|---|---|---|
| 1 | Hero `.cc-hero.summit-intro` | Family photo, ink overlay | Keep |
| 2 | Rate quote `#rate-quote` | Stone `#F4F2EE` + 10px slat band on top | The slat band reads as a dashed "caution tape" line, worst on phone where it sits right under the proof pill |
| 3 | Second opinion `#second-opinion` | Office brick | Keep |
| 4 | Reviews `#google-reviews` | Charcoal `#242320` + vertical slat strip + a card that has the brick again under a 95% wash | Second texture in the same viewport as the brick; brick repeated inside the card; the slat strip is the "vertical border" |
| 5 | How do I…? `#loan-paths` | Stone; first card stone-on-stone (invisible), second card cool blue `#EAF0F3`, cool borders `#D2D8…` | Off-palette cool tint; cards don't read as one set |
| 6 | Not ready to buy `.summit-plan-feature` | Layton photo, ink overlay | Fine |
| 7 | Process `.summit-simple-process` | White, step cards stone with 2px `#B99B7C` top | Fine, but the oak edge is a one-off color |
| 8 | Buying before you sell `#buying-before-selling` | Stone | — |
| 9 | Expert Results `#expert-results` | Cool gray `#F4F6F8`, cool card borders `#CDD8…` | Off-palette; the 2,000px-tall section looks like a different site |
| 10 | Loan options `.home-resource-band` | White | — |
| 11 | Estimate `#estimate` (+ `.plan-work` with slat band) | Stone, slat band again | Third slat band on the page |
| 12 | Common questions `section.buyer-faq` | Stone | — |
| 13 | Northern Utah `.home-city-band` | Stone | — |
| 14 | Team `#meet-the-team` `.summit-people` | Stone + brick under a 90% wash | Third use of brick; reads as a dirty beige wash, not brick |
| 15 | Newsletter `.summit-newsletter` | Foothills photo, ink card | Fine |
| 16 | Footer `.atlas-footer` | Navy `#0B243A` + charcoal texture in soft-light | Off-palette navy (not ink `#183146`, not charcoal `#242320`) |

Sections 11 to 14 are four stone `#F4F2EE` bands in a row, separated only by hairlines, after a run of cool grays. There is no material after the reviews band, so the warmth set at the top drains out.

### The rule for the whole page

Three surface families, used on purpose:

- **Material** (one per screen, never two neighbors, text only on a plain panel on top): brick, charcoal ceiling, Wasatch contours. Photos count as material.
- **Dark** (short bands that reset the eye): charcoal `#242320` and photo bands with the ink overlay.
- **Light** (where reading happens): white `#FFFFFF`, paper `#FCFAF7`, stone `#F4F2EE`. Alternate them; never three of the same in a row.

Cards on any light band: `#FFFFFF` (on stone or paper) or `#FCFAF7` (on white), 1px `#DAD4CA` border, 6px radius, hover `#EEEAE3`. One accent edge only, oak `#C4A17B` 3px, used on featured cards and tool panels. No blue or green card tints anywhere.

### Section-by-section plan for `/`

| # | Section | New surface | Family |
|---|---|---|---|
| 1 | Hero | Keep photo | Photo |
| 2 | Rate quote | Stone `#F4F2EE`, plain. Slat band removed. Quote card stays white | Light |
| 3 | Second opinion | Keep brick | Material |
| 4 | Reviews | Charcoal `#242320` with the charcoal-ceiling texture at low strength. Slat strip removed. Review card plain paper `#FCFAF6`, no brick, oak top edge | Dark + material |
| 5 | How do I…? | White `#FFFFFF`, plain. All cards paper `#FCFAF7`; the two large cards get the oak top edge | Light |
| 6 | Not ready to buy | Keep the Layton photo and ink overlay | Photo |
| 7 | Process | Paper `#FCFAF7`. Step cards white with oak top edge | Light |
| 8 | Buying before you sell | White, plain, 1px `#DAD4CA` top rule | Light |
| 9 | Expert Results | Charcoal `#242320`, plain (no texture, the ceiling texture is used at #4). Video cards paper `#FCFAF6`. The navy video thumbnails read well on charcoal | Dark |
| 10 | Loan options | White, plain (no top border, it follows a dark band) | Light |
| 11 | Estimate / budget | Stone `#F4F2EE`. Calculator panels white with oak top edge. Slat band removed | Light |
| 12 | Common questions | White, plain | Light |
| 13 | Northern Utah | Wasatch contours on stone, faded to plain stone behind the copy | Material |
| 14 | Team | White, plain. Brick wash removed: the headshots are already shot against the office brick, so they carry it | Light |
| 15 | Newsletter | Keep photo and ink card | Photo |
| 16 | Footer | Charcoal `#242320` + charcoal-ceiling texture, no blend mode. Matches #4 and #9 so the page ends on the same office material it picked up at the reviews | Dark + material |

Rhythm, top to bottom: photo / stone / **brick** / **charcoal** / white / photo / paper / white / charcoal / white / stone / white / **contours** / white / photo / **charcoal**. No light run is longer than two of the same surface, and a material or dark band appears every two to three sections all the way down.

### CSS: removals

Delete these rules (preferred), or add the overrides that follow if you want the change reversible.

- `dist/summit-reviews-refresh.css`: the whole `.summit-hybrid .summit-reviews::before{…}` block (lines 18 to 27).
- `dist/summit-textures.css`: the `#rate-quote .qw-step…{position:relative}` rule, the `#rate-quote::before,.plan-work::before,.realtor-tools::before,.bbys-tool::before,.hecm-tool::before{…}` block and the `#rate-quote::before{…}` rule; also the `.atlas .summit-people{…brick…}` rule.
- `dist/home-sections.css` line 97: in `.home-reviews-card`, replace the background with `background:#fcfaf6`.

If keeping the rules, override instead:

```css
.summit-hybrid .summit-reviews::before{content:none}
#rate-quote::before,.plan-work::before,.realtor-tools::before,.bbys-tool::before,.hecm-tool::before{content:none!important}
```

### CSS: homepage surfaces

Append to the end of `dist/home-sections.css` (it loads last on `/`). Every selector starts with `.atlas` so it outranks the older sheets; QC should confirm the computed background of each section after the change.

```css
/* Homepage surface rhythm (visual review 2026-12-08). */
:root{
  --surf-white:#fff;--surf-paper:#fcfaf7;--surf-stone:#f4f2ee;--surf-charcoal:#242320;
  --surf-rule:#dad4ca;--surf-hover:#eeeae3;--surf-oak:#c4a17b;
  --surf-on-dark:#fcfaf6;--surf-on-dark-muted:#e7e1d8;--surf-on-dark-link:#edc89f;
}

/* 2. Rate quote: plain stone */
.atlas #rate-quote{background:var(--surf-stone)}

/* 4. Reviews: charcoal ceiling, plain card */
.atlas.summit-hybrid .summit-reviews{
  background-color:var(--surf-charcoal);
  background-image:linear-gradient(rgba(36,35,32,.55),rgba(36,35,32,.55)),var(--tex-charcoal);
  background-size:auto,420px;
  border-block:0;
}
.atlas .home-reviews-card,.atlas.summit-hybrid .summit-review-slot{
  background:var(--surf-on-dark);border:0;border-top:3px solid var(--surf-oak);border-radius:6px;
  box-shadow:0 14px 40px rgba(0,0,0,.35);
}

/* 5. How do I…?: white band, one card style */
.atlas #loan-paths{background:var(--surf-white)}
.atlas #loan-paths .fg-path-card,.atlas #loan-paths .fg-path-line{
  background:var(--surf-paper);border:1px solid var(--surf-rule);border-radius:6px;
}
.atlas #loan-paths .fg-path-card{border-top:3px solid var(--surf-oak)}
.atlas #loan-paths .fg-path-card:hover,.atlas #loan-paths .fg-path-line:hover{background:var(--surf-hover)}

/* 7. Process: paper band, white steps with oak edge */
.atlas .summit-simple-process{background:var(--surf-paper)}
.atlas .summit-simple-process .buyer-steps li{
  background:var(--surf-white);border:1px solid var(--surf-rule);border-top:3px solid var(--surf-oak);border-radius:6px;
}

/* 8. Buying before you sell: white */
.atlas #buying-before-selling{background:var(--surf-white);border-top:1px solid var(--surf-rule)}

/* 9. Expert Results: plain charcoal, paper cards */
.atlas .summit-expert-results{background:var(--surf-charcoal);color:var(--surf-on-dark)}
.atlas .summit-expert-results > * > h2,.atlas .summit-expert-results #expert-results-title{color:var(--surf-on-dark)}
.atlas .summit-expert-results > * > p{color:var(--surf-on-dark-muted)}
.atlas .summit-expert-results .expert-result{
  background:var(--surf-on-dark);border:0;border-radius:6px;color:#183146;
}

/* 10. Loan options: white, no rule after a dark band */
.atlas .home-resource-band:not(.home-city-band){background:var(--surf-white);border-top:0}

/* 11. Estimate: stone band, white panels with oak edge */
.atlas #estimate{background:var(--surf-stone)}
.atlas #estimate .plan-work{background:var(--surf-white);border:1px solid var(--surf-rule);border-top:3px solid var(--surf-oak);border-radius:6px}
.atlas #estimate .plan-result{background:var(--surf-paper);border:1px solid var(--surf-rule);border-radius:6px}

/* 12. Common questions: white */
.atlas section.buyer-faq:not(.home-move-faq){background:var(--surf-white);border-top:1px solid var(--surf-rule)}

/* 13. Northern Utah: contours, faded to plain stone behind the copy */
.atlas .home-resource-band.home-city-band{
  background-color:var(--surf-stone);
  background-image:linear-gradient(90deg,var(--surf-stone) 0%,var(--surf-stone) 42%,rgba(244,242,238,.35) 70%,rgba(244,242,238,0) 100%),var(--tex-contours);
  background-size:auto,444px 200px;border-top:0;
}

/* 14. Team: white; the headshots carry the brick */
.atlas .summit-people{background:var(--surf-white)}

/* 16. Footer: office charcoal */
.atlas .atlas-footer,.atlas-footer{
  background-color:var(--surf-charcoal);background-image:var(--tex-charcoal);background-size:420px;background-blend-mode:normal;
  border-top:1px solid #47392d;
}
.atlas-footer,.atlas-footer strong{color:var(--surf-on-dark)}
.atlas-footer a,.atlas-footer small{color:var(--surf-on-dark-muted)}
.atlas-footer a:hover{color:var(--surf-on-dark-link)}
```

Contrast of the new pairs: `#FCFAF6` on `#242320` about 15.0:1; `#E7E1D8` on `#242320` about 12.1:1; `#EDC89F` on `#242320` about 10.0:1; `#183146` on `#FCFAF6` about 12.8:1 (computed by hand from WCAG luminance; QC to confirm with a tool). The charcoal texture is darkened by the 55% charcoal layer on #4, so text there stays on near-solid `#242320`; QC should sample the lightest texture pixel behind the reviews heading and footer links.

Mobile: no layout change. At 390px and 320px the contours gradient covers the full width under the copy, so add:

```css
@media (max-width:760px){
  .atlas .home-resource-band.home-city-band{background-image:linear-gradient(rgba(244,242,238,.82),rgba(244,242,238,.82)),var(--tex-contours)}
}
```

### Shared section types on other pages

The same component looks different page to page because each page loads a different mix of legacy sheets. `.atlas-intro` is a navy gradient from `architecture.css` on Learn pages, but tan `#EEE8DC` from `fieldguide.css` on About, Realtors, Reviews, Client help and Compare. Pick one rule per section type and put it in `dist/summit-textures.css` (imported by `summit-modern-system.css`, which every page loads), with `html body` in front so it wins over sheets loaded later.

| Section type | Where | Surface |
|---|---|---|
| Guide/content page hero `.atlas-intro`, `.resource-hero:not(.city-hero)` | Learn, articles, loan pages, About, Realtors, Reviews, Client help, Compare, policies | Plain stone `#F4F2EE`, ink text, 1px `#DAD4CA` bottom rule. No plaster under the H1 |
| Tool hero (`/mortgage-rates/`, `/quote-review/`) | Tools only | Ink `#183146` (as now). This is the one deliberate dark hero, so tools read as tools |
| City/county hero `.resource-hero.city-hero` | `/utah/*` | Contours behind the photo side only, faded to plain stone behind the H1 |
| Side "next step" panel `.resource-next` | Loan, city pages | Paper `#FCFAF7`, 1px rule, oak top edge. No oatmeal under the text |
| Cool bands `.quote-section`, `.estimate-band`, `.whole-compare`, `.move-estimate` | Realtors, Compare, others | Stone `#F4F2EE`, alternating with the white `.route-section` |
| Long reading body `.learn-article`, `.policy-page` | Articles, policies | Plain white (the wall-panel texture rule is already overridden by `learn.css`; delete it rather than revive it) |
| Footer | All | Charcoal, as in #16 above |

```css
/* Shared surfaces (visual review 2026-12-08). */
html body .atlas-intro,html body.atlas .atlas-intro,html body .resource-hero:not(.city-hero){
  background:#f4f2ee;color:#183146;border-bottom:1px solid #dad4ca;
}
html body .atlas-intro h1,html body .atlas-intro p,html body .atlas-intro .crumb{color:#183146}
html body .atlas-intro p{color:#48535c}

html body .resource-hero.city-hero{
  background-color:#f4f2ee;
  background-image:linear-gradient(90deg,#f4f2ee 0%,#f4f2ee 45%,rgba(244,242,238,.4) 70%,rgba(244,242,238,0) 100%),var(--tex-contours);
  background-size:auto,444px 200px;
}
@media (max-width:760px){
  html body .resource-hero.city-hero{background-image:linear-gradient(rgba(244,242,238,.85),rgba(244,242,238,.85)),var(--tex-contours)}
}

html body .resource-next{background:#fcfaf7;border:1px solid #dad4ca;border-top:3px solid #c4a17b;border-radius:6px}

html body .quote-section,html body.atlas .estimate-band,html body.atlas .whole-compare,html body .move-estimate{background:#f4f2ee}
html body .route-section{background:#fff}
```

Delete `.learn-article,.policy-page{background-image:var(--tex-panels)…}` and the `.resource-hero:not(.city-hero){…plaster…}` and `.resource-next{…oatmeal…}` rules from `summit-textures.css` once the above is in.

---

## Part 2. Findings

Severity follows `docs/design/review-process.md`.

### Major

**V-01. Homepage surfaces fall apart below the brick (Alan's note).** `/`, all viewports. Cool grays, four stone bands in a row, brick reused three times, no material after the reviews. Borrowers lose the "real local office" feeling halfway down the page they are most likely to scroll. Fix: Part 1.

**V-02. Slat strips read as a dashed border, not oak.** `/` reviews band (right-side strip) and the 10px band on `#rate-quote`, `.plan-work`, `.realtor-tools`, `.bbys-tool`, `.hecm-tool`. At 10px tall the slat image becomes a dotted line; on phone it sits right under the proof pill like hazard tape. Fix: remove both (Part 1, "CSS: removals").

**V-03. No single button system.** Homepage has 15 lime buttons, so lime marks nothing. Two limes are in use: `#D3E65D` (homepage, rates, quote review; radius 3px or 7px; 48 to 56px tall) and `#C2D939` with text `#172314` (loan, Learn, city pages; radius 5px; 44px). Blue buttons appear in five shades: `#195480`, `#225789`, `#205A99`, `#174A80`, `#286CB5`. Pairs of equal lime buttons sit side by side ("Go over my quote" + "Meet the Summit team", "Build my Home Plan" + "Explore buyer resources"), so there's no primary action in that view. Fix, in `summit-modern-system.css`:
  ```css
  :root{--btn-primary-bg:#d3e65d;--btn-primary-fg:#183146;--btn-secondary-bg:#195480;--btn-secondary-hover:#103c5d;--btn-radius:6px;--btn-h:48px}
  ```
  Map every `.button`, `.btn`, `.fg-button`, `.whole-button` and the bio and Home Plan buttons to: primary = lime with ink text (one per viewport); secondary = `#195480` with white text, or a 1.5px `#195480` outline on white; tertiary = text link. On pairs, make the second button secondary (outline). Delete `#C2D939`, `#205A99`, `#225789`, `#174A80` button fills.

**V-04. Off-palette cool colors creep in everywhere.** `#F4F6F8` (Expert Results), `#E9F0F7` (`.quote-section`, `.estimate-band`), `#EAF0F3` (`--fg-tint`, path card), `#E6EDF0`, `#E7EEF1`, `#EFF3F6` (quote result panels), cool rules `#CDD4D5`/`#CBD6DB`/`#D5DCDA` from `style.css` and `fieldguide.css` tokens. The 44 in-scope stylesheets hold 481 unique hex colors. The visual system says warm paper/stone and "no pale green card backgrounds"; these blue-grays undo the warmth just as much. Fix: override the legacy tokens once, in `summit-modern-system.css`:
  ```css
  :root{--soft:#f4f2ee;--paper:#fcfaf7;--line:#dad4ca;--fg-paper:#fcfaf7;--fg-oat:#f4f2ee;--fg-line:#dad4ca;--fg-tint:#f4f2ee;--fg-sage:#f4f2ee}
  .qw-assumptions,.qw-takeaway,.summit-rates .rates-outline{background:#f4f2ee}
  ```
  Then apply the shared-surface CSS in Part 1.

**V-05. Interior heroes have five looks.** Plaster texture (loan pages), contours (city), navy gradient (Learn), tan `#EEE8DC` (About, Realtors, Reviews, Client help, Compare), light gray (policies), ink (tools). Moving between Learn and a loan page feels like two sites. Fix: two hero types only, per the Part 1 shared table.

**V-06. Text sits directly on textures, and two textures share a screen.** Loan pages: H1 and intro on plaster, and the "How Summit can help" panel body text on oatmeal, both in the first screen. City pages: H1 on contours plus the oatmeal aside. The plan says "never put body text directly on a texture" and "one texture per screen". Fix: Part 1 shared CSS (plain stone hero, plain paper aside; contours only behind the photo side).

**V-07. Content column jumps left and right between sections.** `/realtors/`, `/about/`, `/client-help/`, `/compare-loan-estimates/` at 1440px: headings alternate between x=117 (`.layout`) and x=317 (`.layout.prose`, centered at max 790px). A Realtor scanning the page loses the edge every section. Fix:
  ```css
  .atlas main > section > .layout.prose{max-width:1190px;margin-inline:auto}
  .atlas main > section > .layout.prose > *{max-width:790px}
  ```
  (Policy pages would then share the same left edge, which is fine.)

**V-08. Policy and legal pages: section headings nearly as large as the title, with no space above.** `/privacy-policy/`, `/licensing/` (and the other policy pages using `.summit-policy-body`): H1 83px, H2 69.6px, H2 margin-top 0, gap above = gap below = 16px. The page reads as a stack of posters and headings don't group with their text. Fix:
  ```css
  .summit-policy-body h2{font-size:clamp(1.6rem,1.2rem + 1.2vw,2.25rem);line-height:1.1;margin:2.75rem 0 .75rem}
  .summit-policy-body h3{font-size:1.2rem;margin:1.75rem 0 .5rem}
  ```
  Same pattern on `/compare-loan-estimates/` ("Check these lines…" list runs straight into "Want us to take a look?"): `.route-section .prose h2{margin-top:2.5rem}`.

**V-09. The five PDFs don't look like the site.** Viewed: first-home checklist, compare-Loan-Estimates worksheet, move-up worksheet. Headings are a transitional serif and body is a neutral grotesque, not Oswald/Work Sans; the only accent is logo blue `#286CB5`; no warm color. A buyer printing one gets a generic form, not Summit. Fix (asset spec): rebuild the PDF template with Oswald 500 titles (28/32pt) and section heads (16/20pt), Work Sans 400 body 10.5/15pt and 650 labels; ink `#183146` text; rule under the logo in oak `#C4A17B` 2pt instead of blue; table header ink `#183146` (already), zebra rows `#F4F2EE` (already); checkboxes 1pt `#183146`. Embed both fonts (OFL). Keep the US Letter grid and footer.

**V-10. Reviews page is close to empty.** `/reviews/` at 1440px: a tan hero with one lime button, a single strip ("Google reviews / Read full reviews on Google") and the footer. The page is shorter than one screen. For a buyer checking whether Summit is real, an empty proof page hurts trust more than no page. Fix (layout only, no invented reviews): reuse the homepage reviews band (charcoal surface, paper card with the "Real reviews from Summit clients will appear here" copy and the Google link) below the hero, then the team strip (`.summit-people`, white) so real faces follow. Remove the gray "G" circle icon unless it is the official Google mark used per Google's brand rules.

**V-11. Half the team grid is monogram tiles.** `/about-us/team/`: 13 of 22 tiles are beige squares with initials; the photographed ones have mixed backdrops (most on brick, Daniel Bui on white). Bios without photos lead with a 200px beige initials tile (`/team_member/colleen-ford/`). The brand promise is "real people do the work". Fix: until the photo session (imagery plan) happens, shrink the empty state so it reads as intentional: `.team-card .initials{background:#183146;color:#fcfaf6;font:500 1.4rem/1 var(--summit-display);border-radius:50%;width:64px;height:64px}`, and on bios drop the tile and let the name block span the full width when there's no photo. Asset spec for the shoot: all portraits on the office brick, chest-up, 4:5, 1200x1500, same focal length and light.

**V-12. The homepage depends on CSS inside the experiment folders.** `/` loads `/city-creek-examples/city.css` and `/homepage-options/editorial/style.css` (25 stylesheets in all). Anyone cleaning up the experiment folders breaks the homepage layout. Fix: copy the rules the homepage actually uses into `home-sections.css` (or a new `summit-home-legacy.css`), point `index.html` at that, and confirm with `npm test` and a screenshot diff.

### Minor

**V-13. Corner radii sprawl.** 15 different radii on `/` alone (3, 4, 5, 5.6, 6, 6.4, 6.72, 7, 7.2, 9.6, 10.4, 16, 45px, 999px, 50%). Cards and buttons look slightly different section to section. Fix: tokens `--r-sm:4px` (inputs, chips), `--r-md:6px` (cards, buttons, images), `--r-pill:999px` (proof pill only), and replace the em-based radii that produce the fractional values.

**V-14. Hero image reused as a video thumbnail.** `/` Expert Results: "Buying your first home" thumbnail is the hero family photo, two screens below the hero. Fix: use a different frame from the video (asset: 1280x720 JPG, real frame, not the hero).

**V-15. Image treatment differs by page.** City/county photos have an 8.8px radius and a drop shadow; Home Plan, quote review and team photos are square or 5px with no shadow. Fix: `img.place-photo, .city-hero img{border-radius:6px;box-shadow:none}`, matching the others.

**V-16. City photos are mostly parking lot.** `/utah/layton/`, `/utah/davis-county/`: civic buildings shot from the curb, lower 40% asphalt. Fix: crop to 4:3 from the building line up (`object-position:center 30%` with `aspect-ratio:4/3`), and add these cities to the photo list (imagery plan, "City pages").

**V-17. Footer content differs page to page.** Link sets range from 18 to 25 (home adds "Home buying guide", "Buyer resources", "Newsletter"; Realtors adds "Your loan file online", "Send a document securely"). Every footer link is underlined, which makes the dark footer busy. Fix: one footer partial on every page; underline on hover and focus only inside the footer (`.atlas-footer a{text-decoration:none} .atlas-footer a:hover,.atlas-footer a:focus-visible{text-decoration:underline}`); links still differ from body text by color.

**V-18. Realtors and About pages have no people or place imagery.** `/realtors/` and `/about/` are text and cards only, on alternating cool/cream bands. Realtors want to see who they're sending clients to; "Visit our Kaysville office" has no photo or map. Fix: add the team strip (`.summit-people`) to `/realtors/`, and an office entrance photo (asset: 1600x1067 WebP, real storefront) beside "Visit our Kaysville office".

**V-19. Learn index and articles leave the right 40% empty at 1440px.** Single 600px column pinned left, nothing on the right. Fix: center the reading column on the shared rail (`.learn-article .layout{max-width:1190px} .learn-article .prose{max-width:68ch}`) and, on the index, a two-column list of groups at ≥1100px (`.learn-groups{display:grid;grid-template-columns:1fr 1fr;gap:3rem}`).

**V-20. Texture files are low-resolution crops from the reference boards.** `honey-oak.webp`, `limestone.webp`, `plaster.webp`, `oatmeal.webp` are 444x200 to 776x308 and look soft; `concrete.webp` has bright hotspots that will show as a repeating pattern. They are stand-ins (the CSS comment says so). Fix: replace from the office shoot (imagery plan shot list item 1), 1024x1024 seamless tiles, ≤60 KB WebP each. After Part 1 only charcoal, contours and brick remain in use, so those three come first.

**V-21. Compare worksheet PDF: last answer area has no lines and crowds the footer.** "What accounts for the biggest difference?" ends about 30pt above the double rule. Fix: add three 0.5pt `#DAD4CA` writing lines, 22pt apart, and keep 36pt clear above the footer rule.

**V-22. Hero action tiles are visually identical.** `/` hero: "Apply Here", "Ask a Question", "Meet with an Advisor" share one translucent blue tile. The visual system asks for "three actions visibly distinct". Fix (smallest change): first tile solid `#195480` with white text; the other two `rgba(255,255,255,.08)` with a 1px `rgba(255,255,255,.55)` border. Same size, so all three still fit at 320x568. Defer to the UX reviewer on which action leads.

### Polish

**V-23. Above-the-fold team photos are lazy-loaded.** `/about-us/team/`: the first row (Dillan, Alan, McKenzie) shows as empty beige squares for a moment on load. Fix: remove `loading="lazy"` from the first three `<img>` in the grid.

**V-24. Dead texture rule.** `.learn-article,.policy-page{background-image:var(--tex-panels)}` never applies (overridden by `learn.css`). Delete it (Part 1).

**V-25. Share image.** Matches the site well. The logo sits on a white rounded plate with a 12px radius that doesn't appear anywhere on the site; use the 6px radius, or place the logo knocked out (white) on the dark side if a reversed logo file exists. The family photo's provenance is still unconfirmed (visual system), so this image can't go public until that is settled.

**V-26. One "How do I…?" card is cool blue.** Covered by V-01/V-04; listed so QC can tick it: `.fg-path-move` background `#EAF0F3` becomes paper.

## Counts

| Severity | Count |
|---|---|
| Blocker | 0 |
| Major | 12 (V-01 to V-12) |
| Minor | 10 (V-13 to V-22) |
| Polish | 4 (V-23 to V-26) |

## Note for the director

The `summit-web-style` skill says headlines are Source Serif 4 and body is Source Sans 3. The project rules (`AGENTS.md` rule 6, `visual-system.md`) say Oswald/Work Sans, and the live site uses Oswald/Work Sans. I reviewed against the project files. The PDFs (V-09) use neither pair. Alan should say which pair is current before the PDF template is rebuilt.

## Not verified

- Keyboard-only pass and focus styles on the new charcoal surfaces: not done here. Check with Tab through `/` after Part 1 lands.
- Refinance and reverse-mortgage checklist PDFs: not opened; assumed to share the template of the other three (same footer, similar size). Open both to confirm.
- The CSS in Part 1 was written against the selectors and load order measured today, not applied. QC should apply it in a scratch copy and check computed backgrounds and contrast on the lightest texture pixels.
- 1024px viewport: not checked in this pass.
- Contrast on text over photos and textures (hero, plan feature, newsletter, footer) was excluded from the automated check; spot-check with a color picker.

## Verdict (stage 1, visual)

**RETURN to fix.** Nothing is broken, but V-01 to V-12 must be fixed before stage 2. Start with Part 1 (surface plan, slat removal), then V-03 (buttons) and V-04 (palette tokens), because most of the other majors get smaller once those three land.
