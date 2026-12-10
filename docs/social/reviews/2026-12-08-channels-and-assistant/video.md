# Stage 1: video producer (`summit-social-video`)

Review: channels and the social media assistant, 2026-12-08. Two questions: where Summit's video should live, and what the assistant must do for video in the admin tool and the LO tools.

## Answer in brief

- **Use both, with the company account as the home.** Every video is filed once, on Summit-owned accounts: the YouTube channel, the Facebook Page, the Instagram business account and the Google Business Profile. Alan's and Dillan's faces carry it on camera. Their personal accounts are added as co-authors (YouTube Collaborations, Instagram Collabs) or reshare it. They don't hold the only copy.
- **LinkedIn is the exception.** Video goes out from Alan's and Dillan's personal profiles first, and the company Page reshares it. This is a judgment call (see A).
- **The assistant's top video jobs:** the identification line on every video, per-platform limits, captions, and cutting one long video into Shorts. B-roll, thumbnails and YouTube metadata come after those (ranked list in B).

---

## A. Where video should live, per channel

Facts below come from platform help pages checked on 2026-12-08 (sources at the end). Lines marked **Judgment** are my recommendation, not a platform rule.

| Channel | Home | Personal accounts | Why |
|---|---|---|---|
| **YouTube** | **Summit channel**, owned by Summit's Google account, using channel permissions. Alan is owner; Dillan and any editor are managers, never owners. | Alan's existing channel is branded "The Mortgage Expert" and still gets renamed (`docs/alan-decisions.md` #11). Either rename it to Alan under Summit, or leave it dormant. Don't run two active Summit-topic channels. When a video stars Dillan, invite his channel as a collaborator (YouTube Collaborations: up to 5 creators, long-form and Shorts, shown to both audiences). | Fact: channel permissions let several people manage a channel without sharing a Google login. Fact: collaborations show the video to both channels' audiences. **Judgment:** the homepage videos, the `/learn/` pages, VideoObject schema and the L10 decision all need one URL Summit controls. If a loan officer leaves, the video library stays. |
| **Instagram Reels** | **Summit business account** | Post each Reel as a **Collab** with the presenter's account (Alan or Dillan). It then shows on both grids and the engagement is shared. LOs can also post their own Reels from the LO tool (B2). | Fact: a Collab post appears on every collaborator's grid. The invite must be accepted, and either side can remove it. **Judgment:** in a small market, Reels led by a person reach more people than brand Reels. A Collab gets both without uploading twice. |
| **Facebook** | **Summit Page** | Share the Page video from personal profiles, with a one-line personal note. | Fact: Meta has made new Facebook videos Reels, and the app sets no fixed length. Fact: Page Reels published by API must be **3 to 90 seconds**, 9:16, at least 540×960. **Judgment:** a Page can hold the identification, the archive and admin roles; a personal profile can't. |
| **LinkedIn** | **Personal profiles first** (Alan for Realtor and industry topics, Dillan for his own). The Summit Page reposts. | The personal profile is the primary one here. | Fact: Page video allows up to 10 minutes (Pages help page), 75 KB to 5 GB, ratios from 1:2.4 to 2.4:1. **Judgment:** the LinkedIn audience is Realtors and referral partners, who follow people, not mortgage company Pages. The LinkedIn API can't post to a personal profile without that person's own login. Plan these as "download and post yourself" from the LO tool, logged in the archive. |
| **Google Business Profile** | **Summit Kaysville profile only.** There's no personal option. | None. | Fact: GBP video up to 30 seconds, 75 MB, 720p or higher (Google help). **Judgment:** use 15–30 second cuts with real office or team footage, never AI footage. GBP is where returning searchers check whether Summit is real. |
| **TikTok** | Not part of this question. The old "The Mortgage Expert" TikTok stays off the site. | — | Out of scope; the strategist decides. |

**Rule that holds on every channel (Utah):** originators advertise only in the sponsoring company's name, and the principal lending manager reviews advertising (R162-2c-301a, in `docs/compliance/policy-notes.md`). Videos on personal accounts are therefore still Summit advertising. They carry Summit's name and the identification line and go through the same archive. That's why the home should be the company account, with personal accounts linked to it, and not the other way round.

**What is judgment:** the personal-first LinkedIn choice, preferring Collab over separate uploads, and dormant-vs-renamed for the old channel. The platform limits and features are facts as of today and can change; the assistant should read them from a config table, not hard-code them (requirement R4).

---

## B. What the assistant must do for video

### Ranked requirements

Severity is what happens if the item is missing at launch.

| # | Requirement | Where | Severity | Why |
|---|---|---|---|---|
| R1 | **Identification on every video.** Burned in: the Summit name and NMLS #1790749, plus the presenter's name and NMLS. Equal Housing Opportunity goes in the caption or description, which the existing caption check already enforces. Rules: see "End card conflict" below. | Admin + LO | blocker | Idaho needs the NMLS ID on every ad (26-31-320), and Utah needs the company's name. A Reel watched with the caption closed shows only the video. |
| R2 | **Same compliance check as image posts**, run on the transcript and on every on-screen word: rates, payments, terms, "guaranteed", "lowest", other company names. A "Must fix" blocks export. | Admin + LO | blocker | Spoken words are advertising too. Today's checker only reads captions. |
| R3 | **Archive every exported video file**: SHA-256, the transcript, the burned-in text, captions, who, when, which platform. Kept 2 years under the same hash chain. | Admin + LO | blocker | Florida 494.00165 (keep ad samples 2 years) and Utah's reviewer rule. Video files are large, so plan for storage. |
| R4 | **Per-platform limits from a config table**: length, aspect, size, frame rate. Refuse or trim when a cut breaks a limit (table below). | Admin + LO | major | Uploads fail or get cropped otherwise. The limits change several times a year. |
| R5 | **Auto-captions**, burned in and also a separate `.srt` for YouTube, with a required human review step for numbers and names. | Admin + LO | major | Most viewers watch muted. The policy notes list video captions as a launch fact (item 39). Recognizers garble numbers, and a garbled number can become a rate claim. |
| R6 | **One long video in, several Shorts out**: suggest 2–4 cuts at sentence boundaries (each hook ≥ 4 s, each cut stands alone). Alan picks; nothing auto-publishes. 9:16 reframe that keeps the face in the safe zone. | Admin | major | This is the growth plan's cadence: one long video every two weeks, two Shorts from each. |
| R7 | **Approval before any company-account publish**: the principal lending manager (or delegate) approves the exact file and text. Publishing to company accounts is a separate switch, off by default, same as the HighLevel item. | Admin | major | Utah reviewer rule and the review process. No live posting without Alan's approval (`AGENTS.md`). |
| R8 | **YouTube metadata draft**: title (≤ 70 characters shown, question first), description that opens with the matching Summit guide URL, the identification line, and chapters (first at 00:00, at least 3, each ≥ 10 s, from the transcript), plus tags. Flags any title with a number for the legal checker. | Admin | major | Chapters only show when the platform rules are met. The description link is what ties the video to the site (video SEO plan). |
| R9 | **AI-use declaration on upload**: "Does this video contain AI-generated or AI-altered realistic footage or voice?" Yes sets YouTube's altered-content setting and Meta's AI label, and blocks GBP. | Admin + LO | major | YouTube and Meta both require disclosure for realistic AI content and penalize missing labels. |
| R10 | **B-roll library**: tagged, consent-recorded, personal-data-checked clips (rules below). The editor suggests b-roll by transcript keyword. | Admin (manage), LO (use) | major | Cutaways hide jump cuts and keep viewers watching. The library is also where the personal-data risk sits. |
| R11 | **LO video re-brand**: the LO picks an approved company video or Short. The tool swaps in their identification and caption, and they download and post it themselves. LOs cannot cut new words, change the audio, or upload their own talking-head video without admin approval. | LO | major | Same model as image posts. An unreviewed LO talking-head video is unreviewed advertising. |
| R12 | **Thumbnail maker**: real frames from the video (alan-decisions #110), short text of at most 4 words, face visible. 1280×720 for YouTube, plus a 1080×1920 cover frame for Reels. No rate or payment text, ever. | Admin | minor | Click-through matters, but the default thumbnail works at launch. |
| R13 | **Audio clean-up and loudness**: about −16 LUFS, peaks ≤ −1.5 dBFS (short-form style pipeline). Music only from a licence-cleared library, with the licence ID logged in the archive. | Admin | minor | Bad audio loses viewers faster than bad picture. An unlicensed track gets the video muted or claimed. |
| R14 | **Weekly filming prompt**: a list of the next 2 topics, each with 3 talking points and the wrong belief to open with. One-hour session plan below. | Admin | polish | Keeps the cadence without Alan writing scripts. |

### Platform limits table (starting config, R4)

| Output | Aspect, size | Length the tool allows | Source / note |
|---|---|---|---|
| YouTube Short | 9:16, 1080×1920 | ≤ 3:00 (tool default: 60 s) | YouTube help: square or vertical up to 3 min counts as a Short |
| YouTube long | 16:9, 1920×1080 or 3840×2160 | 4–8 min plan | Growth plan section 3 |
| Instagram Reel | 9:16, 1080×1920, 23–60 fps, ≤ 300 MB by API | ≤ 3:00 (API allows 15 min) | Meta Content Publishing docs. Reels over 3 min aren't recommended to non-followers (third-party reports; verify) |
| Facebook Page Reel (API) | 9:16, ≥ 540×960 | 3–90 s | Meta Reels Publishing API |
| LinkedIn (Page or profile) | 1:1 or 4:5 (also 9:16) | ≤ 10 min (tool default ≤ 90 s) | LinkedIn Pages video help |
| GBP | 16:9 or 9:16, ≥ 720p, ≤ 75 MB | ≤ 30 s | Google Business Profile help |

### End card conflict (needs a director call)

The brief asks for an end card. Alan's short-form style rules say **"No header/footer/end card"**, and hooks and graphics go only in the title bar. Proposed fix that meets both:

- **Shorts, Reels, Facebook, LinkedIn, GBP:** no end card. In the last 4.5 s, the title bar shows the identification graphic: presenter name and NMLS on line one, "Summit Home Loans LLC · NMLS #1790749" on line two. Captions are off while it shows (the no-overlap rule). The full line, with Equal Housing Opportunity, goes in the post caption.
- **YouTube long-form:** use YouTube's end screen (subscribe button plus the next video), and burn the same identification line into the lower part of those last 5–20 s.
- **James Blood** (assistant): "Contact through the Summit office" in place of an NMLS number, the same rule as the image layouts.

### B-roll library rules (R10)

Every clip carries these tags: `place` (office, Kaysville, Wasatch Front, home exterior), `subject` (hands, documents, people, landscape), `season`, `orientation` (9:16 / 16:9), `people_present` (none / staff / client), `consent_id` (required when people are present), `ai` (yes/no), `source` (filmed by Summit / licensed stock with licence ID / AI with tool name), `review` (who checked for personal data, date).

1. **No personal data visible**, checked frame by frame before the clip enters the library: no borrower names, addresses, loan numbers, SSNs or account numbers on paper or screens, no readable house numbers, and no licence plates. Use blank or Summit-sample documents only (labeled "sample"). Screens show the Summit site or a blank form.
2. **People:** staff need a signed video release. Clients appear only with a written release naming the uses (social, website, ads) and an end date. Store the `consent_id`, not the form, in the tool. Clients' homes, faces or kids never go in without that release. **Don't present a closing as a specific client's story** unless that client approved the words.
3. **Homes:** film only Summit's office, public streets and scenery, or a home whose owner gave written permission. Never caption a home as "our client's home" or as sold or financed by Summit unless that's true and approved.
4. **Stock:** only from a licence Summit holds, with the licence ID logged. No stock that looks like a real Summit client or closing.
5. **Retire** a clip when its release ends or the person asks. The tool hides it from new edits, and past exports stay in the archive.

### AI b-roll rules

1. **Allowed:** illustrative, clearly non-specific footage: weather over generic mountains, an abstract calendar, hands on a keyboard, a generic kitchen. Labeled `ai=yes` in the library.
2. **Not allowed:** AI people presented as clients or staff; AI homes presented as real listings, Summit-financed homes or Kaysville addresses; AI documents with figures on them; AI voices or avatars of Alan, Dillan or anyone else; AI footage on GBP (real-business profile); AI imagery that looks like a real Utah landmark in a false state (floods, fires, crowds).
3. **Label when realistic:** any photorealistic AI footage turns on YouTube's altered-content disclosure and Meta's AI label (R9). When unsure, label it.
4. **Never over the talking point that carries a number or a promise.** Cut b-roll only against setup lines, never against the identification graphic.
5. **Real first:** use AI b-roll only when no filmed clip fits. The design brief wants real northern Utah settings and people doing something in at least 60% of imagery; the same goal applies to video.

### One-afternoon phone shot list (about 3 hours, 40+ clips)

Shoot each clip 8–12 s, steady (phone on a small gimbal or braced), in **both 9:16 and 16:9** where it matters. Use 4K at 30 fps, exposure locked, no zoom. Before you start: clear desks of real files, turn monitors to the Summit site, and get staff releases signed.

**Office (60 min)**
1. Front door opening from outside, then a walk-in from inside (2 angles)
2. Summit sign or logo on the wall, a slow push-in
3. Brick accent wall, slow pan with oak and concrete in frame
4. Hands typing on a keyboard, screen showing the Summit home page (close-up, then side angle)
5. Hand moving a mouse; screen scrolling the Home Plan page
6. A blank Loan Estimate labeled "sample" on the desk, a pen tapping a line (no figures readable)
7. Two staff at a desk pointing at a monitor (backs or profiles, releases signed)
8. Phone on the desk lighting up, hand picks it up (screen not readable)
9. Coffee being set down beside a notepad
10. Alan walking into frame and sitting down at his desk (a reusable intro)
11. Dillan the same
12. Close-up of a calculator or the Summit quote page on a laptop (sample label visible)
13. Window light across the desk, a slow time pass (2 min clip, used sped up)
14. Handshake across the desk (staff to staff, faces out of frame)

**Kaysville (45 min)**
15. Main Street, wide, slow pan
16. Kaysville City Hall exterior or a public landmark, wide
17. A street with homes and the mountains behind; no house numbers or plates readable
18. A neighborhood sidewalk with a stroller or walker passing (no faces close, or released people)
19. Park trees and the Wasatch ridge, 2 seasons later if you can
20. A "For Sale" sign with the broker name out of focus or out of frame (avoid naming a brokerage)
21. Driving POV along a residential street, phone mounted, 30 s

**Wasatch Front (45 min)**
22. The Wasatch ridge from a high point, wide, at golden hour
23. I-15 traffic from an overpass, wide (plates unreadable at distance)
24. Farmington or Layton new-build streets, wide
25. The Great Salt Lake or Antelope Island horizon, if time allows
26. The Hill AFB gate area from a public road, wide, for the VA videos. Check that filming there is allowed, and stay off base property.
27. A sky time-lapse (2–3 min, for the long-video intro)

**Hands and objects (30 min, back at the office)**
28. Keys being dropped into a palm (close-up)
29. Moving boxes being taped
30. A front-door key in a lock (Summit office door, not a client's)
31. A calendar page flipping, or a pen circling a date
32. A pen signing on a blank signature line (sample document)
33. A folder closing on the desk
34. A phone showing a text that reads "Call us for a secure application link" (sample, Summit-owned number)

**Closings, only with a client release, and if one is on the calendar**
35. Wide of the signing table (no documents readable)
36. Keys handed over, with hands and smiles; faces only with the release
37. Clients at their front door; only with a release that covers their home

Afterwards: tag every clip in the library, check each for personal data (R10), and delete any clip with something readable.

### Weekly filming routine for Alan (under 1 hour)

- **10 min:** the assistant shows the next 2 topics from the calendar, each with the wrong belief, 3 talking points and the guide URL. Alan reads them once.
- **30 min:** record one long answer (4–8 min, 16:9, eyes near the top third) and two to three standalone 30–60 s answers (9:16). Use the same spot every week, window light, lav mic.
- **10 min:** upload to the admin tool, then pick the Short cuts and b-roll it suggests.
- **10 min (later, from the review queue):** approve the captions, the identification graphic and the text.

---

## Items for `summit-legal-checker`

1. Is burned-in identification (company and LO name plus NMLS) in the last 4.5 s, with Equal Housing in the caption or description, enough for video ads in UT, ID, CA, TX and FL? Or does it need to show for the whole video, or include the EHO logo?
2. Are personal-account Collabs and reshares advertising under R162-2c-301a that the principal lending manager must review, and archived 2 years (Florida)?
3. The client video release wording: uses, end date, and withdrawal.
4. Spoken rates, payments or "approval" wording in the transcript: same trigger-term rules as captions.
5. Whether an LO re-branding a company video (R11) needs per-LO approval or only the template approval.
6. The "For Sale" sign b-roll (shot 20): showing another brokerage's sign could imply a referral relationship. Keep it unidentifiable, or drop it.
7. Filming near Hill AFB (shot 26).

## Findings

| Severity | What | Fix |
|---|---|---|
| blocker | The LO tool's checker reads captions only. Spoken words and burned-in text in video aren't checked. | Add R2: transcribe, then run the same check on the transcript and the overlay text before export. |
| blocker | The archive stores image fingerprints, not video files or transcripts. | Add R3: store each video export with its hash and transcript in the hash chain. Plan the storage. |
| major | The requested end card contradicts the short-form style rule. | Use the title-bar identification graphic in the last 4.5 s (above). Director confirms. |
| major | Alan's personal YouTube, Instagram and Facebook are still branded "The Mortgage Expert". Collabs from them would put CFG-era branding next to Summit. | Rename them first (alan-decisions #11). No Collabs from these accounts until they're renamed. |
| major | Facebook's API caps Page Reels at 90 s while the app allows longer. | Config table R4. Longer Facebook videos are uploaded by hand. |
| minor | The homepage videos may still sit on the old channel (L10). | Re-upload them to the Summit channel and update the embeds before launch. |

## Not verified

- Instagram Reels length in the app (sources say 3 to 20 min) and the "not recommended over 3 min" rule: check Instagram's help center.
- LinkedIn Page vs personal reach for video: a judgment call, not measured. Check after 8 weeks of posting both ways.
- Instagram Collab invite limit (3 or 5) and whether an invite can be added after posting: check Instagram's help center.
- Whether YouTube Collaborations are open to small channels in the US today: check in YouTube Studio when uploading.
- Whether Meta's terms allow commercial posting from personal profiles: check Meta's terms before relying on reshares for anything more than personal notes.
- The Reels Publishing API limits were read today on Meta's developer site. Re-check before building the publish step.
- Whether filming from public roads near Hill AFB is allowed: check with the base public affairs office.

## Sources (checked 2026-12-08)

- [YouTube: three-minute Shorts](https://support.google.com/youtube/answer/15424877?hl=en)
- [YouTube: channel permissions](https://support.google.com/youtube/answer/9481328?hl=en)
- [YouTube: invite collaborators to your video](https://support.google.com/youtube/answer/16554898)
- [YouTube: video chapters](https://support.google.com/youtube/answer/9884579?hl=en)
- [YouTube: disclosing altered or synthetic content](https://support.google.com/youtube/answer/14328491)
- [Instagram: Collabs](https://help.instagram.com/iphone-app/5861247717337470)
- [Meta: Instagram content publishing](https://developers.facebook.com/documentation/instagram-platform/content-publishing)
- [Meta: Reels Publishing API](https://developers.facebook.com/docs/video-api/guides/reels-publishing)
- [Meta: AI content labeling](https://www.meta.com/help/artificial-intelligence/1783222608822690/)
- [Facebook creators blog: videos on Facebook](https://creators.facebook.com/blog/making-it-easier-to-create-videos-on-facebook)
- [LinkedIn: video specs for Pages](https://www.linkedin.com/help/linkedin/answer/a1311816)
- [Google Business Profile: photos and videos](https://support.google.com/business/answer/6103862?hl=en)
- [Buffer: Instagram Reels length](https://buffer.com/resources/instagram-reels-length) (third-party)
