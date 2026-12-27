"""Says in one line of JSON how a folder's git work stands: pulse.py <folder>. Prints nothing outside a repository."""
import json, os, re, subprocess, sys


def git(*args):
    try:
        ran = subprocess.run(['git', '--no-optional-locks', '-C', sys.argv[1], *args], capture_output=True, text=True, errors='replace', timeout=4)
    except (OSError, subprocess.TimeoutExpired):
        return ''
    return ran.stdout.strip() if ran.returncode == 0 else ''


def newest(ref):
    return git('log', '-g', '-1', '--format=%H%x09%gs', ref, '--')


top = git('rev-parse', '--show-toplevel')
if top:
    done = 0
    for name in ('DOCS/ROADMAP.md', 'ROADMAP.md'):
        try:
            with open(os.path.join(top, name), encoding='utf-8', errors='replace') as file:
                done = sum(1 for line in file if re.match(r'\s*(\|.*✅|[-*] \[[xX]\])', line))
            break
        except OSError:
            continue
    print(json.dumps({
        'commit': newest('HEAD'), 'push': newest('@{upstream}'), 'changed': git('diff', '--shortstat', 'HEAD'),
        'untracked': sum(1 for line in git('status', '--porcelain').splitlines() if line.startswith('??')),
        'commits': int(git('rev-list', '--count', 'HEAD') or 0), 'done': done,
    }))
