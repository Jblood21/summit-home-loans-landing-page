# Social Media Assistant: product design

**Status:** revised after stage 2 QC (RETURN) and the `summit-legal-checker` pass, 2026-12-08, with the facts Alan confirmed that day. Built from the five stage-1 reviews in `docs/social/reviews/2026-12-08-channels-and-assistant/` and the existing loan officer tools (`docs/portal/lo-tools.md`); each QC and legal item and where it was answered is in that folder's `fixes.md`. The channel plan it serves is `docs/social/channel-strategy.md`. Not approved: QC again, then the second review and the social director. No code has changed. Nothing is connected, posted or switched on.

In this doc "loan officer" means Summit's licensed mortgage advisors (Summit's on-screen title is "Mortgage Advisor").

## What it is, in one paragraph

One place in the portal where Alan uploads a photo, a design or a long video, and the assistant turns it into a version for each platform: sizes, captions, titles, alt text and captions for video. It checks every word (caption, hashtags, words on the image, the video's transcript), sends it to the approver (Dillan Lewis, Utah Principal Lending Manager, or his written delegate), and, once switched on, schedules it to Summit's accounts through HighLevel Social Planner. Approved posts also land in the loan officers' library, where each loan officer makes a personal version for their own accounts. Everything that goes out, from either side, is kept in the tamper-evident archive for at least 4 years, video kept as video.

## Who does what

| Role | Who today | Can do |
|---|---|---|
| **Admin** | Alan, and anyone he adds | Upload, build variants, plan the calendar, send for approval, manage templates, library and accounts |
| **Approver** | Dillan Lewis, Utah Principal Lending Manager (confirmed by Alan 2026-12-08), or a delegate he names in writing, with Dillan's monthly review of delegate approvals | Approve or send back company posts, loan officers' own posts, templates, post programs and ads. Approval is recorded by name, time and exact version |
| **Loan officer** | Each licensed mortgage advisor with an account | Use approved library posts, make a personal version, submit their own post for review, download, see their own numbers |
| **Unlicensed staff** (James Blood) | | Same as a loan officer, but general information only: contact line instead of NMLS, no booking path, no hook or next step that offers a loan, quote or advice |

**No one approves their own post.** The tool blocks approval when the approver is the uploader, the presenter or the person whose post it is. Alan's posts, company or personal, go to Dillan. Dillan's posts go to his written delegate (Alan, who holds a Utah lending manager license, is the natural choice; Dillan names the delegate in writing). Each month the tool lists every approval the delegate made for Dillan's review, and his review is recorded. Alan uploading a post isn't the same as approving it.

---

## A. Admin side (`/lo-admin/`)

New sections sit next to the existing Approvals, Accounts, NMLS and booking, Content library, Export archive and What's switched off.

### A1. Upload once, get every platform

1. **Upload** a photo, a finished design, or a long video. Required on upload:
   - **Rights:** who made it, who owns it or the licence ID, whether identifiable people are in it and the release ID. "Real Summit client" can't be chosen without a release on file. No rights info, no use on company accounts.
   - **Focal point and keep-clear box** over faces, so no crop or text lands on a face.
   - **AI question:** "Does this contain AI-generated or AI-altered realistic footage, image or voice?" Yes turns on YouTube's altered-content setting and Meta's AI label, and blocks the GBP version. Yes plus a real person's face or voice blocks the upload (A4.10).
   - **Program and pillar** (for example "Second opinion", pillar "Decisions buyers make"), and an optional **retire date** for anything dated (program dates, tax deadlines, rule changes).
2. **Pick a template** (A2). Only templates with a social director APPROVE are listed.
3. **The assistant builds one variant per channel**, shown side by side, each editable on its own:

| Variant | Image or video | Caption and fields |
|---|---|---|
| Instagram feed / carousel | 1080 × 1350 (square 1080 × 1080 as second), carousel 4 to 7 slides | Hook in the first ~125 characters, "link in bio" (caption links can't be tapped), 3 to 5 hashtags at the end, in CamelCase, from the approved list, never in the first line; Collab invite list (Summit team members' accounts only) |
| Instagram Reel / Story | 1080 × 1920; Reel cover inside the safe zone; Story text between y 250 and 1580 | As above |
| Facebook Page | Same 4:5 file; Reels 3 to 90 seconds by API | Link inline, 0 to 2 hashtags |
| Google Business Profile | 1200 × 900 real photo, no designed overlay (at most a 6-word label); video 15 to 30 seconds, under 75 MB | 300 to 600 characters, **no phone number**, no hashtags, a "Learn more" button to the matching site page |
| LinkedIn page | 1200 × 627 link image or the 4:5 file | Hook in the first ~210 characters, 0 to 3 hashtags; usually a repost of Alan's post |
| YouTube | Thumbnail designed at 1920 × 1080, exported 3840 × 2160; Short thumbnail 2160 × 3840 | Title under ~70 characters, question first; description opens with the guide link, then chapters, then the identification line; tags |

   Every image gets **alt text** drafted from the template fields and including every word on the image, under about 250 characters, never starting "image of". It can't be approved or exported without it. No meaning is carried by emoji alone. Every video gets captions (A4).

   **Collab invites** go only to Summit team members' accounts, never to a Realtor, brokerage or other business. The invite list offers only accounts on the account register or a current team member's checklist (A11, B7).
4. **Preview with the platform's screen on top:** Instagram's 3:4 grid crop, the Story and Reel bars, the YouTube timestamp and a 168 × 94 thumbnail view, the GBP crop. A toggle shows the safe-zone guides.
5. **Links are tagged automatically:** `utm_source=<channel>&utm_medium=<medium>&utm_campaign=<program>&utm_content=<post id>`, all lower case, hyphens between words. `utm_medium` is `social` (organic posts), `gbp-post` (GBP posts), `gbp-profile` (GBP's profile website link, `utm_source=gbp`), `paid-social` (Meta ads) or `cpc` (Google Ads). Only destinations on the approved list (a guide, the Home Plan, Compare Loan Estimates, the office line, a team page) are allowed; anything pointing to The Mortgage Expert or CFG is blocked. No post links to a new-site page until the site is live and that address opens. No marketing email until the person signs up for the newsletter or ticks an email box. No marketing texts at launch; the two text boxes don’t cover marketing.

### A2. Templates with a brand lock

- **Ten template families**, each approved once through the social and design processes: photo and headline (feed), text tip card, carousel (cover, inner, last), Story frame and Reel cover, GBP photo label, YouTube and Shorts thumbnails, LinkedIn link image, the profile kit (avatars and covers, made once), and the reworked loan officer layouts plus a personal LinkedIn banner.
- **Names and titles on any image or banner come from the person's admin-approved profile.** No template hard-codes "Loan Officer" or any title. "Mortgage Advisor" shows only for someone whose Summit-sponsored license is active; "Principal Lending Manager" and "Lending Manager" show as "Utah Principal Lending Manager" and "Utah Lending Manager" and never on material aimed at another state.
- **No template has a partner name, logo or photo slot.** No co-branded Realtor or brokerage material of any kind.
- Sizes, safe zones and export rules (sRGB, file naming, balanced headline line breaks) follow `visual.md` A3 and B10 in this review folder. Loan officers see personal templates only in the picker.
- **Locked in every template:** fonts (Oswald 500 headings, Source Sans 3 text), palette colors only, margins, the Summit logo file, size and position, the identification line and the official Equal Housing mark. Nobody can delete, move, shrink, recolor or cover them, and a render without them can't be exported.
- **Legibility checks on render:** contrast at least 4.5:1 under every line of text, nothing under 28 pixels at 1080 wide (30 for the identification line), headline lines within the template's limit, and **both fonts confirmed loaded**. If a font falls back, export is blocked.
- One shared brand token file (colors, font names, sizes) feeds both the site CSS and the canvas, so they can't drift apart again.
- Each template carries a version and approval date. A retired template leaves the picker but stays in the archive.

### A3. Checks before approval

The same server-side check as the loan officer tools, run on **everything a viewer can see**: caption, hashtags (expanded into words first, so `#5PercentDown` is caught), words on the image, carousel slides, thumbnail words, video title and description, the first comment, alt text, and the **video transcript**.

- **Must fix (blocks approval):** everything the LO check blocks today (down payment amount or percent, payment amount, number of payments or term, finance charge, rate without APR, "guaranteed", "lowest", "best rate", another company's name, missing NMLS), plus a phone number in a GBP post, "rates dropped" or rate-alert wording, a missing or altered identification line, over a platform's hard length limit, missing alt text, missing video captions, "I", "me" or "my" in a company variant outside a quote, a Realtor or brokerage name, logo or handle on the image or in a Collab, the AI question answered yes with a real person's face or voice in the content, and a title on the image that doesn't match the person's approved profile.
- **Check (warns):** everything the LO check warns about today, plus review or testimonial wording without a source, the hook running past the "more" cut-off, house-voice slips (em dashes, the banned word list, "dream home", fear or clickbait hooks, emoji bullets), hashtags not in CamelCase, not from the approved list or in the first line, meaning carried by emoji alone, an @mention or tag of any account outside Summit (goes to the approver; agents only in genuine team or event news), and in a personal variant an experience claim ("years", "loans closed", "families helped", rankings) not in that person's admin-confirmed facts, or a sentence from Alan's personal-voice caption.
- **Fact claims** (REPC deadlines and cancel rights, the 55% residential exemption and county forms, gift funds, VA certificate of eligibility, PMI and MIP removal) are marked as facts and need a source checked as current before the approver can pass them (legal F9). Hill AFB and VA posts never use a VA seal or base insignia or suggest Summit acts for the VA or the Air Force.
- **Uploaded images with text already in them** are flagged "has text, needs review" and can't be approved until the approver confirms the words.
- Every flag names the words that set it off and offers a plain fix. "Fine as written" when the phrase is exactly "get pre-approved" with no promise near it.
- Platform limits (lengths, cut-off points, sizes, video lengths) live in **one config table**, not in code, because they change several times a year.

### A4. Video

1. Upload the long video (16:9) and any short vertical answers.
2. **Transcribe** (switched off until a transcription option is chosen, section E). Then a person reviews names and numbers in the transcript before anything else; a garbled number can turn into a rate claim.
3. **Check the transcript and every on-screen word** (A3).
4. **Suggest 2 to 4 Short cuts** at sentence boundaries, each standing alone with a hook of at least 4 seconds. Alan picks. Reframe to 9:16 keeping the face in the safe zone.
5. **Captions:** burned in for Shorts and Reels, plus an `.srt` file for YouTube.
6. **Identification:** no end card on short video (Alan's short-form style). In the last 4.5 seconds the title bar shows the presenter's name and NMLS, then `Summit Home Loans LLC · NMLS #1790749`; captions hide while it shows. Long YouTube videos use the end screen with the same line burned into the lower part. Equal Housing Opportunity goes in every caption and description. Enough for UT, ID, TX and FL (legal, 2026-12-08), with the line at 30 px on a 1080-wide frame, contrast at least 4.5:1. California: if Summit's California license is DRE, add the identification line in the first 2 to 3 seconds too, sharing the title bar under the hook (10 CCR 2773(a)(5)); if CFL, no change. Waiting on Alan to confirm the license type; the template keeps an opening-line slot ready either way.
7. **YouTube fields:** title, description with the guide link first, chapters from the transcript (first at 0:00, at least 3, each 10 seconds or longer), tags. Any title with a number goes to legal.
8. **Thumbnail and cover** from real frames, 2 to 4 words, face visible, no numbers.
9. **Audio:** about −16 LUFS, peaks at or below −1.5 dBFS. Music only from a licensed library, licence ID logged.
10. **B-roll library:** each clip tagged (place, subject, season, orientation, people present, release ID, AI yes/no, source and licence, who checked it for personal data and when). No borrower documents, addresses, house numbers or plates readable; another brokerage's sign name kept unreadable. AI b-roll only for generic scenes, never people, homes or documents presented as real, never on GBP. **Never an AI voice, avatar or likeness of Alan, Dillan or anyone else, labeled or not. Never AI people shown as clients or staff, or AI documents with figures.** Filming near Hill AFB only from public property, never the gate, guard posts, flight line or aircraft.
11. **Weekly filming prompt:** the next 2 topics from the calendar, each with the wrong belief to open on, 3 talking points and the guide link.

### A5. Approval

- The approval screen shows every variant, every check result and the rights record together. **Approve** or **Send back with a note.**
- The record keeps the approver's name, time and a fingerprint of the exact files and text approved. Any edit after approval sends it back to the queue.
- **What needs individual approval:** every company post; every loan officer's own post; every new template and post program. Single loan officer versions made from an approved library post and approved template need only the built-in checks (per `docs/social/review-process.md`).
- When HighLevel is switched on, approval in the portal sets the HighLevel post from draft to scheduled. HighLevel's own `in_review` approver status can mirror it, but the portal's record is the one kept.

### A6. Scheduling through HighLevel Social Planner

- After approval, the post goes to HighLevel as **one request per platform**, each with its own caption and only that platform's account, at the scheduled time. HighLevel does the posting, so the portal (loopback only) doesn't need to be running at that moment.
- **Instagram Collab** setting per post: Summit originates and invites the presenter (Alan, or Dillan on his videos). Invites go only to Summit team members' accounts, never a Realtor, brokerage or other business. No Collabs from accounts still branded "The Mortgage Expert".
- **Media hosting:** HighLevel fetches media by public URL. Either upload into HighLevel's own media library (if its API allows; check first) or use a Summit-owned public host. Decision for Alan.
- Until publishing is switched on, the same screen gives an **export pack** per platform (files plus caption) for posting by hand, logged exactly the same way.
- **No boost button.** Paid posts are built in Ads Manager by the admin with the Housing category; the tool keeps an ad record (copy, image, audience settings, dates).

### A7. Calendar

- Week and month views across all five channels, with **cadence targets** from the channel strategy (Reels 2 a week, Facebook and Instagram 3, LinkedIn 1, GBP weekly, a long video every two weeks).
- Warns about **gaps**, not just crowded weeks; flags a week that's all one pillar or has no guide-linked post.
- Named recurring series (for example "Second opinion of the week", "Ask Alan").
- An Instagram grid preview of the next 9 to 12 posts.
- Retire dates show on the calendar. On the date, the company post is flagged for removal and every loan officer who downloaded it gets a notice (B4).

### A8. Archive (4 years, tamper-evident)

Extends today's hash-chained export archive to cover company posts and video:

- Every published or exported item: each platform's final caption, **every rendered size** (not only the ones downloaded), alt text, template and version, approver and approval time, scheduled and actual post time, account it went to, the links with tags, and a SHA-256 fingerprint of each file.
- **Video:** the final file for each platform, its fingerprint, the reviewed transcript, the captions file, the burned-in text, music licence ID, b-roll clip IDs and release IDs.
- **AI use:** whether the AI rewrite was used, **the model that actually answered**, the prompt version, and the before and after text.
- Retire notices sent, and to whom. Ad records. Approvals, including the monthly record of Dillan's review of delegate approvals.
- Kept at least **4 years** from the post date (legal F7: Texas 3 years in the original medium, Utah 4-year records), **video kept as video**, every rendered size kept; each entry shows its earliest delete date; nothing is deleted automatically.
- **When someone leaves Summit:** every library post, b-roll clip and template showing them is retired (B4 notices go out), their Collab invites and loan officer access are removed, and the archive keeps everything. Imported past posts showing people no longer at Summit aren't added to the library. **Storage:** video makes this large. It needs a planned location with a backup, still outside git (decision for Alan).

### A9. Analytics scorecard

- Every Monday, the five numbers from the channel strategy: leads from social by person and channel; sends and saves per 1,000 views; unanswered messages and comments over 4 business hours and reviews over 2 business days; GBP actions and new reviews; YouTube watch hours. Plus, for 90 days, Collab vs Summit-only reach and loan officer participation.
- Sources: HighLevel (contacts with link tags, conversations), HighLevel's account statistics, and read-only platform reads only to fill gaps (Instagram and Facebook insights, GBP performance, YouTube Analytics). Pulled once a day.
- No follower counts. Targets set after four weeks of baseline. Company totals plus a row per loan officer; each loan officer sees only their own row.

### A10. Messages and comments routed to HighLevel

- Company Facebook and Instagram messages already arrive in HighLevel Conversations. The assistant tags each conversation with the post it came from where it can tell.
- **A message is not consent to text or email marketing.** Contacts created from a message get the tag `source-dm`; no workflow that texts or emails marketing runs until the site's consent field is set (`docs/compliance/policy-notes.md` C4).
- GBP isn't a message channel; calls and website clicks are its lead path.
- A short **reply guide** with three or four approved answers ("what's your rate?", "can I get approved?", "DM me"), each moving the person to a call or the second-opinion page. Never quote rates or approval in comments.
- No automatic replies beyond "Thanks, [name] will reply today", and that waits for the chat/AI legal gate. If that line is ever AI-written, it goes through the chat/AI gate.
- The later "send to HighLevel" button for loan officers' personal messages asks, in legal's wording: "Can I add you to Summit Home Loans' contact list so our team can follow up on your question? We won't send marketing texts or emails unless you sign up for them." The yes is logged.
- A daily 15-minute list (later phase): unanswered comments and messages, new reviews to answer, and up to 5 local posts worth a comment that the person writes themselves.

### A11. Account register

Every company account (Instagram, Facebook Page, GBP, LinkedIn page, YouTube channel): its owning Summit business identity, its admins (at least two; Alan and Dillan), two-step sign-in on or off, whether its profile shows Summit Home Loans LLC, `NMLS #1790749` and Summit's website (Texas 7 TAC 56.203(e); plus the DRE license ID if California's license is DRE), and the date last checked. Also each loan officer's profile checklist status (B7).

---

## B. Loan officer side (`/lo/`)

### B1. Library of approved posts

- **One content list.** An approved company post becomes a library item automatically, with "available from" and "retire on" dates. Admins can still add library-only posts.
- Each library post holds a **company-voice** and a **personal-voice** base caption, so a loan officer never posts Alan's first-person experience as their own.

### B2. Personal version for each loan officer

- **Starting points:** "keep the caption", "company voice" or "my voice". Fact sentences are marked and can't change without admin review; voice sentences can be rewritten.
- **One required sentence of their own** at the top, a different layout choice, and a suggested posting day that isn't the company's, so the whole team doesn't post the same thing the same day.
- **A pack per channel:** 4:5, square and Story images; an Instagram caption ("Set a time with <first name>: link in bio", only where booking is allowed, no dead link); a Facebook caption with the link inline; a LinkedIn first-person text version. No GBP variant for loan officers.
- **Words on the image come from the library and can't be edited.** The loan officer's name, title and NMLS come from the admin-approved profile.
- **Video:** the default is to **share the company post** (Facebook share with a comment, Instagram Collab request or Story reshare, LinkedIn repost with a comment), not to re-upload the file. A re-branded copy of a company video (their identification in the title bar, their caption) is a later phase, and the loan officer can't cut new words or change the audio.
- **AI rewrite** stays off (section E). When on, it keeps every fact, adds no number, rate, payment, term, program, deadline, result or client story, leaves links and the identification line untouched, adds no first-person claims, and is diffed against the original: any new number or link blocks it.
- **Before download**, a reminder: post only to your own accounts, market only in Summit's name, move rate or payment questions to a call, no client details.

### B3. Tracked links per loan officer

Every link in their captions, bio suggestions and comments carries the company tags with the team page slug after the post id in `utm_content`, e.g. `p0142_dillan-lewis` (no client names or emails in the URL), so leads in HighLevel show who, which channel and which post, and route to that loan officer.

### B4. Retired-post notices

When a library post is retired, everyone who downloaded it sees a notice on their next sign-in (and by email if that's approved later) asking them to delete it from their accounts. The notice and any "done" click are recorded in the archive. A post is also retired when someone shown in it leaves Summit (A8).

### B5. Submit your own post for review

- A loan officer's original post (their photo, their words) goes to the approver with the same checks. On approval it's archived; on send-back the note shows on their screen.
- **The rule (for Alan to adopt):** mortgage posts on personal accounts come from the library or go through review first.
- **Monthly self-report:** a short form asking for anything posted outside the tool (reshares, comments about loans). Anything listed that wasn't reviewed is reviewed then and archived.

### B6. Export now, send later

- **At launch:** download the images and copy the caption; the person posts it. Logged in the archive as today, plus the platform and account they say they posted to.
- **Later, opt-in per loan officer:** send to their own connected Instagram creator account or LinkedIn profile through HighLevel, after Alan approves and only for approved items. Personal Facebook profiles can't be posted to by any tool, so they stay manual.

### B7. Profile checklist and nudges

- Checklist for each loan officer's own accounts: profile shows Summit Home Loans LLC, `NMLS #1790749` and Summit's website, plus their own name and NMLS ID (Texas 7 TAC 56.203(e)), and links to their Summit team page; LinkedIn job linked to the Summit page; Instagram creator account; Facebook professional mode if they'll post weekly. The admin sees who has finished it.
- A modest nudge toward 1 to 2 posts a week. No streaks or leaderboards.
- Each loan officer sees their own scorecard row.

---

## C. What exists today and what changes

### Already built (prototype, loopback only)

| Piece | Where | Keep |
|---|---|---|
| LO profile editing with admin approval | `portal/lib/lo-area.mjs`, `portal/public/lo.mjs`, `lo-admin.mjs` | As is |
| Content library (admin adds; import from Instagram, Facebook, YouTube, switched off) | `lo-area.mjs`, `portal/lib/social-import.mjs` | Becomes the single content list (B1) |
| Three LO layouts, square and vertical, drawn on a canvas | `portal/public/lo-canvas.mjs` | Reworked (blockers below) |
| Caption builder and compliance check (must fix / check) | `portal/public/lo-rules.mjs`, run in the browser and again on the server | Becomes per-platform and covers more fields |
| Hash-chained export archive with 2-year earliest delete date | `lo-area.mjs`, data in `portal/var/social/` | Extended to company posts, video, every size, AI model; earliest delete date moves to 4 years (blocker 14) |
| AI caption rewrite (Claude API, rate-limited, switched off) | `portal/lib/ai-caption.mjs` | Kept off; guardrails and logging added |
| HighLevel Social Planner request builder (never on) | `portal/lib/highlevel-social.mjs` | Fixed before it can be switched on |
| James Blood: contact line, no booking, "Contact through the Summit office" on images | `lo-rules.mjs`, `lo-canvas.mjs` | As is |

### Blockers found in the current code

| # | Where | Problem | Fix |
|---|---|---|---|
| 1 | `lo-canvas.mjs` line 13, `portal.css` lines 1 to 2 | Draws in **Manrope 800 and Inter**, the old fonts; `portal.css` loads only those two. `loadFonts()` swallows errors, so a failed load quietly draws in `system-ui` and the off-brand image goes into the archive. `dist/fonts/` has `oswald.woff2` but no Source Sans 3 file yet | Add `@font-face` for Oswald 500 and Source Sans 3 (400, 600) to `portal.css` after the site's font pass supplies the files; set `HEAD` and `BODY` to them; check `document.fonts.check()` for each and block download if any is missing |
| 2 | `lo-canvas.mjs` lines 55, 81, 96 | Weight **800** hard-coded; Oswald ships at 500 only | Use 500 for every heading call; reposition lines from measured text bounds (Oswald is taller and narrower) |
| 3 | `lo-canvas.mjs` line 113 | Vertical layout puts the 420-pixel info block at the very bottom (footer at `H-78`): inside the **Story reply bar and Reels screen area**, so the NMLS line and Equal Housing mark get covered | Call it "Story", keep the info block between y 1100 and 1580, nothing but photo or plain ground below; no Reel cover for loan officers |
| 4 | `lo-canvas.mjs` lines 6, 105 to 106 | No 4:5 size; footer is one row with a 24-pixel company line (about 9 pixels on a phone) and the Equal Housing mark can overlap the text in the frame layout | Add `portrait: 1080 × 1350`; two-row footer with a 30-pixel line; official HUD Equal Housing artwork in place of the drawn mark |
| 5 | `lo-canvas.mjs` line 12 | Lime and off-palette colors used as decoration; the frame layout's 28px azure stroke and heavy shadow make it look like a sticker (visual C10) | Site palette only (ink, charcoal, paper, stone, muted, metal, blue, white); frame layout with no stroke or a 12px paper border, shadow `rgba(24,49,70,.18)`, blur 18 |
| 6 | `lo-rules.mjs` lines 52, 58 to 60 | **One caption for every platform.** It adds "Call <phone>", which a **GBP post must not contain**, and a booking URL, which **can't be tapped in an Instagram caption** | Per-platform caption variants (B2, A1): GBP drops phone and booking lines and uses the button; Instagram says "link in bio"; the identification line becomes its own locked field |
| 7 | `lo-rules.mjs` line 111 | Only length rule is Instagram's 2,200 characters | Per-platform limits from the config table, with a "shows before more" marker |
| 8 | `highlevel-social.mjs` line 16 | Sends `Version: 2021-07-28`; the growth review read the current create-post docs as requiring `Version: v3` and scope `socialplanner/post.write` | Update version and scope, then check against a HighLevel test location before anything is switched on |
| 9 | `highlevel-social.mjs` lines 33 to 37 | One caption and the same media to every account; media type hard-coded `image/png`; `userId` optional (needed for non-draft posts on connected accounts); no Instagram or YouTube detail objects (YouTube needs a type and title) | One request per platform; MIME type from the file; required `userId`; platform detail objects; media hosting decided (A6) |
| 10 | `ai-caption.mjs` lines 27 to 32, `lo-area.mjs` lines 182, 207 | Server-side fallback is on, so another model can answer. The answering model goes to the audit log and back to the browser, but the **archive entry stores only "AI used: yes/no"**, not the model | Store the answering model, prompt version and before and after text in the archive entry; if the model isn't the expected one, show a notice and re-run the checks |
| 11 | `lo-area.mjs` lines 196 to 211 | Export archive accepts only two PNG images and no video; checks only the caption | Accept every size, JPEG, video and transcript; run the check on on-image text and transcript too |
| 12 | `lo-area.mjs` library | Library posts have no retire date and are separate from any company post list | Add available-from and retire-on dates; feed it from approved company posts |
| 13 | Nowhere yet | No link tags (`utm_*`) on any link the tools produce | Add to the caption builder before any loan officer link goes out (B3) |
| 14 | `lo-area.mjs` archive | Earliest delete date is 2 years | 4 years from the post date (legal F7) |
| 15 | Nowhere yet | Nothing stops a person approving their own post | Block approval when the approver is the uploader, presenter or post owner; monthly delegate-approval list for Dillan |

---

## D. Build plan

Rough effort for one developer at the same prototype quality, not counting review gates or Alan's time.

| Phase | What | Effort | Needs first |
|---|---|---|---|
| **0. Decide and check** (no code) | Alan's open decisions; account register filled in by hand; rename the "Mortgage Expert" accounts; HighLevel create-post check against a test location; California license type; Dillan names his delegate in writing; stage 2 to 4 of the social review | Alan's time, 1 to 2 weeks elapsed | — |
| **1. Fix the loan officer tools** | Blockers 1 to 7, 10 to 15: fonts, palette, frame layout, 4:5, Story safe zone, footer, official Equal Housing mark, focal point; per-platform captions; locked identification field; hashtag expansion; limits table; link tags; AI model in the archive; 4-year archive; no self-approval; alt text; JPEG export; retire dates and notices (including leavers); submit-your-own-post; monthly self-report; reply guide; reminders | 6 to 9 days | Source Sans 3 font file from the site font pass; official HUD artwork; design approval of the reworked layouts; Alan's and Dillan's profile titles updated to "Partner · Mortgage Advisor" and "President · Mortgage Advisor", Utah titles labeled as Utah, and the team page grouped as Partners, Processing team and loan originators (site change, through the content process) |
| **2. Admin publishing core** (no live connection) | Upload with rights and focal point; template system with brand lock and legibility checks (10 families); variants and previews; checks on every visible field; approval queue; calendar with cadence and retire dates; one content list; account register; archive extended; export packs for posting by hand | 3 to 4 weeks | Template designs approved through the design and social processes |
| **3. Video** | Upload; transcription with human review; transcript and on-screen checks; Short cut suggestions and 9:16 reframe; burned-in and `.srt` captions; title-bar identification; YouTube fields; thumbnails; loudness; AI declaration; b-roll library; video archive and storage | 3 to 4 weeks | Transcription option chosen; storage location for 4 years of video chosen; Summit's California license type confirmed (decides the opening identification line) |
| **4. Publishing through HighLevel** | Blockers 8 and 9; media hosting; scheduling per platform; status sync back into the archive; Collab settings; message tags and the `source-dm` rule | 1 to 1.5 weeks | Alan switches it on; docs check passed; accounts connected by Alan |
| **5. Scorecard** | Daily read-only pulls, link-tag reporting from HighLevel, the Monday scorecard, per-LO rows | 1 to 1.5 weeks | Alan approves analytics reads and the tags |
| **6. Later** | Send to loan officers' own connected accounts (opt-in); re-branded company video for loan officers; daily engagement list; posting times from Summit's own data; hook library and next-step list; AI rewrite (if approved) | 2 to 3 weeks | 8 weeks of Phase 4 and 5 data; legal on each item |

Phases 1 and 2 can run while Phase 0 decisions are pending, because nothing in them connects to anything.

---

## E. Switched off until Alan approves

Each switch is separate, off by default, and its keys live only in the environment of the shell that starts the portal. The "What's switched off" panel lists each one and exactly what it needs.

| Switch | What it would do | Stays off until |
|---|---|---|
| **Connecting company accounts** | Link Summit's Instagram, Facebook Page, GBP, LinkedIn page and YouTube channel to HighLevel Social Planner | Alan approves; account register shows Summit owns each account with two admins and two-step sign-in |
| **Publishing to company accounts** | Approved posts scheduled and posted by HighLevel | Alan approves; create-post request checked against a test location; media hosting decided |
| **Sending to a loan officer's own accounts** | HighLevel posting to that person's connected accounts | Alan approves, per loan officer; Phase 6 |
| **AI caption rewrite** | Server-side Claude API rewrite | Alan approves; vendor review done; model logging in the archive (blocker 10) |
| **Video transcription** | Speech-to-text for captions and checks | Alan picks an option (on this computer, or a vendor after review) |
| **Importing from Alan's accounts** | Pull past posts into the library (never posts showing people no longer at Summit) | Alan approves; `LO_SOCIAL_IMPORT=on` and tokens |
| **Analytics reads** | Daily pulls from HighLevel and the platforms | Alan approves; tags confirmed as Summit-owned destinations |
| **Messages to HighLevel tagging** | Post tags on conversations; `source-dm` rule | Alan approves (legal PASS on the consent rule, F16) |
| **Paid ad records** | Record of each ad | Ads start (growth plan trigger) |

Nothing in this tool ever: posts without approval, boosts, follows or unfollows, auto-comments, buys followers, or treats a message as consent.

---

## F. Legal (`summit-legal-checker`, 2026-12-08)

Result: 13 PASS, 6 FIX, 0 COUNSEL (`docs/social/reviews/2026-12-08-channels-and-assistant/legal.md`). Each FIX is now in the design; the California item waits only on the license type.

| # | Item | Verdict | Where it's answered |
|---|---|---|---|
| F1 | Loan officers' personal accounts as Summit advertising; supervision | PASS | "Library or review first", monthly self-report and the archive meet Utah's review rule (B5) |
| F2 | Who approves | FIX, done | Dillan, or a written delegate with Dillan's monthly review of delegate approvals; no one approves their own post ("Who does what", blocker 15). Whether Alan may be the delegate for Dillan's own posts was asked by QC; legal allows a written delegate and keeps Dillan responsible |
| F3 | Where identification must appear | FIX, done | Captions and descriptions carry the full line; thumbnails, covers, GBP photos and link images need not. Profiles show company name, `NMLS #1790749`, website, and the person's name and NMLS (A11, B7). DRE license ID added if California's license is DRE |
| F4 | Video identification | FIX (California only), waiting on license type | A4 step 6 |
| F5 | Personal layout | PASS | Locked Summit footer (A2) |
| F6 | Equal Housing | PASS | Text in every caption and description; logo where it fits |
| F7 | Retention | FIX, done | 4 years, every size, video as video (A8, blocker 14) |
| F8 | Numbers on images, thumbnails, speech | PASS | Same must-fix list on transcripts, company posts and ads (A3); other numbers still routed to review |
| F9 | Example claims in `content.md` | FIX, done in the design | Fact claims need a current source before approval; no VA seal or base insignia (A3). Each claim is still checked before its post is used |
| F10 | "Free" | PASS | Only if the second-opinion review truly costs nothing and has no condition |
| F11 | Hook library and next-step list | PASS | Each template approved once; the check runs on every filled hook |
| F12 | Re-branded company videos | PASS | Template-level approval when only the identification and an approved caption change; a new caption goes to review |
| F13 | Realtors | PASS | Co-branded material is out (Alan, 2026-12-08): no partner slot, Collabs only with Summit team accounts, tags of agents only in genuine team or event news and flagged for the approver (A1, A2, A3, A6). Sign b-roll keeps the brokerage name unreadable (A4.10) |
| F14 | People and testimonials | PASS | Written release with uses, end date and withdrawal; same message to everyone asked, no reward, nobody chosen by how happy they seem |
| F15 | Comments and replies | PASS | Reply guide approved once by the approver (A10) |
| F16 | Messages | PASS | `source-dm` rule; "send to HighLevel" wording in A10 |
| F17 | Paid posts | PASS | Ad record kept 4 years |
| F18 | AI rewrite and AI b-roll labels | PASS | Same checks and approval; model and prompt version logged (A8). AI likeness of real people banned (A4.10) |
| F19 | Filming near Hill AFB | PASS | Public property only (A4.10) |

Still for legal later: anything that changes these items, and each new post program or template through the normal review.

---

## How the five reviews were merged

Where specialists disagreed, this is what the design does and why.

| Conflict | Reviews | Resolved as | Why |
|---|---|---|---|
| How much original effort the company Instagram, Facebook and LinkedIn pages get | Strategist: 3 posts a week each, made for them. Growth: reposts and Collabs only | Same material made once: the 2 weekly Reels (as Collabs) and 1 carousel go to Instagram and Facebook; LinkedIn page reposts Alan. No extra writing for those three | Meets the growth plan's 3-a-week cadence without spending effort on 1 to 2% reach |
| Who originates an Instagram Collab | Strategist: the account with more followers (probably Alan). Video and growth: Summit's account | Summit originates and invites the presenter | Summit keeps the post and the archive if someone leaves; both grids show it either way; the "larger account" advice comes from secondary reports. The 90-day Collab reach number tests it |
| LinkedIn | Strategist: company page posts its own Realtor cut weekly. Video: personal profiles first, page reposts. Growth: page reposts | People first; the page reposts Alan's weekly post plus team news | Realtors follow people; personal posts reach more |
| End card on video | Brief and visual: end card with the full ID block. Video: Alan's short-form rule says no end card | Title-bar identification in the last 4.5 seconds for short video; YouTube end screen with the line burned in for long video; Equal Housing in captions | Keeps Alan's style rule and still identifies Summit and the presenter. Legal passed it for UT, ID, TX and FL; California waits on the license type (A4 step 6). Director confirms |
| Shorts per week | Strategist and video: two Shorts per long video (about 1 a week). Growth plan calendar: 2 a week | 2 a week: one cut from the long video, plus a standalone answer from the weekly filming session | Matches the published growth plan cadence and the video producer's weekly routine |
| YouTube thumbnail size | Video: 1280 × 720. Visual: 3840 × 2160 | Design at 1920 × 1080, export 3840 × 2160 | Google's current help page, cited by the visual reviewer |
| Thumbnail words | Visual: 2 to 5. Video: up to 4 | 2 to 4 | The tighter rule; reads at 168 × 94 |
| Loan officers and company video | Strategist: share the company post, don't re-upload (Meta cuts duplicates). Video: re-branded download (R11) | Share by default; re-branded download is a later phase with its own caption and day | Avoids duplicate-copy reach cuts at launch; legal F12: template approval is enough when only the identification and an approved caption change |
| Loan officers' own posts | Strategist: review before posting. Growth: monthly self-report | Both: review first is the rule, the self-report catches anything posted outside the tool | Utah wants advertising reviewed; the self-report closes the gap |
| Loan officer cadence | Strategist: 1 to 2 a week. Growth: 1 to 3 | 1 to 2, never more than Summit | Quality over volume; less duplicate content |
| Automatic posting for loan officers | Strategist: none at launch. Brief and growth: send later | Export at launch; opt-in sending to Instagram creator accounts and LinkedIn profiles in Phase 6 | Keeps the person in the post; Facebook profiles can't be posted to by any tool |
| Reply time | Strategist: same business day. Growth: flag at 4 business hours | Target same business day; the scorecard flags anything over 4 business hours | The flag gives time to still meet the target |
| Boosting | Strategist noted profiles in professional mode can boost. Growth: no boost button | No boosting from anywhere; ads only from the Page in Ads Manager with the Housing category, after the growth plan trigger | Housing special ad category rules; one place to keep ad records |
| "I", "me" or "my" in a company variant | Content B5: block. First draft: warning only | Must fix outside a quote (A3) | Content's rule kept; a quote from a named person stays allowed |
| Experience claims in a personal variant | Content B5: flag unconfirmed claims and Alan's lines in another person's post. First draft: missing | Check (warns), and the approver confirms (A3) | Matches QC's fix; a hard block would stop true claims not yet entered in the person's facts |

---

## G. Not verified

- **HighLevel:** the create-post version (`v3`), scope, required fields and whether its media library can take uploads by API were read by the growth reviewer, not checked here; nothing has been sent to HighLevel. Also unchecked: whether it posts to personal LinkedIn profiles, which Instagram numbers it reports, whether stats export, and whether Summit's plan includes Social Planner.
- **Platform limits and sizes:** caption lengths and cut-offs, Story and Reel safe zones, GBP 1200 × 900 and the phone-number rejection, Instagram's 3:4 grid crop, hashtag caps, Collab invite limits, Facebook Page Reel 90-second API cap, YouTube thumbnail and chapter rules. Most come from the reviewers' sources on 2026-12-08, some third-party; check each before filling the config table.
- **Code findings** (section C) were read from the code, not run. The footer overlap and Oswald line positions need a render after the font change.
- **Source Sans 3 font file:** not in `dist/fonts/` today; depends on the site's font pass.
- **Official HUD Equal Housing artwork:** not sourced.
- **AI fallback:** that the answering model can differ from `claude-sonnet-5-5` comes from the code's own comment and the API header; not tested against the live API.
- **Transcription accuracy** on names and numbers: no option tested.
- **Meta and Google** behavior (no API posting to personal Facebook profiles, Business Messages ended, housing ad rules): from the reviewers, partly from memory.
- **Storage size** for 4 years of video: not estimated.
- **Licenses:** that Dillan is the principal lending manager on record, that Alan's Utah lending manager license is current, and that everyone titled "Mortgage Advisor" has an active Summit-sponsored license: from Alan; check NMLS Consumer Access and Utah DRE.
- **Summit's California license type** (DRE or CFL) and Texas license type: check the NMLS record for 1790749. A4 step 6 and A11 depend on it.
- **Current Utah R162-2c-301a** (legal found a 2026 adoption notice it didn't open): read it on rules.utah.gov.
- **Effort figures** are rough judgment, not estimates from a breakdown.
- **Who holds each company login today**, and every `[confirm: ...]` fact in the content examples: Alan and Dillan to confirm.
