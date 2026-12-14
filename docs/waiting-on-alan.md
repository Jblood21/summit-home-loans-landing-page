# Waiting on Alan

The short, current list of what only Alan can do, most blocking first. Check items off here when done. The full decision backlog with recommendations stays in `alan-decisions.md`; this list pulls out what blocks a plan in `plans/`.

Never paste a password, secret or token into chat or a file. Secrets go straight into the secure setting the BlueStep spec names, entered by Alan.

Last updated 2026-12-10.

## 1. Blocks the rate tool (the site can't launch without it)

- [ ] **Microsoft app for the rate sheet mailbox.** Lets the cloud service read the Summit Rate Sheets group without your computer. Microsoft Entra admin center → App registrations → New registration, name "Summit Rate Sheets" → API permissions → Add → Microsoft Graph → Application permissions → `Group-Conversation.Read.All` → Grant admin consent. Send the Tenant ID and Client ID (not secret). Create a client secret and store it where the BlueStep spec says. *(Menu names change; check them against Microsoft's docs before starting.)*
- [ ] **P8:** each lender's compensation limit (Provident, AmWest).
- [ ] **P9:** the conventional mortgage insurance rate card (needed below 20% down).
- [ ] **P10:** confirm the lender fee printed on AmWest's sheet is its whole lender fee.
- [ ] **P11:** written OK from Provident and AmWest to show consumer quotes built from their sheets (both sheets say not for public distribution).
- [ ] **P12:** who approves each day's sheets, and a backup.
- [x] ~~Render web service~~: not needed; the tools move to BlueStep (2026-12-10).
- [ ] **BlueStep:** cost and how the Summit sandbox becomes Summit's live account.
- [ ] **Lender logins** (Union Home, Kind): first check each lender's terms on automated access; logins are stored where the BlueStep spec says.
- [ ] **CMG:** how its rate sheets arrive (email attachment, link, or login).

## 2. Blocks forms and HighLevel

- [ ] **HighLevel Private Integration token** for the Kaysville location, stored where the BlueStep spec says.
- [ ] Are the custom fields, pipelines and workflows in `crm/highlevel-setup.md` built in HighLevel?
- [ ] Sending domain for HighLevel email.
- [ ] Who gets lead alerts, and business hours (Hours #1, #3).
- [ ] A2P 10DLC texting registration started? (texting stays off until it's approved)
- [ ] Newsletter: double opt-in yes or no.
- [ ] The tested HighLevel booking calendar link (D4).
- [x] ~~Final yes to collect personal data~~: approved 2026-12-10; the BlueStep lead web address is built switched on.

## 3. Blocks analytics

- [ ] Google Ads conversion ID (`AW-…`) and up to four labels: call, apply, booking, lead.
- [ ] Summit's Meta login, then the Meta pixel ID (turn off automatic advanced matching first).
- [ ] OK to merge the `analytics-consent` branch after its Accept bar is removed to match the City Creek decision.

## 4. Blocks launch

- [ ] OK to merge `launch/cutover-prep` (redirect map, production build, headers).
- [ ] Summit-owned Cloudflare account with two admins and two-step sign-in (Hosting #1); private staging site (Hosting #3).
- [ ] NMLS: your #103895 shows Summit Home Loans as sponsor, not CFG (Team #2).
- [ ] State license numbers and types from NMLS company 1790749 (Licensing #1).
- [ ] Current team roster and who is licensed where (Team #1, #9, #10).
- [ ] Homepage videos: move them to a Summit YouTube channel or leave them (Team #12).
- [ ] Launch date and who gives the final go (D9).

## 5. Decisions about how we work

- [ ] Lighter review for preview updates: director and editor-in-chief sign-off only, with the full process kept for launch. Changes the gates in `AGENTS.md`.

## Done recently (don't ask again)

- Bio wording: keep the original (2026-12-09).
- The 45 unclear old addresses: settled 2026-12-09.
- GA4 `G-H90YQL8882`, Tag Manager `GTM-NWFKCCML`, Clarity connected (2026-12-09).
- ARIVE application link confirmed (2026-12-08).
- Agents' HighLevel access: free, limited Summit-branded version for any agent (2026-12-09).
