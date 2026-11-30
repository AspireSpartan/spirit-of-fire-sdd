# TASK-N — <short title> (light batch, Marines)

**Request:** <who>, <date>: <one sentence, e.g. "UAT round 2 feedback, 9 items">
**Mode:** light   **Source:** <the feedback file, bug notes or message it came from>
**Files touched:** <paths, filled in as you go>

## Items
One block per item, in the order you will fix them. Keep each to a few lines.

### 1. <item ID from the source, e.g. UAT-04> <short title>
- **Observed / expected:** when <X>, it does <Y>; it should do <Z>.
- **Where:** <file:symbol or file:line range>  ·  protected: no
- [ ] <specific, testable box, checked where the effect lands>
- [ ] Failing-first test written and seen failing; mutation check done.

### 2. <...>

## Needs the Spartans
<items handed back, one line each with the reason, or "none">

## Result
Built by: Marines
<per item: test name, failing-first run, mutation check, one line each>
<gate: command and counts, once for the batch>
<Browser: routes checked and evidence path, or `Browser: NOT RUN (<reason>)`>
<what was not verified and why>

## Review
<Pelican writes here: verdict, findings, For Douglas, Not verified>
