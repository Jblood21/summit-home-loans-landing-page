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

## Before connecting it to the consumer site

Supply one current, authorized lender's pricing for the pilot, a real reprice example, approved title fee table, insurer-specific MI and termination assumptions, and any escrow/prepaid and lender adjustments. Independently compare loan amount, rate, points, payments, MI, fees, cash to close and APR to producing-lender paperwork in identical scenarios before approval. ARM, refi, other properties/counties, negative points/lender credits, seller credits, deposits, odd first periods and consumer-facing estimate workflow are not supported here. No invented rate or fallback to an older sheet.

APR is the regular-month actuarial estimate over the actual modeled payment and MI stream. The model uses the Summit-verified APR flags on each fee; it does not infer legal classification. Use lender-approved schedule, full fee/credit treatment, timeline and disclosures for consumer release.

Once the manual inputs and rate display are approved, the local controlled pilot can be enabled by setting `SUMMIT_ENABLE_LIVE=1` **on local staging**, restarting, checking the dated comparison, and publishing via the authorized admin. A comparison reference is mandatory to publish. A default or empty instance, drafts, a pause, a mismatch, and expired or invalid pricing yield no numeric quotes. Published version IDs are immutable. Quotes do not expose rate-sheet source metadata.

For production, run independently of the Summit website, enforce Summit staff identity and approval/access controls, establish fee and pricing refresh rules and secure secrets/store, then change the public website flow in an approved deployment. No automatic lender-file processing is built in this version. To enable the application CTA in staging, use `SUMMIT_VERIFIED_ARIVE_URL` with the verified Summit HTTPS ARIVE borrower-application URL (no token or borrower-specific data); otherwise it stays off. This pilot handles verified standard ARIVE subdomains, not a custom domain until approved separately.

## Reference checks

- [CFPB Regulation Z finance charge](https://www.consumerfinance.gov/rules-policy/regulations/1026/4/), [APR computation](https://www.consumerfinance.gov/rules-policy/regulations/1026/j/), [advertising](https://www.consumerfinance.gov/rules-policy/regulations/1026/24/)
- [HUD FHA insurance premiums](https://answers.hud.gov/FHA/s/article/What-is-the-FHA-Mortgage-Insurance-Premium-structure-for-forward-mortgage-loans), [HUD premium computation](https://www.hud.gov/hud-partners/housing-premium-calculation)
- [Fannie Mae 97% purchase eligibility](https://selling-guide.fanniemae.com/sel/b2-1.3-01/purchase-transactions)
