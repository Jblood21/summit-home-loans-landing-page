# Summit Home Loans website — launch plan

Starting point: private preview v43 (Dec 7, 2026). Nothing here is approval to publish. Each step marked **Alan decides** needs an explicit yes before anyone acts on it. The admin site (`npm run admin`) tracks every item below in its Launch checklist.

Sources: `docs/handoff/technical/build-and-launch.md` (activation matrix), `decision-records/whole-site-launch-map.md`, `launch-checks.md`, `summit-rate-disclosure-review-2026-12-07.md`.

## 1. Decisions only Alan can make

These block everything after them. Recommended option first.

| # | Decision | Recommendation | Why it matters |
|---|---|---|---|
| D1 | Where the new site is hosted | A static host with HTTPS, custom headers and redirect rules (e.g. Cloudflare Pages or Netlify). The site needs no server. | Headers (CSP, HSTS) and one-hop 301s must be set at the host. |
| D2 | Launch with sample quotes, phone-only quotes, or live pricing | **Phone-only at launch**: keep the comparison as a clearly labeled sample *or* hide numbers and route to a call, then add live pricing as phase 2. | Live pricing needs current lender sheets, parity checks and Reg Z review first (section 4). |
| D3 | Where "Apply Here" goes | A verified Summit-owned ARIVE application link (not an originator-specific or CFG link). Until then: phone. | Applications collect sensitive data. |
| D4 | Booking | The Summit HighLevel 20-minute team calendar, once tested end-to-end. Until then: phone. Keep Calendly running until the replacement passes. | Old Calendly includes the CFG Farmington office. |
| D5 | Google reviews | Link to the verified Summit Kaysville listing at launch; add a feed only with an authorized integration that shows real, attributed reviews. | No invented counts. "618" must be re-verified. |
| D6 | Newsletter | Leave out at launch unless a Summit-owned list and opt-in flow are ready. | Collecting emails needs a working, permissioned list. |
| D7 | Analytics | GA4 + Search Console owned by Summit, clicks on call/booking as intent only, no form values or personal data. | Privacy policy must match what's collected. |
| D8 | Commercial loans route | Keep `/mortgage-loans/commercial-loans/` until the BluRidge destination is approved. | `/invest/` is not commercial financing. |
| D9 | Launch date and who approves go-live | One named approver for the final "go". | |

## 2. Content and compliance (before launch)

- [ ] Verify company licenses and NMLS wording for each state shown (UT, ID, FL, TX, CA), including the Texas SML notice and California license ID. Business registration is not a mortgage license.
- [ ] Review privacy policy and terms against the real data flows chosen in D3–D7.
- [ ] Confirm rights/credits for every photo, video and font in `dist/` (`docs/handoff/asset-manifest.csv`).
- [ ] Re-verify team roster: who is licensed, who can take bookings (James Blood: contact only), current photos and bios.
- [x] Google review count: removed. Alan decided on Dec 8, 2026 that the count is not shown anywhere on the site.
- [ ] Remove or hide the design-history routes (`/homepage-options/`, `/city-creek-examples/`, `/rocket-examples/`, `/booking-preview/` if booking is live) from the production build.
- [ ] Rate tool copy: the heading says "Customize your live rate quote" while showing sample numbers. Match it to D2 (e.g. "Compare sample loan options" until pricing is live).
- [ ] Read every page once on a phone. Fix copy issues with the copy editor agent.

## 3. Technical cutover prep

- [ ] Crawl the current summithomeloans.com and export Search Console pages/links. Save a copy of the old site. Crawl done 2026-12-09 (`node tools/launch/crawl-old-site.mjs`); Search Console export still needs access (decision list: Hosting #4).
- [ ] Build the redirect map one-to-one from `whole-site-launch-map.md`. No chains, no "send everything to home". Keep team bios, `/team_member/<name>/`, and program pages that still have no replacement. Prepared 2026-12-09: `docs/launch/old-site-crawl.csv`, `docs/launch/redirects.csv` (the 45 unclear ones were settled 2026-12-09).
- [ ] Make privacy, terms and logo assets live on the new host before anything links to them.
- [ ] Production build: remove `noindex` only from approved public URLs, add self-canonicals, generate the production sitemap, write robots.txt (`node tools/build-production.mjs`; Node only, it replaced `scripts/build-production-sitemap.py`). Prepared 2026-12-09: see `docs/launch/README.md`.
- [ ] Host headers: CSP (narrow, keep video embeds working), HSTS after HTTPS is confirmed on all hostnames, `nosniff`, referrer policy, `frame-ancestors`. Prepared: `docs/launch/host-headers.md`.
- [ ] Full test pass on the staging URL: `npm test`, 320/390px and desktop, keyboard only, every call/booking/apply link, PDF downloads, Home Plan save/resume/delete.
- [ ] Rollback plan: old site kept deployable; DNS TTL lowered 48 hours before. Prepared: `docs/launch/rollback.md`.

## 4. Rate tool path to live pricing (phase 2)

Today: sample numbers on the site; a separate loopback-only pricing service with an admin (draft → publish → pause). To go live:

1. **Alan decides** the pricing source: one authorized lender's sheet entered daily in the pricing admin (pilot: FHA 3.5%, Conventional 3% first-time, Conventional 5%; 30-year fixed; single-family; Davis and Weber counties), or a pricing engine feed.
2. Enter a real sheet as a **draft**. Use the admin site's *Pricing preview* to run scenarios against it.
3. Parity check: same scenarios priced by the lender. Rate, points, MI, fees, cash to close and APR must match. Record the reference.
4. Compliance review of the consumer display (Reg Z §1026.24): terms actually available, APR as prominent as rate, triggered terms, dated pricing, no stale sheet.
5. Production hosting for the pricing service with real staff sign-in (not a shared password), audit log, backups. It must never run behind a public proxy as-is.
6. Connect the website quote form to the service in staging; unmatched scenarios fall back to "call Summit", never to a guessed price.
7. **Alan decides** go-live for pricing.

Built 2026-12-09, local only and off: sheet readers for Provident and AmWest, the sheet screen at `/admin/sheets`, and a public quote process separate from the pricing admin. The remaining steps are P8 to P12 in `admin/launch-checklist.json`.

## 5. Launch day

1. Final `npm test` and spot check on staging.
2. Deploy production build. Apply redirects and headers.
3. Switch DNS. Check HTTPS on all hostnames.
4. Click every phone, booking, apply and review link from a phone.
5. Submit the sitemap in Search Console.
6. Announce to the team; tell them where to report problems.

## 6. First two weeks

- Daily: Search Console coverage and 404s; fix with one-hop redirects.
- Watch call and booking volume against the previous month.
- Collect team feedback; route fixes through the improvement agents.
- After two weeks: raise HSTS max-age, review analytics against the privacy policy.

## Confirmed by Alan (2026-12-07)

- Summit Home Loans offers Utah Housing loans.
- City pages use county property tax rates only; city-level rates are not needed.
- Agents and borrowers currently sign in to ARIVE with their own logins.
- Rights to the site's images are valid. Current photos are placeholders (AI-generated office images stand in until real photos are shot); no photo credits are shown.
- The Stewart Utah title rate manual (eff. 2023-04-10) is current, and the seller customarily pays the owner's title policy in Utah.
