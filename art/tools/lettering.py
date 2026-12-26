"""Stencil Atlas: the game's playfield lettering. Left stems are two pixels, everything else one; digits have a tall cut."""
import numpy as np

from palette import rgb

SMALL = """
A .XXX.|XX..X|XX..X|XXXXX|XX..X|XX..X
B XXXX.|XX..X|XXXX.|XX..X|XX..X|XXXX.
C .XXXX|XX...|XX...|XX...|XX...|.XXXX
D XXXX.|XX..X|XX..X|XX..X|XX..X|XXXX.
E XXXXX|XX...|XXXX.|XX...|XX...|XXXXX
F XXXXX|XX...|XXXX.|XX...|XX...|XX...
G .XXXX|XX...|XX...|XX.XX|XX..X|.XXXX
H XX..X|XX..X|XXXXX|XX..X|XX..X|XX..X
I XX|XX|XX|XX|XX|XX
J ...XX|...XX|...XX|...XX|X..XX|.XXX.
K XX..X|XX.X.|XXX..|XX.X.|XX..X|XX..X
L XX...|XX...|XX...|XX...|XX...|XXXXX
M XX...X|XXX.XX|XX.X.X|XX...X|XX...X|XX...X
N XX..X|XXX.X|XX.XX|XX..X|XX..X|XX..X
O .XXX.|XX..X|XX..X|XX..X|XX..X|.XXX.
P XXXX.|XX..X|XX..X|XXXX.|XX...|XX...
Q .XXX.|XX..X|XX..X|XX..X|XX.X.|.XX.X
R XXXX.|XX..X|XX..X|XXXX.|XX.X.|XX..X
S .XXXX|XX...|.XXX.|...XX|...XX|XXXX.
T XXXXXX|..XX..|..XX..|..XX..|..XX..|..XX..
U XX..X|XX..X|XX..X|XX..X|XX..X|.XXX.
V XX..X|XX..X|XX..X|XX..X|.XXX.|..X..
W XX...X|XX...X|XX...X|XX.X.X|XXX.XX|XX...X
X XX..X|XX..X|.XXX.|.XXX.|XX..X|XX..X
Y XX..X|XX..X|.XXX.|..XX.|..XX.|..XX.
Z XXXXX|...XX|..XX.|.XX..|XX...|XXXXX
0 .XXX.|XX..X|XX..X|XX..X|XX..X|.XXX.
1 .XX|XXX|.XX|.XX|.XX|.XX
2 XXXX.|...XX|..XX.|.XX..|XX...|XXXXX
3 XXXX.|...XX|.XXX.|...XX|...XX|XXXX.
4 XX.X.|XX.X.|XX.X.|XXXXX|...X.|...X.
5 XXXXX|XX...|XXXX.|...XX|...XX|XXXX.
6 .XXX.|XX...|XXXX.|XX..X|XX..X|.XXX.
7 XXXXX|...XX|...X.|..XX.|..XX.|..XX.
8 .XXX.|XX..X|.XXX.|XX..X|XX..X|.XXX.
9 .XXX.|XX..X|XX..X|.XXXX|...XX|.XXX.
. ..|..|..|..|XX|XX
, ..|..|..|XX|XX|.X
! XX|XX|XX|XX|..|XX
- ....|....|XXXX|....|....|....
/ ...X|...X|..X.|.X..|X...|X...
+ .....|..X..|.XXX.|..X..|.....|.....
: ..|XX|..|..|XX|..
* .....|X...X|.X.X.|..X..|.X.X.|X...X
"""

LARGE = """
0 .XXXXX.|XXX..XX|XXX..XX|XXX..XX|XXX..XX|XXX..XX|XXX..XX|XXX..XX|.XXXXX.
1 .XXX|XXXX|.XXX|.XXX|.XXX|.XXX|.XXX|.XXX|.XXX
2 .XXXXX.|XX..XXX|....XXX|....XXX|...XXX.|..XXX..|.XXX...|XXX....|XXXXXXX
3 XXXXXX.|....XXX|....XXX|..XXXX.|....XXX|....XXX|....XXX|XX..XXX|.XXXXX.
4 XXX.XX.|XXX.XX.|XXX.XX.|XXX.XX.|XXX.XX.|XXXXXXX|....XX.|....XX.|....XX.
5 XXXXXXX|XXX....|XXX....|XXXXXX.|....XXX|....XXX|....XXX|XX..XXX|.XXXXX.
6 .XXXXX.|XXX..XX|XXX....|XXXXXX.|XXX..XX|XXX..XX|XXX..XX|XXX..XX|.XXXXX.
7 XXXXXXX|....XXX|....XXX|...XXX.|...XXX.|..XXX..|..XXX..|..XXX..|..XXX..
8 .XXXXX.|XXX..XX|XXX..XX|.XXXXX.|XXX..XX|XXX..XX|XXX..XX|XXX..XX|.XXXXX.
9 .XXXXX.|XXX..XX|XXX..XX|XXX..XX|XXX..XX|.XXXXXX|....XXX|XX..XXX|.XXXXX.
"""


def _load(text):
    return {line[0]: np.array([[c == "X" for c in row] for row in line[2:].split("|")]) for line in text.strip().splitlines()}


FONTS = dict(small=_load(SMALL), large=_load(LARGE))


def mask(text, font="small", gap=1):
    glyphs = FONTS[font]
    height = next(iter(glyphs.values())).shape[0]
    parts = []
    for ch in text:
        parts += [np.zeros((height, 3), bool) if ch == " " else glyphs[ch], np.zeros((height, gap), bool)]
    return np.hstack(parts[:-1])


def write(text, font="small", ink=("ivory", 5), foot=None, drop=("slate", 0)):
    """Lettering with a hard drop to the lower right; foot recolours the bottom third so large digits have weight."""
    m = mask(text, font)
    h, w = m.shape
    out = np.zeros((h + 2, w + 2, 4), np.uint8)
    pad = np.pad(m, ((1, 1), (1, 1)))
    for dy, dx in ((1, 1), (1, 0), (0, 1)):
        out[np.roll(pad, (dy, dx), (0, 1))] = (*rgb(*drop), 255)
    colour = np.zeros((h, w, 4), np.uint8)
    colour[m] = (*rgb(*ink), 255)
    if foot:
        low = m.copy()
        low[:h * 2 // 3] = False
        colour[low] = (*rgb(*foot), 255)
    out[1:-1, 1:-1][m] = colour[m]
    return out


def sheet(font):
    """One frame per glyph on a shared cell, plus the order string."""
    glyphs = FONTS[font]
    w = max(g.shape[1] for g in glyphs.values())
    h = next(iter(glyphs.values())).shape[0]
    frames = []
    for g in glyphs.values():
        out = np.zeros((h, w, 4), np.uint8)
        out[:, :g.shape[1]][g] = (*rgb("ivory", 5), 255)
        frames.append(out)
    return "".join(glyphs), frames
