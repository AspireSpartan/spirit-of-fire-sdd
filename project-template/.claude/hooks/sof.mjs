// Spirit of Fire: `sof`, the mechanical steps, with no agent and no tokens.
//
//   node .claude/hooks/sof.mjs status                    every unfinished plan on every branch: tasks left, next step
//   node .claude/hooks/sof.mjs validate [<feature> | plan.md | TASK-N ...]
//        check plan files and task files (default: every active plan and every open task file)
//   node .claude/hooks/sof.mjs archive  [<feature> | plan.md | TASK-N ...]
//        apply the Doc deltas of an approved plan (or approved task files) to the system docs
//        (default: everything approved and not synced yet); a plan is then marked "Status: done",
//        a task file is moved to the archive
//   --dry-run: show what would change, write nothing    --feature <name>: archive folder for a task file
//   --quiet: print only problems
//
// v0.7.4 plans: one file per feature, <specs>/<feature>/plan.md (see sdd-plan/templates/plan.md), with
// "### TASK-N" sections, ONE "## Doc deltas" block for the whole feature and a "## Final review" verdict.
// Task files (TASK-N.md, planned before v0.7.4) still work as before.
// Doc deltas live under "## Doc deltas":
//   ### ADDED <doc>|<area>: <title>                     a new section (body + scenarios)
//   ### MODIFIED S-<n> (base TASK-<m>|seed): <title>    the whole new body of an existing section
//   ### REMOVED S-<n>: <reason>                         the section is marked removed (its ID stays)
//   ### SETTLED <doc>|<area>: <question> -> <answer>    a design question the user answered
//   <doc> is one of prd, logic, trd, flow, design, schema.
//
// One task is applied all or nothing. When a delta conflicts with the docs (the section changed
// since the plan, an ADDED section or SETTLED question that already exists, a missing S-n) or a
// task has no Doc deltas section, nothing is written for that task and it is listed for Isabel.
// Exit codes: 0 done, 1 errors (fix the task file), 2 some tasks need Isabel.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, renameSync } from 'node:fs';
import { join, basename, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveDepot } from './depot.mjs';
import { parseRanges } from './system-docs.mjs';

export const DOCS = {
  prd: 'PRD.md',
  logic: 'BUSINESS_LOGIC.md',
  trd: 'TRD.md',
  flow: 'APP_FLOW.md',
  design: 'DESIGN_BRIEF.md',
  schema: 'SCHEMA.md',
};
const NEEDS_SCENARIO = new Set(['prd', 'logic', 'flow']);
const KINDS = ['ADDED', 'MODIFIED', 'REMOVED', 'SETTLED'];
const MAX_WORDS = 300;

const norm = (s) => String(s || '').toLowerCase().replace(/[`*_"'.,:;!?()]/g, '').replace(/\s+/g, ' ').trim();
const pad = (n) => String(n).padStart(3, '0');
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const readText = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

// --- Task files ------------------------------------------------------------------

// "## Heading" -> its body (to the next "## "), keyed by the lower-case heading text.
function sections(text) {
  const out = {};
  let key = null;
  for (const line of text.split('\n')) {
    const m = line.match(/^## (.+?)\s*$/);
    if (m) {
      key = m[1].replace(/\(.*\)$/, '').trim().toLowerCase();
      out[key] = [];
    } else if (key) out[key].push(line);
  }
  for (const k of Object.keys(out)) out[k] = out[k].join('\n');
  return out;
}

export function parseDeltas(body) {
  const deltas = [];
  const errors = [];
  if (body === undefined) return { missing: true, deltas, errors };
  let cur = null;
  const pre = [];
  for (const line of body.split('\n')) {
    const h = line.match(/^### +(\w+)\s+(.*)$/);
    if (h) {
      cur = { kind: h[1].toUpperCase(), head: h[2].trim(), lines: [] };
      deltas.push(cur);
    } else if (cur) cur.lines.push(line);
    else pre.push(line);
  }
  const preText = pre.join('\n').replace(/^\s*\(.*?\)\s*$/gms, '').trim();
  const none = /^none\b/i.test(preText);
  if (!deltas.length && !none) errors.push('Doc deltas: write "none" or at least one ### ADDED / MODIFIED / REMOVED / SETTLED block');

  for (const d of deltas) {
    d.body = d.lines.join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '');
    delete d.lines;
    const where = `Doc deltas "### ${d.kind} ${d.head}"`;
    if (!KINDS.includes(d.kind)) {
      errors.push(`${where}: kind must be one of ${KINDS.join(', ')}`);
      continue;
    }
    if (d.kind === 'ADDED' || d.kind === 'SETTLED') {
      const m = d.head.match(/^(\w+)\|([\w-]+):\s*(.+)$/);
      if (!m) {
        errors.push(`${where}: write it as "### ${d.kind} <doc>|<area>: ${d.kind === 'ADDED' ? '<title>' : '<question> -> <answer>'}"`);
        continue;
      }
      [d.doc, d.area, d.title] = [m[1].toLowerCase(), m[2].toLowerCase(), m[3].trim()];
      if (!DOCS[d.doc]) errors.push(`${where}: doc "${m[1]}" must be one of ${Object.keys(DOCS).join(', ')}`);
      if (d.kind === 'SETTLED') {
        const qa = d.title.split(/\s*(?:→|->)\s*/);
        if (qa.length < 2 || !qa[0] || !qa.slice(1).join(' ').trim()) errors.push(`${where}: needs "<question> -> <answer>"`);
        else [d.question, d.answer] = [qa[0].trim(), qa.slice(1).join(' -> ').trim()];
      }
    } else if (d.kind === 'MODIFIED') {
      const m = d.head.match(/^S-(\d+)\s*\(\s*base\s+(TASK-\d+|seed)\s*\)\s*(?::\s*(.*))?$/i);
      if (!m) {
        errors.push(`${where}: write it as "### MODIFIED S-<n> (base TASK-<m> or seed): <title>"`);
        continue;
      }
      d.id = Number(m[1]);
      d.base = m[2].toLowerCase() === 'seed' ? 'seed' : m[2].toUpperCase();
      d.title = (m[3] || '').trim();
    } else if (d.kind === 'REMOVED') {
      const m = d.head.match(/^S-(\d+)\s*:\s*(.+)$/);
      if (!m) {
        errors.push(`${where}: write it as "### REMOVED S-<n>: <reason>"`);
        continue;
      }
      [d.id, d.reason] = [Number(m[1]), m[2].trim()];
    }
    if (d.kind === 'ADDED' || d.kind === 'MODIFIED') {
      if (!d.body.replace(/^####.*$/gm, '').trim()) errors.push(`${where}: the section body is empty`);
      const scen = scenarios(d.body);
      for (const s of scen) {
        if (!s.when || !s.then) errors.push(`${where}: scenario "${s.name}" needs a "- WHEN" and a "- THEN" line`);
      }
      const doc = d.doc || null;
      if (doc && NEEDS_SCENARIO.has(doc) && !scen.length) errors.push(`${where}: ${doc} sections need at least one "#### Scenario:" with WHEN and THEN`);
      d.words = d.body.split(/\s+/).filter(Boolean).length;
    }
  }
  return { missing: false, none: !deltas.length && none, deltas, errors };
}

function scenarios(body) {
  const out = [];
  let cur = null;
  for (const line of body.split('\n')) {
    const h = line.match(/^####\s+Scenario:\s*(.*)$/i);
    if (h) out.push((cur = { name: h[1].trim() || '(unnamed)', when: false, then: false }));
    else if (/^####\s/.test(line)) cur = null;
    else if (cur && /^\s*-\s*\**WHEN\b/i.test(line)) cur.when = true;
    else if (cur && /^\s*-\s*\**THEN\b/i.test(line)) cur.then = true;
  }
  return out;
}

export function readTask(path) {
  const text = readText(path);
  const num = Number((basename(path).match(/^TASK-(\d+)/i) || [])[1]);
  const secs = sections(text);
  const field = (name) => (text.match(new RegExp(`^\\*\\*${name}:\\*\\*\\s*(.*)$`, 'mi')) || [])[1];
  const review = secs['review'] || '';
  const verdicts = [...review.matchAll(/\b(APPROVED|CHANGES REQUESTED)\b/g)].map((m) => m[1]);
  return {
    path,
    num,
    text,
    secs,
    effort: field('Suggested effort'),
    spec: field('Spec/Blueprint'),
    verdict: verdicts.length ? verdicts[verdicts.length - 1] : null,
    delta: parseDeltas(secs['doc deltas']),
  };
}

export function validateTask(task) {
  const errors = [];
  const warnings = [];
  const t = task.text;
  if (!task.num) errors.push('file name must start with TASK-<N>');
  const title = (t.match(/^# (.*)$/m) || [])[1] || '';
  if (!new RegExp(`^TASK-${task.num}\\b`).test(title)) errors.push(`first heading must be "# TASK-${task.num} — <title>"`);
  if (/<short title>/.test(title)) errors.push('the title is still the template placeholder');
  if (!task.spec) errors.push('missing "**Spec/Blueprint:**" line');
  const effort = String(task.effort || '').trim().split(/\s+/)[0].toLowerCase();
  if (!['low', 'medium', 'high'].includes(effort) || /low\s*\/\s*medium/i.test(task.effort || '')) {
    errors.push('"**Suggested effort:**" must be one of low, medium, high');
  }
  if (!/^\*\*Files touched:\*\*\s*\S/m.test(t)) errors.push('missing "**Files touched:**" line');
  for (const s of ['context', 'what', 'why', 'tests to write', 'acceptance check', 'result', 'review']) {
    if (!(s in task.secs)) errors.push(`missing "## ${s.replace(/\b\w/g, (c) => c.toUpperCase())}" section`);
  }
  const acc = task.secs['acceptance check'] || '';
  if ('acceptance check' in task.secs && !/^\s*- \[[ xX]\]/m.test(acc)) errors.push('Acceptance check has no "- [ ]" boxes');
  if ('tests to write' in task.secs && !/^\s*-\s*\S/m.test(task.secs['tests to write'])) warnings.push('Tests to write has no lines');
  if (task.delta.missing) warnings.push('no "## Doc deltas" section (full mode tasks list what they change in the system docs, or "none"); sof archive will leave this task to Isabel');
  errors.push(...task.delta.errors);
  for (const d of task.delta.deltas) {
    if (d.words > MAX_WORDS) warnings.push(`${d.kind} ${d.head}: ${d.words} words (sections are about ${MAX_WORDS} at most; split it)`);
  }
  return { errors, warnings };
}

// --- Plan files (v0.7.4) ----------------------------------------------------------

const PLAN_SECTIONS = ['global constraints', 'review focus', 'tasks', 'final review', 'doc deltas'];
const TASK_WORDS = 450; // about 400 words per task; a warning, not an error
const words = (t) => String(t || '').split(/\s+/).filter(Boolean).length;

export function isPlanText(text) {
  return /^### TASK-\d+/m.test(text) && /^## Tasks\b/m.test(text);
}

export function readPlan(path) {
  const text = readText(path);
  const secs = sections(text);
  const field = (name) => ((text.match(new RegExp(`^\\*\\*${name}:\\*\\*\\s*(.*)$`, 'mi')) || [])[1] || '').trim();
  const tasks = [];
  const parts = (secs['tasks'] || '').split(/^(?=### TASK-\d+)/m);
  for (const part of parts) {
    const m = part.match(/^### TASK-(\d+)\b[^\n]*/);
    if (!m) continue;
    const tf = (name) => ((part.match(new RegExp(`^\\*\\*${name}:\\*\\*\\s*(.*)$`, 'mi')) || [])[1] || '').trim();
    const verdicts = [...(tf('Review') || '').matchAll(/\b(APPROVED|CHANGES REQUESTED)\b/g)].map((v) => v[1]);
    tasks.push({
      num: Number(m[1]),
      heading: m[0],
      text: part,
      effort: tf('Effort'),
      files: tf('Files'),
      steps: (part.match(/^\s*- \[[ xX]\]/gm) || []).length,
      open: (part.match(/^\s*- \[ \]/gm) || []).length,
      words: words(part),
      verdict: verdicts[verdicts.length - 1] || null,
    });
  }
  const final = [...(secs['final review'] || '').matchAll(/\b(APPROVED|CHANGES REQUESTED)\b/g)].map((v) => v[1]);
  const nums = tasks.map((t) => t.num);
  return {
    path,
    plan: true,
    feature: basename(dirname(path)),
    text,
    secs,
    status: field('Status').toLowerCase().split(/\s/)[0] || '',
    goal: field('Goal'),
    branch: field('Branch'),
    spec: field('Spec'),
    tasks,
    nums,
    num: nums.length ? Math.max(...nums) : 0, // the plan's tag in the system docs is its last TASK number
    verdict: final[final.length - 1] || null,
    delta: parseDeltas(secs['doc deltas']),
  };
}

export function validatePlan(plan) {
  const errors = [];
  const warnings = [];
  const title = (plan.text.match(/^# (.*)$/m) || [])[1] || '';
  if (!title || /<feature>/.test(title)) errors.push('first heading must be "# Plan: <feature name>"');
  if (!plan.goal || /^</.test(plan.goal)) errors.push('missing "**Goal:**" line');
  if (!plan.branch || /^</.test(plan.branch)) errors.push('missing "**Branch:**" line');
  if (!['active', 'done'].includes(plan.status)) errors.push('"**Status:**" must be active or done');
  for (const s of PLAN_SECTIONS) {
    if (!(s in plan.secs)) errors.push(`missing "## ${s.replace(/\b\w/g, (c) => c.toUpperCase())}" section`);
  }
  if (!plan.tasks.length) errors.push('no "### TASK-N: <title>" sections under "## Tasks"');
  const seen = new Set();
  for (const t of plan.tasks) {
    const where = `TASK-${t.num}`;
    if (/\bHOLD\b/.test(t.heading)) {
      // A task on hold may still be a sketch: its problems are warnings until the HOLD is lifted.
      if (seen.has(t.num)) errors.push(`${where}: the number is used twice`);
      seen.add(t.num);
      warnings.push(`${where}: on HOLD (not built; check it again when the HOLD is lifted)`);
      continue;
    }
    if (seen.has(t.num)) errors.push(`${where}: the number is used twice`);
    seen.add(t.num);
    const effort = t.effort.split(/[\s|,]/)[0].toLowerCase();
    if (!['low', 'medium', 'high'].includes(effort)) errors.push(`${where}: "**Effort:**" must be low, medium or high`);
    if (!t.files) errors.push(`${where}: missing "**Files:**" line (exact paths)`);
    if (!t.steps) errors.push(`${where}: no "- [ ]" steps`);
    if (!/^\*\*Done when:\*\*/mi.test(t.text)) warnings.push(`${where}: no "**Done when:**" line`);
    if (t.words > TASK_WORDS) warnings.push(`${where}: ${t.words} words (keep a task to about 400; split it or move context to Global Constraints)`);
  }
  errors.push(...plan.delta.errors);
  if (plan.delta.missing) errors.push('missing "## Doc deltas" (write "none" if the feature changes nothing in the system docs)');
  for (const d of plan.delta.deltas) {
    if (d.words > MAX_WORDS) warnings.push(`${d.kind} ${d.head}: ${d.words} words (sections are about ${MAX_WORDS} at most; split it)`);
  }
  return { errors, warnings };
}

function setPlanStatus(text, status) {
  return /^\*\*Status:\*\*.*$/m.test(text) ? text.replace(/^\*\*Status:\*\*.*$/m, `**Status:** ${status}`) : text;
}

// --- The system docs -------------------------------------------------------------

function loadDocs(systemDir) {
  const files = {};
  const indexPath = join(systemDir, 'SYSTEM.md');
  if (!existsSync(indexPath)) throw new Error(`No system docs index at ${indexPath}`);
  files['SYSTEM.md'] = readText(indexPath);
  for (const f of Object.values(DOCS)) {
    const p = join(systemDir, f);
    files[f] = existsSync(p) ? readText(p) : `# ${f.replace('.md', '')}\n`;
  }
  return files;
}

// Finds "## S-<n>|..." (not a "<...>" template placeholder) in any doc: { file, start, end, heading, body }
function findSection(files, prefix, id) {
  const re = new RegExp(`^## ${prefix}-0*${id}\\|`, 'm');
  for (const f of Object.values(DOCS)) {
    const text = files[f];
    const m = re.exec(text);
    if (!m) continue;
    const start = m.index;
    const after = text.indexOf('\n## ', start + 3);
    const end = after === -1 ? text.length : after + 1;
    const block = text.slice(start, end);
    const nl = block.indexOf('\n');
    return { file: f, start, end, heading: nl === -1 ? block : block.slice(0, nl), body: nl === -1 ? '' : block.slice(nl + 1) };
  }
  return null;
}

function lastIds(index) {
  const m = index.match(/Last IDs:\s*S-(\d+)\s*,\s*Q-(\d+)/i);
  return m ? { s: Number(m[1]), q: Number(m[2]) } : { s: 0, q: 0 };
}

function highestId(files, prefix) {
  let max = 0;
  for (const text of Object.values(files)) {
    for (const m of text.matchAll(new RegExp(`(?:^## |^\\s*-\\s*)${prefix}-(\\d+)\\|`, 'gm'))) max = Math.max(max, Number(m[1]));
  }
  return max;
}

function indexLines(index) {
  return index.split('\n').filter((l) => /^\s*-\s*[SQ]-\d+\|/.test(l));
}

function setIndexLine(index, prefix, id, line) {
  const re = new RegExp(`^\\s*-\\s*${prefix}-0*${id}\\|.*$`, 'm');
  if (re.test(index)) return index.replace(re, line);
  const marker = '<!-- end of index -->';
  if (index.includes(marker)) return index.replace(marker, `${line}\n${marker}`);
  return index.replace(/\s*$/, `\n${line}\n`);
}

function formatRanges(set) {
  const nums = [...set].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    out.push(j > i ? `${nums[i]}-${nums[j]}` : `${nums[i]}`);
    i = j;
  }
  return out.join(', ') || 'none';
}

function setSynced(index, num) {
  const m = index.match(/(Synced tasks:\s*)([^*\n(]*)/i);
  if (!m) return index.replace(/\s*$/, `\n**Synced tasks: ${num}.**\n`);
  const set = parseRanges(m[2]);
  set.add(num);
  return index.replace(m[0], `${m[1]}${formatRanges(set)}.`);
}

function setLastIds(index, s, q) {
  if (/Last IDs:\s*S-\d+\s*,\s*Q-\d+/i.test(index)) return index.replace(/Last IDs:\s*S-\d+\s*,\s*Q-\d+/i, `Last IDs: S-${pad(s)}, Q-${pad(q)}`);
  return index.replace(/\s*$/, `\n**Last IDs: S-${pad(s)}, Q-${pad(q)}.**\n`);
}

const appendSection = (text, block) => text.replace(/\s*$/, '\n\n') + block.replace(/\s*$/, '\n');

function changedEntries(body) {
  const line = (body.match(/^- \*\*Changed:\*\*\s*(.*)$/m) || [])[1] || '';
  return [...line.matchAll(/TASK-\d+(?:\s*\([^)]*\))?/g)].map((m) => m[0]);
}

// Applies one task's deltas to an in-memory copy of the docs. Returns { files, changes, conflicts }.
export function applyTask(task, docsIn, { date = today(), source } = {}) {
  const files = { ...docsIn };
  const changes = [];
  const conflicts = [];
  const tag = `TASK-${task.num}`;
  let ids = lastIds(files['SYSTEM.md']);
  ids = { s: Math.max(ids.s, highestId(files, 'S')), q: Math.max(ids.q, highestId(files, 'Q')) };
  const src = source || tag;

  for (const d of task.delta.deltas) {
    if (d.kind === 'ADDED') {
      const dup = indexLines(files['SYSTEM.md']).find((l) => {
        const m = l.match(/S-\d+\|(\w+)\|([\w-]+)\|[^:]*:\s*(.*?)\s*(?:\(\d{4}-\d{2}-\d{2}\))?\s*$/);
        return m && m[1] === d.doc && m[2] === d.area && norm(m[3]) === norm(d.title);
      });
      if (dup) {
        conflicts.push(`ADDED ${d.doc}|${d.area}: "${d.title}" already exists (${dup.trim().slice(2, 40)}...): extend that section instead`);
        continue;
      }
      ids.s += 1;
      const id = `S-${pad(ids.s)}`;
      const f = DOCS[d.doc];
      files[f] = appendSection(files[f], `## ${id}|${d.area}|${tag} ${date}: ${d.title}\n\n- **Changed:** ${tag} (${date})\n- **Source:** ${src}\n\n${d.body}\n`);
      files['SYSTEM.md'] = setIndexLine(files['SYSTEM.md'], 'S', ids.s, `- ${id}|${d.doc}|${d.area}|${tag}: ${d.title} (${date})`);
      changes.push(`added ${id} in ${f}: ${d.title}`);
    } else if (d.kind === 'MODIFIED' || d.kind === 'REMOVED') {
      const sec = findSection(files, 'S', d.id);
      if (!sec) {
        conflicts.push(`${d.kind} S-${d.id}: no such section in the system docs`);
        continue;
      }
      const hm = sec.heading.match(/^## S-(\d+)\|([\w-]+)\|[^ ]*\s+[\d-]+:\s*(.*)$/) || [];
      const area = hm[2] || 'general';
      const oldTitle = (hm[3] || '').replace(/^\(removed\)\s*/, '');
      if (/^\(removed\)/.test(hm[3] || '')) {
        conflicts.push(`${d.kind} S-${d.id}: the section was already removed`);
        continue;
      }
      const entries = changedEntries(sec.body);
      const current = entries.length ? entries[entries.length - 1].match(/TASK-\d+/)[0] : 'seed';
      if (d.kind === 'MODIFIED' && d.base !== current) {
        conflicts.push(`MODIFIED S-${d.id}: planned on ${d.base}, but the section was changed since by ${current}`);
        continue;
      }
      const changed = [...entries, `${tag} (${date})`].slice(-5).join(', ');
      const oldSource = (sec.body.match(/^- \*\*Source:\*\*\s*(.*)$/m) || [])[1] || '';
      const sourceLine = [...new Set([...oldSource.split(/\s*[,;]\s*/), ...src.split(/\s*,\s*/)].filter(Boolean))].join(', ');
      const doc = Object.keys(DOCS).find((k) => DOCS[k] === sec.file);
      const title = d.kind === 'REMOVED' ? `(removed) ${oldTitle}` : d.title || oldTitle;
      const body = d.kind === 'REMOVED' ? `Removed by ${tag} (${date}): ${d.reason}` : d.body;
      const block = `## S-${pad(d.id)}|${area}|${tag} ${date}: ${title}\n\n- **Changed:** ${changed}\n- **Source:** ${sourceLine}\n\n${body}\n\n`;
      const text = files[sec.file];
      files[sec.file] = text.slice(0, sec.start) + block + text.slice(sec.end).replace(/^\n+/, '');
      files['SYSTEM.md'] = setIndexLine(files['SYSTEM.md'], 'S', d.id, `- S-${pad(d.id)}|${doc}|${area}|${tag}: ${title} (${date})`);
      changes.push(`${d.kind === 'REMOVED' ? 'removed' : 'rewrote'} S-${pad(d.id)} in ${sec.file}`);
    } else if (d.kind === 'SETTLED') {
      const dup = indexLines(files['SYSTEM.md']).find((l) => {
        const m = l.match(/Q-\d+\|(\w+)\|([\w-]+)\|[^:]*:\s*(.*?)\s*(?:→|->)/);
        return m && !/superseded/i.test(l) && m[1] === d.doc && m[2] === d.area && norm(m[3]) === norm(d.question);
      });
      if (dup) {
        conflicts.push(`SETTLED ${d.doc}|${d.area}: "${d.question}" is already settled (${dup.trim().slice(2, 8).replace(/\|.*/, '')}): Isabel decides whether it supersedes`);
        continue;
      }
      ids.q += 1;
      const id = `Q-${pad(ids.q)}`;
      const f = DOCS[d.doc];
      const extra = d.body ? `\n${d.body}\n` : '';
      files[f] = appendSection(files[f], `## ${id}|${d.area}|${tag} ${date}: ${d.question}\n\n- **Answer (settled):** ${d.answer}\n- **Asked by / where:** ${src}\n- **Applies to:** none\n${extra}`);
      files['SYSTEM.md'] = setIndexLine(files['SYSTEM.md'], 'Q', ids.q, `- ${id}|${d.doc}|${d.area}|${tag}: ${d.question} → ${d.answer} (${date})`);
      changes.push(`settled ${id} in ${f}: ${d.question}`);
    }
  }
  files['SYSTEM.md'] = setLastIds(files['SYSTEM.md'], ids.s, ids.q);
  files['SYSTEM.md'] = setSynced(files['SYSTEM.md'], task.num);
  return { files, changes, conflicts };
}

// --- Finding things in the depot -------------------------------------------------

function paths(root) {
  const depot = resolveDepot(root);
  const tasksDir = depot.mode === 'global' ? join(depot.branchDir, 'tasks') : join(root, '.agents', 'tasks');
  const specsDir = depot.mode === 'global' ? join(depot.branchDir, 'specs') : join(root, '.agents', 'specs');
  return { depot, tasksDir, specsDir, archiveDir: depot.files.archive, systemDir: dirname(depot.files.system), root };
}

function walk(dir, out = [], depth = 0, skip = new Set()) {
  if (depth > 6 || !existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (!skip.has(e.name.toLowerCase())) walk(p, out, depth + 1, skip);
    } else if (/^TASK-\d+.*\.md$/i.test(e.name)) out.push(p);
  }
  return out;
}

function openTaskFiles(P) {
  return walk(P.tasksDir, [], 0, new Set(['archive', 'evidence', 'quick-fixes']));
}

function findTask(P, num) {
  const all = [...walk(P.tasksDir, [], 0, new Set(['evidence', 'quick-fixes'])), ...walk(P.archiveDir, [], 0, new Set(['evidence', 'quick-fixes']))];
  const hits = [...new Set(all)].filter((p) => Number((basename(p).match(/^TASK-(\d+)/i) || [])[1]) === num);
  return hits[0] || null;
}

const isUnder = (p, dir) => p.startsWith(dir.endsWith(sep) ? dir : dir + sep);

function featureOf(task, override) {
  if (override) return override;
  const m = String(task.spec || '').match(/specs[\\/]+([^\\/`\s]+)/);
  return m ? m[1] : 'misc';
}

// Plan files under the specs folder: every <feature>/plan.md in the v0.7.4 format.
function planFiles(P) {
  if (!existsSync(P.specsDir)) return [];
  return readdirSync(P.specsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(P.specsDir, e.name, 'plan.md')))
    .map((e) => join(P.specsDir, e.name, 'plan.md'))
    .filter((p) => isPlanText(readText(p)))
    .sort();
}

// "<feature>", "path/to/plan.md" -> a plan path, or null.
function planArg(P, a) {
  if (/plan\.md$/i.test(a)) return existsSync(a) ? a : existsSync(join(P.root, a)) ? join(P.root, a) : null;
  if (/^(?:TASK-)?\d+$/i.test(a)) return null;
  const p = join(P.specsDir, a, 'plan.md');
  return existsSync(p) ? p : null;
}

function taskNums(args) {
  return args.map((a) => Number((String(a).match(/^(?:TASK-)?(\d+)$/i) || [])[1])).filter(Boolean);
}

// --- Commands --------------------------------------------------------------------

function cmdValidate(P, args, opts) {
  let list;
  const nums = taskNums(args);
  const plans = args.map((a) => planArg(P, a)).filter(Boolean);
  if (nums.length || plans.length) list = [...plans, ...nums.map((n) => findTask(P, n) || `TASK-${n}`)];
  else if (args.length) list = args.filter((a) => /\.md$/i.test(a));
  else list = [...planFiles(P).filter((p) => readPlan(p).status !== 'done'), ...openTaskFiles(P)];
  if (!list.length) {
    console.log('sof validate: no active plans and no open task files.');
    return 0;
  }
  let docs = null;
  try {
    docs = loadDocs(P.systemDir);
  } catch {}
  let bad = 0;
  for (const item of list) {
    if (!existsSync(item)) {
      console.log(`${item}: NOT FOUND`);
      bad++;
      continue;
    }
    const isPlan = isPlanText(readText(item));
    const task = isPlan ? readPlan(item) : readTask(item);
    const { errors, warnings } = isPlan ? validatePlan(task) : validateTask(task);
    if (docs) {
      for (const d of task.delta.deltas) {
        if ((d.kind !== 'MODIFIED' && d.kind !== 'REMOVED') || !d.id) continue;
        const sec = findSection(docs, 'S', d.id);
        if (!sec) {
          errors.push(`${d.kind} S-${d.id}: no such section in the system docs`);
          continue;
        }
        if (d.kind === 'MODIFIED') {
          const e = changedEntries(sec.body);
          const cur = e.length ? e[e.length - 1].match(/TASK-\d+/)[0] : 'seed';
          if (cur !== d.base) warnings.push(`MODIFIED S-${d.id}: base is ${d.base} but the section was last changed by ${cur}; re-read it`);
        }
      }
    }
    const name = relative(P.root, item) || item;
    if (errors.length) bad++;
    if (!errors.length && !warnings.length) {
      const what = isPlan ? `plan, ${task.tasks.length} task${task.tasks.length === 1 ? '' : 's'}, ` : '';
      if (!opts.quiet) console.log(`OK  ${name} (${what}${task.delta.none ? 'no doc deltas' : `${task.delta.deltas.length} doc delta${task.delta.deltas.length === 1 ? '' : 's'}`})`);
      continue;
    }
    console.log(`${errors.length ? 'FIX' : 'OK '} ${name}`);
    for (const e of errors) console.log(`  error: ${e}`);
    for (const w of warnings) console.log(`  warning: ${w}`);
  }
  console.log(bad ? `\n${bad} of ${list.length} file(s) need fixing.` : `\nAll ${list.length} file(s) pass.`);
  return bad ? 1 : 0;
}

async function cmdArchive(P, args, opts) {
  let nums = taskNums(args);
  let plans = args.map((a) => planArg(P, a)).filter(Boolean);
  const bad = args.filter((a) => !planArg(P, a) && !/^(?:TASK-)?\d+$/i.test(a));
  for (const a of bad) console.log(`${a}: no plan found (looked for ${join(P.specsDir, a, 'plan.md')})`);
  if (!args.length) {
    const { systemStatus } = await import('./system-docs.mjs');
    const st = systemStatus(P.depot);
    nums = st.unsynced;
    plans = (st.plans || []).map((f) => join(P.specsDir, f, 'plan.md'));
    if (!nums.length && !plans.length) {
      console.log('sof archive: the system docs are up to date (no approved plan or task waiting).');
      return 0;
    }
  }
  if (bad.length && !nums.length && !plans.length) return 1;
  let docs;
  try {
    docs = loadDocs(P.systemDir);
  } catch (e) {
    console.log(`sof archive: ${e.message}. Seed the system docs first (/update-docs seed).`);
    return 1;
  }
  const done = [];
  const forIsabel = [];
  let errors = 0;
  for (const path of plans) {
    const plan = readPlan(path);
    const label = `Plan ${plan.feature}`;
    if (plan.status === 'done') {
      console.log(`${label}: already done (Status: done). Nothing to do.`);
      continue;
    }
    if (plan.verdict !== 'APPROVED') {
      console.log(`${label}: not approved yet (Final review verdict: ${plan.verdict || 'none'}). Nothing done.`);
      errors++;
      continue;
    }
    const v = validatePlan(plan);
    if (v.errors.length) {
      console.log(`${label}: the plan has errors; nothing applied:`);
      for (const e of v.errors) console.log(`  error: ${e}`);
      errors++;
      continue;
    }
    const tag = `TASK-${plan.num}`;
    const source = `${relative(P.root, path) || path}, TASK-${Math.min(...plan.nums)}..${plan.num}`;
    const res = applyTask(plan, docs, { source });
    if (res.conflicts.length) {
      forIsabel.push(...res.conflicts.map((c) => `${label} (${tag}): ${c}`));
      continue;
    }
    for (const n of plan.nums) res.files['SYSTEM.md'] = setSynced(res.files['SYSTEM.md'], n);
    docs = res.files;
    done.push(`${plan.feature} (TASK-${Math.min(...plan.nums)}..${plan.num})`);
    console.log(`${label}: ${res.changes.length ? res.changes.join('; ') : 'nothing doc-worthy'}${opts.dryRun ? ' (dry run)' : ''}`);
    if (!opts.dryRun) {
      for (const [f, text] of Object.entries(docs)) {
        const p = join(P.systemDir, f);
        if (!existsSync(p) || readText(p) !== text) writeFileSync(p, text);
      }
      writeFileSync(path, setPlanStatus(readFileSync(path, 'utf8'), 'done'));
      console.log(`${label}: Status set to done`);
    }
  }
  for (const num of nums) {
    const path = findTask(P, num);
    if (!path) {
      console.log(`TASK-${num}: task file not found`);
      errors++;
      continue;
    }
    const task = readTask(path);
    if (task.verdict !== 'APPROVED') {
      console.log(`TASK-${num}: not approved yet (Review verdict: ${task.verdict || 'none'}). Nothing done.`);
      errors++;
      continue;
    }
    if (task.delta.errors.length) {
      console.log(`TASK-${num}: the Doc deltas have errors; nothing applied:`);
      for (const e of task.delta.errors) console.log(`  error: ${e}`);
      errors++;
      continue;
    }
    // Move an approved task into the archive (Douglas usually did already).
    let finalPath = path;
    if (!isUnder(path, P.archiveDir)) {
      finalPath = join(P.archiveDir, featureOf(task, opts.feature), basename(path));
      if (!opts.dryRun) {
        mkdirSync(dirname(finalPath), { recursive: true });
        renameSync(path, finalPath);
      }
      console.log(`TASK-${num}: moved to ${relative(P.root, finalPath) || finalPath}`);
    }
    if (task.delta.missing) {
      forIsabel.push(`TASK-${num}: no Doc deltas section (planned before v0.7): send Isabel to sync it`);
      continue;
    }
    const source = [task.spec ? task.spec.replace(/`/g, '').split(',')[0].trim() : '', `TASK-${num}`].filter(Boolean).join(', ');
    const res = applyTask(task, docs, { source });
    if (res.conflicts.length) {
      forIsabel.push(...res.conflicts.map((c) => `TASK-${num}: ${c}`));
      continue;
    }
    docs = res.files;
    done.push(`TASK-${num}`);
    console.log(`TASK-${num}: ${res.changes.length ? res.changes.join('; ') : 'nothing doc-worthy'}${opts.dryRun ? ' (dry run)' : ''}`);
    if (!opts.dryRun) {
      for (const [f, text] of Object.entries(docs)) {
        const p = join(P.systemDir, f);
        if (!existsSync(p) || readText(p) !== text) writeFileSync(p, text);
      }
    }
  }
  if (done.length) console.log(`\nApplied to the system docs: ${done.join(', ')}.${opts.dryRun ? ' (dry run: nothing written)' : ''}`);
  if (forIsabel.length) {
    console.log('\nFor Isabel (nothing was written for these):');
    for (const l of forIsabel) console.log(`  ${l}`);
    console.log('Send isabel with "Mission: conflict" and these lines (update-docs skill).');
  }
  return errors ? 1 : forIsabel.length ? 2 : 0;
}

// sof status: every unfinished plan, on every branch of the depot, with its tasks left and next step.
// Reads files only; starts no agent. Used by /sof-auto status.
function cmdStatus(P) {
  const plans = [];
  if (P.depot.mode === 'global') {
    const branches = join(P.depot.branchDir, '..');
    for (const b of existsSync(branches) ? readdirSync(branches, { withFileTypes: true }) : []) {
      if (!b.isDirectory()) continue;
      const specs = join(branches, b.name, 'specs');
      for (const f of existsSync(specs) ? readdirSync(specs, { withFileTypes: true }) : []) {
        const p = join(specs, f.name, 'plan.md');
        if (f.isDirectory() && existsSync(p) && isPlanText(readText(p))) plans.push({ path: p, folder: b.name });
      }
    }
  } else {
    for (const p of planFiles(P)) plans.push({ path: p, folder: '' });
  }
  const current = P.depot.branch ? P.depot.branch.name : '';
  const rows = [];
  for (const { path, folder } of plans.sort((a, b) => a.path.localeCompare(b.path))) {
    const plan = readPlan(path);
    if (plan.status === 'done') continue;
    const hold = plan.tasks.filter((t) => /\bHOLD\b/.test(t.heading) || /\bHOLD\b/i.test(t.effort));
    const left = plan.tasks.filter((t) => t.open > 0 || t.verdict !== 'APPROVED');
    let next = '';
    for (const t of plan.tasks) {
      if (hold.includes(t)) continue;
      const m = t.text.match(/^\s*- \[ \]\s*(.*)$/m);
      if (m) { next = `TASK-${t.num}: ${m[1].slice(0, 100)}`; break; }
      if (t.verdict !== 'APPROVED') { next = `TASK-${t.num}: Pelican review`; break; }
    }
    if (!next) next = plan.verdict === 'APPROVED' ? 'sof archive (final review APPROVED)' : 'Douglas final review';
    const branch = plan.branch || folder || '?';
    rows.push(`${branch === current ? '* ' : '  '}${branch} | ${plan.feature} | ${left.length} of ${plan.tasks.length} task(s) left${hold.length ? `, ${hold.length} on HOLD` : ''} | next: ${next}`);
  }
  if (!rows.length) {
    console.log('sof status: no unfinished plans in this depot.');
    return 0;
  }
  console.log(`Unfinished plans (* = current branch ${current || '?'}):`);
  for (const r of rows) console.log(r);
  return 0;
}

function help() {
  console.log(`sof: the mechanical steps of Spirit of Fire (no agent, no tokens)
  node .claude/hooks/sof.mjs status
        every unfinished plan on every branch: tasks left and the next step (no agent; used by /sof-auto status)
  node .claude/hooks/sof.mjs validate [<feature> | plan.md | TASK-N ...]
        check plans and task files (default: every active plan and every open task file)
  node .claude/hooks/sof.mjs archive [<feature> | plan.md | TASK-N ...]
        apply an approved plan's (or approved tasks') Doc deltas to the system docs; a plan becomes "Status: done"
        --dry-run   show what would change          --feature <name>   archive folder for a task file not archived yet
Exit codes: 0 done, 1 fix the plan or task file, 2 something needs Isabel (conflicts listed).`);
}

export async function main(argv) {
  const [cmd, ...rest] = argv;
  const opts = { dryRun: false, quiet: false, feature: null };
  const args = [];
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--dry-run') opts.dryRun = true;
    else if (rest[i] === '--quiet') opts.quiet = true;
    else if (rest[i] === '--feature') opts.feature = rest[++i];
    else args.push(...rest[i].split(',').filter(Boolean));
  }
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const P = paths(root);
  if (cmd === 'status') return cmdStatus(P);
  if (cmd === 'validate') return cmdValidate(P, args, opts);
  if (cmd === 'archive') return cmdArchive(P, args, opts);
  help();
  return cmd && !['help', '--help', '-h'].includes(cmd) ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (e) => {
      console.error(`sof: ${e.message}`);
      process.exit(1);
    }
  );
}
