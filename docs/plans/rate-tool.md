# Rate tool: live quotes

> **2026-12-10: moving to BlueStep.** Alan decided to rebuild as much as possible in BlueStep (`docs/alan-decisions.md`). The steps below that mention Render are replaced by the BlueStep spec `C:\Users\Alan\Bluestep-work\.claude\specs\summit-on-bluestep\`. The lender answers (P8–P12), the parity check and the legal review still apply.

**Done when:** the staging site prices a real scenario from that day's approved Provident and AmWest sheets, shows only the best option for the borrower's criteria, matches the lender's own price (parity check recorded), and falls back to "call Summit" for anything it can't price. Alan then decides go-live (P7). The site does not launch without this.

**Decided:** compare every available sheet on total cost and show the best one (conventional: Provident vs AmWest; other programs: AmWest only). Keep only the newest sheet. A person approves each sheet at launch. Don't propose other pricing products. Sheets arrive three ways: attached in the inbox, a link in an inbox email, or a lender login.

## Built (local, off)

- Sheet pickup: Provident (download, adjustments by hand), AmWest (public PDF, reprice detection), the rate sheet mailbox reader (waits for the Microsoft app), the intake loop with each lender isolated. `rate-service/src/intake/`.
- Sheet readers for both lenders into drafts, the sheet screen at `/admin/sheets`, the public quote process separate from the pricing admin (`src/public-server.mjs`, `src/live-quote.mjs`).
- Tests: `cd rate-service && npm test`.

## Steps

1. [ ] **Alan:** answers P8–P11 from each lender (compensation limit, MI rate card, AmWest lender fee, permission to show consumer quotes). See `../waiting-on-alan.md`.
2. [ ] Read a current sheet from each lender into drafts and review them on the sheet screen (P2).
3. [ ] Parity check: the same scenarios priced by each lender; rate, points, MI, fees, cash to close and APR match (P3). Record the reference.
4. [ ] Legal: Reg Z 1026.24 review of the quote display and the refusal message in `src/pricing.mjs` (P4).
5. [ ] **Alan:** approve hosting the quote service and the lead endpoint on one Render web service (price shown first), which also changes hard rule 8 in `AGENTS.md` (S15).
6. [ ] Deploy to Render with staff sign-in, audit log and scheduled pickup (P5). Alan enters the Microsoft client secret and any lender logins in Render himself.
7. [ ] **Alan:** name the person who approves each day's sheets, and a backup (P12).
8. [ ] Connect the website quote form in staging, with the call-Summit fallback (P6).
9. [ ] Union Home and Kind pickups through their logins, after checking each lender's terms on automated access.
10. [ ] CMG: find out how its sheets arrive, then add its pickup and reader.
11. [ ] **Alan:** pricing go-live (P7).

## Waiting on

Microsoft app (mailbox), P8–P12 answers, Render approval, lender logins.
