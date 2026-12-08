# Website follow-up emails

Draft copy for the HighLevel workflows in `docs/crm/highlevel-setup.md` (W1 to W5). Not sent anywhere yet.

| File | Workflow | Trigger tag |
|---|---|---|
| `newsletter-confirm.md` | W1 | `sh_newsletter` |
| `newsletter-welcome.md` | W1 | `sh_newsletter_confirmed` |
| `download-first-home-checklist.md` | W2 | `sh_download_first_home_checklist` |
| `download-move-up-worksheet.md` | W2 | `sh_download_move_up_worksheet` |
| `download-compare-loan-estimates.md` | W2 | `sh_download_compare_le_worksheet` |
| `download-refinance-checklist.md` | W2 | `sh_download_refinance_checklist` |
| `download-reverse-mortgage-checklist.md` | W2 | `sh_download_reverse_checklist` |
| `rate-comparison.md` | W3 | `sh_email_rate_comparison` |
| `second-opinion-received.md` | W4 (part A), W5 (part B) | `sh_second_opinion_request`, `sh_second_opinion_upload` |

## Rules for every email

- Merge fields: `{{contact.first_name}}` for the greeting. If it can be blank, set HighLevel's fallback to "there". Custom fields use `{{contact.sh_...}}`; confirm the exact tag in HighLevel's merge-field picker, because the picker shows the real key.
- Footer: paste the footer block at the end of each file. Use HighLevel's own unsubscribe link element for `[Unsubscribe]`; it must work for 30 days after sending and be honored within 10 business days (CAN-SPAM, not re-checked this session).
- Numbers: no rates, APRs, payments or down-payment percentages tied to loan terms. The rate comparison email shows only what the person typed in, plus the line "This is not a loan offer or commitment to lend."
- Texting: these are email only. No SMS step unless the contact has `consent-sms`.
- Never mention or link The Mortgage Expert or CFG.
- Links: the site isn't public yet. Every `https://summithomeloans.com/...` link works only after launch; test each one in a test send.
- Booking: until the Summit HighLevel calendar passes its test (launch decision D4), the next step is the phone number. Lines marked `[Booking link]` stay out until then.
- Sign-off uses Alan's name. If W6 assigns an advisor, swap in `{{user.name}}` and that advisor's NMLS number.
- Placeholders in [brackets] are facts to fill in before use.
