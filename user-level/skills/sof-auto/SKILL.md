---
name: sof-auto
description: Autonomous build for a Spirit of Fire project. Builds every task of one or more already planned branches back to back (Coder, Pelican, Douglas's final review, fixes, sof archive, local commit and merge) without stopping between tasks, after one round of approvals at the start. Use ONLY when the user types /sof-auto or explicitly asks for an autonomous build of planned work. Run by Cpt. Cutter.
---

# /sof-auto: build planned work to the end

- `/sof-auto` builds the current branch's active plan; `/sof-auto <feature or branch> ...` builds those; `/sof-auto all` builds every branch in the depot with an unfinished plan.
- `/sof-auto status`: run `node .claude/hooks/sof.mjs status` and relay its lines (branches, tasks left, next step). **Start no agent**, then stop.

It overrides `handoff: gated` **for this run only**. Never edit `.claude/spirit-of-fire.json`. It builds **only planned work**: a request with no plan goes to `/sof propose` first. Every other rule of `CPT_CUTTER.md`, `RULES.md` and the policies still applies. Without this command, gated mode behaves exactly as before.

## 1. Preflight: everything needed, asked once
1. **Read** each target branch's notebook and plan (`Status`, `**Branch:**`, unticked steps, tasks on **HOLD**, the optional `## Release` block). Run `node .claude/hooks/sof.mjs validate <feature>`. A plan with errors, or a task whose heading says `HOLD`: say so and leave it out of the run.
2. **Order** the branches: a plan that needs another branch's work comes after it; otherwise the smallest first.
3. **Show** the run in a few lines: branches in order, their tasks and efforts.
4. **Ask one round** with the question tool, only for what is not already recorded (dated, as the user's OK) in these notebooks:
   - Commit each branch locally after its final review? (Recommended: yes)
   - Merge each approved branch into which integration branch (one in `allowedBranches`, or none)? Include any merge a plan needs before it can start.
   - May the Coders and reviewers write **tagged test data to the local database** and remove it afterwards?
   - Browser check in the final review, or waived? (A waiver quotes the user's words as `Waived:`.)
5. **Record** the answers, the order and the delegation below in each target branch's notebook (`node .claude/hooks/session-snapshot.mjs --save-notebook` once, then rewrite it) **before the first agent starts**.

## 2. What is delegated, and what never is
**Delegated to you (Cutter):** open design and wording choices inside the plan. Take the recommended option that fits the plan, the system docs and the settled `Q-` / `D-` answers; record each in the notebook as `Captain ruling: <choice> (<why>)`, add a `D-n` when something is deliberately left as it is, and list every ruling in the final report.

**Never delegated** (stop that branch and ask): push, pull request, deploy or release; any write to a hosted or live database, or to any `.env` file; deleting or changing data, files or branches the plan does not name; reversing a settled `Q-` / `D-`; an undecided business rule about money, permissions or data loss; a paid service; anything a hook blocks (never work around a guard).

## 3. Per branch, without pausing
1. `git branch --show-current`. Switch to the branch, run `node .claude/hooks/depot.mjs`, and use **its new Depot map** in every brief (each branch has its own depot folder). Do the approved prerequisite merges first, so the reviews see the combined code.
2. For each task, from the first unticked step: `odst` (Effort low or medium) or `alice` (high), then `pelican` on that task. Pelican's findings go back to the same Coder in one run. One line per finished task (`TASK-N: APPROVED. Next: TASK-M.`), then start the next. Update the notebook's **In progress** and **Next** after every task (no `--save-notebook` here).
3. When every task is APPROVED: `douglas`, `Task: final review`. All his findings go to `alice` in one run; he re-checks only the fixes.
4. **Fix every finding before the commit.** A High or Medium is never left as a known issue in this run. After 2 failed fix rounds, one more with `alice` at effort high. Still failing: **stop this branch, leave it uncommitted**, record why in its notebook, and continue with the branches that do not depend on it.
5. **Turn limit:** resume the agent once (`continue from where you stopped`). If it stops again, give its unticked steps to `alice`.

## 4. Close out each branch
1. `node .claude/hooks/sof.mjs archive <feature>`. Exit 2: send `isabel` with `Mission: conflict`, then set the plan's `**Status:**` to `done`.
2. If commits were approved: check the branch against the plan's `**Branch:**` (`CPT_CUTTER.md` section 7), then commit on that branch, **naming the files** (never `git add .` or `-A`). Leave the tree clean.
3. If a merge was approved: switch to the integration branch, `git merge --no-ff <branch>`, run the project's gate there. A failing gate **stops the whole run**.
4. Update that branch's notebook and the integration branch's notebook, `MEMORY.md` (one Finished line) and `DECISIONS.md` (rulings left as they are).

## 5. Keeping the run safe
- **One session per working folder.** Never switch branches while an agent is building or reviewing, and never run two sessions on the same folder.
- **Branches that share a local database:** never accept a migration tool's offer to reset or drop it; stop and report instead.
- **Resume-safe:** the notebook holds the order, the approvals, the rulings and the next step. A new session runs `/sof-auto` again and continues from the first unticked step; approvals already recorded are not asked again. At the notebook reminder, write the notebook and carry on; suggest a fresh session between branches when the session is long.
- **A new message from the user** always wins over the run: answer it, then continue or stop as told.

## 6. Final report
Per branch: tasks built, review verdict, verified results (test counts, browser), commit and merge hashes. Then: every Captain ruling, what was **not** verified, what the user must do by hand before release (each plan's `## Release` block: SQL, settings, secrets), and anything stopped, left uncommitted or held, with the reason. Nothing is pushed: the user pushes.
