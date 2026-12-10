# Stage 1: visual review — company vs personal channels, and the social assistant

Reviewer: `summit-social-visual` (graphic design and art direction for social). Date: 2026-12-08.
Scope: question A (how visuals differ between Summit's company accounts and loan officers' personal accounts, per platform) and question B (what the social assistant must do in the admin tool and the LO tools, from the visual side), plus a review of `portal/public/lo-canvas.mjs` against the new fonts.
Inputs read: `AGENTS.md`, `docs/social/review-process.md`, `docs/handoff/voice-and-decisions.md`, `docs/handoff/visual-system.md`, `docs/design/font-study/recommendation.md`, `docs/marketing/growth-plan.md`, `docs/portal/lo-tools.md`, `docs/compliance/policy-notes.md`, `portal/public/lo-canvas.mjs`, `portal/lib/image.mjs`, `portal/public/portal.css`, `portal/public/lo-rules.mjs`.
No site or portal files were changed. Nothing was posted or connected.

## The answer in short

- **Use one system with two variants.** Both use the same grid, type, colors, photo rules and identification block. The **company variant** (Summit's own accounts) has no person block: Summit is the speaker and the team shows up as content. The **personal variant** (an LO's own accounts) adds the LO's identity block on top of a Summit footer the LO can't change or remove. Two separate systems would drift apart. The LO's own brand would also break Utah's rule that originators advertise only in the sponsoring company's name (R162-2c-301a; see the legal list).
- **Masters:** feed 1080 × 1350 (4:5) as the default, 1080 × 1080 as secondary, 1080 × 1920 for Stories. YouTube thumbnails at **3840 × 2160** (Google's current recommendation, not the 1280 × 720 in my role file). LinkedIn link images at 1200 × 627. GBP at 1200 × 900, photo-first.
- **The current LO canvas isn't on brand yet.** It draws in Manrope 800 and Inter, uses an off-palette lime as decoration, has no 4:5 size, and puts the identity block inside the Stories and Reels UI zone. The fixes are in Part C.

---

## A. Company vs personal: one system, two variants

### A1. What's shared and what differs

| | Company variant (Summit IG, FB, GBP, LinkedIn page, YouTube) | Personal variant (LO's own IG, FB, LinkedIn) |
|---|---|---|
| Who's speaking | Summit ("we"). Alan by name only in an Alan-presented video. | The LO, as a Summit loan officer |
| Identity block on image | None. Content photos may show team members. | LO headshot, name, title and individual NMLS, **above** the Summit footer |
| Footer (locked) | Summit logo + `Summit Home Loans LLC · NMLS #1790749` + EHO mark | Same footer, same size and position. The LO can't edit, move or hide it. |
| Who makes it | Alan / admin in the admin tool, from company templates | The LO in the LO tools, from the admin's library and personal templates only |
| On-image text | Written and approved centrally (headline, tip, carousel copy) | **Not editable by the LO.** It comes from the library post. The LO edits only the caption. |
| Realtor names, logos, photos | Never | Never (co-branded Realtor material was dropped, Alan 2026-12-08; RESPA §8 note in policy notes) |
| Profile picture | Summit mark on white, centered in the circle | The LO's approved team headshot (the same file as the site, 353 × 401 source) |

### A2. Shared foundations (every template)

**Type** (from `font-study/recommendation.md`, scaled for 1080-wide canvases that show at about 36% on a 390px phone):

| Role | Font | Size at 1080 wide | Line height | Notes |
|---|---|---|---|---|
| Headline | Oswald 500, sentence case | 72–96px (feed), 120–170px (thumbnail) | 1.05 | Tracking −0.01em. Never all caps, never 600/700, no italics. 3 lines max. |
| Sub / body on image | Source Sans 3 400 (450 on dark or photo) | 36–40px | 1.35 | 3 lines max. If it needs more, it belongs in the caption. |
| LO name | Oswald 500 | 56–64px, fit down to 44 | 1.0 | |
| LO title, LO NMLS | Source Sans 3 600 / 400 | 32px / 30px | 1.25 | |
| Identification line | Source Sans 3 600 | **30px minimum** (≈ 11px on a phone) | 1.2 | Smallest text allowed on any image. Nothing below 28px anywhere. |
| Carousel page marker | Source Sans 3 600 | 28px | — | e.g. `2 / 6`, top right |

Both fonts must actually load before drawing (see C1). Set numerals with `tnum`/`lnum` where figures appear (dates, NMLS).

**Color** (`visual-system.md` only; no new colors):

| Use | Hex |
|---|---|
| Headline on light | Summit ink `#183146` |
| Secondary text on light | `#48535C` |
| Light grounds | White `#FFFFFF`, paper `#FCFAF7`, stone `#F4F2EE`; rules `#DAD4CA` |
| Dark grounds | Summit ink `#183146`, charcoal `#242320` (short bands only) |
| Action color (a "Go over my quote"-style label, never a fake button) | Blue `#195480`, light text |
| Edge and accent rule | Warm metal `#866649`, 6–8px rules only, never text |
| Logo blue | `#286CB5`, only inside the real logo |
| Lime `#D3E65D` | **Not used on social.** It's reserved for a primary action in an existing site component, "never as a surface or decoration". |

Text over photos always sits on a scrim (ink at 0–78% gradient) or a solid panel, and must reach at least 4.5:1 contrast at the measured darkest/lightest pixel under the text. Never put text over a face.

**Photography:** real team, office (brick, oak, polished concrete) and northern Utah places; people doing something; no generic stock houses, no "client" framing of unverified people, no heavy filters. The rights and provenance notes in `visual-system.md` apply: the family hero and the quote-review image need confirmed rights before public reuse on social.

**The identification block (where NMLS and EHO sit):**

- One line, bottom of the safe area, left-aligned: `[logo 56px tall] Summit Home Loans LLC · NMLS #1790749 [EHO mark 48px]`. On widths where it won't fit on one row (the LO frame layout, square), use two rows: logo and EHO mark on row 1, the text line on row 2. Never let the mark overlap the text.
- Personal variant: the LO's own line (`Name · NMLS #xxxxxx`, or "Contact through the Summit office" for unlicensed staff) sits in the LO block **above** the company footer. The company line is never smaller than the LO's NMLS line.
- Color: ink on light grounds, white on dark grounds. It sits in quiet space, not on a colored bar of its own, so it reads clearly without shouting.
- Where an image can't hold it legibly (YouTube thumbnail, GBP photo, Reels video frames), it goes in the caption, description and profile, and on the video's end card. **This is for the legal checker to confirm** (legal list item 2).
- EHO: use the official HUD Equal Housing Opportunity logo artwork, not the drawn stand-in. A plain "Equal Housing Opportunity" text line is the fallback.

### A3. Per-platform spec

Sources are listed at the end. Where only third-party guides give a figure, it's marked *(3P)* and listed under "Not verified".

#### Instagram (company and personal)

| Asset | Canvas | Safe zone / rules |
|---|---|---|
| Feed single image | **1080 × 1350** (4:5) | Margins 72px sides, 72px top, 64px bottom. The profile grid shows posts at 3:4 *(3P)*, which trims about 34px off each side of a 4:5 image, so the 72px side margin covers it. Headline top-left, ID block bottom. |
| Feed square | 1080 × 1080 | Margins 64px. Use only when the photo is square or the post also goes to GBP. |
| Carousel | 1080 × 1350 per slide, 4–7 slides | Slide 1 is the hook: Oswald headline plus one photo. Then one idea per slide, the same grid on every slide, the page marker top right, and the ID block on the first and last slides only (a small logo bug on the slides between). The last slide is the end card: logo, ID line, one next step in words (e.g. "Go over my quote at summithomeloans.com/quote-review"), no fake buttons. |
| Story | 1080 × 1920 | Keep text and the ID block between y = 250 and y = 1580 (top 250px holds the profile and progress bar, bottom 340px the reply bar) *(3P)*. Side margins 72px. |
| Reel cover | 1080 × 1920 | Reels UI covers the top 270px, the bottom 670px and 65px at each side *(3P, Meta ads guidance)*. The cover also shows on the grid cropped to 3:4, so the headline sits inside y = 240–1680 **and** above y = 1250. Put the ID in the caption and the end card, not on the cover. Video frames are the video reviewer's area. |
| Profile picture | 1080 × 1080 source, shows as a circle | Company: the Summit mark at 60% of the diameter, centered on white. Personal: the approved headshot. |

#### Facebook (company Page and personal profile)

| Asset | Canvas | Safe zone / rules |
|---|---|---|
| Feed image | 1080 × 1350 (same file as Instagram) | Same as Instagram. |
| Story / Reel | 1080 × 1920 | Same as Instagram. |
| Page cover | **1702 × 630** (2× the 851 × 315 upload) *(3P)* | Keep everything that matters in the center 1280 × 624 (2× the 640 × 312 mobile crop). Keep the bottom-left 400 × 400 clear for the profile picture. One office or brick photo. Optional Oswald line "Hometown service. Wholesale pricing." No phone number or NMLS here (it goes in the About section). |
| Link share image | 1200 × 630 | Margins 60px. This is the site's OG image (`dist/images/share/summit-share.jpg`); don't make a second version. |

#### Google Business Profile (company only; LOs don't post to it)

| Asset | Canvas | Rules |
|---|---|---|
| Update post photo | **1200 × 900** (4:3) *(3P)*, with key content in the center 900 × 900 because views crop differently | Google: JPG/PNG, 10 KB–5 MB, at least 250 × 250, recommended 720 × 720, and the image "should represent reality" without heavy filters or alterations. So: a real team or office photo with **no designed overlay**, or at most a 6-word Oswald label on a bottom-left scrim. The identification and the link go in the post text. |
| Logo | 720 × 720 | Summit mark on white. |
| Cover | 1200 × 900 *(3P)* | The real office exterior or interior, no text. |

#### LinkedIn

| Asset | Canvas | Safe zone / rules |
|---|---|---|
| Company logo | 400 × 400 (min 268) | Summit mark on white. |
| Company cover | **1512 × 256** (official min = recommended; ≤ 3 MB, JPG/PNG) | Keep the left 30% clear, where the logo overlaps on desktop *(3P)*. Brick or oak texture plus one Oswald line. No small text. |
| Link post share image | **1200 × 627** (1.91:1, official) | Margins 60px. Headline Oswald 500 64–72px, max 2 lines, ID line 26px bottom left (~1200 wide, so it appears larger than on IG). |
| Image post | 1080 × 1350 or 1080 × 1080 (reuse the IG file) | LinkedIn enlarges image-only posts to fit the feed; other ratios are padded (official). |
| Personal (LO) profile banner | 1584 × 396 *(3P)* | A locked Summit template: brick or oak, "[Name], Loan Officer, Summit Home Loans", plus the LO's NMLS and the company NMLS in 30px. Keep the left 35% clear for the profile photo. |

#### YouTube (company only)

| Asset | Canvas | Rules |
|---|---|---|
| Video thumbnail | Design on a 1920 × 1080 grid, **export at 3840 × 2160** (Google: 16:9, min 640 wide, JPG/PNG, ≤ 50 MB; channel must be verified) | Real person (Alan or a team member) on the right ~55%, looking at the camera or at the work. Headline left, Oswald 500, **2–5 words**, 140–180px at 1920, ink or white on a scrim. Keep the **bottom-right 380 × 170 clear** for the timestamp. Summit mark 64px tall at bottom-left, 48px inset. No NMLS line (it goes in the description and on the end card). Must still read when tested at **168 × 94** and at 360px wide. |
| Shorts thumbnail | 2160 × 3840 (9:16) | Same rules as the Reel cover. |
| Channel banner | 2560 × 1440, ≤ 6 MB | Everything that matters in the center **1546 × 423** *(3P scale of the 1235 × 338 safe area)*. Logo and "Hometown service. Wholesale pricing." only. |
| End screen / end card | 1920 × 1080 | The full ID block (logo, `Summit Home Loans LLC · NMLS #1790749`, EHO) and the presenter's own NMLS line, plus one next step. Video team owns timing. |

**Thumbnail rules (all platforms):** a real face, real place, one idea; the headline says what the viewer will learn ("Keep your house as a rental?"), not a tease. No shocked faces, red arrows, circled numbers, "$" figures, rates, payments or percentages (Reg Z trigger terms on a thumbnail can't carry the required disclosures). No fake buttons or play icons. No borrower or "client" imagery that isn't verified. Name the presenter only when confirmed (voice-and-decisions).

### A4. Templates needed

| ID | Template | Variant | Sizes |
|---|---|---|---|
| C1 | Photo + headline (feed) | Company | 1080 × 1350, 1080 × 1080 |
| C2 | Text tip card on stone/paper with a metal rule (no photo) | Company | 1080 × 1350 |
| C3 | Carousel: cover, inner, end card | Company | 1080 × 1350 |
| C4 | Story frame + Reel cover + video end card | Company | 1080 × 1920, 1920 × 1080 end card |
| C5 | GBP update photo (no overlay / small label) | Company | 1200 × 900 |
| C6 | YouTube thumbnail + Shorts thumbnail | Company | 3840 × 2160, 2160 × 3840 |
| C7 | LinkedIn link image | Company | 1200 × 627 |
| C8 | Profile kit: avatars, FB / LinkedIn / YouTube covers | Company | per A3, made once and approved once |
| P1–P3 | The existing band / panel / frame layouts, reworked (Part C) | Personal | 1080 × 1350, 1080 × 1080, 1080 × 1920 (Stories) |
| P4 | Personal LinkedIn banner | Personal | 1584 × 396 |

Ten template families, each approved once through the social and design team processes. Single posts from an approved template need only the built-in checks and sign-off (per `review-process.md`).

---

## B. What the social assistant must do (visual side), ranked

Each requirement is labeled Admin (Alan's company publishing tool), LO (LO tools) or Both.

| Rank | Requirement | Where | Why |
|---|---|---|---|
| 1 | **Brand and identification lock.** Fonts, colors, margins, logo (file, size, position), the ID line and the EHO mark are fixed by the template. No one can delete, move, shrink, recolor or cover them, and a render without them can't be exported. LOs also can't change on-image text, the LO name or the NMLS (those come from the admin-approved profile). | Both | Compliance identification and brand consistency. Utah: originators advertise in the sponsoring entity's name. |
| 2 | **Check on-image text with the same rules as captions.** Every text field drawn on an image (headline, sub, carousel slides, thumbnail words) goes through the caption checker (trigger terms, "guaranteed", rates without APR, other company names). Uploaded images that already contain text are flagged "has text — needs review" and can't be published until an admin confirms. | Both | Today only the caption is checked. A rate or "5% down" baked into an image would slip through. |
| 3 | **One upload → every size.** From one master photo plus a focal point (and a "keep clear" box over faces), render every platform size in A3 at once. Each crop is shown for approval. No crop may put text over the marked faces. | Both | Saves work and stops stretched or off-center crops. |
| 4 | **Preview per platform, with the platform's UI drawn on top.** Show: the IG grid 3:4 crop, the Story bar and reply bar, the Reels caption and button area, the YouTube timestamp and a 168 × 94 thumbnail view, the FB cover on phone and desktop, LinkedIn's crop, and GBP's square crop. A toggle shows the safe-zone guides. | Both | People can see what the platform will hide before posting. |
| 5 | **Template picker limited by role, platform and approval status.** Admins see company templates; LOs see personal templates only. Only templates with a social director APPROVE are listed, and each carries its version and approval date. A retired template disappears from the picker but stays in the archive. | Both | Only approved designs reach the public. |
| 6 | **Alt text required.** Can't publish or download without it. The tool drafts it from the template fields ("Photo of Alan Blood at the Summit office in Kaysville with the words: Keep your house as a rental?"). It includes all on-image text, stays under about 250 characters for the description part, has no "image of", and goes out per platform where the API allows it (otherwise it's copied with the caption). | Both | Accessibility. IG, FB, LinkedIn and YouTube text alternatives. |
| 7 | **Automatic legibility checks.** Measured contrast ≥ 4.5:1 under every text run, no text under 28px at 1080 wide (30px for the ID line), and Oswald and Source Sans 3 confirmed as loaded (block export if fonts fall back). Headline line count within template limits. | Both | "Nothing unreadable on a phone." Silent font fallbacks would put off-brand images in the archive. |
| 8 | **Image rights and provenance on every upload.** Source, owner or license, whether identifiable people are in it and whether there's a release; "real Summit client" can only be selected with documentation. Images without rights info can't be used on company accounts. | Admin (LOs use only library images) | `visual-system.md` flags unconfirmed rights on the hero, quote-review and portrait images. |
| 9 | **Video captions and cover tools.** Reel and Shorts covers built from template C4/C6, burned-in captions or uploaded caption files, and an end card with the full ID block. Details are the video reviewer's call. | Admin | Accessibility and identification on video. |
| 10 | **Export quality.** sRGB; JPEG quality 85–90 for photos (PNG only for text-only cards), within each platform's file limit; metadata stripped (already in `image.mjs`); file names like `2027-01-06_first-time-buyer_ig-4x5.jpg`. | Both | Avoids platform recompression artifacts. Keeps the archive findable. |
| 11 | **Grid and calendar preview (admin).** Shows the next 9–12 IG posts as a grid and the week across platforms so Alan can balance photo, text cards and faces. | Admin | Keeps the profile looking planned, not random. |
| 12 | **The archive stores every rendered size**, not just the ones downloaded, with its template version and alt text. | Both | Advertising records, already started in the export archive. |
| 13 | **One brand token file** shared by the site CSS and the canvas renderer (colors, font names, sizes). | Both | The canvas drifted from the site (Part C) because the values are copied by hand. |

---

## C. Review of `portal/public/lo-canvas.mjs` against the new fonts

| # | Severity | What | Why it matters | Exact fix |
|---|---|---|---|---|
| C1 | **Blocker** | Line 13 uses `"Summit Manrope"` (800) for headings and `"Summit Inter"` for body. `portal.css` loads only Manrope and Inter. `loadFonts()` swallows errors (`catch{}`), so a failed load quietly draws in `system-ui`. | Every LO image is off-brand, and those images go into the advertising archive. | Add `@font-face` rules in `portal.css`: `"Summit Oswald"` → `/fonts/oswald-500.woff2` (weight 500), `"Summit Source Sans 3"` → `/fonts/source-sans-3.woff2` (weight 400 600), the same files and OFL notices as the site fix pass. Set `HEAD='"Summit Oswald", "Oswald", sans-serif'`, `BODY='"Summit Source Sans 3", "Source Sans 3", sans-serif'`. In `loadFonts()`, load `500 64px HEAD`, `400 36px BODY`, `600 32px BODY`, then check `document.fonts.check()` for each. If any is false, return an error and disable download ("Fonts didn't load. Reload the page."). |
| C2 | **Blocker** | Weight `800` is hard-coded for the name (l. 94), initials (l. 53) and placeholder title (l. 79). | Oswald ships at 500 only. 800 would be faked bold or fall back. | Use `500` for every `HEAD` call. Name: `fitText(ctx,p.name,tw,64,44,500,HEAD)`. Placeholder title: Oswald 500 76px, line step 84, sentence case. Initials: Oswald 500. |
| C3 | **Blocker** | The vertical (1080 × 1920) layout puts the 420px info block at the very bottom (`info=420`, footer at `H-78`). | That's inside the Story reply bar (bottom ~340px) and the Reels UI (bottom ~670px). The NMLS line and the EHO mark would be covered. | Label the vertical size "Story" (not Reel). Place the info block so its bottom edge is at y ≤ 1580 and its top at y ≥ 1100. Fill the space below it with the photo or a stone ground, with no text. Don't offer the LO a Reel cover. |
| C4 | **Major** | Footer row: the logo chip, a 24px company line and the EHO mark on one row; `ehoX=Math.min(x+w-260, …)` can push the mark onto the text in the narrower frame layout. 24px is ≈ 8.7px on a phone. | The identification text is too small, and the mark can overlap it. | Two rows. Row 1: logo (56px tall) left, official EHO mark (48px) right. Row 2: `Summit Home Loans LLC · NMLS #1790749` in Source Sans 3 600 at **30px**, left-aligned under the logo, 14px gap. LO NMLS line at 30px, 400. |
| C5 | **Major** | Lime `#c2d939` used as a 10px band (band), an accent bar (panel) and the headshot ring on dark. The colors `night #0d263e`, `deep #13304b`, `ivory #faf7f2` and `muted #4a5867` aren't in the palette. | `visual-system.md`: lime only marks a primary action, "never as a surface or decoration". Off-palette colors drift from the site. | Replace `C` with palette values: `ink:'#183146'`, `charcoal:'#242320'`, `paper:'#FCFAF7'`, `stone:'#F4F2EE'`, `muted:'#48535C'`, `metal:'#866649'`, `blue:'#195480'`, `white:'#FFFFFF'`. Band: ink ground with a 6px metal rule on top. Panel: paper ground with a 120 × 6 metal rule. Headshot ring: white on dark, `#DAD4CA` on light. Rename the template "Photo on paper" (drop "lime accent"). |
| C6 | **Major** | No 1080 × 1350 size. | 4:5 is the default feed size for IG and FB and fills the most phone screen. | Add `portrait:[1080,1350]` to `SIZES` with `info=360`. Download portrait + square + story. |
| C7 | **Major** | The EHO mark is drawn by hand (`ehoMark`). | Already listed in `lo-tools.md` "Not verified". It matters more on public images. | Use the official HUD artwork as a same-origin SVG. Keep `ehoMark` only as the fallback text "Equal Housing Opportunity" in Source Sans 3 600. |
| C8 | **Major** | Text layout uses fixed offsets (`cy-r*0.25`, `+ns*0.85`, `+42`) tuned to Manrope's metrics. | Oswald is taller and narrower. Lines will crowd or float. | Position each line from `measureText().actualBoundingBoxAscent/Descent`. Stack: name → 10px → title → 8px → NMLS line, vertically centered on the headshot. |
| C9 | **Major** | No focal point or face protection: `cover()` always crops to the center, and the info block can sit over a face in Alan's photo. | Text over faces is banned (`visual-system.md`). Alan's posts usually show Alan. | Library posts carry a focal point and keep-clear box (set by the admin). `cover()` crops around the focal point. Refuse a layout that would cover the box and offer the next one. |
| C10 | **Minor** | Frame layout: a 28px azure stroke around the whole image plus a heavy shadow (`blur 30`, .35). | Reads like a sticker frame, not Warm Mountain Modern. | Drop the stroke, or use a 12px paper border. Card shadow `rgba(24,49,70,.18)`, blur 18. |
| C11 | **Minor** | Downloads are PNG for photo layouts. | Large files; the platforms recompress them anyway. | JPEG q 88 for photo layouts (the canvas `toBlob('image/jpeg',0.88)`), PNG only if the post has no photo. |
| C12 | **Minor** | No alt text with the download. | Accessibility (B6). | Return an alt text string from `drawPost` (post title, LO name, all on-image text) and copy it with the caption. |
| C13 | Polish | `wrap()` breaks lines between words with no balancing. | Ragged two-line headlines. | Balance the lines (try each break point and pick the one with the smallest difference in width). |

The `idLine` wording for unlicensed staff ("Contact through the Summit office") and the no-booking rule for James are right. Keep them.

---

## For `summit-legal-checker`

1. Where NMLS #1790749 and the LO's NMLS must appear on social: on the image, in the caption, or on the profile (Idaho Code 26-31-320 "ads, including websites"; Utah's NMLS-in-ads rule marked **verify** in the growth plan).
2. Whether the identification can live in the caption, description and end card only for YouTube thumbnails, Reel covers, GBP photos and LinkedIn link images (A2, A3).
3. Utah R162-2c-301a: confirm the personal variant (LO block above a locked Summit footer, company line never smaller than the LO line) satisfies "market only in the sponsoring entity's name".
4. EHO: logo vs text on social, and whether it's required on every post or only "where space allows" (growth plan wording).
5. Principal lending manager review of company posts made by Alan in the admin tool (same R162 rule; today the LO admin role is described for that person).
6. Any carousel or thumbnail that shows numbers: confirm the ban on rates, payments, down payment amounts or percentages and terms on images (Reg Z 1026.24(d)) is the right line, since disclosures can't fit.
7. "Go over my quote" as an on-image next step: approved site copy, but confirm it's fine in ads (no promise to beat a quote).
8. Retention of every rendered size (B12) against the 2-year Florida rule and Summit's own policy.

## Sources

- LinkedIn Pages image specs (official): https://www.linkedin.com/help/linkedin/answer/a563309
- YouTube custom thumbnails (official): https://support.google.com/youtube/answer/72431
- Google Business Profile photo guidelines (official): https://support.google.com/business/answer/6103862
- Instagram 3:4 grid and 4:5 feed (3P): https://buffer.com/resources/instagram-image-size/ , https://www.oktopost.com/blog/instagram-changed-grid-layout-heres-everything-know-far/ , https://metricool.com/instagram-image-size/
- Reels/Stories safe zones (3P, attributed to Meta ads guidance): https://adsuploader.com/blog/meta-ads-safe-zones , https://www.socialync.io/tools/safe-zones/instagram-reels
- GBP post 1200 × 900 (3P): https://www.semrush.com/blog/google-business-profile-photo-size/ , https://biziq.com/blog/google-business-profile-photo-size-guide/
- Facebook cover (3P): https://contentstudio.io/blog/facebook-cover-photo-size , https://buffer.com/library/facebook-cover-photo/
- LinkedIn cover / personal banner (3P): https://www.manypixels.co/blog/social-media-design/linkedin-banner-size
- YouTube banner safe area (3P): https://www.adobe.com/express/learn/blog/design-youtube-banner

## Not verified

- **Instagram grid 3:4 crop and the 4:5 vs 3:4 default:** third-party guides only; Instagram's help page didn't load. Check by posting a test image to a private test account.
- **Reels and Stories safe zones (270/670/65 and 250/340):** third-party guides citing Meta. Check with Ads Manager's safe-zone overlay.
- **GBP post size 1200 × 900 and its crop:** Google publishes only the general 720 × 720 photo spec. Check by previewing a draft post in the profile manager.
- **Facebook cover 851 × 315, mobile crop and profile overlap; LinkedIn personal banner 1584 × 396; LinkedIn cover logo overlap; YouTube banner 1546 × 423:** third-party. Check each with the platform's own upload preview.
- **Footer row overlap (C4) and Oswald line positions (C8):** read from the code, not rendered. Render all three layouts at each size in the portal after the font change to confirm.
- **`/fonts/oswald-500.woff2` and `/fonts/source-sans-3.woff2`:** these are the file names the font recommendation specifies. The portal's `fonts` folder currently has `oswald.woff2` and no Source Sans 3 file. Check after the site's font fix pass.
- **Phone legibility of the 30px ID line:** calculated (30 × 390/1080 ≈ 10.8px), not tested on a device.
- **Official HUD EHO artwork:** not sourced here.
