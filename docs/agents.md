# Site improvement agents

Twenty-six specialist agents live in `.claude/agents/`. Open Claude Code in this folder and ask for one by name, e.g. "use summit-qa-tester to check the home page on phones". Reviewers report; the main session (or you) decides what to change.

| Agent | What it does | Edits files? |
|---|---|---|
| `summit-copy-editor` | Voice, clarity and accuracy of page text | Only when asked to apply |
| `summit-qa-tester` | Runs all checks, tests every tool on desktop and phones, keyboard, PDFs | No |
| `summit-rate-tool-engineer` | Builds quote, fee, APR, PDF, pricing service and admin changes, with tests | Yes |
| `summit-compliance-reviewer` | Reg Z advertising, APR prominence, NMLS/licensing, privacy, fair lending | No |
| `summit-seo-launch` | Redirect map, sitemap, titles/meta, local pages, structured data | Only when asked |
| `summit-design-reviewer` | Visual system, mobile layout, contrast, focus, accessibility | No |
| `summit-design-ux` / `-type` / `-visual` / `-imagery` | Design team stage 1: experience, typography, layout/graphics/color, imagery and AI art | No |
| `summit-design-motion` | Design team stage 1: motion and interaction system (scroll, hover, focus, press, transitions) | No |
| `summit-design-qc` | Design team stage 2: verifies findings and fixes with measurements | No |
| `summit-design-second-review` | Design team stage 3: independent second review and QC | No |
| `summit-design-director` | Design team stage 4: supervisor sign-off before anything ships | No |
| `summit-content-voice` / `-accuracy` / `-seo` / `-humanizer` / `-indexing` | Content team stage 1: tone and human quality, fact-check and completeness, SEO/GEO and long-tail, AI tells and hidden markers, indexing and technical SEO | No |
| `summit-content-qc` / `-second-review` / `-editor-in-chief` | Content team stages 2–4: QC, independent second review, supervisor sign-off | No |
| `summit-legal-checker` | Answers legal and regulatory questions from primary sources; gate for consent, disclosures, data collection and marketing claims | Compliance docs only |
| `summit-highlevel-integrator` | HighLevel wiring: forms, workflows, reviews, chat, texting, reporting (all switched off until approved) | Yes, behind switches |
| `summit-growth-marketer` | Lead generation and nurture: offers, CTAs, sequences, referral and Realtor marketing, content calendar | Marketing docs and drafts |
| `summit-orchestrator` | Merges all agent reports into one plan in waves, routes legal items, keeps Alan's decision list | Plan docs only |

## A good improvement loop

1. **Find**: run `summit-qa-tester`, `summit-design-reviewer` and `summit-compliance-reviewer` on a section (they can run at the same time).
2. **Decide**: pick the fixes; anything marked "Alan decides" waits for Alan.
3. **Legal gate**: anything that touches a form, consent, disclosure, chat/AI, texting, email automation, tracking, reviews or a marketing claim goes to `summit-legal-checker` first. Use its wording; a BLOCK stops the change.
4. **Fix**: `summit-copy-editor` for words, `summit-rate-tool-engineer` for tools, the main session for layout.
5. **Content gate**: every wording change runs the content team process in `docs/content/review-process.md`; no editor-in-chief APPROVE, no commit or deploy.
6. **Design gate**: every visible change runs the design team process in `docs/design/review-process.md` (analysis → QC → second review → director). No director APPROVE, no commit or deploy.
7. **Social gate**: social strategy, assistant design, templates and post programs run the social team process in `docs/social/review-process.md`; no social director APPROVE, no build, schedule or publish. Team: `summit-social-strategist`, `-content`, `-visual`, `-video`, `-growth`, `summit-social-qc`, `summit-social-second-review`, `summit-social-director`.
8. **Verify**: `npm test`, then `summit-qa-tester` on the changed pages.
9. **Coordinate**: `summit-orchestrator` merges reports into `docs/orchestration/plan.md` after each round.
10. Tick the matching item in the admin site's launch checklist.

All agents follow `AGENTS.md`: nothing gets published, no live integrations, no invented numbers.
