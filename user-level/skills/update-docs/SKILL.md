---
name: update-docs
description: Update the living system docs of a Spirit of Fire project (.agents/system/: PRD, business logic, TRD, app flow, design brief, schema, indexed by SYSTEM.md) by sending Isabel. Use when the user types /update-docs (optionally "seed", "export" or "settle"), says "update the docs", "sync the system docs", "record that answer", "export the docs to Word", or says yes to a DOCS REMINDER. Run by Cpt. Cutter.
---

# Update the system docs

The system docs are the app's living record. **Isabel** (`isabel` agent) is the only unit that writes them. This command is how Cutter sends her. Keep it cheap: Isabel runs on Haiku with low effort, reads only the task files and sections she needs, and returns about 10 lines.

Global depot (`"depot": "global"` in `.claude/spirit-of-fire.json`): run `node .claude/hooks/depot.mjs` and use the real paths from its Depot map for every `.agents/...` path here, and copy the map into Isabel's brief.

**Since v0.7, start with the script.** Approved full-mode plans (v0.7.4: one Doc deltas block per plan) and older task files carry **Doc deltas**, and `node .claude/hooks/sof.mjs archive` (no agent, no tokens) writes them into the docs. Send Isabel only for what it lists under **For Isabel** (conflicts, and older tasks without Doc deltas) with `Mission: conflict` and those lines pasted, or for settle and seed.

## Pick the mode from the user's words

| The user says | Mode |
|---|---|
| `/update-docs`, "update the docs", yes to a DOCS REMINDER | **sync** |
| `/update-docs seed`, "build the system docs for this project" | **seed** (once per project) |
| `/update-docs settle`, "record that answer", "that's settled" | **settle** |
| `/update-docs export [PRD SCHEMA ...]`, "export the docs to Word / docx" | **export** (no agent) |

## Sync (after tasks are approved)
0. Run `node .claude/hooks/sof.mjs archive`. Exit 0: relay its one line per task and stop. Exit 2: send Isabel with `Mission: conflict` and the **For Isabel** lines (effort low), and skip the steps below. Exit 1: a task file has an error or is not approved; tell the user what it printed.
1. Find what is unsynced: run `node .claude/hooks/session-brief.mjs` and read its "System docs behind" line, or compare the TASK numbers in `.agents/tasks/archive/` (not `quick-fixes/`) with the `Synced tasks:` line in `.agents/system/SYSTEM.md`. Nothing unsynced: say "System docs are up to date." and stop.
2. Add any quick fix the user names, and any task the user explicitly wants recorded.
3. Send `isabel` (effort low; medium for more than 8 tasks or a whole feature with a schema change) with:
   ```
   Mission: sync
   Tasks: TASK-a, TASK-b (archive paths)
   Settled in this session: <questions the user answered while these tasks were planned or built, with the user's words and dates, or none>
   Depot: <"in project" | the Depot map lines>
   Return: synced tasks, sections changed by ID, UNSURE items and conflicts
   ```
4. Relay in one or two lines: what changed (by doc and ID), and any question she returned (ask it with the question tool, 2 to 4 options, recommended first). On the answer, send her a **settle** mission.

## Settle (the user answered a design question)
Send `isabel` (effort low) with `Mission: settle`, the question as asked, the user's answer **quoted**, the date, and where it came up. Use it when the user answers a product, rules, flow, look or data question outside a planned feature, and whenever the user says "that's settled" or "remember this for the docs". Do not settle something the user only floated ("maybe", "let's try"): ask first.

## Seed (an existing project, once, on the user's order)
Send `isabel` with `Mission: seed`, effort medium, and `model: sonnet` (the seed reads more and judges more than a sync). Brief: the depot map, the stack line from `RULES.md`, and where the migrations or models live if known. Relay her count of sections and settled answers, and every `UNSURE:` line as a question for the user. Suggest a fresh session afterwards.

## Export to Word (.docx)
No agent. Run:
```
node .claude/hooks/system-docx.mjs            # all six docs
node .claude/hooks/system-docx.mjs PRD SCHEMA # only these
```
It writes `<system folder>/export/<DOC>.docx` (ignored by git in a project depot) and needs no packages. Tell the user the paths. The Markdown stays the source of truth: edits made in Word are not read back, so changes go through the user's words, then **settle** or **sync**.

## Rules
- Only Isabel and `sof archive` write `.agents/system/`. Cutter, the Marines and the other units never edit it; full-mode tasks carry Doc deltas, and other proposed text goes in a report for Isabel.
- In **gated** hand-off mode, send Isabel only on the user's yes (a DOCS REMINDER is an offer, not an order). In **auto** mode, after Douglas approves a task, send her as the last step of the chain, then report.
- A task that changed nothing doc-worthy (a refactor, a test, a style tweak) needs no mission of its own; it goes along with the next sync.
