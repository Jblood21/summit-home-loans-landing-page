# Summit Home Loans rate comparison backend

This is a local, private staging build. The public Summit site has not been wired to it. The package contains no live lender rate, credential, application URL, client data, or running rate feed. A separate private website demo now produces a sample-only PDF; it is not connected to this service.

## Run it locally

Requires Node.js 22+. No dependency installation is needed.

1. Set a unique `SUMMIT_ADMIN_PASSWORD` (at least 24 characters) in the local process environment using your password manager or secret store. Do not put it in this bundle or a committed file.
2. From this directory, run `npm start`. Open `http://127.0.0.1:4178` for the comparison and `http://127.0.0.1:4178/admin` to enter rates. Sign in to local admin as `summit` with the password you set.
3. In admin, select the county and scenario, enter the lender's eligible credit and base-loan bands, rate, points, lock duration, effective/expiry times, documented mortgage insurance and applicable title/closing fees. Fee rows may be fixed or use flat dollars plus an amount per $1,000 of purchase price, base loan, or note balance. Save a draft for review; saving does not quote those rates.
4. Run `npm test` for engine and end-to-end API tests. The only synthetic prices are test fixtures. Normal startup never loads them.

The service binds **only** to loopback. Do not put it behind a public reverse proxy as-is. The local store saves the draft, the last approved active version, and a version log; no quote scenarios or borrower data are stored. Restrict operator access to that store and keep lender source/parity references free of borrower information.

## What it calculates

- FHA 3.5% down, conventional 3% (first-time buyer case in this pilot) and conventional 5% using exact admitted rows. Up to three, not an obligation to return all three.
- Initial monthly principal and interest, FHA upfront and monthly mortgage insurance or schedule-based conventional PMI, and the monthly ownership amount using the tax, homeowners insurance and HOA amounts entered.
- Points, itemized title and other closing charges, estimated cash to close based on included items, and estimated APR. Costs/escrows omitted from the sheet are not discovered automatically. Admin should enter all applicable prepaid/escrow items or confirm they are not applicable. Points in this model are percentage of base loan; compare with lender documents before using a sheet on a different basis.
- A printable comparison worksheet with the pricing effective time and assumed lock period, a call link, and an optional Summit ARIVE start link. The workbook does not bid across lenders, predict approval, lock rates, pull credit, create a lead, or submit an application.

## Live pricing engine (Phase 1, not wired)

Built 2026-12-08 from `docs/rate-tool/live-pricing-design.md` §8 Phase 1. These modules are not used by `server.mjs`, the admin pages or the website. Nothing here reads email, parses PDF/Excel, enables live mode or publishes a sheet. The only prices are made-up test fixtures for two fake lenders (`lender-test-a`, `lender-test-b`) in `test/pricing-fixtures.mjs`.

| Module | What it does |
|---|---|
| `src/quote.mjs` | Existing engine. Now also exports `calculate()`, `estimatedApr()`, `validateFeeRows()`, `validateMiTerms()`, `productInfo()`, `timestamp()`, `dollars()`, so live pricing uses the same payment, MI, fee and APR math. `quote()` is unchanged. |
| `src/lender-sheet.mjs` | Normalized sheet schema `summit.pricing.sheet/1`, `normalizePrice()` (points, 100-based, rebate → points to the borrower), `validateLenderSheet(sheet, { now, previous })` → `{ ok, errors, warnings }`, content-hash `sheetId()`. |
| `src/manual-sheet.mjs` | `manualSheetFromEntry(objectOrJson)`: a person keys a sheet (row list or rate × lock table) before parsers exist. Adjustments are keyed in points (positive = cost). |
| `src/sheet-store.mjs` | Multi-lender store: one draft and one published sheet per lender. `saveDraft`, `publishDraft` (typed `PUBLISH`, live mode required, every warning acknowledged, parity ref for a lender's first sheet or an adapter change, effective now, immutable ids, never older over newer), `suspendLender`/`resumeLender`, `setPaused`, `usableSheets(state, now)`, `loadStore`/`saveStore` (atomic, owner-only). |
| `src/pricing.mjs` | `priceScenario({ sheets, profiles, scenario, now })`: price build-up, conventional variants, best-execution ladder, headline selection, call-Summit fallback. `selectOptions()` and `bestExecutionLadder()` are exported for testing. |
| `src/pricing-config.mjs` | The defaults below, one named constant each. |

**Validation (hard, blocks a draft):** strict types and UTC times; effective no more than 1 hour ahead; expiry after effective and within 24 hours; per product and lock at least 6 rates, unique, on 0.125 steps (or the product's `rateStep`), price strictly falling as rate rises, within ±6 points; a longer lock never cheaper at the same rate; grid axes (`fico`, `ltv`, `loanAmount`) cover 300–850 FICO, 0 to the product's max LTV and its loan range, no gaps or overlaps; cells within ±5 points or `null` (ineligible); every adjustment names its source table; emailed sheets need a recorded sender check, manual ones who keyed them. `rule` adjustments are refused for now.
**Warnings (block publish until acknowledged):** par rate moved more than 0.375% vs the lender's previous published sheet, an adjustment cell moved more than 0.5 points or changed eligibility, an adjustment table changed structure, a product went missing. The market-band check (par vs other lenders) is not built yet.

**Price build-up:** sheet price + lender adjustments (grid/flat) − waived adjustments + 2.000% lender-paid comp, in points of the base loan. A `null` cell makes that lender/variant ineligible; a waiver never turns `null` into a price. A lender whose `maxLpcPct` or `maxLpcDollars` can't pay 2.000% is excluded.
**Variants:** conventional evaluates standard, standard + first-time buyer waiver, HomeReady and Home Possible. A non-standard variant is used only when `scenario.eligibility[variant] === 'eligible'`; `unknown`, `ineligible` or an ambiguous ZIP mean not used, with the reason in `result.variants`. No agency income percentages, LLPAs, MIP, MI, fees or limits are coded: eligibility, MI (`scenario.mi`, optional `miByVariant`), lender fees (`profiles[lenderId].fees`) and Summit fees (`scenario.fees`) are inputs.
**Best execution:** per rate, lowest closing cost (points as quoted + that lender's fees), then lower APR, lower monthly payment, lender id. **Selection:** headline = cost closest to 1.000% (tie: lower cost, then lower APR); lower cost = lowest rate with cost ≤ 0 (a credit is shown as 0 points and kept in `internal.creditHiddenPct`); lower rate = closest to 2.000% without going over 2.250%. Same-rate duplicates are dropped; order is lower cost, headline, lower rate. Each option is a full `calculate()` result (rate, APR, payment, MI, itemized fees, cash to close) plus an `internal` block (lender, variant, price build-up, sheet times) that must not reach consumers.
**No usable sheet → no numbers:** `{ status: 'unavailable', reason, message: 'No current pricing sheet is available. Please call Summit.', options: [] }`.

| Constant (`src/pricing-config.mjs`) | Default |
|---|---|
| `LENDER_PAID_COMP_PCT` | `2` (points) |
| `AMBIGUOUS_ZIP_POLICY` | `'variants-not-applied'` |
| `BEST_EX_TIE_BREAK` | closing cost, APR, payment, lender id |
| `HIDE_LENDER_CREDIT` | `true` (credit shown as 0 points; showing credits is not modeled) |
| `FICO_BAND_POLICY` | `'lower-bound'` |
| `PUBLISH_MODE` / `AUTO_PUBLISH` | `'manual'` / `false` |
| `DEFAULT_LOCK_DAYS` | `30` |
| `SUPPORTED_PURPOSES` | `['purchase']` |
| `HEADLINE_TARGET_PCT` / `LOWER_RATE_TARGET_PCT` / `LOWER_RATE_MAX_PCT` | `1` / `2` / `2.25` |

LTV for grid lookup is rounded up to the next 0.01%. Only 30-year fixed products and the existing FHA35/CONV3/CONV5 options are priced; VA, USDA, ARMs and refinance return no numbers.

## Before connecting it to the consumer site

Supply one current, authorized lender's pricing for the pilot, a real reprice example, approved title fee table, insurer-specific MI and termination assumptions, and any escrow/prepaid and lender adjustments. Independently compare loan amount, rate, points, payments, MI, fees, cash to close and APR to producing-lender paperwork in identical scenarios before approval. ARM, refi, other properties/counties, negative points/lender credits, seller credits, deposits, odd first periods and consumer-facing estimate workflow are not supported here. No invented rate or fallback to an older sheet.

APR is the regular-month actuarial estimate over the actual modeled payment and MI stream. The model uses the Summit-verified APR flags on each fee; it does not infer legal classification. Use lender-approved schedule, full fee/credit treatment, timeline and disclosures for consumer release.

Once the manual inputs and rate display are approved, the local controlled pilot can be enabled by setting `SUMMIT_ENABLE_LIVE=1` **on local staging**, restarting, checking the dated comparison, and publishing via the authorized admin. A comparison reference is mandatory to publish. A default or empty instance, drafts, a pause, a mismatch, and expired or invalid pricing yield no numeric quotes. Published version IDs are immutable. Quotes do not expose rate-sheet source metadata.

For production, run independently of the Summit website, enforce Summit staff identity and approval/access controls, establish fee and pricing refresh rules and secure secrets/store, then change the public website flow in an approved deployment. No automatic lender-file processing is built in this version. To enable the application CTA in staging, use `SUMMIT_VERIFIED_ARIVE_URL` with the verified Summit HTTPS ARIVE borrower-application URL (no token or borrower-specific data); otherwise it stays off. This pilot handles verified standard ARIVE subdomains, not a custom domain until approved separately.

## Reference checks

- [CFPB Regulation Z finance charge](https://www.consumerfinance.gov/rules-policy/regulations/1026/4/), [APR computation](https://www.consumerfinance.gov/rules-policy/regulations/1026/j/), [advertising](https://www.consumerfinance.gov/rules-policy/regulations/1026/24/)
- [HUD FHA insurance premiums](https://answers.hud.gov/FHA/s/article/What-is-the-FHA-Mortgage-Insurance-Premium-structure-for-forward-mortgage-loans), [HUD premium computation](https://www.hud.gov/hud-partners/housing-premium-calculation)
- [Fannie Mae 97% purchase eligibility](https://selling-guide.fanniemae.com/sel/b2-1.3-01/purchase-transactions)
