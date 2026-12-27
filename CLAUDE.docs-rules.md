# Projects that use docs-system

A project uses docs-system when it has a `DOCS/` folder with `MODULE_MAP.md`, `ARCHITECTURE.md` or `CHANGELOG.md`
(it may be one level down, such as `games/my-mod`). In such a project, always:

**Look things up in DOCS first, cheaply.** The docs replace exploring the source, but some are huge, so do not read
one whole if it is over about 20 KB, even where a project file says to read it. List its headings
(`grep -n '^#' DOCS/MODULE_MAP.md`), or grep for the file, class or feature, then read only those lines. Always read
the hard rules in the project's `CLAUDE.md`, and the matching section of ARCHITECTURE before changing behaviour. Open
only the source files the task touches. Use `git log` and `git diff` for recent changes.

**Record every change in the same pass and the same commit.**
- New, renamed or removed public symbol or file: `MODULE_MAP.md`.
- New behaviour, quirk, dependency or rule: `ARCHITECTURE.md`.
- Either of those, or anything a user would notice: a short entry at the top of `CHANGELOG.md`.
- Planned, started or finished work: its row in `ROADMAP.md`, at the moment it happens.

**The user watches ROADMAP and CHANGELOG live in a side panel, so keep them matching reality.** Mark a row 🚧 before
starting it, and add a row if the user asks for something that has none. When it is built but the user still has to
look at it, write `🚧 <version>, verify in game` (or `to check`). When it is finished, mark it ✅ or delete it. A row
found to be out of date gets corrected, but only mark something done if it is known to be.

Keep entries short and true. Never edit `DOCS/archive/`. If CHANGELOG passes 500 lines, use `/docs-archive`.
Tell any subagent you start in such a project to follow these rules too.

If a code project has no `DOCS/` and the work there is more than a quick fix, offer `/docs-init` once. Do not run it
unasked.
