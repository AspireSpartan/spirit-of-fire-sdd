// Spirit of Fire: superpowers rule and global living docs (run by install.ps1 and install.sh).
// Node, no packages, no tokens. Safe to run again: it creates what is missing, inserts what is
// absent, refreshes only the marked parts it owns, and never overwrites a file you edited.
//
//   node living-docs.mjs --package <repo folder> --version v0.7.1
//        [--superpowers-dir <folder for SUPERPOWERS.md>]   (leave out to skip the superpowers rule)
//        [--claude-md <CLAUDE.md to load it from> --import-line "@..." --import yes|no]
//        [--docs-dir <folder for the living docs>]        (leave out to skip the living docs)
//        [--agents-dir <dir>] [--skills-dir <dir>]
//        [--plugins-dir <dir>] [--stamp yyyyMMdd-HHmmss] [--date yyyy-mm-dd] [--hostname <name>]
//
// Every change is reported as CREATED, INSERTED, UPDATED or SKIPPED (already present); anything it
// will not decide for you is NEEDS YOU. Exit 0 unless something really failed (exit 1).
// Every file it edits is first copied to <name>.bak-<stamp>.
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { homedir, hostname as osHostname } from 'node:os';

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) args[a.slice(2)] = process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[++i] : 'yes';
}
if (!args.package || !args.version || (!args['superpowers-dir'] && !args['docs-dir'])) {
  console.log('FAILED: usage: node living-docs.mjs --package <repo> --version <v> [--superpowers-dir <dir>] [--docs-dir <dir>] [...] (see the header of this file)');
  process.exit(1);
}

const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const stamp = args.stamp || `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
const today = args.date || `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const host = args.hostname || osHostname();
const version = args.version;
const pkg = args.package;
const templates = join(pkg, 'user-level', 'tools', 'living-docs', 'templates');
const SKILLS = ['systematic-debugging', 'test-driven-development', 'verification-before-completion', 'requesting-code-review'];
const MARKER_2E = '## 2e. Maintenance with superpowers';
const GEN_START = '<!-- sof:generated:start -->';
const GEN_END = '<!-- sof:generated:end -->';

const report = [];
process.on('uncaughtException', (err) => {
  console.log(report.join('\n'));
  console.log(`FAILED: ${err.message}`);
  process.exit(1);
});
const say = (kind, text) => report.push(`${kind}: ${text}`);
const read = (p) => readFileSync(p, 'utf8');
const eol = (text) => (text.includes('\r\n') ? '\r\n' : '\n');
const fill = (text) => text.replaceAll('{{VERSION}}', version).replaceAll('{{DATE}}', today).replaceAll('{{HOSTNAME}}', host);

const createdNow = new Set(); // files created this run need no backup
function backup(path) {
  if (!createdNow.has(path)) copyFileSync(path, `${path}.bak-${stamp}`);
}
function create(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  createdNow.add(path);
  say('CREATED', path);
}
// Write an edited file only when it changed, after a backup.
function edit(path, before, after, what) {
  if (after === before) return false;
  backup(path);
  writeFileSync(path, after);
  if (!createdNow.has(path)) say(what.startsWith('UPDATED') ? 'UPDATED' : 'INSERTED', `${path} (${what.replace(/^UPDATED /, '')})`);
  return true;
}

// --- 1. Superpowers plugin check (never installs it) ---------------------------
function findSkills(root, maxDepth = 8) {
  const found = new Set();
  let visited = 0;
  const walk = (dir, depth) => {
    if (depth > maxDepth || visited > 20000) return;
    let entries = [];
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (!e.isDirectory() || e.name === 'node_modules' || e.name === '.git') continue;
      visited++;
      const full = join(dir, e.name);
      if (SKILLS.includes(e.name) && existsSync(join(full, 'SKILL.md'))) found.add(e.name);
      walk(full, depth + 1);
    }
  };
  if (existsSync(root)) walk(root, 0);
  return found;
}
const spDir = args['superpowers-dir'];
const spPath = spDir ? join(spDir, 'SUPERPOWERS.md') : '';
let pluginOk = false;
let importPresent = false;
if (spDir) {
const pluginsDir = args['plugins-dir'] || join(homedir(), '.claude', 'plugins');
const foundSkills = findSkills(pluginsDir);
const missingSkills = SKILLS.filter((s) => !foundSkills.has(s));
pluginOk = missingSkills.length === 0;
if (pluginOk) say('SKIPPED', `superpowers plugin found (${SKILLS.join(', ')})`);
else if (foundSkills.size === 0) say('NEEDS YOU', `install the superpowers plugin in Claude Code (obra/superpowers); none of its skills were found under ${pluginsDir}. The installer never installs plugins for you.`);
else say('NEEDS YOU', `the superpowers plugin is missing these skills: ${missingSkills.join(', ')} (looked under ${pluginsDir}). Update or reinstall the plugin.`);

// --- 2. The global rule: SUPERPOWERS.md, and the import line on opt-in ----------
if (!existsSync(spPath)) create(spPath, fill(read(join(templates, 'SUPERPOWERS.md'))));
else if (read(spPath).includes(MARKER_2E)) say('SKIPPED', `${spPath} (already present; never overwritten)`);
else say('NEEDS YOU', `${spPath} exists but has no "${MARKER_2E}" section. It was left alone; compare it with ${join(templates, 'SUPERPOWERS.md')}.`);

if (args['claude-md'] && args['import-line']) {
  const cm = args['claude-md'];
  const line = args['import-line'];
  const has = existsSync(cm) && read(cm).split(/\r?\n/).some((l) => l.trim() === line);
  importPresent = has;
  if (args.import === 'yes') {
    if (has) say('SKIPPED', `${cm} already loads ${line}`);
    else if (!existsSync(cm)) {
      create(cm, `# My Claude Code instructions (all projects)\n\n${line}\n`);
      importPresent = true;
    } else {
      const before = read(cm);
      const nl = eol(before);
      const after = before.replace(/(\r?\n)*$/, '') + `${nl}${nl}${line}${nl}`;
      edit(cm, before, after, `added ${line}`);
      importPresent = true;
    }
  } else if (has) {
    say('SKIPPED', `${cm} already loads ${line} (left as it is)`);
  } else {
    say('SKIPPED', `superpowers is not loaded (you said no). To turn it on later, add this line to ${cm}: ${line}`);
  }
}
} // end superpowers

// --- 3. Global living docs --------------------------------------------------------
function firstSentence(text, max = 140) {
  let s = String(text || '').replace(/^["']|["']$/g, '').trim();
  const cut = s.search(/\.\s|\.$/);
  if (cut > 0) s = s.slice(0, cut + 1);
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
}
function frontmatter(path) {
  const out = {};
  try {
    const m = read(path).match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (m) for (const l of m[1].split(/\r?\n/)) { const k = l.match(/^(\w[\w-]*):\s*(.*)$/); if (k) out[k[1]] = k[2]; }
  } catch { /* unreadable: empty */ }
  return out;
}
const sorted = (dir, filter) => (existsSync(dir) ? readdirSync(dir).filter(filter).sort() : []);

function generatedBlock() {
  const agentsPkg = join(pkg, 'user-level', 'agents');
  const skillsPkg = join(pkg, 'user-level', 'skills');
  const hooksPkg = join(pkg, 'project-template', '.claude', 'hooks');
  const agentsDir = args['agents-dir'];
  const skillsDir = args['skills-dir'];
  const lines = [GEN_START, `Generated by the Spirit of Fire ${version} installer.`, '', '### Crew (agents)', '| Agent | Model | Role |', '|---|---|---|'];
  for (const f of sorted(agentsPkg, (n) => n.endsWith('.md'))) {
    const installed = agentsDir && existsSync(join(agentsDir, f)) ? join(agentsDir, f) : join(agentsPkg, f);
    const fm = frontmatter(installed);
    lines.push(`| \`${fm.name || f.replace(/\.md$/, '')}\` | ${fm.model || '-'} | ${firstSentence(fm.description).replace(/\|/g, '/')} |`);
  }
  lines.push('', '### Skills');
  for (const d of sorted(skillsPkg, (n) => existsSync(join(skillsPkg, n, 'SKILL.md')))) {
    const installed = skillsDir && existsSync(join(skillsDir, d, 'SKILL.md')) ? join(skillsDir, d, 'SKILL.md') : join(skillsPkg, d, 'SKILL.md');
    lines.push(`- \`${d}\`: ${firstSentence(frontmatter(installed).description)}`);
  }
  lines.push('', '### Hooks (in each project, `.claude/hooks/`)');
  for (const f of sorted(hooksPkg, (n) => n.endsWith('.mjs'))) {
    const first = (read(join(hooksPkg, f)).split(/\r?\n/)[0] || '').replace(/^\/\/\s*/, '').replace(/^Spirit of Fire:\s*/, '');
    const desc = firstSentence(first);
    lines.push(`- \`${f}\`: ${desc.charAt(0).toUpperCase()}${desc.slice(1)}`);
  }
  lines.push('', '### Where the pieces live');
  if (agentsDir) lines.push(`- Agents: \`${agentsDir}\``);
  if (skillsDir) lines.push(`- Skills: \`${skillsDir}\``);
  if (spDir) {
    lines.push(`- Superpowers rule: \`${spPath}\` (${importPresent ? 'loaded in every project' : 'not loaded yet: add the import line to ~/.claude/CLAUDE.md'})`);
    lines.push(`- Superpowers plugin: ${pluginOk ? 'found' : 'not found: install it in Claude Code'}`);
  } else lines.push('- Superpowers rule: not installed (skipped in the installer)');
  lines.push(GEN_END);
  return lines;
}

function insertTableRows(text, rows) {
  const nl = eol(text);
  const lines = text.split(/\r?\n/);
  const sep = lines.findIndex((l) => /^\|(\s*-+\s*\|)+\s*$/.test(l));
  if (sep === -1) return null;
  let end = sep;
  while (end + 1 < lines.length && lines[end + 1].startsWith('|')) end++;
  lines.splice(end + 1, 0, ...rows);
  return lines.join(nl);
}

const docsDir = args['docs-dir'];
if (docsDir) {
  const created = new Set();
  for (const f of ['README.md', 'HOW_IT_WORKS.md', 'CUSTOMIZATIONS.md', 'NEW_DEVICE_SETUP.md', 'CHANGELOG.md']) {
    const p = join(docsDir, f);
    if (!existsSync(p)) { create(p, fill(read(join(templates, '_docs', f)))); created.add(f); }
    else say('SKIPPED', `${p} (exists; only its marked parts are checked below)`);
  }

  // README: the "Current version" line only.
  const readme = join(docsDir, 'README.md');
  {
    const before = read(readme);
    const re = /^\*\*Current version:\*\*.*$/m;
    if (!re.test(before)) say('NEEDS YOU', `${readme} has no "**Current version:**" line; not updated`);
    else {
      const current = before.match(re)[0];
      if (current.startsWith(`**Current version:** ${version} `)) { if (!created.has('README.md')) say('SKIPPED', `${readme} (already says ${version})`); }
      else edit(readme, before, before.replace(re, `**Current version:** ${version} + superpowers TDD path. Last updated ${today}.`), `UPDATED current version to ${version}`);
    }
  }

  // HOW_IT_WORKS: the generated block between the markers, regenerated from the installed files.
  const how = join(docsDir, 'HOW_IT_WORKS.md');
  {
    const before = read(how);
    const nl = eol(before);
    const s = before.indexOf(GEN_START);
    const e = before.indexOf(GEN_END);
    if (s === -1 || e === -1 || e < s) say('NEEDS YOU', `${how} has no ${GEN_START} ... ${GEN_END} block; the installed-parts list was not refreshed`);
    else {
      const after = before.slice(0, s) + generatedBlock().join(nl) + before.slice(e + GEN_END.length);
      if (!edit(how, before, after, 'UPDATED installed-parts block') && !created.has('HOW_IT_WORKS.md')) say('SKIPPED', `${how} (installed-parts block already current)`);
    }
  }

  // CUSTOMIZATIONS: the two rows, if absent.
  const cust = join(docsDir, 'CUSTOMIZATIONS.md');
  {
    const before = read(cust);
    const rows = [];
    if (spDir && !before.includes('Superpowers TDD path')) rows.push(`| ${today} | Superpowers TDD path for maintenance: opt-in \`superpowers on/off\`, default off; general-purpose agent with systematic-debugging, TDD (failing test first + mutation check), verification, own review; Douglas still reviews; builds stay on Spirit of Fire. | \`${spPath}\` (loaded from \`~/.claude/CLAUDE.md\` if you opted in); the superpowers plugin | - |`);
    if (!before.includes('Global living docs')) rows.push(`| ${today} | Global living docs for the framework. | \`${docsDir}\` | - |`);
    if (rows.length === 0) say('SKIPPED', `${cust} (rows already present)`);
    else {
      const after = insertTableRows(before, rows);
      if (after === null) say('NEEDS YOU', `${cust} has no table; add the superpowers and living-docs rows by hand`);
      else edit(cust, before, after, `${rows.length} row(s)`);
    }
  }

  // CHANGELOG: one line per version and device, newest first.
  const log = join(docsDir, 'CHANGELOG.md');
  {
    const before = read(log);
    const entry = `- ${today} | ${host} | installed Spirit of Fire ${version} (superpowers TDD path, living docs) | ${version}`;
    if (before.includes(`| ${host} | installed Spirit of Fire ${version} (`)) say('SKIPPED', `${log} (${version} on ${host} already logged)`);
    else {
      const nl = eol(before);
      const lines = before.split(/\r?\n/);
      let at = lines.findIndex((l) => l.startsWith('- '));
      if (at === -1) { while (lines.length && lines[lines.length - 1] === '') lines.pop(); lines.push('', entry, ''); }
      else lines.splice(at, 0, entry);
      edit(log, before, lines.join(nl), `logged ${version} on ${host}`);
    }
  }
}

console.log(report.join('\n'));
const needs = report.filter((l) => l.startsWith('NEEDS YOU')).length;
console.log(`Living docs and superpowers: ${report.filter((l) => /^(CREATED|INSERTED|UPDATED)/.test(l)).length} change(s), ${needs} item(s) need you.`);
