// Spirit of Fire: system docs status (used by the session brief and the docs reminder).
// Compares the approved tasks in the archive with the "Synced tasks:" line in SYSTEM.md
// and returns the approved TASK numbers Isabel has not applied to the system docs yet.
// Quick fixes (archive/quick-fixes/) are left out: the Marines' small fixes rarely change the docs.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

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

// { exists, empty, unsynced: [numbers], path }  empty = nothing written yet (Last IDs: S-000, Q-000)
export function systemStatus(depot) {
  const path = depot.files.system;
  if (!path || !existsSync(path)) return { exists: false, empty: true, unsynced: [], path };
  const text = readFileSync(path, 'utf8');
  const line = (text.match(/Synced tasks:\s*([^*\n(]*)/i) || [])[1] || '';
  const synced = parseRanges(line);
  const unsynced = [...approvedTasks(depot.files.archive)].filter((n) => !synced.has(n)).sort((a, b) => a - b);
  const empty = /Last IDs:\s*S-0+\s*,\s*Q-0+\b/i.test(text);
  return { exists: true, empty, unsynced, path };
}

export const taskList = (nums, max = 8) =>
  nums.slice(0, max).map((n) => `TASK-${n}`).join(', ') + (nums.length > max ? ` and ${nums.length - max} more` : '');
