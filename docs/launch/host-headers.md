# Cloudflare Pages: headers, redirects and www

The site is hosted on Cloudflare Pages. Render is used only for the rate-sheet schedule, never for the site. Nothing here is live: every step waits for Alan's go (`AGENTS.md` hard rule 1).

## What the build already writes

Publish the whole `build/production/` folder. Pages reads these files in it by itself:

| File | What it does |
|---|---|
| `_headers` | Security and cache headers for every page and file. Source: `tools/security/site-policy.mjs`. |
| `_redirects` | The old-site map. Each old address is listed with and without its final slash, and both go straight to the final page. |
| `404.html` | Shown, with a 404 status, for any address that doesn't exist. Without it Pages would show the home page instead. |

Use the Content-Security-Policy line the build writes to `build/production/_headers`. Don't type or copy a policy anywhere else: the line changes with the tools that are switched on.

- The site-wide policy is the widest any page needs. Each page also carries its own stricter one, and browsers apply both.
- CSS and scripts are rechecked on every visit, so nobody runs an old form script after an update. Fonts are kept for a year and images for 30 days; give a changed image a new file name.
- `_headers` does not apply to Pages Functions. `/api/*` answers must set their own headers in `functions/api/` and `server/lead-handler.mjs`.
- Don't add `Cross-Origin-Embedder-Policy`: it would break the YouTube embed.

## What has to be set in Cloudflare

`_redirects` can't redirect a whole domain, so these are set in the Cloudflare account:

1. **The domain.** To use `summithomeloans.com` itself (no www), the domain must be added to the Cloudflare account and its nameservers pointed at Cloudflare. Copy every DNS record first (`rollback.md`).
2. **Custom domain:** Pages project → Custom domains → `summithomeloans.com`. Cloudflare creates the DNS record.
3. **www:** a Bulk Redirect from `www.summithomeloans.com` to `https://summithomeloans.com`, 301, with "Preserve query string", "Subpath matching" and "Preserve path suffix" on. It also needs a proxied DNS record for `www` (type A, `192.0.2.1`).
4. **The `pages.dev` address:** a second Bulk Redirect from `<project>.pages.dev` to `https://summithomeloans.com`, same options plus "Include subdomains".
5. **http:** "Always Use HTTPS" on.
6. **Bot and rate rules:** `docs/security/host/cloudflare-custom-rules.json` and `cloudflare-rate-limits.json`.

Do steps 3 and 4 on launch day, not before: until then the `pages.dev` address is how the new site is tested. Keep it behind a Cloudflare sign-in while testing.

## HSTS (Strict-Transport-Security)

Off by default: the build leaves the header out. Turn it on only when all of these are true:

1. `https://summithomeloans.com/` and `https://www.summithomeloans.com/` both load with no certificate warning.
2. `http://` on both ends up at `https://summithomeloans.com/…`.
3. Every other `*.summithomeloans.com` address in DNS (email links, HighLevel or calendar addresses, anything else) also works on HTTPS. The header makes browsers refuse plain HTTP on all of them.

| Stage | Build with | When |
|---|---|---|
| Off | nothing (default) | Until the checks above pass |
| Launch, 1 day | `--hsts=launch` | After the checks |
| Full, 1 year | `--hsts=full` | After two clean weeks |
| Preload, 2 years | `--hsts=preload` | Only with Alan's separate approval. Hard to undo. |

Set it only here, not also in Cloudflare's own HSTS setting.

## Check after each deploy

```powershell
curl.exe -sI https://<address>/ | Select-String "content-security|strict-transport|nosniff|referrer|x-frame"
curl.exe -sI https://<address>/about-us | Select-String "HTTP|location"
curl.exe -sI https://<address>/not-a-page/ | Select-String "HTTP"
```

Expect each security header once (no `strict-transport` while HSTS is off), one 301 to `/about/`, and a 404.
