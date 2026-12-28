# ClaudeTerminal — Module Map (Agent Reference)

> **Per-file public API** so you can work without reading every source file. Signatures are
> abbreviated — read the source before calling anything with side effects. When you add/rename/remove
> a public symbol or file, **update this map in the same pass** (see [README.md](README.md)).

Every mod also has `.claude-plugin/plugin.json` (name, version, description) and `hooks/hooks.json` (names the
register module). `$` is Claude Code's `EngineInterface`.

## Root

### install.py — installs everything into `CLAUDE_CONFIG_DIR` or `~/.claude`
- Flat script. `keep(path)` copies an existing file or folder to the timestamped backup.
- Flag: `--replace-statusline`.

### .claude-plugin/marketplace.json — the six mods that `/plugin install <mod> --marketplace kc01-8/ClaudeCustomizer` offers
- `has_docs_system()` — whether that plugin comes from somewhere else, so ours is not needed.

### tests/test_setup.py — unittest for the installer, status line, `pulse.py` and `nyan.py`
### CLAUDE.docs-rules.md — rules text appended to the user's global `CLAUDE.md`
### PROMPT-FOR-FRIEND.md — install instructions for the recipient to paste into Claude Code

## scripts/

### statusline.sh — status line; Claude Code JSON on stdin, one ANSI row out
- `meter(label, percent, width)` — bar and number; yellow from 60%, red from 80%.
- `signed_in`, `is_billed`, `add_up` (sets `today`, `month`), `dollars(amount)` — what kind of account it is, and what use cost.
- `row(width)` — the whole row; drawn again with width 0 when it does not fit `COLUMNS`.

### notify.sh — `Stop` / `Notification` hook; `notify-send` popup and sound as `notify.json` says; event `Test` always shows one
### usage-promos.json — list of `{label, start, end, plans, accountsBefore, source}`, ISO UTC times; `plans` as `claude auth status` names them

## mods/companion/ — animated character by the prompt

### hooks/register.tsx — command `/companion on|off|claude`, tool `set_companion`
- Hooks: `session.start`, `tool.run`, `command.run`, `turn.start`, `tool.call`, `turn.complete`, `ui.render` BesidePrompt.
### hooks/character.ts — the drawings and their rules
- `CLAUDE: Character`, `MOODS`, `WIDTH = 13`, `HEIGHT = 3`.
- `framesFor(character, mood) -> string[]` — falls back to work, think, then idle.
- `piecesOf(row, accentChars)` — splits a row into two-colour pieces.
- `problemWithCharacter(input) -> string | undefined`.
### hooks/activity.ts
- `activityOf(tool, input) -> {mood, caption}` — what a tool call looks like.
- `feelingAbout(command, ran, isError) -> [mood, caption] | undefined` — commits, pushes and tests. `isNight(date)`.
### hooks/outcome.ts — same file as in project-look: `testsIn(command, output, isError) -> 'passed' | 'failed' | undefined`, `wordsOf(ran)`
### hooks/body.tsx — client module (default export); 3 fps, sleeps after 3 idle minutes, 20 seconds at night
### types/index.d.ts — `Mood`, `Character`, `Scene`; plugin state `companion`

## mods/docs-keeper/ — reminds Claude when code changed but DOCS did not

### hooks/register.ts — hooks: `session.start`, `turn.start`, `tool.call` (Edit, Write), `classic.Stop`
### hooks/compare.ts
- `type Stamp`, `type State = {head, code, docs}`.
- `undocumented(before, after) -> string[]` — changed code files; empty if any doc changed.
### hooks/state.py — argv `folder [base]`; prints `{head, code, docs}` JSON; read only

## mods/hover-help/ — hover cards for tool calls and the status line

### hooks/register.tsx — `ui.render` for ToolUse, ToolGroup, StatusLine
### hooks/explain.ts — all wording
- `programsIn(command) -> string[]`, `aboutTool(tool)`, `statusOf(call)`, `detailsOf(call) -> string[]`.
- `segmentsOf(output) -> Segment[] | undefined` — parses the row from `statusline.sh`; undefined for any other.
- `type Call`, `type Segment`, `CARD` (card colours).

## mods/inline-images/ — draws pasted images in the terminal

### hooks/register.tsx — hooks: `prompt.submit`, `session.append`, `ui.render` for its `picture`
### hooks/render.py — base64 image on stdin, argv folder; prints `{columns, rows, cells, path, width, height}`
- At most 72×24 cells; `KEEP_DAYS = 14`. Needs Pillow.
### types/index.d.ts — `Picture`; plugin component `inline-images.picture`

## mods/message-frames/ — borders around messages

### hooks/register.tsx — command `/frames on|off`; `turn.complete`; `ui.render` for AssistantMessage, UserMessage, ToolResult
### hooks/kind.ts
- `isSubstantial(text)` — over 320 characters or more than one paragraph. `isQuestion(text)` — ends with `?`.

## mods/notify/ — settings for the desktop notifications

### hooks/register.tsx — command `/notify`, `on|off|test`; `ui.render` Pane `notify`; `ui.close`
### hooks/settings.ts
- `USUAL: Settings`, `ROWS` (the pane), `saying(settings, row)`, `stepped(settings, row)`, `settingsFrom(text)`.
### types/index.d.ts — `Settings`, `Sound`; plugin state `notify` (`shown`)

## mods/project-look/ — terminal colours and background effects

### hooks/register.tsx — command `/look …`, tools `set_look`, `set_effect`; `ui.render` Underlay and Pane (the picker and Customize); `ui.focus`, `ui.close`; `session.end` resets
### hooks/look.ts
- `type Look`, `NAMES` (six colour names), `contrast(a, b)`.
- `problemWith(input)`, `codesFor(look) -> string` (OSC codes), `RESET`, `shadesOf(look) -> Shades`; `PLAIN_STYLE`, `STYLES` (every choice of each style part).
### hooks/themes.ts
- `THEMES: Record<key, Look>` — 27 themes. Living: sunrise, world, weather, campfire; classic: midnight, forest, ember, orchid, slate, dracula, nord, gruvbox, tokyo, catppuccin,
  corpo; pure: blackout, quote, abyss; wild: lsd, shroomz, nyan, vaporwave, matrix, doge, hotdog, lavalamp, disco.
- `PARTS` — the picker's headings, by the first theme under each.
### hooks/nyan.py — `which` (kitty or text), `fly` (flies the cat and stars as pictures until stdin closes)
### hooks/nyan.ts
- `CAT`, `STAR: Pixels` — the pixel art of the Nyan Cat scene.
### hooks/scenes.ts
- `SCENES: Record<name, Effect>` — the animated backgrounds of themes.
### hooks/living.ts
- `type Now {at, heat, growth, weather, streak}`, `lookNow(look, now) -> Look`, `sceneNow(name, now) -> Effect` — a look and its scene at this moment.
### hooks/sky.ts
- `lightAt(date)`, `sceneAt(date)`, `sunOf(date) -> {rise, noon, set}`; `type Light`, and the art and helpers `weather.ts` shares.
### hooks/world.ts — `worldAt(growth) -> Effect`
### hooks/weather.ts — `type Weather`, `WEATHERS`, `weatherAfter(now, tests)`, `sceneIn(weather) -> Effect`
### hooks/campfire.ts — `type Streak {days, isToday}`, `campfireAt(streak) -> Effect`
### hooks/milestone.ts — `type Tally`, `milestone(before, now, isCommitted) -> string | undefined`
### hooks/heat.ts — `heatOf(shortstat, untracked) -> 0..1`, `heated(look, heat) -> Look`, `isCommit(before, now)`, `isPush(before, now)`
### hooks/glow.ts — `type Glow` (`commit`, `push`, `fireworks`), `LASTS`, `glowAt(glow, tick, columns, rows, ground, colors) -> {beams, motes}`
### hooks/burst.tsx — client module (default export); plays one glow, 10 fps
### hooks/outcome.ts — see companion
### hooks/pulse.py — argv `folder [key]`; prints `{commit, push, changed, untracked, done, open, key, commits, streak}` JSON, without the last two when `key` still fits; read only
### hooks/picker.ts
- `type Choice {key, look}`, `choicesOf(own, saved) -> Choice[]` (themes, then `saved:<name>`, then the project's own look as `own`).
- `stepFrom(choices, worn, 1 | -1) -> Look`, `ownLookOf(own, worn, saved)`, `isSame(a, b)`, `isTheme(look)`, `currentOf(look)` (a stored older copy of a theme, brought up to date).
### hooks/editor.ts
- `DIALS`, `type Change` — the Customize rows (background, colours, tone) and their two directions.
- `turned(look, how) -> Look | undefined` — one step on the whole look; undefined at the end of the dial.
- `OPTIONS`, `switched(look, key) -> Look` — the rows for the graph style; each press goes to the next choice.
- `customName(name)`, `isNamed(look, name)`, `savedFrom(stored) -> Look[]`, `withSaved(saved, look) -> Look[]`.
### hooks/effect.ts
- `MOTIONS`, `AMOUNTS`, `type Layer`, `type Pixels`, `type Effect`, `type Mote`.
- `upgraded(input)` — old stored format to new. `problemWithEffect(input)`.
- `faded(effect, ground, share)`, `mix(color, ground, share)`, `drawnPixels(pixels, tick, left, top, columns, rows)`.
- `motesAt(effect, ground, tick, columns, rows) -> Mote[]` — deterministic positions, at most 220 cells.
### hooks/motes.tsx — client module (default export); 5 fps
### hooks/tty.py — writes stdin to the nearest ancestor process's `/dev/pts` terminal
### types/index.d.ts — `Style`, `Shades`, `WornLook`, `Editing`, `Picker`; plugin state `project-look` (`shades`, `picker`)

## mods/project-panel/ — roadmap and changes side panel

### hooks/register.tsx — commands `/roadmap`, `/graphs`; `ui.key` (right arrow, keys of the graphs page), `prompt.submit`, `session.start`, `session.end`, `tool.call`, `turn.start`, `turn.complete`; `ui.render` Pane `project-panel`, `Ask`, `AskUserQuestion`, `Placed` (graphs page) and the rows in `HIDDEN`
### hooks/docs.ts
- `changesOf(markdown) -> string[]` — six newest changelog headings.
- `roadmapOf(markdown) -> {doing, check, todo, done}` — sorted P1, P2, rest.
### hooks/graphs.ts — pure; facts in, graphs out
- `TITLES`, `GRAPHS`, `type GraphId` — all 24 graphs. `DEFAULTS[place]` — the nine each kind of folder starts with. `DISK` — those from `walk.py`.
- `picksFrom(stored, place)`, `filled(picks, graphs)` (others in place of empty charts), `swapped(picks, at, isEmpty)`; `filesFrom`, `commitsFrom` — parse git output.
- `graphsOf(facts)`, `diskGraphs(walk)` -> graphs by id; `named(items)`, `sizeText(bytes)`; `FORMS` — each graph's chart form and hue.
### hooks/charts.ts — pure; numbers in, coloured cells out
- `cardOf(place, id, graph, colours, width, height) -> Canvas` — one framed graph; `cutsOf(all)` — thirds of a size.
- `Canvas` (`put`, `write`, `text()`, `runs(ground)`), `scaleOf(most, parts, unit)` — round axis numbers; `PLAIN`, `type Colours`, `LEAST`.
### hooks/picture.py — the page as a picture, written to the terminal; needs Pillow
- `which` prints `kitty`, `iterm`, `sixel` or `text`; `draw <file.png> <way>` with the page as JSON on stdin; `clear`.
- Fills inside `draw`: `coat` (bars), `kaleidoscope` (swirl pies), `flowers` and `mushroom` (mushrooms).
- `way(env)`, `draw(page, cell) -> Image`, `sixel(image, colours) -> bytes`, `cell_of(tty)` — a character's size in pixels.
### hooks/card.tsx — client module (default export); draws one `cardOf`
### hooks/walk.py — `walk.py <folder> [seconds]`: JSON of disk use, file types, ages; reads names, sizes and times only
### types/index.d.ts — `Item`, `Board`, `Unit`, `Graph`, `Place`, `Full`; plugin state `project-panel` (`board`, `full`)

## docs-system/ — bundled copy of the docs plugin (original lives in its own repo)

- `skills/docs-init`, `skills/docs-check`, `skills/docs-update`, `skills/docs-archive` — one `SKILL.md` each.
- `templates/` — `CLAUDE.md.tmpl` and six `DOCS/*.md.tmpl`.
- `.claude-plugin/` — `plugin.json`, `marketplace.json`.

---

## Extension points

- **New mod:** add a folder under `mods/`; `install.py` copies every one it finds.
- **New theme:** add an entry to `THEMES`; the command list and the readability test pick it up (the test also
  checks the count).
- **New promotion:** add an entry to `scripts/usage-promos.json`; the first one now active is shown.
- **New explanations:** `TOOLS` and `COMMANDS` in `hover-help/hooks/explain.ts`; the tables of the same names in
  `companion/hooks/activity.ts` choose the companion's mood.
