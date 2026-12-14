# Summit Home Loans website

Always-on rules for AI agents working in this folder. Claude Code reads this through `CLAUDE.md`.

## What this is

- `dist/` — the private redesigned preview site (v43, Dec 7 2026). Static HTML/CSS/ES modules, no build step. **This is the source of truth** for routes, behavior and copy.
- `rate-service/` — loopback-only pricing prototype with the pricing admin (`/admin`). Inactive by default; no real prices.
- `admin/` — the local Summit admin site (dashboard, launch checklist, links to pricing admin, draft-sheet quote preview). Loopback only.
- `content/`, `scripts/` — historical generators and the included tests. `variants/` — old experiments, not authoritative.
- `docs/handoff/` — the original handoff: voice, visual system, journeys, decision records, page copy, route manifest.
- `docs/launch-plan.md` — what must be decided and verified before going live.

## Hard rules

1. **Never publish, deploy, change DNS, redirect traffic, or remove `noindex`** without Alan's explicit approval for that specific action.
2. **No live data collection or integrations** (ARIVE, HighLevel, Calendly, Google reviews feed, newsletter, analytics, tracking tags, CRM) unless Alan approves and the destination is verified as Summit-owned. Never point visitors at The Mortgage Expert / CFG calendars, apps or reviews.
3. **No made-up or stale numbers shown as real**: rates, APRs, review counts, ratings, testimonials. Sample pricing stays labeled "sample / hypothetical" on screen and on every PDF.
4. **No secrets or real borrower data** in any file (passwords, API keys, customer names, addresses). Admin passwords come from the environment only.
5. **Never run the historical generators over `dist/` as a group.** Run one in a scratch copy and review the diff first. After the city guide generator, rerun `scripts/install-summit-city-places.py`.
6. **Preserve** route slugs, the anchors `#rate-quote`, `#loan-paths`, `#estimate`, `#meet-the-team`, the browser-local Home Plan save/resume/delete, Summit logos and real team photos, Oswald 500 headings / Source Sans 3 body (Alan, 2026-12-08), and Summit-specific copy. Don't add decorative eyebrow labels, generic taglines or competitor copy.
7. James Blood is assistant/contact-only: no booking path.
8. The rate service and admin bind to `127.0.0.1` only. Never put them behind a public proxy.

## Working method

- Serve locally: `npm run serve` → http://127.0.0.1:4173/ (HTTP, not `file:`).
- Check everything: `npm test`. Run it before and after any change; all groups must pass.
- Test on desktop, 390px and 320px wide, and with the keyboard.
- Copy changes: edit the HTML in `dist/`, and keep `docs/handoff/page-copy/` in step when the page has an entry there.
- Voice: plain, local, specific. See `docs/handoff/voice-and-decisions.md`. Visual rules: `docs/handoff/visual-system.md`.
- Specialist agents live in `.claude/agents/` (see `docs/agents.md`). Use them for focused review; they report, the main session decides.
- Legal gate: changes to forms, consent text, disclosures, chat/AI, texting, email automation, tracking, reviews or marketing claims go through `summit-legal-checker` before they ship.
- Design gate: every visible change goes through the design team process in `docs/design/review-process.md` and needs the design director's APPROVE before it is committed, pushed or deployed.
- Content gate: every wording change goes through the content team process in `docs/content/review-process.md` and needs the editor-in-chief's APPROVE before it ships.
- Social gate: social strategy, the social assistant design, post templates and post programs go through the social team process in `docs/social/review-process.md` and need the social director's APPROVE before they are built, scheduled or published.
- Ask Alan only for decisions that can't be inferred or safely deferred. Never commit or push unless asked.

## Plans and open items

- Each workstream has a plan in `docs/plans/` with a "done when", what it waits on, and the reviews it needs. Start a session from the plan, not from chat history, and update it when a step finishes.
- Everything waiting on Alan (access, logins, IDs, decisions) is in `docs/waiting-on-alan.md`. Add new items there and check them off when done; don't scatter them across docs.
- Save each workstream on its own branch when Alan says to save it. Side sessions get their own copy of the folder where the app allows it.

## Answering

Alan reads answers between other work. Write so the one line that matters can't be missed:

- Lead with the answer or the result in one or two sentences, then only what Alan needs to act. Say what you found, not how you checked. Paragraphs of three lines at most; facts in bullets.
- Plain words, named the way Alan sees them on screen. Ids, commands and file names only when he needs them to act.
- Decide what isn't Alan's to decide; say the choice in one line and keep going. Ask only about what he wants, money, publishing, consent and anything that can't be undone. Ask with the question tool, one standalone question.
- When a topic needs detail (why an access item is needed, how something works), give it the first time rather than waiting to be asked.
- Anything not checked in this session (a cause, an absence, a "done", a side session's claim) goes in a last list, **Not verified**, one line each with what would check it.
- Under a draft for someone else (an email, a message), list the facts in it you did not check.
