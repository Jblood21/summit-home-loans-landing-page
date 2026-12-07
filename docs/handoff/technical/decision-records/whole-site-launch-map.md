# Summit launch map

Private review is not a migration. The preview uses the established Summit phone number, has no forms that send borrower data, and does not change HighLevel, the Site on summithomeloans.com, Google Business Profile, or an existing booking link.

## Live URLs and where they go

Use the source package’s Nov. 16 sitemap inventory as a starting list, not a current crawl. The public site still surfaces the product and team pages below. A pre-launch crawl, Search Console pages/links export if available, and a check from a fresh browser should settle which remaining URLs are still getting visits or links. Save that inventory and a copy of the old site before changing hosts.

| Existing live path | Target in the redesign | Cutover decision |
|---|---|---|
| `/` | `/` | Same address, new homepage. Test old bookmarked anchors and the mobile hero before go-live. |
| `/mortgage-loans/` and `/mortgage-loans/more/` | `/loan-options/` | Map one to one when the new hub genuinely covers the old page. |
| `/mortgage-loans/va-loans/` | `/va-home-loans/` | One permanent redirect after comparing content; no redirect chain. |
| `/mortgage-loans/reverse-mortgage-loans/` | `/reverse-mortgage/` | One permanent redirect after checking important reverse links, handouts and referral pages reach the new route. |
| `/mortgage-loans/refinance-loans/` | `/refinance/` | One permanent redirect once approved. |
| `/mortgage-loans/commercial-loans/` | Separate commercial destination | Do not redirect to `/invest/`: a 1–4 unit residential investment page is not the same as commercial financing. Preserve the old route until the correct BluRidge destination and handoff are approved. |
| Conventional, FHA, USDA, doctor, jumbo, high balance and construction program pages under `/mortgage-loans/` | Existing paths until equivalent pages exist | Keep them reachable. Do not send every existing program bookmark to the home page. |
| `/about-us/`, `/contact-us/` | `/about/` after parity | Test office/phone details, published public contact and existing inquiry handling before redirecting. |
| `/about-us/team/`, indexed `/team_member/<name>/` and bio/application links | Keep intact | The new `/about/` is not a replacement for existing officer bios and per-officer links. Note: `/about/` links to the current production team directory. |
| `/ut/<city>/mortgage-loans/`, including the construction variants | Keep or replace individually | The archive recorded errors for general city pages, but current search can find some. Recheck real HTTP status and traffic; preserve useful local pages and map each retired page to its most relevant replacement, not one shorthand redirect. |
| `/sitemap` and `/sitemap/` | `/sitemap/` | Keep the directory URL reachable in both trailing slash forms. Publish a separate production XML sitemap containing only canonical public 200 pages. |
| `/privacy-policy/`, `/terms-and-conditions/`, current team-path and logo assets | Preserve or replace in place | The preview links back to the live WordPress paths. If the redesign replaces that host, those paths need live equivalents first, not links pointing back to themselves or to a missing WordPress asset. |
| Apply, existing borrower portal links, booked appointment links and legacy forms | No blind redirects | Trace the real application destination, owners, confirmations and data handling. Keep known working links. The old “Get Loan Options” homepage action is a form opener, not a verified universal application URL. |
| `/first-time-buyers/`, `/buy-before-you-sell/`, `/invest/`, `/client-help/`, `/realtors/`, `/reviews/`, tools | New routes after fresh collision check | Do not assume a staging path was never used for a campaign. Keep appraisals on the Realtor resource page for now; no pretend agent or borrower sign-ins. |

References: [live home and menu](https://summithomeloans.com/), [team directory](https://summithomeloans.com/about-us/team/), [contact](https://summithomeloans.com/contact-us/), [VA page](https://summithomeloans.com/mortgage-loans/va-loans/), [reverse page](https://summithomeloans.com/mortgage-loans/reverse-mortgage-loans/). The Nov. 16 research ZIP is reference material. Its proposed `/agents/`, `/portal/` and `/apply/` destinations on older plans are not evidence of live, usable routes.

## Handoffs and measurement

- Route new-buyer contact to the published Summit phone now. Add booking only after the approved 20-minute Summit consultation flow works in HighLevel. Verify Summit office location, timezone, advisor availability/routing, confirmation address and reminder details, no duplicate sends, and reschedule/cancel behavior with dummy contact details. Do not switch the legacy workflows/branding piecemeal, invite staff, enable SMS, or change old Calendly links from the website project. Keep Calendly running until replacements pass.
- Route existing borrowers directly to their advisor/processor or the published office number; they reuse the existing team-provided secure document path. Closed-loan payment/escrow questions go to the company on the latest statement. Test any future secure link on its actual authorized domain, with the relevant advisor or account role, before exposing it.
- Realtor introductions use the published number or a buyer-ready page. Add partner attribution separately with a consented introduction and short source labels, not the borrower's name, deal terms or loan details in a URL. The current page includes seller and buyer appraisal checklists, not a portal.
- Keep analytics off the private preview. At launch, count clicks on phone or booking links as intent only. Measure **qualified conversations held → application starts → funded loans**, by source and entry route, with a non-personal campaign/partner code where appropriate and outcomes assembled from approved CRM reports. Test one synthetic source from arrival to completed booking and confirmed downstream attribution.
- Keep contact details, information given during a call, calculator fields, price and address, documents, and sensitive identifiers out of public analytics and URL parameters. Review the privacy policy against actual booking, analytics and data flows. Host-level HTTPS and security headers, noindex removal only for approved public URLs, self-canonicals and robot rules are cutover checks, not changes for this preview.

## Google reviews

- Private review links to Summit's Google listing. Do not infer a count, quote attribution or rating from a directory or replace an older count with another unverified total. A direct Google link remains useful if no feed is enabled.
- [Places API Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details) returns up to five reviews. It cannot meet a full-corpus request. The [Business Profile reviews list](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/list) is paginated for a verified managed location, but API access is not blanket permission to republish. [Business Profile API policies](https://developers.google.com/my-business/content/policies) restrict purpose, storage and reuse; [Places attribution policies](https://developers.google.com/maps/documentation/places/web-service/policies) address public-display attribution for that product.
- Before energizing a live panel, confirm the actual Summit listing and its owner-approved integration, that the integration permits the intended public display, what share of the reviews it can display, refresh/deletion behavior, required attribution, and loading/privacy impact. Use server-only credentials when needed, never a public repository key. If a vendor cannot demonstrate authorized display and the requested coverage, keep “Read reviews on Google” and describe the limitation rather than scrape or pretend the display is complete.
