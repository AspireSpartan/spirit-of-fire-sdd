// Spirit of Fire: Isabel's write guard (PreToolUse hook in isabel.md, runs only for Isabel).
// Isabel keeps the system docs. She may write .md files directly in a system folder
// (<project>/.agents/system/ or ~/.claude/spirit-of-fire/<project>/system/) and nothing else.
// Every shell command is blocked.
// Exit 2 = block (the reason on stderr is shown to Isabel). Exit 0 = allow.
// If this file is missing, the hook command in isabel.md ends in "|| exit 2", so it blocks.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';

const block = (msg) => { console.error(`Isabel guard: ${msg}`); process.exit(2); };
let input;
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { block('could not read the tool call'); }
const tool = input?.tool_name || '';
const args = input?.tool_input || {};
const norm = (p) => String(p).replace(/\\/g, '/').replace(/^~(?=\/)/, homedir().replace(/\\/g, '/')).toLowerCase();

if (tool === 'Bash' || tool === 'PowerShell') block('you have no shell; read with Read, Grep and Glob');

if (tool === 'Write' || tool === 'Edit' || tool === 'MultiEdit' || tool === 'NotebookEdit') {
  const p = norm(args.file_path || args.notebook_path || '');
  const inSystem = /\/\.agents\/system\/[a-z0-9_-]+\.md$/.test(p) || /\/\.claude\/spirit-of-fire\/[^/]+\/system\/[a-z0-9_-]+\.md$/.test(p);
  if (inSystem && !p.split('/').includes('..')) process.exit(0);
  block(`you may only write .md files in the system folder, not ${args.file_path || args.notebook_path}`);
}

process.exit(0);
