# Forms and HighLevel

**Done when:** every site form (contact, quote email, quote review, Home Plan send, reverse mortgage request, Realtor sign-up, newsletter) sends a test lead to the Summit Home Loans (Kaysville) HighLevel location `WvPLbWQpIrQr553xnGHx`, gets the right tags, and starts the right workflow, tested end to end with a made-up contact. Then Alan approves switching on `LEADS_ENABLED`.

**Decided:** newsletter launches into HighLevel with the `sh_newsletter` tag; HighLevel sends the follow-up and the newsletter. Text boxes follow City Creek (question box plus optional loan-file notices; no marketing texts at launch). Review requests go only to closed clients Summit designates. Lead endpoint runs on the same Render web service as the rate tool.

## Built (off)

`dist/lead-capture.mjs` → `/api/lead` → `server/lead-handler.mjs` → HighLevel API. Field map, tags and workflows: `docs/crm/highlevel-setup.md`, `docs/crm/form-wiring.md`. Emails in `docs/crm/emails/`.

## Steps

1. [ ] **Alan:** create a HighLevel Private Integration token and paste it into Render himself; answer the setup questions in `../waiting-on-alan.md` (fields and workflows built, sending domain, lead alert person and hours, newsletter double opt-in).
2. [ ] Build or check the custom fields, tags, pipelines and workflows from `docs/crm/highlevel-setup.md` in the Kaysville location.
3. [ ] Legal: the three new emails and the D0 and K3 texts (fixes-applied "Left to do" item 4).
4. [ ] Host the lead endpoint (shares the rate tool's Render service, plan step 5 there).
5. [ ] Test each form with a made-up contact on staging, then the texting checks in `highlevel-setup.md` §8 once A2P texting registration is done.
6. [ ] **Alan:** approve collecting personal data; switch on forms in the recommended order (second-opinion request, question form, rate-comparison email, topic callback).
7. [ ] Calendar: link "Pick a time to talk" to the tested HighLevel team calendar (D4).

## Waiting on

HighLevel token and answers, A2P texting registration, Alan's yes to collect data.
