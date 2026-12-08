# Live pricing: Alan's requirements (2026-12-08)

Source: Alan, in chat, 2026-12-08. These are decisions, not proposals. Anything that touches advertising, compensation or eligibility wording goes to `summit-legal-checker` before it ships.

## Intake
- Rate sheets arrive in a dedicated Outlook inbox (folder to be named by Alan).
- Pickup runs Monday to Friday at **8:00 AM, 9:30 AM, 1:00 PM and 3:00 PM** (Mountain Time).
- Lenders send different formats: **PDF and Excel both must be read.** Some lenders send PDF only.
- Sheets from different lenders arrive at different times; the latest valid sheet per lender is the one in use.
- ARIVE's pricing tool won't be used; Summit builds its own.
- **Delivery address:** the Microsoft 365 group **Summit Rate Sheets** (`summitratesheets@summithomeloans.com`). Lenders are being asked to send there (Alan, 2026-12-08). An Outlook rule on Alan's mailbox tags subjects like "Rate Sheet", "Daily Rates", "pricing for" with the category **Rate Sheets**.
- **Storage (Alan, 2026-12-08): cloud, not this computer.** Raw sheets are kept in the group's SharePoint files, folder `Lender rate sheets` (https://summithomeloans.sharepoint.com/sites/summitratesheets/Shared%20Documents/Lender%20rate%20sheets), one subfolder per lender, then per day. Access follows group membership. `rate-service/var/sheets/` is only a local working copy.
- **Storing sheets is allowed (Alan, 2026-12-08):** Summit may download and store rate sheets from any lender. Sending sheets to an AI extraction service is a separate question, still open.
- Some lenders send a link instead of an attachment. AmWest's "View Today's Rates" link redirects to a public PDF on `pipeline.amwestwholesale.com` (checked 2026-12-08, no login). Union Home's email says to log in, so it can't be picked up as-is.
- **Provident Funding** publishes rates daily on a public page, https://pfloans.provident.com/v2/Rates/Information (Alan, 2026-12-08; checked the same day, no login). It has filters for state (Utah available), program (Conf 10/15/20/25/30, **Conf 30 HomeReady**, **Conf 30 Home Possible**, Jumbo 30, Super-conforming 15/30) and posting time (history back to March 2026, usually ~7:20 AM plus intraday reprices), and exports as on-page table, PDF, "CSV Dynamic" or "CSV Fixed". The on-page table shows base price by rate for 21- and 30-day locks and lender fees (administration $1,225 on 12/08/26), but not the adjustment grids; those are expected in the PDF. The page is an interactive app, so pickup needs a scripted browser rather than a plain download. Clicking the CSV export didn't produce a visible download in the test.

## Reading each lender's sheet ("learn once, then run free") (Alan, 2026-12-08)
- Every lender's sheet is different. The first time a lender's sheet arrives, AI reads it and writes a **reading recipe** for that lender: which page and position each program's rate table is in, the lock columns, how prices are written (AmWest: points, credits in parentheses), and where the adjustment grids are.
- After that, plain code runs the recipe at every pickup. **No AI tokens are used** while the recipe keeps working.
- AI is called again only when a recipe fails its checks (the lender changed its layout) or a new lender appears. The repaired recipe is checked the same way.
- Checks before a recipe is trusted: every number it reads must appear in the sheet's own text; rate ladders must have the right shape; a person approves each lender's first recipe and any repaired one.
- Recipes are stored with the tool's code (versioned and tested). Sheets are stored in SharePoint (below).
- First look at AmWest (12/08/26, "Consumer Paid" sheet, 12 pages + cover): the PDF has real text, so it can be read without image scanning. Program names print apart from their tables, so the recipe has to use positions on the page, not just text order.

## Best execution across lenders
- For the borrower's selected option, compare every lender with a current valid sheet and quote the best pricing.
- **Conventional:** automatically evaluate standard conventional, **Fannie Mae HomeReady** and **Freddie Mac Home Possible** (and the first-time buyer LLPA waivers) and quote the best available for the selected option.

## Borrower inputs and adjustments
- Program: FHA, VA, conventional, USDA (and the others the tool offers).
- **FICO and LTV** adjustments (LLPAs) from each lender's sheet plus agency grids.
- **First-time buyer LLPA waiver and HomeReady / Home Possible income tests:** use the property's census tract area median income when an address is given; **if only a ZIP code is given, use the county median income limit.**
- **USDA:** county income limits the same way.

## Headline quote rules
- Rate assumptions follow `/rate-assumptions/`, **with the credit score changed to 760**.
- Pricing includes **2% lender-paid compensation**. **Rate sheets are borrower-paid unless the sheet specifically says otherwise (Alan, 2026-12-08), so the 2% is always added to the sheet price** (engine constant `LENDER_PAID_COMP_PCT`). A sheet marked lender-paid would need its own handling before use.
- **Headline rate:** the rate whose discount cost is closest to **1%** of the loan amount.
- Also offer: a **lower-cost option** (no discount points) and a **lower-rate option** (about 2% discount cost).
- **Every quoted rate shows its APR.** The `/rate-assumptions/` page explains the costs behind it (points, fees, credit score, compensation). No extra on-screen cost disclosures beyond what a cited rule requires (Alan, 2026-12-08).

## Open items
- Which lenders first; sample sheets (PDF and Excel) from each, 3 days' worth; each lender's adjustment pages.
- The Outlook folder, and Microsoft 365 admin approval for read access to that folder only.
- Fee assumptions for the APR; lock period quoted.
- Legal check: confirm the rate + APR display and the assumptions page meet Reg Z 1026.24. Only requirements tied to a cited rule; no best-practice add-ons.

### Provident adjustments (static reference, pulled 2026-12-08)

- One adjustments PDF per program, 9 programs (jumbo J2030 skipped: not offered). Alan: these do not change, so they are pulled once, not on the daily check. The daily check is the rate sheets only.
- Fetched with the same public download route as the rate sheet (`api/download/file`, "Printing component" `AdjustmentsPrint`, ViewModel `{LProgram:<code>}`); no login needed.
- Stored in SharePoint `Lender rate sheets/Provident/Adjustments/` as `Provident_Adjustments_<Program>_<code>_2026-12-08.pdf`; local copy in `rate-service/var/sheets/provident/adjustments/2026-12-08/`.
- Conf 30 (A1010) contents: lock adds to base (21 day +.125, 30 day +.25, 45 day +.375, 60 day purchase-only +.625); loan size adjustment (≤$225k, Conf 30/HP/HR/25 only); FICO × LTV grids for purchase, rate-term and cash-out; secondary financing; second home / investment by LTV; units >1; partial or no impounds +.25; lender fee $1,225.
- So the rate sheet CSV "Base Pricing" column is the base price before the lock add; a 30-day quote adds .25.
- The PDFs say "subject to change at any time". Re-pull and compare now and then; a changed file means the grid needs re-reading.

### Rate sheet files

- Daily pickup saves both CSV (for the tool) and PDF (for people) per licensed state: `Provident_<ST>_<YYYY-MM-DD>_<HHMM>.csv/.pdf`. Prices differ by state (TX/FL 1/8 better than UT on Conf 30 on 2026-12-08).
- A CSV request for a post that does not exist returns 404, which is how the pickup detects a new post.
- Only the newest rate sheet is kept (Alan, 2026-12-08): each new post removes older sheet files; a manual adjustments pull removes the older adjustments set. Deleted SharePoint files sit in the recycle bin for up to 93 days.

### Cloud schedule (Render, approved by Alan 2026-12-08; not created yet)

- Render cron job runs `node rate-service/src/intake/run-provident-cloud.mjs` every 30 min 14:00–22:30 UTC Mon–Fri; the script acts only at 08:00, 09:30, 13:00, 15:00 Mountain Time (handles daylight saving). `FORCE=1` runs it on demand.
- Store is SharePoint (`Lender rate sheets/Provident/`), including `pickup-state.json` (last post saved). Only the newest sheet is kept; `Adjustments/` is never touched by the schedule.
- Settings (Render environment, never in files): `MS_TENANT_ID`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `SP_DRIVE_ID`; `START_POST` only for the first run.
- Needs: a Microsoft Entra app with access to the Summit Rate Sheets site, and the code pushed to GitHub (Render builds from `Jblood21/summit-website` main).
