"""Small sprites placed pixel by pixel. Each character is a palette colour from KEY."""
import numpy as np

import palette
from palette import rgb

KEY = {
    "k": ("danger", 0), "m": ("danger", 1), "p": ("danger", 2), "q": ("danger", 3), "W": ("danger", 4),
    "w": ("ivory", 5), "i": ("ivory", 4), "t": ("ivory", 3), "g": ("ivory", 2), "u": ("ivory", 1), "v": ("ivory", 0),
    "Y": ("amber", 4), "y": ("amber", 3), "o": ("amber", 2), "r": ("amber", 1), "d": ("amber", 0),
    "n": ("slate", 0), "N": ("slate", 1), "b": ("slate", 2), "B": ("slate", 3), "c": ("slate", 4),
    "1": ("fire", 1), "2": ("fire", 2), "3": ("fire", 3), "4": ("fire", 4), "5": ("fire", 5), "6": ("fire", 6),
}


def grid(text, size=None):
    rows = [r for r in text.strip("\n").splitlines()]
    w = max(map(len, rows))
    out = np.zeros((len(rows), w, 4), np.uint8)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in KEY:
                out[y, x] = (*rgb(*KEY[ch]), 255)
    return out


ROUND = ["""
...kkk...
.kkmmmkk.
.kmpppmk.
kmpqWqpmk
kmpWWWpmk
kmpqWqpmk
.kmpppmk.
.kkmmmkk.
...kkk...
""", """
...kkk...
.kkpppkk.
.kpqqqpk.
kpqWWWqpk
kpqWWWqpk
kpqWWWqpk
.kpqqqpk.
.kkpppkk.
...kkk...
"""]

SHOT = ["""
..w..
.wwi.
.wwi.
.wwY.
.iwY.
.iYy.
.YYy.
.Yy..
.yyo.
..y..
..o..
.....
..o..
""", """
..w..
.wwi.
.wwY.
.iwY.
.iwY.
.YYy.
.Yyy.
..yo.
..y..
..yo.
.....
..o..
.....
"""]

MUZZLE = ["""
....w....
....w....
.y..w..y.
..y.wY...
...www...
..iwwwY..
...iww...
.........
.........
""", """
.........
....Y....
....w....
.o..wi.o.
...iwY...
..yYwYo..
...oYo...
.........
.........
"""]

FLAME = ["""
.YwY.
Ywwwy
YwwwY
.wwY.
.YwY.
.YYy.
.yYy.
..Yo.
..yo.
..y..
..o..
.....
..r..
.....
""", """
.YwY.
Ywwwy
YwwwY
YwwwY
.wwY.
.YwY.
.YYy.
.yYo.
.yYo.
..yo.
..yo.
..o..
..o..
..r..
""", """
.YwY.
YwwwY
.wwY.
.wwY.
.YYy.
.YYo.
..yo.
..Yo.
..y..
..o..
.....
..o..
.....
.....
"""]

POWER = """
.....nnnnn.....
....nYyyyon....
...nNnnnnnNn...
..nyyyyyyyyon..
.nyyooooooordn.
nByoNNNNNNNordn
nByNwwwwwNNNdNn
nByNwwwwwwNNdNn
nByNwwNNwwNNdNn
nByNwwwwwwNNdNn
nByNwwwwwNNNdNn
nByNwwNNNNNNdNn
nbyowwNNNNNordn
.nyooNNNNNordn.
..nroooooordn..
...nNnnnnnNn...
....nroordn....
.....nnnnn.....
"""


def power_frames(count=8):
    """A light band sweeps the brass rim and letter from upper left to lower right."""
    base = grid(POWER)
    h, w = base.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    frames = []
    for k in range(count):
        out = base.copy()
        band = np.abs((x + y) - (k * 7 - 6)) < 2.5
        for yy, xx in zip(*np.nonzero(band & (base[..., 3] > 0))):
            ramp, step = palette.LOOKUP[tuple(int(v) for v in base[yy, xx, :3])]
            if ramp == "amber":
                out[yy, xx, :3] = rgb(ramp, step + 2)
        frames.append(out)
    return frames


def needle_frames(size=17, length=11.5, scale=8):
    """Sixteen headings of a barbed dart, voted onto the grid; nose leads, tail thins."""
    frames = []
    yy, xx = (np.mgrid[0:size * scale, 0:size * scale] + .5) / scale - size / 2
    for k in range(16):
        a = k * np.pi / 8
        along, across = xx * np.sin(a) - yy * np.cos(a), np.abs(xx * np.cos(a) + yy * np.sin(a))
        t = (along + length / 2) / length
        width = np.where(t > .72, (1 - t) / .28 * 2.0, .55 + 1.45 * np.clip(t, 0, 1) / .72)
        body = (t > 0) & (t < 1)
        value = np.full(xx.shape, -1)
        halo = (along > -length / 2 - .9) & (along < length / 2 + .9) & (across < np.clip(width, .3, 9) + 1.0)
        value[halo] = 0
        value[body & (across < width)] = 2
        value[body & (across < width) & (t < .3)] = 1
        value[body & (across < width - .95) & (t > .34)] = 4
        blocks = value.reshape(size, scale, size, scale).transpose(0, 2, 1, 3).reshape(size, size, -1)
        kinds = np.array([-1, 0, 1, 2, 4])
        votes = np.stack([(blocks == v).sum(-1) * b for v, b in zip(kinds, (1, 1, 1.1, 1.15, 1.5))], -1)
        won = kinds[votes.argmax(-1)]
        out = np.zeros((size, size, 4), np.uint8)
        for v in (0, 1, 2, 4):
            out[won == v] = (*rgb("danger", v), 255)
        frames.append(out)
    return frames
