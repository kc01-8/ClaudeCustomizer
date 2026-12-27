"""stdin: text to print. Writes it, in one write, to the terminal Claude Code runs in."""
import os, sys

pid = os.getppid()
while pid > 1:
    try:
        out = os.readlink(f"/proc/{pid}/fd/1")
        if out.startswith("/dev/pts/"):
            fd = os.open(out, os.O_WRONLY | os.O_NOCTTY)
            os.write(fd, sys.stdin.buffer.read())
            sys.exit(0)
        with open(f"/proc/{pid}/stat") as f:
            pid = int(f.read().rsplit(")", 1)[1].split()[1])
    except OSError:
        break
sys.exit("no terminal found")
