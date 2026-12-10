# How the agent teams run together (Alan, 2026-12-09)

Alan wants every team running at the same time and settling issues among themselves. Only the items in "Goes to Alan" reach him.

## Who coordinates

The main Summit session (or `summit-orchestrator` when the main session hands off) is the one coordinator. Teams don't wait on each other; they hand off through files.

- **Decision log:** `docs/alan-decisions.md`. A team that settles something by inference adds it under a dated "Settled by inference" heading with the standing rule it used. Alan can overturn any of these later.
- **Hand-over notes:** the shared session notes folder (one file per team, updated when the team stops).
- **Review records:** `docs/content/reviews/`, `docs/design/reviews/`, `docs/compliance/`.

## Who owns which files (no two teams edit the same file at once)

| Team | Owns |
|---|---|
| Copy team | Visible page text in `dist/**/*.html`, `docs/handoff/page-copy/` |
| Rate tool | `dist/mortgage-rates/`, `rate-service/`, `admin/` |
| Cookie bar and analytics | `dist/consent.mjs`, `dist/consent.css`, `dist/analytics-config.mjs`, `docs/analytics-setup.md` |
| Cutover | `tools/build-production.mjs`, `tools/launch/`, `docs/launch/` (branch `launch/cutover-prep`) |
| Legal | `dist/lead-consent.mjs`, `dist/privacy-policy/`, `dist/terms-and-conditions/`, `dist/disclosures/`, `docs/compliance/` |

A team that needs a change in another team's file writes the request into its hand-over note; the coordinator passes it on.

## How a disagreement is settled, in order

1. **Inside the team:** the team's supervisor decides (editor-in-chief, design director, social director).
2. **Between teams:** the coordinator decides from the standing rules:
   - Legal: only cited rules are requirements; no best-practice add-ons.
   - Benchmark: copy City Creek's practice; no extra disclosures, banners or layers.
   - Content: voice and accuracy findings beat SEO findings.
   - Build with the tools Alan already has; don't suggest switching products.
   - Anything touching consent, disclosures, tracking or claims gets a `summit-legal-checker` PASS before it ships.
3. **Legal questions:** `summit-legal-checker` resolves from primary sources. Only what it truly can't resolve goes on the counsel list.
4. **Only then Alan**, and only for the items below.

## Goes to Alan

- Facts only he has: account IDs, who is on staff, license details, lender choices, fee tables.
- Spending money or creating accounts.
- Publish, deploy, DNS, go-live and switching live data collection on.
- Anything that can't be undone.
- Overturning one of his own earlier decisions.

These go to him batched, one question at a time, each with a recommended answer.
