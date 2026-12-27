# ClaudeTerminal — Roadmap

Planned/desired work and **who is doing what**. This is the coordination surface — check it before
starting, claim what you take, and don't duplicate.

## How to use this (claim before you start)
1. Pick an item, set its **Status → 🚧** and **Owner** to your name + branch (e.g. `kc / feat-thing`).
2. **Commit that change first and push** so collaborators see the claim before you sink time in.
3. When it ships: move a one-line summary to `CHANGELOG.md` (newest first) and either delete the row
   or mark it ✅. **Then destroy the branch** — its creator deletes it from every remote and locally.
4. If you abandon it, set Status back to 🔲 and clear Owner.

**Status:** 🔲 Todo · 🚧 In progress · ✅ Done (pending move to CHANGELOG) · 🧊 Deferred / idea

---

<!-- TODO(human): these rows are suggestions found while writing the docs. Keep, change or delete them. -->

## Installer & sharing
| Item | Status | Owner | Notes |
|------|--------|-------|-------|
| Skip the bundled docs-system when the user already has the plugin | 🔲 | — | `install.py` always copies it to `~/.claude/docs-system` |
| Update docs rules on reinstall | 🔲 | — | `install.py` skips them if the first line is already in `CLAUDE.md` |
| macOS support | 🧊 | — | `date -d`, `/proc`, `notify-send`, `xprop`, `xdg-open`; see ARCHITECTURE §7 |

## Mods & scripts
| Item | Status | Owner | Notes |
|------|--------|-------|-------|
| Standard themes: `/look <theme>` | 🚧 built, to check | kc / main | Installed; restart Claude Code first. Five built-in colour themes in `project-look` |
| Remove the expired 2x promotion | 🔲 | — | Ends 2027-01-04 UTC; `scripts/usage-promos.json`. Harmless if left |

## Infra / dev
| Item | Status | Owner | Notes |
|------|--------|-------|-------|
| Tests for `install.py`, `scripts/` and the Python helpers | 🔲 | — | Only the TypeScript has tests now |
