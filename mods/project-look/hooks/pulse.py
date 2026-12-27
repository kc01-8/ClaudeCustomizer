"""Says in one line of JSON how a folder's git work stands: pulse.py <folder> [key]. Prints nothing outside a repository.
The history is counted only when `key`, from an earlier answer, no longer fits: there may be a lot of it."""
import datetime, json, os, re, subprocess, sys


def git(*args):
    try:
        ran = subprocess.run(['git', '--no-optional-locks', '-C', sys.argv[1], *args], capture_output=True, text=True, errors='replace', timeout=4)
    except (OSError, subprocess.TimeoutExpired):
        return ''
    return ran.stdout.strip() if ran.returncode == 0 else ''


def newest(ref):
    return git('log', '-g', '-1', '--format=%H%x09%gs', ref, '--')


def streak():
    """Days in a row, up to today or yesterday, on which this person made a commit."""
    who = git('config', 'user.email')
    days = set(git('log', '--since=400 days ago', '--date=format-local:%Y-%m-%d', '--format=%ad',
                   *(['--fixed-strings', f'--author={who}'] if who else [])).split())
    day = datetime.date.today()
    today = day.isoformat() in days
    if not today:
        day -= datetime.timedelta(1)
    count = 0
    while day.isoformat() in days:
        count += 1
        day -= datetime.timedelta(1)
    return {'days': count, 'isToday': today}


top = git('rev-parse', '--show-toplevel')
if top:
    done = left = 0
    for name in ('DOCS/ROADMAP.md', 'ROADMAP.md'):
        try:
            with open(os.path.join(top, name), encoding='utf-8', errors='replace') as file:
                for line in file:
                    # A row's second cell is its status.
                    row = re.match(r'\s*\|[^|]*\|\s*(✅|🔲|🚧|🟡)', line)
                    box = re.match(r'\s*[-*] \[([ xX])\]', line)
                    if row and row[1] == '✅' or box and box[1] != ' ':
                        done += 1
                    elif row or box:
                        left += 1
            break
        except OSError:
            continue
    commit = newest('HEAD')
    key = f'{commit[:64]} {datetime.date.today()}'
    print(json.dumps({
        'commit': commit, 'push': newest('@{upstream}'), 'changed': git('diff', '--shortstat', 'HEAD'),
        'untracked': sum(1 for line in git('status', '--porcelain').splitlines() if line.startswith('??')),
        'done': done, 'open': left, 'key': key,
        **({} if sys.argv[2:] == [key] else {'commits': int(git('rev-list', '--count', 'HEAD') or 0), 'streak': streak()}),
    }))
