#!/usr/bin/env python3
# Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
"""Installs the Claude Code terminal setup for this user. Safe to run again.
Anything it would replace is first copied to ~/.claude/backups/claude-terminal-<time>/.
An existing status line is kept unless --replace-statusline is given."""
import json, os, shutil, sys, time
from pathlib import Path

here = Path(__file__).resolve().parent
home = Path(os.environ.get("CLAUDE_CONFIG_DIR") or Path.home() / ".claude")
backup = home / "backups" / time.strftime("claude-terminal-%Y%m%d-%H%M%S")


def keep(path):
    if path.exists():
        to = backup / path.relative_to(home)
        to.parent.mkdir(parents=True, exist_ok=True)
        (shutil.copytree if path.is_dir() else shutil.copy2)(path, to)


settings_file = home / "settings.json"
# Read first: a broken settings file stops the install before anything is changed.
settings = json.loads(settings_file.read_text()) if settings_file.exists() else {}
home.mkdir(parents=True, exist_ok=True)

folders = [(mod, home / "skills" / mod.name) for mod in sorted((here / "mods").iterdir())]
folders.append((here / "docs-system", home / "docs-system"))
for source, to in folders:
    keep(to)
    if to.exists():
        shutil.rmtree(to)
    shutil.copytree(source, to)
    print("installed", to)

(home / "scripts").mkdir(exist_ok=True)
for source in sorted((here / "scripts").iterdir()):
    to = home / "scripts" / source.name
    keep(to)
    shutil.copy2(source, to)
    if to.suffix == ".sh":
        to.chmod(0o755)

keep(settings_file)
if "statusLine" not in settings or "--replace-statusline" in sys.argv:
    settings["statusLine"] = {"type": "command", "command": f'"{home}/scripts/statusline.sh"'}
elif "scripts/statusline.sh" not in json.dumps(settings["statusLine"]):
    print("KEPT the status line that was already set; --replace-statusline changes it")
notify = f'"{home}/scripts/notify.sh"'
for event in ("Stop", "Notification"):
    groups = settings.setdefault("hooks", {}).setdefault(event, [])
    if "scripts/notify.sh" not in json.dumps(groups):
        groups.append({"hooks": [{"type": "command", "command": notify, "timeout": 10, "async": True}]})
settings["tui"] = "fullscreen"
settings_file.write_text(json.dumps(settings, indent=2, ensure_ascii=False) + "\n")

rules = (here / "CLAUDE.docs-rules.md").read_text()
memory = home / "CLAUDE.md"
old = memory.read_text() if memory.exists() else ""
if rules.splitlines()[0] not in old:
    keep(memory)
    memory.write_text(old.rstrip() + "\n\n" + rules if old.strip() else rules)
print("settings merged; backups, if any, in", backup)
