// Spirit of Fire: usage report (no packages to install; the PDF uses the browser-check harness if present).
// Reads Claude Code's own session logs (~/.claude/projects/<project>/*.jsonl, subagent logs included)
// and the depot's task files, works out where the tokens went (which unit, which mission, which file or
// command), and writes a report you can study or keep as evidence:
//
//   <depot>/usage/<date>-<label>/report.html   the report (open in a browser; "Save as PDF" button)
//   <depot>/usage/<date>-<label>/usage.xlsx    the same tables in Excel
//   <depot>/usage/<date>-<label>/missions.csv, items.csv, tasks.csv
//   <depot>/usage/<date>-<label>/summary.json  compact numbers (the only file the Bridge Crew read; items.json has every item)
//   <depot>/usage/<date>-<label>/report.pdf    with --pdf, when the Playwright harness is installed
//
// Usage:
//   node .claude/hooks/usage-report.mjs                       every session of this project
//   node .claude/hooks/usage-report.mjs --last                the latest session and its agents
//   node .claude/hooks/usage-report.mjs --session <id>[,<id>] chosen sessions (ids from a previous report)
//   node .claude/hooks/usage-report.mjs --since 2026-11-01 --until 2026-11-30
//   node .claude/hooks/usage-report.mjs --label sdd-run1 --baseline <folder of another report>
//   node .claude/hooks/usage-report.mjs --project <path>      another folder's sessions (a plain-Claude worktree)
//   node .claude/hooks/usage-report.mjs --render <report folder>   rebuild html/xlsx/pdf from summary.json + findings.md
//   add --pdf for a PDF, --top <n> for more heavy items (default 25)
//
// Numbers are counted from the "usage" record of every model call in the logs. Which file or command
// caused them is ESTIMATED: the growth of the context between two calls is split over the tool results that
// arrived in between, and each result is charged for every later call that re-sent it. See "How this was
// counted" in the report. Commands are shortened and obvious secrets are masked; nothing else leaves the logs.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, basename, resolve, sep } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const HERE = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------- arguments and settings
function parseArgs(argv) {
  const o = { top: 25 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--last') o.last = true;
    else if (a === '--pdf') o.pdf = true;
    else if (a === '--session' || a === '--sessions') o.sessions = String(next() || '').split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--since') o.since = next();
    else if (a === '--until') o.until = next();
    else if (a === '--label') o.label = next();
    else if (a === '--baseline') o.baseline = next();
    else if (a === '--project') o.project = next();
    else if (a === '--logs') o.logs = next();
    else if (a === '--out') o.out = next();
    else if (a === '--render') o.render = next();
    else if (a === '--top') o.top = Math.max(5, Number(next()) || 25);
    else if (a === '--help' || a === '-h') o.help = true;
    else { console.error(`Unknown option: ${a} (see --help)`); process.exit(1); }
  }
  return o;
}
const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\nimport ')[0].replace(/^\/\/ ?/gm, ''));
  process.exit(0);
}

const projectRoot = resolve(opts.project || process.env.CLAUDE_PROJECT_DIR || process.cwd());
const ownRoot = resolve(process.env.CLAUDE_PROJECT_DIR || process.cwd());

const DEFAULT_SETTINGS = {
  // Relative weights to turn token types into "weighted units" (input-token equivalents).
  // These follow the usual price ratios (cache write 1.25x input, cache read 0.1x, output 5x);
  // check Anthropic's current pricing and change them in .claude/usage-report.json if they differ.
  weights: { input: 1, cache_write: 1.25, cache_read: 0.1, output: 5 },
  // Optional per-model multipliers, matched by part of the model id, e.g. { "haiku": 0.2, "opus": 1.7 }.
  modelWeights: {},
};
function loadSettings() {
  const p = join(ownRoot, '.claude', 'usage-report.json');
  if (!existsSync(p)) return DEFAULT_SETTINGS;
  try {
    const s = JSON.parse(readFileSync(p, 'utf8'));
    return { weights: { ...DEFAULT_SETTINGS.weights, ...(s.weights || {}) }, modelWeights: s.modelWeights || {} };
  } catch {
    console.error('Could not read .claude/usage-report.json; using the default weights.');
    return DEFAULT_SETTINGS;
  }
}
const settings = loadSettings();

// ---------------------------------------------------------------- depot
async function findDepot(root) {
  try {
    const { resolveDepot } = await import(pathToFileURL(join(HERE, 'depot.mjs')).href);
    const d = resolveDepot(root);
    return { base: d.base, mode: d.mode };
  } catch {
    return { base: join(root, '.agents'), mode: 'project' };
  }
}

// ---------------------------------------------------------------- small helpers
const n0 = (v) => (Number.isFinite(v) ? v : 0);
const fmt = (v) => Math.round(n0(v)).toLocaleString('en-US');
const pct = (part, whole) => (whole > 0 ? (100 * part) / whole : 0);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slash = (p) => String(p || '').replace(/\\/g, '/');
const sameDir = (a, b) => {
  const x = slash(a).replace(/\/+$/, ''), y = slash(b).replace(/\/+$/, '');
  return process.platform === 'win32' ? x.toLowerCase() === y.toLowerCase() : x === y;
};
const under = (child, parent) => {
  const c = slash(child).toLowerCase(), p = slash(parent).replace(/\/+$/, '').toLowerCase();
  return c === p || c.startsWith(p + '/');
};
function mask(text) {
  return String(text || '')
    .replace(/\b(api[_-]?key|token|secret|password|passwd|pwd|auth(?:orization)?)(\s*[=:]\s*|\s+)("[^"]*"|'[^']*'|\S+)/gi, '$1$2***')
    .replace(/\b(sk|pk|ghp|gho|xox[bpa])[-_][A-Za-z0-9_-]{8,}/g, '***')
    .replace(/Bearer\s+\S+/gi, 'Bearer ***');
}
const short = (s, n = 110) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};
function walk(dir, test, out = [], depth = 0) {
  if (depth > 6 || !existsSync(dir)) return out;
  let entries = [];
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, test, out, depth + 1);
    else if (test(p)) out.push(p);
  }
  return out;
}
const localDate = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const z = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
const localStamp = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const z = (v) => String(v).padStart(2, '0');
  return `${localDate(iso)} ${z(d.getHours())}:${z(d.getMinutes())}`;
};
const minutes = (a, b) => {
  const ms = new Date(b) - new Date(a);
  return Number.isFinite(ms) && ms > 0 ? ms / 60000 : 0;
};

// ---------------------------------------------------------------- where the logs are
function logDirs(root) {
  if (opts.logs) return [resolve(opts.logs)];
  const claudeDir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
  const projects = join(claudeDir, 'projects');
  if (!existsSync(projects)) return [];
  const encoded = root.replace(/[^a-zA-Z0-9]/g, '-');
  const dirs = readdirSync(projects, { withFileTypes: true }).filter((e) => e.isDirectory());
  const hits = dirs.filter((e) => e.name === encoded || e.name.toLowerCase() === encoded.toLowerCase()).map((e) => join(projects, e.name));
  if (hits.length) return hits;
  // Fall back to the cwd recorded in the logs (the folder-name encoding has changed between versions).
  const found = [];
  for (const e of dirs) {
    const dir = join(projects, e.name);
    const first = readdirSync(dir).find((f) => f.endsWith('.jsonl'));
    if (!first) continue;
    const head = readFileSync(join(dir, first), 'utf8').slice(0, 20000);
    const m = head.match(/"cwd":"((?:[^"\\]|\\.)*)"/);
    if (m && under(JSON.parse(`"${m[1]}"`), root)) found.push(dir);
  }
  return found;
}

// ---------------------------------------------------------------- categories
const CATEGORIES = [
  // [name, group, color]
  ['Startup', 'process', '#5B6B7F'],
  ['Depot reads', 'process', '#7A8C5A'],
  ['Skill loads', 'process', '#9A6B8F'],
  ['Specs & tasks', 'process', '#B08A4A'],
  ['Agent reports', 'process', '#4F8A8B'],
  ['Prompts & reminders', 'process', '#8C7A6B'],
  ['Code reading', 'work', '#3E64A8'],
  ['Search', 'work', '#6A8FC7'],
  ['Edits', 'work', '#2F7D5B'],
  ['Tests & gate', 'work', '#C0703A'],
  ['Browser checks', 'work', '#B24A5A'],
  ['Git', 'work', '#6B6F9E'],
  ['Shell (other)', 'work', '#8A8F98'],
  ['Web & MCP', 'work', '#3F8FA8'],
  ['Other tools', 'work', '#A3A7AE'],
  ['Model output', 'output', '#1F2A36'],
];
const CAT = Object.fromEntries(CATEGORIES.map(([name, group, color], i) => [name, { name, group, color, order: i }]));

function categorize(tool, input = {}) {
  const name = String(tool || '');
  if (name === 'Read' || name === 'NotebookRead') {
    const p = slash(input.file_path || input.notebook_path || '');
    if (/\/\.agents\/(supply|system|policies|skills)\/|\/spirit-of-fire\/[^/]+\/(RULES|MEMORY|DECISIONS|BROWSER_CHECKS|NOTEBOOK)\.md$|\/spirit-of-fire\/[^/]+\/(system|policies|memory-archive)\/|CPT_CUTTER\.md$|\/CLAUDE\.md$/i.test(p)) return ['Depot reads', p];
    if (/\/\.agents\/(specs|tasks|research|evidence)\/|\/spirit-of-fire\/[^/]+\/(branches|archive|research)\//i.test(p)) return ['Specs & tasks', p];
    if (/SKILL\.md$|\/skills\/|\/\.claude\/agents\//i.test(p)) return ['Skill loads', p];
    return ['Code reading', p];
  }
  if (name === 'Skill') return ['Skill loads', `skill ${input.skill || input.name || input.command || ''}`];
  if (/^(Grep|Glob|LS)$/.test(name)) return ['Search', `${name} ${input.pattern || input.path || ''}`];
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(name)) return ['Edits', slash(input.file_path || input.notebook_path || '')];
  if (name === 'Task' || name === 'Agent') return ['Agent reports', `${input.subagent_type || 'agent'}: ${input.description || ''}`];
  if (/^(Bash|PowerShell)$/.test(name)) {
    const cmd = String(input.command || '');
    if (/playwright|review-script|pw-harness|smoke\.cjs|chromium|demo-tour|axe-core/i.test(cmd)) return ['Browser checks', cmd];
    if (/usage-report\.mjs|system-docx\.mjs|depot\.mjs|session-brief\.mjs/i.test(cmd)) return ['Depot reads', cmd];
    if (/\b(test|tests|vitest|jest|phpunit|pytest|mocha|pest|lint|eslint|prettier|tsc|typecheck|build|cargo|gradle|mvn|go\s+(test|vet)|artisan\s+test|rspec|dotnet\s+test|ruff|mypy)\b/i.test(cmd)) return ['Tests & gate', cmd];
    if (/^\s*(git|gh)\b/i.test(cmd)) return ['Git', cmd];
    if (/^\s*(cat|type|head|tail|less|more|get-content|sed\s+-n)\b/i.test(cmd)) return ['Code reading', cmd];
    if (/^\s*(grep|rg|find|ls|dir|tree|get-childitem|select-string)\b/i.test(cmd)) return ['Search', cmd];
    return ['Shell (other)', cmd];
  }
  if (/^(WebFetch|WebSearch)$/.test(name) || name.startsWith('mcp__')) return ['Web & MCP', `${name} ${input.url || input.query || ''}`];
  return ['Other tools', name];
}

// ---------------------------------------------------------------- parse the logs
const seenCalls = new Set();

function readLines(file) {
  const out = [];
  let text = '';
  try { text = readFileSync(file, 'utf8'); } catch { return out; }
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try { out.push(JSON.parse(line)); } catch { /* a half-written line */ }
  }
  return out;
}

function splitRuns(file) {
  const lines = readLines(file);
  const isSubFile = /[\\/]subagents[\\/]/.test(file) || /^agent-/.test(basename(file));
  const runs = new Map();
  const counters = new Map();
  for (const l of lines) {
    if (!l || typeof l !== 'object') continue;
    let key;
    if (isSubFile) key = `sub:${file}`;
    else if (l.isSidechain) {
      const s = l.sessionId || 'x';
      if (l.agentId) key = `side:${s}:${l.agentId}`;
      else {
        // older logs: a new sidechain starts at a user message with no parentUuid
        if ((!l.parentUuid && l.type === 'user') || !counters.has(s)) counters.set(s, (counters.get(s) || 0) + 1);
        key = `side:${s}:#${counters.get(s)}`;
      }
    } else key = `main:${l.sessionId || file}`;
    if (!runs.has(key)) runs.set(key, { key, file, sub: isSubFile || !!l.isSidechain, lines: [] });
    runs.get(key).lines.push(l);
  }
  return [...runs.values()].filter((r) => r.lines.some((l) => l.type === 'assistant'));
}

function contentText(c) {
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map((b) => (typeof b === 'string' ? b : b?.text || (b?.type === 'image' ? '[image]' : JSON.stringify(b?.content ?? '')))).join('\n');
  return '';
}
function blockChars(b) {
  if (!b) return 0;
  if (b.type === 'image') return 6000;
  if (b.type === 'tool_result') {
    const c = b.content;
    if (typeof c === 'string') return c.length;
    if (Array.isArray(c)) return c.reduce((s, x) => s + (x?.type === 'image' ? 6000 : String(x?.text ?? JSON.stringify(x)).length), 0);
    return JSON.stringify(c ?? '').length;
  }
  return String(b.text ?? '').length;
}

function buildRun(raw) {
  const calls = [];
  const callById = new Map();
  const toolUses = new Map();
  const agentCalls = [];
  const agentIdByToolUse = new Map();
  let pending = [];
  let firstPrompt = '';
  let start = '', end = '', sessionId = '', agentId = '', cwd = '', branch = '';
  const models = new Map();

  for (const l of raw.lines) {
    if (l.timestamp) { if (!start || l.timestamp < start) start = l.timestamp; if (!end || l.timestamp > end) end = l.timestamp; }
    sessionId ||= l.sessionId || '';
    agentId ||= l.agentId || '';
    cwd ||= l.cwd || '';
    branch ||= l.gitBranch || '';
    const msg = l.message;
    if (l.type === 'assistant' && msg) {
      const id = `${msg.id || l.uuid}|${l.requestId || ''}`;
      let c = callById.get(id);
      if (!c) {
        if (seenCalls.has(id)) { callById.set(id, { skip: true }); continue; }
        seenCalls.add(id);
        c = { id, usage: null, model: msg.model || '', before: pending, ts: l.timestamp || '' };
        pending = [];
        calls.push(c);
        callById.set(id, c);
      }
      if (c.skip) continue;
      if (msg.usage) {
        const u = msg.usage;
        const prev = c.usage || {};
        c.usage = {
          input: n0(u.input_tokens),
          cache_write: n0(u.cache_creation_input_tokens),
          cache_read: n0(u.cache_read_input_tokens),
          output: Math.max(n0(u.output_tokens), n0(prev.output)),
        };
      }
      if (msg.model && msg.model !== '<synthetic>') c.model = msg.model;
      for (const b of Array.isArray(msg.content) ? msg.content : []) {
        if (b?.type === 'tool_use') {
          toolUses.set(b.id, { name: b.name, input: b.input || {} });
          if (b.name === 'Task' || b.name === 'Agent') {
            agentCalls.push({ toolUseId: b.id, type: b.input?.subagent_type || 'general-purpose', prompt: b.input?.prompt || '', description: b.input?.description || '' });
          }
        }
      }
    } else if (l.type === 'user' && msg) {
      const items = [];
      if (typeof msg.content === 'string') items.push({ kind: 'prompt', chars: msg.content.length, text: msg.content, meta: !!l.isMeta });
      else for (const b of Array.isArray(msg.content) ? msg.content : []) {
        if (b?.type === 'tool_result') {
          items.push({ kind: 'tool', toolUseId: b.tool_use_id, chars: blockChars(b) });
          const aid = l.toolUseResult?.agentId;
          if (aid) agentIdByToolUse.set(b.tool_use_id, aid);
        } else items.push({ kind: 'prompt', chars: blockChars(b), text: b?.text || '', meta: !!l.isMeta });
      }
      if (!firstPrompt) {
        const p = items.find((i) => i.kind === 'prompt' && !i.meta && i.text && !/^<(command|local-command|system-reminder)/.test(i.text.trim()));
        if (p) firstPrompt = p.text;
      }
      pending.push(...items);
    }
  }

  // subagent logs live in <session id>/subagents/; the folder name is the parent session
  const fromPath = (slash(raw.file).match(/\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/subagents\//i) || [])[1];
  if (fromPath) sessionId = fromPath;
  if (!agentId) agentId = (basename(raw.file).match(/^agent-([\w-]+)\.jsonl$/) || [])[1] || '';

  const usable = calls.filter((c) => c.usage);
  for (const c of usable) if (c.model) models.set(c.model, (models.get(c.model) || 0) + 1);
  const model = [...models.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';

  // token totals by type, per model
  const byType = { input: 0, cache_write: 0, cache_read: 0, output: 0 };
  const byModel = new Map();
  for (const c of usable) {
    for (const k of Object.keys(byType)) byType[k] += c.usage[k];
    const m = c.model || model || 'unknown';
    if (!byModel.has(m)) byModel.set(m, { input: 0, cache_write: 0, cache_read: 0, output: 0, calls: 0 });
    const t = byModel.get(m);
    for (const k of Object.keys(byType)) t[k] += c.usage[k];
    t.calls++;
  }
  const processed = byType.input + byType.cache_write + byType.cache_read + byType.output;

  // ------------------------------------------------ attribution (see "How this was counted")
  const ctx = usable.map((c) => c.usage.input + c.usage.cache_write + c.usage.cache_read);
  const out = usable.map((c) => c.usage.output);
  const N = usable.length;
  const segStart = new Array(N).fill(0);
  let compactions = 0;
  for (let k = 1; k < N; k++) {
    const drop = ctx[k] < ctx[k - 1] * 0.55 && ctx[k - 1] > 20000;
    if (drop) compactions++;
    segStart[k] = drop ? k : segStart[k - 1];
  }
  const segEnd = new Array(N).fill(N);
  for (let k = N - 1; k >= 0; k--) segEnd[k] = k + 1 < N && segStart[k + 1] === segStart[k] ? segEnd[k + 1] : k + 1;

  const items = [];
  let attributed = 0;
  const add = (category, label, added, times, extra = {}) => {
    const carried = added * times;
    if (carried <= 0) return;
    attributed += carried;
    items.push({ category, label, added, times, carried, ...extra });
  };
  for (let k = 0; k < N; k++) {
    const times = segEnd[k] - k;
    if (segStart[k] === k) {
      add('Startup', k === 0 ? 'system prompt, CLAUDE.md, agent file, brief' : 'context after compaction', ctx[k], times);
      continue;
    }
    const grew = ctx[k] - ctx[k - 1] - out[k - 1];
    if (grew <= 0) continue;
    const before = usable[k].before || [];
    const totalChars = before.reduce((s, i) => s + i.chars, 0);
    if (!before.length || totalChars <= 0) { add('Prompts & reminders', 'hook output, reminders', grew, times); continue; }
    for (const it of before) {
      const share = (grew * it.chars) / totalChars;
      if (it.kind === 'tool') {
        const tu = toolUses.get(it.toolUseId) || { name: 'unknown', input: {} };
        const [cat, label] = categorize(tu.name, tu.input);
        add(cat, label, share, times, { tool: tu.name });
      } else add('Prompts & reminders', it.meta ? 'reminder or command output' : short(it.text, 70) || 'message', share, times);
    }
  }
  for (let k = 0; k < N; k++) {
    const resent = segEnd[k] - (k + 1);
    add('Model output', 'written by the model (incl. thinking)', out[k], 1 + Math.max(0, resent));
  }

  const cats = {};
  for (const it of items) cats[it.category] = (cats[it.category] || 0) + it.carried;

  return {
    key: raw.key, file: raw.file, sub: raw.sub, sessionId, agentId, cwd, branch,
    start, end, minutes: minutes(start, end), model, models: Object.fromEntries(models),
    calls: N, byType, byModel: Object.fromEntries(byModel), processed,
    startup: ctx[0] || 0, peak: Math.max(0, ...ctx), compactions,
    attributed, residual: processed - attributed,
    categories: cats, items, firstPrompt, agentCalls, agentIdByToolUse,
  };
}

function weighted(byType, model) {
  const w = settings.weights;
  let mw = 1;
  for (const [part, v] of Object.entries(settings.modelWeights || {})) if (String(model).toLowerCase().includes(part.toLowerCase())) mw = Number(v) || 1;
  return mw * (byType.input * w.input + byType.cache_write * w.cache_write + byType.cache_read * w.cache_read + byType.output * w.output);
}

// ---------------------------------------------------------------- names, missions, tasks
const NICE = { jerome: 'Jerome', alice: 'Alice', odst: 'ODST', douglas: 'Douglas', anders: 'Anders', isabel: 'Isabel', 'bridge-crew': 'Bridge Crew', serina: 'Bridge Crew', marines: 'Marines', pelican: 'Pelican', explore: 'Explore', 'general-purpose': 'General purpose', plan: 'Plan' };
const nice = (t) => NICE[String(t).toLowerCase()] || String(t).replace(/(^|[-_\s])(\w)/g, (_, a, b) => (a ? ' ' : '') + b.toUpperCase());
const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 300);

function nameRuns(runs) {
  const byPrompt = new Map();
  const byAgentId = new Map();
  for (const r of runs) {
    for (const a of r.agentCalls) {
      byPrompt.set(`${r.sessionId}|${norm(a.prompt)}`, a);
      byPrompt.set(`*|${norm(a.prompt)}`, a);
      const aid = r.agentIdByToolUse.get(a.toolUseId);
      if (aid) byAgentId.set(aid, a);
    }
  }
  for (const r of runs) {
    if (!r.sub) { r.agent = 'Cutter'; r.mission = 'main session'; continue; }
    const fileAgent = (basename(r.file).match(/^agent-([\w-]+)\.jsonl$/) || [])[1];
    const call = byAgentId.get(r.agentId) || (fileAgent && byAgentId.get(fileAgent)) ||
      byPrompt.get(`${r.sessionId}|${norm(r.firstPrompt)}`) || byPrompt.get(`*|${norm(r.firstPrompt)}`);
    if (call) { r.agent = nice(call.type); r.mission = call.description || ''; }
    else {
      const m = r.firstPrompt.match(/\b(Jerome|Alice|ODST|Douglas|Anders|Isabel|Bridge Crew|Serina|Marines|Pelican)\b/i);
      r.agent = m ? nice(m[1]) : 'Subagent';
      r.mission = '';
    }
    const mm = r.firstPrompt.match(/Mission:\s*([^\n]{1,60})/i);
    if (mm && !r.mission) r.mission = mm[1].trim();
  }
  for (const r of runs) r.task = ((r.sub ? r.firstPrompt : '').match(/TASK-(\d+)/i) || [])[0]?.toUpperCase() || '';
}

function parseTasks(depotBase) {
  const files = walk(depotBase, (p) => /TASK-\d+[^\\/]*\.md$/i.test(p) && !/[\\/]evidence[\\/]/i.test(p));
  const tasks = new Map();
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    const id = (basename(f).match(/TASK-\d+/i) || [''])[0].toUpperCase();
    const rel = slash(relative(depotBase, f));
    const status = /quick-fix/i.test(rel) ? 'quick fix' : /(^|\/)archive\//i.test(rel) ? 'approved' : /requires-review\//i.test(rel) ? 'in review' : 'open';
    const effortLine = (text.match(/\*\*Suggested effort:\*\*([^\n]*)/i) || [])[1] || '';
    const effort = /\/\s*medium\s*\//i.test(effortLine) ? '' : ((effortLine.match(/\b(low|medium|high)\b/i) || [])[1] || '').toLowerCase();
    const builtBy = ((text.match(/Built by:\s*\**\s*([A-Za-z][\w ]{0,20}?)\s*(?:[\n*,.(]|$)/i) || [])[1] || '').trim();
    const verdicts = [...text.matchAll(/Verdict:\s*\**\s*(APPROVED|CHANGES REQUESTED)/gi)].map((m) => m[1].toUpperCase());
    const fixes = (text.match(/fixes after review/gi) || []).length;
    const review = text.split(/^##\s+Review\b/im)[1] || '';
    const sev = { High: 0, Medium: 0, Low: 0 };
    for (const line of review.split('\n')) {
      if (!/^\s*([-*|]|\d+\.)/.test(line) || /severity:|^\s*-\s*\[/i.test(line)) continue;
      const m = line.match(/\b(High|Medium|Low)\b/);
      if (m) sev[m[1]]++;
    }
    const ticked = (text.match(/^\s*-\s*\[[xX]\]/gm) || []).length;
    const open = (text.match(/^\s*-\s*\[ \]/gm) || []).length;
    const notRun = (text.match(/Browser:\s*NOT RUN\s*\(([^)]*)\)/i) || [])[1] || '';
    const title = ((text.match(/^#\s+(.+)$/m) || [])[1] || '').replace(/^TASK-\d+\s*[—–-]\s*/i, '').trim();
    const t = {
      id, title, status, effort, builtBy,
      verdict: verdicts.at(-1) || '',
      reviewRounds: Math.max(verdicts.length, fixes ? fixes + 1 : 0),
      high: sev.High, medium: sev.Medium, low: sev.Low,
      boxesTicked: ticked, boxesOpen: open, browser: notRun ? `NOT RUN (${notRun})` : '', file: rel,
    };
    // the same task can exist twice (copied to archive); keep the most advanced one
    const order = { open: 0, 'in review': 1, 'quick fix': 2, approved: 3 };
    if (!tasks.has(id) || order[status] >= order[tasks.get(id).status]) tasks.set(id, t);
  }
  return [...tasks.values()].sort((a, b) => Number(a.id.slice(5)) - Number(b.id.slice(5)));
}

// ---------------------------------------------------------------- build the summary
async function collect() {
  const dirs = logDirs(projectRoot);
  if (!dirs.length) {
    console.error(`No Claude Code session logs found for ${projectRoot}.\nLooked in ${join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'projects')}. Use --logs <folder> to point at them.`);
    process.exit(1);
  }
  const files = dirs.flatMap((d) => walk(d, (p) => p.endsWith('.jsonl'))).sort((a, b) => statSync(a).mtimeMs - statSync(b).mtimeMs);
  let runs = files.flatMap((f) => splitRuns(f)).map(buildRun).filter((r) => r.calls > 0);
  nameRuns(runs);

  // filters: by session (subagents follow their parent session)
  const mains = runs.filter((r) => !r.sub);
  let keep = new Set(mains.map((r) => r.sessionId));
  if (opts.sessions?.length) keep = new Set(mains.filter((r) => opts.sessions.some((s) => r.sessionId.startsWith(s))).map((r) => r.sessionId));
  if (opts.last) {
    const latest = [...mains].sort((a, b) => (a.end < b.end ? 1 : -1))[0];
    keep = new Set(latest ? [latest.sessionId] : []);
  }
  const startOf = new Map(mains.map((r) => [r.sessionId, r.start]));
  runs = runs.filter((r) => {
    if (!keep.has(r.sessionId) && !(r.sub && !startOf.has(r.sessionId) && !opts.sessions && !opts.last)) return false;
    const d = localDate(startOf.get(r.sessionId) || r.start);
    if (opts.since && d < opts.since) return false;
    if (opts.until && d > opts.until) return false;
    return true;
  });
  if (!runs.length) { console.error('No sessions match these filters.'); process.exit(1); }

  const depot = await findDepot(projectRoot);
  const tasks = parseTasks(depot.base);
  return { runs, tasks, depot, logDirs: dirs };
}

function summarize({ runs, tasks, depot, logDirs: dirs }) {
  const total = { input: 0, cache_write: 0, cache_read: 0, output: 0, processed: 0, weighted: 0, calls: 0, attributed: 0 };
  const agents = new Map();
  const models = new Map();
  const categories = {};
  const allItems = [];
  for (const r of runs) {
    r.weighted = Object.entries(r.byModel).reduce((s, [m, t]) => s + weighted(t, m), 0);
    for (const k of ['input', 'cache_write', 'cache_read', 'output']) total[k] += r.byType[k];
    total.processed += r.processed; total.weighted += r.weighted; total.calls += r.calls; total.attributed += r.attributed;
    const a = agents.get(r.agent) || { agent: r.agent, runs: 0, calls: 0, processed: 0, weighted: 0, output: 0, minutes: 0, startup: 0, models: new Set(), categories: {} };
    a.runs++; a.calls += r.calls; a.processed += r.processed; a.weighted += r.weighted; a.output += r.byType.output; a.minutes += r.minutes; a.startup += r.startup;
    if (r.model) a.models.add(r.model);
    for (const [c, v] of Object.entries(r.categories)) { a.categories[c] = (a.categories[c] || 0) + v; categories[c] = (categories[c] || 0) + v; }
    agents.set(r.agent, a);
    for (const [m, t] of Object.entries(r.byModel)) {
      const x = models.get(m) || { model: m, calls: 0, input: 0, cache_write: 0, cache_read: 0, output: 0, processed: 0, weighted: 0 };
      x.calls += t.calls;
      for (const k of ['input', 'cache_write', 'cache_read', 'output']) x[k] += t[k];
      x.processed += t.input + t.cache_write + t.cache_read + t.output;
      x.weighted += weighted(t, m);
      models.set(m, x);
    }
    for (const it of r.items) allItems.push({ ...it, agent: r.agent, task: r.task, session: r.sessionId.slice(0, 8) });
  }
  const agentOrder = ['Cutter', 'Marines', 'Pelican', 'Jerome', 'ODST', 'Alice', 'Douglas', 'Anders', 'Isabel', 'Bridge Crew'];
  const agentRows = [...agents.values()]
    .map((a) => ({ ...a, models: [...a.models].join(', '), share: pct(a.processed, total.processed), avgStartup: a.runs ? a.startup / a.runs : 0 }))
    .sort((x, y) => {
      const i = agentOrder.indexOf(x.agent), j = agentOrder.indexOf(y.agent);
      return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || y.processed - x.processed;
    });

  const missions = runs
    .sort((a, b) => (a.start < b.start ? -1 : 1))
    .map((r) => {
      const top = Object.entries(r.categories).filter(([c]) => c !== 'Model output').sort((a, b) => b[1] - a[1])[0];
      const proc = Object.entries(r.categories).filter(([c]) => CAT[c]?.group === 'process').reduce((s, [, v]) => s + v, 0);
      return {
        session: r.sessionId.slice(0, 8), started: localStamp(r.start), agent: r.agent, mission: short(r.mission, 60), task: r.task,
        model: r.model, calls: r.calls, minutes: Math.round(r.minutes * 10) / 10,
        processed: r.processed, weighted: Math.round(r.weighted), output: r.byType.output,
        startup: r.startup, peak: r.peak, processShare: Math.round(pct(proc, r.attributed)),
        topCategory: top ? top[0] : '', compactions: r.compactions,
      };
    });

  // heaviest single items, merged when the same file or command repeats inside one agent
  const merged = new Map();
  for (const it of allItems) {
    if (it.category === 'Model output' || it.category === 'Startup') continue;
    const label = short(mask(slash(it.label).replace(slash(projectRoot) + '/', '')), 120);
    const k = `${it.agent}|${it.category}|${label}`;
    const m = merged.get(k) || { agent: it.agent, category: it.category, label, count: 0, added: 0, carried: 0, tasks: new Set() };
    m.count++; m.added += it.added; m.carried += it.carried;
    if (it.task) m.tasks.add(it.task);
    merged.set(k, m);
  }
  const heavy = [...merged.values()]
    .sort((a, b) => b.carried - a.carried)
    .map((m) => ({ ...m, tasks: [...m.tasks].join(' '), added: Math.round(m.added), carried: Math.round(m.carried), share: pct(m.carried, total.attributed) }));

  // tasks joined with the missions that named them
  const tokensByTask = new Map();
  for (const r of runs) if (r.task) {
    const t = tokensByTask.get(r.task) || { processed: 0, weighted: 0, missions: 0, agents: new Set() };
    t.processed += r.processed; t.weighted += r.weighted; t.missions++; t.agents.add(r.agent);
    tokensByTask.set(r.task, t);
  }
  const taskRows = tasks.map((t) => {
    const u = tokensByTask.get(t.id);
    return { ...t, missions: u?.missions || 0, agents: u ? [...u.agents].join(', ') : '', processed: u?.processed || 0, weighted: Math.round(u?.weighted || 0) };
  });
  const knownTasks = new Set(tasks.map((t) => t.id));
  for (const [id, u] of tokensByTask) if (!knownTasks.has(id)) taskRows.push({ id, title: '(task file not found in the depot)', status: '', effort: '', builtBy: '', verdict: '', reviewRounds: 0, high: 0, medium: 0, low: 0, boxesTicked: 0, boxesOpen: 0, browser: '', file: '', missions: u.missions, agents: [...u.agents].join(', '), processed: u.processed, weighted: Math.round(u.weighted) });

  const catRows = CATEGORIES.map(([name, group]) => ({ category: name, group, tokens: Math.round(categories[name] || 0), share: pct(categories[name] || 0, total.attributed) })).filter((c) => c.tokens > 0);
  const processTokens = catRows.filter((c) => c.group === 'process').reduce((s, c) => s + c.tokens, 0);

  const sessions = [...new Set(runs.map((r) => r.sessionId))];
  const starts = runs.map((r) => r.start).filter(Boolean).sort();
  const ends = runs.map((r) => r.end).filter(Boolean).sort();
  return {
    version: 1,
    generated: new Date().toISOString(),
    project: basename(projectRoot),
    projectPath: projectRoot,
    label: opts.label || '',
    filters: { last: !!opts.last, sessions: opts.sessions || [], since: opts.since || '', until: opts.until || '' },
    period: { from: starts[0] || '', to: ends.at(-1) || '' },
    sessions: sessions.map((s) => s.slice(0, 8)),
    depot: depot.base,
    logs: dirs,
    weights: settings,
    total: { ...total, residual: total.processed - total.attributed, processTokens, processShare: pct(processTokens, total.attributed), missions: runs.filter((r) => r.sub).length },
    categories: catRows,
    agents: agentRows.map((a) => ({ ...a, categories: Object.fromEntries(Object.entries(a.categories).map(([k, v]) => [k, Math.round(v)])) })),
    models: [...models.values()].sort((a, b) => b.processed - a.processed),
    missions,
    heavy: heavy.slice(0, opts.top),
    heavyAll: heavy,
    tasks: taskRows,
  };
}

// ---------------------------------------------------------------- comparison with another report
function loadSummary(dirOrFile) {
  const p = resolve(dirOrFile);
  const file = existsSync(p) && statSync(p).isDirectory() ? join(p, 'summary.json') : p;
  if (!existsSync(file)) { console.error(`No summary.json at ${file}`); process.exit(1); }
  return JSON.parse(readFileSync(file, 'utf8'));
}
function compare(now, base) {
  const row = (name, a, b) => ({ name, baseline: Math.round(b), now: Math.round(a), change: b > 0 ? ((a - b) / b) * 100 : null });
  const names = (list, key) => [...new Set([...list(now).map((x) => x[key]), ...list(base).map((x) => x[key])])];
  const get = (list, key, name, field) => list.find((x) => x[key] === name)?.[field] || 0;
  return {
    baselineLabel: base.label || base.generated?.slice(0, 10) || 'baseline',
    baselineProject: base.project,
    totals: [
      row('Tokens processed', now.total.processed, base.total.processed),
      row('Weighted units', now.total.weighted, base.total.weighted),
      row('Output tokens', now.total.output, base.total.output),
      row('Model calls', now.total.calls, base.total.calls),
      row('Agent missions', now.total.missions, base.total.missions),
      row('Process overhead (tokens)', now.total.processTokens, base.total.processTokens),
    ],
    agents: names((s) => s.agents, 'agent').map((n) => row(n, get(now.agents, 'agent', n, 'processed'), get(base.agents, 'agent', n, 'processed'))),
    categories: names((s) => s.categories, 'category').map((n) => row(n, get(now.categories, 'category', n, 'tokens'), get(base.categories, 'category', n, 'tokens'))),
  };
}

// ---------------------------------------------------------------- HTML
function html(s, findingsMd) {
  const T = s.total;
  const catBar = (cats, total, cls = 'ledger') => {
    const parts = CATEGORIES.map(([name]) => [name, cats[name] || 0]).filter(([, v]) => v > 0 && total > 0);
    return `<div class="${cls}" role="img" aria-label="${esc(parts.map(([n, v]) => `${n} ${pct(v, total).toFixed(1)}%`).join(', '))}">${parts
      .map(([n, v]) => `<span class="seg ${CAT[n].group}" style="--c:${CAT[n].color};flex-grow:${v}" title="${esc(n)}: ${fmt(v)} (${pct(v, total).toFixed(1)}%)"></span>`)
      .join('')}</div>`;
  };
  const catMap = Object.fromEntries(s.categories.map((c) => [c.category, c.tokens]));
  const legend = s.categories.map((c) => `<li><span class="sw ${CAT[c.category].group}" style="--c:${CAT[c.category].color}"></span>${esc(c.category)} <span class="num">${c.share.toFixed(1)}%</span></li>`).join('');
  const table = (id, cols, rows, opts2 = {}) => `
    <div class="scroll"><table id="${id}" class="data">
      <thead><tr>${cols.map((c, i) => `<th class="${c.num ? 'num' : ''}"><button type="button" data-col="${i}" data-num="${c.num ? 1 : 0}">${esc(c.h)}</button></th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${cols.map((c) => {
        const v = c.v(r);
        const shown = c.f ? c.f(v, r) : esc(v);
        return `<td class="${c.num ? 'num' : ''}${c.cls ? ' ' + c.cls : ''}" data-v="${esc(typeof v === 'number' ? v : String(v))}">${shown}</td>`;
      }).join('')}</tr>`).join('')}</tbody>
      ${opts2.foot ? `<tfoot><tr>${opts2.foot}</tr></tfoot>` : ''}
    </table></div>`;
  const f0 = (v) => fmt(v);
  const f1 = (v) => `${n0(v).toFixed(1)}%`;

  const agentRows = s.agents.map((a) => ({ ...a, bar: a }));
  const agentTable = table('agents', [
    { h: 'Unit', v: (a) => a.agent, cls: 'strong' },
    { h: 'Runs', v: (a) => a.runs, num: 1, f: f0 },
    { h: 'Calls', v: (a) => a.calls, num: 1, f: f0 },
    { h: 'Tokens', v: (a) => a.processed, num: 1, f: f0 },
    { h: 'Share', v: (a) => a.share, num: 1, f: f1 },
    { h: 'Weighted', v: (a) => Math.round(a.weighted), num: 1, f: f0 },
    { h: 'Avg startup', v: (a) => Math.round(a.avgStartup), num: 1, f: f0 },
    { h: 'Where it went', v: (a) => a.processed, f: (_, a) => catBar(a.categories, Object.values(a.categories).reduce((x, y) => x + y, 0), 'mini') },
  ], agentRows);

  const modelTable = table('models', [
    { h: 'Model', v: (m) => m.model, cls: 'mono' },
    { h: 'Calls', v: (m) => m.calls, num: 1, f: f0 },
    { h: 'Input', v: (m) => m.input, num: 1, f: f0 },
    { h: 'Cache write', v: (m) => m.cache_write, num: 1, f: f0 },
    { h: 'Cache read', v: (m) => m.cache_read, num: 1, f: f0 },
    { h: 'Output', v: (m) => m.output, num: 1, f: f0 },
    { h: 'Tokens', v: (m) => m.processed, num: 1, f: f0 },
    { h: 'Weighted', v: (m) => Math.round(m.weighted), num: 1, f: f0 },
  ], s.models);

  const missionTable = table('missions', [
    { h: 'Started', v: (m) => m.started },
    { h: 'Unit', v: (m) => m.agent, cls: 'strong' },
    { h: 'Task', v: (m) => m.task },
    { h: 'Mission', v: (m) => m.mission },
    { h: 'Model', v: (m) => m.model.replace(/^claude-/, ''), cls: 'mono' },
    { h: 'Calls', v: (m) => m.calls, num: 1, f: f0 },
    { h: 'Min', v: (m) => m.minutes, num: 1 },
    { h: 'Tokens', v: (m) => m.processed, num: 1, f: f0 },
    { h: 'Weighted', v: (m) => m.weighted, num: 1, f: f0 },
    { h: 'Startup', v: (m) => m.startup, num: 1, f: f0 },
    { h: 'Peak context', v: (m) => m.peak, num: 1, f: f0 },
    { h: 'Process', v: (m) => m.processShare, num: 1, f: (v) => `${v}%` },
    { h: 'Biggest cost', v: (m) => m.topCategory },
  ], s.missions);

  const heavyTable = table('heavy', [
    { h: 'Unit', v: (h) => h.agent, cls: 'strong' },
    { h: 'Kind', v: (h) => h.category, f: (v) => `<span class="tag"><span class="sw ${CAT[v]?.group || ''}" style="--c:${CAT[v]?.color || '#888'}"></span>${esc(v)}</span>` },
    { h: 'File or command', v: (h) => h.label, cls: 'mono long' },
    { h: 'Times', v: (h) => h.count, num: 1, f: f0 },
    { h: 'Size', v: (h) => h.added, num: 1, f: f0 },
    { h: 'Cost incl. re-sends', v: (h) => h.carried, num: 1, f: f0 },
    { h: 'Share', v: (h) => h.share, num: 1, f: f1 },
    { h: 'Tasks', v: (h) => h.tasks },
  ], s.heavy);

  const taskTable = s.tasks.length ? table('tasks', [
    { h: 'Task', v: (t) => t.id, cls: 'strong' },
    { h: 'Title', v: (t) => t.title },
    { h: 'Status', v: (t) => t.status },
    { h: 'Effort', v: (t) => t.effort },
    { h: 'Built by', v: (t) => t.builtBy },
    { h: 'Verdict', v: (t) => t.verdict, f: (v) => (v ? `<span class="verdict ${v.startsWith('APP') ? 'ok' : 'bad'}">${esc(v)}</span>` : '') },
    { h: 'Rounds', v: (t) => t.reviewRounds, num: 1 },
    { h: 'H / M / L', v: (t) => t.high * 10000 + t.medium * 100 + t.low, num: 1, f: (_, t) => `${t.high} / ${t.medium} / ${t.low}` },
    { h: 'Boxes', v: (t) => t.boxesTicked, num: 1, f: (_, t) => `${t.boxesTicked} of ${t.boxesTicked + t.boxesOpen}` },
    { h: 'Browser', v: (t) => t.browser },
    { h: 'Missions', v: (t) => t.missions, num: 1 },
    { h: 'Tokens', v: (t) => t.processed, num: 1, f: f0 },
  ], s.tasks) : '<p class="empty">No task files were found in the depot for this project.</p>';

  const cmp = s.compare;
  const cmpRows = (rows) => table(`cmp-${Math.random().toString(36).slice(2, 7)}`, [
    { h: 'What', v: (r) => r.name, cls: 'strong' },
    { h: cmp.baselineLabel, v: (r) => r.baseline, num: 1, f: f0 },
    { h: s.label || 'This report', v: (r) => r.now, num: 1, f: f0 },
    { h: 'Change', v: (r) => (r.change ?? 0), num: 1, f: (v, r) => (r.change == null ? 'new' : `<span class="${v > 0 ? 'up' : v < 0 ? 'down' : ''}">${v > 0 ? '+' : ''}${v.toFixed(1)}%</span>`) },
  ], rows);
  const compareSection = cmp ? `
    <section id="compare"><h2>Compared with ${esc(cmp.baselineLabel)}</h2>
      <p class="lede">The baseline is the report for <strong>${esc(cmp.baselineProject)}</strong> labeled “${esc(cmp.baselineLabel)}”. Lower is better for every row, as long as the task results in the Tasks table did not get worse.</p>
      ${cmpRows(cmp.totals)}
      <h3>By unit</h3>${cmpRows(cmp.agents)}
      <h3>By kind of work</h3>${cmpRows(cmp.categories)}
    </section>` : '';

  const findings = findingsMd ? mdToHtml(findingsMd) : '<p class="empty">No findings written yet. Ask Cutter to run <code>/usage-report</code> and the Bridge Crew will add them here.</p>';
  const scope = [
    s.filters.last ? 'the latest session' : s.filters.sessions.length ? `sessions ${s.filters.sessions.join(', ')}` : 'every session',
    s.filters.since || s.filters.until ? `from ${s.filters.since || 'the start'} to ${s.filters.until || 'today'}` : '',
  ].filter(Boolean).join(', ');
  const largest = [...s.categories].filter((c) => c.category !== 'Model output').sort((a, b) => b.tokens - a.tokens)[0];

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Usage report: ${esc(s.project)}${s.label ? ' (' + esc(s.label) + ')' : ''}</title>
<style>
:root{color-scheme:light;--paper:#F2F4F6;--surface:#FFFFFF;--ink:#17212C;--muted:#5C6877;--rule:#D3DAE2;--soft:#E8ECF0;--up:#A3392B;--down:#2F7D5B;--focus:#3E64A8;
 --display:"Bahnschrift","DIN Alternate","Roboto Condensed","Arial Narrow",sans-serif;--text:"Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif;--mono:"Cascadia Mono",Consolas,"SF Mono",Menlo,monospace}
@media (prefers-color-scheme:dark){:root{color-scheme:dark;--paper:#12171D;--surface:#1A2129;--ink:#E3E8EE;--muted:#9AA6B4;--rule:#2E3844;--soft:#232C36;--up:#E0806F;--down:#6CC79B;--focus:#8FB1EA}}
*{box-sizing:border-box}
html{background:var(--paper)}
body{margin:0;color:var(--ink);background:var(--paper);font:15px/1.55 var(--text);font-variant-numeric:tabular-nums}
.page{max-width:1180px;margin:0 auto;padding:40px 28px 80px}
header{display:grid;grid-template-columns:1fr auto;gap:12px 32px;align-items:end;border-bottom:3px solid var(--ink);padding-bottom:18px}
h1{font:600 40px/1.05 var(--display);letter-spacing:.01em;margin:0}
h1 small{display:block;font:400 16px/1.4 var(--text);color:var(--muted);margin-top:8px;letter-spacing:0}
.actions{display:flex;gap:8px;flex-wrap:wrap}
.btn{font:600 14px/1 var(--text);padding:10px 14px;border:1.5px solid var(--ink);border-radius:3px;background:var(--surface);color:var(--ink);text-decoration:none;cursor:pointer}
.btn:hover{background:var(--soft)}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
section{margin-top:48px}
h2{font:600 24px/1.2 var(--display);margin:0 0 6px}
h3{font:600 17px/1.3 var(--display);margin:28px 0 8px}
.lede{color:var(--muted);max-width:76ch;margin:0 0 16px}
.headline{margin-top:28px;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0;border:1px solid var(--rule);background:var(--surface)}
.headline div{padding:14px 16px;border-right:1px solid var(--rule)}
.headline div:last-child{border-right:0}
.headline b{display:block;font:600 26px/1.15 var(--display)}
.headline span{color:var(--muted);font-size:13px}
.verdictline{font:500 20px/1.4 var(--display);margin:28px 0 12px;max-width:70ch}
.ledger{display:flex;height:46px;border:1.5px solid var(--ink);background:var(--surface);overflow:hidden}
.mini{display:flex;height:14px;min-width:220px;background:var(--soft);overflow:hidden;border-radius:2px}
.seg{display:block;min-width:2px;background:var(--c)}
.seg.process,.sw.process{background:repeating-linear-gradient(135deg,var(--c) 0 5px,color-mix(in srgb,var(--c) 45%,var(--surface)) 5px 9px)}
.seg.output,.sw.output{background:color-mix(in srgb,var(--ink) 70%,var(--surface))}
.legend{display:flex;flex-wrap:wrap;gap:6px 18px;list-style:none;padding:0;margin:12px 0 0;font-size:13px;color:var(--muted)}
.legend li{display:flex;align-items:center;gap:6px}
.sw{width:16px;height:12px;display:inline-block;background:var(--c);border:1px solid color-mix(in srgb,var(--ink) 25%,transparent)}
.key{font-size:13px;color:var(--muted);margin-top:10px}
.key .sw{vertical-align:-1px;margin-right:4px}
.scroll{overflow-x:auto;border:1px solid var(--rule);background:var(--surface)}
table.data{border-collapse:collapse;width:100%;font-size:13.5px}
.data th{position:sticky;top:0;background:var(--soft);text-align:left;border-bottom:1.5px solid var(--ink);padding:0}
.data th button{all:unset;display:block;width:100%;box-sizing:border-box;padding:9px 10px;font:600 12.5px/1.2 var(--text);color:var(--ink);cursor:pointer;white-space:nowrap}
.data th button:focus-visible{outline:3px solid var(--focus);outline-offset:-3px}
.data th.num button{text-align:right}
.data th[aria-sort] button::after{content:" ▾";color:var(--muted)}
.data th[aria-sort=ascending] button::after{content:" ▴"}
.data td{padding:8px 10px;border-bottom:1px solid var(--rule);vertical-align:top}
.data tr:last-child td{border-bottom:0}
.data tfoot td{border-top:1.5px solid var(--ink);font-weight:600}
.num{text-align:right;white-space:nowrap}
.strong{font-weight:600;white-space:nowrap}
.mono{font:12.5px/1.45 var(--mono)}
td.long{min-width:300px;max-width:520px;word-break:break-word}
.tag{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.verdict{font-weight:600;font-size:12px}
.verdict.ok{color:var(--down)}.verdict.bad{color:var(--up)}
.up{color:var(--up);font-weight:600}.down{color:var(--down);font-weight:600}
.findings{background:var(--surface);border:1px solid var(--rule);border-left:5px solid var(--ink);padding:6px 24px 14px}
.findings h1,.findings h2,.findings h3{font-family:var(--display)}
.findings h1{font-size:22px;margin:16px 0 4px}.findings h2{font-size:19px;margin:18px 0 6px}.findings h3{font-size:16px;margin:16px 0 4px}
.findings p,.findings li{max-width:80ch}
code{font:12.5px var(--mono);background:var(--soft);padding:1px 4px;border-radius:2px}
.empty{color:var(--muted);font-style:italic}
.method{color:var(--muted);max-width:80ch;font-size:14px}
.method li{margin-bottom:6px}
footer{margin-top:56px;border-top:1px solid var(--rule);padding-top:14px;color:var(--muted);font-size:12.5px}
@media (max-width:640px){.page{padding:24px 16px 60px}h1{font-size:30px}header{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
@media print{
 @page{size:A4 landscape;margin:12mm}
 :root{--paper:#fff;--surface:#fff}
 body{font-size:11.5px}
 .actions{display:none}
 .page{max-width:none;padding:0}
 section{margin-top:22px;break-inside:auto}
 h2,h3{break-after:avoid}
 tr,.headline,.ledger{break-inside:avoid}
 .scroll{overflow:visible;border:0}
 .data th{position:static}
 *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
</style></head>
<body><div class="page">
<header>
  <h1>Usage report: ${esc(s.project)}
    <small>${s.label ? `Run “${esc(s.label)}”: ` : ''}${esc(scope)}. ${s.sessions.length} session${s.sessions.length === 1 ? '' : 's'}, ${s.total.missions} agent mission${s.total.missions === 1 ? '' : 's'}, ${esc(localStamp(s.period.from))} to ${esc(localStamp(s.period.to))}.</small></h1>
  <div class="actions">
    <button class="btn" type="button" onclick="window.print()">Save as PDF</button>
    <a class="btn" href="usage.xlsx">Excel</a>
    <a class="btn" href="missions.csv">CSV</a>
  </div>
</header>

<div class="headline">
  <div><b>${fmt(T.processed)}</b><span>tokens processed</span></div>
  <div><b>${fmt(T.weighted)}</b><span>weighted units</span></div>
  <div><b>${fmt(T.output)}</b><span>output tokens</span></div>
  <div><b>${fmt(T.calls)}</b><span>model calls</span></div>
  <div><b>${T.processShare.toFixed(0)}%</b><span>spent on process</span></div>
</div>

<section id="ledger" style="margin-top:32px">
  <p class="verdictline">${T.processShare.toFixed(0)}% of the tokens went to process: starting agents, reading the depot, loading skills, specs and reports. ${largest ? `The largest single kind of cost was ${esc(largest.category.toLowerCase())}, at ${largest.share.toFixed(0)}%.` : ''}</p>
  ${catBar(catMap, s.categories.reduce((a, c) => a + c.tokens, 0))}
  <ul class="legend">${legend}</ul>
  <p class="key"><span class="sw process" style="--c:#7A8C5A"></span>Striped means process overhead. Solid means the actual work: reading code, editing, testing, browsing. Dark grey is what the models wrote.</p>
</section>

<section id="findings"><h2>Findings</h2>
  <p class="lede">What the numbers suggest changing in the SDD. Each one is a hypothesis: change one thing, re-run the same tasks, and compare.</p>
  <div class="findings">${findings}</div>
</section>

<section id="units"><h2>By unit</h2>
  <p class="lede">Every agent run re-reads its startup context (system prompt, agent file, CLAUDE.md, brief). “Avg startup” is that size; every call in the run sends it again.</p>
  ${agentTable}
</section>

<section id="models"><h2>By model</h2>
  <p class="lede">Weighted units turn token types into one number: input ×${s.weights.weights.input}, cache write ×${s.weights.weights.cache_write}, cache read ×${s.weights.weights.cache_read}, output ×${s.weights.weights.output}${Object.keys(s.weights.modelWeights || {}).length ? `, model multipliers ${esc(JSON.stringify(s.weights.modelWeights))}` : ''}. Change them in <code>.claude/usage-report.json</code>.</p>
  ${modelTable}
</section>

${compareSection}

<section id="heavy"><h2>Heaviest items</h2>
  <p class="lede">The files and commands that cost the most. “Size” is what one read added to the context; “cost incl. re-sends” counts every later call in the same run that carried it along. A big file read early in a long run costs the most.</p>
  ${heavyTable}
</section>

<section id="missions"><h2>Missions</h2>
  <p class="lede">One row per run: the main session (Cutter) and every agent he sent, including the Marines and Pelican in light mode. “Process” is the share of that run spent on process rather than work.</p>
  ${missionTable}
</section>

<section id="tasks"><h2>Tasks</h2>
  <p class="lede">From the task files in the depot, joined to the missions whose brief named the task. Findings are counted from the Review section (approximate). Compare these with your own hidden tests: a ticked box that your test fails is the number that matters most.</p>
  ${taskTable}
</section>

<section id="method"><h2>How this was counted</h2>
  <ul class="method">
    <li>Every model call in Claude Code's session logs records its tokens. Those totals are exact: ${fmt(T.processed)} tokens in ${fmt(T.calls)} calls, input + cache write + cache read + output.</li>
    <li>Which file or command caused them is estimated. Between two calls, the context grows by what arrived in between (tool results, messages). That growth is split over those results by size, and each result is charged once for every later call that re-sent it. ${fmt(T.attributed)} tokens (${pct(T.attributed, T.processed).toFixed(1)}%) were attributed this way; the rest (${fmt(T.residual)}) is rounding, context that shrank, and compaction.</li>
    <li>Cache reads are counted at full size in “tokens” and at ×${s.weights.weights.cache_read} in “weighted units”. Re-sent context is mostly cache reads, so it looks bigger in tokens than in weighted units.</li>
    <li>Agent names come from the Task call that started each run. A run with no matching call is listed as “Subagent”. The main session is Cutter. Before v0.6.3 the Marines were Cutter himself, so older Marines work is part of his row.</li>
    <li>Commands are shortened and obvious secrets (keys, tokens, passwords) are masked. Code and file contents are never copied into this report.</li>
    <li>Logs read from: ${s.logs.map((l) => `<code>${esc(l)}</code>`).join(', ')}. Depot: <code>${esc(s.depot)}</code>.</li>
  </ul>
</section>

<footer>Spirit of Fire SDD usage report, generated ${esc(localStamp(s.generated))}. Sessions: ${esc(s.sessions.join(', '))}.</footer>
</div>
<script>
document.querySelectorAll('table.data').forEach(function (t) {
  t.querySelectorAll('th button').forEach(function (b) {
    b.addEventListener('click', function () {
      var th = b.parentElement, col = +b.dataset.col, num = b.dataset.num === '1';
      var asc = th.getAttribute('aria-sort') === 'descending';
      t.querySelectorAll('th').forEach(function (x) { x.removeAttribute('aria-sort'); });
      th.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
      var body = t.tBodies[0], rows = Array.prototype.slice.call(body.rows);
      rows.sort(function (r1, r2) {
        var a = r1.cells[col].dataset.v, c = r2.cells[col].dataset.v;
        var d = num ? (parseFloat(a) || 0) - (parseFloat(c) || 0) : a.localeCompare(c);
        return asc ? d : -d;
      });
      rows.forEach(function (r) { body.appendChild(r); });
    });
  });
});
</script>
</body></html>`;
}

// Small Markdown to HTML for findings.md: headings, lists, paragraphs, **bold**, `code`, tables.
function mdToHtml(md) {
  const inline = (t) => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  md = md.replace(/^\s*#\s+Findings\s*\n/i, ''); // the report already has this heading
  const out = [];
  let list = null, para = [], tableRows = [];
  const flush = () => {
    if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; }
    if (list) { out.push(`</${list}>`); list = null; }
    if (tableRows.length) {
      const rows = tableRows.filter((r) => !/^\|?\s*:?-{3,}/.test(r)).map((r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      out.push(`<div class="scroll"><table class="data"><thead><tr>${rows[0].map((c) => `<th><button type="button" disabled>${inline(c)}</button></th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      tableRows = [];
    }
  };
  for (const line of md.split(/\r?\n/)) {
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    const ul = line.match(/^\s*[-*]\s+(.*)$/);
    const ol = line.match(/^\s*\d+\.\s+(.*)$/);
    if (/^\s*\|/.test(line)) { if (para.length || list) { const t = tableRows; tableRows = []; flush(); tableRows = t; } tableRows.push(line); continue; }
    if (tableRows.length) flush();
    if (h) { flush(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); }
    else if (ul || ol) {
      const kind = ul ? 'ul' : 'ol';
      if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; }
      if (list !== kind) { if (list) out.push(`</${list}>`); out.push(`<${kind}>`); list = kind; }
      out.push(`<li>${inline((ul || ol)[1])}</li>`);
    } else if (!line.trim()) flush();
    else { if (list) { out.push(`</${list}>`); list = null; } para.push(line.trim()); }
  }
  flush();
  return out.join('\n');
}

// ---------------------------------------------------------------- CSV
function csv(rows, cols) {
  const cell = (v) => {
    const t = String(v ?? '');
    return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return '\uFEFF' + [cols.map((c) => cell(c[0])).join(','), ...rows.map((r) => cols.map((c) => cell(c[1](r))).join(','))].join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------- XLSX (no packages: SpreadsheetML in a stored zip)
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function zip(files) {
  const parts = [], central = [];
  let offset = 0;
  for (const [name, text] of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const data = Buffer.from(text, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8); local.writeUInt32LE(0, 10); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
    parts.push(local, nameBuf, data);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(0, 10); cen.writeUInt32LE(0, 12);
    cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(data.length, 20); cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28); cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const cenBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cenBuf.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, cenBuf, end]);
}
const colName = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const xmlEsc = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// sheet: { name, cols: [{h, v, type: 'n'|'s'|'p', w, sum}], rows, note }
function sheetXml(sh) {
  const rows = [];
  const header = sh.cols.map((c, i) => `<c r="${colName(i)}1" t="inlineStr" s="1"><is><t>${xmlEsc(c.h)}</t></is></c>`).join('');
  rows.push(`<row r="1">${header}</row>`);
  sh.rows.forEach((r, ri) => {
    const rn = ri + 2;
    rows.push(`<row r="${rn}">${sh.cols.map((c, i) => {
      const v = c.v(r);
      const ref = `${colName(i)}${rn}`;
      if ((c.type === 'n' || c.type === 'p' || c.type === 'd') && Number.isFinite(Number(v)) && v !== '' && v !== null) {
        const num = c.type === 'p' ? Number(v) / 100 : Number(v);
        return `<c r="${ref}" s="${c.type === 'p' ? 3 : c.type === 'd' ? 4 : 2}"><v>${num}</v></c>`;
      }
      return `<c r="${ref}" t="inlineStr" s="5"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
    }).join('')}</row>`);
  });
  const last = sh.rows.length + 1;
  if (sh.rows.length && sh.cols.some((c) => c.sum)) {
    const rn = last + 1;
    rows.push(`<row r="${rn}">${sh.cols.map((c, i) => {
      const ref = `${colName(i)}${rn}`;
      if (i === 0) return `<c r="${ref}" t="inlineStr" s="6"><is><t>Total</t></is></c>`;
      if (!c.sum) return `<c r="${ref}" s="6"/>`;
      const total = sh.rows.reduce((s, r) => s + (Number(c.v(r)) || 0), 0);
      return `<c r="${ref}" s="7"><f>SUM(${colName(i)}2:${colName(i)}${last})</f><v>${total}</v></c>`;
    }).join('')}</row>`);
  }
  const widths = sh.cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.w || 14}" customWidth="1"/>`).join('');
  const lastCol = colName(sh.cols.length - 1);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${widths}</cols>
<sheetData>${rows.join('')}</sheetData>
${sh.rows.length ? `<autoFilter ref="A1:${lastCol}${last}"/>` : ''}
</worksheet>`;
}
function xlsx(sheets) {
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0"/><numFmt numFmtId="165" formatCode="0.0%"/></numFmts>
<fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3E8EE"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>
<xf numFmtId="164" fontId="1" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const files = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('\n')}
</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>${sheets.map((s, i) => `<sheet name="${xmlEsc(s.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>
<definedNames>${sheets.map((s, i) => (s.rows.length ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xmlEsc(s.name.slice(0, 31))}'!$A$1:$${colName(s.cols.length - 1)}$${s.rows.length + 1}</definedName>` : '')).join('')}</definedNames>
<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('\n')}
<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`],
    ['xl/styles.xml', styles],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ];
  return zip(files);
}

function workbook(s) {
  const T = s.total;
  const sheets = [
    { name: 'Summary', cols: [{ h: 'Measure', v: (r) => r[0], w: 34 }, { h: 'Value', v: (r) => r[1], type: 'n', w: 18 }, { h: 'Note', v: (r) => r[2], w: 70 }], rows: [
      ['Tokens processed', T.processed, 'input + cache write + cache read + output, from the logs (exact)'],
      ['Weighted units', Math.round(T.weighted), `input x${s.weights.weights.input}, cache write x${s.weights.weights.cache_write}, cache read x${s.weights.weights.cache_read}, output x${s.weights.weights.output}`],
      ['Input tokens', T.input, ''], ['Cache write tokens', T.cache_write, ''], ['Cache read tokens', T.cache_read, ''], ['Output tokens', T.output, ''],
      ['Model calls', T.calls, ''], ['Agent missions', T.missions, 'subagent runs (the main session not counted)'],
      ['Process overhead tokens', Math.round(T.processTokens), `${T.processShare.toFixed(1)}% of attributed tokens (estimated)`],
      ['Attributed tokens', Math.round(T.attributed), 'tokens traced to a file, command or step (estimated)'],
      ['Project', '', s.project], ['Label', '', s.label], ['Period', '', `${localStamp(s.period.from)} to ${localStamp(s.period.to)}`],
      ['Sessions', '', s.sessions.join(', ')], ['Generated', '', localStamp(s.generated)],
    ] },
    { name: 'Units', cols: [
      { h: 'Unit', v: (a) => a.agent, w: 18 }, { h: 'Runs', v: (a) => a.runs, type: 'n', w: 8, sum: 1 }, { h: 'Calls', v: (a) => a.calls, type: 'n', w: 9, sum: 1 },
      { h: 'Tokens', v: (a) => a.processed, type: 'n', w: 14, sum: 1 }, { h: 'Share', v: (a) => a.share, type: 'p', w: 9 },
      { h: 'Weighted', v: (a) => Math.round(a.weighted), type: 'n', w: 13, sum: 1 }, { h: 'Output', v: (a) => a.output, type: 'n', w: 12, sum: 1 },
      { h: 'Avg startup', v: (a) => Math.round(a.avgStartup), type: 'n', w: 12 }, { h: 'Minutes', v: (a) => Math.round(a.minutes * 10) / 10, type: 'd', w: 10, sum: 1 },
      { h: 'Models', v: (a) => a.models, w: 30 },
      ...CATEGORIES.map(([c]) => ({ h: c, v: (a) => a.categories[c] || 0, type: 'n', w: 13, sum: 1 })),
    ], rows: s.agents },
    { name: 'Models', cols: [
      { h: 'Model', v: (m) => m.model, w: 30 }, { h: 'Calls', v: (m) => m.calls, type: 'n', w: 9, sum: 1 },
      { h: 'Input', v: (m) => m.input, type: 'n', w: 12, sum: 1 }, { h: 'Cache write', v: (m) => m.cache_write, type: 'n', w: 13, sum: 1 },
      { h: 'Cache read', v: (m) => m.cache_read, type: 'n', w: 14, sum: 1 }, { h: 'Output', v: (m) => m.output, type: 'n', w: 12, sum: 1 },
      { h: 'Tokens', v: (m) => m.processed, type: 'n', w: 14, sum: 1 }, { h: 'Weighted', v: (m) => Math.round(m.weighted), type: 'n', w: 13, sum: 1 },
    ], rows: s.models },
    { name: 'Kinds of work', cols: [
      { h: 'Kind', v: (c) => c.category, w: 22 }, { h: 'Group', v: (c) => c.group, w: 10 },
      { h: 'Tokens (estimated)', v: (c) => c.tokens, type: 'n', w: 18, sum: 1 }, { h: 'Share', v: (c) => c.share, type: 'p', w: 9 },
    ], rows: s.categories },
    { name: 'Missions', cols: [
      { h: 'Session', v: (m) => m.session, w: 10 }, { h: 'Started', v: (m) => m.started, w: 17 }, { h: 'Unit', v: (m) => m.agent, w: 14 },
      { h: 'Task', v: (m) => m.task, w: 10 }, { h: 'Mission', v: (m) => m.mission, w: 36 }, { h: 'Model', v: (m) => m.model, w: 24 },
      { h: 'Calls', v: (m) => m.calls, type: 'n', w: 8, sum: 1 }, { h: 'Minutes', v: (m) => m.minutes, type: 'd', w: 9, sum: 1 },
      { h: 'Tokens', v: (m) => m.processed, type: 'n', w: 13, sum: 1 }, { h: 'Weighted', v: (m) => m.weighted, type: 'n', w: 12, sum: 1 },
      { h: 'Output', v: (m) => m.output, type: 'n', w: 11, sum: 1 }, { h: 'Startup', v: (m) => m.startup, type: 'n', w: 11 },
      { h: 'Peak context', v: (m) => m.peak, type: 'n', w: 13 }, { h: 'Process share', v: (m) => m.processShare, type: 'p', w: 13 },
      { h: 'Biggest cost', v: (m) => m.topCategory, w: 18 }, { h: 'Compactions', v: (m) => m.compactions, type: 'n', w: 12 },
    ], rows: s.missions },
    { name: 'Heaviest items', cols: [
      { h: 'Unit', v: (h) => h.agent, w: 14 }, { h: 'Kind', v: (h) => h.category, w: 18 }, { h: 'File or command', v: (h) => h.label, w: 70 },
      { h: 'Times', v: (h) => h.count, type: 'n', w: 8 }, { h: 'Size', v: (h) => h.added, type: 'n', w: 11 },
      { h: 'Cost incl. re-sends', v: (h) => h.carried, type: 'n', w: 18 }, { h: 'Share', v: (h) => h.share, type: 'p', w: 9 }, { h: 'Tasks', v: (h) => h.tasks, w: 16 },
    ], rows: s.heavyAll.slice(0, 500) },
    { name: 'Tasks', cols: [
      { h: 'Task', v: (t) => t.id, w: 10 }, { h: 'Title', v: (t) => t.title, w: 40 }, { h: 'Status', v: (t) => t.status, w: 11 },
      { h: 'Effort', v: (t) => t.effort, w: 9 }, { h: 'Built by', v: (t) => t.builtBy, w: 11 }, { h: 'Verdict', v: (t) => t.verdict, w: 19 },
      { h: 'Review rounds', v: (t) => t.reviewRounds, type: 'n', w: 13 }, { h: 'High', v: (t) => t.high, type: 'n', w: 7, sum: 1 },
      { h: 'Medium', v: (t) => t.medium, type: 'n', w: 9, sum: 1 }, { h: 'Low', v: (t) => t.low, type: 'n', w: 7, sum: 1 },
      { h: 'Boxes ticked', v: (t) => t.boxesTicked, type: 'n', w: 12 }, { h: 'Boxes open', v: (t) => t.boxesOpen, type: 'n', w: 11 },
      { h: 'Browser', v: (t) => t.browser, w: 26 }, { h: 'Missions', v: (t) => t.missions, type: 'n', w: 10, sum: 1 },
      { h: 'Tokens', v: (t) => t.processed, type: 'n', w: 13, sum: 1 }, { h: 'Weighted', v: (t) => t.weighted, type: 'n', w: 12, sum: 1 },
      { h: 'Your hidden tests passed', v: () => '', w: 22 }, { h: 'Bugs found later', v: () => '', w: 16 }, { h: 'File', v: (t) => t.file, w: 50 },
    ], rows: s.tasks },
  ];
  if (s.compare) {
    const c = s.compare;
    const rows = [...c.totals.map((r) => ({ ...r, group: 'Total' })), ...c.agents.map((r) => ({ ...r, group: 'Unit' })), ...c.categories.map((r) => ({ ...r, group: 'Kind of work' }))];
    sheets.splice(1, 0, { name: 'Compare', cols: [
      { h: 'Group', v: (r) => r.group, w: 14 }, { h: 'What', v: (r) => r.name, w: 28 },
      { h: c.baselineLabel, v: (r) => r.baseline, type: 'n', w: 16 }, { h: s.label || 'This report', v: (r) => r.now, type: 'n', w: 16 },
      { h: 'Change', v: (r) => (r.change == null ? 'new' : r.change), type: 'p', w: 10 },
    ], rows });
  }
  return xlsx(sheets);
}

// ---------------------------------------------------------------- PDF (optional, through the pinned harness)
async function writePdf(htmlPath, pdfPath) {
  const candidates = [process.env.PW_HARNESS, join(ownRoot, '.claude', 'tools', 'pw-harness'), join(homedir(), '.claude', 'tools', 'pw-harness')].filter(Boolean);
  const harness = candidates.find((d) => existsSync(join(d, 'node_modules', 'playwright-core')));
  if (!harness) return 'PDF: no Playwright harness found. Open report.html and press "Save as PDF".';
  let exe = process.env.PW_EXECUTABLE || '';
  try { exe ||= JSON.parse(readFileSync(join(harness, 'harness.json'), 'utf8')).headless || ''; } catch { /* no harness.json */ }
  try {
    const { chromium } = createRequire(join(harness, 'package.json'))('playwright-core');
    const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}) });
    try {
      const page = await browser.newPage();
      await page.goto(pathToFileURL(htmlPath).href);
      await page.pdf({ path: pdfPath, format: 'A4', landscape: true, printBackground: true, margin: { top: '12mm', bottom: '12mm', left: '10mm', right: '10mm' } });
    } finally { await browser.close(); }
    return `PDF: ${pdfPath}`;
  } catch (e) {
    return `PDF: could not print (${short(e.message, 120)}). Open report.html and press "Save as PDF".`;
  }
}

// ---------------------------------------------------------------- write everything
async function writeAll(dir, s) {
  mkdirSync(dir, { recursive: true });
  const findingsPath = join(dir, 'findings.md');
  const findings = existsSync(findingsPath) ? readFileSync(findingsPath, 'utf8') : '';
  const { heavyAll, ...compact } = s;
  writeFileSync(join(dir, 'summary.json'), JSON.stringify(compact, null, 1));
  if (!opts.render) writeFileSync(join(dir, 'items.json'), JSON.stringify(heavyAll));
  writeFileSync(join(dir, 'report.html'), html(s, findings));
  writeFileSync(join(dir, 'usage.xlsx'), workbook(s));
  writeFileSync(join(dir, 'missions.csv'), csv(s.missions, [
    ['session', (m) => m.session], ['started', (m) => m.started], ['unit', (m) => m.agent], ['task', (m) => m.task], ['mission', (m) => m.mission],
    ['model', (m) => m.model], ['calls', (m) => m.calls], ['minutes', (m) => m.minutes], ['tokens', (m) => m.processed], ['weighted', (m) => m.weighted],
    ['output', (m) => m.output], ['startup', (m) => m.startup], ['peak_context', (m) => m.peak], ['process_share_pct', (m) => m.processShare], ['biggest_cost', (m) => m.topCategory],
  ]));
  if (!opts.render) writeFileSync(join(dir, 'items.csv'), csv(s.heavyAll, [
    ['unit', (h) => h.agent], ['kind', (h) => h.category], ['file_or_command', (h) => h.label], ['times', (h) => h.count],
    ['size', (h) => h.added], ['cost_incl_resends', (h) => h.carried], ['share_pct', (h) => h.share.toFixed(2)], ['tasks', (h) => h.tasks],
  ]));
  writeFileSync(join(dir, 'tasks.csv'), csv(s.tasks, [
    ['task', (t) => t.id], ['title', (t) => t.title], ['status', (t) => t.status], ['effort', (t) => t.effort], ['built_by', (t) => t.builtBy],
    ['verdict', (t) => t.verdict], ['review_rounds', (t) => t.reviewRounds], ['high', (t) => t.high], ['medium', (t) => t.medium], ['low', (t) => t.low],
    ['boxes_ticked', (t) => t.boxesTicked], ['boxes_open', (t) => t.boxesOpen], ['browser', (t) => t.browser], ['missions', (t) => t.missions],
    ['tokens', (t) => t.processed], ['weighted', (t) => t.weighted],
  ]));
  const pdfNote = opts.pdf ? await writePdf(join(dir, 'report.html'), join(dir, 'report.pdf')) : '';
  return pdfNote;
}

async function main() {
  let s, dir;
  if (opts.render) {
    dir = resolve(opts.render);
    s = loadSummary(dir);
    const itemsJson = join(dir, 'items.json');
    s.heavyAll = existsSync(itemsJson) ? JSON.parse(readFileSync(itemsJson, 'utf8')) : s.heavy;
  } else {
    const data = await collect();
    s = summarize(data);
    if (opts.baseline) s.compare = compare(s, loadSummary(opts.baseline));
    const stamp = localDate(new Date().toISOString());
    const name = `${stamp}-${(opts.label || (opts.last ? 'last-session' : 'all')).replace(/[^\w.-]+/g, '-')}`;
    dir = opts.out ? resolve(opts.out) : join(data.depot.base, 'usage', name);
  }
  const pdfNote = await writeAll(dir, s);
  const T = s.total;
  const top = s.heavy.slice(0, 3).map((h) => `  ${h.agent}, ${h.category}: ${short(h.label, 70)} (${fmt(h.carried)})`).join('\n');
  console.log([
    `Usage report: ${dir}`,
    `  report.html, usage.xlsx, missions.csv, items.csv, tasks.csv, summary.json${pdfNote.startsWith('PDF: ') && !pdfNote.includes('could not') && !pdfNote.includes('no Playwright') ? ', report.pdf' : ''}`,
    `Tokens ${fmt(T.processed)} in ${fmt(T.calls)} calls, weighted ${fmt(T.weighted)}, ${s.sessions.length} session(s), ${T.missions} agent mission(s).`,
    `Process overhead ${T.processShare.toFixed(0)}%. By unit: ${s.agents.map((a) => `${a.agent} ${a.share.toFixed(0)}%`).join(', ')}.`,
    `Heaviest items:\n${top || '  none'}`,
    pdfNote,
  ].filter(Boolean).join('\n'));
}

main().catch((e) => { console.error(`usage-report failed: ${e.stack || e.message}`); process.exit(1); });
