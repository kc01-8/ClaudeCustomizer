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

## 2026-12-27 — 1.0.1: fixes from a trial as a new user

- **Without fullscreen mode** `/look` now says that scenes need `/tui fullscreen`, and its arrow keys move through the themes instead of
  scrolling. The graphs page says the same instead of showing a black box.
- **Two Nyan Cats at once** after closing the graphs, fixed. The sharp graphs could go missing for the same reason.
- A chart with nothing to show, such as Modules in a project without docs, gives its place to one that has something.
- The installer skips docs-system if you have it, and a reinstall updates its rules in `CLAUDE.md` in place.
- `claude plugin update` works: mods now install from the web address of `marketplace.json` (see the README).
- Demo video in the README; tests for the installer, status line and Python helpers.

## 2026-12-27 — Credit to the creator

- README, licence, manifests, scripts and each mod's main file name kc01-8 with a link. The bundled docs-system is now 1.2.1.

## 2026-12-27 — 1.0.0: install from inside Claude Code

- `/plugin install project-look --marketplace kc01-8/ClaudeCustomizer` installs just the themes; five other mods install the same way.
- All mods are version 1.0.0.

## 2026-12-27 — Working glow without broken lines

- The glow is now an even tint of the whole window. The lines at the left and right were cut up by messages and the side panel.

## 2026-12-27 — Campfire, working glow and fireworks

- **Campfire** (`/look campfire`): a fire that grows with each day in a row you commit to the project, from cold logs to a bonfire with a tent.
- **Working glow:** the window's edge breathes while Claude works and turns gold when Claude ends on a question. While a permission or
  question box is open, the whole window takes a gold tint. Needs a theme on.
- **Fireworks** at 10, 50, 100, 250, 500 and every 1000 commits, after 7, 30, 100 and 365 days in a row, and when the roadmap is finished.
  `/look fireworks` shows them any time.
- `/look dynamic off` stops the glow and the milestones too.

## 2026-12-27 — Usage that fits any account

- **The status line shows what the account really has:** a plan's 5-hour and weekly limits, the spend limit of a company gateway, or the cost
  where use is billed (API key, Bedrock, Vertex, Foundry, usage-based Enterprise): this session, today and this month.
- **A subscriber's cost estimate is never shown as a charge,** and the 2x promotion only shows to accounts that get it.
- `usage-promos.json` entries take `plans` and `accountsBefore`. New folder `~/.claude/api-costs/` where use is billed.

## 2026-12-27 — MIT licence

- The repo is under the MIT licence (`LICENSE`), the same as docs-system.

## 2026-12-27 — Living themes, colours that follow your work, notification settings

- **Three living themes:** Sunrise & Sunset (`/look sunrise`) follows the clock, Growing World (`/look world`) grows a forest with
  commits and finished roadmap items, Test Weather (`/look weather`) storms when tests fail and shows a rainbow when they pass again.
- **Every theme reacts to git:** a wave of light on a commit, a rocket on a push, and warmer colours as uncommitted changes pile up.
  On by default; `/look dynamic off`, or `d` in the picker, stops it.
- **The companion** cheers a commit, launches a rocket on a push, celebrates passing tests, sits under a rain cloud when they fail,
  and falls asleep sooner at night. New moods `cheer`, `launch` and `storm`; characters without them use `happy` and `oops`.
- **New mod `notify`:** `/notify` turns notifications on or off and sets which, when, sounds, quiet hours and how long they stay.
- Scenes fade behind the graphs page, so that the charts stay readable.

## 2026-12-27 — A proper Nyan Cat

- **The Nyan Cat scene is pixel art now:** pop-tart body, running paws, waving tail, a longer wavy rainbow and bursting stars.
- **Konsole, kitty and Ghostty show it as a real picture** (new `project-look/hooks/nyan.py`): the full sprite, about 17 characters wide,
  in front of the graphs page and under the words of the conversation. Other terminals get it in larger blocks.
- Scenes may use `pixels` (new `project-look/hooks/nyan.ts`); it replaces `trail`.
- Fixed: graphs opened right after a command could stay too short, with old text showing through.

## 2026-12-27 — Kaleidoscope pies and mushroom charts

- **The swirl fill** (LSD, Lava Lamp) draws pies as a kaleidoscope: shards in each slice's own colours.
- **New fill, mushrooms** (Shroomz): bars are toadstools whose cap ends at the value; pies and lines carry the flower of life.
- The README has a short intro with Nyan Cat, one gallery of 16 themes (seven new screenshots, standard ones first), and details last.

## 2026-12-27 — Wild themes, graph styles and a README

- **Twelve new themes:** LSD, Shroomz, Nyan Cat, Vaporwave, Matrix, Doge, Hot Dog Stand, Lava Lamp, Disco, Blackout, Quote Box, Abyss.
- **Themes bring a scene:** an animated background, shown in place of the folder's own effect while the theme is on.
- **Themes style the graphs and side panel:** raised, see-through or dark-quote-box ground; shaded, flat, fade, rainbow, spots or swirl
  charts; outlines on or off. All three can be changed for any theme in Customize.
- **The standard themes are updated** with styles and scenes, and five of them with stronger colours. A folder that wears one gets the
  new version by itself.
- `README.md` with screenshots. New `project-look/hooks/scenes.ts`; looks may have `style` and `scene`; `Shades` gains `ground`, `fill`,
  `outlines`.

## 2026-12-27 — Published on GitHub

- The repo is at https://github.com/kc01-8/ClaudeCustomizer.

## 2026-12-27 — Graphs page, and the 80s Corpo theme

- **Right arrow at the empty prompt fills the window with nine graphs, three by three**, as left arrow opens the agents.
  Left or Esc closes, 1 to 9 swap a graph (24 to choose from), 0 restores the defaults. `/graphs` opens it too.
- **Real charts:** traced lines and bars with X and Y axes, pies with legends, in the colours of the look that is on.
- **Drawn as a sharp picture** where the terminal shows pictures: Konsole, kitty, Ghostty, iTerm2, WezTerm, foot, mlterm, Contour and
  Windows Terminal 1.22+. Others, tmux and a Python without Pillow get the same graphs in characters. `CLAUDE_GRAPHS=kitty`,
  `iterm`, `sixel` or `text` in the environment overrides the choice.
- **Typing, or a question from Claude, closes the page**, so that nothing is hidden behind it.
- **Defaults follow the folder:** a project with `DOCS/`, a git project without, or any other folder (disk use, ages, types).
- **New theme `/look corpo` (80s Corpo):** white, red, green and blue on near black.
- The home folder no longer shows the project of a subfolder that has `DOCS/`.
- New in `project-panel/hooks/`: `graphs.ts` (numbers), `charts.ts` (drawing), `card.tsx`, `picture.py`, `walk.py`; plugin state `full`; store key
  `graphs:<folder>`. The full-size changelog of earlier today is gone. `Shades` gains `background`.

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
