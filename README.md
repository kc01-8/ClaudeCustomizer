[deployed with docs-system for agentic hyperfast living documentation](https://github.com/kc01-8/docs-system)

# Claude Customizer

Themes, live graphs and a little animated companion for [Claude Code](https://claude.com/claude-code). **Created by [kc01-8](https://github.com/kc01-8).**

![Nyan Cat flying over the graphs page](screenshots/nyan.gif)

**[Watch the 27-second demo](https://github.com/kc01-8/ClaudeCustomizer/releases/download/v1.0.1/claude-customizer-demo.mp4)**

**Just the themes:** type these in Claude Code. The second turns on fullscreen mode, which the moving scenes need.

```
/plugin install project-look --marketplace https://raw.githubusercontent.com/kc01-8/ClaudeCustomizer/main/.claude-plugin/marketplace.json
/tui fullscreen
/look
```

The graphs, companion and others [install the same way](#one-at-a-time). **Or get everything**, status line and notifications included:

```bash
git clone https://github.com/kc01-8/ClaudeCustomizer
cd ClaudeCustomizer && python3 install.py
```

Restart Claude Code, then type `/look` to pick a theme and press **→** at the empty prompt to see the graphs.

Made and tested on Linux. macOS is not supported yet.

## Themes

| Midnight | Ember |
|---|---|
| ![Midnight theme](screenshots/midnight.png) | ![Ember theme](screenshots/ember.png) |
| **Dracula** | **Orchid** |
| ![Dracula theme](screenshots/dracula.png) | ![Orchid theme](screenshots/orchid.png) |
| **Forest** | **Catppuccin** |
| ![Forest theme](screenshots/forest.png) | ![Catppuccin theme](screenshots/catppuccin.png) |
| **Gruvbox** | **Tokyo Night** |
| ![Gruvbox theme](screenshots/gruvbox.png) | ![Tokyo Night theme](screenshots/tokyo.png) |
| **Nord** | **Slate** |
| ![Nord theme](screenshots/nord.png) | ![Slate theme](screenshots/slate.png) |
| **Quote Box** | **80s Corpo** |
| ![Quote Box theme](screenshots/quote.png) | ![80s Corpo theme](screenshots/corpo.png) |
| **Sunrise & Sunset**, morning | **Sunrise & Sunset**, evening |
| ![Sunrise theme](screenshots/sunrise.png) | ![Sunset theme](screenshots/sunset.png) |
| **Growing World** | **Test Weather** |
| ![Growing World theme](screenshots/world.png) | ![Test Weather theme](screenshots/weather.png) |
| **LSD** | **Shroomz** |
| ![LSD theme](screenshots/lsd.png) | ![Shroomz theme](screenshots/shroomz.png) |
| **Vaporwave** | **Abyss** |
| ![Vaporwave theme](screenshots/vaporwave.png) | ![Abyss theme](screenshots/abyss.png) |

Sunrise & Sunset follows your clock, Growing World grows as you commit, Test Weather storms when tests fail, and Campfire
(`/look campfire`) burns bigger with each day in a row you commit.

Also: Nyan Cat, Matrix, Doge, Hot Dog Stand, Lava Lamp, Disco and Blackout. Press `c` on any theme in `/look` to make your own version.

| Pick one | Make it yours |
|---|---|
| ![Theme list](screenshots/picker.png) | ![Customize screen](screenshots/customize.png) |

## What else you get

![Framed messages](screenshots/frames.png)

<img align="right" width="300" alt="Project panel" src="screenshots/panel.png">

- **Graphs** (**→** or `/graphs`): nine live charts of your project.
- **Reacts to your work:** a wave of light on a commit, a rocket on a push, warmer colours as uncommitted changes pile up,
  a tint while Claude works or waits for you, and fireworks at milestones (`/look dynamic off` stops it).
- **Project panel** (`/roadmap`): roadmap and recent changes.
- **Message frames** (`/frames on`, `/frames off`): a border around each message.
- **Companion** (`/companion on`, `/companion off`): a tiny Claude that acts out what Claude is doing.
- **Hover help:** point at a tool call or the status line to have it explained.
- **Inline images:** pasted pictures show in the chat.
- **Status line:** folder, branch, model, context, and your plan's limits or, with an API key, what you spent.
- **Notifications** when Claude finishes or needs you; `/notify` to turn off or customize.
- **docs-system:** skills that keep a project's docs up to date.

<br clear="right">

## One at a time

In Claude Code, `/plugin install <name> --marketplace https://raw.githubusercontent.com/kc01-8/ClaudeCustomizer/main/.claude-plugin/marketplace.json`:

| Name | What it is |
|---|---|
| `project-look` | Themes, scenes and reactions to your work |
| `project-panel` | Project panel and graphs |
| `companion` | The tiny Claude |
| `message-frames` | Message frames |
| `hover-help` | Hover help |
| `inline-images` | Pictures in the chat |

Scenes, graphs, the companion and hover help need fullscreen mode: type `/tui fullscreen` once. Use this or the full installer, not both.
The status line, notifications and docs-system come only with the full installer.

**To update,** run these in a shell, then restart Claude Code. Use the second one for each mod you installed.

```bash
claude plugin marketplace update claude-customizer
claude plugin update project-look@claude-customizer
```

With the full installer: `git pull`, then `python3 install.py`.

## Details

- **Needs:** `git`, `jq`, `bash` 4+, `python3` with Pillow, and `notify-send` and `xprop` for notifications. Made on Linux with Claude Code 2.1.358.
- **Full installer:** adds docs-system (unless you have it) and its rules to your global `CLAUDE.md`, turns on fullscreen mode, merges your settings, saves whatever it replaces in `~/.claude/backups/` and keeps a status line you already have
  (`--replace-statusline` replaces it).
- **Undo:** copy the files back from `~/.claude/backups/` and delete the added mods from `~/.claude/skills/`.
- **Graphs page:** `1` to `9` swap a chart, `0` brings the defaults back, **←** or Esc closes. The project panel, and the roadmap and changelog
  charts, read a project's `DOCS` folder. In a folder that is no project, the graphs show disk use, file types and ages.
- **Terminals:** sharp graphs are for Konsole, kitty, Ghostty, iTerm2, WezTerm, foot and Windows Terminal 1.22+; others get them drawn with
  characters. Only Konsole and xterm have been tested. If yours is guessed wrong, set `CLAUDE_GRAPHS` to `kitty`, `iterm`, `sixel` or `text`.
- **Animated scenes:** most themes have one. It shows behind see-through graphs in Konsole, kitty and Ghostty. `/look effects off` stops the motion.

For agents and contributors: [CLAUDE.md](CLAUDE.md) · [Architecture](DOCS/ARCHITECTURE.md) · [Module map](DOCS/MODULE_MAP.md) ·
[User manual](DOCS/USER_MANUAL.md) · [Changelog](DOCS/CHANGELOG.md) · [Roadmap](DOCS/ROADMAP.md)

[MIT licence](LICENSE), © 2026 [kc01-8](https://github.com/kc01-8). If you copy or fork this, keep the copyright notice.
