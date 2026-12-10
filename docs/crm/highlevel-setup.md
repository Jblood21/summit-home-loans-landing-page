# HighLevel setup for website leads

For Alan. Dec 7 2026, updated Dec 9. Nothing here is live. The website code is built and switched off (`LEADS_ENABLED = false`). Turning it on collects personal data, so it waits for your yes, a Summit-owned HighLevel sub-account, and the checks in step 9.

How it works: a visitor fills in a form on summithomeloans.com → the site sends it to our own server function at `/api/lead` → the function checks it and calls HighLevel's API → HighLevel tags the contact, and the tag starts a workflow that sends the email. The HighLevel token lives only in the host's secret settings, never in the browser.

Code: `dist/lead-capture.mjs` (browser), `dist/lead-forms.mjs` (forms, fields, tags), `dist/lead-consent.mjs` (consent wording), `server/lead-handler.mjs` (server), `functions/api/lead.js` (Cloudflare Pages), `netlify/functions/lead.mjs` (Netlify), `.env.example` (setting names). Where each form sits: `docs/crm/form-wiring.md`. Email copy: `docs/crm/emails/`.

## 1. Before you start

- [ ] Confirm the HighLevel sub-account belongs to Summit Home Loans LLC (not The Mortgage Expert or CFG) and note its data location and subprocessors for the privacy policy (policy notes item 5).
- [ ] Set up a sending domain for email, ideally a subdomain such as `mail.summithomeloans.com`, with SPF, DKIM and DMARC records (Settings > Email Services). Send as a real person, e.g. "Alan Blood, Summit Home Loans".
- [ ] Put the business address in the email footer settings: Summit Home Loans LLC, 375 N Main St, Suite 201, Kaysville, UT 84037.
- [ ] Texting: only after A2P 10DLC registration, and only with the tag for that kind of text: `consent-sms` for texts about a question, `consent-sms-loan` for appointments, documents and loan updates, `consent-sms-event-reminders` for event reminders. No tag covers marketing texts. The email workflows below never text a borrower.

## 2. Custom fields

Settings > Custom Fields > Contact. Create these with exactly these keys (HighLevel shows them as `contact.<key>`). If HighLevel won't accept a key as written, copy each field's id into the `HIGHLEVEL_CUSTOM_FIELD_IDS` setting instead (step 6).

| Key | Type | Options / notes |
|---|---|---|
| `sh_contact_role` | Dropdown (single) | Borrower, Realtor, Other |
| `sh_loan_purpose` | Dropdown (single) | Purchase, Refinance, Cash-out, Reverse, Not sure |
| `sh_occupancy` | Dropdown (single) | Primary home, Second home, Investment property, Not sure yet |
| `sh_first_time_buyer` | Dropdown (single) | Yes, No, Not sure |
| `sh_property_type` | Dropdown (single) | Single-family home, Townhome, Condo, 2–4 unit property, Manufactured home, Other or not sure |
| `sh_property_zip` | Text | |
| `sh_price_or_value` | Monetary | |
| `sh_refi_cash_out` | Monetary | new loan amount on a refinance comparison |
| `sh_down_payment` | Monetary | Home Plan only |
| `sh_mortgage_balance` | Monetary | Reverse mortgage request only |
| `sh_asking_for` | Dropdown (single) | Myself, A parent or family member, Someone else. Reverse mortgage request only |
| `sh_credit_band` | Dropdown (single) | 780+, 760–779, 740–759, 720–739, 700–719, 680–699, 660–679, 640–659, 620–639, 600–619, 599 & below, Not sure |
| `sh_term_years` | Dropdown (single) | 30, 20, 15, 10 |
| `sh_loans_compared` | Multiple options | FHA, Conventional 3% minimum, Conventional 5% minimum, Conventional custom, Lower rate, higher points, Middle rate and points, Higher rate, no points |
| `sh_target_move_date` | Text | YYYY-MM |
| `sh_timeline` | Dropdown (single) | 0–3 months, 3–6 months, 6–12 months, 12+ months, Just looking |
| `sh_has_agent` | Dropdown (single) | Yes, No, Not yet |
| `sh_quote_review_requested` | Dropdown (single) | Yes, No |
| `sh_message` | Large text | |
| `sh_brokerage` | Text | Realtors |
| `sh_license_number` | Text | Realtors |
| `sh_partner_tools` | Multiple options | LoanBaseCamp, ARIVE portal, Touradoor |
| `sh_landing_page`, `sh_referrer` | Text | first touch |
| `sh_utm_source`, `sh_utm_medium`, `sh_utm_campaign`, `sh_utm_term`, `sh_utm_content`, `sh_gclid`, `sh_gbraid`, `sh_wbraid`, `sh_msclkid` | Text | first touch (ad click ids; see `highlevel-opportunities.md` #9) |
| `sh_consent_email` | Dropdown (single) | Yes, No |
| `sh_consent_email_at` | Text | ISO time from our server |
| `sh_consent_sms` | Dropdown (single) | Yes, No. The "about my question" box |
| `sh_consent_sms_at` | Text | ISO time from our server |
| `sh_consent_sms_loan` | Dropdown (single) | Yes, No. The "about my loan" box |
| `sh_consent_sms_loan_at` | Text | ISO time from our server |
| `sh_consent_text_version` | Text | e.g. `download-email-2026-12-v1` |
| `sh_consent_page` | Text | page path the box was ticked on |
| `sh_consent_ip` | Text | captured by the server function |

The event and training fields, including `sh_consent_sms_event`, are in `events-and-training.md`.

Every lead also gets a note with the details and the exact consent wording the person saw.

## 3. Tags

HighLevel lowercases tags. The server adds them with the Add Tags call, so existing tags are never wiped.

Category tags (from the research): `web-lead`, `web-quote-wizard`, `web-home-plan`, `web-second-opinion`, `web-reverse-mortgage`, `web-contact`, `web-booking`, `realtor-partner`, `realtor-referral`, `purchase`, `refinance`, `first-time-buyer`, `consent-sms` (question box), `consent-sms-loan` (loan box), `consent-email-only`. The research's `newsletter` tag is replaced by `sh_newsletter`.

Workflow trigger tags (new):

| Tag | Added when | Starts |
|---|---|---|
| `sh_newsletter` | newsletter signup | W1 |
| `sh_newsletter_confirmed` | the person clicks the confirm link (W1) | newsletter sends |
| `sh_download_first_home_checklist` | email-me, first-home checklist | W2 |
| `sh_download_move_up_worksheet` | email-me, buy-your-next-home worksheet | W2 |
| `sh_download_compare_le_worksheet` | email-me, Loan Estimate worksheet | W2 |
| `sh_download_refinance_checklist` | email-me, refinance checklist | W2 |
| `sh_download_reverse_checklist` | email-me, reverse mortgage checklist | W2 |
| `sh_email_rate_comparison` | "Email me this comparison" on /mortgage-rates/ | W3 |
| `sh_second_opinion_request` | quote-review request form | W4 |
| `sh_new_request` | any form that creates an opportunity | W6 |
| `web-reverse-mortgage` | reverse mortgage request (`reverse` is added too and stays on the contact) | W17 |
| `sh_second_opinion_upload` | staff or the upload vendor, when a quote file arrives | W5 |
| `sh_followup_stop` | staff, or a workflow goal (reply or booking) | removes from W2/W3 follow-ups |
| `sh_review_request` | staff, for a closed client Summit chooses to ask | W12 (`highlevel-opportunities.md` #8) |

For `sh_review_request`: Same message to everyone we ask, with no reward. Don't choose people by how happy you think they are.

**Text blocking (Do Not Disturb for SMS).** After a form with a phone number is saved, the server checks the contact:

- The person once texted STOP and HighLevel shows the status "permanent": nothing changes. The request still comes in.
- Texts were blocked and the person ticks a text box now: only the ticked consent comes back. The other text consents go to "No", their tags come off, and then texts are unblocked.
- No box ticked, no earlier text consent: texts are blocked.
- No box ticked, but they agreed earlier: nothing changes.

## 4. Pipelines

Opportunities > Pipelines.

- **Borrower leads**: New web lead → Contacted → Consult booked → Application started (ARIVE) → Pre-approved → Under contract → Closed won / Lost. Lost reasons: no response, went elsewhere, not qualified, not ready.
- **Realtor partners**: New agent → Intro meeting → Tools set up → First referral → Active partner → Dormant.

The server creates an opportunity in the first stage for: rate comparison email, quote review request, reverse mortgage request, contact form, Home Plan send (Borrower leads) and Realtor sign-up (Realtor partners). PDF downloads and newsletter signups don't create one; W2 creates a task instead, and the advisor opens an opportunity when there's a real conversation. Leave "allow duplicate opportunities" off; the server treats "already has one" as fine.

## 5. Workflows

Automation > Workflows. Build each one in HighLevel's builder. Email copy is in `docs/crm/emails/`; paste the body, keep the merge fields, and use the builder's own unsubscribe link (HighLevel adds the address and unsubscribe footer from step 1; check it shows on a test send).

For every workflow: turn on "Allow re-entry" only where noted, add a goal "Contact replied" and "Appointment booked" to the follow-up workflows so they stop when a person responds, and never add an SMS step without checking for the tag that covers that text (step 1).

W1 to W4, W6 and W17 remove their trigger tag in the first step and allow re-entry. Adding a tag the contact already has starts nothing, so without this a second request would get no email and no alert.

**W1. Newsletter double opt-in**
1. Trigger: Contact tag added = `sh_newsletter`. Re-entry on. First step: remove `sh_newsletter`. If the contact already has `sh_newsletter_confirmed`, end.
2. Send email `newsletter-confirm.md`. The button uses a HighLevel trigger link that adds tag `sh_newsletter_confirmed`.
3. Wait until the trigger link is clicked, timeout 7 days.
4. Clicked: send `newsletter-welcome.md`. Not clicked after 7 days: end. No reminder. They can sign up again.
5. Newsletter sends go only to contacts tagged `sh_newsletter_confirmed`.

**W2. PDF email and follow-up** (one workflow with five triggers, or one per PDF; one per PDF is easier to read)
1. Trigger: tag added = the PDF's `sh_download_*` tag. Re-entry on. First step: remove that tag.
2. Immediately: send that PDF's email (`download-*.md`, message 0).
3. Send the follow-ups on the days listed at the top of that PDF's email file (first-home: day 2, 6, 13; reverse: day 4, 14; the others: day 2, 6). Before each one, check: no reply, no booking, no `sh_followup_stop`.
4. Business days only, sent between 8 a.m. and 6 p.m. Mountain.
5. After the last follow-up, wait 2 days.
6. Then: create a task for the assigned advisor (or Alan if unassigned), due next business day: "Check in by email: downloaded {PDF}". No call task unless the contact has a phone number and asked to be contacted.
7. Someone who asks for the same PDF again gets it again. On the step 8 test, check that a second request doesn't send two sets of follow-ups.

**W3. Rate comparison email**
1. Trigger: tag added = `sh_email_rate_comparison`. Re-entry on. First step: remove that tag.
2. Immediately: send `rate-comparison.md` message 0. It shows only the inputs (purpose, ZIP, price, term, loans compared) from custom fields. No rates, APRs or payments.
3. Internal notification to the assigned advisor: "Sample comparison emailed to {{contact.first_name}}; opportunity is in New web lead."
4. Wait 2 days → follow-up 1; wait 5 days → follow-up 2. Goal: replied or booked.

**W4. Second-opinion request (speed to lead)**
1. Trigger: tag added = `sh_second_opinion_request`. Re-entry on. First step: remove that tag.
2. Immediately: send `second-opinion-received.md` part A (request received, how the secure upload works).
3. Nothing more here. The same form adds `sh_new_request`, which starts the W6 alert.

**W5. Second-opinion quote received**
1. Trigger: tag added = `sh_second_opinion_upload`.
2. Send `second-opinion-received.md` part B.
3. Task for the assigned advisor, due same business day: "Review uploaded quote, reply with findings."

**W6. Speed-to-lead alert (under 5 minutes in business hours)**
0. Fill in first: alert person [name], backup [name].
1. Trigger: tag added = `sh_new_request` (every form that creates an opportunity, including a repeat request from someone who already has one). Re-entry on. First step: remove `sh_new_request`.
2. If/else on time: within business hours (set Summit's hours in the workflow's time window; [confirm hours with Alan]).
3. In hours: internal SMS and email to [alert person] right away ("New web lead: {{contact.first_name}}, {{contact.source}}. Call within 5 minutes."), plus a task due in 5 minutes. Wait 5 minutes. If the opportunity is still in its first stage, notify [backup]. On a repeat request the opportunity may already be in a later stage, so alert [backup] at the same time.
4. After hours: internal email to [alert person], task due at 9:00 next business day. No auto-text to the lead.
5. Round-robin or named owner: set `assignedTo` in the workflow (Assign to user). James Blood is never the assignee for booking.
6. Weekly: report time from opportunity created to stage Contacted.

**W17. Reverse mortgage request**
1. Trigger: tag added = `web-reverse-mortgage`. Re-entry on. First step: remove that tag (`reverse` stays).
2. Immediately: send `reverse-request-received.md`.
3. Task for [licensed reverse mortgage advisor], due in 1 business day: "Call about the reverse mortgage request." If there's no phone number, reply by email. W6 sends the alert.
4. No automatic follow-ups. Anything sent later mentions HUD-approved counseling and has no payment or loan-amount figures.

## 6. API access (Private Integration Token)

1. Settings > Private Integrations (sub-account level) > Create.
2. Name: `summithomeloans.com lead form`. Scopes: **contacts.readonly**, **contacts.write** and **opportunities.write** only. The read scope is for the text-blocking check in step 3.
3. Copy the token once. Paste it into the host's secret settings as `HIGHLEVEL_TOKEN`. Never into a file, an email or a chat.
4. Copy the Location ID (Settings > Business Profile) into `HIGHLEVEL_LOCATION_ID`.
5. Copy the pipeline ids and first-stage ids into `HIGHLEVEL_PIPELINE_BORROWER_ID`, `HIGHLEVEL_STAGE_BORROWER_NEW_ID`, `HIGHLEVEL_PIPELINE_REALTOR_ID`, `HIGHLEVEL_STAGE_REALTOR_NEW_ID` (the ids show in the pipeline's URL or via the pipelines API).
6. Rotate the token every 90 days and whenever someone with access leaves.

API facts the code relies on, from HighLevel's docs (marketplace.gohighlevel.com/docs/ghl, checked Dec 7 2026): base `https://services.leadconnectorhq.com`; header `Version: v3`; `POST /contacts/upsert` (tags would replace existing tags, so the code doesn't send them there); `POST /contacts/{id}/tags`; `POST /opportunities/` (duplicate returns `OPPORTUNITY_NO_DUPLICATE`); `POST /contacts/{id}/notes`. Checked Dec 9 2026: `GET /contacts/{id}` (needs contacts.readonly), `PUT /contacts/{id}` (changes only the fields and channels sent), `DELETE /contacts/{id}/tags`. HighLevel refuses any API change to or from the SMS status "permanent" with a 401, so the upsert never sends text settings. If HighLevel changes the version header, set `HIGHLEVEL_API_VERSION` instead of editing code.

## 7. Host settings

Cloudflare Pages (recommended in launch decision D1): the `functions/` folder at the repo root deploys with the site; `dist` is the output folder. Set the variables from `.env.example` under Settings > Variables and Secrets, as encrypted secrets for the token. Add a WAF rate-limiting rule on `/api/lead` (e.g. 10 requests per minute per IP); the function's own limit is a backup only.

Netlify: `netlify/functions/lead.mjs` serves `/api/lead`. Set the same variables under Site configuration > Environment variables.

Spam: Turnstile is optional. To use it, create a widget in Cloudflare, put the site key in `TURNSTILE_SITE_KEY` (`dist/lead-config.mjs`) and the secret in `TURNSTILE_SECRET_KEY`, and add `https://challenges.cloudflare.com` to `script-src` and `frame-src` on form pages.

The function logs only event names, status codes, the form id and a random request id. No names, emails, phone numbers or IPs.

## 8. Test before switching on

On a staging or preview deployment only:
1. Set `LEADS_ENABLED=true` in the preview environment's variables (not production).
2. Make a test build where `dist/lead-config.mjs` has `LEADS_ENABLED = true` and each form page's CSP has `connect-src 'self'`.
3. Send each form twice with the same address, one you control (`name+test@example.com` style aliases): newsletter, all five PDFs, rate comparison, quote review, reverse mortgage request, contact. Add Home Plan and Realtor sign-up when those forms are on a page.
4. Check in HighLevel: contact fields filled, tags added, existing tags kept on a second submit, note shows the consent text, opportunity in the right stage, W1–W4, W6 and W17 fire both times (W1 only until the address is confirmed), emails arrive with working links, footer and unsubscribe.
5. Check texts with a test phone: send a form with no text box (texts blocked), then with the question box (unblocked, only `consent-sms`). Once texting works, reply STOP and send the form again: the request must still come in.
6. Check spam handling: a submit in under 3 seconds and one with the hidden field filled create nothing.
7. Check the host logs contain no personal data.
8. Delete the test contacts.

## 9. Switch on (needs Alan's yes)

- [ ] Alan approves collecting personal data through the site (AGENTS.md rule 2), and the newsletter (launch decision D6).
- [ ] Counsel approves the two new consent texts (`download_email`, `comparison_email` in `dist/lead-consent.mjs`) and the existing ones.
- [ ] Privacy policy updated for HighLevel, the forms and the first-touch `sessionStorage` item.
- [ ] Step 8 passed.
- [ ] Host: `LEADS_ENABLED=true` and all HighLevel variables set for production.
- [ ] Code, in one change: `LEADS_ENABLED = true` in `dist/lead-config.mjs`; add `connect-src 'self'` to the meta CSP of every page with a form (the pages in `form-wiring.md`; the host header CSP from `tools/security/site-policy.mjs` already allows `'self'`, and `tools/build-production.mjs` adds the Turnstile origin when a site key is set); update `tools/tests/lead-handler.test.mjs` (it checks the flag is off and `connect-src` is closed) and `tools/tests/buy-before-you-sell.test.mjs` if that page has a form; `npm test`.
- [ ] Deploy, then submit one real test per form and delete the test contacts.

To switch off fast: set `LEADS_ENABLED=false` in the host settings. The function refuses everything at once, and forms show "That didn't go through... call 801-855-8535". Then flip the flag in `dist/lead-config.mjs` back too.
