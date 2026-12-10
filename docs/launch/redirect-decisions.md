# Old addresses with no clear match: settled

The crawl of today's summithomeloans.com (2026-12-09) found 123 addresses: 23 keep the same address on the new site, 86 redirect and 14 are gone. These **45** had no clear match and were settled on 2026-12-09. To change one, edit its row in `docs/launch/redirects.csv`, then run `node tools/launch/redirects.mjs`.

"Gone" means the new site answers with its "We can’t find that page" page (404). Cloudflare Pages redirect rules can't send a 410.

## 1. Team bios not on the new site (11)

The live site has bio pages for people the new site doesn't list.

| Old address | Goes to |
|---|---|
| `/team_member/brian-d-wilkes/` | Team directory `/about-us/team/` |
| `/team_member/emilie-anderton/` | Team directory |
| `/team_member/justin-riley/` | Team directory |
| `/team_member/kate-harrison/` | Team directory |
| `/team_member/kierra-allen/` | Team directory |
| `/team_member/ladd-van-brocklin/` | Team directory |
| `/team_member/matt-krantz/` | Team directory |
| `/team_member/mitch-wilkes/` | Team directory |
| `/team_member/rj-colosimo/` | Team directory (no longer with Summit) |
| `/team_member/sage-potter/` | Team directory |
| `/team_member/scott-charlseon/` | Team directory (the live address has this spelling) |

If someone here is still at Summit and gets a bio page at the same address, the row becomes `keep`.

## 2. City pages outside the new city list (20)

The live site lists `/ut/<city>/mortgage-loans/` for these cities, but **every one of them already returns a server error (500) on the live site today**, so they bring no visitors. The new site has city pages for northern Utah only.

Alpine, American Fork, Cedar City, Cedar Valley, Eagle Mountain, Fruitland, Grantsville, Herriman, Lehi, Lindon, Magna, Mapleton, Midvale, Orem, Payson, Pleasant Grove, Provo, Riverton, Salem, Salt Lake City.

**Settled:** all go to the Utah local guides page `/utah/`. (The same cities' `.../construction-loans/` pages work today and already redirect to the construction loan page; those are settled.)

## 3. Old blog sample posts and archives (14)

The live `/blog/` holds only the WordPress theme's sample posts from January 2022 ("Hello world", "Blockquote post" and similar), plus their author, category and page-2 listings. They aren't Summit content.

**Settled:** gone. `/blog/` itself and `/blog/page/1/` redirect to the new articles page `/learn/` (settled).

## Settled matches worth a glance

- `/about-us/` and `/contact-us/` → `/about/` (launch map). Check the office address and phone on `/about/` match before launch.
- `/mortgage-loans/` → `/loan-options/` (it already returns a server error on the live site).
- `/mortgage-loans/va-loans/` → `/va-home-loans/`, `/reverse-mortgage-loans/` → `/reverse-mortgage/`, `/refinance-loans/` → `/refinance/`.
- `/ut/eden/mortgage-loans/` → `/utah/ogden-valley/` (Eden is in Ogden Valley).
- The ten northern Utah cities that have new pages (Bountiful, Centerville, Clearfield, Farmington, Hooper, Huntsville, Kaysville, Layton, Ogden, Roy) → their `/utah/<city>/` page.
- `/privacypolicy/` → `/privacy-policy/` in one hop (the old site used two).
- Program pages (commercial, construction, conventional, doctor, FHA, high balance, jumbo, USDA, "more") and the 9 current team bios keep their addresses. Commercial is never sent to `/invest/`.
