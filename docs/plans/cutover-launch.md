# Cutover and launch

**Done when:** summithomeloans.com serves the production build from the chosen host, every old address redirects in one hop or returns the 404 page as planned, security headers are on, HTTPS works on every hostname, and Search Console is verified with the sitemap submitted. Alan gives the final go (D9).

**Decided:** Cloudflare Pages is the recommended host. The 45 unclear old addresses were settled 2026-12-09 (`docs/launch/redirect-decisions.md`). City pages and team profiles in Google follow S1 and S2 in `docs/alan-decisions.md`.

## Built

Crawl, redirect map, Node production build, headers and rollback notes on branch `launch/cutover-prep` (`docs/launch/README.md`). Not merged yet.

## Steps

1. [ ] **Alan:** OK to merge `launch/cutover-prep` into main; then re-run `npm test` and the production build.
2. [ ] Build cleanup from fixes-applied "Left to do" item 2: strip comments from shipped scripts and CSS in the production build.
3. [ ] Before launch, finish the review gates: content stages 1–3 on the full-pass wording; design QC re-run and second review (`docs/design/reviews/2026-12-08-full-site/qc.md`); legal on the privacy policy's quote paragraph.
4. [ ] **Alan:** Cloudflare account owned by Summit with two admins (Hosting #1), and a private staging site (Hosting #3).
5. [ ] Full test pass on staging: `npm test`, phones and desktop, keyboard, every call, apply, booking and review link, PDFs, Home Plan (T6).
6. [ ] Open decisions before launch: homepage videos off the old channel (Team #12), NMLS sponsor shows Summit (Team #2), state license details (Licensing #1), team roster (Team #1).
7. [ ] Lower DNS TTL 48 hours before (T7); launch day steps L1–L5 in `docs/launch-plan.md`.
8. [ ] **Alan:** launch date and the go (D9).

## Depends on

Rate tool (the site doesn't launch without live rates), forms, analytics.
