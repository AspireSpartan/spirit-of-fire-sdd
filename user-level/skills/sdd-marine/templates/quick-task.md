# TASK-N — <short title> (quick fix, Marines)

**Request:** <who>, <date>: <one sentence>
**Branch:** <current branch>   **Kind:** logic | bug | text | style   ·  protected: no
**Files touched:** <paths>

## Constraints
Copied by Cutter from the depot, so the Marines and Pelican never open `RULES.md` or `MEMORY.md`.
- Gate: `<test command>`, `<lint command>`
- Conventions the fix touches: <...>
- Test data: <test database or isolated environment>
- D-<n> / Q-<n>: "<a quoted line, if one touches the fix>"

## What and why
<2 to 3 lines>

## Acceptance check
- [ ] <specific, testable, checked where the effect lands>
- [ ] Logic or bug: a test fails without the fix (written first, failure recorded in Result), then undo the fix → the test fails → restore (`diff` identical). Text or style: seen in a browser pass.
- [ ] Formatter and linter pass on touched files.

## Result
Built by: Marines
<commands run and results; what was verified, what was not>

## Review
<Pelican writes here: verdict, findings, For Douglas, Not verified>
