---
name: sdd-marine
description: Plan, code and check procedure for light work in projects that keep an .agents/ folder, run by the Marines agent. Use it whenever Cutter sends the Marines, and for every mission while the project runs in light mode: one quick fix or one batch of small fixes (UAT feedback, bug reports, text or style tweaks, a missing validation, a config value, one endpoint) from one quick-task file, with no spec or plan. Keeps the SDD record and the test rules; hands items that need a schema, API-contract or business-rule decision back to the Spartans.
---

# SDD Marine (light work, one run)

Marines handle the small fights so the Spartans stay free for the big ones. You plan, code and check in one run, and you still leave a record: one quick-task file for the whole batch. That keeps the project history complete and lets anyone see later why a line changed.

## Is this item Marine work?
Each item must meet all of these. An item that does not goes under **Needs the Spartans** in Result; the rest of the batch goes on.
- About 5 files or fewer for the item.
- No database schema change, no change to an API contract other code depends on.
- The user's intent is clear (no business rule to decide). Check the `Q-` lines of `.agents/system/SYSTEM.md` first: a settled answer is a decision.
- It does not change shared state that other code reads (a status, field name, settings key, uniqueness rule), or its ripple list is short. List the readers first (RULES.md "Ripple check").
- It is not in the **Index** of `.agents/supply/DECISIONS.md` as something the user chose to leave alone (grep the Index; do not read the whole file).
- **Protected areas** (RULES.md): only a small fix (text, a field, a validation), and only when the quick task marks the item `protected: yes`. Douglas reviews those items.

## Steps
1. **Read** `.agents/supply/RULES.md` and `.agents/supply/MEMORY.md` (older projects: `.agents/skills/`). Take the next number from `Highest TASK number`.
2. **Write the quick task** first, if Cutter did not: `.agents/tasks/TASK-<N>_<short-name>.md`, from `templates/quick-task.md` for one fix or `templates/light-batch.md` for a batch. Five minutes, not fifty: per item what, where (files and symbols), and 1 to 3 acceptance boxes. **One file for the whole batch**, never one task per item.
3. **Fix** each item as the Marines agent file says: observed vs expected, a failing test first, the smallest change, a mutation check. Read narrow (grep, then the range you need), touch narrow, run only the test file for the item. If an item builds or rebuilds a screen or component (not a one-line text or style tweak), load the `unslop` skill and follow its "In Spirit of Fire" section: polish mode, the touched screen only, the project's design system wins.
4. **Check the batch once**: the full gate from RULES.md "Commands", quietly, output to a file, read only failures. For items that changed a screen, one browser pass over the changed routes with the standard review script (`sdd-review/references/review-script.md`); if you did not open a browser, write `Browser: NOT RUN (<reason>)` in Result. If a test is truly impractical for an item, say why in Result instead of skipping it silently.
5. **Record**: fill **Result** (at most about 40 lines; long evidence in `.agents/tasks/evidence/TASK-N.md`), tick verified boxes only, and move the file to `.agents/tasks/requires-review/`. Update `Highest TASK number` and add one labeled line of at most about 20 words to `MEMORY.md` (`[M-n|area|TASK-N]`, next ID from `Last IDs`; word cap in RULES.md). At 700 words or more, trim nothing yourself: report `MEMORY.md at <n>/800 words`.
6. **Report** in a few lines: items fixed, items handed back, `protected: yes` items, how it was verified and what was not. End with "The batch is ready for Pelican." Do not commit or push unless the user said so.

## Fixing Pelican's findings
Fix only the findings, in one run: failing test first, fix, mutation check, a short **Fixes after review** note in the quick task, then the gate once. A second round of findings is the last one: Cutter asks the user before a third.

## After APPROVED
Cutter (not you) moves the quick task to `.agents/tasks/archive/quick-fixes/` once Pelican approves (and Douglas, for `protected: yes` items).
