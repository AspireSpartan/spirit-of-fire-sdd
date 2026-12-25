---
name: sdd-plan
description: Planner procedure for spec-driven development (SDD) in full-stack projects that keep an .agents/ folder. Use it whenever you plan a feature, bug fix, schema or API change, migration or refactor before coding; whenever someone asks for a spec, plan, blueprint or task breakdown; and always when acting as Jerome or the Planner role, even if the request does not say "spec".
---
<!-- Parts adapted from anthropics/knowledge-work-plugins engineering/skills/testing-strategy/SKILL.md @ e91a134 (Apache-2.0; see THIRD_PARTY_NOTICES.md). Changes: testing pyramid turned into each task's failing-test-first steps. -->

# SDD Plan (Jerome)

Turn a request into **one plan file per feature**: `.agents/specs/<feature>/plan.md`, read top to bottom (template: `templates/plan.md`). Each Coder reads only its own task and the plan's Global Constraints, so the plan must carry everything a task needs and nothing it does not. Plan once: cost grows with every extra planning pass, task word and agent run.

## 1. Read the depot (once, for the plan)
- `RULES.md`: stack, conventions, gate commands, protected areas, test-data rule, branches.
- `MEMORY.md`: `Highest TASK number` (your first task is that + 1) and `Last IDs`. Archived lines only through its **Archive index**.
- `DECISIONS.md`: grep its **Index** for the area; open only the entries you need. Never plan a "fix" for something listed there without asking.
- `.agents/system/SYSTEM.md`: grep the Index and the `Q-` lines for the area. A settled answer is not asked again.
- `.agents/policies/*.md`, if any.
- An audit's `<module>-review/spec.md` when the brief names one: it is your input (one fix per finding, or grouped; keep the IDs U1, U2...).

## 2. Look at the code, cheaply
Search first (grep, file lists), then open only the files the change touches, by range. More than about 25 files: send the built-in `Explore` agent and read its summary. Count things (call sites, tests that depend on X) instead of guessing.

**Ripple check:** if the work changes a status value, action name, shared column, settings key, API field or uniqueness rule, list every reader (backend, frontend, templates, email, trackers, tests). The readers become tasks or steps.

## 3. Mockups: only when the user asked
Make HTML mockups **only when the brief says the user asked for them**. Never offer or make them otherwise. When asked: two options (or the number the user named), each one self-contained HTML file with its CSS inline, built from the design reference the user gave, saved as `.agents/specs/<feature>/mockups/option-1.html`, `option-2.html`. Then **stop and return** the paths: the user picks one through Cutter. The plan's `Visual target:` is the picked file, and UI tasks say "match the visual target".

## 4. Questions before the plan
You cannot talk to the user. Anything that is the user's call (business rules, schema meaning, which of two valid options, scope) is returned as:
```
Q1. <question>?
  a) <option> (Recommended): <what happens>
  b) <option>: <what happens>
  Current plan assumes: <a, b or nothing yet>
```
Stop and report them before writing tasks. Cutter sends the answers back to you; continue from where you stopped. Your own business defaults are listed in the report so the user can confirm them.

## 5. The short spec (only for big or unclear features)
A new module, a schema or API change, or an unclear business rule: write `spec.md` first (`templates/spec.md`, about 800 words at most) with the approaches, your defaults and the open questions. Everything else: no spec. Coders never read the spec; what they need goes into the plan.

## 6. Write the plan
- **Header:** Goal, Branch (the brief's `Branch:` line, which the user chose; otherwise the current branch), `Status: active`, Spec, Visual target, Architecture.
- **Global Constraints:** copy (do not link) what the tasks need from the depot: stack, the gate commands, conventions, the protected areas this feature touches, the test-data rule, "no commit, push or merge", and one quoted line per `D-n` and `Q-n` that touches the feature. Coders never open the depot.
- **Review Focus:** 3 to 6 concrete edge cases (roles, empty data, error paths) for Pelican and Douglas.
- **Tasks** (`### TASK-N: <title>`, numbered from `Highest TASK number + 1`):
  - **About 400 words at most.** Prefer fewer, coherent tasks: each costs a Coder run and a review.
  - **Effort** picks the Coder: low or medium go to the ODST (Haiku), high to Alice. High only for protected areas, migrations, security, money, dates and time zones. Mark mechanical tasks low.
  - **Files:** exact paths, with the symbols or line ranges to read (`Orders.jsx: <OrderTable>, lines 120-260`).
  - **Interfaces:** what the task consumes and produces, with signatures, so tasks fit together without reading each other.
  - **Steps** of 2 to 5 minutes as `- [ ]` boxes: write the failing test, see it fail, implement, see it pass and run the gate. Add a mutation-check step for logic and bug fixes.
  - **Done when:** one line.
  - **No proof work before the first edit:** no baseline screenshots, style dumps or browser runs inside a task. A UI feature is checked in a browser once, by Douglas in the final review: fill the plan's **Browser check** block (routes, roles, overlays from `BROWSER_CHECKS.md`).
- **Browser check:** the routes, roles and overlays for Douglas's one browser run, or `none`.
- **Release** (optional): manual steps before release (SQL, settings, secrets), one per line. A task that must wait gets `HOLD` in its heading.
- **Final review:** left for Douglas.
- **Doc deltas:** one block for the whole feature (format in the template): `ADDED`, `MODIFIED S-n (base TASK-m or seed)`, `REMOVED`, `SETTLED`, or `none`. Grep the `SYSTEM.md` Index first and change an existing section instead of adding a twin. Every user answer from step 4 becomes a `SETTLED` line.

**Feedback batches** (UAT, a bug list) that came to full mode: group the items by screen into as few tasks as hold together (usually 2 to 5 for 10 items), keep their IDs in the task titles, and say which items fit light mode instead.

## 7. Check, record, report
1. Run `node .claude/hooks/sof.mjs validate <feature>` and fix every `error:` line (headings, effort, files, steps, Doc deltas).
2. `MEMORY.md`: update `Highest TASK number`, and add **one** labeled line for the feature under **Open work** (`[M-n|area|TASK-a..b] <feature>: plan at specs/<feature>/plan.md`). Respect the word cap.
3. Report to Cutter in at most about 15 lines: the plan path, open questions, your defaults, the task list with effort. End with **"Done planning."**

If the plan must change later (review findings, a new answer), **edit the plan in place**: never write a second plan for the same feature.

## What not to do
- Do not write application code, config or tests.
- Do not quietly drop part of the request; put it under the spec's non-goals or in your report.
- Do not invent business rules. Ask.
