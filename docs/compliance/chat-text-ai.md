# Chat, text messages and AI replies: what each licensed state needs

**Working guide, not legal advice.** Written December 8, 2026; C2 and C3 answered the same day by the legal checker from primary sources. Covers Summit Home Loans LLC (NMLS #1790749) in Utah, Idaho, California, Texas and Florida. Builds on `policy-notes.md` (items E8, E9, C2 and the consent texts there). Nothing here is live: chat, texting and AI replies stay off until Alan approves each one.

## The short version

| Feature | Must have before launch | Biggest risk states |
|---|---|---|
| Live chat (people answering) | Recording and vendor notice shown **before** the first message, with a link to the privacy policy; licensing footer in the chat window | California, Florida (all-party consent wiretap laws) |
| AI chat replies | Everything above, plus "you're talking to AI" at the **start** of every chat; AI limited to education and scheduling; easy hand-off to a licensed loan officer | Utah (licensed-occupation AI rule), California (bot disclosure law), all states (SAFE Act) |
| Text messages | Separate, unchecked, optional SMS consent box; carrier (10DLC) registration; STOP/HELP; quiet hours; no registration needed in TX, UT, ID for opted-in texts (C3) | Texas, Florida (state "mini-TCPA" laws with lawsuits) |
| AI-written texts or AI voice calls | Everything for texts, plus written consent for any artificial or AI voice call; AI texts reviewed by the same limits as AI chat | All states (federal TCPA) |

## 1. Online chat

**Who is in the conversation.** When HighLevel (or its AI provider) receives chat messages as they are typed, plaintiffs argue a third party "intercepted" them. California's Invasion of Privacy Act and Florida's Security of Communications Act require consent from everyone in the conversation, and chat-widget suits are active, mostly in California. Utah, Idaho and Texas are one-party-consent states, so Summit's own consent covers them, but the site can't tell where a visitor is, so build to the California and Florida standard everywhere.

What counts as good consent, based on the cases so far:
- Shown **before** the visitor types, not buried in a footer.
- Names what happens: the chat is recorded, and it is handled by Summit's chat provider and, for AI, its AI provider. A generic "may be recorded" has been called too vague.
- The visitor takes an action that shows agreement (clicking "Start chat" under the notice).

**Verdict, December 8, 2026 (C2): RESOLVED WITH SAFE PRACTICE.** Prior, express consent from the visitor satisfies California (Penal Code 631/632, which the Ninth Circuit reads to need *prior* consent: Javier v. Assurance IQ, 9th Cir. 2022) and Florida (934.03(2)(d): all parties "have given prior consent"). The earlier draft notice was close; it is sufficient once (a) it appears before the box opens and (b) the vendor and AI roles are stated plainly. The chat opening message alone is not enough, because it shows after the chat has started. California's SB 690 (effective Jan. 1, 2027) doesn't change this: it limits only pen-register suits, not chat wiretap claims.

Final pre-chat notice (above the Start chat button):
> Before you start: this chat is recorded and saved. Our chat provider, HighLevel, receives and stores your messages, and when our automated assistant replies, an AI provider reads your messages to write the reply. Our team may read the chat too. See our [privacy policy](/privacy-policy/#who-we-share-with) for who handles chats and how long we keep them. By selecting Start chat, you agree to this. Please don't share your Social Security number or account numbers.

Conditions (if any one can't be met, it goes back to counsel):
1. The message box stays disabled until Start chat is clicked, and the widget sends nothing before that: no typing previews, keystroke capture or session replay.
2. The privacy policy names the AI provider at launch.
3. Each acceptance is logged with the transcript: time, page, notice version.
4. The vendor contract bars HighLevel and the AI provider from using chats for their own purposes, including training (policy-notes item 9).
5. The opening message (AI disclosure, policy-notes) still shows as the first message.

**Mortgage rules that follow the chat.**
- Chat replies are advertising. Any rate, payment or term mentioned needs the full Regulation Z disclosure, so the simplest rule is: chat never quotes rates or payments.
- Show "Summit Home Loans LLC · NMLS #1790749 · Equal Housing Opportunity" and a link to NMLS Consumer Access in the chat window.
- Only a licensed loan officer may take an application or offer or negotiate loan terms. Chat collects contact details and a question, then hands off.
- GLBA privacy and the FTC Safeguards Rule apply to anything a borrower shares: HighLevel needs to be on the vendor list, with chat deletion after 12 months (item 32) and staff access limited.
- Privacy laws: Texas and Utah exempt GLBA-covered financial institutions; California's privacy law applies only above its size thresholds, but the privacy policy already gives the California notice, which is the safe choice. Florida's privacy law reaches only very large companies.

## 2. AI replies (chat or text)

- **Utah.** Mortgage lending is a state-licensed occupation. Under the 2025 amendments to Utah's AI law, a licensed business must clearly disclose generative AI at the start of a "high-risk" interaction (one that collects financial information or gives personalized financial guidance). Disclosing AI at the very start of every chat also gives Summit the law's safe harbor. Summit's opening message already does this (policy-notes E8).
- **California.** The bot disclosure law (Business and Professions Code 17940) bars using a bot to encourage a sale without clearly saying it's a bot. The same opening message covers it.
- **Texas.** The 2026 AI law (TRAIGA) puts disclosure duties on government agencies and health care, not on lenders, but Texas deceptive-practices law still applies. Same opening message.
- **Idaho, Florida.** No AI-specific disclosure law that applies to Summit found; federal rules still apply.
- **Federal (all states).** The FTC treats passing a bot off as a person as deceptive. The CFPB has warned lenders that chatbots must give accurate answers, recognize when someone is disputing or asking for help, and hand off to a person. Fair lending laws apply to what the AI says: it must never steer anyone by neighborhood, age, family status or similar.

Limits to build into the AI (system instructions and a test set):
1. Opens with the AI disclosure; answers "are you a person?" truthfully every time.
2. Education, documents checklists, hours and scheduling only. No rates, payments, approvals, eligibility decisions or "you'll qualify."
3. Never asks for SSN, date of birth, account numbers or income documents.
4. Hands off to a person on request ("person"), on complaints, disputes, hardship or any question about a specific loan.
5. Logs every chat and is reviewed monthly by a licensed loan officer for the first 90 days.

## 3. Text messages

- **Consent.** Marketing texts need prior express written consent: the separate, unchecked, optional checkbox already drafted in `policy-notes.md` ("Text messages"). Replies to a question the person asked by text are fine without it, but don't add marketing to them.
- **Carrier registration.** HighLevel texting (LC Phone) needs 10DLC brand and campaign registration. Carriers check that the form shows the consent text and that the privacy policy says mobile numbers and SMS consent are never shared with third parties for their marketing. Add that sentence to the privacy policy before registering.
- **Opt-out (checked 2026-12-08).** FCC amendments effective November 25, 2026 (91 FR 67214; 47 CFR 64.1200(a)(10)-(12)) let a sender designate a reply text as its exclusive opt-out method if every text discloses it. Summit's setup: every marketing text ends "Reply STOP to opt out"; the system treats stop, quit, end, revoke, opt out, cancel and unsubscribe as opt-outs; an opt-out from a marketing text stops all marketing texts and calls; one confirmation text within 5 minutes, no marketing in it; honor at once (the rule allows up to 10 business days). Belt and braces: also honor a clear opt-out by phone or email.
- **Quiet hours.** Send only 8 a.m. to 8 p.m. in the recipient's time zone, and no more than 3 marketing texts in 24 hours on the same subject: Fla. Stat. 501.616(6), which applies even to sellers otherwise exempt (501.604 opening clause). Both also cover the federal 8 a.m. to 9 p.m. limit.
- **Texas, Utah, Idaho registration:** answered below (C3). No registration is needed for Summit's planned texting.

### C3. Telephone-solicitation registration — verdicts, December 8, 2026

**Texas: RESOLVED WITH SAFE PRACTICE. No registration for marketing texts sent only to people who checked Summit's text-consent box.**
- **Law.** Chapter 302 now covers "a call or other transmission, including a transmission of a text" (Bus. & Com. Code 302.001(7)), and "telephone call" takes the ch. 304 meaning (302.001(6-a)), which excludes a transmission to a mobile number where the customer "has agreed… to receive the transmission" (304.002(10)(C)). Registration otherwise costs $200 plus a $10,000 security (302.106, 302.107).
- **AG Opinion KP-0540 (Nov. 23, 2026, RQ-0626-KP, to Secretary of State Robert S. Howden).** Holds that "call" means "telephone call", so a consent-based text meeting 304.002(10)(C) is not a "telephone solicitation" under ch. 302 and not a "telemarketing call" under ch. 304. It assumes consent was not obtained by deceptive means, declines to rule on any particular business, and its summary speaks of "ad-based telephone service" senders, so the fit for a lender rests on the opinion's reasoning and question (businesses texting consumers who signed up), not its last sentence. AG opinions persuade courts but don't bind them.
- **November 2025 settlement.** *Ecommerce Marketers Alliance, Inc. d/b/a Ecommerce Innovation Alliance, Flux Footwear, LLC and Stodge Inc. d/b/a Postscript v. State of Texas, Ken Paxton and Jane Nelson*, No. 1:25-cv-01401-RP (W.D. Tex.). Joint motion to dismiss without prejudice filed Nov. 6, 2025; order entered Nov. 17, 2025 (Dkt. 27, as cited in KP-0540). Terms in the order: the AG reads "call" in ch. 302 as "telephone call" under 304.002, so businesses running consent-based text programs "are specifically exempted from Chapter 302" and need not register; each side bears its own costs. Law-firm reports add that the Secretary of State agreed to request an AG opinion (it did, Dec. 17, 2025; answered by KP-0540).
- **Exemptions checked (ch. 302 subchapter B, 302.051–.061).** None names mortgage lenders. Best fit: 302.053(4), "a supervised financial institution", defined in 302.001(6) to include a "consumer finance lender… or other financial institution that is subject to supervision by an official or agency of this state"; a mortgage company licensed and examined by SML has a strong argument, but no opinion or case confirms it. 302.058(2): a person "soliciting business from a former or current customer" that "has operated under the same business name for at least two years" (covers past borrowers only; KP-0540 n.4 notes it without ruling). 302.059(1) (sale finished face to face) and 302.061 (isolated transaction) don't fit routine texting. Burden of proving any exemption is on Summit (302.051).
- **Chapter 304 (Texas no-call list):** consent-based texts fall outside it (KP-0540), and calls within an "established business relationship" (304.002(4), 304.004(2)) are excluded.
- **Practice (conditions):** text marketing only to numbers with a stored checkbox consent; no bought leads, cold texts or cold calls to Texas numbers; keep consent records 5 years; calls only to people who asked to be contacted. If Summit ever wants outbound marketing without that consent, it goes back to counsel (register, or rely on 302.053(4)).

**Utah: RESOLVED. No registration.** Utah's Telephone Fraud Prevention Act (renumbered Utah Code 13-26-101 to -108, effective May 6, 2026) defines "telephone solicitation" as a sale agreed and paid for over the phone, a phone-induced appointment that leads to a sale, a premium offer, or "an unsolicited telephone call" (13-26-101(13)). Texts sent to people who opted in are not unsolicited, and a mortgage isn't agreed and paid over the phone. Separately, 13-26-104(2)(a) exempts a "broker, agent, dealer, or sales professional licensed in this state" soliciting within its license, and (2)(h) previous customers. Even exempt sellers must follow 13-26-106 and -108 (no false statements, no misleading omissions, no claims of state approval). Utah's separate no-call and autodialer law (13-25a) was not re-read.

**Idaho: RESOLVED. No registration.** Idaho Code 48-1004(1)(a) requires telephone solicitors to register with the Attorney General, but 48-1005(1)(d) exempts a person whose business is licensed by a federal or Idaho agency that can revoke the license (other than the Secretary of State). Summit's Idaho mortgage license from the Department of Finance qualifies. Also, "telephone solicitation" means an "unsolicited telephone call" (48-1002(11)(a)), which consent-based texts are not. Idaho's unlawful-acts rules (48-1003: no misleading statements, no caller-ID blocking) and no-call list (48-1003A; established-relationship exception) still apply.
- **AI voice.** An AI or artificial voice in a call counts as an "artificial voice" under the TCPA and needs prior express written consent for marketing.

## For counsel

Nothing open as of December 8, 2026 (C2 and C3 answered above). Back to counsel only if a condition listed under C2 or C3 can't be met.

## Sources

Checked December 8, 2026 unless noted.
- Tex. Bus. & Com. Code ch. 302: https://tcss.legis.texas.gov/resources/BC/htm/BC.302.htm ; ch. 304: https://tcss.legis.texas.gov/resources/BC/htm/BC.304.htm
- Tex. Att'y Gen. Op. KP-0540 (Nov. 23, 2026): https://www.texasattorneygeneral.gov/sites/default/files/opinion-files/opinion/2026/kp-0540.pdf ; request RQ-0626-KP: https://www.texasattorneygeneral.gov/requests/ken-paxton/rq-0626-kp
- Ecommerce Marketers Alliance v. Texas, No. 1:25-cv-01401-RP (W.D. Tex.), proposed order filed Nov. 6, 2025 (Dkt. 26-1): https://www.consumerfinancialserviceslawmonitor.com/wp-content/uploads/sites/880/2025/11/Ecommerce-Marketers-Alliance-v.-State-of-Texas-Proposed-Order.pdf (signed order Dkt. 27, Nov. 17, 2025, as cited in KP-0540; not opened)
- Texas Secretary of State FAQ on registration (says consent-based texters need not file): https://www.sos.texas.gov/statdoc/faqs3400.shtml — page did not load for the checker (404/redirect); content known only from search snippets.
- Utah Code 13-26 (effective 5/6/2026): https://le.utah.gov/xcode/Title13/Chapter26/13-26.html
- Idaho Code 48-1002, -1004, -1005: https://legislature.idaho.gov/statutesrules/idstat/title48/t48ch10/
- 47 CFR 64.1200 (eCFR, current to 2026-12-01): https://www.ecfr.gov/current/title-47/chapter-I/subchapter-B/part-64/subpart-L/section-64.1200 ; FCC amendments, 91 FR 67214 (Oct. 26, 2026, eff. Nov. 25, 2026): https://www.federalregister.gov/documents/2026/10/26/2026-21821/enhancing-the-ability-of-consumers-to-control-the-robocalls
- Fla. Stat. 501.059: https://www.flsenate.gov/Laws/Statutes/2026/501.059 ; 501.616: https://www.flsenate.gov/Laws/Statutes/2026/501.616 ; 501.604: https://www.flsenate.gov/Laws/Statutes/2026/501.604 ; 934.03: https://www.flsenate.gov/Laws/Statutes/2026/934.03
- Javier v. Assurance IQ, No. 21-16351 (9th Cir. May 31, 2022) (summary): https://www.troutman.com/insights/ninth-circuit-rejects-retroactive-consent-for-recording-website-users/
- California SB 690 (2026) (summaries): https://www.morganlewis.com/pubs/2026/10/california-eliminates-private-right-of-action-under-cipas-pen-register-and-trap-and-trace-provision ; https://www.goodwinlaw.com/en/insights/publications/2026/09/alerts-technology-cldr-california-curbs-cipa-pen-register-suits
- Earlier: Utah SB 226 (2025): https://le.utah.gov/Session/2025/bills/enrolled/SB0226.pdf ; chat wiretap litigation, 2026: https://btlaw.com/en/insights/alerts/2026/cipa-ecpa-website-tracking-privacy-litigation-in-2026
