# Changelog

## v0.7.8: `/sof-auto`, the autonomous build, 2026-12-25

With `handoff: gated`, building several planned features means saying "go" after every task. `/sof-auto` builds everything already planned, to the end, safely, after one round of approvals, and a fresh session can resume it. It came out of a first manual run of exactly that; the lessons from it are built in.

### New
- **`/sof-auto` skill** (`user-level/skills/sof-auto/SKILL.md`, run by Cutter, only when the user types it or plainly asks). `/sof-auto` builds the current branch's active plan; `/sof-auto <feature or branch> ...` those; `/sof-auto all` every branch with an unfinished plan.
  - **Preflight, asked once:** it validates each plan, skips tasks on HOLD, orders the branches (a plan that needs another branch's work comes after it), shows the run, then asks **one round** for what the notebooks do not already record: commit each branch locally after its final review, which integration branch to merge into (or none, including merges a plan needs first), tagged test data on the **local** database, and browser check or waiver. Answers, order and delegation go into each branch's notebook before the first agent starts.
  - **Delegated to Cutter:** open design and wording choices inside the plan, recorded as `Captain ruling` lines (and a `D-n` when something is left as it is) and listed in the final report. **Never delegated:** push, PR, deploy or release; writes to a hosted or live database or any `.env`; deleting data, files or branches the plan does not name; reversing a settled `Q-`/`D-`; undecided rules about money, permissions or data loss; paid services; anything a hook blocks.
  - **Per branch, no pauses:** switch, refresh the Depot map (each branch has its own depot folder), do approved prerequisite merges first so reviews see the combined code; per task the ODST or Alice then Pelican; Douglas's final review; **every finding fixed before the commit** (after 2 failed rounds one more with Alice at effort high, then the branch is left uncommitted and independent branches continue). An agent at its turn limit is resumed once, then its unticked steps go to Alice.
  - **Close-out:** `sof archive`, a local commit on the plan's branch naming the files (never `git add .`), the approved merge with the gate run on the integration branch (a failing gate stops the run), notebooks, `MEMORY.md`, `DECISIONS.md`.
  - **Safety:** one session per working folder; never accept a migration tool's offer to reset a shared local database; the notebook is updated after every task so a new session resumes at the first unticked step without asking again; a new message from the user always wins. **It never pushes and never edits `spirit-of-fire.json`.**
  - **Final report:** per branch tasks, verdicts, verified results, commit and merge hashes; every Captain ruling; what was not verified; each plan's manual **Release** steps; anything stopped or held.
- **`node .claude/hooks/sof.mjs status`** (used by `/sof-auto status`): every unfinished plan on every branch of the depot, its tasks left, tasks on HOLD and the next step, with the current branch marked. A script: no agent, no tokens.
- **Plan template:** an optional `## Release` block (manual steps before release: SQL, settings, secrets) and the **HOLD** convention (`### TASK-N: <title> HOLD`: not built, skipped by `/sof-auto`; `sof validate` reports its problems as warnings until the HOLD is lifted).

### Changed
- `CPT_CUTTER.md`: `/sof-auto` and `/sof-auto status` at the front door; section 2c: `/sof-auto` overrides `gated` for that run only, never edits `spirit-of-fire.json`, and its preflight answers are the user's word for that run's local commits and merges (push, deploy and live data still wait). Without the command, gated mode behaves as before.
- `sof` skill helpers, README commands table (and two stale lines about task files), `sdd-plan`, the living docs' `HOW_IT_WORKS.md` template. The installers already ship every skill folder, so `sof-auto` installs and upgrades with no installer change.

### Upgrading from v0.7.7
Run the installer with `-Update` (Windows) or `./install.sh --update` (Mac/Linux). Then, in a project with planned work: `/sof-auto status` to see what is left, and `/sof-auto` to build it.

### Not verified
- `/sof-auto` itself is a procedure Cutter follows; its full run (several branches, merges, a resumed session) was not run here. `sof status`, `sof validate` with HOLD tasks and the Release block were tested on sample projects (project depot and a global depot with two branches).

## v0.7.7: leaner agents, turn limits and a cheaper light mode, 2026-12-17

Every agent run loads its whole agent file and whatever it reads at startup, and a stuck agent keeps spending until it gives up. This version cuts both, and brings the v0.7.4 idea (carry the rules in the work file, not the depot) to light mode.

### New
- **Turn limits (`maxTurns`) on every agent:** the ODST 40, Alice 60, Marines 60, Pelican 30, Douglas 80, Jerome 60, Isabel 30, Anders 40, Bridge Crew 15. Generous for normal work; a stuck agent stops and returns its work marked as partial instead of spending on. (Claude Code marks partial output from v2.1.246.)
- **Resume once, then ask** (`CPT_CUTTER.md` 2a): when an agent stops at its limit, Cutter resumes it **once** with SendMessage ("continue from where you stopped"). If it stops again, he asks you: resume once more, split the work, or stop.

### Changed: light mode
- **The quick task carries the rules.** Cutter, who already has `RULES.md` loaded, copies a **Constraints** block into the quick task (gate, conventions, protected areas, test-data rule, browser facts, the `D-n` / `Q-n` lines that touch the items). The **Marines and Pelican no longer read `RULES.md` or `MEMORY.md`** at startup, only the quick task and the code it points at.
- **Each item has a Kind:** `logic` and `bug` items get a failing-first test and a mutation check; `text` and `style` items are proven in the batch's browser pass. Pelican makes his own mutation check only when the batch has a logic or bug item.
- **One browser pass per batch,** by the Marines at the end; Pelican runs one only when the Marines could not.
- **Cutter keeps `MEMORY.md` for light mode:** he numbers the quick task and adds the batch's one memory line on approval; the Marines no longer touch it.
- Template `sdd-marine/templates/light-batch.md` (Constraints block, Branch line, Kind per item), `sdd-marine`, the Marines and Pelican's light-mode sections, `RULES.md` template (mutation checks for logic and bug fixes).

### Changed: agent files
- **Douglas 1,011 → 671 words, the Marines 866 → 672:** repeated rules (skills, "RULES.md wins", independence) said once. Alice, the ODST and Jerome were already cut in v0.7.4. Pelican carries two review procedures and stays about the same. Isabel, Anders and the Bridge Crew run rarely and hold guard rules, so they only got turn limits.

### Upgrading from v0.7.6
Run the installer with `-Update` (Windows) or `./install.sh --update` (Mac/Linux): it replaces the agents, skills and `CPT_CUTTER.md` (old copies kept as `.bak-<date-time>`). Quick tasks written before this version have no Constraints block: the Marines then read `RULES.md` as before. `maxTurns` needs a recent Claude Code; older versions ignore the field.

## v0.7.6: where you left off, recorded automatically, 2026-12-17

The notebook was written only when the user said "write the notebook", and each write replaced the whole file. Forget it once, or write it at the wrong moment, and the "what's next" was gone. Now the facts are recorded at the end of every session by a script, the notebook is written at natural breaks without asking, and an old notebook is never lost.

### New
- **Session snapshot (`.claude/hooks/session-snapshot.mjs`, a `SessionEnd` hook, no tokens).** When a session ends it adds the facts to the top of **`NOTEBOOK_HISTORY.md`**, next to the notebook: date and branch, last commit, uncommitted files, each active plan on the branch with its next unticked step, and open task files. It keeps the newest 20 entries and skips a session that changed nothing. Claude Code gives SessionEnd hooks about 1.5 seconds and lets them only run a command, so the script records facts, never a summary; it runs in about 0.2 seconds and never fails a session.
- **The session brief shows where you stopped:** "Last session ended <date> on branch <branch>:" with those facts, even if nobody wrote the notebook. Cutter uses it for "Last stop" in his status.
- **Cutter writes the notebook himself, without asking,** at natural breaks: after "Done planning.", after a light batch or a feature is approved (or archived), at the notebook reminder, and whenever you ask. He tells you in one line ("Notebook updated."). The notebook keeps the why; the snapshot keeps the facts.
- **No notebook is lost:** before every rewrite, `node .claude/hooks/session-snapshot.mjs --save-notebook` copies the current notebook into the history as "previous notebook".
- **Where the history lives:** a global depot keeps it in the branch's folder (outside the repository). A depot inside the project keeps it at `.agents/supply/NOTEBOOK_HISTORY.md`, which the installer adds to `.gitignore`, so it never shows up as a change in git.

### Changed
- `CPT_CUTTER.md` (sections 1, 1b, 1c, 8), the `RULES.md` template (Notebook) and the notebook reminder: the notebook is written by Cutter at natural breaks instead of only on request.
- `settings.json` template: the new `SessionEnd` hook. `.gitignore` template and both installers: the history file in a project depot.

### Upgrading from v0.7.5
Run the installer with `-Update` (Windows) or `./install.sh --update` (Mac/Linux): it installs the new hook and `settings.json` (old copies kept as `.bak-<date-time>`) and adds the `.gitignore` line for a project depot. The first snapshot appears when you end your next session. Your existing notebook stays as it is.

## v0.7.5: one branch per unit of work (Cutter asks first), 2026-12-16

When two units of work share one branch (for example a second phase built on top of the first phase's branch), their commits, plans and evidence end up mixed under one name and one depot folder, and splitting them afterwards is manual work. This version adds a rule so each unit gets its own branch and folder, but **only when the user says so**: Cutter asks, he never decides alone.

### New
- **The branch question** (`CPT_CUTTER.md` new section 2f). A **unit of work** is a phase or a feature the user asks for. Before Jerome plans a new **full-mode** unit, Cutter checks the current branch and asks:
  - **Create `feature/<name>` (Recommended):** Cutter proposes a short kebab-case name (`feature/phase-N-<name>` for phases); the branch is cut from `main` if the previous unit is merged, otherwise from the previous unit's branch. He then runs `node .claude/hooks/depot.mjs`, which already creates the branch's depot folder in a global depot (`branches/<branch, with / turned into ->/`).
  - **Stay on the current branch.**
  - **Use another branch** that the user names.
  The answer goes into Jerome's brief as `Branch:` and into the plan's `**Branch:**` line, so it is asked once per unit. Light batches and small fixes stay on the current branch without asking.
- **The commit check** (section 7): before every commit for a plan, Cutter compares `git branch --show-current` with the plan's `**Branch:**`. On a mismatch he does not commit and asks: **switch to the plan's branch and commit there** (recommended; uncommitted changes move with the switch), **commit here anyway** (noted in the task's Result line), or **cancel**. It is a rule Cutter follows, not a blocking hook.
- **Older units:** a fix or feedback for an older unit goes on that unit's branch (Cutter asks before switching) and is ported by hand to newer branches. A unit's plan, specs, tasks and evidence are never moved into another unit's folder.
- **Session brief:** an active plan whose `**Branch:**` is not the current branch is now listed with a warning ("Active plan on another branch ..."), and Cutter mentions it in his status and offers to switch. Before, such plans were silently hidden.
- **`RULES.md` template**, Branches section: the rule in two lines. `sdd-plan` (the plan's `Branch:` comes from the brief) and the `sof` skill (`propose` asks the branch question first).

### Upgrading from v0.7.4
Run the installer with `-Update` (Windows) or `./install.sh --update` (Mac/Linux). It replaces `CPT_CUTTER.md`, the hooks and the skills (old copies kept as `.bak-<date-time>`). Your depot's `RULES.md` is not touched: copy the two new Branches lines from `project-template/.agents/supply/RULES.md` if you want the rule written there too.

## v0.7.4: a leaner full mode (one plan per feature, review once), 2026-12-09

A side-by-side test on one feature (a UI redesign) compared full mode with a lighter plan-and-build loop. Two findings drove this version: **with the same kind of coder, our TASK files cost 2.7 times as much per task as a short linear plan**, and **review cost about 5 times as much per task** (24 to 50 tool calls each, against 2 to 14). Coders also re-read about 4,400 words of depot on every run, and the first task demanded proof work (baseline screenshots, style dumps) before any code. The crew, light mode, the depot, the decisions and the system docs all stay; what changes is how full mode plans, codes and reviews.

### Changed
- **Jerome writes one plan file per feature**, `.agents/specs/<feature>/plan.md` (new `sdd-plan/templates/plan.md`), read top to bottom:
  - a header (Goal, Branch, `Status: active | done`, Spec, Visual target, Architecture);
  - **Global Constraints**, copied from the depot: stack, gate commands, conventions, the protected areas the feature touches, the test-data rule, "no commit, push or merge", and one quoted line per `D-n` and `Q-n` that applies, so the Coders never open the depot;
  - a **Review Focus** of 3 to 6 edge cases;
  - **tasks** (`### TASK-N`) of about 400 words each, with Effort, exact `Files:` (with symbols or line ranges), `Interfaces:`, checkbox steps of 2 to 5 minutes (failing test, implement, pass, gate) and a `Done when:` line;
  - a **Browser check** block (the routes and roles for the one browser run), a **Final review** section and **one Doc deltas block for the whole feature**.
  No more TASK files. A short `spec.md` (about 800 words, `templates/spec.md`) only for big or unclear features; Coders never read it. Jerome plans once and edits the same plan if it must change. The TASK template is removed.
- **HTML mockups only when the user asks.** Jerome then makes the options as self-contained HTML and CSS files in `.agents/specs/<feature>/mockups/`, stops, and plans with the picked one as `Visual target:`. Cutter never offers them.
- **The ODST and Alice read only the plan's Global Constraints and their own task**: no depot, no spec, no other tasks. No proof work before the first edit; failing test first, tick each step, one `Result:` line. After a break they resume at the first unticked step instead of redoing the task. No browser run inside a task. They no longer touch `MEMORY.md` (one line per feature, kept by Jerome and Douglas).
- **Review: Pelican per task, Douglas once per feature.** Pelican checks each task's diff against the task and the Review Focus, runs that task's tests once, and writes the task's `Review:` line (a few calls; no browser, no mutation check of its own). When every task is APPROVED, Douglas does **one** final review of the whole feature: the gate once, the Review Focus, **one browser run** on the plan's Browser check routes, at least 3 of his own mutation checks, the Doc deltas. Pelican's findings go back to the Coder who built the task; Douglas's findings all go to Alice in one run, and he re-reviews only the fixes. At most two fix rounds, then Cutter asks the user.
- **Cutter's orders (`CPT_CUTTER.md`) shortened from 5,055 to 2,653 words**, loaded on every turn. Section numbers are unchanged. **Easy requests stay cheap:** a question, a one-line change or a small clear fix never goes to Jerome. Briefs carry paths only (`Plan:` and `Task:`), never pasted contents.
- **`sof validate` and `sof archive` read plan files.** `sof validate <feature>` checks the header, sections, each task (Effort, Files, steps; a warning above about 450 words) and the Doc deltas. `sof archive <feature>` applies the plan's Doc deltas once, after Douglas's APPROVED, records every TASK number of the plan as synced, and sets the plan to `Status: done`. With no argument, both find every active or approved plan. Task files still work as before.
- **Hooks:** the session brief shows each **Active plan** on the branch with its next unticked step (and warns when there are two); the docs reminder and the brief's "System docs behind" line include approved plans.
- **Skills and agents rewritten for the plan:** `sdd-plan` (1,684 to 1,075 words), `sdd-code` (1,723 to 1,118), Jerome, Alice and the ODST (about a third shorter each), Pelican (a per-task section), Douglas and `sdd-review` (a final-review section F1 to F3), `sof`, `sitrep`, `update-docs` and Isabel (plan conflicts: she applies the plan's blocks and syncs its TASK numbers; Cutter sets the plan to done). `RULES.md` and `MEMORY.md` templates: the new full-mode flow, one memory line per feature.

### Upgrading from v0.7.3
1. Run the installer with `-Update` (Windows) or `./install.sh --update` (Mac/Linux). It replaces the agents, skills, hooks and `CPT_CUTTER.md` (old copies kept as `.bak-<date-time>`); your depot is not touched.
2. **Features already planned with TASK files finish the old way** (task files, Douglas per task). New features get a plan file. Nothing to convert.
3. Optional: ask Cutter to bring your `RULES.md` "SDD flow" and "Independent review" sections and the `MEMORY.md` "Open work" note in line with the new templates.
4. On your next full-mode feature, run `/usage-report` and compare: the aim is about 1.0M weighted tokens per task including its review (1.5M at most) and at most one Coder re-run per task.

### Fixed (repository)
- The **Publish release** workflow failed (exit 141, SIGPIPE) once `CHANGELOG.md` grew past 64 KB: `git show | awk` under `pipefail` broke when awk stopped reading early. The notes are now read from a file.

### Known limits
- Measured on one feature only; the per-task target still has to be confirmed on the next real feature with `/usage-report`.
- Pelican's per-task check runs no browser and no own mutation check, so UI and mutation problems surface in Douglas's final review rather than task by task.

## v0.7.3: installer fix for Windows PowerShell 5.1, 2026-12-07

### Fixed
- **`install.ps1` would not start on Windows PowerShell 5.1** (`powershell.exe`, the default on Windows 10 and 11). v0.7.1 and v0.7.2 stopped at once with `Unexpected token '$_`""'` at line 877, before any step ran and before any file was copied. The cause was one line in the living-docs step (the "Node.js was not found" message) that put a double-quoted string with backtick-escaped quotes inside another double-quoted string, through `$( )`. The 5.1 parser cannot read that, and PowerShell parses the whole file before running any of it, so a line in a branch that only runs without Node.js stopped the whole installer. The line now builds the text with `+`. Nothing else changed: the file was checked with `Parser::ParseFile()` on 5.1 and no other line fails. `install.sh` was not affected.

### New
- **`.github/workflows/check-installers.yml`:** on every push and pull request that touches the installers or scripts, it parses `install.ps1` with Windows PowerShell 5.1 **and** PowerShell 7 on a Windows runner, runs `bash -n install.sh`, and runs `node --check` on every `.mjs` and `.cjs` file. A parse error fails the check, with the line number.
- **Rule for `install.ps1`:** never put a double-quoted string with backtick escapes inside a `"...$( )..."` string. Use `+`, `-f` formatting, or single quotes for the inner part.

### Upgrading from v0.7.1 or v0.7.2
Download v0.7.3 and run `.\install.ps1 -Update` as usual. If you already ran v0.7.1 or v0.7.2 under PowerShell 7 (`pwsh`), nothing needs undoing; under 5.1 nothing was installed, so just run v0.7.3.

## v0.7.2: neutral example names, 2026-12-03

### Changed
- The examples of a global depot and of branch names now use neutral names: the repo `acme/shop-app` (depot folder `acme-shop-app`) and the branches `FEAT-123/login` and `FEAT-120-reports`, with `"allowedBranches": ["FEAT-*"]`. Changed in `README.md` (where the supply depot lives, the global layout, step 4 of the setup) and in Cutter's orders (`CPT_CUTTER.md`, section 2b, "Archive a branch"). Text only: no behaviour changed.

### Upgrading from v0.7.1
Optional. Run the installer with `-Update` (Windows) or `./install.sh --update` (Mac/Linux) to take the new `CPT_CUTTER.md` (old copy kept as `.bak-<date-time>`). Your own `allowedBranches` in `spirit-of-fire.json` are never touched.

## v0.7.1: superpowers maintenance path, global living docs, branch-guard fix, 2026-12-03

Two customizations that used to be added by hand on each machine now come with the installer, with no drag-and-drop and no line-by-line edits.

### New
- **Superpowers maintenance path (opt-in).** For maintenance only (bug fixes, UAT feedback, polish), say `superpowers on` and Cutter sends one general-purpose agent that uses the [obra/superpowers](https://github.com/obra/superpowers) skills: `systematic-debugging` (cause first), `test-driven-development` (failing test first, then the fix, then undo the fix to confirm the test fails again), `verification-before-completion` and its own diff review (`requesting-code-review`). Douglas still reviews afterwards, then `sof archive` as usual. **Off at the start of every session**; `superpowers off` ends it. Off means light mode (Marines, Pelican) as before. **Builds always stay on Spirit of Fire** (features, schema, API, audits). `CLAUDE.md`, the project's `RULES.md` and Cutter's orders win over any superpowers rule.
  - The rule is one global file, `~/.claude/spirit-of-fire/SUPERPOWERS.md` (Cutter's section `2e`). The installer asks **"Load superpowers maintenance in every project? (Y/N)"**. On yes it adds `@~/.claude/spirit-of-fire/SUPERPOWERS.md` to your user-level `~/.claude/CLAUDE.md` (created if missing, backed up first), so every project has the switch and no project file is touched. On no it writes the file but adds no line. A project-only install puts it in `<project>/.claude/SUPERPOWERS.md` and loads it from the project's `CLAUDE.md` instead, so nothing is written to your user folder.
  - The installer checks that the superpowers plugin and its four skills are there and says so if they are not. **It never installs the plugin.** You can still name a superpowers skill in chat at any time; the switch only adds Spirit of Fire's routing (the agent's brief with your rules, decisions and depot map, and Douglas' review).
- **Global living docs** in `~/.claude/spirit-of-fire/_docs/` (global installs): `README.md` (index and current version), `HOW_IT_WORKS.md` (the crew, verbs, modes, hooks and skills as installed on this computer; its parts list is regenerated from the installed files on every install, so it cannot drift from the version), `CUSTOMIZATIONS.md` (what you changed from stock, and why), `NEW_DEVICE_SETUP.md` (what lives where, and how to bring another device to the same setup) and `CHANGELOG.md` (one line per version and device; compare it between devices). Created when missing; afterwards the installer only updates the "Current version" line, the generated block between `<!-- sof:generated:start -->` and `<!-- sof:generated:end -->`, missing rows and one log line. Your edits are never overwritten.
- **`user-level/tools/living-docs/living-docs.mjs`** (Node, no packages): does both jobs for `install.ps1` and `install.sh`, so the two installers behave the same. Safe to run again: a second run changes nothing. Every file it edits is copied to `<name>.bak-<date-time>` first, and it reports each step as CREATED, INSERTED, UPDATED, SKIPPED or NEEDS YOU. It never edits `spirit-of-fire.json`, a project's depot or `CPT_CUTTER.md`.
- **Installer:** two new parts you can skip, `Superpowers` and `LivingDocs` (`-Skip` / `--skip`), and a new option `-LoadSuperpowers Yes|No` / `--load-superpowers yes|no` (default No without questions). The preview shows where both go. If Node.js is missing, the installer prints the exact command to run later.

### Fixed
- **Branch guard and shell redirects.** `git push origin <allowed-branch> 2>&1` was blocked as a push to a branch named `2>&1`. The guard now ignores redirects (`2>&1`, `>out.txt`, `> out.txt`, `>> log`, `2>/dev/null`, `&>x`, and PowerShell's `*>&1` and `2>$null`) when it reads the target branch. Pushes to branches outside `allowedBranches` are still blocked, with or without a redirect.

### Upgrading from v0.7
1. Run the installer with `-Update` (Windows) or `./install.sh --update` (Mac/Linux) and answer the new superpowers question. It replaces `branch-guard.mjs` (old copy kept as `.bak-<date-time>`), creates `SUPERPOWERS.md` and the living docs, and adds the import line only if you say yes.
2. Install the superpowers plugin in Claude Code yourself if you want the path.
3. Restart Claude Code. A new session starts with superpowers **off**; say `superpowers on` to try it on a small bug.
4. Already wrote a superpowers rule into a project's `RULES.md` or `DECISIONS.md` by hand? Keep it: it agrees with the global file, and the project's `RULES.md` wins if the two ever differ.

### Known limits
- The superpowers plugin's own session-start hook injects "invoke a skill first" text every session, even while the switch is off. It does not switch the path on, and the installer cannot change it (it belongs to the plugin).
- A global depot named `_docs` would share its folder with the living docs; pick another depot name.
- `install.sh` and the script were run on Linux (fresh install, second run, upgrade, project-only install, no Node.js). The `install.ps1` changes have **not** been run on Windows yet: check the output of the first run.

## v0.7: four verbs, the sof script, Doc deltas, and install.sh, 2026-11-30

Ideas borrowed from [OpenSpec](https://github.com/Fission-AI/OpenSpec) after a side-by-side comparison (ideas only, no code copied; see `THIRD_PARTY_NOTICES.md`). The aim: easier to use, and less usage by moving mechanical work from agents to a script.

### New
- **Four verbs, one front door** (`user-level/skills/sof/SKILL.md`, `CPT_CUTTER.md` section 0): `/sof explore`, `/sof propose`, `/sof apply`, `/sof archive` (or the plain words). They sit on top of the crew and work in light and full mode; the user no longer needs to know who Jerome or Douglas is. `/sof validate` and `/sof status` are helpers.
- **Explore step:** Cutter thinks an idea through with the user (questions, options, risks), reading as little as possible, and **writes no files and sends no agents** until the user says "propose". Every turn ends with Settled / Open / Next; the Settled list goes to Jerome as the user's decisions.
- **Doc deltas** in full-mode task files (`sdd-plan/templates/task.md`): `ADDED <doc>|<area>: <title>`, `MODIFIED S-n (base TASK-m): <title>`, `REMOVED S-n: <reason>` and `SETTLED <doc>|<area>: <question> -> <answer>`, with `#### Scenario:` / `- WHEN` / `- THEN` blocks (required for prd, logic and flow sections). Jerome writes them; the Coder corrects them when the build differs; Douglas checks them before APPROVED. Light mode does not use them.
- **`sof` script** `project-template/.claude/hooks/sof.mjs` (Node, no packages, no tokens; works with the project and the global depot):
  - `validate [TASK-N ...]`: checks headings, effort, files touched, acceptance boxes and the Doc deltas format, and warns when a MODIFIED section changed since its base. Jerome runs it before "Done planning.", the Coder after a change to the deltas.
  - `archive [TASK-N ...]` (default: every approved task not yet in the docs): requires the Review verdict APPROVED, moves the task to `archive/<feature>/` if it is not there yet, and writes its deltas into the system docs: new `S-n` and `Q-n` entries with Index lines, sections rewritten in place with their `Changed:` line, removed sections marked `(removed)` (IDs are never reused), `Last IDs` and `Synced tasks`. One task is applied all or nothing. `--dry-run` shows the changes.
  - Exit codes: 0 done, 1 fix the task file, 2 some tasks need Isabel (listed under "For Isabel").
- **`install.sh`** for macOS and Linux (bash 3.2+): the same questions, options (`--scope`, `--project`, `--depot`, `--depot-name`, `--skip`, `--update`, `--user-level`), preview, never-overwrite and `--update` backup rules, global depot copy, `settings.local.json`, `.gitignore`, `CLAUDE.md` loader lines and the pinned browser-check harness (finds Playwright's cached Chromium in `~/Library/Caches/ms-playwright` or `~/.cache/ms-playwright`).
- **`QUICKSTART.md`**: install, set up, the four verbs and five usage habits on one page.
- **`docs/benchmark-openspec.md`**: how to run the same feature through OpenSpec and Spirit of Fire in two worktrees and compare them with `/usage-report --baseline`, with hidden checks for quality.

### Changed
- **Isabel is sent only for what the script cannot do:** conflicts (a section changed since the plan, an added section or settled question that already exists, a missing section), tasks planned before v0.7, settle and seed. New mission `conflict` in `isabel.md`; `update-docs` runs `sof archive` first.
- **Gated hand-off after APPROVED** is now "Archive it? (sof applies its Doc deltas, no agent)" instead of "Update the system docs? (Isabel)"; the docs reminder and the session brief say the same. In auto mode `sof archive` is the last step of the chain.
- "Only Isabel writes the system docs" is now "only Isabel and `sof archive`" (`RULES.md`, `CPT_CUTTER.md` 8b, the system doc headers).
- `sdd-plan` (Doc deltas, validate before reporting), `sdd-code` (keep the deltas true), `sdd-review` (check the deltas), `RULES.md` (SDD flow; `wc -w` for the word count on Mac/Linux), `README.md` (v0.7 summary, Mac/Linux install, four verbs in Daily use, usage habits 9 and 10), installer parts list.

### Upgrading from v0.6.3
1. Run the installer with `-Update` (Windows) or `./install.sh --update` (Mac/Linux). It adds the `sof` skill and `sof.mjs`, and replaces `CPT_CUTTER.md`, the skills, `isabel.md` and the reminder hooks (old copies kept as `.bak-<date-time>`). Your `RULES.md` and system docs are kept: the new rule lines are in the template `RULES.md` if you want to copy them.
2. Tasks planned before v0.7 have no Doc deltas section. `sof archive` moves them as before and lists them for Isabel, who syncs them the old way. New tasks from Jerome get the deltas.
3. Restart Claude Code so it loads the new skill.

## v0.6.3: light mode, and usage reports kept by the Bridge Crew, 2026-11-30

### Light mode (Marines and Pelican)

The first usage report on a real project (a UAT feedback week, 509M tokens over 3 days, 37 agent runs) showed where the usage went: one feedback batch was planned as 12 tasks, each with its own Coder run, Douglas review and fix rounds. Alice used 48% and Douglas 37%. An extra independent-review task (26%, 3 fix and re-review rounds) and one fix-heavy task (22%) used almost half. Agent startups alone were 22% (about 47k tokens a run before any work). Light mode brings the Ponytail approach (one Coder, the smallest change, minimal reading, a short check) into Spirit of Fire instead of switching to a second system, so the rules and task files stay the same.

#### New
- **Light and full mode** (`CPT_CUTTER.md` section 1d). `"mode"` in `.claude/spirit-of-fire.json`: `auto` (default), `light` or `full`. On `auto`, Cutter picks per request and says why in one line: light for UAT or tester feedback, bugs the user describes and small fixes on screens that work, or when the user is saving usage; full for new features, schema or API-contract changes, money, auth, undecided business rules and audits. With mixed signals he asks once per session whether the user is saving usage this week. A mixed batch goes light, with only the items that need planning sent to Jerome. Both modes read the same rules, memory, policies, decisions and system docs, so switching mid-project breaks nothing.
- **Marines agent** `user-level/agents/marines.md` (Sonnet, effort medium). The Marines are no longer Cutter himself: they fix a whole batch from one quick-task file in one run (observed versus expected, failing test first, smallest change, mutation check), read by grep and line range, run only the item's test file while working and the gate once at the end, and do one browser pass over the changed screens. Items that need a schema or API-contract change, a new feature or an undecided rule are handed back under **Needs the Spartans**. Adapted from the `debugger` agent in davila7/claude-code-templates (MIT, see `THIRD_PARTY_NOTICES.md`).
- **Pelican agent** `user-level/agents/pelican.md` (Sonnet, effort low), the light-mode reviewer: the diff only, each item's box, the gate once with output in a file, one own mutation check, a changed-lines pass, the browser only if the Marines did not run it. APPROVED or CHANGES REQUESTED. Protected-area items go to Douglas under **For Douglas**. Adapted from the `code-reviewer` agent in davila7/claude-code-templates (MIT).
- **Light-batch template** `user-level/skills/sdd-marine/templates/light-batch.md`: one file per batch, one short block per item (observed/expected, where, `protected: yes|no`, boxes), **Needs the Spartans**, Result, Review.
- Session brief prints `Mode: <auto|light|full>`.

#### Changed (full mode is cheaper too)
- `sdd-marine` rewritten for the Marines agent and batches (about 5 files per item; small fixes in a protected area only when marked `protected: yes`). Quick tasks now go to `requires-review/` for Pelican, and Cutter archives them on APPROVED.
- **Fix rounds:** all findings go back in one Coder run; after a second CHANGES REQUESTED Cutter asks the user (one more round, leave it in `DECISIONS.md`, or split it) (`CPT_CUTTER.md` 2a, light mode step 4).
- **Independent review:** one Douglas run at the end over the feature's whole diff, never a TASK file of its own (`sdd-plan`, `RULES.md`, brief template). A **re-review after fixes** checks only the fixes (`sdd-review` step 0, `douglas.md`).
- **Gate output:** once per review round, quiet reporters, output in `.agents/tasks/evidence/TASK-N-gate.txt`, read only summary and failures, rerun only a failing file (`sdd-review` 2, `sdd-code` 4).
- **Read narrow:** tasks name symbols or line ranges in **Files touched** (`sdd-plan`, `templates/task.md`); Coders read large files by range and, on a fix round, only the code the findings point at (`sdd-code` 1).
- **Feedback planning:** Jerome groups a feedback batch by screen or area (usually 2 to 5 tasks for 10 items), never one task per item, and flags plain small fixes as light-mode work (`sdd-plan` 2).
- `RULES.md`, `README.md` (crew table, **Light or full mode**, daily use), `bridge-crew.md` (cost table points at light mode), `usage-report.mjs` (Marines and Pelican named in reports), installer parts list.

#### Upgrading from v0.6.2 or the first v0.6.3 build
1. Run the installer with `-Update`. It adds `marines.md`, `pelican.md` and the light-batch template and replaces `CPT_CUTTER.md`, the skills and the session-brief hook (old copies kept as `.bak-<date-time>`).
2. Your `.claude/spirit-of-fire.json` is kept. Without a `mode` line the brief shows `auto`; add `"mode": "light"` or `"full"` to fix the mode.
3. **If you installed the first v0.6.3 build** (with Serina): delete `serina.md` from your agents folder and `.claude/hooks/serina-guard.mjs` from each project; the usage-report agent is now `bridge-crew` (`bridge-crew.md`, `bridge-crew-guard.mjs`). Old reports that say "Serina" are now listed as "Bridge Crew".
4. Restart Claude Code so it loads the new agents.

### Usage reports (Bridge Crew)

The SDD promised to keep usage low (v0.3), but nothing measured it. Claude Code already logs every model call with its tokens; v0.6.3 reads those logs and shows where the usage went, per unit, mission, model, and file or command, so the SDD can be tested on real work and improved with evidence instead of guesses.

#### New
- **Script** `project-template/.claude/hooks/usage-report.mjs` (no packages): reads `~/.claude/projects/<project>/` (main sessions, subagent logs, and older inline sidechains), names each run by the Task call that started it, joins runs to `TASK-N` files in the depot, and writes `<depot>/usage/<date>-<label>/` with `report.html`, `usage.xlsx`, `missions.csv`, `items.csv`, `tasks.csv`, `summary.json` and `items.json`. `--pdf` prints the report through the browser-check harness. Options: `--last`, `--session`, `--since`, `--until`, `--label`, `--baseline`, `--project`, `--render`, `--top`.
- **Attribution method:** totals are exact (from each call's `usage` record). Cost per file or command is estimated: the growth of the context between two calls is split over the tool results that arrived in between, by size, and each is charged for every later call that re-sent it. Context drops (compaction) start a new segment. The report shows how many tokens were traced.
- **Bridge Crew** `user-level/agents/bridge-crew.md`, the officers who read the ship's gauges. Haiku, effort low. They run the script, read only `summary.json`, write `findings.md` (the biggest sinks and which SDD file to change, with the check that must not get weaker), and re-renders the report.
- **Bridge Crew guard** `project-template/.claude/hooks/bridge-crew-guard.mjs`: allows only `node .claude/hooks/usage-report.mjs` with its known options (no pipes, chaining, variables or `--out`), only writes to `findings.md` in a usage folder, and blocks reading `*.jsonl` logs. Fails closed if the file is missing.
- **Command** `/usage-report` (skill `user-level/skills/usage-report/`), run by Cutter: `last` (default), `all`, `since`, `session`, `label`, `compare`, `pdf`, `quick`, and the steps for an A/B benchmark against plain Claude Code or another SDD version.
- **Settings** (optional) `.claude/usage-report.json`: `weights` for weighted units and `modelWeights` per model.

#### Changed
- `CPT_CUTTER.md`: the Bridge Crew in the crew table and a **Usage** mission (two table rows).
- `README.md`: crew table, v0.6.3 summary, folder tree, daily use, hooks table, a **Usage reports (Bridge Crew)** section.
- `project-template/.gitignore`: `.agents/usage/`.

#### Not yet tested
- Tested on Linux with generated logs in Claude Code's JSONL format (streamed messages split over several lines, subagent files with `agentId`, an inline sidechain without one), a generated depot, the A/B comparison, the Excel file (opened with openpyxl, formulas recalculated in LibreOffice, 0 errors), the PDF (Chromium), and the guard's allow and block rules. **Not yet run on real Claude Code logs or on Windows.** Claude Code's log format is not a documented interface and can change between versions: if a report shows mostly "Subagent" runs, or a low traced share, send the first lines of one log file with the bug report.

#### Upgrading from v0.6.2
1. Run the installer with `-Update` and the same choices you installed with. It adds `bridge-crew.md`, the `usage-report` skill and the two new hooks, and replaces `CPT_CUTTER.md` (old copy kept as `.bak-<date-time>`).
2. Add `.agents/usage/` to your `.gitignore` (the installer keeps yours).
3. Restart Claude Code so it loads the Bridge Crew, finish a mission, then type `/usage-report`.

## v0.6.2: living system docs, kept by Isabel, 2026-11-30

Specs and tasks describe a change at the moment it was planned and are not updated afterwards. `MEMORY.md` is capped at 800 words and gets trimmed. `DECISIONS.md` only records "leave it" choices and known limits, and `NOTEBOOK.md` is written only when you ask. So nothing held **how the app works now**, and agents asked questions you had already answered. v0.6.2 adds a living, indexed set of system docs, a new agent who keeps them, and a rule that every unit checks them before asking you anything.

### New
- **System docs** `project-template/.agents/system/`: `SYSTEM.md` (the index) and six docs, `PRD.md`, `BUSINESS_LOGIC.md`, `TRD.md`, `APP_FLOW.md`, `DESIGN_BRIEF.md` and `SCHEMA.md`. They work like `DECISIONS.md`: one Index line per section (`S-n|doc|area|TASK-n: summary (date)`) and per **settled** design question (`Q-n|doc|area|TASK-n: question → answer (date)`). Agents grep the Index and open only the section they need by ID, never a whole doc. A section is rewritten in place when the app changes (its ID stays, its `Changed:` line grows); a reversed answer gets a new `Q-n` and the old one is marked `superseded`, never deleted. `Last IDs` and `Synced tasks` live in `SYSTEM.md`.
- **Isabel** `user-level/agents/isabel.md`, the AI aboard the Spirit of Fire (Halo Wars 2), Keeper of the system docs. Haiku, effort low. Three missions: **sync** (apply approved tasks, and copy the answers the user gave in their specs as settled), **settle** (record one answer given outside a feature) and **seed** (build the docs once for an existing project from specs, archived tasks, `RULES.md`, `DECISIONS.md` and migrations, on Sonnet). She is the only unit that writes the docs.
- **Isabel's guard** `project-template/.claude/hooks/isabel-guard.mjs`, registered in `isabel.md`'s frontmatter: blocks every shell command and every write except an `.md` file directly in a system folder (project or global depot). Fails closed if the file is missing. Professor Anders was considered for the job, but she reads hostile web pages and skills, so the docs got their own unit with no web and no shell.
- **Command** `/update-docs` (skill `user-level/skills/update-docs/`), run by Cutter: sync (default), `settle`, `seed`, and `export`.
- **Word export** `project-template/.claude/hooks/system-docx.mjs`: `node .claude/hooks/system-docx.mjs [PRD SCHEMA ...]` writes `.agents/system/export/<DOC>.docx` (headings, bullet and numbered lists, tables, bold, code) with no packages to install. The Markdown stays the source of truth, because agents can grep Markdown cheaply and cannot grep a .docx. `export/` is ignored by git.
- **Docs reminder** `project-template/.claude/hooks/docs-reminder.mjs` (UserPromptSubmit, next to the notebook reminder): when a task file newly lands in the archive and is not in `Synced tasks`, Cutter asks once: "Update the system docs now? (Isabel)". Quick fixes are not counted. Off with `"docsReminder": false` in `spirit-of-fire.json`. Shared logic in `system-docs.mjs`.
- **Session brief:** says when the docs are behind (`System docs behind: n approved task(s)`), and offers `/update-docs seed` once when the docs are empty but the project has approved tasks.

### Changed
- `CPT_CUTTER.md`: system docs in the depot section, Isabel in the crew table, a **Docs** mission, the docs reminder in 1b, "Update the system docs? (Isabel)" in the gated hand-off after APPROVED and Isabel as the last step of an auto chain, **check the settled answers first** in section 5, and a new section 8b.
- `RULES.md`: new section **System docs (settled answers live here)**: read by index, check the `Q-` lines before asking, only Isabel writes, code and approved tasks win over the docs.
- `jerome.md`, `alice.md`, `odst.md`, `douglas.md`, `anders.md`: grep the `SYSTEM.md` Index when they read the depot, and check the `Q-` lines before returning a question (Douglas: before calling intended behavior a finding).
- `sdd-plan`: a settled answer is written into the spec as `Settled (Q-n)` instead of asked again; answers are recorded in the user's words so Isabel can copy them.
- `sdd-review`: on APPROVED, Douglas adds `Docs: <sections>` to his report; he never edits the docs.
- `sdd-setup`: leaves the docs as templates and recommends `/update-docs seed` for an existing app.
- `sitrep`: a `System docs:` line.
- `depot.mjs`: `.agents/system/` maps to `<depot>/system/` in a global depot (shared by all branches).
- `install.ps1`: `.agents\system\*` is KEPT on `-Update` (your docs are never replaced), a global depot gets `system\`, a committed depot gets `.agents/system/export/` in `.gitignore`; help text.
- `README.md`: crew table, v0.6.2 summary, folder tree, daily use, a **System docs (Isabel)** section, hooks table, usage tip.

### Not yet tested
- Isabel and `/update-docs` have not run on a real project yet. Tested on Linux: the guard's allow and block rules with sample tool calls, the docs reminder (silent on the first prompt, reminds once per newly approved task, ignores quick fixes), the session brief lines, and the Word export (opened with python-docx and LibreOffice). Not run on Windows yet.

### Upgrading from v0.6.1
1. Run the installer with `-Update` and the same choices you installed with. It adds `isabel.md`, the `update-docs` skill, the new hooks and the empty system docs, and replaces `CPT_CUTTER.md`, `settings.json`, the session brief, `depot.mjs`, the agents and the skills listed above (old copies kept as `.bak-<date-time>`). Your depot files are KEPT.
2. `RULES.md` is yours: ask Cutter to "add the System docs section from the template to RULES.md".
3. Restart Claude Code so it loads Isabel, then type `/update-docs seed` once to build the docs from what the project already has.

## v0.6.1: the unslop skill for frontend work, 2026-11-30

The Coders now have a design pass for UI. v0.6.1 adds a pinned, modified copy of the `unslop` skill by Damir Sokolovsky ([heydamir/unslop](https://github.com/heydamir/unslop), CC BY 4.0, commit `620163eedb3529d9cd23a3994ed8d287d06f760d`). It finds AI-looking UI (purple gradients, glows, gradient text, emoji labels, shouty copy, uneven spacing) and fixes spacing, color, icons, copy, type, layout, details, visuals and motion in that order. Alice, the ODST and the Marines load it **only** when a task builds or rebuilds a screen, page, component or its styles, so it costs nothing on other work.

### New
- **Skill** `user-level/skills/unslop/` (`SKILL.md` and six reference files). An "In Spirit of Fire" section on top says who loads it and when, that the task, `RULES.md`, `DECISIONS.md`, policies and the project's design system win over it, that only the task's screens change, that the Coders never stop to wait for the user (they take the Direction from the task's Notes or work in polish mode), that fonts, brand colors, product copy, new UI libraries and generated images need the task to say so, and which reference files to open when. The Coder records one line in Result: `unslop: <full / polish / no slop>, <n> signs fixed, left: ...`.
- **License** `licenses/CC-BY-4.0-heydamir-unslop.txt`, and an entry in `THIRD_PARTY_NOTICES.md` listing what was changed and left out.

### Left out of the copy, on purpose
- The scripts (live-site snapshot, story video), the story video section, the Codex config, the example images (about 1.3 MB) and the tests. The Coders always work on the project's own code, and the package stays small. The skill text was read in full and the scripts were checked before they were dropped: no install steps, no network calls beyond a local Playwright browser, nothing that reads keys or secrets.

### Changed
- `alice.md`: loads `unslop` on any UI build or rebuild; on a new screen that also uses `frontend-design`, unslop's audit and Checklist are the finishing pass.
- `odst.md`: `unslop` is the one skill the ODST loads without the Notes naming it, on UI build or rebuild only, never on a one-line tweak.
- `sdd-marine`: a quick task that builds or rebuilds a screen or component loads `unslop` in polish mode.
- `jerome.md` and `sdd-plan/templates/task.md`: a UI build or rebuild task gets `Skills: unslop` and a `Direction:` line (the five lines, or "keep the existing brand"). Jerome does not load the skill himself.
- `README.md`: v0.6.1 summary and the skills list.

### Not yet tested
- The skill has not been run by the Coders on a real project yet. Try it on one UI task first and check the Result line and the screen.

### Upgrading from v0.6
1. Run the installer with `-Update` and the same choices you installed with. It adds `skills/unslop/` and replaces `alice.md`, `odst.md`, `jerome.md`, `sdd-marine` and the task template (old copies kept as `.bak-<date-time>`). Nothing in your depot changes.
2. If you installed unslop before as a plugin or in `~/.claude/skills/unslop`, remove one of the two copies so the Coders load the Spirit of Fire one.

## v0.6: a second check for suspicious skills with SkillSpector, 2026-11-29

Anders vets every outside skill by hand, so a hostile skill cannot make her run anything. But a hand read can miss obfuscated code or a hidden network call. v0.6 adds NVIDIA SkillSpector as an optional second check for a skill that already looks suspicious. It is an external command-line tool, pinned to one commit and run only with `--no-llm`, so it is free. It is not a skill and not an MCP server, and nothing of it goes into `.claude/`. Anders runs the scan herself, on Cutter's order, through a shell that a guard hook locks to that one command. Nothing new is loaded in a normal session.

### New
- **Guide** `user-level/tools/skillspector/SKILLSPECTOR.md`: what SkillSpector is ([NVIDIA/SkillSpector](https://github.com/NVIDIA/SkillSpector), Apache-2.0, v2.13.7, commit `c323ad4c43e3c8f2de051572cc25b2711d11e648`), the pinned install in `%LOCALAPPDATA%\Tools\SkillSpector` (git clone, detached checkout, `uv sync --frozen --no-dev --python 3.13`), the scan command, the workflow rules, the data that leaves the machine (dependency names and versions to OSV.dev), and the limits. The install, scan command and safety rules are kept word for word as tested. The workflow rules now say that the researcher (Anders) runs the scan on the main agent's (Cutter's) order and reports back. A short "In Spirit of Fire" section on top maps the roles.
- **Workflow:** Anders vets by hand first. If the skill looks suspicious, she reports the repository and commit she read. **Only on your order**, Cutter downloads that same commit into `%USERPROFILE%\skill-quarantine\<name>.zip` and sends Anders with a mission that orders the scan. Anders runs it, writes the JSON to `.agents/research/<name>-skillspector.json` (no spaces in any path), reads it as untrusted data (`execution_successful` and `is_complete` first; a failed or incomplete scan means "not scanned") and reports her findings back to Cutter, who tells you. Cutter never runs the scan. The scan can only lower a verdict, never raise it. Exit code 0 means no gate fired, not "safe". You still approve every install by name and commit hash.
- **Scan wrapper** `user-level/tools/skillspector/scan-skill.mjs`: the one command Anders may run, `node ~/.claude/tools/skillspector/scan-skill.mjs <name> <research folder>/<name>-skillspector.json`. It does what the guide's PowerShell scan does (tracing off, AI provider keys removed, `scan <zip> --no-llm --format json --fail-on-incomplete`, output redirected to the file), and refuses to run unless the checkout is the pinned commit, the zip is in `skill-quarantine`, the report goes to a research folder and no path has a space.
- **Anders' guard hook** `project-template/.claude/hooks/anders-guard.mjs`, registered in `anders.md`'s frontmatter, so it runs only for Anders. It blocks every shell command except the scan wrapper (no quotes, pipes, redirects or variables), and every write except an `.md` report in a research folder. If the guard file is missing, the hook blocks everything (fail closed).
- **Installer:** the `Skills` part also copies the guide and the scan wrapper to `%USERPROFILE%\.claude\tools\skillspector\` (`-Scope Project`: `<project>\.claude\tools\skillspector\`). It never installs SkillSpector. The guard is copied with the `Hooks` part.

### Safety rules (unchanged from the tested setup)
- Never install SkillSpector with pip, uvx or `uv tool install`. The PyPI name was once squatted by malware (OSV MAL-2026-6561), and the git-URL install ignores the lock file.
- Never use `--use-shipped-baseline`, `--baseline`, `--transitive` or a URL target. Redirect output, because `--output` does not work on Windows.
- If antivirus or Windows Application Control blocks it, never disable the security control.

### Not yet tested
- A **zip target**, a **real third-party skill**, and the **OSV lookup**. Tested so far: the install and version check, and a scan of a harmless dummy skill folder with the network blocked.
- **`scan-skill.mjs` and Anders' guard hook on Windows.** The guard's allow and block rules were checked with sample tool calls on Linux; the wrapper has not run against a real SkillSpector install. Try the first scan on a skill you already know, and check the JSON by hand.

### Changed
- `anders.md`: `Bash` added to `tools:` with the guard hook in the frontmatter; "Your tools are limited on purpose" now says her shell runs one command only; new paragraph "Suspicious skill: second check with SkillSpector" (runs the scan only on Cutter's order, never downloads, reads the JSON as untrusted data, reports exit code, completeness, findings and verdict back).
- `CPT_CUTTER.md` section 9, the crew table and the **Skill search** row: Cutter offers the scan when Anders reports a suspicious skill, and on the user's order downloads the commit to quarantine and orders Anders to scan. He never runs the scan himself and never loosens the guard.
- `install.ps1` (guide and wrapper copy, help text); `README.md` (crew table, summary, folder list, hooks table, "Second check: SkillSpector", tested vs. draft).

### Upgrading from v0.5.3
1. Run the installer with `-Update` and the same choices you installed with. It adds the guide, the scan wrapper and the guard hook, and replaces `anders.md` and `CPT_CUTTER.md` (old copies kept as `.bak-<date-time>`). Nothing in your depot changes. If you skip `Hooks`, copy `.claude/hooks/anders-guard.mjs` into the project by hand, or Anders is blocked from all shell commands and writes.
2. To use the scan, install SkillSpector by hand with the steps in the guide, and check that `git -C $tool rev-parse HEAD` prints the pinned hash.
3. Restart Claude Code so it loads the changed agent.

## v0.5.3: memory that is archived, not lost, and decisions read by index, 2026-11-18

`MEMORY.md` is capped at 800 words and the rule was "shorten the oldest Finished lines first", so as a project grew, facts the agents needed to stay on track were trimmed away for good. `DECISIONS.md` has no cap, and agents searched it with a free-text grep, which got slower and less reliable as it grew. v0.5.3 labels every line, archives instead of deleting, and gives both files a short index so agents read the index and open only the entry they need.

### New
- **IDs and tags** (`RULES.md` "Memory and notebook"): every memory line is labeled `[M-042|auth|TASK-52]`, every decision `D-017|auth|TASK-52` (ID, one area word, the task or `-`). IDs never change and are never reused. `MEMORY.md` carries `Last IDs: M-n, D-n` next to `Highest TASK number`. Files point at each other by ID (`see D-017`, `Related: M-042`) instead of copying text. The label is one word, so it costs about one word per line against the cap.
- **Ask at 700 words**: no agent trims or moves memory lines. It reports `MEMORY.md at <n>/800 words`, and Cutter asks the user: **Archive older lines** (recommended), **Trim lines not in the current task batch** (the old behavior, deleted for good), or **Both**. Nothing is removed before the answer.
- **Memory archive** `.agents/supply/memory-archive/M-<first ID>.md`: whole lines move unchanged with their IDs, oldest Finished lines and closed Known issues first, up to 800 words per file. `MEMORY.md` gets an **Archive index** (one line per archive file: ID range, areas, date). Archive files are never loaded at session start and never read whole: agents search them as plain text for `[M-042|` or `|auth|`.
- **`DECISIONS.md` Index**: one line per decision at the top (`D-n|area|TASK-n: decision (date)`), newest first, ending at `<!-- end of index -->`. Agents search the Index for the area, then read only the entries they need (`## D-n|`). Decisions are never deleted or trimmed: a changed decision gets a new ID and the old one is marked `superseded by D-n`. Entries get a `Related:` line for memory and decision IDs.
- **Session brief**: prints `MEMORY.md at <n>/800 words` with the archive/trim question when the file is at 700 words or more, and offers the one-time labeling when `MEMORY.md` has no `Last IDs` line (a depot from before v0.5.3).
- **Labeling an older depot** (`CPT_CUTTER.md` section 8): on the user's word, Cutter numbers memory lines top to bottom and decisions oldest first, builds the Index, adds `Last IDs` and the Archive index, and changes no fact's wording.
- Global depot map: `.agents/supply/memory-archive/` (shared by all branches).

### Changed
- Agents `alice`, `odst`, `jerome`, `douglas`, `anders` and skills `sdd-code`, `sdd-review`, `sdd-plan`, `sdd-marine`, `sdd-audit`, `sdd-setup`: search the **Index** of `DECISIONS.md` and open entries by ID instead of grepping the whole file; new memory lines and decisions are labeled; at 700 words they report instead of trimming.
- `CPT_CUTTER.md` sections "Supply depot" and 8; `RULES.md` template sections "Accepted decisions" and "Memory and notebook"; `MEMORY.md` and `DECISIONS.md` templates; `session-brief.mjs`; `depot.mjs`; `README.md`.

### Upgrading from v0.5.2
1. Run the installer with `-Update` and the same choices you installed with. It replaces the changed agents, skills, `CPT_CUTTER.md` and hooks (old copies kept as `.bak-<date-time>`). Your `RULES.md`, `MEMORY.md` and `DECISIONS.md` are kept.
2. In `RULES.md`, replace the sections **Accepted decisions** and **Memory and notebook** with the ones from `project-template/.agents/supply/RULES.md` (or ask Cutter: *"Compare RULES.md with the template and add the missing sections"*).
3. Restart Claude Code. The session brief now says `MEMORY.md has no "Last IDs" line`: say yes to the labeling, or ask Cutter *"label memory and decisions"*. Check the result; no fact's wording should change. If `MEMORY.md` is at 700 words or more afterwards, Cutter asks whether to archive, trim or both.

## v0.5.2: the smallest complete change, 2026-11-18

Coders were told to match the project's style and not add packages, but not to look for something that already exists before writing new code, so a task could come back with a new helper, wrapper or option nobody asked for, and every extra line costs tokens to write and to review. v0.5.2 takes the core of the Ponytail skill ([DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) @ `96608e0`, MIT) into `sdd-code`, the skill Alice and the ODST already load. Nothing new is loaded; `sdd-code` grows by about 12 lines.

### New
- **Smallest complete change** (`sdd-code` step 3): take the first option that fully does the task: is it in the task, already in the codebase, in the standard library or platform, in an installed package; otherwise the least code that works. Be lazy about the solution, never about the change (every caller, test and fixture the ripple check names). No wrappers, abstractions or config nobody asked for; fix a bug once at its root; moved code keeps its validation. **Never cut** validation at trust boundaries, error handling that prevents data loss, security, accessibility, the task's **Tests to write**, or anything the user asked for. A tempting extra is named in Result in one line.
- **`shortcut:` comments**: a shortcut with a known limit gets `// shortcut: <the limit>, <when to upgrade>`.
- **Review**: Douglas's maintainability pass (`sdd-review` step 2.6) flags code the task did not ask for.
- `THIRD_PARTY_NOTICES.md` entry and `licenses/MIT-DietrichGebert-ponytail.txt`.

### Left out, on purpose
- Ponytail as a separate skill or plugin (it would load on every coding task next to `sdd-code`), its levels and session mode, its reply footer (Result already records what was not verified), and its "one small test" rule (v0.5.1's **Tests to write** decide which tests a task needs).

### Changed files
Skills `sdd-code`, `sdd-review`; `README.md`; `THIRD_PARTY_NOTICES.md`; new `licenses/MIT-DietrichGebert-ponytail.txt`.

### Upgrading from v0.5.1
1. Run the installer with `-Update` and the same choices you installed with. It replaces the two changed skills (old copies kept as `.bak-<date-time>`).
2. Nothing in your depot changes. Restart Claude Code so it loads the changed skills.

## v0.5.1: a test plan and a sharper review, 2026-11-18

Planning said *what* to build and review proved it worked, but nobody wrote down *which tests* a change needs, and Douglas's hunt for holes had no fixed list for security and performance. v0.5.1 borrows the useful parts of two skills from Anthropic's Engineering plugin (`code-review` and `testing-strategy`, [anthropics/knowledge-work-plugins](https://github.com/anthropics/knowledge-work-plugins) @ `e91a134`, Apache-2.0) and folds them into the skills each unit already loads. Nothing new is loaded, so a mission reads about 20 more lines in total.

### New
- **Test plan** in the spec (`sdd-plan`, `templates/spec.md`): one row per area with the lowest level that proves it (unit for logic, integration for API and database, browser only for flows that matter) and the cases that must be tested (critical path, error handling, edge cases, role boundaries, data integrity; skip trivial code), plus gaps in existing tests the work relies on.
- **Tests to write** in every task (`templates/task.md`): 1 to 5 lines copied from the test plan, and an acceptance box that they are all present, at the level named, and pass.
- **Review lens** (`sdd-review` step 2.6): one pass over the changed lines only for security (injection, XSS, CSRF, SSRF, auth and role checks, secrets, deserialization), performance (N+1, unbounded queries, missing index, O(n^2) on a hot path, leaks), correctness (empty, null, duplicate, off-by-one, swallowed errors, races, types at the API boundary) and maintainability.
- **Tests against the plan** (`sdd-review` step 2.2): a missing case, or one tested at a weaker level than named, is a finding (Medium for a risk area, otherwise Low).
- **Verdict**: each finding gets an area tag (security, performance, correctness, tests, maintainability), and a one-line **Looks good:** says what is solid.
- `THIRD_PARTY_NOTICES.md` and `licenses/Apache-2.0-anthropics-knowledge-work-plugins.txt`; each changed skill names its source in a comment.

### Changed
- `sdd-code`: the Coder (Alice or the ODST) writes every case in **Tests to write** at the level named; with none listed, the lowest level that proves it, plus the error path and one edge case.
- `jerome`, `alice`, `douglas`: no longer suggest loading a separate `testing-strategy` skill, because the procedure is now built in (Jerome may still load one when the user asks for a wider test strategy).
- `README.md`: v0.5.1 summary, rules 6 and 8, the folder list, and a note on why the plugin's skills are adapted rather than installed.

### Changed files
Skills `sdd-plan` (+ spec and task templates), `sdd-code`, `sdd-review`; agents `jerome`, `alice`, `douglas`; `README.md`; new `THIRD_PARTY_NOTICES.md` and `licenses/`.

### Upgrading from v0.5
1. Run the installer with `-Update` and the same choices you installed with (for example `.\install.ps1 -Scope Global -Project "<path>" -Update`). It replaces the changed skills and agents (old copies kept as `.bak-<date-time>`).
2. Nothing in your depot changes. Specs and tasks written before v0.5.1 have no test plan; they keep working, and the Coder falls back to "lowest level that proves it, plus the error path and one edge case".
3. Restart Claude Code so it loads the changed agents and skills.

## v0.5: browser checks that ship, 2026-11-14

v0.4.1 said Douglas reviews "in a browser (Playwright)" but shipped nothing to make that work: `playwright.md` assumed a `playwright.config` and an `e2e/` folder most projects do not have, `RULES.md` had one line for it, and there was no shared Playwright install. A real project (Next.js, Windows) running v0.4.1 built the missing pieces by hand on 2026-11-13 and 14. v0.5 generalizes them and ships them, so a fresh install has them and `-Update` no longer rolls them back.

### New
- **Browser-check page** `.agents/supply/BROWSER_CHECKS.md` (project template): 1 Harness, 2 Dev server for a run, 3 Database, 4 Accounts per role, 5 Routes per module and role, 6 Gate paths, 7 Check set, 8 Test data (+ 8b overlay setup example), 9 Evidence, Axe baseline. Every project value is a `<...>` placeholder. `RULES.md` "Commands" now says `Browser checks: .agents/supply/BROWSER_CHECKS.md`.
- **Shared harness** `user-level/tools/pw-harness/`: `package.json` with exact pins (`playwright-core` 1.65.0, `axe-core` 4.14.0), `smoke.cjs`, and a `HARNESS.md` template. No browser is downloaded: it reuses the Playwright cache and always passes `executablePath`.
- **Installer part `Browser`**: a normal install asks **"Install browser checks? (Y/N)"**; `-Skip Browser` skips it without questions. On Y it runs `npm install --save-exact --ignore-scripts` with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`, finds the cached Chromium in `%LOCALAPPDATA%\ms-playwright` (or `PLAYWRIGHT_BROWSERS_PATH`), asks when it is missing or a different build, writes `harness.json` and `HARNESS.md`, and runs the smoke test. No user name or path is hardcoded. `-Scope Project` puts the harness in `<project>\.claude\tools\pw-harness\` and adds `.claude/tools/` to `.gitignore`.
- **Standard review script** `sdd-review/references/review-script.template.cjs` and `review-script.md`: login per role, route x viewport matrix (360, 390, 1280, 200% zoom), sideways scroll, axe against a baseline, console errors, a 40-stop keyboard walk, Tab-out (rapid and settled), Escape and focus return for each dialog, evidence files and `PASS|FAIL|INFO` lines with a `SUMMARY`. Keeps the features the real project needed: `ready` and `readyRoles` per route, a warm-up for cold dev servers (`WARMUP_MS`), a `setup` hook per overlay, visible-only dialog lookups, no `networkidle`, short waits, a task-specific section. It reads the browser paths from `harness.json`.
- **Open browser items force a browser run** (`sdd-review` step 3): any unticked browser box, `Browser: NOT RUN (<reason>)` line or "to be tested in a browser" note is run through the page, even when the diff touches no UI path, or listed under Not verified with the reason.
- **Fixed marker** `Browser: NOT RUN (<reason>)`: the Coder writes it whenever a UI task was not run in a browser (`sdd-code`, task template); Douglas searches for it first.
- **"Browser setup missing"**: with no page (or only the template), Douglas stops the browser step and reports it; Cutter offers the setup step (Jerome, `sdd-setup` section 3b). Only a user waiver skips it.
- **Session brief** warns when `BROWSER_CHECKS.md` is missing, still the template, or has open `TODO: ask the user` items (only once `RULES.md` is filled in).
- **`CPT_CUTTER.md` section 2d "Browser checks"**: who follows the page (Douglas always; Alice on UI tasks; the ODST on planned tasks, including medium tasks sent alongside Alice) and who skips it (the Marines and the ODST on a quick fix). The brief template gets `Open browser items:` and `Drop:` lines. Section 2a gets the **parallel drop** (only on the user's order: Alice on the high task, the ODST on the medium tasks at the same time) and the **ODST quick fix**.
- **Restart reminder:** when the installer adds or changes an agent, its last message says to restart Claude Code now and names the agents, because Cutter cannot send an agent Claude Code has not loaded.
- Global depot map: `.agents/supply/BROWSER_CHECKS.md` (shared) and `.agents/evidence/` (per branch).

### Changed (ported from the live project)
- **`sdd-review`**: step 3 Browser is required for any task touching the page's UI paths and points to `references/review-script.md`, headless unless the mission says watch; step 7 Test data cleanup checks before/after counts and deleted ids; new **Browser evidence** block in the verdict; new **Gate**: a UI task cannot be APPROVED without that block unless the brief quotes the user waiving it ("browser evidence missing" is CHANGES REQUESTED).
- **`sdd-review/references/playwright.md`** rewritten: the project's page and the standard script first; the old `playwright.config` + `e2e/` flow is a fallback; probes live in the scratchpad; `--headed` for visible mode; flaky-failure rule; "Leave things clean" (delete by id, never by time window; stop only your own dev server; `git status` clean).
- **`demo-tour.md`**: uses the page's harness when there is one; "isolated test environment" instead of "isolated e2e database".
- **`sdd-code`**: a user-facing change runs the standard script as a self-check before hand-off; who owes the browser check; the fixed marker.
- **`sdd-audit`**: probes start from the review-script template, run from the scratchpad, follow the page; evidence paths (screenshots, `run.log`) in findings.
- **`sdd-plan/templates/task.md`**: acceptance box "Browser check (UI tasks)", "name the routes, roles and overlays the browser check must cover", and the marker.
- **`sdd-setup`** section 3b: creates the page from the template, fills what the code shows, marks the rest `TODO: ask the user`, asks before creating accounts or writing to a database, adds the axe baseline entry to `DECISIONS.md`, ends with the harness smoke result.
- **Agents `alice`, `jerome`, `douglas`**: new step "Load these skills when the work matches" (`verification-before-completion` before any "done"; `differential-review` and `security-best-practices` for protected areas; the project's database and ORM skills; `receiving-code-review` for Alice's fix rounds; `frontend-design` for NEW screens; `RULES.md` and `DECISIONS.md` always win). Database and deploy lines are written for any stack (the live copies named Prisma, Supabase and Vercel). Douglas reports "browser setup missing"; Jerome names routes, roles and overlays for UI tasks; Alice writes the marker.
- **`odst`** and **`sdd-marine`**: when the browser rule applies to them and when it does not.
- `.gitignore` template: `.agents/evidence/`.
- `README.md`: new section "Browser checks".

### Not shipped, on purpose
- **No third-party Playwright skill.** Anders vetted six on 2026-11-13 and recommended none (see README "Browser checks"). The vetting rule is unchanged.
- **Windows PowerShell only.** macOS and Linux are out of scope.

### Changed files
New: `project-template/.agents/supply/BROWSER_CHECKS.md`, `user-level/tools/pw-harness/` (`package.json`, `smoke.cjs`, `HARNESS.template.md`), `sdd-review/references/review-script.md`, `review-script.template.cjs`. Changed: agents `alice`, `jerome`, `douglas`, `odst`; skills `sdd-review` (+ `playwright.md`, `demo-tour.md`), `sdd-code`, `sdd-audit`, `sdd-plan` (task template), `sdd-setup`, `sdd-marine`; `.claude/CPT_CUTTER.md`, `.claude/hooks/session-brief.mjs`, `.claude/hooks/depot.mjs`, the `RULES.md` and `.gitignore` templates, `install.ps1`, `README.md`.

### Release check (for whoever builds the package)
The review script and its guide must stay project-neutral. Before a release, this must print nothing (add the names of the projects the framework was tried on):
```powershell
Select-String -Path user-level\skills\sdd-review\references\review-script.*, project-template\.agents\supply\BROWSER_CHECKS.md -Pattern '<project name>', '<test account prefix>', 'C:\\Users\\<name>'
```
v0.5 passed it for the project it came from.

### Upgrading from v0.4.1
1. **If you patched framework files yourself** (agents, skills, `CPT_CUTTER.md`, hooks), note that `-Update` replaces every framework file that differs and keeps the old copy as `<name>.bak-<date-time>`. After the update, **diff each `.bak` copy against the new file** and carry over anything of yours that v0.5 does not already have. (v0.4.1's own `-Update` would have undone the browser-check patches; v0.5 ships them.)
2. Run the installer with `-Update` and the same choices you installed with, for example `.\install.ps1 -Scope Global -Project "<path>" -Update`. Answer **Y** to "Install browser checks?" (or pass `-Skip Browser` to leave them out).
3. `BROWSER_CHECKS.md` is added to the depot only when it is missing; your `RULES.md` is never replaced, so change its browser line under "Commands" to `Browser checks: .agents/supply/BROWSER_CHECKS.md` (or ask Cutter to compare `RULES.md` with the template).
4. If you already built a harness by hand in `%USERPROFILE%\.claude\tools\pw-harness\`, the installer keeps your `HARNESS.md`, replaces `package.json` only if it differs (with a `.bak`), and writes `harness.json` with the browser it finds. If your old project-specific review script lives elsewhere, the new template replaces it; keep project facts in `BROWSER_CHECKS.md`.
5. Ask Cutter for the setup mission, browser part, to fill `BROWSER_CHECKS.md` (or check yours against the template's sections). Move known axe items into `DECISIONS.md` if they only live in `NOTEBOOK.md`.
6. **Restart Claude Code** so it loads the changed agents and skills.

## v0.4.1: the ODST, a cheaper Coder for low and medium tasks, 2026-11-13

Most planned tasks are low or medium effort, and until now every one of them was built by Alice on Sonnet. v0.4.1 adds a second Coder on a cheaper model for those, and keeps Alice for the risky work. The proof rules and Douglas's review are unchanged.

### New
- **ODST** (`odst` agent, Haiku, effort low by default): builds one TASK-N file whose **Suggested effort** is **low** or **medium**, with the `sdd-code` procedure (failing test first, mutation checks, the full gate once). It refuses high-effort tasks and review fixes ("Not an ODST task ... Send Alice."), and pulls out with **"Needs Alice"** when a task turns out to touch a risk area, is wrong or bigger than written, or keeps failing. Reports in about 10 lines and marks `Built by: ODST` in the task's Result.
- **Skip in the installer**, for when you already have your own setup for part of it. Every question has an `[S] Skip` choice (agents and skills; the project folder; the depot), and a new fourth question lists the parts (Spartans and ODST, armory skills, commander, hooks, supply depot, `.gitignore`): Enter installs all, or type the numbers to skip (for example `2,4`). `-Skip Agents,Skills,Commander,Hooks,Depot,GitIgnore` does the same without questions. A skipped commander prints the `CLAUDE.md` loader lines to add by hand; a skipped `.gitignore` prints the lines it would have added.
- **CPT_CUTTER section 2a, "Who builds a task":** low or medium → ODST; high or no effort line → Alice; an ODST hand-back → Alice on the same task; CHANGES REQUESTED → Alice, also on ODST tasks. The user can override, but the ODST never takes a high task.

### Changed
- **Alice** now takes high-effort tasks, tasks the ODST handed back, and every round of review fixes.
- **Jerome** knows the effort picks the builder: risk areas are always high, and low and medium tasks must be buildable from their own Context block.
- **Douglas** reviews ODST work the same way; findings still go back to Alice.
- `sdd-code` (Result starts with `Built by:`), `sdd-plan` and its task and plan templates, `sdd-review`, `sitrep`, the `RULES.md` template, the installer's messages and `README.md` mention the ODST.

### Changed files
New agent `odst`; agents `alice`, `jerome`, `douglas`; skills `sdd-code`, `sdd-plan` (+ task and plan templates), `sdd-review`, `sitrep`; `.claude/CPT_CUTTER.md`, the `RULES.md` template, `install.ps1` (Skip choices and `-Skip`), `README.md`.

### Upgrading from v0.4
1. Run the installer with `-Update` and the same choices you installed with (for example `.\install.ps1 -Scope Global -Project "<path>" -Update`). It adds `odst.md` and replaces the changed agents, skills and `CPT_CUTTER.md` (old copies kept as `.bak-<date-time>`).
2. Your `RULES.md` is never replaced: change "Jerome, Alice and Douglas" in its first lines to "Jerome, Alice, the ODST and Douglas" if you like; nothing depends on it.
3. Tasks already written keep working: their Suggested effort now picks the builder. Tasks without an effort line go to Alice.
4. Restart Claude Code so it sees the new agent.

## v0.4: choose where the supply depot lives, 2026-11-09

Specs, tasks and memory no longer have to be committed with the code.

### New
- **Depot question in the installer:** *in the project, committed* (as before), *in the project, ignored by git* (`.agents/` added to `.gitignore`), or *global, by project and branch* (`~/.claude/spirit-of-fire/<owner-repo>/`). `-Depot Project|ProjectIgnored|Global` and `-DepotName` skip the questions. The choice is saved as `depot` (and `depotName`) in `.claude/spirit-of-fire.json`.
- **Global depot layout:** `RULES.md`, `MEMORY.md`, `DECISIONS.md`, `policies/`, `research/` and `archive/` are shared by all branches; `branches/<branch>/` holds each branch's `NOTEBOOK.md`, `specs/` and `tasks/`. A branch's folder is created with an empty notebook the first time a session starts on it.
- **`.claude/hooks/depot.mjs`** works out the depot and branch folder. The session brief prints a **Depot map** (`.agents/...` path → real path); `node .claude/hooks/depot.mjs` prints it after a branch switch.
- **Archive a branch** mission: "<branch> is merged, archive it" moves its folder to `archive/<branch>/` (only on the user's word, never guessed from git).
- **Moving to global:** an existing `.agents/` is copied into the depot (never moved or overwritten); the installer prints the `git rm -r --cached .agents` command if it was tracked.
- The installer adds the depot to `permissions.additionalDirectories` in `.claude/settings.local.json` (per machine, now in `.gitignore`).
- A `CLAUDE.md` from another setup is no longer only skipped: the installer shows the loader lines and asks before adding them (with a backup).

### Changed
- **`CPT_CUTTER.md` moved to `.claude/CPT_CUTTER.md`.** `CLAUDE.md` now loads it plus `RULES.md` and `MEMORY.md` (and `NOTEBOOK.md` for an in-project depot) directly, so the loader can point at a global depot. A v0.3 loader (`@.agents/CPT_CUTTER.md`) is updated automatically with a backup; delete the old `.agents/CPT_CUTTER.md` afterwards.
- Cutter copies the Depot map into every mission brief; Jerome, Alice, Douglas, Anders and `sitrep` use it when the depot is global. Skills still write `.agents/...` paths.

## v0.3.1: choose global or project only, 2026-11-09

### New
- **The installer asks where to install.** Run `.\install.ps1` with no options: it asks *Globally* or *Project only*, then the project folder, shows a preview of what is already there (same-name Spartans and skills, `CLAUDE.md`, `.claude\settings.json`, `.claude\hooks`, `.agents\`), and copies only after your `Y`.
- **Project-only install.** Spartans and skills go to `<project>\.claude\agents` and `<project>\.claude\skills`; nothing is written to your user folder, so other projects and other SDD setups never see Spirit of Fire. The preview warns when a user-level Spartan or skill has the same name.
- **`-Scope Global|Project`** to skip the questions. `-UserLevel` and `-Project` work as before (global).

### Changed
- Jerome, Alice, Douglas and `CPT_CUTTER.md` look for skill files in the project's `.claude/skills/` as well as `~/.claude/skills/`, so the fallback paths work for a project-only install.

## v0.3: lower usage, same accuracy, 2026-11-02

A real project run on v0.2 (about 18 reviewed tasks plus a production release in 1.5 days) used around 40% of the account's usage. Most of it was agents re-reading the same files: by the end, the depot every agent read at start had grown to about 7,400 words, the biggest spec plus plan to about 7,850, and the full test suite ran for every mutation check. v0.3 cuts the reading and the repeated runs. Reproduce-first, mutation checks, ripple checks, independent review, gated hand-offs and "ship only on the user's word" are unchanged.

### New
- **Two editions.** *General*: `.agents/policies/` starts empty; the setup mission asks about company, client or personal rules and writes policy files from `sdd-setup/templates/policy.md`, never from a guess. *Company*: the same, plus a company policy, shipped as a separate private package.
- **Professor Anders** (`anders` agent, Sonnet, medium): researcher and skill vetter. Read-only, with a `tools:` list and no shell, so a hostile skill she reads cannot make her run anything. Writes one report under `.agents/research/`.
- **`find-skills`** (Anders only): a search-only copy of vercel-labs/skills `find-skills` (MIT), using WebFetch instead of `npx`.
- **Context block** in every task (`sdd-plan/templates/task.md`): the 10 to 20 spec and plan lines the task needs, so Alice does not read the whole spec.
- **`.agents/tasks/evidence/`** for long evidence (matrices, tables, logs), linked from the task, so later readers open it only when needed.
- **"Keep sessions short"** (CPT_CUTTER section 1c) and **"Skills from outside"** (section 9).

### Changed
- **MEMORY.md** capped at **800 words** instead of 100 lines (77 long lines had reached 2,948 words). One line per task while a feature is open, one line per finished feature.
- **Jerome** defaults to effort **medium** (Cutter raises it for risk areas), has a reading budget, sends the built-in `Explore` agent for wide sweeps, writes Context blocks, and prefers fewer, coherent tasks.
- **Alice** reads the task's Context, runs only the affected tests while working and for each mutation check, and runs the full gate once at the end.
- **Douglas** reads the full spec only in independent reviews; at least 1 own mutation check in a normal review, 3 or more in an independent review or a protected area.
- **Every agent reports back in about 15 lines**; the full record stays in the task or spec file. Task Result and Review sections stay around 40 lines.
- **Notebook reminder** default lowered from 150,000 to **80,000** tokens, and it now suggests a fresh session.
- `DECISIONS.md` is searched, not read whole.
- Agent descriptions are shorter (they sit in every session's context).

### Changed files
Agents `jerome`, `alice`, `douglas`, new `anders`; skills `sdd-plan` (+task template), `sdd-code`, `sdd-review`, `sdd-marine`, `sdd-setup`, new `find-skills`; `CPT_CUTTER.md`, `RULES.md` and `MEMORY.md` templates, `spirit-of-fire.json`, `notebook-reminder.mjs`, `README.md`.

### Upgrading an installed copy
1. Run `.\install.ps1 -UserLevel -Update` and `.\install.ps1 -Project "<path>" -Update`.
2. In each project, replace the MEMORY.md part of "Memory and notebook" in `RULES.md` with the new template text, then ask Cutter to "shrink MEMORY.md to the new format (one line per finished feature, under 800 words)". The installer never rewrites your RULES.md or MEMORY.md.
3. Lower `notebookReminderTokens` in `.claude/spirit-of-fire.json` to 80000 (the installer keeps your copy).
4. For plans already written, ask Jerome to "add a Context block to each open task, from the spec".
5. Restart Claude Code.

## v0.2: lessons from a real project (ER Tool 2.0), 2026-10-30

The workflow was used by hand for weeks on a real project (a Laravel + React app with three roles). What kept working, and what was added each time something went wrong, is now built into the framework. The idea and the direction are the user's; the pieces below were proven on real work before being written here.

### New
- **Audit mission** and the **`sdd-audit` skill** (Douglas). Test an existing module before fixes are planned: probe through the real UI and data paths on an isolated environment, try to break it (duplicates, other letter case, half-failed saves, reload, double submit, parallel requests, edit conflicts, imports, lock-outs, messages that leak SQL), and write **findings with evidence and severity** into `.agents/specs/<module>-review/spec.md` (`templates/findings.md`). Jerome plans from those findings.
- **Hand-off mode** `handoff` (`gated` default, or `auto`) in `.claude/spirit-of-fire.json`, shown by the session brief. Gated mode stops after each stage with a fixed one-line hand-off ("Audit done...", "Done planning.", "The work is ready for review.", the verdict) so the user decides when the next stage starts, and can change the model in between.
- **`DECISIONS.md`** in the supply depot: what the user chose to leave as it is. No line cap, never pruned by age (`MEMORY.md` and `NOTEBOOK.md` are capped and pruned, so a decision kept only there gets forgotten). Every unit searches it before "fixing" a gap.
- **Demo tour** reference (`sdd-review/references/demo-tour.md`): a guided, visible, one-window tour that signs out and in between roles, with an on-screen caption.
- **`install.ps1 -Update`**: takes improved agents, skills, commander orders and hooks after a `git pull`, saving the old copy as `.bak-<date-time>`. Project-owned files are never replaced.

### Stronger rules (in `RULES.md` template, the skills and the agents)
- **Testing standard:** behavior where it lands, not appearance; **reproduce first** (failing test recorded before the fix); a **mutation check** for every fix (undo it, a test fails, restore, `diff` identical); tests and probes only on isolated data; a failure that passes on rerun is reported as a suspected flake.
- **Ripple check** before changing shared state, in the spec, the plan and each task.
- **Independent review** for features of 3+ tasks and for an audit's fixes: the reviewer sees only the spec, the task files and the diff, hunts for holes the coder missed, and runs his own mutation checks (at least 3).
- **Ship only on the user's word:** commit, push, merge and porting between branches each need an explicit OK; "maybe we should" is a question. Porting is done by hand (diff, `git apply --check`, `git apply`, never cherry-pick).
- **Honest hand-offs:** every report says what was *not* verified; never tick an unverified box.
- **Quick fixes still owe a test** (Marines): written first, failure recorded, mutation-checked.
- **No database or framework text on a screen**; planner **business defaults** are listed so the user can confirm them.

### Changed files
`CPT_CUTTER.md` (missions, hand-off mode, ship rule, decisions), `RULES.md` template, `DECISIONS.md` (new), `spirit-of-fire.json` (+`handoff`), `session-brief.mjs` (prints the mode), agents `jerome`, `alice`, `douglas`, skills `sdd-plan` (+templates), `sdd-code`, `sdd-review` (+Playwright and demo references), `sdd-marine` (+template), `sdd-setup`, `sitrep`, new `sdd-audit`, `install.ps1`, `README.md`.

### Upgrading an installed copy
1. `git pull` this folder, then `.\install.ps1 -UserLevel -Update` and `.\install.ps1 -Project "<path>" -Update`.
2. In each project, ask Cutter to compare `RULES.md` with the template and add the missing sections (the installer never rewrites `RULES.md`), and add `"handoff": "gated"` to `.claude/spirit-of-fire.json` if you want to state it (gated is the default).
3. Restart Claude Code.

## v0.1: first version, 2026-10
Cutter, Jerome (Planner), Alice (Coder), Douglas (Reviewer), Marines, the `sdd-*` skills, `sitrep`, three hooks (session brief, branch guard, notebook reminder), `install.ps1`, and the `sdd-setup` first mission.
