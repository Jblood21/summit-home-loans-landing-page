# Decisions waiting on Alan

This is the single list, last updated December 8, 2026 by `summit-orchestrator`. Each line is one decision, and the **bold** part is the recommended answer. Plan IDs (W1-, W2-, W3-, R#) point to `docs/orchestration/plan.md`. Nothing goes live from any answer here without its legal or design gate (`AGENTS.md`).

**Already decided** (kept here so no one asks again):
- The 5-item main menu.
- No review count anywhere.
- No suggest-only chat period: the AI goes live after the 178-scenario set passes in HighLevel.
- Cloudflare Pages is the recommended host.
- Ad pixels and the Google Ads tag are wanted.
- The consent bar is slim and doesn't block the page.
- ARIVE milestone automation is wanted.
- Loan officers edit their own pages, with approval.
- The design team picks the fonts.
- Summit offers Utah Housing loans.
- Image rights are valid, and AI office images stand in until the shoot.
- County tax rates are used on city pages.

## Team, NMLS, titles, roster, bios, social handles (15)

1. **Current team roster:** the live site lists 8 people the preview doesn't (RJ Colosimo, Brian D. Wilkes, Kierra Allen, Ladd Van Brocklin, Scott Charleston, Justin Riley, Mitch Wilkes, Emilie Anderton) plus processors. **Recommended: send the current list with each person's NMLS number and whether they're licensed; the site shows only that list.**
2. **Your NMLS #103895 sponsor:** a public profile shows "CFG Home Loans". **Recommended: open NMLS Consumer Access and check it shows Summit Home Loans LLC. If it still shows CFG, fix the sponsorship before launch; the 27 guide bylines wait for it.**
3. **Update (Alan, 2026-12-08):** Dillan is the author on the California guides (and the Utah guides listed in the author shortlist). Leaning to "President / Mortgage Advisor" for his title, not final; options sent to Alan. Before publishing: confirm his California license on NMLS Consumer Access, and the legal checker confirms "Advisor" wording in all five states.
   **Original question:** **Titles for Dillan and you,** and whether "founder" is used (a directory also names Kyle Koller as a co-founder). **Recommended: Dillan "President", you "Managing Partner · 30 years in mortgage lending", and no "founder" unless every co-founder is named.**
4. **DECIDED (Alan, 2026-12-08): Dillan Lewis is the Principal Lending Manager.** He (or someone he delegates to) is the loan officer portal admin and the reviewer for social posts and ads. The live site's RJ Colosimo listing is out of date. Title plan: "President · Mortgage Advisor" as his headline and byline, with "Partner" and "Principal Lending Manager (Utah)" shown on his team page. **Also (Alan, 2026-12-08):** Alan holds a Utah lending manager license; Alan and Dillan are both mortgage advisors and partners. Alan's title plan: "Partner · Mortgage Advisor", with "Lending Manager (Utah)" on his team page. RJ Colosimo is no longer with Summit: never list him.
   **Original question:** **Who is the Principal Lending Manager?** The preview says Dillan; the live site says RJ Colosimo. **Recommended: name one person. They (or someone they delegate to) become the loan officer portal admin and the reviewer for social and ad posts. Utah requires that reviewer.**
5. **Reverse mortgage title.** **Recommended: one shared title, "Reverse Mortgage Advisor", for everyone who does reverse.**
6. **Who gets reverse mortgage chats and leads** (you, Colleen Ford, David Boyd), and how to handle adult children asking for a parent. **Recommended: one primary and one backup; always bring the homeowner onto the call.**
7. **21 empty bios.** **Recommended: yes, collect 3 facts from each advisor through the loan officer portal; a placeholder line shows until then.**
8. **Rewrites of the first-person lines in your bio.** **Recommended: approve them.**
9. **Which advisors are licensed in which of the 5 states.** **Recommended: send the list; out-of-state leads go only to someone licensed there.**
10. **Which advisors take bookings and web leads** (the round-robin list). **Recommended: send the list; James Blood is never on it.**
11. **Social accounts branded "The Mortgage Expert"** (Instagram, YouTube, TikTok, Facebook "AlanBloodMortgage"). **Recommended: rename them to Summit. Until then they stay off the site and out of the search markup (hard rule 2). LinkedIn stays if it presents you under Summit.**
12. **Which channel hosts the homepage "Expert Results" videos and your intro video.** **Recommended: move them to a Summit-owned YouTube channel before launch.**
13. **Which team profiles appear in Google.** **Recommended: only profiles with an approved, filled bio (yours today); the rest join as their bios are finished; James Blood's stays out.**
14. **Is `myloanteam@summithomeloans.com` a real inbox someone watches?** **Recommended: yes and watched, or take it off the site.**
15. **Founding story and years in business for the About page** (optional). **Recommended: send one short paragraph.**

## Licensing and compliance facts (6)

1. **License details from Summit's NMLS record (company 1790749):** each state's license number, the California license type (DFPI or DRE), whether Texas is a mortgage company license, and broker or lender in each state. An assistant can't pass that site's check. **Recommended: open the record in a browser and send them; pages say "mortgage broker" until then.**
2. **Written information security program** (FTC Safeguards Rule), with vendor settings that match it. **Recommended: confirm one exists, or have one written before launch.**
3. **BluRidge Funding relationship** (referral, affiliate, ownership, any payment). **Recommended: describe it. If there's any ownership or paid referral, a disclosure gets added. If not, the pages say it's a separate company.**
4. **No ownership tie to a real estate brokerage, title company or other settlement provider.** **Recommended: confirm none.**
5. **Summit's revenue and data volume against California's privacy-law thresholds** ($26.6M revenue or 100,000 California consumers). **Recommended: confirm it's below both. The privacy policy keeps the California notice either way.**
6. **Review practice:** "same ask to every closed client, no incentive, no filtering". **Recommended: adopt it as policy and state it on `/reviews/`.**

## Hours, chat staffing, Spanish (11)

1. **Office hours,** Mountain Time. **Recommended: use exactly the hours on Summit's Google Business Profile, everywhere: site, schema, chat and HighLevel.**
2. **Callback promise shown to visitors.** **Recommended: no time promise at launch. Add "within one business hour" only after two weeks of meeting it.**
3. **Who receives chats,** who covers after hours and days off, and the backup. **Recommended: a named person for each weekday, with you as backup; James Blood never.**
4. **Speed-to-lead standard.** **Recommended: call within 5 minutes during business hours; escalate to you at 10 minutes.**
5. **Who owns complaints, unfair-treatment concerns, "stop texting me" and "delete my data" requests, and how fast.** **Recommended: complaints and fair-lending concerns go to the Principal Lending Manager the same day; opt-outs are honored immediately by whoever is on chat; deletion requests are acknowledged within 1 business day.**
6. **Spanish.** **Recommended: if any advisor works in Spanish, yes, with that person as the handoff and legal approving the Spanish consent text. If not, the bot says in Spanish that calls are in English and hands off.**
7. **The 20 questions you hear most on the phone,** with your answers. **Recommended: send them; they improve the chat more than anything else.**
8. **5 to 10 real emails or texts** in the voice you want, names and numbers removed. **Recommended: send them.**
9. **How the chat answers "what are your rates?"** **Recommended: explain the second-opinion review and how fast a real quote comes back; no "wholesale pricing" wording unless legal clears it.**
10. **Should the chat recommend agents, inspectors or title companies?** **Recommended: no; it always says "you're free to choose" and hands off.**
11. **Texting number:** move 801-855-8535 to HighLevel's phone system, or buy a new local number. **Recommended: a new local number for texting; keep the main line where it is. It must match Google Business Profile listings. Revisit after texting registration is approved.**

## Programs offered (5)

1. **Yes/no list with a one-line note each:** HELOC and home equity, manufactured homes, bank-statement, DSCR, ITIN borrowers, non-permanent residents, condo reverse mortgages, construction, doctor, jumbo, bridge, halal financing. **Recommended: send the list. Anything not on it gets "let me connect you with an advisor".**
2. **General lender rules you're comfortable publishing** (typical VA minimum score, waiting periods after bankruptcy, foreclosure or short sale, documenting disability, Social Security or pension income). **Recommended: send them for a new `/learn/` page that the chat also uses, after legal review.**
3. **Standard document checklist with time periods** (pay stubs, W-2s or returns, months of statements, ID), one for W-2 employees and one for self-employed. **Recommended: send it; it becomes a page, a PDF and chat answers.**
4. **Where Summit actively lends,** and whether out-of-state buyers buying in Utah are fine. **Recommended: yes to anyone buying in Utah; lend actively in the other 4 states only where a licensed advisor exists.**
5. **Commercial loans page** (BluRidge destination not approved). **Recommended: keep `/mortgage-loans/commercial-loans/` as is until the BluRidge destination is approved.**

## Pixels and IDs (9)

1. **Google Analytics 4 measurement ID,** from a Summit-owned Google account (not The Mortgage Expert or CFG). **Recommended: create it under Summit and send the ID.**
2. **Search Console and Bing Webmaster access** for summithomeloans.com. **Recommended: Summit-owned, with access for whoever builds the redirect map.**
3. **Google Ads conversion ID and labels.** **Recommended: send them. The tag loads only after Accept; conversions are phone-link clicks and lead submits only, never form contents.**
4. **Meta pixel ID,** from Summit's own Business Manager. **Recommended: send it. Ads run in Meta's Housing / credit special category; page views and lead events only; no "advanced matching".**
5. **How the slim consent bar treats ad tags.** **Recommended: ad tags load only after "Accept"; a browser privacy signal (GPC) counts as decline; analytics is aggregate-only. Legal confirms (W1-L5).**
6. **Pages that never load ad tags.** **Recommended: the quote tool, Home Plan, every form and upload page, and client-help.**
7. **Other trackers:** LinkedIn tag, session recording (e.g. Clarity), call-tracking numbers. **Recommended: none at launch. Session recording also conflicts with the chat consent rules. Call tracking, if ever, uses one ad-only number.**
8. **Let AI companies' training crawlers read the site** (robots.txt). **Recommended: allow.**
9. **When ad spending starts.** **Recommended: tags go in at launch so conversion history builds; spending starts after 6 weeks of lead data.**

## Hosting (5)

1. **Cloudflare account owner.** **Recommended: a Summit-owned Cloudflare account with two admins (you plus one backup) and two-step sign-in. Share access with the person setting it up.**
2. **Lead destination:** the site's form handler on Cloudflare Pages, sending only to a Summit-owned HighLevel sub-account. **Recommended: yes.**
3. **Private staging site** for testing before launch. **Recommended: yes, behind a Cloudflare sign-in and still hidden from Google.**
4. **Data for the old-to-new address map:** a crawl of today's site and a Search Console pages export (also confirms team page addresses). **Recommended: grant Search Console access; we run the crawl.**
5. **At launch, send www and the Cloudflare preview address to summithomeloans.com.** **Recommended: yes, as part of launch day.**

## Launch and indexing (6)

1. **Rate tool at launch:** labeled sample comparison, or phone-only. **Recommended: keep the sample comparison under the new heading "Compare sample loan options" (legal reviewing); live pricing is phase 2. "Live" wording comes back only then.**
2. **Launch date and the one person who gives the final go.** **Recommended: you, on a date after the Wave 2 items close.**
3. **Newsletter at launch.** **Recommended: leave it out until a Summit-owned list with confirmed sign-up is tested.**
4. **Optional "email me my plan" and reminders in Home Plan.** **Recommended: yes as an option; saving only in the browser stays the default.**
5. **Which city pages appear in Google at launch.** **Recommended: only cities with at least 3 sections no other city page has (a list will be sent). The rest stay hidden until filled in.**
6. **Should `/reviews/` appear in Google before a review display is live?** **Recommended: no. Keep it hidden until the review display is on.**

## Reviews (2)

1. **How reviews show on the site.** **Recommended: HighLevel's Google reviews widget, showing all ratings, with no star average or count, loading when tapped, under a plain "Read our Google reviews" link. Hand-picked quotes would contradict the site's "we don't pick out quotes" line.**
2. **Automatic review requests after closing.** **Recommended: yes, to every closed client the same way, no incentive, no filtering by happiness; email first, text only with text consent.**

## Photos and shoot (9)

1. **Half-day office shoot:** entrance at 375 N Main St, lounge, slat wall with logo, brick, concrete, charcoal ceiling, oak, a group photo and an advisor with a Realtor. **Recommended: book it, with headshots the same day.**
2. **Headshots:** 13 people have none, and Daniel Bui's needs a reshoot on brick to match. **Recommended: same day, same setup (4:5, brick).**
3. **Original brick photo** at 2400px or wider (the phone version is blurry). **Recommended: send it.**
4. **Original headshot files** for sharper versions. **Recommended: send them.**
5. **The homepage family photo:** a 2880px master, and where it came from (AI, stock, licensed?). **Recommended: send both. The share image stays private until its source is known.**
6. **City reshoots:** the priority list in the imagery review, plus Farr West, West Haven, a Hill AFB-area street and an Ogden rental duplex. **Recommended: approve the list. Real photos only; no AI city photos.**
7. **Video thumbnails:** real frames from the videos instead of images with text baked in. **Recommended: send the video files, or let us pull frames from them.**
8. **AI "atmosphere" images** (no people, no captions saying "our office") until the shoot. **Recommended: yes, as already allowed for office placeholders.**
9. **Favicon and a white (reversed) logo file.** **Recommended: send them if they exist; otherwise the design team makes them from the current logo.**

## Design (1)

1. **Font pair:** the design team is picking one in the font study (leaning toward Oswald headings + Source Sans 3 body, in the spirit of themortgageexpert.com's type). A change from Work Sans touches a written project rule. **Recommended: OK the design director's pick in one line; the PDFs are then rebuilt in it.**

## Events and CE (8)

1. **Real Realtor event list:** title, date, times, in person or online, place or meeting tool, presenter, one-line summary, seat limit. **Recommended: send the first 2 or 3, starting with "The new REPC from the lender side".**
2. **Slides and recordings,** one per training. **Recommended: PDFs, and videos as unlisted YouTube links on a Summit channel.**
3. **CE credit.** **Recommended: no CE at launch. Every event says "No CE credit for this session" until legal rules on it.**
4. **Food or coffee at in-person sessions.** **Recommended: none. The legal rules for free agent events say no meals or gifts.**
5. **Mobile number required to register.** **Recommended: optional.**
6. **Recording sessions.** **Recommended: don't record live sessions at first. If you do later, a spoken and written notice goes first, because California and Florida require everyone's consent.**
7. **Who handles agent inquiries.** **Recommended: name one person, with a backup.**
8. **Co-marketing with agents.** **Recommended: no Summit-paid marketing with an agent's name or logo. Co-branded pieces only if the agent pays a fair share under a written agreement.**

## LoanBaseCamp (4)

1. **What preapproval letters and reports print:** **DECIDED (Alan, 2026-12-08): no co-branded pre-approval letters.** The Realtor site exists to give agents education, materials, training and tools to grow their business and create more opportunity with their clients and contacts. Turn off agent branding in LoanBaseCamp if it prints.
2. **Approve the live LoanBaseCamp sign-up and sign-in links** on the Realtor sign-in page. **Recommended: approve once #1 is confirmed.**
3. **Connect LoanBaseCamp to HighLevel** with its built-in connector. **Recommended: yes, after the site's forms are switched on, tested with a dummy contact.**
4. **Open to every licensed agent,** whether or not they send business. **Recommended: yes. This is a condition of the legal clearance.**

## ARIVE (6)

1. **Where "Apply" goes.** **Recommended: Summit's own company ARIVE application link (not a loan officer's or a CFG link); the phone number until it's verified.**
2. **ARIVE agent portal link** (1790749.myagentloans.com). **Recommended: approve after checking it shows Summit branding only.**
3. **Which loan milestones send notices.** **Recommended: application received, appraisal ordered, appraisal back, conditions requested, clear to close, docs at title. Borrower always; agent only when the borrower named them.**
4. **How the notices run,** and who owns the accounts. **Recommended: turn on any notices ARIVE can send itself now. Then connect ARIVE to HighLevel through a Summit-owned Zapier account so pipeline stages and messages update on their own. Grant admin access for setup.**
5. **Getting the borrower's OK before telling their agent anything.** **Recommended: the advisor records the borrower's OK at the first call, before any agent update.**
6. **Where uploaded quotes and documents are kept.** **Recommended: in ARIVE, or a Summit-owned encrypted store; never in HighLevel.**

## Leads, follow-up and loan officer portal (5)

1. **Order for switching on forms.** **Recommended: second-opinion request, then the question form, then the rate-comparison email, then the topic callback block.**
2. **Follow-up email and text templates.** **Recommended: approve each one once, after legal clears it.**
3. **Add the optional marketing-texts checkbox** to the contact and Home Plan forms, plus a consent link advisors can send after a call. **Recommended: yes, after legal review; until then follow-up is email only.**
4. **When to pause a follow-up message.** **Recommended: pause any message that gets more than 2% unsubscribes or STOP replies in a send.**
5. **Loan officer portal.** **Recommended: issue accounts once the Principal Lending Manager is named. Keep the AI caption rewrite and social imports off until a vendor review.**

---

**Count by topic (92 total):**

| Topic | Count |
|---|---|
| Team, NMLS, titles, roster, bios, social handles | 15 |
| Licensing and compliance facts | 6 |
| Hours, chat staffing, Spanish | 11 |
| Programs offered | 5 |
| Pixels and IDs | 9 |
| Hosting | 5 |
| Launch and indexing | 6 |
| Reviews | 2 |
| Photos and shoot | 9 |
| Design | 1 |
| Events and CE | 8 |
| LoanBaseCamp | 4 |
| ARIVE | 6 |
| Leads, follow-up and loan officer portal | 5 |

## Decided 2026-12-08 (Alan, in chat)
- **HighLevel sub-account:** the correct one is **Summit Home Loans (Kaysville)**, location ID `WvPLbWQpIrQr553xnGHx`. Use it for every form, calendar and workflow. The reviews carousel uses the Kaysville location's own widget `6b184648f6b3b43ce936aab7` (Alan, 2026-12-08), set in `dist/reviews-widget.config.mjs`.
- **Apply button:** "Ready to get started?" links to Alan's ARIVE application, https://summit.my1003app.com/103895/register.
- **Reverse mortgage widget: shelved.** Summit has asked for access to a reverse mortgage widget delivered through Smartsheet (the Smartsheet login page was the access request). Nothing more on reverse tools until access arrives. The site's own reverse mortgage request form (`reverse_mortgage` lead form, built 2026-12-08, off with the other lead forms) stays as a placeholder; swap or remove it when the widget is ready.
- **Focus:** the forward live rate-sheet quote tool (`docs/rate-tool/`).
- **Hero buttons:** main "Get my numbers" (quote tool), "Ready to get started?", "Pick a time to talk" (HighLevel calendar once linked). "Ask a Question" dropped. Call button fixed at the top on phones.

- **Lender comparison (Alan, 2026-12-08):** the quote tool compares every available lender sheet and shows the borrower only the best available rate for their criteria. For now: conventional = Provident vs AmWest; every other program = AmWest only. Each new lender sheet added later joins the comparison for the programs it offers. (The Phase 1 engine already prices per lender and keeps the best execution at each rate; a lender with no matching product simply drops out.)
- **Provident pickup (Alan, 2026-12-08):** rate sheets are checked on the daily schedule; adjustments change only with advance notice, so they are re-pulled by hand (`node src/intake/provident.mjs adjustments`).
- **Launch needs live rates (Alan, 2026-12-08):** the site does not launch without the live rate quote tool. This replaces the launch-plan recommendation of phone-only quotes at launch (D2).
- **ARIVE link confirmed (Alan, 2026-12-08):** https://summit.my1003app.com/103895/register is Summit's ARIVE application link and also Alan Blood's.
- **Rate sheet delivery (Alan, 2026-12-08):** plan for three kinds of lender delivery: sheet in the inbox, a link in an inbox email, or a lender login. Build with the lenders' own sheets; do not propose switching to another pricing product.
- **Reviews widget (Alan, 2026-12-08):** showing the rating and review count is fine as long as it is the widget's live count. This replaces "no review count anywhere" for the HighLevel widget only; no typed counts elsewhere.
- **Review requests (Alan, 2026-12-08):** sent only to closed clients Summit designates (not automatically to every closed client).
- **Ad tags (Alan, 2026-12-08):** load only after the visitor clicks "Accept".
- **Newsletter (Alan, 2026-12-08):** launch it. Sign-ups are saved into HighLevel (Kaysville location) with a newsletter tag; HighLevel sends the follow-up email and the newsletter.

## Decided 2026-12-09 (Alan, in chat)
- **Ad tags: the City Creek method (replaces "load only after Accept", 2026-12-08).** Google Analytics, the Google Ads tag and the Meta pixel load when the page loads, with no Accept step, as City Creek Mortgage, Intercap Lending and Rocket Mortgage do (checked 2026-12-09). The privacy policy discloses the tags and how to opt out (ad-industry opt-out pages; the browser privacy signal GPC and "Do Not Track" are honored as an opt-out). Form contents are never sent. Session recording stays off (earlier decision). **Lead signal on at launch:** a form send is reported to Meta and Google Ads as a lead (never the form contents). Disclosed in the privacy policy and its opt-out section only; no banner and no extra on-page disclosures.
- **No ad-free pages (replaces Pixels and IDs #6):** ad tags run on every page, including the quote tool, Home Plan, forms, upload and client help.
- **Quote tool keeps the lower-rate option (about 2% discount).** Lenders fund it when disclosed properly, and bona fide discount points can be excluded from the qualified-mortgage points-and-fees count. No extra points-and-fees screen in the tool.
- **Headline stays "Hometown service. Wholesale pricing."** No compensation note on `/rate-assumptions/` (none is required; City Creek's page has none). The page carries one change line in Florida's wording: rates "could change or not be available at commitment or closing" (Fla. Stat. 494.00165(1)(b)).
- **Upload notice, new version:** replace "Files are encrypted and only Summit staff can open them" with "Files are encrypted and stored securely, and only people who need them to work on your loan can see them." (City Creek has no website upload to compare.)
- **Text boxes match City Creek:** keep "Text me about my question" and add an optional loan-file notices box (appointments, document requests, loan updates). No marketing-texts box at launch; rate updates go by email.
- **Email forms (quote email, "email me this PDF", newsletter):** keep one short checkbox, City Creek style; drop "sample" and "up to three" from the wording.
- **Quote results (replaces "match City Creek exactly", same day):** three options (lower rate, balanced, lower cost), each with rate, APR, points, monthly payment with its breakdown, down payment, and "360 monthly payments" (Reg Z 1026.24(d)(2) items once a payment is shown). Under them: "Displayed rates are based on a 760 credit score.", "Rates as of [date and time]", the Florida rate-change line, and "See rate assumptions". No cash to close or fee list online; those come after the visitor contacts Summit. The hero button text "See the monthly payment and cash to close" changes to the payment only.

## Settled by inference 2026-12-09 (from Alan's standing direction: City Creek method, no extra layers)

Alan can overturn any of these; each follows a decision he already made in chat.

- **Pixels and IDs #3, #5, #6** are replaced by the City Creek decisions above: tags load on page open, no banner, footer "Cookie settings" turns them off, GPC honored, no ad-free pages.
- **Pixels and IDs #7, other trackers:** none at launch (no LinkedIn tag, no session recording, no call-tracking numbers). Adding one later is a privacy policy update plus an ID.
- **Pixels and IDs #8, AI training crawlers:** allow (robots.txt), as recommended; it helps AI answers cite Summit.
- **Pixels and IDs #9, tags at launch:** yes (Alan: "turn this on at launch"). When ad spending starts is still Alan's call.
- **Redirects, 11 old team bios:** all go to the team directory `/about-us/team/` now. When the roster answer (Team #1) comes back, anyone still at Summit gets a bio page at their old address and that row becomes "keep". RJ Colosimo goes to the directory too and is never listed.
- **Redirects, 20 out-of-area city pages** (already erroring on the live site): redirect to `/utah/`.
- **Redirects, 14 WordPress sample blog posts and archives:** gone (410).
These match the proposals already in `docs/launch/redirects.csv` on branch `launch/cutover-prep`, so that file needs no change.
- **Quote results, credit line:** shows the form's range ("a 760–779 credit score") rather than a bare "760", so it matches what the visitor picked. While prices are samples the line stays; the "Sample only" tag above it covers it, and it becomes literally true when live pricing ships.
- **Sample tag:** now reads "Rates and APRs are hypothetical…" (fees no longer appear in the results).
- **Pixels and IDs #1, done 2026-12-09:** new Google Analytics account "Summit Home Loans" (separate from the capitalfinancialgroup.com account on the same login), property "summithomeloans.com" (Denver time, USD), web stream https://summithomeloans.com, measurement ID `G-H90YQL8882`, now in `dist/analytics-config.mjs`. Owner: Alan's Google login. Optional Google data sharing turned off; event and user data retention 14 months. Recommended: add Dillan as a second administrator.
- **Google Analytics second admin (2026-12-09):** Dillan Lewis added as Administrator on the "Summit Home Loans" account; Google emails him the invite.

## Settled by inference 2026-12-09 (tracking build, from the tag plan, tracker strategy and tracking legal review)
Rule used: where the three disagree, the legal checker decides what is required; the architect decides structure; the growth plan decides which tools.
- **Pixels and IDs #7 replaced** by Alan's new direction: GTM, Clarity, LinkedIn (Realtor pages only), Microsoft UET (optional) and HighLevel call tracking are built in `dist/consent.mjs`, all off until each ID is set.
- **Enhanced conversions, Meta Conversions API, customer-list uploads:** not built (legal T5 BLOCK under Reg P, 12 CFR 1016.13). No `ENHANCED_CONVERSIONS` switch exists.
- **Meta events:** PageView and Lead only (legal T6), not the architect's Contact/Schedule/custom events.
- **Lead counting:** a lead counts only after the server accepts the form, not on submit (fixes false conversions while leads are off).
- **Clarity, LinkedIn and UET load only through GTM;** with `GTM_ID` empty they stay off even if their IDs are set.

## Alan's answers, 2026-12-09 (tracking and accounts)
- **CCPA:** Summit's yearly revenue is under $26.6 million (Alan). The privacy policy's "doesn't apply" position stands on revenue; check California visitor numbers in GA4 after launch.
- **HighLevel call-tracking numbers:** not yet. Call tracking stays built and off; main line 801-855-8535 everywhere.
- **LinkedIn:** ads to Realtors and other professionals will run eventually; tag stays built, off until the partner ID exists.
- **Microsoft Ads (Bing):** tag built now, off until the UET ID exists.
- **Publishing tag changes:** only Alan, Dillan or Claude at Alan's request.
- **Lead forms:** form pages' CSP now allows `'self'` for connect-src and form-action in the production build (`tools/build-production.mjs`). `LEADS_ENABLED` still false until Alan approves collecting data.
- **Search Console:** URL-prefix property https://summithomeloans.com/ added under Alan's Google login, unverified until launch; verification file `dist/google5e85d35c6ea000be.html`.
- **Realtor agent accounts:** build them (separate session) instead of saying they aren't available.
- **Alan's bio:** keep the original ("In 30 years of mortgage lending…"); the copy team's rewrite (edit 692) is declined.
- **Tag Manager:** Summit container `GTM-NWFKCCML`; Alan and Dillan are administrators (Dillan's invitation pending). Alan approved publishing the GA4 setup (version 2, 2026-12-09, `docs/analytics/gtm-container.json`). `GTM_ID` is set, so GA4 now runs through Tag Manager.
- **Meta pixel:** waiting. Alan doesn't have the current Meta login for Summit yet; `META_PIXEL_ID` stays empty.

## Settled by inference 2026-12-09 (Summit agent accounts)
Alan asked for working accounts. These follow from that and from the legal check. He can overturn any of them. Details: `docs/portal/agent-accounts.md`.
- **Agents sign themselves up;** staff check the license afterward and turn off the account if it can't be confirmed. No rule requires a check first.
- **Two-step sign-in is required** for agents (16 CFR 314.4(c)(5)).
- **Kept:** accounts until closed or 24 months with no sign-in; security log entries 12 months.
- **Still Alan's:** approval to collect agents' data, a host for the portal, who checks licenses and handles lost phones, and the HighLevel token and sender address. Accounts stay off until then.
- **Realtor login is the home for an agent's tools (Alan, 2026-12-09):** each agent gets their own HighLevel sub-account, plus tools from Touradoor and LoanBaseCamp.
  - **Open, Alan's:** who pays for each agent's HighLevel sub-account and any paid or agent-branded Touradoor use. A free CRM for the agent's own business would cover a cost the agent would otherwise pay (12 CFR 1024.14(g)(1)(vi)); policy-notes C1 covers free Summit-branded tools only.
  - No single sign-on seen for Touradoor or LoanBaseCamp (`docs/research/realtor-tools-and-crm.md`), so those open with their own sign-in.
  - **Alan, 2026-12-09:** HighLevel access for agents has no added cost to Summit. Read against the rule the same day: Summit's cost isn't the test. "Thing of value" includes "services of all types at special or free rates" (12 CFR 1024.14(d)), and the promotional exception asks whether the agent would otherwise pay for it ((g)(1)(vi); CFPB RESPA FAQs). Still open: charge agents market price, or offer a limited Summit-branded version free to every agent.
  - **DECIDED (Alan, 2026-12-09): agents' HighLevel access is the free version, available to any agent and not contingent on referrals.** Built as the limited, Summit-branded version offered to him (training, materials, event sign-ups), not a CRM for the agent's own clients. Widening it to a full free CRM goes back to the 12 CFR 1024.14(g)(1)(vi) question.
  - **Alan, 2026-12-09:** finish the Realtor tools page without waiting for the legal check of its wording; make any corrections afterward. The page stays switched off.
  - **Alan, 2026-12-09: Touradoor is free.** No cost to split. Still to confirm: whether any agent can get it free from Touradoor directly, or only through Summit. If only through Summit, agent-branded listing pages are a free service from Summit (12 CFR 1024.14(d), (g)(1)(vi)), the same question as HighLevel. Touradoor stays "not set up" for real agents until confirmed.
  - **Alan, 2026-12-09:** Touradoor is at no cost to agents. Where the free access comes from (Touradoor directly, or only through Summit) is still unanswered.
- **Microsoft Clarity (2026-12-09):** Alan created the project "Summit Home Loans" (ID `zql9mup3ow`) and accepted Microsoft's Additional Terms for financial companies: no GLBA nonpublic personal information, with indemnity. Masking is set to Strict. Not connected: `CLARITY_ID` stays empty and Tag Manager has no Clarity tag. Before connecting: cookies off in Clarity (recommended, Alan to confirm) and no Clarity on the quote tool, Home Plan, calculators, forms or client help.
  - **DECIDED (Alan, 2026-12-09): cookies off, bot detection on, and connect it.** Cookies are off in Clarity. `CLARITY_ID` is set, and `CLARITY_OFF_PATHS` keeps Clarity off the home page and every page with a form, quote tool or calculator, plus client help and Realtor sign-in. The Tag Manager tag is saved in the workspace but **not published**; Alan approves that. Tested on a private copy the same day: it loads on allowed pages with no Clarity cookies, not on the home page or `/mortgage-rates/`, and not after "Turn off".
  - The Clarity settings page shows "Connected" for its own Tag Manager link. Don't use its "Create and publish" button: it publishes at once and skips the page rules.
- **Google business photos (2026-12-09):** the seven office photos and the parking entrance photo were uploaded to the Summit page. The Main Street image is Google Street View with the watermark removed, so it was not uploaded; it needs Summit's own photo.

## Settled by inference 2026-12-09 (full team pass)
From `docs/orchestration/2026-12-09-full-pass.md`, sections 1 and 3. Alan can overturn any of these.
- **City pages in Google at launch (S1):** the short list in item M38, not all 25 cities and 5 counties. More pages can be added later. Alan sees the final list when he approves go-live; `noindex` stays until then.
- **Team profiles in Google (S2):** Alan's only. The rest join as their bios are filled. Nine pages Google can show today can drop out until then, so those bios come first. James Blood's stays out.
- **NMLS numbers under the two homepage partner names (S8):** not added. No rule was cited that requires them.
- **Live quote service (S15):** built and tested on this computer only. Hosting it needs Alan's approval and a change to hard rule 8 in `AGENTS.md`, asked for when the build is ready.
- **Rate sheet approval (S16):** a person approves each sheet at launch. This doesn't change the "learn once, then run free" reading method.
- **Alan's social links (M12):** Facebook, Instagram, YouTube and TikTok are off his team page and out of the search markup, because they're branded "The Mortgage Expert" (hard rule 2; Team #11). LinkedIn stays. They can come back once renamed to Summit.

## Decided 2026-12-10 (Alan, in chat)
- **BlueStep is the home for Summit's tools.** "Reprogram as much as possible to reside in BlueStep. Integrate HighLevel, but use the full power of BlueStep." Getting it right before launch matters more than the launch date. The Summit Home Loans Sandbox (U142185) is the build target; the work follows the BlueStep spec at `C:\Users\Alan\Bluestep-work\.claude\specs\summit-on-bluestep\`. The Render web service for the rate tool and lead endpoint is no longer planned (it was never created). HighLevel stays the CRM, texting and newsletter tool, connected to BlueStep. The public website stays a static site and reads from BlueStep. The Node rate service and portal code stay as the tested reference until their BlueStep versions match them.
- **Collecting personal data is approved (Alan, 2026-12-10, in chat):** "the goal of this site is to collect personal data for lead gen and nurture; this is approved". The BlueStep lead web address (`/b/summit-lead`) is built switched on (`LEADS_ENABLED = true`) and forwards each form to HighLevel. It goes live only when published, which needs Alan's BlueStep sign-in and the publish choice.
