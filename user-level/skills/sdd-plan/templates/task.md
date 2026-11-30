# TASK-N — <short title>

**Spec/Blueprint:** `.agents/specs/<request>/spec.md`, `plan.md`
**Findings closed:** <audit finding IDs, e.g. U1, U4, or "none">
**Depends on:** TASK-<N-1>, or "nothing"
**Suggested effort:** low / medium / high   (low or medium: the ODST builds it; high: Alice)
**Files touched:** <exact paths, new and existing, with the symbols or line ranges to read, e.g. `src/pages/Orders.jsx: <OrderTable>, lines 120-260`>

## Context (from the spec)
The 10 to 20 lines of the spec and plan this task needs, copied or tightly summarized: the decisions (P-numbers, answers), the contracts, the ripple rows and the check recipe steps that apply. The Coder (ODST or Alice) reads this instead of the whole spec, so for a low or medium task it must be enough on its own. Name the spec sections it came from, so a reviewer can check them.

## What
1 to 3 sentences. Concrete implementation details.

## Why
One line tying back to the spec.

## Rules to watch
Anything from RULES.md, DECISIONS.md or policies that matters here.

## Tests to write
From the spec's test plan, 1 to 5 lines: `<level: unit / integration / browser>: <case>`. The Coder writes these; Douglas checks they exist and assert the outcome.
- <level>: <case>

## Ripple check
(Only when shared state changes: a status, action name, shared column, settings key, API field, uniqueness rule.) Every reader of it, and what each needs:
- <reader (file or page)>: <what it needs>

## Acceptance check
- [ ] <specific, testable statement: command + expected result, or browser behavior, checked where the effect lands>
- [ ] <another one>
- [ ] **Tests to write** are all present, at the level named, and pass.
- [ ] **Reproduced first** (bugs): the failing test was written before the fix and its failure recorded in Result.
- [ ] **Mutation check recorded:** undo the fix, a test fails, restore it (`diff` identical).
- [ ] Formatter and linter pass on touched files.
- [ ] **Browser check** (UI tasks): standard review script run per the project's browser-check page on <routes> for <roles>; summary in Result, evidence in the evidence folder; 0 NEW axe, 0 console errors, no sideways scroll, Tab-out-of-Modal pass on <overlays> (or each failure listed as a finding).

## Doc deltas
(Full mode. What this task changes in the system docs, so `sof archive` applies it after approval with no agent. Write `none` when nothing is doc-worthy (a refactor, a test, a style tweak). One `###` block per change; `<doc>` is prd, logic, trd, flow, design or schema. A body is the section's whole current truth after this task, about 300 words at most. prd, logic and flow sections need at least one scenario. MODIFIED names the section's last `Changed:` task as its base (`seed` if none), so a section changed by someone else since the plan is caught. The Coder updates these blocks if the build differs from the plan.)

### ADDED <doc>|<area>: <section title>
<short lines or a small table: the rule, flow or data as it will be>

#### Scenario: <name>
- WHEN <condition>
- THEN <outcome>

### MODIFIED S-<n> (base TASK-<m>): <section title>
<the whole new body of that section; it replaces the old one>

### REMOVED S-<n>: <why it no longer applies>

### SETTLED <doc>|<area>: <question the user answered> -> <their answer, in their words>

## Notes for Coder
Gotchas. Existing code to copy the style of. What not to touch.
UI build or rebuild: `Skills: unslop` and `Direction: <the five lines, or keep the existing brand>`.
UI task: name the routes, roles and overlays the browser check must cover. If the Coder cannot run the browser check, Result says exactly `Browser: NOT RUN (<reason>)` and the box stays open.

## Result
(Coder fills in, at most about 40 lines: commands and counts, the failing-first run, one line per mutation check, what was verified, what was not and why. Long evidence goes in `.agents/tasks/evidence/TASK-N.md`.)

## Review
(Reviewer fills in: verdict, evidence, findings, the reviewer's own mutation checks.)
