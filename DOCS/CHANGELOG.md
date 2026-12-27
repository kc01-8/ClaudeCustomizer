# ClaudeTerminal — Change Log

> Record of changes. Newest first. Keep this updated whenever behavior, APIs, files, or known issues
> change — see [README.md](README.md).
>
> **Archival rule:** keep this file under **500 lines**. When it exceeds 500, cut the oldest entries
> (keep the most recent ~6 months) into `DOCS/archive/CHANGELOG-archive-NN.md` (zero-padded,
> incrementing: `-01`, `-02`, …). Leave a pointer line under this header:
> `Older entries: [archive/CHANGELOG-archive-01.md].` Never delete history — move it. Do the cut as
> its own commit so diffs stay readable.

<!-- Older entries: none archived yet. -->

---

## 2026-12-27 — Changelog and graphs on the right arrow

- **Right arrow at the empty prompt opens the whole changelog** in place of the side panel; right again shows **nine graphs**.
  Left goes back, up and down scroll, Enter fills the window, Esc closes and brings the side panel back.
- **Graphs can be swapped:** 1 to 9 puts another of the 24 in that place, 0 restores the defaults; remembered per folder.
- **Defaults follow the folder:** a project with `DOCS/` (size, modules, languages, commits, lines changed, roadmap, changelog,
  biggest and most changed files), a git project without, or any other folder (disk space, biggest folders, file types, ages).
- **`/graphs`** opens them over the whole window directly. The mod now also works in folders without docs.
- The home folder no longer shows the project of a subfolder that has `DOCS/`.
- New in `project-panel/hooks/`: `graphs.ts`, `keys.tsx`, `walk.py`; `docs.ts` gains `logOf`, `linesOf`; plugin state `full`;
  board shape `board-4`; store key `graphs:<folder>`.

## 2026-12-26 — Theme picker

- **`/look` opens a plain list of themes.** Arrow keys preview one on the whole terminal, Enter or a click chooses it for the
  folder, Esc closes and drops a preview. "No theme" gives the terminal's own colours back.
- **Five more themes:** Dracula, Nord, Gruvbox, Tokyo Night and Catppuccin, slightly adapted to stay readable.
- **Optional Customize (`c`):** background darker/lighter, colours softer/stronger, tone cooler/warmer, always on the whole
  theme. Save adds it as "My <theme>" to the list in every folder; `/look delete <name>` removes it.
- **`/look next` and `/look prev`** step through the looks and remember the one they land on.
- **The look Claude made for a project is no longer lost to a theme:** it is set aside (store key `own:<folder>`) and listed.
  `/look reset` forgets it too.
- New `project-look/hooks/picker.ts` and `editor.ts`; plugin state `picker`; store key `saved`.

## 2026-12-26 — Side panel wraps long lines

- **Roadmap rows in the project panel wrap instead of being cut off with `…`**, as the recent changes already did.
  The hover card with status and notes is unchanged.

## 2026-12-26 — Standard themes

- **`/look <theme>` puts on a built-in theme:** midnight, forest, ember, orchid or slate (`THEMES` in the new
  `project-look/hooks/themes.ts`). `/look themes` lists them.

## 2026-12-26 — Docs system initialized

- Scaffolded `DOCS/` (ARCHITECTURE, MODULE_MAP, USER_MANUAL, CHANGELOG, ROADMAP) and `CLAUDE.md`
  via the docs-system plugin's `/docs-init`.
- **Source unpacked from `claude-terminal.zip` into the repo root** (`mods/`, `scripts/`, `docs-system/`,
  `install.py`, `CLAUDE.docs-rules.md`) and git initialised; the zip is now gitignored. No source file was changed.

<!-- Entry format: `## YYYY-MM-DD — Short title`, then bullets. Lead each bullet with the **bold
     essence** of the change; include renamed/new public symbols by name so MODULE_MAP diffs are
     traceable. Group same-day related changes under one heading. -->
