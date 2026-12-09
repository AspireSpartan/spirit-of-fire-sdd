// Spirit of Fire: system docs status (used by the session brief and the docs reminder).
// Compares the approved tasks in the archive with the "Synced tasks:" line in SYSTEM.md
// and returns the approved TASK numbers Isabel has not applied to the system docs yet.
// Quick fixes (archive/quick-fixes/) are left out: the Marines' small fixes rarely change the docs.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const SKIP_DIRS = new Set(['quick-fixes', 'evidence', 'requires-review']);

// "1-14, 16" -> Set {1..14, 16}; "none" -> empty
export function parseRanges(text) {
  const set = new Set();
  for (const part of String(text || '').replace(/[.\s]+$/, '').split(',')) {
    const m = part.trim().match(/^(?:TASK-)?(\d+)(?:\s*(?:-|\.\.)\s*(?:TASK-)?(\d+))?$/i);
    if (!m) continue;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let n = Math.min(a, b); n <= Math.max(a, b) && n - a < 100000; n++) set.add(n);
  }
  return set;
}

function approvedTasks(dir, found = new Set(), depth = 0) {
  if (depth > 6 || !existsSync(dir)) return found;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name.toLowerCase())) approvedTasks(join(dir, entry.name), found, depth + 1);
    } else {
      const m = entry.name.match(/^TASK-(\d+)/i);
      if (m && entry.name.toLowerCase().endsWith('.md')) found.add(Number(m[1]));
    }
  }
  return found;
}

// v0.7.4 plan files: <specs>/<feature>/plan.md. The specs folder sits next to the tasks folder.
export function specsDir(depot) {
  if (depot.mode === 'global' && depot.branchDir) return join(depot.branchDir, 'specs');
  return depot.files && depot.files.system ? join(dirname(dirname(depot.files.system)), 'specs') : null;
}

// Plans whose final review is APPROVED but whose Status is not "done" yet (sof archive has not run).
export function approvedPlans(depot) {
  const dir = specsDir(depot);
  const out = [];
  if (!dir || !existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const p = join(dir, entry.name, 'plan.md');
    if (!existsSync(p)) continue;
    const text = readFileSync(p, 'utf8');
    if (!/^### TASK-\d+/m.test(text)) continue; // an old-style plan (TASK files) is tracked by its tasks
    if (/^\*\*Status:\*\*\s*done\b/mi.test(text)) continue;
    const final = (text.split(/^## Final review\b.*$/m)[1] || '').split(/^## /m)[0];
    const verdicts = [...final.matchAll(/\b(APPROVED|CHANGES REQUESTED)\b/g)].map((m) => m[1]);
    if (verdicts[verdicts.length - 1] === 'APPROVED') out.push(entry.name);
  }
  return out.sort();
}

// { exists, empty, unsynced: [numbers], plans: [features], path }  empty = nothing written yet (Last IDs: S-000, Q-000)
export function systemStatus(depot) {
  const path = depot.files.system;
  if (!path || !existsSync(path)) return { exists: false, empty: true, unsynced: [], plans: [], path };
  const text = readFileSync(path, 'utf8');
  const line = (text.match(/Synced tasks:\s*([^*\n(]*)/i) || [])[1] || '';
  const synced = parseRanges(line);
  const unsynced = [...approvedTasks(depot.files.archive)].filter((n) => !synced.has(n)).sort((a, b) => a - b);
  const empty = /Last IDs:\s*S-0+\s*,\s*Q-0+\b/i.test(text);
  return { exists: true, empty, unsynced, plans: approvedPlans(depot), path };
}

export const taskList = (nums, max = 8) =>
  nums.slice(0, max).map((n) => `TASK-${n}`).join(', ') + (nums.length > max ? ` and ${nums.length - max} more` : '');
