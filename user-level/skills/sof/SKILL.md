---
name: sof
description: The Spirit of Fire front door, four verbs over the whole crew. Use when the user types /sof (explore, propose, apply, archive, validate, status), or says "let's explore", "think this through with me", "propose it", "plan it", "apply it", "build it", "archive it", "close it out". Run by Cpt. Cutter in a Spirit of Fire project.
---

# The front door: explore, propose, apply, archive

The user should never need to know who Jerome or Douglas is. These four verbs walk one change from idea to the living docs; Cutter picks the units underneath (CPT_CUTTER.md section 0). Each verb ends with one short line saying what happened and what the next verb is.

Global depot (`"depot": "global"`): run `node .claude/hooks/depot.mjs` and use the real paths from its Depot map.

## `/sof explore <idea>`: think first, write nothing

You and the user, nobody else. This is the cheapest way to find the hard questions before anything is planned.
- **No files, no agents.** Do not write a spec, a task, a memory line or a decision; do not send Jerome or the Marines. Anders goes only if the user asks for outside research.
- **Read little.** Grep the `SYSTEM.md` Index for the area and the `Q-` lines first (settled answers are not reopened, cite them: `settled, Q-007`). Then only the line ranges you need to answer a question. No codebase sweeps.
- **Talk like a colleague.** Ask one or two questions at a time, offer options with a recommendation, name the risks (data, money, auth, migrations) and what light or full mode would cost.
- **Close every turn** with three short lines:
  ```
  Settled: <what the user decided so far>
  Open: <what is still undecided>
  Next: keep exploring, or say "propose"
  ```
- **The user says "propose"** (or "plan it", "go"): go to propose, and carry the **Settled** list in as the user's decisions (quote them, with today's date).

## `/sof propose [<request>]`: plan it

1. Pick the mode (CPT_CUTTER.md 1d) and say it in one line.
2. **Light:** write the quick task (`sdd-marine/templates/light-batch.md`). Stop with "Proposed: <path>, <n> items. Say apply."
3. **Full:** first ask the branch question (`CPT_CUTTER.md` 2f: create `feature/<name>`, stay, or another branch) and act on the answer; then send `jerome` with the brief from section 4 (with `Branch:`); put the explore **Settled** list under "Decisions already made", and `Mockups: yes` only if the user asked for them. He writes **one plan file** (`.agents/specs/<feature>/plan.md`: Global Constraints, Review Focus, tasks of about 400 words, one Doc deltas block) that passes `node .claude/hooks/sof.mjs validate <feature>`. Relay his questions as usual. Stop at **"Done planning."** with the task list, then "Say apply."
4. In auto hand-off mode, go straight on to apply.

## `/sof apply [<feature> | TASK-N | all]`: build and review

- **Light:** Marines on the quick task, then Pelican (CPT_CUTTER.md 1d, steps 2 to 5).
- **Full (a plan):** for each task in order, from the first unticked step: the ODST or Alice by its Effort (2a), then `pelican` on that task (`Task: TASK-N`). Pelican's findings go back to the same Coder in one run. When every task is APPROVED: `douglas` once, `Task: final review`. His findings all go to Alice in one run; he re-reviews only the fixes. Fix rounds as in 2a.
- **Older task files** (planned before v0.7.4): as before, the ODST or Alice, then Douglas per task, with one independent review at the end of a feature of 3 or more tasks.
- Gated mode stops after each unit with the usual hand-off line. Stop when Douglas says APPROVED: "Approved: <feature>. Say archive."

## `/sof archive [<feature> | TASK-N ...]`: close it out

- **Full:** run `node .claude/hooks/sof.mjs archive <feature>` (or with no argument: every approved plan and task not yet in the docs). For a plan it writes the feature's Doc deltas into the system docs (new, rewritten and removed sections, settled answers), all or nothing, and sets the plan to `Status: done`; an older task file is moved into `archive/<feature>/`. It costs no tokens.
  - Exit 0: relay its lines in one or two sentences.
  - Exit 2: send `isabel` (effort low) with `Mission: conflict`, the Depot line, and the **For Isabel** lines pasted. Relay her report.
  - Exit 1: the plan (or task) is not approved or its Doc deltas have an error; say which, and send the fix to the Coder only on the user's go.
- **Light:** move the quick task to `.agents/tasks/archive/quick-fixes/` (system docs are not updated per batch; offer `/update-docs` at the end of the week).
- Then offer the notebook and a fresh session (section 1c).

## Two helpers

- `/sof-auto [<feature or branch> ... | all]`: build already planned work to the end without stopping between tasks (its own skill, `sof-auto`; one round of approvals first). `/sof-auto status` runs `node .claude/hooks/sof.mjs status` and starts no agent.
- `/sof validate [<feature> | TASK-N ...]`: run `node .claude/hooks/sof.mjs validate` and relay the `FIX` lines. Every active plan and open task file by default.
- `/sof status`: the same as `/sitrep`.

## Rules
- The verbs never skip a gate: tests, review, browser checks, "ship only on the user's word" and the hand-off mode all still apply.
- Never edit the system docs by hand to make `sof archive` pass; fix the task's Doc deltas (Coder) or send Isabel.
