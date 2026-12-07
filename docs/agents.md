# Site improvement agents

Six specialist agents live in `.claude/agents/`. Open Claude Code in this folder and ask for one by name, e.g. "use summit-qa-tester to check the home page on phones". Reviewers report; the main session (or you) decides what to change.

| Agent | What it does | Edits files? |
|---|---|---|
| `summit-copy-editor` | Voice, clarity and accuracy of page text | Only when asked to apply |
| `summit-qa-tester` | Runs all checks, tests every tool on desktop and phones, keyboard, PDFs | No |
| `summit-rate-tool-engineer` | Builds quote, fee, APR, PDF, pricing service and admin changes, with tests | Yes |
| `summit-compliance-reviewer` | Reg Z advertising, APR prominence, NMLS/licensing, privacy, fair lending | No |
| `summit-seo-launch` | Redirect map, sitemap, titles/meta, local pages, structured data | Only when asked |
| `summit-design-reviewer` | Visual system, mobile layout, contrast, focus, accessibility | No |

## A good improvement loop

1. **Find**: run `summit-qa-tester`, `summit-design-reviewer` and `summit-compliance-reviewer` on a section (they can run at the same time).
2. **Decide**: pick the fixes; anything marked "Alan decides" waits for Alan.
3. **Fix**: `summit-copy-editor` for words, `summit-rate-tool-engineer` for tools, the main session for layout.
4. **Verify**: `npm test`, then `summit-qa-tester` on the changed pages.
5. Tick the matching item in the admin site's launch checklist.

All agents follow `AGENTS.md`: nothing gets published, no live integrations, no invented numbers.
