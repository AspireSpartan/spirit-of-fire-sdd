# Bringing another device to the same setup

**Easiest:** clone the Spirit of Fire repository on the new device and run the installer (`install.ps1` on Windows, `./install.sh` on macOS or Linux) with the same answers as on this device. Then copy the folders git does not carry (below). This page is the manual fallback and the checklist.

## What lives where

| What | Where | How it gets to another device |
|---|---|---|
| Cutter's orders, hooks, settings | each project: `CLAUDE.md`, `.claude/` | git (committed with the project) |
| Project depot, if in the project | each project: `.agents/` | git if committed; by hand if ignored |
| Global depots | `~/.claude/spirit-of-fire/<project>/` | by hand (or make the folder its own private git repo) |
| These living docs and the superpowers rule | `~/.claude/spirit-of-fire/_docs/`, `~/.claude/spirit-of-fire/SUPERPOWERS.md` | by hand with the `spirit-of-fire` folder, or the installer |
| The crew and skills (global install) | `~/.claude/agents/`, `~/.claude/skills/` | the installer |
| Browser-check harness | `~/.claude/tools/pw-harness/` | the installer (asks) |
| The superpowers plugin | Claude Code's plugin folder | install the plugin yourself in Claude Code |
| The import line | `~/.claude/CLAUDE.md` | the installer (asks), or add `@~/.claude/spirit-of-fire/SUPERPOWERS.md` by hand |
| Each project's `.env` and test database | each project | by hand; never copy a real UAT or production database |

## Checklist
1. Install Node.js (the hooks need it) and Claude Code.
2. Clone the repository and run the installer.
3. Copy `~/.claude/spirit-of-fire/` from the old device (global depots, `_docs`, `SUPERPOWERS.md`). The installer never overwrites what you copied.
4. Install the superpowers plugin if you use the superpowers path.
5. In each project: check `.claude/spirit-of-fire.json` and the paths in `.agents/supply/BROWSER_CHECKS.md` and `RULES.md`; folders and ports often differ between devices.

## Check the copy
- Compare `CHANGELOG.md` on both devices: the newest lines should match.
- In a project, run `node .claude/hooks/depot.mjs`: it prints where the depot is.
- Start a session: the first reply should be the three-line status from the session brief.
