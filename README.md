# Spirit of Fire SDD

**Edition: general.** The policies folder starts empty and Jerome asks about your rules at setup. A company edition with a Git connectivity policy is a separate package.

> **Use it:** click **Use this template** to start your own copy. **Contribute:** fork this repo and open a pull request (see `CONTRIBUTING.md`). Older versions are on the Releases page.

A reusable **spec-driven development (SDD)** setup for Claude Code, for any full-stack project. It is built around the crew of the *Spirit of Fire* from Halo Wars:

| In the game | In this setup | What it does | Model |
|---|---|---|---|
| **Captain Cutter** | The main Claude conversation | Talks with you, picks who takes each job, sets the effort, asks you questions, reports back | your session model (Sonnet recommended) |
| **Jerome** (Red Team leader) | `jerome` agent | **Planner**: writes one plan file per feature (and a short spec for big or unclear ones; HTML mockups when you ask). Never writes code. | Opus |
| **Alice** | `alice` agent | **Coder** for the hard tasks: builds high-effort tasks, tasks the ODST hand back, and review fixes, and proves each one works | Sonnet |
| **ODST** (Orbital Drop Shock Troopers) | `odst` agent | **Light Coder**: builds the tasks Jerome marked **low** or **medium** effort, with the same proof rules as Alice. Hands anything harder back to Alice. | Haiku |
| **Douglas** | `douglas` agent | **Reviewer and Auditor**: reviews finished work in a browser (Playwright), and **audits** an existing module before fixes are planned. Approves or sends it back. | Sonnet |
| **Professor Anders** | `anders` agent | **Researcher and Skill vetter**: finds facts outside the repo, and finds and vets new skills before anything is installed. Read-only; her shell runs only the SkillSpector scan, on Cutter's order. | Sonnet |
| **Isabel** (the ship's AI, Halo Wars 2) | `isabel` agent | **Keeper of the system docs**: after a task is approved, updates the living PRD, business logic, TRD, app flow, design brief and schema, and records every design question you answered as **settled**. Writes only `.agents/system/`; no shell, no web. | Haiku |
| **Bridge Crew** (the officers who read the ship's gauges) | `bridge-crew` agent | **Usage reports**: runs the usage report over Claude Code's session logs and the task files, and writes findings on which SDD file to change to use less. Runs one script; writes only `findings.md`. | Haiku |
| **Marines** | `marines` agent, with the `sdd-marine` skill | **Light-mode Coder**: fixes a whole batch of small items (UAT feedback, bug reports) from one quick task in one run: failing test first, smallest change, minimal file reads | Sonnet |
| **Pelican** (the UNSC dropship) | `pelican` agent | **Light-mode Reviewer**: one short review of the Marines' diff, the gate once, one browser pass; sends protected-area items to Douglas | Sonnet, effort low |
| **Supply depot** | `.agents/` in each project, or a global folder per project and branch | Rules, memory, notebook, **decisions**, **system docs**, policies, specs, tasks: what every unit reads first | |
| **Armory** | `~/.claude/skills/` | Skills any unit can pick up (debug, architecture, ...) | |

**In one sentence:** you give the order, Cutter decides whether it runs in **light mode** (the Marines fix it, Pelican checks it) or **full mode** (Jerome writes one plan, the ODST or Alice builds each task by its effort, Pelican checks each task, Douglas reviews the whole feature once), and every job leaves a written record in the supply depot.

> **New here?** Read [`QUICKSTART.md`](QUICKSTART.md): install, set up, and the four verbs, on one page.

**New in v0.7.8** (see `CHANGELOG.md`): **`/sof-auto`, the autonomous build.** Type `/sof-auto` and Cutter builds every task of your already planned branches to the end: one round of approvals at the start (local commit, merge target, local test data, browser check), then the Coders, Pelican, Douglas's final review and every fix, `sof archive`, a local commit and merge, with no "go" between tasks. It never pushes, never edits `spirit-of-fire.json`, never touches live data, and a fresh session resumes from the notebook. `/sof-auto status` lists what is left without starting an agent.

**New in v0.7.7** (see `CHANGELOG.md`): **leaner agents and a cheaper light mode.** Every agent has a turn limit (`maxTurns`); one that hits it is resumed once, then Cutter asks you. In light mode the quick task carries the rules (a Constraints block Cutter copies in), so the Marines and Pelican skip the depot; only logic and bug items get mutation checks; one browser pass per batch. Douglas's and the Marines' files are about a third shorter.

**New in v0.7.6** (see `CHANGELOG.md`): **where you left off, recorded automatically.** When a session ends, a script (no tokens) adds the branch, last commit, uncommitted files and the active plan's next step to `NOTEBOOK_HISTORY.md`, and the next session's brief shows "Last session ended ...". Cutter now writes the notebook himself at natural breaks (after planning, after an approval), and the old notebook is copied into the history first, so nothing is lost.

**New in v0.7.5** (see `CHANGELOG.md`): **one branch per unit of work, on your word.** Before Jerome plans a new full-mode feature or phase, Cutter asks: create `feature/<name>` (recommended; cut from `main`, or from the previous unit's branch if it is not merged yet), stay on the current branch, or use another one. Each unit then keeps its own branch and depot folder. Before every commit he checks the branch against the plan's `Branch:` line and asks if they differ; the session brief warns about active plans on other branches.

**New in v0.7.4** (see `CHANGELOG.md`): **a leaner full mode.** A side-by-side test on one feature showed where full mode's tokens went: the format of the plan cost more than the agents did (2.7 times per task with the same coder), and review cost about 5 times per task. The crew stays; how it plans, codes and reviews changes:
- **Jerome writes one plan file per feature** (`.agents/specs/<feature>/plan.md`), read top to bottom: **Global Constraints** copied from the depot (rules, gate, protected areas, the `D-n` and `Q-n` lines that apply), a **Review Focus**, tasks of about 400 words with exact files, interfaces and small checkbox steps, and **one** Doc deltas block for the whole feature. No more TASK files of 2,000+ words. A short `spec.md` only for big or unclear features. He plans once.
- **The ODST and Alice read only their task and the Global Constraints**: no depot, no spec. No proof work before the first edit; failing test first, tick the steps, one Result line. After a break they resume at the first unticked step.
- **Pelican checks each task** (its diff, its tests, a few calls), and **Douglas reviews the whole feature once** at the end: the gate, one browser run, his own mutation checks. All his findings go to Alice in one run.
- **HTML mockups only when you ask** for them: Jerome makes the options in HTML and CSS, you pick one, and the plan points at it as the visual target.
- **Cutter's orders are about half as long** (5,055 to 2,653 words, paid on every turn), and easy requests never go to Jerome.
- `sof validate` and `sof archive` read plan files; the session brief shows the active plan and its next step. Features already planned with TASK files finish the old way.

**New in v0.7.1** (see `CHANGELOG.md`): **an opt-in superpowers path for maintenance, global living docs, and a branch-guard fix.**
- **`superpowers on`** (maintenance only, off at the start of every session): bug fixes, UAT feedback and polish go to one agent that uses the [obra/superpowers](https://github.com/obra/superpowers) skills (systematic debugging, TDD with a mutation check, verification, its own review); Douglas still reviews. Builds always stay on Spirit of Fire. The rule is one global file, `~/.claude/spirit-of-fire/SUPERPOWERS.md`; the installer asks whether to load it in every project. See **Superpowers and living docs** below.
- **Living docs for your installed copy** in `~/.claude/spirit-of-fire/_docs/`: how it works on this computer, your customizations, how to set up another device, and a change log per device. The installer creates them once and never overwrites your edits.
- **Branch guard:** `git push origin <branch> 2>&1` is no longer blocked as a push to a branch named `2>&1`.

**New in v0.7** (see `CHANGELOG.md`): **four verbs, a script for the mechanical steps, and a Mac/Linux installer**, borrowing the best ideas from [OpenSpec](https://github.com/Fission-AI/OpenSpec) (ideas only, no code copied).
- **The front door:** `/sof explore`, `/sof propose`, `/sof apply`, `/sof archive` (or just say the word). You no longer need to know the crew; Cutter picks the units underneath. **Explore** is new: Cutter thinks the idea through with you and writes no files and sends no agents until you say "propose", the cheapest place to find the hard questions.
- **Doc deltas (full mode):** each plan (v0.7.4; before that, each task file) says what it changes in the system docs as `ADDED` / `MODIFIED` / `REMOVED` / `SETTLED` blocks with `WHEN`/`THEN` scenarios. Jerome writes them, the Coder corrects them if the build differs, Douglas checks them.
- **The `sof` script** (`node .claude/hooks/sof.mjs`, no packages, no tokens): `validate` checks plans (and older task files) before anyone builds from them, and `archive` writes an approved plan's Doc deltas into the system docs. **Isabel is now sent only for conflicts** (a section changed since the plan, a question already settled) and for tasks planned before v0.7.
- **`install.sh`** for macOS and Linux, with the same questions, options and safety rules as `install.ps1`.
- A guide to **benchmark Spirit of Fire against OpenSpec** on the same feature with `/usage-report --baseline` (`docs/benchmark-openspec.md`).

**New in v0.6.3** (see `CHANGELOG.md`): **light mode, and usage reports kept by the Bridge Crew.**

**Light mode** works the way [Ponytail](https://github.com/DietrichGebert/ponytail) does: one Coder, the smallest change, minimal file reading, a short check. Use it when the app already works and you hand Cutter UAT feedback or a list of bugs, or when you are saving usage this week. The **Marines** (now their own agent) fix the whole batch from **one quick-task file** in one run, and **Pelican** gives it one short review. There is no spec, no task per item, no separate review task and no docs pass per batch. Light mode reads the same rules, decisions and system docs and writes the same task files as **full mode** (the whole crew), so you can switch mid-project and nothing breaks. Set `"mode"` in `.claude/spirit-of-fire.json` to `auto` (default: Cutter picks per request and asks once whether you are saving usage), `light` or `full`, or just say "light mode". **Full mode got cheaper too:** tasks name the exact code to read, the gate runs once per round with its output in a file, all review findings go back in one fix run, a re-review checks only the fixes, and after two rounds Cutter asks you before a third. On the real UAT week that drove this change (509M tokens), one feedback batch became 12 planned tasks, and two of them (an extra independent-review task and one fix-heavy task) used 48% of the usage. See **Light or full mode** below.

**Usage reports:** Type **`/usage-report`** after a mission and a script reads Claude Code's own session logs (subagents included) and the depot's task files, and works out where the tokens went: per unit, per mission, per model, and per **file or command** (a skill load, a `RULES.md` read, a full test gate, a browser run). It writes `report.html` (open it in a browser; **Save as PDF** button), `usage.xlsx`, CSVs and a compact `summary.json` into `.agents/usage/<date>-<label>/`. The **Bridge Crew** read only that summary and write the findings: the biggest sinks and which SDD file to change. Label your runs and pass `--baseline` to compare **SDD against plain Claude Code**, or one SDD version against another, on the same task. See **Usage reports (Bridge Crew)** below.

**New in v0.6.2** (see `CHANGELOG.md`): **living system docs, kept by Isabel.** A new folder `.agents/system/` holds six indexed docs: **PRD**, **business logic**, **TRD**, **app flow**, **design brief** and **schema**. After each approved task, **Isabel**, the ship's AI, rewrites the sections that changed and records every design question you answered as **settled** (`Q-n`). Every unit greps the `SYSTEM.md` index **before asking you anything**, and opens only the one section it needs by ID, never a whole doc. Type **`/update-docs`** to sync, `/update-docs settle` to record an answer, `/update-docs seed` to build the docs for an existing project, and `/update-docs export` for **Word (.docx) copies**. Like the notebook reminder, a **docs reminder** makes Cutter offer the update when a task has just been approved.

**New in v0.6.1** (see `CHANGELOG.md`): **the `unslop` skill for frontend work**, adapted from [heydamir/unslop](https://github.com/heydamir/unslop) (CC BY 4.0, pinned to commit `620163e`, see `THIRD_PARTY_NOTICES.md`). The Coders (Alice, the ODST and the Marines) load it **only** when a task builds or rebuilds a screen, page, component or its styles. It audits the screen for AI-looking UI (purple gradients, glows, emoji labels, shouty copy, uneven spacing) and fixes it pass by pass. Jerome writes `Skills: unslop` and a short Direction into UI tasks. Your `RULES.md`, `DECISIONS.md` and design system always win, and the Coders touch only the task's screens. Nothing loads on non-UI work.

**New in v0.6** (see `CHANGELOG.md`): **a second check for suspicious skills with NVIDIA SkillSpector.** SkillSpector is a free command-line scanner (pinned to v2.13.7, commit `c323ad4`, Apache-2.0, run only with `--no-llm`). It is not a skill and not an MCP server, and nothing of it goes into `.claude/`. When Anders' hand vetting finds a skill suspicious, she reports the repository and commit she read. Only on your order, Cutter downloads that same commit into a quarantine folder and orders Anders to scan it. **Anders runs the scan herself** through a shell locked to that one command by a guard hook, reads the JSON report as untrusted data and reports her findings back. The scan can only lower a verdict, never raise it. The installer copies only the guide and the small scan wrapper (`tools/skillspector/`); you install SkillSpector yourself with the pinned steps in the guide. A zip target, a real third-party skill and the OSV lookup are **not yet tested**.

**New in v0.5.3** (see `CHANGELOG.md`): **memory that is archived, not lost, and decisions read by index.** Every line in `MEMORY.md` and every entry in `DECISIONS.md` gets a short label such as `[M-042|auth|TASK-52]` or `D-017|auth|TASK-52`. When `MEMORY.md` reaches 700 of its 800 words, Cutter asks you whether to **archive** older lines (moved unchanged to `.agents/supply/memory-archive/`, still findable by ID), **trim** lines no longer in the current task batch, or both. `MEMORY.md` keeps a one-line-per-file **Archive index**, and `DECISIONS.md` gets a one-line-per-decision **Index**, so agents search the index and open only the entry they need instead of reading whole files. Decisions are never deleted, only marked `superseded by D-n`. Older depots: ask Cutter to "label memory and decisions".

**New in v0.5.2** (see `CHANGELOG.md`): **the smallest complete change**, adapted from the Ponytail skill (MIT, see `THIRD_PARTY_NOTICES.md`). When Alice or the ODST build a task, they first reuse what the repo already has (a helper, the standard library, an installed package) and write only what the task needs, but never cut validation, error handling, security, accessibility or the task's tests. Douglas flags code the task did not ask for. About 12 lines added to `sdd-code`, nothing new loaded.

**New in v0.5.1** (see `CHANGELOG.md`): **a test plan and a sharper review**, adapted from the code-review and testing-strategy skills in Anthropic's Engineering plugin (Apache-2.0, see `THIRD_PARTY_NOTICES.md`). Jerome's spec gets a short **Test plan** (which level proves each area, and which cases must be tested), each task gets **Tests to write**, the Coder writes them, and Douglas checks they are there and adds a security, performance and correctness pass over the changed lines. No new skill or agent is loaded for it, so usage stays the same.

**New in v0.5** (see `CHANGELOG.md`): **browser checks that actually ship.** Each project gets a browser-check page (`.agents/supply/BROWSER_CHECKS.md`: dev server, accounts per role, routes, UI paths, test data, evidence), the installer can set up one pinned Playwright harness (it asks *Install browser checks? Y/N*; no browser download), and Douglas runs one standard review script on every UI task. A UI task is not approved without its **Browser evidence**, and anything still marked "to be tested in a browser" forces a browser run. The improvements a real project made by hand to v0.4.1 are built in, so `-Update` no longer rolls them back.

**New in v0.4.1** (see `CHANGELOG.md`): the **ODST**, a second Coder on Haiku. Jerome's low and medium tasks now go to the ODST, and Alice (Sonnet) keeps the high ones, the tasks the ODST hand back, and the review fixes. Most tasks are low or medium, so most building now runs on the cheaper model, with the same tests and the same review by Douglas. The installer also gets a **Skip** choice on every question, and a parts list, for when you already have your own setup for something.

**New in v0.4** (see `CHANGELOG.md`): the installer asks **where to install** (globally or this project only) and **where the supply depot lives**: in the project and committed, in the project but ignored by git, or in a **global folder per project and branch**, outside the repository, so specs and memory are never committed and every branch's work can be read without switching branches.

**New in v0.3** (lower usage, see `CHANGELOG.md`): agents read less (short memory capped by words, a **Context** block in every task instead of the whole spec), tests run cheaper (affected tests while working, the full gate once), reports back are short, Jerome plans at medium effort, Cutter suggests fresh sessions, and **Professor Anders** vets every outside skill. The accuracy rules are unchanged.

**New in v0.2** (lessons from a real project): an **Audit** mission (Douglas probes a module and writes findings before anything is planned), **gated hand-offs** (each stage stops for your go), a never-pruned **`DECISIONS.md`**, hard rules for **reproduce-first, mutation checks, ripple checks and independent review**, and **"ship only on the user's word"**.

---

## What's in this folder

```
Spirit-of-Fire-SDD/
├── README.md                  ← you are here
├── QUICKSTART.md              ← one page: install, set up, the four verbs
├── THIRD_PARTY_NOTICES.md     ← what was adapted from other projects, and their licenses (copies in licenses/)
├── install.sh                 ← the same installer for macOS and Linux (bash; needs Node.js for the hooks)
├── docs/benchmark-openspec.md ← how to compare Spirit of Fire and OpenSpec on the same feature
├── install.ps1                ← Windows; asks: global or project only, where the depot lives, and which parts to skip; then copies (never overwrites; -Update replaces framework files after a backup)
├── user-level/                ← install ONCE for your user; shared by all projects
│   ├── agents/                    jerome.md, alice.md, odst.md (low/medium tasks), douglas.md (reviews and audits), anders.md (research, skill vetting), isabel.md (system docs), bridge-crew.md (usage reports), marines.md + pelican.md (light mode)
│   ├── skills/                    sof (the four verbs: /sof explore, propose, apply, archive), sdd-setup, sdd-audit, sdd-plan, sdd-code, sdd-review (+ standard review script, demo tour), sdd-marine (+ light-batch template), sitrep, update-docs (/update-docs), usage-report (/usage-report), find-skills (Anders only), unslop (Coders, UI work only)
│   └── tools/
│       ├── pw-harness/            browser checks: package.json (exact pins), smoke.cjs, HARNESS.md template
│       ├── skillspector/          SKILLSPECTOR.md (guide: install SkillSpector by hand) + scan-skill.mjs (the one command Anders may run)
│       └── living-docs/           living-docs.mjs (run by the installers) + templates: SUPERPOWERS.md and the _docs files
└── project-template/          ← copy into EACH project
    ├── CLAUDE.md                  short loader: Cutter's orders + RULES and MEMORY from the depot
    ├── .gitignore                 ignores the hooks' per-machine state and settings.local.json
    ├── .claude/
    │   ├── CPT_CUTTER.md          the commander's standing orders (was .agents/CPT_CUTTER.md)
    │   ├── settings.json          turns on the session brief, branch guard and the two reminders
    │   ├── spirit-of-fire.json    YOUR settings: allowed branches, notebook reminder level, hand-off mode, depot
    │   └── hooks/
    │       ├── sof.mjs                `sof validate` (checks plans and task files) and `sof archive` (writes Doc deltas into the system docs)
    │       ├── session-brief.mjs      session start: branch, depot map, notebook "In progress"/"Next"
    │       ├── depot.mjs              works out where the depot is (project or global, which branch)
    │       ├── branch-guard.mjs       blocks push/merge/PR to branches not on your list
    │       ├── anders-guard.mjs       Anders only: her shell runs the SkillSpector scan and nothing else
    │       ├── isabel-guard.mjs       Isabel only: writes .md files in .agents/system/ and nothing else, no shell
    │       ├── notebook-reminder.mjs  offers to write the notebook when context gets full
    │       ├── docs-reminder.mjs      offers to update the system docs when a task was just approved
    │       ├── system-docs.mjs        which approved tasks are not in the system docs yet (used by the two above)
    │       ├── system-docx.mjs        exports the system docs to Word (.docx), no packages needed
    │       ├── usage-report.mjs       reads the session logs and task files; writes the usage report (HTML, Excel, CSV, PDF)
    │       └── bridge-crew-guard.mjs  Bridge Crew only: runs usage-report.mjs and writes findings.md, nothing else
    └── .agents/                   the supply depot (in the project, or copied to the global folder)
        ├── supply/                RULES.md, MEMORY.md, NOTEBOOK.md, DECISIONS.md, BROWSER_CHECKS.md
        │   └── memory-archive/    older MEMORY.md lines, created on the first archive (found by ID, never read whole)
        ├── system/                living system docs: SYSTEM.md (index), PRD, BUSINESS_LOGIC, TRD, APP_FLOW, DESIGN_BRIEF, SCHEMA (Isabel writes; export/ holds Word copies)
        ├── usage/                 usage reports, one folder per run (ignored by git)
        ├── policies/              your company, client or personal rules (empty; Jerome asks at setup)
        ├── specs/                 one folder per request
        ├── specs/<feature>/       plan.md (one per feature), optional spec.md, mockups/ when asked
        └── tasks/                 evidence/, archive/quick-fixes/ (and TASK-N files from before v0.7.4)
```

**Why two parts?** The Spartans and their skills are the same in every project, so they live in your user folder (`C:\Users\<you>\.claude\` on Windows, `~/.claude/` on macOS and Linux). Each project only brings its own supply depot, because rules and memory are different per project.

---

## Setup

### Step 0: Get this folder on your computer

Clone it from wherever you keep it:

```powershell
git clone https://github.com/<your-account>/spirit-of-fire-sdd.git
cd spirit-of-fire-sdd
```

To get updates later: `git pull`, then run the installer again (it only adds new files; see "Updating" below).

### Step 1: Run the installer and choose global or project only

Open PowerShell in this folder and run:

```powershell
.\install.ps1
```

**On macOS or Linux**, open a terminal in this folder and run:

```bash
./install.sh
```

It asks the same questions and has the same options in lower case (`--scope global|project`, `--project <path>`, `--depot project|project-ignored|global`, `--depot-name`, `--skip agents,skills,commander,hooks,depot,gitignore,browser,superpowers,livingdocs`, `--load-superpowers yes|no`, `--update`; `./install.sh --help` lists them). Global installs go to `~/.claude/`, the global depot to `~/.claude/spirit-of-fire/<owner-repo>/`. It needs bash 3.2 or newer (the one macOS ships is fine) and Node.js for the hooks. The rest of this section shows the Windows paths and option names; the Mac/Linux ones match.

It asks five questions, then shows a preview before it copies anything. **Every question has a Skip choice**, for when you already have your own setup for that part:

1. **Where to install:**
   - **[1] Globally:** the Spartans and skills go to `C:\Users\<you>\.claude\` and every project on this computer sees them. The commander, supply depot and hooks go into the project you name. Pick this when Spirit of Fire is your only SDD setup.
   - **[2] Project only:** everything goes inside the project, including the Spartans and skills (to `<project>\.claude\agents\` and `<project>\.claude\skills\`). Nothing is written to your user folder. Pick this to try Spirit of Fire, or when you run **another SDD setup** in other projects, so the two never mix.
   - **[S] Skip:** you have your own agents and skills; only the project files are set up.
2. **Which project folder** (Enter uses the current folder). For a global install you can type `S` (or `-`) to skip the project and install only the agents and skills.
3. **Where the supply depot lives** (rules, memory, notebook, specs, tasks). See "Where the supply depot lives" below:
   - **[1] In the project, committed** (`.agents\`, the v0.3 layout).
   - **[2] In the project, ignored by git**: `.agents/` is added to `.gitignore`.
   - **[3] Global folder, by project and branch**: `C:\Users\<you>\.claude\spirit-of-fire\<owner-repo>\`, outside the repository. It also asks the folder name (Enter keeps `owner-repo` from the git remote).
   - **[S] Skip:** you keep your own depot (or none). No depot files are created, and `.gitignore` and `spirit-of-fire.json` are left alone.
4. **Which parts to install.** Press Enter for all of them, or type the numbers of the parts to skip (for example `2,4`). Parts you already skipped above show as `(skipped)`:
   ```
   Which parts should be installed? Skip a part when you already have your own setup for it.
     [1] Spartans and ODST       agent files (jerome, alice, odst, douglas, anders, isabel)
     [2] Armory skills           sdd-plan, sdd-code, sdd-review, sitrep, ...
     [3] Commander               .claude\CPT_CUTTER.md + the CLAUDE.md loader lines
     [4] Hooks                   .claude\settings.json + .claude\hooks\ (session brief, branch guard, notebook reminder)
     [5] Supply depot            rules, memory, notebook, specs, tasks template
     [6] .gitignore              the template file and the lines added to it
     [7] Superpowers rule        SUPERPOWERS.md: the opt-in `superpowers on` maintenance path (plugin not included)
     [8] Living docs             %USERPROFILE%\.claude\spirit-of-fire\_docs\ (how it works, customizations, change log)
   Enter = install all of these, or type the numbers to SKIP (for example 2,4):
   ```
   Skipping the Commander prints the `CLAUDE.md` lines Spirit of Fire needs, so you can add them by hand. Skipping the Hooks also turns off the branch guard and the session brief, so only skip them if your own hooks would clash.
5. **Install browser checks? (Y/N)**, then **Load superpowers maintenance in every project? (Y/N)** (see "Superpowers and living docs" below; `N` still writes the rule file, it just isn't loaded).
   **Install browser checks:** `Y` sets up the pinned Playwright harness that Douglas, Alice and the ODST use (see "Browser checks" below). It needs Node.js and npm. `N` skips it; run the installer again later, or `-Skip Browser` without questions.
6. **The preview** lists the skipped parts and what is already there with the same name: Spartans, skills, `CLAUDE.md`, `.claude\settings.json`, `.claude\hooks` and `.agents\`. Those are skipped, never overwritten. For a project-only install it also warns when your user folder has a Spartan or skill of the same name, because Claude Code may use that copy instead. Type `Y` to go on or `N` to stop with nothing copied.

**Trying it next to another SDD setup?** Use project only, on a separate git branch or worktree of the project, and check the preview. If it lists `CLAUDE.md` or `.claude\settings.json`, Spirit of Fire or its hooks won't load until you merge them (see "already has a CLAUDE.md" below).

**Without questions** (scripts, or when you already know):

```powershell
.\install.ps1 -Scope Global  -Project "D:\path\to\your-project"   # global agents + skills, and this project
.\install.ps1 -Scope Global                                         # global agents + skills only
.\install.ps1 -Scope Project -Project "D:\path\to\your-project"   # everything inside this project
.\install.ps1 -Scope Project -Project "D:\path\to\your-project" -Depot Global           # ... with a global depot
.\install.ps1 -Scope Global  -Project "D:\path\to\your-project" -Depot ProjectIgnored   # depot in the project, not committed
.\install.ps1 -Scope Global  -Project "D:\path\to\your-project" -Skip Hooks,GitIgnore   # keep your own hooks and .gitignore
```

`-Depot` is `Project` (default), `ProjectIgnored` or `Global`; `-DepotName <name>` sets the global folder's name. `-Skip` takes any of `Agents`, `Skills`, `Commander`, `Hooks`, `Depot`, `GitIgnore`, `Browser`, `Superpowers`, `LivingDocs`, separated by commas. `-LoadSuperpowers Yes` loads the superpowers rule in every project (default `No` without questions). Without questions, browser checks are installed unless you pass `-Skip Browser`.

The older `-UserLevel` and `-Project "<path>"` options still work and mean a global install, as before.

### Where the supply depot lives

Pick it once per project in the installer; it is saved as `depot` in `.claude/spirit-of-fire.json`.

| Choice | Where | Committed? | Good for |
|---|---|---|---|
| **In the project, committed** (`project`) | `<project>\.agents\` | yes | a team that wants specs and tasks in the repo |
| **In the project, ignored** (`project-ignored`) | `<project>\.agents\`, listed in `.gitignore` | no | keeping it private; git leaves ignored files alone, so every branch sees the same files |
| **Global** (`global`) | `C:\Users\<you>\.claude\spirit-of-fire\<owner-repo>\` | no, outside the repo | private files, one set per branch, readable from any branch or worktree |

**The global layout**, for example a repo `acme/shop-app` with branches `main` and `FEAT-123/login`:

```
D:\work\shop-app\                      the project: no private files in it
├── CLAUDE.md                          @.claude/CPT_CUTTER.md + RULES and MEMORY from the depot
└── .claude\
    ├── CPT_CUTTER.md, settings.json, spirit-of-fire.json, hooks\
    ├── settings.local.json            lets Claude Code use the depot folder (per machine, not committed)
    └── agents\  skills\               only for a project-only install

C:\Users\you\.claude\spirit-of-fire\acme-shop-app\
├── RULES.md  MEMORY.md  DECISIONS.md  shared by every branch
├── policies\  system\  research\      shared
├── archive\                           finished tasks, and merged branches
│   └── FEAT-120-reports\
└── branches\
    ├── main\                          NOTEBOOK.md, specs\, tasks\ (requires-review\, evidence\)
    └── FEAT-123-login\                "/" in a branch name becomes "-"
```

How it works:
- **Rules, memory and decisions are shared**, because they describe the whole project: a decision made on one branch is still known on `main`. Task numbers stay unique across branches.
- **Each branch has its own notebook, specs and tasks.** The session brief hook finds the branch's folder at every start and creates it with an empty notebook the first time you open a new branch. You never type a path.
- **Read another branch's work without switching:** *"read the login spec from FEAT-123"*. Cutter opens it straight from the depot.
- **Skills keep saying `.agents/...`.** The session brief prints a **Depot map** from those paths to the real ones, and Cutter puts it in every mission brief. After a branch switch inside a session, Cutter runs `node .claude/hooks/depot.mjs` for the new map.
- **After a merge, say** *"FEAT-123 is merged, archive it"*. Cutter moves its folder to `archive\FEAT-123-login\`, adds one line to `MEMORY.md` and asks before moving any task that is still open. Nothing is archived on a guess.
- **Moving an existing project to global:** run the installer and pick Global. Your `.agents\` is **copied** into the depot (specs and open tasks into the current branch's folder, archived tasks into `archive\`); nothing is moved, deleted or overwritten. Check the depot, then delete `.agents\` yourself. If `.agents\` was committed, the installer prints the `git rm -r --cached .agents` command to stop tracking it.
- **First session:** Claude Code asks once whether `CLAUDE.md` may load files from outside the project (the depot). Say yes.
- **It lives only on this computer.** A teammate, another computer or a cloud session does not see it; a new clone gets an empty branch folder once you run the installer there. To back it up or share it between your computers, make the depot folder its own private git repo.

### Step 2: Finish the setup in the project

Then, in that project:
1. **Check Node.js is installed** (`node -v`). The hooks need it, and browser checks need npm too (`npm -v`).
2. **Start Claude Code in the project.** The session brief sees that `RULES.md` is still the template, and Cutter offers the **first mission**:
   > "Send Jerome on the setup mission? He inspects the code and fills in RULES.md for you to review."

   Say yes. Jerome reads the code (package files, configs, folders, controllers, tests, CI, git branches, any old CLAUDE.md) and fills in `.agents/supply/RULES.md`, `MEMORY.md` and the top of `CLAUDE.md`. Every line he inferred shows its source, for example `Laravel 13 [composer.json]`. Anything he couldn't tell is marked `UNSURE`.
3. **Review his report and answer his questions.** Cutter asks them as multiple choice. Protected areas and policies are always asked, never guessed, because they're business decisions.

   `RULES.md` is the most important file: every unit obeys it. Read it once after setup. You can still fill it by hand instead if you prefer.
4. **Set your branches in `.claude/spirit-of-fire.json`.** Jerome proposes a list, but only you edit this file. List every branch the AI may push or merge to. An entry ending in `*` means "starts with":
   ```json
   {
     "allowedBranches": ["FEAT-*"],
     "notebookReminderTokens": 80000
   }
   ```
   Everything not on the list is blocked. Leave the list empty (`[]`) to turn the guard off.
5. **Restart Claude Code** so the branch list takes effect for the hooks.

**The project already has a `CLAUDE.md` or `.agents/`?** The installer skips those files. If your `CLAUDE.md` is not a Spirit of Fire loader (for example another SDD setup's), the installer shows the loader lines it needs and asks before adding them to the end (a backup is kept). A v0.3 loader (`@.agents/CPT_CUTTER.md`) is updated to the v0.4 lines automatically, with a backup. Easiest: ask Cutter for the setup mission. Jerome carries every old rule into `RULES.md` and lists anything that didn't fit. Or merge by hand:
- Move what your old `CLAUDE.md` says into `.agents/supply/RULES.md` or `.claude/CPT_CUTTER.md`, then replace `CLAUDE.md` with the short loader from `project-template/CLAUDE.md`.
- Older projects keep RULES/MEMORY/NOTEBOOK in `.agents/skills/`. Either move them to `.agents/supply/` (recommended, so they aren't confused with Claude skills) or leave them there; the skills and the hook look in both places. If you leave them, change the three `@.agents/supply/...` lines in `CLAUDE.md` to `@.agents/skills/...`.

### Step 3: Check it works

Start Claude Code in the project. The first reply should be a 3-line status, for example right after setup:

```
Branch: main
Last stop: Nothing open.
Next: First mission: send Jerome on setup to fill in RULES.md.
```

You don't have to type "read the notebook" any more; the hook does it.

---

## Daily use

You talk to Cutter as usual. He decides who takes the job and tells you in one line.

| You say | What happens |
|---|---|
| `/sof explore <idea>` / "let's think this through" | **Cutter alone**: questions, options and risks with you; no files, no agents. Ends each turn with Settled / Open / Next. Say "propose" when ready. |
| `/sof propose` / "plan it" | Light: Cutter writes the quick task. Full: Cutter asks the branch question, then **Jerome** writes one plan file (with Doc deltas), checked by `sof validate`. |
| `/sof apply` / "build it" | Marines then Pelican (light), or per task the ODST or Alice then Pelican, and Douglas once at the end (full). |
| `/sof archive` / "archive it" | The `sof` script writes an approved plan's Doc deltas into the system docs and marks it done. **Isabel** only for conflicts. |
| `/sof-auto [<feature> ... \| all]` | **Autonomous build** of work that is already planned: one round of approvals (local commit, merge target, local test data, browser check), then every task, Pelican, Douglas's final review, fixes, `sof archive`, local commit and merge, with no stops between tasks. Never pushes; a fresh session resumes from the notebook. Only when you type it. |
| `/sof-auto status` | Lists every unfinished plan on every branch with its tasks left and next step (a script; no agent). |
| "Set up this project" / "first mission" | **Jerome** inspects the code and fills in `RULES.md`, `MEMORY.md` and the `CLAUDE.md` header for you to review (`sdd-setup`). Also works for moving an older project's `CLAUDE.md` / `.agents` into this layout. |
| "The save button on the profile page is misaligned" | **Marines**: Cutter writes a one-page quick task, the Marines fix and test it, **Pelican** checks it, Cutter archives it. |
| "Here's the UAT feedback" / "I found these bugs" | On `auto`, usually **light mode**: one quick task for the whole batch → **Marines** → **Pelican**. Items that need planning go to Jerome. |
| "Light mode" / "full mode" / "I'm saving usage this week" | Cutter switches mode for this session (the setting in `spirit-of-fire.json` stays as it is). |
| "Test and review user creation" / "try to break the login" / "audit this module" | **Audit mission:** **Douglas** probes the module on an isolated test environment (duplicates, reload, double submit, edit conflicts, imports, lock-outs, leaked messages), writes findings with evidence and severity into `.agents/specs/<module>-review/`. Then **Jerome** plans the fixes, the **ODST** or **Alice** builds them (by effort), **Douglas** reviews them independently. |
| "Add CSV export to the reports page" | **Jerome** writes the spec. If he has questions, Cutter asks you with multiple-choice options. Then Jerome writes the tasks. |
| "Go" / "continue" after a stop (gated mode) | Cutter sends the next unit. |
| "Continue" / "do the next task" | The **ODST** builds the next task if Jerome marked it low or medium, **Alice** if it is high; then **Douglas** reviews it. |
| "Send Alice on TASK-12" | You override who builds. (The ODST never takes a high task; lower its effort in the task file first if you want that.) |
| "Review TASK-12, and I want to watch the browser" | **Douglas** runs the standard review script in a **visible** browser window. |
| "Set up browser checks" (or Douglas reports "browser setup missing") | **Jerome** fills `BROWSER_CHECKS.md` from the code (`sdd-setup`, browser part) and asks you what the code can't tell: test accounts, where their password lives, the port to avoid, the test-data tag. |
| "Send the ODST on the medium tasks alongside Alice" | **Parallel drop:** Alice builds the high task while the ODST builds the medium ones, each on its own task file. Only on your order. |
| "Just fix it" / "send the Spartans" | You override Cutter's choice. |
| "Write the notebook" | Cutter writes the session handoff (only when you ask). |
| "Demo the whole app, two rounds, one window" | **Douglas** runs a guided, visible tour (`sdd-review/references/demo-tour.md`): one browser, signing out and in between roles, with a caption on screen. |
| "Leave it for now" | Cutter records it in `DECISIONS.md` so nobody "fixes" it later. |
| `/update-docs` | Runs `sof archive` first; **Isabel** handles what it cannot (conflicts, tasks planned before v0.7) and saves the questions you answered as settled. `/update-docs settle` records one answer, `/update-docs seed` builds the docs for an existing project once, `/update-docs export` writes Word (.docx) copies. |
| `/usage-report` (or "how much did that cost?") | The **Bridge Crew** run the usage report on the latest session and writes findings: where the tokens went and what to change. `/usage-report all`, `since <date>`, `label <name>`, `compare <folder>`, `pdf`, or `quick` (the script alone). |
| `superpowers on` / `superpowers off` | Only if you loaded the superpowers rule at install. Maintenance (bug fixes, UAT feedback, polish) goes to **one general-purpose agent** with the superpowers skills, then **Douglas** reviews. Builds stay on Spirit of Fire. Off again in every new session. |
| `/sitrep` | A status report any time: branch, hand-off mode, uncommitted work, open tasks, tasks waiting for review, next step. |
| "How does X behave in version Y?" / "Find a skill for Z" | **Anders** researches, or finds and vets candidate skills, and writes a report in `.agents/research/`. You approve each skill by name and commit; then Cutter installs it. |

### Light or full mode
`mode` in `.claude/spirit-of-fire.json` (the session brief shows it):
- **`auto`** (default): Cutter picks per request and says why in one line. **Light** for UAT or tester feedback, bugs you describe, text, layout and validation fixes on screens that already work, or when you say you are saving usage. **Full** for new features or screens, database or API-contract changes, money, auth, business rules nobody has decided, and audits. A mixed batch: light for the small items, Jerome for the rest. When the signals are mixed, he asks once per session: *"Are you saving usage this week?"*
- **`light`**: Cutter writes one quick task for the batch → **Marines** (one run) → **Pelican** (one short review). Findings go back in one Marines run; after two rounds Cutter asks you. Items in a protected area (marked `protected: yes`) get a normal Douglas review, only for those items. Items that need a schema change, an API change or a decision are handed back and go to Jerome after your OK.
- **`full`**: the whole crew, as before.

Both modes use the same `RULES.md`, `MEMORY.md`, policies, `DECISIONS.md`, system docs and test rules (failing test first, mutation check, the gate once, a browser check of changed screens), so switching never breaks a task. Light batches are archived with the quick fixes and are not synced to the system docs one by one; run `/update-docs` when you want them in.

### How Cutter chooses Marines or Spartans (full mode)
- **Marines** (all of these): about 3 files or fewer, no database or API-contract change, no protected area, and it's clear what you want.
- **Spartans**: anything else, or anything you call complex.

### Who builds a task: the ODST or Alice
Jerome writes a **Suggested effort** at the top of every task, and that decides the builder:
- **low** or **medium** → the **ODST** (Haiku, cheaper). Same rules as Alice: failing test first, a mutation check for logic and bug fixes, the gate once; Pelican checks the task and Douglas reviews the whole feature.
- **high** (protected areas, migrations, security, money, dates and time zones) → **Alice** (Sonnet).
- If the ODST find the task is harder than it looked, they stop and say **"Needs Alice"**, and Cutter sends Alice on the same task.
- If Douglas sends findings back, **Alice** fixes them, even on an ODST task.

The Marines and the ODST are not the same: the Marines fix a batch of small items from one quick task with no plan (light mode); the ODST build one of Jerome's planned tasks (full mode).

### Effort (how hard each Spartan thinks)
Cutter picks **low**, **medium** or **high** for every mission:
- **low**: mechanical work (renames, docs, copying a pattern)
- **medium**: normal features, fixes and planning (default for every agent, Jerome included)
- **high**: protected areas, data migrations, security, money, dates and time zones, or anything that failed review once

Jerome suggests an effort in each task file, and Cutter normally follows it. The effort also picks the builder: low and medium go to the ODST, high to Alice.

### Gated or auto (hand-off mode)
`handoff` in `.claude/spirit-of-fire.json`:
- **`gated`** (default): every stage ends with a **stop and a one-line hand-off**, and Cutter waits for your go: *"Audit done: findings are in ..."*, *"Done planning."*, *"The work is ready for review."*, then the verdict. Use the pause to change the model, answer questions or read the files. You can also say "stop after each step" for one mission.
- **`auto`**: Cutter runs Jerome → ODST or Alice → Douglas without stopping (findings go back to Alice), and stops only for your questions and for anything that ships.

### Commit, push and porting wait for your word
Cutter (and every Spartan) never commits, pushes, merges or ports a change to another branch until you say so. "Maybe we should" counts as a question, not a yes. The branch guard hook blocks wrong *targets*; this rule covers the *decision*.

### Watching the browser tests
Douglas runs the browser checks **headless** (no window) by default. To watch, say so when you ask for the review: "and show me the browser" or "visible test". He then runs with one visible window, slowed down so you can follow it.

---

## Browser checks

Until v0.4.1 the framework *said* Douglas reviews in a browser, but shipped nothing to make it work: every session improvised its own harness and checklist. v0.5 ships three pieces, so every browser run is done the same way.

**1. The browser-check page** (`.agents/supply/BROWSER_CHECKS.md`, one per project). How browser runs are done in *this* project: the harness path, how to start a dev server on a free port (never the one you use), the database check, the test accounts per role and where their password lives (never the password itself), the routes each role can open, the **gate paths** (which folders count as UI), the check set, test-data rules (a tag on everything a run saves, delete by id only, before/after counts), the evidence folder (`.agents/evidence/TASK-N/`) and the **axe baseline** (known accessibility items, kept in `DECISIONS.md`). Jerome's setup mission fills what the code shows and marks the rest `TODO: ask the user`. The session brief warns while the page is missing, still the template, or has open TODOs. `RULES.md` "Commands" points to it.

**2. The harness** (`%USERPROFILE%\.claude\tools\pw-harness\`; a project-only install puts it in `<project>\.claude\tools\pw-harness\`, ignored by git). One pinned install of `playwright-core` and `axe-core` (exact versions, no `^`), shared by every review and audit and never inside a repo. It **downloads no browser**: the installer finds the Chromium build Playwright already cached in `%LOCALAPPDATA%\ms-playwright\`, asks you when none is found or the build differs, writes the paths to `harness.json` and `HARNESS.md`, and runs a smoke test (`node smoke.cjs` prints `<playwright-core> <axe-core> ok`). Rules in `HARNESS.md`: never `npx playwright install`, never upgrade without your OK, localhost only, scripts in the scratchpad.

**3. The standard review script** (`sdd-review/references/review-script.template.cjs`). Copied to the session scratchpad per task and filled from the page. Per role and route: viewports 360, 390 and 1280 plus 200% zoom, sideways scroll, axe (NEW vs the baseline), console errors, a 40-stop keyboard walk, and for each dialog: Tab-out (rapid and settled), Escape and focus return. Screenshots and a `run.log` go to the evidence folder; one `PASS|FAIL|INFO` line per check and a `SUMMARY`.

**How Douglas decides to run it:**
- **Required** for any task that touches the page's gate paths. The verdict gets a **Browser evidence** block (roles, routes, viewports, axe, keyboard and focus, console, sideways scroll, test data, evidence folder). Without it a UI task is **CHANGES REQUESTED** ("browser evidence missing"), unless your brief waives it in your own words.
- **Open browser items force a run**, even when the diff looks like it touches no UI: an unticked browser box, a Coder's `Browser: NOT RUN (<reason>)` line, or a note like "to be tested in a browser". Each gets a result and an evidence path, or stays under **Not verified** with the reason.
- **No page yet:** he stops the browser step and reports **"browser setup missing"**; Cutter offers the setup step. Only you can waive it.

**Who else runs it:** Alice before handing off a UI task, and the ODST on every planned task, including medium tasks sent alongside Alice. **Skipped on quick fixes:** the Marines and the ODST on a quick fix only write `Browser: NOT RUN (quick fix)`; Douglas still runs the browser when he reviews such a task.

**Why no third-party Playwright skill?** Six candidates were vetted by Anders (Microsoft `playwright-cli`, Currents `playwright-best-practices`, Anthropic `webapp-testing`, lackeyjb and testdino-hq `playwright-skill`, OpenAI `playwright`) and none is shipped. The gap was missing *procedure*, not Playwright knowledge; a generic skill knows nothing about your login, ports, test data or axe baseline and adds a second way to drive the browser; and several had risky defaults (pre-approved `node`/`npm` commands, unpinned `@latest` installs, headed by default, attaching to your real Chrome). New skills still come only through Anders and your approval.

**Windows only.** The installer and the page's commands are Windows PowerShell; macOS and Linux are out of scope.

---

## Superpowers and living docs (v0.7.1)

### The superpowers path (opt-in, maintenance only)
[obra/superpowers](https://github.com/obra/superpowers) is a Claude Code plugin of process skills. Spirit of Fire uses four of them for maintenance, behind a switch:
- **Off by default, every session.** Say `superpowers on` to start it and `superpowers off` to end it. While it is off, maintenance goes to light mode (Marines, Pelican) as before. The plugin's own "invoke a skill first" text does not switch it on.
- **On:** Cutter sends one `general-purpose` agent that follows `systematic-debugging` (cause first), `test-driven-development` (failing test first, then the fix, then undo the fix to confirm the test fails again), `verification-before-completion` and its own diff review. Its brief carries the Depot map and tells it to read `RULES.md`, `MEMORY.md` and the policies, check the `DECISIONS.md` Index and the `Q-` lines before changing anything, and never commit, push or write the depot. **Douglas still reviews**, then `sof archive`; shipping still waits for your word.
- **Builds always stay on Spirit of Fire** (features, schema, API, audits), whatever the switch says. Your `CLAUDE.md`, `RULES.md` and Cutter's orders win over any superpowers rule.
- **Where it lives:** one file, `~/.claude/spirit-of-fire/SUPERPOWERS.md`, loaded in every project by one line in your user-level `~/.claude/CLAUDE.md`: `@~/.claude/spirit-of-fire/SUPERPOWERS.md`. The installer asks before it adds that line (`-LoadSuperpowers Yes|No`, `--load-superpowers yes|no`). A project-only install uses `<project>/.claude/SUPERPOWERS.md` and the project's `CLAUDE.md` instead.
- **The plugin is yours to install.** The installer only checks that its four skills are there. Without the switch you can still name any superpowers skill in chat; the switch adds Spirit of Fire's routing and Douglas' review.
- **A project record is optional.** If you want a project to remember the choice, add a `D-n` to its `DECISIONS.md` yourself. The global file is the rule; a project's `RULES.md` wins if the two differ.

### Living docs for your installed copy (`~/.claude/spirit-of-fire/_docs/`)
Notes about **your** Spirit of Fire, next to your global depots, so every project and every device that has the `spirit-of-fire` folder sees the same ones. (They are not the system docs: those describe each app, in its depot.)

| File | What it answers |
|---|---|
| `README.md` | Index and the version installed on this computer |
| `HOW_IT_WORKS.md` | The crew, verbs, modes, hooks and skills as installed (the parts list is regenerated from the installed files) |
| `CUSTOMIZATIONS.md` | What you changed from stock, and why |
| `NEW_DEVICE_SETUP.md` | What lives where, and how to bring another device to the same setup |
| `CHANGELOG.md` | One line per version and device; compare it between devices |

The installer creates them when missing. Afterwards it only updates the "Current version" line, the generated block in `HOW_IT_WORKS.md`, missing rows and one log line, after a `.bak-<date-time>` copy, so your edits stay. Global installs only; skip them with `-Skip LivingDocs` / `--skip livingdocs`.

---

## System docs (Isabel)

Specs and tasks describe one change at the moment it was planned; they are not updated afterwards. `MEMORY.md` is capped and gets trimmed. So a question you answered three features ago could get asked again. The **system docs** fix that: one living description of the app, kept current after each approved task.

| File | Holds |
|---|---|
| `SYSTEM.md` | The **index**: one line per section (`S-014|schema|users|TASK-31: users table and roles (date)`) and per settled question (`Q-007|logic|orders|TASK-40: can staff cancel a paid order? → no, only admins (date)`), plus `Synced tasks` |
| `PRD.md` | Problem, users and roles, goals, features and scope, out of scope |
| `BUSINESS_LOGIC.md` | Statuses and transitions, calculations, permissions, limits, validations |
| `TRD.md` | Architecture, modules, integrations, APIs, security, environments |
| `APP_FLOW.md` | How each role moves through the app, step by step |
| `DESIGN_BRIEF.md` | Design direction, components, layout, copy tone, accessibility |
| `SCHEMA.md` | Tables or collections, fields, relations, constraints, enums |

- **Read by index, never whole.** Agents grep `SYSTEM.md` for the area (`|orders|`) and open only that section by ID, the same way `DECISIONS.md` works. A section is about 300 words at most.
- **Check before asking.** Before any unit (Cutter included) asks you about the product, its rules, flows, look or data, it greps the `Q-` lines. A settled answer is followed and cited (`settled, Q-007`). If a new order conflicts with one, Cutter asks whether it replaces it; the old answer is then marked `superseded`, never deleted.
- **Written by a script, and Isabel for the hard parts.** Since v0.7 each full-mode task carries **Doc deltas** (ADDED / MODIFIED / REMOVED / SETTLED blocks with WHEN/THEN scenarios), and `/sof archive` runs `node .claude/hooks/sof.mjs archive`, which writes them in with no agent: a new section with the next `S-n`, a section rewritten in place, a section marked removed (its ID stays), a settled `Q-n`, the Index, `Last IDs` and `Synced tasks`. A task is applied all or nothing. When a section changed since the plan (the MODIFIED block names its base task), or an added section or settled question already exists, the script writes nothing for that task and lists it for **Isabel**, who runs on Haiku at low effort. A guard hook limits her to `.md` files in the system folder, with no shell and no web. Everyone else proposes text in their report.
- **When:** after Douglas approves a task, Cutter offers "Archive it?" (in auto mode he runs it as the last step). The docs reminder hook does the same when an approval happened mid-session. Tasks that change nothing doc-worthy wait for the next sync. Quick fixes are not counted.
- **Word copies:** `/update-docs export` runs `node .claude/hooks/system-docx.mjs` and writes `.agents/system/export/<DOC>.docx` (headings, lists, tables), with no packages to install. The Markdown stays the source of truth, because agents can search Markdown cheaply and cannot search a .docx; edits made in Word are not read back.
- **Existing project:** after upgrading, type `/update-docs seed` once. Isabel builds the docs from your specs, archived tasks, `RULES.md`, `DECISIONS.md` and migrations, with a source line per section and `UNSURE:` where the code and the specs disagree.

---

## Usage reports (Bridge Crew)

Every model call Claude Code makes is written to a log on your computer, with its token counts. `/usage-report` turns those logs into evidence you can study and share.

- **What it shows:** totals per unit (Cutter, Jerome, the ODST, Alice, Douglas, Anders, Isabel), per model and per mission; a bar of where the tokens went, **striped for process** (starting agents, depot reads, skill loads, specs, reports) and **solid for work** (reading code, editing, tests, browser runs); the **heaviest files and commands**, charged for every later call that re-sent them; and the task files' verdicts, review rounds and findings next to their cost.
- **Exact and estimated:** totals per call, unit, mission and model are exact. Which file or command caused them is an estimate (the context growth between two calls is split over the results that arrived in between). The report's "How this was counted" section says so, and how much was traced.
- **Weighted units:** cache reads cost much less than fresh input, so the report also gives one number with input ×1, cache write ×1.25, cache read ×0.1, output ×5. Check Anthropic's current pricing and change the weights (and per-model multipliers) in `.claude/usage-report.json` if they differ.
- **Export:** `usage.xlsx` (one sheet per table, totals as formulas, two empty columns for your hidden-test results and bugs found later), CSVs, and a PDF with `pdf` (needs the browser-check harness) or the report's **Save as PDF** button.
- **Comparing:** give each run a label and pass `--baseline <another report's folder>`. For SDD against plain Claude Code, run the same task in a worktree without the SDD and report it with `--project <that folder>`. The `usage-report` skill has the steps.
- **Cheap by design:** the script costs no tokens. The Bridge Crew (Haiku, effort low) read only the compact `summary.json`, never the logs; the guard enforces it. Their own runs show up in the next report as "Bridge Crew".
- **Privacy:** reports contain file paths and shortened commands (keys, tokens and passwords are masked), never file contents. `.agents/usage/` is ignored by git; check a report before you share it.

---

## Automatic guards (hooks)

Hooks are small scripts Claude Code runs by itself at certain moments. They work even if the AI forgets a rule.

| Hook | When it runs | What it does |
|---|---|---|
| **Session brief** | Every session start (and after a context compaction) | Gives Cutter the branch, the Depot map (global depot), the notebook's "In progress" and "Next", and the next task number, so he opens with a status report. |
| **Branch guard** | Before any terminal command | **Blocks** `git push`, `git merge`, `git rebase` and `gh pr create` when a target branch isn't in `allowedBranches`. Also always blocks `git push --all` / `--mirror`. The AI is told to stop and explain, and never to edit the list itself. |
| **Anders guard** (v0.6, in `anders.md`, runs only for Anders) | Before Anders runs a command or writes a file | **Blocks** every shell command except the SkillSpector scan script, and every write except an `.md` report in a research folder. If the guard file is missing, it blocks everything. |
| **Isabel guard** (v0.6.2, in `isabel.md`, runs only for Isabel) | Before Isabel writes a file or runs a command | **Blocks** every shell command, and every write except an `.md` file directly in the system folder. If the guard file is missing, it blocks everything. |
| **Bridge Crew guard** (v0.6.3, in `bridge-crew.md`, runs only for the Bridge Crew) | Before the Bridge Crew run a command, reads or writes a file | **Blocks** every shell command except `node .claude/hooks/usage-report.mjs` with its known options, every write except `findings.md` in a usage report folder, and reading the raw session logs. If the guard file is missing, it blocks everything. |
| **Docs reminder** (v0.6.2) | Each time you send a message | When a task has **just been approved** and is not in the system docs yet, Cutter asks you once: "Archive it now?" He runs `sof archive` only if you say yes (Isabel only for conflicts). The session brief also says when the docs are behind or still empty. Turn it off with `"docsReminder": false` in `spirit-of-fire.json`. |
| **Notebook reminder** | Each time you send a message | When the conversation's context passes `notebookReminderTokens`, Cutter asks you **once** per session: "Context is getting full. Want me to write the notebook now?" He writes it only if you say yes. |

**Choosing `notebookReminderTokens`:** this is a cost setting, not a context-window setting. Every message re-sends the whole conversation, so a long session costs more with every turn. The default, 80,000, asks you to write the notebook and start fresh well before the session gets expensive. Raise it only if you often lose useful context; keep it far below your context window, even with a 1,000,000-token window.

---

## The rules every unit follows

These are built into `CPT_CUTTER.md` and the skills:
1. **No plan or task file, no code.** Even Marines write a short quick task first.
2. **Ask before acting** when something is unclear or conflicts with the plan: 2 to 4 options, recommended first, then act on your answer.
3. **Check boxes only when verified.** An open box with a reason is fine; a box ticked without checking is not.
4. **Policies** in `.agents/policies/` bind everyone. The folder starts empty: during setup Jerome asks whether you have company, client or personal rules (Git connectivity, allowed services, data handling, licenses) and writes one policy file per rule set from what you give him, never from a guess. Add one later by telling Cutter "add a policy: ...".
5. **Memory** (`MEMORY.md`, max 800 words) is updated after every job; at 700 words Cutter asks whether to archive older lines, trim them, or both, and never removes anything before you answer. **Notebook** (`NOTEBOOK.md`, max 50 lines) is written only when you ask. **Decisions** (`DECISIONS.md`, no cap, never deleted, only superseded) hold what you chose to leave as it is. Memory lines and decisions carry IDs (`M-042`, `D-017`), and agents read the index, then only the entry they need. **System docs** (`.agents/system/`, kept by Isabel after each approved task) say how the app works now; their settled answers (`Q-007`) are checked **before anyone asks you a question**, so you are not asked the same thing twice.
6. **Prove it:** the spec's **test plan** names what must be tested and at which level, each task lists its **Tests to write**, a bug gets a failing test **before** the fix, every fix gets a **mutation check** (undo it, a test fails, restore it), and tests check the effect **where it lands** (the other role's page, the row, the email), on isolated data only.
7. **Ripple check** before changing shared state: list everything that reads it.
8. **One final review per feature** (and for an audit's fixes): Douglas sees the plan and the whole diff, not the Coders' reasoning, runs the browser check once and his own mutation checks. Every review also checks the tests against the plan and looks at the changed lines for security, performance and correctness problems.
9. **Ship only on the user's word:** commit, push, merge and porting.

---

## Customizing

| To change | Edit |
|---|---|
| Which model a Spartan uses | `model:` in `~/.claude/agents/<name>.md`, or `<project>/.claude/agents/<name>.md` for a project-only install (`opus`, `sonnet`, `haiku`) |
| A Spartan's default effort | `effort:` in the same file |
| The ODST's model | `model:` in `odst.md` (`haiku` by default). If ODST work keeps coming back from review, set `sonnet`: you keep the split, but lose most of the saving |
| Which efforts go to the ODST | Section 2a of `.claude/CPT_CUTTER.md` |
| How a role works | `~/.claude/skills/sdd-<role>/SKILL.md` (or the project's `.claude/skills/` for a project-only install) |
| When Marines vs Spartans | Section 2 of `.claude/CPT_CUTTER.md` |
| Effort guide | Section 3 of `.claude/CPT_CUTTER.md` |
| What the session brief shows | `.claude/hooks/session-brief.mjs` |
| Allowed branches, reminder level, gated or auto hand-offs | `.claude/spirit-of-fire.json` |
| How browser runs work in a project (accounts, routes, gate paths, test data) | `.agents/supply/BROWSER_CHECKS.md` |
| The browser check set (viewports, axe tags, keyboard walk) | `sdd-review/references/review-script.template.cjs` |
| Harness versions | `package.json` in the harness folder (exact versions only, with your OK), then run the installer again |
| Which browser the harness uses | `harness.json` in the harness folder (or `PW_EXECUTABLE`) |
| Turn a hook off | Remove its block from `.claude/settings.json` |

### Updating

By default the installer never overwrites, so a plain run only adds **new** files. After a `git pull` of this folder, take the improved agents, skills, commander orders and hooks with **`-Update`**:

```powershell
.\install.ps1 -Update                                                    # asks global or project only, like a first install
.\install.ps1 -Scope Global  -Project "D:\path\to\your-project" -Update   # global agents + skills, and this project
.\install.ps1 -Scope Project -Project "D:\path\to\your-project" -Update   # a project-only install
```

Use the same choices you installed with. A project-only install is updated once per project. Files in a global depot are always yours and never replaced.

For every file that differs, the old copy is saved next to it as `<name>.bak-<date-time>` and the new one replaces it. **Your project files are never replaced, even with `-Update`** (they are listed as KEPT): `CLAUDE.md`, `.gitignore`, `.agents\supply\*` (RULES, MEMORY, NOTEBOOK, DECISIONS), `.agents\policies\*`, `.agents\system\*` (the system docs) and `.claude\spirit-of-fire.json`.

Because `RULES.md` is yours, an existing project does **not** receive the new rule sections by itself. Ask Cutter: *"Compare RULES.md with the template and add the missing sections"*, or copy the sections *Testing standard*, *Ripple check*, *Independent review*, *Accepted decisions* and the two new lines under *Branches* by hand. Add `"handoff": "gated"` to your `spirit-of-fire.json` to choose the hand-off mode (gated is the default if the line is missing). `DECISIONS.md` is added automatically if it does not exist yet.

**Browser checks on update:** `-Update` adds `BROWSER_CHECKS.md` to the depot when it is missing (an existing one is yours and KEPT), adds `.agents/evidence/` to `.gitignore` for a committed depot, and checks the harness: it installs or reinstalls the packages only when the pinned versions differ, keeps your `HARNESS.md`, and rewrites `harness.json` with the browser it finds. Then ask Cutter for the setup mission, browser part.

`opus`, `sonnet` and `haiku` always mean the newest version (today Opus 5.5, Sonnet 5.5 and Haiku 5.5). A plain `-Update` also adds the new `odst.md`. `-Update` respects `-Skip` too, so a part you skipped stays yours.

---

## Good to know (limits)

- **Spartans can't talk to you directly.** When Jerome needs a decision, he returns his questions to Cutter, Cutter asks you, and then sends your answers back to the same Jerome. You only ever talk to Cutter.
- **Spartans start fresh.** They don't see your conversation, only Cutter's mission brief and the supply depot. That's why the depot files matter and why Cutter's briefs include your exact words.
- **Cost.** Every agent start re-reads the depot, the task and its skill, so small jobs go to the Marines on purpose, memory is capped at 800 words, and tasks carry their own Context block. See "Keeping usage low" below.
- **The name `CLAUDE.md` must stay.** Claude Code only loads a file with that exact name, so it stays as a tiny loader and the commander's orders live in `.claude/CPT_CUTTER.md`.
- **Agents folder.** User-level agents must be in `C:\Users\<you>\.claude\agents\`, not inside the skills folder.
- **The branch guard reads commands, not intentions.** It covers `git push`, `merge`, `rebase` and `gh pr create`, including chained commands (`git add . && git push ...`). It doesn't stop you typing commands yourself in a terminal; it only guards what Claude runs. For full protection, also turn on branch protection in GitHub.
- **Tested vs. draft.** The hooks and the installer (including `-Update`) were tested up to v0.4.1. In v0.5 the session-brief warnings, the review script and the harness smoke test were run, but the installer's new browser part has not been run on Windows yet: try it once and check its output. The agents and skills are drafts that encode a workflow proven by hand on a real project (see `CHANGELOG.md`); the ODST is new in v0.4.1 and not yet tried on a real project; the v0.5.1 test plan and review lens the v0.5.2 smallest-change rule and the v0.5.3 memory archive and indexes, and the v0.6 SkillSpector workflow (see its own test status in the guide), are text changes to the skills and have not been run on a real feature yet, nor has Isabel and `/update-docs` (v0.6.2; its hooks, guard and Word export were tested on Linux only); try them on one real feature or audit first, then adjust the skills from what you see.
- **Gated mode needs you to answer.** In gated mode nothing moves to the next stage until you say go; that is the point, but it means a long chain takes several messages from you. Switch to `auto` if you prefer fewer stops.

---

## Keeping usage low

Most usage comes from re-reading: every message re-sends the whole conversation, and every agent start reads the depot, its skill, the task and part of the spec. v0.3 is built to keep that small. Your part:

1. **Start a fresh session** after "Done planning.", after a feature is approved, and after a long break. Say "write the notebook" first; the session brief picks it up.
2. **Run the main session on Sonnet.** Switch to Opus only while you discuss design with Cutter.
3. **Keep `MEMORY.md` under 800 words.** It is read at the start of every mission. Results and evidence belong in the task files. When Cutter asks at 700 words, choose **archive** to keep history findable by ID at no reading cost.
4. **Let Jerome write the Context block** in every task, so the Coder does not read the whole spec.
5. **Let the ODST take the low and medium tasks.** They run on Haiku, which costs a fraction of Sonnet, and that is most of the building. Keep Alice for high effort.
6. **Use high effort only for risky work** (protected areas, money, migrations, security, dates).
7. **Add skills only through Anders**, and prefer small skills: a skill's description sits in every session, and its body is read every time an agent loads it.
8. **Answer a design question once.** It is recorded as settled (a `SETTLED` line in the task, written by `/sof archive`, or `/update-docs settle`). Agents then grep one index line instead of asking you, or re-reading old specs, again.
9. **Explore before you propose.** `/sof explore` is one conversation with no agent starts; a question found there costs nothing, the same question found in review costs a fix round (two agent starts).
10. **Archive with the script.** `/sof archive` writes approved tasks into the system docs for free; Isabel runs only when it reports a conflict.

To see the effect, run `/context` at the start of a session and check `/usage` before and after a mission.

## Skills from outside (Anders)

**Why not install the Engineering plugin's `code-review` and `testing-strategy` as they are?** They are generic and would be loaded on top of `sdd-review` and `sdd-plan`, so every review and plan would read two procedures that partly overlap. v0.5.1 takes the useful parts (the review areas and the test pyramid with its cover/skip list) into the existing skills instead, in about 20 lines, with credit in `THIRD_PARTY_NOTICES.md`.

**Why not install Ponytail as its own skill?** It would load on every coding task next to `sdd-code`, with its own levels, session mode and test rule, and the test rule would overlap the task's **Tests to write**. v0.5.2 takes only its decision ladder (task, codebase, standard library, installed package, least code) and its "never cut" list into `sdd-code` step 3. Ponytail's own benchmark reports fewer tokens and lower cost on Claude Code; those figures are the author's, not checked here.

Outside skills run with your permissions, so they are treated like code from a stranger:
- **Anders** searches (`find-skills`, which only searches) and vets each candidate: source and commit, license, cost (anything that can bill you is rejected), commands and network calls, `allowed-tools` lines (they skip permission prompts), `` !` `` lines (they run a command when the skill loads), injection, and token cost. Her shell is locked to the SkillSpector scan script (v0.6), so a hostile skill cannot make her run anything else.
- **You approve** each skill by name and commit hash. Anders' verdict is advice.
- **Cutter installs** it, and removes `allowed-tools` and auto-run lines unless you approved them.
- `RULES.md`, `DECISIONS.md` and the policies always win over a skill.

### Second check: SkillSpector (v0.6)

When a candidate looks suspicious after the hand vetting, a scan with **NVIDIA SkillSpector** can add evidence. The full guide, with your install and scan commands, is `user-level/tools/skillspector/SKILLSPECTOR.md` (installed to `~/.claude/tools/skillspector/`, or the project's `.claude/tools/skillspector/` for a project-only install).
- **What it is:** a Python command-line scanner for agent skills ([NVIDIA/SkillSpector](https://github.com/NVIDIA/SkillSpector), Apache-2.0), pinned to v2.13.7, commit `c323ad4c43e3c8f2de051572cc25b2711d11e648`. It is free only with `--no-llm`. It is not a skill and not an MCP server, and it lives in `%LOCALAPPDATA%\Tools\SkillSpector`, outside every project and outside `.claude/`.
- **Install it by hand** with the guide's steps (git clone, detached checkout of the pinned commit, `uv sync --frozen`). **Never** use pip, uvx or `uv tool install`: the PyPI name was once squatted by malware (OSV MAL-2026-6561), and the git-URL install ignores the lock file. The installer does not install it.
- **Who does what:** you order Cutter. Anders vets by hand first and, if the skill looks suspicious, reports the repository and commit she read. Only on your order, Cutter downloads that same commit to `%USERPROFILE%\skill-quarantine\<name>.zip` and orders Anders to scan it. **Anders runs the scan** (`node ~/.claude/tools/skillspector/scan-skill.mjs <name> <research folder>/<name>-skillspector.json`, no spaces in any path), reads the JSON as untrusted data (checking `execution_successful` and `is_complete` first; a failed or incomplete scan means "not scanned") and reports her findings back to Cutter, who tells you. Cutter never runs the scan.
- **Anders' shell is locked down.** Anders reads skills that may be hostile, so her shell is limited to that one command by a guard hook in `anders.md` (`.claude/hooks/anders-guard.mjs`): every other command, any quote, pipe, redirect or variable, and any write except an `.md` report in a research folder is blocked. If the guard file is missing (for example with `-Skip Hooks`), Anders is blocked from all shell commands and writes. `scan-skill.mjs` refuses to run unless SkillSpector is the pinned commit, and always passes `--no-llm`.
- **What the result means:** exit code 0 means no gate fired, not "safe". The scan can only lower a verdict, never raise it, and you still approve every install by name and commit hash.
- **Data that leaves the machine:** the scanned skill's dependency names and versions go to OSV.dev. With `--no-llm`, file contents are not meant to be sent to an AI provider.
- **Limits:** it scans skills, not ordinary npm, Composer or PyPI libraries. Detection of secret theft is partial, obfuscated code can score as safe, and without the AI stage malicious plain-language instructions are a weak spot. If antivirus or Windows Application Control blocks it, never disable the security control.
- **Test status:** the install and version check passed, and a scan of a harmless dummy skill folder completed with the network blocked. **Not yet tested:** a zip target, a real third-party skill, the OSV lookup, and (new in v0.6) `scan-skill.mjs` and Anders' guard hook on Windows.
