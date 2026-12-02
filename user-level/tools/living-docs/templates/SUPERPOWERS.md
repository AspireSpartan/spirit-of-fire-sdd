# Spirit of Fire: maintenance with superpowers (opt-in)

Installed by Spirit of Fire {{VERSION}}. Loaded in every project by one line in `~/.claude/CLAUDE.md` (`@~/.claude/spirit-of-fire/SUPERPOWERS.md`) when you said yes at install, or by `@.claude/SUPERPOWERS.md` in the project's `CLAUDE.md` for a project-only install. Delete that line to stop loading it. These are Cutter's orders for the `superpowers on` switch; they add to `.claude/CPT_CUTTER.md` and never replace it.

## 2e. Maintenance with superpowers (opt-in)

Superpowers (the obra/superpowers plugin, TDD) is an opt-in path for **maintenance only** (bug fixes, UAT feedback, polish).
- **Default off, every session.** It starts only when the user says `superpowers on`; `superpowers off` ends it. The plugin's session-start text ("invoke a skill first") does not switch it on.
- **Off:** maintenance goes to light mode (Marines, Pelican) as in 1d. **Builds always stay on Spirit of Fire** (new features, schema, API, audits), whatever the toggle says.
- **On:** send one `general-purpose` agent that loads `superpowers:systematic-debugging` (cause first), `superpowers:test-driven-development` (failing test first, then the fix, then revert the fix to confirm the test fails again, restore), `superpowers:verification-before-completion`, and its own diff review (`superpowers:requesting-code-review`). Brief per section 4, plus: read `RULES.md`, `MEMORY.md` and the policies; grep the `DECISIONS.md` Index and the `Q-` lines before changing anything that looks like a gap; respect protected areas and the test-database rules; no commit or push; never write the depot or the system docs. It returns what changed, the tests, and anything that conflicts with a `D-n` or `Q-n`.
- **After it returns:** Douglas still reviews (verdict, mutation checks, browser), then `sof archive` or `/update-docs` as usual; you update `MEMORY.md` and `DECISIONS.md` once the user approves. Ship only on the user's word (section 7).
- **Plugin missing:** if the four skills above are not available, say so and use light mode; never install the plugin yourself (the user installs it).
- **Conflicts:** `CLAUDE.md`, the project's `RULES.md` and these orders win over any superpowers rule, including its "invoke a skill first" text. If a project's `RULES.md` says something different about superpowers, the project wins.
