"""Measures a folder for the graphs: python3 -I walk.py <folder> [seconds]. Reads names, sizes and times, never contents.

Links are not followed and other disks are not entered. Prints JSON; "isWhole" is false when the time ran out."""
import heapq
import json
import os
import sys
import time

root = sys.argv[1]
deadline = time.monotonic() + (float(sys.argv[2]) if len(sys.argv) > 2 else 20)
now = time.time()
AGES = [("Today", 1), ("This week", 7), ("This month", 30), ("This year", 365), ("Older", float("inf"))]
DAYS = 28

folders, types = {}, {}
ages = [[0, 0] for _ in AGES]
recent = [0] * DAYS
largest = []
is_whole = True


def add(table, key, size):
    entry = table.setdefault(key, [0, 0])
    entry[0] += size
    entry[1] += 1


def disks():
    try:
        with open("/proc/mounts") as mounts:
            found = [line.split()[:2] for line in mounts if line.startswith("/dev/")]
    except OSError:
        found = [["/", "/"]]
    seen, rows = set(), []
    for device, path in found:
        path = path.encode().decode("unicode_escape")
        if device in seen or device.startswith("/dev/loop") or path.startswith(("/boot", "/efi", "/snap")):
            continue
        seen.add(device)
        try:
            stat = os.statvfs(path)
        except OSError:
            continue
        used = (stat.f_blocks - stat.f_bfree) * stat.f_frsize
        total = used + stat.f_bavail * stat.f_frsize
        if total:
            rows.append([os.path.basename(path) or "/", used, total])
    return rows


home_disk = os.stat(root).st_dev
waiting = [(root, None)]
while waiting:
    if time.monotonic() > deadline:
        is_whole = False
        break
    folder, top = waiting.pop()
    try:
        entries = list(os.scandir(folder))
    except OSError:
        continue
    for entry in entries:
        try:
            stat = entry.stat(follow_symlinks=False)
            if entry.is_dir(follow_symlinks=False):
                if stat.st_dev == home_disk:
                    waiting.append((entry.path, top or entry.name))
                continue
            if not entry.is_file(follow_symlinks=False):
                continue
        except OSError:
            continue
        # The room it takes on the disk, which is less than its length for a sparse file.
        size = stat.st_blocks * 512
        add(folders, top or "files here", size)
        ending = os.path.splitext(entry.name)[1].lower()
        add(types, ending if 1 < len(ending) <= 9 else "no ending", size)
        days = max(0, (now - stat.st_mtime) / 86400)
        age = next(at for at, (_, most) in enumerate(AGES) if days < most)
        ages[age][0] += size
        ages[age][1] += 1
        if days < DAYS:
            recent[DAYS - 1 - int(days)] += 1
        item = (size, os.path.relpath(entry.path, root))
        if len(largest) < 7:
            heapq.heappush(largest, item)
        elif item > largest[0]:
            heapq.heapreplace(largest, item)


def rows(table):
    # The most by size and the most by count, so that either order is right at the top; the rest is one sum.
    ranked = sorted(table.items(), key=lambda one: -one[1][0])
    keep = {name for name, _ in ranked[:12]} | {name for name, _ in sorted(table.items(), key=lambda one: -one[1][1])[:12]}
    rest = [value for name, value in ranked if name not in keep]
    return {
        "top": [[name, *value] for name, value in ranked if name in keep],
        "rest": [sum(value[0] for value in rest), sum(value[1] for value in rest)],
    }


# A name that is not valid text would break the JSON.
clean = lambda text: text.encode("utf-8", "replace").decode()
print(json.dumps({
    "isWhole": is_whole,
    "disks": disks(),
    "folders": rows({clean(name): value for name, value in folders.items()}),
    "types": rows({clean(name): value for name, value in types.items()}),
    "ages": [[name, *value] for (name, _), value in zip(AGES, ages)],
    "recent": recent,
    "largest": [[clean(path), size] for size, path in sorted(largest, reverse=True)],
}))
