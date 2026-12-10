# Design review process

Every visible change (pages, styles, images, PDFs, tools, emails that show the brand) passes this process before it is committed, pushed or deployed. Legal-sensitive changes also need a `summit-legal-checker` PASS (see `AGENTS.md`). Small text-only typo fixes can skip to stage 4 with a one-line record.

| Stage | Who | What | Gate |
|---|---|---|---|
| 1. Analysis and review | `summit-design-ux`, `summit-design-type`, `summit-design-visual`, `summit-design-imagery`, `summit-design-motion` (in parallel) | Each reviews the change in their specialty and gives findings with exact fixes | Findings list |
| — Fix | Main session or the building agent | Applies the fixes, runs `npm test` | — |
| 2. QC | `summit-design-qc` | Reproduces each finding, confirms each fix, measures contrast, tap targets, layout shift, weight, 320px overflow | PASS or RETURN to fix |
| 3. Second-level review and QC | `summit-design-second-review` | Independent cold review of changed pages and their neighbors, then compares with stages 1–2 for misses and regressions | PASS or RETURN to fix |
| 4. Supervisor sign-off | `summit-design-director` | Judges the whole; spot-checks pages | APPROVE, APPROVE WITH NOTES, or REVISE |

A RETURN or REVISE sends the work back to the fix step, then through the stages that follow it again.

## Review record

Each change gets one file: `docs/design/reviews/YYYY-MM-DD-<change>.md`, with sections for each stage (findings, fixes, verdicts, who and when). The director's verdict is the last section. Nothing ships without an APPROVE.

## Severity

- **Blocker:** broken, unreadable, inaccessible, off-brand in a way visitors notice, or legally required content hidden. Must be fixed.
- **Major:** clearly hurts trust, clarity or conversion. Fix before shipping unless the director accepts it with a reason.
- **Minor / polish:** fix now if cheap, else listed as a follow-up.
