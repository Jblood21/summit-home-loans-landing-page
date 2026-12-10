# Stage gate: legal checker (`summit-legal-checker`)

Review: channels and the social media assistant, 2026-12-08. Covers the legal list in `docs/portal/social-assistant.md` section F (items F1 to F19), `docs/social/channel-strategy.md`, and the items flagged in this folder's stage-1 reviews. The checker is not Summit's lawyer; these are working answers from primary sources, checked 2026-12-08. Nothing was posted, connected or switched on.

**Verdict key:** **PASS** (ships as designed), **FIX** (ships after the stated change), **COUNSEL** (needs a lawyer; exact question given).

**Result: 13 PASS, 6 FIX, 0 COUNSEL.** One FIX (California) waits only on a fact: Summit's California license type (policy-notes L1).

## The six key questions

### Q1. Social media advertising rules: company and loan officers' personal accounts

**Answer.** Every post that promotes Summit's loans is an advertisement on any account, company or personal. The rules that bite:

| State | What it requires on social | Source (checked 2026-12-08) |
|---|---|---|
| Utah | Originators "solicit business and market products solely in the name of" the sponsoring entity (R162-2c-301a(1)(a)(i)). The principal lending manager must "review for compliance with applicable federal and state laws" the advertising of the entity and its sponsored originators (R162-2c-301a(2)(a)(viii)). No false or misleading advertising (Utah Code 61-2c-301(2)(l)). No NMLS-in-ads clause found in R162-2c-301a. | [R162-2c-301a](https://www.law.cornell.edu/regulations/utah/Utah-Admin-Code-R162-2c-301a); [61-2c-301](https://le.utah.gov/xcode/Title61/Chapter2C/C61-2c-S301_2025050720250507.html) |
| Idaho | The unique identifier "shall be clearly displayed" on solicitations and advertisements, including websites and business cards. | [Idaho Code 26-31-320](https://legislature.idaho.gov/statutesrules/idstat/title26/t26ch31/sect26-31-320/) |
| Texas | An advertisement ("a commercial message in any medium", social media posts included) must carry the company name and NMLS ID, the company website, and the originator's name and NMLS ID; on social media this may be met by "prominently displaying the required information" on the profile page (7 TAC 56.203(a), (c), (e); same in 57.203). Ads kept "in the medium in which they were published" for 3 years (56.204(f)(7), (b)(4)). SML's social media guidance: accounts must show company name and NMLS ID, originator name and NMLS ID, and the corporate website; same Reg Z and Reg N rules as other ads. | [56.203](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-203); [56.204](https://www.law.cornell.edu/regulations/texas/7-Tex-Admin-Code-SS-56-204); [SML social media requirements (PDF)](https://sml.texas.gov/wp-content/uploads/2025/04/rmlo_social_media_requirements_and_best_practices_v3.pdf) |
| California | Depends on the license (unknown, L1). **CFL (DFPI):** mortgage ads show the licensee's unique identifier; a written electronic ad of 300 characters or fewer may instead link to the information (10 CCR 1550(b), (c)); any mention of the license uses only "Loans made or arranged pursuant to a California Financing Law license" (1550(a)). **DRE broker with MLO endorsement:** the 8-digit DRE license ID and responsible broker's name on first-contact materials, including electronic media ads and "the opening section of streaming video" (10 CCR 2773(a)(5)), at least as large as the smallest type used. | [10 CCR 1550](https://law.cornell.edu/regulations/california/10-CCR-1550); [10 CCR 2773](https://www.law.cornell.edu/regulations/california/10-CCR-2773) |
| Florida | No misleading ads; an advertised rate must say it could change; keep "samples of each of its advertisements" 2 years (Fla. Stat. 494.00165(1), (2)). No social-media identification rule found in the statute. | [494.00165](https://www.flsenate.gov/Laws/Statutes/2026/494.00165) |
| Federal | Reg Z 1026.24: trigger terms (down payment, number of payments or term, payment amount, finance charge) require the full disclosure; a rate needs the APR. Reg N (12 CFR 1014): no misrepresentation of mortgage terms in any commercial communication; keep copies of communications, scripts and marketing materials 24 months (1014.5). Texas SML applies both to social media expressly. | [1026.24](https://www.consumerfinance.gov/rules-policy/regulations/1026/24/); [12 CFR 1014.5](https://www.law.cornell.edu/cfr/text/12/1014.5) |

**Supervision.** Utah is the only one of the five that names a reviewer: the principal lending manager (Dillan Lewis). The rule says "review"; it doesn't say "before publication" and doesn't mention delegation. The design (library posts pre-approved as templates; loan officers' own posts reviewed first; monthly self-report; archive) meets it. Texas, Idaho, California and Florida put the content rules on the company and originator but name no reviewer; Utah's review covers them.

**Retention.** The longest ad-specific period is Texas: 3 years, in the original medium (video as video). Utah keeps licensee records 4 years (61-2c-302, policy-notes); Summit's site already promises "at least 4 years" for loan files. The 2-year archive in the plan is too short. **FIX:** keep the social archive (every caption, rendered size, video file, transcript, approval record, ad record) at least **4 years** from the post date.

**Reg Z / Reg N trigger terms.** The design's must-fix list (no rates, payments, down payment amounts or percents, terms, finance charges; check runs on captions, on-image words, hashtags expanded, thumbnails, transcripts) matches 1026.24(d). **PASS.** Keep "rates dropped" and rate-alert wording blocked: that invites a rate claim without APR.

**Equal Housing Opportunity on social.** No rule found requiring a nonbank mortgage company to show it. The federal logo rule (12 CFR 338.3) binds only FDIC-supervised banks. Summit's choice to put "Equal Housing Opportunity" in every caption and description and the mark in locked templates is good practice. Text is enough; the logo is optional and can be dropped where it won't fit (thumbnails, GBP photos). **PASS** (business choice). Source: [12 CFR 338.3](https://www.law.cornell.edu/cfr/text/12/338.3).

### Q2. Meta and Google housing ad rules: PASS

The channel strategy's ad rules match the platforms' current docs:
- **Meta** (Special Ad Categories, Housing and Financial Products and Services): age fixed at 18 to 65+; no gender choice; location radius at least 15 miles in the US; no ZIP codes; no location exclusions; no demographic or behavior targeting and no detailed-targeting exclusions; interests only from Meta's approved list; lookalikes unavailable; saved audiences removed. Custom audiences (customer lists) remain technically allowed; Summit's plan doesn't use them, which is the safer choice. [Meta Marketing API: Special Ad Category](https://developers.facebook.com/docs/marketing-api/audiences/special-ad-category).
- **Google** (housing, US): no targeting by gender, age, parental status, marital status or ZIP code; radius at least 1 km; city targeting allowed. [Google Ads: Housing in personalized advertising](https://support.google.com/adspolicy/answer/16701755). Google's credit-ad page was not re-read; apply the same limits.
- "No Boost button" and ads only from the Summit Page are sound: a boost from the app that isn't declared under Housing is what the rule targets. Keep the ad record for 4 years (Q1 retention).

### Q3. Titles: PASS, with conditions

No statute or rule in Utah, Idaho, California, Texas or Florida bars the title "Mortgage Advisor" or reserves "Advisor" for mortgage licensees (searched each state's mortgage chapter and rules; none found). The rules that apply are general:
- Only a licensed originator may be presented as able to originate. Utah bars representing that a person "can or will perform any act of a mortgage loan originator" when not licensed, including through advertising and business cards (61-2c-301(2)(t)). Texas bars misrepresenting an originator's "relationship to a mortgage applicant" (7 TAC 56.202(a)(1)).
- No misleading advertising (Utah 61-2c-301(2)(l); Fla. Stat. 494.00165(1)(e)).

| Title | Verdict | Condition |
|---|---|---|
| Mortgage Advisor (and Reverse Mortgage Advisor/Specialist) | PASS | Only for people with an active originator license sponsored by Summit. Two team entries pair it with an operations role (Senior Processor; Processing Manager): fine only while that person's license is active. In a state-targeted post or ad, show only originators licensed in that state. Don't pair it with "financial advisor" or "investment" wording. |
| Managing Partner (Alan) | PASS | Business title; no mortgage rule restricts it. |
| Lending Manager (Alan) | PASS | Accurate: Alan holds a Utah lending manager license. Write "Utah Lending Manager" or keep it off out-of-state material, so it isn't read as a license in the other four states. |
| President (Dillan) | PASS | Business title. |
| Principal Lending Manager (Dillan) | PASS | Accurate NMLS designation for Utah (R162-2c-301a(2)). Same "Utah" note as above. |
| Loan Officer Assistant (James Blood, unlicensed) | PASS | No NMLS line, no booking, nothing that offers a loan, quote or advice (as the design already says). |

### Q4. AI-generated imagery and b-roll: PASS

No law in the five states requires a disclosure label on AI imagery in a mortgage ad (Utah's AI law, 13-77, covers interactions with a person, not images; California's AI ad laws found cover political ads). The legal risk is deception: AI footage shown as a real home, client, team member or Summit office would be misleading advertising (Utah 61-2c-301(2)(l), Reg N). Platform rules add labels: YouTube requires disclosure of realistic generated or meaningfully altered content, including "AI-generated extra footage of a real place"; AI help with scripts, titles or thumbnails needs none ([YouTube Help](https://support.google.com/youtube/answer/14328491)). The design (AI question on upload; YouTube altered-content setting and Meta AI label on yes; AI b-roll only for generic scenes, never people, homes or documents presented as real; never on GBP) meets both.

### Q5. DMs into HighLevel and consent to text: PASS

A social message is not prior express written consent to marketing texts (47 CFR 64.1200(f)(9); Florida 501.059 counts texts as sales calls). The `source-dm` tag with no marketing workflow until the site's consent box is ticked is right. Replying to the person's own question in the same app is fine. If the person gives a number and asks to be called or texted about their question, a reply about that question is fine; no marketing in it (policy-notes C4). The fixed "Thanks, [name] will reply today" acknowledgement isn't generative AI, so Utah's AI disclosure (13-77) doesn't reach it; if it is ever AI-written, it goes through the chat/AI gate (`chat-text-ai.md` section 2). For the later "send to HighLevel" button on loan officers' personal messages, use: "Can I add you to Summit Home Loans' contact list so our team can follow up on your question? We won't send marketing texts or emails unless you sign up for them." Log the yes.

### Q6. Video identification placement: FIX (California only)

- **Utah, Idaho, Texas, Florida: PASS** for the design: presenter's name and NMLS plus `Summit Home Loans LLC · NMLS #1790749` in the title bar for the last 4.5 seconds, and the full line with Equal Housing in the caption or description. Idaho needs the identifier "clearly displayed" on the ad; the caption is part of the ad, and the on-screen line is a second copy. Texas lets social profiles carry it (56.203(e)). No state sets a minimum on-screen time. Conditions: the line on screen at the size the design sets (30 px at 1080 wide), not covered by captions, contrast 4.5:1; the caption line can't be edited out; the profile carries it too (FIX in F3).
- **California: FIX, depends on license type (L1).** If the California license is a DRE broker license with MLO endorsement, 10 CCR 2773(a)(5) covers "the opening section of streaming video": the DRE license ID (and NMLS ID) must show at the **start** of each video, not only the end. Fix: a small identification line in the first 2 to 3 seconds as well (it can share the title bar under the hook), or keep videos from being promoted as California ads. If the license is CFL (DFPI), the unique identifier anywhere in the ad (caption included) is enough (10 CCR 1550(b)), and no change is needed.
- Long YouTube videos: end screen with the line burned in, plus the description line: same verdict as above.

## Section F, item by item

| # | Item | Verdict | What to do |
|---|---|---|---|
| F1 | LO personal accounts as Summit advertising; supervision | PASS | Q1. "Library or review first", monthly self-report and the archive meet Utah's review rule. Texas profile rule: see F3. Archive period: see F7. |
| F2 | Who approves | FIX | The principal lending manager (Dillan) is the approver. A written delegate may do the first pass, but Dillan stays responsible under R162-2c-301a(2)(a)(viii); have him spot-check delegate approvals monthly. Alan can't approve his own uploads; Dillan approves Alan's company posts. Change "or a written delegate" to "or a written delegate, with Dillan's monthly review of delegate approvals". |
| F3 | Where identification must appear | FIX | Captions and descriptions carry the full line, so thumbnails, Reel covers, GBP photos and LinkedIn link images need not (Idaho: the ad as a whole; Texas: profile option). **Add to the LO profile checklist and the company account register:** each profile shows the company name, `NMLS #1790749`, the company website, and (personal profiles) the person's name and NMLS ID (7 TAC 56.203(c), (e); SML guidance). California DRE: if that license applies, the DRE license ID is added to the line. |
| F4 | Video identification | FIX (CA only) | Q6. |
| F5 | Personal layout (LO block above locked Summit footer) | PASS | Markets "solely in the name of" Summit (R162-2c-301a(1)(a)(i)): Summit's name is on every version and can't be removed. |
| F6 | Equal Housing | PASS | Q1: text in every caption and description; logo where it fits. |
| F7 | Retention | FIX | 4 years, not 2 (Texas 3 years in original medium; Utah 4-year records; Reg N 24 months; Florida 2 years). Update `channel-strategy.md` ("kept for 2 years") and `social-assistant.md` A8 and intro ("at least 2 years"). Keep every rendered size and the video files themselves. |
| F8 | Numbers on images, thumbnails, speech | PASS | Q1. Same must-fix list on transcripts, company posts and ads. A number that isn't a credit term (a year, "3 steps", "55%" property tax exemption) is not a trigger term, but route it to review as designed. |
| F9 | Example claims in `content.md` | FIX | These are fact claims, not ad-law issues; each must be true when posted (Utah 61-2c-301(2)(l); Reg N). Before use: check REPC deadlines and cancel rights against the current Utah REPC form; the 55% residential exemption and county forms against Utah Code 59-2-103 and the county's form; gift funds and VA certificate wording against current agency guides; PMI/MIP removal against the Homeowners Protection Act and HUD's current MIP rules. Hill AFB/VA posts must not suggest Summit acts for VA or the Air Force (Utah 61-2c-301(2)(u)(v)(B); Fla. 494.00165(1)(d)): no VA seal or base insignia. "Go over my quote" is fine. Not checked here. |
| F10 | "Free" | PASS | Not a Reg Z trigger term. Allowed only if the second-opinion review truly costs nothing and has no condition (no application, no credit pull required). Otherwise misleading. |
| F11 | Hook library and next-step list | PASS | Approve each template once (PLM review); the check runs on every filled hook. |
| F12 | Re-branded company videos for LOs | PASS | Template-level approval is enough when only the identification and caption from approved lists change; a new caption written by the LO goes to review. |
| F13 | Realtors (tags, Collabs, shares); "For Sale" sign | PASS | Tagging or Collabs that promote an agent are a thing of value under RESPA Section 8 when tied to referrals; with co-branded Realtor posts dropped, keep agents out of tags and Collabs except in genuine team or event news. Sign b-roll: keep the brokerage name unreadable (already in video.md shot 20). |
| F14 | People and testimonials | PASS | 16 CFR 465: no fake or bought reviews or indicators; written release for any client photo or story, with uses, end date and withdrawal; same message to everyone asked, no reward, and nobody chosen by how happy they seem (policy-notes E12; updated 2026-12-09 for Alan's decision that Summit chooses which closed clients to ask). |
| F15 | Comments and replies | PASS | Never quote rate, payment or approval in public; move to a call or message. The reply guide's wording goes through PLM review once. |
| F16 | Messages | PASS | Q5. |
| F17 | Paid posts | PASS | Q2; ad record kept 4 years. |
| F18 | AI caption rewrite; AI b-roll labels | PASS | Q4. The rewrite's output gets the same check and approval as any post; log the model and prompt version (A8). |
| F19 | Filming near Hill AFB | PASS | Film only from public property, never the gate, guard posts, flight line or aircraft; no shots that identify base security. Checking with base public affairs (as video.md suggests) is good practice. Not verified against 18 U.S.C. 795 in this pass. |

## Changes the docs need (main session applies)

1. `docs/social/channel-strategy.md` line 14 and `docs/portal/social-assistant.md` (intro, A8): "2 years" becomes "4 years".
2. `docs/portal/social-assistant.md` B, loan officer profile checklist: add "company name, NMLS #1790749 and Summit's website on the profile, plus the LO's own name and NMLS ID (Texas 7 TAC 56.203(e))". Same for every company account in the account register (A11).
3. `docs/portal/social-assistant.md` "Who does what": approver line gets "with Dillan's monthly review of delegate approvals"; Dillan approves Alan's uploads.
4. Video identification (A4 step 6 and channel-strategy "Identification on video"): replace "Legal confirms this is enough" with "Enough for UT, ID, TX, FL. California: if Summit's California license is DRE, add the identification line in the first 2 to 3 seconds too (10 CCR 2773(a)(5))."
5. Team pages and LO profiles: "Lending Manager" and "Principal Lending Manager" shown as Utah titles on out-of-state material.

## Not verified

- Summit's California license type (DRE or CFL) and Texas license type (mortgage company, ch. 56, or banker, ch. 57): open the NMLS Consumer Access record for 1790749 in a browser (L1). Q6 and F3 depend on it.
- That every person titled "Mortgage Advisor" has an active, Summit-sponsored license today: check each NMLS ID on NMLS Consumer Access.
- Utah rule changes adopted in 2026 to R162-2c (a search turned up an April 2026 adoption notice that wasn't opened): read the current R162-2c-301a on rules.utah.gov.
- Florida Administrative Code 69V-40 has no social-media identification rule: chapter not read.
- Google's credit-ad targeting page and Meta's Help Center page (the developer doc was read instead).
- Utah Code 61-2c-302 covers advertising records (4 years assumed as the safe period either way).
- 18 U.S.C. 795 and Hill AFB's filming policy.
