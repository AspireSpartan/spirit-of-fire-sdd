# Benchmark: Spirit of Fire against OpenSpec on the same feature

The goal: run **one small feature** through OpenSpec and through Spirit of Fire, on the same app and the same model, and compare usage with the usage report. Cost only counts as saved if quality does not get worse, so the comparison also records hidden tests and bugs found later.

This needs your own computer and Claude account: it runs real Claude Code sessions. Plan for about an hour.

## 1. Pick the feature

Small but real: one screen or endpoint, one rule, one or two tests. For example "add a CSV export of the orders list, admin only". Write the request as **one paragraph** and save it as `request.md` outside both folders. Both runs get exactly that text.

Also write 3 to 5 **hidden checks** you will run afterwards and do not show either tool (for example "a staff user gets 403", "an empty list exports a header row").

## 2. Two worktrees of the same commit

```bash
cd my-app
git worktree add ../bench-openspec -b bench/openspec
git worktree add ../bench-sof      -b bench/sof
```

Make sure neither has the other's files: no `openspec/` folder in `bench-sof`, no `.claude/CPT_CUTTER.md` or `.agents/` in `bench-openspec`.

## 3. The OpenSpec run

1. Install OpenSpec and set it up in `../bench-openspec` with Claude Code as the tool. Follow its current README (at the time of writing: `npm install -g @fission-ai/openspec@latest`, then `openspec init`). Note the version you used.
2. Open Claude Code in `../bench-openspec`, **fresh session, same model** you will use for Spirit of Fire (Sonnet recommended).
3. Use OpenSpec's own slash commands for propose, apply and archive (their names change between versions; `openspec init` lists them). Paste `request.md` as the proposal. Answer its questions the same way you will answer Spirit of Fire's.
4. Note the start date and time.

## 4. The Spirit of Fire run

1. Install Spirit of Fire v0.7 in `../bench-sof` (`./install.sh --scope project --project ../bench-sof`, or `install.ps1 -Scope Project`). Project-only keeps it out of your other projects.
2. Do the setup mission once (Jerome fills `RULES.md`). That is a one-time cost, so do it **in its own session** and leave it out of the comparison.
3. **Fresh session**, same model. `/sof propose` with the text of `request.md` (or `/sof explore` first if you would do that in real work; note which). Then `/sof apply`, then `/sof archive`. Gated mode is fine: answer the same way as in the OpenSpec run.

## 5. Reports

From `../bench-sof`, after both runs (dates are the start dates you noted):

```bash
# OpenSpec run: the script reads that folder's Claude Code logs; no agent needed
node .claude/hooks/usage-report.mjs --project ../bench-openspec --since <date> --label csv-export-openspec

# Spirit of Fire run, compared against it
/usage-report since <date> label csv-export-sof compare <the OpenSpec report's folder>
```

The second report shows both runs side by side: total tokens, the weighted number, per model and per unit, and how much went to process (agent starts, depot reads, skill loads) against work (reading code, editing, tests).

## 6. Quality, then the verdict

1. Run your hidden checks on both branches. Fill in the two empty columns in the Excel **Tasks** sheet ("Your hidden tests passed", "Bugs found later").
2. Note what each run left behind: OpenSpec's `openspec/specs/` against Spirit of Fire's `.agents/system/` (did the docs end up right?), and how many questions each asked you.
3. One run is a sample, not a result. If the gap is under about 20%, run a second feature before drawing a conclusion.

Share the two `report.html` files and your notes. The Bridge Crew's `findings.md` lists which Spirit of Fire file to change if OpenSpec was cheaper somewhere.

## Fair-play rules

- Same commit, same model, same request text, same answers to questions.
- Fresh session for each run; no `/compact` mid-run unless both do it.
- Leave one-time setup (OpenSpec `init`, Spirit of Fire's setup mission) out of the comparison, and say so.
- Do not stop either run early to save cost; finish through archive.
