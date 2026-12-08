# Second opinion: request received (A) and quote received (B)

Part A: workflow W4, tag `sh_second_opinion_request` (the form on /quote-review/). Part B: workflow W5, tag `sh_second_opinion_upload`, added when the quote file actually arrives through the secure upload (vendor not chosen yet; see policy notes item 7). Each is a single email; the advisor's task (W5) is the follow-up, not more automated email. W6 alerts the advisor at the same time as part A.

Never ask for the document by email reply. The secure link is the only way in.

Footer for both:

> Summit Home Loans LLC | NMLS #1790749
> 375 N Main St, Suite 201, Kaysville, UT 84037
> Equal Housing Opportunity
>
> You're getting this because you asked Summit to review a mortgage quote on summithomeloans.com. [Unsubscribe] and we'll stop.

Sign-off for both:

> Alan Blood
> Summit Home Loans | NMLS #[Alan's individual NMLS #]
> 801-855-8535

---

## Part A: we got your request (send immediately)

**Subject:** We got your request to review your quote
**Alternates:**
- Next step: send us your quote securely
- {{contact.first_name}}, here's how to send your quote

**Preview text:** Don't email the document. We'll send a secure link, or you can call and we'll walk you through it.

Hi {{contact.first_name}},

Thanks for asking us to look at your quote. Here's what happens next.

We'll send you a secure link to upload your Loan Estimate or written quote. Please don't reply with the document attached, since email isn't a safe place for it. [When the upload vendor is chosen: replace the line above with the secure upload link, e.g. "Upload it here: {{custom_values.secure_upload_link}}".]

Before you upload, black out your Social Security number and any full account numbers. We don't need them to review the quote.

Uploading doesn't start an application or lock a rate, and you don't have to move your loan to Summit for us to look.

Rather talk now? Call 801-855-8535 and have the quote in front of you.

Thanks,

[Sign-off] · [Footer]

---

## Part B: we got your quote (send when the file arrives)

**Subject:** We got your quote, {{contact.first_name}}
**Alternates:**
- Your quote is in. Here's what we'll check.
- Quote received

**Preview text:** We'll go over the rate, lender fees and cash to close, then get back to you.

Hi {{contact.first_name}},

Your quote came through. Thanks for sending it.

Here's what we'll look at:

- Check that the rate, the lock status and the date make sense together.
- Add up the lender fees and points, and see what they're buying.
- Look at the cash to close and what's included in it.
- Flag anything that looks different from what you were told.

We'll get back to you by [response time, confirm with Alan], by email or by phone if you gave us a number. If something on your quote has a deadline, like a rate lock expiring, reply and tell us the date so we can look sooner.

Thanks,

[Sign-off] · [Footer]
