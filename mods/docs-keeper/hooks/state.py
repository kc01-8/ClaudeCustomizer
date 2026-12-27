"""argv: folder [base commit]. Prints JSON {head, code, docs}: the changed code files since the base commit and
every live doc, each with its size and time, so two runs show what changed between them. Reads only."""
import json, os, subprocess, sys

folder, base = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else ""


def git(*args):
    ran = subprocess.run(["git", "--no-optional-locks", "-C", folder, *args], capture_output=True, text=True, timeout=15)
    return ran.stdout if ran.returncode == 0 else ""


def stamp(path):
    try:
        info = os.stat(os.path.join(folder, path))
        return [info.st_size, info.st_mtime_ns]
    except OSError:
        return None


head = git("rev-parse", "HEAD").strip()
names = set(git("diff", "--name-only", "--relative", "-z", base or head).split("\0"))
names |= set(git("ls-files", "--others", "--exclude-standard", "-z").split("\0"))
code = {n: stamp(n) for n in names if n and not n.endswith(".md") and not n.startswith(("DOCS/", ".claude/", ".git"))}
docs = {}
for name in ("ARCHITECTURE", "MODULE_MAP", "CHANGELOG", "ROADMAP", "USER_MANUAL"):
    docs[name] = stamp(f"DOCS/{name}.md")
json.dump({"head": head, "code": code, "docs": docs}, sys.stdout)
