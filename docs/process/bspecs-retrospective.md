# What bspecs did and didn't do for the Summit website build

Written 2026-12-10 by Claude, from this session's history (Dec 7 to Dec 10, 2026). Covers the whole Summit build so far: the site, the compliance work, the design and content teams, the rate tool, forms and HighLevel, and the side sessions.

## The short answer

bspecs helped with **how we talked and how carefully I worked**. It did very little for **how the work was organized**, because it was built for a different kind of project.

- **What helped:** the answering rules (lead with the answer, plain words, a "Not verified" list), "decide what isn't yours to decide," asking with the question tool, the rules for keeping key facts through memory resets, and the habit of never publishing without an explicit yes.
- **Why it didn't feel easier:** bspecs is the BlueStep toolkit. Its core is built for BlueStep components:
  - platform rules;
  - `/spec-create` and `/quick-task` routing;
  - code review and README agents;
  - push and publish steps.

  The Summit website is a static site plus Node services on Render, not a BlueStep component, so almost none of that applied. The parts that would have saved the most time (a written plan per feature with a clear "done when," and a working-folder setup) were never switched on for this project. Most of the time went to things no toolkit fixes: waiting on outside access and answers, a growing scope, required approvals, and work that was never saved in stages.

## How this session ran, in numbers

| Measure | Value |
|---|---|
| Span | Dec 7, 2026, 3:51 PM to Dec 10, 2026, 4:46 PM Mountain |
| Your typed messages | about 70 |
| Times the conversation was compacted (memory summarized and reset) | 16 compaction markers in the log |
| Shell commands I ran | 465 |
| Helper agents started | 63 |
| Plan updates | 81 |
| Questions I asked with the question tool | 15 |
| Side sessions started | 4 (legal, analytics, cutover, and a Realtor session started by the legal one) |
| Unsaved file changes when you asked to update the preview | about 700 |
| Spec or quick-task documents written | 0 |

## Where the time went, in order

1. **Dec 7: review the v43 hand-off zips**, then city pages with SEO and AI search, textures and images, rebuilding the PDFs, and the first attorney-question pass for 5 states.
2. **Dec 8 morning: compliance research.** Chat, texting and AI disclosures in every licensed state, Texas telemarketing, the "I am an AI" balance, and bot training and visitor tracking.
3. **Dec 8 midday: teams and content.** You asked for an expert design team, then a social admin tool. Then the team page roster and order, call-to-action choices, the reviews widget, the APR rule, the reverse mortgage widget and Smartsheet.
4. **Dec 8 afternoon: the rate tool.** Outlook rate sheet group, cloud storage, the Provident daily pickup and adjustments, deleting old sheets, then Render.
5. **Dec 8 evening: rate tool architecture.** "Is there a way without the Microsoft app," "why do you need it if you have my email," "dig deep," 5 to 7 lenders, three delivery types, then step 1 built: the mailbox, AmWest and Provident.
6. **Dec 8 late: forms, the newsletter into HighLevel, reviews, analytics questions,** then the design team's button and wording review, and applying it.
7. **Dec 9 to 10: side sessions.** Legal package, analytics, cutover, the Realtor tools, a full design and content review with QC, the fixes, and today's check and preview update.

Each block was reasonable on its own. Together, the build turned into seven projects running at once: marketing site, compliance program, design system, social tool, rate engine, CRM wiring and cutover. All of it went through one long conversation.

## What bspecs actually helped with

### 1. Answer shape

The "Plain answers" style and the Answering rules in `AGENTS.md` were active the whole time:

- the first line is the result, with no preamble or recap;
- name things the way you see them on screen, not by file name or tool name;
- anything I hadn't checked goes in a **Not verified** list at the end.

The "Not verified" rule mattered most. With side sessions reporting back, it kept a session's *claim* apart from what I had *checked*. Today's check is the example. Six of the 8 design fixes were measured in a browser. Two were confirmed in the files only, and the answer said so. Without that rule, "the legal session says the fixes are in" would have read as "the fixes are in."

### 2. Deciding instead of asking

"Decide what isn't the user's to decide" kept me from asking you about things like:

- which port to use;
- where to put the lead endpoint (I put it on the same Render service as the rate tool);
- how to word an internal note.

The 15 questions I did ask were about things only you know or approve: licenses, lender list, money, publishing, consent wording.

### 3. Holding approvals

The bspecs rule "never publish without the user's explicit choice" is about BlueStep pushes. It matched your own Summit rules: don't publish, switch on data collection, change DNS or spend money without approval. So the same habit carried over:

- the forms stayed off (`LEADS_ENABLED = false`);
- every page stayed hidden from search engines;
- I showed Render prices before creating anything;
- nothing went to the preview until today's "Yes, update preview."

### 4. Surviving memory resets

The Compaction section says to keep, through every reset:

- the files changed;
- the exact commands;
- the open decisions;
- the "done when";
- which facts are checked and which are assumed.

There were 16 compaction markers. Each summary carried the file lists, standing rules and waiting-on-Alan items forward. Without that rule, each reset would have lost more.

### 5. Client data caution

The bspecs rule against putting real client data in saved files carried over. Test leads used made-up names, and the scratch folder stayed out of git.

## Why it didn't make things easier

### 1. Wrong project type

bspecs assumes a BlueStep workspace with `U######/` component folders, `b6p` push and pull, and platform-generated declarations. Its routing rule says that before editing component code, a feature goes to `/spec-create` and a bug goes to `/quick-task`.

The Summit site has no BlueStep components, so that rule never triggered. The result:

- **No spec documents.** There is no `.claude/specs/` or `.claude/quick-tasks/` in `summit-website`. The rate tool, the forms, the design fixes and the social tool each started from a chat message, not a written plan with tasks and a "done when."
- **The platform rules were noise.** For example: never run `tsc`, never edit `declarations/`, push and publish choices. They took up room in every turn and applied to nothing.
- **The agents that fit came from Summit, not bspecs.** The design team, content team, legal checker and rate-tool engineer are Summit's own agents in `.claude/agents/`. The bspecs agents (b6p code review, commenter, task implementer) are built for BlueStep components and weren't used.

### 2. The session started in the wrong folder

This conversation started in `C:\Users\Alan\Bluestep-work`, and `summit-website` was added later. That caused small but repeated friction:

- the shell kept resetting to `Bluestep-work` after commands;
- this project's memory notes are saved under the BlueStep project, not under a Summit one;
- after every reset, the bspecs startup hook said to reopen the BlueStep reference and spec files, which don't exist for this project.

### 3. Short answers sometimes cost a second message

The short-answer style is good for scanning, but some of your messages exist because the first answer was too thin:

- "status update?";
- "dig deep on this";
- "if you have access to my email account, why do you need the additional app?";
- today's "can you verify…".

The style allows full detail when asked. It doesn't tell me when a topic needs that detail before you ask, such as the reasoning behind the Microsoft app.

### 4. No checkpoints, so no saved stages

bspecs follows one stage at a time, with a stop after each task, commits, and a push choice. Without specs, the Summit work had no natural stopping points. Your rule "commit only when asked" was correct, but nothing prompted a save, so:

- about 700 changes piled up unsaved across three days;
- the side sessions shared one folder because they couldn't get their own copies, and one session's backup was the only safety net;
- updating the preview now means one large save, and the reviews had to cover everything at once.

### 5. Multi-session work wasn't covered

bspecs has nothing for several sessions working on one project at once. The side sessions didn't get their own copies of the folder. They worked in the same files as this session, and I had to stay out of their way. Two of them made their own branches (`analytics-consent`, `launch/cutover-prep`) that still need merging.

## Roadblocks that had nothing to do with bspecs

These took most of the calendar time, and no toolkit would have removed them.

1. **Outside access.**
   - The rate tool needs a Microsoft app with Group-Conversation.Read.All and admin consent before it can read the Rate Sheets group in the cloud. Your own Outlook connection can't be used by a server.
   - Union Home and Kind need lender logins.
   - HighLevel needs a token and answers about fields and workflows.
   - Google, Search Console, Bing and Meta need IDs.
   - Each one is a wait on you or a vendor.
2. **Required approvals.** Your standing rules are right for a regulated business. They mean every visible change goes through the legal, design and content gates before it ships. The full design process has five analysts, QC, a second review and the director, so one round can come back with a RETURN (as on Dec 9, with 8 major items) and need a second pass.
3. **Scope grew mid-build.** The first request was to review the hand-off zips. By Dec 8 the work also included:
   - a chat bot plan;
   - a social media admin tool;
   - a multi-lender rate engine;
   - HighLevel wiring;
   - a Realtor portal.

   Each was a real need. Each also opened its own compliance and design questions.
4. **Lender sheets vary.** AmWest posts a public PDF, Provident offers a download, and Union Home and Kind need logins. Each lender needed its own investigation before any code.
5. **My own mistakes cost rounds.**
   - I proposed compliance steps that no rule requires, and you had to correct it ("Don't make up additional requirements for compliance that aren't real").
   - I suggested switching to other pricing tools, and you had to correct it twice ("please stop recommending using a different tool").
   - A side session got your bio versions backwards and had to correct itself.
   - The PDF reader hung on its first version and had to be rewritten.
6. **Tool limits.** The browser pane was shared with you, so some page checks were interrupted. The memory resets meant re-reading files and re-checking facts I had already checked.

## What would make the next stretch faster

In order of payoff:

1. **Start Summit sessions in `C:\Users\Alan\summit-website`**, not `Bluestep-work`. Summit's own `AGENTS.md` then becomes the rulebook, the BlueStep rules and hooks stop loading, and memory files are kept with the right project.
2. **Write one plan document per workstream** with a "done when," the same shape as a bspecs spec:
   - the rate tool, steps 2 to 4;
   - forms and HighLevel go-live;
   - analytics;
   - cutover and launch.

   Each new session then starts from the plan, not from a long chat history.
3. **Save at each milestone on its own branch.** Small saves make reviews smaller, give a way back, and let the preview update often.
4. **Give side sessions their own copy of the folder**, so they don't share files with this session, and merge each branch when its work is approved.
5. **Keep one "waiting on Alan" list** with every access item and decision in one place:
   - the Microsoft app;
   - lender logins;
   - the HighLevel token and answers;
   - analytics IDs;
   - the 45 old addresses;
   - the bio wording.
6. **Use a lighter gate for preview updates than for launch.** The preview is private and hidden from search engines, so the director's and editor's sign-off can be enough there. The full QC and second review can stay as the launch gate. This is your call, because it changes the rules in `AGENTS.md`.
7. **Ask bspecs to support non-BlueStep projects** through `/bspecs-feedback`, for example a way to turn off the platform rules and keep the answering, spec and compaction parts.

## Not verified

- **That the short-answer style caused the follow-up messages.** That is my reading of the message history. You'd know whether those answers felt thin.
- **How many memory resets there really were.** The log has 16 markers, which may be more than the number of actual resets. Counting the summaries in the session log would settle it.
- **That a spec per workstream would have saved time overall.** It's a judgment from how the work went, not something measured.
- **The editor-in-chief sign-off for today's preview update.** It was still running when this was written, so the preview has not been updated yet.
