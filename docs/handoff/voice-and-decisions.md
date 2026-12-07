# Summit Home Loans: voice and decisions

Use this as the brief for the next iteration of the private Summit website. The supplied current build is the starting point. Keep approved decisions unless Alan changes them; implementation details below describe the draft, not an instruction to publish.

## Purpose and audiences

Summit is an independent mortgage brokerage in Kaysville, Utah. The site should feel like the online front door of a real Davis County business, not a national lead generator. It has three jobs:

1. Give a referred buyer enough proof to trust Summit and a clear way to reach the right person.
2. Give people something useful before asking them to apply or share their information: compare a quote, check a budget, plan cash to close, or work out whether to buy before selling.
3. Give Realtors a page or tool they can send to a buyer with a specific question. Keep current-client help separate from new business.

The priority homepage audience includes buyers with a purchase and sale to coordinate. Give first-time buyers, move-up buyers, reverse-mortgage households and rental investors their own paths. Give VA buyers a dedicated page. Treat reverse as a resource for the homeowner, relatives and referral advisers, not only a lead form. Do not turn internal buyer price ranges into eligibility criteria or public claims.

## Preserve these choices

- **Headline:** “Hometown service. Wholesale pricing.” Keep the current opener: “There’s a lot to think about when you’re buying a home. We’ll help you compare what you’d pay each month and how much you’d need at closing.”
- **Hero actions:** “Apply Here,” “Ask a Question,” and “Meet with an Advisor.” Keep the three actions visibly distinct. Label their *real* destinations in the helper text. The current application path requests a secure link by phone; the calendar is a clearly labeled demo with a real phone fallback. Do not pass either off as a working online application or live appointment.
- **Homepage direction:** Rates first, then second opinion and real client proof; put situation links, Summit Plan, the process and educational videos where they are easy to find. The first two visual sections were a design direction Alan liked, not permission to reuse competitor copy or art.
- **Positioning proof:** Use real outcomes a buyer can compare: monthly payment, cash at closing and what changes with a different loan. Put the approved second-opinion thought next to the quote comparison: “We’ll put your quote next to ours so you can see what you’d pay at closing and each month.” Use “Go over my quote” and “Meet the Summit team” as matching colored action buttons. No promise to beat a quote.
- **Summit Plan:** Use the name “Summit Plan” and the feature heading “Not ready to buy yet?” Make it substantial, usable before applying, and no-email: compare today’s budget with owning, work out cash and savings timing, then show sale/purchase timing and potential overlap. Keep a distinct affordability and homeownership-budget path.
- **Process, proof and learning:** “Get the home without the hassle.” followed by “Get pre-approved,” “Get clear to close,” and “Move in!” Explain what Summit does at each stage. Keep “Expert Results” for the six-topic learning area; make videos different from “choose your situation” Task/Guide links. Say “Alan” for an Alan-presented video if confirmed and “we” for Summit services. Keep the approved heading “What our clients say about working with us.”
- **Design:** Warm Mountain Modern, based on Summit’s office: clean white space, authentic brick used as an accent, oak, polished concrete without cracks, muted sage/charcoal and warm leather. The first image should feel inviting; the next images should tell a different human story that supports the copy. Use real northern Utah settings where practical. At least 60% of main imagery should show people doing something. Avoid haunted-house lighting, generic stock-house imagery, visible texture seams and tabletop samples pasted everywhere. Use **Oswald** for display and **Work Sans** for body/interface. Keep button styling consistent, not every action equally prominent. See the supplied design/asset materials for implementation.

## Voice

Write the way an experienced local mortgage advisor actually speaks. Use “you,” “we,” short sentences and contractions. Lead with the buyer’s question or the decision they’re making. Give the useful next step before a sales request. Headings can be questions if a person would really ask them. Use plain terms, then the industry term if it helps the reader find the right line on a form.

- Good: “What could it cost to carry both homes for two months?” “Here’s what we need, what’s done, and what happens next.” “Call us for a secure application link.”
- Avoid generic claims and empty reassurance: “talk through the numbers with someone in Kaysville,” “streamlined and personalized,” “mortgage journey,” “dream home,” and “it’s not just X, it’s Y.” No performative eyebrows, ornamental footnotes, or invented disclosure requirements. Keep real legal, licensing and product distinctions in the right place.
- Don’t promise a rate, saving, approval, turnaround or expertise claim the underlying process cannot support. Alan’s experience belongs to Alan; do not turn it into a team-wide figure. An existing claims example should be marked as an example, not presented as a current quote.

## Benchmarks: what to borrow, what to leave

| Reference | Borrow | Leave behind |
|---|---|---|
| [City Creek Mortgage](https://citycreekmortgage.com/) | A useful first-screen action. Show the relationship between rate, points and cash up front rather than hiding it behind jargon or a lead form. Make it easy to ask for a second opinion. | Original hero assets, slogans, awards, counts and rate claims. Don’t say Summit has instant or universal pricing until the verified feed supports the exact scenario. What the site advertises and how a real quote is delivered are separate questions. |
| [The Mortgage Expert](https://www.themortgageexpert.com/) | Oswald/Work Sans, independently verified in the rendered site. The rhythm of promise → how it works → recognizable people → videos and guides → proof. The strongest service insight is that buyers send paperwork and wonder what happens next. Its [next-home guide](https://www.themortgageexpert.com/buying-your-next-home) also addresses the decision to keep a home as a rental. | Generic service adjectives, stale program thresholds, CFG legal/contact/details, legacy portals and reviews. The existing refinance and reverse downloads were CFG-branded, so use Summit’s rebuilt PDFs. The advertised older first-home PDF points to a homepage, not a file. Confirm the legacy video’s playback, presenter and appropriate branding before reuse, and provide a text/guide path. |
| [Rocket Mortgage](https://www.rocketmortgage.com/) and [calculators](https://www.rocketmortgage.com/calculators) | Clear buy/refinance/tools entry points and tools named by the decision they answer, such as payment or down payment. Make the first click understandable. | National-lender voice, brand trade dress, product sweep and conversion clichés. A wholesale broker serving Kaysville should feel like Summit in both copy and design. |

## Decisions still open

- **Live rates.** The private quote flow returns a clearly marked hypothetical rate and APR comparison for up to three options with a PDF. These examples are test figures, not prices available to any borrower. Live pricing is disconnected. If there is no approved, current record matching the scenario, use a phone path rather than a guessed price. Keep the pricing pipeline separate from site presentation; the UI must not imply broader program or geography coverage than the pricing engine supports.
- **Live reviews.** The preview includes a carousel slot, not a live review feed. Use the correct Summit Kaysville profile, natural-length reviews, usable manual navigation and a Google source link. The 618 figure is the previously supplied count, not an always-current number; verify the feed/count before relying on it. Never blend CFG reviews or substitute invented testimonials.
- **Destinations and production.** Live booking, secure application links, newsletter collection and borrower servicing destinations need explicit verification before cutover. Keep active application/document login separate from post-close servicing. Keep “Where do I make my mortgage payment?” as an FAQ in the homepage and Client Help, not a separate payment or servicer link. Do not publish, change DNS, or start sending people through an unverified flow. Verify mobile, keyboard navigation, readable images, resource/CTA destinations and happy/failure/disabled states in the private preview.
- **Project method.** Reuse approved work instead of resetting the design. Use a couple of focused reviewers where useful: one for editing and flow, one for real desktop/mobile behavior. Resolve clear issues without asking. Escalate only choices Alan needs to make; return the reviewed result, not five extra directions unless asked.
