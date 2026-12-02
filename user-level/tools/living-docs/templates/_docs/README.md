# Spirit of Fire: living docs (global)

Lives in `~/.claude/spirit-of-fire/_docs/`, outside every project, so any project and any device that has `~/.claude/spirit-of-fire/` sees the same docs. Copy the whole `spirit-of-fire` folder to move them. (The leading `_` keeps this folder apart from the project depots next to it.)

**Living:** edit these whenever you customize or upgrade Spirit of Fire, and add a line to `CHANGELOG.md`. Cutter edits them only on your word and shows the change first. The installer never overwrites them: it only creates missing files, adds rows and lines that are not there yet, updates the **Current version** line below, and refreshes the generated block in `HOW_IT_WORKS.md`.

| File | What it answers |
|---|---|
| `HOW_IT_WORKS.md` | The crew, modes, verbs, hooks, skills and depot layout, as installed on this computer |
| `CUSTOMIZATIONS.md` | What you changed from stock, and why (with your decision IDs) |
| `NEW_DEVICE_SETUP.md` | What lives where, and how to bring another device to the same setup |
| `CHANGELOG.md` | Dated log of upgrades and customizations; compare it between devices |

**Current version:** {{VERSION}} + superpowers TDD path. Last updated {{DATE}}.
