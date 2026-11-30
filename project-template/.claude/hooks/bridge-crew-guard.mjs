// Spirit of Fire: the Bridge Crew's guard (PreToolUse hook in bridge-crew.md, runs only for the Bridge Crew).
// The Bridge Crew measure usage, so they must stay cheap and must not change anything:
//   - their shell runs one script only: node <project>/.claude/hooks/usage-report.mjs [options]
//     (no pipes, redirects, chaining or variables; only the options the report understands);
//   - they may write only findings.md inside a usage report folder (<depot>/usage/<run>/findings.md);
//   - they may not Read the raw session logs (*.jsonl): they are large, and the script already read them.
// Exit 2 = block (the reason on stderr is shown to the Bridge Crew). Exit 0 = allow.
// If this file is missing, the hook command in bridge-crew.md ends in "|| exit 2", so it blocks.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const block = (msg) => { console.error(`Bridge Crew guard: ${msg}`); process.exit(2); };
let input;
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { block('could not read the tool call'); }
const tool = input?.tool_name || '';
const args = input?.tool_input || {};
const norm = (p) => String(p).replace(/\\/g, '/').replace(/^~(?=\/)/, homedir().replace(/\\/g, '/')).replace(/\/+/g, '/').toLowerCase();

if (tool === 'Read') {
  if (/\.jsonl$/i.test(String(args.file_path || ''))) block('do not read the raw session logs; run the report script and read its summary.json');
  process.exit(0);
}

if (tool === 'Write' || tool === 'Edit' || tool === 'MultiEdit' || tool === 'NotebookEdit') {
  const p = norm(args.file_path || args.notebook_path || '');
  const ok = /\/\.agents\/usage\/[a-z0-9._-]+\/findings\.md$/.test(p) || /\/\.claude\/spirit-of-fire\/[^/]+\/usage\/[a-z0-9._-]+\/findings\.md$/.test(p);
  if (ok && !p.split('/').includes('..')) process.exit(0);
  block(`you may only write findings.md in a usage report folder, not ${args.file_path || args.notebook_path}`);
}

if (tool === 'Bash' || tool === 'PowerShell') {
  const cmd = String(args.command || '').trim();
  if (/[;&|<>`$()\r\n*?!{}]/.test(cmd)) block('only the report command is allowed (no pipes, redirects, chaining or variables)');
  // split on spaces, keeping "quoted values" together (Windows paths can have spaces)
  const parts = [...cmd.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
  if (!/^node(\.exe)?$/i.test(parts[0] || '')) block('only "node .claude/hooks/usage-report.mjs [options]" is allowed');
  const script = norm(parts[1] || '');
  const allowed = ['.claude/hooks/usage-report.mjs', './.claude/hooks/usage-report.mjs'];
  if (process.env.CLAUDE_PROJECT_DIR) allowed.push(norm(join(process.env.CLAUDE_PROJECT_DIR, '.claude', 'hooks', 'usage-report.mjs')));
  if (!allowed.includes(script)) block(`the script must be .claude/hooks/usage-report.mjs in this project, not ${parts[1]}`);
  const flags = new Set(['--last', '--pdf', '--help']);
  const valued = {
    '--session': /^[A-Za-z0-9,-]+$/,
    '--sessions': /^[A-Za-z0-9,-]+$/,
    '--since': /^\d{4}-\d{2}-\d{2}$/,
    '--until': /^\d{4}-\d{2}-\d{2}$/,
    '--label': /^[A-Za-z0-9._-]{1,60}$/,
    '--top': /^\d{1,3}$/,
    '--baseline': /^[^"'\s].*$|^.+$/,
    '--render': /\/usage\/[A-Za-z0-9._-]+\/?$/,
    '--project': /^.+$/,
  };
  for (let i = 2; i < parts.length; i++) {
    const a = parts[i];
    if (flags.has(a)) continue;
    if (!(a in valued)) block(`option ${a} is not allowed (allowed: --last, --pdf, ${Object.keys(valued).join(', ')})`);
    const v = parts[++i];
    if (v === undefined || v.startsWith('--')) block(`${a} needs a value`);
    const test = a === '--render' ? norm(v) : v;
    if (!valued[a].test(test)) block(`bad value for ${a}: ${v}`);
    if ((a === '--baseline' || a === '--render') && norm(v).split('/').includes('..')) block(`${a} may not use ..`);
  }
  process.exit(0);
}

process.exit(0);
