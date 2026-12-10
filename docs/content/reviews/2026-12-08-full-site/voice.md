# Full-site content review, December 8, 2026: voice (stage 1)

Reviewer: `summit-content-voice`. Report only; no site files were edited.

**Scope.** The HTML in `dist/` as it stood on December 8, 2026 (working tree, including uncommitted edits): homepage, `/buy/`, `/first-time-buyers/`, `/buy-before-you-sell/`, `/refinance/`, `/reverse-mortgage/`, `/quote-review/`, `/mortgage-rates/`, `/rate-assumptions/`, `/loan-options/` and all nine `/mortgage-loans/*` pages, `/va-home-loans/`, `/invest/`, `/home-plan/`, `/affordability/`, `/tools/`, `/compare-loan-estimates/`, `/home-buying-guide/`, `/buyer-resources/`, `/buyer-prep/`, `/get-started/`, `/client-help/`, `/booking-preview/`, `/about/`, `/about-us/team/` and all 22 bios, `/realtors/`, `/realtors/sign-in/`, `/realtors/appraisal-prep/`, `/reviews/`, `/learn/` and all 28 articles, `/utah/` plus 10 city and county guides read closely (Kaysville, Layton, Ogden, Logan, Morgan, Brigham City, North Salt Lake, Syracuse, Hyrum, Davis County, Weber County) and pattern checks run across all 49, and the six policy pages. Skipped: homepage-options, city-creek-examples, rocket-examples, `/realtors/events/`, `/realtors/training/`, `/realtors/qr-sheet/` (staff page for events), `portal/`.

**Briefs applied.** `AGENTS.md`, `docs/content/review-process.md`, `docs/handoff/voice-and-decisions.md`, `docs/handoff/page-copy/`, `docs/research/content-gap-survey.md`, `docs/compliance/policy-notes.md`, and the alan-writing-voice, human-writing-guide and summit-web-style rules.

**Counts.** 2 blocker · 16 major · 12 minor · 7 polish (37 findings).

**Legal routing.** B1, B2, M2, M10, M12, M15, m9 and m10 touch marketing claims, Reg Z trigger terms, RESPA or required notices. Send the final wording of each to `summit-legal-checker` before it ships.

**Copy of record.** Most pages have an entry in `docs/handoff/page-copy/`; every fix below must be made there too. The Learn articles have no page-copy entries. City guide text comes from `content/city-programs.json` and `content/city-financing.json` through the city guide generator (AGENTS.md rule 5: run it in a scratch copy, review the diff, then rerun `scripts/install-summit-city-places.py`).

## What already works

- The homepage keeps every approved line: "Hometown service. Wholesale pricing.", the opener, the second-opinion line, "Not ready to buy yet?", "Get the home without the hassle.", "Expert Results" and "What our clients say about working with us."
- The voice is mostly right: "you" and "we", contractions, question headings people really ask, and a useful step before a sales ask. Generic lender talk is almost gone: no "journey", "dream home", "seamless" or "streamlined" anywhere.
- The Learn articles answer first, carry dates and sources, and are the most local, specific writing on the site.
- Preview states are honest: sample pricing, uploads that aren't switched on, the booking preview and the reviews slot all say what they are.
- James Blood is contact-only everywhere: no booking link on his page, and the office takes his messages.
- The policy pages are plain and readable.

## Blockers

### B1. "Live rate quote" on a tool that only shows sample pricing
- **Where:** homepage `#rate-quote` heading and intro; `/mortgage-rates/` H1, intro and meta description.
- **Current:** "Customize your live rate quote" / "You should be able to get a real quote you can use to start looking at homes, without jumping through hoops. Tell us a little about the loan, and we’ll compare up to three options…" / meta: "Put the details for a personalized Summit Home Loans mortgage quote in one place."
- **New:** heading "Try a sample rate comparison" / "There’s a lot that goes into a rate. Tell us a little about the loan and we’ll lay out up to three options side by side, so you can see what you’d pay each month and what you’d need at closing. The rates here are samples for now. For a real quote, call us at 801-855-8535." / meta: "Try a sample rate comparison for an FHA or conventional loan, see what goes into a quote, and call Summit Home Loans for real pricing."
- **Why:** The heading promises a live, real quote, and the next line says "Sample pricing only… hypothetical". The voice brief says don't pass the quote flow off as working, and AGENTS.md rule 3 bars presenting sample numbers as real. Bring back "live" only after launch decision D2, and only for the scenarios the pricing feed actually covers. Legal-sensitive.

### B2. "Co-branded" agent tool output conflicts with the RESPA safe practice
- **Where:** `/realtors/sign-in/`, "Agent tools (LoanBaseCamp)" card.
- **Current:** "Co-branded pre-approval letters and loan comparison reports your Summit loan officer shares with you."
- **New:** "Preapproval letters and loan comparison reports your Summit loan officer shares with you. They carry Summit’s name and NMLS number."
- **Why:** Policy-notes C1, condition 2: tool output carries Summit's branding only, and Summit doesn't pay for output with the agent's name or logo. "Co-branded" says the opposite on a public page, and contradicts `/disclosures/#realtors`. Legal-sensitive: the legal checker confirms, and Alan confirms what LoanBaseCamp actually prints.

## Major

### M1. "Talk through" is still the default call to action, including the homepage search snippet
- **Where:** homepage meta description; `/first-time-buyers/`, `/buy-before-you-sell/`, `/invest/`, `/affordability/`, `/realtors/`, `/refinance/`, `/mortgage-rates/`, `/home-plan/` and `/learn/buying-a-home-with-a-well-in-utah/` (12 uses on 9 pages, plus the meta).
- **Current → New:**
  - Homepage meta: "Talk through your mortgage options with Summit Home Loans in Kaysville, Utah. Get help buying your first home, moving, refinancing, or financing a rental." → "Compare what you’d pay each month and need at closing, or get a second opinion on a quote you have. Summit Home Loans, a mortgage broker in Kaysville, Utah."
  - `/first-time-buyers/` H2 "Talk through your first purchase" → "Have a home in mind?"; button "Talk through my numbers" → "Call about my numbers"
  - `/buy-before-you-sell/` "We can talk through what to verify before you make an offer." → "We’ll tell you what to check before you make an offer."; button "Talk through my move" → "Call about my move"
  - `/invest/` "We’ll talk through what we need to check before you rely on the numbers." → "We’ll tell you what we need to check before you rely on the numbers."; button "Talk through a rental deal" → "Call about a rental"
  - `/affordability/` "Talk through my budget" → "Call about my budget"
  - `/realtors/` "Talk through a client’s situation" → "Call about a client’s deadline"
  - `/refinance/` "we’ll talk through the cost of replacing your first mortgage" → "we’ll compare the cost of replacing your first mortgage"
  - `/mortgage-rates/` "Want to talk it through? Call a local Summit advisor for help with loan options and pricing." → "Rather talk to a person? Call us for loan options and real pricing."
  - `/home-plan/` "Ready to talk it through?" → "Want us to look at your plan?"
  - Well guide H2 "Talk through a rural property" → "Buying a rural property?"
- **Why:** The voice brief names "talk through the numbers with someone in Kaysville" as language to avoid. The meta description is the first Summit sentence most searchers read. A button should say what happens when you press it: a phone call.

### M2. The rate tool offers scenarios its sample engine doesn't cover
- **Where:** homepage `#rate-quote` and `/mortgage-rates/` step 1; `/rate-assumptions/` "The loans we’re testing."
- **Current:** The form offers refinance, second home, investment property, 10-, 15- and 20-year terms, condos, 2–4 units, manufactured homes and any ZIP code. `/rate-assumptions/` says "The first comparison covers 30-year fixed purchase loans on a one-unit, single-family primary home in Davis or Weber County," even though the engine has refinance options. The engine prices FHA and conventional only.
- **New:** Above step 1: "For now, the sample covers FHA and conventional loans on a single-family home you’ll live in, in Davis or Weber County. For anything else, call us at 801-855-8535." Then make `/rate-assumptions/` list exactly what the engine prices (purchase and refinance, terms, counties, property types), once the main session confirms it in `sample-engine.mjs`.
- **Why:** The voice brief: "the UI must not imply broader program or geography coverage than the pricing engine supports." The page also contradicts its own assumptions page. Legal-sensitive.

### M3. The main buyer and loan pages skip the local information the Learn guides already have
- **Where:** `/first-time-buyers/`, `/va-home-loans/`, `/loan-options/`, all nine `/mortgage-loans/*` pages, `/refinance/`, `/reverse-mortgage/`, `/invest/`. None of them links a Learn guide (0 of 15 pages), and none mentions a Utah program, county or base.
- **Current:** `/first-time-buyers/` never mentions Utah Housing, the $20,000 new-construction help or city programs. `/va-home-loans/` never mentions Hill Air Force Base.
- **New:**
  - `/first-time-buyers/`, after "What makes up your cash to close", add: **"Is there help with the down payment in Utah?"** "Most Utah first-time buyers start by looking at Utah Housing. Its first mortgages can be paired with a second loan for the down payment, and buyers of a brand-new home may qualify for up to $20,000 more from the state. Some cities run their own programs, and they open and close during the year." Links: "Utah first-time buyer programs" · "Who counts as a first-time buyer?"
  - `/va-home-loans/`, after "What to compare", add: "Buying near Hill Air Force Base? See how the funding fee, seller credits and Utah’s $2,500 veteran grant work for buyers in Layton, Clearfield, Roy and Syracuse." Link: "VA loans near Hill Air Force Base".
  - Add one "Read more" line to each page: FHA → FirstHome vs FHA, FHA condos, PMI/MIP, credit score; conventional → PMI/MIP, gift funds, basement apartment income; USDA → USDA in northern Utah, homes with a well; high-balance and jumbo → 2027 loan limits; refinance → removing PMI or MIP; reverse → 2027 loan limits (HECM); `/invest/` → keeping your home as a rental.
- **Why:** The voice brief asks for local and specific writing, with the information a reader needs to decide. A first-time buyer on the main first-time page never learns that Utah's down payment help exists. The hub-and-spoke plan in the content-gap survey (section 6) only runs one way today. Legal: the new first-time text names no down payment percentage; the checker confirms "$20,000" is fine.

### M4. Every Learn article closes each answer with a stock hedge, even after a firm yes or no
- **Where:** all 26 sourced Learn articles, "Questions we hear": 78 uses of three rotating sentences ("How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself." / "The final answer depends on your full scenario and the lender’s review of it." / "It depends on your full scenario, so have us check the details before you count on it.").
- **Current (examples):** REPC guide: "Which REPC applies to my purchase? … Your contract will show which version you signed. How this applies to you depends on your full scenario: income, debts, credit, savings and the home itself." $20,000 guide: "Does the $20,000 have to be repaid if I sell? Yes. … The final answer depends on your full scenario and the lender’s review of it."
- **New:** Delete the stock sentence wherever the answer is a program, contract or tax rule; there it is wrong. Keep at most one hedge per article, written for its question. For example, credit guide, "Can I buy a house in Utah with a 580 credit score?": "…Whether a lender takes the file also depends on your income, debts and savings."
- **Why:** It reads machine-made, it undercuts direct answers (a contract version doesn't depend on your savings), and it repeats the footer, which already says "approval isn’t guaranteed."

### M5. 21 of 22 team bios are empty
- **Where:** `/team_member/*` (every bio except Alan's).
- **Current:** Name, title, NMLS number and buttons only.
- **New:** Ask each advisor for three facts on the pattern of Alan's bio: where they live, what they help people with most, and one personal line. Until then, add a true one-liner: "[First name] is a mortgage advisor in Summit’s Kaysville office. Email or call with your question, and [first name] or the team will get back to you." Don't invent experience or specialties.
- **Why:** Job 1 of the site is to give a referred buyer enough proof to trust Summit and reach the right person. A referred buyer opens the advisor's name and finds nothing about them.

### M6. Leaders' titles differ between the homepage and the team pages
- **Where:** homepage "Meet the Summit team"; `/about-us/team/`; bios.
- **Current:** homepage: Dillan Lewis "Summit founder and principal broker"; Alan Blood "Summit partner · 30 years in mortgage lending". Directory and bios: "President · Principal Lending Manager"; "Managing Partner · Mortgage Advisor, Reverse Mortgage Advisor". David Boyd is "Reverse Mortgage Specialist" while Alan and Colleen are "Reverse Mortgage Advisor".
- **New:** homepage: "President · Principal Lending Manager" and "Managing Partner · 30 years in mortgage lending". Use one reverse-mortgage title for all three (suggest "Reverse Mortgage Advisor").
- **Why:** "Principal broker" is a real estate license title; Utah's mortgage term is "principal lending manager." Titles should match NMLS and each other. Accuracy confirms "founder" before it is reused.

### M7. Alan's bio links to social accounts branded "The Mortgage Expert"
- **Where:** `/team_member/alan-blood/` social links.
- **Current:** Instagram "alanblood.themortgageexpert", YouTube "@AlanBloodTheMortgageExpert", TikTok "alanblood.mortgageexpert".
- **New:** Keep LinkedIn and Facebook. Remove the other three links until the handles carry Summit or Alan's own name, or until Alan confirms they are his personal accounts and that he's comfortable with the old brand name showing.
- **Why:** AGENTS.md rule 2 keeps visitors away from The Mortgage Expert brand, and the voice brief leaves CFG and Mortgage Expert branding behind. This is Alan's decision.

### M8. The Reviews page promises reviews it doesn't show
- **Where:** `/reviews/` (77 words).
- **Current:** H1 "Summit’s Google reviews" / "Read what clients wrote in full, including what they were buying or refinancing and how their loan went." and then only links. The meta description repeats the promise.
- **New:** H1 "What our clients say about working with us" (the approved heading) / "Our clients leave their reviews on Google, in their own words. We don’t rewrite, trim or pick out quotes. Until the reviews show here, you can read every one on our Google profile." / meta: "Read Summit Home Loans’ Google reviews in clients’ own words, about buying, moving up and refinancing in northern Utah."
- **Why:** The page says the reviews are here, but they aren't. The homepage block already words this honestly; reuse it.

### M9. The About page gives no reason to trust Summit
- **Where:** `/about/`.
- **Current:** "Summit is an independent mortgage brokerage in Kaysville. If you came here through a Realtor or a friend…", then links and the office address. Nothing says what a broker does for the borrower.
- **New:** Add after the intro: **"What a mortgage broker does for you"** "We don’t lend our own money. We compare loans from wholesale lenders and show you the options side by side: the rate, what you’d pay each month and what you’d need at closing. The lender you choose makes the final credit decision and funds the loan." (This is from `/disclosures/`.) Then link "Meet the Summit team" and "Read client reviews."
- **Why:** "Wholesale pricing" is half of the headline, and the page about Summit never explains it. Add years in business or the founding story only once accuracy has a source.

### M10. The quote-review page drops the approved second-opinion line and offers three overlapping paths
- **Where:** `/quote-review/`.
- **Current:** "We’ll go over the rate, lender fees, and cash to close with you…", then "Share a copy securely" (call), "Pick a time to talk" (call) and "Ask us to look at your quote" (form). The phrase "second opinion" appears only on the homepage.
- **New:** Intro: "Want a second opinion? We’ll put your quote next to ours so you can see what you’d pay at closing and each month." Merge the two call sections into **"Call us with your quote"**: "Call 801-855-8535. We’ll tell you how to send it securely, or go through it with you on the phone. Have the Loan Estimate handy." Keep "Prefer to compare the numbers on your own?" and the form.
- **Why:** The approved line belongs next to the quote comparison, and "second opinion" is one of the site's fixed terms. The homepage links "Get a second opinion" to `#second-opinion`; the refinance page and the guide link here under other names. Two call cards with the same number make the next step less clear. Legal: no promise to beat a quote, same as the homepage.

### M11. The reverse mortgage page leads with a technical calculator
- **Where:** `/reverse-mortgage/`.
- **Current order:** intro → HECM calculator (SOFR, 1-year CMT, 10-year Treasury, principal limit factors) → "Before you rely on this estimate" → "Who this loan may fit" → "What to compare" → questions.
- **New order:** intro → "Before you rely on this estimate" (rename it "What to know first") → "Who can get a HECM?" (was "Who this loan may fit") → the "Can I join the conversation if my parent is considering a reverse mortgage?" question → the calculator → "What to compare". Add to the intro: "Helping a parent decide? Start with which bills they’d still pay, then try the estimate together."
- **Why:** The brief treats reverse as a resource for the homeowner, relatives and referral advisers. A 70-year-old or their daughter shouldn't meet SOFR before learning that taxes and insurance stay theirs. "Your bills stay yours" and "Know which bills stay yours" also repeat each other; keep one.

### M12. Links promise a cash-to-close estimate the homepage estimator doesn't give
- **Where:** `/learn/seller-concessions-limits/` ("Estimate my cash to close" → `/#estimate`); `/learn/utah-closing-costs/` ("The payment estimator shows down payment, closing costs and prepaid items together" and the "Estimate my payment and cash" button); `/tools/` card "Monthly payment and cash to close… Cash to close: down payment and closing costs, less credits."
- **New:** Seller concessions: point "Estimate my cash to close" to `/first-time-buyers/#cash-estimate`. Closing costs: "Want to see your cash to close? The [first-home cash estimate](/first-time-buyers/#cash-estimate) adds your down payment, closing costs and credits. The [payment estimator](/#estimate) shows the full monthly cost." Buttons: "Estimate my cash to close" and "Estimate my payment". Tools card: title "Full monthly cost of a home", text "Set the price, down payment, rate, taxes and insurance and see what you’d pay each month."
- **Why:** `/#estimate` is a budget and monthly-cost tool with no closing-cost field. A link should do what it says. Legal: the tools card wording came from policy item E1, so the checker sees the new card.

### M13. City guides lead with 2026 loan limits in December 2026
- **Where:** 44 city pages and the county pages: the "loan limits and property taxes" block and the question "What are the 2026 loan limits in [County]?"
- **Current:** "$832,750 in 2026 ($855,400 for 2027)." / "What are the 2026 loan limits in Davis County? For a one-unit home, the 2026 conforming loan limit is $832,750…"
- **New:** "$855,400 for 2027 (up from $832,750 in 2026)." / "What are the 2027 loan limits in Davis County? For a one-unit home, the 2027 conforming loan limit is $855,400 and the FHA limit is $745,200, up from $832,750 and $744,050 in 2026." Use the right FHA figures for Box Elder and Cache, and add the FHFA 2027 source.
- **Why:** A buyer shopping now needs this year's number first. Fix it in the generator data, not by hand (rule 5).

### M14. No city guide links a Learn guide
- **Where:** all 49 `/utah/*` pages (0 of 49 link `/learn/`).
- **New:** After "Comparing options?" in the programs section, add: "Read more: [Utah first-time buyer programs](/learn/utah-first-time-home-buyer-programs/) · [2027 loan limits](/learn/utah-loan-limits-2027/) · [Why your escrow payment can rise](/learn/utah-primary-residential-exemption/)." Add the USDA guide for USDA towns (Morgan, Mountain Green, Huntsville, Ogden Valley, Brigham City, Perry, Willard, Tremonton, Smithfield, Hyrum, North Logan, Hyde Park, Providence, Nibley), and the Hill AFB VA guide for Layton, Clearfield, Roy, Syracuse, Sunset, Riverdale and Kaysville.
- **Why:** The guides link these towns, but the town pages, where local buyers land, never send them back. Make the change in the generator.

### M15. Down payment percentages and payment examples for the legal checker
- **Where and current:**
  - `/learn/utah-first-time-home-buyer-programs/`: "FHA allows 3.5% down with a credit score of 580 or higher. Fannie Mae’s HomeReady and Freddie Mac’s Home Possible allow 3% down…"
  - `/learn/utah-housing-firsthome-vs-fha/`: "A regular FHA loan allows 3.5% down from a 580 score" and "Standard FHA: 3.5% down with a 580 score, 10% down from 500 to 579."
  - `/learn/credit-score-to-buy-a-house-utah/`: "FHA allows 3.5% down with a 580 score and 10% down from 500 to 579."
  - `/learn/idaho-first-time-home-buyer-programs/`: "allow 3% down"
  - `/learn/fha-condo-approval-utah/`: "With 3% to 5% down, conventional can be a close alternative"
  - `/rate-assumptions/`: "FHA: 3.5% down… Conventional: 3% down… or 5% down."
  - `/invest/` example: "Mortgage payment, including taxes and insurance −$1,650."
- **New (if the checker agrees that policy item E3 applies):** "FHA sets its minimum down payment by credit score: one amount at 580 and above, a larger one from 500 to 579." / "Fannie Mae’s HomeReady and Freddie Mac’s Home Possible allow a smaller down payment for buyers at or under 80% of area median income." For `/invest/`, label the line "Mortgage, taxes and insurance (example)" or drop the dollar figure, as E1 did on `/tools/`.
- **Why:** E3 removed "as little as 3.5% down" from the loan pages as a Reg Z trigger term, but the same figures still appear in the Learn articles and on `/rate-assumptions/`. Whether educational program rules count as advertising is the checker's call; the voice finding is that the site should say this one way.

### M16. "Prepare a rate quote" sends readers of products the tool can't price into the tool
- **Where:** `/va-home-loans/`, `/mortgage-loans/usda-loans/`, `/jumbo-loans/`, `/high-balance-loans/`, `/construction-loans/`, `/doctor-loans/`, `/commercial-loans/`, `/more/`.
- **Current:** second button "Prepare a rate quote" → `/#rate-quote`, which prices FHA and conventional only (`sample-engine.mjs`).
- **New:** Replace it with a phone button named for the loan, for example "Call about a VA quote", "Call about a construction loan", "Ask for BluRidge Funding" (commercial). On the FHA, conventional and refinance pages, keep the link and rename it "Try a sample rate comparison."
- **Why:** Each page should have one clear next step that works for that reader. A VA or construction borrower who fills in the tool gets an FHA or conventional sample.

## Minor

- **m1. Template headings on pages that aren't one loan.** `/refinance/`, `/reverse-mortgage/`, `/mortgage-loans/more/`: "Who this loan may fit" → `/refinance/` "When a refinance makes sense", `/mortgage-loans/more/` "Situations these loans solve" (reverse: see M11). On all 12 loan pages, "How Summit can help" could say what we do ("What we’ll put side by side"), but that is optional.
- **m2. Two phone buttons side by side.** `/first-time-buyers/`, `/buy-before-you-sell/`, `/invest/`: "Talk through my numbers" and "801-855-8535" both dial the same number. Keep one button: "Call 801-855-8535". This makes the step clearer.
- **m3. "Get a mortgage quote" leads to sample pricing.** `/home-buying-guide/` ends with "Already have a home in mind? Get a mortgage quote" → `/mortgage-rates/`. New: "Already have a home in mind? [Try a sample rate comparison](/mortgage-rates/) or call us for a real quote at 801-855-8535."
- **m4. The rate-shopping window is told two ways.** `/home-buying-guide/` says "The exact window varies by model", while `/learn/mortgage-preapproval-and-rate-shopping/` and the credit guide say "The CFPB says… within 45 days count as one inquiry." New guide text: "The CFPB says mortgage credit checks within 45 days count as one inquiry, so keep your hard checks inside that window." (Accuracy confirms.)
- **m5. Generic line on the homepage and `/affordability/`.** "Buying a home can help build a more stable future for your family." Delete it; the next sentence ("Start with what you actually take home, spend, and save.") does the work.
- **m6. Filler opener on `/booking-preview/`.** "Let’s talk about what you’re looking to do, run through your options, and figure out a good next step." → "Pick a 20-minute phone call or a visit to our Kaysville office. This is a preview: nothing gets booked yet."
- **m7. Encyclopedia openers on 15 city guides.** "Layton incorporated in 1937." / "Kaysville incorporated in 1868." The better guides open with something a buyer can use (Logan: "try the routes you’d use on an ordinary weekday"). New Layton opener: "Layton has its own FrontRunner station and Ellison Park on the west side. If you’ll commute by train, time the trip from the actual address." Apply in the generator data.
- **m8. The Realtors page doesn't offer the guides agents would send most.** `/realtors/` "Send the page that answers their question": add "What do the new REPC deadlines mean for financing?" → REPC guide; "The appraisal came in low. Now what?" → low-appraisal guide; "Can my buyer use VA near Hill?" → Hill AFB guide.
- **m9. The Texas notice heading names a fund that was removed.** `/licensing/` and `/disclosures/`: "Texas consumer complaint and recovery fund notice" → "Texas consumer complaint notice". (Legal confirms.)
- **m10. The first-home cash calculator loads with a 5% down payment.** `/first-time-buyers/` defaults to price 450000, down payment 5% and a result of "Illustrative cash needed: $32,000". This is already listed as Not verified in policy-notes; it goes to the legal checker with M15.
- **m11. `/buyer-prep/` repeats the end of `/buy/` word for word.** "Know what to do next" / "Loan options and local guides" / "Take a checklist with you". Keep the "Not sure which step comes next?" call and one link to `/buyer-resources/`.
- **m12. The Kaysville guide never says Summit is in Kaysville.** `/utah/kaysville/` "Before you buy in Kaysville": add "Summit’s office is at 375 N Main St in Kaysville. Stop in if you’re looking in town."

## Polish

- **p1. Straight apostrophes on 51 pages.** All 49 city and county guides ("isn't required", "doesn't need to be repaid"), the `/booking-preview/` meta description ("Scheduling isn't live yet") and Alan's bio ("I'll explain"). Use ’ to match the rest of the site (generator data plus the bio).
- **p2. "Pre-approval" vs "preapproved".** The site says "preapproved"/"preapproval" everywhere except `/realtors/sign-in/` ("pre-approval letters"). `voice-and-decisions.md` still says "Get pre-approved." Keep "preapproved" and update the doc.
- **p3. Headings ending in periods on `/buyer-prep/`.** "Get ready to buy a home." / "Set a budget you can live with." Drop the periods; no other page uses them.
- **p4. `/licensing/` H1 is "Licensing and disclosures".** There is a separate `/disclosures/` page. New H1: "Licensing".
- **p5. The Learn hub's closing call to action covers only buy-before-you-sell.** `/learn/` "Put your numbers to it: Compare selling first, a contingent offer…" → "Run your own numbers" with the cash estimate, payment estimator and Home Plan.
- **p6. Realtor card text switches reader.** `/realtors/` "Try the actual asking price and see how your assumptions change the payment" speaks to the buyer; the other cards speak to the agent. New: "Show a buyer the monthly cost at the asking price."
- **p7. "Try booking preview" button.** Bios and `/get-started/`: "Try booking preview" → "See how booking will work".

## Verdict (stage 1, voice)

**Findings list delivered. Not ready to ship as is.** The core voice matches Alan's brief, and the Learn library is the strongest writing on the site. B1 and B2 must be fixed before anything goes live. M1 through M16 should land in the same pass, because each one either misleads a reader about what a tool or page does or leaves out local information Summit already has. Minor and polish items can follow. Send B1, B2, M2, M10, M12, M15, m9 and m10 through `summit-legal-checker`, and keep `docs/handoff/page-copy/` in step.

## Not verified

- Whether Alan approved "live rate quote" wording for after launch: check with Alan (B1).
- What LoanBaseCamp letters actually show (Summit-only or agent branding): Alan checks a sample letter (B2).
- Whether the YouTube, Instagram and TikTok accounts on Alan's bio are his own, and whether the intro video carries old branding: Alan confirms (M7).
- Dillan Lewis as "founder": accuracy confirms with Alan (M6).
- The engine's exact scope (refinance, terms, counties, property types): read `dist/mortgage-rates/sample-engine.mjs` and `zip-counties.mjs` fully. Only the product list was read (M2, M16).
- FHA limits for Box Elder and Cache on the city pages (M13): only the Davis and Weber blocks were read. The Learn limits guide gives $556,010 for 2027.
- 39 of the 49 city and county guides were pattern-checked by search, not read in full.
