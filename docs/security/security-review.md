# Summit Home Loans website: security review and hardening

Reviewed Dec 7, 2026 against the working tree (preview v43 plus other agents' in-progress edits). Nothing was deployed, no DNS was touched, no vendor or third-party script was turned on, and nothing was committed.

**Bottom line:** the static site is in good shape: strict CSP on 132 of 133 pages, no inline code, no DOM-injection sinks, no third-party scripts, no secrets. The real risks are all ahead of launch: the form and upload endpoints don't exist yet, uploaded files have no malware scanning, and the portal needed three fixes before it faces the internet (proxy-aware rate limits, no account lockout by strangers, re-authentication for two-step changes; all fixed Dec 7, see H3 and M1).

## What I changed

| File | Change |
|---|---|
| `tools/security/site-policy.mjs` (new) | One source for headers, CSP, HSTS stages, robots.txt, ai.txt, security.txt and the host bot rules. Holds the two decisions (`AI_TRAINING`, `SECURITY_CONTACTS`). |
| `tools/build-production.mjs` | Writes `_headers` from the policy (site-wide CSP with `frame-ancestors 'none'` and `upgrade-insecure-requests`, staged HSTS, COOP, CORP, fuller Permissions-Policy without the dead `interest-cohort`), the new robots.txt, `ai.txt`, `/.well-known/security.txt`. `--hsts=launch\|full\|preload` (default off; `launch` is 1 day). Allows Turnstile's origin in CSP only if `dist/lead-config.mjs` has a site key (it's empty). Fails the build if `_redirects` points off-site. |
| `tools/security/form-guard.mjs` (new) | Server-side checks for `/api/lead`: Origin, JSON content type, size, honeypot, time-to-submit, link spam, field validators, Turnstile verification (skipped unless a secret is set). For the lead-capture agent to import. |
| `tools/tests/security.test.mjs` (new) | 13 checks: page CSP baseline, no inline code, mixed content, SRI, `noopener`, no HTML/eval sinks, no secrets in browser files, servers bound to 127.0.0.1 with Host checks, and the built `_headers`, robots.txt, ai.txt/llms.txt/sitemap agreement, security.txt, redirects, host config freshness, form guard. Runs in `npm test` ("Quote report, SEO, Realtor tools" group). |
| `docs/security/host/` (new, generated) | `cloudflare-custom-rules.json`, `cloudflare-rate-limits.json`, `netlify-bot-filter.js`. Regenerate with `node tools/security/site-policy.mjs --write-host-config`; the test fails if they drift. |

I made no CSP edits to pages: every page I own already meets the baseline, and the one page without a CSP belongs to the homepage agent (diff below).

## Findings, ranked

Severity is for the launched site. "Owner" is who should fix it.

### High

**H1. Form and upload endpoints have no server-side protection yet.** `dist/lead-config.mjs:8` (`LEADS_ENABLED = false`), `dist/home-sections.mjs:89` (upload destination not wired). Nothing is collected today, so nothing is exposed. Before either is turned on, the server function must do Origin check, size limit, honeypot, timing, field validation, Turnstile (if approved) and host-level rate limiting. Owner: lead-capture agent. Use `tools/security/form-guard.mjs` and the diffs in "Changes for other agents".

**H2. No malware scanning for uploaded documents.** `portal/server.mjs:387` checks magic bytes only; `dist/home-sections.mjs:9` checks only the browser-reported type and the file name. A PDF with embedded JavaScript or an exploit passes both, and staff will open it. Owner: portal agent and Alan (plan below).

**H3. Portal login and upload limits key on the socket IP.** `portal/server.mjs:248`, `:303`, `:371`. Behind Cloudflare or any proxy, every visitor shares the proxy's IP: 20 failed sign-ins from anyone lock sign-in for everyone for 15 minutes, and 10 uploads per hour becomes 10 for the whole internet. Separately, `:308` locks an account after 5 bad passwords, which lets anyone who knows an agent's email lock them out repeatedly. Owner: portal agent.

**Fixed (Dec 7, portal agent).** New `PORTAL_TRUST_PROXY` setting, off by default (forwarding headers ignored). `cloudflare` reads `CF-Connecting-IP`; a hop count `1`–`9` takes the right-most `X-Forwarded-For` entry not written by our own proxies; anything else stops start-up. Sign-in and upload limits and the audit log use that IP. The 5-try lock is gone: per account, 3 free tries then a 1, 2, 4 … 60 s delay per try (429 with `Retry-After`), on top of 20 sign-ins per 15 minutes per IP. Only 50 failures in a row pause the account for an hour and write a `login.locked` staff notice to the audit log; staff can unlock. Unknown emails get the same delays, replies and timing. Tests in the Portal group; see `portal/README.md`.

### Medium

**M1. A stolen portal session can replace two-step sign-in.** `portal/server.mjs:348` and `:355` let a fully signed-in session enroll a new TOTP secret without the current password or code. Owner: portal agent.

**Fixed (Dec 7, portal agent).** Turning two-step sign-in on, replacing it (`/api/totp/confirm`) or turning it off (new `/api/totp/disable`, refused for staff) needs the current password plus a code from the current authenticator when one is set. Changing the password needs the same code. Five wrong re-entries sign the session out. The session id and CSRF token rotate after sign-in and after each of these changes, and the person's other sessions end. Tests in the Portal group.

**M2. `/home-buying-guide/` has no CSP meta tag.** `dist/home-buying-guide/index.html:1` (it never had one). The production `_headers` CSP now covers it on Netlify/Cloudflare, but the preview and any other host don't. Owner: homepage agent.

**M3. Cloudflare's own AI-crawler defaults can override Summit's robots.txt.** New Cloudflare zones can block AI crawlers and serve a "managed" robots.txt by default, which would drop Summit from ChatGPT/Perplexity/Claude answers without any change in this repo. Owner: whoever sets up hosting (settings below).

**M4. Upload types disagree between page and portal.** The homepage accepts WebP (`dist/home-sections.mjs:4`); the portal rejects it (`portal/lib/security.mjs`, no WebP in `UPLOAD_TYPES`/`detectType`). A WebP that passes the page fails on the server. Owner: homepage and portal agents; pick one list.

**M5. HSTS went to one year on the first deploy (fixed).** The old `_headers` sent `max-age=31536000; includeSubDomains` from day one, which strands any subdomain that isn't on HTTPS yet for a year. Now off by default; `--hsts=launch` (1 day) once HTTPS is confirmed on every subdomain, `--hsts=full` after two weeks, `preload` only with approval.

**M6. No HTTP-level CSP, so no `frame-ancestors` (fixed).** Meta CSP can't carry `frame-ancestors`; clickjacking protection relied on `X-Frame-Options` alone. The header CSP now adds it plus `upgrade-insecure-requests`, and is a union of what pages need, so each page's own meta CSP still decides.

**M7. robots.txt allowed every crawler and had no AI policy (fixed).** See "Bot policy".

### Low

**L1. Admin Basic auth has no failed-attempt throttle**, and the admin and pricing admin read the same `SUMMIT_ADMIN_PASSWORD` (`admin/server.mjs:84`, `:152`; `rate-service/src/server.mjs:190`). Both are loopback-only, so the risk is local. Fix: 429 after 10 failures per 15 minutes; separate variables (`SUMMIT_ADMIN_PASSWORD`, `SUMMIT_PRICING_PASSWORD`).

**L2. Portal uploads are buffered whole in memory** (`portal/server.mjs:374`, up to 15 MB each, no cap on parallel requests). Fine locally; on a public host, cap concurrent uploads or stream to disk.

**L3. The audit log's hash chain isn't tamper-proof** (`portal/server.mjs:138-157`). Anyone who can write the file can rebuild the whole chain. Send the latest hash somewhere append-only (a daily email to Alan is enough).

**L4. Browser-saved plans have no expiry.** Home Plan (`dist/home-plan/progress.mjs:108`), Buy Before You Sell (`dist/buy-before-you-sell/move-tool.mjs:115`) and Appraisal Prep (`dist/realtors/appraisal-prep/appraisal-prep.mjs:289`, property addresses) save only on request, validate on load and have a delete button. On a shared computer the data stays. Make sure the privacy policy says so; optional 90-day expiry.

**L5. No security.txt (fixed).** Built at `/.well-known/security.txt`, expires 180 days after each build.

**L6. `tools/serve.mjs:4` checks the path with `startsWith(root)`,** which would also allow a sibling folder named like `dist-x`. Local preview only.

### Checked and fine

- **CSP:** 132 of 133 pages have `default-src 'none'`, `script-src 'self'`, `style-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`; no `unsafe-inline`/`unsafe-eval`, no wildcards. Only YouTube (`youtube-nocookie.com`) is framed, on two pages.
- **No inline scripts, styles, `style=` attributes, event handlers or `javascript:` URLs** in any page. JSON-LD blocks are data only.
- **No third-party scripts or stylesheets**, so SRI has nothing to cover; fonts are self-hosted. The test requires SRI if one is ever added.
- **No mixed content.** No `http://` subresources.
- **External links:** none open in a new tab without `rel="noopener"`.
- **DOM XSS:** no `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval` or string timers in any site, portal or admin script. URL-driven code is allow-listed (`dist/booking-preview/preview.mjs:24`, advisor slugs) or validated (`dist/home-sections.mjs:104`, YouTube IDs).
- **PDF generation:** `dist/mortgage-rates/sample-pdf.mjs:9-13` strips non-ASCII and escapes `\ ( )` in every string, so quote values can't break out of PDF text.
- **Open redirects:** none. The portal's `siteOrigin + path` redirect stays on the site; the build now refuses off-site `_redirects` targets.
- **Portal and admin:** bound to 127.0.0.1, reject other Host headers (DNS rebinding), scrypt passwords, AES-256-GCM at rest, CSRF token plus Origin plus custom header, `SameSite=Strict` cookies, `__Host-` prefix when secure, downloads as attachments under a sandbox CSP, honeypot on uploads, 30-day purge.
- **Secrets:** none in client files; test fixtures use synthetic passwords; `.gitignore` covers `var/` stores and `.env`.
- **Dependencies:** none. No `package-lock.json` anywhere and no `dependencies` in either `package.json`, so `npm audit` has nothing to check.

## Bot policy

Default: search engines and AI answer agents in, scrapers out, AI training crawlers allowed until Alan decides otherwise (matches decision A11 in `docs/research/growth-chat-analytics.md`).

| Group | User agents | robots.txt | Host rule |
|---|---|---|---|
| Search | Googlebot, Bingbot, Applebot, DuckDuckBot | Allow (not `/api/`) | Skip all rules if Cloudflare-verified; block if the name is spoofed |
| AI answers | OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User, DuckAssistBot | Allow (not `/api/`) | Skip if verified; never blocked by name (some aren't on Cloudflare's verified list) |
| AI training (Alan) | GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Meta-ExternalAgent | **Allow** (one-line switch `AI_TRAINING`) | Blocked at the host too if switched to `block` |
| Scrapers | Bytespider, MJ12bot, DotBot, BLEXBot, DataForSeoBot, PetalBot, ImagesiftBot, Diffbot, Timpibot, omgili(bot), magpie-crawler, SeekportBot, Scrapy | Disallow all | Blocked by user agent |
| Everyone else | `*` | Allow (not `/api/`) | Rate-limited, Bot Fight Mode |

Notes:
- Blocking `Google-Extended` keeps Summit out of Gemini training and grounding but does **not** affect Google Search or AI Overviews. Blocking `GPTBot`/`ClaudeBot` doesn't remove Summit from ChatGPT or Claude search answers; those use the answer agents above.
- `Perplexity-User` and `ChatGPT-User` act for a person and may not follow robots.txt at all; that's expected.
- AhrefsBot and SemrushBot are left allowed because Summit may use those tools. Block them if not.
- `llms.txt`: the test checks every page it lists is in the sitemap, indexable, and open to search and answer bots. `ai.txt` mirrors the training decision.

## Host configuration

Hosting isn't chosen. **Recommendation: Cloudflare Pages** (verified-bot signal, WAF, rate limiting and Turnstile in one place; `_headers`/`_redirects` work as built). Netlify works with the edge function below but can't tell a real Googlebot from a fake one on standard plans.

### Cloudflare

Dashboard settings for the `summithomeloans.com` zone:

- **SSL/TLS:** Full (strict); Always Use HTTPS on; minimum TLS 1.2; TLS 1.3 on. Don't set HSTS in the dashboard: it's in `_headers`, and two sources drift.
- **AI Crawl Control / "Block AI bots": off**, and **"Managed robots.txt": off**, so the built robots.txt is what crawlers see. If Alan picks `block` for training, the WAF rule and robots.txt already handle it.
- **Bots:** on Free, turn on Bot Fight Mode (it can't be bypassed by WAF rules; check that the form still posts after turning it on). On Pro or higher, use Super Bot Fight Mode instead: Definitely automated = Block, Likely automated = Managed Challenge, Verified bots = Allow, Static resource protection = off, JavaScript detections = on.
- **Turn off anything that injects script or rewrites HTML** (it breaks the CSP or adds a vendor): Rocket Loader, Email Address Obfuscation, Cloudflare Web Analytics automatic setup, Zaraz, Browser Insights.
- **WAF custom rules:** apply `docs/security/host/cloudflare-custom-rules.json`:
  `PUT https://api.cloudflare.com/client/v4/zones/{zone_id}/rulesets/phases/http_request_firewall_custom/entrypoint` with the file as the body. Rules, in order: skip for verified bots; block listed scrapers; block spoofed search-engine user agents; block scans for WordPress/`.env`/`.git` paths; block non-GET/HEAD outside `/api/`; block `/api/` posts without a Summit Origin; block empty or scripting-library user agents on `/api/`. Free plans allow 5 custom rules: keep the first five.
- **Rate limiting:** apply `docs/security/host/cloudflare-rate-limits.json` to the `http_ratelimit` phase. Form posts: 5 per minute per IP, then a 10-minute block. Pages: 300 per minute per IP for unverified clients, then a challenge. Free plans allow one rule with a 10-second window: use `/api/` POST, 2 per 10 seconds.
- **Turnstile (off until Alan approves):** create a widget in **Invisible** mode, hostnames `summithomeloans.com` and `www.summithomeloans.com`, action `lead`. Put the site key in `dist/lead-config.mjs` (`TURNSTILE_SITE_KEY`) and the secret only in the function environment (`TURNSTILE_SECRET_KEY`). The next production build adds `https://challenges.cloudflare.com` to `script-src` and `frame-src` in `_headers` and in each form page's CSP. Server side: `verifyTurnstile({token, secret, remoteip: request.headers.get('cf-connecting-ip'), expectedHostnames: [...], expectedAction: 'lead'})`.
- **Account:** hardware key or app-based 2FA on the Cloudflare login; API tokens scoped to this zone only.

### Netlify alternative

- `_headers` and `_redirects` work as built.
- Copy `docs/security/host/netlify-bot-filter.js` to `netlify/edge-functions/bot-filter.js`. It blocks the scraper list and probe paths, allows only POST with a Summit Origin on `/api/`, and only GET/HEAD elsewhere. It runs on every page request (counts toward edge invocations).
- Rate-limit the form function in its own config: `export const config = { path: '/api/lead', rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] } }`.
- Turnstile works the same way on Netlify (it's a separate Cloudflare product); use `x-nf-client-connection-ip` as `remoteip`.
- No verified-bot signal: spoofed Googlebot traffic can't be blocked by name, so rely on rate limits.

### Form endpoint checklist (`/api/lead`, `/api/upload`)

1. Host: rate limit, Origin rule, method rule (above).
2. Function: `checkRequest` (POST, Origin in `SITE_ORIGINS`, `application/json`, ≤ 20 KB).
3. `checkBotSignals`: honeypot filled or no start time → answer `200 {ok:true}` and drop; submitted under 2.5 s or page older than 6 h → `409 {retry:true}`, the page asks to press Send again; more than two links → drop.
4. `verifyTurnstile` when a secret is set; fail closed with "call 801-855-8535" if Cloudflare is down.
5. Validate every field (`validName`, `validPhone`, `validEmail`, `cleanText` with lengths); allow-list keys; reject anything else.
6. Only then call HighLevel. Never return HighLevel errors or IDs to the browser; log the reason code, not the personal data.

### Upload malware plan

1. Browser: one file, 10 MB, magic-byte sniff (diff below). Convenience only.
2. Server: one file, size cap, magic bytes must match the extension (the portal does this), reject encrypted or password-protected PDFs, cap PDF pages (e.g. 30).
3. Quarantine: store encrypted with `scan: "pending"`; staff can't download until `clean`.
4. Scan with ClamAV (`clamd`, signatures updated hourly) on the same machine; don't use VirusTotal or any service that shares samples, because these files hold personal financial data.
5. Neutralize: re-render PDFs to plain PDFs (Ghostscript `-dSAFER` or `qpdf` to strip JavaScript/embedded files/launch actions); re-encode images (removes EXIF location and polyglot payloads).
6. Staff open files in the browser's PDF viewer, not desktop Acrobat, on a patched machine.
7. If uploads go to HighLevel instead of the portal, find out in writing whether HighLevel scans files and where they're stored before turning it on.

## Changes for other agents (exact diffs)

**Homepage agent: `dist/home-buying-guide/index.html`** (M2). Insert after the viewport meta:

```diff
-<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
+<meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"><meta name="robots" content="noindex,nofollow">
```
Then remove `'/home-buying-guide/index.html'` from `CSP_PENDING` in `tools/tests/security.test.mjs`.

**Homepage agent: `dist/home-sections.mjs`** (H2, M4). Sniff content, not just the reported type, and match the portal's list:

```diff
-const TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp', 'application/pdf'];
-const EXTENSIONS = /\.(jpe?g|png|heic|heif|webp|pdf)$/i;
+const TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif', 'application/pdf'];
+const EXTENSIONS = /\.(jpe?g|png|heic|heif|pdf)$/i;
+
+// Reads the first bytes so a renamed file can't pass as a PDF or photo. The server checks again.
+export async function sniffQuoteFile(file) {
+  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
+  const s = String.fromCharCode(...b);
+  if (s.startsWith('%PDF-')) return 'pdf';
+  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
+  if (b[0] === 0x89 && s.slice(1, 4) === 'PNG') return 'png';
+  if (s.slice(4, 8) === 'ftyp') return 'heic';
+  return null;
+}
```
In `take(file)`, after `checkQuoteFile` passes: `sniffQuoteFile(file).then((kind) => { if (!kind) { clearFile(); showError('That file doesn’t look like a photo or PDF. Try exporting it again.'); } });`. Update the hint text and `accept` in `dist/index.html:230-231` to drop WebP. (Or the portal adds WebP; either way, one list.)

**Lead-capture agent: shared form module (`dist/lead-capture.mjs` or wherever forms are wired)** (H1). Honeypot and timing, client side:

```js
// When a lead form is set up:
const started = Date.now();
const trap = document.createElement('div');
trap.className = 'lead-trap';               // CSS: .lead-trap{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}
trap.setAttribute('aria-hidden', 'true');
const trapInput = Object.assign(document.createElement('input'), {type: 'text', name: 'company_website', tabIndex: -1, autocomplete: 'off'});
const trapLabel = document.createElement('label');
trapLabel.append('Leave this empty', trapInput);
trap.append(trapLabel);
form.append(trap);

// In the payload sent to /api/lead:
payload.company_website = trapInput.value;
payload.form_started = started;

// On the response:
// 409 {retry:true}  -> show "Please press Send again." and keep the form filled
// 200 {ok:true}     -> show the normal confirmation (also what a bot sees when dropped)
```
Field names match `HONEYPOT_FIELD` and `STARTED_FIELD` in `tools/security/form-guard.mjs`. Server: run `checkRequest`, `checkBotSignals`, `verifyTurnstile` from that file before anything else. When `LEADS_ENABLED` turns on, each form page's meta CSP needs `connect-src 'self'` (pages currently say `connect-src 'none'` or rely on `default-src 'none'`); `form-action 'none'` can stay because the forms post with `fetch`.

**Portal agent: `portal/server.mjs`** (H3, M1). *Done Dec 7 with a fuller version of this diff (see the "Fixed" notes under H3 and M1). The H2 scan-status part below is still open.*

```diff
 export function createPortal({
   ...
-  requireStaffMfa=true, scryptN, notify=null, uploadsPerHour=10,
+  requireStaffMfa=true, scryptN, notify=null, uploadsPerHour=10,
+  clientIpHeader='', // e.g. 'cf-connecting-ip', set ONLY when the portal sits behind that proxy
 }={}){
...
-    const ip=req.socket.remoteAddress||'';
+    const fromProxy=clientIpHeader?String(req.headers[clientIpHeader]||'').split(',')[0].trim():'';
+    const ip=fromProxy||req.socket.remoteAddress||'';
...
       if(req.method==='POST'&&path==='/api/totp/setup'){
         if(!session||session.stage==='password') throw new HttpError('Sign in first.',401);
         needCsrf();
+        if(session.user.totp?.enabled){
+          const b=await readJsonBody(req);
+          if(!await verifyPassword(String(b?.current??''),session.user.hash)) throw new HttpError('Enter your current password to change two-step sign-in.',403);
+        }
```
For the account lockout, replace the hard 15-minute lock with a growing delay per account (1, 2, 4 … 60 s) plus the per-IP limit, so a stranger can't keep an agent locked out. Add `scan:'pending'|'clean'|'infected'` to upload metadata and refuse staff downloads until `clean` (H2).

**Admin site (unassigned): `admin/server.mjs`, `rate-service/src/server.mjs`** (L1). Throttle failed Basic auth (429 after 10 failures per 15 minutes) and read the pricing password from `SUMMIT_PRICING_PASSWORD`.

## DNS and email checklist (summithomeloans.com)

Before switching DNS:

- [ ] **Registrar:** registrar lock on, auto-renew on, 2FA on the registrar account, contact email on a Summit mailbox that isn't on this domain's own mail (so a mail outage can't block recovery).
- [ ] **DNSSEC:** enable at the DNS host, add the DS record at the registrar, check with `dig +dnssec summithomeloans.com` and a DNSSEC analyzer. If DNS moves to Cloudflare, remove the old DS first.
- [ ] **CAA:** only the CAs the host uses, plus a report address. Cloudflare Pages: `letsencrypt.org`, `pki.goog`, `ssl.com` (Cloudflare adds its own when Universal SSL is on). Netlify: `letsencrypt.org`. Example: `0 issue "letsencrypt.org"`, `0 issuewild ";"` (no wildcard certs), `0 iodef "mailto:myloanteam@summithomeloans.com"`. Add the CA of any other service on a subdomain (HighLevel custom domains).
- [ ] **Dangling records:** delete DNS records for the old site and any old services (subdomain takeover risk).
- [ ] **SPF:** one TXT record listing every sender: the mailbox provider plus HighLevel/LC Email if it sends as `@summithomeloans.com`. Example shape: `v=spf1 include:<mail provider> include:<HighLevel sending domain> -all`. Start `~all` if unsure, move to `-all`. Under 10 DNS lookups. Better: send HighLevel mail from a subdomain (e.g. `mail.summithomeloans.com`) with its own SPF/DKIM.
- [ ] **DKIM:** turn on for the mailbox provider and for HighLevel; 2048-bit keys.
- [ ] **DMARC:** start `v=DMARC1; p=none; rua=mailto:dmarc@summithomeloans.com; fo=1`, review reports for 2-4 weeks, then `p=quarantine; pct=100`, then `p=reject`. Google and Yahoo require DMARC for bulk senders.
- [ ] **Non-mail subdomains:** `v=spf1 -all` and `v=DMARC1; p=reject` on subdomains that never send mail.
- [ ] **Optional:** MTA-STS and TLS-RPT for inbound mail; BIMI only after `p=quarantine` or stricter.
- [ ] **HTTPS:** both `summithomeloans.com` and `www` get certificates; one redirects to the other with a 301.

After launch:

- [ ] Two weeks clean on HTTPS → rebuild with `--hsts=full`.
- [ ] Preload only after Alan approves and every subdomain has served HTTPS for a while: rebuild with `--hsts=preload`, then submit at hstspreload.org.
- [ ] Check https://securityheaders.com and https://observatory.mozilla.org grades; check `/.well-known/security.txt` and `/robots.txt` load.
- [ ] Rebuild at least every 6 months so `security.txt` doesn't expire.

## Decisions for Alan

1. **AI training crawlers** (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Meta-ExternalAgent): allow (current default, and the earlier recommendation) or block. Either way Summit stays in AI search answers. One line: `AI_TRAINING` in `tools/security/site-policy.mjs`.
2. **SEO-tool crawlers** (AhrefsBot, SemrushBot): keep allowed only if Summit uses those tools.
3. **Hosting:** Cloudflare Pages (recommended) or Netlify; and Cloudflare Free or Pro (Pro gets Super Bot Fight Mode and better rate limits).
4. **Turnstile** on forms, invisible mode: a Cloudflare service that sees visitors' IPs and browser signals, so the privacy policy needs a line.
5. **Where uploads go** (Summit portal or HighLevel) and the malware-scanning approach above.
6. **Security contact:** keep `myloanteam@` in security.txt, or create `security@summithomeloans.com`.
7. **HSTS preload:** later, after two clean weeks at one year.

## Not verified

- Current crawler user-agent names and which of them Cloudflare lists as verified bots (check each operator's crawler docs and Cloudflare's verified-bots directory before launch).
- That the Cloudflare JSON bodies are accepted as written, and the plan limits quoted (number of rules, 10-second window on Free): apply to a test zone or check Cloudflare's Rulesets API and plan docs.
- Cloudflare's current defaults for AI crawler blocking and managed robots.txt on new zones (check the zone's Security > Bots / AI Crawl Control pages after onboarding).
- Netlify's function `rateLimit` config syntax and plan availability (Netlify docs).
- Turnstile's siteverify response fields and whether its widget needs more than `script-src` and `frame-src` in CSP (Cloudflare Turnstile docs, then a test page).
- That PDFs in `/downloads/` still open inline with the site-wide CSP header on the chosen host (open each in Chrome, Safari and Firefox after the first deploy).
- Whether HighLevel scans uploaded files (ask HighLevel support in writing).
- Which CAs and mail senders Summit actually uses (read the current DNS zone and mailbox admin settings).
