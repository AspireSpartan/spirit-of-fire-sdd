# Spirit of Fire: quickstart

One page to get going. The full guide is `README.md`; you don't need it to start.

## 1. Install (2 minutes)

You need **Claude Code** and **Node.js** (`node -v`). From this folder:

| Windows (PowerShell) | macOS or Linux (terminal) |
|---|---|
| `.\install.ps1` | `./install.sh` |

Answer the questions. When unsure, press Enter or pick **1** (global install, depot in the project). The installer shows a preview and never overwrites your files.

It also asks **"Load superpowers maintenance in every project?"**. Say yes if you use the [superpowers](https://github.com/obra/superpowers) plugin (install the plugin yourself) and want `superpowers on` for bug fixes. It is off in every new session until you say it.

## 2. Set up your project (one mission)

Open Claude Code in your project. Captain Cutter (the main conversation) offers the **first mission**: say **yes**. Jerome reads your code and fills in the project rules for you to check. Answer his questions, then put your branches in `.claude/spirit-of-fire.json` (`allowedBranches`) and restart Claude Code.

## 3. Work with four verbs

| Say | What happens | Writes files? |
|---|---|---|
| `/sof explore add CSV export to reports` | Cutter thinks it through with you: questions, options, risks. Each reply ends with **Settled / Open / Next**. | No. No agents either. |
| `/sof propose` | The plan. Small fixes: one quick-task file. New features: Jerome writes one plan file (and a short spec for big or unclear ones), and asks you anything undecided. Want design options? Ask for mockups and he makes them in HTML and CSS. | Yes: the plan |
| `/sof apply` | The crew builds it, tests it, and a reviewer checks it in a real browser. Cutter stops after each step for your go (change that with `"handoff": "auto"`). | Yes: the code |
| `/sof archive` | Files the approved work and updates the app's living docs (a script, no agent). | Yes: the docs |

Plain words work too: "let's explore...", "plan it", "build it", "archive it".

## 4. Five habits that keep usage low

1. **Explore first** for anything you are not sure about. It is the cheapest step.
2. **Start a fresh session** after "Done planning." and after "Approved". Say "write the notebook" first.
3. **Run the main session on Sonnet**; the crew pick their own models.
4. **Say "light mode"** for a batch of small fixes or UAT feedback: one build run, one short review.
5. **Type `/usage-report`** after a mission to see where the tokens went.

## Nothing is shipped without you

Commit, push and merge always wait for your explicit OK, and a branch guard blocks pushes to branches you did not list.

Stuck? Type `/sitrep` for a status report, or ask Cutter "what can you do?".
