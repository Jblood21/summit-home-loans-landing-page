# Realtor events, training library and QR codes

For Alan. December 8, 2026. **Nothing here is live.** The pages are built and every form is switched off (`LEADS_ENABLED = false`). All events and trainings on the site today are labeled samples.

What agents see:

- `/realtors/events/`: upcoming trainings as a list and a month calendar, and past trainings below. Each event has its own page at `/realtors/events/<slug>/` with the time (Mountain), place or online note, presenter, CE note, seats left if set, an "Add to calendar" file and a registration form.
- `/realtors/training/`: slides and videos from each training, one page per training at `/realtors/training/<slug>/`. A short form (name, email, brokerage) shows the download links.
- `/realtors/qr-sheet/`: a printable page of QR codes for each training page and each upcoming event. Not linked from the site and noindex, but **not private**: anyone with the address can open it.

Every new page is `noindex` like the rest of the preview. The Realtors page and the shared footer link to the calendar and the library.

## How to add or change an event

1. Edit `content/events.json`. Times are Mountain, written `2027-01-14T09:00`. Fields: `slug` (lowercase-with-dashes, becomes the URL and the HighLevel tag), `title`, `start`, `end`, `format` (`in-person`, `online` or `hybrid`), `location` (`name`, `address`), `presenter`, `summary` (one sentence, 70–160 characters with the date), `description` (paragraphs), `ce` (the exact CE line; see the legal section before writing anything but "No CE credit"), optional `seatsLeft` (0 shows "Full", no form), optional `onlineUrl` (shown on the page; leave it out to email it only to people who register), optional `training` (the slug of its slides).
2. Slides and videos: put the PDF (and MP4, if not on YouTube) in `dist/realtors/training/files/`, then add the training to `content/trainings.json` with `deck: {file, label}` and `video: {type: "youtube", url}` or `{type: "mp4", file}`. YouTube is a link, not an embed, so pages need no new CSP.
3. Run `node tools/events/build-events.mjs`, then `node tools/seo/llms.mjs`, then `npm test`.
4. **Rebuild after each event.** Past events move to "Past trainings" when the build runs, not on their own. `--now=2027-01-15T00:00:00Z` previews a date.
5. Remove every `"sample": true` item before launch. The build prints how many are left.

The build also writes `dist/realtors/realtor-catalog.mjs` (the only events and trainings the server will accept) and the matching rows in `docs/handoff/route-manifest.csv` (index pages "yes" for the production sitemap; sample pages and the QR sheet "no").

## Forms and what they send

Both forms use the shared lead capture (`dist/lead-capture.mjs` → `/api/lead` → HighLevel). While leads are off they check the fields and show the same "This preview doesn't send anything yet" message as every other form.

| Form | Fields | Consent | Tags | Opportunity |
|---|---|---|---|---|
| `event_rsvp` | first and last name, email, mobile, brokerage, license number (optional), event slug (hidden) | `event_rsvp_notice` (notice), `sms_event_reminder` (checkbox, unticked, optional) | `realtor`, `event-rsvp`, `event:<slug>`, plus `consent-sms-event-reminders` if the box is ticked | none |
| `training_download` | first name, last name (optional), email, brokerage, training slug (hidden) | `training_notice` (notice) | `realtor`, `training-download`, `training:<slug>` | none |

- The browser sends only the slug. The server looks up the title, date and time in the catalog and refuses unknown slugs, sample events, sample trainings and events that have ended.
- The reminder-text box records `sh_consent_sms_event` and tag `consent-sms-event-reminders`. It does **not** add `consent-sms` or `consent-sms-loan`, so no other workflow can text these people. A mobile number without the box gets HighLevel's SMS DND, unless the person agreed to texts earlier (`highlevel-setup.md` step 3).
- No opportunity is created. An RSVP isn't a referral relationship, and tying training attendance to the Realtor pipeline invites the RESPA question below.

**Soft gate.** The training files are ordinary static files. The form decides when the links appear on the page, but anyone with a file's address can download it, and people without JavaScript see the links straight away (`<noscript>`). Don't put anything in the library that must stay private. A real gate needs signed, expiring links from a server, which this static site doesn't have.

**While leads are off**, a valid training form shows the links without sending anything, with a note saying so, so the library can be tested. When leads are on, the links show only after the server answers "ok".

## HighLevel setup

### Custom fields (Settings > Custom Fields > Contact)

Add these to the list in `highlevel-setup.md` step 2. `sh_brokerage` and `sh_license_number` already exist.

| Key | Type | Notes |
|---|---|---|
| `sh_event_slug` | Text | last event registered for |
| `sh_event_title` | Text | from the catalog |
| `sh_event_start` | Text | ISO time, UTC, e.g. `2027-01-14T16:00:00.000Z` |
| `sh_event_date` | Date | Mountain date, `YYYY-MM-DD` |
| `sh_event_when` | Text | as shown on the page, e.g. "Thursday, January 14, 2027, 9:00–10:30 a.m. Mountain Time" |
| `sh_training_slug` | Text | last training downloaded |
| `sh_training_title` | Text | |
| `sh_consent_sms_event` | Dropdown (single) | Yes, No |
| `sh_consent_sms_event_at` | Text | ISO time from our server |

The event fields hold only the **latest** registration. An agent who signs up for two events keeps both `event:<slug>` tags, so the workflows below key off the tag, not the fields.

### Tags

| Tag | Added by | Meaning |
|---|---|---|
| `realtor` | server | contact is a real estate agent |
| `event-rsvp` | server | registered for at least one event |
| `event:<slug>` | server | registered for that event; starts its workflow |
| `consent-sms-event-reminders` | server | ticked the reminder-text box (event reminders only) |
| `training-download` | server | asked for at least one training's files |
| `training:<slug>` | server | asked for that training's files |
| `attended:<slug>` | staff | came to that event |
| `no-show:<slug>` | staff | registered and didn't come |
| `event-cancelled:<slug>` | staff | told us they can't come; stops reminders |

HighLevel lowercases tags. Slugs are already lowercase.

### Workflow: one per event (copy a template)

Build one template workflow, "EV template", and copy it for each event. One workflow per event keeps the reminder times fixed and works when an agent registers for several events.

1. **Trigger:** Contact tag added = `event:<slug>`. Re-entry off.
2. **Confirmation email, immediately** (`emails/event-confirmation.md`). Title, time, place (or "we'll email the link the day before" for online), a link to the event page and its "Add to calendar" file, and Summit's phone number. For online events, include the meeting link here or in the reminders.
3. **Wait** until the event start minus 24 hours (Wait step, specific date and time). If the person registered later than that, the step continues at once; add an If/Else so a late registrant gets only the 1-hour reminder.
4. **24-hour reminder:** email. Then If/Else: tag `consent-sms-event-reminders` present and no DND → text. Otherwise no text.
5. **Wait** until start minus 1 hour. **1-hour reminder:** email; text only with the same check.
6. Goal or If/Else before each reminder: stop if tag `event-cancelled:<slug>` is present.
7. **Wait** until the next business day, 9:00 a.m. Mountain (staff mark attendance before then; see below).
8. **If/Else on attendance:**
   - `attended:<slug>` → "Thanks for coming" email with the materials link (`/realtors/training/<training-slug>/`).
   - `no-show:<slug>` → "Sorry we missed you" email with the same link and the next date if one is set.
   - Neither tag → internal task for Alan: "Mark attendance for <event>".
9. **Next-event invite:** not automatic. When the next event is on the site, send one email campaign to a Smart List: tag `realtor` AND (`event-rsvp` OR `training-download`), excluding unsubscribed contacts. Same list for everyone, whether or not they've sent Summit business (RESPA, below).

Texts: start every one with "Summit Home Loans:", keep them to the event (no rates or offers), end with "Reply STOP to opt out." Example: "Summit Home Loans: reminder, Buy before you sell is tomorrow at 9:00 a.m., 375 N Main St, Kaysville. Reply STOP to opt out." Send only between 8 a.m. and 8 p.m. in the recipient's time zone (set the workflow's time window).

### Training download workflow

Trigger: tag added `training:<slug>`, one workflow per training. `training-download` stays on the contact for lists. Re-entry on; remove the trigger tag in the first step, so a second download gets an email too. Send `emails/training-download.md`, one email with the training page link. Internal note only; no task, no opportunity, no follow-up sequence unless Alan decides otherwise.

### Marking attendance

- Before the event, open Contacts > Smart Lists, filter tag `event:<slug>`, and print or export it as the sign-in sheet.
- After the event, filter the same list, tick the people who came, Bulk Actions > Add Tag `attended:<slug>`. Tick the rest, add `no-show:<slug>`. Do it before 9:00 a.m. the next business day.
- Online events: use the meeting tool's attendance report to tick the same list.
- Walk-ins who didn't register: add them as contacts by hand with tag `attended:<slug>`. Don't add them to email or text lists unless they ask.

## QR codes

The build writes one SVG per training page (`/realtors/training/<slug>/qr.svg`) and per event (`/realtors/events/<slug>/qr.svg`). Each opens the page with `?src=qr&utm_source=qr&utm_medium=event&utm_campaign=<slug>`, so a visit from a printed code shows as source "qr" in the first-touch fields (`sh_utm_*`) when leads are on. The QR sheet shows the codes for every training and every upcoming event and prints two to a row.

The encoder is our own (`tools/events/qr.mjs`, byte mode, error correction level M, versions 1–10), so the public site gets no new code or dependency. The tests check it against published values and decode every generated SVG back to its address.

## Switching on

Follow `highlevel-setup.md` step 9. For these pages, set `LEADS_ENABLED = true` in `dist/lead-config.mjs` and rerun the build: it adds `connect-src 'self'` to the event and training pages that have a form. Don't edit the generated pages by hand. Before switching on: legal sign-off below, the custom fields and tags above, one event workflow tested end to end with a test contact, and no sample events or trainings left.

## For the legal checker

Questions only; nothing below is decided. Policy notes C1 (RESPA) and C4 (consent texts) are the starting points.

1. **RESPA Section 8, free trainings for agents.** C1 allows "normal promotional and educational activities" that aren't conditioned on referrals and don't pay the agent's own expenses (12 CFR 1024.14(g)(1)(vi)). Are free trainings at Summit's office or online within that, given: open to any agent, the same invite list for everyone, no opportunity or referral tracking tied to attendance, Summit-branded materials only? What about coffee or food at in-person sessions (C1 condition 5 says no meals)? Can the slides be shared with agents' own branding added? The site says "free and open to any real estate agent"; confirm that's a promise Summit will keep.
2. **CE credit.** C1 condition 5 lists "paid continuing-education fees" as not allowed. Is offering a free course that earns Utah CE hours a thing of value that pays an expense agents would otherwise have (they must buy CE to renew)? If CE is ever offered, what must the page say: the Utah Division of Real Estate course certification number, hours, provider? Until answered, every event says "No CE credit for this session." Don't write "CE approved" or "earn CE" anywhere.
3. **Reminder texts.** New checkbox `sms_event_reminder` (version `sms-event-reminder-2026-12-v1`, draft): "Text me reminders about this event at the mobile number above: up to two texts, the day before and an hour before. Message and data rates may apply. Reply STOP to opt out, HELP for help. Not required to register." Is this enough for informational texts under the TCPA, Florida 501.059 and the FCC's November 2026 opt-out rules? Does it need to be in the 10DLC campaign's sample messages and use case? Is a separate, event-only consent the right design (it deliberately does not grant `consent-sms` or `consent-sms-loan`)? Quiet hours for reminders?
4. **Mobile number is required to register.** The form requires it so Summit can call if an event changes. Is the notice ("call you if the event changes") enough, or should mobile be optional? Note: a number without the text box turns on HighLevel SMS DND only if the person never agreed to texts. Earlier consent and earlier opt-outs are left alone (changed Dec 9, 2026).
5. **Email consent by notice.** `event_rsvp_notice` and `training_notice` tell people Summit will email them about future Realtor trainings, with no checkbox. CAN-SPAM doesn't need opt-in, and these are business contacts, but the newsletter uses a checkbox. Is a notice enough here, or should future-training emails be a separate optional box?
6. **Recordings.** If sessions are recorded for the library, online attendees may be in California or Florida (all-party consent; C2). What notice goes on the registration form and at the start of the session?
7. **Slides as advertising.** Slides agents may pass to buyers can be mortgage advertising (Reg Z, MAP rule, Utah). Do decks need the NMLS line, Equal Housing Opportunity and the trigger-term rules on any example payment or rate? Sample payment examples should be labeled as such, like the site's tools.
8. **Privacy policy.** Add event registration, training downloads, brokerage and license number, attendance tags, and the QR/UTM tracking parameter (`?src=qr`) to the privacy policy's list of what Summit collects.
9. **The word "free"** appears in the events page description and `llms.txt`. Fine to keep if item 1 is answered yes.

## What Alan needs to provide

- The real event list: title, date, start and end time, in person or online (address or meeting tool), presenter, a one-sentence summary and a short description, seat limit if any.
- Slide decks as PDFs, and videos as unlisted YouTube links or MP4 files, one per training.
- CE details only if legal says yes to item 2: course certification number, hours, provider name.
- Decisions: food at in-person sessions (legal item 1), whether mobile is required (item 4), whether to record sessions (item 6).

## Not verified

- HighLevel's Wait step "specific date/time" and the If/Else on tags work as described: check in Automation > Workflows on the Summit sub-account.
- HighLevel accepts tags with a colon (`event:<slug>`): add one by hand to a test contact.
- HighLevel Date custom field accepts `YYYY-MM-DD` from the API: check on the step 8 test in `highlevel-setup.md`.
- The QR codes were checked by our own decoder and published test values, not by a phone camera: scan one printed code from the QR sheet with an iPhone and an Android phone before printing in bulk.
- The `.ics` files were checked against the RFC rules in a test, not imported into Outlook, Google Calendar and Apple Calendar: import one into each.
