# TASK-N — <short title> (light batch, Marines)

**Request:** <who>, <date>: <one sentence, e.g. "UAT round 2 feedback, 9 items">
**Mode:** light   **Branch:** <current branch>   **Source:** <the feedback file, bug notes or message it came from>
**Files touched:** <paths, filled in as you go>

## Constraints
Copied by Cutter from the depot (not linked), so the Marines and Pelican never open `RULES.md` or `MEMORY.md`. Only what this batch touches.
- Gate (once, at the end): `<test command>`, `<lint command>`, `<build command>`
- Conventions: <the ones the items touch: response format, folders, components, no new packages>
- Protected areas the batch touches: <list, or "none">
- Test data: <test database or isolated environment; never development, UAT or production data>
- Browser: <dev server and port, the accounts and routes the items touch>, per `BROWSER_CHECKS.md`
- D-<n> / Q-<n>: "<one quoted line for each decision or settled answer that touches an item>"
- No commit, push or merge: the user ships.

## Items
One block per item, in the order you will fix them. Keep each to a few lines. **Kind** decides the proof: `logic` and `bug` items get a failing-first test and a mutation check; `text` and `style` items are proven by the batch's browser pass.

### 1. <item ID from the source, e.g. UAT-04> <short title>
- **Observed / expected:** when <X>, it does <Y>; it should do <Z>.
- **Where:** <file:symbol or file:line range>  ·  **Kind:** logic | bug | text | style  ·  protected: no
- [ ] <specific, testable box, checked where the effect lands>
- [ ] Proof: <logic/bug: failing-first test seen failing, then passing; mutation check> <text/style: seen in the browser pass>

### 2. <...>

## Needs the Spartans
<items handed back, one line each with the reason, or "none">

## Result
Built by: Marines
<per item: test name, failing-first run, mutation check (logic and bug items), one line each>
<gate: command and counts, once for the batch>
<Browser: routes checked and evidence path, or `Browser: NOT RUN (<reason>)`>
<what was not verified and why>

## Review
<Pelican writes here: verdict, findings, For Douglas, Not verified>
