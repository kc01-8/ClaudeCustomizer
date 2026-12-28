# ClaudeTerminal — User Manual

> **Audience: humans using ClaudeTerminal.** This is the reference for the domain and for observable
> behavior — what things mean and how to use them. It is authoritative on *behavior and domain*, not on
> code structure (that's [ARCHITECTURE.md](ARCHITECTURE.md) / [MODULE_MAP.md](MODULE_MAP.md)).
> Keep it current — see [README.md](README.md).

<!-- TODO(human): add a sentence or two on why you made this setup and who it is for. -->

## Part I — Concepts

- **Mod:** a small plugin that changes how Claude Code looks or behaves. Each works on its own.
- **Look:** a set of terminal colours for one project folder. **Effect:** a quiet animation behind the text.
- **Companion:** the small character beside the prompt that acts out what Claude is doing.
- **Project panel:** a side panel showing a project's `DOCS/ROADMAP.md` and `DOCS/CHANGELOG.md`.
- **Fullscreen mode:** the panel, companion, effects and hovering need it. The installer turns it on;
  `/tui fullscreen` does the same.

## Part II — Installing and sharing

Needs Linux, `bash` 4+, `git`, `jq`, `python3` with Pillow, and `notify-send` and `xprop` for notifications.

1. Run `python3 install.py`. A status line you already have is kept; add `--replace-statusline` to replace it.
2. If you don't already have the docs-system plugin (the installer says SKIPPED if you do), run `claude plugin marketplace add ~/.claude/docs-system`,
   then `claude plugin install docs-system@docs-system`.
3. Restart Claude Code.

Anything replaced is saved in `~/.claude/backups/claude-terminal-<time>/`. To undo an install, copy those files
back and delete the added mods from `~/.claude/skills/`.

To share it, send `claude-terminal.zip` with `PROMPT-FOR-FRIEND.md`. ARCHITECTURE §8 has the command that
rebuilds the zip.

## Part III — What you see

- **Status line:** folder, git branch (`*` means uncommitted changes), model, context used, 5-hour and weekly
  usage with reset times, and any usage promotion your account gets. With an API key or a cloud provider it shows the
  estimated cost instead: this session, today and this month on this computer. Behind a company gateway, your spend limit. Usage turns yellow at 60% and red at 80%. In a narrow window
  the bars go and the numbers stay.
- **Hovering** over a tool call or part of the status line explains it in plain words.
- **Frames:** teal for you, yellow for Claude's answers, orange when Claude asks something, red for errors.
- **Companion:** thinks, reads, writes and searches along with Claude, and sleeps after three idle minutes, sooner at night. It celebrates commits, pushes and passing tests. Claude
  can draw a different character for a project if you ask.
- **Looks and effects:** Claude picks them to suit the project, and they are remembered for the folder. Your own
  colours return when the session ends.
- **Your work shows:** a commit sends a wave of light across the window, a push launches a rocket, and the colours warm up as
  uncommitted changes pile up. The window takes a slight tint while Claude works and a gold one when it waits for you. Fireworks mark round
  numbers of commits, long streaks and a finished roadmap. Four themes go further: Sunrise & Sunset, Growing World, Test Weather and Campfire.
- **Pasted images** are drawn in the chat, with a button for the full size.
- **Notifications** appear when Claude finishes or needs you, unless that terminal has focus. `/notify` changes that.
- **Docs reminder:** in a project with `DOCS/`, Claude is reminded once per turn if it changed code but no docs.

## Part IV — Commands

| Command | Does |
|---|---|
| `/roadmap` | Opens the project panel |
| Right arrow, at the empty prompt, or `/graphs` | Fills the window with nine graphs of the project or folder. Left or Esc closes, `1` to `9` swap a graph, `0` restores the defaults, typing goes back to the prompt. Sharp pictures in Konsole, kitty, Ghostty, iTerm2, WezTerm, foot and Windows Terminal 1.22+, characters elsewhere; set `CLAUDE_GRAPHS` to `kitty`, `iterm`, `sixel` or `text` to choose |
| `/companion on`, `off`, `claude` | Shows or hides the character; `claude` brings back the usual one |
| `/look` | Opens the list of themes. Arrow keys preview, Enter or a click chooses for this folder, Esc closes. `c` customizes the highlighted theme: its colours, what graphs and side panel sit on, how charts are filled, outlines |
| `/look delete <your theme>` | Deletes a theme you customized |
| `/look next`, `/look prev` | Steps to the next or previous look and remembers it for this folder |
| `/look <theme>`, such as `/look nord` | Puts on a standard theme and remembers it for this folder; turns looks back on if they were off |
| `/look themes` | Lists the standard themes |
| `/look on`, `off` | Turns colours and effects on or off everywhere |
| `/look reset` | Forgets this folder's look and effect |
| `/look effects on`, `/look effects off` | Turns only the animation on or off |
| `/look dynamic on`, `/look dynamic off` | Whether colours and glows follow your work: commits, pushes, milestones, uncommitted changes, Claude working or waiting |
| `/look fireworks` | Shows the fireworks |
| `/notify` | Notification settings: which, only after long turns, quiet hours, sounds, message text, how long they stay. Enter changes a row, `t` sends a test |
| `/notify on`, `off`, `test` | Turns notifications on or off, or sends one now |
| `/frames on`, `off` | Turns message frames on or off |
| `/docs-init`, `/docs-check`, `/docs-update`, `/docs-archive` | Creates, audits, updates and archives a project's docs |
