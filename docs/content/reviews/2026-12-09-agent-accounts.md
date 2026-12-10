# Content review: Summit agent accounts, 2026-12-09

Scope: the marked account text on the three `dist/realtors` pages, the portal's sign-in, sign-up, reset, password, two-step and account screens, the staff help text, and the three account emails. Accounts are switched off; the production build leaves the marked text out.

## Stage 1

| Reviewer | Result | Findings |
| --- | --- | --- |
| Voice | Fix 2 majors | 2 major, 4 minor, 3 polish |
| Accuracy | Return | 5 major, 6 minor |
| SEO | Return | 2 major, 2 minor |
| Humanizer | Pass | 1 minor, 3 polish; no hidden characters |
| Indexing | Pass | 1 minor |

## What changed

- Step 3 on the sign-in page says to open the tool from the account, because the public copy has no save button.
- The signed-in tool no longer shows the public page's "sign in to save" line.
- An expired link now points new agents back to sign-up. Reset only works for an existing account or a live sign-up.
- Typing in a packet counts as activity (code change), so the 30-minute sign-out text is true. This replaces the proposed "typing doesn't count" wording.
- Sign-up says the license is looked up. Closing an account mentions the 24-month and 12-month deletion periods.
- The message after sign-up is also true for someone who already has an account.
- Sign-in help covers a lost phone. Staff help says accounts added by hand hold no license number.
- The sign-in page's description no longer says every sign-in opens in a new tab.
- The limit per connection went from 10 to 40 requests an hour, so an office can sign up together.
- The chat test RE04 expects no account offer while accounts are off.
- Design note: backup retention must be set and checked by legal before go-live.

## Stage 2 (QC): return, then fixed

- Removed a line from the page-copy record that is no longer on the page.
- "Close your account" now says the email stays in Summit's contact records for up to 2 years after the last contact.
- "Loan officer" became "advisor" on the account page, to match the sign-in page.
- Typing renews the sign-in at most once a minute.

## Design (UX review): return, then fixed

- Setup steps moved below the sign-in cards, so returning agents see the cards first.
- Two-step setup has "Copy key" and "Open my authenticator app."
- Errors point to their field, and the send buttons can't be tapped twice.
- A signed-out agent is told how to keep an unsaved packet.
- Darker input borders and focus rings on all portal pages; larger link and checkbox targets.
- Closing an account shows a confirmation. Each step has its own page title.

## Stage 3 (second review): pass, 3 minor and 1 polish, all fixed

- The "you've been signed out" help also shows when the agent signed in again in another tab.
- The checkbox error names both documents. Two lines in the Realtor page-copy record match the page again.

## Legal check of the finished build

Pass switched off. Blocked from switching on until the steps in `docs/portal/agent-accounts.md` are done.

## Design director: approve switched off

Lean pass: UX review and director only. Asked for these, all done after the verdict:

- An error shows right under its field, so it's on screen on a phone.
- The sign-in and account pages use the public site's fonts. Staff and loan officer pages are unchanged, because the loan officer image tool uses the old ones.
- 44px targets on the sign-in card's links, a busy state on two-step setup, and no focus box around headings.

Before switching on: a type check and design QC of those fixes.

## Stage 4 (editor-in-chief): APPROVE, 2026-12-09

Scope: the account copy listed above, for a private-branch commit with accounts switched off. No changes required. Switching on needs the go-live steps, a final legal PASS and a content check of the policy and backup wording.

## Follow-up: "Your tools" area, December 9, 2026

Scope: the tool cards on the signed-in page, the staff tools form, and the changed lines on `/realtors/sign-in/`. Still switched off.

- **Voice:** return for one major, five minor; all fixed. "It's free" now names the Summit account.
- **Accuracy:** pass, one polish, fixed.
- **Alan's decision the same day:** HighLevel is a free, limited, Summit-branded version, not a CRM. The card was reworded after the voice and accuracy reviews.
- **Legal (final wording):** pass switched off, with two staff lines changed as asked. Blocked: marking Touradoor ready for a real agent until Alan decides who pays. Policy lines and go-live steps are in `docs/portal/agent-accounts.md`.
- **Editor-in-chief (final wording):** approve switched off, December 9, 2026. A shortened review: no SEO, humanizer, indexing, QC or second-review pass. It doesn't cover switching on.
- **Not run:** design team review of the new cards. Checked by the builder at 375px and 1280px only.
