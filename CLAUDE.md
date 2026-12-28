# CLAUDE.md — ClaudeTerminal

Guidance for Claude Code (and humans) working in this repo. A shareable Claude Code terminal setup: mods, scripts and an installer.
Read this, then the docs below, before changing code.

## Read first
All real documentation lives in **`DOCS/`** — keep it current as you work.
- **`DOCS/README.md`** — doc index + maintenance rules.
- **`DOCS/ARCHITECTURE.md`** *(agent)* — structure, hard rules, invariants, conventions, data flow,
  storage, known quirks, build/run/test. **Start here.**
- **`DOCS/MODULE_MAP.md`** *(agent)* — per-file public API; work without reading every source file.
- **`DOCS/USER_MANUAL.md`** *(human)* — domain concepts and end-user behavior.
- **`DOCS/CHANGELOG.md`** — what changed (newest first).
- **`DOCS/ROADMAP.md`** — planned features + who is working on what (claim before you start).
- **`DOCS/archive/`** — original design notes + archived changelog history.

## Hard rules (see ARCHITECTURE.md for detail)
1. **This repo is the source; `~/.claude` holds copies.** Edit here, never the installed copies: a reinstall replaces them.
2. **Mods never import from one another**, and each must work alone. Shared data goes through plugin state with a fallback.
3. **`scripts/statusline.sh` and `segmentsOf` in `mods/hover-help/hooks/explain.ts` change together.** Keep ` │ `, `ctx `, `5h `, `week `, `spend `, `api `.
4. **Hooks pass events on with `next(e)`** unless the mod owns that event, and ignore subagents (`e.agentId`).
5. **`install.py` must stay safe on someone else's machine:** back up before replacing, merge settings, keep their status line by default.
6. **Do not edit `docs-system/` here.** It is a copy of a separate repo; change the original, then copy it in.

## Build / run / test
```bash
# Check and test every mod
for m in mods/*; do claude plugin validate "$m" && claude plugin test "$m" || echo "FAILED $m"; done
bash -n scripts/statusline.sh && bash -n scripts/notify.sh
python3 -m unittest discover tests   # installer, status line, Python helpers
# Status line: must print one row
echo '{"cwd":"/tmp","model":{"display_name":"Opus"},"context_window":{"used_percentage":42}}' | bash scripts/statusline.sh
# Try the installer without touching ~/.claude
CLAUDE_CONFIG_DIR="$(mktemp -d)" python3 install.py
```
Gitignored / per-machine (each clone recreates): `claude-terminal.zip` (rebuild command in ARCHITECTURE §8), `__pycache__/`,
`.claude/settings.local.json`.

## Working together
- **Remote:** `origin`, https://github.com/kc01-8/ClaudeCustomizer (public: nothing private in files or commit messages).
- **Claim work in `DOCS/ROADMAP.md`** before starting an item (set Owner + branch, commit that first)
  so collaborators see it. Prefer feature branches; pull before you push.
- **He who creates a branch shall also destroy it.** When a branch's work is finished (merged into
  main and pushed), its creator deletes it on every remote and locally (`git push <remote> --delete
  <b>`, `git branch -d <b>` — never `-D`) and removes any worktree on it. Never delete a branch you
  did not create; ask its creator. If auto mode refuses Claude's delete, Claude hands the user the
  exact command to run at the prompt with a leading `!` rather than leaving the branch standing.
- **Code change ⇒ doc change in the same commit:** new/renamed public symbol or file →
  `MODULE_MAP.md`; new behavior/quirk/dependency → `ARCHITECTURE.md`; any of the above → a
  `CHANGELOG.md` entry (newest first).
- Run the installer against `~/.claude` only when the user asks; use the `CLAUDE_CONFIG_DIR` form to test.
