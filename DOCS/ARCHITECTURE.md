# ClaudeTerminal — Architecture (Agent Reference)

> **Audience: AI agents / developers who need to work on this codebase without reading every file.**
> Pair this with [MODULE_MAP.md](MODULE_MAP.md) (per-file API) and [USER_MANUAL.md](USER_MANUAL.md)
> (domain concepts & end-user behavior). Keep this file current — see [README.md](README.md).

---

## 1. What it is

A Claude Code terminal setup packaged so it can be sent to someone else. This repo is the **source**;
nothing runs from here. `install.py` copies it into the user's Claude config folder, and Claude Code
loads the copies from there.

- **Mods:** seven independent Claude Code plugins in TypeScript/TSX, loaded by Claude Code itself. There
  is no `package.json`, bundler or third-party JS dependency; the only import from outside is `claude-code`.
- **Helpers:** Python 3 (`render.py` and `picture.py` need Pillow) and bash 4+ (`statusline.sh` uses `mapfile`) with `jq`.
- **Made on** Linux (Kubuntu, X11, Konsole) with Claude Code 2.1.358.
- **Entry points:** `install.py`; each mod's `hooks/hooks.json`, which names its `register.ts(x)`.

---

## 2. Layers / structure & the hard rules

```
repo ──install.py──▶ ~/.claude/skills/<mod>/     (loaded by Claude Code)
                     ~/.claude/scripts/          (called from settings.json)
                     ~/.claude/docs-system/      (added by hand as a plugin marketplace)
                     ~/.claude/settings.json, CLAUDE.md   (merged)
```

| Dir / file | Responsibility |
|---|---|
| `mods/<name>/` | One plugin: `.claude-plugin/plugin.json`, `hooks/`, `tests/`, sometimes `types/` |
| `scripts/` | Status line, desktop notification hook, promotion dates |
| `docs-system/` | Bundled copy of the docs plugin (skills + templates) |
| `CLAUDE.docs-rules.md` | Text appended to the user's global `CLAUDE.md` |
| `install.py` | Copies, backs up, merges settings |
| `LICENSE` | MIT, for the whole repo |
| `README.md`, `screenshots/` | The GitHub page. Crop screenshots so that no paths or usage numbers show |
| `PROMPT-FOR-FRIEND.md` | Instructions the recipient pastes into Claude Code; ships beside the zip, not in it |

**Mods never import from one another.** Each must work when installed alone. The only links between parts are:

| Link | Contract |
|---|---|
| `scripts/statusline.sh` → `hover-help` `segmentsOf` | Parts joined by ` │ `, with the words `ctx `, `5h `, `week `, `spend `, `api ` |
| `project-look` → `hover-help`, `project-panel` | Published state `project-look`/`shades`; readers fall back when absent |
| `DOCS/` format → `project-panel` `docs.ts` | See §4 |
| `notify` → `scripts/notify.sh` | `notify.json` in the config folder; names and values as in `settings.ts` |
| `outcome.ts` in `project-look` and `companion` | The same file twice: change both |

Inside a mod, `register.ts(x)` holds hooks and side effects. Pure logic sits in sibling files (`explain.ts`,
`look.ts`, `themes.ts`, `picker.ts`, `editor.ts`, `effect.ts`, `character.ts`, `activity.ts`, `compare.ts`, `docs.ts`, `graphs.ts`, `charts.ts`, `kind.ts`), where most tests aim.

---

## 3. Key invariants — singletons, shared state, things you import rather than re-create

- **`$.store`** is each mod's persistent storage. Keys: `off` (companion, message-frames, project-look),
  `still` (project-look effects off), `still-colours` (`/look dynamic off`), `weather:<folder>`, `character:<folder>`, `look:<folder>`, `own:<folder>` (the project's
  own look, set aside when a theme is worn), `effect:<folder>`, `saved` (project-look: the person's own themes, all folders), `graphs:<folder>` (project-panel: the nine picked).
  `<folder>` is `CLAUDE_PROJECT_DIR`, falling back to the session's cwd, because cwd moves with `cd`.
- **`atom` state** is what redraws the UI: `companion` `scene` and `character`, `project-look` `shades` and `picker`,
  `project-panel` `board` and `full`. The board carries `shape: 'board-5'`, `full` `'full-2'`.
- **Stored input is validated again on load** (`problemWith`, `problemWithEffect`, `problemWithCharacter`).
  `upgraded()` converts effects stored in the first version's format; keep it.
- **Module-level state** exists in `docs-keeper` (`before`), `project-panel` (`shown`, `seen`, `started`, `walking`, `hidPanel`, `lastTop`, `windowful`),
  `project-look` (`cwd`, `effect`, `scene`, `isStill`, `ground`, `painting`, `painter`, `base`, `painted`, `live`, `isDynamic`, `glow`, `seen`, `isAsking`, `isBoxOpen`, `isWorking`, `lit`, `timer`, `looking`), `companion` (`after`), `inline-images` (`waiting`) and `companion/body.tsx` (`shown`).

---

## 4. Conventions

- **Every hook that does not own its event returns `next(e)`**, or other mods and Claude Code itself lose it.
- **Pass `$` only to functions declared at the top level of a file.** Claude Code refuses to load a module that
  passes it to one defined inside `register`; hand over state such as the folder as arguments.
- **Subagents are ignored** by turn and tool tracking: check `e.agentId === undefined`.
- **Validators return a sentence, or `undefined` when fine.** The sentence goes to Claude as a tool `deny`,
  so it must say how to fix the problem.
- **Glyphs must be one cell wide and never emoji.** Two separate `GLYPH` patterns enforce it, in
  `companion/hooks/character.ts` and `project-look/hooks/effect.ts` (the latter also allows ❅ ❆).
- **Colours are `#rrggbb`.** Looks must pass the contrast limits in `look.ts`.
- **Animation pauses** when the window is unfocused or reduced motion is on.
- **Python helpers run as `python3 -I`** with data on stdin or argv, never through a shell.
- **Roadmap rows** are `| title | status | owner | notes |`; status must *start* with 🔲, 🚧, 🟡 or ✅.
  A 🚧/🟡 status containing "verify", "to check" or "check/test … in game" lands under "Ready for you to check".
- **Changelog headings** are `## ` followed by a digit, `v` or `[`; other headings are not shown in the panel.

---

## 5. Data flow

- **Install:** `install.py` reads `settings.json` first (bad JSON stops it before any change), then copies
  folders and scripts, merges `statusLine`, `hooks.Stop`, `hooks.Notification` and `tui`, then appends the docs rules.
- **Status line:** Claude Code JSON on stdin → `statusline.sh` (`jq`, `git`, `usage-promos.json`) → one ANSI
  row → `hover-help` strips colours, splits with `segmentsOf`, redraws with explanations.
- **Usage:** Claude Code passes `rate_limits` for plans and gateways, and an estimated `cost` for everyone, but not which plan it is. So
  `claude auth status --json` (50 ms) is asked, only while a promotion is on or there is a cost and no limits. The cost shows only when
  `is_billed`. `add_up` keeps one file per day and session in `~/.claude/api-costs/`, so sessions never write over each other.
- **Look:** Claude calls `set_look` → `problemWith` (or the user types `/look <theme>` → `THEMES`) → `codesFor` → `tty.py` writes OSC codes to the terminal →
  saved in the store → `shades` published. `session.end` sends `RESET`.
- **Styles and scenes:** a look may have `style` (`ground`, `fill`, `outlines`; absent means `PLAIN_STYLE`) and `scene`, a key of `SCENES`.
  `shadesOf` publishes the style with the colours; `project-panel` hands it to `picture.py`, and `charts.ts` obeys ground and outlines only.
  A worn scene wins over the folder's effect. Scenes may do what `set_effect` refuses: `isLoud`, `speed`, `pixels`, over three colours.
  `pixels` is art in half blocks, two pixels a cell; equal neighbours share one piece of text to keep the drawing light.
- **Nyan Cat as pictures:** on kitty-protocol terminals the `Underlay` hook draws nothing for the `nyan` scene and holds `nyan.py fly` open
  instead, telling it `front` (graphs page up, read from `project-panel`'s `full`, a `Shaped` value) or `back`. It ends when its input does,
  and then deletes its pictures. Each step is one `write`, so it cannot land inside Claude Code's own output. Negative `z` puts a picture
  under text and under cells with a background. Its `way` is a copy of the one in `picture.py`: change both.
- **Konsole ignores OSC 111**, so a theme's background stays in the tab after Claude Code ends.
- **See-through graphs:** `picture.py` leaves out every pixel of just the ground's colour, so scenes show behind. Only for kitty pictures
  and only while nothing moves; otherwise the page is solid, as text or scene cells would show through or punch holes in it.
- **Updating a theme:** stores hold whole looks, so `currentOf` swaps a stored copy for the present theme by name and background.
  Never change a released theme's name or background, or folders wearing it keep the old one as their own look.
- **Following the work:** `check` runs `pulse.py` every 20 s and after each Bash call → `live` (heat, growth) → `paint`, which prints
  `lookNow(base, live)` only if it differs from `painted`. `base` is the look as chosen; the shifted one is never stored or compared.
  The time counts in steps of five minutes, because new `shades` redraw the graphs. No heat while the picker is open.
  Commits and pushes are read from the newest reflog lines, so those made outside Claude count; `glow` then replaces the scene for some seconds.
- **Working glow:** `tint` changes the terminal's own background: a little of the theme's cyan while a turn runs, gold while `isAsking` (the
  last answer ended in a question) or a permission or question box is open. Do not draw it as a frame in the `Underlay`: that reaches only
  blank cells, so messages and panes break it up.
- **Milestones** compare two checks of the folder. Commit and streak marks need a commit just made here, or a checkout would set them off.
  History is counted again only when HEAD or the date changed (`key`).
- **Living themes** are the ones whose colours equal `THEMES.sunrise` or `THEMES.weather`; customized copies keep their own colours but the living scene.
  The weather comes from `testsIn` on Bash calls and is kept in the store.
- **Behind the graphs page** pixel scenes are `faded`, or labels cannot be read.
- **Notifications:** `/notify` writes `notify.json` → `notify.sh` reads it at each hook. How long a turn took is read from the transcript.
- **Theme picker:** `/look` → `picker` atom `{kept, shown, own, saved, editing}` → `ui.focus` by the person runs `tryOn` →
  colours printed and `shades` published but nothing stored. A press (Enter or click) calls `wear`; `ui.close` runs
  `leavePicker`, which puts `kept` back. Previews queue in `painting`, and one already passed over is skipped.
- **Customize:** `c` sets `editing`; `shown` is then the draft → `turned` → `tryOn`. The draft always passes `problemWith`, so
  it can always be saved. It needs its hotkey: arrowing down to the button previews every theme on the way. Swapping the
  pane's rows leaves the focus bar at its old height, so call `$.ui.focus` after it (`pointAt`).
- **Effect:** `set_effect` → `problemWithEffect` → `motes.tsx` draws `motesAt(tick)` in the `Underlay`, 5 fps.
- **Companion:** turn and tool events → `activityOf` (or `feelingAbout` once a command ran: `celebrate` holds it four seconds) → `scene` atom → `body.tsx` beside the prompt, 3 fps.
- **Panel:** `session.start` → `findProject` → `changesOf` + `roadmapOf` → `board`; file times polled every 3 s.
- **Graphs page:** right arrow → `ui.key` → `showRow` + `openGraphs` → `placeOf` (docs, code or folder) → `full` → `Placed` drawing.
  `git grep -c` + `git log --numstat` → `graphsOf`; `walk.py` (3 s, then up to 60 s) → `diskGraphs`, only when one is picked.
  Home is never read with git. Numbers are in `graphs.ts`, drawing in `charts.ts`, one `Client` (`card.tsx`) per graph.
- **Why the page is a conversation row:** Claude Code gives a pane `full` only for a typed command or a pressed button, docks at most
  45% wide, and lets `BesidePrompt` float 40×8 cells. So the page is a `$.ui.place` row as tall as the view, scrolled to while the key
  is answered, with the side panel closed meanwhile. It is drawn blank and too tall first; `onScreen` then says how much shows (`fit`).
  Each opening places a new row, and old ones draw nothing. Rows a turn adds are drawn empty while the page is up (`HIDDEN`).
- **Graphs as a picture:** `picture.py which` picks `way` at `session.start`. When the whole page is in view, `Placed` draws it empty and
  `paint` runs `picture.py draw`, which writes the picture straight to the terminal (also through a background session's relay).
  `kitty` pictures lie over the text: they stay while Claude writes, and must be cleared (`paint($, '')`) on closing, on a question
  (`Ask`, `AskUserQuestion`, `ExitPlanMode`), on any other key and at `session.end`. `iterm` and `sixel` pictures live in the cells:
  they go when the cells are written, hence the slightly different ground (`beside`) of the empty page, and give way to characters
  while Claude writes. Terminals are told apart by environment variables only, as a query's answer would land in the prompt.
- **While Claude writes:** text still being streamed cannot be hidden and pushes the page up; `keepInView` puts it back each second and after the reply.
- **Docs keeper:** `turn.start` snapshots each project with `state.py`; `classic.Stop` compares with
  `undocumented` and blocks once per turn if code changed and no doc did.
- **Images:** `prompt.submit` reads the bytes → `render.py` → `session.append` adds a `picture` row.

---

## 6. Storage & external services

No network calls anywhere in the setup. On the installed machine:

| Where | What |
|---|---|
| `~/.claude/backups/claude-terminal-<time>/` | What the installer replaced. Not cleaned up |
| `CLAUDE_PLUGIN_DATA/images/` (inline-images) | Full-size copies of pasted images, mode 0600; those over 14 days old go when the next image is drawn |
| `~/.claude/api-costs/<day>.<session>` | `<spent that day> <session total>` in dollars, only where use is billed. Not cleaned up |
| `~/.claude/notify.json` | Notification settings; absent until `/notify` changes one |
| Each mod's `$.store` | On/off switches, looks, effects, characters |

`CLAUDE_CONFIG_DIR` replaces `~/.claude` in `install.py`. In this repo, `claude-terminal.zip` is gitignored
and can be rebuilt (§8).

---

## 7. Known quirks

- **Two ways to install:** `install.py` (everything), or the marketplace in `.claude-plugin/marketplace.json` (six mods that work alone;
  `notify` needs `scripts/notify.sh` and `docs-keeper` needs docs-system, so they are not in it). Raise `version` in
  every `plugin.json` with each release.
- **The repo uses git's SHA-256 format, by the owner's choice.** Claude Code 2.1.358 installs a marketplace from `kc01-8/ClaudeCustomizer` but
  refuses to update it. So people install from the raw web address of `marketplace.json`, and each mod's `source` there is a `git-subdir` of
  this repo at `main`: a relative path would not work from a web address. Do not go back to the short form.
- **`docs-system/` is a copy.** The original is a separate repo (on the author's machine, `docs-system` beside
  this folder). Change it there and copy it here. The two matched on 2026-12-27 (1.2.1).
- **The installer skips `docs-system/`** when that plugin is installed from anywhere but `~/.claude/docs-system`.
- **Docs rules sit between two `claude-customizer` comments** in the user's `CLAUDE.md`; a reinstall replaces what is between them. Rules
  without the comments that differ from ours were changed by the user and stay.
- **Reinstalling replaces each mod folder whole**, so edits to installed copies survive only in the backup.
- **`install.py` always sets `tui` to `fullscreen`;** a marketplace install does not. Outside it there is no underlay and no docked pane, so
  `/look` shows a short list and says so, and the graphs page declines (`isPlain`, from `viewport.isFullscreen`).
- **A process started while drawing is aborted when the drawing is done again.** So `ui.render` hooks only record what should show, and a
  timer acts on it: `fly` in project-look, `keepInView` in project-panel.
- **docs-keeper needs a git repo with at least one commit;** without a HEAD it stays silent. It ignores `.md`
  files, and any one `DOCS` edit in the turn satisfies it for all code changes in that project.
- **Pictures were tested** in Konsole (all three ways) and xterm (sixel), not in the other terminals; `way` in `picture.py` lists them.
- **`tty.py` is Linux only** (`/proc`, `/dev/pts`). Looks were only tested in Konsole.
- **`notify.sh` detects focus only with `WINDOWID` and `xprop`** (X11). Without them it notifies every time.
- **`notify-send` can crash** when its desktop session bus closes while it sends, as in a test window being shut. Put a stand-in on `PATH` in such tests.
- **API cost is an estimate** at list prices, and covers this computer only. Usage credits spent past a plan's limit are not passed to
  status lines at all; `/usage` shows them.
- **Whether a Team or Enterprise organization joined in time for a promotion** cannot be seen here, so its seats are taken to qualify.
- **The sun's hours are a guess** from the date and whether the time zone's clocks change in July or January; no location is used.
- **The companion sees only Claude's own commits,** not those made elsewhere; the theme sees both. The `/buddy` pet is Claude Code's own and cannot be changed.
- **`statusline.sh` uses GNU `date -d`**, and `inline-images` opens files with `xdg-open`; neither suits macOS.
- **`python3 -I` hides per-user packages**, so Pillow from `pip install --user` is not found. Use the system package.
- **The `2x` promotion ends 2027-01-04 00:00 UTC** and then vanishes from the row. `hover-help` describes any
  promotion as "usage counts half as much", so a different kind of offer needs new words there.
- **hover-help replaces the `StatusLine` drawing** without calling `next(e)`, hiding what mods beneath it draw.
  `claude plugin test` prints advice about this.
- **Duplicated on purpose or by drift:** `shadesNow` (hover-help, project-panel), the "ends in a question"
  pattern (companion, message-frames, project-look), the `#0b1220` card ground (hover-help, message-frames, project-panel, `QUOTE` in project-look).
  Change them together.

---

## 8. Build / run / test

No build step. All commands run from the repo root.

```bash
# Installer, status line and Python helpers
python3 -m unittest discover tests

# Check and test every mod
for m in mods/*; do claude plugin validate "$m" && claude plugin test "$m" || echo "FAILED $m"; done

# Script syntax
bash -n scripts/statusline.sh && bash -n scripts/notify.sh

# Status line: must print one row
echo '{"cwd":"/tmp","model":{"display_name":"Opus"},"context_window":{"used_percentage":42}}' | bash scripts/statusline.sh

# Try the installer without touching ~/.claude
CLAUDE_CONFIG_DIR="$(mktemp -d)" python3 install.py

# Install for real (backs up first; --replace-statusline to replace an existing status line)
python3 install.py

# Rebuild the zip from the last commit
git archive --format=zip --prefix=claude-terminal/ -o claude-terminal.zip HEAD \
  install.py CLAUDE.docs-rules.md docs-system mods scripts
```

`validate` warns about missing README, licence and the hooks module; those warnings are expected. There are no
automated tests for `scripts/`, `install.py` or the Python helpers.
