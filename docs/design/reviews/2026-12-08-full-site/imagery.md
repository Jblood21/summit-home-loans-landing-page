# Full-site design review, stage 1: imagery

Reviewer: `summit-design-imagery` (image direction, digital art, AI generation). Date: 2026-12-08.
Scope: every image, texture, share card and logo on the main live routes of `dist/` (144 pages). Skipped on purpose: `homepage-options/`, `city-creek-examples/`, `rocket-examples/`, `booking-preview/`, `realtors/events/`, `realtors/training/`, `portal/`.
Method: served build at http://127.0.0.1:4175/, rendered in headless Chrome at 1440, 390 and 320 px (DPR 2) with measured image boxes, natural sizes, LCP element and computed backgrounds; contact sheets of all 47 city photos, 9 headshots, 8 video thumbnails and 14 textures; markup scan of every `<img>` and `og:image`. Report only; no site file was changed.

## Alan's direction (Dec 8) and how this review answers it

> "The first couple of banners look great (hero image and the brick), but the vertical border isn't really working, and then the background/customization falls apart from there."

What makes the hero and the brick work: each is **one real-looking, full-bleed, warm, photographic surface** with plain white panels on top. What breaks below them: thin decorative strips (the slats), board-cropped textures that are too small and blurry to read as material, washed-out brick that reads as smudge, and the same three photos reused five times. The fix is not more texture. It is **fewer, larger, real photographic moments**, spaced so every second or third section gets one, with plain paper sections between them. The section-by-section plan is in "Homepage: carrying the hero and brick down the page" below; the office photo briefs that feed it follow.

The two slat treatments (`#rate-quote::before` etc. in `summit-textures.css`, and the vertical slat strip beside the reviews card) are being removed per Alan. I agree; they are logged as finding M1 for the record and need no further fix beyond removal.

## Severity counts

| Severity | Count |
|---|---|
| Blocker | 0 |
| Major | 10 |
| Minor | 10 |
| Polish | 6 |

## Findings

### Major

**M1. Oak-slat band reads as a dashed "caution tape" line, not wood.** Home (above quote tool and budget tool), Home Plan, BBYS, HECM, Realtor tools; all viewports. At 10px tall the 495px slat crop becomes alternating tan/black squares. Borrowers see a broken border, not a premium material. Fix: removal already approved. Delete the `#rate-quote::before,.plan-work::before,.realtor-tools::before,.bbys-tool::before,.hecm-tool::before{...}` block and the `#rate-quote::before` override in `dist/summit-textures.css`, and the print rule that hides them. Remove the vertical slat strip beside `.home-reviews-card`. Don't replace with another strip.

**M2. Brick behind "Want a second opinion?" blows up into blurry blobs on phones.** Home, 390 and 320. `.summit-hybrid .summit-team` uses `summit-brick.webp` (1400x933) with `background-size:cover` on a section that is 390x2605 (320x3140 at 320px). The photo is scaled ~2.8x in CSS pixels, ~5.6x on a 2x phone: two bricks per screen width, soft and smeared. This is the section Alan likes most, and on phones it stops looking like brick. Fix: (a) ask for the original brick photo at 2400px+ and export `summit-brick-2400.webp` (q72, ~260 KB) and `summit-brick-1400.webp`; (b) at narrow widths stop using `cover` and tile at real scale:
```css
@media (max-width:760px){
  .summit-hybrid .summit-team{background-size:720px auto;background-repeat:repeat;background-position:center top}
}
```
This needs a seamless version of the real brick photo (offset-and-heal the edges in Photoshop or Affinity, check the seam at 2x). Desktop at 1440 is acceptable but soft on retina; use the 2400 file with `image-set()` there.

**M3. No image has `srcset`/`sizes`; phones download desktop images, including the LCP hero.** All pages. The homepage LCP is `city-tour.webp` 1536x1024 (290 KB) in a 390x305 box on a phone (needs ~780px). City heroes ship 1280–1920px JPEGs of 210–400 KB into 553px (desktop) or 354px (phone) boxes. Every borrower on a phone waits for 2–4x the bytes before the first screen settles. Fix: export each photo at 480/800/1200/1600 (hero also 2400) WebP q72, and mark up:
```html
<img src="/images/city-tour-1200.webp"
     srcset="/images/city-tour-800.webp 800w, /images/city-tour-1200.webp 1200w, /images/city-tour-1600.webp 1600w, /images/city-tour-2400.webp 2400w"
     sizes="100vw" width="1536" height="1024" alt="" fetchpriority="high" decoding="async">
```
City hero: `sizes="(min-width: 900px) 553px, calc(100vw - 36px)"`. Bio portraits: `sizes="(min-width: 900px) 220px, 160px"`. Keep `fetchpriority="high"` only on the one above-the-fold image per page (it is correctly set today).

**M4. Production textures are crops of the reference boards, which the handoff says are not cleared.** Sitewide. `dist/images/textures/*.webp` header comment: "Stand-ins cropped from the office reference boards". `reference-images/README.md`: boards are "inspiration only"; the plan: "not cleared production files". The crops are also too small to hold up: `honey-oak`, `leather`, `oatmeal` and `limestone` are visibly upscaled and soft at their CSS sizes. If any board image came from a stock or catalog source, Summit would be publishing it without a license. Fix: replace each with either a real photo from the office shoot (preferred: brick, concrete, charcoal ceiling, oak) or an original AI-generated seamless tile (prompts in "Material plates" below), 1024x1024 WebP, ≤60 KB, recorded in `docs/design/image-sources.md`. Until replaced, keep textures only where they are faint (footer charcoal) and drop the rest (see M9, m3).

**M5. 13 of 22 people have no photo; one photo is off-system.** `/about-us/team/` (all viewports), 13 `team_member/*` bios. Colleen Ford, Tonya Allen, Brandt Bennett, Lynette Blood, David Boyd, Marissa Dansie, Christian Hall, David Luna, Levi O'Connor, Natalia Rose, Carol Roth, Kelly Sansom and James Blood show a beige initials box; on a bio page that box is 220x257 and is the biggest thing on screen. Daniel Bui is on a flat brown seamless backdrop with a tighter crop and different ratio (420x537) while everyone else stands in front of the office brick. A Realtor who sends a buyer to "Carol" lands on a page with no face; it reads as a placeholder. Fix: book headshots for the 13 at the office brick, matching the existing set: 50mm-equivalent, chest-up, eyes at the top third, brick softly out of focus, warm key from camera left; deliver 1200x1500 (4:5) and export 400/800 WebP. Reshoot or re-background Daniel on the brick (a real reshoot, not AI compositing). Never generate AI faces for real staff. Until shot: keep initials but shrink the bio box to 140x165 and use `#F4F2EE` with the Oswald initials at `#48535C`, so it reads as intentional.

**M6. Kaysville, Summit's own town, has one of the weakest photos; the city set is uneven.** `/utah/kaysville/` and the 47 city pages, all viewports. The Kaysville photo is a dated, oversaturated snapshot of the municipal center with a gravel strip filling the bottom third. Across the set, about 25 of 47 are city halls with parking lots in the foreground; Bountiful and Centerville are the same shoreline view; Morgan and Morgan County are the same viewpoint by the same author; Marriott-Slaterville is a murky portrait-format pond (1280x1707) cropped to landscape; Roy is flat and grey. Local search and AI answers reward unique, recognizable local images; a buyer moving to Kaysville judges "local" by this picture. Fix: priority reshoot list (Summit's own photos, golden hour, 3:2, 2400px): Kaysville Main Street and Barnes Park, Layton Commons Park, Farmington Station/Main, Centerville Main and Founders Park, Bountiful Main Street, Syracuse at Jensen Nature Park, Roy FrontRunner. Swap Morgan County for a Morgan Valley farmland view, and Centerville for its Main Street. Keep Ogden 25th Street, Brigham City Union Block, Logan, Providence, Hyde Park, Weber County foliage and Willard (good). Do not replace city photos with AI images: a generated "Kaysville" is a fake landmark.

**M7. Below the hero, the homepage and About have almost no people or place photography.** Home 1440/390, `/about/`, `/client-help/`, `/realtors/`. After the hero, the only photos are the Layton street (no people), two small headshots and the AI foothills. `/about/` has a "Visit our Kaysville office" section with no image of the office. The voice brief asks that 60% of main imagery show people doing something. This is the main reason the page "falls apart" after the brick: it turns into flat beige panels. Fix: the homepage plan below and the office briefs. Real photos for anything captioned as Summit's office; AI interiors only as unlabeled atmosphere.

**M8. Three photos are reused across the homepage and video cards.** Home. The Layton street appears three times (Home Plan band plus the "Buying your next home" and "Financing an investment property" thumbnails); the AI family appears in the hero and the "Buying your first home" thumbnail (and on `/first-time-buyers/` and the share card); the AI foothills appear in the "Reverse mortgages" thumbnail and the newsletter band. Repetition makes the page feel templated and undercuts "real local business". Fix: thumbnails should be a real frame from each video (Alan or an advisor on camera, office behind), 1280x720, with the title set in HTML rather than baked in (see m10). Until those exist, use the office images from the briefs below: lounge for "Meet Alan" and reverse, oak-table review for refinance and credit, entry for first home. Keep Layton only in the Home Plan band.

**M9. "Wasatch contours" isn't contour lines, and it sits directly under the H1 on 47 city pages.** `.resource-hero.city-hero`, all viewports. The 444x200 tile is a swirly tan pattern that reads as cheap wallpaper or troweled plaster, not a topographic map, and it runs behind the heading and intro text (breaks the "never text on texture" rule). Fix: remove the background now: `.resource-hero.city-hero{background-image:none;background-color:#F4F2EE}`. Later, build the real one per the plan: an SVG from USGS 3DEP elevation for the Kaysville–Ogden foothills, 1px `#DAD4CA` lines at 40ft intervals, ≤20 KB, placed only in the right-hand half behind the photo, masked off the text column.

**M10. AI-generated images have no recorded prompts or provenance.** `city-tour.webp`, `summit-foothills.webp`, `summit-quote-review.webp`, `quote-table.webp`, all video thumbnails, `share/summit-share.jpg`. All are clearly generated (lighting, composition, hand rendering), but no prompt, model, seed or date is recorded, so none can be regenerated to match, and the visual system asks for provenance before public reuse. Fix: create `docs/design/image-sources.md` with one row per image: file, source (AI tool and model / photographer / Wikimedia), prompt and settings, date, license or rights note, where used, "may be presented as real place? no". Back-fill what's known; mark unknown as unknown. Record every new image from the briefs below the same way.

### Minor

**m1. City photos are heavy JPEGs.** 47 files, 210–400 KB each (about 14 MB total). Convert to WebP q72 at 1200 and 800 wide, and add srcset (M3). Expect ~70–110 KB each at 1200.

**m2. `summit-foothills.webp` is 604 KB.** Home newsletter band (lazy). Re-export at 1600w WebP q68 (target ≤190 KB) plus 800w for phones; the band is 1440x476, so also crop the master to 3:1 to stop shipping sky and foreground the band never shows.

**m3. Brick appears in three homepage sections, two of them adjacent, and two of those uses are washed to mud.** Home 1440. Second-opinion section (good), `.home-reviews-card` (brick under a 95% cream wash: invisible, just adds a muddy tint), and `.atlas .summit-people` (board-cropped brick under a 90% wash: reads as a beige smudge). The plan's rule is "never repeat the same texture in two neighboring sections". Fix: `.home-reviews-card{background:#FCFAF6}` and `.atlas .summit-people{background-image:none}`; let the team section carry the group photo instead (Homepage plan, section 15).

**m4. One share card for all 144 pages.** Every page uses `summit-share.jpg` (1200x630, 176 KB). It is good for the homepage. City, team and learn pages shared by Realtors would be stronger with their own card. Fix (follow-up): three templates at 1200x630 JPEG ≤150 KB: city (city photo left 55%, charcoal panel right with "Buying a home in {City}" in Oswald 500 and the logo), team member (real headshot on brick, name and NMLS), and article (brick or plaster panel, headline, logo). Set `og:image:alt` per page.

**m5. CC BY-SA and CC BY credits are incomplete.** 14 city pages (North Salt Lake, Hooper, Huntsville, Marriott-Slaterville, Ogden, Morgan, Perry, Tremonton, Willard, Hyde Park, Smithfield, Morgan County, Box Elder County, Cache County). The caption gives author and license with a source link, but not the title or a note that the image was resized/cropped. Fix: `Photo: "Historic 25th Street" by sirrobot, CC BY 2.0, resized.` Same pattern for each; the data is already in `content/city-photos.json`.

**m6. Farr West and West Haven have no photo.** `content/city-photos.json` has `null` for both; their hero is text-only while 47 siblings have a photo. Fix: find a CC0/public-domain Commons image or shoot them; meanwhile give their `.city-hero-grid` a one-column layout so the empty right half doesn't look broken.

**m7. Headshot sources are too small for retina on bios.** `team_member/*`. Six portraits are 353x401 shown at 220x257 (needs ~440x514 at 2x); they look soft on phones and Macs. Fix: re-export from originals at 800x1000 (4:5) WebP q75, ~45 KB, with srcset 400w/800w. The team grid (100x117) is fine.

**m8. `video-thumbs/home-budget-overview.jpg` has baked-in overlapping text.** Unused on main routes today. A ghost line "Will this home fit your budget?" sits behind "Does this home fit your budget?", and a faded caption runs along the bottom. Don't use it; regenerate if needed, with no text in the image.

**m9. Textures CSS loads via `@import`.** `summit-modern-system.css` line 1 imports `summit-textures.css`, which adds a serial request before first paint on all 144 pages. Fix: link it directly in `<head>` after the modern system sheet, or inline the token block.

**m10. Video thumbnails bake title, logo and play icon into the JPEG.** Home Expert Results, Alan's bio. The card already has an HTML heading; the image repeats it, can't be translated or corrected, and at 320px the baked text is ~11px. Fix: thumbnails become clean frames (no text, no baked play icon); the play icon and "Play video" label stay in HTML/CSS over the image.

### Polish

**p1. Rug border leftovers.** The rug border was removed on purpose (agreed). `--tex-rug` in `summit-textures.css` and `images/textures/rug.webp` (62 KB) are now unused. Remove both, or move the file to `docs/design/archive/` so nobody wires it back in.

**p2. Unused files.** `quote-table.webp` (223 KB) and `summit-wall-panels.svg` (referenced only by `.learn-article,.policy-page`, nearly invisible). Remove `quote-table.webp` from `dist/`; keep the panels only if the visual reviewer wants them.

**p3. Hero is soft on large retina screens.** The 1536px source fills 1440 CSS px (needs 2880 at 2x). Keep the approved image and crop; ask for or upscale the master to 2880x1920 and add it to srcset (M3). Don't regenerate it.

**p4. Alt text: mostly right.** City alts are specific and good. Team-grid and bio portraits use `alt=""` with the name next to them, which is correct. The hero and video thumbnails are correctly decorative. The Layton band alt is good. No change, except: when the office photos arrive, describe the scene ("Summit's lounge with cognac leather chairs and a red woven rug") only if it is the real office (see the AI rule below).

**p5. Logo.** `summit-logo.svg` (16 KB, pure vector, no embedded raster) with `alt="Summit Home Loans"` on all 147 uses. Good. The share card puts it on a white rounded tile, which is fine.

**p6. `quote-review` photo.** The AI hands-and-paper image is believable at 484x248 and the brick behind it ties to the office. Keep it until the real oak-table shot (Brief O2) replaces it; record its provenance (M10).

## Homepage: carrying the hero and brick down the page

Principle: alternate **photo moments** and **quiet paper**. A photo moment is one full-bleed or half-bleed photograph (real, or AI atmosphere that isn't captioned as a real place), dark-gradient or plain white panel on top, never a strip or a pattern. Quiet sections use flat `#FFFFFF`, `#FCFAF7` or `#F4F2EE` with no texture at all. Don't put two photo moments back to back, and don't use brick again after the second-opinion section. This matches the visual reviewer's background plan in spirit; where we differ, theirs governs colors and mine governs the photos.

| # | Section (selector) | Today | Proposed imagery | Source |
|---|---|---|---|---|
| 1 | Hero `.cc-hero.summit-intro` | AI family, approved | Keep. Add srcset (M3). | Existing |
| 2 | Proof rail | Plain | Keep plain. | — |
| 3 | Rate quote `#rate-quote` | Stone + slat band | **Quiet.** Remove slats. Flat `#FCFAF7`. In the right card ("FHA, conventional, or not sure yet?") add a small 4:3 photo at the top: advisor's hands on a printed comparison at the oak table (Brief O2 crop). It makes "call a local advisor" feel like a person. | O2 |
| 4 | Second opinion `#second-opinion` | Office brick, full frame | **Photo moment.** Keep. Fix mobile scale (M2). | Real brick |
| 5 | Reviews `#google-reviews` | Charcoal + slat strip | **Photo moment, dark.** Replace the slat strip with the lounge photo (Brief O1) full-bleed at 30–35% opacity over charcoal `#242320`, cream card on top, or as a right-half image with a charcoal-to-clear gradient from the left. Warm leather and the red rug glow against charcoal: the brick's warmth, carried on. Not captioned as the office. | O1 |
| 6 | How do I…? `#loan-paths` | Stone, cards | **Quiet.** Flat `#F4F2EE`. No image. | — |
| 7 | Not ready to buy yet? `.summit-plan-feature` | Layton street, dark gradient | **Photo moment.** Keep Layton (real, credited) here only. Better later: a real Davis County street at golden hour from the shoot. | Real |
| 8 | Process `.summit-simple-process` | White, 4 cards | **Quiet, one detail.** White. Optional: a 16:9 photo above or beside the heading of keys and a signed folder on the oak table (Brief O6) to land "Move in!". | O6 |
| 9 | Buying before you sell `#buying-before-selling` | Stone FAQ | **Quiet.** No image. | — |
| 10 | Expert Results `#expert-results` | 6 thumbs, 3 reused photos | **Content imagery.** Real video frames, no baked text (M8, m10). Interim: O1, O2, O3, O4 crops so no photo repeats. | Video / O-set |
| 11 | Loan options `.home-resource-band` | White links | **Quiet.** | — |
| 12 | Budget `#estimate` | Stone + slat band | **Quiet.** Remove slats; flat `#FCFAF7`. Tools stay plain. | — |
| 13 | Common questions | Stone | **Quiet.** | — |
| 14 | Northern Utah `.home-city-band` | Stone, links only | **Photo moment, light.** A row of 4 real city photos (Ogden 25th Street, Brigham City Union Block, Logan, and a new Kaysville photo), 4:3, 6px radius, each linking to its guide, credits in a small line under the row. | Real city photos |
| 15 | Meet the team `#meet-the-team` | Board brick at 90% wash | **Photo moment, people.** Remove the wash (m3). Lead with a group photo of the team in front of the office brick, 21:9, full rail width, then the two headshot cards. This is the brick's second appearance, carried by people rather than texture. | Real shoot |
| 16 | Newsletter `#newsletter` | AI foothills | **Photo moment.** Keep, recompress (m2). Section 15 now has a photo directly above it, so put 64px+ of plain `#FFFFFF` between them, or move the newsletter after a quiet section. | Existing AI |
| 17 | Footer | Charcoal texture under navy | Keep (faint, works). Replace the board-cropped charcoal with the real ceiling photo when shot (M4). | Real |

Rhythm after the change: photo, quiet, brick, dark lounge, quiet, street, quiet, quiet, thumbnails, quiet, quiet, quiet, city row, team, foothills, footer. Five large photographic moments instead of one, none repeated.

## Office photo generation briefs (AI stand-ins)

These match the "Textures from the Kaysville office" board and the two material boards: red-brown/charcoal-flecked brick with grey mortar, natural oak slats on black, warm cream geometric wall panels, polished grey concrete floor, charcoal board ceiling, cognac leather, honey oak, red woven rug with a zigzag border.

**Rules for using them.** Use these as atmosphere only. Never caption, alt-text or headline them as "our office", "our Kaysville office" or "Summit's lounge", and never use them in "Visit our office", the Google Business Profile or a team bio. Those places get real photos only. No readable text, logos or signage in any generated image; real logos are composited by hand from `summit-logo.svg` only on real photos. People appear only from behind, from the shoulders down, or as hands: no generated faces. Replace each with the real shot from the half-day session as soon as it exists.

**Shared style block** (append to every prompt):
> Editorial interior photography for a small local mortgage office in a northern Utah town, warm mountain modern style. Shot on a full-frame camera, 35mm lens, f/4, eye level, verticals perfectly straight, no wide-angle distortion. Late-afternoon window light from camera left, color temperature about 3800K, soft shadows, gentle falloff, natural exposure with no blown highlights. Palette: brick red-orange with charcoal flecks, natural oak #C4A17B, warm brass #DFB985, cognac leather, polished concrete #DFDAD1, charcoal #242320, cream walls #F4F1EB, one clay-red rug #864E40. Clean, uncluttered, lived-in but tidy, believable small-business scale (not a corporate tower, not a luxury hotel). Subtle film grain, true-to-life color, no HDR, no glow.

**Shared negative prompt:**
> text, letters, words, numbers, signage, logos, watermark, brand names, posters with writing, screens showing readable UI, faces, eyes, extra fingers, deformed hands, warped or bent straight lines, curved door frames, melted furniture, duplicated chairs, floating objects, impossible reflections, fisheye, tilt, lens flare, neon, HDR, oversaturated, plastic skin, glossy CGI render, 3D render look, luxury hotel lobby, marble, gold chrome, chandeliers, cracks in concrete, mold, clutter, cables, dark moody horror lighting, snow outside the window in summer scenes, Christmas decor

**File spec for every brief:** generate at the largest native size the model offers in the stated ratio, upscale to a 2400px-wide master (JPEG q90, sRGB) kept in `docs/design/source/` (not served), export `dist/images/office/<name>-{800,1200,1600}.webp` at q72 (target ≤ 70/120/180 KB) plus 2400w only where the slot is full-bleed. Check at 100% for hand, line and texture artifacts before export. Record the prompt, model, seed and date in `docs/design/image-sources.md` (M10).

### O1. Lounge: cognac leather and red rug
- **Placement:** homepage reviews section (5), "Meet Alan Blood" and reverse-mortgage video thumbs (interim), `/about/` intro atmosphere (not captioned).
- **Aspect:** 16:9 master; crops 3:2 and 21:9. Keep the right third calm so a card can sit there, or the left 45% calm when used as a half-bleed.
- **Prompt:** A small, warm waiting lounge in a local mortgage office. Two mid-century cognac leather lounge chairs with slim oak legs angled toward each other on a flat-woven clay-red rug with thin vertical stripes of small orange, cream and brown diamond motifs and a zigzag border along its near edge. Behind them, a wall of red-orange brick with charcoal-flecked bricks and grey mortar. A low honey-oak side table with a ceramic mug and a small potted olive tree. Polished grey concrete floor with soft reflections. Charcoal board ceiling with simple black pendant lights, switched off. Late-afternoon sun through a tall window off frame left casting long soft light across the rug. Nobody in the room. [shared style block]
- **Negative:** shared, plus: sofa, TV, magazines with covers, rug with faces or animals.

### O2. Oak table review: a quote being compared
- **Placement:** rate-quote side card (3), `/quote-review/` hero (replaces `summit-quote-review.webp`), refinance and credit video thumbs (interim).
- **Aspect:** 3:2 master; crops 2:1 (quote-review slot is 1200x600) and 4:3.
- **Prompt:** Close, over-the-shoulder view of a solid honey-oak meeting table. Two printed one-page loan comparison sheets lie side by side, with simple grey bars and blocks standing in for the text (not readable). An advisor's forearm in a navy button-down shirt rests on the table, his hand holding a black pen pointing at a line on the right sheet; across the table, a client's hand in a cream knit sweater sleeve lightly holds the edge of the left sheet. Shallow depth of field, focus on the pen tip and the paper. Background: softly blurred red-orange brick wall and the edge of a window with daylight. Calm, attentive, unhurried. [shared style block]
- **Negative:** shared, plus: readable numbers, dollar signs, calculator in focus, laptop, rings with logos, more than two hands per person, six fingers.

### O3. Oak-slat feature wall (logo wall, blank)
- **Placement:** `/about/` intro band right half; "Find the right person" section; homepage Expert Results interim thumb for "Buying your next home". A real logo is added only on the real photo later.
- **Aspect:** 3:2 master; crop 4:5 for a portrait slot.
- **Prompt:** A reception area with a full-height feature wall of vertical natural white-oak slats with narrow black gaps between them, the center of the wall left completely blank. In front, a simple reception desk with a honey-oak top and a black base, a small brass desk lamp, a ceramic cup of pens and one trailing pothos plant. Polished grey concrete floor. To the right, part of a cream wall with large geometric rectangular panels separated by thin shadow lines. Soft afternoon light raking across the slats from the left so each slat has a gentle highlight. Nobody in the room. [shared style block]
- **Negative:** shared, plus: logo or text on the slats, crooked or wavy slats, slats of uneven width, computer monitor facing camera.

### O4. Advisor's desk with a view of the mountains
- **Placement:** `/client-help/` intro, "How credit affects your mortgage" thumb (interim), learn article index header.
- **Aspect:** 16:9 master; crop 3:2.
- **Prompt:** A tidy advisor's desk in a small office: honey-oak desktop, closed silver laptop, a printed checklist with grey placeholder lines, a black pen, a cream ceramic mug and a small brass desk lamp. A black task chair pushed in. Behind the desk, a large window showing a soft, out-of-focus view of the Wasatch foothills in autumn, gold scrub oak and a little snow on the peaks. Charcoal board ceiling edge at the top of frame, cream wall to the right. Warm, quiet, end-of-day feeling. [shared style block]
- **Negative:** shared, plus: open laptop with screen content, phone screen, sticky notes with writing, city skyline, Salt Lake temple or any recognizable landmark.

### O5. Reception entry from inside (no signage)
- **Placement:** `/about/` "What happens when you call" section, Realtor page intro (atmosphere only).
- **Aspect:** 4:3 master; crop 3:2.
- **Prompt:** View from inside a small storefront office toward its glass front door on a late afternoon. A black steel-framed glass door and side window with soft daylight and a blurred tree-lined small-town main street beyond (no readable signs). Inside: polished grey concrete floor, a red-orange brick wall on the left, a honey-oak bench with a folded cream throw, a tall potted fiddle-leaf fig, and the corner of a clay-red woven rug. Warm interior light balanced with the outside daylight. Nobody present. [shared style block]
- **Negative:** shared, plus: vinyl lettering on the glass, open/closed sign, cars with readable plates, storefronts with names, reflections of people.

### O6. Keys on the closing table
- **Placement:** homepage process section (8), `/client-help/` "After closing", buying guide "Move in!" step.
- **Aspect:** 16:9 master; crop 1:1 for a small card.
- **Prompt:** Close-up still life on a honey-oak table: a set of two brass house keys on a simple leather key ring resting on a closed cream document folder, a black pen beside it, a small succulent in a terracotta pot at the edge of frame. Softly blurred brick wall background. Low, warm afternoon sunlight across the table with a long shadow from the keys. Shallow depth of field, focus on the key teeth. [shared style block]
- **Negative:** shared, plus: house-shaped keychain, branded keychain, readable folder text, car keys, smart lock.

### O7. Meeting room, wide (people from behind)
- **Placement:** `/realtors/` "Make the introduction" section, homepage Expert Results interim for "Buying your first home" (replaces the reused family).
- **Aspect:** 3:2 master; crop 21:9.
- **Prompt:** A small meeting room in a local mortgage office. A rectangular honey-oak table with four black chairs. An advisor in a navy quarter-zip, seen from behind and slightly to the side, sits across from a young couple seen from behind (shoulders and backs only, she in a cream sweater, he in a denim shirt). On the table, printed pages with grey placeholder lines and one tablet lying face down. Walls: red-orange brick on the far wall, cream geometric panels on the side wall. Charcoal board ceiling with a slim black linear pendant. Late-afternoon light from a window at left. Relaxed, conversational posture. [shared style block]
- **Negative:** shared, plus: faces turned to camera, handshake close-up, suits and ties, whiteboard with writing, more than four people.

### Material plates (replace the board crops, M4)
Generate as **seamless, tileable, orthographic, evenly lit** 1:1 plates at 2048px, downscale to 1024px, export WebP q70 (≤60 KB). Add to the positive prompt: "seamless tileable texture, flat orthographic top-down view, perfectly even diffuse lighting, no vignette, no perspective". Add to the negative: "shadows from objects, vignette, perspective, seams, repeating obvious tiles, text".
- **Polished concrete** (`textures/concrete.webp`, Home Plan/quote-review panels): "Polished grey concrete floor, fine aggregate speckles, faint soft cloudiness, light satin sheen, color #CFC9BF to #DFDAD1, no cracks, no stains."
- **Charcoal ceiling** (`textures/charcoal.webp`, footer): "Charcoal-painted wide wood ceiling boards, matte, very subtle grain and board seams running vertically, color #242320, low contrast."
- **Honey oak** (`textures/honey-oak.webp`): "Quarter-sawn white oak veneer with honey finish, straight vertical grain, color #C4A17B to #D3AE80, matte."
- **Hand-troweled plaster** (`textures/plaster.webp`): "Warm off-white hand-troweled lime plaster wall, very soft trowel marks, color #F4F1EB, low contrast."
- **Brick:** don't generate. Use the real office brick (M2).

## Pages that still lack images

| Page | Recommendation |
|---|---|
| `/about/` | Real: entrance at 375 N Main St, lounge, oak-slat wall with logo, group photo. Interim atmosphere: O1/O3 (not captioned as the office). The "Visit our Kaysville office" section gets a real photo or nothing. |
| `/client-help/` | O4 or O6 in the intro. |
| `/realtors/` | Real: advisor with a Realtor partner. Interim: O7. |
| 13 team bios | Real headshots (M5). |
| `/utah/farr-west/`, `/utah/west-haven/` | Real city photo (m6). |
| `/learn/*` (30 articles), loan pages, `/buy/`, `/refinance/`, `/reverse-mortgage/`, `/va-home-loans/`, `/invest/` | No inline photo needed for reading pages. Give each section landing page (buy, refinance, reverse, VA, invest) one 3:2 header photo: real where it shows a place, O-set where it's atmosphere (reverse: O1; refinance: O2; VA: a real Hill AFB-area street; invest: a real rental duplex in Ogden). |
| Policy pages, sitemap, licensing | None. Correct as is. |

## Not verified

- Whether any board image (and so any texture crop) came from a stock or catalog source: needs Alan's original file sources.
- Rights to the existing headshots and `summit-brick.webp` photographer: needs Alan's records.
- The 1024px pass was checked by measured boxes, not a full visual pass at that width; keyboard-only checks were not needed for imagery (no interactive image controls beyond video links, which the UX reviewer covers).
- AI prompts above have not been run; generate a first pass of O1 and O2 and review at 100% before wider use.

## Verdict (stage 1, imagery)

**RETURN to fix.** The hero and the office brick on desktop are right and should anchor everything. Before the next stage: remove the slat bands (M1), fix the brick on phones (M2), add srcset (M3), drop the contour and washed-brick backgrounds (M9, m3), and stop reusing the same three photos (M8). Plan the office shoot and the 13 headshots (M5, M7) and start the image-source record (M10). The office briefs above can fill the photo moments in the meantime, as unlabeled atmosphere only.
