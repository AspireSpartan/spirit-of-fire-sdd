# Third-party notices

Spirit of Fire SDD is MIT licensed (see `LICENSE`). It includes or adapts the following third-party work.

## heydamir/unslop: `unslop` skill
- Source: https://github.com/heydamir/unslop, `skills/unslop/`, commit `620163eedb3529d9cd23a3994ed8d287d06f760d`. Created by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)).
- License: Creative Commons Attribution 4.0 International (CC BY 4.0). A copy is in `licenses/CC-BY-4.0-heydamir-unslop.txt`.
- Files: `user-level/skills/unslop/SKILL.md` and `references/` (`signs.md`, `tokens.md`, `visuals.md`, `effects.md`, `rtl.md`, `refs.md`), a **modified** copy (v0.6.1):
  - Added: a new front matter description and an "In Spirit of Fire" section (who loads it and when, what wins over it, scope, no waiting for the user, token budget, the Result line).
  - Changed: step 4 no longer stops to wait for the user; `refs.md` describes the reference images instead of linking them.
  - Left out: the live-site snapshot and screenshot modes, the story video section, `scripts/` (`snapshot.mjs`, `story.mjs`, `story-path.mjs`), `agents/openai.yaml`, the reference images, examples and tests.
- The author credit lines in each file are kept, as the license asks.

## vercel-labs/skills: `find-skills`
- Files: `user-level/skills/find-skills/SKILL.md` (modified copy).
- License: MIT, (c) 2026 Vercel, Inc. See `user-level/skills/find-skills/LICENSE`.

## anthropics/knowledge-work-plugins: engineering `code-review` and `testing-strategy`
- Source: https://github.com/anthropics/knowledge-work-plugins, `engineering/skills/code-review/SKILL.md` and `engineering/skills/testing-strategy/SKILL.md`, commit `e91a134584eb798bac7fb0379358006a2b63b965`.
- License: Apache License 2.0. A copy is in `licenses/Apache-2.0-anthropics-knowledge-work-plugins.txt` (the license text only; the upstream file has unrelated lines after the license, which are left out).
- What was adapted (v0.5.1), rewritten in Spirit of Fire's own words and shortened:
  - `user-level/skills/sdd-review/SKILL.md`: the review dimensions (security, performance, correctness, maintainability) as a pass over the changed lines in step 2.6; an area tag on each finding; a "Looks good" line in the verdict.
  - `user-level/skills/sdd-plan/SKILL.md` and `templates/plan.md`: the testing pyramid as each plan task's failing-test-first steps (before v0.7.4: the spec's **Test plan** and the task file's **Tests to write**).
  - `user-level/skills/sdd-code/SKILL.md`: the Coder writes the task's **Tests to write** at the level named.
- Each changed skill carries a comment under its front matter naming the source. No other files from that repository are included.

## DietrichGebert/ponytail: `ponytail` skill
- Source: https://github.com/DietrichGebert/ponytail, `skills/ponytail/SKILL.md`, commit `96608e078b2d5ea607c5c3b8b5a54d1c1fba6846`.
- License: MIT, Copyright (c) 2026 DietrichGebert. A copy is in `licenses/MIT-DietrichGebert-ponytail.txt`.
- What was adapted (v0.5.2), rewritten in Spirit of Fire's own words and shortened:
  - `user-level/skills/sdd-code/SKILL.md` step 3: the "smallest complete change" ladder, the rules on wrappers, deletion, root-cause fixes, moved code and `shortcut:` comments, and the "never cut" list. Its levels (lite, full, ultra), session mode, reply footer and its own test rule are left out; the task's **Tests to write** (v0.5.1) govern tests.
  - `user-level/skills/sdd-review/SKILL.md` step 2.6: "code the task did not ask for" as a maintainability finding.
- `sdd-code` carries a comment under its front matter naming the source. No other files from that repository are included.

## davila7/claude-code-templates: `debugger` and `code-reviewer` agents
- Source: https://github.com/davila7/claude-code-templates (catalog at https://www.aitmpl.com/agents/), `cli-tool/components/agents/development-tools/debugger.md` and `cli-tool/components/agents/development-tools/code-reviewer.md`, commit `0a0dadb81dcd0b27802f9695a9a80b2864066062`.
- License: MIT, Copyright (c) 2025 Daniel (San) Ávila. A copy is in `licenses/MIT-davila7-claude-code-templates.txt`.
- What was adapted (v0.6.3), rewritten in Spirit of Fire's own words and cut down for light mode:
  - `user-level/agents/marines.md`: the debugger's working order (reproduce, observed versus expected, the cheapest experiment first, the smallest fix). Left out: the tool list, examples, hypothesis tables and knowledge-transfer parts.
  - `user-level/agents/pelican.md`: the code reviewer's diff-first reading, the changed-lines checklist (security, error handling, tests, performance) and a one-line finding format with severity. Left out: the language-specific sections, automated dependency audits, design-pattern and quality lists, and the merge recommendation.
- Each agent file carries a comment under its front matter naming the source. No other files from that repository are included.

## Fission-AI/OpenSpec: ideas only (v0.7)
- Source: https://github.com/Fission-AI/OpenSpec (https://openspec.dev). License: MIT.
- **No code or text was copied.** Four ideas were reimplemented in Spirit of Fire's own words and code:
  - the propose / apply / archive workflow with an explore step before it (`user-level/skills/sof/SKILL.md`, `CPT_CUTTER.md` section 0);
  - spec deltas as ADDED / MODIFIED / REMOVED requirements with WHEN / THEN scenarios (the **Doc deltas** block in `user-level/skills/sdd-plan/templates/plan.md`; SETTLED is Spirit of Fire's own);
  - a small CLI that validates change files and merges deltas into the living specs on archive (`project-template/.claude/hooks/sof.mjs`, written from scratch for Spirit of Fire's system docs).
- Because nothing was copied, no license file is included; this entry is an acknowledgement.
