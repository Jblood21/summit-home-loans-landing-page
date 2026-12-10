# Rollback plan

There are two ways back. A bad update goes back to the last good version in Cloudflare Pages, in seconds. If the new site as a whole fails at launch, DNS goes back to the old WordPress site.

Nothing on this page is done yet. Each DNS or nameserver change needs Alan's explicit yes at the time it is made (`AGENTS.md` hard rule 1).

## Before launch

### 1. Record today's DNS

Write down every record for the domain from the DNS provider's screen: type, value and TTL, and the current nameservers. Save a screenshot in the git-ignored `.claude/scratch/`, and these lines here:

| Host | Type | Old value (rollback target) | Old TTL | New value (Cloudflare Pages) |
|---|---|---|---|---|
| `summithomeloans.com` | | | | |
| `www.summithomeloans.com` | | | | |

### 2. Move the nameservers to Cloudflare at least 48 hours before launch, with nothing else changed

- Add the domain to Cloudflare and check that **every** record was copied: the two rows above with their **old** values, plus MX, TXT (SPF, DKIM, DMARC, Google and HighLevel verification) and every other subdomain. A missed record can stop email.
- Set the two rows above, and the mail records, to **DNS only** (not proxied), so the old site and email work exactly as before.
- If DNSSEC is on at the registrar, turn it off first and wait for its record to expire, or the domain can stop resolving.
- With Alan's yes, change the nameservers at the registrar. Visitors still see the old site. Check the old site and send a test email both ways.
- Set the TTL on the two rows to **300 seconds**. By launch, a switch or a rollback then spreads in minutes. Waiting on a nameserver change during a rollback could take a day or more, so it is done early.

### 3. Keep the old site running

- Leave the old WordPress hosting account **paid and running** for at least 30 days after launch.
- Take a full backup (files and database) the week before launch and keep it outside that host. The crawl copy in `.claude/scratch/old-site/` is a reference only, not a backup.
- Confirm the old host still answers on its own address, so it can be checked without DNS.
- Don't change plugins, themes or content on the old site after the backup.

### 4. New site ready

- Deployed to Cloudflare Pages and tested on its `pages.dev` address.
- HSTS off (`host-headers.md`), so a rollback can't leave visitors unable to open an address.

## Launch day

1. With Alan's yes, add the custom domain and the www redirect (`host-headers.md`). Only the two rows above change.
2. Run the launch checks (launch plan section 5). Watch for 15 to 60 minutes.

## When to roll back

Alan, or the person he names, decides. Reasons:

- The home page, phone links or the quote tool fail for real visitors and can't be fixed within the hour.
- Certificate errors on `summithomeloans.com` or `www` that don't clear.
- Lead forms lose submissions.

Small problems (a broken link, a missing redirect) are fixed on the new site.

## Back to the last good version (after a bad update)

Cloudflare → the Pages project → **Deployments** → **All deployments** → the three dots next to the last good production version → **Rollback to this deployment**. It changes at once. Preview versions can't be used for this. The very first launch has no earlier public version to return to; use the next section.

## Back to the old WordPress site

1. In Cloudflare DNS, set the two rows back to their **old values**, DNS only. Leave the nameservers at Cloudflare.
2. Turn off the www Bulk Redirect.
3. Check: `nslookup summithomeloans.com 8.8.8.8` shows the old value, and a private browser window loads the old site. Old-to-new redirects are permanent (301), so a browser that already followed one may keep doing so until its cache is cleared.
4. Tell the team where things stand.
5. Fix the new site on its `pages.dev` address (turn off that redirect too), then retry with the same steps.

## After a successful launch

- After two clean weeks, raise HSTS to the full value.
- Keep the old hosting account for 30 days, then take a final backup before Alan decides whether to cancel it.
