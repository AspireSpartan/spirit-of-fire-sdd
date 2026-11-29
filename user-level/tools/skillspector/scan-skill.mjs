// Spirit of Fire: the one command Anders' shell may run (see SKILLSPECTOR.md).
// Usage: node <this file> <name> <report path>
// Runs the pinned SkillSpector on %USERPROFILE%\skill-quarantine\<name>.zip with --no-llm,
// the same way as the guide's PowerShell scan command, and writes the JSON to <report path>.
// It refuses anything else: other names, paths with spaces, a report outside a research
// folder, a SkillSpector checkout that is not the pinned commit.
import { existsSync, openSync, closeSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join, dirname, basename } from 'node:path';

const PINNED = 'c323ad4c43e3c8f2de051572cc25b2711d11e648';
const stop = (msg) => { console.error(`scan-skill: ${msg}`); process.exit(2); };

const [name, out] = process.argv.slice(2);
if (process.argv.length !== 4) stop('usage: node scan-skill.mjs <name> <report path>');
if (!/^[A-Za-z0-9._-]+$/.test(name) || name.includes('..')) stop('name may only use letters, digits, . _ -');
if (/\s/.test(out)) stop('the report path has a space; paths must have no spaces');
if (basename(out) !== `${name}-skillspector.json`) stop(`the report file must be named ${name}-skillspector.json`);
if (basename(dirname(out)).toLowerCase() !== 'research') stop('the report must go in a research folder');
if (!existsSync(dirname(out))) stop(`folder not found: ${dirname(out)}`);

const tool = join(process.env.LOCALAPPDATA || '', 'Tools', 'SkillSpector');
const exe = join(tool, '.venv', 'Scripts', 'skillspector.exe');
const zip = join(homedir(), 'skill-quarantine', `${name}.zip`);
if (/\s/.test(exe) || /\s/.test(zip)) stop('the tool or quarantine path has a space; paths must have no spaces');
if (!existsSync(exe)) stop(`SkillSpector is not installed at ${exe}; ask the user to install it by the guide`);
if (!existsSync(zip)) stop(`not found: ${zip}; Cutter downloads the commit there first`);

const head = spawnSync('git', ['-C', tool, 'rev-parse', 'HEAD'], { encoding: 'utf8', shell: false });
if (head.status !== 0 || head.stdout.trim() !== PINNED) stop(`SkillSpector checkout is not the pinned commit ${PINNED}; do not scan, tell the user`);

// Same environment as the guide: tracing off, no AI provider keys.
const drop = ['OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'LANGSMITH_API_KEY', 'LANGCHAIN_API_KEY', 'SKILLSPECTOR_PROVIDER'];
const env = {};
for (const [k, v] of Object.entries(process.env)) if (!drop.includes(k.toUpperCase())) env[k] = v;
env.LANGSMITH_TRACING = 'false';
env.LANGCHAIN_TRACING_V2 = 'false';

// Output is redirected to the file, because --output does not work on Windows.
const fd = openSync(out, 'w');
const run = spawnSync(exe, ['scan', zip, '--no-llm', '--format', 'json', '--fail-on-incomplete'], { env, stdio: ['ignore', fd, 'inherit'], shell: false });
closeSync(fd);
const code = run.status ?? 2;
const meaning = { 0: 'no gate fired (NOT "safe")', 1: 'score over 50 or incomplete', 2: 'error' }[code] || 'unknown';
console.log(`exit code ${code}: ${meaning}. Report: ${out}`);
process.exit(0);
