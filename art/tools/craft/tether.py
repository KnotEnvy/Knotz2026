"""Two small hand-placed pieces: the claw that hauls your salvage back to THE SOVEREIGN, with the links of its chain,
and the WRAITH's own orbital pods."""
import numpy as np

import palette
from palette import rgb

KEYS = {
    "k": ("chrome", 0), "1": ("chrome", 1), "2": ("chrome", 2), "3": ("chrome", 3), "4": ("chrome", 4), "5": ("chrome", 5),
    "m": ("nebula", 1), "v": ("nebula", 2), "V": ("nebula", 3),
    "d": ("danger", 1), "D": ("danger", 2), "P": ("danger", 3), "W": ("ivory", 5),
    "o": ("steel", 0), "a": ("azure", 1), "A": ("azure", 3), "j": ("jade", 2), "J": ("jade", 4), "i": ("ivory", 3), "I": ("ivory", 4),
}
SIZE = (27, 27)
# one jaw, mirrored: shoulder, elbow, wrist, hooked tip; thick at the shoulder, a point at the end
JAW = [((10, 3), (5, 5), 3), ((5, 5), (2, 10), 3), ((2, 10), (3, 18), 2), ((3, 18), (7, 22), 2), ((7, 22), (10, 22), 1), ((10, 22), (10, 20), 1)]
SPIKES = [((2, 10), (0, 7)), ((3, 18), (1, 21))]
HUB = [
    "..kkkkkkkkk..",
    ".k455555443k.",
    "k43kdDWDdk32k",
    "k43kdDDDdk32k",
    ".kkk3ddd2kkk.",
    "....kkkkk....",
]
LINK = ["..kkk..", ".k454k.", "k4k.k3k", "k4k.k2k", "k3k.k2k", ".k322k.", "..kkk.."]


def grid(rows, size=SIZE, at=None, out=None):
    w, h = size
    out = np.zeros((h, w, 4), np.uint8) if out is None else out
    x0, y0 = at or ((w - len(rows[0])) // 2, (h - len(rows)) // 2)
    for y, row in enumerate(rows):
        assert len(row) == len(rows[0]), row
        for x, ch in enumerate(row):
            if ch != ".":
                out[y0 + y, x0 + x] = (*rgb(*KEYS[ch]), 255)
    return out


def dot(out, points, key):
    for x, y in points:
        out[y, x] = (*rgb(*KEYS[key]), 255)


def stroke(out, a, b, width, key):
    steps = max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1)
    for n in range(steps + 1):
        x, y = (int(round(a[i] + (b[i] - a[i]) * n / steps)) for i in (0, 1))
        for dx, dy in ((0, 0), (1, 0), (0, 1))[:width]:
            out[y + dy, x + dx] = (*rgb(*KEYS[key if (dx, dy) == (0, 0) else "3" if key == "5" else "2"]), 255)


def outline(out):
    solid = out[..., 3] > 0
    near = np.zeros_like(solid)
    near[1:] |= solid[:-1]
    near[:-1] |= solid[1:]
    near[:, 1:] |= solid[:, :-1]
    near[:, :-1] |= solid[:, 1:]
    out[near & ~solid] = (*rgb(*KEYS["k"]), 255)


def claw(k):
    out = np.zeros((SIZE[1], SIZE[0], 4), np.uint8)
    pinch = (0, 1, 0, 0)[k]
    mid = SIZE[0] - 1
    for side in (0, 1):
        def at(p):
            x = p[0] + (pinch if p[1] > 8 else 0)
            return (mid - x, p[1] + 1) if side else (x, p[1] + 1)
        for a, b, width in JAW:
            x, y = at(a), at(b)
            stroke(out, x, y, width if not side else min(width, 2), "4" if side else "5")
        for a, b in SPIKES:
            stroke(out, at(a), at(b), 1, "3" if side else "4")
    outline(out)
    rows = list(HUB)
    rows[2] = rows[2].replace("dDWDd", ["dDWDd", "DPWPD", "dDWDd", "mdDdm"][k])
    grid(rows, at=(7, 1), out=out)
    spark = [[(12, 23), (13, 22), (14, 24)], [(12, 22), (13, 24), (14, 23)], [(12, 24), (13, 23), (15, 22)], [(11, 23), (13, 22), (14, 23)]][k]
    dot(out, spark, "v")
    dot(out, spark[1:2], "V")
    dot(out, [(3 + pinch, 11), (mid - 3 - pinch, 11)], "D" if k % 2 else "d")
    return out


def link(k):
    out = grid(LINK)
    if k:
        dot(out, [(11, 12)], "V")
    return out


def tether(plain):
    plain("enemies/tether", [claw(k) for k in range(4)] + [link(0), link(1)], [70] * 4 + [90] * 2,
          [("head", 0, 3), ("link", 4, 5)])


POD = [
    "..ooo..",
    ".oiIio.",
    "oaiJiao",
    "oAJWJAo",
    "oaijiao",
    ".oaiao.",
    "..o.o..",
]


def orbital(plain):
    plain("aircraft/orbital", [grid(POD, (7, 7))], [100])


def jobs(plain):
    return {"tether": lambda: tether(plain), "orbital": lambda: orbital(plain)}
