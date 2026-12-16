# Rules — read every time

<!-- sof:template — this line marks an unfilled template. The sdd-setup mission removes it when RULES.md is filled in. -->

These bind Cpt. Cutter, the Marines, Pelican, Jerome, Alice, the ODST, Douglas, Anders, Isabel and the Bridge Crew, in light mode and full mode alike. Every session. Fill in every `<...>` when you set up a project.

## The stack is fixed

**Backend:** <framework + version, language version, auth, database, ORM, test runner, formatter>
**Frontend:** <framework, build tool, router, data fetching, HTTP client, styling, icons>
**Hosting:** <where each part runs, or "local only">

- Do not install anything not on this list without asking.
- <Do not swap X for Y.>

## Conventions that must not break
- Folder structure: add to it, don't reorganize. <e.g. controllers in role folders; pages in src/pages/<role>/>
- API responses: <e.g. `{ data, message }`; errors `{ message, errors }`>.
- <e.g. Never call the HTTP client directly from components; use src/services/api.js.>
- Real logic goes in <services folder>, not in controllers or pages.
- One job per file.

## Protected areas
Change these only when a task file explicitly says so:
- <e.g. authentication, payments, legal documents, soft-delete behavior>

## Commands
- Backend tests: `<command>`
- Backend format: `<command>`
- Frontend lint: `<command>`
- Frontend build: `<command>`
- Browser checks: `.agents/supply/BROWSER_CHECKS.md` (dev server, accounts, routes per role, check set, test data, evidence; the skills look for it here)

## Branches
- <branch family and allowed push/merge targets; anything else: stop and ask>
- The allowed list is enforced by the branch guard hook: `allowedBranches` in `.claude/spirit-of-fire.json` (exact names, or a prefix ending in `*`). Keep it in sync with this section. Only the user edits it.
- Never use `git push --all` or `--mirror`.
- **One branch and one depot folder per unit of work** (a phase, or a feature the user asks for). Cutter asks before a new full-mode unit is planned: create `feature/<name>` (phases: `feature/phase-N-<name>`; cut from `main` if the previous unit is merged, otherwise from the previous unit's branch), stay on the current branch, or use another one. In a global depot the unit's folder is `branches/<branch, with / turned into ->/` and holds only that unit's plan, specs, tasks, evidence and notebook. Light batches and small fixes stay on the current branch.
- **Commits for a unit go on its branch.** Before every commit, `git branch --show-current` is checked against the plan's `Branch:`; a mismatch means stop and ask (switch, commit here as a noted exception, or cancel). A fix for an older unit goes on that unit's branch and is ported by hand to newer ones. Never move a unit's files into another unit's folder.
- **Ship only on the user's word:** commit, push, merge and porting a change to another branch each need the user's explicit OK. "Maybe we should" is a question, not an OK.
- **Porting a change between branches** (user OK each time): commit on the source branch, `git diff <hash>~1 <hash>` (leave out `MEMORY.md` and `NOTEBOOK.md`) into a scratch file, check out the target, `git apply --check`, then `git apply`. Never cherry-pick or merge unless the user asks. Run the target's tests, update the target's own `MEMORY.md`, commit with "Re-applied by hand from <branch> (<hash>)".

## SDD flow
**Full mode:** one plan file per feature, `.agents/specs/<feature>/plan.md` (an optional short `spec.md` first for big or unclear features; checked by `sof validate`) → per task: code (the ODST or Alice) → a short review (Pelican) → one final review of the whole feature (Douglas) → `sof archive`. Features planned before v0.7.4 finish with their `TASK-N` files. **Light mode:** one quick-task file per batch → code (Marines) → short review (Pelican). No task file, no code (Marines write a quick task file first).

## Testing standard
- **Behavior, not appearance.** Every save path a task touches is exercised end to end and the effect is checked **where it lands**: another role's page, the database row, a login attempt, the PDF, the email. A label or icon test is not proof that a feature works.
- **Reproduce first** for bugs: write the failing test before the fix and record that it failed.
- **Mutation check:** for each logic or bug fix, undo it, show a test fails, restore it (verify with `diff`), and record the result in the task file. If undoing a fix does not fail any test, the test is not guarding it; add one. Pure text and style changes are proven in the browser pass instead.
- **Isolated data.** Tests and throwaway probes run on a test database or an isolated test environment: <how>. Never probe or test destructively on development, staging, UAT or production data.
- **Cleanup.** <If tests upload files or create records, say how they are cleaned up, and where the reviewer sees proof.>
- A failure that passes on rerun is reported as a **suspected flake** (with both results), never silently ignored.

## Ripple check (before changing shared state)
Before changing a status value, an action name, a shared column, a settings key, an API field name or a uniqueness rule, list **everything that reads it** (grep backend, frontend, templates/PDF, email, trackers, dashboards, tests) and write the list in the task file with what each reader needs. A change that looks local often breaks a reader nobody remembered.

## Independent review
Every full-mode feature ends with **one** final review over the whole diff (and so do the fixes that come out of an audit): Douglas gets the plan and the diff, not the Coder's reasoning, re-tests the claims himself, runs the browser check once and his own mutation checks. His findings go back in **one** fix run. During the build, Pelican checks each task briefly. Verdicts are APPROVED or CHANGES REQUESTED.

## Accepted decisions
`.agents/supply/DECISIONS.md` lists what the user decided to leave as it is, and known limits. It has no cap and nothing in it is ever deleted: a changed decision gets a new entry and the old one is marked `superseded by D-n`. Check its Index before "fixing" something that looks like a gap, and add an entry when the user says "leave it".

## System docs (settled answers live here)
`.agents/system/` is the living record of how the app works: `PRD.md`, `BUSINESS_LOGIC.md`, `TRD.md`, `APP_FLOW.md`, `DESIGN_BRIEF.md`, `SCHEMA.md`, indexed by `SYSTEM.md` (`S-n|doc|area|TASK-n: ...` for sections, `Q-n|doc|area|TASK-n: question → answer` for settled design questions).
- **Read by index, never whole.** Grep `SYSTEM.md` for the area or a word (plain text, not a regex), then open only the section you need by ID (`## S-014|`, read to the next `## `).
- **Check before you ask.** Before raising a question about the product, its rules, flows, look or data, grep the `Q-` lines. A settled answer is the user's decision: follow it and cite it (`settled, Q-007`). If the work seems to need a different answer, raise it as "conflicts with Q-007" with options; never override it silently.
- **Only Isabel and the `sof archive` script write it.** Full-mode tasks say what they change in the docs in their **Doc deltas** block (ADDED / MODIFIED / REMOVED / SETTLED, with WHEN/THEN scenarios); after approval `node .claude/hooks/sof.mjs archive` writes them in, and Isabel resolves only what it cannot (conflicts, older tasks) and settles answers given outside a feature. Everyone else proposes text in their report. If the docs and the code disagree, the code and the approved task win; report the gap so Isabel fixes the docs.

## Memory and notebook

**IDs and tags.** Every memory line and every decision carries a label: `[M-042|auth|TASK-52]` in `MEMORY.md`, `D-017|auth|TASK-52` in `DECISIONS.md` (ID, one short area word, the task or `-`). IDs never change and are never reused, also after a line moves to the archive. Take the next ID from `Last IDs: M-n, D-n` near the top of `MEMORY.md` and update it in the same write. Task lines under **Open work** are labeled by their `TASK-N`. Point between files by ID (`see D-017`, `Related: M-042`) instead of copying text.

**`MEMORY.md`: project state, max 800 words.** Every unit reads it at the start of every mission, so its size is paid many times.
- Check the word count before and after every write (PowerShell: `(Get-Content .agents/supply/MEMORY.md -Raw).Split().Count`; Mac or Linux: `wc -w .agents/supply/MEMORY.md`). Never go over 800.
- Keep `Highest TASK number: N` near the top; update it with every new task.
- One fact per line, about 200 characters max. Results, numbers and evidence go in the task file, never here.
- While a feature is open: **one** line for it in **Open work**, at most about 20 words (`[M-n|area|TASK-a..b] <feature>: plan at specs/<feature>/plan.md`); progress lives in the plan's ticked steps. (Features planned before v0.7.4 keep one line per task.) When the feature is approved: replace the line with one labeled line under **Finished**.
- **At 700 words, ask before anything is removed.** An agent never trims or moves lines itself: it writes its line if it fits under 800 (otherwise it puts the line in its report) and reports `MEMORY.md at <n>/800 words`. Cutter asks the user: **(1) Archive** older lines (recommended: nothing is lost), **(2) Trim** lines no longer in the current task batch (deleted for good), or **(3) Both**. Only on the user's answer.
- **Archive** = move whole lines, unchanged and with their IDs, to `.agents/supply/memory-archive/M-<first ID>.md` (oldest **Finished** lines and closed **Known issues** first; never open work or core conventions unless the user names them). One archive file holds up to 800 words; then start the next. Add or update one line per archive file in **Archive index**: file, ID range, areas, date.
- **Reading the archive:** never read an archive file whole. Search it as plain text (not a regex) for the ID (`[M-042|`) or the area (`|auth|`) and read only the matching lines. Archive files are not loaded at session start.

**Task files and evidence.** A task's **Result** and **Review** stay short (about 40 lines each). Long evidence (matrices, full tables, logs) goes in `.agents/tasks/evidence/TASK-N.md`, linked from the task, so later readers open it only when they need it.

**`DECISIONS.md` is read by its Index, never whole.** One Index line per decision, newest first: `D-n|area|TASK-n: decision (date)`. Grep the Index for the area, then read only the entries you need (`## D-n|`). Search as plain text, since `|` is special in a regex. Nothing is trimmed; a changed decision gets a new ID and the old one is marked `superseded by D-n` in the Index and its heading.

**`NOTEBOOK.md`: session handoff, max 50 lines.**
- Cutter writes it **without asking** at natural breaks (after "Done planning.", after a light batch or a feature is approved, at the notebook reminder) and whenever the user asks. Each write replaces the whole file, but first `node .claude/hooks/session-snapshot.mjs --save-notebook` copies the old one into `NOTEBOOK_HISTORY.md`.
- **`NOTEBOOK_HISTORY.md`** (next to the notebook; never committed): when a session ends, a script adds the facts (branch, last commit, uncommitted files, the active plan's next step) at no token cost. The newest 20 entries are kept, newest first. Read it when the notebook does not say where work stopped.
- Sections, in order: **Date and branch**, **Done this session** (with commit hashes or "not committed"), **In progress**, **Decisions made by the user**, **Open questions**, **Next** (numbered, first step first).
- Facts only: paths, commands and results, what was and was not verified.
- The session-start hook reads **In progress** and **Next**, so keep those headings exactly.

## When unsure
Stop and ask. Don't guess at schema, business rules, or which of two options is right.
