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
3. **Full:** send `jerome` with the brief from section 4; put the explore **Settled** list under "Decisions already made". His task files carry **Doc deltas** (what each task changes in the system docs) and pass `node .claude/hooks/sof.mjs validate`. Relay his questions as usual. Stop at **"Done planning."** with the task list, then "Say apply."
4. In auto hand-off mode, go straight on to apply.

## `/sof apply [TASK-N | all]`: build and review

- **Light:** Marines on the quick task, then Pelican (CPT_CUTTER.md 1d, steps 2 to 5).
- **Full:** for each open task in order: the ODST or Alice by its effort (2a), then Douglas. After the last task of a feature of 3 or more tasks, one independent review over the whole diff. Fix rounds as in 2a.
- Gated mode stops after each unit with the usual hand-off line. Stop when the work is APPROVED: "Approved: <tasks>. Say archive."

## `/sof archive [TASK-N ...]`: close it out

- **Full:** run `node .claude/hooks/sof.mjs archive` (all approved tasks not yet in the docs) or with the task numbers. The script moves approved tasks into `archive/<feature>/` and writes each task's Doc deltas into the system docs (new sections, rewritten sections, removed sections, settled answers), all or nothing per task. It costs no tokens.
  - Exit 0: relay its lines in one or two sentences.
  - Exit 2: send `isabel` (effort low) with `Mission: conflict`, the Depot line, and the **For Isabel** lines pasted. Relay her report.
  - Exit 1: a task is not approved or its Doc deltas have an error; say which, and send the fix to the Coder only on the user's go.
- **Light:** move the quick task to `.agents/tasks/archive/quick-fixes/` (system docs are not updated per batch; offer `/update-docs` at the end of the week).
- Then offer the notebook and a fresh session (section 1c).

## Two helpers

- `/sof validate [TASK-N ...]`: run `node .claude/hooks/sof.mjs validate` and relay the `FIX` lines. Every open task by default.
- `/sof status`: the same as `/sitrep`.

## Rules
- The verbs never skip a gate: tests, review, browser checks, "ship only on the user's word" and the hand-off mode all still apply.
- Never edit the system docs by hand to make `sof archive` pass; fix the task's Doc deltas (Coder) or send Isabel.
