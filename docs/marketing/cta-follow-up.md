# Every button, and what happens after someone clicks it

For Alan. December 8, 2026. Written by `summit-growth-marketer` and `summit-highlevel-integrator` together. **Nothing here is live, and no site file was changed.** This is the plan for how each button and option on the site leads to a natural next step, so a visitor keeps moving: numbers → talk → apply → pre-approval → under contract → closed → review and referral.

Alan's request (Dec 8): "every button / option should have a follow up strategy that feels natural to the user but keeps them moving down the sales funnel." Also: "Pick a time to talk" will link to Alan's HighLevel booking calendar (link not provided yet).

Builds on, and does not repeat:
- `docs/crm/highlevel-setup.md`: fields, tags, pipelines, workflows W1 to W6.
- `docs/crm/highlevel-opportunities.md`: W7 to W13, calendar, LC Phone, chat, reviews.
- `docs/marketing/nurture-sequences.md`: Sequences A to L (message drafts).
- `docs/research/lead-gen-review.md`: capture points and form shapes.
- `dist/lead-consent.mjs`: the only consent wording used below. Any wording not in that file is marked **NEW WORDING** and goes to `summit-legal-checker` first.

How to read each section: one table per button with the same seven rows. "On screen right after" is the copy the visitor sees after they act, in Alan's voice. Anything in [brackets] is a fact Alan supplies; nothing in brackets is invented.

---

## The funnel and the HighLevel pipeline

| Funnel step | Borrower leads stage (`highlevel-setup.md` §4) | What moves them in | What moves them on | Sequence |
|---|---|---|---|---|
| Numbers | (no opportunity yet) | Quote tool, Home Plan, guides, PDFs | A form, a call, a booking or an application | none, or W2/W3 for email-me |
| Talk | New web lead → Contacted | Any form, a call, chat | First real conversation | A (not reached), W6 alert |
| Talk, booked | Consult booked | Booking calendar | Consult held | B |
| Apply | Application started (ARIVE) | ARIVE link, or advisor sends it after the call | Application finished and reviewed | W14, W15 (new, below) |
| Pre-approval | Pre-approved | Advisor issues the letter | Accepted offer | C (quoted, if a quote went first), D |
| Under contract | Under contract | Contract received | Funded | E |
| Closed | Closed won | Funded and recorded | 31 days | F; W12 review request if staff add `sh_review_request` |
| Review and referral | Closed won + tag `sh_past_client` | Day 31 | A new loan or a referral | G |
| Not now | Lost (not ready / no response) | Advisor or sequence close-out | They come back | H |

Realtors use the Realtor partners pipeline: New agent → Intro meeting → Tools set up → First referral → Active partner → Dormant (Sequence L).

## Speed-to-lead standard (fill in the brackets)

| Situation | Who | By when |
|---|---|---|
| New web lead in business hours | [lead responder, named person] | Call within 5 minutes. HighLevel alerts Alan as backup at minute 5 if the stage hasn't moved (W6). |
| New web lead after hours | [lead responder] | Call at 9:00 next business day. The on-screen message and A0 email say so. |
| Booked call | Alan | At the booked time. Alan calls the borrower, not the other way round. |
| Application started in ARIVE | Alan (the link is his) | Review within [1 business hour] in business hours; call within [the same business day]. |
| Realtor sends a buyer | [lead responder] | Call the buyer within [one business hour]. |
| Missed inbound call | [lead responder] | Call back within 5 minutes in business hours. |

Business hours: **[Alan to provide, e.g. Mon–Fri 8:30–5:30 MT, Sat by appointment]**. James Blood is never the assignee for bookings and never signs a booking or sales message (AGENTS.md rule 7).

## Rules that apply to every row below

- A person makes the first contact. Automation confirms, reminds and fills gaps.
- No rates, APRs, payments, down-payment amounts or percentages in any automated message or on-screen follow-up. The quote tool's numbers stay labeled sample on screen and on every PDF; never call them real or live.
- Texts about their question need `consent-sms` (the `sms_question` box). Appointment, document and loan texts need `consent-sms-loan` (the `sms_loan_updates` box). Neither box covers marketing, so every marketing text runs as email. No texts to agents until they have their own consent text. Texts 8 a.m. to 8 p.m. recipient time, at most 3 in 24 hours, start "Summit Home Loans:", end "Reply STOP to opt out." Texting needs LC Phone and 10DLC first (`highlevel-opportunities.md` #3).
- Every sequence stops on: a reply, a booking, a stage change, any opt-out word on any channel, or `sh_followup_stop`. A stage change starts the next stage's sequence.
- Every email carries the footer and "why you're getting this" line from `nurture-sequences.md`.

---

## 1. Hero: "Get my numbers" → the quote tool (`#rate-quote`)

The main button. The visitor wants to see what a loan might cost before talking to anyone. The tool gives them sample numbers; the follow-up job is to turn a sample into an actual quote from a person.

### 1a. Today (capture off)

| | |
|---|---|
| **Visitor wants** | A feel for payment and cash to close, without giving a name. |
| **On screen right after** | The sample comparison (labeled sample, as now). Under the result actions, one line, no form: "These are sample numbers. For an actual quote on this same loan, call 801-855-8535 or pick a time to talk. Ready now? Start your application." The three links: `tel:`, the booking link (phone until the calendar is live), the ARIVE link. |
| **Captured / consent** | Nothing. No consent needed. |
| **HighLevel** | Nothing. |
| **Who acts** | Whoever answers 801-855-8535. |
| **Next funnel step** | Talk (call or booking) or Apply. |
| **Stop** | n/a |

Result actions today:

| Button | Visitor wants | On screen right after | Captured | Next step offered |
|---|---|---|---|---|
| Download comparison PDF | Something to keep or show a spouse | The PDF downloads; its footer already says sample. On screen: "Your PDF is downloading. It shows sample numbers. When you want an actual quote on the same loan, call us or pick a time." | Nothing | Pick a time / Call |
| Edit my options | Try another loan or price | Back to the inputs, values kept. No message. | Nothing | Same result block |
| Call Summit for an actual quote | A person and a real quote | Phone dials. See section 4 for what happens when the call is missed. | Nothing until the call | Talk → Apply |

### 1b. Once lead capture is on: "Send me my numbers"

Two built-or-specified paths. Recommend showing **one** block, path B, with path A as a quiet "Just email me this comparison" link under it.

**Path A, "Email me this comparison" (built, `email_comparison`, off).** Email only, no phone field. Good for the visitor who isn't ready to talk.

**Path B, "Send my scenario to Summit" (specified in `lead-gen-review.md` change 5, not built).** First name, phone or email, optional SMS box; the wizard's inputs ride along. Needs a new `quote_send` entry in `dist/lead-forms.mjs` and the server field map. No new consent wording: it reuses `contact_notice` and `sms_question`.

| | Path B: Send my scenario (recommended) | Path A: Email me this comparison |
|---|---|---|
| **Visitor wants** | An actual quote on the loan they just built, without retyping it. | A copy of the sample to look at later. |
| **Block copy (before)** | "These are sample numbers. Want an actual quote on this same loan? Send us this scenario and [advisor first name] will price it and call you to go over it. You won't have to type anything twice." | "Just want a copy? Email me this comparison." |
| **On screen right after** | "Thanks, [first name]. [Advisor first name] has your scenario and will call you from 801-855-8535 [within a few minutes / by 9:00 tomorrow morning]. Can't talk then? Reply to the email we just sent with a better time. Want to skip ahead? Pick a time to talk." | "Sent. Check your inbox for your sample comparison. It shows sample numbers only. When you want an actual quote, reply to that email or pick a time to talk." |
| **Captured** | First name, phone and/or email, purpose, occupancy, first-time, ZIP, county, property type, price, down payment, credit band, term, loans compared; consent versions; first-touch source. | First name, email, the same scenario inputs (no phone). |
| **Consent** | `contact_notice` (contact-2026-12-v1), required notice; `sms_question` (sms-question-2026-12-v2), optional box. | `comparison_email` (comparison-email-2026-12-v1, **draft, counsel review**), required box, the only one on the form. |
| **HighLevel** | Contact upsert; tags `web-lead`, `web-quote-wizard`, `sh_scenario_sent`, `purchase`/`refinance`, `first-time-buyer` if yes; opportunity Borrower leads / New web lead; W6 alert at 0 min; Sequence A (A0 at 0 min, call, A1 at +5 min if missed and SMS consent, A2 day 1, A3 day 2, A4 day 4 with the purpose swap, A5 day 8). | Tags `web-lead`, `web-quote-wizard`, `sh_email_rate_comparison`, `consent-email-only`; opportunity New web lead; W3 (message 0 now, follow-ups day 2 and day 7); internal note to the advisor. No W6 call alert, because no phone and no request to be called. |
| **Who acts** | [Lead responder] calls in 5 minutes; the advisor sends a dated written quote by email after the call (never automation). | Advisor reads the W3 note; one personal email on day 2 if no reply ("Want me to price this one for real? Reply with a good time"). |
| **Next funnel step** | Quote sent → tag `sh_quoted` → Sequence C → apply. | Reply or booking → Path B treatment. |
| **Stop** | Contacted, reply, booking, opt-out, day 8 close-out (Lost: no response → Sequence H at day 30). | Reply, booking, unsubscribe, after follow-up 2. |

New copy needed: an A4 swap row for `web-quote-wizard` ("Your scenario's still saved with us. Want me to price it?"), for `nurture-sequences.md`.

---

## 2. Hero: "Ready to get started?" → ARIVE application

Link: `https://summit.my1003app.com/103895/register` (Alan's own originator link). The visitor leaves the site. Everything after the click happens in ARIVE.

### What each system can and can't see

| | Can see | Can't see |
|---|---|---|
| **The Summit site** | That the link exists. With analytics on (not approved yet), a `click_apply` count. | Whether they started, finished or quit. Anything they typed. |
| **ARIVE** | The registration (name, email, phone) and every answer saved, under Alan's originator ID. | Where they came from on the site (no source or UTM passes; never put personal data in the link). Anything they did on the site before. |
| **HighLevel** | Nothing from ARIVE until a connector exists. Alan decided ARIVE milestone automation is wanted (`alan-decisions.md`); recommended route is a Summit-owned Zapier account. | Started, abandoned or submitted applications, until that connector or a person adds them. |

So until the connector exists, **a person bridges the gap**: Alan (or whoever he names) checks ARIVE for new registrations [twice each business day, 10:00 and 3:00] and adds each one to HighLevel.

### The flow

| | |
|---|---|
| **Visitor wants** | To get going without a phone call first. |
| **On screen before the click** (card helper, replaces "Start your secure application online.") | "Start your secure application online. Alan sees it as soon as you finish and calls you [the same business day]." Under the card row, a small line: "Rather start it together on the phone? Pick a time to talk." **Content gate** (wording change). |
| **On screen right after** | ARIVE's own screens. Summit can't add a message there. What ARIVE shows on finish: [check in ARIVE]. |
| **Captured / consent** | Captured by ARIVE, under ARIVE's own registration terms, not Summit's site consent. **Legal item L1**: what ARIVE's registration lets Summit do (calls, emails, texts). Until cleared: calls and email about their application only; no texts unless they ticked an SMS box on a Summit form or texted first. |
| **HighLevel (manual now, synced later)** | Contact upsert by email (catches people who also filled a site form); source "ARIVE application"; tag `sh_arive_started`; opportunity moved or created at **Application started (ARIVE)**. **W14 (new):** trigger tag `sh_arive_started` → internal SMS + email to Alan "Application started: {{contact.first_name}}. Review in ARIVE." → task due [1 business hour] → If tag `sh_arive_submitted` not added within 24 hours, add `sh_arive_incomplete` (runs W15). Never sends a message to the borrower by itself. |
| **Who acts** | Alan reviews the file and calls. Reverse or out-of-state applications: Alan reassigns in ARIVE and HighLevel to the licensed advisor for that state or the reverse advisor. |
| **Next funnel step** | Application reviewed → documents requested → Pre-approved (Sequence D) or a quote first (Sequence C). |
| **Stop** | Submitted (`sh_arive_submitted`), stage Pre-approved, opt-out, or W15 close-out. |

### W15 (new): started but didn't finish

Trigger: tag `sh_arive_incomplete`. Everything is about their own application, so it runs on email and calls; a text step runs only with `consent-sms-loan`.

| When | What | Who |
|---|---|---|
| Same business day | Call. Voicemail: "Hi [first name], it's Alan Blood at Summit Home Loans. I saw you started your application. If something on it stopped you, call me back at 801-855-8535 and we'll finish it together." | Alan |
| Day 1, 10 a.m. | Email W15-1 (below) | Automated, signed by Alan |
| Day 2 | Second call | Alan |
| Day 2, 5 p.m. | Text (R), only with `consent-sms-loan`: "Summit Home Loans: Hi {{contact.first_name}}, it's Alan. Want help finishing your application? Reply with a good time and I'll call. Reply STOP to opt out." | Automated |
| Day 5 | Email W15-2 | Automated |
| Day 10 | Close-out email (Sequence A5 wording, "your application" for "your question"); Lost (not ready) → Sequence H at day 30 | Automated |

**W15-1. Email, day 1**
Subject: Want a hand finishing your application?
Preview: Most people stop at the same spot. It's an easy fix.

> Hi {{contact.first_name}},
>
> I saw you started your application with Summit but didn't get to the end. That happens a lot, usually at the income or assets questions.
>
> You can pick up where you left off here: [ARIVE sign-in link]. Or reply with a good time and I'll call you and we'll finish it together. You won't lose anything you already entered. [check in ARIVE that saved answers keep]
>
> Alan Blood, Summit Home Loans, NMLS #103895, 801-855-8535 · [Footer]

**W15-2. Email, day 5**
Subject: Is now not the right time?
Preview: That's fine. Tell me and I'll stop.

> Hi {{contact.first_name}},
>
> Your application is still saved. If the timing's off, reply "later" and I'll check back in a couple of months instead. If something on the application didn't make sense, tell me what, and I'll fix it or call you.
>
> Alan Blood, Summit Home Loans, NMLS #103895, 801-855-8535 · [Footer]

### After a finished application

Within [the same business day]: Alan calls ("I have your application. Here's what I need from you next."), then sends the documents list by email from ARIVE or HighLevel (one, not both). Stage stays Application started until the letter issues. If ARIVE sends its own "application received" notice, HighLevel sends no duplicate (`nurture-sequences.md` Sequence E rule).

---

## 3. Hero: "Pick a time to talk" → Alan's HighLevel calendar

### 3a. Today (phone)

Behaves exactly like "Call Summit" (section 4). Helper line now: "Call 801-855-8535 and we'll set a time that works." Keep it until the calendar link exists.

### 3b. With the calendar

Alan-only personal calendar (`highlevel-opportunities.md` #2). Two ways to place it; **recommend B**:
- A. Link straight to the HighLevel-hosted booking page. No site work, but the visitor leaves the site and the thank-you page is HighLevel's.
- B. Embed it on a Summit page (`/booking-preview/` replaced, launch decision D4), redirect to a Summit `/booked/` thank-you page. Needs the embed's hosts in that page's CSP and `FRAME_HOSTS`. Keeps Summit's look, and the `/booked/` page can show the next step.

Hero helper line becomes: "Pick a 20-minute time by phone [or at our Kaysville office]. Rather call now? 801-855-8535." **Content gate.**

| | |
|---|---|
| **Visitor wants** | A set time with a person, without phone tag. |
| **Pre-call question form** (the calendar's form) | First name, email, phone (required for a phone call), "What do you want to talk about?" (Buying / Refinancing / Reverse mortgage / A quote I have / Something else), "When are you hoping to move or close?" (Next 30 days / 1–3 months / 3–6 months / Just planning), "Working with a real estate agent?" (Yes / Not yet), "Anything you want Alan to look at first?" (optional, short). Never SSN, date of birth, income or account numbers. Consent shown exactly from `lead-consent.mjs`: `contact_notice` text and the `sms_question` and `sms_loan_updates` boxes, unticked. |
| **On screen right after** (`/booked/`) | "You're set, [first name]. Alan will call you at [number] on [day] at [time]. We just emailed you the details and a link to change the time. If you have a quote or Loan Estimate from another lender, reply to that email with it [or use the secure upload link] so Alan can look before the call. Want to get a head start? You can start your application now, or build your Home Plan." |
| **Captured / consent** | Form fields straight from the iframe to HighLevel (not through `/api/lead`). `contact_notice`; `sms_question` and `sms_loan_updates` optional. Appointment texts need `sms_loan_updates`, which names appointments. |
| **HighLevel** | Calendar adds tag `web-booking`. **W10** (opportunities doc): trigger Customer booked appointment → create or move opportunity to **Consult booked**, assign Alan → B1 confirmation email at 0 min (plus text if `consent-sms-loan`) → 24 h before: reminder email → 2 h before: B2 text (`consent-sms-loan` only; otherwise a short email) → appointment time. Answers to the topic question set tags `purchase` / `refinance` / `reverse` / `quote-review`, so the right swap copy runs later. |
| **Who acts** | Alan reads the answers the morning of the call (task created by W10 at 8:00 that day: "Prep: {{contact.first_name}}, {{topic}}"). Alan calls at the booked time. |
| **Next funnel step** | Consult held → W16 recap with the application link → Apply. |
| **Stop** | Held, cancelled, rebooked (restarts W10), opt-out. |

### No-show recovery

Alan marks the appointment "no-show" in HighLevel (or W10 does it if Alan doesn't mark "showed" within 30 minutes; check the status trigger exists).

| When | What | Channel |
|---|---|---|
| At the booked time + 5 min | Alan tries once more. Voicemail: "Hi [first name], it's Alan from Summit. We had a call set for now. No problem. Call me back at 801-855-8535 or pick a new time from the link in your email." | Call |
| + 15 min | B3 "Sorry we missed you" email with the reschedule link | Email |
| + 15 min | Text (R) only with `consent-sms-loan`: "Summit Home Loans: Hi {{contact.first_name}}, sorry we missed you. Pick a new time here: [booking link], or reply with one. Reply STOP to opt out." | Text |
| + 24 h, no reply or rebook | Tag `sh_no_show`; join Sequence A at A2 | Email |
| Second no-show | Task for Alan to decide; no further automation | Person |

### W16 (new): after the consult

Trigger: appointment status "showed" (or Alan moves the stage to Contacted after any first conversation, booked or not).

| When | What |
|---|---|
| Within 1 hour | Recap email, from a template Alan edits per call: "Good talking with you, [first name]. Here's what we covered and the one next step." Next step is one of: start the application [ARIVE link]; send these documents; I'll send your quote by [day]. |
| Day 2 | If no `sh_arive_started` and the next step was "apply": task for Alan, "Check in: application not started." |
| Day 5 | One email: "Anything holding up the application? Reply and tell me." |
| Stop | `sh_arive_started`, `sh_quoted`, reply, opt-out, or Lost. |

---

## 4. "Call Summit" (sticky header button, every `tel:` link) and missed calls

| | |
|---|---|
| **Visitor wants** | A person now. |
| **On screen right after** | The phone app opens. Nothing on the site changes. |
| **Captured / consent** | Today: nothing in HighLevel. Once the number rings through LC Phone: the caller's number in HighLevel. Calling Summit is not text consent. |
| **HighLevel** | Today: none. With LC Phone: **W11** (opportunities doc) creates an opportunity at New web lead, source "phone", when there's no open one; the person who answered moves it to Contacted. Missed call: **missed-call text-back** (opportunities #4; needs LC Phone and 10DLC; **legal item L3**) sends once, within a minute, held until 8 a.m. after hours: "Summit Home Loans here. Sorry we missed your call. Reply with a good time and we'll call you back, or call 801-855-8535. Reply STOP to opt out." |
| **Who acts** | [Lead responder] answers live in business hours; missed calls returned within 5 minutes; after hours, 9:00 next business day. Voicemail greeting (Alan records): "You've reached Summit Home Loans. Leave your name, number and what you're working on, and we'll call you back [within the hour during business hours / first thing tomorrow]." |
| **Next funnel step** | At the end of every first call the advisor offers one of: book a time (if they need longer), start the application (sends the ARIVE link by email), or "I'll send you a quote by [day]." Then W16. |
| **Stop** | Contacted; the caller's STOP reply stops texts. |

Phone-only bottom bar (lead-gen change 4: Call, Text us, Book a time) follows the same rows; "Text us" opens a conversation the visitor starts, so replies to it are fine without the SMS box, but no marketing in them.

---

## 5. Second-opinion upload (`#second-opinion`, built, off)

The warmest visitor on the site: they already have a quote from someone else.

| | |
|---|---|
| **Visitor wants** | To know if their quote is good, and whether Summit can do better. |
| **On screen right after** (request form, `quote_review`) | "Thanks, [first name]. [Advisor first name] will email you a secure link to send your quote [within the hour during business hours / by 9:00 tomorrow]. If your quote has a lock expiration date, reply with it so we look at yours first." |
| **On screen right after** (once a real upload vendor exists) | "Got it. [Advisor first name] will go over your quote and call you by [time] with what we'd offer on the same loan, and tell you straight if we can't beat it." |
| **Captured / consent** | Request: first name, email, optional phone; `contact_notice` + optional `sms_question`. Upload: the file goes to the Summit-owned encrypted store or ARIVE, **never HighLevel**; `upload_notice` (upload-notice-2026-12-v1) + `upload_review` (upload-2026-12-v1). The homepage form's current hand-written consent sentence must be swapped for these (`form-wiring.md`). |
| **HighLevel** | Tags `web-lead`, `web-second-opinion`, `sh_second_opinion_request`; opportunity New web lead; **W4** (0 min: received email part A) + **W6** call alert. File arrives → tag `sh_second_opinion_upload` → **W5** (part B email, advisor task due same business day). Not reached: lead-gen 3.4 timing (day 1 text/email, day 3 email, day 7 close-out). |
| **Who acts** | [Lead responder] calls in 5 minutes to set up the upload; advisor reviews the file the same business day and sends a dated written quote. |
| **Next funnel step** | Summit's quote → `sh_quoted` → Sequence C → Apply. If Summit can't beat it: say so, thank them, Lost (went elsewhere), no automation after. |
| **Stop** | Quote sent, reply, booking, Lost, opt-out. |

---

## 6. Home Plan (`/home-plan/`)

| Button | Visitor wants | On screen right after | Captured | HighLevel | Next step offered |
|---|---|---|---|---|---|
| See my plan / Compare my budget | Their own answer | The plan. Under the 30/60/90 day list, one line: "When your plan says you're within [90 days] of buying, that's the time to get pre-approved. Pick a time to talk." | Nothing | none | Pick a time |
| Save on this device | Come back later | "Saved on this device only. Come back any time from this browser." | Nothing (browser-local, preserved) | none | Print, or Send to an advisor |
| Print / Print my plan / Print or save as PDF | Paper copy | The print dialog. Printed footer: "Questions about your plan? Call 801-855-8535 or visit summithomeloans.com/get-started/." | Nothing | none | Phone on paper |
| Resume / Delete saved plan | Control | "Your plan is back." / "Deleted from this device." | Nothing | none | none |
| Send my plan to a Summit advisor (built, off, decision A9) | Someone to check their math | "Thanks, [first name]. [Advisor first name] will look at your plan and reach out [within a few minutes / tomorrow morning]. Only your price range, down payment and target month were sent. The rest stays on this device." | First name, email, optional phone, price range, down payment, target month; `contact_notice` + optional `sms_question` | Tags `web-lead`, `web-home-plan`, `purchase`; New web lead; W6; **W8** (opportunities doc: email restating inputs at 0 min, day 3, day 10). If not reached: Sequence A, then H. | Talk → Apply |

30/60/90-day reminder emails (lead-gen 3.3) need their own optional checkbox, "Remind me on my 30, 60 and 90 day dates." That is **NEW WORDING**, not in `lead-consent.mjs` → **legal item L4**. Until approved, no reminders.

---

## 7. Guide, loan and city pages: callback block and "Email me a copy" PDFs

### 7a. Topic callback block (lead-gen change 7, not built)

Reuses the `contact` form shape with the page path stored in `sh_landing_page`. No new consent wording.

| | |
|---|---|
| **Visitor wants** | An answer to the question the page is about. |
| **Block copy (examples, from lead-gen)** | FHA: "Is FHA the better fit, or conventional? Tell us your price range and how much cash you have, and we'll show you both on the same home." City: "Looking at a home in [city]? Send us the address or the asking price and we'll tell you what to check before you make an offer." Reverse: "Want to go over the estimate with someone? We'll walk through how the balance grows and what you'd still pay, and we'll tell you how to find a HUD-approved counselor." |
| **On screen right after** | "Thanks, [first name]. [Advisor first name] will call you about [page topic] [within a few minutes / by 9:00 tomorrow morning]. While you wait: [the page's own tool, e.g. 'see your numbers' or 'build your Home Plan']." |
| **Captured / consent** | First name, phone or email, optional question and address/asking price; `contact_notice` + optional `sms_question`. |
| **HighLevel** | Tags `web-lead`, `web-question`, topic tag (`purchase`, `refinance`, `reverse`, `va-pcs`, `self-employed`, `first-time-buyer`); `sh_landing_page`, `sh_property_county`; New web lead; W6; Sequence A with the topic's A4 swap. Reverse: reverse advisors only, calls on days 1, 3, 7, no A1/A3/A4 (Sequence A rule). |
| **Who acts** | [Lead responder], or the advisor the page routes to (reverse, out-of-state). |
| **Next funnel step** | Talk → book or apply. |
| **Stop** | As Sequence A. |

### 7b. "Email me a copy" next to a PDF (built, `email_download`, off)

| | |
|---|---|
| **Visitor wants** | The checklist in their inbox. The PDF itself stays a free, ungated download. |
| **On screen right after** | "Sent. Check your inbox for [the checklist]. We'll send up to three short follow-ups about it, and you can unsubscribe from any of them." |
| **Captured / consent** | First name, email, which PDF; `download_email` (download-email-2026-12-v1, **draft, counsel review**), the only box on the form. |
| **HighLevel** | Tag `web-lead`, `sh_download_*`, `consent-email-only`; no opportunity; **W2** (PDF now, follow-ups per PDF: first-home day 2, 6, 13; reverse day 4, 14; others day 2, 6), then an advisor task "check in by email". |
| **Who acts** | Advisor, one personal email after the last follow-up. No call unless they gave a phone and asked. |
| **Next funnel step** | Each follow-up ends with one ask: "pick a time to talk" (first-home, move-up) or "send me your statement" (refinance) or "call us" (reverse). Reply or booking → opportunity at New web lead. |
| **Stop** | Reply, booking, unsubscribe, `sh_followup_stop`, after the third follow-up. |

---

## 8. Realtor buttons

### 8a. "Send us a buyer" referral (lead-gen change 8, not built)

| | |
|---|---|
| **Agent wants** | Their buyer handled fast, and to hear how it's going without chasing. |
| **On screen right after** | "Thanks, [agent first name]. We'll call [buyer first name] [within one business hour]. Once they tell us it's OK, we'll let you know when they're pre-approved, when the appraisal is back and when they're clear to close." |
| **Captured / consent** | Agent: name, brokerage, phone, email; `contact_notice` + optional `sms_question`. Buyer: first name and phone. Required box "My buyer asked me to share their contact information with Summit." is **NEW WORDING** → **legal item L5**. The buyer's own consent is taken on the first call. |
| **HighLevel** | Buyer: contact, tags `web-lead`, `realtor-referral`, `sh_referred_by_agent` (agent id, never name in a URL); Borrower leads / New web lead; W6. Agent: Realtor partners pipeline, First referral (or Active partner); L1 email at 0 min. Agent updates only after `sh_agent_updates_ok` (borrower's recorded OK, Reg P). |
| **Who acts** | [Lead responder] calls the buyer in [one business hour]; first referral from a new agent: Alan calls the agent within a week. |
| **Next funnel step** | Buyer: Talk → Apply → Sequence D with agent milestone texts. Agent: Active partner. |
| **Stop** | Buyer: as Sequence A. Agent: unsubscribe; dormant after 6 months → one call, then quarterly email. |

### 8b. "Partner with Summit" sign-up (built, `realtor_signup`, off)

| | |
|---|---|
| **Agent wants** | Tools and a loan officer who answers. |
| **On screen right after** | "Thanks, [first name]. We'll reach out within [one business day] to set up a short intro and get your tools working." |
| **Captured / consent** | Name, brokerage, email, optional phone, license number, tools; `contact_notice` + optional `sms_question`. |
| **HighLevel** | Tag `realtor-partner`; Realtor partners / New agent; W6; **W9** (intro email with Alan's calendar link, task "set up tools", stage Intro meeting when booked); Sequence L (L2 day 0). |
| **Who acts** | Alan, intro call or meeting within [one week]. |
| **Next funnel step** | Intro meeting → Tools set up → first referral (8a). |
| **Stop** | Unsubscribe; Dormant. RESPA C1 conditions hold throughout: tools open to every licensed agent, Summit branding only, no gifts. |

---

## 9. Realtor events RSVP (built, `event_rsvp`, off)

| | |
|---|---|
| **Agent wants** | A seat and the details. |
| **On screen right after** | "You're registered for [event] on [date] at [time], [place or 'online']. We just emailed your confirmation[, and the join link]. See you there." |
| **Captured / consent** | Name, email, phone, brokerage, event, optional license number; `event_rsvp_notice` (event-rsvp-2026-12-v1, **draft, legal review**); `sms_event_reminder` optional (sms-event-reminder-2026-12-v1, **draft**); does not add `consent-sms`. |
| **HighLevel** | Tags `realtor`, `event-rsvp`, `event:<slug>`; no opportunity (RESPA). Per-event workflow (`events-and-training.md`): confirmation now, 24 h email (+ text with reminder consent), 1 h text with consent, materials after, attendance tags. |
| **Who acts** | Alan marks attendance; follows up personally with attendees who asked a question. |
| **Next funnel step** | After the event: the materials email ends with one line, "Want your tools set up? Partner with Summit," linking 8b. The next-event invite goes to all past registrants the same way (not tied to referrals). |
| **Stop** | Event over; unsubscribe; `event-cancelled:<slug>`. |

## 10. Training downloads, including QR codes (built, `training_download`, off)

| | |
|---|---|
| **Agent wants** | The slides or handout now. |
| **On screen right after** | "Sent. Check your inbox for the [training] materials. More trainings are on our Realtors page." |
| **Captured / consent** | Name, email, brokerage, training; `training_notice` (training-download-2026-12-v1, **draft, legal review**). QR visits carry `?src=qr&utm_source=qr...` into first-touch fields. |
| **HighLevel** | Tags `realtor`, `training-download`, `training:<slug>`; one email with the link; internal note. No opportunity, no sequence unless Alan decides. |
| **Who acts** | Nobody by default. Recommend: Alan glances at the weekly list and calls any agent he knows. |
| **Next funnel step** | The email's last line invites them to the next event (9) or to partner (8b). |
| **Stop** | Single send. |

---

## 11. Chat (not built)

| | |
|---|---|
| **Visitor wants** | A quick answer without a form or call. |
| **Before the chat opens** | The final pre-chat notice from `chat-text-ai.md` §1, verbatim, above Start chat. This is consent wording outside `lead-consent.mjs`; it is already legal-approved there (C2) and must not be changed. Then the opening message from `policy-notes.md`. |
| **On screen right after a question** | The assistant answers education, documents, hours or scheduling only, then offers one next step: "Want to go over this with Alan? Pick a time here." or "Want a person to call you? Leave your number." |
| **Captured / consent** | Chat text, page, browser details; name/email only if given; a phone field only with the `sms_question` box, unticked (**legal item L6**). |
| **HighLevel** | **W11**: customer replied on Live Chat with no open opportunity → New web lead, source "chat" → W6. Bot can book Alan's calendar only (W10 then runs). |
| **Who acts** | Hand-off to a person on "person", complaints, hardship or loan-specific questions, during [hours]; after hours, the bot offers booking or a 9:00 callback. |
| **Next funnel step** | Booking or callback → Talk. |
| **Stop** | Chat ends; opt-out. AI goes live only after the 178-scenario set passes (`alan-decisions.md`). |

## 12. Newsletter (`#newsletter`, off)

| | |
|---|---|
| **Visitor wants** | Updates, no sales call. |
| **On screen right after** | "Almost done. Check your inbox and click the confirm button. If it isn't there in a few minutes, check spam." |
| **Captured / consent** | Email, optional first name; `newsletter` (newsletter-2026-12-v2). |
| **HighLevel** | Tags `sh_newsletter`, `consent-email-only`; **W1** double opt-in (confirm email now, wait up to 7 days, welcome email on click); no opportunity. |
| **Who acts** | Nobody per signup. |
| **Next funnel step** | Each issue carries one action that fits the issue ("Get my numbers", "Pick a time to talk", or a guide). A reply or booking opens an opportunity. No rate figures unless the full Reg Z disclosure is included. |
| **Stop** | Unsubscribe; unconfirmed after 7 days. |

## 13. Buttons that collect nothing

These stay capture-free on purpose. Each one points at the next step in its own words.

| Button | Next step shown after it |
|---|---|
| Try an example / Fill a fictional example | "This is a made-up example. Enter your own numbers to see yours." |
| Use these numbers in my cash plan / Use this cash target in my budget / Use the payment in my budget | Scrolls to the next section; no message. |
| Clear numbers | none |
| Meet the Summit team | Team page; each advisor card offers "Book with [first name]" (except James Blood) once per-advisor calendars exist, otherwise the phone. |
| Go over my quote | Section 5. |
| Client help (header) | Current clients only; no sales follow-up. "Know someone who's buying?" line → question form, tag `referred-by-client` (no reward). |

---

## After the first conversation: moving to the next step

| From → to | Trigger in HighLevel | Automated (sequence) | Person, by when | The ask that moves them |
|---|---|---|---|---|
| Talk → Apply | W16 after the call | Recap within 1 h; day 5 check-in | Alan, day 2 task if not started | "Start the application here. It saves as you go." |
| Apply → Pre-approval | `sh_arive_started` / `sh_arive_submitted` | W14, W15 if incomplete | Alan reviews in [1 business hour], documents request same day | "Send these [n] documents and I'll have your letter to you by [day]." |
| Quoted → Apply | `sh_quoted` | Sequence C (day 2, 5, 10, 21) | Advisor, refresh quote on request | "Want me to lock this in? Start the application." |
| Pre-approval → Under contract | Stage Pre-approved | Sequence D (weekly, 8 weeks) | Advisor call at week 9 or before documents expire | "Found a house? Send me the address before you write the offer." |
| Under contract → Closed | Stage Under contract | Sequence E milestones (one per milestone; ARIVE's notice or HighLevel's, not both) | Processor and advisor per milestone | "Here's what we need this week." |
| Closed → Review | Stage Closed won | Sequence F; **W12** review request by email when staff add `sh_review_request`, one reminder 7 days later, same message to everyone asked, no reward, nobody chosen by how happy they seem | Alan, closing-day thank-you | "Would you tell others how it went? [Google review link]" |
| Review → Referral | Tag `sh_past_client` (day 31) | Sequence G (month 11, anniversary, January) | Advisor when there's a real reason in the file | "If someone you know is buying, we'd be glad to help them the way we helped you." |
| Any → Not now | Lost (not ready / no response) | Sequence H (day 30, 90, then newsletter only if they ticked it) | none | "Anything changed? Your Home Plan still works without signing up." |

---

## Switched off today, ranked by impact (each needs Alan's yes)

| # | What | What it unlocks | Also needs |
|---|---|---|---|
| 1 | Lead capture on (`LEADS_ENABLED`) with W6 speed-to-lead | Every form in this doc; the 5-minute call | Summit-owned HighLevel sub-account set up and tested (`highlevel-setup.md` step 8–9); privacy policy update; a named lead responder and hours |
| 2 | Alan's booking calendar on "Pick a time to talk" | Booked calls instead of phone tag; W10, no-show recovery, W16 | The calendar link; embed vs link decision; CSP hosts; legal L2 |
| 3 | ARIVE → HighLevel sync (Zapier) | Application started / abandoned follow-up (W14, W15) without manual checks; Sequence E milestones | Summit-owned Zapier; ARIVE admin access; legal L1. Until then: the twice-daily manual check |
| 4 | Quote tool "Send my scenario" (Path B) | Turns the most-used tool into calls | Build `quote_send`; content and design gates |
| 5 | Second-opinion request (then upload) | The warmest leads | Upload vendor choice (store never HighLevel) |
| 6 | LC Phone + 10DLC | Missed-call text-back, reminder texts, all R texts | Number decision (port 801-855-8535 or new); site must be public for carrier review; legal L3 |
| 7 | Topic callback block on guide, loan and city pages | Search traffic gets a next step | Build the shared block |
| 8 | Chat | Visitors who won't call or fill a form | Gate build, 178-scenario pass, legal L6 |
| 9 | Home Plan "Send to an advisor" | Planners who aren't ready to call | Decision A9; legal L4 for reminders |
| 10 | Review requests (W12) | More reviews, more referrals | Staff add `sh_review_request`; review link confirmed Summit's |
| 11 | Realtor referral form and partner sign-up | Agent-sent buyers | Legal L5; RESPA C1 conditions |
| 12 | PDF "Email me a copy" and rate comparison email | Small, steady list growth | Counsel review of the two draft consent texts |
| 13 | Event RSVP and training forms | Realtor relationships | Legal review of three draft texts |
| 14 | Newsletter | Long-term list | Decision D6 |
| 15 | Analytics events (`click_apply`, `booking_complete`, `generate_lead`) | Knowing which buttons work | Analytics approval (D7) |

## What Alan must provide

1. **HighLevel calendar link**, and: embed on a Summit page or link out; call length (20 minutes suggested); phone only or also the Kaysville office; availability, minimum notice and buffer.
2. **Who answers new leads within 5 minutes**, a named backup, and whether that person can also take the ARIVE checks. (Not James Blood for bookings.)
3. **Business hours**, and the after-hours promise ("by 9:00 next business day" is the draft).
4. **ARIVE**: confirm `summit.my1003app.com/103895/register` shows Summit branding only (not CFG); whether every application should land with Alan or route to other advisors; what ARIVE shows on finish and whether it sends its own reminders; admin access for the Zapier setup.
5. **Phone**: port 801-855-8535 to LC Phone or buy a new texting number; record the voicemail greeting.
6. **Advisor details for sign-offs**: direct lines and NMLS numbers; who handles reverse and out-of-state leads.
7. **Approval of each message** in this doc once legal clears it (W15-1, W15-2, W16 recap, the on-screen lines).
8. **Who keeps pipeline stages current** and adds `sh_review_request` for the clients Summit asks for a review.

## For `summit-legal-checker`

1. **L1, ARIVE consent.** What may Summit do (call, email, text) with a person whose only contact is an ARIVE registration started from the site? Are W15's calls and emails about an unfinished application fine without a Summit site consent? Texts only with `consent-sms-loan`?
2. **L2, booking reminders.** Settled December 9, 2026: appointment confirmation, reminder and no-show texts need the `sms_loan_updates` box (tag `consent-sms-loan`).
3. **L3, missed-call text-back** (carried from `highlevel-opportunities.md` Q1): one non-marketing text to someone who just called, without prior written consent; hold after-hours until 8 a.m.
4. **L4, Home Plan reminders.** New optional box "Remind me on my 30, 60 and 90 day dates" (**NEW WORDING**), or does `contact_notice` cover them?
5. **L5, Realtor referral.** Required box "My buyer asked me to share their contact information with Summit." (**NEW WORDING**); calling the buyer on the agent's say-so; agent updates only after `sh_agent_updates_ok`.
6. **L6, chat phone field** (opportunities Q2): `sms_question` box unticked, and the second-opt-in-on-one-page 10DLC risk.
7. **Counsel review still pending** on `download_email` and `comparison_email`; legal review pending on `event_rsvp_notice`, `sms_event_reminder`, `training_notice`.
8. **On-screen promises.** "Alan calls you [the same business day]", "within a few minutes", "within one business hour", "if we can't beat it, we'll tell you": fine only if the team meets them; wording for when it can't.
9. **Hero card copy for ARIVE and booking** (new helper lines in sections 2 and 3) and the result-block line in section 1: no "real" or "live" pricing claim, sample label kept.
10. **Newsletter and Sequence G**: any rate mention needs the full Reg Z disclosure.
11. **Review requests (W12)**: closed clients Summit chooses, same message to everyone asked, no reward, email only. The only review count shown is the live one in the Google widget (Alan decided).
12. **Noticed while reading, not in scope:** the homepage second-opinion example reads "a $521,000 purchase with 20% down". A down payment percentage is a Reg Z trigger term (policy-notes E2); check whether the "Example only" label is enough.

## Not verified

- ARIVE: whether partial applications save and show in Alan's pipeline, whether ARIVE sends its own "finish your application" reminders, what the borrower sees on submit, and whether ARIVE has a Zapier app or webhooks for "application started" and "submitted". Check in ARIVE's settings and Zapier's app directory.
- That `summit.my1003app.com/103895/register` shows Summit branding only. Open it in a browser.
- HighLevel calendar details: the "Customer booked appointment" and "Appointment status" workflow triggers, the no-show status, custom questions on the booking form, and redirect to a Summit `/booked/` page. Check in Calendars and Automation in the Summit sub-account.
- The embed hosts for the calendar (from Calendars > Share > Embed Code).
- Timing targets (5 minutes, one business hour, same business day) are drafts until Alan names who answers.
- HighLevel accepting the new tags as written (`sh_arive_started`, `sh_arive_incomplete`, `sh_arive_submitted`, `sh_scenario_sent`, `sh_no_show`, `sh_referred_by_agent`).
