# Content review process

Every content change (page text, headings, meta titles and descriptions, alt text, PDFs, emails, texts, chat scripts) passes this process before it is committed, pushed or deployed. Legal-sensitive wording also needs a `summit-legal-checker` PASS; visible layout changes also go through the design process (`docs/design/review-process.md`). A one-word typo fix can go straight to stage 4 with a one-line record.

| Stage | Who | What | Gate |
|---|---|---|---|
| 1. Analysis and review | `summit-content-voice`, `summit-content-accuracy`, `summit-content-seo`, `summit-content-humanizer`, `summit-content-indexing` (in parallel) | Each reviews in their specialty and gives page, current text, new text | Findings list |
| — Fix | Main session or the building agent | Applies the edits, keeps `docs/handoff/page-copy/` in step, runs `npm test` | — |
| 2. QC | `summit-content-qc` | Confirms each finding and edit; re-checks facts, flow and compliance | PASS or RETURN |
| 3. Second-level review and QC | `summit-content-second-review` | Independent cold read, then compares for misses and regressions | PASS or RETURN |
| 4. Supervisor sign-off | `summit-content-editor-in-chief` | Judges the whole; spot-checks | APPROVE, APPROVE WITH NOTES, or REVISE |

Record each change in `docs/content/reviews/YYYY-MM-DD-<change>.md`, one section per stage. Nothing ships without an APPROVE. When stage 1 reviewers disagree (for example SEO wants a phrase the voice editor rejects), the voice and accuracy findings win unless the editor-in-chief rules otherwise.
