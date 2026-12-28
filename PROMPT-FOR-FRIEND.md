# Claude terminal setup

1. Save `claude-terminal.zip` somewhere, such as your Downloads folder.
2. Open Claude Code in a terminal, and paste everything below the line. If the zip is not in Downloads, change the path.

---

A friend sent me their Claude Code terminal setup as `~/Downloads/claude-terminal.zip`. Please install it for my user, so it works in every session.

What it contains:
- `mods/`, seven Claude Code mods for `~/.claude/skills/`:
  - `project-panel`: side panel with the project's roadmap and recent changes, updated live (`/roadmap`); right arrow at the empty prompt fills the window with graphs of the project or folder (`/graphs`)
  - `companion`: small animated Claude by the prompt that acts out what you are doing (`/companion on|off|claude`)
  - `project-look`: terminal colours and quiet animated effects that you choose to suit the project (`/look` opens a theme picker; `/look on|off|reset|effects on|effects off`)
  - `message-frames`: borders around messages (`/frames on|off`)
  - `hover-help`: explanations when I hover over things
  - `inline-images`: shows images I paste
  - `docs-keeper`: reminds you when code changed but `DOCS/` did not
- `scripts/`: a one-row status line (folder, branch, model, context, 5-hour and weekly usage, holiday 2x) and desktop notifications
- `docs-system/`: a plugin that keeps a project's docs (`/docs-init`, `/docs-check`, `/docs-update`, `/docs-archive`)
- `CLAUDE.docs-rules.md`: rules for using those docs, added to `~/.claude/CLAUDE.md`
- `install.py`: copies all this into place, backs up what it replaces and merges into my settings

Steps:
1. Unzip it into a new, empty folder. These mods and scripts run on my computer, so look through the code before installing and tell me about anything you would not want running here.
2. Check what I have. It was made on Linux (Kubuntu, X11, Konsole) with Claude Code 2.1.358. If my Claude Code is older, ask me to update it first. It needs `bash` 4+, `git`, `jq`, `python3` with Pillow, and for notifications `notify-send` and `xprop`. Tell me the install command for anything missing.
3. If I am not on Linux, tell me what will not work as it is and adapt it. On macOS: `notify-send`, `xprop`, `xdg-open`, `date -d` and the old built-in bash. On Windows, use WSL.
4. If I already have a status line, ask whether to replace it. Then run `python3 install.py`, adding `--replace-statusline` if I said yes.
5. Install the docs plugin from its permanent place:
   `claude plugin marketplace add ~/.claude/docs-system` and `claude plugin install docs-system@docs-system`.
   Skip this if I already have docs-system.
6. For each mod in `~/.claude/skills/` that came from the zip, run `claude plugin validate <folder>` and `claude plugin test <folder>`. Warnings about a README, licence, icon or author do not matter. Fix real failures.
7. Feed the status line script a small sample JSON to see that it prints one row.
8. Tell me in plain words what works, what does not, and where the backups are. Then ask me to restart Claude Code.

After the restart: hovering, the side panel and the animated Claude need fullscreen mode, which the installer turns on (`/tui fullscreen` does the same). The side panel only fills in for a project with a `DOCS` folder; `/docs-init` makes one. Tab colours were only tested in Konsole, so if they look wrong, use `/look off`.
