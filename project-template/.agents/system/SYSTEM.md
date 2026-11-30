# System docs: index

The living description of the app: what it is for, its rules, how it is built, how users move through it, how it looks, and its data. **Isabel** (the ship's AI) and the `sof archive` script keep it up to date after each approved task (the script writes the Doc deltas of each full-mode task; Isabel handles conflicts), and every design question the user has answered is recorded as **settled**. Only Isabel and `sof archive` write these files; every other unit reads them.

**Do not read the system docs whole.** Grep this Index for the area (`|auth|`) or a word, then open only the section you need by ID in its file (search for `## S-014|` or `## Q-007|` and read to the next `## `). Search as plain text, since `|` is special in a regex. Read the whole Index only when the area is unclear.

**Before asking the user anything** about the product, its rules, its flows, its look or its data, grep the `Q-` lines here first. A settled answer is the user's decision: use it and cite its ID (`settled, Q-007`) instead of asking again. If a new instruction from the user conflicts with a settled answer, ask whether it replaces it; never pick one silently.

**Files** (one job each; a section is about 300 words at most):
| File | Holds |
|---|---|
| `PRD.md` | Product requirements: the problem, users and roles, goals, features and their scope, what is out of scope |
| `BUSINESS_LOGIC.md` | The rules the app enforces: statuses and transitions, calculations, permissions, limits, validations |
| `TRD.md` | Technical requirements: architecture, modules, integrations, APIs, security, performance, environments |
| `APP_FLOW.md` | How each role moves through the app: entry points, screens, steps, what happens on success and on error |
| `DESIGN_BRIEF.md` | Look and feel: design direction, components, layout, copy tone, accessibility |
| `SCHEMA.md` | Backend data: tables or collections, key fields, relations, constraints, enums, migrations of note |

`DECISIONS.md` (in the supply folder) still holds what the user decided to **leave as it is** and known limits. The system docs hold **how the app works** and **settled design answers**. Feature plans stay in `.agents/specs/<request>/plan.md` and the task files.

**IDs.** `S-n` is a section, `Q-n` is a settled question. IDs never change and are never reused. A section is rewritten in place when the app changes (its ID stays; its `Changed:` line grows). A settled answer the user later reverses gets a new `Q-n`, and the old one is marked `superseded by Q-n` here and in its heading; its text stays.

**Last IDs: S-000, Q-000.**
**Synced tasks: none.** (approved TASK numbers already applied, as ranges: `1-14, 16`; the docs reminder hook reads this line)

## Index (one line each: `S-n|doc|area|TASK-n or -: one-line summary (date)`; settled: `Q-n|doc|area|TASK-n or -: question → answer (date)`)
- <S-001|prd|area|TASK-n: one-line summary (YYYY-MM-DD)>
- <Q-001|logic|area|TASK-n: question → answer (YYYY-MM-DD)>
<!-- end of index -->
