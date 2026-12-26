"""One canister, eight cargoes: shell colour and window symbol change, the shape never does."""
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

SHELL = """
.....nnnnn.....
....n4334on....
...nNnnnnnNn...
..n333333332n..
.n3322222221dn.
nB32NNNNNNN21dn
nB3NNNNNNNNN1Nn
nB3NNNNNNNNN1Nn
nB3NNNNNNNNN1Nn
nB3NNNNNNNNN1Nn
nB3NNNNNNNNN1Nn
nB3NNNNNNNNN1Nn
nb32NNNNNNN21dn
.n322NNNNN21dn.
..n12222221dn..
...nNnnnnnNn...
....n1221dn....
.....nnnnn.....
"""

CARGO = {
    "power": ("amber", 0, """
.........
.wwwwww..
.ww..www.
.ww...ww.
.ww..www.
.wwwwww..
.ww......
.ww......
"""),
    "escort": ("cobalt", 0, """
.........
..w......
..w...w..
.www..w..
wwwww.w..
..w..www.
.iwiwwwww
......w..
.....iwi.
"""),
    "sidewinder": ("fire", 1, """
....w....
...www...
...wiw...
...www...
...wiw...
..wwwww..
.wwwiwww.
.w.443.w.
...34....
"""),
    "signature": ("ivory", 1, """
....Y....
....w....
...YwY...
.wwwwwww.
..YwwwY..
...www...
..wwYww..
..wY.Yw..
"""),
    "shield": ("aqua", 0, """
.........
.wwwwwww.
.wwwwiii.
.wwwwiii.
.wwwwiii.
..wwwii..
..wwwii..
...wwi...
....w....
"""),
    "reflector": ("violet", 0, """
....wwww.
.g...www.
.gg..www.
..gg.w.w.
...gww...
....w....
.........
.wwwwwww.
.iiiiiii.
"""),
    "bomb": ("scarlet", 0, """
......Y..
.....w.Y.
....ww...
..wwwww..
.wwwwwww.
.wwwwwii.
.wwwwwii.
..wwwii..
...iii...
"""),
    "life": ("lime", 0, """
.........
.ww...ww.
wwww.wwww
wwwwwwwii
wwwwwwwii
.wwwwwii.
..wwwii..
...wii...
....i....
"""),
}


def capsule(kind):
    ramp, base, symbol = CARGO[kind]
    rows = SHELL.strip().splitlines()
    out = np.zeros((len(rows), 15, 4), np.uint8)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in "1234od":
                out[y, x] = (*rgb(ramp, base + {"o": 2, "d": 0}.get(ch, 0) if ch in "od" else base + int(ch)), 255)
            elif ch in KEY:
                out[y, x] = (*rgb(*KEY[ch]), 255)
    for y, row in enumerate(symbol.strip().splitlines()):
        for x, ch in enumerate(row):
            if ch in KEY:
                out[y + 5, x + 3] = (*rgb(*KEY[ch]), 255)
    return out, ramp


def frames(kind, count=8):
    """A light band sweeps the coloured shell from upper left to lower right; the symbol never flickers."""
    base, ramp = capsule(kind)
    symbol = np.zeros(base.shape[:2], bool)
    symbol[5:14, 3:12] = True
    y, x = np.mgrid[0:base.shape[0], 0:base.shape[1]]
    out = []
    for k in range(count):
        lit = base.copy()
        band = (np.abs(x + y - (k * 7 - 6)) < 2.5) & (base[..., 3] > 0)
        for yy, xx in zip(*np.nonzero(band)):
            name, step = palette.LOOKUP[tuple(int(v) for v in base[yy, xx, :3])]
            if name == ramp and not (symbol[yy, xx] and step > 3):
                lit[yy, xx, :3] = rgb(name, step + 2)
        out.append(lit)
    return out
