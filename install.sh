#!/usr/bin/env bash
# Spirit of Fire SDD installer for macOS and Linux (bash 3.2+). Same job as install.ps1 on Windows.
#
# Easiest: run it with no options and answer the questions.
#   ./install.sh
# It asks where to install (globally or this project only), which project, and where the
# supply depot lives (specs, tasks, memory...). It shows what is already there and waits for
# your Y before it copies anything.
#
# Where to install (--scope):
#   global    agents + skills go to ~/.claude (every project sees them);
#             commander, hooks and settings go into the project.
#   project   everything goes inside the project (agents + skills to <project>/.claude/).
#             Nothing is written to ~/.claude/agents or ~/.claude/skills.
#
# Where the supply depot lives (--depot): RULES, MEMORY, DECISIONS, NOTEBOOK, policies,
# research, specs and tasks.
#   project          <project>/.agents/, committed with the code
#   project-ignored  <project>/.agents/, but listed in .gitignore so it is never committed
#   global           ~/.claude/spirit-of-fire/<owner-repo>/, outside the repository:
#                      RULES, MEMORY, DECISIONS, policies/, system/, research/, archive/  shared by all branches
#                      branches/<branch>/NOTEBOOK.md, specs/, tasks/               one set per branch
#                    An existing <project>/.agents/ is COPIED in (never moved or overwritten).
#
# Skipping parts (--skip agents,skills,commander,hooks,depot,gitignore,browser,superpowers,livingdocs),
# for when you already have your own setup for something. Interactive runs ask the same thing.
#   superpowers  the opt-in superpowers maintenance rule (`superpowers on/off`): SUPERPOWERS.md in
#                ~/.claude/spirit-of-fire/ (--scope project: <project>/.claude/). Needs Node.js. The
#                superpowers plugin itself is never installed for you; the installer only checks for it.
#   livingdocs   the global living docs in ~/.claude/spirit-of-fire/_docs/ (global installs only). Created
#                when missing; afterwards only a version line, a log line, missing rows and the generated
#                parts list are updated. Your edits are never overwritten.
#
# Loading the superpowers rule (--load-superpowers yes|no, default no without questions):
#   yes  adds the line @~/.claude/spirit-of-fire/SUPERPOWERS.md to ~/.claude/CLAUDE.md (created if
#        missing, backed up first), so every project knows `superpowers on`. --scope project: adds
#        @.claude/SUPERPOWERS.md to the project's CLAUDE.md instead.
#   no   writes SUPERPOWERS.md but adds no line; the living docs say how to add it later.
#
# Default: copies files only and never overwrites. Anything that already exists is listed as
# SKIPPED so you can merge it by hand.
#
# With --update: framework files that already exist and DIFFER are replaced by the new version,
# after the old one is saved next to it as <name>.bak-<date-time>. Your own files are never
# replaced (they are listed as KEPT): CLAUDE.md, .gitignore, .agents/supply/*, .agents/policies/*,
# .agents/system/*, .claude/spirit-of-fire.json, and everything in a global depot.
#
# Without questions:
#   ./install.sh --scope global  --project ~/code/my-app                       # depot in the project
#   ./install.sh --scope project --project ~/code/my-app --depot global
#   ./install.sh --scope project --project ~/code/my-app --depot project-ignored
#   ./install.sh --scope global                                                 # agents + skills only
#   (--depot-name <name> sets the global depot's folder name; default: owner-repo from git)
#
# After a git pull of this folder, take the improved files with --update and the same choices:
#   ./install.sh --update
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STAMP="$(date +%Y%m%d-%H%M%S)"
USER_CLAUDE="$HOME/.claude"

SCOPE=""; SCOPE_GIVEN=0; PROJECT=""; DEPOT=""; DEPOT_NAME=""; SKIP=","; UPDATE=0; USER_LEVEL=0; DEPOT_CHOSEN=0; LOAD_SP=

if [ -t 1 ]; then
  C_GREEN=$'\033[32m'; C_YELLOW=$'\033[33m'; C_CYAN=$'\033[36m'; C_GRAY=$'\033[90m'; C_OFF=$'\033[0m'
else
  C_GREEN=""; C_YELLOW=""; C_CYAN=""; C_GRAY=""; C_OFF=""
fi
say()   { printf '%s\n' "$*"; }
green() { printf '%s%s%s\n' "$C_GREEN" "$*" "$C_OFF"; }
warn()  { printf '%s%s%s\n' "$C_YELLOW" "$*" "$C_OFF"; }
head1() { printf '\n%s%s%s\n' "$C_CYAN" "$*" "$C_OFF"; }
gray()  { printf '%s%s%s\n' "$C_GRAY" "$*" "$C_OFF"; }
lower() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]'; }
upper() { printf '%s' "$1" | tr '[:lower:]' '[:upper:]'; }

usage() { sed -n '2,56p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

add_skip()  { case "$SKIP" in *",$1,"*) ;; *) SKIP="$SKIP$1,";; esac; }
test_skip() { case "$SKIP" in *",$1,"*) return 0;; *) return 1;; esac; }

while [ $# -gt 0 ]; do
  case "$1" in
    --scope) SCOPE="$(lower "${2:-}")"; SCOPE_GIVEN=1; shift 2;;
    --project) PROJECT="${2:-}"; shift 2;;
    --depot) DEPOT="$(lower "${2:-}")"; DEPOT_CHOSEN=1; shift 2;;
    --depot-name) DEPOT_NAME="${2:-}"; shift 2;;
    --skip) for s in $(printf '%s' "${2:-}" | tr ',' ' '); do add_skip "$(lower "$s")"; done; shift 2;;
    --update) UPDATE=1; shift;;
    --load-superpowers) LOAD_SP="$(lower "${2:-}")"; shift 2;;
    --user-level) USER_LEVEL=1; shift;;
    -h|--help) usage 0;;
    *) say "Unknown option: $1"; usage 1;;
  esac
done
case "$SCOPE" in ""|global|project) ;; *) say "--scope must be global or project"; exit 1;; esac
case "$LOAD_SP" in ""|yes|no) ;; *) say "--load-superpowers must be yes or no"; exit 1;; esac
case "$DEPOT" in ""|project|project-ignored|global) ;; *) say "--depot must be project, project-ignored or global"; exit 1;; esac
for s in $(printf '%s' "$SKIP" | tr ',' ' '); do
  case "$s" in agents|skills|commander|hooks|depot|gitignore|browser|superpowers|livingdocs) ;; *) say "--skip: unknown part '$s'"; exit 1;; esac
done

HAVE_NODE=0; command -v node >/dev/null 2>&1 && HAVE_NODE=1

# --- Helpers ---------------------------------------------------------------------

# Project files that belong to the project, not to the framework: --update never replaces them.
is_kept() {
  case "$1" in
    CLAUDE.md|.gitignore|.agents/supply/*|.agents/policies/*|.agents/system/*|.claude/spirit-of-fire.json) return 0;;
  esac
  return 1
}

copy_one() { # source target kept(0/1)
  local src="$1" dst="$2" kept="$3"
  if [ ! -e "$dst" ]; then
    mkdir -p "$(dirname "$dst")"; cp -p "$src" "$dst"; green "added: $dst"; return
  fi
  if [ "$UPDATE" -ne 1 ]; then warn "SKIPPED (exists): $dst"; return; fi
  if [ "$kept" = 1 ]; then warn "KEPT (yours): $dst"; return; fi
  if cmp -s "$src" "$dst"; then gray "same: $dst"; return; fi
  cp -p "$dst" "$dst.bak-$STAMP"; cp -p "$src" "$dst"
  printf '%sUPDATED: %s  (old copy: %s.bak-%s)%s\n' "$C_CYAN" "$dst" "$(basename "$dst")" "$STAMP" "$C_OFF"
}

copy_tree() { # from to protect(0/1) excludes(space-separated prefixes)
  local from="$1" to="$2" protect="$3" excludes="$4" f rel x skip kept
  while IFS= read -r f; do
    rel="${f#"$from"/}"
    skip=0
    for x in $excludes; do case "$rel" in "$x"*) skip=1;; esac; done
    [ "$skip" = 1 ] && continue
    kept=0
    if [ "$protect" = 1 ] && is_kept "$rel"; then kept=1; fi
    copy_one "$f" "$to/$rel" "$kept"
  done < <(find "$from" -type f | LC_ALL=C sort)
}

# Where a file from a project's .agents/ folder goes in a global depot (empty = not carried over).
depot_target() { # relative base branchDir
  local r="$1" base="$2" bdir="$3"
  case "$r" in
    supply/NOTEBOOK.md|skills/NOTEBOOK.md) echo "$bdir/NOTEBOOK.md";;
    supply/RULES.md|skills/RULES.md) echo "$base/RULES.md";;
    supply/MEMORY.md|skills/MEMORY.md) echo "$base/MEMORY.md";;
    supply/DECISIONS.md|skills/DECISIONS.md) echo "$base/DECISIONS.md";;
    supply/*) echo "$base/${r#supply/}";;
    policies/*|research/*) echo "$base/$r";;
    system/export/*) echo "";;
    system/*) echo "$base/$r";;
    tasks/archive/*) echo "$base/archive/${r#tasks/archive/}";;
    specs/*|tasks/*) echo "$bdir/$r";;
    *) echo "";;
  esac
}

DEPOT_COPIED=0
copy_to_depot() { # agentsDir base branchDir
  local from="$1" base="$2" bdir="$3" f rel t
  while IFS= read -r f; do
    rel="${f#"$from"/}"
    t="$(depot_target "$rel" "$base" "$bdir")"
    [ -z "$t" ] && continue
    if [ -e "$t" ]; then
      [ "$(basename "$f")" = ".gitkeep" ] && continue
      warn "KEPT (yours): $t"; continue
    fi
    mkdir -p "$(dirname "$t")"; cp -p "$f" "$t"; green "added: $t"
    DEPOT_COPIED=$((DEPOT_COPIED + 1))
  done < <(find "$from" -type f | LC_ALL=C sort)
}

git_in() { git -C "$1" "${@:2}" 2>/dev/null; }

repo_name() {
  local url name=""
  url="$(git_in "$1" remote get-url origin || true)"
  if [ -n "$url" ]; then
    name="$(printf '%s' "$url" | sed -E 's#\.git/?$##; s#/$##' | awk -F'[:/]' '{ if (NF >= 2) print $(NF-1) "-" $NF }')"
  fi
  [ -z "$name" ] && name="$(basename "$1")"
  printf '%s' "$name" | sed -E 's/[^A-Za-z0-9_.-]+/-/g'
}

# Same rule as .claude/hooks/depot.mjs, so the installer and the hook pick the same folder.
branch_slug() {
  local b
  if ! b="$(git_in "$1" branch --show-current)"; then echo "no-git"; return; fi
  [ -z "$b" ] && { echo "detached-HEAD"; return; }
  b="$(printf '%s' "$b" | sed -E 's/[\\/:*?"<>|[:space:]]+/-/g; s/^-+//; s/-+$//')"
  [ -z "$b" ] && b="unnamed"
  echo "$b"
}

# JSON edits go through node (Spirit of Fire's hooks need node anyway).
json_get() { # file key
  [ "$HAVE_NODE" = 1 ] && [ -f "$1" ] || return 0
  node -e 'try{const v=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))[process.argv[2]];if(v!==undefined&&v!==null)process.stdout.write(String(v))}catch{}' "$1" "$2"
}
json_set() { # file key value
  node -e 'const fs=require("fs");const [p,k,v]=process.argv.slice(1);let o={};try{o=JSON.parse(fs.readFileSync(p,"utf8"))}catch{}o[k]=v;fs.writeFileSync(p,JSON.stringify(o,null,2)+"\n")' "$1" "$2" "$3"
}
json_add_dir() { # settings.local.json dir -> prints "added" when it changed
  node -e 'const fs=require("fs");const [p,d]=process.argv.slice(1);let o={};try{o=JSON.parse(fs.readFileSync(p,"utf8"))}catch{}o.permissions=o.permissions||{};const a=Array.isArray(o.permissions.additionalDirectories)?o.permissions.additionalDirectories:[];if(a.includes(d))process.exit(0);a.push(d);o.permissions.additionalDirectories=a;fs.mkdirSync(require("path").dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(o,null,2)+"\n");process.stdout.write("added")' "$1" "$2"
}

backup_file() { [ -e "$1" ] && cp -p "$1" "$1.bak-$STAMP"; return 0; }

read_choice() { # question allowed... -> echoes the answer (upper case)
  local q="$1" a x; shift
  while true; do
    printf '%s: ' "$q" >&2; IFS= read -r a || exit 1
    a="$(upper "$(printf '%s' "$a" | tr -d '[:space:]')")"
    for x in "$@"; do [ "$a" = "$x" ] && { echo "$a"; return; }; done
    warn "Please type one of: $*" >&2
  done
}

expand_path() { case "$1" in "~") echo "$HOME";; "~/"*) echo "$HOME/${1#\~/}";; *) echo "$1";; esac; }

read_project_path() { # required(0/1)
  local cur a; cur="$(pwd)"
  while true; do
    if [ "$1" = 1 ]; then printf 'Project folder (Enter = %s): ' "$cur" >&2
    else printf 'Project folder to set up too (Enter = %s, S = skip, agents and skills only): ' "$cur" >&2; fi
    IFS= read -r a || exit 1
    a="$(printf '%s' "$a" | sed -e 's/^[[:space:]"'"'"']*//' -e 's/[[:space:]"'"'"']*$//')"
    if [ "$1" != 1 ] && { [ "$a" = "S" ] || [ "$a" = "s" ] || [ "$a" = "-" ]; }; then echo ""; return; fi
    [ -z "$a" ] && a="$cur"
    a="$(expand_path "$a")"
    if [ -d "$a" ]; then (cd "$a" && pwd); return; fi
    warn "Folder not found: $a" >&2
  done
}

part_info() {
  case "$1" in
    agents)    echo 'Crew                    agent files (jerome, alice, odst, douglas, anders, isabel, bridge-crew, marines, pelican)';;
    skills)    echo 'Armory skills           sof, sdd-plan, sdd-code, sdd-review, sitrep, ...';;
    commander) echo 'Commander               .claude/CPT_CUTTER.md + the CLAUDE.md loader lines';;
    hooks)     echo 'Hooks                   .claude/settings.json + .claude/hooks/ (session brief, branch guard, reminders, sof script)';;
    depot)     echo 'Supply depot            rules, memory, notebook, specs, tasks template';;
    gitignore) echo '.gitignore              the template file and the lines added to it';;
    superpowers) echo 'Superpowers rule        SUPERPOWERS.md: the opt-in `superpowers on` maintenance path (plugin not included)';;
    livingdocs)  echo 'Living docs             ~/.claude/spirit-of-fire/_docs/ (how it works, customizations, change log)';;
  esac
}

depot_label() { echo "${1:-project}"; }

# --- Browser checks (pinned Playwright harness) -----------------------------------

# Newest cached build of one kind: prints "<build> <exe>" or nothing.
cached_build() { # root prefix exe-candidates...
  local root="$1" prefix="$2" d b e best="" bestb=-1; shift 2
  [ -d "$root" ] || return 0
  for d in "$root/$prefix"-*; do
    [ -d "$d" ] || continue
    b="${d##*-}"; case "$b" in ''|*[!0-9]*) continue;; esac
    for e in "$@"; do
      if [ -x "$d/$e" ] && [ "$b" -gt "$bestb" ]; then bestb="$b"; best="$d/$e"; fi
    done
  done
  [ -n "$best" ] && echo "$bestb $best"
  return 0
}

module_version() { json_get "$1/node_modules/$2/package.json" version; }

read_browser_path() {
  local a
  while true; do
    printf '%s: ' "$1" >&2; IFS= read -r a || exit 1
    a="$(expand_path "$(printf '%s' "$a" | sed -e 's/^[[:space:]"]*//' -e 's/[[:space:]"]*$//')")"
    [ -z "$a" ] && { echo ""; return; }
    if [ -f "$a" ] && [ -x "$a" ]; then echo "$a"; return; fi
    warn "Not an executable file: $a" >&2
  done
}

BROWSER_RESULT="skipped"
install_browser_harness() { # harness
  local harness="$1" src="$HERE/user-level/tools/pw-harness" pw axe browsers expected headless="" visible="" hb="" vb="" note smoke smoke_cmd
  head1 "== Browser checks -> $harness"
  if [ "$HAVE_NODE" != 1 ] || ! command -v npm >/dev/null 2>&1; then
    warn 'Node.js and npm are needed for browser checks and were not found. Install Node.js, then run the installer again.'
    BROWSER_RESULT='not installed (Node.js or npm missing)'; return
  fi
  copy_one "$src/package.json" "$harness/package.json" 0
  copy_one "$src/smoke.cjs" "$harness/smoke.cjs" 0
  pw="$(node -e 'const d=require(process.argv[1]).dependencies||{};process.stdout.write(String(d["playwright-core"]||""))' "$harness/package.json")"
  axe="$(node -e 'const d=require(process.argv[1]).dependencies||{};process.stdout.write(String(d["axe-core"]||""))' "$harness/package.json")"
  case "$pw$axe" in *'^'*|*'~'*|*'*'*)
    warn "package.json in $harness has a version range (^ or ~). Browser checks need exact versions; fix it, then run again."
    BROWSER_RESULT='not installed (version range in package.json)'; return;;
  esac
  if [ "$(module_version "$harness" playwright-core)" = "$pw" ] && [ "$(module_version "$harness" axe-core)" = "$axe" ]; then
    gray "same: playwright-core $pw, axe-core $axe already installed"
  else
    say "npm install (playwright-core $pw, axe-core $axe; no browser download, no install scripts)..."
    if ! (cd "$harness" && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install --save-exact --ignore-scripts --no-audit --no-fund); then
      warn 'npm install failed (see above). Browser checks are not ready; run the installer again when the network is back.'
      BROWSER_RESULT='not installed (npm install failed)'; return
    fi
    green "added: playwright-core $pw, axe-core $axe"
  fi

  # The cached browser builds. The harness never downloads one: it reuses what Playwright already cached.
  if [ -n "${PLAYWRIGHT_BROWSERS_PATH:-}" ] && [ "${PLAYWRIGHT_BROWSERS_PATH}" != 0 ]; then browsers="$PLAYWRIGHT_BROWSERS_PATH"
  elif [ "$(uname -s)" = Darwin ]; then browsers="$HOME/Library/Caches/ms-playwright"
  else browsers="${XDG_CACHE_HOME:-$HOME/.cache}/ms-playwright"; fi
  expected="$(node -e 'try{const m=require(process.argv[1]);const b=(m.browsers||[]).find(x=>x.name==="chromium-headless-shell");process.stdout.write(String(b?b.revision:""))}catch{}' "$harness/node_modules/playwright-core/browsers.json")"
  local h v
  h="$(cached_build "$browsers" chromium_headless_shell chrome-headless-shell-linux64/chrome-headless-shell chrome-headless-shell-mac-arm64/chrome-headless-shell chrome-headless-shell-mac-x64/chrome-headless-shell chrome-linux/headless_shell chrome-mac/headless_shell)"
  v="$(cached_build "$browsers" chromium chrome-linux64/chrome chrome-linux/chrome chrome-mac-arm64/'Google Chrome for Testing.app'/Contents/MacOS/'Google Chrome for Testing' chrome-mac-x64/'Google Chrome for Testing.app'/Contents/MacOS/'Google Chrome for Testing' chrome-mac/Chromium.app/Contents/MacOS/Chromium)"
  [ -n "$h" ] && { hb="${h%% *}"; headless="${h#* }"; }
  [ -n "$v" ] && { vb="${v%% *}"; visible="${v#* }"; }
  note="playwright-core $pw expects build $expected; executablePath is always passed."
  if [ -z "$headless" ]; then
    warn "No cached headless Chromium found in $browsers."
    warn '  The harness never downloads a browser. A cached build appears once any Playwright project on this computer has installed Chromium.'
    [ "$INTERACTIVE" = 1 ] && headless="$(read_browser_path 'Full path to chrome-headless-shell or chrome (Enter = skip for now)')"
    if [ -z "$headless" ] && [ -n "$visible" ]; then headless="$visible"; warn "Using the visible Chromium in headless mode: $visible"; fi
    note="No cached headless build was found at install time; $note"
  elif [ -n "$expected" ] && [ "$hb" != "$expected" ]; then
    warn "Cached headless build $hb differs from build $expected that playwright-core $pw expects."
    warn '  It usually works because executablePath is always passed; the smoke test below decides.'
    if [ "$INTERACTIVE" = 1 ] && [ "$(read_choice "Use cached build $hb? (Y/N)" Y N)" = N ]; then
      headless="$(read_browser_path 'Full path to another chrome-headless-shell or chrome (Enter = skip for now)')"
    fi
    note="Cached build $hb; playwright-core $pw expects build $expected, which is not cached, so always pass executablePath."
  fi
  [ -z "$visible" ] && visible="$headless"
  : "$vb"

  node -e 'const [p,h,v,b,pw,axe,e]=process.argv.slice(1);require("fs").writeFileSync(p,JSON.stringify({headless:h,visible:v,browsersDir:b,playwrightCore:pw,axeCore:axe,expectedBuild:e},null,2)+"\n")' \
    "$harness/harness.json" "$headless" "$visible" "$browsers" "$pw" "$axe" "$expected"

  smoke_cmd="node \"$harness/smoke.cjs\""
  if [ -e "$harness/HARNESS.md" ]; then
    warn "KEPT (yours): $harness/HARNESS.md  (harness.json has the current browser paths)"
  else
    local scope_note='outside every repo'
    [ "$SCOPE" = project ] && scope_note='project-only install, ignored by git'
    node -e '
      const fs=require("fs");const [tpl,out,...kv]=process.argv.slice(1);let t=fs.readFileSync(tpl,"utf8");
      for(let i=0;i<kv.length;i+=2)t=t.split(kv[i]).join(kv[i+1]);
      t=t.split(/\r?\n/).filter(l=>!l.startsWith("The installer writes this file")).join("\n").replace("in `install.ps1`","in `install.sh`");
      fs.writeFileSync(out,t);' "$src/HARNESS.template.md" "$harness/HARNESS.md" \
      '{{HARNESS}}' "$harness" '{{SCOPE}}' "$scope_note" '{{PW_VERSION}}' "$pw" '{{AXE_VERSION}}' "$axe" \
      '{{DATE}}' "$(date +%Y-%m-%d)" '{{BROWSERS_DIR}}' "$browsers" '{{HEADLESS}}' "${headless:-NOT FOUND: ask the user}" \
      '{{VISIBLE}}' "${visible:-NOT FOUND: ask the user}" '{{BUILD_NOTE}}' "$note" '{{SMOKE}}' "$smoke_cmd"
    green "added: $harness/HARNESS.md"
  fi

  if [ -z "$headless" ]; then
    warn 'Smoke test skipped: no browser. Douglas will report "harness missing" until harness.json has a browser path.'
    BROWSER_RESULT="installed, NO BROWSER (fill harness.json in $harness, then run: $smoke_cmd)"; return
  fi
  say "Smoke test: $smoke_cmd"
  if smoke="$(node "$harness/smoke.cjs" 2>&1)" && [ "$smoke" = "$pw $axe ok" ]; then
    green "  $smoke"; BROWSER_RESULT="ready ($smoke)"; return
  fi
  warn "  $smoke"
  warn "Smoke test did not print \"$pw $axe ok\". Browser checks are not ready; see HARNESS.md."
  BROWSER_RESULT="installed, smoke test FAILED ($smoke_cmd)"
}

# --- CLAUDE.md loader lines ----------------------------------------------------------

loader_lines() { # depot name
  if [ "$1" = global ]; then
    printf '%s\n' '@.claude/CPT_CUTTER.md' "@~/.claude/spirit-of-fire/$2/RULES.md" "@~/.claude/spirit-of-fire/$2/MEMORY.md"
  else
    printf '%s\n' '@.claude/CPT_CUTTER.md' '@.agents/supply/RULES.md' '@.agents/supply/MEMORY.md' '@.agents/supply/NOTEBOOK.md'
  fi
}

# Replace the Spirit of Fire loader lines in a CLAUDE.md (any older style) with the right ones.
set_loader_lines() { # file loader-text
  LOADER="$2" awk '
    BEGIN { loader = ENVIRON["LOADER"]; sub(/\n$/, "", loader) }
    { t = $0; sub(/^[ \t]+/, "", t); sub(/[ \t\r]+$/, "", t) }
    t == "@.agents/CPT_CUTTER.md" || t == "@.claude/CPT_CUTTER.md" || t ~ /^@\.agents\/supply\// || t ~ /^@~\/\.claude\/spirit-of-fire\// {
      if (!done) { print loader; done = 1 }
      next
    }
    { print }
    END { if (!done) { print ""; print "This project uses the Spirit of Fire SDD workflow:"; print loader } }
  ' "$1" > "$1.tmp-$STAMP" && mv "$1.tmp-$STAMP" "$1"
}

# --- Decide what to do -------------------------------------------------------------

INTERACTIVE=0
if [ -z "$SCOPE" ] && [ "$USER_LEVEL" = 0 ] && [ -z "$PROJECT" ]; then
  INTERACTIVE=1
  head1 "Spirit of Fire SDD installer"
  [ "$UPDATE" = 1 ] && printf '%s%s%s\n' "$C_CYAN" 'Update mode: framework files that changed are replaced (old copy kept as .bak).' "$C_OFF"
  say 'Where do you want to install the Spartans, the ODST and the skills?'
  say '  [1] Globally      for ALL projects (in ~/.claude), plus one project'
  say '  [2] Project only  everything inside one project; other projects and SDD setups never see it'
  say '  [S] Skip          I have my own agents and skills: set up the project files only'
  a="$(read_choice 'Choose 1, 2 or S' 1 2 S)"
  [ "$a" = S ] && { add_skip agents; add_skip skills; }
  if [ "$a" = 2 ]; then SCOPE=project; else SCOPE=global; fi
  req=0; { [ "$SCOPE" = project ] || [ "$a" = S ]; } && req=1
  PROJECT="$(read_project_path "$req")"
elif [ -z "$SCOPE" ]; then
  SCOPE=global   # older style (--user-level / --project): global install
fi
if [ "$SCOPE" = global ] && { [ "$INTERACTIVE" = 1 ] || [ "$SCOPE_GIVEN" = 1 ]; }; then USER_LEVEL=1; fi
if [ "$SCOPE" = project ] && [ -z "$PROJECT" ]; then say '--scope project needs --project <path>. See README.md.'; exit 1; fi

PROJECT_FULL=""
if [ -n "$PROJECT" ]; then
  PROJECT="$(expand_path "$PROJECT")"
  [ -d "$PROJECT" ] || { say "Project folder not found: $PROJECT"; exit 1; }
  PROJECT_FULL="$(cd "$PROJECT" && pwd)"
fi

if [ -n "$PROJECT_FULL" ] && [ "$HAVE_NODE" != 1 ]; then
  warn 'Node.js was not found. Spirit of Fire hooks (session brief, guards, sof) run on node: install Node.js before you use the project.'
fi

CONFIG_PATH=""; CURRENT_DEPOT=project
if [ -n "$PROJECT_FULL" ]; then
  CONFIG_PATH="$PROJECT_FULL/.claude/spirit-of-fire.json"
  cd_label="$(json_get "$CONFIG_PATH" depot)"
  case "$cd_label" in project-ignored|global) CURRENT_DEPOT="$cd_label";; esac
  if [ "$INTERACTIVE" = 1 ]; then
    say ''; say 'Where should the supply depot live (rules, memory, notebook, specs, tasks)?'
    say '  [1] In the project, committed to git (.agents/)'
    say '  [2] In the project, ignored by git (.agents/ is added to .gitignore)'
    say '  [3] Global folder, by project and branch (~/.claude/spirit-of-fire/, outside the repository)'
    say '  [S] Skip          I keep my own depot (or none): no depot files are created or changed'
    [ -f "$CONFIG_PATH" ] && say "  (this project uses: $CURRENT_DEPOT)"
    a="$(read_choice 'Choose 1, 2, 3 or S' 1 2 3 S)"
    case "$a" in
      S) add_skip depot; DEPOT="$CURRENT_DEPOT";;
      1) DEPOT=project; DEPOT_CHOSEN=1;;
      2) DEPOT=project-ignored; DEPOT_CHOSEN=1;;
      3) DEPOT=global; DEPOT_CHOSEN=1;;
    esac
  elif [ -z "$DEPOT" ]; then
    DEPOT="$CURRENT_DEPOT"
  fi
fi
[ -z "$DEPOT" ] && DEPOT=project

if [ "$INTERACTIVE" = 1 ]; then
  parts="agents skills"; [ -n "$PROJECT_FULL" ] && parts="$parts commander hooks depot gitignore"
  parts="$parts superpowers"; [ "$SCOPE" = global ] && parts="$parts livingdocs"
  say ''; say 'Which parts should be installed? Skip a part when you already have your own setup for it.'
  i=0; for p in $parts; do i=$((i + 1)); m=""; test_skip "$p" && m="  (skipped)"; say "  [$i] $(part_info "$p")$m"; done
  while true; do
    printf 'Enter = install all of these, or type the numbers to SKIP (for example 2,4): '; IFS= read -r a || exit 1
    a="$(printf '%s' "$a" | tr ',' ' ')"
    [ -z "$(printf '%s' "$a" | tr -d '[:space:]')" ] && break
    ok=1; for n in $a; do case "$n" in *[!0-9]*) ok=0;; *) { [ "$n" -ge 1 ] && [ "$n" -le "$i" ]; } || ok=0;; esac; done
    if [ "$ok" = 1 ]; then
      for n in $a; do j=0; for p in $parts; do j=$((j + 1)); [ "$j" = "$n" ] && add_skip "$p"; done; done
      break
    fi
    warn "Please type numbers from 1 to $i, separated by commas, or press Enter."
  done
fi
if [ "$INTERACTIVE" = 1 ] && ! test_skip browser; then
  say ''; say 'Browser checks: a small pinned Playwright harness (playwright-core + axe-core, exact versions, no browser download)'
  say 'that Douglas, Alice and the ODST use to test in a real browser. Needs Node.js and npm, and a Chromium that Playwright already cached.'
  [ "$(read_choice 'Install browser checks? (Y/N)' Y N)" = Y ] || add_skip browser
fi
if [ "$INTERACTIVE" = 1 ] && ! test_skip superpowers && [ -z "$LOAD_SP" ]; then
  where='every project'; [ "$SCOPE" = project ] && where='this project'
  say ''; say 'Superpowers maintenance (opt-in): when you say `superpowers on`, bug fixes, UAT feedback and polish go to one agent'
  say 'that uses the superpowers plugin (systematic debugging, TDD, its own review); Douglas still reviews and builds stay on Spirit of Fire.'
  say 'Off by default in every session. The plugin itself is not installed by this installer.'
  if [ "$(read_choice "Load superpowers maintenance in $where? (Y/N)" Y N)" = Y ]; then LOAD_SP=yes; else LOAD_SP=no; fi
fi
[ -z "$LOAD_SP" ] && LOAD_SP=no
test_skip depot && DEPOT_CHOSEN=0

DEPOT_BASE=""; BRANCH_DIR=""
if [ -n "$PROJECT_FULL" ] && [ "$DEPOT" = global ]; then
  if [ -z "$DEPOT_NAME" ]; then
    DEPOT_NAME="$(json_get "$CONFIG_PATH" depotName)"
    [ -z "$DEPOT_NAME" ] && DEPOT_NAME="$(repo_name "$PROJECT_FULL")"
    if [ "$INTERACTIVE" = 1 ]; then
      printf 'Depot folder name (Enter = %s): ' "$DEPOT_NAME"; IFS= read -r a || exit 1
      a="$(printf '%s' "$a" | tr -d '[:space:]')"; [ -n "$a" ] && DEPOT_NAME="$a"
    fi
  fi
  DEPOT_NAME="$(printf '%s' "$DEPOT_NAME" | sed -E 's/[^A-Za-z0-9_.-]+/-/g')"
  DEPOT_BASE="$USER_CLAUDE/spirit-of-fire/$DEPOT_NAME"
  BRANCH_DIR="$DEPOT_BASE/branches/$(branch_slug "$PROJECT_FULL")"
fi

if [ "$SCOPE" = project ]; then
  AGENTS_DIR="$PROJECT_FULL/.claude/agents"; SKILLS_DIR="$PROJECT_FULL/.claude/skills"; SCOPE_NAME='Project only'; COPY_AS=1
  HARNESS_DIR="$PROJECT_FULL/.claude/tools/pw-harness"
else
  AGENTS_DIR="$USER_CLAUDE/agents"; SKILLS_DIR="$USER_CLAUDE/skills"; SCOPE_NAME='Global'; COPY_AS="$USER_LEVEL"
  HARNESS_DIR="$USER_CLAUDE/tools/pw-harness"
fi
# Superpowers rule and living docs (written by user-level/tools/living-docs/living-docs.mjs).
SOF_VERSION="$(sed -n 's/^## \(v[0-9][0-9.]*\):.*/\1/p' "$HERE/CHANGELOG.md" 2>/dev/null | head -n 1)"
[ -z "$SOF_VERSION" ] && SOF_VERSION=unknown
if [ "$SCOPE" = project ]; then
  SP_DIR="$PROJECT_FULL/.claude"; SP_CLAUDE_MD="$PROJECT_FULL/CLAUDE.md"; SP_IMPORT='@.claude/SUPERPOWERS.md'
  add_skip livingdocs   # global by design: a project-only install writes nothing to your user folder
else
  SP_DIR="$USER_CLAUDE/spirit-of-fire"; SP_CLAUDE_MD="$USER_CLAUDE/CLAUDE.md"; SP_IMPORT='@~/.claude/spirit-of-fire/SUPERPOWERS.md'
fi
DOCS_DIR="$USER_CLAUDE/spirit-of-fire/_docs"
DO_SP=1; test_skip superpowers && DO_SP=0
DO_DOCS=1; test_skip livingdocs && DO_DOCS=0

COPY_AGENTS=0; [ "$COPY_AS" = 1 ] && ! test_skip agents && COPY_AGENTS=1
COPY_SKILLS=0; [ "$COPY_AS" = 1 ] && ! test_skip skills && COPY_SKILLS=1
INSTALL_BROWSER=1; test_skip browser && INSTALL_BROWSER=0

EXCLUDE=""
test_skip commander && EXCLUDE="$EXCLUDE CLAUDE.md .claude/CPT_CUTTER.md"
test_skip hooks && EXCLUDE="$EXCLUDE .claude/settings.json .claude/hooks/"
{ test_skip depot || [ "$DEPOT" = global ]; } && EXCLUDE="$EXCLUDE .agents/"
test_skip gitignore && EXCLUDE="$EXCLUDE .gitignore"

# --- Preview ---------------------------------------------------------------------

if [ "$UPDATE" = 1 ]; then ACTION='framework files that differ are replaced after a .bak copy; your own files are KEPT'
else ACTION='these are SKIPPED, never overwritten'; fi
head1 "== Preview ($SCOPE_NAME install)"
if [ "$COPY_AGENTS" = 1 ] || [ "$COPY_SKILLS" = 1 ]; then say "Agents and skills go to: $(dirname "$AGENTS_DIR")"
elif [ "$COPY_AS" = 1 ]; then say 'Agents and skills:       skipped (you use your own)'
else say 'Agents and skills:       not installed this run (add --user-level for them)'; fi
skips="$(printf '%s' "$SKIP" | sed 's/^,//; s/,$//')"
[ -n "$skips" ] && warn "Skipped parts:           $skips"
if [ -n "$PROJECT_FULL" ]; then say "Project files go to:     $PROJECT_FULL"; else say 'Project files:           none (no project chosen)'; fi
if [ "$INSTALL_BROWSER" = 1 ]; then
  x=""; [ -d "$HARNESS_DIR" ] && x=' (exists: checked, updated only where it differs)'; say "Browser checks:          $HARNESS_DIR$x"
else say 'Browser checks:          skipped'; fi
if [ "$DO_SP" = 1 ]; then
  if [ "$LOAD_SP" = yes ]; then x="loaded from $SP_CLAUDE_MD"; else x='not loaded; you can add the line later'; fi
  say "Superpowers rule:        $SP_DIR/SUPERPOWERS.md ($x)"
else say 'Superpowers rule:        skipped'; fi
if [ "$DO_DOCS" = 1 ]; then x=""; [ -d "$DOCS_DIR" ] && x=' (exists: your edits are kept)'; say "Living docs:             $DOCS_DIR$x"
elif [ "$SCOPE" = project ]; then say 'Living docs:             not with a project-only install (they live in your user folder)'
else say 'Living docs:             skipped'; fi
if [ -n "$PROJECT_FULL" ] && test_skip depot; then
  say "Supply depot:            skipped (nothing created; Cutter's orders still expect the $DEPOT layout)"
elif [ -n "$PROJECT_FULL" ]; then
  case "$DEPOT" in
    project) say "Supply depot:            $PROJECT_FULL/.agents (committed with the code)";;
    project-ignored) say "Supply depot:            $PROJECT_FULL/.agents (ignored by git)";;
    global)
      x=""; [ -d "$DEPOT_BASE" ] && x=' (exists: your files there are kept)'
      say "Supply depot:            $DEPOT_BASE$x"; say "  this branch's folder:  $BRANCH_DIR";;
  esac
fi

found=""
if [ "$COPY_AGENTS" = 1 ]; then for f in "$HERE"/user-level/agents/*.md; do n="$(basename "$f")"; [ -e "$AGENTS_DIR/$n" ] && found="$found
  agent  $AGENTS_DIR/$n"; done; fi
if [ "$COPY_SKILLS" = 1 ]; then for d in "$HERE"/user-level/skills/*/; do n="$(basename "$d")"; [ -e "$SKILLS_DIR/$n" ] && found="$found
  skill  $SKILLS_DIR/$n"; done; fi
if [ -n "$PROJECT_FULL" ]; then
  items=".claude/spirit-of-fire.json"
  test_skip commander || items="$items CLAUDE.md"
  test_skip hooks || items="$items .claude/settings.json .claude/hooks"
  { [ "$DEPOT" != global ] && ! test_skip depot; } && items="$items .agents"
  for it in $items; do [ -e "$PROJECT_FULL/$it" ] && found="$found
  file   $PROJECT_FULL/$it"; done
fi
if [ -z "$found" ]; then green 'Nothing of the same name is there yet. Everything will be added.'
else warn "Already there ($ACTION):$found"; fi

if [ "$SCOPE" = project ]; then
  shadow=""
  if [ "$COPY_AGENTS" = 1 ]; then for f in "$HERE"/user-level/agents/*.md; do n="$(basename "$f")"; [ -e "$USER_CLAUDE/agents/$n" ] && shadow="$shadow
  agent  $USER_CLAUDE/agents/$n"; done; fi
  if [ "$COPY_SKILLS" = 1 ]; then for d in "$HERE"/user-level/skills/*/; do n="$(basename "$d")"; [ -e "$USER_CLAUDE/skills/$n" ] && shadow="$shadow
  skill  $USER_CLAUDE/skills/$n"; done; fi
  [ -n "$shadow" ] && warn "Your user folder also has these names. Claude Code may use those copies instead of the project ones:$shadow"
fi

CLAUDE_MD=""; CLAUDE_MD_EXISTED=0; CLAUDE_MD_KIND=none
if [ -n "$PROJECT_FULL" ]; then
  CLAUDE_MD="$PROJECT_FULL/CLAUDE.md"
  if [ -e "$CLAUDE_MD" ]; then
    CLAUDE_MD_EXISTED=1
    if grep -Eq '^[[:space:]]*@\.claude/CPT_CUTTER\.md' "$CLAUDE_MD"; then CLAUDE_MD_KIND=v04
    elif grep -Eq '^[[:space:]]*@\.agents/CPT_CUTTER\.md' "$CLAUDE_MD"; then CLAUDE_MD_KIND=v03
    else CLAUDE_MD_KIND=other; fi
  fi
  if [ "$DEPOT" = global ] && ! test_skip depot && [ -d "$PROJECT_FULL/.agents" ]; then
    warn "Existing $PROJECT_FULL/.agents will be COPIED into the depot (nothing there is moved, deleted or overwritten)."
  fi
  test_skip commander && CLAUDE_MD_KIND=skipped
  if test_skip hooks && [ "$DEPOT" = global ]; then
    warn 'Hooks skipped with a global depot: Cutter gets no Depot map at session start, so tell him where the depot is.'
  fi
  case "$CLAUDE_MD_KIND" in
    v03) warn 'CLAUDE.md loads the v0.3 commander (.agents/CPT_CUTTER.md): its loader lines will be updated (backup kept).';;
    other) warn 'CLAUDE.md is not a Spirit of Fire loader (another setup?). You will be asked before anything is added to it.';;
  esac
fi

if [ "$INTERACTIVE" = 1 ]; then
  say ''
  if [ "$(read_choice 'Continue? (Y/N)' Y N)" != Y ]; then say 'Stopped. Nothing was copied.'; exit 0; fi
fi

# --- Copy ----------------------------------------------------------------------

AGENTS_CHANGED=""
if [ "$COPY_AGENTS" = 1 ]; then
  for f in "$HERE"/user-level/agents/*.md; do
    n="$(basename "$f")"
    if [ ! -e "$AGENTS_DIR/$n" ]; then AGENTS_CHANGED="$AGENTS_CHANGED $n"
    elif [ "$UPDATE" = 1 ] && ! cmp -s "$f" "$AGENTS_DIR/$n"; then AGENTS_CHANGED="$AGENTS_CHANGED $n"; fi
  done
  head1 "== Spartans and ODST -> $AGENTS_DIR"
  copy_tree "$HERE/user-level/agents" "$AGENTS_DIR" 0 ""
fi
if [ "$COPY_SKILLS" = 1 ]; then
  head1 "== Armory skills -> $SKILLS_DIR"
  copy_tree "$HERE/user-level/skills" "$SKILLS_DIR" 0 ""
  # Guide and scan wrapper only: SkillSpector itself is installed by hand, outside .claude (see the guide).
  GUIDE_DIR="$(dirname "$SKILLS_DIR")/tools/skillspector"
  head1 "== SkillSpector guide and scan wrapper -> $GUIDE_DIR"
  copy_tree "$HERE/user-level/tools/skillspector" "$GUIDE_DIR" 0 ""
fi

if [ -n "$PROJECT_FULL" ]; then
  TEMPLATE="$HERE/project-template"
  head1 "== Project template -> $PROJECT_FULL"
  copy_tree "$TEMPLATE" "$PROJECT_FULL" 1 "$EXCLUDE"

  if [ "$DEPOT" = global ] && ! test_skip depot; then
    if [ -d "$PROJECT_FULL/.agents" ]; then
      head1 "== Existing .agents -> depot $DEPOT_BASE"
      copy_to_depot "$PROJECT_FULL/.agents" "$DEPOT_BASE" "$BRANCH_DIR"
    fi
    head1 "== Depot template -> $DEPOT_BASE"
    copy_to_depot "$TEMPLATE/.agents" "$DEPOT_BASE" "$BRANCH_DIR"
    mkdir -p "$BRANCH_DIR/tasks/requires-review" "$BRANCH_DIR/tasks/evidence" "$BRANCH_DIR/specs"

    # Let Claude Code read and write the depot without asking each time (per machine, not committed).
    LOCAL_SETTINGS="$PROJECT_FULL/.claude/settings.local.json"
    if [ "$HAVE_NODE" = 1 ]; then
      backup_file "$LOCAL_SETTINGS"
      if [ "$(json_add_dir "$LOCAL_SETTINGS" "$DEPOT_BASE")" = added ]; then green "added the depot to allowed folders: $LOCAL_SETTINGS"
      else rm -f "$LOCAL_SETTINGS.bak-$STAMP"; fi
    else
      warn "Add \"$DEPOT_BASE\" to permissions.additionalDirectories in $LOCAL_SETTINGS (node was not found to do it)."
    fi
  fi

  # .gitignore: settings.local.json is per machine; .agents/ when the depot is ignored by git.
  GITIGNORE="$PROJECT_FULL/.gitignore"
  lines=""
  [ "$DEPOT" = global ] && lines="$lines .claude/settings.local.json"
  [ "$DEPOT" = project-ignored ] && lines="$lines .agents/"
  [ "$DEPOT" = project ] && lines="$lines .agents/evidence/ .agents/system/export/ .agents/supply/NOTEBOOK_HISTORY.md"
  { [ "$INSTALL_BROWSER" = 1 ] && [ "$SCOPE" = project ]; } && lines="$lines .claude/tools/"
  missing=""
  for l in $lines; do { [ -f "$GITIGNORE" ] && grep -qxF "$l" "$GITIGNORE"; } || missing="$missing $l"; done
  missing="${missing# }"
  if test_skip gitignore || test_skip depot; then
    if [ -n "$missing" ] && ! test_skip depot; then warn "GitIgnore skipped. Add these lines to your .gitignore yourself: $missing"; fi
  elif [ -n "$missing" ]; then
    { [ -s "$GITIGNORE" ] && [ -n "$(tail -c1 "$GITIGNORE")" ] && echo; echo; echo '# Spirit of Fire (depot, browser-check evidence, harness)'; for l in $missing; do echo "$l"; done; } >> "$GITIGNORE"
    green "added to .gitignore: $missing"
  fi
  if [ "$DEPOT" != project ] && ! test_skip depot; then
    if [ -n "$(git_in "$PROJECT_FULL" ls-files .agents || true)" ]; then
      warn 'Note: .agents/ files are still tracked by git. To stop committing them (your files stay on disk):'
      warn "  git -C \"$PROJECT_FULL\" rm -r --cached .agents"
      warn '  then commit that change. Their history stays in git.'
    fi
  fi

  # spirit-of-fire.json: record the depot choice (only when it was chosen this run).
  if [ "$DEPOT_CHOSEN" = 1 ]; then
    if [ "$HAVE_NODE" = 1 ]; then
      cur="$(json_get "$CONFIG_PATH" depot)"; curname="$(json_get "$CONFIG_PATH" depotName)"
      if [ "$cur" != "$DEPOT" ] || { [ "$DEPOT" = global ] && [ "$curname" != "$DEPOT_NAME" ]; }; then
        backup_file "$CONFIG_PATH"
        json_set "$CONFIG_PATH" depot "$DEPOT"
        [ "$DEPOT" = global ] && json_set "$CONFIG_PATH" depotName "$DEPOT_NAME"
        green "set depot = $DEPOT in $CONFIG_PATH"
      fi
    else
      warn "Set \"depot\": \"$DEPOT\" in $CONFIG_PATH yourself (node was not found to do it)."
    fi
  fi

  # CLAUDE.md: make the loader lines match the depot.
  LOADER="$(loader_lines "$DEPOT" "$DEPOT_NAME")"
  if test_skip commander; then
    warn ''; warn 'Commander skipped. For Spirit of Fire to load, CLAUDE.md needs these lines (and .claude/CPT_CUTTER.md from this package):'
    printf '%s\n' "$LOADER" | sed 's/^/  /'
  elif [ "$CLAUDE_MD_EXISTED" = 0 ] || [ "$CLAUDE_MD_KIND" = v04 ] || [ "$CLAUDE_MD_KIND" = v03 ]; then
    if [ -e "$CLAUDE_MD" ]; then
      cp -p "$CLAUDE_MD" "$CLAUDE_MD.new-$STAMP"
      set_loader_lines "$CLAUDE_MD.new-$STAMP" "$LOADER"
      if ! cmp -s "$CLAUDE_MD" "$CLAUDE_MD.new-$STAMP"; then
        [ "$CLAUDE_MD_EXISTED" = 1 ] && backup_file "$CLAUDE_MD"
        mv "$CLAUDE_MD.new-$STAMP" "$CLAUDE_MD"
        green "CLAUDE.md loader lines set for the $DEPOT depot"
        [ "$CLAUDE_MD_KIND" = v03 ] && warn "  The old $PROJECT_FULL/.agents/CPT_CUTTER.md is no longer loaded; delete it when you are happy."
      else
        rm -f "$CLAUDE_MD.new-$STAMP"
      fi
    fi
  else
    warn ''; warn 'CLAUDE.md is your own (not a Spirit of Fire loader). Spirit of Fire needs these lines in it:'
    printf '%s\n' "$LOADER" | sed 's/^/  /'
    add_now=N; [ "$INTERACTIVE" = 1 ] && add_now="$(read_choice 'Add them to the end of your CLAUDE.md now? A backup is kept. (Y/N)' Y N)"
    if [ "$add_now" = Y ]; then
      backup_file "$CLAUDE_MD"; set_loader_lines "$CLAUDE_MD" "$LOADER"; green 'added the loader lines to CLAUDE.md'
    else
      warn '  Add them by hand when you are ready, or ask Cutter for the setup mission to merge your old rules.'
    fi
  fi
  chmod +x "$PROJECT_FULL/.claude/hooks/"*.mjs 2>/dev/null || true
fi

[ "$INSTALL_BROWSER" = 1 ] && install_browser_harness "$HARNESS_DIR"

DOCS_RESULT=skipped
if [ "$DO_SP" = 1 ] || [ "$DO_DOCS" = 1 ]; then
  head1 "== Superpowers rule and living docs"
  set -- "$HERE/user-level/tools/living-docs/living-docs.mjs" --package "$HERE" --version "$SOF_VERSION" --stamp "$STAMP"
  [ "$DO_SP" = 1 ] && set -- "$@" --superpowers-dir "$SP_DIR" --claude-md "$SP_CLAUDE_MD" --import-line "$SP_IMPORT" --import "$LOAD_SP"
  [ "$DO_DOCS" = 1 ] && set -- "$@" --docs-dir "$DOCS_DIR" --agents-dir "$AGENTS_DIR" --skills-dir "$SKILLS_DIR"
  if [ "$HAVE_NODE" = 1 ]; then
    if node "$@" > "${TMPDIR:-/tmp}/sof-living-docs-$STAMP.log"; then DOCS_RESULT=done; else DOCS_RESULT='FAILED (see above)'; fi
    while IFS= read -r line; do
      case "$line" in
        CREATED*|INSERTED*|UPDATED*) green "$line";;
        NEEDS\ YOU*|FAILED*) warn "$line";;
        *) printf '%s%s%s\n' "$C_GRAY" "$line" "$C_OFF";;
      esac
    done < "${TMPDIR:-/tmp}/sof-living-docs-$STAMP.log"
    rm -f "${TMPDIR:-/tmp}/sof-living-docs-$STAMP.log"
  else
    DOCS_RESULT='NEEDS YOU: Node.js was not found'
    warn 'NEEDS YOU: Node.js was not found. Install it, then run the installer again (or this command):'
    printf '  node'; for a in "$@"; do printf ' %q' "$a"; done; printf '\n'
  fi
fi

head1 "Done ($SCOPE_NAME). Restart Claude Code so it picks up new agents, skills and hooks."
if [ -n "$AGENTS_CHANGED" ]; then
  warn "RESTART CLAUDE CODE NOW: new or changed agents (${AGENTS_CHANGED# }) are not loaded until you do. Until then Cutter cannot send them (for example a missing odst: he would have to send Alice)."
fi
printf '%sBrowser checks: %s%s\n' "$C_CYAN" "$BROWSER_RESULT" "$C_OFF"
printf '%sSuperpowers rule and living docs: %s%s\n' "$C_CYAN" "$DOCS_RESULT" "$C_OFF"
if [ "$DO_SP" = 1 ] && [ "$LOAD_SP" = yes ]; then
  say 'Superpowers: off in every new session. Say "superpowers on" for maintenance work, "superpowers off" to end it.'
fi
if [ "$INSTALL_BROWSER" = 1 ] && [ -n "$PROJECT_FULL" ] && ! test_skip depot; then
  say 'Next for browser checks: ask Cutter for the setup mission (browser part). Jerome fills .agents/supply/BROWSER_CHECKS.md from the code and asks you the rest.'
fi
if [ "$SCOPE" = project ] && { [ "$COPY_AGENTS" = 1 ] || [ "$COPY_SKILLS" = 1 ]; }; then
  say "The agents and skills are in the project's .claude folder: commit them with the project, and run the installer again for each project you want Spirit of Fire in."
fi
if [ -n "$PROJECT_FULL" ] && [ "$DEPOT" = global ] && ! test_skip depot; then
  say "Depot: $DEPOT_BASE. The first session asks once to allow CLAUDE.md to load files from it; say yes."
  if [ "$DEPOT_COPIED" -gt 0 ] && [ -d "$PROJECT_FULL/.agents" ]; then
    say "Your old $PROJECT_FULL/.agents was copied, not moved. Check the depot, then delete .agents/ yourself."
  fi
fi
[ "$UPDATE" = 1 ] && say 'Old copies of replaced files were saved as <name>.bak-<date-time>; delete them when you are happy.'
exit 0
