---
name: sdd-code
description: Coder procedure for spec-driven development (SDD) in full-stack projects that keep an .agents/ folder. Use it whenever you build a TASK-N section of a plan (or an older TASK-N file), continue a half-finished task, or fix findings a reviewer sent back; and always when acting as Alice, the ODST or the Coder role. Covers reading only your task and the plan's Global Constraints, failing test first, the smallest complete change, mutation checks, ticking steps and a short honest record.
---
<!-- Parts adapted from anthropics/knowledge-work-plugins engineering/skills/testing-strategy/SKILL.md @ e91a134 (Apache-2.0; see THIRD_PARTY_NOTICES.md). Changes: testing pyramid turned into failing-test-first steps. -->
<!-- "Smallest complete change" in step 3 adapted from DietrichGebert/ponytail skills/ponytail/SKILL.md @ 96608e0 (MIT; see THIRD_PARTY_NOTICES.md). Changes: shortened; levels, session mode and its own test rule left out (step 2 governs tests). -->

# SDD Code (Alice and the ODST)

Build exactly one task, prove it works, and leave a short record. The plan was agreed with the user, so neither shrink the task nor grow it. You are cheap when you read little and run once: every extra file you open and every rerun is paid again.

## 1. Read only what the task needs
1. **The plan's header and `## Global Constraints`**, then **your `### TASK-N` section**, from the plan file named in the brief. That is your whole contract: the Constraints carry the rules, gate, protected areas and decisions. **Do not read the depot** (`RULES.md`, `MEMORY.md`, `DECISIONS.md`, the system docs) or the spec, unless your task names a section.
2. **Resume, don't redo:** if some of your task's steps are already ticked (a session break, a pulled-out drop), start at the first unticked step and check what the ticked ones changed.
3. **The code:** the `Files:` your task names, by the ranges it gives (grep for the symbol, read the range). A neighbor file to copy the style from. On a fix round, read only what the findings point at.
4. If the task points at a `Visual target:`, open that mockup and match its proportions, spacing and text.

No task means no code. If the brief names none, say so and stop.

## 2. Failing test first
For a bug: write the test that shows it and **run it on the unfixed code**; note that it failed. For a feature: write the test for the new behavior at the level where the effect lands (the row, the other role's page, the email), then the code. A case you could not write goes in your Result line with the reason.

## 3. Build: the smallest complete change
Take the first option that fully does the task:
1. Is it in the task? Build nothing the task does not ask for; name a tempting extra in one line of your report.
2. Is it already in this codebase (helper, component, service, pattern)? Reuse it the way the neighbors do.
3. Is it in the standard library, the platform or an installed package? Use it (the house component beats a native widget). No new packages unless the Constraints allow them.
4. Otherwise, the least code that works.

Be lazy about the solution, never about the change: finish every caller, test and fixture the task names. No wrapper, abstraction or config nobody asked for. A bug is fixed once, at its root. **Never cut** validation at trust boundaries, error handling that prevents data loss, security, accessibility or the task's tests. Write complete code (no `// ...rest`), keep the project's conventions, comment only the why. Errors shown to people are plain sentences; never a database or framework message.

**When reality disagrees with the task** (a file is not where it says, the change would alter behavior the plan does not mention): small and clearly within the task's intent, adjust and say so in Result; otherwise stop and report options.

## 4. Prove it, cheaply
- While working, run only the test files that cover your change. Run **the gate from the Global Constraints once**, at the end, with a short reporter; read only failures. Never paste a whole passing run: the command and the counts.
- **Mutation check** (logic and bug fixes, when the task has the step): undo the change, run only the test file that should catch it, see it fail, restore it and confirm with `diff`. Nothing failed: the test does not guard the change; sharpen it.
- **No browser run inside a task.** Douglas checks a UI feature in a browser once, in the final review. Run a browser only when your task explicitly says so.
- Tick each step (`- [x]`) only when you saw it pass. An open box with a reason is honest; a ticked box that was not verified breaks the trust the whole crew runs on. A test that fails once and passes on rerun: write "suspected flake (fail, pass)".

## 5. Record and hand off
- In your task section: tick the steps, and fill **Result** in one or two lines: `Built by: <Alice|ODST>. <what changed>; tests <counts>; mutation <ok|n/a>; not verified: <...>`. Long output goes to `.agents/tasks/evidence/TASK-N.md`, linked.
- If what you built differs from the plan's **Doc deltas** block (a rule, field or flow changed on the way), edit that block and run `node .claude/hooks/sof.mjs validate <feature>`; fix any `error:` line.
- Do not touch `MEMORY.md` or the depot: Jerome and Cutter keep them for the whole feature.
- **Do not commit, push or port** unless the user said so.
- Report to Cutter in at most about 10 lines: files changed, gate counts, failing-first and mutation results, what was not verified, and what the reviewer should look at. End with **"The work is ready for review."**

## Fixing review findings
All of a round's findings come in one brief: fix only those (failing test first), add a `Fixes: <one line>` after your Result, rerun the affected tests and the mutation check, and hand back. At most two fix rounds per task; then Cutter asks the user. A finding the user decides to leave goes into `DECISIONS.md` (Cutter writes it), not the code.

## Older task files (planned before v0.7.4)
A feature that still has `TASK-N_*.md` files finishes the old way: read `RULES.md`, the task file (its Context block, not the whole spec) and the `DECISIONS.md` Index for the area; build as above; fill the task file's **Result** (`Built by: ...`, at most about 40 lines), its Doc deltas, and `node .claude/hooks/sof.mjs validate TASK-N`; update its line in `MEMORY.md`; move the file to `.agents/tasks/requires-review/`. A UI task file still owes the browser self-check (`sdd-review/references/review-script.md`), or the exact line `Browser: NOT RUN (<reason>)` in Result.
