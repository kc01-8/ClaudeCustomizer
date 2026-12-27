"""Flies Nyan Cat over the terminal Claude Code runs in as real pictures, for terminals with kitty's picture protocol.

nyan.py which: prints kitty, or text where the scene has to be drawn with characters.
nyan.py fly: stdin's first line is JSON {cat, star}, each {frames, colors, trail} as in nyan.ts. Then a line each time the
cat should fly in `front` of everything (over the graphs page) or at the `back` (under the text). Ends, and takes its
pictures away, when stdin does."""
import base64
import fcntl
import glob
import json
import os
import random
import re
import select
import signal
import struct
import subprocess
import sys
import termios
import zlib

CAT, STAR = 7311, 7331  # Picture numbers, one for each frame from there on.
TICK = 0.1
# Under the text, and under the cells that have a background of their own, such as framed messages.
BACK, FRONT = -1073741825, 2
STARS = 12
# In the art's own pixels: how long the rainbow is, one wave of it, one band, and how far it reaches in under the tail.
TRAIL, WAVE, BAND, TUCK = 64, 8, 3, 8


def way(env):
    """As in project-panel's picture.py. Terminals started from one another inherit variables, so others are ruled out first."""
    told = env.get("CLAUDE_GRAPHS")
    if told:
        return "kitty" if told == "kitty" else "text"
    term, program = env.get("TERM", ""), env.get("TERM_PROGRAM", "")
    if env.get("TMUX") or env.get("STY") or term.startswith(("tmux", "screen")):
        return "text"
    if term in ("xterm-kitty", "xterm-ghostty") or program == "ghostty":
        return "kitty"
    if program or term.startswith(("alacritty", "foot", "mlterm", "contour")):
        return "text"
    if any(env.get(one) for one in ("ALACRITTY_WINDOW_ID", "VTE_VERSION", "XTERM_VERSION", "WT_SESSION")):
        return "text"
    return "kitty" if any(env.get(one) for one in ("KONSOLE_VERSION", "KONSOLE_DBUS_SESSION", "KITTY_WINDOW_ID")) else "text"


def is_motion_reduced(env):
    folder = env.get("CLAUDE_CONFIG_DIR") or os.path.expanduser("~/.claude")
    try:
        with open(os.path.join(folder, "settings.json")) as file:
            return json.load(file).get("prefersReducedMotion") is True
    except (OSError, ValueError, AttributeError):
        return False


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
    return struct.unpack("HHHH", fcntl.ioctl(tty, termios.TIOCGWINSZ, bytes(8)))


def cell_of(tty):
    """One character's size in pixels; a background session's terminal does not say, but the window that shows it does."""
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


def painted(art, at):
    """One frame as rows of RGBA pixels, with its rainbow."""
    colours = {key: bytes.fromhex(value[1:]) + b"\xff" for key, value in art["colors"].items()}
    trail = [bytes.fromhex(value[1:]) + b"\xff" for value in art.get("trail") or []]
    back = TRAIL - TUCK if trail else 0
    rows = []
    for y, line in enumerate(art["frames"][at]):
        row = []
        for x in range(-back, len(line)):
            pixel = colours.get(line[x]) if x >= 0 else None
            if pixel is None and trail and x < TUCK:
                # Every other stretch hangs a pixel lower, and they swap as it flies.
                is_low = (x + back) // WAVE % 2 != at // 3 % 2
                band = (y - is_low) // BAND
                pixel = trail[band] if 0 <= band < len(trail) else None
            row.append(pixel or bytes(4))
        rows.append(row)
    return rows


def png(rows, scale):
    lines = b"".join((b"\0" + b"".join(pixel * scale for pixel in row)) * scale for row in rows)

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    head = struct.pack(">IIBBBBB", len(rows[0]) * scale, len(rows) * scale, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", zlib.compress(lines)) + chunk(b"IEND", b"")


def told(keys, data=""):
    return f"\x1b_G{keys},q=2;{data}\x1b\\"


class Flight:
    def __init__(self, tty, scene):
        self.tty, self.scene = tty, scene
        self.is_front, self.tick, self.shown, self.window = False, 0, [], None
        self.stars = [(random.random(), (at + random.random()) / STARS, at) for at in range(STARS)]
        self.measure()

    def write(self, text):
        data = text.encode()
        while data:
            data = data[os.write(self.tty, data):]

    def measure(self):
        """Sends the pictures, at the size that goes with the window's characters: a pixel of the art is half of one wide."""
        window = size_of(self.tty)
        if window != self.window:
            self.window, self.cell = window, cell_of(self.tty)
        self.scale = max(2, self.cell[0] // 2)
        sent = self.gone()
        for first, art in ((CAT, self.scene["cat"]), (STAR, self.scene["star"])):
            for at in range(len(art["frames"])):
                rows = painted(art, at)
                sent += told(f"a=t,f=100,i={first + at}", base64.b64encode(png(rows, self.scale)).decode())
            if first == CAT:
                self.wide, self.tall = len(rows[0]) * self.scale, len(rows) * self.scale
        self.star = len(rows[0]) * self.scale
        self.write(sent)
        self.x = -self.wide
        across, down = self.room()
        self.y = max(0, int((down - self.tall) * random.uniform(0.25, 0.7)))

    def room(self):
        rows, columns, *_ = self.window
        return columns * self.cell[0], rows * self.cell[1]

    def gone(self):
        self.shown = []
        return "".join(told(f"a=d,d=I,i={first + at}") for first, art in ((CAT, self.scene["cat"]), (STAR, self.scene["star"]))
                       for at in range(len(art["frames"])))

    def put(self, picture, place, x, y, wide, tall, z):
        """Places a picture, or the part of it that is inside the window, to the pixel."""
        across, down = self.room()
        cut = max(0, -x)
        left, seen = x + cut, min(wide - cut, across - x - cut)
        if seen <= 0 or y < 0 or y + tall > down:
            return ""
        (column, inside), (row, below) = divmod(left, self.cell[0]), divmod(y, self.cell[1])
        self.shown.append((picture, place))
        return (f"\x1b[{row + 1};{column + 1}H"
                + told(f"a=p,i={picture},p={place},C=1,z={z},X={inside},Y={below},x={cut},y=0,w={seen},h={tall}"))

    def step(self):
        if self.x > self.room()[0] or size_of(self.tty) != self.window:
            self.measure()
        self.tick += 1
        self.x += self.scale * 2
        before, self.shown = self.shown, []
        across, down = self.room()
        drawn = ""
        for x, y, at in self.stars:
            frames = len(self.scene["star"]["frames"])
            here = int(x * across - self.tick * self.scale) % max(1, across - self.star)
            drawn += self.put(STAR + (self.tick // 2 + at) % frames, at + 1, here, int(y * (down - self.star * 2)), self.star, self.star, BACK)
        z = FRONT if self.is_front else BACK
        drawn += self.put(CAT + self.tick % len(self.scene["cat"]["frames"]), 1, self.x, self.y, self.wide, self.tall, z)
        # The new ones first, so that nothing blinks; one write, so that Claude Code's own cannot come between.
        old = "".join(told(f"a=d,d=i,i={picture},p={place}") for picture, place in before if (picture, place) not in self.shown)
        self.write("\x1b7" + drawn + old + "\x1b8")


def fly():
    def leave(*_):
        raise SystemExit
    for one in (signal.SIGTERM, signal.SIGINT, signal.SIGHUP):
        signal.signal(one, leave)
    flight = Flight(terminal(), json.loads(sys.stdin.buffer.raw.readline()))
    try:
        while True:
            if select.select([0], [], [], TICK)[0]:
                said = os.read(0, 4096)
                if not said:
                    return
                flight.is_front = said.decode().split()[-1:] == ["front"]
            flight.step()
    finally:
        flight.write(flight.gone())


if __name__ == "__main__":
    if sys.argv[1:] == ["which"]:
        print("text" if is_motion_reduced(os.environ) else way(os.environ))
    else:
        fly()
