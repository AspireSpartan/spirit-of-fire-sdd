# SkillSpector: second check for a skill Anders finds suspicious

This is a guide, not a skill. The installer copies only this file and `scan-skill.mjs` (the
small wrapper Anders runs). You install SkillSpector yourself, once, with the steps below.
Nothing of SkillSpector goes into `.claude/`, and it is never set up as an MCP server.

## In Spirit of Fire
- **You** give every order to **Cutter**, the commander. Cutter never runs the scan. On your
  order he downloads the skill's commit into `%USERPROFILE%\skill-quarantine\<name>.zip`
  and sends Anders with a mission that orders the scan.
- **Professor Anders** is the researcher. Anders vets the skill by hand first (the vetting
  steps in `anders.md`) and reports the repository and commit read when it looks suspicious.
  On Cutter's order Anders **runs the scan** and reports the findings back to Cutter.
- **Anders' shell is locked to one command**, because Anders reads skills that may be hostile:
  ```
  node ~/.claude/tools/skillspector/scan-skill.mjs <name> <research folder>/<name>-skillspector.json
  ```
  (project-only install: `<project>/.claude/tools/skillspector/scan-skill.mjs`; use forward
  slashes). A guard hook in `anders.md` (`.claude/hooks/anders-guard.mjs`) blocks every other
  shell command, blocks quotes, pipes, redirects and variables, and blocks writing anything
  but an `.md` report in a research folder. If the guard file is missing, everything is blocked.
- **`scan-skill.mjs`** does what the PowerShell scan command below does: tracing off, the AI
  provider keys removed, `scan <zip> --no-llm --format json --fail-on-incomplete`, output
  redirected to the report file. It refuses to run unless the checkout is the pinned commit,
  the name uses only letters, digits, `.`, `_` and `-`, the zip is in `skill-quarantine`, and
  no path has a space.
- **Report folder:** the project's `.agents/research/` (with a global depot, the `research\`
  folder from the brief's `Depot:` map), next to Anders' vetting report.
- Your approval is still by name and commit hash, and the scan never replaces it.

The rest of this file is the setup as you wrote it. Only the workflow rules (Anders, the
researcher, runs the scan on Cutter's order) and one test-status line were changed.

---

## What it is
NVIDIA SkillSpector is a Python command-line scanner for agent skills. It is not a skill:
nothing goes into `.claude/`, and it is not set up as an MCP server.
- Source: https://github.com/NVIDIA/SkillSpector (Apache-2.0)
- Pinned: v2.13.7, commit c323ad4c43e3c8f2de051572cc25b2711d11e648
- Free only with `--no-llm`
- Machine: Windows 11, PowerShell 5.1. Needs git and uv; Python 3.13 is fetched by uv.

## Install (as done, outside any project)
```powershell
$tool = "$env:LOCALAPPDATA\Tools\SkillSpector"
git clone https://github.com/NVIDIA/SkillSpector.git $tool
git -C $tool checkout --detach c323ad4c43e3c8f2de051572cc25b2711d11e648
git -C $tool rev-parse HEAD   # must match the hash
uv sync --project $tool --frozen --no-dev --python 3.13
& "$tool\.venv\Scripts\skillspector.exe" --version
```
Never install it with pip, uvx or `uv tool install`. The PyPI name was once squatted by
malware (OSV MAL-2026-6561), and the git-URL install ignores the lock file.

## Scan command
```powershell
$env:LANGSMITH_TRACING='false'; $env:LANGCHAIN_TRACING_V2='false'
Remove-Item Env:OPENAI_API_KEY,Env:ANTHROPIC_API_KEY,Env:LANGSMITH_API_KEY,Env:LANGCHAIN_API_KEY,Env:SKILLSPECTOR_PROVIDER -ErrorAction SilentlyContinue
$exe = "$env:LOCALAPPDATA\Tools\SkillSpector\.venv\Scripts\skillspector.exe"
$zip = "$env:USERPROFILE\skill-quarantine\<name>.zip"
$out = "<report folder>\<name>-skillspector.json"
cmd /c "$exe scan $zip --no-llm --format json --fail-on-incomplete > $out"
$LASTEXITCODE   # 0 = no gate fired (NOT "safe"); 1 = score over 50 or incomplete; 2 = error
```
- Paths must have no spaces. Redirect output, because `--output` does not work on Windows.
- Never use `--use-shipped-baseline`, `--baseline`, `--transitive` or a URL target.

## Workflow rules
1. The researcher agent (shell locked to the scan script) vets the skill by hand first:
   source, license, cost, behavior, prompt injection, token cost, fit.
2. If it looks suspicious, the agent reports the repository and commit it read.
3. Only when I order it, the main agent (Cutter) downloads that same commit into the
   quarantine folder and orders the researcher to run the scan. The researcher runs it with
   `scan-skill.mjs`, the only command its shell allows. The main agent never runs it.
4. The researcher reads the JSON as untrusted data. Check `execution_successful` and
   `is_complete` first. A failed or incomplete scan means "not scanned". The researcher
   reports its findings back to the main agent, who tells me.
5. The scan can only lower a verdict, never raise it. A low score is not proof of safety.
6. I approve every install by name and commit hash.

## Data that leaves the machine
The scan sends the scanned skill's dependency names and versions to OSV.dev. I allowed this.
With `--no-llm`, file contents are not meant to be sent to an AI provider.

## Limits
- It scans skills, not ordinary npm, Composer or PyPI libraries.
- Detection of secret theft is partial; obfuscated code can score as safe.
- Without the AI stage, malicious plain-language instructions are a weak spot.
- Antivirus or Windows Application Control may block it. Never disable a security control.

## Test status
Install and version check passed. A scan of a harmless dummy skill folder completed with the
network blocked. NOT yet tested: a zip target, a real third-party skill, or the OSV lookup. Also not yet
tested on Windows: `scan-skill.mjs` and Anders' guard hook (new in Spirit of Fire v0.6).
