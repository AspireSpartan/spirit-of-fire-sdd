# Plan: <feature name>

**Goal:** <one sentence: what the user gets>
**Branch:** <branch>
**Status:** active
**Spec:** none | `spec.md` (only for big or unclear features; Coders never read it)
**Visual target:** none | `<path to the mockup the user picked>` (only when the user asked for a mockup)
**Architecture:** <two or three sentences: where the change lives and how the pieces fit>

## Global Constraints
Copied (not linked) from the depot, so the Coders never open it. Only what this feature touches.
- Stack and versions: <...>
- Gate (run before reporting a task done): `<test command>`, `<lint command>`, `<build command>`
- Conventions: <response format, folders, one job per file, ...>
- Protected areas this feature touches: <list, or "none">
- Test data: <test database or isolated environment; never development, UAT or production data>
- No commit, push or merge: the user ships.
- D-<n>: "<one quoted line of each decision that touches this feature>"
- Q-<n>: "<one quoted line of each settled answer that touches this feature>"

## Review Focus
3 to 6 concrete edge cases the reviewers must check (Pelican per task, Douglas at the end).
- <e.g. a member without the role still gets 403 on the new endpoint>

## Tasks
Each task: about 400 words at most, small steps of 2 to 5 minutes, exact paths. **Effort** picks the Coder: low or medium, the ODST; high, Alice. A Coder reads only its own task and the Global Constraints. A task that must wait (a decision, another branch) gets `HOLD` in its heading (`### TASK-N: <title> HOLD`); nobody builds it, and `/sof-auto` skips it.

### TASK-<N>: <short title>
**Effort:** low | medium | high
**Files:** `<exact path>` (new), `<exact path>: <symbol or lines>` (changed)
**Interfaces:** Consumes `<signature>`; Produces `<signature>` (or "none")
**Done when:** <one line: the test or behavior that proves it>

- [ ] Write the failing test: `<test file>`: <case>
- [ ] Run it and see it fail: `<command>`
- [ ] Implement: <the change, in one or two lines>
- [ ] Run it and see it pass: `<command>`; run the gate on the touched files
- [ ] Mutation check: undo the change, the test fails, restore it

**Result:** <Coder: one or two lines: what changed, test counts, anything not verified>
**Review:** <Pelican: APPROVED or CHANGES REQUESTED, with findings>

### TASK-<N+1>: <short title>
...

## Browser check
UI features only: the routes and roles Douglas runs once in the final review, per `BROWSER_CHECKS.md` (and against the visual target, if any). "none" for a feature without UI.
- Routes: <...>  | Roles: <...>  | Overlays: <...>

## Release
Optional: manual steps the user must do before or at release (SQL to run, settings, secrets, a feature flag), one per line. `/sof-auto` lists them in its final report. Write "none" or leave the section out.

## Final review
(Douglas, once, after every task is ticked and APPROVED by Pelican: the whole diff, the gate, the browser check above, his own mutation checks, the Review Focus. Verdict: APPROVED or CHANGES REQUESTED, with findings. Long evidence in `.agents/tasks/evidence/<feature>.md`.)

## Doc deltas
(One block for the whole feature: what it changes in the system docs, so `sof archive` applies it after the final review with no agent. Write `none` if nothing is doc-worthy. `<doc>` is prd, logic, trd, flow, design or schema. A body is the section's whole current truth, about 300 words at most; prd, logic and flow sections need at least one scenario. MODIFIED names the section's last `Changed:` task as its base, or `seed`. Coders update a block if the build differs from the plan.)

### ADDED <doc>|<area>: <section title>
<the rule, flow or data as it will be>

#### Scenario: <name>
- WHEN <condition>
- THEN <outcome>

### MODIFIED S-<n> (base TASK-<m>): <section title>
<the whole new body of that section>

### REMOVED S-<n>: <why it no longer applies>

### SETTLED <doc>|<area>: <question the user answered> -> <their answer>
