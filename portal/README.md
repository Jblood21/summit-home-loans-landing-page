# Summit portal prototype

Agent accounts, agent-saved appraisal prep packets, a secure document upload for clients and prospects, a staff page to review uploads and manage accounts, and a loan officer area (profile editing with admin approval, and a social media lab). The LO area is documented in [docs/portal/lo-tools.md](../docs/portal/lo-tools.md).

**Status: prototype. Loopback only, off by default, not production-ready.** Use made-up test data only. Nothing here is connected to ARIVE, HighLevel, email or any other service.

**Agent sign-up, password reset and closing an account** are in [docs/portal/agent-accounts.md](../docs/portal/agent-accounts.md). To try them: `npm run agents` (temporary data, emails printed and never sent).

## Run it locally

```powershell
# 1. Make a key in your shell session only. Never write it into a file in this folder.
$env:PORTAL_ENC_KEY = node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# 2. Create the first Summit team account. The temporary password prints once.
node portal/server.mjs create-staff staff@example.com "Test Staff"

# 3. Start the portal and the static site preview
npm run portal          # http://127.0.0.1:4185/
npm run serve           # http://127.0.0.1:4173/  (or the 4175 preview the portal links to)
```

Sign in at `/`, choose a new password, then set up two-step sign-in (required for Summit team accounts). Add agent accounts on `/staff/`. The public upload page is `/upload/`.

Data lives in `portal/var/` (git-ignored): `accounts.json`, `audit.log`, `uploads/`, `packets/`. If you lose `PORTAL_ENC_KEY`, encrypted uploads, packets and two-step secrets can’t be recovered.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORTAL_ENC_KEY` | required | 32 random bytes, base64. AES-256-GCM key for files, contact details, packets and two-step secrets. |
| `PORTAL_ENC_KEY_PREVIOUS` | none | Comma-separated old keys, still accepted for decrypting during a rotation. |
| `PORTAL_PORT` | 4185 | Port on 127.0.0.1. |
| `AGENT_ACCOUNTS_ENABLED` | off | `true` turns on agent sign-up and emailed password reset, requires two-step sign-in for agents and deletes security log entries after 12 months. |
| `PORTAL_AGENTS_ONLY` | off | `true` closes the upload and loan officer areas. |
| `AGENT_HIGHLEVEL_ORIGIN` | `https://app.gohighlevel.com` | The one HighLevel address used for agents’ links. https, no path. |
| `PORTAL_PUBLIC_ORIGIN` | none | The portal’s https address when it’s behind a proxy. With agent accounts on it also needs `HIGHLEVEL_TOKEN`, `HIGHLEVEL_LOCATION_ID` and `AGENT_MAIL_FROM`. |
| `PORTAL_RETENTION_DAYS` | 30 | Uploads older than this are deleted hourly. |
| `PORTAL_SITE_ORIGIN` | http://127.0.0.1:4175 | Where links to public site pages go. |
| `PORTAL_TRUST_PROXY` | off | Where the visitor’s IP comes from, for rate limits and the audit log. Off: the connection’s address, and `X-Forwarded-For` / `CF-Connecting-IP` are ignored. `cloudflare`: `CF-Connecting-IP`. `1`–`9`: the number of your own proxies in front; the IP is the right-most `X-Forwarded-For` entry they didn’t write. Set it only when every request really comes through those proxies, or visitors can fake their IP. Any other value stops the portal at start-up. |

Other commands: `node portal/server.mjs create-agent <email> <name>`, `create-admin <email> <name>`, `create-lo <email> <team-slug> <name>`, `node portal/server.mjs purge --dry-run`, `node portal/server.mjs purge`. Tests: `node --test portal/test/` (also in `npm test`).

## How it fits together

- `server.mjs`: one Node HTTP server, no dependencies. Serves the portal pages, read-only public site assets (styles, fonts, images, the appraisal prep module), and a JSON API.
- `lib/agent-tools.mjs`: the tool links each agent sees and the staff settings behind them.
- `lib/agent-accounts.mjs`: agent sign-up, emailed links, password reset, closing an account, clean-up of unused accounts. Off without `AGENT_ACCOUNTS_ENABLED=true`.
- `lib/security.mjs`: scrypt password hashing, TOTP, AES-256-GCM sealing, upload type detection.
- `lib/lo-area.mjs`: the loan officer area (roles `lo` and `admin`): profile drafts and approval, content library, caption check, export archive. Helpers: `lib/image.mjs` (PNG decode, JPEG re-encode, metadata stripping), `lib/social-import.mjs`, `lib/ai-caption.mjs`, `lib/highlevel-social.mjs` (all off without their environment variables).
- `public/`: sign-in, agent dashboard, staff page, upload page, LO tools (`/lo/`) and LO admin (`/lo-admin/`). `ap-account.mjs` adds “Save to my account” to the appraisal prep tool when it’s opened through the portal (`/agent/appraisal-prep/`), using the `appraisalPrepApi` export in `dist/realtors/appraisal-prep/appraisal-prep.mjs`. On the public site that export is unused and the tool still sends nothing.

## Security controls in the prototype

- **Accounts:** created by Summit staff (staff page or CLI), or by agents themselves when `AGENT_ACCOUNTS_ENABLED=true`. Temporary passwords are shown once and must be changed at first sign-in. Password resets sign the person out everywhere. Staff do them, or agents by emailed link when agent accounts are on. Summit team accounts can’t be reset by email.
- **Passwords:** scrypt (N=2^15, r=8, p=1) with a unique 16-byte salt, constant-time comparison, the same work done for unknown emails, minimum 12 characters.
- **Wrong-password throttling, not lockout:** per account, 3 free tries, then each try waits 1, 2, 4 … up to 60 seconds after the last failure (HTTP 429 with `Retry-After`), even with the right password. A stranger can slow an account down but can’t lock the real user out. Only 50 wrong tries in a row (no success in between, counter resets after a day) pause sign-in for an hour; that writes a `login.locked` entry to the audit log for staff, the staff page shows the account as locked, and staff can unlock it. Unknown emails get exactly the same delays, replies and timing. Per-IP limits on top: 20 sign-in attempts per 15 minutes and 10 uploads per hour per visitor IP (see `PORTAL_TRUST_PROXY`). Login errors don’t reveal whether an account exists.
- **Two-step sign-in:** TOTP (RFC 6238) with any authenticator app. Required for Summit team accounts before they can see uploads; optional for staff-created agents in the local prototype, required for agents once agent accounts or a public address is on. Codes can’t be reused. Turning it on, moving it to a new phone or turning it off needs the current password, plus a code from the current authenticator when one is set; staff can’t turn it off. Changing the password needs the same.
- **Re-checks:** five wrong passwords or codes on those changes sign the session out (`reauth.signout` in the audit log).
- **Sessions:** random 256-bit token in an `HttpOnly; SameSite=Strict` cookie (`Secure` and the `__Host-` prefix under HTTPS). Server-side expiry: 30 minutes idle, 12 hours absolute. Only a hash of the token is kept. A new token and CSRF token are issued at sign-in and after any password or two-step change; the old token stops working, and the person’s other sessions are signed out.
- **CSRF:** every write must come from the portal’s own origin, carry the `X-Summit-Portal: 1` header, and (when signed in) the session’s CSRF token.
- **Headers:** strict CSP (no inline script), `frame-ancestors 'none'`, `nosniff`, `no-referrer`, `noindex`, `no-store`. Downloads are `attachment` with a sandbox CSP.
- **Uploads:** PDF, JPG, PNG, HEIC only, checked by the file’s first bytes and required to match the extension; 15 MB limit enforced while reading; consent checkbox required; a hidden honeypot field for bots. Files are never served publicly.
- **Encryption at rest:** AES-256-GCM per file with a random 12-byte IV; the record id is bound as additional data, so a file moved to another record fails to decrypt. Contact details, original file names, agent packets and two-step secrets are encrypted too. A SHA-256 of each file is checked after decryption.
- **Isolation:** an agent’s packets are stored in one encrypted file per agent, looked up only by the signed-in agent’s id; another agent’s id returns “Not found.”
- **Audit log:** append-only JSON lines (who, when, what, which record, IP), each entry hash-chained to the previous so edits or deletions show up as a failed integrity check on the staff page. Logs sign-ins, failures, lockouts, uploads, every staff list/download/delete, purges and account changes.
- **Retention:** uploads carry a purge date; the server deletes expired uploads hourly. Dry-run listing on the staff page and CLI.
- **Notification hook:** commented in the upload handler (`HOOK (not wired)`). When approved, send only the upload id and time to a verified Summit-owned destination (HighLevel workflow or staff email), never the file or contact details.

## What production would need

This prototype stores everything on one machine’s disk and keeps sessions in memory. Before real borrower documents touch it:

- **Hosting:** a real server or serverless functions behind HTTPS (TLS 1.2+, HSTS), with files in private object storage (e.g. S3, Azure Blob, Cloudflare R2) with public access blocked, server-side encryption, versioning and object lock where it fits. Accounts, sessions and the audit log in a managed database. The rate limiter, sign-in throttle and sessions must be shared across instances. Behind a proxy or CDN, set `PORTAL_TRUST_PROXY` to match it exactly.
- **Key management:** keys in a managed KMS or secrets manager (not environment files), envelope encryption with a per-file data key, scheduled rotation with re-encryption, restricted access to the key, and a tested recovery plan. Losing the key loses the data.
- **Backups:** encrypted, access-restricted, tested restores, and retention that matches the upload retention policy (backups must also expire).
- **Logging and monitoring:** ship the audit log to write-once storage; alert on lockouts, download spikes, failed integrity checks and errors. Uptime and certificate monitoring.
- **Malware scanning** of uploads before staff open them (e.g. a scanning service on the storage bucket), and PDF/image re-rendering or sanitising if staff preview in the browser.
- **Email:** password reset is by phone today. Any email (upload notices, invitations) needs SPF/DKIM/DMARC on a Summit-owned domain and must never include document contents.
- **Accessibility and copy review**, a privacy notice update covering uploads and retention, and Alan’s approval of the live URLs before anything links to them.

## GLBA Safeguards Rule (16 CFR 314) considerations

Uploaded documents are customer financial information. Summit’s written information security program would need to cover this system:

- **Qualified individual and risk assessment:** name the person responsible; document risks for upload, storage, staff access and the agent portal before launch, and reassess periodically.
- **Access control:** least privilege (staff only see uploads; agents only see their own data), quarterly access reviews, prompt removal when people leave. Agents never see uploaded documents.
- **Encryption:** in transit (HTTPS only) and at rest (done here; production uses KMS-managed keys).
- **MFA:** required for anyone accessing customer information. Enforced for staff in this prototype; production should enforce it for every staff path, including the hosting and storage consoles.
- **Monitoring and logging:** the audit log of authorised users’ activity, reviewed regularly, plus detection of unauthorised access.
- **Secure development and change management:** code review, dependency and configuration review, and testing before each change.
- **Vendor oversight:** due diligence and contract terms for the hosting, storage, KMS, email and scanning providers (and ARIVE/HighLevel if they ever receive data).
- **Incident response:** a written plan; notify the FTC within 30 days of discovering an event involving unencrypted information of 500 or more consumers.
- **Disposal:** delete customer information no later than two years after last use unless needed for business or law; this prototype deletes uploads after 30 days by default. Check Summit’s document retention policy and lender/investor requirements before choosing the number.
- **Training and annual report** to the board or senior management.

## Not production-ready (known gaps)

- Single process, local disk, in-memory sessions, rate limits and sign-in delays (a restart signs everyone out and resets limits; only the one-hour pause is saved to disk).
- No malware scanning, no virus quarantine, no file preview.
- Deletion unlinks files; it doesn’t securely erase the disk. Rely on encryption and key destruction instead.
- No email or SMS of any kind; notifications are a commented hook.
- No account recovery for lost two-step devices other than staff resetting it.
- No CAPTCHA; the honeypot and per-connection limits only slow simple bots.
- Not load-tested, not pen-tested, no accessibility audit beyond basic labels and focus states.
- ARIVE is a separate system with no single sign-on. The portal only links to it.
