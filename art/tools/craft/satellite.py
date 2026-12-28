"""A dead orbiter gone hostile: an armoured drum with one violet eye under it, a torn dish, and two solar wings that
roll slowly about their boom so they flash edge-on once a turn."""
import numpy as np

import forge
import live
from forge import Model, ngon, rect

from craft import navy, zero

SIZE = (57, 41)
CENTRE = (28.5, 20.5)
MID = (28, 20)
PIECES = [[(0, 0), (21, 0), (24, 12), (19, 22), (23, 41), (0, 41)],
          [(21, 0), (36, 0), (33, 14), (38, 24), (34, 41), (23, 41), (19, 22), (24, 12)],
          [(36, 0), (57, 0), (57, 41), (34, 41), (38, 24), (33, 14)]]


def panel(side, roll, reach=24):
    """One wing, rolled about the x axis: dark cells on its face, bare ribbed plate on its back."""
    m = Model()
    x0, x1 = sorted((side * 9, side * reach))
    m.face([(x0, -7.5, .4), (x1, -7.5, .4), (x1, 7.5, .4), (x0, 7.5, .4)], "chrome", "cells", base=2.0, gain=2.4)
    m.face([(x0, -7.5, -.4), (x1, -7.5, -.4), (x1, 7.5, -.4), (x0, 7.5, -.4)], "chrome", "back", base=3.2, gain=2.6)
    for x in np.arange(x0 + 3.5, x1 - 1, 4):
        m.paint(rect(x - .55, -7.5, x + .55, 7.5), "chrome", "cells", level=3)
        m.paint(rect(x - .55, -7.5, x + .55, 7.5), "chrome", "back", level=1)
    m.paint(rect(x0, -.6, x1, .6), "chrome", "cells", level=3)
    for y0, y1 in ((-7.5, -6.3), (6.3, 7.5)):
        m.paint(rect(x0, y0, x1, y1), "chrome", "cells", level=4)
    a = np.radians(roll)
    turn = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    for f in m.faces:
        f.points = f.points @ turn.T + [0, 0, 2]
    return m


def model(k=0):
    m = Model()
    m.loft([(-1, -9, 1.6, .9, 1), (-1, 9, 1.6, .9, 1)], "chrome", "boom", base=2.6, gain=3)
    for x0, x1 in ((-10, -6), (6, 10)):
        m.slab(rect(x0, -1.4, x1, 1.4), 1, 3, "chrome", "boom", base=3.0, gain=3)
    m.slab(ngon(0, .5, 7.2, 8, ry=8.4, turn=22.5), 0, 4, "chrome", "drum", inset=.16, base=3.7, gain=3.6)
    m.slab(ngon(0, -1, 4.6, 8, turn=22.5), 4, 6.5, "chrome", "cap", inset=.2, base=4.2, gain=3.6)
    m.slab(rect(-3, 7.6, 3, 11), 0, 3, "chrome", "gunhouse", inset=.14, base=2.6, gain=3.4)
    # the dish, knocked off true, and a whip aerial
    m.slab(ngon(-2.6, -10.6, 4.4, 10, ry=3.2), 3, 4.2, "chrome", "dish", inset=.1, base=4.0, gain=3.6)
    m.paint(ngon(-2.2, -10.2, 2.8, 10, ry=2.0), "chrome", "dish", level=1)
    return m


def details(r, k, dead=False):
    x, y = MID
    zero.centred(r, (x, y - 1), ["55442", "43331", "42m31", "32221", "21111"], only="solid")
    zero.line(r, (x + 3, y - 9), (x + 8, y - 15), "4", only=None)
    zero.line(r, (x - 3, y - 7), (x - 3, y - 11), "2", only="solid")
    eye = [".00000.", "0000000", "000n000", "0000000", ".00000."] if dead else ["..000..", ".00000.", "0000000", "0000000", "0000000", ".00000.", "..000.."]
    zero.centred(r, (x, y + 9), eye)
    if not dead:
        zero.paint(r, x + 8, y - 15, "v" if k % 6 < 2 else "3", "glow")
        zero.paint(r, x - 5, y + 2, "g" if k % 4 < 2 else "a", "glow")


FOLDS = ((22, 42), (20, 52), (18, 60))


def frame(k, dead=False, fold=None):
    wobble = 9 * np.sin(k * np.pi / 6)
    m = model()
    for side, offset in ((-1, 0), (1, 1)):
        wing = panel(side, fold[1] + offset * 4, fold[0]) if fold else panel(side, k * 30 + offset * 12)
        m.faces += wing.faces
        m.decals += wing.decals
    r = forge.render(m, SIZE, forge.spin(heading=wobble * .7, pitch=wobble * .4), centre=CENTRE, clean=False)
    navy.tidy(r, 1)
    zero.reflect(r, k * 62 / 12, parts=("drum", "cap", "back"))
    zero.rim(r)
    details(r, k, dead)
    return r if dead else live.contour(r)


def frames():
    out = [frame(k) for k in range(12)]
    folding = [frame(1, dead=True, fold=fold) for fold in FOLDS]
    for n, at in enumerate(((19, 20), (30, 14), (38, 22))):
        for dying in folding[n:]:
            zero.arc(dying, at, 5 + n)
    return out + [zero.torn(folding[-1], p, 11 + n) for n, p in enumerate(PIECES)] + folding
