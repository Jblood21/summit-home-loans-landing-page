# Lead generation, capture and nurture review

Report only, written Dec 7 2026 against private preview v43 at http://127.0.0.1:4175/. No site files were changed. Nothing here is approval to collect data, install a script, send a message or publish (`AGENTS.md` hard rules 1 and 2). Not legal advice; items marked **counsel** need Summit's compliance counsel.

Builds on `growth-chat-analytics.md` (chat, analytics, reviews, speed to lead), `realtor-tools-and-crm.md` (HighLevel field map, tags, pipelines, integration option C), `design-review.md`, `docs/compliance/policy-notes.md` (consent text) and `docs/launch-plan.md` (decisions D1 to D9). Where this report disagrees with one of them, section 7 says so.

Sample copy follows the alan-writing-voice rules (no em dashes, second person, plain questions, no slogans). Anything in [brackets] is a fact Alan has to supply.

---

## Bottom line

The site teaches well and earns trust, but almost every path ends in one action: call 801-855-8535. There are about 60 "Call Summit" links and zero working ways to leave a name. The three highest-intent features (quote upload, booking, newsletter) are built but switched off, and the top hero card says "Nothing gets booked." The fastest gain is to switch on a small number of short, optional, honest capture points behind one Summit-owned endpoint, and answer them within five minutes. The tools stay free with no email gate; the email is always an offer the visitor can skip.

---

## 1. Top 10 changes, ranked by expected impact against effort

Effort: S = days, M = 1 to 3 weeks, L = a month or more. All of them depend on launch decisions D1 (host with server functions), D4 (booking) and D7 (analytics), on a Summit-owned HighLevel sub-account, and on a privacy-policy update for each new data flow. Every form uses the consent text in `policy-notes.md` verbatim, with the SMS box unchecked and optional.

| # | Change | Page(s) | Impact | Effort | HighLevel tag / GA4 event |
|---|---|---|---|---|---|
| 1 | One lead endpoint plus a speed-to-lead workflow | all forms | Very high (everything below depends on it) | M | `web-lead` + form tag / `generate_lead` |
| 2 | Switch on the second-opinion upload | `/#second-opinion`, `/quote-review/`, `/compare-loan-estimates/`, `/refinance/` | Very high | M | `web-second-opinion` / `second_opinion_submit` |
| 3 | Real booking in place of the booking preview | hero card, `/get-started/`, `/booking-preview/`, advisor pages | High | S once D4 passes | `web-booking` / `booking_complete` |
| 4 | Short "Ask a question" form and a phone-only bottom action bar | `/get-started/#question`, every page under 768px | High | S to M | `web-question` / `generate_lead`, `click_call`, `click_text`, `click_book` |
| 5 | "Send me real numbers" at the end of the quote wizard | `/#rate-quote`, `/mortgage-rates/` | High | M | `web-quote-wizard` / `quote_send_submit` |
| 6 | Optional "Email me my plan" and date reminders in the Home Plan | `/home-plan/`, buy-before-you-sell tool | Medium to high | M | `web-plan-email`, `web-plan-reminders` / `home_plan_send_submit` |
| 7 | A topic-specific callback block on loan, city and guide pages | `/mortgage-loans/*`, `/va-home-loans/`, `/refinance/`, `/reverse-mortgage/`, `/invest/`, 50 `/utah/*` pages, `/learn/*` | Medium to high (volume from search) | M (templated) | `web-question` + `sh_landing_page` / `generate_lead` (form_id `topic_callback`) |
| 8 | Realtor "Send us a buyer" form, share links with agent IDs, update promise | `/realtors/`, `/realtors/sign-in/` | Medium to high | M | `realtor-referral`, `realtor-partner` / `realtor_referral_submit`, `realtor_share_link_copy` |
| 9 | Trust fixes that remove reasons to leave | homepage proof rail, `/reviews/`, `/about/`, `/about-us/team/`, footer | Medium | S | none / `click_review_link` |
| 10 | Measurement: GA4 events, first-touch source on every lead, weekly lead report | site-wide | Indirect but needed to judge 1 to 9 | S | `sh_utm_*`, `sh_landing_page` / event list in section 2.4 |

### 1. One lead endpoint plus a speed-to-lead workflow

**Change.** Build option C from `realtor-tools-and-crm.md` §2.3: a same-origin `POST /api/lead` server function that validates the form, adds a server timestamp, IP, consent text version and first-touch source, then upserts the contact and opportunity in HighLevel with a token kept on the server. Spam control: honeypot field, rate limit, and Cloudflare Turnstile only if spam appears (it adds a third-party script). CSP changes stay narrow (`connect-src 'self'` or `form-action 'self'`).

**Speed to lead (operational, the bigger half).**
- HighLevel workflow on every new web lead: instant confirmation to the visitor by email (and text only if the SMS box was ticked), an internal text and app push to the assigned advisor, round-robin among advisors who take appointments (never James Blood), and escalation to [Alan / office manager] if no one has called within 10 minutes in business hours.
- Standard: a person calls within 5 minutes during [business hours]; after hours the confirmation says exactly when we'll call.
- Track median time to first call weekly in HighLevel. If it slips above 15 minutes, fix staffing before adding more forms.

**Sample copy (confirmation screen and email).**
> Thanks, [first name]. [Advisor name] has your question and will call you from 801-855-8535 [within a few minutes / by 9:00 tomorrow morning]. If that number isn't a good time, reply to this email with a better one.

### 2. Switch on the second-opinion upload

**Current.** The homepage form is built (file, name, phone, required consent box) but sends nothing; `/quote-review/` and `/compare-loan-estimates/` say "call and ask how to send it securely." Someone holding a competitor's Loan Estimate is the warmest visitor the site gets, and the phone step loses most of them.

**Change.**
- Send the file to a Summit-owned encrypted upload store (or ARIVE, if it can accept a pre-application document), never to a HighLevel form file field. HighLevel receives only name, phone, email if given, consent and the tag. See conflict 7.3.
- Put the same form on `/quote-review/`, under the comparison on `/compare-loan-estimates/`, and in the refinance page's "What to have ready" block.
- Keep the required box limited to "review this and contact me about it." Add the optional text-message box from `policy-notes.md`. Change "We call or text you" to "We call you (or text, if you check the box)."
- Fields: file, first name, phone, optional email. Three required items is the ceiling.

**Sample copy (intro on `/quote-review/`).**
> Got a quote from another lender and not sure it's a good one? Send it to us. An advisor will check the rate, the points and the lender fees, then call you with our numbers on the same loan so you can compare them line by line. Cover your Social Security number and account numbers before you upload.

**Tag / event.** `web-second-opinion`, `purchase` or `refinance` from a one-tap question on the form, `sh_quote_review_requested = true`; pipeline stage New web lead. GA4 `second_opinion_submit` (no file name, no values).

### 3. Real booking

**Current.** Hero card three reads "Meet with an Advisor. Try the sample calendar. Nothing gets booked." That card sits in the best spot on the site and ends in a phone number.

**Change.** After the D4 end-to-end test, replace `/booking-preview/` with the HighLevel 20-minute calendar (phone or Kaysville office), one shared team calendar plus per-advisor calendars on `/team_member/<name>/`. Booking form: first name, phone, email, "What do you want to talk about?" (Buying, Refinancing, Reverse mortgage, A quote I have, Something else), optional SMS box. Redirect to a Summit `/booked/` thank-you page so GA4 can count `booking_complete` without loading HighLevel scripts on every page. Reminder texts only with SMS consent; otherwise email reminders.

**Sample copy (hero card helper line).**
> Meet with an advisor. Pick a 20-minute time by phone or at our Kaysville office.

### 4. "Ask a question" form and a phone-only bottom action bar

**Current.** `/get-started/#question` offers call or email links only. On phones the only persistent action is a 40px "Call Summit" button at the top of the screen, out of thumb reach.

**Change.**
- `/get-started/#question`: first name, phone or email (one required), the question (optional), "Best way to reach you" (call, text, email), optional SMS box.
- A bottom bar on screens under 768px with three 48px targets: **Call**, **Text us**, **Book a time**. "Text us" is an `sms:` link to Summit's registered 10DLC number, so the visitor starts the conversation. Hide the bar while a form field has focus, inside the quote wizard and Home Plan forms, and on policy pages. Keep it out of the 320px hero (it would cover the third hero card).

**Sample copy (form intro).**
> What's on your mind? A loan you're weighing, a house you're looking at, or a number that doesn't make sense? Tell us, and the right advisor will call you back.

### 5. "Send me real numbers" at the end of the quote wizard

**Current.** The comparison ends with "Download comparison PDF," "Edit my options" and "Call Summit for an actual quote." The visitor has already typed price, ZIP, credit band, occupancy and loan choices; all of it is lost unless they call.

**Change.** Add a short block under the results: first name, phone, email (one of phone or email required), optional SMS box, button "Send my scenario to Summit." Send only the fields in the `realtor-tools-and-crm.md` field map (purpose, occupancy, first-time, ZIP, county, property type, price, down payment, credit band, term, loans compared). Fix the heading per D2 first ("Customize your live rate quote" over sample numbers is the launch plan's own open item).

**Sample copy.**
> These are sample rates. Want to see what you'd actually get? Send us this scenario and an advisor will price the same loans with today's pricing, then call you to go over them. You won't have to type anything twice.

**Tag / event.** `web-quote-wizard`, `purchase`/`refinance`, `first-time-buyer` when Yes. GA4 `quote_wizard_start`, `quote_wizard_step` (step number only), `quote_wizard_complete`, `quote_pdf_download`, `quote_send_submit`.

### 6. Optional "Email me my plan" and reminders in the Home Plan

**Current.** "No account or email. Your numbers stay in this browser." The plan already produces "Your next 30, 60 and 90 days," which is a natural reminder schedule, and ends with print, call or "Ask a question."

**Change.** Keep the browser-only default and the promise. Add one optional block after the results: email (required for this block), checkboxes "Email me a copy of this plan" and "Remind me on my 30, 60 and 90 day dates," optional phone with the SMS box. Send only the summary the CRM doc allows: price range, down payment, target month. Line items stay in the browser. Same pattern on the buy-before-you-sell tool (another agent is editing it; hand this to them).

**Sample copy.**
> Want a copy in your inbox? Your plan stays on this device unless you send it. Enter your email and we'll send the plan, and a short reminder when each of your 30, 60 and 90 day dates comes up. It's optional, and everything on this page works without it.

Reword the top promise so it stays true: "No account or email needed. Your numbers stay in this browser unless you print them, send them to yourself or bring them to us."

### 7. A topic-specific callback block on loan, city and guide pages

**Current.** Loan pages end with "Talk to a Summit advisor" (phone) and "Prepare a rate quote" (to `/#rate-quote`). City pages end with "Build my Home Plan" and "Ask Summit about a home" (phone). The `/learn/` articles end with "Compare my options," "Make a Home Plan" and the phone number. `/utah/` and `/utah/davis-county/` have almost no next step. These pages will carry most search traffic.

**Change.** One shared component, filled per page: a one-line question, first name, phone or email, an optional "Address or asking price" field on city pages, optional SMS box. The server stores the page path in `sh_landing_page` and `sh_property_county`; HighLevel uses the path to assign the advisor and pick the first message. Keep the existing Home Plan link beside it. Point "Prepare a rate quote" at `/mortgage-rates/` or keep `/#rate-quote` (the anchor must stay either way).

**Sample copy.**
- FHA page: "Is FHA the better fit, or conventional? Tell us your price range and how much cash you have, and we'll show you both on the same home."
- Kaysville page: "Looking at a home in Kaysville? Send us the address or the asking price and we'll tell you what to check before you make an offer."
- Reverse mortgage page: "Want to go over the estimate with someone? We'll walk through how the balance grows and what you'd still pay, and we'll tell you how to find a HUD-approved counselor." (Reverse leads go only to the reverse-mortgage advisors listed on the team page.)

### 8. Realtor referral form, share links, update promise

**Current.** `/realtors/` ends with "Call 801-855-8535" and "Make the introduction" by phone. Agent accounts are "opening soon."

**Change.**
- "Send us a buyer" form: agent name, brokerage, agent phone and email, buyer first name and phone, offer deadline (optional), a required box "My buyer asked me to share their contact information with Summit," optional SMS box for the agent. The buyer gets a call within the speed-to-lead standard; the buyer's own consent is collected on that first call.
- "Partner with Summit" form for agents who want an intro meeting (feeds the Realtor partners pipeline).
- The share-link kit from `growth-chat-analytics.md` #5: copy-link buttons that add `?agent=<id>` (an ID, never a name or email in the URL). Store it first-touch with the buyer's lead.
- Put the update promise on the page (growth doc #6), stated only as what Summit will actually do, and only with the buyer's permission.
- RESPA Section 8: everything here is free information and a referral intake, which is fine. No gifts, co-branded pages, paid leads or free marketing without counsel's sign-off.

**Sample copy.**
> Sending a buyer our way? Give us their name, number and any offer deadline. We'll call them [within one business hour], and once they say it's OK, we'll text you when they're pre-approved, when the appraisal is back and when they're clear to close.

### 9. Trust fixes that remove reasons to leave

- **618 reviews.** The homepage proof rail ("Read Summit's 618 Google reviews") and `/reviews/` ("618 Google reviews") still show the number the launch plan (D5) says to remove until re-verified. Show "Read our Google reviews" until a dated count exists.
- **`/reviews/` is a dead end.** It only links out to Google. Add a closing line: "Want to talk to the team these reviews are about? Call 801-855-8535 or pick a time." (`click_book`, `click_call`.)
- **Team page.** Each advisor card gets "Book with [first name]" (except James Blood) and "Ask [first name] a question" (prefills the form; HighLevel assigns that advisor).
- **Equal Housing.** The homepage, Kaysville and FHA pages carry no Equal Housing statement in the footer. Add the verbatim statement (and logo if counsel prefers) to the shared footer; it's a trust signal for borrowers and expected on mortgage ads.
- **Alan's page** links "YouTube" to `@AlanBloodTheMortgageExpert`. That sends visitors to a channel named for The Mortgage Expert. See section 4.6.
- Add the response promise near every form: "[Advisor] calls back within [5 minutes] during business hours." Only once the team meets it.

### 10. Measurement

See section 2.4 for the full event list. The essentials: GA4 loaded from an external file, events only, no form values, no dollar amounts; first-touch UTM, referrer and landing path in `sessionStorage`, sent with each lead; a weekly HighLevel report of leads by `form_id` and landing page, time to first call, and stage reached.

---

## 2. Capture-point map

### 2.1 Page by page

"Now" is what the preview does today. "Add" is the proposed capture. Every form also sends the first-touch fields and consent record.

| Page | Now (main action) | Friction / exit | Add | form_id → HighLevel tags | Trust signal to add |
|---|---|---|---|---|---|
| `/` hero | Apply (call for link), Ask (call/email), Meet (sample calendar, "Nothing gets booked") | Every card ends in a phone call | Card 1 to the ARIVE link once D3 is verified; card 2 to the question form; card 3 to real booking | `question`, `booking` → `web-question`, `web-booking` | Dated review count once verified |
| `/#rate-quote` | Sample comparison, PDF, "Call Summit for an actual quote" | Scenario lost on exit | "Send my scenario to Summit" (change 5) | `quote_send` → `web-quote-wizard` | "An advisor, not a bot, calls you" |
| `/#second-opinion` | Built upload, not connected | Upload is a dead end | Connect (change 2) | `second_opinion` → `web-second-opinion` | Who reads it and when |
| `/#newsletter` | Disabled "Subscribe" | Preview only | Keep off until D6; then email + separate marketing box, double opt-in | `newsletter` → `newsletter` | Sample issue link |
| `/home-plan/` | Save on device, print, call, ask | No way to keep it outside this browser | Optional email copy and reminders (change 6) | `plan_send` → `web-plan-email`, `web-plan-reminders` | Keep "no email needed" |
| `/mortgage-rates/` | Same wizard | As homepage | Change 5 | `quote_send` | Fix "live" heading (D2) |
| `/quote-review/` | Call to ask how to send | Two phone steps | Upload form (change 2) + booking | `second_opinion` | |
| `/compare-loan-estimates/` | Side-by-side numbers, "Call Summit" | Numbers stay in tab | "Have us check both" upload link | `second_opinion` | |
| `/buy-before-you-sell/` (in progress) | Save on device, call | Same as Home Plan | Optional email copy; callback block | `plan_send`, `topic_callback` | Fannie Mae source dates already shown |
| `/reverse-mortgage/` HECM tool (in progress) | Estimate, call | Older visitors often prefer a call; keep phone first | Callback block with "Best time to call," reverse advisors only | `topic_callback` → `reverse` | HUD counselor link stays |
| `/first-time-buyers/`, `/affordability/`, `/invest/` | Calculator, call | | Callback block | `topic_callback` | |
| `/mortgage-loans/*`, `/va-home-loans/`, `/refinance/` | Call, "Prepare a rate quote" | | Callback block (change 7) | `topic_callback` | "Reviewed by [name], NMLS #…, updated [date]" |
| `/utah/` and 50 city/county pages | Home Plan, call (city); nothing on `/utah/` | Index and county pages have no next step | Callback block with address/asking price | `topic_callback` + county | |
| `/learn/` and articles | Compare options, Home Plan, call | | Callback block; related video (section 4) | `topic_callback` | Sources and dates already shown |
| `/buyer-resources/`, PDF checklists | Free download | None, which is right | Optional "Email me a copy" next to each PDF, never a gate | `pdf_copy` → `web-pdf-copy` | |
| `/reviews/` | Links to Google | Dead end | Call/book line (change 9) | | Dated count |
| `/about/`, `/about-us/team/` | Call office | No per-advisor action | Book with / Ask [name] (not James) | `question`, `booking` + `assignedTo` | |
| `/team_member/<name>/` | Email, sample booking | | Per-advisor calendar; question form prefilled | `booking`, `question` | NMLS link to Consumer Access |
| `/realtors/` | Call | | Referral form, partner form, share links (change 8) | `realtor_referral`, `realtor_partner` | Update promise |
| `/realtors/sign-in/`, `/realtors/appraisal-prep/` | Links out; browser-only tool | | Nothing. The appraisal tool must keep collecting nothing | | |
| `/client-help/` | Call | Past clients have nowhere to refer a friend | "Know someone who's buying?" line with the question form (no reward) | `question` + `referred-by-client` | |
| `/get-started/` | Call, email, sample booking | | Question form, booking, apply link | `question`, `booking` | |
| Policy pages | Phone, email | | No capture | | |

### 2.2 Form length and fields

- Question and callback: 2 required (first name; phone or email). Optional: message, best way to reach you, SMS box.
- Upload: 3 required (file, first name, phone). Optional: email, SMS box.
- Wizard send: 2 required (first name; phone or email). The scenario comes from the wizard.
- Booking: HighLevel calendar fields, kept to name, phone, email, topic.
- Never ask on the site for SSN, date of birth, income, account numbers, or anything about protected characteristics. Applications happen in ARIVE.

### 2.3 Consent

Use the `policy-notes.md` text verbatim. Rules that matter for lead volume as well as compliance:

- The SMS box is optional, unchecked, separate from the submit button, and the form works without it. Unticked means HighLevel sets SMS DND for that contact.
- The required box covers only "contact me about this request." Marketing email (newsletter, rate updates) is its own optional box.
- Store text version, page, timestamp and IP per consent (field map `sh_consent_*`).
- Texts go out only after A2P 10DLC registration, inside [quiet hours: 8 a.m. to 9 p.m. recipient time, confirm with counsel], with STOP/HELP honored in HighLevel.

### 2.4 GA4 events (extends the growth doc's list)

Names follow GA4 conventions. Parameters never include names, contact details, addresses, dollar amounts or free text. Mark the starred ones as key events.

| Event | Fires when | Parameters |
|---|---|---|
| `click_call` | any `tel:` link | `page_type`, `link_location` (header, bar, body, footer) |
| `click_text` | `sms:` link | same |
| `click_email` | `mailto:` link | same |
| `click_book` | booking link | `page_type`, `advisor` (slug) |
| `click_apply` | ARIVE apply link | `page_type` |
| `booking_complete`* | `/booked/` page view | `advisor` |
| `generate_lead`* | `/api/lead` returns success | `form_id` (question, topic_callback, quote_send, plan_send, second_opinion, realtor_referral, realtor_partner, pdf_copy), `page_type`, `sms_consent` (yes/no) |
| `second_opinion_submit`* | upload succeeds | `page_type` |
| `quote_wizard_start`, `quote_wizard_step`, `quote_wizard_complete` | wizard progress | `step` (1 to 3), `purpose` |
| `quote_pdf_download` | PDF built | none |
| `home_plan_saved`, `home_plan_printed`, `home_plan_section_complete` | Home Plan actions | `section` (budget, cash, timing) |
| `calculator_used` | first calculation on a tool | `tool` |
| `file_download` | PDF checklist (GA4 enhanced measurement) | file name only |
| `video_play`, `video_complete` | facade click / YouTube API end (if used) | `video_id` |
| `realtor_share_link_copy`, `realtor_tool_print` | Realtor page actions | `page_shared` |
| `click_review_link` | Google review links | `link_location` |

Weekly report (HighLevel plus GA4): leads by `form_id` and landing page, conversion rate per page type, median minutes to first call, share of leads reaching Consult booked and Application started, booking no-show rate.

---

## 3. Nurture sequences

Rules for all of them:
- A person makes the first contact. Automation confirms, reminds and fills gaps; it never replaces the first call.
- Text only with SMS consent; otherwise email. Every email has an unsubscribe and the office address.
- No rates, APRs, payments or down-payment percentages in automated messages. Rates come from an advisor in a dated quote.
- Each sequence stops when the contact replies, books, moves to the next pipeline stage, or asks to stop.
- Messages about the visitor's own request (their plan, their quote) are follow-up on that request. Anything broader (market news, rate updates) needs the marketing email box or SMS box.
- Templates below are outlines in Alan's voice; Alan approves final wording.

### 3.1 New web lead, no answer yet (all forms)
Trigger: `web-lead`, stage New web lead, no call connected.
- Minute 0: confirmation (change 1 copy).
- Minute 5: advisor calls. If no answer, voicemail with name and direct number.
- Minute 10: text (if consent): "Hi [first name], it's [advisor] at Summit Home Loans. I just tried calling about your question. When's a good time? Reply STOP to opt out." Otherwise the same as email.
- Day 1, morning: second call.
- Day 3: email: "Still want help with [topic]? Reply with a good time, or pick one here: [booking link]."
- Day 7: last email: "I'll close this out so you don't hear from us again. If you want to pick it back up, call 801-855-8535 or reply here." Move to Lost (no response).

### 3.2 Pre-approval issued
Trigger: stage Pre-approved; tags `preapproved`, `purchase`.
- Day 0, email from the advisor: the letter, what it covers, its date, and three things to do before an offer (send the address first, don't open new credit, keep pay stubs and statements coming).
- Day 0, text (if consent): "Your pre-approval letter is in your email. Found a house? Send me the address before you write the offer."
- Weekly for up to 8 weeks while shopping, one short email each: "Found anything yet?"; "Why we ask you not to open new credit before closing"; "What to send us the day your offer is accepted"; "Inspection and appraisal: what each one does"; "If the house needs work"; "Should you ask the seller for a credit?"; "Your letter is [X] days old. We'll need fresh pay stubs before an offer"; "Still looking? Let's look at your price range again."
- Day 60 (or the letter's expiry rule): the advisor calls to refresh documents.
- With the buyer's written permission only: milestone texts to the buyer's agent (pre-approved, appraisal back, clear to close, docs out).
- Exit: stage Under contract.

### 3.3 Home Plan sent to self
Trigger: `web-plan-email`; reminders only if `web-plan-reminders`.
- Minute 0: email with the plan summary and a link back to `/home-plan/` (the full plan stays in the visitor's browser).
- Day 2: one person-sent email from an advisor: "I saw you built a Home Plan. Want me to look at the cash-to-close number with you? Here's my calendar."
- On the visitor's 30, 60 and 90 day dates: "It's been 30 days since you made your Home Plan. Is your savings on track for [target month]? Open your plan to check." The day-90 note asks whether they want a pre-approval conversation.
- Day 120: stop. Continue only if they ticked the marketing box (then monthly newsletter).
- No text unless the SMS box was ticked.

### 3.4 Second-opinion upload
Trigger: `web-second-opinion`.
- Minute 0: "Got your quote. [Advisor] will look at it and call you by [time]." Also: "If your quote has a lock expiration date, reply with it so we look at it first."
- Within the speed-to-lead window: advisor reads the quote and calls with Summit's numbers on the same loan, sent as a dated written quote (not through automation).
- Day 1 (if not reached): text/email: "I've gone over your quote and have a couple of questions before I send our numbers. When can you talk for 10 minutes?"
- Day 3: email with what to compare on page 2 of a Loan Estimate and the worksheet link.
- Day 7: close-out message (3.1).
- If they choose another lender: one thank-you, mark Lost (went elsewhere), no further automation. Delete the uploaded file on the `document-retention` schedule (12 months for uploads that never become a loan file).

### 3.5 Realtor referral
Trigger: `realtor-referral` (buyer) and `realtor-partner` (agent).
- Minute 0, to the agent: "Thanks, [agent first name]. We'll call [buyer first name] [within one business hour]. Once they say it's OK, we'll keep you posted."
- Within the window: call the buyer; ask for consent to share status with the agent; record it.
- After consent: milestone texts or emails to the agent as in 3.2.
- First referral from a new agent: Alan or the advisor calls the agent within a week (stage Intro meeting).
- Partner nurture (agent marketing consent only): one email a month with a page they can send buyers ("What I need from your buyer before they write an offer"). No gifts, paid leads or free advertising (RESPA, counsel).
- Dormant after 6 months with no referral: one personal call, then quarterly email only.

### 3.6 Past client
Trigger: stage Closed won; tag `past-client`.
- Day 3: review request to every closed client, same wording, direct Google link, no incentive (growth doc #3). Day 10: one reminder. No gating.
- Day 30: "How's the house? Here's where to make your payment and who to call if your servicer changes."
- Month 11: "Your escrow analysis and insurance renewal are coming up. Here's what to check."
- Each closing anniversary: short personal note, a line inviting referrals with no reward ("If someone you know is buying, we'd be glad to help them the way we helped you"), and the review link if they never left one.
- Refinance or HECM conversations only when an advisor sees a real reason in the file; never an automated rate alert unless counsel approves a format.

---

## 4. Video blog plan

### 4.1 Recommendation
Put videos inside the existing `/learn/` section, which another agent has just started (two buy-before-you-sell articles). One hub, two kinds of content:

- `/learn/` hub: articles and videos together, filterable by topic (Buying, Moving up, Refinancing, Reverse mortgages, Investing, Northern Utah).
- `/learn/videos/` index: all episodes, newest first.
- `/learn/videos/<slug>/` episode page: one video per page, as the main content. This is the page Google indexes as the video's watch page.

Existing guide pages (`/first-time-buyers/`, `/buy-before-you-sell/`, `/reverse-mortgage/`, city pages) embed the matching video near the top with a two-line summary and "Read the transcript," linking to the episode page. The episode page carries the transcript and the VideoObject schema, so the content isn't duplicated across pages. Keep all current routes and anchors.

### 4.2 Navigation
- Main nav: add "Learn" between "Tools" and "For Realtors" (desktop and the mobile Menu).
- Footer "Explore": "Learn: guides and videos."
- Homepage "Expert Results" section: keep the six videos, link each title to its episode page instead of straight to YouTube, and add "See all videos" to `/learn/videos/`.

### 4.3 How videos connect to the rest of the site
| Place | Connection |
|---|---|
| Homepage | Six featured episodes (existing section), each paired with its tool or guide, as now |
| Articles (`/learn/*`) | One related episode at the top; episode page links back to the article |
| City pages | One short local episode per county first ("Buying in Davis County: what's different"), then the bigger cities (Layton, Kaysville, Ogden) |
| Tools | A 60 to 90 second "How to use this" video on the Home Plan, quote wizard, buy-before-you-sell and HECM pages, below the tool, never autoplaying |
| Loan pages | One explainer each (FHA vs conventional, VA, reverse) |
| Realtors | Agent-facing episodes ("What I need from your buyer before the offer") on `/realtors/` |
| Episode page | Ends with the matching tool and the callback block (`form_id` `topic_callback`, tag `web-video-question`) |

### 4.4 Episode page format
1. H1 as the viewer's question ("Can you buy before you sell?").
2. Two-sentence answer up front.
3. The existing click-to-play facade (thumbnail, `youtube-nocookie.com` iframe only after a click; the CSP already allows it).
4. "Recorded [date]. Reviewed [date] by [name], NMLS #[number]."
5. Chapters as a list of timestamp links (`?t=`), matching the YouTube description.
6. Full edited transcript in HTML (not raw auto-captions), with headings at each chapter.
7. Sources, when the video cites a rule or program.
8. Related tool, related article, callback block.
9. JSON-LD `VideoObject`: `name`, `description`, `thumbnailUrl` (self-hosted 1280x720 image in `/images/video-thumbs/`), `uploadDate`, `duration`, `embedUrl`, `contentUrl` (YouTube watch URL), `transcript`, and `hasPart` `Clip` items for chapters. Add `BreadcrumbList`. Never mark up rates as offers.
10. Captions uploaded to YouTube for every video (accessibility page promises this is checked).

### 4.5 Production format and cadence
- Long form: 4 to 8 minutes, horizontal, one question per episode, built the way Alan teaches (the wrong belief first, then the reframe, then the named action). Two a month.
- Shorts: 30 to 60 seconds cut from each episode, posted to YouTube, Instagram, Facebook and the Google Business Profile, each linking to the episode page. Follow the growth doc's 90-day calendar topics.
- Thumbnails: real photo of the advisor, 3 to 5 words, Summit colors, the same template every time.
- Compliance per episode: no rate, APR, payment or down-payment figure unless the full Reg Z disclosure is spoken and shown and the pricing is dated; NMLS and company name in the description and end card; Equal Housing on the end card; a named reviewer signs off before publishing (growth doc A12). Reshoot or label any episode older than 12 months that states program rules.

### 4.6 Channel ownership
Host episodes on a Summit-owned YouTube channel (or a channel in Alan's name without "The Mortgage Expert"). Alan's team page currently links to `youtube.com/@AlanBloodTheMortgageExpert`, and the homepage's six videos open on YouTube; if those live on the Mortgage Expert channel, every "Watch on YouTube" click sends visitors toward The Mortgage Expert, and YouTube's end screens and suggested videos follow. Move or re-upload the six videos before launch.

**Sample copy (episode intro, written).**
> Think you have to sell your house before you can buy the next one? Many Davis County families buy first. In this video Alan walks through what it costs to carry two homes for a few months, and how to tell whether you can.

---

## 5. What not to do, and why

| Don't | Why |
|---|---|
| Gate any calculator, the Home Plan or a PDF behind an email or phone | It breaks Alan's "no email needed" promise, and gated forms collect worse leads; optional copies get the willing ones |
| Pre-check consent boxes, combine text consent with submit, or require text consent | TCPA and A2P 10DLC; it also lowers trust on the exact forms that matter |
| Exit-intent popups, timed modals, countdowns, "rates as low as" banners | Reg Z and Reg N risk, accessibility complaints, and they read as a lead mill, not a local broker |
| Visitor identification tools (RB2B and similar) or HighLevel's site-wide tracking pixel | Wiretap suits, GLBA, and it contradicts the privacy policy (growth doc §3.2) |
| Send uploaded quotes through a HighLevel form file field | Puts borrower documents in the CRM; keep files in a secure store or ARIVE |
| Send Home Plan line items, income, debts or the appraisal-prep packet to the CRM | Data minimization; the appraisal tool must stay out of the lender's information path |
| Automated texts to someone who only downloaded a PDF or saved a plan | No consent, no request; it would feel like a bait-and-switch |
| Rate alerts or "rates dropped" blasts from HighLevel | Trigger terms without dated, compliant pricing (launch plan §4) |
| AI chat at launch, or any chat without the Utah AI disclosure at the start | Growth doc phases chat; Utah Code 13-77 requires prominent disclosure for high-risk interactions |
| Free co-branded pages, flyers, paid leads or gifts for Realtors | RESPA Section 8 until counsel approves a cost-sharing structure |
| Referral rewards for past clients | RESPA and Google review rules; ask, don't pay |
| Promise a response time the team doesn't meet | A broken promise on the form is worse than none |
| Offer booking with James Blood | `AGENTS.md` rule 7 |
| Link to The Mortgage Expert or CFG anywhere, including YouTube channels and calendars | `AGENTS.md` rule 2 |
| A separate "Home Plan" product | It is the Home Plan; two names split attention (conflict 7.4) |

---

## 6. Decisions Alan must make

| # | Decision | Recommendation |
|---|---|---|
| L1 | Approve the `/api/lead` server function and a Summit-owned HighLevel sub-account as the only lead destination | Yes, after D1 picks a host with functions |
| L2 | Written speed-to-lead standard: hours, 5-minute call target, who covers each weekday, escalation | 5 minutes in [hours]; [named owner per day]; escalate to [Alan] at 10 minutes |
| L3 | Where uploaded quotes are stored | Summit-owned encrypted store or ARIVE, never a HighLevel file field |
| L4 | Turn on the second-opinion upload, the question form, the wizard send and the topic callback block | Yes, in that order |
| L5 | Optional email copy and reminders in the Home Plan (growth doc A9) | Yes, browser-only stays the default |
| L6 | Phone bottom bar with Call, Text us, Book a time | Yes; needs a registered 10DLC number for "Text us" |
| L7 | Texting at all (A2P 10DLC registration, quiet hours, missed-call text-back) | Register; missed-call text-back only after counsel |
| L8 | Realtor referral and partner forms, and the update promise wording | Yes; counsel reviews the promise and buyer-consent step |
| L9 | Nurture sequence wording in section 3 | Alan approves each template once |
| L10 | Video home and channel | `/learn/videos/`, "Learn" in the main nav, a Summit-owned channel; move the six homepage videos off the Mortgage Expert channel if they're on it |
| L11 | Remove the "618" count until re-verified (D5) | Yes, now |
| L12 | Reviews display: HighLevel widget (homepage copy says "we don't pick out quotes") or curated static selection (growth doc) | Pick one; see conflict 7.2 |
| L13 | Which advisors take bookings and web leads (round-robin list) | [List]; never James Blood |
| L14 | Response promise shown on forms | Only after two weeks of meeting it |

---

## 7. Conflicts with earlier work

1. **"618" reviews still on the site.** Homepage proof rail and `/reviews/` show it; `launch-plan.md` D5 and `growth-chat-analytics.md` §2.1 say keep it out until re-verified.
2. **Reviews approach.** The homepage review card says "We don't rewrite, trim or pick out quotes" and holds a HighLevel widget mount point. The growth doc recommends a static, curated, labeled selection and only uses the widget if Alan values zero maintenance over SEO. If Alan picks the curated selection, the "don't pick out quotes" line has to change.
3. **Where uploads go.** The comment in the homepage upload form says "most likely a HighLevel form with a file field." `realtor-tools-and-crm.md` §2.1 says keep documents out of HighLevel forms. This review agrees with the CRM doc.
4. **Home Plan vs Home Plan.** `/tools/` ("Home Plan," "Build my Home Plan"), `/buy-before-you-sell/` and `/learn/` ("Make a Home Plan") and the growth doc use "Home Plan"; the page itself, the homepage and the city pages say "Home Plan." Pick "Home Plan" (it's the page's H1 and the anchor text most pages use).
5. **Homepage upload consent.** "What happens next" says "We call or text you," but the form has no text-message consent box, and the required box wording differs from `policy-notes.md`. Add the optional SMS box and align the wording.
6. **James Blood.** His page has "Meet with James" and "Call to schedule." `AGENTS.md` rule 7 says contact only, no booking path. Change to "Ask a question" only.
7. **YouTube channel.** Alan's team page links `@AlanBloodTheMortgageExpert`, which conflicts with the "never point visitors to The Mortgage Expert" rule.
8. **Pipeline stages.** The growth doc (§3.5) lists Inquiry → Conversation → Pre-approval → Application → Closed; the CRM doc lists New web lead → Contacted → Consult booked → Application started → Pre-approved → Under contract → Closed won/Lost. This review uses the CRM doc's stages (more detail, and Pre-approved after Application matches how the loan actually moves).
9. **Ad-like numbers.** `/tools/` shows "Example for a $500,000 home: $3,344 estimated monthly, $60,000 estimated cash to close"; `/first-time-buyers/` shows "Down payment at 5%"; the FHA page says "as little as 3.5% down." Payment amounts and down-payment percentages are Reg Z trigger terms in advertising. **Counsel** should decide whether these labeled examples need the full disclosure set or should become ranges the visitor enters.
10. **Fonts.** The summit-web-style skill names Source Serif 4 and Source Sans 3; `AGENTS.md` rule 6 and `design-review.md` say preserve Oswald and Work Sans. Not a lead-gen issue, but Alan should settle which source wins.
11. **"Live rate quote" heading** over sample pricing (launch plan §2) blocks change 5; fix it first.
12. **GA4 event list.** This review keeps the growth doc's events and adds `generate_lead`, `booking_complete`, wizard step events, `click_text`, `click_email` and `video_play`. No conflict, only additions.

---

## Not verified

- Whether the six homepage videos are hosted on the Mortgage Expert channel: open each YouTube link and check the channel name.
- HighLevel calendar, form and webhook hostnames for the CSP: copy them from Summit's own account's embed code.
- That HighLevel can assign the advisor from `sh_landing_page` and round-robin while excluding a user: test in the sub-account.
- Summit's 10DLC registration status and the number to use for "Text us": check HighLevel phone settings.
- Reg Z treatment of the `/tools/`, `/first-time-buyers/` and FHA page examples: counsel.
- TCPA status of missed-call text-back and the current FCC revocation rules: counsel (policy-notes lists the sources).
- RESPA review of the Realtor referral form, share links and update promise: counsel.
- Expected lift figures for any change: no traffic or call data was available; measure with section 2.4 before and after.
- Pages being edited by other agents (buy-before-you-sell, reverse mortgage/HECM, Realtors, `/learn/`) were read as they stood during this review and may have changed.
- Keyboard and 320px behavior of the proposed bottom bar: build it and test per `AGENTS.md`.
