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


def has_docs_system():
    """Whether the docs-system plugin is installed from somewhere other than the copy this script puts down."""
    try:
        installed = json.loads((home / "plugins/installed_plugins.json").read_text())["plugins"]
        known = json.loads((home / "plugins/known_marketplaces.json").read_text())
    except (OSError, ValueError, KeyError, TypeError):
        return False
    names = [name.split("@", 1)[1] for name in installed if name.startswith("docs-system@")]
    return any(str(home / "docs-system") not in json.dumps(known.get(name, {})) for name in names)


if has_docs_system():
    print("SKIPPED docs-system: you already have the plugin")
else:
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

# The rules stand between two marks, so that a later install can replace them and nothing else.
START, END = "<!-- claude-customizer: docs rules -->", "<!-- claude-customizer: end -->"
rules = (here / "CLAUDE.docs-rules.md").read_text().strip()
block = f"{START}\n{rules}\n{END}"
memory = home / "CLAUDE.md"
old = memory.read_text() if memory.exists() else ""
if START in old and END in old.split(START, 1)[1]:
    before, rest = old.split(START, 1)
    new = before + block + rest.split(END, 1)[1]
elif rules in old:
    new = old.replace(rules, block, 1)
elif rules.splitlines()[0] in old:
    new = old
    print("KEPT the docs-system rules in CLAUDE.md as you changed them; the current ones are in CLAUDE.docs-rules.md")
else:
    new = (old.rstrip() + "\n\n" if old.strip() else "") + block + "\n"
if new != old:
    keep(memory)
    memory.write_text(new)
print("settings merged; backups, if any, in", backup)
