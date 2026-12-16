// Spirit of Fire: where you left off, recorded at zero token cost.
//
// Runs as the SessionEnd hook (Claude Code gives SessionEnd hooks about 1.5 seconds and lets them do
// nothing but run a command), so it only records facts: date, branch, last commit, uncommitted files,
// the active plan's next unticked step and open task files. It adds them to the top of
// NOTEBOOK_HISTORY.md next to the notebook and keeps the newest 20 entries. Nothing is ever replaced.
//
//   node .claude/hooks/session-snapshot.mjs                  (SessionEnd hook; reads the hook input)
//   node .claude/hooks/session-snapshot.mjs --save-notebook  (before Cutter rewrites NOTEBOOK.md: the
//                                                             current notebook goes into the history)
//
// The history file sits outside the repository in a global depot (the branch's folder), and is listed
// in .gitignore for a depot inside the project, so it never shows up as a change in git.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { resolveDepot } from './depot.mjs';

const KEEP = 20;
const saveNotebook = process.argv.includes('--save-notebook');

let input = {};
if (!saveNotebook && !process.stdin.isTTY) {
  try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { input = {}; }
}
const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();

const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

function git(args) {
  try {
    return execFileSync('git', args, { cwd: root, timeout: 400, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
}

// Split a history file into its "## " entries (newest first) and keep the header above them.
function readHistory(path) {
  const text = existsSync(path) ? readFileSync(path, 'utf8') : '';
  const parts = text.split(/^(?=## )/m);
  const head = parts.length && !parts[0].startsWith('## ') ? parts.shift() : '';
  return {
    head: head.trim() || '# Notebook history (newest first)\n\nWritten by `.claude/hooks/session-snapshot.mjs`: one entry when a session ends, and the old notebook before Cutter rewrites it. The newest 20 entries are kept. Not committed.',
    entries: parts.map((p) => p.trim()).filter(Boolean),
  };
}

function writeHistory(path, history, entry) {
  const entries = [entry.trim(), ...history.entries].slice(0, KEEP);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${history.head}\n\n${entries.join('\n\n')}\n`);
}

// The facts of an entry without its heading, to skip a session that changed nothing.
const body = (entry) => entry.split(/\r?\n/).slice(1).filter((l) => !/^- Session end:/.test(l)).join('\n').trim();

try {
  const depot = resolveDepot(root);
  if (depot.mode === 'global' && !depot.exists) process.exit(0); // no depot installed: nothing to record
  const notebook = depot.files.notebook;
  const historyPath = join(dirname(notebook), 'NOTEBOOK_HISTORY.md');
  const history = readHistory(historyPath);

  if (saveNotebook) {
    if (!existsSync(notebook)) {
      console.log('session-snapshot: no NOTEBOOK.md yet; nothing to save.');
      process.exit(0);
    }
    const old = readFileSync(notebook, 'utf8').replace(/^# .*\r?\n/, '').replace(/^## /gm, '### ').trim();
    if (!old || /Nothing yet\.[\s\S]*Nothing open\./.test(old)) {
      console.log('session-snapshot: the notebook is still the empty template; nothing to save.');
      process.exit(0);
    }
    writeHistory(historyPath, history, `## ${stamp} · previous notebook\n${old}`);
    console.log(`session-snapshot: previous notebook saved to ${historyPath}. Now rewrite NOTEBOOK.md.`);
    process.exit(0);
  }

  const lines = [];
  const branch = git(['branch', '--show-current']) || depot.branch.name || '?';
  const last = git(['log', '-1', '--format=%h %s (%cs)']);
  lines.push(`- Last commit: ${last || 'none'}`);
  const status = git(['status', '--porcelain']).split(/\r?\n/).filter(Boolean).map((l) => l.slice(3));
  lines.push(status.length ? `- Uncommitted: ${status.length} file${status.length === 1 ? '' : 's'} (${status.slice(0, 8).join(', ')}${status.length > 8 ? ', ...' : ''})` : '- Uncommitted: none');

  // Active plans on this branch, with their first unticked step.
  const specs = depot.mode === 'global' ? join(depot.branchDir, 'specs') : join(root, '.agents', 'specs');
  if (existsSync(specs)) {
    for (const e of readdirSync(specs, { withFileTypes: true })) {
      const p = join(specs, e.name, 'plan.md');
      if (!e.isDirectory() || !existsSync(p)) continue;
      const text = readFileSync(p, 'utf8');
      if (!/^### TASK-\d+/m.test(text) || !/^\*\*Status:\*\*\s*active\b/mi.test(text)) continue;
      const b = (text.match(/^\*\*Branch:\*\*\s*`?([^`\s]+)/mi) || [])[1];
      if (b && b !== branch) continue;
      let task = '';
      let step = 'all steps ticked (final review or sof archive next)';
      for (const line of text.split(/\r?\n/)) {
        const t = line.match(/^### (TASK-\d+)/);
        if (t) task = t[1];
        if (/^\s*- \[ \]/.test(line)) { step = `${task}: ${line.trim().slice(6, 120)}`; break; }
      }
      lines.push(`- Active plan: specs/${e.name}/plan.md. Next: ${step}`);
    }
  }

  // Open task files (light-mode quick tasks, or task files from before v0.7.4).
  const tasks = depot.mode === 'global' ? join(depot.branchDir, 'tasks') : join(root, '.agents', 'tasks');
  if (existsSync(tasks)) {
    const open = readdirSync(tasks).filter((n) => n.endsWith('.md'));
    if (open.length) lines.push(`- Open task files: ${open.slice(0, 5).join(', ')}${open.length > 5 ? ', ...' : ''}`);
  }
  if (input.reason) lines.push(`- Session end: ${input.reason}`);

  const entry = `## ${stamp} · ${branch}\n${lines.join('\n')}`;
  if (history.entries.length && history.entries[0].startsWith('## ') && !/previous notebook/.test(history.entries[0].split('\n')[0]) && body(history.entries[0]) === body(entry)) {
    process.exit(0); // nothing changed since the last snapshot
  }
  writeHistory(historyPath, history, entry);
} catch {
  // never fail or slow down the end of a session
}
process.exit(0);
