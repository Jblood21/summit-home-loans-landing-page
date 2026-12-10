# Loan officer tools (portal prototype)

Loan officers can update their own page on the Summit site and turn Alan's social posts into branded posts of their own. An admin approves every profile change and can see every image a loan officer downloads.

**Status: prototype.** It runs only on this computer (`127.0.0.1`). Nothing is published, posted or sent anywhere. Approved profile changes land in this folder; they reach the live site only when someone commits and deploys them.

## For loan officers (`/lo/`)

### Your profile page

1. Sign in. The first time, choose a new password and set up two-step sign-in. Both are required.
2. **Photo:** choose a photo, drag it (or use the arrow keys) and zoom until your face is centred, then send it. The page saves it at the same size as the other team photos (353 × 401) and removes the camera and location details.
3. **About you:** title, bio (up to 4 short paragraphs), direct phone and email, languages, specialties, counties served and social links.
4. Press **Send changes for approval**. Nothing on the site changes until the admin approves it. If the admin sends it back, their note shows at the top of the section.

Your name, your NMLS number and the company name and NMLS are set by the admin. Every bio ends with a line like this, added for you:

> Name, NMLS #xxxxxx. Summit Home Loans LLC, NMLS #1790749. Equal Housing Opportunity.

Bios with rates, payments, “guaranteed” or “lowest rate” wording are refused before they reach the admin.

### Social media posts

1. **Pick a post** from the library (Alan's posts, added by the admin).
2. **Choose a layout.** There are three, each in a square (1080 × 1080, feed) and a vertical (1080 × 1920, stories and reels) version. Every image carries your photo, name and title, your NMLS number, the Summit logo, NMLS #1790749 and the Equal Housing Opportunity mark.
3. **Caption.** Alan's caption is filled in, followed by your name and title, your phone (or the Summit office), your booking link, and the NMLS and Equal Housing line. Edit anything you like. **Rewrite with AI** is there but switched off for now (see below).
4. **Check and download.** The caption is checked as you type:
   - **Must fix** (download is blocked): a down payment amount or percentage, a payment amount, the number of payments or the loan term, a finance charge, an interest rate without its APR, “guaranteed”, “lowest” or “best rate” claims, another company's name, or a missing NMLS number.
   - **Check** (you can still download): approval or qualifying language, “free” or “no cost”, zero down, pressure or rate-prediction wording, a rate shown with its APR, or no “Equal Housing Opportunity” in the caption.
5. **Download images and copy caption** saves both images and copies the caption. Post them yourself. The download is saved in Summit's advertising records (see “Archive” below).

James Blood (assistant) gets a contact link instead of a booking link, the image says “Contact through the Summit office” instead of an NMLS number, and a note reminds him to share general information only.

## For the admin (`/lo-admin/`)

| Section | What you do there |
| --- | --- |
| **Approvals** | See each change side by side (now vs proposed, changed rows highlighted, new photo shown). **Approve** rewrites that person's page and their card in the team directory in this folder. **Send back** returns it with a note. |
| **Accounts** | Add a loan officer account (name, email, which team page). A temporary password shows once; give it by phone or in person. Turn accounts off and on, or reset a password. One active account per team page. |
| **NMLS and booking** | Change a person's NMLS number, whether they're a licensed originator, and whether they can be booked. Check the number on NMLS Consumer Access first. Saving rebuilds the page. |
| **Content library** | Add a post: short title, platform, link, caption, and the image or video thumbnail. Remove posts (past exports stay in the archive). Import from Alan's accounts once it's switched on; **Preview** shows what would be added and saves nothing. |
| **Export archive** | Every download: who, when, which post, the layout, the final caption, the warnings they saw, and a SHA-256 fingerprint of each image (the images are kept and can be opened). **Mark reviewed** adds a review note. An integrity check shows whether any entry has been changed or removed. |
| **What's switched off** | Each integration and exactly what it needs. |

Utah rules say the principal lending manager reviews advertising (Utah Admin. Code R162-2c-301a), so the admin role should belong to that person or someone they delegate to. Today's team page lists Dillan Lewis as Principal Lending Manager.

### Archive and retention

The archive keeps each entry for at least **2 years** (Florida keeps-ad-samples rule, Fla. Stat. 494.00165, listed in `docs/compliance/policy-notes.md`). Each entry shows its earliest delete date; nothing is deleted automatically. Entries are chained by hash, so editing or removing one shows up as a failed integrity check. Data lives in `portal/var/social/` (git-ignored).

## Running it

```powershell
# Key in this shell only, never in a file in this folder
$env:PORTAL_ENC_KEY = node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

node portal/server.mjs create-admin admin@example.com "Admin Name"
node portal/server.mjs create-lo lo@example.com brandt-bennett "Brandt Bennett"   # email, team page slug, name
npm run portal    # http://127.0.0.1:4185/  -> admins land on /lo-admin/, loan officers on /lo/
```

Team page slugs are the folder names under `dist/team_member/` (for example `alan-blood`, `james-blood`). Admins can also add loan officer accounts on `/lo-admin/`.

## How profile pages are built

- Each person's data lives in `content/team/<slug>.json` (22 files, first extracted from the existing pages).
- `node tools/team/build-team-pages.mjs` rewrites only the parts of `dist/team_member/<slug>/index.html` between `<!-- summit-team:profile -->` and `<!-- summit-team:bio -->` marker comments, plus that person's card on `dist/about-us/team/`, the page's description and its search (schema) block. Everything else on the page is left as it is. Running it twice changes nothing.
- `node tools/team/build-team-pages.mjs --check` reports pages that are out of step without writing anything. `npm test` runs it too.
- Approving in the admin runs the same build for one person, and copies an approved photo to `dist/images/team/<slug>.jpg`. The old `.webp` photo stays in the folder; delete it by hand when you publish if it's no longer used.

## Publishing to the live site (manual)

The site is hosted on Cloudflare Pages from this repository. Approving in the admin changes files here; it does not publish.

1. Approve the change on `/lo-admin/`.
2. Look at what changed: `git status` and `git diff dist/team_member/<slug>/ content/team/<slug>.json dist/about-us/team/`. Open the page locally (`npm run serve`) and check it.
3. Run `npm test`.
4. Commit and push to the branch Cloudflare Pages builds from. Pages deploys it.

Commit and deploy stay with a person. Nothing in the portal commits or pushes.

## What's switched off, and what turns it on

All keys go in the environment of the shell that starts the portal, never in a file in this folder.

| Feature | Needs | Notes |
| --- | --- | --- |
| **AI caption rewrite** | `ANTHROPIC_API_KEY` | Server-side call to the Claude API (model `claude-sonnet-5-5`). The prompt tells it to keep every fact, add no rates, payments, terms or promises, and leave the identification lines alone. The rewritten caption goes through the same check before download. Limited to 20 rewrites an hour per person. Server-side fallback is on: if a safety check declines, the API may answer with another model it picks. Needs a vendor review before use (captions are marketing copy, no borrower data). |
| **Import from Instagram** | `LO_SOCIAL_IMPORT=on`, `IG_USER_ID`, `IG_ACCESS_TOKEN` | Instagram professional account connected to a Facebook Page, a Meta app, and a token with `instagram_basic` plus `pages_read_engagement` or `pages_show_list`. Optional `META_GRAPH_VERSION` (default v27.0). |
| **Import from Facebook** | `LO_SOCIAL_IMPORT=on`, `FB_PAGE_ID`, `FB_PAGE_TOKEN` | A Page access token with `pages_read_engagement` and `pages_read_user_content`. |
| **Import from YouTube** | `LO_SOCIAL_IMPORT=on`, `YOUTUBE_CHANNEL_ID`, `YOUTUBE_API_KEY` | A YouTube Data API v3 key; reads the channel's uploads list. |
| **Send to HighLevel Social Planner** | Alan's approval, `HIGHLEVEL_SOCIAL=on`, `HIGHLEVEL_TOKEN`, `HIGHLEVEL_LOCATION_ID`, `HIGHLEVEL_PUBLIC_MEDIA_BASE`, and a docs check | Designed in `portal/lib/highlevel-social.mjs` but stays off even with the variables set, because the create-post request shape hasn't been checked against HighLevel's current docs. It also needs a public place to host the images, since HighLevel fetches media by URL. |

Imported thumbnails are downloaded only from Instagram, Facebook and YouTube image hosts, must be JPEGs under 5 MB, and have their camera and location details removed.

## Other LO tools next

Rough effort for one developer, prototype quality like this one:

| Tool | What it does | Effort |
| --- | --- | --- |
| Personal LO landing pages | A page per loan officer with their quote link, routing every lead from it to that person | 3–5 days, plus lead-routing work in the lead handler and HighLevel |
| Branded quote and comparison PDFs | The existing quote report, with the loan officer's name, photo and NMLS | 2–3 days |
| Rate-drop alerts for past clients | Watches rates against each past client's loan and prompts the loan officer to reach out | 1–2 weeks, needs a rate feed, a client list source and consent rules |
| ~~Co-branded Realtor flyers~~ | Dropped (Alan, 2026-12-08): Summit won't offer co-branded Realtor material. The Realtor site gives agents education, materials, training and tools, Summit-branded only | — |
| Monthly market update | One update written centrally, branded per loan officer automatically | 3–5 days |
| Lead dashboard | Each loan officer's leads, status and follow-ups in one place | 1–2 weeks, depends on the HighLevel API and lead routing |

## Not verified

- HighLevel's create-post endpoint and fields: not checked against current docs. Check before switching it on.
- YouTube's `relatedPlaylists.uploads` path: written from the documented response, not confirmed with a live call.
- The Instagram, Facebook and YouTube importers have only run against test fixtures, never the live APIs.
- The AI rewrite has only run against a fake API in tests, never the live Claude API.
- The Equal Housing mark on the images is a drawn stand-in; swap in the official artwork.
- 2-year retention comes from the Florida rule in the policy notes; confirm Summit's own retention policy and whether Utah or other states need longer.
