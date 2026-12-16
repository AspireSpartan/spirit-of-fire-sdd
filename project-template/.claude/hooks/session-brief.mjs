// Spirit of Fire: session-start brief.
// Claude Code runs this at session start (see .claude/settings.json) and adds
// what it prints to the conversation, so Cpt. Cutter opens with a status report
// without the user having to say "read the notebook".
// Never fails the session: any error just prints a shorter brief.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { resolveDepot, ensureBranchFolder, mapLines } from './depot.mjs';
import { systemStatus, taskList, specsDir } from './system-docs.mjs';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();

function section(text, heading) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim().toLowerCase() === `## ${heading}`.toLowerCase());
  if (start === -1) return null;
  const body = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) break;
    body.push(line);
  }
  return body.join('\n').trim() || null;
}

const depot = resolveDepot(root);
const branch = depot.branch.name;
let newBranchFolder = false;
try {
  newBranchFolder = ensureBranchFolder(depot);
} catch {
  // a read-only or missing home folder never fails the session
}
const existing = (path) => (existsSync(path) ? path : null);

// Hand-off mode from .claude/spirit-of-fire.json: "gated" (stop after each stage) or "auto". Default gated.
let handoff = 'gated';
try {
  const configPath = join(root, '.claude', 'spirit-of-fire.json');
  if (existsSync(configPath)) {
    const configured = JSON.parse(readFileSync(configPath, 'utf8')).handoff;
    if (configured === 'auto' || configured === 'gated') handoff = configured;
  }
} catch {
  // a broken config never fails the session
}

// Work mode from .claude/spirit-of-fire.json: "auto" (Cutter picks per request), "light" or "full". Default auto.
let mode = 'auto';
try {
  const configPath = join(root, '.claude', 'spirit-of-fire.json');
  if (existsSync(configPath)) {
    const configured = JSON.parse(readFileSync(configPath, 'utf8')).mode;
    if (configured === 'light' || configured === 'full' || configured === 'auto') mode = configured;
  }
} catch {
  // a broken config never fails the session
}

const out = ['SESSION BRIEF (automatic, from the supply depot)', `Branch: ${branch}`, `Hand-off mode: ${handoff}`, `Mode: ${mode}${mode === 'auto' ? ' (Cutter picks light or full per request, CPT_CUTTER 1d)' : ''}`];

if (depot.mode === 'global') {
  if (!depot.exists) {
    out.push('', `Depot folder not found: ${depot.base}. Tell the user to run install.ps1 for this project (depot: global).`);
  } else {
    out.push('', ...mapLines(depot));
    out.push('Copy the Depot map into every mission brief. After a branch switch, run `node .claude/hooks/depot.mjs` for the new map.');
    if (newBranchFolder) out.push(`First session on this branch: created its folder with an empty notebook.`);
  }
} else if (depot.mode === 'project-ignored') {
  out.push('Depot: in the project (.agents/), ignored by git.');
}

// Active v0.7.4 plans on this branch, with the first open step: where the next Coder resumes.
try {
  const dir = specsDir(depot);
  const branchNow = depot.branch ? depot.branch.name || depot.branch : '';
  const active = [];
  const elsewhere = [];
  if (dir && existsSync(dir)) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name, 'plan.md');
      if (!e.isDirectory() || !existsSync(p)) continue;
      const text = readFileSync(p, 'utf8');
      if (!/^### TASK-\d+/m.test(text) || !/^\*\*Status:\*\*\s*active\b/mi.test(text)) continue;
      const b = (text.match(/^\*\*Branch:\*\*\s*`?([^`\s]+)/mi) || [])[1];
      if (b && branchNow && b !== branchNow) { elsewhere.push(`specs/${e.name}/plan.md is on branch ${b}`); continue; }
      let task = '';
      let step = '';
      for (const line of text.split(/\r?\n/)) {
        const t = line.match(/^### (TASK-\d+)/);
        if (t) task = t[1];
        if (/^\s*- \[ \]/.test(line)) { step = `${task}: ${line.trim().slice(6, 140)}`; break; }
      }
      active.push(`Active plan: specs/${e.name}/plan.md. Next: ${step || 'all steps ticked (final review or sof archive next)'}`);
    }
  }
  if (active.length) out.push('', ...active);
  if (active.length > 1) out.push('More than one active plan on this branch: ask the user which one to run before sending a Coder.');
  if (elsewhere.length) out.push('', `Active plan on another branch (you are on ${branchNow}): ${elsewhere.join('; ')}. Cpt. Cutter: say so in the status and offer to switch (CPT_CUTTER.md 2f); never commit its work here without asking.`);
} catch {}

const notebookPath = existing(depot.files.notebook);
if (notebookPath) {
  const notebook = readFileSync(notebookPath, 'utf8');
  out.push('', 'Notebook - In progress:', section(notebook, 'In progress') || '(section missing)');
  out.push('', 'Notebook - Next:', section(notebook, 'Next') || '(section missing)');
} else {
  out.push('', `No NOTEBOOK.md found at ${depot.files.notebook}.`);
}

// v0.7.6: the newest automatic snapshot (written when the last session ended), so "where did I leave
// off" is answered even when nobody wrote the notebook.
try {
  const historyPath = join(dirname(depot.files.notebook), 'NOTEBOOK_HISTORY.md');
  if (existsSync(historyPath)) {
    const last = readFileSync(historyPath, 'utf8')
      .split(/^(?=## )/m)
      .find((e) => e.startsWith('## ') && !/· previous notebook/.test(e.split('\n')[0]));
    if (last) {
      const [head, ...rest] = last.trim().split(/\r?\n/);
      const facts = rest.filter((l) => l.startsWith('- ') && !l.startsWith('- Session end:'));
      out.push('', `Last session ended ${head.replace(/^## /, '').replace(' · ', ' on branch ')}:`, ...facts);
    }
  }
} catch {}

const rulesPath = existing(depot.files.rules);
// The template's RULES.md carries a marker line; the setup mission removes it.
if (rulesPath && readFileSync(rulesPath, 'utf8').includes('sof:template')) {
  out.push('', 'RULES.md is not filled in (still the template). Recommend the first mission: Jerome with sdd-setup.');
}

// Browser checks: warn like RULES.md when the page is missing or still the template.
// Only for a filled-in project (an unfilled RULES.md already sends the user to setup).
if (rulesPath && !readFileSync(rulesPath, 'utf8').includes('sof:template')) {
  const browserPath = existing(depot.files.browserChecks);
  if (!browserPath) {
    out.push('', `BROWSER_CHECKS.md not found (${depot.files.browserChecks}). Douglas will stop UI reviews with "browser setup missing". Offer: Jerome with sdd-setup, browser part (or the user waives browser checks).`);
  } else {
    const text = readFileSync(browserPath, 'utf8');
    const todos = (text.match(/(^|[^`])TODO: ask the user/g) || []).length; // `TODO: ask the user` in backticks is the page's own instruction
    if (text.includes('sof:template')) {
      out.push('', 'BROWSER_CHECKS.md is not filled in (still the template). Offer: Jerome with sdd-setup, browser part.');
    } else if (todos) {
      out.push('', `BROWSER_CHECKS.md has ${todos} open "TODO: ask the user" item(s). Ask the user before the next browser run.`);
    }
  }
}

const memoryPath = existing(depot.files.memory);
if (memoryPath) {
  const memory = readFileSync(memoryPath, 'utf8');
  const match = memory.match(/Highest TASK number:\s*(\d+)/i);
  if (match) out.push('', `Highest TASK number: ${match[1]} (next task: ${Number(match[1]) + 1})`);
  // Same count as RULES.md (whitespace-separated words). At 700 of 800 Cutter asks: archive, trim or both.
  const words = memory.split(/\s+/).filter(Boolean).length;
  if (words >= 700) {
    out.push('', `MEMORY.md at ${words}/800 words. Ask the user: archive older lines (recommended), trim lines not in the current task batch, or both (CPT_CUTTER section 8). Remove nothing before the answer.`);
  }
  if (!/Last IDs:/i.test(memory)) {
    out.push('', 'MEMORY.md has no "Last IDs" line (depot from before v0.5.3). Offer: label memory and decisions (CPT_CUTTER section 8, "Labeling an older depot").');
  }
}

// System docs (.agents/system/): offer the seed when missing, /update-docs when approved tasks are not in them.
// Only for a filled-in project (an unfilled RULES.md already sends the user to setup).
if (rulesPath && !readFileSync(rulesPath, 'utf8').includes('sof:template')) {
  try {
    const system = systemStatus(depot);
    if (!system.exists || (system.empty && system.unsynced.length)) {
      out.push('', `${system.exists ? 'System docs are empty' : `No system docs (${depot.files.system})`} but the project has approved tasks. Offer once: "/update-docs seed" (Isabel builds PRD, business logic, TRD, app flow, design brief and schema from the specs, archived tasks and code).`);
    } else if (system.unsynced.length || (system.plans || []).length) {
      const what = [...(system.plans || []).map((f) => `plan ${f}`), ...(system.unsynced.length ? [taskList(system.unsynced)] : [])].join(', ');
      out.push('', `System docs behind: approved but not applied: ${what}. Offer: /sof archive (a script applies their Doc deltas; Isabel only for conflicts).`);
    }
  } catch {
    // a broken system folder never fails the session
  }
}

out.push(
  '',
  'Cpt. Cutter: open this session with the 3-line status (Branch / Last stop / Next), then wait for orders.'
);

console.log(out.join('\n'));
