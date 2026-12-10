# Summit agent accounts: design note

December 9, 2026. **Built and working locally. Switched off for the live site.** Turning it on collects agents' personal data, so it needs Alan's approval.

## Try it

`npm run agents`, then open http://127.0.0.1:4173/realtors/sign-in/. Emails print in that window and are never sent. Use made-up details; stopping it deletes every test account.

## What an agent can do

Sign up, confirm by email, sign in with two-step sign-in, open their tools, save appraisal prep packets, reopen, change or delete them, reset a password, sign out and close the account.

The appraisal prep tool is the only Realtor tool that produces work to save. Events and trainings are registration forms. LoanBaseCamp and ARIVE are separate services with their own sign-ins, and ARIVE is unchanged.

## Your tools

The first thing an agent sees after signing in. Code: `portal/lib/agent-tools.mjs`.

| Card | Shown | Opens |
|---|---|---|
| Appraisal packets | Always | On the portal |
| ARIVE | Always | New tab, its own sign-in |
| LoanBaseCamp | Always | New tab, its own sign-in |
| Summit training and materials (HighLevel) | When staff mark it ready for that agent | New tab, the agent's own sub-account, HighLevel sign-in |
| Touradoor | When staff mark it ready for that agent | New tab, its own sign-in |

- **No single sign-on** was found for LoanBaseCamp or Touradoor, and neither can be shown inside the portal (`docs/research/realtor-tools-and-crm.md`).
- **Staff set it** on `/staff/`: Accounts, then "Tools". A tool that isn't ready has no card. Agents without HighLevel see one line under the cards saying it's free for any licensed agent and how to ask, so it isn't offered only to agents staff happen to tell.
- **HighLevel is a free, limited, Summit-branded version** (Alan, December 9, 2026): training, materials and event sign-ups, open to any licensed agent and never tied to referrals. It isn't a CRM for the agent's own clients. The sub-account itself must be set up that way: contacts, pipelines, texting, email campaigns and agent branding off. Trainings give no free continuing-education credit, and events no meals or tickets (C1 item 5). Materials carry Summit's branding, not the agent's.
- **HighLevel link:** built from a 20-character sub-account ID and one address, `https://app.gohighlevel.com` (`AGENT_HIGHLEVEL_ORIGIN` changes it for a white-label address). Web addresses, Summit's own sub-account and an ID another agent already has are refused.
- **Stored:** two ready/not-ready settings and the sub-account ID. No HighLevel, Touradoor or LoanBaseCamp passwords, tokens or invite codes.
- **Private:** an agent's page gets only that agent's links. The security log records who changed which tool, not the ID.
- **Referrals play no part.** Nothing here reads or records them, and use isn't tracked (policy-notes C1). Don't match training or event activity to referrals in HighLevel either. That rules out the "Tools set up, First referral, Active partner" pipeline in `docs/research/realtor-tools-and-crm.md` 2.2.
- **Marking a tool ready or not ready changes only the card.** Staff still add or remove the person in HighLevel or Touradoor. Closing a Summit account doesn't close those accounts.

**Legal review of this wording:** back December 9, 2026. Pass while switched off, with its changes made. Touradoor can't be marked ready for a real agent yet.

**Open, Alan's:** who pays for any paid or agent-branded Touradoor use (12 CFR 1024.14(g)(1)(vi)). Don't mark Touradoor ready for a real agent until that's settled. Legal's safe route: the agent pays market price, or a fair share under a written agreement (C1 item 3). Touradoor pages that promote Summit's loans are Summit ads (12 CFR 1026.24; policy-notes S1). Once settled, update the Touradoor help text on `/staff/`.

## Approach

**Extend the existing portal (`portal/`), not a new service.** It already had agent sign-in, encrypted packets, sign-in throttling, a staff page and a security log. It lacked sign-up, emailed reset, closing an account and a switch. The new code is in `portal/lib/agent-accounts.mjs`. HighLevel stays the CRM and sends the emails; it isn't used for passwords or packets.

- **Sign-up:** name, email, license number and state, and an unticked "I agree" box. No phone, brokerage or marketing consent.
- **Password:** chosen only after opening the emailed link, so nobody can set up an account or password for someone else's address. Links are single-use and stored only as hashes: 24 hours for sign-up, 1 hour for a reset.
- **Two-step sign-in is required** (authenticator app). The legal gate found 16 CFR 314.4(c)(5) covers any individual using a system that holds, or connects to, customer information. A password reset doesn't remove it. Summit staff reset it for a lost phone after checking who is calling.
- **License check comes after access.** The account opens on confirmation. Staff see the license number on `/staff/`, look it up, then mark it checked or disable the account. No rule requires a check first (legal gate, 12 CFR 1024.14). Accounts are never limited or removed because of referrals.
- **Privacy of who has an account:** sign-up and reset give the same reply for known and unknown emails. Requests are limited to 40 an hour per connection, enough for about 20 agents to finish sign-up from one office, and 3 an hour per email.

## Where data lives

| Data | Where | Kept |
|---|---|---|
| Account: name, email, license, terms version and time, password hash, two-step secret (encrypted) | `accounts.json` in the portal's data folder | Until the agent closes it, or 24 months with no sign-in |
| Tool settings: HighLevel and Touradoor ready or not, HighLevel sub-account ID | `accounts.json` | Same as the account |
| Saved packets | `packets/`, one AES-256-GCM encrypted file per agent | Same; agents can delete one any time |
| Unconfirmed sign-ups and reset links | `agent-links.json` | 24 hours / 1 hour, cleared hourly |
| Security log: email, IP address, time, action | `audit.log` | 12 months from each entry |
| Email address, for sending account emails | Contact in Summit's HighLevel sub-account, no tags | Contact records line on `/document-retention/` (up to 2 years) |

Other agents can't open a packet and there's no staff screen for them. Summit holds the encryption key, so the pages say "other agents can't see it", not "only you".

## Switches (both off)

| Switch | Where | While off |
|---|---|---|
| `AGENT_ACCOUNTS_ENABLED`, `AGENT_PORTAL_ORIGIN` | `tools/agent-accounts.mjs` | The production build and the chat knowledge leave out every account block, so the live pages neither offer accounts nor say they're unavailable. The preview in `dist/` shows the finished pages. |
| `AGENT_ACCOUNTS_ENABLED=true` | The portal's environment | Sign-up and reset answer "switched off" and store nothing. |

## Before turning it on

1. **Alan approves** collecting agents' data and picks a host. The portal is one Node process with files on disk, so it can't run on Cloudflare Pages with the site. It needs a small always-on server with an encrypted persistent disk and backups. Not priced.
   - Set how many days backups are kept (N). End both Realtor lines on `/document-retention/` with "Backup copies are deleted within [N] days after that." In `portal/public/agent.html`, after "It can’t be undone.", add "Backup copies are deleted within [N] days."
2. Run agents on their own copy with **its own data folder and its own `PORTAL_ENC_KEY`**, never the copy that stores borrower uploads. Set `PORTAL_AGENTS_ONLY=true`, `PORTAL_PUBLIC_ORIGIN`, `PORTAL_SITE_ORIGIN=https://summithomeloans.com` and `PORTAL_TRUST_PROXY`. The server listens only on 127.0.0.1, so an HTTPS proxy on the same machine goes in front.
3. **Email:** `HIGHLEVEL_TOKEN` (scopes `contacts.write`, `conversations/message.write`), `HIGHLEVEL_LOCATION_ID` and `AGENT_MAIL_FROM` on a Summit domain. Send each message to a test address. Check that no HighLevel workflow starts when a contact is created or changed, that link tracking is off for these emails, and that the 2-year contact cleanup is running.
4. Apply the policy lines below with new effective dates, update `TERMS_VERSION`, and get a final legal PASS.
5. Name who checks licenses and handles lost phones. Run the type check and design QC the design director asked for (`docs/content/reviews/2026-12-09-agent-accounts.md`).
6. **Tools:** Alan settles who pays for Touradoor. Set up one limited HighLevel sub-account, sign in through its link as a test agent, and confirm it opens the right sub-account and shows only training, materials and event sign-ups. If HighLevel isn't ready when accounts launch, take out the "To get access, call" line (`training-offer` in `portal/public/agent.html`).
7. Set both switches, rebuild the site and the chat knowledge (`node tools/chat/build-knowledge.mjs`), and test sign-up to close on the live address.

Known limits: sessions and rate limits are in memory, so a restart signs everyone out. One server only. No outside security test yet. If the security log fails its integrity check, the 12-month deletion stops until staff fix it; `/staff/` shows the warning.

## Policy lines for go-live

From `summit-legal-checker`, December 9, 2026. Today's policy pages are accurate while accounts are off, so nothing on them has changed. Add the HighLevel words when HighLevel launches, and the words marked * only when Touradoor does.

**Privacy Policy**

- Opening: take "Realtor accounts" out of the features that "aren't turned on yet".
- What we collect: "**Realtor account details:** your name, email, real estate license number and the state that issued it, the version of our terms you agreed to and when, and the appraisal prep packets you save (property address and facts, upgrades, comparable sales and notes), which tools are set up for you and your HighLevel account ID. If you use Summit training on HighLevel, we can see your activity there, such as trainings and event sign-ups. We also log sign-ins and account changes with the email, IP address and time. We never store your password in readable form."
- How we use it: "To run Realtor accounts and the tools in them, check real estate licenses and send account emails, such as confirmation and password reset links. Signing up for an account doesn't sign you up for marketing."
- Customer relationship system, add: "It also sends Realtor account emails, so it keeps a contact record with the agent's email."
- Agent tools, moved out of the "under contract, only for our purposes" list into its own paragraph: "LoanBaseCamp, HighLevel and Touradoor* run some agent tools under their own sign-ins. To set up HighLevel or Touradoor* for you, we may give that company your name and email. Packets saved in a Summit agent account aren't sent to these companies."
- Website hosting: "serves the site and hosts Realtor accounts."
- Security, add: "Packets saved in a Realtor account are encrypted in storage. Other agents can't see them. Summit holds the encryption key and could open them if needed, for example to fix a problem or meet a legal duty."

**Terms, Realtor accounts**

- "Agent accounts are for licensed real estate agents, and for team members we set up at an agent's request. By signing up yourself, you confirm that you hold the license you enter. We may check it at any time and turn off an account if we can't confirm the license. Give accurate information and keep it current."
- "We may suspend or close an account that breaks these terms. We close and delete accounts with no sign-in for 24 months. You can close your account any time in the account itself, which deletes it and your saved packets. You don't have to send us business to have or keep an account or the tools in it."
- Loan portal and agent tools: "Some agent tools run on LoanBaseCamp, HighLevel and Touradoor*."
- "Saved packets are your own work. Summit doesn't prepare or review them. Don't put borrower financial information, Social Security numbers or owner names in them."

**Document retention** (replaces the Realtor accounts line)

- "**Realtor accounts and saved packets:** while the account is open. When you close it, we delete the account, its tool settings and its packets right away. Your sign-ins for other tools, such as HighLevel or Touradoor*, stay open. We also delete accounts with no sign-in for 24 months, including accounts we've turned off. Sign-ups that aren't confirmed within 24 hours are deleted. The contact record used to send account emails follows the contact records line above."
- "**Realtor account security log** (sign-ins and account changes, with email, IP address and time): 12 months from each entry, even if the account is closed sooner."

**Disclosures, list of services we don't run:** "LoanBaseCamp, HighLevel and Touradoor* agent tools".
