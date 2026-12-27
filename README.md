# Claude Customizer

Themes, live graphs, a project panel and a small animated companion for [Claude Code](https://claude.com/claude-code) in the terminal.

![Nyan Cat flying behind the graphs page](screenshots/nyan.gif)

## Install


Made on Linux with Claude Code 2.1.358. Needs `git`, `jq`, `bash` 4+, `python3` with Pillow, and `notify-send` and `xprop` for notifications.

```bash
git clone https://github.com/kc01-8/ClaudeCustomizer
cd ClaudeCustomizer
python3 install.py
```

Then restart Claude Code. Whatever the installer replaces is saved in `~/.claude/backups/` first, your settings are merged, and a status
line you already have is kept (`--replace-statusline` replaces it).

## Graphs

Press **→** at the empty prompt, or type `/graphs`: nine charts of the project fill the window. `1` to `9` swap a chart, `0` brings the
defaults back, **←** or Esc closes. In a folder that is no project, they show disk use, file types and ages.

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
| **LSD** | **Shroomz** |
| ![LSD theme](screenshots/lsd.png) | ![Shroomz theme](screenshots/shroomz.png) |
| **Vaporwave** | **Abyss** |
| ![Vaporwave theme](screenshots/vaporwave.png) | ![Abyss theme](screenshots/abyss.png) |

Sharp pictures are for Konsole, kitty, Ghostty, iTerm2, WezTerm, foot and Windows Terminal 1.22+; other terminals get the same charts drawn
with characters. Only Konsole and xterm have been tested. If yours is guessed wrong, set `CLAUDE_GRAPHS` to `kitty`, `iterm`, `sixel` or `text`.

## Themes

`/look` opens the list. Arrow keys preview, Enter chooses, and the choice is remembered for the folder.

| Pick one | Make it yours |
|---|---|
| ![Theme list](screenshots/picker.png) | ![Customize screen](screenshots/customize.png) |

- **Classic:** Midnight, Forest, Ember, Orchid, Slate, Dracula, Nord, Gruvbox, Tokyo Night, Catppuccin, 80s Corpo
- **Pure and see-through:** Blackout, Quote Box, Abyss
- **Wild:** LSD, Shroomz, Nyan Cat, Vaporwave, Matrix, Doge, Hot Dog Stand, Lava Lamp, Disco

Most bring an animated scene that plays in the empty parts of the window, and behind see-through graphs in Konsole, kitty and Ghostty.
`/look effects off` keeps the colours and stops the motion.

Press `c` on a theme to customize it: darker or lighter, softer or stronger, cooler or warmer. You can also choose what the graphs sit on
(raised, see-through or the dark quote box), how charts are filled (shaded, flat, fade, rainbow, spots, swirl or mushrooms) and whether they have outlines.

## Also inside

![Framed messages](screenshots/frames.png)

<img align="right" width="300" alt="Project panel" src="screenshots/panel.png">

- **Project panel** (`/roadmap`): the roadmap and recent changes of a project with a `DOCS` folder, updated live.
- **Message frames** (`/frames on`, `/frames off`): your words, Claude's answers, questions and errors each get a border.
- **Companion** (`/companion on`, `/companion off`): a little animated Claude by the prompt that acts out what Claude is doing.
- **Hover help:** point at a tool call or the status line to have it explained.
- **Inline images:** pictures you paste show up in the chat.
- **Status line:** folder, branch, model, context and usage in one row.
- **Notifications** when Claude finishes or needs you.
- **docs-system:** skills that set up and check a project's docs, and a reminder when code changed but the docs did not.

<br clear="right">

## More

[User manual](DOCS/USER_MANUAL.md) · [Changelog](DOCS/CHANGELOG.md) · [Roadmap](DOCS/ROADMAP.md) · [Architecture](DOCS/ARCHITECTURE.md)

To undo an install, copy the files from `~/.claude/backups/` back and delete the added mods from `~/.claude/skills/`.
