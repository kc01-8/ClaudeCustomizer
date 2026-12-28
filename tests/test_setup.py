"""Tests for install.py, the status line and the Python helpers: python3 -m unittest discover tests"""
import datetime
import importlib.util
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
RULES = (REPO / "CLAUDE.docs-rules.md").read_text().strip()


class Install(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.home = Path(self.folder.name)

    def install(self, *flags):
        return subprocess.run([sys.executable, REPO / "install.py", *flags], env={**os.environ, "CLAUDE_CONFIG_DIR": str(self.home)},
                              capture_output=True, text=True, check=True).stdout

    def settings(self):
        return json.loads((self.home / "settings.json").read_text())

    def test_new_and_again(self):
        self.install()
        first = self.settings()
        self.assertEqual({one.name for one in (REPO / "mods").iterdir()}, {one.name for one in (self.home / "skills").iterdir()})
        self.assertEqual(first["tui"], "fullscreen")
        self.assertTrue(os.access(self.home / "scripts/statusline.sh", os.X_OK))
        rules = (self.home / "CLAUDE.md").read_text()
        self.install()
        self.assertEqual(self.settings(), first)
        self.assertEqual((self.home / "CLAUDE.md").read_text(), rules)

    def test_keeps_what_was_there(self):
        mine = {"model": "opus", "statusLine": {"type": "command", "command": "mine"}, "hooks": {"Stop": [{"hooks": []}]}}
        (self.home / "settings.json").write_text(json.dumps(mine))
        (self.home / "CLAUDE.md").write_text("# Mine\n")
        self.assertIn("KEPT the status line", self.install())
        now = self.settings()
        self.assertEqual((now["model"], now["statusLine"]["command"], len(now["hooks"]["Stop"])), ("opus", "mine", 2))
        self.assertTrue((self.home / "CLAUDE.md").read_text().startswith("# Mine\n"))
        saved = next((self.home / "backups").iterdir())
        self.assertEqual(json.loads((saved / "settings.json").read_text()), mine)
        self.install("--replace-statusline")
        self.assertIn("statusline.sh", self.settings()["statusLine"]["command"])

    def test_broken_settings_change_nothing(self):
        (self.home / "settings.json").write_text("{ oops")
        with self.assertRaises(subprocess.CalledProcessError):
            self.install()
        self.assertEqual([one.name for one in self.home.iterdir()], ["settings.json"])

    def test_rules_are_replaced_in_place(self):
        memory = self.home / "CLAUDE.md"
        memory.write_text(f"# Mine\n\n{RULES}\n\n# After\n")
        self.install()
        self.assertEqual(memory.read_text().count(RULES), 1)
        memory.write_text(memory.read_text().replace(RULES, "OLD RULES"))
        self.install()
        text = memory.read_text()
        self.assertTrue(text.startswith("# Mine\n") and text.endswith("# After\n") and RULES in text and "OLD RULES" not in text)

    def test_changed_rules_stay(self):
        text = RULES.replace("cheaply", "slowly") + "\n"
        self.assertNotIn(RULES, text)
        (self.home / "CLAUDE.md").write_text(text)
        self.assertIn("KEPT the docs-system rules", self.install())
        self.assertEqual((self.home / "CLAUDE.md").read_text(), text)

    def test_docs_system_from_elsewhere_is_enough(self):
        plugins = self.home / "plugins"
        plugins.mkdir()
        (plugins / "installed_plugins.json").write_text(json.dumps({"plugins": {"docs-system@docs-system": []}}))
        known = plugins / "known_marketplaces.json"
        known.write_text(json.dumps({"docs-system": {"source": {"source": "github", "repo": "kc01-8/docs-system"}}}))
        self.assertIn("SKIPPED docs-system", self.install())
        self.assertFalse((self.home / "docs-system").exists())
        known.write_text(json.dumps({"docs-system": {"installLocation": str(self.home / "docs-system")}}))
        self.install()
        self.assertTrue((self.home / "docs-system/skills").is_dir())


class StatusLine(unittest.TestCase):
    def row(self, account, **more):
        with tempfile.TemporaryDirectory() as folder:
            home = Path(folder)
            (home / "bin").mkdir()
            (home / "scripts").mkdir()
            for name in ("statusline.sh", "usage-promos.json"):
                (home / "scripts" / name).write_bytes((REPO / "scripts" / name).read_bytes())
            (home / "bin/claude").write_text(f"#!/bin/bash\necho '{json.dumps(account)}'\n")
            (home / "bin/claude").chmod(0o755)
            told = {"cwd": "/tmp", "session_id": "s", "model": {"display_name": "Opus"}, "context_window": {"used_percentage": 12}, **more}
            env = {key: value for key, value in os.environ.items() if not key.startswith(("ANTHROPIC_", "CLAUDE_"))}
            out = subprocess.run(["bash", home / "scripts/statusline.sh"], input=json.dumps(told), capture_output=True, text=True,
                                 env={**env, "HOME": folder, "PATH": f"{home}/bin:{env['PATH']}"}).stdout
        self.assertEqual(out.strip().count("\n"), 0)
        return re.sub(r"\x1b\[[0-9;]*m", "", out)

    def test_plan_shows_limits_and_no_money(self):
        week = {"seven_day": {"used_percentage": 81, "resets_at": 4102444800}}
        row = self.row({"authMethod": "claude.ai", "subscriptionType": "pro"}, rate_limits=week, cost={"total_cost_usd": 3})
        self.assertIn("81%", row)
        self.assertNotIn("$", row)

    def test_api_key_shows_cost(self):
        self.assertIn("api $0.42", self.row({"authMethod": "api_key"}, cost={"total_cost_usd": 0.42}))


class Pulse(unittest.TestCase):
    def test_streak_roadmap_and_key(self):
        with tempfile.TemporaryDirectory() as folder:
            def git(*args, days=0):
                when = (datetime.datetime.now() - datetime.timedelta(days=days)).isoformat()
                env = {**os.environ, "GIT_AUTHOR_DATE": when, "GIT_COMMITTER_DATE": when, "GIT_CONFIG_GLOBAL": "/dev/null"}
                subprocess.run(["git", "-C", folder, *args], check=True, capture_output=True, env=env)

            def pulse(*more):
                return json.loads(subprocess.run([sys.executable, "-I", REPO / "mods/project-look/hooks/pulse.py", folder, *more],
                                                 capture_output=True, text=True).stdout)
            git("init")
            git("config", "user.email", "a@example.com")
            git("config", "user.name", "a")
            for days in (5, 2, 1):
                git("commit", "--allow-empty", "-m", "x", days=days)
            Path(folder, "ROADMAP.md").write_text("| A | ✅ | |\n| B | 🚧 | |\n| C | 🔲 | |\n")
            now = pulse()
            self.assertEqual((now["streak"], now["commits"], now["done"], now["open"]), ({"days": 2, "isToday": False}, 3, 1, 2))
            self.assertNotIn("streak", pulse(now["key"]))
            git("commit", "--allow-empty", "-m", "x")
            self.assertEqual(pulse(now["key"])["streak"], {"days": 3, "isToday": True})


class Pictures(unittest.TestCase):
    def test_each_terminal_gets_what_it_can_show(self):
        spec = importlib.util.spec_from_file_location("nyan", REPO / "mods/project-look/hooks/nyan.py")
        nyan = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(nyan)
        for env, way in (({"TERM": "xterm-kitty"}, "kitty"), ({"KONSOLE_VERSION": "250800"}, "kitty"), ({"TERM_PROGRAM": "ghostty"}, "kitty"),
                         ({"TERM": "xterm-kitty", "TMUX": "x"}, "text"), ({"TERM": "alacritty", "KONSOLE_VERSION": "1"}, "text"), ({}, "text"),
                         ({"TERM": "xterm-kitty", "CLAUDE_GRAPHS": "text"}, "text")):
            self.assertEqual(nyan.way(env), way, env)


if __name__ == "__main__":
    unittest.main()
