"""Draws the graphs page as a picture over the terminal Claude Code runs in, for terminals that show pictures.

picture.py which: prints how this terminal takes a picture: kitty, iterm, sixel or text (not at all).
picture.py draw <file.png> <way>: stdin is JSON {columns, rows, name, hint, colours, style, cards}. Covers the window's first rows.
picture.py clear: takes a kitty picture away; the others go as their cells are written over."""
import base64
import glob
import json
import math
import os
import re
import struct
import subprocess
import sys

ID = 7301
CLEAR = f"\x1b_Ga=d,d=I,i={ID},q=2\x1b\\"
FINE = 3  # Shapes are drawn this many times larger, then scaled down, so that their edges are smooth.


def way(env):
    """Terminals started from one another inherit variables, so those that show no pictures are ruled out first."""
    told = env.get("CLAUDE_GRAPHS")
    if told in ("kitty", "iterm", "sixel", "text"):
        return told
    term, program = env.get("TERM", ""), env.get("TERM_PROGRAM", "")
    if env.get("TMUX") or env.get("STY") or term.startswith(("tmux", "screen")):
        return "text"
    if term in ("xterm-kitty", "xterm-ghostty"):
        return "kitty"
    if term.startswith(("foot", "mlterm", "contour")):
        return "sixel"
    if program in ("iTerm.app", "WezTerm"):
        return "iterm"
    if program == "ghostty":
        return "kitty"
    if program or term.startswith("alacritty") or any(env.get(one) for one in ("ALACRITTY_WINDOW_ID", "VTE_VERSION", "XTERM_VERSION")):
        return "text"
    if env.get("WT_SESSION"):
        return "sixel"
    if any(env.get(one) for one in ("KONSOLE_VERSION", "KONSOLE_DBUS_SESSION", "KITTY_WINDOW_ID")):
        return "kitty"
    return "text"


def terminal():
    """The terminal of the nearest parent that has one. Linux says it in /proc; elsewhere ps does."""
    pid = os.getppid()
    while pid > 1:
        try:
            if os.path.isdir("/proc/self"):
                out = os.readlink(f"/proc/{pid}/fd/1")
                with open(f"/proc/{pid}/stat") as stat:
                    above = int(stat.read().rsplit(")", 1)[1].split()[1])
            else:
                said = subprocess.run(["ps", "-o", "ppid=,tty=", "-p", str(pid)], capture_output=True, text=True).stdout.split()
                above, out = int(said[0]), f"/dev/{said[1]}"
            if re.match(r"/dev/(pts/|tty)", out):
                return os.open(out, os.O_WRONLY | os.O_NOCTTY)
            pid = above
        except (OSError, IndexError, ValueError):
            break
    sys.exit("no terminal found")


def size_of(tty):
    import fcntl
    import termios
    return struct.unpack("HHHH", fcntl.ioctl(tty, termios.TIOCGWINSZ, bytes(8)))


def cell_of(tty):
    """One character's size in pixels. A background session's terminal does not say; the window it is shown in,
    another of this person's terminals with as many rows and columns, does."""
    rows, columns, *_ = size_of(tty)
    for path in [None, *glob.glob("/dev/pts/[0-9]*")]:
        try:
            one = tty if path is None else os.open(path, os.O_RDONLY | os.O_NOCTTY | os.O_NONBLOCK)
            size = size_of(one)
            if path is not None:
                os.close(one)
        except OSError:
            continue
        if size[:2] == (rows, columns) and rows and columns and size[2] >= columns * 4 and size[3] >= rows * 6:
            return size[2] // columns, size[3] // rows
    return 10, 20


def write(tty, data):
    while data:
        data = data[os.write(tty, data):]


def palette_of(colours):
    """Every colour of the page lies between the ground and one of the look's, so steps between them leave no bands."""
    ground, ink = rgb(colours["background"]), rgb(colours["text"])
    panel = mix(ground, ink, 0.045)
    steps = [ground] + [mix(panel, ink, at / 38) for at in range(39)]
    for name in ("red", "green", "yellow", "blue", "magenta", "cyan"):
        steps += [mix(panel, rgb(colours[name]), at / 36) for at in range(1, 37)]
    return steps


def sixel(image, colours, fill="shaded"):
    """Six rows at a time, one pass per colour; a colour's rows are joined as whole numbers, which is quick."""
    from PIL import Image
    steps = palette_of(colours)
    palette = [part for step in steps + [steps[0]] * (256 - len(steps)) for part in step]
    chart = Image.new("P", (1, 1))
    chart.putpalette(palette)
    # Colours that run into one another are not among the steps.
    is_mixed = fill in ("fade", "swirl", "mushrooms")
    small = image.quantize(256) if is_mixed else image.quantize(palette=chart, dither=0)
    palette = (small.getpalette() + [0] * 768)[:768]
    width, height = small.size
    pixels = small.tobytes()
    out = [f'\x1bP0;1;0q"1;1;{width};{height}'.encode()]
    out += [b"#%d;2;%d;%d;%d" % (at, *(round(part / 2.55) for part in palette[at * 3:at * 3 + 3])) for at in range(256)]
    tables = [[bytes(1 << bit if one == colour else 0 for one in range(256)) for bit in range(6)] for colour in range(256)]
    shift = bytes((one + 63) % 256 for one in range(256))
    for top in range(0, height, 6):
        rows = [pixels[at * width:(at + 1) * width] for at in range(top, min(top + 6, height))]
        for colour in sorted(set().union(*rows)):
            joined = 0
            for bit, row in enumerate(rows):
                joined |= int.from_bytes(row.translate(tables[colour][bit]), "big")
            line = joined.to_bytes(width, "big").translate(shift).rstrip(b"?")
            line = re.sub(rb"(.)\1{3,}", lambda run: b"!%d%c" % (len(run[0]), run[0][0]), line, flags=re.S)
            out.append(b"#%d%s$" % (colour, line))
        out.append(b"-")
    return b"".join(out) + b"\x1b\\"


def rgb(colour):
    return tuple(int(colour[at:at + 2], 16) for at in (1, 3, 5))


def mix(a, b, share):
    return tuple(round(x + (y - x) * share) for x, y in zip(a, b))


def say(value, unit):
    if unit == "percent":
        return f"{value:.0f}%"
    if unit == "bytes":
        at = 0
        while value >= 1000 and at < 4:
            value, at = value / 1024, at + 1
        return f"{value:.1f}{'BKMGT'[at]}" if 0 < value < 9.95 and at else f"{value:.0f}{'BKMGT'[at]}"
    for size, letter in ((1e6, "M"), (1e4, "k")):
        if value >= size:
            return f"{value / (1e6 if letter == 'M' else 1e3):.1f}".removesuffix(".0") + letter
    return f"{value:,.0f}"


def scale(most, parts, unit="count"):
    """Round numbers from 0 to at least the largest value, in equal steps."""
    power = 1024 ** max(0, math.floor(math.log(max(1, most), 1024))) if unit == "bytes" else 1
    raw = most / power / parts
    ten = 10 ** math.floor(math.log10(raw if raw > 0 else 1))
    step = next((one * ten for one in (1, 2, 2.5, 5, 10) if one * ten >= raw * 0.999999), 10 * ten)
    if unit != "bytes":
        step = max(1, math.ceil(step))
    return [at * step * power for at in range(parts + 1)]


def folded(items, most, is_ranking=False):
    if len(items) <= most or is_ranking:
        return items[:most]
    kept = [item for item in items if item["label"] != "Other"][:most - 1]
    rest = sum(item["value"] for item in items) - sum(item["value"] for item in kept)
    return kept + [{"label": "Other", "value": rest}]


def draw(page, cell):
    from PIL import Image, ImageChops, ImageDraw, ImageFont

    wide, high = cell
    width, height = page["columns"] * wide, page["rows"] * high
    colours = {name: rgb(value) for name, value in page["colours"].items()}
    ground, ink = colours["background"], colours["text"]
    style = {"ground": "raised", "fill": "shaded", "outlines": True, "isThrough": False, **page.get("style", {})}
    fill, outlines = style["fill"], style["outlines"]
    panel, edge = mix(ground, ink, 0.045) if style["ground"] == "raised" else ground, mix(ground, ink, 0.15)
    faint, grid = mix(ground, ink, 0.62), mix(ground, ink, 0.13)
    slices = [colours[name] for name in ("red", "blue", "green", "magenta", "yellow", "cyan")]
    rainbow = [colours[name] for name in ("red", "yellow", "green", "cyan", "blue", "magenta")]
    partner = {colours[one]: colours[other] for one, other in (
        ("green", "cyan"), ("blue", "magenta"), ("cyan", "blue"), ("magenta", "cyan"), ("yellow", "red"), ("red", "yellow"))}

    def face(style, size):
        try:
            path = subprocess.run(["fc-match", "-f", "%{file}", f"sans:{style}"], capture_output=True, text=True, timeout=5).stdout
            return ImageFont.truetype(path, size)
        except (OSError, subprocess.SubprocessError):
            return ImageFont.load_default(size)

    size = max(9, round(high * 0.68))
    small, normal, bold = face("regular", max(8, size - 1)), face("medium", size), face("bold", size)
    big = face("bold", size + 2)
    image = Image.new("RGB", (width, height), ground)
    pen = ImageDraw.Draw(image)

    def length(text, font):
        return pen.textlength(text, font=font)

    def write_at(x, y, text, font, colour, anchor="lm"):
        pen.text((x, y), text, font=font, fill=colour, anchor=anchor)

    def fitted(text, room, font):
        if length(text, font) <= room:
            return text
        from_end = "/" in text
        while text and length(text + "…", font) > room:
            text = text[1:] if from_end else text[:-1]
        return "…" + text if from_end else text.rstrip() + "…"

    def shape(box, paint):
        """Paints on a large copy of part of the page, then puts it back at its own size."""
        x0, y0, x1, y1 = (round(value) for value in box)
        if x1 <= x0 or y1 <= y0:
            return
        layer = image.crop((x0, y0, x1, y1)).resize(((x1 - x0) * FINE, (y1 - y0) * FINE), Image.Resampling.NEAREST)
        paint(layer, ImageDraw.Draw(layer), lambda x, y: ((x - x0) * FINE, (y - y0) * FINE))
        image.paste(layer.resize((x1 - x0, y1 - y0), Image.Resampling.BOX), (x0, y0))

    def shaded(size, top, foot, across=False):
        """A run of colour from one end to the other."""
        strip = Image.new("RGB", (256, 1) if across else (1, 256))
        strip.putdata([mix(top, foot, at / 255) for at in range(256)])
        return strip.resize(size, Image.Resampling.BILINEAR)

    waves = None

    def swirl(box, size):
        """A piece of one pattern of flowing colours that covers the whole page."""
        nonlocal waves
        if waves is None:
            wide_by, high_by = width // 7 + 1, height // 7 + 1
            points = []
            for y in range(high_by):
                for x in range(wide_by):
                    bend = math.sin(x / 9 + 2 * math.sin(y / 11)) + math.sin(y / 7 + 2 * math.sin(x / 13)) + math.sin(math.hypot(x - wide_by / 2, y - high_by / 2) / 6)
                    at = (bend + 3) * 2.2
                    points.append(mix(rainbow[int(at) % 6], rainbow[(int(at) + 1) % 6], at % 1))
            waves = Image.new("RGB", (wide_by, high_by))
            waves.putdata(points)
        x0, y0, x1, y1 = (value / 7 for value in box)
        return waves.resize(size, Image.Resampling.BICUBIC, (x0, y0, min(waves.width, x1), min(waves.height, y1)))

    def dots(layer, spacing):
        """The white spots of a toadstool, in rows that alternate."""
        brush, step = ImageDraw.Draw(layer), spacing * FINE
        for row in range(layer.height // step + 2):
            for column in range(layer.width // step + 2):
                x, y = (column + row % 2 / 2) * step, (row + 0.5) * step
                reach = step * (0.26 if (row + column) % 3 else 0.17)
                brush.ellipse([x - reach, y - reach, x + reach, y + reach], fill=mix(ink, (255, 255, 255), 0.6))

    def corners(middle, reach, count, turn, inner=None):
        """A regular shape's corners, or a star's when it has an inner reach."""
        reaches = [reach] if inner is None else [reach, inner]
        count *= len(reaches)
        return [(middle[0] + reaches[at % len(reaches)] * math.cos(turn + at * 2 * math.pi / count),
                 middle[1] + reaches[at % len(reaches)] * math.sin(turn + at * 2 * math.pi / count)) for at in range(count)]

    def crossed(size, shapes):
        """Shapes laid over one another, light where an odd number of them meet."""
        whole = Image.new("1", size)
        for kind, where in shapes:
            # Only the part it covers is worked on: a page may have hundreds.
            across, down = (where[::2], where[1::2]) if kind == "ellipse" else zip(*where)
            box = (max(0, int(min(across))), max(0, int(min(down))), min(size[0], int(max(across)) + 2), min(size[1], int(max(down)) + 2))
            if box[0] >= box[2] or box[1] >= box[3]:
                continue
            one = Image.new("1", (box[2] - box[0], box[3] - box[1]))
            moved = [x - box[at % 2] for at, x in enumerate(where)] if kind == "ellipse" else [(x - box[0], y - box[1]) for x, y in where]
            getattr(ImageDraw.Draw(one), kind)(moved, fill=1)
            whole.paste(ImageChops.logical_xor(whole.crop(box), one), box[:2])
        return whole.convert("L")

    def kaleidoscope(size, middle, reach):
        """Two patterns of shards, the same in each twelfth of the circle: one for lighter ones, one for another colour."""
        twelfth = math.pi / 6
        light = [("polygon", corners(middle, reach * share, 3, twelfth * turn + shift)) for share, shift in ((1.25, 0), (0.8, twelfth / 2), (0.42, 0)) for turn in range(4)]
        dark = [("polygon", corners(middle, reach * share, 6, shift, reach * share * 0.45)) for share, shift in (
            (1.1, 0), (1.1, twelfth), (0.72, twelfth / 2), (0.72, twelfth * 1.5), (0.36, 0), (0.36, twelfth))]
        return crossed(size, light), crossed(size, dark)

    def flowers(size, middle, reach):
        """The flower of life: circles on a grid of triangles, each through the middles of its neighbours."""
        rows, columns = int(size[1] / reach / 0.866) + 3, int(size[0] / reach) + 3
        shapes = []
        for row in range(-rows, rows + 1):
            for column in range(-columns, columns + 1):
                x, y = middle[0] + (column + row % 2 / 2) * reach, middle[1] + row * reach * 0.866
                if -reach < x < size[0] + reach and -reach < y < size[1] + reach:
                    shapes.append(("ellipse", [x - reach, y - reach, x + reach, y + reach]))
        return crossed(size, shapes)

    def tinted(layer, colour, mask, strength, within):
        layer.paste(colour, (0, 0, *layer.size), ImageChops.multiply(mask.point(lambda value: round(value * strength)), within))

    def mushroom(size, hue, is_lying):
        """A toadstool as tall as its bar: the top of the cap is the value. Returns it with its outline as alpha."""
        wide, tall = size
        cap = min(tall, round(wide * (0.95 if is_lying else 0.68)))
        plant = Image.new("RGBA", size)
        brush = ImageDraw.Draw(plant)
        # A lying one is mostly stem, so that carries the colour.
        flesh = mix(mix(ink, (255, 240, 215), 0.7), hue, 0.62 if is_lying else 0.3)
        stem = wide * (0.25 if is_lying else 0.21)
        if tall > cap:
            brush.polygon([(wide / 2 - stem * 0.8, cap * 0.7), (wide / 2 + stem * 0.8, cap * 0.7), (wide / 2 + stem * 1.15, tall), (wide / 2 - stem * 1.15, tall)], fill=flesh)
            brush.polygon([(wide / 2 + stem * 0.25, cap * 0.7), (wide / 2 + stem * 0.8, cap * 0.7), (wide / 2 + stem * 1.15, tall), (wide / 2 + stem * 0.45, tall)], fill=mix(flesh, mix(hue, ground, 0.35), 0.6))
        lip = cap * 0.16
        dome = Image.new("L", size, 0)
        shaper = ImageDraw.Draw(dome)
        shaper.pieslice([0, 0, wide - 1, (cap - lip) * 2], 180, 360, fill=255)
        shaper.ellipse([0, cap - lip * 2, wide - 1, cap - 1], fill=255)
        skin = Image.new("RGBA", size, (*hue, 255))
        skin.paste(shaded(size, mix(hue, (255, 255, 255), 0.18), mix(hue, ground, 0.3)).crop((0, 0, wide, tall)) if tall <= cap * 1.2
                   else shaded((wide, cap), mix(hue, (255, 255, 255), 0.18), mix(hue, ground, 0.3)), (0, 0))
        painter = ImageDraw.Draw(skin)
        for x, y, reach in ((0.5, 0.3, 0.11), (0.24, 0.56, 0.085), (0.77, 0.58, 0.09), (0.5, 0.74, 0.06), (0.33, 0.24, 0.045), (0.69, 0.26, 0.05), (0.08, 0.8, 0.05), (0.93, 0.82, 0.045)):
            painter.ellipse([(x - reach) * wide, y * cap - reach * wide * 0.8, (x + reach) * wide, y * cap + reach * wide * 0.8], fill=(255, 250, 240, 255))
        plant.paste(skin, (0, 0), dome)
        return plant

    nearby = {colours[one]: colours[other] for one, other in (
        ("red", "yellow"), ("yellow", "red"), ("green", "yellow"), ("cyan", "green"), ("blue", "cyan"), ("magenta", "blue"))}

    def coat(box, size, hue, across):
        """What a bar is filled with, in the way of the look."""
        if fill == "swirl":
            return swirl(box, size)
        if fill == "fade":
            return shaded(size, partner.get(hue, hue) if across else hue, hue if across else partner.get(hue, hue), across)
        if fill == "shaded":
            deep = mix(hue, ground, 0.38)
            return shaded(size, deep if across else hue, hue if across else deep, across)
        layer = Image.new("RGB", size, hue)
        if fill == "rainbow":
            brush, long = ImageDraw.Draw(layer), size[1] if across else size[0]
            for at, colour in enumerate(rainbow):
                low, high = at * long // 6, (at + 1) * long // 6
                brush.rectangle([0, low, size[0], high] if across else [low, 0, high, size[1]], fill=colour)
        if fill == "spots":
            dots(layer, 13)
        return layer

    def bar(box, hue, across=False):
        x0, y0, x1, y1 = box
        if x1 - x0 < 1 or y1 - y0 < 1:
            return pen.rectangle([x0, y0, max(x0 + 1, x1 - 1), max(y0, y1 - 1)], fill=hue)

        def paint(layer, _, __):
            if fill == "mushrooms":
                plant = mushroom(layer.size[::-1] if across else layer.size, hue, across)
                plant = plant.transpose(Image.Transpose.ROTATE_270) if across else plant
                return layer.paste(plant, (0, 0), plant)
            mask = Image.new("L", layer.size, 0)
            round_by = max(0, min(5 * FINE, (min(layer.size) - 3) // 2))
            corners = (False, True, True, False) if across else (True, True, False, False)
            ImageDraw.Draw(mask).rounded_rectangle([0, 0, layer.width - 1, layer.height - 1], round_by, fill=255, corners=corners)
            layer.paste(coat(box, layer.size, hue, across), (0, 0), mask)

        shape(box, paint)

    def upright_axis(area, most, unit, labelled=False):
        x0, y0, x1, y1 = area
        foot = y1 - size * 1.7
        parts = 4 if foot - y0 > size * 9 else 2
        steps = scale(most, parts, unit)
        names = [say(value, unit) for value in steps]
        left = x0 + max(length(name, small) for name in names) + 8
        top = y0 + size * (1.4 if labelled else 0.6)
        for value, name in zip(steps, names):
            y = round(foot - value / steps[-1] * (foot - top))
            pen.line([left, y, x1, y], fill=grid if value else faint)
            write_at(left - 7, y, name, small, faint, "rm")
        pen.line([left, top, left, foot], fill=faint)
        return left, top, x1, round(foot), steps[-1]

    def under(left, right, foot, names):
        if sum(length(name, small) + 12 for name in names) > right - left:
            names = [names[0], names[-1]]
        for at, name in enumerate(names):
            x = left + at / max(1, len(names) - 1) * (right - left)
            pen.line([x, foot, x, foot + 4], fill=faint)
            half = length(name, small) / 2
            write_at(min(right - half, max(left + half, x)), foot + size, name, small, faint, "mm")

    def line(area, hue, graph):
        values = graph["values"]
        left, top, right, foot, most = upright_axis(area, max(values), "count")
        right -= 6
        points = [(left + at / (len(values) - 1) * (right - left), foot - value / most * (foot - top)) for at, value in enumerate(values)]

        def paint(layer, brush, to):
            spots = [to(x, y) for x, y in points]
            if fill == "rainbow":
                # Six bands fly under the line, as behind the cat.
                band = max(3 * FINE, layer.height / 22)
                for at, colour in enumerate(rainbow):
                    upper = [(x, min(layer.height, y + band * at)) for x, y in spots]
                    lower = [(x, min(layer.height, y + band * (at + 1))) for x, y in reversed(spots)]
                    brush.polygon([*upper, *lower], fill=colour)
                return
            mask = Image.new("L", layer.size, 0)
            ImageDraw.Draw(mask).polygon([(spots[0][0], layer.height), *spots, (spots[-1][0], layer.height)], fill=255)
            fade = Image.new("L", (1, 256))
            fade.putdata([round(130 * (1 - at / 255) ** 1.2 + 14) for at in range(256)])
            fade = fade.resize(layer.size, Image.Resampling.BILINEAR)
            if fill == "mushrooms":
                layer.paste(shaded(layer.size, hue, mix(hue, ground, 0.55)), (0, 0), mask)
                tinted(layer, (255, 250, 240), flowers(layer.size, (layer.width / 2, layer.height), 15 * FINE), 0.3, mask)
                return brush.line(spots, fill=mix(hue, (255, 255, 255), 0.35), width=round(2.4 * FINE), joint="curve")
            if fill in ("flat", "spots", "swirl", "fade"):
                box = (left + 1, top - 8, area[2] + 4, foot)
                layer.paste(coat(box, layer.size, hue, False), (0, 0), mask)
                if fill != "fade":
                    return
            else:
                layer.paste(hue, (0, 0, *layer.size), ImageChops.multiply(mask, fade))
            brush.line(spots, fill=hue, width=round(2.4 * FINE), joint="curve")
            for reach, colour in ((6, panel), (4, hue)):
                x, y = spots[-1]
                brush.ellipse([x - reach * FINE, y - reach * FINE, x + reach * FINE, y + reach * FINE], fill=colour)

        shape((left + 1, top - 8, area[2] + 4, foot), paint)
        under(left, right, foot, graph["ticks"])

    def upright(area, hue, values, names, ticks, unit):
        left, top, right, foot, most = upright_axis(area, max(values), unit, True)
        slot = (right - left) / len(values)
        thick = min(64, slot * 0.96) if fill == "mushrooms" else min(46, max(2, slot * (0.62 if names else 0.72)))
        peak = values.index(max(values))
        for at, value in enumerate(values):
            x = left + (at + 0.5) * slot
            y = foot - value / most * (foot - top)
            if value > 0:
                bar((round(x - thick / 2), min(foot - 2, round(y)), round(x + thick / 2), foot), hue)
            if value > 0 and (names or at == peak):
                write_at(x, y - size * 0.7, say(value, unit), small, ink, "mm")
            if names:
                write_at(x, foot + size, fitted(names[at], slot - 4, small), small, faint, "mm")
        if not names:
            under(left, right, foot, ticks)

    def lying(area, hue, graph):
        x0, y0, x1, y1 = area
        unit = graph["unit"]
        foot = round(y1 - size * 1.7)
        items = folded(graph["items"], max(2, int((foot - y0) / (size * 1.25))), graph["isRanking"])
        room = min((x1 - x0) * 0.42, max(length(item["label"], normal) for item in items))
        left = round(x0 + room + 9)
        right = x1 - max(length(say(item["value"], unit), normal) for item in items) - 8
        steps = scale(max(item["value"] for item in items), 2, unit)
        if graph.get("most"):
            steps = [0, graph["most"] / 2, graph["most"]]
        for value in steps[1:]:
            x = round(left + value / steps[-1] * (right - left))
            pen.line([x, y0, x, foot], fill=grid)
        slot = (foot - y0 - 3) / len(items)
        thick = min(30, slot * 0.96) if fill == "mushrooms" else min(24, slot * 0.66)
        for at, item in enumerate(items):
            y = y0 + (at + 0.5) * slot
            end = left + item["value"] / steps[-1] * (right - left)
            write_at(left - 8, y, fitted(item["label"], room, normal), normal, ink, "rm")
            if item["value"] > 0:
                bar((left, round(y - thick / 2), max(left + 2, round(end)), round(y + thick / 2)), hue, True)
            write_at(max(left + 2, end) + 7, y, say(item["value"], unit), normal, ink)
        pen.line([left, y0, left, foot], fill=faint)
        pen.line([left, foot, right, foot], fill=faint)
        under(left, right, foot, [say(value, unit) for value in steps])

    def pie(area, graph):
        x0, y0, x1, y1 = area
        items = folded([item for item in graph["items"] if item["value"] > 0], 6)
        total = sum(item["value"] for item in items)
        if not total:
            return write_at(x0, y0 + size, "Nothing to count yet.", normal, faint)
        inks = [faint if item["label"] == "Other" else slices[at] for at, item in enumerate(items)]
        across = min(y1 - y0 - 4, (x1 - x0) * 0.46)
        x, y = x0 + across / 2 + 2, (y0 + y1) / 2

        def paint(layer, brush, to):
            (left, top), (right, foot) = to(x - across / 2, y - across / 2), to(x + across / 2, y + across / 2)
            centre, start, ends = to(x, y), -90.0, []
            for item, colour in zip(items, inks):
                end = start + item["value"] / total * 360
                brush.pieslice([left, top, right, foot], start, end, fill=colour)
                ends.append(start)
                start = end
            if fill in ("spots", "swirl", "mushrooms"):
                disc = Image.new("L", layer.size, 0)
                ImageDraw.Draw(disc).ellipse([left, top, right, foot], fill=255)
                if fill == "spots":
                    spotted = layer.copy()
                    dots(spotted, max(14, round(across / 9)))
                    layer.paste(spotted, (0, 0), disc)
                elif fill == "swirl":
                    # Each slice is cut into shards of its own colour, a light one and the colour next to it.
                    light, other = kaleidoscope(layer.size, centre, across / 2 * FINE)
                    beside, start = layer.copy(), -90.0
                    turner = ImageDraw.Draw(beside)
                    for item, colour in zip(items, inks):
                        end = start + item["value"] / total * 360
                        turner.pieslice([left, top, right, foot], start, end, fill=mix(colour, nearby.get(colour, colour), 0.62))
                        start = end
                    layer.paste(beside, (0, 0), ImageChops.multiply(other, disc))
                    tinted(layer, (255, 255, 255), light, 0.38, disc)
                else:
                    tinted(layer, (255, 250, 240), flowers(layer.size, centre, across / 6 * FINE), 0.42, disc)
                    tinted(layer, ground, flowers(layer.size, centre, across / 2 * FINE), 0.3, disc)
            for turn in ends if len(items) > 1 and outlines else []:
                reach = across / 2 * FINE + FINE
                tip = (centre[0] + reach * math.cos(math.radians(turn)), centre[1] + reach * math.sin(math.radians(turn)))
                brush.line([centre, tip], fill=panel, width=2 * FINE)

        shape((x - across / 2 - 2, y - across / 2 - 2, x + across / 2 + 2, y + across / 2 + 2), paint)
        left = x + across / 2 + size * 1.4
        step = min(size * 1.9, (y1 - y0) / len(items))
        first = y - step * (len(items) - 1) / 2
        for at, (item, colour) in enumerate(zip(items, inks)):
            row, half = first + at * step, size * 0.36
            share = item["value"] / total * 100
            tip = "<1%" if share < 1 else f"{share:.0f}%"
            shape((left - 1, row - half - 1, left + half * 2 + 2, row + half + 2), lambda _, brush, to: brush.rounded_rectangle(
                [*to(left, row - half), *to(left + half * 2, row + half)], 2.5 * FINE, fill=colour))
            write_at(left + size * 1.15, row, fitted(item["label"], x1 - left - size * 1.7 - length(tip, bold), normal), normal, ink)
            write_at(x1, row, tip, bold, ink, "rm")

    write_at(wide * 1.5, high * 0.55, page["name"], big, ink)
    write_at(width - wide * 1.5, high * 0.55, page["hint"], small, faint, "rm")
    gap = 6
    top = high * 1.15
    card_width, card_height = (width - gap * 4) / 3, (height - top - gap * 3) / 3
    for at, card in enumerate(page["cards"]):
        x = gap + at % 3 * (card_width + gap)
        y = top + at // 3 * (card_height + gap)
        box = [x, y, x + card_width, y + card_height]
        shape(box, lambda _, brush, to: brush.rounded_rectangle(
            [*to(box[0], box[1]), (box[2] - box[0]) * FINE - FINE, (box[3] - box[1]) * FINE - FINE], 8 * FINE, fill=panel, outline=edge if outlines else panel, width=FINE))
        graph, hue = card["graph"], colours[card["hue"]]
        pad, head = size * 0.9, y + size * 1.15
        number = str(card["place"])
        write_at(x + pad, head, number, bold, hue)
        after = x + pad + length(number, bold) + size * 0.6
        note = graph["note"] if graph and graph["kind"] != "none" else ""
        room = box[2] - pad - after
        title = fitted(card["title"], room, bold)
        write_at(after, head, title, bold, ink)
        if note and length(title, bold) + length(note, small) + size <= room:
            write_at(box[2] - pad, head, note, small, faint, "rm")
        area = (x + pad, y + size * 2.4, box[2] - pad, box[3] - size * 0.6)
        if not graph or graph["kind"] == "none":
            write_at(area[0], area[1] + size, fitted(graph["note"] if graph else "Counting…", area[2] - area[0], normal), normal, faint)
        elif graph["kind"] == "columns":
            if card["form"] == "line":
                line(area, hue, graph)
            else:
                upright(area, hue, graph["values"], None, graph["ticks"], "count")
        elif card["form"] == "pie":
            pie(area, graph)
        elif card["form"] == "upright":
            items = graph["items"]
            upright(area, hue, [item["value"] for item in items], [item["label"] for item in items], [], graph["unit"])
        else:
            lying(area, hue, graph)
    if style["isThrough"]:
        # Whatever has just the ground's colour is left out, so that the terminal shows through.
        away = ImageChops.difference(image, Image.new("RGB", image.size, ground)).split()
        image.putalpha(ImageChops.lighter(ImageChops.lighter(away[0], away[1]), away[2]).point(lambda value: 255 if value else 0))
    return image


def main():
    if sys.argv[1] == "which":
        try:
            import PIL  # noqa: F401
        except ImportError:
            return print("text")
        return print(way(os.environ))
    tty = terminal()
    if sys.argv[1] == "clear":
        return write(tty, CLEAR.encode())
    page = json.load(sys.stdin)
    path, how = sys.argv[2:4]
    image = draw(page, cell_of(tty))
    if how == "sixel":
        data = sixel(image.convert("RGB"), page["colours"], page.get("style", {}).get("fill"))
    else:
        os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
        image.save(path, compress_level=6)
        with open(path, "rb") as file:
            png = base64.b64encode(file.read()).decode()
        if how == "iterm":
            data = (f"\x1b]1337;File=inline=1;size={os.path.getsize(path)};width={page['columns']};height={page['rows']};"
                    f"preserveAspectRatio=0;doNotMoveCursor=1:{png}\x07").encode()
        else:
            parts = [png[at:at + 4096] for at in range(0, len(png), 4096)]
            head = f"a=T,f=100,i={ID},q=2,C=1,z=1,c={page['columns']},r={page['rows']},"
            data = (CLEAR + "".join(f"\x1b_G{head if at == 0 else ''}m={int(at < len(parts) - 1)};{part}\x1b\\"
                                    for at, part in enumerate(parts))).encode()
    # The cursor is put back where Claude Code left it.
    write(tty, b"\x1b7\x1b[1;1H" + data + b"\x1b8")


if __name__ == "__main__":
    main()
