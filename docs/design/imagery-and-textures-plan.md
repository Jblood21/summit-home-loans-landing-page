# Imagery and textures plan: warm mountain modern

Date: 2026-12-07. Status: proposal. The current photos are placeholders. Real Summit photos replace them before launch (launch checklist C11).

## What we have

| Asset | What it is | Used now |
|---|---|---|
| `warm-mountain-modern-palette.jpg` | The direction board: website colors, office colors, 9 office textures, 5 complementary textures | Not used. It's a reference board. |
| `office-materials-reference.jpg` | Brick, oak slats, wall panels, polished concrete, charcoal ceiling, red rug | Not used. It's a reference board. |
| `lounge-and-rug-reference.jpg` | Rug, cognac leather, honey oak | Not used. It's a reference board. |
| `summit-brick.webp` | Office brick, full frame | Homepage "second opinion" background |
| `summit-polished-concrete.svg`, `summit-wall-panels.svg` | Light vector textures | Concrete on Home Plan and quote review. Wall panels unused. |
| `summit-foothills.webp`, `city-tour.webp`, `layton-neighborhood.webp`, `quote-table.webp`, `summit-quote-review.webp` | Placeholder lifestyle photos | Homepage, first-time buyers, Home Plan. `quote-table` is unused. |
| `team-*.webp`, `team/*.webp` | 9 headshots, most shot in front of the office brick | Team page, bios, homepage team strip |

The headshots already carry the brand: warm brick behind each person. That consistency is the strongest asset we have, so new photos should match it.

## Texture system

Use textures as quiet surfaces, never as wallpaper. Show one texture per screen, keep text sitting on plain panels, and never repeat the same texture in two neighboring sections.

| Texture | Role on the site | Where |
|---|---|---|
| Office brick | Warmth and "real place". It's the signature. | Behind the second-opinion panel (now), the team section, and the "Visit the office" band |
| Oak slats (oak + charcoal) | Structure and premium tools | Header strip of tools (quote wizard, Home Plan, buy-before-you-sell, HECM). A thin vertical-slat band at the top of the tool card. |
| Geometric wall panels | Calm, light content background | Long reading pages: learn articles, policies, loan pages. Very low contrast. |
| Polished concrete | Neutral workspace surface | Calculators and results panels (now), Realtor portal |
| Charcoal ceiling | Dark, grounded footer and hero overlays | Footer background. Dark overlays on the photo hero. |
| Cognac leather / natural oak / warm brass | Accent color only, not image fills | Buttons, hover states, rules, icons (`#C4A17B`, `#DFB985`) |
| Red woven rug / rug-border accent | One memorable signature detail | A thin rug-border divider (about 12px) above the footer and on printed PDFs. Never a full background. |
| Wasatch contours | Local identity, maps | City pages and county pages behind the hero. The Northern Utah band on the homepage. |
| Hand-troweled plaster, oatmeal weave, honed limestone | Soft paper-like backgrounds | Swap in for flat `#F4F2EE` section backgrounds so pages feel crafted, not flat |

### How to build them

- Make each texture a small tileable WebP (about 30–60 KB at 2x) or an SVG pattern. Keep them in `dist/images/textures/` and reference them through CSS tokens (`--tex-brick`, `--tex-slats`…). That way one swap updates the whole site.
- Use the real office as the source. The textures on the boards are inspiration, not cleared production files. Shoot flat, evenly lit close-ups of the actual brick, slats, panels, concrete and rug (see the shot list below), then crop and color-match them to the palette.
- Wasatch contours: generate an SVG from public USGS elevation data for the Kaysville to Ogden foothills. It's original, light (under 20 KB) and truly local.
- Performance: lazy-load anything below the first screen. Never put body text directly on a texture. Keep text contrast AA on the panel color.

## Where real photos of the space and team bring the site to life

| Page / section | Photo | Why |
|---|---|---|
| Homepage hero | A real Northern Utah home or street with the Wasatch behind, warm evening light. The team's own neighborhood is ideal. | Replaces the placeholder family photo. Local and true. |
| Homepage "Want a second opinion?" | Alan or an advisor at the oak table, reviewing a printed quote with a client (faces optional) | Shows the actual review happening |
| Homepage team strip / "Meet the Summit team" | A group photo in front of the brick wall, plus the existing headshots | Puts people before rates |
| About page | The office entrance at 375 N Main St, the lounge (cognac leather, rug), the oak-slat wall with the logo | Proves a real local office. Supports "Kaysville mortgage broker". |
| Team bios | Headshot plus one candid "at work" photo per person, and a short local detail (neighborhood, kids' sports, favorite canyon) | Builds trust and helps search for named advisors |
| Contact / visit | Storefront, parking and entrance, and the meeting room | Lowers the barrier to come in. Also good for the Google Business Profile. |
| Realtor pages | Advisor with an agent at an open house or at the office, plus a co-branded flyer example | Partner confidence |
| Client help | The closing table, keys and a client handshake (with a signed release) | Reassures borrowers mid-process |
| City pages | One real photo per city: Main Street, a park or a FrontRunner station. Shoot them over time. | Unique images strengthen local search and AI answers |
| Reviews section | Small client portraits next to real Google reviews, only with written permission | Real faces next to real words |
| Learn articles and videos | Frames from Alan's videos as thumbnails, plus the office as the backdrop | Consistent look across content |
| Share images (social) | Per-page share cards: brick or slat background, page headline, logo | Every shared link looks like Summit |

## Shot list for one office photo session (half day)

1. Textures, flat and evenly lit, shot square on, with a tripod: brick (3 areas), oak slats, wall panels, polished concrete floor, charcoal ceiling, rug (whole rug plus a close-up of the border), leather chair, oak table top.
2. Space: exterior entrance with signage, reception, lounge, meeting room, the oak-slat logo wall, a desk with a laptop showing the Summit site.
3. People: a group in front of the brick, individual "at work" candids, an advisor with a client at the table (model release), and an advisor with a Realtor partner.
4. Details: keys on the table, a printed comparison PDF, a coffee mug with the logo, the window light. All of these are useful for blog and social posts.
5. Video: a 10–15 second slow pan of the office for the About page header (muted, with a poster frame; respect reduced motion).

Deliverables: 2400px JPEGs plus WebP exports at 1600/1200/800px. Name files descriptively (`summit-office-lounge.webp`). Write alt text that describes the scene, not "image of".

## Next steps

1. Alan books the photo session, or sends existing office and team photos.
2. Build the texture tokens and the `textures/` folder. Wire the brick, slats, contours and rug-border accent into the current sections, starting with placeholders cropped from the reference boards until the real shots arrive.
3. Swap the placeholder photos page by page, and add the About/visit and team-candid sections.
4. Regenerate the share images per page type.
