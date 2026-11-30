// Spirit of Fire: docs reminder (UserPromptSubmit hook), the system-docs cousin of the notebook reminder.
// When a task has been approved (its file moved to the archive) and Isabel has not applied it
// to the system docs yet, Cpt. Cutter is told once to offer to archive it (sof archive; Isabel only for conflicts).
// The first prompt of a session only records what is already unsynced (the session brief has
// reported that); after that it reminds again each time a newly approved task appears.
// It only reminds; sof archive runs only on the user's yes (or as the last step of an auto chain).
// Turn it off with "docsReminder": false in .claude/spirit-of-fire.json.
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { resolveDepot } from './depot.mjs';
import { systemStatus, taskList } from './system-docs.mjs';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();

try {
  const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
  const session = String(input.session_id || 'unknown').replace(/[^\w-]/g, '');

  const configPath = join(root, '.claude', 'spirit-of-fire.json');
  if (existsSync(configPath) && JSON.parse(readFileSync(configPath, 'utf8')).docsReminder === false) process.exit(0);

  const status = systemStatus(resolveDepot(root));
  if (!status.exists) process.exit(0); // no system docs yet: the session brief offers the seed

  const stateDir = join(root, '.claude', '.state');
  const marker = join(stateDir, `docs-reminded-${session}`);
  const first = !existsSync(marker);
  const seen = first ? [] : JSON.parse(readFileSync(marker, 'utf8') || '[]');
  mkdirSync(stateDir, { recursive: true });
  writeFileSync(marker, JSON.stringify([...new Set([...seen, ...status.unsynced])]));
  if (first) process.exit(0);

  const fresh = status.unsynced.filter((n) => !seen.includes(n));
  if (!fresh.length) process.exit(0);

  console.log(
    `DOCS REMINDER: newly approved and not yet in the system docs: ${taskList(fresh)}` +
      (status.unsynced.length > fresh.length ? ` (${status.unsynced.length} unsynced in all)` : '') + '. ' +
      'Cpt. Cutter: after answering, ask the user once: "' + taskList(fresh) +
      ' was approved. Archive it now? (applies its Doc deltas to the system docs with a script, no agent)". ' +
      'On a yes run: node .claude/hooks/sof.mjs archive. Send Isabel only for the lines it prints under "For Isabel" (update-docs skill).'
  );
} catch {
  // never block the user's prompt
}
process.exit(0);
