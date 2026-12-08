# Realtor tools and HighLevel (CRM) research

Research only, Dec 7 2026. Nothing on the site was changed. Nothing here is approved; every integration below still needs Alan's go-ahead under the "no live data collection" rule in `AGENTS.md`.

Method: public pages, HTTP response headers (`curl -I`), and the public JavaScript bundles of the two vendor apps (both are single-page apps whose marketing copy lives in the bundle). HighLevel facts come from help.gohighlevel.com and marketplace.gohighlevel.com, with each page's own "last modified" date where it shows one.

---

## Part 1 — Realtor tools

### 1.1 Touradoor (www.touradoor.com)

**What it is.** A white-label "Homebuyer App": a branded microsite per community or listing (`/c/<communityId>/…`) that an agent team and a preferred lender run together. There is no public marketing page, pricing page or docs; the site serves only the app shell (title "Homebuyer App"). Everything below comes from the public bundle `/assets/index-2_0S2LVx.js`, fetched Dec 7 2026.

Buyer-facing tools (one route each):

| Tool | What it does |
|---|---|
| Explore / map / homes | Homes in the community with photos, floor plans, price, plat map, open houses |
| Payment, Afford, Loans, Compare, DPA, Savings, Move-in | Calculators (`/tool/payment`, `afford`, `loans`, `compare`, `dpa`, `savings`, `movein`). Each can be turned on per community |
| My Home Plan | Collects every tool result into one plan; download a PDF or email it (`/api/me/plan/email`) |
| Tour / showing requests | "Schedule a Tour", "Request a showing"; goes to the listing agent |
| Preferred-lender incentive | "Contact me about the preferred lender incentive for {community}"; a financing-booking option the lender publishes times for |
| Guides / resources | Articles and videos (YouTube/Vimeo embeds) |

Agent and loan-officer side (`/admin`): communities, homes, team, branches, agents, guides, highlights, resources; brand colour with automatic contrast checks; **leads** with a lead PDF, a leads report PDF and a **MISMO 3.4 export** per lead (`/api/admin/leads/<id>/mismo`); lead activity (saves, tours, plan downloads). Consent is captured on the lead: the copy distinguishes "OK to email, call and text" from "Email only: no calls, no texts". Admin sign-up needs an invite code.

| Question | Finding |
|---|---|
| Embeddable (iframe)? | **No.** `x-frame-options: SAMEORIGIN` on `/` and on `/c/<id>/plan` (checked Dec 7 2026). |
| Co-branding | Yes: per-community brand colour, agent cards ("Meet your agent"), lender block with Equal Housing Lender logo and licensing. |
| SSO | None visible. Email + password admin login, invite-code sign-up. |
| API | Private app API only (`/api/admin/*`, `/api/me/*`); no public docs or keys. |
| Zapier / webhooks / CRM | Nothing in the bundle. Data leaves by PDF or MISMO 3.4 file. |
| Cost | Not public. |

### 1.2 LoanBaseCamp (loanbasecamp.com, agent area `/agent`)

**What it is.** "Loan comparison workspace for loan officers and the real estate agents they work with" (site meta description). Bundle `/assets/index-BQx2gJzk.js`, fetched Dec 7 2026.

Loan-officer tools: side-by-side scenarios (Conventional, FHA, VA, USDA, ARM, DSCR, HECM / HECM for Purchase), debt consolidation, refinance break-even, buydowns, seller net sheets, pre-approval letters, open-house payment one-pager, shareable quote links (`/q/:id`, `/s/:token`, no login for the buyer), MISMO 3.4 import from ARIVE, team plans.

Agent-facing tools (`/agent`, free agent account the LO invites):

| Tool | What it does |
|---|---|
| Agent portal | Pre-approvals the LO assigns to the agent's email appear here |
| Editable pre-approval letter | Agent can change the property address; price too only if the LO allows it, capped at the approved amount; then download |
| Co-branded letters, reports, flyers, links | Agent's name, brokerage, phone and photo are pulled from their account (dual branding) |
| Loan stage | "Your agent sees the stage, never the numbers" |
| Buyer range page | Estimate a buyer's range and share a no-login page |
| Calculators | Affordability, rent vs. buy, refi break-even, buydowns, seller net sheet, county median income |
| Email alerts | New pre-approval, stage change, letter about to expire |

| Question | Finding |
|---|---|
| Embeddable (iframe)? | **No.** `x-frame-options: SAMEORIGIN` on `/`, `/agent`, `/login` and `/s/<token>`. |
| Co-branding | Yes (LO + real-estate agent dual branding). |
| SSO | None visible; email + password, invite links. |
| API | Yes: per-user API keys ("A key lets GoHighLevel (or any tool) call Basecamp for you"), "Direct API" option. No public API docs found. |
| Zapier / webhooks | Yes: inbound "private webhook URL" fed by a Zapier Zap (Trigger = ARIVE new/updated loan → Webhooks by Zapier POST). |
| HighLevel | **Built-in.** Settings → Integrations: "Send updates to GoHighLevel" (paste a HighLevel inbound-webhook URL, `services.leadconnectorhq.com/hooks/…`, test button, delivery log), "Send contacts from GoHighLevel into Basecamp", "Move a loan to a new stage from a GoHighLevel workflow". |
| Cost | Stripe subscription, monthly, free trial, team plans, access codes; prices are not shown publicly. Agent accounts appear free. |

### 1.3 ARIVE agent portal (1790749.myagentloans.com)

Already linked from `/realtors/sign-in/`. Agent sees invited buyer files and uploads documents. No `X-Frame-Options` or CSP header was returned (Amazon S3), so it *could* be framed technically, but it is a credentialed loan-file system: framing it would invite clickjacking/phishing concerns and confuse whose site holds borrower data. Keep it a link.

### 1.4 Summit appraisal prep tool (`dist/realtors/appraisal-prep/`)

Browser-only. Role (listing / buyer's agent), property facts (address, beds, baths, sq ft, year built), up to 20 upgrades and 10 comparable sales, notes (access, HOA, recent repairs), print packet. Explicit Save / Resume / Delete to `localStorage` key `summit.appraisalPrep.v1`. Nothing is sent. The packet deliberately carries **no lender branding** and a footer saying Summit did not prepare it and does not talk to appraisers about value (appraiser-independence rules).

### 1.5 Recommendations

| Tool | Recommendation | Why |
|---|---|---|
| Touradoor community/listing sites | **Link out** (from `/realtors/` for agents, and from a listing/community page when one exists) | Can't be framed (SAMEORIGIN). It has its own lead capture and consent, so framing would also double-collect. No CRM connector: leads leave as PDF/MISMO only, so ask the vendor for a webhook/HighLevel push before relying on it for Summit leads. |
| Touradoor calculators / Home Plan | **Keep Summit's native versions** | The site already has Home Plan, affordability, payment and compare tools; a second "home plan" would confuse buyers and split data. |
| LoanBaseCamp agent portal, letters, co-branded reports | **Link out via `/realtors/sign-in/`** (as today) | Can't be framed; needs the agent's own login; the letter logic (approved cap, LO permissions) is the compliance value and shouldn't be rebuilt. |
| LoanBaseCamp ↔ HighLevel | **Use its built-in HighLevel connector** (after Alan approves) | Gives Realtor-partner and loan-stage events in HighLevel with no code on summithomeloans.com. |
| LoanBaseCamp shared quote/range pages | **Link** (LO sends them) | Per-borrower, tokenised; not site content. |
| ARIVE agent portal | **Link out** (as today) | Borrower files; verify branding first (launch checklist item). |
| Appraisal prep | **Keep native, keep it collecting nothing** | It's Summit's own, fast, private. Sending it to the CRM would put the lender in the appraisal-information path, which the packet is designed to avoid. At most, log an anonymous "printed packet" event later. |
| Agent login hub | **Keep the native hub page**; no SSO | Neither vendor offers SSO. A hub with clear "opens in a new tab" buttons is the honest UX. |

---

## Part 2 — HighLevel compatibility

### 2.1 Where the site collects, or could collect, information

Today **nothing is sent anywhere** (CSP on every page: `connect-src 'none'; form-action 'none'`).

| Place | File(s) | Fields today | Stored | Lead value |
|---|---|---|---|---|
| Quote wizard | `dist/mortgage-rates/index.html`, `wizard.mjs` | purpose (purchase/refinance), occupancy, firstTime, term, zip (+ county lookup), property, price, funds (refi cash), creditBand, annualTax, annualInsurance, monthlyHoa, up to 3 loan picks with down payment each | Memory only; sample PDF download | **High** — add "send my comparison to Summit" with contact + consent |
| Home Plan | `dist/home-plan/*` | budget (takeHome, housing, groceries… buyDate, target, monthlySave), cash plan (path, low/high price, saved, down, closing, sellerCredit, rate, years, proceeds…) | `localStorage` `summit.homePlan.v1`, explicit save | Medium — optional "send my plan to a loan officer" |
| Affordability / homepage estimate | `dist/affordability/`, `dist/index.html` (`#household-form`, `#property-form`) | takeHome, debt, living, savings, taxes, insurance, hoa, utilities, maintenance, mi, price, down, rate, term | None | Low — summary only if sent with plan |
| Other calculators | `payment` (11 pages), `compare-loan-estimates`, `buy-before-you-sell` (`move-overlap`), `invest` (`rental-cash`), `first-time-buyers` (`cash`) | numbers only | None | Low |
| Newsletter | `dist/index.html` + `summit-newsletter.mjs` | email | Not saved (preview message) | Medium — email-only list |
| Second opinion / "Go over my quote" | homepage section → `/quote-review/` | no form yet | — | **High** — name, contact, quote upload, consent |
| Booking preview | `dist/booking-preview/` | advisor slug, format, day/time (fake slots) | None | **High** — replace with HighLevel calendar (launch plan D4) |
| Get started / client help | `get-started/`, `client-help/` | phone + `mailto:` only | — | Medium — contact form |
| Appraisal prep | `realtors/appraisal-prep/` | see 1.4 | `localStorage` `summit.appraisalPrep.v1` | Do **not** collect (see 1.5) |
| Document upload | none on site; uploads happen in ARIVE | — | — | Keep in ARIVE; never via HighLevel forms |
| Agent sign-in hub | `realtors/sign-in/` | links only | — | Could add a "Partner with Summit" agent form |

### 2.2 Field map

Standard contact fields (Upsert Contact API names): `firstName`, `lastName`, `email`, `phone` (E.164), `postalCode`, `city`, `state`, `source`, `tags`, `companyName` (agent brokerage), `website`, `assignedTo` (advisor user), `dnd` / `dndSettings`.

Custom contact fields (create in Settings → Custom Fields; keys are suggestions, prefix `sh_`):

| Key | Type | Values / notes | Fed by |
|---|---|---|---|
| `sh_contact_role` | Single dropdown | Borrower, Realtor, Other | all |
| `sh_loan_purpose` | Single dropdown | Purchase, Refinance, Cash-out, Reverse, Not sure | wizard, forms |
| `sh_occupancy` | Single dropdown | Primary home, Second home, Investment property, Not sure yet | wizard |
| `sh_first_time_buyer` | Single dropdown | Yes, No, Not sure | wizard |
| `sh_property_type` | Single dropdown | Single-family home, Townhome, Condo, 2–4 unit property, Manufactured home, Other or not sure | wizard |
| `sh_property_zip` | Text (5) | property ZIP (keep separate from mailing `postalCode`) | wizard |
| `sh_property_county` | Text | from ZIP lookup when matched | wizard |
| `sh_price_or_value` | Monetary | | wizard, Home Plan |
| `sh_down_payment` | Monetary | first selected loan | wizard |
| `sh_refi_cash_out` | Monetary | | wizard |
| `sh_credit_band` | Single dropdown | 780+, 760–779, 740–759, 720–739, 700–719, 680–699, 660–679, 640–659, 620–639, 600–619, 599 & below, Not sure | wizard (self-reported) |
| `sh_term_years` | Single dropdown | 30, 20, 15, 10 | wizard |
| `sh_loans_compared` | Multi-select | sample product labels from `sample-engine.mjs` | wizard |
| `sh_target_move_date` | Date | Home Plan `buyDate` (month) | Home Plan |
| `sh_timeline` | Single dropdown | 0–3 months, 3–6, 6–12, 12+, Just looking | forms |
| `sh_has_agent` | Single dropdown | Yes, No, Not yet | forms |
| `sh_agent_name` / `sh_agent_email` | Text / Text | buyer's agent | forms |
| `sh_preferred_advisor` | Single dropdown | team slugs (booking-preview list; exclude James Blood) | booking |
| `sh_quote_review_requested` | Checkbox | | second opinion |
| `sh_message` | Large text | free text | contact |
| `sh_brokerage` | Text | Realtor partner | agent form |
| `sh_license_number` | Text | Realtor partner | agent form |
| `sh_partner_tools` | Multi-select | LoanBaseCamp, ARIVE portal, Touradoor | agent form |
| `sh_landing_page`, `sh_referrer` | Text | first-touch | all |
| `sh_utm_source`, `sh_utm_medium`, `sh_utm_campaign`, `sh_utm_term`, `sh_utm_content`, `sh_gclid` | Text | first-touch (store last-touch in a note) | all |
| `sh_consent_sms` | Checkbox | Yes only if box ticked; never pre-checked | all |
| `sh_consent_sms_at` | Date-time text (ISO, server time) | | all |
| `sh_consent_email` | Checkbox | | all |
| `sh_consent_email_at` | Date-time text | | all |
| `sh_consent_text_version` | Text | e.g. `sms-2026-12-v1`; the exact wording lives in the repo | all |
| `sh_consent_page` | Text | URL the box was ticked on | all |
| `sh_consent_ip` | Text | captured by the server function only | all |

Do **not** send: SSN, DOB, income detail, debts, account numbers, documents, or appraisal-prep data. Home Plan line items stay in the browser; send at most price range, down payment and target date.

Tags (lowercase; HighLevel lowercases them): `web-lead`, `web-quote-wizard`, `web-home-plan`, `web-second-opinion`, `web-contact`, `web-booking`, `newsletter`, `realtor-partner`, `realtor-referral`, `purchase`, `refinance`, `first-time-buyer`, `consent-sms`, `consent-email-only`.
Note: on Upsert the `tags` array **replaces** all existing tags; use the Add Tags endpoint or a workflow "Add tag" step instead.

Pipelines:

- **Borrower leads**: New web lead → Contacted → Consult booked → Application started (ARIVE) → Pre-approved → Under contract → Closed won / Lost (reasons: no response, went elsewhere, not qualified, not ready).
- **Realtor partners**: New agent → Intro meeting → Tools set up (LoanBaseCamp / ARIVE invite sent) → First referral → Active partner → Dormant.

One opportunity per contact per pipeline unless duplicates are allowed (Create Opportunity API returns `OPPORTUNITY_NO_DUPLICATE`).

Source capture: on first page load, keep `utm_*`, `gclid`, `document.referrer` and landing path in `sessionStorage` (first-touch, cleared on tab close) and send them with any submit. Set `source` to e.g. `summithomeloans.com / quote wizard`.

Consent: two separate, optional, unchecked boxes (SMS; email marketing), separate from any privacy/terms acknowledgement. Store yes/no, server timestamp, text version, page. If the SMS box is not ticked, set `dndSettings.sms.status = "active"` (block SMS). Follow A2P 10DLC rules: brand name, message frequency, "Msg & data rates may apply", STOP/HELP, privacy link. Have compliance (TCPA/RESPA) approve the wording before launch.

### 2.3 Integration method for a static site

| Option | How | CSP change | Pros | Cons |
|---|---|---|---|---|
| A. HighLevel form embed (iframe) | Paste the form's "Copy Embed Code" from the Form Builder Integrate tab | `frame-src` + `script-src` for HighLevel's form domains (typically `api.leadconnectorhq.com` / `link.msgsndr.com`, or your white-label link domain — copy from the actual code); `form-action` unchanged | No code; native consent element; workflows fire directly | Off-brand styling, iframe sizing on 320px, can't prefill from the wizard/Home Plan without URL params, third-party script on every form page; External Tracking can't see iframe forms |
| B. Native form + HighLevel External Tracking script | Keep Summit's HTML forms; add `external-tracking.js` (`data-tracking-id="tk_…"`) | `script-src` + `connect-src` for the tracking domain; `form-action` stays `'self'`/`'none'` | Keeps design; captures UTMs and page views automatically | Tracks **all** page views (a tracking tag — needs Alan's approval and privacy-policy update); field matching is heuristic; harder to prove consent text |
| C. Native form → small server function → HighLevel API (**recommended**) | `POST /api/lead` (same origin; e.g. a Cloudflare Pages/Workers function) validates, adds server timestamp/IP, then calls `POST services.leadconnectorhq.com/contacts/upsert` and `/opportunities/` with a Private Integration Token kept in server env | `connect-src 'self'` (fetch) or `form-action 'self'` (plain post); nothing third-party in the browser | Full control of design, consent record and data minimisation; token never in the browser; works with wizard/Home Plan data; spam control (honeypot, Turnstile, rate limit) | Needs hosting with functions and a maintained token; small code to own |
| C′. Server function → HighLevel inbound-webhook trigger | Same function posts JSON to a workflow's inbound-webhook URL | same as C | Mapping done in the workflow UI | Premium trigger (billed per execution after a free allowance); URL is unauthenticated, so it must never be in browser code |

Booking: use HighLevel's calendar widget on `/booking-preview/` replacement only after the D4 end-to-end test (`frame-src` / `script-src` for the calendar domain).

### 2.4 Sources (HighLevel)

- Workflow Trigger – Inbound Webhook, last modified Nov 26 2026: https://help.gohighlevel.com/support/solutions/articles/155000003147-workflow-trigger-inbound-webhook
- Upsert Contact API (Version header `v3` in current docs; `contacts.write`; tags replace on update; customFields `id`/`key` + `fieldValue`; `dndSettings`), read Dec 7 2026: https://marketplace.gohighlevel.com/docs/ghl/contacts/upsert-contact.md
- Create Opportunity API (`opportunities.write`; required `pipelineId`, `locationId`, `name`, `status`), read Dec 7 2026: https://marketplace.gohighlevel.com/docs/ghl/opportunities/create-opportunity.md
- Embedding HighLevel Forms on Non-HighLevel Websites, last modified Sep 8 2026: https://help.gohighlevel.com/support/solutions/articles/155000004524-embedding-highlevel-forms-on-non-highlevel-websites
- External Tracking for external forms (no iframe forms; needs native `<form>` with `name` attributes), last modified Aug 26 2026: https://help.gohighlevel.com/support/solutions/articles/155000006092
- Premium triggers & actions billing: https://help.gohighlevel.com/support/solutions/articles/155000005678-how-to-enable-and-rebill-workflow-premium-features and Workflows Pro pricing: https://help.gohighlevel.com/support/solutions/articles/155000003971-workflows-pro-plan-new-pricing-tiers (not opened directly; figures from search summaries: ~$0.01/execution after a free allowance)
- Custom fields: https://help.gohighlevel.com/support/solutions/articles/48001161579-how-to-use-custom-values (not opened directly)
- A2P pre-built widget registration: https://help.gohighlevel.com/support/solutions/articles/155000008307-pre-built-a2p-campaign-registration-with-chat-widget (not opened directly)

### 2.5 Not verified

- Touradoor and LoanBaseCamp pricing, API docs and SSO: not public; ask each vendor.
- Who owns/operates Touradoor and whether it is usable for Summit at all: no public company page; ask.
- That LoanBaseCamp's HighLevel connector sends agent/stage events in a format a Summit workflow can map: test with a dummy contact.
- HighLevel form-embed and calendar script/iframe domains: copy them from Summit's own account's embed code before writing CSP.
- Current premium-execution price and free allowance: check the sub-account billing page.
- ARIVE portal branding and buyer-consent flow: open launch-checklist items.
- Consent wording legal sufficiency (TCPA, A2P 10DLC, RESPA for Realtor co-marketing): compliance review.
