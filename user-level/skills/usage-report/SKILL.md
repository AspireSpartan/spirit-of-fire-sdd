---
name: usage-report
description: Measure where the tokens went in a Spirit of Fire project and write a report (HTML, Excel, CSV, optional PDF) with findings on what to change in the SDD to use less. Use when the user types /usage-report (optionally "last", "all", "since <date>", "session <id>", "label <name>", "compare <folder>", "pdf", "quick"), asks "how much did that cost", "where did the usage go", "make a usage report", "compare this run with the plain one", or wants evidence of the SDD's usage. Run by Cpt. Cutter, who sends the Bridge Crew.
---

# Usage report

The report is built by a script (`.claude/hooks/usage-report.mjs`), which costs no tokens: it reads Claude Code's session logs (`~/.claude/projects/<project>/`, subagent logs included) and the depot's task files. The **Bridge Crew** (`bridge-crew` agent, Haiku, effort low) run it, read only its compact `summary.json`, and write the findings. Never read the session logs yourself; they are large.

Output folder: `.agents/usage/<date>-<label>/` (global depot: `~/.claude/spirit-of-fire/<project>/usage/`), with `report.html`, `usage.xlsx`, `missions.csv`, `items.csv`, `tasks.csv`, `summary.json`, `findings.md`, and `report.pdf` when asked.

## Pick the options from the user's words

| The user says | Options |
|---|---|
| `/usage-report`, "how much did that cost", "profile this session" | `--last` |
| `/usage-report all`, "the whole project" | (none) |
| `/usage-report since 2026-11-01` / "this month" | `--since 2026-11-01` (and `--until` if given) |
| `/usage-report session 3f2a9c1d` | `--session 3f2a9c1d` (several: comma-separated) |
| "call it sdd-run1", "label <name>" | add `--label sdd-run1` |
| "compare with <report folder>" / "with the plain run" | add `--baseline <that report's folder>` |
| "as PDF", "pdf" | add `--pdf` (needs the browser-check harness; otherwise the report's "Save as PDF" button works) |
| "quick", "just the numbers" | run the script yourself with the options, no Bridge Crew, and relay its printed summary |

Always pass a `--label` for benchmark runs (the user's name for it, or `<feature>-<sdd or plain>-<n>`), so reports can be found and compared later.

## Send the Bridge Crew
```
Mission: usage report
Options: <the options above>
PDF: yes | no
Depot: <"in project" | the Depot map lines from node .claude/hooks/depot.mjs>
Return: report folder, the three biggest sinks, the top change to try
```
Relay in at most 5 lines: the folder and `report.html` path, the total and the process share, the top two sinks, the top change to try. Then ask once: "Want me to try that change on the next run? (I'd note it in DECISIONS.md as an experiment.)" Change SDD files only on the user's yes, one change per run, and give the run a new label.

## A/B and version comparisons (the user's benchmark)
1. **Plain baseline:** the user runs the task in plain Claude Code in another folder (a git worktree with no Spirit of Fire files). Then, from this project: `node .claude/hooks/usage-report.mjs --project <that folder> --since <date> --label <task>-plain` (quick mode is fine; the Bridge Crew are not needed for a baseline).
2. **SDD run:** the same task here, in a fresh session. Then `/usage-report label <task>-sdd compare <the baseline's report folder>`.
3. **Another SDD version:** the same task in a worktree with that version installed, then compare the two SDD reports the same way.
4. Ask the user to fill in the two empty columns in the Excel **Tasks** sheet ("Your hidden tests passed", "Bugs found later"). Cost only counts as saved if those do not get worse.

## Rules
- The report is read-only evidence: never edit `report.html`, `usage.xlsx` or the CSVs by hand. To change the findings, edit `findings.md` and run `node .claude/hooks/usage-report.mjs --render <folder>`.
- Reports can show file paths and shortened commands (secrets masked). `.agents/usage/` is in `.gitignore` by default; tell the user before they commit or share a report.
- Running a report in the middle of a session includes the session so far. For a clean mission profile, run it right after the mission, or in the next session with `--session <id>`.
