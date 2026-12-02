# Your customizations (changes from stock Spirit of Fire)

Add a row (and a `CHANGELOG.md` line) for every change you make to the framework itself. Project-specific rules stay in that project's `RULES.md`; only things that change the framework belong here. The **Decision** column is for your own record, for example the `D-n` in the project where you decided it.

| Date | Change | Where it lives | Decision |
|---|---|---|---|

## Adding a project-level record (optional)
The superpowers rule is global. If you also want a project to record it, add your own entry to that project's `DECISIONS.md` (next free `D-n`) and, if you like, one bullet under "SDD flow" in its `RULES.md`. A project's `RULES.md` wins over the global file when the two disagree.

## Known quirks
- The superpowers plugin's session-start hook loads its "invoke a skill first" text every session, even while the toggle is off. It does not switch the path on, and the installer cannot change it (it belongs to the plugin).
- `.bak-<date-time>` files are upgrade backups; delete them once the upgrade is confirmed.
