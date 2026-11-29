// Spirit of Fire: Anders' shell guard (PreToolUse hook in anders.md, runs only for Anders).
// Anders reads skills that may be hostile, so her shell may run exactly one command:
//   node <.claude>/tools/skillspector/scan-skill.mjs <name> <research folder>/<name>-skillspector.json
// and Write may only create .md reports in a research folder. Everything else is blocked.
// Exit 2 = block (the reason on stderr is shown to Anders). Exit 0 = allow.
// If this file is missing, the hook command in anders.md ends in "|| exit 2", so it blocks.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const block = (msg) => { console.error(`Anders guard: ${msg}`); process.exit(2); };
let input;
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { block('could not read the tool call'); }
const tool = input?.tool_name || '';
const args = input?.tool_input || {};
const norm = (p) => String(p).replace(/\\/g, '/').replace(/^~(?=\/)/, homedir().replace(/\\/g, '/')).toLowerCase();

if (tool === 'Write' || tool === 'Edit') {
  const p = norm(args.file_path || '');
  if (/\/research\/[^/]+\.md$/.test(p) && !p.includes('/.claude/tools/') && !p.includes('/.claude/hooks/') && !p.includes('/.claude/agents/') && !p.includes('/.claude/skills/')) process.exit(0);
  block(`you may only write your .md report in the research folder, not ${args.file_path}`);
}

if (tool === 'Bash' || tool === 'PowerShell') {
  const cmd = String(args.command || '').trim();
  if (/[;&|<>`$()"'\r\n*?]/.test(cmd)) block('only the scan command is allowed (no quotes, pipes, redirects or variables)');
  const parts = cmd.split(/\s+/);
  if (parts.length !== 4 || !/^node(\.exe)?$/i.test(parts[0])) block('only "node <scan-skill.mjs> <name> <report path>" is allowed');
  const allowed = [join(homedir(), '.claude', 'tools', 'skillspector', 'scan-skill.mjs')];
  if (process.env.CLAUDE_PROJECT_DIR) allowed.push(join(process.env.CLAUDE_PROJECT_DIR, '.claude', 'tools', 'skillspector', 'scan-skill.mjs'));
  if (!allowed.map(norm).includes(norm(parts[1]))) block(`the script must be one of: ${allowed.join(' or ')}`);
  if (!/^[A-Za-z0-9._-]+$/.test(parts[2])) block('the name may only use letters, digits, . _ -');
  if (!/\/research\/[A-Za-z0-9._-]+-skillspector\.json$/.test(norm(parts[3]))) block('the report must be <research folder>/<name>-skillspector.json');
  process.exit(0);
}

process.exit(0);
