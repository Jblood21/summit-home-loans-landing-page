# Live pricing: build design and phased plan

Status: design, 2026-12-08. **Phase 1 (engine only) is built** in `rate-service/` (see §8); it is not connected to the server, admin or website, and nothing is enabled or published. Written against `docs/rate-tool/live-pricing-requirements.md` (Alan's decisions, 2026-12-08), `docs/launch-plan.md` §4, `rate-service/` (`src/quote.mjs`, `src/server.mjs`, tests) and the website wizard (`dist/mortgage-rates/`, `dist/rate-assumptions/`).

**Marking.** `[verified]` = checked in this session (source named). `[unverified]` = from general knowledge, must be checked against the current primary source before it is coded or relied on. Program numbers (fees, premiums, limits, waivers) are **never hard-coded from this document**: each comes from a dated, sourced data table (§3.6).

Nothing in this design changes the standing rules: sample stays labeled sample, the website is not wired to the service, live mode is off, and no sheet is published without Alan's approval. Advertising, compensation and eligibility wording go to `summit-legal-checker` (§9) before anything ships.

---

## 0. Where we start, and the gaps

What the existing `rate-service` already gives us `[verified, read in this session]`:

- `quote.mjs`: strict snapshot validation, 30-year fixed purchase math, FHA UFMIP/annual MIP on HUD's average-balance method, conventional MI on original base, itemized fees with `aprCharge` flags, cents rounding, actuarial APR solver (`estimatedApr`), "unavailable with a reason" results instead of guesses.
- `server.mjs`: loopback-only (127.0.0.1/localhost host check), draft → publish (typed `PUBLISH`, mandatory `parityRef`, effective-now check, immutable version IDs, no older sheet over newer) → pause, a `history` log with SHA-256 digest, no borrower data stored, no-store/CSP headers, generic failure → "call Summit".
- Zero npm dependencies; Node 22+; `node --test`.

Gaps against Alan's requirements:

| Requirement | Today | Gap |
|---|---|---|
| Many lenders, latest valid sheet each | One snapshot, one lender | Multi-lender store keyed by lender |
| Outlook intake 4×/day | Manual admin entry | Graph intake, scheduler, raw storage |
| PDF + Excel | None ("No automatic lender-file processing") | Parsers + per-lender adapters |
| Rate ladder, adjustments, LPC | One exact row per product with fixed `pointsPct` | Price ladder × adjustments × 2% LPC → borrower cost per rate |
| HomeReady / Home Possible / FTHB waiver | `CONV3` requires first-time buyer flag only | Program variants, AMI tests, loan limits |
| FHA, VA, USDA | FHA35 only | VA funding fee, USDA guarantee fee, USDA income/property tests |
| Headline 760 / closest to 1% / no-discount / ~2% | None | Selection rules over the best-execution ladder |
| Lender credits (no-discount option may be a credit) | `pointsPct` 0–10, negative not supported | Decide cap-at-zero vs. support credits (§5) |
| Pilot scope | Davis + Weber, single-family, primary, 3 products | Wider counties/products need loan limits and data tables |

Also missing inputs on the website wizard for the new tests `[verified: wizard.mjs fields]`: **borrower income** (needed for every AMI test), **household size** (USDA), **VA use/exemption** (funding fee), **optional street address** (tract AMI). The wizard asks a FICO *band*; pricing uses the band's lower bound (conservative) unless Alan decides otherwise.

**The `/rate-assumptions/` page does not define a headline scenario** `[verified: page text]`. It lists program scope (30-year fixed purchase, one-unit single-family primary, Davis/Weber, FHA 3.5%, conventional 3%/5%) but no purchase price, loan amount, county or lock period. "Follow `/rate-assumptions/` with 760" therefore needs Alan to name the headline scenario (§10).

---

## 1. Intake: Outlook via Microsoft Graph

### 1.1 Mailbox and permission scoping

- **Use a dedicated shared mailbox** (e.g. a `ratesheets@` address; name to be chosen by Alan), not a folder inside a person's mailbox. Reason: Exchange can scope an app to **mailboxes, not folders** `[verified: Microsoft Learn, Application Access Policies and RBAC for Applications both scope by mailbox/group/management scope]`. If the sheets live in Alan's own mailbox, the app could technically read all of Alan's mail even though the code only opens one folder. A shared mailbox (no licence needed for a shared mailbox under 50 GB `[unverified]`) keeps the app's reach to rate sheets only. Lenders can be asked to send there, or a server-side transport/inbox rule forwards matching lender mail there.
- Within that mailbox, one folder (Alan to name it, e.g. `Rate sheets/Inbox`). The service reads that folder only.
- **Entra app registration**, single tenant, **application permission `Mail.Read`** (read-only; not `Mail.ReadWrite`, so the app can't move, flag, delete or send). `Mail.Read` application permission by default reads **all mailboxes in the organization** `[verified: Graph permissions reference]`, so the next step is mandatory, not optional.
- **Restrict the app to the one mailbox (Exchange admin step):**
  - **Recommended: RBAC for Applications in Exchange Online** (the current mechanism). An Exchange admin creates a management scope that matches only the shared mailbox, registers the app's service principal in Exchange, and assigns the `Application Mail.Read` role to that service principal with that scope (`New-ManagementScope`, `New-ServicePrincipal`, `New-ManagementRoleAssignment`). In this model the Mail.Read consent is granted through Exchange RBAC scoped to the mailbox, **not** as an organization-wide Entra admin consent, because the Entra grant would otherwise still allow every mailbox `[verified: Microsoft Learn "Role Based Access Control for Applications" — org-wide permissions in Entra, resource-scoped via RBAC for Applications; exact cmdlet parameters unverified]`.
  - **Legacy alternative: Application Access Policy.** Put the shared mailbox in a mail-enabled security group and run `New-ApplicationAccessPolicy -AccessRight RestrictAccess -AppId <app id> -PolicyScopeGroupId <group>`. Microsoft now labels this legacy, replaced by RBAC for Applications, and says new setups shouldn't use it `[verified: Microsoft Learn, New-ApplicationAccessPolicy]`. Mention only because older guides (and the request) refer to it.
  - **Prove it:** `Test-ServicePrincipalAuthorization` (RBAC) or `Test-ApplicationAccessPolicy` (legacy) against the shared mailbox (expect allow) **and** against Alan's own mailbox (expect deny). Record both results in the audit log before the first run. `[cmdlet names unverified]`
- **Credential:** certificate (private key in the Windows certificate store, non-exportable) rather than a client secret. If a secret is unavoidable, it lives in the OS secret store and is read into the process environment at start. **Never in a file in this repo, never in logs.** Token lifetime handled in memory only.

### 1.2 Schedule

- Runs Monday–Friday at **08:00, 09:30, 13:00, 15:00 America/Denver**. Computed with `Intl.DateTimeFormat(..., { timeZone: 'America/Denver' })` so DST is handled without a dependency; a run missed because the machine slept runs once on wake if within 60 minutes, otherwise is skipped and logged.
- Host options: (a) in-process scheduler in a new `rate-service/src/intake/` worker, or (b) Windows Task Scheduler invoking `node rate-service/src/intake/run.mjs` once per slot. (b) is simpler and survives restarts; recommended for the pilot. Production host is still open (launch plan §4 step 5).
- An **admin "Check now" button** runs the same job on demand (audit-logged).
- Federal holidays: runs anyway; a lender that sends nothing just keeps its previous status (which will be expired, §7.3).

### 1.3 Fetch, dedupe, verify sender

1. Graph `GET /users/{mailbox}/mailFolders/{folderId}/messages/delta` with `$select=id,internetMessageId,from,sender,subject,receivedDateTime,hasAttachments,internetMessageHeaders` (store the `deltaLink` between runs; fall back to `receivedDateTime ge <last run − 1 day>` if the delta token expires). `[Graph endpoint shapes from general knowledge; confirm in docs at build time]`
2. For each message with attachments: `GET .../messages/{id}/attachments` (file attachments; `/$value` for large ones). Only `.xlsx`, `.xlsm` (macros never executed; we read XML only), `.xls` (see §2.1), `.pdf`. Everything else is ignored and logged. Size cap 25 MB per file.
3. **Sender allow-list per lender**: exact addresses and domains recorded in the lender profile. Additionally require `Authentication-Results` header to show `dmarc=pass` (or `spf=pass` + `dkim=pass` aligned) for the sender domain. Fail → quarantined in the admin, never parsed into a draft.
4. **Dedupe key**: SHA-256 of attachment bytes. Secondary key: `internetMessageId` + attachment name. A re-sent identical file is recorded as a duplicate and skipped. The app never marks mail read (it has no write permission), so dedupe is entirely local.
5. **Lender identification**: sender allow-list → lender; filename/subject patterns confirm. Unmatched sender → quarantine.
6. **Reprice / "pricing change" notices with no parsable sheet** (body text only, e.g. "worse 0.125 effective 1:15 PM"): match per-lender subject patterns; the lender's current sheet is **suspended** until the next valid sheet arrives. We don't try to apply text reprices automatically.

### 1.4 Storage of raw sheets

- `rate-service/var/sheets/<lender>/<YYYY-MM-DD>/<sha256>.<ext>` plus `<sha256>.json` metadata: lender, internetMessageId, sender, subject, receivedDateTime, attachment name, size, sha256, sender-auth result, pickup run ID. `var/` is git-ignored; directories `0700`, files `0600` (as `server.mjs` does for the store).
- Raw files are immutable; parse results are stored separately and point to the raw hash, so a published table can always be traced back to the exact email and file.
- No borrower data in this area, ever.
- Retention: keep at least as long as the advertising/record-retention requirement legal names (§9, Q9); default proposal 3 years, then delete by a logged job.
- Backups: part of the production-hosting step (launch plan §4.5).

---

## 2. Parsing

Output of every parser is the same normalized table (§2.4), which then must pass validation (§2.5) before it can even become a draft.

### 2.1 Excel

- **`.xlsx/.xlsm` without a new dependency** is practical: the file is a ZIP of XML. Node has `zlib.inflateRawSync`; a ~250-line reader can walk the ZIP central directory, read `xl/workbook.xml`, `xl/_rels/workbook.xml.rels`, `xl/sharedStrings.xml`, `xl/styles.xml` (only to tell dates from numbers) and `xl/worksheets/sheetN.xml`, and return a grid of `{ row, col, value, formattedType }`. We read **cached cell values only** (no formula evaluation, no macros). Lenders' sheets almost always store computed values; a cell with a formula and no cached value is a validation failure, not a guess.
- **`.xls` (old binary BIFF)**: not practical in-house. Options: (a) ask that lender for `.xlsx` or PDF; (b) add **SheetJS** as a pinned, hash-checked vendored tarball (its npm registry copy is reported to be outdated, with current builds distributed from SheetJS's own CDN `[unverified]`). Recommend (a) first.
- **Per-lender Excel adapter** (config, not code where possible): sheet name pattern, anchor text for each program block (e.g. a cell matching `/30\s*(YR|Year)\s*Fixed/i` + `Conforming`), header row with lock periods, rate column, price columns, and the adjustment tables' anchors and axes. Adapter is a small JS module exporting `{ detect(grid), extract(grid) → normalized }` with fixture tests built from Alan's 3 days of samples.

### 2.2 PDF

- **No built-in PDF text extraction in Node.** Recommended dependency: **`pdfjs-dist`** (Mozilla pdf.js, pure JS, no native build). Its `getTextContent()` returns text items with x/y transform coordinates, which is what layout adapters need. Pin the exact version, vendor it with an integrity hash, and run it with no network and with scripting disabled. Writing our own PDF text decoder (fonts, CMaps, compressed streams) is not worth the risk.
- **Layout adapters per lender**: cluster text items into rows by y (tolerance ~2 pt) and assign to columns by x-ranges from the adapter config; anchor on header strings ("Rate", "15 Day", "30 Day"…) rather than fixed coordinates so small layout shifts still parse; each adapter declares the page(s) and the expected shape (row count range, rate step, columns). A layout that no longer matches → parse fails loudly (never a partial table).
- **Scanned/image PDFs** (no text layer): not parsed. Quarantine and tell the operator; option (c) below or manual entry.
- **Optional AI-assisted extraction (fallback only, Phase 9)**: when a deterministic adapter fails, the operator may click "Try assisted extraction". The PDF is sent to an LLM API with a strict JSON schema for the normalized table. Guardrails:
  - **Provenance check**: every number returned must appear in the PDF's text layer (exact string match after normalizing `-`/`(x)` negatives); any number not found → reject. For image-only PDFs this check is impossible, so assisted extraction is not allowed for them.
  - Same validation as §2.5, plus **cross-check against the lender's previous day**: ladder shape, step, and adjustment grids must be identical in structure; values can move.
  - **AI output is always draft-only** with a visible "assisted extraction" banner and must be human-approved row by row; it is never eligible for auto-publish (§7.1).
  - Rate sheets are lender-confidential under broker agreements; sending them to a third-party AI service is a contract question (§9, contract questions). Off until cleared.

### 2.3 Price conventions

Lenders publish price three ways: **100-based** (`101.250` = 1.25 rebate), **discount/rebate** (`-1.250` = 1.25 credit or the reverse) and **points** (`0.750` = 0.75 cost). Each adapter declares its convention; the normalizer converts everything to **`price` in "points to the borrower before compensation"**: positive = borrower cost, negative = lender credit, in % of base loan amount. The convention is also tested by a sanity rule (price must decrease as rate increases, §2.5).

### 2.4 Normalized schema

```jsonc
// One parsed sheet = one lender, one effective time. Stored as JSON; validated by validateLenderSheet().
{
  "schema": "summit.pricing.sheet/1",
  "lenderId": "lender-a",                 // from lender profile, never from the file
  "rawSha256": "…",                        // link to raw file (§1.4)
  "parser": { "kind": "xlsx|pdf|assisted|manual", "adapter": "lender-a-xlsx", "version": "3" },
  "effectiveAt": "2026-12-08T15:05:00Z",   // from the sheet; UTC
  "expiresAt":   "2026-12-09T00:00:00Z",   // sheet's stated expiry, else policy (§7.3)
  "priceConvention": "points",             // after normalization
  "products": [
    {
      "productId": "CONV30-FIXED",          // Summit product code
      "lenderProgramName": "Conforming 30 Yr Fixed", // as printed
      "variant": "standard|homeready|homepossible|fha|va|usda",
      "termMonths": 360, "amortization": "fixed",
      "loanAmount": { "min": 0, "max": 832750 }, // or a loan-limit reference
      "ladder": [                            // one row per rate × lock
        { "ratePct": 6.125, "lockDays": 30, "price": 0.375 }
      ]
    }
  ],
  "adjustments": [                          // lender LLPAs / price adjusters, additive in points
    {
      "id": "conv-fico-ltv",
      "appliesTo": { "productId": ["CONV30-FIXED"], "variant": ["standard","homeready","homepossible"] },
      "kind": "grid",                       // grid | flat | rule
      "axes": [ { "key": "fico", "bands": [[780,850],[760,779],…] },
                { "key": "ltv",  "bands": [[0,30],[30.01,60],…,[95.01,97]] } ],
      "values": [[0, 0, …]],                // points; null = ineligible (not zero)
      "waivedWhen": ["ftb-ami-waiver","homeready","homepossible"], // as printed in footnotes
      "source": { "page": 3, "table": "Credit Score/LTV" }
    }
  ],
  "lenderLimits": { "maxLpcPct": 2.75, "maxLpcDollars": null, "maxRebatePct": 3.0 }, // from lender profile/sheet
  "notes": ["Pricing excludes … as printed"]
}
```

Rules: `null` in a grid means *ineligible*, never 0. Every adjustment carries `source` (page/table) so the admin can show where a number came from. Lender fee schedule (underwriting, admin, flood, tax service) is part of the **lender profile**, not the sheet, and feeds `fees` in `calculate()`.

### 2.5 Validation that blocks publishing

A sheet that fails any check cannot become a draft (hard) or can become a draft only with a visible warning that blocks publish until resolved (soft):

Hard:
- Schema/type checks (as strict as `validateSnapshot`: finite numbers, explicit UTC times, bounded strings, no control characters).
- `effectiveAt` present and ≤ now + 1 h; `expiresAt` > `effectiveAt` and ≤ 24 h later (the existing server rule).
- Ladder: rates unique per lock, rate step a multiple of 0.125 (or the lender's declared step), at least 6 rows per product/lock, **price strictly decreasing as rate rises** (monotonic; one inversion = fail), prices within −6…+6 points.
- Lock columns: longer lock never cheaper than shorter at the same rate.
- Adjustment grids: declared axes cover 300–850 FICO and 0–the product's max LTV with no gaps or overlaps; values within −5…+5 points.
- Raw-file hash and sender authentication recorded.

Soft (publish blocked until an operator acknowledges each):
- Par-rate move vs the lender's previous valid sheet > 0.375% in one sheet, or any adjustment cell changed > 0.5 points.
- Adjustment table structure changed (rows/columns/labels) vs previous sheet — usually means the adapter needs updating.
- Par rate outside a market band set in config (e.g. ±1.0% from the median of other lenders' par rates the same day).
- Product present yesterday missing today.

---

## 3. Adjustment model

### 3.1 Price build-up (per lender, product variant, rate, lock)

```
borrowerPoints(rate) = sheetPrice(rate, lock)
                     + Σ lender adjustments (FICO×LTV, loan amount, property, occupancy, units, state, …)
                     + lenderPaidCompPct            (2.000, §5; capped by lenderLimits)
                     − waived adjustments           (only when the waiver rule passes)
discountCostPct      = max(borrowerPoints, —)        // §5 decides how credits are shown
```

Notes:
- **Conventional agency LLPAs are normally already inside the lender's adjustment pages** (lenders pass Fannie/Freddie LLPAs through). To avoid double-counting, the default is: use the lender's grids; use the **agency grid only (a) as a cross-check** (a lender grid cheaper than the agency grid is flagged) and **(b) to decide which cells the waivers remove**, when the lender's sheet says "agency LLPAs waived for …" without listing them. Per-lender adapter declares which model applies. `[industry practice, unverified per lender]`
- 2% LPC is added as cost to the borrower price (the lender pays Summit out of the rate), so the ladder the borrower sees is 2 points "worse" than the sheet's wholesale price. If a lender caps compensation (dollar cap or lower %), that lender is **excluded** from scenarios where 2% can't be paid, rather than quoting a different comp (keeps comp uniform; legal Q3).

### 3.2 Conventional variants evaluated automatically

For every conventional request, evaluate in parallel per lender:
1. **Standard** conventional.
2. **Standard + first-time homebuyer LLPA waiver**: waiver applies when at least one borrower is a first-time homebuyer and qualifying income ≤ 100% of AMI (≤ 120% in high-cost areas) `[unverified: FHFA/Fannie/Freddie announcements 2022–2023; re-verify current LLPA matrix and the exact income definition]`.
3. **Fannie Mae HomeReady**: income ≤ 80% AMI; reduced MI coverage at high LTV; some LLPAs waived/capped `[unverified; re-verify Fannie Selling Guide B5-6 and current LLPA matrix]`.
4. **Freddie Mac Home Possible**: income ≤ 80% AMI; similar MI/LLPA treatment `[unverified; re-verify Freddie Guide 4501]`.

A variant is evaluated only if the lender offers it (product present on its sheet) and the eligibility rule returns **eligible**; `unknown` (e.g. ambiguous ZIP, no income entered) means the variant is **not** used and the result says why.

### 3.3 Area median income (AMI) and the ZIP-only rule

- **Address given** → geocode to census tract → tract AMI / income limit.
  - Geocoder: U.S. Census Bureau Geocoder API (free, returns state/county/tract FIPS) `[unverified current endpoint/terms]`. Send **only the street address**, no other data; nothing stored. Whether sending the address to a government geocoder is acceptable is part of legal Q8. Offline alternative: TIGER/Line tract shapefiles + point-in-polygon, which also needs a geocoder for the address, so it doesn't remove the call.
  - Income limit by tract: **Fannie Mae's AMI lookup** (HomeReady income-limit tool) and **Freddie Mac's Home Possible income & property eligibility tool** are the agencies' own answers `[unverified whether bulk files are downloadable vs. per-address lookup only]`. Underlying data: **FFIEC census-tract median family income** (annual "FFIEC Census Flat File"/MSA-MD MFI estimates) `[unverified exact file names]`. Prefer the agency's own published limits file when downloadable; otherwise compute from FFIEC data using the agency's published method and run a parity check against the agency tool for 25 Utah tracts.
- **ZIP only** → county → **county median income limit** (Alan's rule).
  - ZIP→county uses the existing `zip-counties.mjs` mapping. **If the ZIP crosses county lines, we never pick one** (standing rule). Proposed handling (Alan decides; fair-lending check in legal Q7): evaluate every candidate county; if eligibility is the same in all, use it; otherwise treat as *unknown* → the waiver/HomeReady/Home Possible/USDA variant is not applied.
  - County-level figure: the agency/FFIEC county or MSA median, refreshed with the same data as the tract table.
- No extra on-screen eligibility disclosure is designed (Alan, 2026-12-08). When a variant isn't applied because eligibility is *unknown*, the quote simply prices without it.

### 3.4 Loan limits

- **Conforming / high-balance**: FHFA annual county conforming loan limits (published each late November for the next year) `[unverified date of the 2027 release]`.
- **FHA**: HUD FHA mortgage limits by county (annual Mortgagee Letter + HUD's FHA mortgage limits lookup) `[unverified]`.
- **VA**: no county limit with full entitlement since 2020 (Blue Water Navy Act); remaining-entitlement cases are out of scope for the online quote → "call Summit" `[unverified; re-verify VA Circular]`.
- **USDA**: no loan limit per se; county **income** limits and property eligibility apply (§3.5).

### 3.5 Government programs

All rates/percentages below are placeholders to show the model; the build reads them from dated tables.

- **FHA MIP**: UFMIP % (currently 1.75% `[unverified]`), financeable (existing engine floors to whole dollars, `[verified: quote.mjs]`); annual MIP by term, base LTV and base loan amount band (currently 0.55% for most 30-year loans at 96.5% LTV under the standard limit `[unverified]`), duration 11 years vs life by LTV. Existing `mortgageInsurance()` average-balance method is reused.
- **VA funding fee**: % by first/subsequent use and down payment (bands <5%, 5–<10%, ≥10%), exempt for eligible disabled veterans and certain surviving spouses `[unverified current table]`. New inputs: first use (Y/N), exempt (Y/N/not sure → "not sure" prices non-exempt and says so). Financed fee added to note, no monthly MI.
- **USDA guarantee fee**: upfront % (financeable) + annual fee % on average scheduled balance (currently 1.00% / 0.35% `[unverified]`). Eligibility: **household** income ≤ USDA county limit by household size (new input), and property in an eligible rural area — **property eligibility is address-level** (USDA eligibility map); with ZIP only it's *unknown*. Alan's rule covers the USDA income test by county; for the property test, Alan decides (§10) between pricing USDA from the county income test alone, or not pricing USDA without an address (the option then falls back to "call Summit").
- **Conventional MI** is **not on lender sheets**. It comes from mortgage-insurer rate cards (FICO × LTV × coverage, with reduced coverage for HomeReady/Home Possible). Alan picks one MI company's published borrower-paid monthly rate card (or a "highest of approved insurers" conservative rule) — §10. Existing engine models it as fixed `original-base` premium until 78%/term `[verified: quote.mjs uses fixed months]`; months-to-cancel becomes computed from the amortization schedule.

### 3.6 Reference data tables and refresh

| Table | Source (primary) | Refresh | Check |
|---|---|---|---|
| Conforming limits | FHFA conforming loan limits file | Yearly, late Nov; effective Jan 1 | Row count = all U.S. counties; Davis/Weber spot check |
| FHA limits | HUD Mortgagee Letter / FHA limits lookup | Yearly (Dec), effective Jan 1 | Spot check 5 Utah counties vs HUD lookup |
| Tract & county AMI / income limits | Fannie AMI lookup, Freddie Home Possible tool; FFIEC tract MFI | Yearly (FFIEC/agency update, typically spring) `[unverified timing]` | 25 Utah tracts vs agency tool |
| USDA income limits | USDA Rural Development single-family guaranteed income limits | When USDA posts (usually yearly) `[unverified]` | Davis/Weber vs USDA eligibility site |
| FHA MIP / VA funding fee / USDA fees | HUD ML, VA circular/VA.gov table, USDA handbook/notice | On notice | Unit tests pinned to table version |
| Agency LLPA matrices | Fannie LLPA matrix, Freddie Exhibit 19 | On announcement | Waiver cells unit-tested |
| MI rate card | Chosen insurer | On insurer change | Fixture scenarios |

Each table is a JSON file with `source URL`, `published date`, `effective date`, `fetchedAt`, `sha256`. Refresh is **manual-trigger, human-reviewed** (download → diff vs previous → approve), not silent auto-update. An expired table (past next effective date without refresh) turns the dependent eligibility to *unknown* rather than using stale numbers.

---

## 4. Best execution

For one borrower scenario and one selected option (e.g. "conventional, 5% down"):

1. Candidates = every **lender with a current valid published sheet** × every **variant** whose eligibility is *eligible* (conventional: standard, FTB waiver, HomeReady, Home Possible) × every **rate** on that lender's ladder at the quoted lock.
2. Drop candidates that fail the lender's own limits (loan amount, LTV, FICO floor, LPC cap, `null` grid cell = ineligible).
3. For each candidate compute `discountCostPct` (§3.1) and run the existing `calculate()` to get fees, MI, cash to close and **APR**.
4. **Best-execution ladder**: for each distinct rate, keep the single candidate with the **lowest borrower cost in dollars at closing attributable to the loan** (discount points + lender fees); tie → lower APR (captures MI differences, e.g. HomeReady's lower MI) → lower monthly payment → lender with the longer clean-parity record → lender ID (deterministic).
   - Alternative Alan may prefer: at each rate pick lowest APR first. It favors lower-MI variants more. Decision in §10.
5. Headline/no-discount/~2% options are selected from this single ladder (§5).

Fair-lending property: identical inputs always produce identical output; no input other than the listed loan/property/income facts affects price; the chosen lender is shown internally (admin/audit) but not as a consumer ranking. Consumers aren't shown lender names unless the lender agreements allow it (§9, contract questions).

---

## 5. Headline selection

Inputs: the borrower's scenario for personalized quotes; for **advertised/headline rates**, the `/rate-assumptions/` scenario with **FICO = 760** (scenario still to be defined, §10). LPC = 2.000% in every case.

From the best-execution ladder (sorted by rate):

- **Headline ("balanced")**: the rate whose `discountCostPct` is **closest to 1.000%**. Tie (two rates equally close): choose the one with **lower cost** (the higher rate), being the conservative advertised figure. Second tie-break: lower APR.
- **Lower-cost option ("no discount points")**: the **lowest rate with `discountCostPct ≤ 0`**.
  - If that rate carries a lender credit (cost < 0): decision needed (§10): (a) show $0 points and **do not** show the credit (existing engine does not support negative points `[verified: pointsPct ≥ 0 in validateSnapshot]`); or (b) extend the engine to model the credit as a reduction in closing costs (APR and cash-to-close change; more legal review). Default build: (a), with the credit kept internal.
- **Lower-rate option ("about 2% discount")**: the rate whose cost is **closest to 2.000% without exceeding 2.250%**; tie → lower cost. If nothing ≤ 2.25%, show only the other two options.
- **Distinctness**: if two options land on the same rate (thin ladders), show fewer options rather than duplicates. Order on screen: lower cost, headline, lower rate (matches the existing three-option layout and the "rate and APR equal prominence" rule).
- **Guard rails**: an option is dropped (not adjusted) if its total points and fees would exceed the qualified-mortgage cap or any lender/agency cap; whether lender-paid comp counts toward that cap is legal Q4 and may change which options survive.

---

## 6. APR and disclosure output

- Reuse `quote.mjs`: refactor to **export `calculate()` and `estimatedApr()`** and let the new pricing layer feed them `{ ratePct, pointsPct, mi, fees }` per candidate. No second APR implementation. Existing tests stay green; new cents-exact tests for each new program.
- Fees from the lender profile + Summit's approved title/closing fee table (existing fee rows, `aprCharge` flags set by Summit, not inferred).
- Output per option keeps the existing shape (rate, APR, points $, PI, MI, tax/ins/HOA, itemized fees, cash to close) and adds internal fields `effectiveAt` (MT), `lockDays`, `program` (incl. variant) and `eligibilityBasis` (`tract|county|not-applied`) for the admin and audit log.
- **Display rule (Alan, 2026-12-08): every quoted rate shows its APR**, with equal prominence (existing rule). The costs behind the rate (points, fees, 760 credit score, 2% lender-paid compensation) are explained on `/rate-assumptions/`, which gets updated copy when live pricing ships. **No extra on-screen cost or eligibility disclosures are designed**; anything more is added only if legal ties it to a cited rule (§9, Q1).
- Website screen and PDF continue to share rows (`quote-report.mjs`); the "sample" label is replaced by live labelling only after legal sign-off and Alan's go-live.

---

## 7. Draft → publish, audit, staleness, parity

### 7.1 Workflow

1. Intake stores raw → parser → normalized sheet → validation.
2. Passes hard checks → **draft for that lender** in the admin. Admin shows: source email (sender/subject/time), file hash, parser/adapter version, ladder and grids rendered, **diff vs the lender's last published sheet**, soft warnings, and 3 standard scenarios priced draft vs current.
3. **Publish per lender** (typed approval, as today). Publishing one lender doesn't touch the others. Existing rules carry over: effective-now only, immutable version IDs, never older over newer, parity reference required for the lender's **first** sheet and after any adapter change.
4. **Auto-publish is off.** Later, Alan may allow auto-publish per lender only when: deterministic parser (never assisted/manual), adapter version unchanged, zero soft warnings, and that lender has ≥ 10 consecutive clean human-approved days. Decision §10.
5. Pause stays global (and per lender).

### 7.2 Audit log

Append-only JSONL (`var/audit.jsonl`), each line `{at, actor, event, lenderId, sheetId, rawSha256, details, prevHash, hash}` with a SHA-256 hash chain so edits are detectable. Events: pickup run start/end, email seen/skipped/quarantined, parse ok/fail, draft created, publish, pause, data-table refresh, config change, sign-in. No borrower data; quotes are not logged (same as today). Staff identity requires the production sign-in (launch plan §4.5); the shared Basic password is not enough for go-live.

### 7.3 Staleness rules

- A lender sheet is **usable** only while `effectiveAt ≤ now < expiresAt` and not suspended. `expiresAt` = the sheet's stated expiry, else end of that business day at the lender's lock-desk close (per lender profile), else 17:00 MT, never more than 24 h.
- Reprice notice without a parsable sheet → lender suspended (§1.3).
- A lender with no usable sheet simply drops out of best execution.
- **No usable sheet for the selected option → no numbers.** The consumer sees the existing fallback ("call Summit"), never a previous day's price (`[verified]` existing behavior and README rule "No invented rate or fallback to an older sheet").
- Optional: only one lender usable → still quote (it's a valid price) but internal flag; whether "best" wording may then be used is legal Q6.
- Any reference table expired → dependent eligibility *unknown*, not stale.

### 7.4 Parity testing plan

- **Golden fixtures**: Alan's 3 days of sheets per lender become parser fixtures (raw file → expected normalized JSON, cents/1/1000-point exact). Stored outside git if the lender agreement restricts redistribution (likely); tests skip with a clear message when fixtures are absent.
- **Pricing parity**: for each lender, ~20 scenarios (FICO 620/680/720/760/800 × LTV 80/90/95/96.5/97 × program variants, plus loan-amount edges) priced in the **lender's own pricing portal** on the same sheet time. Must match rate, base price, each adjustment and final price to 0.001 points; record screenshots/reference in the parity log (no borrower data).
- **Eligibility parity**: 25 tracts vs Fannie/Freddie tools; Davis/Weber county limits vs FHFA/HUD lookups; USDA limits vs USDA site.
- **APR parity**: 5 scenarios vs a Loan Estimate from the lender (launch plan §4.3 requirement).
- **Regression**: every published sheet re-prices a fixed scenario set; large jumps vs yesterday are flagged in the admin.

---

## 8. Phases and rough effort

Engineer-days for the rate-tool engineer; excludes Alan's, admin's and legal's time. Rough, ±40%.

| Phase | Scope | Effort | Exit check |
|---|---|---|---|
| 0 | Decisions (§10), legal review round 1 (§9), sample sheets collected | 1–2 | Answers recorded in `docs/rate-tool/` |
| 1 — **built 2026-12-08** | Normalized schema, multi-lender store, `validateLenderSheet`, export `calculate/estimatedApr`, price build-up with 2% LPC, best-ex ladder, headline/no-discount/~2% selection, manual-entry adapter | 7–9 | Cents-exact tests; existing tests green |
| 2 | In-house `.xlsx` reader + first lender Excel adapter + admin draft/diff/validation UI | 5–7 | 3 days of samples parse exactly |
| 3 | `pdfjs-dist` layout engine + first PDF adapter | 4–6 (+1–2 per extra lender) | Same |
| 4 | Graph intake, scheduler, raw storage, dedupe, sender auth, quarantine, audit log | 4–5 | Dry run against the shared mailbox in staging; deny test on another mailbox |
| 5 | Reference tables (FHFA, HUD, AMI tract/county, USDA), geocoder, ZIP-ambiguity handling, refresh/diff tooling, new wizard inputs (income, household, VA, optional address) | 6–8 | Eligibility parity passes |
| 6 | VA and USDA math, FHA table-driven MIP, MI rate card | 4–6 | Cents-exact tests |
| 7 | Parity testing with lenders; fixes | 4–6 | Parity log complete per lender |
| 8 | Staging wiring of website quote to service (rate + APR per option), staleness/fallback, `/rate-assumptions/` copy update | 4–6 | QA + legal sign-off; Alan go-live decision |
| 9 (optional) | Assisted (AI) PDF extraction with provenance checks | 3–4 | Rejects any unprovenanced number |

**Phase 1 built (2026-12-08):** `rate-service/src/lender-sheet.mjs`, `manual-sheet.mjs`, `sheet-store.mjs`, `pricing.mjs`, `pricing-config.mjs`, with `calculate()`/`estimatedApr()` exported from `quote.mjs`. Engine only: not wired to `server.mjs`, admin or the website; live mode off; no sheet published. Tests use two fake lenders only. Not built from the Phase 1 list in §2.5: the market-band soft check (par vs other lenders) and the raw-file storage link (only the hash is recorded). Details and defaults: `rate-service/README.md` → "Live pricing engine (Phase 1, not wired)".

Total roughly **42–59 engineer-days** for one Excel lender + one PDF lender, conventional + FHA + VA + USDA. Production hosting and staff identity (launch plan §4.5) are separate. A sensible pilot cut: Phases 0–2 + 4 + 7 for **one Excel lender, conventional + FHA, Davis/Weber, address-or-county AMI**, ~25 days.

---

## 9. Questions for `summit-legal-checker`
Only questions tied to a specific cited rule (Alan, 2026-12-08). Display design is fixed: each quoted rate with its APR; costs explained on `/rate-assumptions/`.

1. **Reg Z §1026.24(c) and (d)** (rate/APR and triggering terms in advertising): does showing each rate with its APR, plus the `/rate-assumptions/` page explaining points, fees, 760 credit score and 2% lender-paid compensation, meet these sections for the headline, no-discount and ~2% options? Is any element (for example, the points amount) a triggering term that the rule requires on the same screen rather than on the linked page?
2. **Reg Z §1026.24(b)** (terms actually available): is a rate priced on the defined `/rate-assumptions/` scenario at FICO 760 an advertised term that is “actually available” under this section?
3. **Reg Z §1026.36(d)(1)–(2)** (LO compensation): is a fixed 2% lender-paid compensation, applied uniformly across lenders, compliant for Summit as a broker, given comp is set per lender agreement? If a lender caps comp below 2% on some loans, does the rule permit pricing that lender at a different comp, or must it be excluded (design default: exclude)?
4. **Reg Z §1026.32(b)(1) and §1026.43(e)(3)** (points and fees, QM cap): does lender-paid compensation to a broker count toward the points-and-fees limit, and can the ~2% discount option plus 2% LPC exceed it? Do the bona fide discount point exclusions apply?
5. **Reg Z §1026.36(e)** (anti-steering safe harbor): does best execution across lenders, presenting the no-discount, headline and ~2% options, affect Summit's position under this section?
6. **Reg Z §1026.24(i) / Reg N §1014.3 (MAP Rule)** (misleading representations): is the word “best” in “quote the best pricing” a misrepresentation when only lenders with a current sheet (possibly one) are compared? Applies only if the word appears in consumer copy.
7. **ECOA / Reg B §1002.4(a) and Fair Housing Act §3605** (fair lending): pricing varies by census tract AMI under agency program rules (HomeReady, Home Possible, FTB waiver, USDA). Confirm this program-driven geographic test is permissible, including the county-median fallback when only a ZIP is given.
8. **GLBA / Reg P §1016** (privacy notice): the form adds income, household size and an optional street address (address sent only to the Census geocoder, nothing stored). Does this collection change Summit's privacy notice obligations?
9. **Reg Z §1026.25** (record retention): how long must raw rate sheets, published tables and the audit log be kept as evidence for advertised rates?

Contract questions (not rule-based, for Alan with the lender agreements): may sheets be stored, used to derive consumer quotes, and (optionally) sent to an AI extraction service; may lender names appear on the quote.

---

## 10. What Alan must supply or decide

Supply:
1. **Which lenders first** (recommend one Excel and one PDF lender for the pilot).
2. **3 business days of sheets per lender** (all pickups, PDF and Excel), plus each lender's **adjustment pages**, footnotes on waivers, comp plan/caps, lock-desk hours, fee schedule (underwriting/admin/etc.), and the sender addresses they use.
3. **Mailbox**: a dedicated shared mailbox (recommended) and folder name; a **Microsoft 365 admin** to create the app registration, certificate, and the **RBAC for Applications scope to that one mailbox**, then run the allow/deny tests. (A one-page admin runbook will be written in Phase 4.)
4. **Conventional MI**: which insurer's rate card (or rule) to use.
5. **Headline scenario** for `/rate-assumptions/` with FICO 760: purchase price or loan amount, down payment/LTV per program, county, property type, occupancy, lock period.
6. **Fee assumptions for APR**: approved title/closing fee table by county, and which fees are APR charges.
7. **Lock period** quoted (30 days recommended).
8. Lender **portal access for parity checks** (Alan or staff runs them; reference recorded without borrower data).

Decide:
9. Ambiguous-ZIP rule (§3.3): don't apply eligibility-based variants unless all candidate counties agree (recommended).
10. Best-execution tie-break: lowest closing cost then APR (recommended) vs lowest APR first (§4).
11. Lender credit on the no-discount option: hide (recommended for the pilot) vs model it (§5).
12. Personalized quote FICO: band lower bound (recommended) vs midpoint.
13. Auto-publish: stay manual (recommended) vs per-lender auto-publish after clean history (§7.1).
14. Allow `pdfjs-dist` (and possibly SheetJS) as pinned vendored dependencies; allow assisted AI extraction (only after the contract question in §9 is cleared).
15. New wizard questions: income, household size (USDA), VA use/exemption, optional street address.
16. Scope: purchase only for live pricing (recommended), refinance later.
17. USDA with ZIP only: price from the county income test alone, or require an address for the rural-property test (§3.5).

---

## Not verified

- Exact Exchange cmdlet parameters for RBAC for Applications and `Test-ServicePrincipalAuthorization` names: check Microsoft Learn "Role Based Access Control for Applications in Exchange Online" at setup time.
- Graph delta/attachments endpoint details and the `Authentication-Results` header being available via `internetMessageHeaders`: check Graph docs and a staging test.
- Shared mailbox needs no licence under 50 GB: check current Microsoft 365 licensing.
- SheetJS npm distribution status; `pdfjs-dist` Node legacy-build usage: check at install time.
- All agency program rules and numbers (FTB waiver income test, HomeReady/Home Possible 80% AMI, FHA MIP, VA funding fee, USDA fees, VA loan limits, FHFA/HUD/FFIEC/USDA release timing and file availability): verify against the primary source named in §3.6 before coding each table.
- That lenders' adjustment pages already include agency LLPAs: confirm per lender from their sheets.
- Census Geocoder endpoint and terms of use.
