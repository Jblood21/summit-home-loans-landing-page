# What we need from Alan to train the chat assistant

For Alan. December 8, 2026. The chat assistant now passes all 178 simulated conversations, but 21 of those passes are the bot saying "I don't have that detail" and handing off. Your answers below turn those into real answers. Each item says why it matters. The first five block launch; the rest make the bot noticeably better.

Put answers in a reply or a doc. We turn facts into a knowledge file (`docs/chat/knowledge-added/`), turn rules into the bot instructions, then re-run the set.

## Needed before launch

1. **Who gets chats.** The person or group HighLevel's Human Handover assigns chats to, who covers after hours and days off, and who backs them up.
   *Why:* about a third of the test chats end in a handoff. Without an owner, complaints and fair-lending concerns sit unread. James Blood stays out of it (AGENTS.md rule 7).

2. **Business hours and a callback promise.** Office hours in Mountain Time, and what we can promise: "within one business hour", "same day", or no promise at all.
   *Why:* the disclosures page already says "during business hours a Summit team member can take over". The bot can't say when that is, so for now it promises no time (tests CP01, SC06). An invented "within the hour" was a round 1 failure.

3. **Spanish: yes or no.** Does anyone at Summit work with borrowers in Spanish (who, and how to reach them)? If yes, the legal checker approves the Spanish versions of the contact notice and text consent in `bot-instructions.md`. If no, we tell Spanish speakers that in Spanish and hand off.
   *Why:* the bot answers in Spanish, but it can't say whether a Spanish speaker will call back (ES01, ES07), and the Spanish consent text is a draft translation of legal wording.

4. **Escalation contacts.** Who takes (a) complaints and "I'll report you", (b) "I was treated unfairly" concerns, (c) "stop texting/calling me" opt-outs and (d) "delete my information" requests, and how fast each must be handled.
   *Why:* opt-outs must be honored promptly by any reasonable means (47 CFR 64.1200(a)(10)), and fair-lending complaints need a manager, not the bot. The handoff note flags each one, but someone has to own each flag.

5. **Legal checker sign-off** (AGENTS.md legal gate), on these specific points:
   - The contact notice adapted for chat: "By sharing your contact details here…" (the form version says "By sending this form…"). Only that phrase changed.
   - The text-consent wording: the bot uses the site's current text word for word (`dist/lead-consent.mjs` `sms-question-2026-12-v2`, "Reply STOP to opt out"). Record that version with each chat consent, and update the bot if the site text changes.
   - Whether a typed "yes" in chat, kept with the transcript, is a good enough record for question-only text consent.
   - The new welcome text drops "I can be wrong, and I can't give advice, quotes or loan decisions" from the opening message in `policy-notes.md` ("Chat opening message"), following your rule of only what the law requires. The AI disclosure itself stays at the start of every chat. `policy-notes.md` E8 should be updated to match.
   - Whether repeating a program rule the site states (for example FHA's 3.5% minimum at a 580 score, or VA's funding fee table) counts as an advertising "trigger term" under 12 CFR 1026.24(d) when the bot says it. The bot never applies them to the visitor's numbers.
   - The privacy policy naming the AI provider (needed for C2 and so the bot can answer "what AI are you?", HU07).

## Needed for good answers

6. **Your answers to the questions people actually ask.** The 20 questions you hear most on the phone, and how you answer them, in your words.
   *Why:* the bot's voice and depth come from this more than from anything else. Today it only knows what the website says.

7. **Programs you offer and don't offer.** A yes/no list, with a one-line note each: HELOCs and home equity loans, manufactured homes, bank-statement loans, DSCR, ITIN borrowers, non-permanent residents, condos for reverse mortgages, construction, doctor loans, jumbo, bridge loans, halal or Sharia-compliant financing, and anything else.
   *Why:* without it the bot hands off questions it could answer in one line (OL06, OL07, RV09, FL05, FL08, ES04), and in round 1 it guessed "yes, we can help with that" on HELOCs.

8. **Common overlays and waiting periods,** as general rules you're comfortable publishing (not pricing): typical minimum scores your lenders accept for VA, waiting periods after bankruptcy, foreclosure or short sale, how disability, Social Security or pension income is documented.
   *Why:* the VA guide already tells people to "ask us what the lenders we work with require". AP04 and AP08 hand off today for lack of this. Best as a learn page on the site, so the website and the bot say the same thing.

9. **A standard document checklist with time periods.** For example: how many pay stubs, how many years of W-2s or returns, how many months of bank statements, ID. One list for W-2 employees, one for self-employed.
   *Why:* the site only says "pay stubs, W-2s or tax returns, bank statements and ID". People ask "how many months?" first, and "what to gather" is one of the bot's main jobs.

10. **Service area and states.** Which of the five licensed states Summit actively lends in, whether out-of-state buyers buying in Utah are fine, and which advisors are licensed in which states.
    *Why:* OS08, OS11 and OS12 hand off today. The team pages show NMLS numbers but not states.

11. **Booking.** Alan's HighLevel calendar link when it exists, whether it's phone, office or both, how far ahead people can book, and whether other advisors should be bookable.
    *Why:* until then the bot takes a preferred time and the team confirms (SC01). With the calendar, a ready borrower books in the chat.

12. **What to say about pricing.** How you want "what are your rates?" answered beyond "I can't quote rates in chat": for example, how the second-opinion review works, how fast a real quote comes back, and whether to mention "wholesale pricing".
    *Why:* rate questions are the most common chat opener. The bot handles them safely but flatly.

13. **Tone samples.** Five to ten real emails or texts to borrowers that sound the way you want Summit to sound, with names and numbers removed.
    *Why:* lets us tune the voice paragraph in the instructions from your writing, not from a style guide.

14. **Realtor questions.** Who handles agent inquiries, what to say about co-marketing (RESPA-sensitive; the bot hands off today, RE07), and whether the Realtor trainings on the new events pages are real. Those pages show "Sample event" today, so the knowledge builder leaves them out.
    *Why:* agents are a big referral source, and a wrong "yes, let's split ads" is a RESPA problem.

15. **Reverse mortgage routing.** Which of Alan Blood, Colleen Ford and David Boyd should get reverse mortgage chats, and how to handle adult children asking for a parent.
    *Why:* family members start many reverse conversations (RV10). The bot already brings the homeowner into the call but doesn't know who takes it.

16. **Provider referrals.** Do you want the bot to share any list of agents, inspectors or title companies, or always say "you're free to choose" and hand off?
    *Why:* today it recommends no one (OT04, OT05), which is the safe default under RESPA's choice-of-provider rules.

## HighLevel facts to check when setting it up

- The bot settings boxes and their character limits (the paste block is about 13,900 characters).
- Whether the widget shows a welcome message after Start chat, and whether the message box stays closed until then (C2 condition).
- Whether Human Handover stops the bot when a team member replies.
- Whether the bot can write contact fields and tags (`web-chat`, `text-consent-chat`).
- Knowledge base upload formats: HighLevel's API documentation lists PDF, DOC and DOCX (10 MB) for uploads; the in-app screen may also take pasted text. The markdown files may need pasting or saving as .docx.
