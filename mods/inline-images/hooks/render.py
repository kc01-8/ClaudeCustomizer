"""stdin: a base64 image. argv[1]: folder for the full-size copy.
stdout: JSON {columns, rows, cells, path, width, height}, cells in Raster's format.

Each cell is a quadrant block, so it shows 2x2 pixels in two colours."""
import base64, hashlib, io, json, os, struct, sys, time
from PIL import Image, ImageOps

MAX_COLUMNS, MAX_ROWS, MAX_PAIRS = 72, 24, 1000
KEEP_DAYS = 14
# Index bits: 1 top left, 2 top right, 4 bottom left, 8 bottom right.
GLYPHS = " ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█"


def mean(px):
    return tuple(sum(p[i] for p in px) // len(px) for i in range(3))


def dist(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b))


def cell(px):
    """Best two-colour split of four pixels: (mask, foreground, background)."""
    best = None
    for mask in range(8):  # the other eight are these, inverted
        on = [p for i, p in enumerate(px) if mask >> i & 1]
        off = [p for i, p in enumerate(px) if not mask >> i & 1]
        bg = mean(off)
        fg = mean(on) if on else bg
        err = sum(dist(p, fg) for p in on) + sum(dist(p, bg) for p in off)
        if best is None or err < best[0]:
            best = (err, mask, fg, bg)
    return best[1:]


def draw(img, columns, rows):
    small = img.resize((columns * 2, rows * 2), Image.Resampling.LANCZOS)
    for colours in (256, 128, 64, 32):
        px = small.quantize(colours, dither=Image.Dither.NONE).convert("RGB").load()
        cells, pairs = [], set()
        for y in range(0, rows * 2, 2):
            for x in range(0, columns * 2, 2):
                mask, fg, bg = cell([px[x, y], px[x + 1, y], px[x, y + 1], px[x + 1, y + 1]])
                fg, bg = (r << 16 | g << 8 | b for r, g, b in (fg, bg))
                cells.append((ord(GLYPHS[mask]), fg, bg))
                pairs.add((fg, bg))
        if len(pairs) <= MAX_PAIRS:
            break
    return b"".join(struct.pack("<3I", *c) for c in cells)


def save(raw, ext, folder):
    os.makedirs(folder, mode=0o700, exist_ok=True)
    cutoff = time.time() - KEEP_DAYS * 86400
    for entry in os.scandir(folder):
        if entry.name.startswith("img-") and entry.is_file(follow_symlinks=False) and entry.stat().st_mtime < cutoff:
            os.unlink(entry.path)
    path = os.path.join(folder, f"img-{hashlib.sha256(raw).hexdigest()[:16]}.{ext}")
    with open(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "wb") as f:
        f.write(raw)
    return path


def main():
    raw = base64.b64decode(sys.stdin.read())
    source = Image.open(io.BytesIO(raw))
    ext = (source.format or "png").lower()
    img = ImageOps.exif_transpose(source).convert("RGBA")
    flat = Image.new("RGBA", img.size, (30, 30, 30, 255))
    flat.alpha_composite(img)
    w, h = img.size
    # A cell is about twice as tall as wide; small pictures are not blown up.
    columns = min(MAX_COLUMNS, max(8, w // 8), MAX_ROWS * 2 * w / h)
    rows = min(MAX_ROWS, max(1, round(columns * h / w / 2)))
    columns = max(1, round(columns))
    cells = draw(flat.convert("RGB"), columns, rows)
    json.dump({"columns": columns, "rows": rows, "cells": base64.b64encode(cells).decode(),
               "path": save(raw, ext, sys.argv[1]), "width": w, "height": h}, sys.stdout)


main()
