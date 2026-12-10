# Site copy review, December 9, 2026

A multi-agent copy review of every live page in `dist/`: five reviewers, then a rewrite and QC pass per page group, then this apply step. Nothing was committed, pushed or published.

**Result.** 944 QC-approved edits: **877 applied, 67 skipped** (41 because an earlier approved edit had already changed the same text, 26 reverted because they broke the search-length limits in `npm test`). 10 edits were rejected at QC (not changed). 17 findings are legal-only flags: 13 were not changed, and 4 (L7, L8, L15, L17) were changed by applied edits, which the legal checker passed on December 9 (see "Fix-up round"). `npm test`: all groups pass (re-run December 9 after the fix-up edits).

## Stage 1: reviewers

| Reviewer | Looked for | Findings | Of those, legal-only |
|---|---|---|---|
| consistency | Same thing named the same way across pages (tool names, labels, titles, terms) | 45 | 6 |
| voice (`summit-content-humanizer`) | Humanizer and voice-guide breaks: AI tells, hedging, stiff or lender-speak phrasing | 33 | 4 |
| duplication | Repeated openers and points within a page or section (e.g. the two homepage sections that both began "There’s a lot…") | 45 | 4 |
| buttons | Button and link labels: shortest wording that keeps purpose and clarity, one name per destination | 30 | 1 |
| storybrand | Client as the hero: copy about Summit instead of the reader's problem, plan and outcome | 40 | 2 |
| **Total** | | **193** | **17** |

## Stage 2: rewrite and QC

Findings were grouped by page area. For each group a technical writer drafted replacement text that keeps intent and voice and removes the duplication, then a QC reviewer checked each edit against its goal, the client-as-hero frame, and new duplication it might create. QC approved, adjusted or rejected each edit.

| Group | Approved | Applied | Skipped |
|---|---|---|---|
| tools-and-other | 254 | 252 | 2 |
| learn | 261 | 241 | 20 |
| home | 44 | 43 | 1 |
| loans | 94 | 79 | 15 |
| realtors | 37 | 35 | 2 |
| team_member | 45 | 45 | 0 |
| mortgage-loans | 46 | 20 | 26 |
| utah | 163 | 162 | 1 |
| **Total** | **944** | **877** | **67** |

## Apply step

- Each edit was applied in the approved order, only when its old text occurred exactly once in the file at that moment. A later edit whose text an earlier edit had already changed was skipped, not forced.
- **Follow-on changes needed to keep the site consistent (no new copy):**
  - `content/team/james-blood.json` and `content/team/alan-blood.json`: the team pages are built from these files, so the two approved team-page edits (James's "Email Summit" button, Alan's bio) were made there too. Without it the team-page builder's idempotency test failed.
  - Search blocks (`<!-- summit-seo -->`: social tags and JSON-LD) were refreshed with `node tools/seo/site-seo.mjs dist` so they carry the new titles and descriptions. A run on a scratch copy first confirmed it changes nothing outside those blocks. This is the current SEO tool, not one of the historical page generators.
  - `tools/tests/quote-itemized.test.mjs`: the expected homepage helper text changed from "See the rate and monthly payment for your loan." to "See sample rates and payments for up to three loan options." (the test asserted the old copy).
- **Reverted (26 edits):** seven Learn and city-guide title rewrites that added "Home Loans" pushed the `<title>` past the 60-character limit in `tools/tests/seo.test.mjs`, and the new `/loan-options/` meta description was 176 characters (limit 160). Those titles and that description keep their old wording; each needs a shorter version.
- **Not changed, same footer link:** `dist/sitemap/index.html` and the preview pages under `homepage-options/`, `city-creek-examples/` and `rocket-examples/` still say "Read our Google reviews" in the footer. They weren't in the approved batch.
- **Inconsistent dates on the Realtor pages:** the tools group changed "Nov. 12, 2026 · A Summit loan officer" to "· A Summit advisor" first, so the realtors group's spelled-out "November 12" edits skipped, while "October 15, 2026 · A Summit loan officer" on `/realtors/training/` did apply. The training list now shows "October 15, 2026 · A Summit loan officer" next to "Nov. 12, 2026 · A Summit advisor".
- **Page-copy docs:** 312 text changes were carried into `docs/handoff/page-copy/`. 113 footer-label edits had nothing to update (the docs don't carry the footer) and 24 were already in the new wording. 159 edits touch text that the doc doesn't carry or words differently from the page (mostly meta descriptions, the Utah "down payment help" and gas lines, and the team-page call boxes); those docs were left as they were. The Learn articles and several Realtor subpages have no page-copy doc.

## Applied edits

### tools-and-other (252)

**1.** `dist/tools/index.html`

Old:

```html
<a class="route-card" href="/#estimate"><h3>Monthly payment and cash to close</h3><p>Set the home price, down payment and estimated expenses.</p><div class="fg-tool-sample"><span>Enter your own numbers to see</span><strong>Monthly cost <small>payment, taxes, insurance and any mortgage insurance</small></strong><strong>Cash to close <small>down payment and closing costs, less credits</small></strong></div><span class="fg-tool-label">Open payment calculator</span>
```

New:

```html
<a class="route-card" href="/#estimate"><h3>Monthly housing budget</h3><p>Start with what you take home and spend, then check what a home would cost each month.</p><div class="fg-tool-sample"><span>Enter your own numbers to see</span><strong>Monthly cost <small>mortgage, taxes, insurance, utilities and upkeep</small></strong><strong>Price range <small>an estimated home price at that budget</small></strong></div><span class="fg-tool-label">Estimate my payment</span>
```

**2.** `dist/tools/index.html`

Old:

```html
<span class="fg-tool-label">Open the buyer checklist</span>
```

New:

```html
<span class="fg-tool-label">See the steps</span>
```

**3.** `dist/tools/index.html`

Old:

```html
<h3>Loan Estimate comparison</h3><p>Check that two quotes are based on the same terms.</p>
```

New:

```html
<h3>Compare Loan Estimates</h3><p>Check that two quotes are based on the same terms.</p>
```

**4.** `dist/tools/index.html`

Old:

```html
<p>See the numbers for yourself before you decide what to do. No form to fill out to use a calculator.</p>
```

New:

```html
<p>See the numbers for yourself before you decide what to do. You don’t need to give your name or contact details to use a calculator.</p>
```

**5.** `dist/tools/index.html`

Old:

```html
<meta name="description" content="See the numbers for yourself before you decide what to do. No form to fill out to use a calculator.">
```

New:

```html
<meta name="description" content="Calculators for your monthly budget, cash to close, buying before you sell and comparing Loan Estimates. No contact details needed.">
```

**6.** `dist/tools/index.html`

Old:

```html
<h2>Take a checklist with you</h2><p>Find a short budget walkthrough, printable worksheets, and guides you can come back to as you shop.</p><a class="atlas-button" href="/buyer-resources/">Explore buyer resources</a>
```

New:

```html
<h2>Want something to print?</h2><p>Buyer resources has a short budget walkthrough, printable worksheets and guides you can come back to as you shop.</p><a class="atlas-button" href="/buyer-resources/">See buyer resources</a>
```

**7.** `dist/mortgage-rates/index.html`

Old:

```html
<title>Mortgage Rates &amp; Quotes | Summit Home Loans</title>
```

New:

```html
<title>Compare mortgage rate options | Summit Home Loans</title>
```

**8.** `dist/mortgage-rates/index.html`

Old:

```html
<meta name="description" content="Put the details for a personalized Summit Home Loans mortgage quote in one place.">
```

New:

```html
<meta name="description" content="Compare up to three loan options side by side by rate, APR and monthly payment. Pricing here is a sample; call Summit for a real quote.">
```

**9.** `dist/mortgage-rates/index.html`

Old:

```html
<div><dt>Cash to close</dt><dd>What you’d need at closing after payments and credits.</dd></div>
```

New:

```html
<div><dt>Cash to close</dt><dd>What you’d need at closing after payments and credits. The comparison here doesn’t show it, so check it on each Loan Estimate.</dd></div>
```

**10.** `dist/mortgage-rates/index.html`

Old:

```html
<a class="whole-text-link" href="/compare-loan-estimates/">Already have loan estimates? Compare them here.</a>
```

New:

```html
<a class="whole-text-link" href="/compare-loan-estimates/">Compare Loan Estimates you already have</a>
```

**11.** `dist/mortgage-rates/index.html`

Old:

```html
<a class="whole-action" href="tel:+18018558535">Call Summit for an actual quote</a>
```

New:

```html
<a class="whole-action" href="tel:+18018558535">Call for a real quote</a>
```

**12.** `dist/index.html`

Old:

```html
Call Summit for an actual quote
```

New:

```html
Call for a real quote
```

**13.** `dist/compare-loan-estimates/index.html`

Old:

```html
<title>Compare your mortgage quote | Summit Home Loans</title>
```

New:

```html
<title>Compare Loan Estimates | Summit Home Loans</title>
```

**14.** `dist/compare-loan-estimates/index.html`

Old:

```html
<h1>Compare your mortgage quote</h1>
```

New:

```html
<h1>Compare Loan Estimates</h1>
```

**15.** `dist/first-time-buyers/index.html`

Old:

```html
<a class="j-link" href="/#estimate">Estimate your monthly payment</a> · <a class="j-link" href="/compare-loan-estimates/">Compare two loan estimates</a>
```

New:

```html
<a class="j-link" href="/#estimate">Estimate my payment</a> · <a class="j-link" href="/compare-loan-estimates/">Compare Loan Estimates</a>
```

**16.** `dist/home-buying-guide/index.html`

Old:

```html
<a href="/compare-loan-estimates/">See how quotes compare</a>
```

New:

```html
<a href="/compare-loan-estimates/">Compare Loan Estimates</a>
```

**17.** `dist/home-buying-guide/index.html`

Old:

```html
<a class="atlas-button lime" href="/mortgage-rates/">Get a mortgage quote</a>
```

New:

```html
<a class="atlas-button lime" href="/mortgage-rates/">Get my numbers</a>
```

**18.** `dist/home-buying-guide/index.html`

Old:

```html
<title>How to Buy a Home | Summit Home Loans</title>
```

New:

```html
<title>How to buy a home | Summit Home Loans</title>
```

**19.** `dist/learn/mortgage-preapproval-and-rate-shopping/index.html`

Old:

```html
Our <a href="/compare-loan-estimates/">Loan Estimate comparison</a> lines them up
```

New:

```html
Our <a href="/compare-loan-estimates/">Compare Loan Estimates</a> tool lines them up
```

**20.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
Our <a href="/compare-loan-estimates/">Loan Estimate comparison</a> lines two quotes up for you.
```

New:

```html
Put two quotes side by side with our <a href="/compare-loan-estimates/">Compare Loan Estimates</a> tool.
```

**21.** `dist/learn/utah-housing-firsthome-vs-fha/index.html`

Old:

```html
with the <a href="/compare-loan-estimates/">Loan Estimate comparison</a>.
```

New:

```html
with the <a href="/compare-loan-estimates/">Compare Loan Estimates</a> tool.
```

**22.** `dist/loan-options/index.html`

Old:

```html
<a href="/home-plan/">Build a Home Plan</a>
```

New:

```html
<a href="/home-plan/">Build my Home Plan</a>
```

**23.** `dist/buyer-prep/index.html`

Old:

```html
<title>Homebuyer Prep | Summit Home Loans</title>
```

New:

```html
<title>Get ready to buy a home | Summit Home Loans</title>
```

**24.** `dist/buyer-prep/index.html`

Old:

```html
<meta name="description" content="Know what to do next, from setting a comfortable budget to deciding whether you’re ready to make an offer.">
```

New:

```html
<meta name="description" content="Set a budget, plan your cash and check the numbers on a home before you make an offer.">
```

**25.** `dist/buyer-prep/index.html`

Old:

```html
<h1>Get ready to buy a home.</h1>
```

New:

```html
<h1>Get ready to buy a home</h1>
```

**26.** `dist/buyer-prep/index.html`

Old:

```html
<p>Know what you can spend, how much to save and what to check before you make an offer. This covers the first two steps of buying a home: set your budget and get preapproved. <a href="/home-buying-guide/#steps">See all four steps</a>.</p>
```

New:

```html
<p>Work out what you can spend, how much cash you’ll need and what to check before you make an offer. <a href="/home-buying-guide/#steps">See all four steps of buying a home</a>.</p>
```

**27.** `dist/buyer-prep/index.html`

Old:

```html
<h2>Set a budget you can live with.</h2>
```

New:

```html
<h2>Set a budget you can live with</h2>
```

**28.** `dist/buyer-prep/index.html`

Old:

```html
<h2>Work out what you need up front.</h2>
```

New:

```html
<h2>How much do you need up front?</h2>
```

**29.** `dist/buyer-prep/index.html`

Old:

```html
<h2>Know your options before you tour.</h2>
```

New:

```html
<h2>Know your options before you tour</h2>
```

**30.** `dist/buyer-prep/index.html`

Old:

```html
<h2>Run the numbers on the actual home.</h2>
```

New:

```html
<h2>What will this home really cost?</h2>
```

**31.** `dist/buyer-prep/index.html`

Old:

```html
<a class="atlas-button lime" href="/home-plan/">Build my savings plan</a>
```

New:

```html
<a class="atlas-button lime" href="/home-plan/">Build my Home Plan</a>
```

**32.** `dist/buyer-prep/index.html`

Old:

```html
<a class="atlas-button lime" href="/mortgage-rates/">Understand mortgage rates</a><a class="prep-link" href="/compare-loan-estimates/">Compare two Loan Estimates</a>
```

New:

```html
<a class="atlas-button lime" href="/mortgage-rates/">Get my numbers</a><a class="prep-link" href="/compare-loan-estimates/">Compare Loan Estimates</a>
```

**33.** `dist/buyer-prep/index.html`

Old:

```html
<p>Tell us where you are and when you’d like to move. A Summit advisor can help you decide what to check first.</p>
```

New:

```html
<p>Tell us where you are and when you’d like to move, and a Summit advisor can help you decide what to check first. Or <a href="/home-buying-guide/">read the home buying guide</a> for every step through closing.</p>
```

**34.** `dist/buyer-prep/index.html`

Old:

```html
<section class="route-section"><div class="layout"><h2>Know what to do next</h2><p>See the steps from setting your budget through closing, with answers to common mortgage questions.</p><a class="atlas-button lime" href="/home-buying-guide/">See the home buying guide</a></div></section><section class="route-section" id="northern-utah-and-loans"><div class="layout"><h2>Loan options and local guides</h2><p>Figure out the financing, then check the utility contacts and schools for the place you’re considering.</p><p><a href="/loan-options/">Explore mortgage loan options</a> · <a href="/utah/">Explore Northern Utah city guides</a></p></div></section><section class="route-section"><div class="layout"><h2>Take a checklist with you</h2><p>Find a short budget walkthrough, printable worksheets, and guides you can come back to as you shop.</p><a class="atlas-button lime" href="/buyer-resources/">Explore buyer resources</a></div></section>
```

New:

```html

```

**35.** `dist/affordability/index.html`

Old:

```html
<title>Home Affordability | Summit Home Loans</title>
```

New:

```html
<title>Home affordability | Summit Home Loans</title>
```

**36.** `dist/affordability/index.html`

Old:

```html
<a class="aff-secondary" href="#budget">Jump to homeownership costs</a>
```

New:

```html
<a class="aff-secondary" href="#budget">Check home costs</a>
```

**37.** `dist/affordability/index.html`

Old:

```html
href="#budget" hidden>Next: check the costs of a home</a>
```

New:

```html
href="#budget" hidden>Check home costs</a>
```

**38.** `dist/affordability/index.html`

Old:

```html
<p>Use the amounts that actually hit your bank account.
```

New:

```html
<p>Use the amounts that reach your bank account.
```

**39.** `dist/affordability/index.html`

Old:

```html
<a href="/home-plan/">Build a cash and savings plan</a>
```

New:

```html
<a href="/home-plan/">Build your Home Plan</a>
```

**40.** `dist/affordability/index.html`

Old:

```html
<a class="plan-link" href="/mortgage-rates/">Understand mortgage rates</a>
```

New:

```html
<a class="plan-link" href="/mortgage-rates/">Get my numbers</a>
```

**41.** `dist/index.html`

Old:

```html
href="#budget" hidden>Next: check the costs of a home</a>
```

New:

```html
href="#budget" hidden>Check home costs</a>
```

**42.** `dist/index.html`

Old:

```html
<p>Use the amounts that actually hit your bank account.
```

New:

```html
<p>Use the amounts that reach your bank account.
```

**43.** `dist/index.html`

Old:

```html
Start with what you actually take home, spend, and save.
```

New:

```html
Start with what you take home, spend, and save.
```

**44.** `dist/home-plan/index.html`

Old:

```html
<li><strong>Compare your monthly budget.</strong> Today’s costs next to life after you buy.</li>
```

New:

```html
<li>Compare what you spend today with what you’d spend after you buy.</li>
```

**45.** `dist/home-plan/index.html`

Old:

```html
<li><strong>Plan your cash to close.</strong> Down payment, closing costs and when savings get you there.</li>
```

New:

```html
<li>See how much cash you’ll need at closing and when your savings get you there.</li>
```

**46.** `dist/home-plan/index.html`

Old:

```html
<li><strong>Check your timing.</strong> When you could buy, and what happens if you’re selling too.</li>
```

New:

```html
<li>Check when you could buy, and what changes if you’re selling too.</li>
```

**47.** `dist/home-plan/index.html`

Old:

```html
<p>Start with your take-home pay and what you actually spend.
```

New:

```html
<p>Start with your take-home pay and what you spend.
```

**48.** `dist/home-plan/index.html`

Old:

```html
Start with what you actually spend, not what you hope to spend after moving.
```

New:

```html
Use what you spend now, not what you hope to spend after moving.
```

**49.** `dist/home-plan/index.html`

Old:

```html
Use the amount that actually reaches your account each month.
```

New:

```html
Use the amount that reaches your account each month.
```

**50.** `dist/home-plan/index.html`

Old:

```html
Fill a fictional example</button>
```

New:

```html
Try an example</button>
```

**51.** `dist/home-plan/index.html`

Old:

```html
<p class="budget-note">Your numbers stay in this browser. After you compare, you can carry them into the cash plan below.</p>
```

New:

```html
<p class="budget-note">After you compare, you can carry your numbers into the cash plan below.</p>
```

**52.** `dist/home-plan/index.html`

Old:

```html
<p>No email or account needed. If you save your plan, the numbers stay on this device.</p>
```

New:

```html
<p>Fill in what you know and change anything that doesn’t fit.</p>
```

**53.** `dist/home-plan/index.html`

Old:

```html
<p>Your plan isn’t sent to Summit automatically. When you want a second set of eyes, bring it to us one of these ways:</p>
```

New:

```html
<p>When you want a second set of eyes, bring your plan to us one of these ways:</p>
```

**54.** `dist/home-plan/index.html`

Old:

```html
tabindex="-1">Your home plan</h2>
```

New:

```html
tabindex="-1">Your cash goal and timing</h2>
```

**55.** `dist/home-plan/index.html`

Old:

```html
id="budget-print">Print or save my budget</button>
```

New:

```html
id="budget-print">Print my budget</button>
```

**56.** `dist/home-plan/index.html`

Old:

```html
id="print">Print or save as PDF</button>
```

New:

```html
id="print">Print my plan</button>
```

**57.** `dist/home-plan/index.html`

Old:

```html
<a href="/mortgage-rates/">See how rate quotes work</a>.
```

New:

```html
Need a rate to try? <a href="/mortgage-rates/">Get my numbers</a>.
```

**58.** `dist/quote-review/index.html`

Old:

```html
<title>Mortgage Quote Review | Summit Home Loans</title>
```

New:

```html
<title>Mortgage quote review | Summit Home Loans</title>
```

**59.** `dist/quote-review/index.html`

Old:

```html
<meta name="description" content="Ask Summit Home Loans to review a mortgage quote or Loan Estimate with you.">
```

New:

```html
<meta name="description" content="Know what you’d pay each month and at closing before you choose a lender. Summit will go over your quote or Loan Estimate with you.">
```

**60.** `dist/quote-review/index.html`

Old:

```html
<p>Have a Loan Estimate or a written quote? Call Summit and ask how to send your document securely.</p>
```

New:

```html
<p>Have a Loan Estimate or a written quote? We’ll tell you how to send it securely.</p>
```

**61.** `dist/quote-review/index.html`

Old:

```html
<a class="whole-action qr-share-action" href="tel:+18018558535">Call Summit</a>
```

New:

```html
<a class="whole-action qr-share-action" href="tel:+18018558535">Call to send it securely</a>
```

**62.** `dist/quote-review/index.html`

Old:

```html
<p>Rather go through it together? Call to find a time that works. Have your quote handy so we can look at the same numbers.</p>
```

New:

```html
<p>Rather go through it together? Have your quote handy so we can look at the same numbers.</p>
```

**63.** `dist/quote-review/index.html`

Old:

```html
<a class="whole-action qr-talk-action" href="tel:+18018558535">Call Summit</a>
```

New:

```html
<a class="whole-action qr-talk-action" href="tel:+18018558535">Call to set a time</a>
```

**64.** `dist/quote-review/index.html`

Old:

```html
<h2 id="qr-request-title">Ask us to look at your quote</h2>
```

New:

```html
<h2 id="qr-request-title">Ask for a secure way to send your quote</h2>
```

**65.** `dist/quote-review/index.html`

Old:

```html
Tell us how to reach you and what you want checked. We’ll reply with a secure way to send the Loan Estimate.
```

New:

```html
Tell us how to reach you and what you want checked, and we’ll reply with the next step.
```

**66.** `dist/quote-review/index.html`

Old:

```html
<button type="submit" class="whole-action">Send my quote</button>
```

New:

```html
<button type="submit" class="whole-action">Send my request</button>
```

**67.** `dist/buyer-resources/index.html`

Old:

```html
<title>Homebuyer Resources and Guides | Summit Home Loans</title>
```

New:

```html
<title>Buyer resources | Summit Home Loans</title>
```

**68.** `dist/buyer-resources/index.html`

Old:

```html
<meta name="description" content="Free Summit Home Loans homebuyer resources: affordability video, budget calculators, printable checklists, loan worksheets, and buying guides.">
```

New:

```html
<meta name="description" content="Free buyer resources from Summit Home Loans: an affordability video, budget calculators, printable checklists, loan worksheets and buying guides.">
```

**69.** `dist/buyer-resources/index.html`

Old:

```html
<p>Start with what comes in and what goes out, then compare that with the full cost of owning the home.</p><a class="atlas-button lime" href="/#estimate">Try the affordability calculator</a>
```

New:

```html
<p>See how much is left each month after bills and savings, then compare that with the full cost of owning the home.</p>
```

**70.** `dist/buyer-resources/index.html`

Old:

```html
<a href="/#estimate">Open the affordability calculator</a>
```

New:

```html
<a href="/#estimate">Estimate my payment</a>
```

**71.** `dist/buyer-resources/index.html`

Old:

```html
download>Download checklist (PDF)</a>
```

New:

```html
download>Download first-home checklist (PDF)</a>
```

**72.** `dist/buyer-resources/index.html`

Old:

```html
download>Download worksheet (PDF)</a>
```

New:

```html
download>Download move-up worksheet (PDF)</a>
```

**73.** `dist/buyer-resources/index.html`

Old:

```html
download>Download comparison (PDF)</a>
```

New:

```html
download>Download comparison worksheet (PDF)</a>
```

**74.** `dist/about/index.html`

Old:

```html
<title>Meet Summit Home Loans | Summit Home Loans</title>
```

New:

```html
<title>About us | Summit Home Loans</title>
```

**75.** `dist/about/index.html`

Old:

```html
<p>Summit is an independent mortgage brokerage in Kaysville. If you came here through a Realtor or a friend, you can go straight to the person they referred you to.</p>
```

New:

```html
<p>Summit is an independent mortgage brokerage in Kaysville. We put your loan options side by side so you can see what you’d pay each month and at closing. If a Realtor or a friend sent you, you can go straight to the person they referred you to.</p>
```

**76.** `dist/about/index.html`

Old:

```html
<p>Look up the loan officer your agent or a friend referred you to.</p>
```

New:

```html
<p>Find each advisor’s NMLS number and the best way to reach them.</p>
```

**77.** `dist/about/index.html`

Old:

```html
<p>See what borrowers say about working with Summit.</p>
```

New:

```html
<p>See what clients say about working with Summit.</p>
```

**78.** `dist/about/index.html`

Old:

```html
Get directions</a><a href="tel:+18018558535">Call 801-855-8535</a></div>
```

New:

```html
Get directions</a></div>
```

**79.** `dist/client-help/index.html`

Old:

```html
<p>If you’re buying or refinancing with us now, call the person you’ve been working with. If you’re not sure who to ask, call the Summit office.</p>
```

New:

```html
<p>If you’re buying or refinancing with Summit now, here’s who to call and where to send documents.</p>
```

**80.** `dist/client-help/index.html`

Old:

```html
Call your Summit advisor or processor for an update. If you have a financing deadline
```

New:

```html
Call your Summit advisor or processor for an update, or the Summit office if you’re not sure who that is. If you have a financing deadline
```

**81.** `dist/client-help/index.html`

Old:

```html
If your loan officer set you up in ARIVE
```

New:

```html
If your advisor set you up in ARIVE
```

**82.** `dist/client-help/index.html`

Old:

```html
Use the secure link your Summit team already sent, or upload it in ARIVE. If you can’t find the link or aren’t sure a message came from us, call before sending tax returns, bank statements or ID.
```

New:

```html
Not sure a message came from us, or can’t find the link? Call before you send tax returns, bank statements or ID. Otherwise, use the secure link your Summit team sent or upload it in ARIVE.
```

**83.** `dist/get-started/index.html`

Old:

```html
<title>Get Started | Summit Home Loans</title>
```

New:

```html
<title>Get started | Summit Home Loans</title>
```

**84.** `dist/get-started/index.html`

Old:

```html
<h1>Get started with Summit</h1>
```

New:

```html
<h1>What would you like to do first?</h1>
```

**85.** `dist/reviews/index.html`

Old:

```html
<title>Summit’s Google reviews | Summit Home Loans</title>
```

New:

```html
<title>Client reviews | Summit Home Loans</title>
```

**86.** `dist/reviews/index.html`

Old:

```html
<h1>Summit’s Google reviews</h1>
```

New:

```html
<h1>What our clients say about working with us</h1>
```

**87.** `dist/reviews/index.html`

Old:

```html
<p>Read what clients wrote in full, including what they were buying or refinancing and how their loan went.</p>
```

New:

```html
<p>Our clients’ reviews are on Google, in their own words.</p>
```

**88.** `dist/reviews/index.html`

Old:

```html
<meta name="description" content="Read what clients wrote in full, including what they were buying or refinancing and how their loan went.">
```

New:

```html
<meta name="description" content="See what clients say about working with Summit Home Loans in their Google reviews.">
```

**89.** `dist/realtors/index.html`

Old:

```html
<h1>Help your buyers make a better offer.</h1>
```

New:

```html
<h1>Help your buyers make a better offer</h1>
```

**90.** `dist/reverse-mortgage/index.html`

Old:

```html
<title>Reverse Mortgages for Homeowners 62+ | Summit Home Loans</title>
```

New:

```html
<title>Reverse mortgages for homeowners 62+ | Summit Home Loans</title>
```

**93.** `dist/realtors/sign-in/index.html`

Old:

```html
<li>Summit’s loan officer invites you to each buyer’s file.</li>
```

New:

```html
<li>Each buyer’s Summit advisor invites you to that buyer’s file.</li>
```

**94.** `dist/realtors/sign-in/index.html`

Old:

```html
a buyer’s loan officer has shared
```

New:

```html
a buyer’s Summit advisor has shared
```

**95.** `dist/realtors/events/sample-buy-before-you-sell-2027-01/index.html`

Old:

```html
<dd>A Summit loan officer</dd>
```

New:

```html
<dd>A Summit advisor</dd>
```

**96.** `dist/realtors/events/sample-first-time-buyer-cash-2027-02/index.html`

Old:

```html
<dd>A Summit loan officer</dd>
```

New:

```html
<dd>A Summit advisor</dd>
```

**97.** `dist/realtors/events/sample-reading-the-loan-estimate/index.html`

Old:

```html
<dd>A Summit loan officer</dd>
```

New:

```html
<dd>A Summit advisor</dd>
```

**98.** `dist/realtors/training/sample-bridge-loans-explained/index.html`

Old:

```html
<dd>A Summit loan officer</dd>
```

New:

```html
<dd>A Summit advisor</dd>
```

**99.** `dist/realtors/training/sample-reading-the-loan-estimate/index.html`

Old:

```html
<dd>A Summit loan officer</dd>
```

New:

```html
<dd>A Summit advisor</dd>
```

**100.** `dist/realtors/training/index.html`

Old:

```html
Nov. 12, 2026 · A Summit loan officer
```

New:

```html
Nov. 12, 2026 · A Summit advisor
```

**101.** `dist/realtors/events/index.html`

Old:

```html
Nov. 12, 2026 · A Summit loan officer
```

New:

```html
Nov. 12, 2026 · A Summit advisor
```

**102.** `dist/realtors/events/index.html`

Old:

```html
Kaysville, UT 84037</dd></div><div><dt>Presenter</dt><dd>A Summit loan officer</dd>
```

New:

```html
Kaysville, UT 84037</dd></div><div><dt>Presenter</dt><dd>A Summit advisor</dd>
```

**103.** `dist/realtors/events/index.html`

Old:

```html
<dd>Online</dd></div><div><dt>Presenter</dt><dd>A Summit loan officer</dd>
```

New:

```html
<dd>Online</dd></div><div><dt>Presenter</dt><dd>A Summit advisor</dd>
```

**104.** `dist/about/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**105.** `dist/about-us/team/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**106.** `dist/accessibility/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**107.** `dist/affordability/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**108.** `dist/buy/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**109.** `dist/buy-before-you-sell/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**110.** `dist/buyer-prep/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**111.** `dist/buyer-resources/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**112.** `dist/client-help/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**113.** `dist/compare-loan-estimates/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**114.** `dist/disclosures/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**115.** `dist/document-retention/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**116.** `dist/first-time-buyers/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**117.** `dist/get-started/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**118.** `dist/home-buying-guide/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**119.** `dist/home-plan/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**120.** `dist/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**121.** `dist/invest/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**122.** `dist/learn/basement-apartment-income-to-qualify/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**123.** `dist/learn/buying-a-home-with-a-well-in-utah/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**124.** `dist/learn/buying-before-you-sell/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**125.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**126.** `dist/learn/credit-score-to-buy-a-house-utah/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**127.** `dist/learn/fha-condo-approval-utah/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**128.** `dist/learn/first-time-homebuyer-definition/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**129.** `dist/learn/florida-hometown-heroes-and-homestead/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**130.** `dist/learn/gift-funds-for-down-payment/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**131.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**132.** `dist/learn/idaho-first-time-home-buyer-programs/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**133.** `dist/learn/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**134.** `dist/learn/keeping-your-home-as-a-rental/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**135.** `dist/learn/mortgage-preapproval-and-rate-shopping/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**136.** `dist/learn/radon-testing-when-buying-a-home-in-utah/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**137.** `dist/learn/self-employed-mortgage-utah/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**138.** `dist/learn/seller-concessions-limits/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**139.** `dist/learn/texas-cash-out-refinance-rules/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**140.** `dist/learn/texas-homestead-exemption-and-escrow/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**141.** `dist/learn/usda-loans-northern-utah/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**142.** `dist/learn/utah-20000-new-construction-assistance/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**143.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**144.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**145.** `dist/learn/utah-housing-firsthome-vs-fha/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**146.** `dist/learn/utah-loan-limits-2027/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**147.** `dist/learn/utah-primary-residential-exemption/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**148.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**149.** `dist/learn/va-loans-hill-air-force-base/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**150.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**151.** `dist/licensing/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**152.** `dist/loan-options/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**153.** `dist/mortgage-loans/commercial-loans/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**154.** `dist/mortgage-loans/construction-loans/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**155.** `dist/mortgage-loans/conventional-loans/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**156.** `dist/mortgage-loans/doctor-loans/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**157.** `dist/mortgage-loans/fha-loans/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**158.** `dist/mortgage-loans/high-balance-loans/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**159.** `dist/mortgage-loans/jumbo-loans/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**160.** `dist/mortgage-loans/more/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**161.** `dist/mortgage-loans/usda-loans/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**162.** `dist/mortgage-rates/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**163.** `dist/privacy-policy/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**164.** `dist/quote-review/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**165.** `dist/rate-assumptions/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**166.** `dist/realtors/appraisal-prep/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**167.** `dist/realtors/events/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**168.** `dist/realtors/events/sample-buy-before-you-sell-2027-01/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**169.** `dist/realtors/events/sample-first-time-buyer-cash-2027-02/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**170.** `dist/realtors/events/sample-reading-the-loan-estimate/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**171.** `dist/realtors/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**172.** `dist/realtors/qr-sheet/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**173.** `dist/realtors/sign-in/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**174.** `dist/realtors/training/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**175.** `dist/realtors/training/sample-bridge-loans-explained/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**176.** `dist/realtors/training/sample-reading-the-loan-estimate/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**177.** `dist/refinance/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**178.** `dist/reverse-mortgage/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**179.** `dist/reviews/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**180.** `dist/team_member/alan-blood/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**181.** `dist/team_member/brandt-bennett/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**182.** `dist/team_member/brayden-chilcote/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**183.** `dist/team_member/carol-roth/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**184.** `dist/team_member/christian-hall/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**185.** `dist/team_member/colleen-ford/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**186.** `dist/team_member/dane-langpap/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**187.** `dist/team_member/daniel-bui/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**188.** `dist/team_member/david-boyd/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**189.** `dist/team_member/david-luna/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**190.** `dist/team_member/dillan-lewis/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**191.** `dist/team_member/hunter-roybal/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**192.** `dist/team_member/james-blood/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**193.** `dist/team_member/jill-hardman/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**194.** `dist/team_member/kelly-sansom/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**195.** `dist/team_member/levi-oconnor/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**196.** `dist/team_member/lynette-blood/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**197.** `dist/team_member/marissa-dansie/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**198.** `dist/team_member/mckenzie-fredrickson/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**199.** `dist/team_member/natalia-rose/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**200.** `dist/team_member/ridge-lewis/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**201.** `dist/team_member/tonya-allen/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**202.** `dist/terms-and-conditions/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**203.** `dist/tools/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**204.** `dist/utah/bountiful/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**205.** `dist/utah/box-elder-county/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**206.** `dist/utah/brigham-city/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**207.** `dist/utah/cache-county/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**208.** `dist/utah/centerville/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**209.** `dist/utah/clearfield/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**210.** `dist/utah/clinton/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**211.** `dist/utah/davis-county/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**212.** `dist/utah/farmington/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**213.** `dist/utah/farr-west/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**214.** `dist/utah/fruit-heights/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**215.** `dist/utah/harrisville/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**216.** `dist/utah/hooper/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**217.** `dist/utah/huntsville/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**218.** `dist/utah/hyde-park/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**219.** `dist/utah/hyrum/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**220.** `dist/utah/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**221.** `dist/utah/kaysville/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**222.** `dist/utah/layton/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**223.** `dist/utah/logan/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**224.** `dist/utah/marriott-slaterville/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**225.** `dist/utah/morgan/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**226.** `dist/utah/morgan-county/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**227.** `dist/utah/mountain-green/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**228.** `dist/utah/nibley/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**229.** `dist/utah/north-logan/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**230.** `dist/utah/north-ogden/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**231.** `dist/utah/north-salt-lake/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**232.** `dist/utah/ogden/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**233.** `dist/utah/ogden-valley/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**234.** `dist/utah/perry/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**235.** `dist/utah/plain-city/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**236.** `dist/utah/pleasant-view/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**237.** `dist/utah/providence/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**238.** `dist/utah/riverdale/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**239.** `dist/utah/roy/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**240.** `dist/utah/smithfield/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**241.** `dist/utah/south-ogden/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**242.** `dist/utah/south-weber/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**243.** `dist/utah/sunset/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**244.** `dist/utah/syracuse/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**245.** `dist/utah/tremonton/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**246.** `dist/utah/uintah/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**247.** `dist/utah/washington-terrace/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**248.** `dist/utah/weber-county/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**249.** `dist/utah/west-bountiful/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**250.** `dist/utah/west-haven/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**251.** `dist/utah/west-point/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**252.** `dist/utah/willard/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**253.** `dist/utah/woods-cross/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

**254.** `dist/va-home-loans/index.html`

Old:

```html
<a href="/reviews/">Read our Google reviews</a>
```

New:

```html
<a href="/reviews/">Client reviews</a>
```

### learn (241)

**255.** `dist/learn/basement-apartment-income-to-qualify/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**256.** `dist/learn/basement-apartment-income-to-qualify/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**257.** `dist/learn/basement-apartment-income-to-qualify/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**258.** `dist/learn/basement-apartment-income-to-qualify/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**259.** `dist/learn/basement-apartment-income-to-qualify/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**260.** `dist/learn/basement-apartment-income-to-qualify/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**261.** `dist/learn/basement-apartment-income-to-qualify/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**262.** `dist/learn/basement-apartment-income-to-qualify/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**267.** `dist/learn/basement-apartment-income-to-qualify/index.html`

Old:

```html
<a class="atlas-button lime" href="/affordability/">Check affordability</a>
```

New:

```html
<a class="atlas-button lime" href="/affordability/">Set my budget</a>
```

**268.** `dist/learn/buying-a-home-with-a-well-in-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**269.** `dist/learn/buying-a-home-with-a-well-in-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**270.** `dist/learn/buying-a-home-with-a-well-in-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**271.** `dist/learn/buying-a-home-with-a-well-in-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**272.** `dist/learn/buying-a-home-with-a-well-in-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**273.** `dist/learn/buying-a-home-with-a-well-in-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**274.** `dist/learn/buying-a-home-with-a-well-in-utah/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**275.** `dist/learn/buying-a-home-with-a-well-in-utah/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**276.** `dist/learn/buying-before-you-sell/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**277.** `dist/learn/buying-before-you-sell/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**278.** `dist/learn/buying-before-you-sell/index.html`

Old:

```html
Plan for longer than your agent’s best guess. Try one month and three months. If you can’t carry three, a contingent offer or selling first may fit better.</p>
```

New:

```html
Plan for longer than your agent’s best guess. If you can’t carry three months, a contingent offer or selling first may fit better.</p>
```

**279.** `dist/learn/buying-before-you-sell/index.html`

Old:

```html
Plan for longer than your agent’s best guess. Try one month and three months. If you can’t carry three, a contingent offer or selling first may fit better."}
```

New:

```html
Plan for longer than your agent’s best guess. If you can’t carry three months, a contingent offer or selling first may fit better."}
```

**280.** `dist/learn/buying-before-you-sell/index.html`

Old:

```html
<div><p>Yes, call your agent before you move out. Ask how long
```

New:

```html
<div><p>Yes. Ask your insurance agent how long
```

**281.** `dist/learn/buying-before-you-sell/index.html`

Old:

```html
"text":"Yes, call your agent before you move out. Ask how long
```

New:

```html
"text":"Yes. Ask your insurance agent how long
```

**282.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**283.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**284.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**285.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**286.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**287.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**288.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**289.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**290.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
<title>California first-time homebuyer programs | Summit</title>
```

New:

```html
<title>California first-time homebuyer programs | Summit Home Loans</title>
```

**291.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
og:title" content="California first-time homebuyer programs | Summit"
```

New:

```html
og:title" content="California first-time homebuyer programs | Summit Home Loans"
```

**292.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
twitter:title" content="California first-time homebuyer programs | Summit"
```

New:

```html
twitter:title" content="California first-time homebuyer programs | Summit Home Loans"
```

**293.** `dist/learn/california-first-time-home-buyer-programs/index.html`

Old:

```html
"name":"California first-time homebuyer programs | Summit"
```

New:

```html
"name":"California first-time homebuyer programs | Summit Home Loans"
```

**294.** `dist/learn/credit-score-to-buy-a-house-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**295.** `dist/learn/credit-score-to-buy-a-house-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**296.** `dist/learn/credit-score-to-buy-a-house-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**297.** `dist/learn/credit-score-to-buy-a-house-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**298.** `dist/learn/credit-score-to-buy-a-house-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**299.** `dist/learn/credit-score-to-buy-a-house-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**300.** `dist/learn/credit-score-to-buy-a-house-utah/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**301.** `dist/learn/credit-score-to-buy-a-house-utah/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**302.** `dist/learn/fha-condo-approval-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**303.** `dist/learn/fha-condo-approval-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**304.** `dist/learn/fha-condo-approval-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**305.** `dist/learn/fha-condo-approval-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**306.** `dist/learn/fha-condo-approval-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**307.** `dist/learn/fha-condo-approval-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**308.** `dist/learn/fha-condo-approval-utah/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**309.** `dist/learn/fha-condo-approval-utah/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**310.** `dist/learn/first-time-homebuyer-definition/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**311.** `dist/learn/first-time-homebuyer-definition/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**312.** `dist/learn/first-time-homebuyer-definition/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**313.** `dist/learn/first-time-homebuyer-definition/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**314.** `dist/learn/first-time-homebuyer-definition/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**315.** `dist/learn/first-time-homebuyer-definition/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**316.** `dist/learn/first-time-homebuyer-definition/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**317.** `dist/learn/first-time-homebuyer-definition/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**318.** `dist/learn/florida-hometown-heroes-and-homestead/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**319.** `dist/learn/florida-hometown-heroes-and-homestead/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**320.** `dist/learn/florida-hometown-heroes-and-homestead/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**321.** `dist/learn/florida-hometown-heroes-and-homestead/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**322.** `dist/learn/florida-hometown-heroes-and-homestead/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**323.** `dist/learn/florida-hometown-heroes-and-homestead/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**324.** `dist/learn/florida-hometown-heroes-and-homestead/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**325.** `dist/learn/florida-hometown-heroes-and-homestead/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**326.** `dist/learn/florida-hometown-heroes-and-homestead/index.html`

Old:

```html
<a class="atlas-button lime" href="/affordability/">Check affordability</a>
```

New:

```html
<a class="atlas-button lime" href="/affordability/">Set my budget</a>
```

**327.** `dist/learn/gift-funds-for-down-payment/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**328.** `dist/learn/gift-funds-for-down-payment/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**329.** `dist/learn/gift-funds-for-down-payment/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**330.** `dist/learn/gift-funds-for-down-payment/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**331.** `dist/learn/gift-funds-for-down-payment/index.html`

Old:

```html
Other programs may not. It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
Other programs may not, so check with us before you count on a friend’s gift.</p>
```

**332.** `dist/learn/gift-funds-for-down-payment/index.html`

Old:

```html
Other programs may not. It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
Other programs may not, so check with us before you count on a friend’s gift."}
```

**333.** `dist/learn/gift-funds-for-down-payment/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**334.** `dist/learn/gift-funds-for-down-payment/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**335.** `dist/learn/gift-funds-for-down-payment/index.html`

Old:

```html
<li>Tell your lender before the money moves, so the transfer is documented the right way.</li>
```

New:

```html
<li>Tell us before the money moves, so the transfer is documented the right way.</li>
```

**336.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**337.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**338.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**339.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**340.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**341.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**342.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**343.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**348.** `dist/learn/idaho-first-time-home-buyer-programs/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**349.** `dist/learn/idaho-first-time-home-buyer-programs/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**350.** `dist/learn/idaho-first-time-home-buyer-programs/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**351.** `dist/learn/idaho-first-time-home-buyer-programs/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**352.** `dist/learn/idaho-first-time-home-buyer-programs/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**353.** `dist/learn/idaho-first-time-home-buyer-programs/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**354.** `dist/learn/idaho-first-time-home-buyer-programs/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**355.** `dist/learn/idaho-first-time-home-buyer-programs/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**356.** `dist/learn/keeping-your-home-as-a-rental/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**357.** `dist/learn/keeping-your-home-as-a-rental/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**358.** `dist/learn/keeping-your-home-as-a-rental/index.html`

Old:

```html
Sometimes. Under Fannie Mae’s current guide, 75% of the estimated market rent can offset the old home’s payment, but extra rent doesn’t count as income. Other programs have their own rules. Summit has to confirm what applies to your loan.</p>
```

New:

```html
Sometimes. Under Fannie Mae’s current guide, the rent can offset the old home’s payment but can’t add to your income. Other programs have their own rules, and we have to confirm what applies to your loan.</p>
```

**359.** `dist/learn/keeping-your-home-as-a-rental/index.html`

Old:

```html
Sometimes. Under Fannie Mae’s current guide, 75% of the estimated market rent can offset the old home’s payment, but extra rent doesn’t count as income. Other programs have their own rules. Summit has to confirm what applies to your loan."}
```

New:

```html
Sometimes. Under Fannie Mae’s current guide, the rent can offset the old home’s payment but can’t add to your income. Other programs have their own rules, and we have to confirm what applies to your loan."}
```

**360.** `dist/learn/keeping-your-home-as-a-rental/index.html`

Old:

```html
<div><p>For Fannie Mae loans, the current guide says a lease isn’t used for a departing residence; the lender uses a market rent estimate instead. Other programs
```

New:

```html
<div><p>Not under Fannie Mae’s current guide; the lender uses a market rent estimate instead. Other programs
```

**361.** `dist/learn/keeping-your-home-as-a-rental/index.html`

Old:

```html
"text":"For Fannie Mae loans, the current guide says a lease isn’t used for a departing residence; the lender uses a market rent estimate instead. Other programs
```

New:

```html
"text":"Not under Fannie Mae’s current guide; the lender uses a market rent estimate instead. Other programs
```

**362.** `dist/learn/keeping-your-home-as-a-rental/index.html`

Old:

```html
<div><p>Yes. Rent is income, you may deduct expenses and depreciation, and renting can affect the tax break when you sell. A tax pro
```

New:

```html
<div><p>Yes, both while you rent it and when you sell. The taxes section above covers the basics, and a tax pro
```

**363.** `dist/learn/keeping-your-home-as-a-rental/index.html`

Old:

```html
"text":"Yes. Rent is income, you may deduct expenses and depreciation, and renting can affect the tax break when you sell. A tax pro
```

New:

```html
"text":"Yes, both while you rent it and when you sell. The taxes section above covers the basics, and a tax pro
```

**364.** `dist/learn/mortgage-preapproval-and-rate-shopping/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**365.** `dist/learn/mortgage-preapproval-and-rate-shopping/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**366.** `dist/learn/mortgage-preapproval-and-rate-shopping/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**367.** `dist/learn/mortgage-preapproval-and-rate-shopping/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**368.** `dist/learn/mortgage-preapproval-and-rate-shopping/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**369.** `dist/learn/mortgage-preapproval-and-rate-shopping/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**370.** `dist/learn/mortgage-preapproval-and-rate-shopping/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**371.** `dist/learn/mortgage-preapproval-and-rate-shopping/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**372.** `dist/learn/radon-testing-when-buying-a-home-in-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**373.** `dist/learn/radon-testing-when-buying-a-home-in-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**374.** `dist/learn/radon-testing-when-buying-a-home-in-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**375.** `dist/learn/radon-testing-when-buying-a-home-in-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**376.** `dist/learn/radon-testing-when-buying-a-home-in-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**377.** `dist/learn/radon-testing-when-buying-a-home-in-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**378.** `dist/learn/radon-testing-when-buying-a-home-in-utah/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**379.** `dist/learn/radon-testing-when-buying-a-home-in-utah/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**380.** `dist/learn/self-employed-mortgage-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**381.** `dist/learn/self-employed-mortgage-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**382.** `dist/learn/self-employed-mortgage-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**383.** `dist/learn/self-employed-mortgage-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**384.** `dist/learn/self-employed-mortgage-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**385.** `dist/learn/self-employed-mortgage-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**386.** `dist/learn/self-employed-mortgage-utah/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**387.** `dist/learn/self-employed-mortgage-utah/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**388.** `dist/learn/self-employed-mortgage-utah/index.html`

Old:

```html
<h2 id="next-title">Bring your returns, get a straight answer</h2><p>Send your last two years of returns and we’ll tell you what income a lender would use.</p><p class="learn-actions"><a class="atlas-button lime" href="/affordability/">Check affordability</a>
```

New:

```html
<h2 id="next-title">Bring us your last two years of returns</h2><p>We’ll tell you what income a lender would use, so you know your budget before you shop.</p><p class="learn-actions"><a class="atlas-button lime" href="/affordability/">Set my budget</a>
```

**389.** `dist/learn/seller-concessions-limits/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**390.** `dist/learn/seller-concessions-limits/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**391.** `dist/learn/seller-concessions-limits/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**392.** `dist/learn/seller-concessions-limits/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**393.** `dist/learn/seller-concessions-limits/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**394.** `dist/learn/seller-concessions-limits/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**395.** `dist/learn/seller-concessions-limits/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**396.** `dist/learn/seller-concessions-limits/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**401.** `dist/learn/seller-concessions-limits/index.html`

Old:

```html
<a class="learn-link" href="/#estimate">Estimate my cash to close</a>
```

New:

```html
<a class="learn-link" href="/#estimate">Estimate my payment</a>
```

**402.** `dist/learn/texas-cash-out-refinance-rules/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**403.** `dist/learn/texas-cash-out-refinance-rules/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**404.** `dist/learn/texas-cash-out-refinance-rules/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**405.** `dist/learn/texas-cash-out-refinance-rules/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**406.** `dist/learn/texas-cash-out-refinance-rules/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**407.** `dist/learn/texas-cash-out-refinance-rules/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**408.** `dist/learn/texas-cash-out-refinance-rules/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**409.** `dist/learn/texas-cash-out-refinance-rules/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**410.** `dist/learn/texas-homestead-exemption-and-escrow/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**411.** `dist/learn/texas-homestead-exemption-and-escrow/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**412.** `dist/learn/texas-homestead-exemption-and-escrow/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**413.** `dist/learn/texas-homestead-exemption-and-escrow/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**414.** `dist/learn/texas-homestead-exemption-and-escrow/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**415.** `dist/learn/texas-homestead-exemption-and-escrow/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**416.** `dist/learn/texas-homestead-exemption-and-escrow/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**417.** `dist/learn/texas-homestead-exemption-and-escrow/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**418.** `dist/learn/usda-loans-northern-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**419.** `dist/learn/usda-loans-northern-utah/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**420.** `dist/learn/usda-loans-northern-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**421.** `dist/learn/usda-loans-northern-utah/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**422.** `dist/learn/usda-loans-northern-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**423.** `dist/learn/usda-loans-northern-utah/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**424.** `dist/learn/usda-loans-northern-utah/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**425.** `dist/learn/usda-loans-northern-utah/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**426.** `dist/learn/utah-20000-new-construction-assistance/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**427.** `dist/learn/utah-20000-new-construction-assistance/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**428.** `dist/learn/utah-20000-new-construction-assistance/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**429.** `dist/learn/utah-20000-new-construction-assistance/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**430.** `dist/learn/utah-20000-new-construction-assistance/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**431.** `dist/learn/utah-20000-new-construction-assistance/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**432.** `dist/learn/utah-20000-new-construction-assistance/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**433.** `dist/learn/utah-20000-new-construction-assistance/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**434.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**435.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**436.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**437.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**438.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**439.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**440.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**441.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**442.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
<p class="learn-callout">Want to see your cash to close? The <a href="/#estimate">payment estimator</a> shows down payment, closing costs and prepaid items together.
```

New:

```html
<p class="learn-callout">Want to see your cash to close? A <a href="/home-plan/">Home Plan</a> adds up your down payment and closing costs.
```

**443.** `dist/learn/utah-closing-costs/index.html`

Old:

```html
<h2 id="next-title">See your cash to close</h2><p>Put in a price and a down payment to see closing costs, prepaid items and the monthly payment together.</p><p class="learn-actions"><a class="atlas-button lime" href="/#estimate">Estimate my payment and cash</a>
```

New:

```html
<h2 id="next-title">See your cash to close</h2><p>Add up your down payment and closing costs, then see when your savings get you there. No email needed.</p><p class="learn-actions"><a class="atlas-button lime" href="/home-plan/">Plan my cash to close</a>
```

**444.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**445.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**446.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**447.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**448.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
No. It’s a second loan. One version has a monthly payment and the other is due when you sell, refinance or pay off the first mortgage. It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
No. It’s a second loan you repay: one version has a monthly payment, and the other is due when you sell, refinance or pay off the first mortgage.</p>
```

**449.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
No. It’s a second loan. One version has a monthly payment and the other is due when you sell, refinance or pay off the first mortgage. It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
No. It’s a second loan you repay: one version has a monthly payment, and the other is due when you sell, refinance or pay off the first mortgage."}
```

**450.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
before you pick a loan. Your full scenario decides it, including the program, the property and your finances.</p>
```

New:

```html
before you pick a loan.</p>
```

**451.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
before you pick a loan. Your full scenario decides it, including the program, the property and your finances."}
```

New:

```html
before you pick a loan."}
```

**452.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**453.** `dist/learn/utah-first-time-home-buyer-programs/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**454.** `dist/learn/utah-housing-firsthome-vs-fha/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**455.** `dist/learn/utah-housing-firsthome-vs-fha/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**456.** `dist/learn/utah-housing-firsthome-vs-fha/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**457.** `dist/learn/utah-housing-firsthome-vs-fha/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**458.** `dist/learn/utah-housing-firsthome-vs-fha/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**459.** `dist/learn/utah-housing-firsthome-vs-fha/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**460.** `dist/learn/utah-housing-firsthome-vs-fha/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**461.** `dist/learn/utah-housing-firsthome-vs-fha/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**462.** `dist/learn/utah-loan-limits-2027/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**463.** `dist/learn/utah-loan-limits-2027/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**464.** `dist/learn/utah-loan-limits-2027/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**465.** `dist/learn/utah-loan-limits-2027/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**466.** `dist/learn/utah-loan-limits-2027/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**467.** `dist/learn/utah-loan-limits-2027/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**468.** `dist/learn/utah-loan-limits-2027/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**469.** `dist/learn/utah-loan-limits-2027/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**470.** `dist/learn/utah-primary-residential-exemption/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**471.** `dist/learn/utah-primary-residential-exemption/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**472.** `dist/learn/utah-primary-residential-exemption/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**473.** `dist/learn/utah-primary-residential-exemption/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**474.** `dist/learn/utah-primary-residential-exemption/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**475.** `dist/learn/utah-primary-residential-exemption/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**476.** `dist/learn/utah-primary-residential-exemption/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**477.** `dist/learn/utah-primary-residential-exemption/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**482.** `dist/learn/utah-primary-residential-exemption/index.html`

Old:

```html
<a class="learn-link" href="/affordability/">Check affordability</a>
```

New:

```html
<a class="learn-link" href="/affordability/">Set my budget</a>
```

**483.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**484.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**485.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**486.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**487.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**488.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**489.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**490.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**495.** `dist/learn/va-loans-hill-air-force-base/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**496.** `dist/learn/va-loans-hill-air-force-base/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**497.** `dist/learn/va-loans-hill-air-force-base/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**498.** `dist/learn/va-loans-hill-air-force-base/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**499.** `dist/learn/va-loans-hill-air-force-base/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**500.** `dist/learn/va-loans-hill-air-force-base/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**501.** `dist/learn/va-loans-hill-air-force-base/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**502.** `dist/learn/va-loans-hill-air-force-base/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**503.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.</p>
```

New:

```html
</p>
```

**504.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
 How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself."}
```

New:

```html
"}
```

**505.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it.</p>
```

New:

```html
</p>
```

**506.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
 The final answer depends on your full scenario and the lender’s review of it."}
```

New:

```html
"}
```

**507.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
</p>
```

**508.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
 It depends on your full scenario, so have us check the details before you count on it."}
```

New:

```html
"}
```

**509.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
<a class="crumb" href="/learn/">Learn</a>
```

New:

```html
<a class="crumb" href="/learn/">Guides</a>
```

**510.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

**511.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
<title>What to do if the appraisal comes in low | Summit</title>
```

New:

```html
<title>What to do if the appraisal comes in low | Summit Home Loans</title>
```

**512.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
og:title" content="What to do if the appraisal comes in low | Summit"
```

New:

```html
og:title" content="What to do if the appraisal comes in low | Summit Home Loans"
```

**513.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
twitter:title" content="What to do if the appraisal comes in low | Summit"
```

New:

```html
twitter:title" content="What to do if the appraisal comes in low | Summit Home Loans"
```

**514.** `dist/learn/what-if-the-appraisal-comes-in-low/index.html`

Old:

```html
"name":"What to do if the appraisal comes in low | Summit"
```

New:

```html
"name":"What to do if the appraisal comes in low | Summit Home Loans"
```

**515.** `dist/learn/index.html`

Old:

```html
<a class="learn-link" href="tel:+18018558535">Call Summit at 801-855-8535</a>
```

New:

```html
<a class="learn-link" href="tel:+18018558535">Call 801-855-8535</a>
```

### home (43)

**516.** `dist/index.html`

Old:

```html
<h2 id="home-quote-title">Customize your live rate quote</h2>
```

New:

```html
<h2 id="home-quote-title">Compare your loan options</h2>
```

**517.** `dist/index.html`

Old:

```html
<p>There’s a lot that goes into finding the right rate. You should be able to get a real quote you can use to start looking at homes, without jumping through hoops. Tell us a little about the loan, and we’ll compare up to three options so you can see the rate, APR and monthly payment for each.</p>
```

New:

```html
<p>A rate is easier to judge next to its points and APR. Tell us a little about the loan, and we’ll lay out up to three options so you can see the rate, APR and monthly payment for each. For pricing on your own loan, give us a call.</p>
```

**518.** `dist/index.html`

Old:

```html
<a href="#loan-paths">Explore by situation</a><a href="#meet-the-team">Meet the Summit team</a>
```

New:

```html
<a href="#loan-paths">Find your question</a><a href="#meet-the-team">Find an advisor</a>
```

**519.** `dist/index.html`

Old:

```html
<small>See the rate and monthly payment for your loan.</small>
```

New:

```html
<small>See sample rates and payments for up to three loan options.</small>
```

**520.** `dist/index.html`

Old:

```html
<span>Ready to get started?</span><small>Start your secure application online.</small>
```

New:

```html
<span>Start my application</span><small>Fill out the secure application online.</small>
```

**521.** `dist/index.html`

Old:

```html
<span>Pick a time to talk</span><small>Call 801-855-8535 and we’ll set a time that works.</small>
```

New:

```html
<span>Call to set a time</span><small>801-855-8535. We’ll find a time that works for you.</small>
```

**522.** `dist/index.html`

Old:

```html
<li>Send us a photo or PDF of the quote or Loan Estimate you have.</li>
     <li>We’ll check the rate, the APR, points and lender fees, and what’s included in the payment.</li>
     <li>We’ll send you a side-by-side comparison with the best loan we can offer, then call to go over it together, so you can decide on clear facts.</li>
```

New:

```html
<li>We check the rate, APR, points and lender fees.</li>
     <li>We look at what’s included in the monthly payment.</li>
```

**523.** `dist/index.html`

Old:

```html
<a class="whole-action" href="#quote-upload">Review my quote</a>
```

New:

```html
<a class="whole-action" href="#quote-upload">Go over my quote</a>
```

**524.** `dist/index.html`

Old:

```html
<strong>…know whether the quote I have is a good one?</strong><span>Review my quote</span>
```

New:

```html
<strong>…know whether the quote I have is a good one?</strong><span>Go over my quote</span>
```

**525.** `dist/index.html`

Old:

```html
<p>Yes. Have your quote handy when you call. We’ll walk through what’s included and show you how our quote compares on the monthly payment and cash you’d need at closing.</p><a href="/quote-review/">Review my quote</a>
```

New:

```html
<p>Yes. Call us and we’ll tell you how to send it securely. Then we’ll compare it with ours on the monthly payment and the cash you’d need at closing.</p><a href="/quote-review/">Go over my quote</a>
```

**526.** `dist/index.html`

Old:

```html
"text":"Yes. Have your quote handy when you call. We’ll walk through what’s included and show you how our quote compares on the monthly payment and cash you’d need at closing."
```

New:

```html
"text":"Yes. Call us and we’ll tell you how to send it securely. Then we’ll compare it with ours on the monthly payment and the cash you’d need at closing."
```

**527.** `dist/index.html`

Old:

```html
<a class="whole-action is-secondary" href="/home-buying-guide/#faqs">See all buyer questions</a>
```

New:

```html
<a class="whole-action is-secondary" href="/home-buying-guide/#faqs">See more mortgage questions</a>
```

**528.** `dist/index.html`

Old:

```html
<p>Not sure which loan makes sense? Call our local team. We’ll explain how the options work, how much you might need up front, and what to look at beyond the rate.</p>
     <div class="home-quote-help-actions"><a class="whole-action is-secondary" href="tel:+18018558535">Call Summit</a><a class="whole-text-link" href="/home-buying-guide/#loan-type">Read the mortgage FAQs</a></div>
```

New:

```html
<p>Call our local team. We’ll explain how the options work, how much you might need up front and what to look at beyond the rate.</p>
     <div class="home-quote-help-actions"><a class="whole-action is-secondary" href="tel:+18018558535">Call Summit</a><a class="whole-text-link" href="/home-buying-guide/#loan-type">Compare FHA and conventional</a></div>
```

**529.** `dist/index.html`

Old:

```html
<p>Once your offer is accepted, we’ll coordinate the appraisal and final loan review. We’ll keep you posted and tell you what we still need from you.</p>
```

New:

```html
<p>Once your offer is accepted, we’ll coordinate the appraisal and the final loan review.</p>
```

**530.** `dist/index.html`

Old:

```html
<p>Sign your closing documents, get the keys, and make it yours.</p>
```

New:

```html
<p>Sign your closing documents, get the keys and make it yours.</p>
```

**531.** `dist/index.html`

Old:

```html
<p>Plan for a down payment without money from the sale, closing costs on the new home, both mortgage payments, utilities and insurance on two homes, and getting the old home ready to list. A bridge loan or a home equity line can help, but it has its own costs.</p>
```

New:

```html
<p>Up front, plan for a down payment without money from the sale, closing costs on the new home and getting the old home ready to list. A bridge loan or a home equity line can help, but it has its own costs.</p>
```

**532.** `dist/index.html`

Old:

```html
"text":"Plan for a down payment without money from the sale, closing costs on the new home, both mortgage payments, utilities and insurance on two homes, and getting the old home ready to list. A bridge loan or a home equity line can help, but it has its own costs."
```

New:

```html
"text":"Up front, plan for a down payment without money from the sale, closing costs on the new home and getting the old home ready to list. A bridge loan or a home equity line can help, but it has its own costs."
```

**533.** `dist/index.html`

Old:

```html
<a href="/buy-before-you-sell/">Compare the three ways to move</a>
```

New:

```html
<a href="/buy-before-you-sell/">Open the comparison</a>
```

**534.** `dist/index.html`

Old:

```html
<p>Prefer to watch first? Start with a video, then use a Summit guide or calculator to run your own numbers. When you work with us, we’ll help you compare the costs and decide what fits.</p>
```

New:

```html
<p>Prefer to watch first? Start with a video, then use a Summit guide or calculator to run your own numbers.</p>
```

**535.** `dist/index.html`

Old:

```html
<p>How much do you need up front, and what happens after your offer is accepted? We’ll help you compare financing options, work out what fits each month, and know what to expect before you start making offers.</p>
```

New:

```html
<p>How much do you need up front, which loan fits your monthly budget and what happens after your offer is accepted? Get those answers before you start making offers.</p>
```

**536.** `dist/index.html`

Old:

```html
<p>Sell first, buy first, or keep your current place as a rental? We’ll look at what each option would take at closing, what two payments could cost, and how to time the move.</p>
```

New:

```html
<p>Sell first, buy first or keep your current place as a rental? Each choice changes what you’d need at closing, what two payments could cost and how you time the move.</p>
```

**537.** `dist/index.html`

Old:

```html
<p>Want to stay in your home but need more room in your budget? We’ll walk through how a reverse mortgage works, what you’d still be responsible for, and alternatives worth considering.</p>
```

New:

```html
<p>Want to stay in your home but need more room in your budget? We’ll explain how a reverse mortgage works, what you’d still be responsible for and which alternatives are worth a look.</p>
```

**538.** `dist/index.html`

Old:

```html
<p>Buying a long-term rental and financing a renovation are different problems. We’ll look at how you plan to use the property, how the numbers work, and which financing options fit.</p>
```

New:

```html
<p>Buying a long-term rental and financing a renovation are different problems. How you plan to use the property decides which numbers matter and which financing fits.</p>
```

**539.** `dist/index.html`

Old:

```html
<p>A lower rate doesn’t always make a refinance worthwhile. We’ll compare closing costs, the new payment, and how long it could take to break even so you can decide whether to move ahead or leave your loan alone.</p>
```

New:

```html
<p>A lower rate doesn’t always make a refinance worthwhile. We’ll compare closing costs, the new payment and how long it could take to break even, so you can decide whether to move ahead or leave your loan alone.</p>
```

**540.** `dist/index.html`

Old:

```html
<p>If you’re not ready to buy yet, find out what lenders look at and what you can work on now. We’ll explain what your credit means for your loan options.</p>
```

New:

```html
<p>Find out what lenders look for in your credit, what it means for your loan options and what you can work on now, before you’re ready to buy.</p>
```

**541.** `dist/index.html`

Old:

```html
<a class="expert-guide-link" href="/first-time-buyers/">First-time buyer guide</a>
```

New:

```html
<a class="expert-guide-link" href="/first-time-buyers/">Estimate up-front costs</a>
```

**542.** `dist/index.html`

Old:

```html
<a class="expert-guide-link" href="/reverse-mortgage/">Explore reverse mortgages</a>
```

New:

```html
<a class="expert-guide-link" href="/reverse-mortgage/">See how reverse mortgages work</a>
```

**543.** `dist/index.html`

Old:

```html
<a class="expert-guide-link" href="/invest/">Explore investor financing</a>
```

New:

```html
<a class="expert-guide-link" href="/invest/">Check a rental’s numbers</a>
```

**544.** `dist/index.html`

Old:

```html
<a class="whole-action is-secondary" href="/buyer-resources/">Explore buyer resources</a>
```

New:

```html
<a class="whole-action is-secondary" href="/buyer-resources/">See checklists and guides</a>
```

**545.** `dist/index.html`

Old:

```html
<p>Buying, building, or refinancing? See what each loan is for, the tradeoffs to check, and what to bring when you talk to Summit.</p><a class="whole-action is-secondary" href="/loan-options/">Explore loan options</a>
```

New:

```html
<p>Buying, building or refinancing? See what each loan is for, the tradeoffs to check and what to bring when you talk to Summit.</p><a class="whole-action is-secondary" href="/loan-options/">See loan options</a>
```

**547.** `dist/index.html`

Old:

```html
<label>Estimated FICO score
```

New:

```html
<label>Estimated credit score
```

**548.** `dist/index.html`

Old:

```html
<p>Our clients leave their reviews on Google, in their own words. Read what they say
```

New:

```html
<p>Our clients leave their reviews on Google. Read what they say
```

**549.** `dist/index.html`

Old:

```html
<p>We don’t rewrite, trim or pick out quotes. You can read every review on our Google profile.</p>
    <a class="whole-text-link" href="https://www.google.com/maps/place/Summit%2BHome%2BLoans/@41.0407314,-111.9444552,15z/data=!4m2!3m1!1s0x0%3A0x213f3d40e74405a1?place_id=ChIJv_x7yxgBU4cRoQVE50A9PyE">Read our Google reviews</a>
```

New:

```html
<p>We don’t rewrite, trim or pick out quotes.</p>
    <a class="whole-text-link" href="https://www.google.com/maps/place/Summit%2BHome%2BLoans/@41.0407314,-111.9444552,15z/data=!4m2!3m1!1s0x0%3A0x213f3d40e74405a1?place_id=ChIJv_x7yxgBU4cRoQVE50A9PyE">See every review on Google</a>
```

**550.** `dist/index.html`

Old:

```html
<h2 id="newsletter-title">Mortgage and local updates from Summit</h2>
```

New:

```html
<h2 id="newsletter-title">Keep up with rates and local mortgage news</h2>
```

**551.** `dist/index.html`

Old:

```html
<meta name="description" content="Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental.">
```

New:

```html
<meta name="description" content="Compare what you’d pay each month and at closing on your first home, your next move, a refinance or a rental, with Summit Home Loans in Kaysville, Utah.">
```

**552.** `dist/index.html`

Old:

```html
property="og:description" content="Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental."
```

New:

```html
property="og:description" content="Compare what you’d pay each month and at closing on your first home, your next move, a refinance or a rental, with Summit Home Loans in Kaysville, Utah."
```

**553.** `dist/index.html`

Old:

```html
twitter:description" content="Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental."
```

New:

```html
twitter:description" content="Compare what you’d pay each month and at closing on your first home, your next move, a refinance or a rental, with Summit Home Loans in Kaysville, Utah."
```

**554.** `dist/mortgage-rates/index.html`

Old:

```html
<h1 id="rates-title">Customize your live rate quote</h1>
```

New:

```html
<h1 id="rates-title">Compare your mortgage options</h1>
```

**555.** `dist/mortgage-rates/index.html`

Old:

```html
"name":"Customize your live rate quote"
```

New:

```html
"name":"Compare your mortgage options"
```

**556.** `dist/mortgage-rates/index.html`

Old:

```html
<p>There’s a lot that goes into finding the right rate. You should be able to get a real quote you can use to start looking at homes, without jumping through hoops. Tell us a little about the loan, and we’ll compare up to three options so you can see the rate, APR and monthly payment for each.</p>
```

New:

```html
<p>A rate tells you little until you see the points and APR that come with it. Tell us a little about the loan, and we’ll lay out up to three options with the rate, APR and monthly payment for each. For pricing on your own loan, call us.</p>
```

**557.** `dist/mortgage-rates/index.html`

Old:

```html
<label>Estimated FICO score
```

New:

```html
<label>Estimated credit score
```

**558.** `dist/home-buying-guide/index.html`

Old:

```html
<a href="/quote-review/">Review my quote</a>
```

New:

```html
<a href="/quote-review/">Go over my quote</a>
```

**559.** `dist/refinance/index.html`

Old:

```html
<p><a href="/quote-review/">Review my quote</a></p>
```

New:

```html
<p><a href="/quote-review/">Go over my quote</a></p>
```

### loans (79)

**563.** `dist/index.html`

Old:

```html
"description":"Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental."
```

New:

```html
"description":"Compare monthly payments and cash to close with Summit Home Loans in Kaysville, Utah, for a first home, a move-up, a refinance or a rental."
```

**564.** `dist/index.html`

Old:

```html
<a href="/first-time-buyers/">Estimate up-front costs</a>
```

New:

```html
<a href="/first-time-buyers/">Estimate my upfront costs</a>
```

**565.** `dist/index.html`

Old:

```html
<span>Compare the three ways to move</span>
```

New:

```html
<span>Compare ways to move</span>
```

**567.** `dist/index.html`

Old:

```html
href="/buy-before-you-sell/">Compare ways to buy and sell</a>
```

New:

```html
href="/buy-before-you-sell/">Compare ways to move</a>
```

**569.** `dist/first-time-buyers/index.html`

Old:

```html
<h2>Talk through your first purchase</h2><p>Have a price range or a listing in mind? We can help you work out what to budget for and what to ask before you make an offer.</p>
```

New:

```html
<h2>Have a listing in mind?</h2><p>Call with a price range or an address. We’ll help you work out what to budget for and what to ask before you make an offer.</p>
```

**570.** `dist/first-time-buyers/index.html`

Old:

```html
compare what you’d bring to closing, what you’d pay each month, and what you’d have left after the move.</p>
```

New:

```html
compare what you’d bring to closing and what you’d pay each month.</p>
```

**571.** `dist/first-time-buyers/index.html`

Old:

```html
Leave some room for repairs and the rest of your budget.</p>
```

New:

```html
Leave room for the rest of your budget.</p>
```

**573.** `dist/mortgage-rates/index.html`

Old:

```html
<p>Want to talk it through? Call a local Summit advisor for help with loan options and pricing.</p>
```

New:

```html
<p>Questions about a loan option or pricing? Call a local Summit advisor.</p>
```

**574.** `dist/home-buying-guide/index.html`

Old:

```html
<a href="/first-time-buyers/">Estimate up-front costs</a>
```

New:

```html
<a href="/first-time-buyers/">Estimate my upfront costs</a>
```

**575.** `dist/home-plan/index.html`

Old:

```html
>Ready to talk it through?</h2>
```

New:

```html
>Want us to look at your plan?</h2>
```

**577.** `dist/learn/buying-a-home-with-a-well-in-utah/index.html`

Old:

```html
<h2 id="next-title">Talk through a rural property</h2>
```

New:

```html
<h2 id="next-title">Looking at a home with a well?</h2>
```

**578.** `dist/refinance/index.html`

Old:

```html
<h2>Who this loan may fit</h2><p>Consider a refinance if the new loan would solve a specific problem at a cost you’re willing to pay. A smaller monthly payment isn’t proof that you’ll spend less overall, especially if you’re starting a longer term again.</p>
```

New:

```html
<h2>Is a refinance worth it for you?</h2><p>Consider a refinance if the new loan would solve a specific problem at a cost you’re willing to pay.</p>
```

**579.** `dist/refinance/index.html`

Old:

```html
<p>Ask about a term closer to the years you have left. Compare the payment, total interest, and what you’d still owe when you expect to sell or refinance again.</p>
```

New:

```html
<p>Ask about a term closer to the years you have left, then compare total interest as well as the payment.</p>
```

**580.** `dist/refinance/index.html`

Old:

```html
A longer term can lower your monthly payment even if you’ll spend more in interest. Compare payments and balances over the time you expect to keep the loan.</p>
```

New:

```html
A longer term can lower your monthly payment even if you’ll spend more in interest.</p>
```

**581.** `dist/refinance/index.html`

Old:

```html
<h2>How Summit can help</h2><p>We’ll put your current loan next to the refinance and show the new balance, costs, payment and estimated break-even. If you want to use equity, we’ll talk through the cost of replacing your first mortgage versus keeping it and looking at a separate equity option.</p>
```

New:

```html
<h2>What we’ll show you</h2><p>We’ll put your current loan next to the refinance and show the new balance, costs, payment and estimated break-even.</p>
```

**582.** `dist/refinance/index.html`

Old:

```html
<p>Bring your latest mortgage statement, estimated home value, what you want to change and how long you expect to keep this mortgage. If you need cash, bring the amount and ask what it would cost to replace your whole loan.</p>
```

New:

```html
<p>Bring your latest mortgage statement, estimated home value, what you want to change, how long you expect to keep this mortgage and, if you need cash, the amount.</p>
```

**583.** `dist/reverse-mortgage/index.html`

Old:

```html
<dd>The loan is generally due when the last borrower sells, moves out for good or dies. Interest and mortgage insurance are added to the balance each month.</dd>
```

New:

```html
<dd>The loan is generally due when the last borrower sells, moves out for good or dies.</dd>
```

**584.** `dist/reverse-mortgage/index.html`

Old:

```html
<h2>Who this loan may fit</h2><p>A Home Equity
```

New:

```html
<h2>Can you get a reverse mortgage?</h2><p>A Home Equity
```

**585.** `dist/reverse-mortgage/index.html`

Old:

```html
<div><dt>Know which bills stay yours</dt><dd>A HECM doesn’t require regular principal-and-interest payments while you meet the terms. You still have to pay property taxes and required insurance, keep the property in good repair and use it as your principal residence.</dd></div>
```

New:

```html
<div><dt>What you don’t pay each month</dt><dd>A HECM doesn’t require regular principal-and-interest payments while you meet the terms: live in the home as your principal residence, keep it in good repair and stay current on property taxes and required insurance.</dd></div>
```

**586.** `dist/reverse-mortgage/index.html`

Old:

```html
<div><dt>Review the plan with anyone who lives with you</dt><dd>A reverse mortgage generally becomes due after a sale, a move out of the home or the borrower’s death. Rules for a co-borrower or eligible non-borrowing spouse can affect timing. Check how that applies to your household.</dd></div>
```

New:

```html
<div><dt>Review the plan with anyone who lives with you</dt><dd>Go over it with a co-borrower, spouse or anyone else in the home before you apply. The due-date and non-borrowing spouse rules above affect them too.</dd></div>
```

**587.** `dist/reverse-mortgage/index.html`

Old:

```html
<p>No. You retain title and use the home as collateral. Failing to keep up with the loan obligations, including taxes and required insurance, can put the home at risk.</p>
```

New:

```html
<p>No. The home stays in your name, and the loan uses it as collateral. Falling behind on the loan terms, including taxes and required insurance, can put the home at risk.</p>
```

**588.** `dist/reverse-mortgage/index.html`

Old:

```html
<h2>How Summit can help</h2><p>We’ll walk through
```

New:

```html
<h2>What we’ll go over with you</h2><p>We’ll walk through
```

**589.** `dist/reverse-mortgage/index.html`

Old:

```html
<a href="#reverse-request">Send us your question</a>
```

New:

```html
<a href="#reverse-request">Ask your question</a>
```

**590.** `dist/va-home-loans/index.html`

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Can you use your VA benefit?</h2>
```

**591.** `dist/va-home-loans/index.html`

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>What we’ll check for you</h2>
```

**592.** `dist/mortgage-loans/conventional-loans/index.html`

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is conventional your starting point?</h2>
```

**593.** `dist/mortgage-loans/conventional-loans/index.html`

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>What we’ll compare for you</h2>
```

**594.** `dist/mortgage-loans/fha-loans/index.html`

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is FHA a fit for you and the home?</h2>
```

**595.** `dist/mortgage-loans/fha-loans/index.html`

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>FHA and conventional, side by side</h2>
```

**596.** `dist/mortgage-loans/usda-loans/index.html`

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Do you and the home qualify for USDA?</h2>
```

**597.** `dist/mortgage-loans/usda-loans/index.html`

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>What we’ll check first</h2>
```

**598.** `dist/mortgage-loans/jumbo-loans/index.html`

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is your loan a jumbo?</h2>
```

**599.** `dist/mortgage-loans/jumbo-loans/index.html`

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>How we’ll compare lenders</h2>
```

**600.** `dist/mortgage-loans/high-balance-loans/index.html`

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is your loan in the high-balance range?</h2>
```

**601.** `dist/mortgage-loans/high-balance-loans/index.html`

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>What we’ll check for your county</h2>
```

**602.** `dist/mortgage-loans/construction-loans/index.html`

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Are you building a home?</h2>
```

**603.** `dist/mortgage-loans/construction-loans/index.html`

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Where to start with us</h2>
```

**604.** `dist/mortgage-loans/doctor-loans/index.html`

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is a physician loan worth a look?</h2>
```

**605.** `dist/mortgage-loans/doctor-loans/index.html`

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Physician loan or conventional?</h2>
```

**606.** `dist/mortgage-loans/commercial-loans/index.html`

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>What kind of property are you financing?</h2>
```

**607.** `dist/mortgage-loans/commercial-loans/index.html`

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Where to send your request</h2>
```

**608.** `dist/mortgage-loans/more/index.html`

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Does your situation need a different loan?</h2>
```

**609.** `dist/mortgage-loans/more/index.html`

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>How to get started</h2>
```

**614.** `dist/loan-options/index.html`

Old:

```html
<h1>Mortgage loan options</h1><p>Compare the loan options Summit can help you explore. See who each may fit, what to bring, and which costs to compare before you decide.</p>
```

New:

```html
<h1>Mortgage loan options</h1><p>Match a loan to your down payment, your credit and the property. Each page shows what the loan is for, what it costs up front and each month, and what to bring when you call.</p>
```

**616.** `dist/loan-options/index.html`

Old:

```html
<p>You don’t need 20% down to look at a conventional mortgage. The more useful question is whether putting down more saves enough each month to justify tying up more cash.</p></a>
```

New:

```html
<p>A baseline to compare other loans against. You don’t need 20% down; the question is how much to put down.</p></a>
```

**617.** `dist/loan-options/index.html`

Old:

```html
<p>FHA is worth comparing if a bigger down payment is holding you back or your credit makes a conventional loan harder to qualify for. FHA allows a smaller down payment than many buyers expect, and HUD sets the minimum based on your credit score.</p></a>
```

New:

```html
<p>For a smaller down payment, or credit that makes conventional harder. You don’t have to be a first-time buyer.</p></a>
```

**618.** `dist/loan-options/index.html`

Old:

```html
<p>If you’ve served or may qualify as a surviving spouse, check your VA benefit before choosing a loan. A VA-backed purchase can often work with no down payment and no monthly mortgage insurance.</p></a>
```

New:

```html
<p>For buyers who qualify through military service or as an eligible surviving spouse. Often no down payment.</p></a>
```

**619.** `dist/loan-options/index.html`

Old:

```html
<p>If you’re looking beyond the city, check the exact address before assuming you need a big down payment. USDA’s guaranteed loan program can offer no-down-payment financing for eligible households and homes.</p></a>
```

New:

```html
<p>For a home in a USDA-eligible area when your household income fits. Can mean no down payment.</p></a>
```

**620.** `dist/loan-options/index.html`

Old:

```html
<p>If you need to borrow more than the national baseline, you may still be able to use a conforming loan. The county, number of units and amount you’ll borrow determine where to start.</p></a>
```

New:

```html
<p>For a loan above the national baseline but within your county’s higher conforming limit.</p></a>
```

**621.** `dist/loan-options/index.html`

Old:

```html
<p>When you need to borrow more than the conforming limit for the property, you’re in jumbo territory. The differences between lenders can matter as much as the headline rate.</p></a>
```

New:

```html
<p>For a loan above the conforming limit for the property. Compare lenders, not just the rate.</p></a>
```

**622.** `dist/loan-options/index.html`

Old:

```html
<p>If you’re buying a lot and hiring a builder, work out how the build gets paid for and what the mortgage looks like when you move in. The two stages have different costs and deadlines.</p></a>
```

New:

```html
<p>For building on a lot with a builder: how the build gets paid for, then the mortgage after you move in.</p></a>
```

**623.** `dist/loan-options/index.html`

Old:

```html
<p>Starting residency, moving for a new role, or buying before the first paycheck? Some lenders have a physician mortgage. Ask how your start date and student loans affect both that option and a conventional mortgage.</p></a>
```

New:

```html
<p>For residents, fellows and practicing clinicians, especially with a new contract or student loans.</p></a>
```

**624.** `dist/loan-options/index.html`

Old:

```html
<p>Buying a building for your business and buying one for its rental income are different deals. Start with who will occupy the property, how it will be paid for, and when the money needs to be in place.</p></a>
```

New:

```html
<p>For business, mixed-use and five-plus-unit properties, through our commercial partner BluRidge Funding.</p></a>
```

**625.** `dist/loan-options/index.html`

Old:

```html
<p>Buying a rental, changing homes before a sale, or qualifying with income from your own business each calls for a different conversation. Start with the situation so you can compare the financing that addresses it.</p></a>
```

New:

```html
<p>For rentals, self-employed income and short-term loans with a clear plan to repay.</p></a>
```

**626.** `dist/loan-options/index.html`

Old:

```html
<p>Start with what you want to change: your monthly payment, how soon you’ll be done paying, or how much equity you need to use. Then compare the new loan with keeping the one you have.</p></a>
```

New:

```html
<p>Change your payment, your payoff date or how much equity you use, measured against keeping your current loan.</p></a>
```

**627.** `dist/loan-options/index.html`

Old:

```html
<p>If you want to stay in your home but need room in your monthly budget, a reverse mortgage is one way to use equity. Start by looking at what it costs, which bills you’d still pay and the effect on your equity over time.</p></a>
```

New:

```html
<p>For homeowners 62 and older who want to stay in their home and use equity. See the costs, the bills you keep and how the balance grows.</p></a>
```

**628.** `dist/invest/index.html`

Old:

```html
<p class="j-lead">Whether it’s your first rental or your next one, run the property numbers before you talk loan terms. Check what’s left after mortgage payments and operating costs, then ask what rent a lender can use to qualify you.</p><div class="j-buttons"><a class="atlas-button lime" href="#rental-numbers">Run through the numbers</a>
```

New:

```html
<p class="j-lead">Before you look at loan terms, check what’s left each month after the mortgage and operating costs.</p><div class="j-buttons"><a class="atlas-button lime" href="#rental-numbers">Run my numbers</a>
```

**629.** `dist/invest/index.html`

Old:

```html
Then run the numbers again with a vacancy or a repair.</p>
```

New:

```html
Then check it again with a vacancy or a repair.</p>
```

**630.** `dist/invest/index.html`

Old:

```html
<li><strong>Discuss how you plan to use the property</strong><p>Tell your lender whether you’ll occupy one unit or rent out the whole property, and whether it’s a long-term rental or a short-term rental. That helps them identify what financing to compare.</p></li>
```

New:

```html
<li><strong>Tell us how you’ll use the property</strong><p>Let us know whether you’ll live in one unit or rent out the whole property, and whether it’s a long-term or short-term rental. That tells us which financing to compare.</p></li>
```

**631.** `dist/invest/index.html`

Old:

```html
<p>For a one- to four-unit rental, start with the price, expected rent and how you plan to use the property. We’ll talk through what we need to check before you rely on the numbers.</p>
```

New:

```html
<p>Call with the price and expected rent on a one- to four-unit rental. We’ll tell you what we’d need to verify before you count on that rent.</p>
```

**632.** `dist/buy-before-you-sell/index.html`

Old:

```html
We couldn’t open the announcement itself, so we haven’t confirmed when lenders must start using these rules.
```

New:

```html
We haven’t confirmed when lenders must start using these rules, so ask us which rules apply to your loan.
```

**633.** `dist/buy-before-you-sell/index.html`

Old:

```html
<h3>Trade-offs in plain words</h3>
```

New:

```html
<h3>What you give up with each option</h3>
```

**634.** `dist/buy-before-you-sell/index.html`

Old:

```html
<h2>Bring both homes into the conversation</h2><p>Have your current mortgage balance, a rough sale price and the target price of your next home handy. We can talk through what to verify before you make an offer.</p>
```

New:

```html
<h2>Before you make an offer on the next home</h2><p>Have your current mortgage balance, a rough sale price and the target price of your next home handy. We’ll tell you what to verify on both homes first.</p>
```

**635.** `dist/learn/index.html`

Old:

```html
href="/buy-before-you-sell/#overlap">Compare my options</a>
```

New:

```html
href="/buy-before-you-sell/#overlap">Compare ways to move</a>
```

**636.** `dist/learn/buying-before-you-sell/index.html`

Old:

```html
href="/buy-before-you-sell/#overlap">Compare my options</a>
```

New:

```html
href="/buy-before-you-sell/#overlap">Compare ways to move</a>
```

**637.** `dist/learn/keeping-your-home-as-a-rental/index.html`

Old:

```html
href="/buy-before-you-sell/#overlap">Compare my options</a>
```

New:

```html
href="/buy-before-you-sell/#overlap">Compare ways to move</a>
```

**638.** `dist/buyer-prep/index.html`

Old:

```html
>Compare buying and selling timelines</a>
```

New:

```html
>Compare ways to move</a>
```

**639.** `dist/buyer-resources/index.html`

Old:

```html
>Compare move-up options</a>
```

New:

```html
>Compare ways to move</a>
```

**640.** `dist/home-buying-guide/index.html`

Old:

```html
Ask your lender what you qualify for before committing to an offer."
```

New:

```html
Ask us what you qualify for before you make an offer."
```

**641.** `dist/home-buying-guide/index.html`

Old:

```html
Ask your lender what you qualify for before committing to an offer.</p><a href="/buy-before-you-sell/">Compare my options</a>
```

New:

```html
Ask us what you qualify for before you make an offer.</p><a href="/buy-before-you-sell/">Compare ways to move</a>
```

**642.** `dist/home-buying-guide/index.html`

Old:

```html
"text":"Send your lender the signed contract and confirm your deadlines with your agent. Arrange your inspection and shop for homeowners insurance. Your lender will tell you what they still need and how to send it securely.
```

New:

```html
"text":"Send us the signed contract and confirm your deadlines with your agent. Arrange your inspection and shop for homeowners insurance. We’ll tell you what we still need and how to send it securely.
```

**643.** `dist/home-buying-guide/index.html`

Old:

```html
<p>Send your lender the signed contract and confirm your deadlines with your agent. Arrange your inspection and shop for homeowners insurance. Your lender will tell you what they still need and how to send it securely.
```

New:

```html
<p>Send us the signed contract and confirm your deadlines with your agent. Arrange your inspection and shop for homeowners insurance. We’ll tell you what we still need and how to send it securely.
```

**644.** `dist/home-buying-guide/index.html`

Old:

```html
<h2 id="process-title">How we’ll get you to closing</h2>
```

New:

```html
<h2 id="process-title">Your steps to closing</h2>
```

**645.** `dist/home-buying-guide/index.html`

Old:

```html
<a href="/affordability/">Build your homeownership budget</a>
```

New:

```html
<a href="/affordability/">Build my budget</a>
```

**646.** `dist/buy/index.html`

Old:

```html
<h1>Buying a home</h1><p>Find out how much you can put toward a home, what you’ll need at closing, and when you’ll want financing in place.</p>
```

New:

```html
<h1>What do you need to buy a home?</h1><p>Know what you can put toward a home, what you’ll need at closing and when to have financing in place.</p>
```

**647.** `dist/mortgage-loans/doctor-loans/index.html`

Old:

```html
Ask a lender to compare those requirements against the physician program for your contract and closing dates."
```

New:

```html
Ask us to compare those requirements with the physician program for your contract and closing dates."
```

**648.** `dist/mortgage-loans/doctor-loans/index.html`

Old:

```html
Ask a lender to compare those requirements against the physician program for your contract and closing dates.</p>
```

New:

```html
Ask us to compare those requirements with the physician program for your contract and closing dates.</p>
```

**651.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html`

Old:

```html
<p>Ask your lender for a realistic appraisal order-to-report time
```

New:

```html
<p>Ask us for a realistic appraisal order-to-report time
```

**652.** `dist/learn/va-loans-hill-air-force-base/index.html`

Old:

```html
your lender can often pull it.</li>
```

New:

```html
we can often pull it for you.</li>
```

### realtors (35)

**654.** `dist/realtors/index.html`

Old:

```html
<dt><a class="atlas-button" href="/realtors/sign-in/">Realtor sign-in</a></dt><dd>How agent sign-in works: your Summit agent account for saved tool work, and the ARIVE agent portal for your buyers’ loan status. They’re separate sign-ins.</dd>
```

New:

```html
<dt><a class="atlas-button" href="/realtors/sign-in/">Sign in</a></dt><dd>Check your buyers’ loan status in the ARIVE agent portal. Summit agent accounts for saving tool work are opening soon.</dd>
```

**655.** `dist/realtors/index.html`

Old:

```html
<a class="atlas-button" href="/realtors/appraisal-prep/">Appraisal prep tool</a>
```

New:

```html
<a class="atlas-button" href="/realtors/appraisal-prep/">Prep for an appraisal</a>
```

**656.** `dist/realtors/index.html`

Old:

```html
<a class="atlas-button" href="/realtors/events/">Trainings for agents</a>
```

New:

```html
<a class="atlas-button" href="/realtors/events/">Realtor trainings</a>
```

**657.** `dist/realtors/index.html`

Old:

```html
<title>Resources for real estate agents | Summit
```

New:

```html
<title>Realtor resources | Summit
```

**658.** `dist/realtors/index.html`

Old:

```html
<meta property="og:title" content="Resources for real estate agents">
```

New:

```html
<meta property="og:title" content="Realtor resources">
```

**659.** `dist/realtors/index.html`

Old:

```html
<meta name="twitter:title" content="Resources for real estate agents">
```

New:

```html
<meta name="twitter:title" content="Realtor resources">
```

**660.** `dist/realtors/index.html`

Old:

```html
"name":"Resources for real estate agents | Summit
```

New:

```html
"name":"Realtor resources | Summit
```

**661.** `dist/realtors/sign-in/index.html`

Old:

```html
<p>There’s no single sign-in for agents. Your Summit agent account holds the work you save in Summit’s agent tools. Your buyers’ loan status is in ARIVE, which has its own sign-in. Signing in to one doesn’t sign you in to the other.</p>
```

New:

```html
<p>Agents have separate sign-ins. Your Summit agent account holds the work you save in Summit’s agent tools. Your buyers’ loan status is in ARIVE, which has its own sign-in.</p>
```

**662.** `dist/realtors/sign-in/index.html`

Old:

```html
<p>Summit agent accounts are opening soon. Here’s how they’ll work.</p>
```

New:

```html
<p>Here’s how your Summit agent account will work once it opens.</p>
```

**663.** `dist/realtors/sign-in/index.html`

Old:

```html
<li><strong>Summit sets up your agent account.</strong> There’s no sign-up form. Call
```

New:

```html
<li><strong>Summit sets up your agent account.</strong> Call
```

**664.** `dist/realtors/sign-in/index.html`

Old:

```html
    <li><strong>Use your saved work.</strong> Appraisal prep packets you save to your account are there the next time you sign in, and only you can see them.</li>
    <li><strong>Check a buyer’s loan in ARIVE.</strong> Use the ARIVE password from your ARIVE email invitation. Your Summit account password won’t work there.</li>
```

New:

```html
    <li><strong>Use your saved work.</strong> Appraisal prep packets you save to your account are there the next time you sign in, and only you can see them.</li>
```

**665.** `dist/realtors/sign-in/index.html`

Old:

```html
<li>Accounts are set up by Summit. No self sign-up.</li>
        <li>Forgot your password?
```

New:

```html
<li>Forgot your password?
```

**666.** `dist/realtors/sign-in/index.html`

Old:

```html
<p>See your buyers’ Summit loans and upload documents for them. Separate ARIVE sign-in.</p>
```

New:

```html
<p>See your buyers’ Summit loans and upload documents for them.</p>
```

**667.** `dist/realtors/sign-in/index.html`

Old:

```html
<li>Use the email invitation to set your password.</li>
        <li>You’ll see the loans you’ve been given access to and can upload documents for them.</li>
```

New:

```html
<li>Use the email invitation to set your password.</li>
```

**668.** `dist/realtors/sign-in/index.html`

Old:

```html
<p>Education, materials, training and tools to help you grow your business and create more opportunity with your clients and contacts.</p>
```

New:

```html
<p>Education, training, materials and tools to use with your clients. LoanBaseCamp has its own sign-in.</p>
```

**669.** `dist/realtors/events/index.html`

Old:

```html
<h1>Trainings for real estate agents</h1>
```

New:

```html
<h1>Realtor trainings</h1>
```

**670.** `dist/realtors/events/index.html`

Old:

```html
<li><a href="/realtors/training/">Training materials</a></li>
```

New:

```html
<li><a href="/realtors/training/">Training slides and videos</a></li>
```

**671.** `dist/realtors/events/index.html`

Old:

```html
#register">Details and registration<span class="rev-vh">: Buy before
```

New:

```html
#register">Register<span class="rev-vh">: Buy before
```

**672.** `dist/realtors/events/index.html`

Old:

```html
#register">Details and registration<span class="rev-vh">: First-time
```

New:

```html
#register">Register<span class="rev-vh">: First-time
```

**675.** `dist/realtors/training/index.html`

Old:

```html
Oct. 15, 2026 · A Summit loan officer
```

New:

```html
October 15, 2026 · A Summit loan officer
```

**676.** `dist/realtors/training/index.html`

Old:

```html
<title>Realtor training materials |
```

New:

```html
<title>Realtor training slides and videos |
```

**677.** `dist/realtors/training/index.html`

Old:

```html
og:title" content="Realtor training materials"
```

New:

```html
og:title" content="Realtor training slides and videos"
```

**678.** `dist/realtors/training/index.html`

Old:

```html
twitter:title" content="Realtor training materials"
```

New:

```html
twitter:title" content="Realtor training slides and videos"
```

**679.** `dist/realtors/qr-sheet/index.html`

Old:

```html
href="/realtors/events/">Trainings for agents</a>
```

New:

```html
href="/realtors/events/">Realtor trainings</a>
```

**680.** `dist/realtors/events/sample-buy-before-you-sell-2027-01/index.html`

Old:

```html
<a class="crumb" href="/realtors/events/">Trainings for agents</a>
```

New:

```html
<a class="crumb" href="/realtors/events/">Realtor trainings</a>
```

**681.** `dist/realtors/events/sample-first-time-buyer-cash-2027-02/index.html`

Old:

```html
<a class="crumb" href="/realtors/events/">Trainings for agents</a>
```

New:

```html
<a class="crumb" href="/realtors/events/">Realtor trainings</a>
```

**682.** `dist/realtors/events/sample-reading-the-loan-estimate/index.html`

Old:

```html
<a class="crumb" href="/realtors/events/">Trainings for agents</a>
```

New:

```html
<a class="crumb" href="/realtors/events/">Realtor trainings</a>
```

**683.** `dist/realtors/training/sample-bridge-loans-explained/index.html`

Old:

```html
<a class="crumb" href="/realtors/training/">Training materials</a>
```

New:

```html
<a class="crumb" href="/realtors/training/">Training slides and videos</a>
```

**684.** `dist/realtors/training/sample-reading-the-loan-estimate/index.html`

Old:

```html
<a class="crumb" href="/realtors/training/">Training materials</a>
```

New:

```html
<a class="crumb" href="/realtors/training/">Training slides and videos</a>
```

**685.** `dist/realtors/training/sample-bridge-loans-explained/index.html`

Old:

```html
<dd>Oct. 15, 2026</dd>
```

New:

```html
<dd>October 15, 2026</dd>
```

**686.** `dist/realtors/training/sample-reading-the-loan-estimate/index.html`

Old:

```html
<dd>Nov. 12, 2026</dd>
```

New:

```html
<dd>November 12, 2026</dd>
```

**687.** `dist/realtors/training/sample-bridge-loans-explained/index.html`

Old:

```html
<button type="submit" class="whole-action">Show the downloads</button>
```

New:

```html
<button type="submit" class="whole-action">Get the slides</button>
```

**688.** `dist/realtors/training/sample-reading-the-loan-estimate/index.html`

Old:

```html
<button type="submit" class="whole-action">Show the downloads</button>
```

New:

```html
<button type="submit" class="whole-action">Get the slides</button>
```

**689.** `dist/realtors/events/sample-first-time-buyer-cash-2027-02/index.html`

Old:

```html
how Utah down payment assistance programs fit in.</p><p>We email the meeting link after you register.</p>
```

New:

```html
how Utah down payment assistance programs fit in.</p>
```

**690.** `dist/realtors/events/sample-buy-before-you-sell-2027-01/index.html`

Old:

```html
<p>Move-up buyers often ask whether they can buy the next home before the current one sells. We compare selling first, a contingent offer and buying first with a bridge loan or HELOC, using the timelines you see in Davis and Weber County deals.</p><p>You’ll leave with the questions to ask a seller’s agent and the documents a buyer needs ready.</p>
```

New:

```html
<p>You’ll leave with the questions to ask a seller’s agent and the documents a buyer needs ready. We work through each option, plus a HELOC on the current home, using the timelines you see in Davis and Weber County deals.</p>
```

### team_member (45)

**691.** `dist/team_member/james-blood/index.html`

Old:

```html
>Email James</a>
```

New:

```html
>Email Summit</a>
```

**692.** `dist/team_member/alan-blood/index.html`

Old:

```html
In 30 years of mortgage lending, I’ve helped thousands of families buy homes, refinance, and invest in real estate. I'll explain what your options actually cost, take care of the details, and help you decide what makes sense for you.
```

New:

```html
I’ve helped thousands of families buy homes, refinance, and invest in real estate. I’ll show you what each option costs at closing and each month, help you decide what fits, and take care of the details.
```

**693.** `dist/team_member/alan-blood/index.html`

Old:

```html
<p>Email the Summit team with your question for Alan.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Alan.</p>
```

**694.** `dist/team_member/alan-blood/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**695.** `dist/team_member/brandt-bennett/index.html`

Old:

```html
<p>Email the Summit team with your question for Brandt.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Brandt.</p>
```

**696.** `dist/team_member/brandt-bennett/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**697.** `dist/team_member/brayden-chilcote/index.html`

Old:

```html
<p>Email Brayden with your mortgage question.</p>
```

New:

```html
<p>Send your question straight to Brayden.</p>
```

**698.** `dist/team_member/brayden-chilcote/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**699.** `dist/team_member/carol-roth/index.html`

Old:

```html
<p>Email the Summit team with your question for Carol.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Carol.</p>
```

**700.** `dist/team_member/carol-roth/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**701.** `dist/team_member/christian-hall/index.html`

Old:

```html
<p>Email the Summit team with your question for Christian.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Christian.</p>
```

**702.** `dist/team_member/christian-hall/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**703.** `dist/team_member/colleen-ford/index.html`

Old:

```html
<p>Email the Summit team with your question for Colleen.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Colleen.</p>
```

**704.** `dist/team_member/colleen-ford/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**705.** `dist/team_member/dane-langpap/index.html`

Old:

```html
<p>Email the Summit team with your question for Dane.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Dane.</p>
```

**706.** `dist/team_member/dane-langpap/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**707.** `dist/team_member/daniel-bui/index.html`

Old:

```html
<p>Email the Summit team with your question for Daniel.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Daniel.</p>
```

**708.** `dist/team_member/daniel-bui/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**709.** `dist/team_member/david-boyd/index.html`

Old:

```html
<p>Email the Summit team with your question for David Boyd.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for David Boyd.</p>
```

**710.** `dist/team_member/david-boyd/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**711.** `dist/team_member/david-luna/index.html`

Old:

```html
<p>Email the Summit team with your question for David Luna.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for David Luna.</p>
```

**712.** `dist/team_member/david-luna/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**713.** `dist/team_member/dillan-lewis/index.html`

Old:

```html
<p>Email Dillan with your mortgage question.</p>
```

New:

```html
<p>Send your question straight to Dillan.</p>
```

**714.** `dist/team_member/dillan-lewis/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**715.** `dist/team_member/hunter-roybal/index.html`

Old:

```html
<p>Email Hunter with your mortgage question.</p>
```

New:

```html
<p>Send your question straight to Hunter.</p>
```

**716.** `dist/team_member/hunter-roybal/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**717.** `dist/team_member/james-blood/index.html`

Old:

```html
<p>Email the Summit team with your question for James.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for James.</p>
```

**718.** `dist/team_member/jill-hardman/index.html`

Old:

```html
<p>Email Jill with your mortgage question.</p>
```

New:

```html
<p>Send your question straight to Jill.</p>
```

**719.** `dist/team_member/jill-hardman/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**720.** `dist/team_member/kelly-sansom/index.html`

Old:

```html
<p>Email the Summit team with your question for Kelly.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Kelly.</p>
```

**721.** `dist/team_member/kelly-sansom/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**722.** `dist/team_member/levi-oconnor/index.html`

Old:

```html
<p>Email the Summit team with your question for Levi.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Levi.</p>
```

**723.** `dist/team_member/levi-oconnor/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**724.** `dist/team_member/lynette-blood/index.html`

Old:

```html
<p>Email the Summit team with your question for Lynette.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Lynette.</p>
```

**725.** `dist/team_member/lynette-blood/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**726.** `dist/team_member/marissa-dansie/index.html`

Old:

```html
<p>Email the Summit team with your question for Marissa.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Marissa.</p>
```

**727.** `dist/team_member/marissa-dansie/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**728.** `dist/team_member/mckenzie-fredrickson/index.html`

Old:

```html
<p>Email McKenzie with your mortgage question.</p>
```

New:

```html
<p>Send your question straight to McKenzie.</p>
```

**729.** `dist/team_member/mckenzie-fredrickson/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**730.** `dist/team_member/natalia-rose/index.html`

Old:

```html
<p>Email the Summit team with your question for Natalia.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Natalia.</p>
```

**731.** `dist/team_member/natalia-rose/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**732.** `dist/team_member/ridge-lewis/index.html`

Old:

```html
<p>Email Ridge with your mortgage question.</p>
```

New:

```html
<p>Send your question straight to Ridge.</p>
```

**733.** `dist/team_member/ridge-lewis/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

**734.** `dist/team_member/tonya-allen/index.html`

Old:

```html
<p>Email the Summit team with your question for Tonya.</p>
```

New:

```html
<p>Send your question to the Summit team, marked for Tonya.</p>
```

**735.** `dist/team_member/tonya-allen/index.html`

Old:

```html
<p>Call us to choose a time for a phone call or a visit at our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call to set a time</a>
```

New:

```html
<p>Call and choose a time to talk by phone or visit our Kaysville office.</p>
                <a class="atlas-button" href="tel:+18018558535">Call 801-855-8535</a>
```

### mortgage-loans (20)

**737.** `dist/mortgage-loans/commercial-loans/index.html`

Old:

```html
SBA 504 focuses on major fixed assets and isn’t a program for passive rental investment.
```

New:

```html
SBA 504 focuses on major fixed assets.
```

**738.** `dist/mortgage-loans/commercial-loans/index.html`

Old:

```html
<p>Buying for your operating business is different from buying solely to collect rent. SBA’s 504 program does not fund investment in rental real estate. If your business would occupy part of the property
```

New:

```html
<p>Not if you’re buying only to collect rent. SBA’s 504 program doesn’t fund investment in rental real estate. If your business would occupy part of the property
```

**739.** `dist/mortgage-loans/commercial-loans/index.html`

Old:

```html
"text":"Buying for your operating business is different from buying solely to collect rent. SBA’s 504 program does not fund investment in rental real estate. If your business
```

New:

```html
"text":"Not if you’re buying only to collect rent. SBA’s 504 program doesn’t fund investment in rental real estate. If your business
```

**740.** `dist/mortgage-loans/commercial-loans/index.html`

Old:

```html
first conversation. We can route you to BluRidge to identify what they’ll need next.</p>
```

New:

```html
first conversation. We can connect you with BluRidge Funding to find out what they’ll need next.</p>
```

**741.** `dist/mortgage-loans/commercial-loans/index.html`

Old:

```html
first conversation. We can route you to BluRidge to identify what they’ll need next."}
```

New:

```html
first conversation. We can connect you with BluRidge Funding to find out what they’ll need next."}
```

**743.** `dist/mortgage-loans/commercial-loans/index.html`

Old:

```html
<a class="atlas-button lime" href="tel:+18018558535">Call Summit</a><a href="/#rate-quote">Get my numbers</a>
```

New:

```html
<a class="atlas-button lime" href="tel:+18018558535">Call Summit</a>
```

**746.** `dist/mortgage-loans/construction-loans/index.html`

Old:

```html
<a class="atlas-button lime" href="tel:+18018558535">Call Summit</a><a href="/#rate-quote">Get my numbers</a>
```

New:

```html
<a class="atlas-button lime" href="tel:+18018558535">Call Summit</a>
```

**748.** `dist/mortgage-loans/conventional-loans/index.html`

Old:

```html
<p>No. Compare how much the payment and mortgage insurance would fall against the extra cash you’d use. Keeping money
```

New:

```html
<p>Not always. Keeping money
```

**749.** `dist/mortgage-loans/conventional-loans/index.html`

Old:

```html
"text":"No. Compare how much the payment and mortgage insurance would fall against the extra cash you’d use. Keeping money
```

New:

```html
"text":"Not always. Keeping money
```

**753.** `dist/mortgage-loans/doctor-loans/index.html`

Old:

```html
<a class="atlas-button lime" href="tel:+18018558535">Call Summit</a><a href="/#rate-quote">Get my numbers</a>
```

New:

```html
<a class="atlas-button lime" href="tel:+18018558535">Call Summit</a>
```

**754.** `dist/mortgage-loans/more/index.html`

Old:

```html
each calls for a different conversation. Start with the situation so you can compare the financing that addresses it.
```

New:

```html
each needs a different kind of loan. Compare the options for the one you’re facing.
```

**757.** `dist/mortgage-loans/more/index.html`

Old:

```html
<a class="atlas-button lime" href="tel:+18018558535">Call Summit</a><a href="/#rate-quote">Get my numbers</a>
```

New:

```html
<a class="atlas-button lime" href="tel:+18018558535">Call Summit</a>
```

**760.** `dist/mortgage-loans/jumbo-loans/index.html`

Old:

```html
you’re in jumbo territory.
```

New:

```html
it’s a jumbo loan.
```

**762.** `dist/mortgage-loans/jumbo-loans/index.html`

Old:

```html
<p>Run both options before you decide. Compare fees and monthly payments with the extra cash you’d commit, and decide how much money you want available after closing.</p>
```

New:

```html
<p>Run both options before you decide. Compare the fees and monthly payment on each with the extra cash you’d commit.</p>
```

**763.** `dist/mortgage-loans/jumbo-loans/index.html`

Old:

```html
"text":"Run both options before you decide. Compare fees and monthly payments with the extra cash you’d commit, and decide how much money you want available after closing."
```

New:

```html
"text":"Run both options before you decide. Compare the fees and monthly payment on each with the extra cash you’d commit."
```

**766.** `dist/mortgage-loans/usda-loans/index.html`

Old:

```html
<p>No. This is a home loan for an eligible primary residence. Check the address and program’s property rules.</p>
```

New:

```html
<p>No. It’s a home loan, not a farm loan. The home still has to meet the program’s property rules.</p>
```

**767.** `dist/mortgage-loans/usda-loans/index.html`

Old:

```html
"text":"No. This is a home loan for an eligible primary residence. Check the address and program’s property rules."
```

New:

```html
"text":"No. It’s a home loan, not a farm loan. The home still has to meet the program’s property rules."
```

**768.** `dist/mortgage-loans/usda-loans/index.html`

Old:

```html
<p>No. The guaranteed program is for a home you’ll use as your primary residence.</p>
```

New:

```html
<p>No. It’s only for the home you live in.</p>
```

**769.** `dist/mortgage-loans/usda-loans/index.html`

Old:

```html
"text":"No. The guaranteed program is for a home you’ll use as your primary residence."
```

New:

```html
"text":"No. It’s only for the home you live in."
```

**771.** `dist/mortgage-loans/usda-loans/index.html`

Old:

```html
Check both the address and income before relying on USDA financing in an offer.</p>
```

New:

```html
Talk with us before you write an offer that depends on USDA financing.</p>
```

### utah (162)

**782.** `dist/utah/bountiful/index.html`

Old:

```html
</h1><p>Bountiful incorporated in 1892. The city runs its own electric utility, so setting up power here looks different from setting it up in many nearby cities.</p>
```

New:

```html
</h1><p>Bountiful runs its own electric utility, so power, water and garbage all start with the city. You’ll also find down payment help, Davis County loan limits and property taxes below.</p>
```

**783.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Bountiful</h3><p>Bountiful incorporated in 1892. The city runs its own electric utility, so setting up power here looks different from setting it up in many nearby cities.</p>
```

New:

```html
<h3>Bountiful</h3><p>Bountiful runs its own electric utility, so power, water and garbage all start with the city.</p>
```

**784.** `dist/utah/centerville/index.html`

Old:

```html
</h1><p>Centerville incorporated in 1915. The city’s trail network includes sections of the Legacy Parkway Trail along the valley floor and the Bonneville Shoreline Trail toward the foothills.</p>
```

New:

```html
</h1><p>Centerville’s trails run from the Legacy Parkway Trail on the valley floor to the Bonneville Shoreline Trail in the foothills. Below are utility contacts, schools, down payment help and Davis County loan limits.</p>
```

**785.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Centerville</h3><p>Centerville incorporated in 1915. The city’s trail network includes sections of the Legacy Parkway Trail along the valley floor and the Bonneville Shoreline Trail toward the foothills.</p>
```

New:

```html
<h3>Centerville</h3><p>Centerville’s trails run from the Legacy Parkway Trail on the valley floor to the Bonneville Shoreline Trail in the foothills.</p>
```

**786.** `dist/utah/clearfield/index.html`

Old:

```html
</h1><p>Clearfield incorporated in 1922. It has its own FrontRunner stop and public recreation sites such as Steed Park and Steed Pond.</p>
```

New:

```html
</h1><p>Clearfield has its own FrontRunner stop, plus Steed Park and Steed Pond. Check utility setup, schools, down payment help and loan limits for a Clearfield address below.</p>
```

**787.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Clearfield</h3><p>Clearfield incorporated in 1922. It has its own FrontRunner stop and public recreation sites such as Steed Park and Steed Pond.</p>
```

New:

```html
<h3>Clearfield</h3><p>Clearfield has its own FrontRunner stop, plus Steed Park and Steed Pond.</p>
```

**788.** `dist/utah/clinton/index.html`

Old:

```html
</h1><p>Clinton became an incorporated city in 1936. Meadows Park and Trail Side Park are among the places the city maintains.</p>
```

New:

```html
</h1><p>Clinton’s utility office has setup forms for drinking water, sewer, garbage and secondary water. Meadows Park and Trail Side Park are two of the parks the city maintains.</p>
```

**789.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Clinton</h3><p>Clinton became an incorporated city in 1936. Meadows Park and Trail Side Park are among the places the city maintains.</p>
```

New:

```html
<h3>Clinton</h3><p>Clinton’s utility office has setup forms for drinking water, sewer, garbage and secondary water.</p>
```

**790.** `dist/utah/farmington/index.html`

Old:

```html
</h1><p>Farmington incorporated in 1892 and is the Davis County seat. Farmington’s FrontRunner station and the Main Street county offices are two distinct landmarks.</p>
```

New:

```html
</h1><p>Farmington is the Davis County seat, with county offices on Main Street and its own FrontRunner station. This guide covers utility setup, schools, down payment help, loan limits and property taxes.</p>
```

**791.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Farmington</h3><p>Farmington incorporated in 1892 and is the Davis County seat. Farmington’s FrontRunner station and the Main Street county offices are two distinct landmarks.</p>
```

New:

```html
<h3>Farmington</h3><p>Farmington is the Davis County seat, with county offices on Main Street and its own FrontRunner station.</p>
```

**792.** `dist/utah/fruit-heights/index.html`

Old:

```html
</h1><p>Fruit Heights incorporated in 1939. The city traces its name to orchards along Old Mountain Road, where its offices are now located.</p>
```

New:

```html
</h1><p>In Fruit Heights, the city bills drinking water, sewer and garbage, and green waste pickup is optional. Here’s who to call, plus down payment help, Davis County loan limits and property taxes.</p>
```

**793.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Fruit Heights</h3><p>Fruit Heights incorporated in 1939. The city traces its name to orchards along Old Mountain Road, where its offices are now located.</p>
```

New:

```html
<h3>Fruit Heights</h3><p>In Fruit Heights, the city bills drinking water, sewer and garbage, and green waste pickup is optional.</p>
```

**794.** `dist/utah/kaysville/index.html`

Old:

```html
</h1><p>Kaysville incorporated in 1868. Its city parks include Wilderness Park, where foothill trails and picnic areas are a short trip from town.</p>
```

New:

```html
</h1><p>Kaysville runs its own power, water and garbage, so utility setup starts with a call to the city. Down payment help, Davis County loan limits and property taxes are below too.</p>
```

**795.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Kaysville</h3><p>Kaysville incorporated in 1868. Its city parks include Wilderness Park, where foothill trails and picnic areas are a short trip from town.</p>
```

New:

```html
<h3>Kaysville</h3><p>Kaysville runs its own power, water and garbage, and Wilderness Park’s foothill trails are a short trip from town.</p>
```

**796.** `dist/utah/layton/index.html`

Old:

```html
</h1><p>Layton incorporated in 1937. The city has its own FrontRunner station and public parks including Ellison Park on the west side.</p>
```

New:

```html
</h1><p>Layton has its own FrontRunner station, and Ellison Park sits on the west side. Scroll down for utility setup, schools, down payment help and Davis County loan limits.</p>
```

**797.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Layton</h3><p>Layton incorporated in 1937. The city has its own FrontRunner station and public parks including Ellison Park on the west side.</p>
```

New:

```html
<h3>Layton</h3><p>Layton has its own FrontRunner station, and Ellison Park sits on the west side.</p>
```

**798.** `dist/utah/north-salt-lake/index.html`

Old:

```html
</h1><p>North Salt Lake incorporated in 1946. The city maintains trails in its foothills as well as parks on the valley floor.</p>
```

New:

```html
</h1><p>North Salt Lake keeps trails in its foothills and parks on the valley floor. Check who supplies water at the address, then see down payment help, loan limits and property taxes below.</p>
```

**799.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>North Salt Lake</h3><p>North Salt Lake incorporated in 1946. The city maintains trails in its foothills as well as parks on the valley floor.</p>
```

New:

```html
<h3>North Salt Lake</h3><p>North Salt Lake keeps trails in its foothills and parks on the valley floor.</p>
```

**800.** `dist/utah/south-weber/index.html`

Old:

```html
</h1><p>South Weber incorporated in 1920. Its city parks include Canyon Meadows Park on Petersen Parkway.</p>
```

New:

```html
</h1><p>South Weber’s monthly city bill includes a transportation utility fee along with water, stormwater, sewer and garbage. The rest of this guide covers down payment help, loan limits and property taxes.</p>
```

**801.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>South Weber</h3><p>South Weber incorporated in 1920. Its city parks include Canyon Meadows Park on Petersen Parkway.</p>
```

New:

```html
<h3>South Weber</h3><p>South Weber’s city bill includes a transportation utility fee, and Canyon Meadows Park is on Petersen Parkway.</p>
```

**802.** `dist/utah/sunset/index.html`

Old:

```html
</h1><p>Sunset incorporated in 1938. At Central Park on 1800 North, the city rents picnic shelters and other park space.</p>
```

New:

```html
</h1><p>Sunset publishes its utility fee schedule, so you can check city charges before you buy. Down payment help, loan limits and property taxes are further down.</p>
```

**803.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Sunset</h3><p>Sunset incorporated in 1938. At Central Park on 1800 North, the city rents picnic shelters and other park space.</p>
```

New:

```html
<h3>Sunset</h3><p>Sunset publishes its utility fee schedule, and Central Park on 1800 North has picnic shelters the city rents out.</p>
```

**804.** `dist/utah/syracuse/index.html`

Old:

```html
</h1><p>Syracuse incorporated in 1935. Jensen Nature Park provides a neighborhood walk, and the city is the gateway to the Antelope Island causeway.</p>
```

New:

```html
</h1><p>Syracuse is the gateway to the Antelope Island causeway, and Jensen Nature Park is an easy neighborhood walk. See utility setup, schools, down payment help and Davis County loan limits below.</p>
```

**805.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Syracuse</h3><p>Syracuse incorporated in 1935. Jensen Nature Park provides a neighborhood walk, and the city is the gateway to the Antelope Island causeway.</p>
```

New:

```html
<h3>Syracuse</h3><p>Syracuse is the gateway to the Antelope Island causeway, and Jensen Nature Park is an easy neighborhood walk.</p>
```

**806.** `dist/utah/west-bountiful/index.html`

Old:

```html
</h1><p>West Bountiful incorporated in 1948. City Park sits by Pages Lane next to I‑15.</p>
```

New:

```html
</h1><p>West Bountiful’s City Park sits on Pages Lane next to I-15. Use this guide for utilities, schools, down payment help and Davis County property taxes.</p>
```

**807.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>West Bountiful</h3><p>West Bountiful incorporated in 1948. City Park sits by Pages Lane next to I‑15.</p>
```

New:

```html
<h3>West Bountiful</h3><p>West Bountiful’s City Park sits on Pages Lane next to I-15.</p>
```

**808.** `dist/utah/west-point/index.html`

Old:

```html
</h1><p>West Point incorporated in 1935. Loy F. Blake Park is one of three city parks and is on North 3500 West.</p>
```

New:

```html
</h1><p>West Point starts drinking water, sewer and garbage service, and bills secondary water where it applies. Schools, down payment help, loan limits and property taxes are below.</p>
```

**809.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>West Point</h3><p>West Point incorporated in 1935. Loy F. Blake Park is one of three city parks and is on North 3500 West.</p>
```

New:

```html
<h3>West Point</h3><p>West Point bills secondary water where it applies, and Loy F. Blake Park on North 3500 West is one of three city parks.</p>
```

**810.** `dist/utah/woods-cross/index.html`

Old:

```html
</h1><p>Woods Cross incorporated in 1930. It has its own FrontRunner station and access to the Legacy Parkway Trail.</p>
```

New:

```html
</h1><p>Woods Cross has a FrontRunner station and access to the Legacy Parkway Trail. The city and the sewer district bill separately; both contacts are below, along with down payment help and loan limits.</p>
```

**811.** `dist/utah/davis-county/index.html`

Old:

```html
<h3>Woods Cross</h3><p>Woods Cross incorporated in 1930. It has its own FrontRunner station and access to the Legacy Parkway Trail.</p>
```

New:

```html
<h3>Woods Cross</h3><p>Woods Cross has a FrontRunner station and access to the Legacy Parkway Trail.</p>
```

**812.** `dist/utah/hooper/index.html`

Old:

```html
</h1><p>Hooper began as a farming community west of Ogden and incorporated as a city in 2000.</p>
```

New:

```html
</h1><p>In Hooper, west of Ogden, the city bills sewer and garbage for the addresses it covers, and Hooper Water Improvement District handles drinking water. Both contacts are here, along with down payment help and Weber County loan limits.</p>
```

**813.** `dist/utah/weber-county/index.html`

Old:

```html
<h3>Hooper</h3><p>Hooper began as a farming community west of Ogden and incorporated as a city in 2000.</p>
```

New:

```html
<h3>Hooper</h3><p>In Hooper, west of Ogden, the city bills sewer and garbage for the addresses it covers, and Hooper Water Improvement District handles drinking water.</p>
```

**814.** `dist/utah/huntsville/index.html`

Old:

```html
</h1><p>Huntsville Town was founded in 1860 and incorporated in 1924. It sits on the east side of Pineview Reservoir and is a separate municipality from Ogden Valley City.</p>
```

New:

```html
</h1><p>Huntsville Town sits on the east side of Pineview Reservoir and is separate from Ogden Valley City, so confirm which one a home is in. Then check water, irrigation, down payment help and Weber County loan limits below.</p>
```

**815.** `dist/utah/weber-county/index.html`

Old:

```html
<h3>Huntsville</h3><p>Huntsville Town was founded in 1860 and incorporated in 1924. It sits on the east side of Pineview Reservoir and is a separate municipality from Ogden Valley City.</p>
```

New:

```html
<h3>Huntsville</h3><p>Huntsville Town sits on the east side of Pineview Reservoir and is separate from Ogden Valley City.</p>
```

**816.** `dist/utah/harrisville/index.html`

Old:

```html
</h1><p>Harrisville is just north of Ogden. Its municipal history traces the community back to early Weber County settlements.</p>
```

New:

```html
</h1><p>Harrisville is just north of Ogden. Bona Vista Water Improvement District handles its drinking water and utility billing.</p>
```

**817.** `dist/utah/weber-county/index.html`

Old:

```html
<h3>Harrisville</h3><p>Harrisville is just north of Ogden. Its municipal history traces the community back to early Weber County settlements.</p>
```

New:

```html
<h3>Harrisville</h3><p>Harrisville is just north of Ogden. Bona Vista Water Improvement District handles its drinking water and utility billing.</p>
```

**818.** `dist/utah/uintah/index.html`

Old:

```html
</h1><p>Uintah is a small city in southern Weber County. Its city history follows the community’s development around the Weber River and the railroad.</p>
```

New:

```html
</h1><p>Uintah is a small city in southern Weber County near the Weber River. The city handles the utility account, including drinking water.</p>
```

**819.** `dist/utah/weber-county/index.html`

Old:

```html
<h3>Uintah</h3><p>Uintah is a small city in southern Weber County. Its city history follows the community’s development around the Weber River and the railroad.</p>
```

New:

```html
<h3>Uintah</h3><p>Uintah is a small city in southern Weber County near the Weber River. The city handles the utility account, including drinking water.</p>
```

**820.** `dist/utah/plain-city/index.html`

Old:

```html
</h1><p>Plain City developed on the western side of Weber County. The city maintains a local history archive and publishes the records of its incorporation and town boards.</p>
```

New:

```html
</h1><p>Plain City is on the western side of Weber County, and sewer charges there depend on which system serves the address.</p>
```

**821.** `dist/utah/weber-county/index.html`

Old:

```html
<h3>Plain City</h3><p>Plain City developed on the western side of Weber County. The city maintains a local history archive and publishes the records of its incorporation and town boards.</p>
```

New:

```html
<h3>Plain City</h3><p>Plain City is on the western side of Weber County, and sewer charges there depend on which system serves the address.</p>
```

**822.** `dist/utah/north-ogden/index.html`

Old:

```html
</h1><p>North Ogden lies north of Ogden at the foot of the Wasatch Mountains. Its city parks include the Barker Park area.</p>
```

New:

```html
</h1><p>North Ogden sits at the foot of the Wasatch Mountains, north of Ogden, and the city handles water, sewer and garbage billing.</p>
```

**823.** `dist/utah/weber-county/index.html`

Old:

```html
<h3>North Ogden</h3><p>North Ogden lies north of Ogden at the foot of the Wasatch Mountains. Its city parks include the Barker Park area.</p>
```

New:

```html
<h3>North Ogden</h3><p>North Ogden sits at the foot of the Wasatch Mountains, north of Ogden, and the city handles water, sewer and garbage billing.</p>
```

**824.** `dist/utah/south-ogden/index.html`

Old:

```html
</h1><p>South Ogden is a separate city immediately south of Ogden. Its municipal parks include nature trails and neighborhood recreation facilities.</p>
```

New:

```html
</h1><p>South Ogden is its own city, just south of Ogden, with nature trails in its city parks.</p>
```

**825.** `dist/utah/weber-county/index.html`

Old:

```html
<h3>South Ogden</h3><p>South Ogden is a separate city immediately south of Ogden. Its municipal parks include nature trails and neighborhood recreation facilities.</p>
```

New:

```html
<h3>South Ogden</h3><p>South Ogden is its own city, just south of Ogden, with nature trails in its city parks.</p>
```

**826.** `dist/utah/west-haven/index.html`

Old:

```html
</h1><p>West Haven sits west of Ogden in the Weber River area. The city has neighborhood parks, a trail network and a community arena.</p>
```

New:

```html
</h1><p>West Haven sits west of Ogden in the Weber River area. Its parks, trail network and community arena are worth a look on a visit.</p>
```

**827.** `dist/utah/weber-county/index.html`

Old:

```html
<h3>West Haven</h3><p>West Haven sits west of Ogden in the Weber River area. The city has neighborhood parks, a trail network and a community arena.</p>
```

New:

```html
<h3>West Haven</h3><p>West Haven sits west of Ogden in the Weber River area. Its parks, trail network and community arena are worth a look on a visit.</p>
```

**828.** `dist/utah/hyde-park/index.html`

Old:

```html
</h1><p>Hyde Park is in northern Cache Valley. If you’re comparing it with North Logan and Smithfield, drive the routes you’ll use most often before you decide between them.</p>
```

New:

```html
</h1><p>Hyde Park is in northern Cache Valley, with pickleball and basketball courts and a playground by the city offices. The city is also your first call for trash, recycling and optional green-waste pickup.</p>
```

**829.** `dist/utah/cache-county/index.html`

Old:

```html
<h3>Hyde Park</h3><p>Hyde Park is in northern Cache Valley. If you’re comparing it with North Logan and Smithfield, drive the routes you’ll use most often before you decide between them.</p>
```

New:

```html
<h3>Hyde Park</h3><p>Hyde Park is in northern Cache Valley, with pickleball and basketball courts and a playground by the city offices.</p>
```

**830.** `dist/utah/hyrum/index.html`

Old:

```html
</h1><p>Hyrum is in southern Cache Valley. Take a drive to the reservoir as well as the places you’ll go every week to see how the location works for you.</p>
```

New:

```html
</h1><p>Hyrum is in southern Cache Valley and home to Hyrum State Park. Start with the city for your utility account.</p>
```

**831.** `dist/utah/cache-county/index.html`

Old:

```html
<h3>Hyrum</h3><p>Hyrum is in southern Cache Valley. Take a drive to the reservoir as well as the places you’ll go every week to see how the location works for you.</p>
```

New:

```html
<h3>Hyrum</h3><p>Hyrum is in southern Cache Valley. Its reservoir is a local stop for boating, fishing and time by the water.</p>
```

**832.** `dist/utah/north-logan/index.html`

Old:

```html
</h1><p>North Logan sits just north of Logan. Elk Ridge Park gives you a useful stop when you’re trying out the routes between the homes you’re seeing, work, and everyday errands.</p>
```

New:

```html
</h1><p>North Logan sits just north of Logan. The city handles water, sewer and garbage, and Elk Ridge Park has a playground worth a stop.</p>
```

**833.** `dist/utah/cache-county/index.html`

Old:

```html
<h3>North Logan</h3><p>North Logan sits just north of Logan. Elk Ridge Park gives you a useful stop when you’re trying out the routes between the homes you’re seeing, work, and everyday errands.</p>
```

New:

```html
<h3>North Logan</h3><p>North Logan sits just north of Logan. The city handles water, sewer and garbage, and Elk Ridge Park has a playground worth a stop.</p>
```

**834.** `dist/utah/providence/index.html`

Old:

```html
</h1><p>Providence is southeast of Logan on the Cache Valley side of the mountains. Visit Von Baer Park and drive to the errands and appointments that matter to you.</p>
```

New:

```html
</h1><p>Providence is southeast of Logan on the Cache Valley side of the mountains. Start with the city office to confirm water and sewer service and open a utility account.</p>
```

**835.** `dist/utah/cache-county/index.html`

Old:

```html
<h3>Providence</h3><p>Providence is southeast of Logan on the Cache Valley side of the mountains. Visit Von Baer Park and drive to the errands and appointments that matter to you.</p>
```

New:

```html
<h3>Providence</h3><p>Providence is southeast of Logan on the Cache Valley side of the mountains. Von Baer Park is one of its city parks.</p>
```

**836.** `dist/utah/perry/index.html`

Old:

```html
</h1><p>Perry is just south of Brigham City along the foothills. If you visit a house there, add a stop at Centennial Park and try your usual drive up or down the corridor.</p>
```

New:

```html
</h1><p>Perry is just south of Brigham City along the foothills, with Willard Bay State Park nearby.</p>
```

**837.** `dist/utah/box-elder-county/index.html`

Old:

```html
<h3>Perry</h3><p>Perry is just south of Brigham City along the foothills. If you visit a house there, add a stop at Centennial Park and try your usual drive up or down the corridor.</p>
```

New:

```html
<h3>Perry</h3><p>Perry is just south of Brigham City along the foothills, with Centennial Park at 1155 W 3000 S.</p>
```

**838.** `dist/utah/tremonton/index.html`

Old:

```html
</h1><p>Tremonton is in the Bear River Valley near I-15 and I-84. A walk around downtown is a good counterpart to driving the routes you’ll actually use.</p>
```

New:

```html
</h1><p>Tremonton is in the Bear River Valley near I-15 and I-84. The city sets up water, sewer, storm-drain and garbage service.</p>
```

**839.** `dist/utah/box-elder-county/index.html`

Old:

```html
<h3>Tremonton</h3><p>Tremonton is in the Bear River Valley near I-15 and I-84. A walk around downtown is a good counterpart to driving the routes you’ll actually use.</p>
```

New:

```html
<h3>Tremonton</h3><p>Tremonton is in the Bear River Valley near I-15 and I-84. Downtown has public art and community events.</p>
```

**840.** `dist/utah/morgan-county/index.html`

Old:

```html
<h3>Mountain Green</h3><p>Mountain Green is an unincorporated Morgan County community near the mouth of Weber Canyon. Trapper’s Loop still carries the name of the fur-trade routes that crossed this part of the Wasatch; the Utah Historical Society dates a well-documented meeting between competing parties here to 1825.</p>
```

New:

```html
<h3>Mountain Green</h3><p>Mountain Green is an unincorporated Morgan County community near the mouth of Weber Canyon.</p>
```

**841.** `dist/utah/davis-county/index.html`

Old:

```html
</h1><p>From North Salt Lake to the Wasatch foothills. Find the city you’re considering for local utility contacts, schools, and places to visit.</p>
```

New:

```html
</h1><p>Bountiful and Kaysville run their own power, and Woods Cross, Farmington, Layton and Clearfield each have a FrontRunner stop. Pick a city for its utility contacts, schools and places to visit.</p>
```

**842.** `dist/utah/weber-county/index.html`

Old:

```html
</h1><p>From Ogden and the valley to the Great Salt Lake side of the county. Find the city you’re considering for local utility contacts, schools, and places to visit.</p>
```

New:

```html
</h1><p>Weber County runs from Ogden east to Huntsville and Ogden Valley around Pineview Reservoir, and west to Hooper and Plain City. Open a city to see who supplies water and bills utilities at an address.</p>
```

**843.** `dist/utah/cache-county/index.html`

Old:

```html
</h1><p>Logan and nearby Cache Valley communities. Find the city you’re considering for local utility contacts, schools, and places to visit.</p>
```

New:

```html
</h1><p>Cache County centers on Logan and Utah State University, with cities north and south of it in Cache Valley. Choose a city for its utility office, school lookup and places worth a stop.</p>
```

**844.** `dist/utah/box-elder-county/index.html`

Old:

```html
</h1><p>Brigham City and other northern Wasatch Front communities. Find the city you’re considering for local utility contacts, schools, and places to visit.</p>
```

New:

```html
</h1><p>Box Elder County’s guides run from Willard and Perry in the south, through Brigham City, the county seat, to Tremonton in the Bear River Valley. Each city guide lists utility contacts, schools and places to visit.</p>
```

**845.** `dist/utah/morgan-county/index.html`

Old:

```html
</h1><p>Morgan and the community along the Weber River. Find the city you’re considering for local utility contacts, schools, and places to visit.</p>
```

New:

```html
</h1><p>Our Morgan County guides cover Morgan City along the Weber River and Mountain Green near the mouth of Weber Canyon. Both list utility contacts, schools and places to visit.</p>
```

**846.** `dist/utah/fruit-heights/index.html`

Old:

```html
near US‑89,
```

New:

```html
near US-89,
```

**847.** `dist/utah/bountiful/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**848.** `dist/utah/bountiful/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**849.** `dist/utah/bountiful/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**850.** `dist/utah/box-elder-county/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**851.** `dist/utah/brigham-city/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**852.** `dist/utah/cache-county/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**853.** `dist/utah/centerville/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**854.** `dist/utah/centerville/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**855.** `dist/utah/centerville/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**856.** `dist/utah/clearfield/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**857.** `dist/utah/clearfield/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**858.** `dist/utah/clearfield/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**859.** `dist/utah/clinton/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**860.** `dist/utah/clinton/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**861.** `dist/utah/clinton/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**862.** `dist/utah/davis-county/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**863.** `dist/utah/davis-county/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**864.** `dist/utah/farmington/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**865.** `dist/utah/farmington/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**866.** `dist/utah/farmington/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**867.** `dist/utah/farr-west/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**868.** `dist/utah/farr-west/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**869.** `dist/utah/fruit-heights/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**870.** `dist/utah/fruit-heights/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**871.** `dist/utah/fruit-heights/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**872.** `dist/utah/harrisville/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**873.** `dist/utah/harrisville/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**874.** `dist/utah/hooper/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**875.** `dist/utah/hooper/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**876.** `dist/utah/huntsville/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**877.** `dist/utah/huntsville/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**878.** `dist/utah/hyde-park/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**879.** `dist/utah/hyrum/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**880.** `dist/utah/kaysville/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**881.** `dist/utah/kaysville/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**882.** `dist/utah/kaysville/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**883.** `dist/utah/layton/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**884.** `dist/utah/layton/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**885.** `dist/utah/layton/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**886.** `dist/utah/logan/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**887.** `dist/utah/marriott-slaterville/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**888.** `dist/utah/marriott-slaterville/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**889.** `dist/utah/morgan/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**890.** `dist/utah/morgan-county/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**891.** `dist/utah/mountain-green/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**892.** `dist/utah/nibley/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**893.** `dist/utah/north-logan/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**894.** `dist/utah/north-ogden/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**895.** `dist/utah/north-ogden/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**896.** `dist/utah/north-salt-lake/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**897.** `dist/utah/north-salt-lake/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**898.** `dist/utah/north-salt-lake/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**899.** `dist/utah/ogden/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**900.** `dist/utah/ogden/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**901.** `dist/utah/ogden-valley/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**902.** `dist/utah/ogden-valley/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**903.** `dist/utah/perry/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**904.** `dist/utah/plain-city/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**905.** `dist/utah/plain-city/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**906.** `dist/utah/pleasant-view/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**907.** `dist/utah/pleasant-view/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**908.** `dist/utah/providence/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**909.** `dist/utah/riverdale/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**910.** `dist/utah/riverdale/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**911.** `dist/utah/roy/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**912.** `dist/utah/roy/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**913.** `dist/utah/smithfield/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**914.** `dist/utah/south-ogden/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**915.** `dist/utah/south-ogden/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**916.** `dist/utah/south-weber/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**917.** `dist/utah/south-weber/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**918.** `dist/utah/south-weber/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**919.** `dist/utah/sunset/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**920.** `dist/utah/sunset/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**921.** `dist/utah/sunset/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**922.** `dist/utah/syracuse/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**923.** `dist/utah/syracuse/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**924.** `dist/utah/syracuse/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**925.** `dist/utah/tremonton/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**926.** `dist/utah/uintah/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**927.** `dist/utah/uintah/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**928.** `dist/utah/washington-terrace/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**929.** `dist/utah/washington-terrace/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**930.** `dist/utah/weber-county/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**931.** `dist/utah/weber-county/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**932.** `dist/utah/west-bountiful/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**933.** `dist/utah/west-bountiful/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**934.** `dist/utah/west-bountiful/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**935.** `dist/utah/west-haven/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**936.** `dist/utah/west-haven/index.html`

Old:

```html
isn't being offered
```

New:

```html
isn’t being offered
```

**937.** `dist/utah/west-point/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**938.** `dist/utah/west-point/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**939.** `dist/utah/west-point/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

**940.** `dist/utah/willard/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**941.** `dist/utah/woods-cross/index.html`

Old:

```html
isn't required
```

New:

```html
isn’t required
```

**942.** `dist/utah/woods-cross/index.html`

Old:

```html
doesn't need to be repaid
```

New:

```html
doesn’t need to be repaid
```

**943.** `dist/utah/woods-cross/index.html`

Old:

```html
 For a property served by <a href="https://www.enbridgegas.com/utwyid/contact-us">Enbridge Gas</a>, call <a href="tel:+18003235517">800-323-5517</a> to check service. Not every home has a gas connection.
```

New:

```html
 Not every home has a gas connection.
```

## Skipped edits (67)

**91.** `dist/utah/marriott-slaterville/index.html` (tools-and-other): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
<title>Buying a Home in Marriott-Slaterville, UT | Summit</title>
```

New:

```html
<title>Buying a home in Marriott-Slaterville, Utah | Summit Home Loans</title>
```

**92.** `dist/utah/washington-terrace/index.html` (tools-and-other): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
<title>Buying a Home in Washington Terrace, UT | Summit</title>
```

New:

```html
<title>Buying a home in Washington Terrace, Utah | Summit Home Loans</title>
```

**263.** `dist/learn/basement-apartment-income-to-qualify/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
<title>Can basement apartment rent help you qualify? | Summit</title>
```

New:

```html
<title>Can basement apartment rent help you qualify? | Summit Home Loans</title>
```

**264.** `dist/learn/basement-apartment-income-to-qualify/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
og:title" content="Can basement apartment rent help you qualify? | Summit"
```

New:

```html
og:title" content="Can basement apartment rent help you qualify? | Summit Home Loans"
```

**265.** `dist/learn/basement-apartment-income-to-qualify/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
twitter:title" content="Can basement apartment rent help you qualify? | Summit"
```

New:

```html
twitter:title" content="Can basement apartment rent help you qualify? | Summit Home Loans"
```

**266.** `dist/learn/basement-apartment-income-to-qualify/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
"name":"Can basement apartment rent help you qualify? | Summit"
```

New:

```html
"name":"Can basement apartment rent help you qualify? | Summit Home Loans"
```

**344.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
<title>How to remove PMI or FHA mortgage insurance | Summit</title>
```

New:

```html
<title>How to remove PMI or FHA mortgage insurance | Summit Home Loans</title>
```

**345.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
og:title" content="How to remove PMI or FHA mortgage insurance | Summit"
```

New:

```html
og:title" content="How to remove PMI or FHA mortgage insurance | Summit Home Loans"
```

**346.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
twitter:title" content="How to remove PMI or FHA mortgage insurance | Summit"
```

New:

```html
twitter:title" content="How to remove PMI or FHA mortgage insurance | Summit Home Loans"
```

**347.** `dist/learn/how-to-remove-pmi-or-fha-mip/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
"name":"How to remove PMI or FHA mortgage insurance | Summit"
```

New:

```html
"name":"How to remove PMI or FHA mortgage insurance | Summit Home Loans"
```

**397.** `dist/learn/seller-concessions-limits/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
<title>How much can a seller pay toward closing costs? | Summit</title>
```

New:

```html
<title>How much can a seller pay toward closing costs? | Summit Home Loans</title>
```

**398.** `dist/learn/seller-concessions-limits/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
og:title" content="How much can a seller pay toward closing costs? | Summit"
```

New:

```html
og:title" content="How much can a seller pay toward closing costs? | Summit Home Loans"
```

**399.** `dist/learn/seller-concessions-limits/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
twitter:title" content="How much can a seller pay toward closing costs? | Summit"
```

New:

```html
twitter:title" content="How much can a seller pay toward closing costs? | Summit Home Loans"
```

**400.** `dist/learn/seller-concessions-limits/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
"name":"How much can a seller pay toward closing costs? | Summit"
```

New:

```html
"name":"How much can a seller pay toward closing costs? | Summit Home Loans"
```

**478.** `dist/learn/utah-primary-residential-exemption/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
<title>Utah primary residential exemption and escrow | Summit</title>
```

New:

```html
<title>Utah primary residential exemption and escrow | Summit Home Loans</title>
```

**479.** `dist/learn/utah-primary-residential-exemption/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
og:title" content="Utah primary residential exemption and escrow | Summit"
```

New:

```html
og:title" content="Utah primary residential exemption and escrow | Summit Home Loans"
```

**480.** `dist/learn/utah-primary-residential-exemption/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
twitter:title" content="Utah primary residential exemption and escrow | Summit"
```

New:

```html
twitter:title" content="Utah primary residential exemption and escrow | Summit Home Loans"
```

**481.** `dist/learn/utah-primary-residential-exemption/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
"name":"Utah primary residential exemption and escrow | Summit"
```

New:

```html
"name":"Utah primary residential exemption and escrow | Summit Home Loans"
```

**491.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
<title>Utah REPC appraisal and financing deadlines | Summit</title>
```

New:

```html
<title>Utah REPC appraisal and financing deadlines | Summit Home Loans</title>
```

**492.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
og:title" content="Utah REPC appraisal and financing deadlines | Summit"
```

New:

```html
og:title" content="Utah REPC appraisal and financing deadlines | Summit Home Loans"
```

**493.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
twitter:title" content="Utah REPC appraisal and financing deadlines | Summit"
```

New:

```html
twitter:title" content="Utah REPC appraisal and financing deadlines | Summit Home Loans"
```

**494.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html` (learn): reverted: new <title> is over 60 characters; npm test requires ≤ 60 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
"name":"Utah REPC appraisal and financing deadlines | Summit"
```

New:

```html
"name":"Utah REPC appraisal and financing deadlines | Summit Home Loans"
```

**546.** `dist/index.html` (home): old_text no longer on the page: edit 43 (tools-and-other) changed this text first

Old:

```html
<p>Buying a home can help build a more stable future for your family. Start with what you actually take home, spend, and save. Then see what’s left for a mortgage, taxes, insurance, and the rest of the costs of owning a home.</p>
```

New:

```html
<p>Start with what you actually take home, spend and save. Then see what’s left for a mortgage, taxes, insurance and the rest of the costs of owning a home.</p>
```

**560.** `dist/index.html` (loans): old_text no longer on the page: edit 551 (home) changed this text first

Old:

```html
<meta name="description" content="Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental.">
```

New:

```html
<meta name="description" content="Compare monthly payments and cash to close with Summit Home Loans in Kaysville, Utah, for a first home, a move-up, a refinance or a rental.">
```

**561.** `dist/index.html` (loans): old_text no longer on the page: edit 553 (home) changed this text first

Old:

```html
<meta property="og:description" content="Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental.">
```

New:

```html
<meta property="og:description" content="Compare monthly payments and cash to close with Summit Home Loans in Kaysville, Utah, for a first home, a move-up, a refinance or a rental.">
```

**562.** `dist/index.html` (loans): old_text no longer on the page: edit 553 (home) changed this text first

Old:

```html
<meta name="twitter:description" content="Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental.">
```

New:

```html
<meta name="twitter:description" content="Compare monthly payments and cash to close with Summit Home Loans in Kaysville, Utah, for a first home, a move-up, a refinance or a rental.">
```

**566.** `dist/index.html` (loans): old_text no longer on the page: edit 533 (home) changed this text first

Old:

```html
<a href="/buy-before-you-sell/">Compare the three ways to move</a>
```

New:

```html
<a href="/buy-before-you-sell/">Compare ways to move</a>
```

**568.** `dist/first-time-buyers/index.html` (loans): old_text no longer on the page: edit 15 (tools-and-other) changed this text first

Old:

```html
>Compare two loan estimates</a>
```

New:

```html
>Compare two Loan Estimates</a>
```

**572.** `dist/mortgage-rates/index.html` (loans): old_text no longer on the page: edit 10 (tools-and-other) changed this text first

Old:

```html
>Already have loan estimates? Compare them here.</a>
```

New:

```html
>Already have Loan Estimates? Compare them here.</a>
```

**576.** `dist/home-plan/index.html` (loans): old_text no longer on the page: edit 53 (tools-and-other) changed this text first

Old:

```html
When you want a second set of eyes, bring it to us one of these ways:
```

New:

```html
Bring it to us one of these ways:
```

**610.** `dist/loan-options/index.html` (loans): reverted: new meta description is 176 characters; npm test requires 70–160 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
<meta name="description" content="Compare the loan options Summit can help you explore. See who each may fit, what to bring, and which costs to compare before you decide.">
```

New:

```html
<meta name="description" content="Conventional, FHA, VA, USDA, jumbo, construction, refinance and reverse mortgage options from Summit Home Loans in Kaysville, Utah, with the costs to compare and what to bring.">
```

**611.** `dist/loan-options/index.html` (loans): reverted: new meta description is 176 characters; npm test requires 70–160 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
<meta property="og:description" content="Compare the loan options Summit can help you explore. See who each may fit, what to bring, and which costs to compare before you decide.">
```

New:

```html
<meta property="og:description" content="Conventional, FHA, VA, USDA, jumbo, construction, refinance and reverse mortgage options from Summit Home Loans in Kaysville, Utah, with the costs to compare and what to bring.">
```

**612.** `dist/loan-options/index.html` (loans): reverted: new meta description is 176 characters; npm test requires 70–160 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
<meta name="twitter:description" content="Compare the loan options Summit can help you explore. See who each may fit, what to bring, and which costs to compare before you decide.">
```

New:

```html
<meta name="twitter:description" content="Conventional, FHA, VA, USDA, jumbo, construction, refinance and reverse mortgage options from Summit Home Loans in Kaysville, Utah, with the costs to compare and what to bring.">
```

**613.** `dist/loan-options/index.html` (loans): reverted: new meta description is 176 characters; npm test requires 70–160 (seo.test.mjs "titles and descriptions fit search result limits")

Old:

```html
"description":"Compare the loan options Summit can help you explore. See who each may fit, what to bring, and which costs to compare before you decide."
```

New:

```html
"description":"Conventional, FHA, VA, USDA, jumbo, construction, refinance and reverse mortgage options from Summit Home Loans in Kaysville, Utah, with the costs to compare and what to bring."
```

**615.** `dist/loan-options/index.html` (loans): old_text no longer on the page: edit 22 (tools-and-other) changed this text first

Old:

```html
<a href="/home-plan/">Build a Home Plan</a>
```

New:

```html
<a href="/home-plan/">Build my Home Plan</a>
```

**649.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html` (loans): old_text no longer on the page: edit 488 (learn) changed this text first

Old:

```html
Ask early if your lender is running behind. It depends on your full scenario, so have us check the details before you count on it."
```

New:

```html
Ask early if the loan is running behind. It depends on your full scenario, so have us check the details before you count on it."
```

**650.** `dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html` (loans): old_text no longer on the page: edit 488 (learn) changed this text first

Old:

```html
Ask early if your lender is running behind. It depends on your full scenario, so have us check the details before you count on it.</p>
```

New:

```html
Ask early if the loan is running behind. It depends on your full scenario, so have us check the details before you count on it.</p>
```

**653.** `dist/learn/gift-funds-for-down-payment/index.html` (loans): old_text no longer on the page: edit 335 (learn) changed this text first

Old:

```html
<li>Tell your lender before the money moves,
```

New:

```html
<li>Tell us before the money moves,
```

**673.** `dist/realtors/events/index.html` (realtors): old_text no longer on the page: edit 101 (tools-and-other) changed this text first

Old:

```html
<span>Nov. 12, 2026 · A Summit loan officer</span>
```

New:

```html
<span>November 12, 2026 · A Summit loan officer</span>
```

**674.** `dist/realtors/training/index.html` (realtors): old_text no longer on the page: edit 100 (tools-and-other) changed this text first

Old:

```html
<p>Nov. 12, 2026 · A Summit loan officer</p>
```

New:

```html
<p>November 12, 2026 · A Summit loan officer</p>
```

**736.** `dist/mortgage-loans/commercial-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 606 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2><p>An office, retail or industrial building for your business, a mixed-use property, an apartment building with five or more units, or a refinance with a loan maturity coming up.</p>
```

New:

```html
<h2>Is this your situation?</h2><p>You’re buying an office, retail or industrial building for your business, a mixed-use property or an apartment building with five or more units, or you’re refinancing a loan that’s nearing maturity.</p>
```

**742.** `dist/mortgage-loans/commercial-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 607 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Where to start with your property</h2>
```

**744.** `dist/mortgage-loans/construction-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 602 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is a construction loan a fit?</h2>
```

**745.** `dist/mortgage-loans/construction-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 603 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Plan the build and the mortgage together</h2>
```

**747.** `dist/mortgage-loans/conventional-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 592 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is conventional a fit for you?</h2>
```

**750.** `dist/mortgage-loans/conventional-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 593 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>See what each down payment costs you</h2>
```

**751.** `dist/mortgage-loans/doctor-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 604 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2><p>A resident, fellow, or practicing clinician buying
```

New:

```html
<h2>Is a physician mortgage a fit?</h2><p>You’re a resident, fellow, or practicing clinician buying
```

**752.** `dist/mortgage-loans/doctor-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 605 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Compare both loans on the same home</h2>
```

**755.** `dist/mortgage-loans/more/index.html` (mortgage-loans): old_text no longer on the page: edit 608 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2><p>A one- to four-unit rental, a self-employed buyer whose income needs a closer look, or a short-term purchase with a clear plan to repay the loan.</p>
```

New:

```html
<h2>Is one of these your situation?</h2><p>You’re buying a one- to four-unit rental, you’re self-employed and your income needs a closer look, or you need a short-term loan and have a clear plan to repay it.</p>
```

**756.** `dist/mortgage-loans/more/index.html` (mortgage-loans): old_text no longer on the page: edit 609 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Find your next step</h2>
```

**758.** `dist/loan-options/index.html` (mortgage-loans): old_text no longer on the page: edit 625 (loans) changed this text first

Old:

```html
each calls for a different conversation. Start with the situation so you can compare the financing that addresses it.
```

New:

```html
each needs a different kind of loan. Compare the options for the one you’re facing.
```

**759.** `dist/loan-options/index.html` (mortgage-loans): old_text no longer on the page: edit 621 (loans) changed this text first

Old:

```html
you’re in jumbo territory.
```

New:

```html
it’s a jumbo loan.
```

**761.** `dist/mortgage-loans/jumbo-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 598 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is your loan a jumbo?</h2>
```

**764.** `dist/mortgage-loans/jumbo-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 599 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2><p>We’ll check where your loan sits relative to the county limit and compare lenders’ requirements. We’ll put what you’d pay at closing next to what each lender wants you to have left after closing.</p>
```

New:

```html
<h2>Compare jumbo lenders on equal terms</h2><p>We’ll check where your loan sits relative to the county limit, then compare each lender’s requirements and what you’d pay at closing.</p>
```

**765.** `dist/mortgage-loans/usda-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 596 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Could USDA work for you?</h2>
```

**770.** `dist/mortgage-loans/usda-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 597 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>See USDA next to your other options</h2>
```

**772.** `dist/mortgage-loans/fha-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 594 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is FHA a fit for you?</h2>
```

**773.** `dist/mortgage-loans/fha-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 595 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Know what FHA would cost you</h2>
```

**774.** `dist/mortgage-loans/high-balance-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 600 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is your loan high-balance?</h2>
```

**775.** `dist/mortgage-loans/high-balance-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 601 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Find your limit, then weigh your down payment</h2>
```

**776.** `dist/refinance/index.html` (mortgage-loans): old_text no longer on the page: edit 578 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Should you refinance?</h2>
```

**777.** `dist/refinance/index.html` (mortgage-loans): old_text no longer on the page: edit 581 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Find out what a refinance would change</h2>
```

**778.** `dist/reverse-mortgage/index.html` (mortgage-loans): old_text no longer on the page: edit 584 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is a HECM a fit for you?</h2>
```

**779.** `dist/reverse-mortgage/index.html` (mortgage-loans): old_text no longer on the page: edit 588 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Understand the loan before you decide</h2>
```

**780.** `dist/va-home-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 590 (loans) changed this text first

Old:

```html
<h2>Who this loan may fit</h2>
```

New:

```html
<h2>Is a VA loan a fit for you?</h2>
```

**781.** `dist/va-home-loans/index.html` (mortgage-loans): old_text no longer on the page: edit 591 (loans) changed this text first

Old:

```html
<h2>How Summit can help</h2>
```

New:

```html
<h2>Sort out your VA benefit and costs</h2>
```

**944.** `dist/team_member/alan-blood/index.html` (utah): old_text no longer on the page: edit 692 (team_member) changed this text first

Old:

```html
I'll explain what your options actually cost
```

New:

```html
I’ll explain what your options actually cost
```

## Rejected at QC (10, not applied)

**R1.** `dist/index.html` (tools-and-other)

- QC reason: On the homepage the summary sits right under the button from edit 40 (index.html lines 381 and 385), so this would put two identical 'Check home costs' controls next to each other. Keep 'Check the full cost of a home'. Buyer Prep also uses that label.
- Proposed because: Same label for the Part 2 section everywhere.

Old:

```html
<summary class="layout">Check the full cost of a home</summary>
```

Proposed:

```html
<summary class="layout">Check home costs</summary>
```

**R2.** `dist/learn/index.html` (learn)

- QC reason: The new heading and line point to calling and to Home Plan, but the primary lime button still goes to the move-up comparison, which the line never mentions. 'Compare ways to move' also repeats the 'compare your moving options' link in the line just above. The real fix is structural and falls outside old_text. Either make Home Plan the primary button and drop the separate Home Plan link, or remove the moving-options clause from the line above. Escalate to the design gate.
- Proposed because: The hub's closing was the move-up block copied from two guides, right after a line making the same offer; now a general close, and the move-up button says what it compares (href and button order unchanged)

Old:

```html
<h2 id="next-title">Put your numbers to it</h2><p>Compare selling first, a contingent offer, buying first and keeping your home as a rental, side by side.</p><p class="learn-actions"><a class="atlas-button lime" href="/buy-before-you-sell/#overlap">Compare my options</a>
```

Proposed:

```html
<h2 id="next-title">Don’t see your question?</h2><p>Call and ask us, or build a Home Plan to work out your budget, cash and timing before you shop.</p><p class="learn-actions"><a class="atlas-button lime" href="/buy-before-you-sell/#overlap">Compare ways to move</a>
```

**R3.** `dist/home-buying-guide/index.html` (home)

- QC reason: The stated reason doesn't hold on this page. The /home-buying-guide/ process intro is 'How we’ll get you to closing' and doesn't contain 'tell you what we still need'; this step is the only place on the page that says it (count = 1). The edit would drop a real promise without removing any duplication, and 'as they move' reads awkwardly. Pages differing from the homepage isn't a goal here.
- Proposed because: Same step text as the homepage. The 'tell you what we still need' promise already appears in the process intro, so this keeps the update without repeating it, and reads differently from the homepage version.

Old:

```html
We’ll keep you posted and tell you what we still need from you.</p>
```

Proposed:

```html
We’ll keep you posted on the appraisal and loan review as they move.</p>
```

**R4.** `dist/index.html` (loans)

- QC reason: "See two-payment costs" is a clunky noun stack and less clear than the current label. The FAQ just above talks about carrying both homes, and "See what two payments would cost" says exactly what the reader gets. Keep the original.
- Proposed because: A shorter label for the carrying-cost link.

Old:

```html
<a href="/buy-before-you-sell/#overlap">See what two payments would cost</a>
```

Proposed:

```html
<a href="/buy-before-you-sell/#overlap">See two-payment costs</a>
```

**R5.** `dist/first-time-buyers/index.html` (loans)

- QC reason: The new note mostly repeats the heading right above it ("What makes up your cash to close"), and "starts with" is vague. The original note does a real job: it tells the reader that moving money and savings come on top of cash to close, right before the calculator. Edits 12 and 13 already cut the other repeats, so keep this one.
- Proposed because: Moving money and savings are covered once, under "Decide what you want left in savings". The hero note now covers only the cash-to-close parts.

Old:

```html
<p class="j-feature-note">Add moving costs and any savings you want to keep after closing.</p>
```

Proposed:

```html
<p class="j-feature-note">Your cash to close starts with these three.</p>
```

**R6.** `dist/refinance/index.html` (loans)

- QC reason: This would create new duplication. The FAQ on this page already says a longer term can lower the payment while costing more in interest, and edit 23 keeps that sentence. With edit 20, the FAQ is the single home for that point. Keep the original line.
- Proposed because: Makes this the single place for the point that a lower payment can cost more in total.

Old:

```html
Comparing just the first monthly payments leaves part of the picture out.</dd>
```

Proposed:

```html
A smaller payment on a longer term can still cost more overall.</dd>
```

**R7.** `dist/reverse-mortgage/index.html` (loans)

- QC reason: The form is a callback request (name, contact, home details), and its question field is optional. "Send my question" misdescribes a submission with no question in it. Keep "Send my request". Any change to form button text also goes through the legal gate.
- Proposed because: The submit button matches the link that leads to the form.

Old:

```html
<button type="submit" class="whole-action">Send my request</button>
```

Proposed:

```html
<button type="submit" class="whole-action">Send my question</button>
```

**R8.** `dist/buy-before-you-sell/index.html` (loans)

- QC reason: This is the tool's own page. The hero line just above already starts with "Compare what you’d need...", so "Compare ways to move" would repeat it, and "Run my numbers" says exactly what the button does here. The site-wide label belongs on links that point to this tool from other pages.
- Proposed because: Gives this tool one label across the site.

Old:

```html
<a class="atlas-button lime" href="#overlap">Run my numbers</a>
```

Proposed:

```html
<a class="atlas-button lime" href="#overlap">Compare ways to move</a>
```

**R9.** `dist/realtors/index.html` (realtors)

- QC reason: The current label is already the destination's own name ('Training slides and videos'), and edits 17, 30 and 31 standardize on that name. 'Get slides and videos' moves away from it and repeats 'slides' from the description ('Slides and recordings from past trainings'). Keep it as is.
- Proposed because: Verb-first button label, matching the destination name 'Training slides and videos'.

Old:

```html
<dt><a class="atlas-button" href="/realtors/training/">Training slides and videos</a></dt>
```

Proposed:

```html
<dt><a class="atlas-button" href="/realtors/training/">Get slides and videos</a></dt>
```

**R10.** `dist/team_member/alan-blood/index.html` (team_member)

- QC reason: "Put down roots" isn't an AI tell or a banned phrase in voice-and-decisions.md. It's Alan's own first-person line, and for a mortgage advisor it means something specific: buying and staying. "Settle in Utah" sounds like relocating, so it weakens the meaning. Keep the original.
- Proposed because: Replaces the cliché "put down roots" with plain words; same meaning. First person, so Alan should approve.

Old:

```html
helping other families put down roots in Utah
```

Proposed:

```html
helping other families settle in Utah
```

## Legal-only flags (17; L7, L8, L15 and L17 changed by applied edits)

Route each to `summit-legal-checker`. Corrected December 9, 2026: applied edits changed the wording behind four flags: L7 and L15 (edits 516–517, 554–556), L8 (edit 522) and L17 (the Learn guide hedges, edits 255 onward). The legal checker passed all four; see "Fix-up round". L1–L6 and L9–L14, L16 were not changed and are still waiting for legal.

**L1.** consistency, high: `dist/rate-assumptions/index.html`, The loans we’re testing

- Current: The first comparison covers 30-year fixed purchase loans
- Issue: The assumptions page says the comparison covers only 30-year fixed purchase loans on single-family primary homes in Davis or Weber County. The quote tool also offers Refinance, 20-, 15- and 10-year terms, second homes and investment properties, condos, 2–4 units and any ZIP. The assumptions page and the tool disagree about what the quote covers.
- Direction: Legal wording: flag for summit-legal-checker. Either the tool's choices or this page's scope statement needs to change so the two describe the same coverage.
- Also affects: dist/rate-assumptions/index.html, dist/mortgage-rates/index.html, dist/index.html

**L2.** consistency, medium: `dist/rate-assumptions/index.html`, Meta description

- Current: cash-to-close assumptions
- Issue: The meta description says the page covers cash-to-close assumptions. The page body says the online comparison does not show closing costs or cash to close.
- Direction: Legal page: flag only. The meta description should stop mentioning cash to close so it matches the body. Route through summit-legal-checker.
- Also affects: dist/rate-assumptions/index.html

**L3.** consistency, medium: `dist/index.html`, Meet the Summit team: partner captions

- Current: Summit founder and principal broker
- Issue: The partners' titles differ between pages. The homepage calls Dillan Lewis 'Summit founder and principal broker' and Alan Blood 'Summit partner · 30 years in mortgage lending'. The team page and bios call them 'President · Principal Lending Manager' and 'Managing Partner · Mortgage Advisor, Reverse Mortgage Advisor'. 'Principal broker' and 'principal lending manager' are licensing terms.
- Direction: Flag for legal and confirm with Alan. Use one verified title for each partner on the homepage, team page and bios.
- Also affects: dist/index.html, dist/about-us/team/index.html, dist/team_member/dillan-lewis/index.html, dist/team_member/alan-blood/index.html

**L4.** consistency, low: `dist/learn/utah-closing-costs/index.html`, Byline under H1 (shared learn template)

- Current: Mortgage Advisor, NMLS #103895
- Issue: The byline on 26 guides calls Alan Blood 'Mortgage Advisor'. His bio and the team page say 'Managing Partner · Mortgage Advisor, Reverse Mortgage Advisor'.
- Direction: This line includes NMLS numbers, so flag it for legal and don't rewrite here. Once the partner title is settled, make the byline title match the bio.
- Also affects: dist/learn/ (26 guides with the 'By Alan Blood' byline; all except learn/index, buying-before-you-sell and keeping-your-home-as-a-rental)

**L5.** consistency, low: `dist/privacy-policy/index.html`, Don’t send sensitive numbers paragraph

- Current: we’ll send you a secure application link
- Issue: The privacy policy and terms say Summit sends a secure application link when it needs sensitive numbers. The homepage and /get-started/ now send people straight to an online application ('Start your secure application online').
- Direction: Legal wording: flag only. Have summit-legal-checker check that the privacy policy and terms still describe how applications actually work.
- Also affects: dist/privacy-policy/index.html, dist/terms-and-conditions/index.html

**L6.** consistency, low: `dist/privacy-policy/index.html`, <title> and H1 on legal pages

- Current: <title>Privacy Policy
- Issue: Legal page titles and headings mix case. The footer and other pages use 'Privacy policy', 'Terms' and 'Document retention', while titles and H1s use 'Privacy Policy', 'Terms and Conditions', 'Document Retention' and 'Rate Assumptions'. The licensing page title says 'Licensing and Disclosures', though Disclosures is its own page.
- Direction: Legal pages: flag only. If legal agrees, use sentence case and a licensing title that doesn't overlap with the Disclosures page.
- Also affects: dist/privacy-policy/index.html, dist/terms-and-conditions/index.html, dist/document-retention/index.html, dist/rate-assumptions/index.html, dist/licensing/index.html

**L7.** voice, high: `dist/index.html`, Rate quote heading and intro

- Current: Customize your live rate quote
- Issue: The heading says "live", and the intro promises "a real quote you can use to start looking at homes, without jumping through hoops". A few lines later the page says "Sample pricing only... hypothetical, not available Summit pricing." The heading and intro contradict the sample label. "Customize" and "jumping through hoops" are also stock conversion phrases.
- Direction: Flag only; this is a marketing claim, so send it to summit-legal-checker. Suggested direction: drop "live" and "real quote" until live pricing is approved. For example, heading "Compare rates, APRs and payments" and a plain line that this preview uses sample pricing. Keep the sample/hypothetical label exactly as it is.
- Also affects: dist/index.html, dist/mortgage-rates/index.html

**L8.** voice, medium: `dist/index.html`, Want a second opinion? (steps list and the upload panel's What happens next)

- Current: so you can decide on clear facts
- Issue: The section lists three steps (send a quote, we check it, we send a side-by-side and call), and the upload panel right below repeats them as "What happens next" (we read it, we call or text, we show you our numbers side by side). That's two parallel three-step lists in one section. "Decide on clear facts" is stiff, and "the best loan we can offer" edges toward the promise-to-beat language the voice doc rules out.
- Direction: Keep one list. Make the first list the short promise and cut the duplicate "What happens next", or the reverse. Change the last step to something like "We’ll send our numbers on the same loan, side by side, then call to go over them with you." Run "best loan we can offer" past summit-legal-checker.

**L9.** voice, low: `dist/privacy-policy/index.html`, HTML source comments

- Current: <!-- launch-check:
- Issue: Internal to-do comments ship in the page source (e.g. "launch-check: whether the reviews widget sets cookies", "set GA4 data retention to 14 months to match this page"). They're invisible on the page, but anyone can read them with View Source, and they're on the legal pages.
- Direction: Flag only (legal pages). Track these items in docs/launch-plan.md and strip the comments before publishing. Don't touch the legal wording.
- Also affects: dist/privacy-policy/index.html, dist/terms-and-conditions/index.html, dist/disclosures/index.html, dist/licensing/index.html, dist/document-retention/index.html, dist/accessibility/index.html

**L10.** voice, low: `dist/utah/kaysville/index.html`, Common questions: no down payment / down payment assistance answers

- Current: Programs set their own rules and funding changes; Summit Home Loans doesn’t run them or guarantee eligibility. Check the linked source on this page.
- Issue: The same disclaimer closes two FAQ answers in a row, and the program block above already has a longer version ("Summit Home Loans doesn’t run these programs and can’t promise eligibility or funding"). That's three disclaimers in one screen, which reads as defensive repetition.
- Direction: Flag only; this is disclaimer wording, so summit-legal-checker should decide whether one instance is enough. Don't rewrite it here.
- Also affects: dist/utah/kaysville/index.html, dist/utah/*/index.html (city FAQs)

**L11.** duplication, medium: `dist/utah/kaysville/index.html`, Down payment help block and the next two FAQ answers (city-page template)

- Current: Programs set their own rules and funding changes; Summit Home Loans doesn’t run them or guarantee eligibility. Check the linked source on this page.
- Issue: The same disclaimer appears three times in a row: "Summit Home Loans doesn’t run these programs and can’t promise eligibility or funding" at the end of the programs block, then the sentence above at the end of BOTH of the next two FAQ answers. The section intro already says each program "sets its own income, price and credit rules and can change or run out of funds".
- Direction: Flag only, since this is eligibility/disclaimer wording. Ask the legal checker whether one instance per page is enough (e.g. keep it under the programs block and drop it from the FAQ answers). Don't rewrite the wording here.
- Also affects: all 44 city guides under dist/utah/<city>/index.html

**L12.** duplication, low: `dist/home-plan/index.html`, Budget results note, plan results footer and page footer line

- Current: Planning estimates, not a loan quote or approval.
- Issue: Three near-identical estimate disclaimers on one page: "This is a budget, not a lending decision.", "Planning estimates, not a loan quote or approval." and "The Home Plan is a planning estimate, not a loan quote, approval or rate lock."
- Direction: Flag only (disclaimer wording). Ask the legal checker whether one instance near the results is enough. Don't rewrite.
- Also affects: dist/home-plan/index.html

**L13.** duplication, low: `dist/reverse-mortgage/index.html`, Calculator intro, results footer and 'It’s an estimate, not an offer'

- Current: It is a planning estimate, not a loan offer.
- Issue: The estimate caveat comes up three or four times in quick succession: the calculator intro, "These figures come from HUD’s rules, not from a lender…", the card "It’s an estimate, not an offer" and "Summit can’t guarantee any rate, margin, fee or amount."
- Direction: Flag only (disclaimer wording). Ask the legal checker whether these can be consolidated. Don't rewrite.
- Also affects: dist/reverse-mortgage/index.html

**L14.** duplication, low: `dist/licensing/index.html`, State licensing list

- Current: Summit Home Loans LLC is licensed in Utah, Idaho, California, Texas and Florida.
- Issue: The whole state-by-state licensing block, including the Texas complaint notice, appears word for word on both /licensing/ and /disclosures/.
- Direction: Flag only (licensing/disclosure text). The legal checker should decide whether one page can link to the other. Don't rewrite.
- Also affects: dist/licensing/index.html, dist/disclosures/index.html

**L15.** buttons, medium: `dist/index.html`, Quote tool heading (homepage h2, mortgage-rates h1)

- Current: Customize your live rate quote
- Issue: The quote tool all the "Get my numbers" buttons point to is headed "live rate quote", but per voice-and-decisions.md live pricing is disconnected and results are hypothetical. The heading sets up the CTAs with a claim the tool can't support. Flagged for legal/Alan; not rewritten here.
- Direction: Flag for summit-legal-checker and Alan: drop or qualify "live" until a verified feed exists.
- Also affects: dist/index.html, dist/mortgage-rates/index.html

**L16.** storybrand, low: `dist/utah/kaysville/index.html`, City guide template: the "Common questions about buying in …" answers and the line after the programs list

- Current: Programs set their own rules and funding changes; Summit Home Loans doesn’t run them or guarantee eligibility. Check the linked source on this page.
- Issue: The same disclaimer runs two or three times per city page (88 times across 44 city pages), right after a similar line under the programs list. The repetition makes the FAQ answers longer and buries the actual answer.
- Direction: FLAG ONLY. This is disclaimer wording, so the legal checker should decide whether one instance per page is enough. Don't rewrite it here.
- Also affects: dist/utah/kaysville/index.html, dist/utah/layton/index.html, dist/utah/farmington/index.html, dist/utah/bountiful/index.html, dist/utah/ogden/index.html, dist/utah/logan/index.html

**L17.** storybrand, medium: `dist/learn/gift-funds-for-down-payment/index.html`, Learn guide template: the "Questions we hear" answers

- Current: How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself.
- Issue: Every guide ends its three FAQ answers with three rotating hedges ("How this applies to you depends on your full scenario…", "The final answer depends on your full scenario…", "It depends on your full scenario, so have us check…"). In some places they don't fit the answer: the well guide puts "income, debts, credit" after a question about irrigation shares. They weaken answers that are otherwise answer-first.
- Direction: FLAG ONLY. This reads as compliance hedging, so the legal checker should decide whether one per-page line can replace the per-answer repeats. Don't rewrite it here.
- Also affects: dist/learn/basement-apartment-income-to-qualify/index.html, dist/learn/buying-a-home-with-a-well-in-utah/index.html, dist/learn/california-first-time-home-buyer-programs/index.html, dist/learn/credit-score-to-buy-a-house-utah/index.html, dist/learn/fha-condo-approval-utah/index.html, dist/learn/first-time-homebuyer-definition/index.html, dist/learn/florida-hometown-heroes-and-homestead/index.html, dist/learn/gift-funds-for-down-payment/index.html, dist/learn/how-to-remove-pmi-or-fha-mip/index.html, dist/learn/idaho-first-time-home-buyer-programs/index.html, dist/learn/mortgage-preapproval-and-rate-shopping/index.html, dist/learn/radon-testing-when-buying-a-home-in-utah/index.html, dist/learn/self-employed-mortgage-utah/index.html, dist/learn/seller-concessions-limits/index.html, dist/learn/texas-cash-out-refinance-rules/index.html, dist/learn/texas-homestead-exemption-and-escrow/index.html, dist/learn/usda-loans-northern-utah/index.html, dist/learn/utah-20000-new-construction-assistance/index.html, dist/learn/utah-closing-costs/index.html, dist/learn/utah-first-time-home-buyer-programs/index.html, dist/learn/utah-housing-firsthome-vs-fha/index.html, dist/learn/utah-loan-limits-2027/index.html, dist/learn/utah-primary-residential-exemption/index.html, dist/learn/utah-repc-appraisal-and-financing-deadlines/index.html, dist/learn/va-loans-hill-air-force-base/index.html, dist/learn/what-if-the-appraisal-comes-in-low/index.html

## Stage 4: editor-in-chief sign-off

**Verdict: REVISE.** December 9, 2026. Scope: all 877 applied edits in this record, the skipped, rejected and legal-only lists, and spot-checks of the live `dist/` pages (homepage, `/mortgage-rates/`, `/loan-options/`, `/reverse-mortgage/`, `/realtors/`, `/realtors/training/`, `/home-buying-guide/`, `/sitemap/`, Alan's team page, 4 city guides, 2 Learn guides). `npm test` passes.

Most of the batch is good: the homepage "There's a lot…" repeat is gone and the approved opener is kept, the "live rate quote" claim is gone, the new wording has no AI tells, the city-guide intros use facts from each page's own utility section, and the button labels are tighter. Three things keep me from approving: legal-sensitive wording was changed without a legal-checker PASS (and this record says those flags were "not changed"), two edits change facts, and stage 3 never ran.

### Must change before an APPROVE

1. **Blocker: legal gate.** These applied edits touch legal-sensitive wording and need a `summit-legal-checker` PASS. Correct the "Legal-only flags (17, not changed)" heading: L7, L8, L15 and L17 were changed by applied edits.
   - Learn guides, 158 edits (255 onward): every per-answer hedge ("How this applies to you depends on your full scenario…", "The final answer depends on your full scenario and the lender's review of it.", "It depends on your full scenario…") was removed from all 26 guides and their FAQ JSON-LD. That is flag L17, which was marked "FLAG ONLY, don't rewrite". The page-level line "Programs, limits and guidelines change; approval isn't guaranteed." remains, so it is probably fine, but legal decides.
   - Homepage edits 516–517 and `/mortgage-rates/` edits 554–556: the rate-quote heading and intro (L7/L15).
   - Homepage edit 522: the second-opinion steps, including removal of "the best loan we can offer" (L8).
   - `/loan-options/` edit 617 replaces the E3 wording legal resolved ("FHA allows a smaller down payment than many buyers expect, and HUD sets the minimum based on your credit score."). Edits 618–619 rewrite the VA and USDA "no down payment" lines, which are down-payment terms under 12 CFR 1026.24(d). The wording was already there before this review, but it was rewritten here.
   - `/reverse-mortgage/` edit 586: the HECM due-date and non-borrowing-spouse sentence. The "rules above" it points to do exist on the page.
2. **Blocker: stage 3 missing.** This record has no `summit-content-second-review` section. Run it after the fixes below.
3. **Major: changed fact, `/realtors/` (edit 654).** The current text says "Summit agent accounts for saving tool work are opening soon." `/realtors/sign-in/` already offers that sign-in, so the two pages contradict each other, and "opening soon" makes a timing promise. Change it to: "Check your buyers' loan status in the ARIVE agent portal. Your Summit agent account saves your tool work. They're separate sign-ins."
4. **Major: Alan's first-person bio (edit 692, also in `content/team/alan-blood.json`).** QC's own rule (R10) says Alan approves any first-person change, and this edit was applied without his approval. It also cuts "In 30 years of mortgage lending" from his intro. Either Alan approves the new text, or it goes back to: "In 30 years of mortgage lending, I've helped thousands of families buy homes, refinance, and invest in real estate. I'll explain what your options actually cost, take care of the details, and help you decide what makes sense for you." (with curly apostrophes)

### Minor and polish (fix in the same pass)

5. Minor, `/learn/keeping-your-home-as-a-rental/` (edits 358–359, page and JSON-LD). The answer drops the 75% figure, so it now reads as if all of the rent counts. Change "Under Fannie Mae's current guide, the rent can offset the old home's payment but can't add to your income." to "Under Fannie Mae's current guide, 75% of the expected market rent can offset the old home's payment but can't add to your income."
6. Minor, `/realtors/training/` (two places): "October 15, 2026 · A Summit loan officer" → "Oct. 15, 2026 · A Summit advisor". The list sits next to "Nov. 12, 2026 · A Summit advisor".
7. Minor, `/home-buying-guide/` FAQ "Can Summit look at a quote I already have?" (page and JSON-LD). Replace "Yes. Have your quote handy when you call. We'll walk through what's included and show you how our quote compares on the monthly payment and cash you'd need at closing." with "Yes. Call us and we'll tell you how to send it securely. Then we'll compare it with ours on the monthly payment and the cash you'd need at closing." This makes it match the homepage answer and the "uploads aren't switched on" note.
8. Minor, homepage rate section: `<a href="#meet-the-team">Find an advisor</a>` → `Meet the Summit team`. Both links go to the same place, and "Meet the Summit team" is the approved label in voice-and-decisions.md.
9. Minor, homepage Expert Results: "Estimate up-front costs" → "Estimate my upfront costs". It goes to the same page as the FAQ link a screen below, and "upfront" is the site's spelling (28 to 1).
10. Minor, `/sitemap/` (two links to `/reviews/`): "Read our Google reviews" → "Client reviews". The link goes to `/reviews/`, not Google, and the footer change is site-wide.
11. Polish, homepage h2 "Compare your loan options" → "Compare your mortgage options". It's the same tool as the `/mortgage-rates/` h1.
12. Polish, `/affordability/`: "Build your Home Plan" → "Build my Home Plan". The site uses "Build my Home Plan" 59 times.
13. Polish, Alan's team page: "Send your question to the Summit team, marked for Alan." → "Email your question for Alan to the Summit team."

### Noted, no change now

- The 44 city intros now all end with a signpost to the sections below ("…are below", "Scroll down for…", "further down"). It's accurate, but it reads as a formula. Vary or cut it in the next pass.
- In the homepage reviews section, "Read our Google reviews" and "See every review on Google" go to the same URL. Dropping one is a layout change, so it goes to the design gate.
- Still open from this record: the 26 reverted edits need shorter titles and a shorter `/loan-options/` description, and L1–L6 and L9–L16 are still waiting for legal.

**Re-run:** the fix step for items 3–13, then `summit-legal-checker` on item 1 and on items 3 and 5, then stage 3 (`summit-content-second-review`), then back to stage 4. The other applied edits don't need to be redone.

## Fix-up round

December 9, 2026, `summit-legal-checker` (not Summit's lawyer; working answers with sources). Scope: stage 4 item 1 (legal gate), item 3 (`/realtors/` edit 654), item 4 (Alan's bio, edit 692) and the 26 reverted title/description edits. Items 2 and 5–13 are not part of this round. The checker does not edit `dist/`: the page edits below are for the main session to apply, then run `node tools/seo/site-seo.mjs dist`, `node tools/chat/build-knowledge.mjs` and `npm test`.

### Legal gate (stage 4 item 1): all PASS

| Edit(s) | Verdict | Reason |
|---|---|---|
| Learn guides 255 onward: per-answer "depends on your full scenario" hedges removed (flag L17) | PASS | No rule requires a hedge on each answer. The page-level line "Programs, limits and guidelines change; approval isn’t guaranteed." is still on all 26 guides (checked), with "not an offer to lend". |
| Homepage 516–517, `/mortgage-rates/` 554–556: heading and intro (L7, L15) | PASS | "Live" and "real quote" are gone, so the heading no longer contradicts the "Sample pricing only… hypothetical" label, which is unchanged on both pages (checked). Intro ends "For pricing on your own loan, give us a call." Nothing misleading under Utah Code 61-2c-301(2)(l) or Fla. Stat. 494.00165. |
| Homepage 522: second-opinion steps, "the best loan we can offer" removed (L8) | PASS | The edit removes an implied best-price claim and leaves two factual steps. The "We can’t promise our quote will be lower" line under the example table is unchanged. |
| `/loan-options/` 617: FHA line | PASS | It drops the E3 sentence but adds no down-payment figure. "You don’t have to be a first-time buyer" matches HUD’s FHA FAQ. |
| `/loan-options/` 618–619: VA "Often no down payment", USDA "Can mean no down payment" | PASS | "No downpayment" is not a Reg Z trigger term (comment 24(d)(1)-1.ii). Both lines are accurate: VA lends with no down payment up to the appraised value, and USDA guaranteed loans can reach the appraised value plus the guarantee fee (7 CFR 3555.103(a)). |
| `/reverse-mortgage/` 586: HECM review sentence | PASS | The "rules above" it points to are on the page ("When it comes due", "Non-borrowing spouses"), and they match 24 CFR 206.27(c). The new sentence adds no new rule. |

Sources (checked 2026-12-09):
- [Reg Z commentary 1026.24](https://www.consumerfinance.gov/rules-policy/regulations/1026/interp-24/)
- [VA purchase loans](https://www.va.gov/housing-assistance/home-loans/loan-types/purchase-loan/)
- [7 CFR 3555.103](https://www.law.cornell.edu/cfr/text/7/3555.103) and [24 CFR 206.27](https://www.law.cornell.edu/cfr/text/24/206.27) (Cornell LII; eCFR asked for a human check)
- [HUD FHA FAQ, first-time homebuyer](https://answers.hud.gov/FHA/s/article/How-does-HUD-define-a-first-time-homebuyer) (search result summary; the page itself wasn’t opened)
- Utah Code 61-2c-301 and Fla. Stat. 494.00165, as listed in `docs/compliance/policy-notes.md`

Side note, no change needed: comment 24(d)(1)-1.i limits the down-payment trigger to "credit sale transactions". Summit’s loans aren’t credit sales, so "3.5% down" in the Learn guides doesn’t by itself trigger extra disclosures. E3’s rewording stays as a conservative choice.

### `/realtors/` edit 654 (stage 4 item 3)

Stage 4’s suggested wording ("Your Summit agent account saves your tool work") would be wrong. `/realtors/sign-in/` says "Agent accounts aren’t available yet."

- **Main session, `dist/realtors/index.html`:** change "Check your buyers’ loan status in the ARIVE agent portal. Summit agent accounts for saving tool work are opening soon." to "Check your buyers’ loan status in the ARIVE agent portal, which has its own sign-in. Summit agent accounts for saved tool work aren’t available yet."
- **Done here:** `docs/handoff/page-copy/realtors.md` and `docs/chat/knowledge/for-realtors.md` already have the new line.
- `/realtors/sign-in/` still has a bold "Opening soon." label. That’s a timing promise, but it isn’t part of this batch. Suggested later change: drop the bold label and keep "Agent accounts aren’t available yet."

### Alan’s bio, edit 692 (stage 4 item 4): reverted

The new text dropped "In 30 years of mortgage lending". It also changed Alan’s first-person promise to "what each option costs at closing and each month". Under QC rule R10, any change to Alan’s first-person text needs his approval, so it goes back to the prior wording (curly apostrophes): "In 30 years of mortgage lending, I’ve helped thousands of families buy homes, refinance, and invest in real estate. I’ll explain what your options actually cost, take care of the details, and help you decide what makes sense for you."

- **Done here:** `content/team/alan-blood.json`, `docs/handoff/page-copy/team_member/alan-blood.md` and `docs/chat/knowledge/summit-team.md`.
- **Main session:** make the same change in `dist/team_member/alan-blood/index.html`. Until then, the team-page idempotency test fails.
- **For Alan:** approve the new wording if he wants it.

### Shorter titles and `/loan-options/` description (the 26 reverted edits)

Each title keeps the " | Summit Home Loans" ending the copy team was after. Character counts are hand-counted against `tools/tests/seo.test.mjs` (title ≤ 60, description ≤ 160).

| Page | New `<title>` | Chars |
|---|---|---|
| `/utah/marriott-slaterville/` | Buying a home in Marriott-Slaterville \| Summit Home Loans | 57 |
| `/utah/washington-terrace/` | Buying a home in Washington Terrace \| Summit Home Loans | 55 |
| `/learn/basement-apartment-income-to-qualify/` | Can basement rent help you qualify? \| Summit Home Loans | 55 |
| `/learn/how-to-remove-pmi-or-fha-mip/` | Removing PMI or FHA mortgage insurance \| Summit Home Loans | 58 |
| `/learn/seller-concessions-limits/` | Seller-paid closing cost limits \| Summit Home Loans | 51 |
| `/learn/utah-primary-residential-exemption/` | Utah primary residential exemption \| Summit Home Loans | 54 |
| `/learn/utah-repc-appraisal-and-financing-deadlines/` | Utah REPC appraisal and financing dates \| Summit Home Loans | 59 |

`/loan-options/` meta description (154 characters): "Conventional, FHA, VA, USDA, jumbo, construction, refinance and reverse mortgage options from Summit Home Loans in Kaysville, Utah, with costs to compare."

- **Legal check:** PASS. None of these has a Reg Z trigger term or a claim.
- **Main session:** edit each `<title>` (and the description), then run `node tools/seo/site-seo.mjs dist` to refresh og:title, twitter:title and the JSON-LD names, the same way the copy team did. Then run `npm test`.

### Still open after this round

- Stage 4 items 2 and 5–13.
- Stage 3 (`summit-content-second-review`).
- Flags L1–L6, L9–L14 and L16.

## Stage 3: second-level review

**Verdict: RETURN.** December 9, 2026, `summit-content-second-review`. Cold read of the homepage, `/mortgage-rates/`, `/loan-options/`, `/realtors/`, `/realtors/sign-in/`, `/realtors/training/`, `/privacy-policy/`, `/document-retention/`, Alan's team page, 4 Learn guides and 1 city guide, plus `dist/consent.mjs`; then compared with stages 1, 2, 4 and the fix-up round. No site files were edited in this stage.

The copy itself holds up: no new AI tells in the sampled pages, the Learn FAQ answers read cleanly without the per-answer hedges, and "Programs, limits and guidelines change; approval isn’t guaranteed." is on all 26 guides (checked). It goes back because the fix-up's page edits aren't in `dist/` yet, so `npm test` fails and pages contradict their own page-copy and chat files.

`npm test` (run here): **1 group fails**, "Quote report, SEO, Realtor tools":
- `team-pages.test.mjs` "a second build is a no-op": `alan-blood` changes on rebuild (bio reverted in `content/team/alan-blood.json`, not in `dist/`).
- `chat-knowledge.test.mjs` "docs/chat/knowledge matches a fresh build": `for-realtors.md` and `summit-team.md` were hand-edited ahead of `dist/`, and `policies-1.md` still has the old texting, ad-tags and retention lines.

### Blockers

1. **Alan's bio in `dist/` not reverted.** `dist/team_member/alan-blood/index.html`, bio paragraph 2.
   - Current: "I’ve helped thousands of families buy homes, refinance, and invest in real estate. I’ll show you what each option costs at closing and each month, help you decide what fits, and take care of the details."
   - New: "In 30 years of mortgage lending, I’ve helped thousands of families buy homes, refinance, and invest in real estate. I’ll explain what your options actually cost, take care of the details, and help you decide what makes sense for you."
   - Why: QC rule R10 and stage 4 item 4. Running `node tools/team/build-team-pages.mjs` (current builder, not a historical generator) produces exactly this change and nothing else (checked on a scratch copy).
2. **Chat knowledge out of step.** Rebuild with `node tools/chat/build-knowledge.mjs` only **after** the `dist/` edits in blocker 1 and major 1. Run it before them and it writes the old `/realtors/` line and the old bio back into the chat files.

### Major

1. **`/realtors/` edit 654 not applied.** `dist/realtors/index.html`, "Sign in and tools".
   - Current: "Check your buyers’ loan status in the ARIVE agent portal. Summit agent accounts for saving tool work are opening soon."
   - New: "Check your buyers’ loan status in the ARIVE agent portal, which has its own sign-in. Summit agent accounts for saved tool work aren’t available yet."
   - Why: the page-copy doc and the chat file already say the new line, so a Realtor gets one answer from the page and another from the chat.
2. **7 titles and the `/loan-options/` description not applied.** All 8 still have the old text in `dist/` (checked). Apply the fix-up table (with the two city changes in minor 2), then `node tools/seo/site-seo.mjs dist`.
3. **Stage 4 items 5–13 not applied.** Each still has its old text in `dist/` (checked): the rent answer without 75% on `/learn/keeping-your-home-as-a-rental/` (page and JSON-LD), "October 15, 2026 · A Summit loan officer", the `/home-buying-guide/` quote FAQ (page and JSON-LD), "Find an advisor", "Estimate up-front costs", "Read our Google reviews" ×2 on `/sitemap/`, "Compare your loan options", "Build your Home Plan" and "Send your question to the Summit team, marked for Alan." Use stage 4's new text. Item 5 is a fact fix, not polish: as it stands the answer reads as if all the rent counts.
4. **Privacy policy describes live pricing; the site shows sample pricing.** `dist/privacy-policy/index.html`, "Rate quotes, calculators and Home Plan".
   - Current: "When you ask for a rate quote, the loan details you enter (…) are sent to our pricing service so we can price your loan against that day’s lender rate sheets."
   - New (until live pricing is approved): "The sample rate quote, the other calculators and the Home Plan run in your browser, and the numbers you enter in them aren’t sent to Summit." Keep the pricing-service paragraph in a launch-check comment and swap it in when live pricing goes on.
   - Why: the homepage and `/mortgage-rates/` say "Sample pricing only… hypothetical, not available Summit pricing", and `dist/quote.mjs` makes no network call. Legal-sensitive (privacy statement): goes to `summit-legal-checker`. If legal prefers describing the launch state, keep it and say why in the record.

### Minor

1. **`/realtors/sign-in/` "Opening soon."** `dist/realtors/sign-in/index.html` and `docs/handoff/page-copy/realtors/sign-in.md`.
   - Current: "<strong>Opening soon.</strong> Agent accounts aren’t available yet. Until then, save packets on your own device in the appraisal prep tool."
   - New: "<strong>Agent accounts aren’t available yet.</strong> Until then, save packets on your own device in the appraisal prep tool."
   - Why: once major 1 lands, this is the only timing promise left on the Realtor pages. Do it in the same pass.
2. **Two fix-up city titles drop "Utah".** The other 42 city guides use "Buying a home in X, Utah | Summit Home Loans".
   - "Buying a home in Marriott-Slaterville | Summit Home Loans" → "Buying in Marriott-Slaterville, Utah | Summit Home Loans" (56)
   - "Buying a home in Washington Terrace | Summit Home Loans" → "Buying in Washington Terrace, Utah | Summit Home Loans" (54)
   - Why: "Utah" is the local search term, and it keeps these two in line with the rest of the set.
3. **This record's Result line.** Current: "`npm test`: all groups pass." New, after the fixes and a clean run: "`npm test`: all groups pass (re-run December 9 after the fix-up edits)." It's false as written today.

### Polish

1. **Homepage and `/mortgage-rates/` say the same thing two ways.** Homepage: "For pricing on your own loan, give us a call." → "For pricing on your own loan, call us." (matches `/mortgage-rates/`).
2. **`/loan-options/` description.** Fix-up text: "… from Summit Home Loans in Kaysville, Utah, with costs to compare." → "Compare conventional, FHA, VA, USDA, jumbo, construction, refinance and reverse mortgage options with Summit Home Loans in Kaysville, Utah." (139). The tacked-on "with costs to compare" reads like keyword filler.

### Checked, no finding

- Legal gate rows L7, L8, L15, L17, `/loan-options/` FHA/VA/USDA and the `/reverse-mortgage/` HECM sentence match the live pages.
- Cookie panel text (`panelText()`): with only GA4 set it reads "We use Google tools to count visits. They never receive what you type into a form."; the turned-off sentence is there.
- The hero "Start my application" goes to the ARIVE link Alan confirmed on 2026-12-08 (`docs/alan-decisions.md`).

**Re-run:** blocker 1 and majors 1–3 in `dist/`, minor 1–2, major 4 through `summit-legal-checker`, then `node tools/seo/site-seo.mjs dist`, `node tools/chat/build-knowledge.mjs` and `npm test`, then stage 4.

## Stage 4 re-check: editor-in-chief final sign-off

**Verdict: REVISE.** December 9, 2026. Scope: the fix-up round, the stage 3 return, the tracking team's visible text (cookie panel in `dist/consent.mjs`, `#cookies` ad-tags bullet in `dist/privacy-policy/index.html`), with `dist/` re-checked for every open item and `npm test` re-run. No site files were edited in this stage.

The copy decisions are right and I accept them: the legal gate (L7, L8, L15, L17, `/loan-options/` FHA/VA/USDA, `/reverse-mortgage/` HECM) is all PASS with sources; the fix-up correctly rejected my stage 4 `/realtors/` wording, which would have been false (`/realtors/sign-in/` says "Agent accounts aren’t available yet."); the cookie panel and ad-tags bullet read well and are in `dist/`. What blocks approval is that none of the page edits from the fix-up round or stage 3 have reached `dist/` yet, so the site still says something different from its page-copy and chat files.

`npm test` (re-run here): **1 group fails**, "Quote report, SEO, Realtor tools": `team-pages.test.mjs` "a second build is a no-op" (`alan-blood`). The chat knowledge test will also fail: `docs/chat/knowledge/policies-1.md` line 211 still has "taps a phone number, apply or booking link", while the privacy page now says "taps a phone number or an Apply or booking link".

### Still open, checked in `dist/` today (all unchanged since stage 3)

1. **Blocker:** Alan's bio, `dist/team_member/alan-blood/index.html`, paragraph 2. Still "I’ve helped thousands of families… I’ll show you what each option costs at closing and each month, help you decide what fits, and take care of the details." Apply stage 3 blocker 1 (run `node tools/team/build-team-pages.mjs`).
2. **Blocker:** chat knowledge rebuild, `node tools/chat/build-knowledge.mjs`, only after items 1, 3 and 4 are in `dist/`.
3. **Major:** `/realtors/` edit 654. Still "…ARIVE agent portal. Summit agent accounts for saving tool work are opening soon." Apply stage 3 major 1, and stage 3 minor 1 (`/realtors/sign-in/` drop the bold "Opening soon." label) in the same pass.
4. **Major:** 7 titles and the `/loan-options/` description. All 8 still have the old text (for example "Buying a Home in Marriott-Slaterville, UT | Summit"). Use the fix-up table with stage 3 minor 2 for the two city titles ("Buying in Marriott-Slaterville, Utah | Summit Home Loans", "Buying in Washington Terrace, Utah | Summit Home Loans") and stage 3 polish 2 for the description, then `node tools/seo/site-seo.mjs dist`.
5. **Major:** stage 4 items 5–13. Still old text (spot-checked: "October 15, 2026 · A Summit loan officer" on `/realtors/training/`). Item 5 (75% of market rent) is a fact fix.
6. **Major, legal-sensitive:** stage 3 major 4, privacy policy "pricing service" paragraph vs. sample-only pricing. Still in `dist/privacy-policy/index.html`. Goes to `summit-legal-checker` before it changes.
7. **Minor:** this record's Result line still says "`npm test`: all groups pass." Update after a clean run.

**Re-run:** the main session applies items 1, 3, 4 and 5 in `dist/`; `summit-legal-checker` on item 6; then `node tools/seo/site-seo.mjs dist`, `node tools/chat/build-knowledge.mjs` and `npm test`; then a stage 4 re-check (stage 3 need not re-run unless the legal checker changes wording beyond item 6).

**Only Alan can decide:** whether he wants the newer bio wording ("I’ll show you what each option costs at closing and each month…"). Until he says so, the reverted text stands. Nothing else here needs him.

## Applied to dist/

December 9, 2026, main session. Applies the fix-up round, stage 3 and the stage 4 re-check items listed below. Not committed, pushed or deployed.

Done:
- **Re-check 1, Alan’s bio:** ran `node tools/team/build-team-pages.mjs` (changed `alan-blood` only). `dist/team_member/alan-blood/index.html` now has the reverted wording.
- **Re-check 3, `/realtors/` edit 654:** `dist/realtors/index.html` now reads "…ARIVE agent portal, which has its own sign-in. Summit agent accounts for saved tool work aren’t available yet." Stage 3 minor 1 in the same pass: dropped the bold "Opening soon." label in `dist/realtors/sign-in/index.html` and `docs/handoff/page-copy/realtors/sign-in.md`.
- **Re-check 4, titles and description:** the 7 `<title>`s from the fix-up table, with stage 3 minor 2 for the two city titles (56 and 54 characters; all 7 are 51–59), and stage 3 polish 2 for the `/loan-options/` description (139). Then `node tools/seo/site-seo.mjs dist` (8 pages changed).
- **Re-check 5, stage 4 items 5–13**, each with the record’s new text:
  - 5: `/learn/keeping-your-home-as-a-rental/` 75% of market rent (page and JSON-LD).
  - 6: `/realtors/training/` "Oct. 15, 2026 · A Summit advisor".
  - 7: `/home-buying-guide/` quote FAQ (page and JSON-LD).
  - 8: homepage "Meet the Summit team".
  - 9: homepage "Estimate my upfront costs".
  - 10: `/sitemap/` "Client reviews" (both links).
  - 11: homepage h2 "Compare your mortgage options".
  - 12: `/affordability/` "Build my Home Plan".
  - 13: Alan’s team page "Email your question for Alan to the Summit team."
  - The matching lines in `docs/handoff/page-copy/` (homepage, home-buying-guide, affordability, team_member/alan-blood) were changed to match.
- **Re-check 2:** `node tools/chat/build-knowledge.mjs` after the edits above.
- **Re-check 7:** Result line updated after the clean run.
- `npm test`: All checks passed (9 of 9 groups).

Skipped:
- **Re-check 6, privacy policy "pricing service" paragraph (stage 3 major 4):** not changed. It is legal-sensitive and still needs `summit-legal-checker`, and this pass was told to leave the privacy policy alone.
- **Stage 3 polish 1** (homepage "give us a call." → "call us."): not part of the re-check list, so not applied.
- No item needed a fact only Alan knows. He still decides whether he wants the newer bio wording.

Next: stage 4 re-check.

## Stage 4: preview sign-off

**Verdict: APPROVE WITH NOTES.** December 10, 2026. `summit-content-editor-in-chief`. Scope: deploying the current wording (`dist/`, `content/`, `docs/chat/knowledge`) to the private noindex Render preview only. Checked: legal-gate wording M2, M9, M18, M27, M28, N14, N15; stage 4 re-check items 1–5 and 7 are in `dist/`; no made-up rates or reviews, no client data, no Mortgage Expert/CFG calendars, apps or reviews; `npm test` 9/9. Not covered: launch. Launch needs content stages 1–3 on the full-pass wording, the privacy-policy pricing paragraph (line 36) through legal, and Q4 (homepage videos). Known on the preview: agent-account links point to a local address and don't work for others.
