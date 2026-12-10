# Realtor event: you're registered

**Draft. Needs the legal checker's review before use.**

One workflow per event, tag `event:<slug>` (the form on /realtors/events/<slug>/). Sent immediately. Copy the file's text into each event's workflow and type in that event's details. Don't use the `sh_event_*` merge fields: they hold only the latest event an agent registered for. Setup: `docs/crm/events-and-training.md`.

Footer:

> Summit Home Loans LLC | NMLS #1790749
> 375 N Main St, Suite 201, Kaysville, UT 84037
> Equal Housing Opportunity
>
> You're getting this because you registered for a Summit event on summithomeloans.com. [Unsubscribe] and we'll stop.

Sign-off:

> Alan Blood
> Summit Home Loans | NMLS #[Alan's individual NMLS #]
> 801-855-8535

---

## Message (send immediately)

**Subject:** You're registered: [event title]
**Alternates:**
- See you [weekday, month day]
- [Event title]: time and place

**Preview text:** [Weekday, month day], [start time] Mountain Time.

Hi {{contact.first_name}},

You're registered for [event title].

**When:** [weekday, month day, year], [start]–[end] Mountain Time
**Where:** [address. For an online event: "Online. We'll email the link the day before."]
**Presenter:** [name]

**[See the event page and add it to your calendar](https://summithomeloans.com/realtors/events/[slug]/)**

[The CE line from the event page, word for word.]

If you can't make it, reply to this email or call 801-855-8535 so we know.

Thanks,

[Sign-off] · [Footer]
