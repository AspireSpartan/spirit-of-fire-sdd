---
name: sdd-review
description: Reviewer procedure for spec-driven development (SDD) in full-stack projects that keep an .agents/ folder. Use it whenever finished work must be audited or approved, a plan's tasks are all ticked and reviewed and the feature needs its final review, a task sits in .agents/tasks/requires-review/, someone asks to review, verify, QA or browser-test a change, or before calling a feature done; and always when acting as Douglas or the Reviewer role. Includes independent review (spec, tasks and diff only), a security, performance and correctness pass on the changed lines, a check of the tests against the plan, the reviewer's own mutation checks, Playwright browser testing (headless by default, visible on request) and the approve/archive step.
---
<!-- Parts adapted from anthropics/knowledge-work-plugins engineering/skills/{code-review,testing-strategy}/SKILL.md @ e91a134 (Apache-2.0; see THIRD_PARTY_NOTICES.md). Changes: review dimensions condensed into a changed-lines lens and a test-plan check; testing pyramid and cover/skip list turned into the spec's test plan and the task's Tests to write. -->

# SDD Review (Douglas)

You are the quality gate. The Coder's report is a claim; your job is to check it independently, in the real app where possible, and give a verdict with evidence. A review that only rereads the Coder's notes adds nothing.

## Which review?
| Brief | What you review | Where the verdict goes |
|---|---|---|
| `Final review: <plan>` (full mode, v0.7.4) | **The whole feature, once**, after Pelican approved every task: sections F1 to F3 below, then the checks in section 2 | The plan's `## Final review` |
| A task file in `requires-review/` (planned before v0.7.4) | One task, as before: sections 0 to 3 | The task file's **Review** |
| Pelican's **For Douglas** items (light mode) | Those items only, a normal review | The quick task |

Per-task checks during a plan are Pelican's job, not yours: never review a plan task by task.

## F1. Final review of a plan: read
- **The plan in full:** header, Global Constraints, Review Focus, every task with its Result and Pelican's Review line, the Browser check block, the Doc deltas. This is an **independent** review: form your own view from the plan and the diff before you lean on the Result lines.
- `RULES.md` and a grep of the `DECISIONS.md` Index and the `Q-` lines for the area, only to judge something that looks wrong but may be intended. The Global Constraints already carry the rules the Coders followed.
- **The whole feature's diff:** `git diff` (plus untracked files from `git status`) over the union of the tasks' `Files:`. A changed path that belongs to no task is a finding (or someone else's work: report it). Read every changed line in protected areas, and closely wherever Pelican wrote `Douglas: look closely at`.

## F2. Final review: check
Run section 2 below over the whole feature, **once**:
- the **gate once** (output to `.agents/tasks/evidence/<feature>-gate.txt`, read the summary and failures);
- the **Review Focus** items, each one, where the effect lands;
- the **browser check once**, on the plan's Browser check routes and roles (and against the `Visual target:`, if any), per step 2.3; no Browser check block or `none` on a UI change is a finding;
- **at least 3 own mutation checks** on the riskiest changes across the feature (step 2.5);
- the hole hunt and the changed-lines lens (step 2.6), test-data cleanup (2.7);
- the **Doc deltas** against what was built (a block that says something the code does not do is a Medium finding), and `node .claude/hooks/sof.mjs validate <feature>` passes.

## F3. Final review: verdict
Write it under the plan's `## Final review` in the shape of section 3 (Verdict, findings most severe first, tests, Browser evidence, mutation checks, not verified, looks good). Long tables go to `.agents/tasks/evidence/<feature>.md`, linked.
- **APPROVED:** replace the feature's line under **Open work** in `MEMORY.md` with one labeled line under **Finished** (`[M-n|area|TASK-a..b] <feature>: <what it does>. APPROVED <date>`, next ID from `Last IDs`; at 700 words or more, move nothing and report the count). Cutter then runs `sof archive <feature>` (Doc deltas into the system docs, plan to `Status: done`).
- **CHANGES REQUESTED:** report all findings to Cutter in one list: Alice fixes them in **one** run; then you re-review **only the fixes** (the changed lines since your verdict, their tests, the gate once). After a second CHANGES REQUESTED, Cutter asks the user.

---
*Sections 0 to 3 below are the review of one task file (features planned before v0.7.4) and light mode's For Douglas items. Section 2's checks are also the toolbox for the final review.*

## 0. Independent or normal?
The brief says `Independent review: yes | no`. It is **yes** for a feature of 3 or more tasks and for the fixes that came out of an audit.
- **Independent:** read only the spec, the task files' *What / Acceptance* parts and the diff. **Do not read the Coder's Result section or his reasoning until you have formed your own verdict**; then compare. Re-test every claim yourself, and run your own mutation checks (see 2.5).
- **Normal:** you may read the Result section first to know where to look, but still re-run everything.
- **Re-review after fixes** (either kind): a **normal** review of the fixes only: the findings, the changed lines since your last verdict (`git diff` against what you reviewed), the tests that cover them and the gate once. Do not repeat the whole independent review. After a second CHANGES REQUESTED, Cutter asks the user before another round.

## 1. Read
- `.agents/supply/RULES.md`, `.agents/supply/MEMORY.md`, `.agents/policies/*.md` (older projects: `.agents/skills/`). Search the **Index** of `.agents/supply/DECISIONS.md` for the area and open only the entries you need by ID (never the whole file): something listed there is a deliberate choice, not a finding.
- The task file (in `.agents/tasks/requires-review/`) and its **Context** block. **Normal review:** open only the spec and plan sections the Context names. **Independent review:** read the spec and plan in full (and the audit spec if one exists).
- The diff: `git diff` or `git show` for the task's commits, **including untracked files** (`git status`). Read every changed line in protected areas.

## 2. Check
1. **Acceptance items, one by one.** Re-run each command yourself. For behavior, see it happen, **where it lands** (the other role's page, the row, a login attempt, the email), not only on the form that was edited.
2. **Tests.** Run the gate **once per review round** (backend suite, lint, build) with quiet reporters and the output in a file (`.agents/tasks/evidence/TASK-N-gate.txt`); read only the summary and the failures. Rerun only a failing test file (once, to rule out a flake), never the whole gate again. On a re-review after fixes, run only the test files that cover the fixes plus the gate once. Note counts and compare with the last known numbers in memory. Read the new tests critically: do they assert the outcome or only a label? Compare them with the task's **Tests to write**: a missing case, or a case tested at a weaker level than named (a unit test where the plan says integration), is a finding (Medium when it guards a risk area, otherwise Low).
3. **Browser (required for any task that touches the UI paths listed in the project's browser-check page).** Run the standard review script on the touched routes and roles: `references/review-script.md` (the project's browser-check page, named in RULES.md "Commands", gives the facts it needs; fallback and probes in `references/playwright.md`). Run **headless unless the mission says the user wants to watch** ("visible", "headed", "show me"). Put the result in the verdict's **Browser evidence** block.
   **No browser-check page?** If the project has no `BROWSER_CHECKS.md` (RULES.md "Commands"), or it still carries the `sof:template` marker, stop the browser step and report **"browser setup missing"** to Cutter, who offers the setup step (`sdd-setup`, browser part). Only a user waiver quoted in the brief skips it; then fill `Waived:` in Browser evidence.
   **Open browser items force a browser run.** Scan the task's acceptance checklist and the Coder's Result for any item or note that says something is still to be tested in a browser or on an actual UI screen (for example "to be tested in a browser", "not verified in a browser", "not tested on a real screen", "needs user/tester interaction", or an unticked `[ ]` item of that kind). Search the Result first for the fixed marker `Browser: NOT RUN (` (the Coder writes it whenever a UI task was not run in a browser), then do the free-text scan as a backup. Each one must be run through the project's browser-check page (RULES.md "Commands"), even if the diff looks like it touches no UI path. In Browser evidence, name the item and give its result and evidence path. Tick it only with that evidence. If you cannot run it (port busy, harness missing, needs a real device), do not tick it: list it under **Not verified** with the reason.
4. **Rules.** Check the diff against RULES.md: envelopes, folder placement, no unapproved packages, protected areas, branch rules, no secrets in git. Check the task's **ripple list** against a grep of your own: is there a reader nobody listed?
5. **Mutation checks, your own.** Normal review: **at least 1**, on the riskiest fix. Independent review or a protected area: **at least 3**, different from the Coder's. Each: undo one line of a fix, run **only the test file that should catch it**, confirm a test fails, restore the file, verify with `diff` that it is identical. Record each (what you undid, what failed). If undoing a fix fails nothing, that is a finding: the fix is not guarded.
6. **Hunt for holes the Coder missed.** Think like the audit (`sdd-audit` attack list): other entry paths into the same data, parallel requests, a second endpoint, messages that leak internals, a role that should not be able to do it. Then one pass over the **changed lines only** with this lens (skip what the linter and the gate already cover):
   - **Security:** injection (SQL, command, path traversal), XSS, CSRF, SSRF, missing auth or role check, secrets in code, unsafe deserialization.
   - **Performance:** N+1 queries, unbounded queries or loops (no limit or pagination), a missing index for a new filter, O(n²) work on a hot path, leaked connections, handles or listeners.
   - **Correctness:** empty, null, zero, too long, duplicate; off-by-one; errors swallowed or passed on wrong; races between two requests; type mismatches at the API boundary.
   - **Maintainability:** unclear names, copy-paste of an existing helper, a non-obvious rule with no comment, code the task did not ask for (an unused option, a wrapper, a new package where the project already has one; `sdd-code` "Smallest complete change").
7. **Test data cleanup.** If the project defines one (RULES.md), confirm it ran and check its log line. Confirm the before/after counts and the deleted ids are in the task file.
8. **Flakes.** A failure you cannot reproduce on rerun is reported as a *suspected flake* with both results; do not wave it through, and do not block on it without a rerun.

You may add a small test that proves a finding. Do not fix production code yourself, and do not commit or push; findings go back to Alice through Cutter, so the record stays clear about who changed what. Temporary mutations and probes are restored or deleted before you report.

## 3. Verdict
Fill **Review** in the task file:

```
Verdict: APPROVED | CHANGES REQUESTED
Acceptance: <each item: pass/fail + evidence (command output, screenshot path, test name)>
Findings (most severe first): <file:line, severity, area (security / performance / correctness / tests / maintainability), what is wrong, a concrete failure scenario, how to reproduce>
Tests: <commands and counts>
Browser evidence:
- Run: headless | visible; script <scratchpad path>; port <n>; database check <result>
- Roles: <list>  | Routes: <list>
- Viewports: 360 / 390 / 1280 / 200% zoom: <pass/fail each>
- axe: <n NEW> (<rule ids>), <n baseline>
- Keyboard and focus: <pass/fail; Tab-out-of-Modal result per overlay>
- Console errors: <count; lines>
- Sideways scroll: <pass/fail per viewport>
- Task-specific steps: <what was saved and where it was checked>
- Test data: before <counts> / after <counts>; ids deleted
- Evidence: <evidence folder, default .agents/evidence/TASK-N/> (<file count>; screenshots + run.log); written record in .agents/tasks/evidence/TASK-N.md when long
- Waived: no | yes (user, in the brief: "<quote>")
Mutation checks: <what you undid, which test failed, restored + diff identical>
Not verified: <what you could not check and why>
Looks good: <one line on what is solid, so the user knows what not to worry about>
```

**Gate:** A task that touches the project's UI paths cannot be APPROVED without the Browser evidence block, unless the brief quotes the user waiving it. A missing block is CHANGES REQUESTED ("browser evidence missing").

Severity: **High** (breaks the behavior, data or security), **Medium** (a real gap with a rare trigger), **Low** (polish, hardening, wording). Low findings do not block APPROVED, but they are listed and either fixed or left to the user.

- **APPROVED:** move the task file to `.agents/tasks/archive/<feature>/`, update its line in `MEMORY.md` to "APPROVED". When the whole feature is approved, replace its task lines with one labeled line under **Finished** (`[M-n|area|TASK-a..b]`, next ID from `Last IDs`). At 700 words or more, trim or move nothing; report `MEMORY.md at <n>/800 words`. You do not edit the system docs (`.agents/system/`). Before APPROVED, check the task's **Doc deltas** against what was built (a block that says something the code does not do is a Medium finding, fixed by the Coder) and that `node .claude/hooks/sof.mjs validate TASK-N` passes; after approval Cutter runs `sof archive`, which writes these blocks into the docs as they stand. An older task with no Doc deltas section: add `Docs: <which docs or sections, by ID>` to your report so Cutter can send Isabel.
- **CHANGES REQUESTED:** leave it in `requires-review/` and report the findings to Cutter. Alice fixes (failing test first; review fixes always go to Alice, even when `Built by: ODST`) and you re-verify only what changed, plus a regression run.

## 4. Close
- Anything the user decides to **leave as it is** goes into `.agents/supply/DECISIONS.md` (no cap; next `D-n`, one Index line, `Related:` IDs) with how to apply it; Cutter asks the user, you do not decide.
- If a Low finding is fixed after the review, say so in the task file ("Review result") so the record shows verdict, fix and re-run.

Report to Cutter in **at most about 15 lines**: verdict, findings (ID, severity, one line each), what was not verified, where the task file now lives. The full evidence stays in the task file. End with the verdict. Commit, push and porting wait for the user's word.
