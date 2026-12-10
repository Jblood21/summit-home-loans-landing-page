# Summit website launch: legal review (short version)

**Updated December 9, 2026** after Alan's decisions in chat. Not legal advice. Benchmark: Summit follows the market practice of City Creek Mortgage (Utah broker), checked on its live site on 2026-12-09, and adds only what a cited rule requires. Decisions are also in `docs/alan-decisions.md` ("Decided 2026-12-09").

## 1. Decided

| Topic | Decision |
|---|---|
| Ad tags | Google Analytics, Google Ads and the Meta pixel load when the page opens, on every page. No banner and no Accept step. |
| Lead signal | A form send is reported to Meta and Google Ads as a lead. Form contents are never sent. |
| Disclosure of tracking | Privacy policy only: what the tags are, the ad-industry opt-out pages, and how GPC / Do Not Track are handled. No banner. |
| Quote results | Three options (lower rate, balanced, lower cost), each with rate, APR, points, monthly payment (with breakdown), down payment and "360 monthly payments", plus four short lines (see section 3). No cash to close or fee list online. |
| Lower-rate option | Kept (about 2% discount). Lenders fund it when disclosed properly; bona fide discount points can be excluded from the qualified-mortgage count. |
| Headline | "Hometown service. Wholesale pricing." stays. No compensation note needed on the rate assumptions page. |
| Texting | Keep "Text me about my question"; add an optional loan-file notices box like City Creek's. No marketing-texts box at launch. |
| Email forms | One short checkbox each (quote email, "email me this PDF", newsletter). Drop "sample" and "up to three." |
| Upload notice | New wording: "Files are encrypted and stored securely, and only people who need them to work on your loan can see them." |

## 2. Settled by the rules (no attorney needed)

- **Callbacks after a form:** federal consent rules cover only automated or prerecorded calls and texts (47 CFR 64.1200(a)(1)–(2)). Staff calling by hand is fine with the form notice. Automated texts go only to people who ticked a text box.
- **Texts about a question stay non-marketing:** a message is telemarketing if its purpose is to encourage a purchase (64.1200(f)(13)). Texts under the question box only answer what was asked.
- **Email:** no consent is required by law (CAN-SPAM). Every marketing email has an unsubscribe link and Summit's address, and opt-outs are honored within 10 business days (15 U.S.C. 7704).
- **Rates "as of":** no rule requires it; Summit shows it, as City Creek does.
- **Browser privacy signal (GPC):** voluntary for Summit. Texas exempts financial institutions covered by federal privacy law (Tex. Bus. & Com. Code 541.002(b)(2)), Utah does too, and California's privacy act applies only above its size limits. California's privacy-policy law requires saying how the site responds to Do Not Track and whether others track visitors across sites (Cal. Bus. & Prof. Code 22575(b)(5)–(6)).
- **Ad records:** Texas requires keeping each ad 3 years in the form it ran (7 TAC 56.204), Florida 2 years (Fla. Stat. 494.00165(2)). Practice: save a dated screenshot of each version of the rate display, plus a daily copy of the rates shown, for 4 years.
- **California license:** if it is a California Financing Law license, the NMLS ID already in the footer covers it (10 CCR 1550). If it is a DRE license, the 8-digit DRE license number must be added to the site (10 CCR 2773). Alan looks up the type on NMLS.

## 3. Required on the quote results (the only additions)

City Creek's three lines, plus one Florida line:
1. "Displayed rates are based on a 760 credit score."
2. "Rates as of [date and time]."
3. "See rate assumptions" (link).
4. Florida: "Rates could change or may not be available at commitment or closing." (Fla. Stat. 494.00165(1)(b); Summit is licensed in Florida.)

Each rate shows its APR, labeled "APR," at least as prominent as the rate (12 CFR 1026.24(c)). Rates must be ones a lender would actually give that day (1026.24(a)).

The monthly payment and points are trigger terms, so each option also shows the down payment, the repayment terms ("360 monthly payments") and the APR (1026.24(d)(2)). **Corrected 2026-12-09:** taxes and insurance are in the payment only if the visitor enters them. When either is blank, a line under the table says the payment doesn't include them and the actual payment will be higher (1026.24(f)(3)(i)(C)). When mortgage insurance changes the payment, conventional options also show how long it lasts and the payment after it ends; FHA options show the payment before mortgage insurance and say the actual payment will be higher (1026.24(f)(3)(i)(A)–(B); comment 24(d)(2)-2.ii). Exact wording: `2026-12-09-full-pass-gates.md`, M27 and M28. Closing costs and cash to close aren't required; the APR already reflects points and lender fees. Any fee or cost the site does state must be accurate (Reg N, 12 CFR 1014.3(c)).

## 4. Changes made 2026-12-09 (not committed or published)

1. **Privacy policy:** replace "We don't use advertising or cross-site tracking cookies" with a short section naming Google Analytics, Google Ads and Meta, saying they load on every page and receive page visits, phone taps and form-sent events (never form contents), with opt-out links (Google Ads settings, Meta ad preferences, the DAA and NAI opt-out pages) and how GPC / Do Not Track are handled. Also: quote details are sent to Summit's pricing service (the "numbers stay in your browser" line is no longer true for the quote tool), and campaign tags and ad-click IDs are kept for the visit and sent with any form.
2. **Consent bar** (branch `analytics-consent`): switch to the City Creek mode: tags load on page open, no bar, GPC honored, Lead event on.
3. **New consent versions** in `dist/lead-consent.mjs`: email checkboxes without "sample" and "up to three"; a loan-file notices text box; the new upload wording. The home page upload checkbox moves to the tracked upload texts.
4. **Quote results** (`dist/mortgage-rates/quote-report.mjs`): remove the closing-cost rows and cash to close; show "360 monthly payments" with the loan term; add the four lines in section 3. The home page button "See the monthly payment and cash to close" changes to the payment only.
5. **Rate assumptions page:** add the Florida line.
6. **Old notes:** `policy-notes.md` items 4 and 12 ("no ad pixels", "no banner") are replaced by these decisions.

## 5. Risks Summit has accepted

- **Lead signal and federal financial privacy (Reg P):** someone who gives information to learn whether they may qualify for a loan is a "consumer" (12 CFR 1016.3(e)(2)(ii)), and the fact that a person is a customer is protected information (1016.3(q)(2)(i)(C)). Reporting a form send to Meta and Google can be read as sharing that.
- **Wiretap claims:** California and Florida claims turn on consent given before tracking starts (Fla. Stat. 934.03(2)(d)). Loading tags on page open, as City Creek and Intercap do, carries that exposure.

If the attorney looks at anything, these are the two worth asking about.

## Not verified

- Bona fide discount point exclusions for the qualified-mortgage 3% count (12 CFR 1026.32(b)(1)(i)(E)–(F)): not read; Alan relies on lender practice.
- California Business and Professions Code 22575: read from a FindLaw copy, not the official site.
- Reg Z 1026.24(f) and (i): read from a summary, not word for word.
- City Creek's quote tool past the price step, including its email capture screen: the tool blocked automated entry.
- Summit's state license numbers and license types: open NMLS Consumer Access for company 1790749.
