# Sample rate and fee comparison: delivery and follow-up

Workflow W3, tag `sh_email_rate_comparison`. Three messages: delivery now, then day 2 and day 7. Stop on reply, booking or tag `sh_followup_stop`.

Until live pricing is approved (launch decision D2), the comparison on /mortgage-rates/ is a hypothetical sample. This email repeats only what the person typed in. It never shows a rate, APR, payment, fee or cash-to-close figure from the sample. If D2 later approves live pricing, this email needs a compliance review before any pricing is added.

Merge fields used (custom fields; confirm exact tags in the merge-field picker):
`{{contact.sh_loan_purpose}}`, `{{contact.sh_property_zip}}`, `{{contact.sh_property_type}}`, `{{contact.sh_price_or_value}}`, `{{contact.sh_term_years}}`, `{{contact.sh_loans_compared}}`

Footer for every message in this file (includes the no-offer line because the email repeats a price):

> This is not a loan offer or commitment to lend. The comparison you ran was a hypothetical sample, not available Summit pricing.
>
> Summit Home Loans LLC | NMLS #1790749
> 375 N Main St, Suite 201, Kaysville, UT 84037
> Equal Housing Opportunity
>
> You're getting this because you asked us to email your comparison from summithomeloans.com. [Unsubscribe] and we'll stop.

Sign-off for every message:

> Alan Blood
> Summit Home Loans | NMLS #[Alan's individual NMLS #]
> 801-855-8535

---

## Message 0: the summary (send immediately)

**Subject:** The comparison you ran on our site
**Alternates:**
- Your sample loan comparison, {{contact.first_name}}
- What you entered, and how to get a real quote

**Preview text:** Here's what you entered. The numbers on the site were a sample, so call when you want real pricing.

Hi {{contact.first_name}},

Here's what you entered in the comparison on our site:

- Loan purpose: {{contact.sh_loan_purpose}}
- Property ZIP: {{contact.sh_property_zip}}
- Property type: {{contact.sh_property_type}}
- Price or value: {{contact.sh_price_or_value}}
- Loan term: {{contact.sh_term_years}} years
- Loans you compared: {{contact.sh_loans_compared}}

You'll notice there are no rates in this email. The numbers on the site right now are a hypothetical sample. They show how the options compare, but they aren't pricing you could lock. We'd rather not email you numbers that look real when they aren't.

When you want actual pricing for your scenario, call 801-855-8535. We'll quote the same options with today's rates, points, fees and cash to close, and send you a written Loan Estimate when you're ready for one.

**[Run the comparison again](https://summithomeloans.com/mortgage-rates/)**

Thanks,

[Sign-off] · [Footer]

---

## Follow-up 1 (day 2)

**Subject:** Rate or points: which mattered more in your comparison?
**Alternates:**
- How to read the difference between your options
- Paying points vs. taking a higher rate

**Preview text:** A lower rate usually costs more up front. How long you keep the loan decides whether that pays off.

Hi {{contact.first_name}},

When you compared loans on our site, did one option have a lower payment but more cash due at closing?

That trade shows up in most quotes. Points and lender fees buy a lower rate. Whether they're worth it depends on how long you'll keep the loan. Divide the extra cost by the monthly savings, and you'll see how many months it takes to come out ahead.

Our rate assumptions page explains what went into the sample numbers.

**[See the rate assumptions](https://summithomeloans.com/rate-assumptions/)**

Thanks,

[Sign-off] · [Footer]

---

## Follow-up 2 (day 7)

**Subject:** Ready for real numbers?
**Alternates:**
- Your scenario, priced for today
- One call, an actual quote

**Preview text:** We'll price the options you compared with today's rates and fees.

Hi {{contact.first_name}},

This is the last email about your comparison.

If you're ready to see what you'd actually pay, call 801-855-8535. Have your price range, down payment and a rough credit picture handy, and we'll price the options you compared. [Booking link: add when the Summit calendar is live.]

Still early? A Home Plan helps you settle the budget first, and it stays on your device.

**[Make my Home Plan](https://summithomeloans.com/home-plan/)**

Thanks,

[Sign-off] · [Footer]
