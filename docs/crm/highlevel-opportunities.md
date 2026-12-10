# HighLevel opportunities for the Summit site and lead pipeline

For Alan. December 8, 2026. **Nothing here is live.** This is the plan for every place the site and HighLevel should connect, ranked by how many leads each one is likely to win or save. Each item lists the HighLevel menu path, the site files that change, the data sent, a consent flag for the legal checker, and effort.

Builds on `highlevel-setup.md` (fields, tags, pipelines, workflows W1–W6, API token) and `form-wiring.md` (which form sits where). Legal limits come from `docs/compliance/chat-text-ai.md` and `policy-notes.md`; this file does not change them.

Effort: **S** = under half a day, **M** = 1–2 days, **L** = 3+ days or waits on someone else (carriers, counsel).
Consent flag: **None** = no new consent beyond what the forms already collect; **Legal** = the legal checker must approve before launch (questions in the last section).

## Ranked list

| # | Opportunity | Lead impact | Effort | Consent |
|---|---|---|---|---|
| 1 | Switch on site forms → HighLevel, with speed-to-lead alerts | Highest: every web lead lands in one place within seconds | M (code done) | Legal (already queued) |
| 2 | Alan's booking calendar replaces `/booking-preview/` | High: lets ready borrowers book without a call | M | Legal (light) |
| 3 | LC Phone number + A2P 10DLC registration | Enabler for 4, 5, 6, 8 | L (carrier wait) | Legal |
| 4 | Missed-call text-back | High: recovers callers who hang up | S after #3 | Legal |
| 5 | Web chat widget (people answering) with the pre-chat notice | Medium-high | M | Legal |
| 6 | Conversation AI on chat | Medium | M | Legal |
| 7 | Workflows and pipeline stages for the lead types not yet covered | Medium: fewer leads go cold | M | None / Legal for SMS steps |
| 8 | Review requests after closing | Medium: more and fresher reviews, which win future leads | S | Legal (light) |
| 9 | Attribution: first-touch UTM and ad click ids into custom fields | Medium: shows which sources produce loans | S (code done) | Legal (privacy policy line) |
| 10 | Google reviews widget on `/reviews/` (with the plain link to Google) | Low-medium | S | Legal (light) |
| 11 | Dashboards and weekly lead report | Low directly, high for decisions | S | None |
| 12 | Call tracking numbers per source | Low-medium; risky for local SEO | M | Legal |
| 13 | Webhook security for anything HighLevel sends back to us | Protects 7, 8, 11 | S per webhook | None |

---

## 1. Site forms → HighLevel, with speed-to-lead alerts

- **For the business:** every form (PDF email, rate comparison, quote review, contact, Home Plan, Realtor sign-up, newsletter) becomes a HighLevel contact with tags, an opportunity where it matters, and a note with the exact consent text. W6 alerts the person named in the setup doc to call within 5 minutes in business hours.
- **HighLevel feature:** Contacts API v2 (upsert, tags, notes), Opportunities API, Workflows.
- **HighLevel setup:** everything in `highlevel-setup.md` steps 1–8 (Settings > Custom Fields; Opportunities > Pipelines; Automation > Workflows; Settings > Private Integrations with `contacts.readonly`, `contacts.write` and `opportunities.write` only).
- **Site files:** already built: `dist/lead-capture.mjs`, `dist/lead-forms.mjs`, `dist/lead-consent.mjs`, `dist/lead-config.mjs`, `server/lead-handler.mjs`, `functions/api/lead.js`, `netlify/functions/lead.mjs`. Still to place on other agents' pages: the snippets in `form-wiring.md` (Realtor sign-up, Home Plan). Switch-on steps: `highlevel-setup.md` step 9.
- **Data sent:** name, email, optional phone, form answers (purpose, ZIP, price, credit band and so on), consent versions with server time, page and IP, first-touch attribution.
- **Consent:** Legal, already queued in `highlevel-setup.md` step 9 (counsel review of `download_email`, `comparison_email`; privacy policy update for HighLevel).
- **Effort:** M. Most of it is HighLevel setup and the end-to-end test.
- **Gap worth closing:** the W6 alert texts the *loan officer*, not the borrower. Keep it that way until #3 is done.

## 2. Alan's booking calendar

- **For the business:** borrowers who are ready can book a call with Alan from the site instead of waiting for a callback. Bookings land in HighLevel with the contact and start W6's "Consult booked" stage.
- **HighLevel feature:** Calendars (a personal booking calendar for Alan; not a round-robin group).
- **HighLevel setup:** Calendars > Calendar Settings > New calendar (personal / one user: **Alan only**). Set availability, buffer, minimum notice, and the confirmation and reminder emails. Form on the booking page: first name, email, phone (optional), "What would you like to talk about?" plus the `sms_question`, `sms_loan_updates` and `contact_notice` consent wording pasted exactly from `lead-consent.mjs`. Settings: add tag `web-booking`. Then Calendars > Calendar Settings > ⋯ > Share > Embed Code.
- **James Blood:** never a team member on this calendar, never in a calendar group, never an assignee for bookings (AGENTS.md rule 7).
- **Site files:** `dist/booking-preview/` (replace the preview with the embed, launch decision D4); that page's meta CSP; `tools/security/site-policy.mjs` `FRAME_HOSTS`; the links that point to `/booking-preview/`.
- **CSP:** the embed is an iframe plus a small resize script. HighLevel's help article doesn't name the hosts; copy them from the Embed Code tab. Commonly seen: iframe from `https://api.leadconnectorhq.com` and script `https://link.msgsndr.com/js/form_embed.js`. Add exactly what the Embed Code shows to `frame-src` (and `script-src` if the script is kept; the iframe works without it, with a fixed height).
- **Data sent:** the booking form fields go straight to HighLevel from the iframe (not through `/api/lead`).
- **Consent:** Legal (light): the calendar form must show the same SMS and contact wording as the site forms; reminder texts only after #3 and only with `consent-sms-loan`.
- **Effort:** M.

## 3. LC Phone number + A2P 10DLC registration

- **For the business:** required before HighLevel can send any text from a local number (missed-call text-back, chat-to-text, reminders).
- **HighLevel feature:** LC Phone, Trust Center.
- **HighLevel setup:**
  1. Settings > Phone System > Phone Numbers: buy a local Utah number, or port 801-855-8535 if Alan wants texting on the main line (decide this first; porting moves the number off its current carrier).
  2. Settings > Phone System > Trust Center > A2P Messaging (SMS) > Brand & Campaigns: register the **Brand** as Summit Home Loans LLC (EIN, legal name exactly as on IRS records, Kaysville address, website). Low-volume standard brand fits Summit's volume.
  3. After the brand is approved: Campaigns > Create Campaign. Use case: mixed or customer care/marketing as fits. Fill in the website URL, use-case description, sample messages (sender name and "Reply STOP to opt out", no merge fields), opt-in method "website form", opt-in form URL, a description of the opt-in flow, the opt-in confirmation message (program name, frequency, "Msg & data rates may apply", HELP and STOP), privacy policy URL and terms URL.
  4. Link each number to the approved campaign and check it shows "A2P Verified" under Phone Numbers (error 30034 means it isn't linked).
- **Blocker:** carriers check a **live, public** website showing the opt-in checkbox and a privacy policy that says mobile numbers and SMS consent are never shared with third parties for marketing. The site is still a `noindex` preview, so registration can only be filed once the site (or at least the opt-in page, privacy policy and terms) is public. The business name must match everywhere (site, privacy policy, terms, checkbox).
- **Also from HighLevel's guide:** a chat widget on the same page as another SMS opt-in form is a listed rejection risk. Keep the chat widget off form pages until the campaign is approved, or make sure both show the same consent wording.
- **Site files:** `dist/privacy-policy/` and `dist/terms-and-conditions/` (SMS sentences, owned by the legal checker); no code.
- **Data sent:** brand details to HighLevel's carrier partner.
- **Consent:** Legal: privacy-policy SMS sentence; Texas/Utah/Idaho registration question C3.
- **Effort:** L (carrier review takes days to weeks; HighLevel lists a one-time fee of about $22.50 for low-volume standard).

## 4. Missed-call text-back

- **For the business:** when a caller hangs up or reaches voicemail, they get a text within a minute ("Sorry we missed you, this is Summit Home Loans. Reply here or we'll call you back shortly."). Recovers leads who would otherwise call the next lender.
- **HighLevel feature:** Missed Call Text Back (LC Phone).
- **HighLevel setup:** Settings > Phone System > Voice > Voicemail & Missed Call Text Back > Missed Call Text Back > Enable, Customize message, Save. It sends on every missed call; to avoid repeats, use the matching workflow recipe and add a wait or a "texted in the last 24 hours" filter. HighLevel skips contacts on DND.
- **Needs:** #3 done, and calls ringing through an LC Phone number.
- **Suggested text (for legal review):** "Summit Home Loans here. Sorry we missed your call. Reply with a good time and we'll call you back, or call 801-855-8535. Reply STOP to opt out." No rates, no marketing, no link.
- **Site files:** none.
- **Data sent:** the caller's number is already in HighLevel from the call.
- **Consent:** Legal: a one-time, non-marketing reply to someone who just called is usually treated as responsive, but confirm under the Florida and Texas laws and the new FCC opt-out rules. Quiet hours (8 a.m. to 8 p.m. recipient time) still apply for after-hours missed calls; consider a workflow version that holds after-hours texts until 8 a.m.
- **Effort:** S once #3 is done.

## 5. Web chat widget (people answering)

- **For the business:** visitors who won't fill in a form or call can ask a question. Messages land in Conversations next to email and texts, and a loan officer answers.
- **HighLevel feature:** Sites > Chat Widget, type "Live chat" (the Web Chat channel), Conversations.
- **HighLevel setup:** Sites > Chat Widget > + New > Live chat. Set Summit colors, "Summit Home Loans" as the name, hours and away message. Enable the pre-chat form/notice and paste the pre-chat notice from `docs/compliance/chat-text-ai.md` section 1 **verbatim** above the Start chat button:
  > This chat is recorded and kept as described in our privacy policy. Messages are handled by our chat provider, HighLevel, and, when our assistant replies, by its AI provider. By selecting Start chat, you agree to this. Please don't share your Social Security number or account numbers.

  with the link to `/privacy-policy/#chat`. Add the licensing line in the widget footer: "Summit Home Loans LLC · NMLS #1790749 · Equal Housing Opportunity" with a link to NMLS Consumer Access. Phone field in the widget: off, or with the exact `sms_question` wording and unticked (it is an SMS opt-in if it's there). Get Code.
- **If HighLevel's built-in pre-chat step can't show the notice with a link and an explicit Start chat click**, use the site-side gate below instead (the legal guide requires the notice *before* the first message and an action that shows agreement).
- **Site-side gate (recommended either way):** a small "Chat with us" button in the shared footer opens a dialog with the pre-chat notice and a Start chat button. Only that click injects the HighLevel loader and calls `window.leadConnector.chatWidget.openWidget()` after the `LC_chatWidgetLoaded` event (HighLevel's public widget API). Benefits: nothing from HighLevel loads until the visitor agrees, no third-party script on page load (speed, privacy), and the notice is ours to control. Put it behind a `CHAT_ENABLED = false` switch like `LEADS_ENABLED`.
- **CSP (from HighLevel's advanced-configuration article):** loader `https://widgets.leadconnectorhq.com/loader.js` with resources from `https://widgets.leadconnectorhq.com/chat-widget/loader.js`; messages go to `https://msgsndr.com`. So at minimum: `script-src https://widgets.leadconnectorhq.com`, `connect-src https://msgsndr.com`. The widget is a web component and will likely also need `style-src 'unsafe-inline'`, `img-src`/`font-src` for HighLevel's CDN and possibly a WebSocket host; HighLevel doesn't publish the full list, so collect the exact hosts from the browser console on a staging build with the widget on, and add only those, only on pages that load chat.
- **Site files:** a new `dist/chat-gate.mjs` + CSS (when approved), the shared footer, each page's meta CSP or the header CSP in `tools/security/site-policy.mjs`, `tools/tests/security.test.mjs`.
- **Data sent:** whatever the visitor types, name/email if the widget asks, page URL, browser details; stored in HighLevel.
- **Consent:** Legal: pre-chat notice (C2), chat retention 12 months (item 32), vendor list, CA/FL all-party consent.
- **Effort:** M.

## 6. Conversation AI on chat

- **For the business:** instant answers after hours on documents, process, hours, and booking with Alan; hands off to a person for anything about a specific loan.
- **HighLevel feature:** Conversation AI (AI Agents), connected to the chat widget.
- **HighLevel setup:** AI Agents > Conversation AI > create a bot (Prompt-based or Flow builder; Flow builder gives the tightest control). Channels: Web Chat only at first. Mode: launch after the simulation set passes (`docs/chat/test-conversations.md`, results in `docs/chat/simulation-results.md`); re-run the set after every instruction or knowledge change; review live transcripts weekly for the first month. Then Sites > Chat Widget > the widget > Agent tab > choose the bot. Appointment booking action: Alan's calendar from #2 only.
- **Bot instructions must enforce** the five limits in `chat-text-ai.md` section 2: opens with "You're chatting with Summit's AI assistant", truthful when asked "are you a person?", education/documents/hours/scheduling only, no rates, payments, approvals or eligibility, never asks for SSN, date of birth or account numbers, hands off on "person", complaints, disputes, hardship or loan-specific questions. Knowledge base: only Summit pages (no rate pages), never The Mortgage Expert or CFG content.
- **Test set before it answers visitors:** at least 30 prompts covering rate questions, "do I qualify", SSN offers, fair-lending traps (neighborhood, age, family), "are you human", complaints, Spanish. Log results in the review checklist.
- **Site files:** none beyond #5.
- **Data sent:** chat text to HighLevel and its AI provider.
- **Consent:** Legal (Utah AI disclosure, California bot law, SAFE Act, CFPB chatbot guidance; monthly review by a licensed LO).
- **Effort:** M.

## 7. Workflows and pipeline stages for lead types not yet covered

`highlevel-setup.md` already has W1–W6 and W17. Gaps by lead type:

| Lead type | Today | Add |
|---|---|---|
| Contact form (`web-contact`) | opportunity + W6 alert | **W7**: immediate "we got your message" email (copy needed in `docs/crm/emails/`), task due in 1 business hour. |
| Home Plan send (`web-home-plan`) | opportunity + W6 | **W8**: email that restates the inputs (price range, down payment, target month; no payment figures), follow-up day 3 and 10, goal: reply or booking. |
| Reverse mortgage request (`web-reverse-mortgage`, added 2026-12-08, replaces the Smartsheet form) | opportunity + W6 | **W17**, now in `highlevel-setup.md` step 5. |
| Realtor sign-up (`realtor-partner`) | Realtor pipeline + W6 | **W9**: intro email with Alan's calendar link, task "set up tools", move stage to Intro meeting when booked. RESPA item 24 still open. |
| Booking (`web-booking`) | none | **W10**: Appointment booked → move opportunity to "Consult booked" (create one if missing), confirmation email, reminder email 24 h before; SMS reminder only with `consent-sms-loan`. No-show → task for Alan. |
| Missed call / chat (from #4–#6) | none | **W11**: Customer replied (SMS or Live Chat channel) with no open opportunity → create one in Borrower leads, New web lead, source "phone" or "chat"; runs W6. |
| Closed loans | none | **W12** in #8. |
| Lost / not ready | Lost reasons exist | **W13**: Lost reason "not ready" → newsletter invitation only if they already gave email consent; otherwise nothing. |

- **HighLevel setup:** Automation > Workflows; Opportunities > Pipelines (stages as in `highlevel-setup.md` step 4).
- **Site files:** none; email copy files in `docs/crm/emails/` for W7–W10.
- **Data sent:** none new.
- **Consent:** None for email to people who asked; Legal for any SMS step.
- **Effort:** M.

## 8. Review requests after closing

- **For the business:** more, steadier Google reviews from real closed clients, which help win new borrowers.
- **HighLevel feature:** Reputation > Settings (Review Link, Email Requests) and the workflow action "Send Review Request".
- **HighLevel setup:**
  1. Reputation > Settings > Review Link: Summit's own Google Business Profile (place id `ChIJv_x7yxgBU4cRoQVE50A9PyE`, the one the site links today). Never a The Mortgage Expert or CFG listing.
  2. Reputation > Settings > Email Requests: short, personal message from Alan using `{{reputation.review_link}}`.
  3. **W12:** trigger tag added = `sh_review_request`, which staff add to closed clients Summit chooses to ask → Send Review Request (email only) → wait 7 days → one reminder if no review → end. Re-entry off.
- **Same message to everyone we ask, with no reward.** Don't choose people by how happy you think they are. Google's policy and the FTC rule on consumer reviews (16 CFR 465) forbid suppressing negative reviews. If HighLevel offers a "negative feedback goes to a private form" option, leave it off.
- **Site files:** none.
- **Data sent:** nothing from the site.
- **Consent:** Legal (light): email is a follow-up to a closed transaction; no texts, because neither text box covers them; no incentive for reviews.
- **Effort:** S. Someone has to add the tag.

## 9. Attribution: first-touch UTM and ad click ids → custom fields

- **For the business:** shows which sources (Google Ads, Google Business Profile, Realtor links, newsletter) turn into consults and closings, so ad money goes where loans come from.
- **How it works today (built, switched off):** `captureFirstTouch()` in `dist/lead-capture.mjs` stores landing page, external referrer, UTM tags and click ids in `sessionStorage`; `/api/lead` writes them to `sh_landing_page`, `sh_referrer`, `sh_utm_*` and click-id fields, and into the note.
- **Changed today (still switched off):** added `gbraid`, `wbraid` (Google Ads click ids used when `gclid` is missing, mostly iOS) and `msclkid` (Microsoft Ads). The server now also drops any attribution value that looks like an email address, as the browser already did. New fields to create: `sh_gbraid`, `sh_wbraid`, `sh_msclkid` (added to `highlevel-setup.md` step 2). Test added in `tools/tests/lead-handler.test.mjs`.
- **Why custom fields and not HighLevel's own Attribution Source:** HighLevel fills `contact.attributionSource` / `lastAttributionSource` from its own forms, chat widget and External Tracking script. Leads created through our API don't get those, and External Tracking would mean a HighLevel tracking script on every page. Our fields give the same answer without a third-party script. HighLevel dashboards can filter on custom fields.
- **Still open:** attribution only covers pages that load `lead-capture.mjs` (see the last section of `form-wiring.md`). At switch-on, load it in the shared head so a visitor who lands on a page without a form is still attributed.
- **Later:** offline conversion import to Google Ads (closed-won with `sh_gclid`/`sh_gbraid`/`sh_wbraid`) is possible from a HighLevel export or a workflow webhook (#13). Only after Alan approves ad tracking.
- **HighLevel setup:** Settings > Custom Fields > Contact (the three new fields).
- **Site files changed:** `dist/lead-capture.mjs`, `server/lead-handler.mjs`, `tools/tests/lead-handler.test.mjs`, `docs/crm/highlevel-setup.md`.
- **Data sent:** landing path, referrer origin and path, campaign tags, ad click ids. No cookies; `sessionStorage` ends with the tab.
- **Consent:** Legal: the privacy policy should mention first-touch campaign data and click ids (already on the step 9 list as "the first-touch `sessionStorage` item"; add "ad click ids").
- **Effort:** S (done in code).

## 10. Google reviews widget on `/reviews/`

- **For the business:** fresh review text on the page without anyone copying reviews by hand.
- **HighLevel feature:** Reputation > Widgets (layouts: List, Grid, Masonry, Carousel, Slider, Flash). The Content tab's Header toggle shows the average rating and total review count; Layout tab has Minimum Ratings; Settings tab picks sources.
- **HighLevel setup:** Reputation > Overview > connect Summit's Google Business Profile (the Summit listing only). Reputation > Widgets > create a widget: source Google only, Minimum Ratings **off (show all ratings)** so it is a fair sample, Header on. Code icon > Copy Code.
- **Keep the crawlable link; type no count.** The only review count on the site is the live one in the widget. The widget renders inside an iframe (per HighLevel's own feature-request board), so search engines and no-JavaScript visitors don't see its text. Keep the plain link to Google Maps (`https://www.google.com/maps/place/...place_id=ChIJv_x7yxgBU4cRoQVE50A9PyE`) on `/reviews/`, the homepage and the city pages. The widget goes with the link, never in place of it.
- **No review rich-result schema for our own reviews:** Google doesn't show star snippets for a business's reviews of itself on its own site, and marking up reviews collected by a widget is against its guidelines. Skip `AggregateRating` markup.
- **CSP:** HighLevel's help articles don't name the hosts. Copy them from the widget's embed code and add only those: the iframe host to `frame-src`, and the script host to `script-src` if the embed includes a script. Hosts reported for this widget are on HighLevel's reputation/leadconnector domains; **not verified**, check the actual Copy Code output. Then add the host to `FRAME_HOSTS` in `tools/security/site-policy.mjs` and the `/reviews/` meta CSP, and update `tools/tests/security.test.mjs`.
- **Lazy load:** load the iframe only when the section scrolls into view (`loading="lazy"` on the iframe if the embed is a plain iframe; otherwise a small click-to-load "Show latest reviews" button). Keeps the page fast.
- **Site files:** `dist/reviews/index.html`, `tools/security/site-policy.mjs`, `tools/tests/security.test.mjs`.
- **Data sent:** the visitor's browser loads the widget from HighLevel (IP, user agent). No form data.
- **Consent:** Legal (light): privacy policy line for the embedded review widget (third-party content); the widget must not filter out low ratings.
- **Effort:** S.

## 11. Dashboards and weekly lead report

- **For the business:** one screen with leads by source, speed to first contact, booked consults and closings.
- **HighLevel feature:** Reporting > Dashboards (custom widgets can filter on attribution and custom fields), Opportunities widgets, Conversations/Call reporting.
- **HighLevel setup:** Dashboards > + Add widget: leads by `sh_utm_source` / `sh_referrer` / `contact.source`; opportunities by stage; time from "New web lead" to "Contacted" (W6 step 6); bookings per week; reviews requested vs received. Schedule a weekly email to Alan.
- **Site files:** none.
- **Data sent:** none.
- **Consent:** None.
- **Effort:** S.

## 12. Call tracking numbers per source

- **For the business:** shows which ads or pages make the phone ring.
- **HighLevel feature:** LC Phone numbers with number pools / swap script (Settings > Phone System).
- **Caution:** swapping 801-855-8535 on the site can hurt local search (the number must match the Google Business Profile), adds a HighLevel script to every page, and call recording triggers California and Florida all-party consent. Recommended: **don't swap numbers on the site.** If needed, use one separate tracking number only in paid ads, with recording off or with a spoken notice.
- **Site files:** none under the recommendation.
- **Consent:** Legal (call recording notice; vendor list).
- **Effort:** M.

## 13. Webhook security (anything HighLevel sends back to us)

Nothing on the site receives webhooks today, and launch doesn't need any. If a later step does (for example W12 telling a reporting function a loan closed, or offline conversion import):

- **Marketplace-app webhooks** (only if Summit builds a private Marketplace app): HighLevel signs each delivery with Ed25519 in the `X-GHL-Signature` header (base64). Verify against HighLevel's published public keys **using the raw request body bytes**, not re-serialized JSON. HighLevel is rotating its signing key: after **December 21, 2026, 07:30 UTC** only the new key is used, so accept either key during the change and keep both keys in config, not code. The older `X-WH-Signature` (RSA) header is legacy; don't rely on it. Reject a missing header, `N/A`, or a failed check with 401. Use `webhookId` to drop duplicates. The guide doesn't describe replay protection, so also reject deliveries whose `timestamp` is more than 5 minutes old.
- **Workflow "Webhook / Custom Webhook" actions** (Automation > Workflows): HighLevel's signing guide covers app webhooks, not these actions. Treat them as unsigned: send a long random secret in a custom header, store it only in the host's secret settings, compare in constant time, allow only POST with JSON, apply the same size limit and logging rules as `/api/lead` (no personal data in logs), and send only ids, not borrower details.
- **API keys:** the Private Integration Token stays server-side with the three scopes in `highlevel-setup.md` step 6; a separate token, with only the scopes it needs, for any new function. Rotate every 90 days.
- **Site files (when needed):** a new `server/hl-webhook.mjs` with its own switch, plus tests; nothing now.
- **Consent:** None.
- **Effort:** S per webhook.

---

## CSP summary (per widget, only on pages that load it)

| Widget | Directive and host | Source |
|---|---|---|
| Chat widget (#5, #6) | `script-src https://widgets.leadconnectorhq.com`; `connect-src https://msgsndr.com`; plus whatever the staging console shows (likely `style-src 'unsafe-inline'`, image/font CDN, WebSocket) | HighLevel help: Web Chat Widget advanced configurations (verified); extras not verified |
| Booking calendar (#2) | `frame-src` + optional `script-src`: hosts from Calendars > Share > Embed Code (commonly `api.leadconnectorhq.com`, `link.msgsndr.com`) | Not verified; check the embed code |
| Reviews widget (#10) | `frame-src` (+ `script-src` if the embed has a script): hosts from Reputation > Widgets > Copy Code | Not verified; check the embed code |
| Lead forms (#1) | `connect-src 'self'` only | Built; HighLevel is never called from the browser |

## Questions for the legal checker

(Listed here because `docs/compliance/` is being edited separately. Please carry them into the compliance docs.)

1. **Missed-call text-back (#4):** is one automatic, non-marketing text to a person who just called Summit allowed without prior written consent under the Florida and Texas telephone-solicitation laws and the FCC's November 2026 opt-out rules? Should after-hours missed calls wait until 8 a.m. recipient time?
2. **Chat widget phone field (#5):** if the chat widget asks for a phone number, does it need the full `sms_question` checkbox, unticked, and is it a second SMS opt-in on pages that already have one (a listed 10DLC rejection risk)?
3. **Pre-chat notice (#5):** if HighLevel's own pre-chat step can't show a link and a Start chat action, is the site-side gate (notice in our dialog, widget loads only after Start chat) the preferred way to meet C2?
4. **Conversation AI (#6):** approve the bot instructions and the 30-prompt test set, with monthly licensed-LO review.
5. **Review requests (#8):** approve the email wording; confirm no incentive language and no gating. Email only.
6. **Reviews widget (#10):** privacy policy line for embedded third-party review content.
7. **Attribution (#9):** privacy policy line covering first-touch campaign data and ad click ids (`gclid`, `gbraid`, `wbraid`, `msclkid`) kept in `sessionStorage` and stored in HighLevel.
8. **Calendar (#2):** the booking form's consent wording must match `lead-consent.mjs`; are reminder texts allowed only with `consent-sms-loan`?
9. **10DLC (#3):** privacy policy sentence that mobile numbers and SMS consent are never shared with third parties for marketing; terms page SMS section; the C3 registration question (Texas, Utah, Idaho).
10. **Call tracking (#12):** if Alan ever wants it, the recording notice wording.

## Decisions for Alan

- Port 801-855-8535 to LC Phone for texting and missed-call text-back, or buy a new local number for texting? (#3, #4)
- Business hours for W6 and the chat away message.

## Not verified

- Exact hosts in the calendar and reviews embed codes: read them from the Embed Code / Copy Code output in the Summit sub-account.
- The chat widget's full host list beyond `widgets.leadconnectorhq.com` and `msgsndr.com`: check the browser console on a staging build.
- Whether HighLevel's chat pre-chat form can show a linked notice and require a Start chat click: check in Sites > Chat Widget.
- Whether the Summit Google Business Profile is connected to a Summit-owned HighLevel sub-account: check Reputation > Overview.

## Sources (HighLevel official, read December 8, 2026)

- Review widgets: https://help.gohighlevel.com/support/solutions/articles/155000000997-customizing-review-widgets-in-reputation
- Review request action: https://help.gohighlevel.com/support/solutions/articles/155000003291-workflow-action-review-request ; sending review requests: https://help.gohighlevel.com/support/solutions/articles/48001222668-how-to-send-review-requests
- Chat widget API and hosts: https://help.gohighlevel.com/support/solutions/articles/48001191051-web-chat-widget-advanced-configurations-public-api-events
- Web chat in Conversations: https://help.gohighlevel.com/support/solutions/articles/155000007355-web-chat-inside-conversations
- Conversation AI setup: https://help.gohighlevel.com/support/solutions/articles/155000004401-how-to-set-up-a-conversation-ai-bot ; channels: https://help.gohighlevel.com/support/solutions/articles/155000008266-how-to-manage-conversation-ai-bot-channels-and-routing
- Missed call text back: https://help.gohighlevel.com/support/solutions/articles/48001239140-where-and-how-to-configure-the-missed-call-text-back-feature
- A2P 10DLC: https://help.gohighlevel.com/support/solutions/articles/155000002380-what-is-a2p-10-dlc-brand-and-campaign-registration ; campaign steps: https://help.gohighlevel.com/support/solutions/articles/155000004539-a2p-campaign-registration-step-by-step-guide-and-faqs ; brand: https://help.gohighlevel.com/support/solutions/articles/155000008140-registering-your-a2p-brand ; linking numbers: https://help.gohighlevel.com/support/solutions/articles/155000008316-error-30034-how-to-link-a-phone-number-to-an-approved-a2p-campaign ; fees: https://help.gohighlevel.com/support/solutions/articles/155000005200-a2p-10dlc-messaging-fees-registration-monthly-and-carrier-costs
- Calendar embed: https://help.gohighlevel.com/support/solutions/articles/48000982201-embedding-highlevel-calendars-using-html-code
- Attribution source: https://help.gohighlevel.com/support/solutions/articles/48001219997-understanding-attribution-source
- Webhook signatures: https://marketplace.gohighlevel.com/docs/webhook/WebhookIntegrationGuide
- Iframe rendering of the reviews widget (HighLevel ideas board): https://ideas.gohighlevel.com/reputation-management/p/crawlable-embed-review-widget-native-schema-markup-injection-for-seo
