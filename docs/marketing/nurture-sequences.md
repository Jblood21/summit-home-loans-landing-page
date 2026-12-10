# Nurture sequences: email and text, by lead type and stage

Written December 8, 2026. Drafts only: nothing here is loaded into HighLevel, scheduled or sent. Alan approves each message once (L9), and `summit-legal-checker` clears the items listed in `growth-plan.md` section 7 before any sequence is switched on.

What this file adds: the stages after the first contact (quoted, pre-approved, under contract, closed, past client), the not-ready long game, and four type-specific sequences. It does not repeat the drafts already in `docs/crm/emails/` (newsletter W1, PDF follow-ups W2, rate comparison W3, second opinion W4 and W5); where a sequence starts from one of those, it says so.

---

## Rules for every message

- **A person first.** Automation confirms, reminds and fills gaps. It never replaces the first call, the quote or the pre-approval conversation.
- **No numbers tied to loan terms.** No rates, APRs, payments, down-payment amounts or percentages, points or "you'll save" figures in any automated email or text. Rates come only in the advisor's dated written quote.
- **Two kinds of text.** "R" texts are about the person's own question or loan, and each one needs the tag from the box that covers it. Question texts (A1, A3, C2) need `consent-sms`, from the "about my question" box. Appointment and loan texts (B2, D0, E1 to E8, K3) need `consent-sms-loan`, from the "about my loan" box. "M" texts are marketing. No form collects consent for them, so they stay off and run as email or are skipped.
- **No texts to agents.** The agent versions of E1 to E8 and the L1 text stay off until agents have their own consent text, cleared by `summit-legal-checker`. Both text boxes on the site are about the person's own question or loan. Call or email agents instead.
- **Every text** starts "Summit Home Loans:", ends "Reply STOP to opt out.", has no rates, and goes out 8 a.m. to 8 p.m. in the recipient's time zone, at most 3 in any 24 hours. Hold M texts to Texas numbers until counsel answers C3.
- **Every email** carries the footer block from `docs/crm/emails/README.md` (Summit Home Loans LLC, NMLS #1790749, the Kaysville address, Equal Housing Opportunity, HighLevel's unsubscribe link) and a "why you're getting this" line, given under each sequence.
- **Sign-off.** Sent as the assigned advisor:
  > [Advisor first and last name]
  > Summit Home Loans | NMLS #[advisor NMLS]
  > [advisor direct line] or 801-855-8535

  Alan-signed messages use "Alan Blood, Summit Home Loans, NMLS #103895, 801-855-8535". James Blood never signs a booking or sales message.
- **Stop conditions.** Every sequence stops when the contact replies, books, moves stage, says stop on any channel, or an advisor adds `sh_followup_stop`. A stage change starts the next sequence.
- **Merge fields.** `{{contact.first_name}}` with fallback "there". Anything in [brackets] is a fact to fill in or a field to map; none of it is invented.
- **Out of state.** Leads in Idaho, California, Texas or Florida go to an advisor licensed in that state and get the same sequences.

Proposed new tags (the HighLevel integrator maps them): `sh_quoted`, `sh_preapproved`, `sh_under_contract`, `sh_closed`, `sh_past_client`, `self-employed`, `sh_review_request`, `va-pcs`, `reverse`, `move-up`, `sh_agent_updates_ok` (borrower said yes to agent updates), `sh_program_notice_davis`.

---

## Sequence A: new lead, not reached yet

**Who:** every new web lead (contact, question, callback, quote review, Home Plan send, booking no-show). **Stage:** New web lead. **Goal:** one real conversation within 7 days. **Ends:** stage Contacted, a reply, or day 8.
Why line: "You're getting this because you asked Summit a question on summithomeloans.com."

| Step | When | Channel | Type |
|---|---|---|---|
| A0 | Immediately | Email | Confirmation |
| (call) | Within 5 minutes in business hours; 9:00 next business day after hours | Advisor calls; voicemail with name and direct line | Person |
| A1 | 5 minutes after a missed call | Text | R, `consent-sms` |
| A2 | Day 1, 10 a.m. | Email | Follow-up |
| (call) | Day 1, afternoon | Second call | Person |
| A3 | Day 2, 5 p.m. | Text | R, `consent-sms` |
| A4 | Day 4 | Email, with the type swap | Follow-up |
| A5 | Day 8 | Email | Close-out; Lost (no response) |

**A0. Email, immediately**
Subject: We got your question, {{contact.first_name}}
Preview: [Advisor first name] will call you from 801-855-8535.

> Hi {{contact.first_name}},
>
> Thanks for reaching out. [Advisor first name] has your question and will call you from 801-855-8535 [within a few minutes / by 9:00 tomorrow morning].
>
> If now's a bad time, reply with a better one and we'll call then. If you'd rather we text, reply and say so.
>
> [Sign-off] · [Footer]

**A1. Text, after a missed call (R, `consent-sms`)**
> Summit Home Loans: Hi {{contact.first_name}}, it's [advisor first name]. I just tried calling about your question. When's a good time to talk? Reply STOP to opt out.

**A2. Email, day 1**
Subject: When's a good time to call?
Preview: Two quick ways to pick this back up.

> Hi {{contact.first_name}},
>
> I tried you yesterday about your question and didn't want it to sit.
>
> Reply with a time that works and I'll call then. Or call me at [advisor direct line] whenever it suits you. Most first conversations take about 15 minutes, and you won't need any paperwork for it.
>
> [Sign-off] · [Footer]

**A3. Text, day 2 (R, `consent-sms`)**
> Summit Home Loans: Hi {{contact.first_name}}, [advisor first name] again. Still want help with your question? Reply with a good time and I'll call. Reply STOP to opt out.

**A4. Email, day 4 (one swap per lead type)**
Subject: [swap subject]
Preview: Something useful while you decide.

> Hi {{contact.first_name}},
>
> [Swap paragraph]
>
> When you want to talk it through, reply here or call [advisor direct line].
>
> [Sign-off] · [Footer]

| Lead type | Subject | Swap paragraph |
|---|---|---|
| First-time buyer | Which Utah programs could you use? | Utah has several down payment programs, and some of them stack. Our guide lists each one with its current rules and the date we checked them: [link to /learn/utah-first-time-home-buyer-programs/]. Send me your county, your price range and whether you've owned a home before, and I'll tell you which ones to look at. |
| Move-up buyer | What if your sale closes late? | The question most move-up buyers ask us is what it costs to carry both homes for a month or two. The overlap calculator answers it with your own numbers: [link to /buy-before-you-sell/#overlap]. Bring what you find and we'll go over both closings with you. |
| Refinance | Is a refinance worth it for you? | A refinance only makes sense if you stay in the home long enough to earn back what it costs. Send me your current mortgage statement and I'll tell you whether it's worth it this year. If it isn't, I'll say so. |
| Quote review | What we'll check on your quote | We look at the rate, the lock date, the lender fees and points, and the cash to close, then put our numbers on the same loan next to yours. If you haven't sent the quote yet, here's the secure way: [secure upload link]. |
| VA / Hill AFB | Got orders to Hill? | If you're moving to Hill, the timing that matters is your report date. Our Hill AFB guide covers the funding fee, seller credits and what to have done before your house-hunting trip: [link to /learn/va-loans-hill-air-force-base/]. |
| Self-employed | How a lender reads your tax return | Lenders count self-employed income from your tax returns, after write-offs. Our guide walks through how: [link to /learn/self-employed-mortgage-utah/]. If you're about to file, talk to us first. |
| Reverse mortgage | No swap. Reverse leads get calls, not A1, A3 or A4. The advisor calls on days 1, 3 and 7 at the "best time to call" they gave, then sends A5. | |

**A5. Email, day 8**
Subject: I'll close this out for now
Preview: Pick it back up any time.

> Hi {{contact.first_name}},
>
> I haven't been able to reach you, so I'll close out your question and stop following up.
>
> If you want to pick it back up, reply here or call 801-855-8535. We'll start right where you left off.
>
> [Sign-off] · [Footer]

---

## Sequence B: consult booked

**Who:** anyone with a booked time. **Goal:** they show up with what they need. **Ends:** the meeting is held, or rebooked.
Why line: "You're getting this because you booked a time with Summit."

**B1. Email, at booking**
Subject: You're set for [day] at [time]
Preview: Here's what to have handy. Nothing to prepare beyond that.

> Hi {{contact.first_name}},
>
> You're on [advisor first name]'s calendar for [day, date] at [time], [by phone at the number you gave us / at our office, 375 N Main St, Suite 201, Kaysville].
>
> Have these handy if you can. It's fine if you don't.
> - Your rough price range or your current loan balance
> - Any quote or Loan Estimate you already have
> - The questions you want answered
>
> Need a different time? [Reschedule link] or call 801-855-8535.
>
> [Sign-off] · [Footer]

**B2. Text, 2 hours before (R, `consent-sms-loan`)**
> Summit Home Loans: Hi {{contact.first_name}}, reminder that [advisor first name] will [call you / see you at our Kaysville office] at [time] today. Need to move it? Reply here. Reply STOP to opt out.

**B3. Email, 15 minutes after a no-show**
Subject: Sorry we missed you
Preview: Pick a new time when it suits you.

> Hi {{contact.first_name}},
>
> We had you down for [time] today and didn't connect. No problem. Pick a new time here: [booking link], or reply and I'll call you.
>
> [Sign-off] · [Footer]

No-shows with no reply in 24 hours move into Sequence A at A2.

---

## Sequence C: quoted

**Who:** the advisor sent a dated written quote (tag `sh_quoted`). **Goal:** application started. **Ends:** Application started, Lost, or day 21.
Why line: "You're getting this because a Summit advisor sent you a quote."

The quote itself goes from the advisor by email, with its date and disclosures. Automation never restates a rate or a figure from it.

**C1. Email, day 2**
Subject: Questions about your quote?
Preview: Three lines worth a second look.

> Hi {{contact.first_name}},
>
> When you go over the quote I sent, these are the three lines that tell you the most:
> - Check the lender fees and points together. They're what you pay for the rate.
> - Look at cash to close, not only the down payment.
> - Note the date on the quote. Pricing moves every day, so a quote is good for the day it's priced.
>
> If anything on it doesn't match what we talked about, reply and tell me. That's the fastest way to fix it.
>
> [Sign-off] · [Footer]

**C2. Text, day 5 (R, `consent-sms`)**
> Summit Home Loans: Hi {{contact.first_name}}, [advisor first name] here. Any questions on the quote I sent? Happy to go over it by phone. Reply STOP to opt out.

**C3. Email, day 10**
Subject: Want me to refresh your quote?
Preview: Your quote was priced on [quote date].

> Hi {{contact.first_name}},
>
> Your quote was priced on [quote date]. Pricing changes every day, so if you're still deciding, I'd rather send you fresh numbers than have you compare against old ones.
>
> Reply "refresh" and I'll send an updated quote on the same loan. If your plans changed, tell me that too, and I'll adjust or close it out.
>
> [Sign-off] · [Footer]

**C4. Email, day 21**
Subject: Should I keep your file open?
Preview: Either answer is fine.

> Hi {{contact.first_name}},
>
> I haven't heard back on your quote, so I want to check: are you still planning to [buy / refinance], or should I close your file for now?
>
> If the timing's off, I'll check in once [in a couple of months], and you can call 801-855-8535 any time before that.
>
> [Sign-off] · [Footer]

No reply after C4: Lost (not ready) and Sequence H.

**Refinance swap for C1** (replace the bullets):
> - Look at what the refinance costs in total: lender fees, points and title.
> - Divide that by what you'd save each month. That's how many months it takes to earn the cost back.
> - Ask yourself whether you'll keep the home and the loan longer than that. If not, it isn't worth it, and I'll tell you the same.

---

## Sequence D: pre-approved and shopping

**Who:** stage Pre-approved, purchase. **Goal:** they go under contract with Summit, with a current letter, and the agent stays informed. **Ends:** Under contract, Lost, or week 9 (advisor call).
Why line: "You're getting this because you're pre-approved with Summit."

| Step | When | Channel | Type |
|---|---|---|---|
| D0 | Day the letter is issued | Email from the advisor, plus text | R, `consent-sms-loan` |
| D1 | Week 1 | Email | Request follow-up |
| D2 | Week 2 | Email | Request follow-up |
| D3 | Week 3 | Text | M (off; send it as an email) |
| D4 | Week 4 | Email | Request follow-up |
| D5 | Week 6 | Email | Letter freshness |
| D6 | Week 8 | Email | Price range check |
| (call) | Week 9 or before the letter's documents expire | Advisor call | Person |

**D0. Email, day of the letter**
Subject: Your pre-approval letter
Preview: What it covers, and three things to do before you write an offer.

> Hi {{contact.first_name}},
>
> Your pre-approval letter is attached, dated [date]. It's based on the income, assets and credit we've reviewed so far.
>
> Before you write an offer:
> - Send me the address first. I'll check the taxes, HOA and anything about the property that could change the loan.
> - Don't open new credit or finance anything big, like a car or furniture, until after closing.
> - Keep your pay stubs and bank statements coming as they arrive. I'll need fresh ones before closing.
>
> Want your agent to hear from us as things move? Reply "yes, update my agent" with their name, and I'll let them know when you're pre-approved, when the appraisal is back and when you're clear to close. Nothing goes to them without your OK.
>
> [Sign-off] · [Footer]

**D0. Text, same day (R, `consent-sms-loan`)**
> Summit Home Loans: Hi {{contact.first_name}}, your pre-approval letter is in your email. Found a house? Send me the address before you write the offer. Reply STOP to opt out.

**D1. Email, week 1**
Subject: Found anything yet?
Preview: What to send me the day you find the one.

> Hi {{contact.first_name}},
>
> How's the search going? When you find a house you want to offer on, send me three things: the address, the asking price, and the date your agent wants the offer in. I'll update your letter to match the offer, so the seller sees a letter written for their house.
>
> [Sign-off] · [Footer]

**D2. Email, week 2**
Subject: Why we ask you not to open new credit
Preview: A new card or car loan can change your approval before closing.

> Hi {{contact.first_name}},
>
> Lenders check your credit again shortly before closing. A new credit card, a car loan or furniture on payments adds a new debt and can drop your score, and either one can change what you're approved for.
>
> If you need to buy something big before closing, call me first. We'll see what it does to your loan before you sign anything.
>
> [Sign-off] · [Footer]

**D3. Text, week 3 (M, off; send it as an email)**
> Summit Home Loans: Hi {{contact.first_name}}, [advisor first name] checking in. Any houses you're serious about? Send me the address and I'll look at it before you offer. Reply STOP to opt out.

**D4. Email, week 4**
Subject: Inspection and appraisal: what each one does
Preview: One protects you, one protects the loan. You need both.

> Hi {{contact.first_name}},
>
> Once you're under contract, two people look at the house, and they're looking for different things.
>
> The inspector works for you. They check the roof, the furnace, the wiring and anything else that could cost you money. The appraiser works for the loan. They estimate what the home is worth, and the loan is based on that number.
>
> Utah's purchase contract now gives each one its own deadline. Our guide walks through them: [link to /learn/utah-repc-appraisal-and-financing-deadlines/].
>
> [Sign-off] · [Footer]

(Idaho, California, Texas and Florida contacts: drop the last paragraph.)

**D5. Email, week 6**
Subject: Let's keep your letter current
Preview: I'll need fresh pay stubs and statements soon.

> Hi {{contact.first_name}},
>
> Your letter is dated [letter date]. Pay stubs and bank statements go stale after a while, and a seller's agent will notice an old letter.
>
> When you get your next pay stub and statement, send them through your secure link: [ARIVE link]. I'll update your letter so it's ready when you find the house.
>
> [Sign-off] · [Footer]

**D6. Email, week 8**
Subject: Still looking? Let's look at your price range again
Preview: The market or your plans may have moved.

> Hi {{contact.first_name}},
>
> You've been looking for about two months. That's normal. It's also a good time to check whether your price range still fits what you're seeing, and whether anything's changed on your end.
>
> Reply with a good time and I'll call, or call me at [advisor direct line].
>
> [Sign-off] · [Footer]

---

## Sequence E: under contract and in process

**Who:** stage Under contract (purchase) or in process (refinance). **Goal:** close on time with no surprises, and an agent who'd send the next buyer. **Ends:** Closed won.
Why line: "You're getting this because Summit is handling your loan."

These go out when the advisor or processor moves the loan to each milestone. If the loan system (ARIVE) already sends a milestone notice, keep only one; don't send both.

Borrower texts need `consent-sms-loan`. The agent texts below are drafts and stay off (see the rules at the top). With the borrower's OK, call or email the agent.

| Step | Trigger | To borrower | To agent (off; only with `sh_agent_updates_ok`) |
|---|---|---|---|
| E1 | Contract received | Email + text | Text |
| E2 | Appraisal ordered | Text | Text |
| E3 | Appraisal back | Email + text | Text |
| E4 | Conditions list sent | Email | none |
| E5 | Clear to close | Email + text | Text |
| E6 | Closing Disclosure sent | Email | none |
| E7 | Closing documents out to title | Text | Text |
| E8 | Funded / recorded | Text | Text |

**E1. Email to borrower, contract received**
Subject: We have your contract. Here's what happens next.
Preview: Your deadlines, and what we need from you this week.

> Hi {{contact.first_name}},
>
> Congratulations on getting under contract on [property address]. We have the contract and we're on it.
>
> The dates that matter:
> - Appraisal deadline: [date]
> - Financing deadline: [date]
> - Settlement date: [date]
>
> What we need from you this week: [list from the processor]. Upload through your secure link: [ARIVE link].
>
> I'll update you at each step. If anything changes on your side, like a job, a big purchase or a new deposit, tell me first.
>
> [Sign-off] · [Footer]

(Utah contracts use "appraisal deadline" and "financing deadline." Other states: use the contract's own deadline names.)

**E1. Text to borrower (R, `consent-sms-loan`)**
> Summit Home Loans: Hi {{contact.first_name}}, we have your contract on [street]. Check your email for your deadlines and what we need this week. Reply STOP to opt out.

**E1. Text to agent (off)**
> Summit Home Loans: Hi [agent first name], it's [advisor first name]. We have [buyer first name]'s contract on [street]. Appraisal deadline [date], financing deadline [date]. I'll update you at each step. Reply STOP to opt out.

**E2. Text, appraisal ordered (borrower R, `consent-sms-loan`; agent version off)**
> Summit Home Loans: The appraisal on [street] is ordered. The appraiser will call to set a time to see the home. Reply STOP to opt out.

**E3. Email to borrower, appraisal back**
Subject: Your appraisal is back
Preview: [Came in at or above the price / Came in below the price. Here are your options.]

> Hi {{contact.first_name}},
>
> The appraisal on [property address] is back. [Choose one:]
>
> [At or above price:] It supports the price, so we're moving on to final underwriting.
>
> [Below price:] It came in below the price. That's a problem we can work with. Your options usually include asking the seller to lower the price, covering the difference in cash, splitting it, or challenging the appraisal with better sales. Our guide explains each one: [link to /learn/what-if-the-appraisal-comes-in-low/]. Call me today, because your appraisal deadline is [date].
>
> [Sign-off] · [Footer]

**E3. Texts**
> Borrower (R): Summit Home Loans: Your appraisal on [street] is back. Details are in your email. [Below price only: Please call me today.] Reply STOP to opt out.
>
> Agent (off): Summit Home Loans: [Buyer first name]'s appraisal on [street] is back. [It supports the price. / It came in under. Calling you and the buyer now.] Reply STOP to opt out.

**E4. Email, conditions list**
Subject: Here's what the underwriter needs
Preview: A short list, and how to send it.

> Hi {{contact.first_name}},
>
> The underwriter has reviewed your file and needs a few more things before final approval:
>
> [Conditions list from the processor]
>
> Upload them through your secure link: [ARIVE link]. The sooner they're in, the sooner we're clear to close. If something on the list doesn't make sense, call me and I'll explain why they're asking.
>
> [Sign-off] · [Footer]

**E5. Email to borrower, clear to close**
Subject: You're clear to close
Preview: What happens between now and signing.

> Hi {{contact.first_name}},
>
> You're clear to close. Here's what comes next:
> - You'll get your Closing Disclosure. Read it, compare it with your last Loan Estimate, and call me with any question. You have three business days with it before you sign.
> - Title will send the amount to bring to closing and how to send it. Before you wire money, call the title company at a number you already have, not one from an email. Wire fraud targets home buyers at exactly this step.
> - Signing is set for [date and time] at [title company].
>
> [Sign-off] · [Footer]

**E5. Texts**
> Borrower (R): Summit Home Loans: You're clear to close on [street]. Your Closing Disclosure is coming next. Before you wire any money, call title at a number you already know. Reply STOP to opt out.
>
> Agent (off): Summit Home Loans: [Buyer first name] is clear to close on [street]. Signing set for [date]. Reply STOP to opt out.

**E6. Email, Closing Disclosure sent**
Subject: Your Closing Disclosure is ready
Preview: Compare it with your Loan Estimate before you sign.

> Hi {{contact.first_name}},
>
> Your Closing Disclosure is in your secure portal. Put it next to your most recent Loan Estimate and check the loan amount, the rate, the cash to close and the monthly payment. If anything changed that you didn't expect, call me before signing day.
>
> [Sign-off] · [Footer]

**E7. Text, documents out to title (borrower R, `consent-sms-loan`; agent version off)**
> Summit Home Loans: Your closing documents are at [title company]. See you at signing on [date]. Reply STOP to opt out.

**E8. Text, funded (borrower R, `consent-sms-loan`; agent version off)**
> Summit Home Loans: Your loan funded and the home is yours, {{contact.first_name}}. Congratulations from all of us at Summit. Reply STOP to opt out.

**Refinance swap:** skip E1's contract and appraisal deadlines (use "your expected closing date"), skip all agent texts, and add to E5: "Your new loan has a three-business-day right to cancel after signing if it's a refinance of your primary home. Your first payment on the new loan is due [date]."

---

## Sequence F: closed, first 30 days

**Who:** stage Closed won. **Goal:** the property tax exemption filed (Utah), and a client who knows where to make payments. **Ends:** day 31, then Sequence G.
Why line: "You're getting this because Summit handled your home loan."

| Step | When | Channel |
|---|---|---|
| F0 | Closing day | Email from the advisor |
| F1 | When staff add `sh_review_request` | Email |
| F4 | Day 7, Utah purchases only | Email |
| F2 | 7 days after F1, only if no review | Email |
| F3 | Day 14 | Email |
| F5 | Day 30 | Email |

**F0. Email, closing day**
Subject: Thank you, {{contact.first_name}}
Preview: A few things to keep, and who to call.

> Hi {{contact.first_name}},
>
> Thank you for trusting us with your loan. It was good working with you.
>
> Keep your closing documents somewhere you can find them. You'll want them at tax time and if you ever refinance or sell.
>
> Questions after closing come to us first, even when they're about another company's letter. Call 801-855-8535.
>
> [Sign-off] · [Footer]

F1 and F2 are workflow W12 (`docs/crm/highlevel-opportunities.md` #8). They don't start on their own after a closing. Staff add the tag `sh_review_request` to the closed clients Summit chooses to ask.

**F1. Email: review request**
Subject: Would you share how it went?
Preview: A Google review helps the next family find us.

> Hi {{contact.first_name}},
>
> If you have two minutes, would you write a Google review about working with us? Say whatever's true, good or bad. It helps other Davis County families decide who to call.
>
> [Leave a Google review]([direct Google review link])
>
> [Sign-off] · [Footer]

F1 text version (off: it's marketing, and neither text box covers it):
> Summit Home Loans: Hi {{contact.first_name}}, thanks again for working with us. If you have two minutes, a Google review helps other families find us: [short link]. Reply STOP to opt out.

**F2. Email, 7 days after F1, only if no review yet**
Subject: One more ask
Preview: Then we'll leave it alone.

> Hi {{contact.first_name}},
>
> One reminder, and then I'll stop asking. If you're willing to share how your loan went, here's the link: [Leave a Google review]([direct Google review link]).
>
> [Sign-off] · [Footer]

Same message to everyone we ask, with no reward. Don't choose people by how happy you think they are.

**F3. Email, day 14: first payment and servicer letters**
Subject: Your first payment, and letters to watch for
Preview: Where to pay, and how to spot a fake "new servicer" letter.

> Hi {{contact.first_name}},
>
> Your first payment is due [date] to [servicer name]. You'll get a welcome letter or statement from them with your account number and how to set up autopay.
>
> Loans often change servicers in the first months. That's normal, and both the old and new companies will send you a letter. If you ever get a request to send your payment somewhere new, call the number on your last statement, or call us, before you pay. Scammers send fake servicer letters.
>
> [Sign-off] · [Footer]

**F4. Email, day 7, Utah purchases only: the property tax exemption**
Subject: File this form by September 15
Preview: Utah taxes your primary home on less of its value, but only if you apply.

> Hi {{contact.first_name}},
>
> One form can keep your payment from jumping next year.
>
> Utah taxes a primary home on 55% of its value. Starting January 1, 2027, the Utah State Tax Commission says you need to apply after any change in ownership, so the seller's exemption doesn't carry over to you. The application goes to [county name] County by September 15, and the Commission says late applications aren't accepted.
>
> If you don't file, your property taxes can be figured on the full value, and your escrow payment goes up to cover it. Our guide has the form and the county links: [link to /learn/utah-primary-residential-exemption/].
>
> This is general information, not tax advice. Your county assessor can answer questions about your property.
>
> [Sign-off] · [Footer]

**F5. Email, day 30**
Subject: How's the house?
Preview: And who to call when something comes up.

> Hi {{contact.first_name}},
>
> You've been in about a month. How's it going?
>
> Two things to keep in mind as you settle in. Your escrow account pays your property taxes and insurance, and it gets reviewed once a year, so your payment can change even though your rate doesn't. And if anything about your loan confuses you, call us before you call anyone else. We're glad to help long after closing.
>
> [Sign-off] · [Footer]

---

## Sequence G: past client, every year

**Who:** tag `sh_past_client` (31 days after closing). **Goal:** stay the lender they call and the one they recommend. **Ends:** unsubscribe or a new loan.
Why line: "You're getting this because Summit handled your home loan. We send a few notes a year."

| Step | When | Channel |
|---|---|---|
| G1 | Month 11 after closing | Email |
| G2 | Each closing anniversary | Email from the advisor |
| G3 | August 15, Utah, only in the calendar year they closed | Email |
| G4 | Mid-January | Email |
| (task) | When the advisor sees a real reason in the file: mortgage insurance may be removable, a refinance could help, a HECM question | Advisor call. Never automated |

**G1. Email, month 11**
Subject: Your escrow review is coming
Preview: Why your payment might change, and what to check now.

> Hi {{contact.first_name}},
>
> Your servicer will review your escrow account soon. If your property taxes or homeowner's insurance went up this year, your payment goes up with them.
>
> Two things worth doing before it happens:
> - Check your insurance renewal. Ask your agent whether your coverage still fits and whether a higher deductible changes the premium.
> - Check that your property tax exemption is on your tax notice[, Utah: shown as the primary residential exemption].
>
> If the new payment surprises you, send it to me and I'll help you read it.
>
> [Sign-off] · [Footer]

**G2. Email, closing anniversary**
Subject: A year in your home, {{contact.first_name}}
Preview: A quick note from [advisor first name].

> Hi {{contact.first_name}},
>
> It's been a year since you closed on [street]. I hope the house has been good to you.
>
> If someone you know is buying or refinancing, we'd be glad to help them the way we helped you. Have them call 801-855-8535 and mention your name.
>
> [Sign-off] · [Footer]

G2 text version (M, off):
> Summit Home Loans: Hi {{contact.first_name}}, it's [advisor first name]. It's been a year since you closed. I hope the house has been good to you. Reply STOP to opt out.

**G3. Email, August 15, Utah, year of closing only**
Subject: Did you file your exemption?
Preview: The Utah deadline is September 15.

> Hi {{contact.first_name}},
>
> Quick reminder: if you haven't filed your primary residential exemption application with [county name] County, the deadline is September 15. The Tax Commission says late applications aren't accepted.
>
> Here's our guide with the form and the county link: [link to /learn/utah-primary-residential-exemption/]. If you already filed, you're all set.
>
> This is general information, not tax advice.
>
> [Sign-off] · [Footer]

**G4. Email, mid-January**
Subject: Your mortgage tax form is on its way
Preview: Where to find your Form 1098.

> Hi {{contact.first_name}},
>
> Your servicer will send Form 1098 by the end of January. It shows the mortgage interest you paid last year, and your tax preparer will ask for it. If your loan changed servicers during the year, you'll get one from each.
>
> Can't find it? Check your servicer's website, or call me and I'll help you track it down.
>
> [Sign-off] · [Footer]

---

## Sequence H: not ready yet

**Who:** Lost (not ready), Lost (no response) after 30 days, and Home Plan reminder users after day 120 (lead-gen 3.3). **Goal:** come back to Summit when they're ready. **Ends:** after H3; then the monthly newsletter only if they ticked the newsletter box.
Why line: "You're getting this because you asked Summit about a home loan. This is one of three short check-ins."

**H1. Email, 30 days after Lost**
Subject: Still planning, {{contact.first_name}}?
Preview: Two free tools that work without signing up.

> Hi {{contact.first_name}},
>
> When we talked last, the timing wasn't right. That's common, and there's useful work you can do before you're ready.
>
> The Home Plan puts your budget, your savings goal and your timing in one place, and it stays on your device: [link to /home-plan/]. If you're buying and selling, the overlap calculator shows what it'd cost to carry both homes: [link to /buy-before-you-sell/].
>
> [Sign-off] · [Footer]

**H2. Email, 90 days**
Subject: Anything changed?
Preview: A new job, a raise, a move date. Any of them can change your options.

> Hi {{contact.first_name}},
>
> It's been about three months. Has anything changed: your job, your savings, your move date? Any of those can change what you can do.
>
> Reply with a good time and I'll call. It's a 15-minute conversation, and I'll tell you if it's still too early.
>
> [Sign-off] · [Footer]

H2 text version (M, off):
> Summit Home Loans: Hi {{contact.first_name}}, it's [advisor first name]. Has anything changed with your home plans? Happy to take a fresh look. Reply STOP to opt out.

**H3. Email, 180 days**
Subject: Last check-in from me
Preview: The door's open whenever you're ready.

> Hi {{contact.first_name}},
>
> This is my last check-in. When you're ready to buy or refinance, call 801-855-8535 or reply here, and we'll pick up from what you already told us.
>
> [If not on the newsletter:] If you'd like a short monthly email with northern Utah market notes and buyer questions answered, sign up here: [newsletter link].
>
> [Sign-off] · [Footer]

---

## Sequence I: self-employed, before you file (January 5 to April 15)

**Who:** tag `self-employed`, or leads from `/learn/self-employed-mortgage-utah/`, who have contact consent; plus the newsletter list in January only. **Goal:** a return review before they file. **Ends:** April 15, a reply or booking.
Why line: "You're getting this because you asked Summit about a loan as a self-employed borrower."

**I1. Email, January 5 to 12**
Subject: Before you file your 2026 taxes
Preview: Your write-offs decide the income a lender can count.

> Hi {{contact.first_name}},
>
> If you're planning to buy or refinance this year, here's something to think about before you file.
>
> Lenders count self-employed income from your tax returns after your write-offs. Every deduction that lowers your tax bill also lowers the income we can use. That's sometimes the right trade, and sometimes it costs you the house you want.
>
> Send us your last two returns through our secure link, [secure upload link], and we'll tell you how a lender would read them. Then you and your tax preparer can decide with that in front of you. We don't give tax advice; your preparer does.
>
> [Sign-off] · [Footer]

**I2. Email, February 15**
Subject: What a lender sees on your Schedule C
Preview: And why last year's return isn't the whole story.

> Hi {{contact.first_name}},
>
> Most self-employed borrowers we talk to are surprised by the same thing: a lender often looks at more than one year and may average them. A strong year after a weak one doesn't always count the way you'd expect.
>
> Our guide walks through it with the Fannie Mae rules it's based on: [link to /learn/self-employed-mortgage-utah/]. If you want us to read your returns before you file, the secure link is here: [secure upload link].
>
> [Sign-off] · [Footer]

**I3. Email, April 1**
Subject: Filing an extension?
Preview: What it means if you're buying this spring.

> Hi {{contact.first_name}},
>
> If you're filing an extension this year and planning to buy or refinance soon, call us before April 15. An extension can change which returns a lender uses and what else we'll ask you for. It's easier to plan around now than to find out in underwriting.
>
> Call 801-855-8535 or reply with a good time.
>
> [Sign-off] · [Footer]

---

## Sequence J: reverse mortgage, homeowner and family

**Who:** tag `reverse`. Starts after the reverse checklist email (W2) or the first call. Reverse leads go only to the reverse-mortgage advisors. Phone first; no automated texts. **Goal:** a family call and a counseling appointment. **Ends:** application, Lost, or J4.
Why line: "You're getting this because you asked Summit about reverse mortgages."

Family members get these emails only when the homeowner asked us to include them, and only what the homeowner agreed to share.

**J1. Email, day 3**
Subject: Questions families ask us about reverse mortgages
Preview: Who owns the home, what you still pay, and what happens later.

> Hi {{contact.first_name}},
>
> When families sit down with us about a reverse mortgage, the same questions come up:
> - Who owns the home? You do. The loan is a lien on the home, like any mortgage.
> - What do you still pay? Property taxes, homeowner's insurance, HOA dues if you have them, and upkeep. Falling behind on those can make the loan come due.
> - What happens later? The loan is usually repaid when the last borrower sells, moves out for good or passes away. Heirs can sell the home, keep it by paying off the loan, or let it go.
> - Does the balance grow? Yes. Interest and mortgage insurance are added to the balance each month.
>
> The CFPB has a plain-language overview, linked on our page: [link to /reverse-mortgage/].
>
> [Sign-off] · [Footer]

**J2. Email, day 10**
Subject: Want your family on the call?
Preview: One conversation, everyone who's helping decide.

> Hi {{contact.first_name}},
>
> Many people want a son, daughter or adviser on the call when they go over a reverse mortgage. We're glad to do that. Tell us who you'd like included and a time that works for everyone, and we'll set it up by phone or at our Kaysville office.
>
> Reply here or call [advisor direct line].
>
> [Sign-off] · [Footer]

**J3. Email, day 17**
Subject: The counseling step
Preview: Every HECM borrower meets with an independent counselor first.

> Hi {{contact.first_name}},
>
> Before anyone can apply for a HECM, the federally insured reverse mortgage, they meet with a HUD-approved housing counselor. The counselor doesn't work for us. Their job is to make sure you understand the loan and the other options you have.
>
> You can find one here: [link to https://www.hud.gov/housing-counseling]. If you'd like, we'll go over your questions with you before the session.
>
> [Sign-off] · [Footer]

**J4. Advisor call, day 24**, then one email if not reached:
Subject: I'll leave it with you
Preview: Call whenever you're ready.

> Hi {{contact.first_name}},
>
> I tried to reach you about the reverse mortgage questions you sent. I'll stop following up for now. When you or your family want to talk, call [advisor direct line] or 801-855-8535.
>
> [Sign-off] · [Footer]

---

## Sequence K: Hill AFB, PCS buyers

**Who:** tag `va-pcs` (from the "Plan my move to Hill" form or the Hill AFB guide). **Goal:** pre-approved before the house-hunting trip. **Ends:** Pre-approved (then Sequence D) or Lost.
Why line: "You're getting this because you asked Summit about buying near Hill Air Force Base."

**K1. Email, immediately**
Subject: Let's plan your move to Hill
Preview: What we need, and when.

> Hi {{contact.first_name}},
>
> Thanks for reaching out. To line up your pre-approval before your house-hunting trip, here's what helps:
> - Your report date, and when you plan to visit
> - Your orders, when you have them
> - Your Certificate of Eligibility, or we can request it for you
> - Your last two Leave and Earnings Statements
>
> [Advisor first name] will call you [within a few minutes / by 9:00 tomorrow morning]. If you're overseas or on a different schedule, reply with the best time in your time zone.
>
> [Sign-off] · [Footer]

**K2. Email, day 5**
Subject: Which towns are close to Hill?
Preview: Commutes, USDA areas and what to know about each.

> Hi {{contact.first_name}},
>
> Most Hill families look in Layton, Clearfield, Roy, Syracuse and Kaysville. We have a page on each with the local programs and what to know before you buy: [links to the five city pages].
>
> Our Hill AFB guide covers the VA funding fee, seller credits and the Utah veteran grant: [link to /learn/va-loans-hill-air-force-base/].
>
> [Sign-off] · [Footer]

**K3. Text, day 10 (R, `consent-sms-loan`)**
> Summit Home Loans: Hi {{contact.first_name}}, [advisor first name] here. Have your orders come through? Send them when you can and I'll get your pre-approval started. Reply STOP to opt out.

---

## Sequence L: Realtor partners

**Who:** Realtor partners pipeline. **Goal:** agents send buyers and hear back without chasing. Counsel (C1) reviews L4 before it runs.
Why line: "You're getting this because you're a Realtor who works with Summit."

**L1. Email to agent, the moment a buyer referral arrives**
Subject: Got it. We'll call [buyer first name] today.
Preview: And we'll keep you posted with their OK.

> Hi [agent first name],
>
> Thanks for sending [buyer first name] our way. [Advisor first name] will call them [within one business hour].
>
> Once [buyer first name] says it's OK, we'll let you know when they're pre-approved, when the appraisal is back and when they're clear to close.
>
> [Sign-off] · [Footer]

**L1. Text to agent (off)**
> Summit Home Loans: Thanks, [agent first name]. We'll call [buyer first name] [within one business hour] and update you once they OK it. Reply STOP to opt out.

**L2. Email, new agent signup, day 0**
Subject: Thanks for signing up, [agent first name]
Preview: Who to call, and the pages buyers ask about most.

> Hi [agent first name],
>
> Thanks for signing up. Here's how to reach us and what we can send your buyers:
> - Call or text [advisor first name] at [advisor direct line], or the office at 801-855-8535.
> - Send buyers these pages when they ask: cash to close [link], buy before you sell [link], compare two quotes [link], appraisal prep for your listings [link].
>
> [Advisor first name] will call you this week to set up a short intro.
>
> [Sign-off] · [Footer]

**L3. Email to agent, after the buyer closes**
Subject: [Buyer first name] closed
Preview: Thanks for the referral.

> Hi [agent first name],
>
> [Buyer first name] closed on [street] today. Thanks for trusting us with your buyer. If anything about the loan comes up after closing, have them call us directly.
>
> [Sign-off] · [Footer]

**L4. Monthly partner email (after counsel C1)**
Subject: [Topic], from the lender side
Preview: One page you can send buyers this month.

> Hi [agent first name],
>
> This month's question from buyers: [question, e.g. "What happens if the appraisal comes in low?"]
>
> [Two or three sentences answering it from the lender side.]
>
> Here's the page to send your buyer: [link]. If you want to talk through a deal, call [advisor direct line].
>
> [Sign-off] · [Footer]

**L5. Dormant (no referral in 6 months)**: one personal call from the advisor or Alan, then L4 quarterly only.

---

## Not verified

- Utah exemption facts in F4 and G3 come from Summit's guide, which cites the Tax Commission; not re-read on the Commission's site this session.
- "Three business days" for the Closing Disclosure and the refinance right to cancel in E5 and E6 are standard federal rules (TRID, Reg Z rescission) stated from background knowledge; the legal checker should confirm the wording.
- Reverse mortgage descriptions in J1 and J3 follow the CFPB and HUD pages linked on `/reverse-mortgage/`; not re-read this session.
- Whether ARIVE already sends any of the E milestone notices: check with the processor before switching on E.
- Hill AFB towns in K2 come from the content survey's VA list.
- HighLevel's ability to send by recipient time zone and cap texts per day: check in the sub-account.
