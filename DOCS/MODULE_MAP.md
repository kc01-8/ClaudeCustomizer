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

### CLAUDE.docs-rules.md — rules text appended to the user's global `CLAUDE.md`
### PROMPT-FOR-FRIEND.md — install instructions for the recipient to paste into Claude Code

## scripts/

### statusline.sh — status line; Claude Code JSON on stdin, one ANSI row out
- `meter(label, percent, width)` — bar and number; yellow from 60%, red from 80%.
- `row(width)` — the whole row; drawn again with width 0 when it does not fit `COLUMNS`.

### notify.sh — `Stop` / `Notification` hook; `notify-send` popup unless this terminal has focus
### usage-promos.json — list of `{label, start, end, source}`, ISO UTC times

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
### hooks/body.tsx — client module (default export); 3 fps, sleeps after 3 idle minutes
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

## mods/project-look/ — terminal colours and background effects

### hooks/register.tsx — command `/look …`, tools `set_look`, `set_effect`; `ui.render` Underlay; `session.end` resets
### hooks/look.ts
- `type Look`, `NAMES` (six colour names), `contrast(a, b)`.
- `problemWith(input)`, `codesFor(look) -> string` (OSC codes), `RESET`, `shadesOf(look) -> Shades`.
### hooks/themes.ts
- `THEMES: Record<string, Look>` — midnight, forest, ember, orchid, slate; the key is the `/look` word.
### hooks/effect.ts
- `MOTIONS`, `AMOUNTS`, `type Layer`, `type Effect`, `type Mote`.
- `upgraded(input)` — old stored format to new. `problemWithEffect(input)`.
- `motesAt(effect, ground, tick, columns, rows) -> Mote[]` — deterministic positions, at most 220 cells.
### hooks/motes.tsx — client module (default export); 5 fps
### hooks/tty.py — writes stdin to the nearest ancestor process's `/dev/pts` terminal
### types/index.d.ts — `Shades`; plugin state `project-look`

## mods/project-panel/ — roadmap and changes side panel

### hooks/register.tsx — command `/roadmap`; hooks `session.start`, `tool.call`, `turn.complete`; `ui.render` Pane
### hooks/docs.ts
- `changesOf(markdown) -> string[]` — six newest changelog headings.
- `roadmapOf(markdown) -> {doing, check, todo, done}` — sorted P1, P2, rest.
### types/index.d.ts — `Item`, `Board`; plugin state `project-panel`

## docs-system/ — bundled copy of the docs plugin (original lives in its own repo)

- `skills/docs-init`, `skills/docs-check`, `skills/docs-archive` — one `SKILL.md` each.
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
