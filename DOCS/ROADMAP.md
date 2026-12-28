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
| Install from inside Claude Code, repo description and topics, 1.0.0 release | 🚧 built, to check | kc / main | `.claude-plugin/marketplace.json` |
| macOS support | 🧊 | — | `date -d`, `/proc`, `notify-send`, `xprop`, `xdg-open`; see ARCHITECTURE §7 |

## Mods & scripts
| Item | Status | Owner | Notes |
|------|--------|-------|-------|
| Standard themes: `/look <theme>` | 🚧 built, to check | kc / main | Installed; restart Claude Code first. 27 built-in colour themes in `project-look` |
| Theme picker: simple `/look` list in parts, optional Customize | 🚧 built, to check | kc / main | `project-look`; installed; restart Claude Code first |
| Graphs page: right arrow fills the window with a 3x3 grid of line, bar and pie charts in the theme's colours, as sharp pictures in terminals that show them | 🚧 built, to check | kc / main | `project-panel`; installed; restart Claude Code first |
| 80s Corpo theme, high-contrast RGB | 🚧 built, to check | kc / main | `project-look`; installed; `/look corpo` |
| Wild themes, theme scenes, graph styles (clear, quote ground, flat, rainbow…); standard themes updated | 🚧 built, to check | kc / main | `project-look`, `project-panel`; installed; restart Claude Code first |
| Nyan Cat as a real picture in front of the graphs | 🚧 built, to check | kc / main | `project-look`; installed; restart Claude Code first |
| Sunrise and sunset theme that follows the time of day | 🚧 built, to check | kc / main | `project-look` |
| Dynamic theming, first part: glow on a commit or push, heat as uncommitted changes pile up | 🚧 built, to check | kc / main | `project-look`; `/look dynamic` |
| Growing World theme: a forest that grows with commits and finished roadmap items | 🚧 built, to check | kc / main | `project-look` |
| Test Weather theme: clear when tests pass, a storm when they fail | 🚧 built, to check | kc / main | `project-look` |
| Buddy reactions to commits, pushes, tests and night | 🚧 built, to check | kc / main | In `companion` |
| Notification settings: turn them on or off and customize them with `/notify` | 🚧 built, to check | kc / main | New mod `notify` and `scripts/notify.sh` |
| Campfire theme: a fire that grows with each day in a row you commit | 🚧 built, to check | kc / main | `project-look` |
| Working glow: the window takes a slight tint while Claude works and a gold one when it needs you | 🚧 built, to check | kc / main | `project-look`; part of `/look dynamic` |
| Fireworks at milestones: commit counts, streaks, a finished roadmap | 🚧 built, to check | kc / main | `project-look`; part of `/look dynamic` |
| Usage in the status line for any plan or account, and API costs | 🚧 built, to check | kc / main | `scripts/statusline.sh`; API side tested with stand-in accounts |
| README with screenshots | 🚧 built, to check | kc / main | On GitHub |
| Side panel: long lines wrap | 🚧 built, to check | kc / main | `project-panel`; installed; restart Claude Code first |
| Remove the expired 2x promotion | 🔲 | — | Ends 2027-01-04 UTC; `scripts/usage-promos.json`. Harmless if left |

## Infra / dev
| Item | Status | Owner | Notes |
|------|--------|-------|-------|
| Tests for `install.py`, `scripts/` and the Python helpers | 🔲 | — | Only the TypeScript has tests now |
