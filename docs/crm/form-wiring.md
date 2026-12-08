# Lead forms: where they are and how to wire the rest

Dec 7 2026. Every form uses one module, `dist/lead-capture.mjs`, and posts to one endpoint, `/api/lead`. While `LEADS_ENABLED` is `false` in `dist/lead-config.mjs` (the shipped state), forms check their fields, show "This preview doesn't send anything yet. Call 801-855-8535." and send nothing. Each form page's CSP also still blocks network calls (`connect-src 'none'` or no `connect-src`), so nothing can leave the browser even if the flag were flipped by mistake.

Setup in HighLevel and the switch-on steps: `docs/crm/highlevel-setup.md`.

## How a form plugs in

1. In `<head>`: `<link rel="stylesheet" href="/lead-capture.css"><script type="module" src="/lead-capture.mjs"></script>` (the page's CSP needs `script-src 'self'`).
2. Field `name`s match the keys in `dist/lead-forms.mjs` (`FIELDS`). The server rejects anything not listed for that form.
3. Consent text is never typed into HTML. Put `<div data-consent="KEY"></div>` and the module renders the exact wording from `dist/lead-consent.mjs`. Add `data-required` to a checkbox that must be ticked.
4. Hand-written forms carry `hidden`; the module un-hides them, so visitors without JavaScript see only the phone number and the open PDF links.
5. The module adds the honeypot, the time-to-submit check, the error summary, the status line and the success message. `data-lead-success="..."` sets the thank-you text.

## Done (pages this work owns)

| Page | What was added | Form id | Trigger tag |
|---|---|---|---|
| `/buyer-resources/#download` | "Email it to me instead" under each of the 5 PDFs | `email_download` | `sh_download_*` (one per PDF) |
| `/refinance/` | Same, under the refinance checklist | `email_download` | `sh_download_refinance_checklist` |
| `/reverse-mortgage/` | Same, under the reverse mortgage checklist (download area only; HECM calculator untouched) | `email_download` | `sh_download_reverse_checklist` |
| `/quote-review/` | "Ask us to look at your quote" request form; email-me under the comparison worksheet; CSP gained `script-src 'self'` | `quote_review`, `email_download` | `sh_second_opinion_request`, `sh_download_compare_le_worksheet` |
| `/mortgage-rates/` | "Email me this comparison" inside the sample result (sends the inputs and loan names, never the sample rates) | `email_comparison` | `sh_email_rate_comparison` |

The PDF links themselves are unchanged and need no email.

## To wire on pages other agents own

Paste these exactly. Each needs the two `<head>` tags from step 1 above.

### Homepage newsletter (`dist/index.html`, `#newsletter`) — homepage agent

Replace the `<form ... id="summit-newsletter-form" ...>...</form>` block with:

```html
<form class="lead-form" id="summit-newsletter-form" data-lead-form="newsletter" data-lead-success="Thanks. Check your inbox for a confirmation email. Your subscription starts when you click the link in it." hidden>
 <label class="lead-field" for="newsletter-email"><span>Email address</span><input id="newsletter-email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" required></label>
 <div data-consent="newsletter" data-required></div>
 <p class="lead-notice">We'll send one email to confirm. You're only subscribed after you click the link in it.</p>
 <div class="lead-actions"><button type="submit" class="whole-action">Subscribe</button></div>
</form>
```

Then remove `<script type="module" src="/summit-newsletter.mjs">` (or stop loading it) so two scripts don't handle the same form. The dark newsletter card needs light text for `.lead-check`, `.lead-notice` and `.lead-preview`; add to `summit-newsletter.css`:

```css
.summit-newsletter .lead-form{color:#fff}
.summit-newsletter :is(.lead-notice,.lead-intro){color:#dbe3e9}
.summit-newsletter .lead-preview{color:#183146}
.summit-newsletter .lead-check a,.summit-newsletter .lead-notice a{color:#fff}
```

Double opt-in happens in HighLevel (see setup doc, workflow W1). Launch decision D6 still applies: leave the newsletter out at launch unless Alan approves the list.

### First-time buyers (`dist/first-time-buyers/index.html`, line with the first-home checklist link) — homepage agent

Directly after `<a href="/downloads/first-home-checklist.pdf" download>Download the first-home checklist (PDF)</a>` (inside the same parent element):

```html
<div class="lead-slot" data-lead-email-me="first-home-checklist"></div>
```

### Buy before you sell (`dist/buy-before-you-sell/index.html`, `#keep-as-rental` section) — homepage agent

Directly after `<a href="/downloads/move-up-planning-worksheet.pdf" download>Download the move-up worksheet (PDF)</a>`:

```html
<div class="lead-slot" data-lead-email-me="move-up-planning-worksheet"></div>
```

Note: `tools/tests/buy-before-you-sell.test.mjs` asserts `connect-src 'none'` on that page. Keep it until switch-on day, then update that test with the CSP.

### Home Plan "send my plan to a loan officer" (`dist/home-plan/`) — homepage agent

Optional, Alan decides (growth research item 7, decision A9). Browser-only stays the default. Markup, placed near the plan's Save button:

```html
<details class="lead-email-me"><summary>Send my plan to a Summit advisor</summary>
<form class="lead-form" data-lead-form="home_plan" data-lead-manual data-lead-success="Thanks. A Summit advisor will reach out about your plan." hidden>
 <p class="lead-intro">We'll send your price range, down payment and target month. Your budget details stay on this device.</p>
 <label class="lead-field"><span>First name</span><input name="firstName" autocomplete="given-name" maxlength="60" required></label>
 <label class="lead-field"><span>Email</span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" required></label>
 <label class="lead-field"><span>Phone (optional)</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20"></label>
 <div data-consent="sms_question"></div>
 <div data-consent="contact_notice"></div>
 <div class="lead-actions"><button type="submit" class="whole-action">Send my plan</button></div>
</form></details>
```

Wire it from the Home Plan module (the `extra` values come from the saved plan; the key names below are from the research field map and must be checked against `unified-plan.mjs`):

```js
import {enhanceForm} from '/lead-capture.mjs';
const form = document.querySelector('form[data-lead-form="home_plan"]');
if (form) enhanceForm(form, {
  success: form.dataset.leadSuccess,
  extra: () => {
    const plan = readSavedPlan(); // the plan's own reader; no new storage
    const out = {};
    if (plan?.high) out.price = String(plan.high);
    if (plan?.down) out.downPayment = String(plan.down);
    if (/^\d{4}-\d{2}$/.test(plan?.buyDate || '')) out.targetMoveDate = plan.buyDate;
    return out;
  },
});
```

### Contact (`dist/client-help/` and `dist/get-started/`) — portal agent / homepage agent

`get-started` has no `script-src` in its CSP; add `script-src 'self'` first.

```html
<form class="lead-form" data-lead-form="contact" data-lead-success="Thanks. We'll get back to you soon. If it's urgent, call 801-855-8535." hidden>
 <label class="lead-field"><span>First name</span><input name="firstName" autocomplete="given-name" maxlength="60" required></label>
 <label class="lead-field"><span>Last name (optional)</span><input name="lastName" autocomplete="family-name" maxlength="60"></label>
 <label class="lead-field"><span>Email</span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" required></label>
 <label class="lead-field"><span>Phone (optional)</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20"></label>
 <label class="lead-field"><span>What can we help with?</span>
  <select name="loanPurpose"><option value="">Choose one (optional)</option><option>Purchase</option><option>Refinance</option><option>Cash-out</option><option>Reverse</option><option>Not sure</option></select></label>
 <label class="lead-field"><span>Your question (optional)</span><textarea name="message" maxlength="2000"></textarea></label>
 <div data-consent="sms_question"></div>
 <div data-consent="contact_notice"></div>
 <div class="lead-actions"><button type="submit" class="whole-action">Send</button></div>
</form>
```

### Realtor partner sign-up (`dist/realtors/`) — portal agent

```html
<form class="lead-form" data-lead-form="realtor_signup" data-lead-success="Thanks. We'll reach out to set up a short intro." hidden>
 <label class="lead-field"><span>First name</span><input name="firstName" autocomplete="given-name" maxlength="60" required></label>
 <label class="lead-field"><span>Last name</span><input name="lastName" autocomplete="family-name" maxlength="60" required></label>
 <label class="lead-field"><span>Email</span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" required></label>
 <label class="lead-field"><span>Phone (optional)</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20"></label>
 <label class="lead-field"><span>Brokerage</span><input name="brokerage" autocomplete="organization" maxlength="120" required></label>
 <label class="lead-field"><span>License number (optional)</span><input name="licenseNumber" maxlength="40"></label>
 <fieldset class="lead-field"><legend>Tools you'd like set up (optional)</legend>
  <label><input type="checkbox" name="partnerTools" value="LoanBaseCamp"> LoanBaseCamp</label>
  <label><input type="checkbox" name="partnerTools" value="ARIVE portal"> ARIVE agent portal</label></fieldset>
 <div data-consent="sms_question"></div>
 <div data-consent="contact_notice"></div>
 <div class="lead-actions"><button type="submit" class="whole-action">Partner with Summit</button></div>
</form>
```

RESPA Section 8 review of free agent tools is still open (policy notes item 24).

### Booking (`dist/booking-preview/`)

No form. Launch decision D4: replace the preview with the Summit HighLevel calendar embed after its end-to-end test. Bookings then land in HighLevel directly; add tag `web-booking` in the calendar's settings. James Blood gets no booking path.

### Homepage quote wizard (`dist/index.html`, `#rate-quote`) — homepage agent

The homepage carries the same wizard (`#summit-quote-wizard`). Inside its result section, directly before `<p id="qw-result-feedback" ...>`:

```html
<div class="lead-slot" data-lead-email-comparison></div>
```

The module reads the wizard's fields when the visitor asks for the email; nothing else changes.

### Homepage second-opinion upload (`dist/index.html`, `#quote-upload-form`) — homepage agent

This form has a file field, and `/api/lead` takes no files (uploads stay out of HighLevel). Until an upload vendor is chosen, either keep it as the preview it is now, or turn it into a request form: remove the file drop, rename `name` to `firstName`, make phone optional and add email, and swap the hand-written consent line for the policy wording:

```html
<form class="home-upload-form lead-form" id="quote-upload-form" data-lead-form="quote_review" data-lead-success="Thanks. We'll reply with a secure way to send your quote." aria-labelledby="quote-upload-title" hidden>
 <label class="lead-field"><span>First name</span><input name="firstName" autocomplete="given-name" maxlength="60" required></label>
 <label class="lead-field"><span>Email</span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" required></label>
 <label class="lead-field"><span>Phone (optional)</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20"></label>
 <div data-consent="sms_question"></div>
 <div data-consent="contact_notice"></div>
 <div class="lead-actions"><button type="submit" class="whole-action">Ask Summit to review my quote</button></div>
</form>
```

Its current consent sentence ("I'm asking Summit Home Loans to review this quote...") isn't one of the approved texts in `policy-notes.md`; when an upload is built, use `upload_notice` and `upload_review` from `lead-consent.mjs`.

### Second-opinion upload

The quote-review request form does not take files (research: uploads stay out of HighLevel forms). After a request, the advisor sends a secure upload link from the chosen upload vendor (open item, policy notes item 7). When the file arrives, staff (or the vendor's automation) add tag `sh_second_opinion_upload`, which sends `emails/second-opinion-received.md`. The `upload_notice` and `upload_review` consent texts are ready in `lead-consent.mjs` for whichever upload page is built.

### First-touch attribution on every page

`captureFirstTouch()` runs only on pages that load `lead-capture.mjs`, so a visitor who lands on a page without a form isn't attributed. At switch-on, add `<script type="module" src="/lead-capture.mjs"></script>` to the shared head of every page (it does nothing on pages with no form except store landing page, external referrer and UTM tags in `sessionStorage`).
