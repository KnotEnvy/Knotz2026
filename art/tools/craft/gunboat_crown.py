"""BLACK GALLEY, the Crown turret boat: a narrow iron hull behind a forked ram of bone, rib spurs down both flanks, a gun ring forward
and a hexagonal reliquary tower aft under its violet lamp."""
import numpy as np

import forge
from forge import Model, ngon, rect

from craft import gunboat, navy, squadron as sq

SIZE = (47, 79)
MOUNT = (0, -13.5)
INK = sq.CROWN
HULL = [(0, -28.0), (5.2, -22.4), (9.4, -14.0), (10.6, -2), (10.4, 10), (9.0, 20), (5.6, 28.4)]
turns = gunboat.turns
WOUNDS = [(7.4, -4, 6), (-7.0, 12, 6), (3, 8, 10)]
WALK = {"walk_aft": (0, 27, 4.6), "walk_gun": (0, 6, 17)}
CENTRE = (23.5, 41)


def ring(scale=1.0, bow=0.0, stern=0.0):
    side = [(x * scale, y) for x, y in HULL]
    side[0] = (0, HULL[0][1] + bow)
    side[-1] = (side[-1][0], HULL[-1][1] - stern)
    return np.array(side + [(-x, y) for x, y in side[:0:-1]])


def model(state="whole"):
    m = Model()
    standing = state != "wreck"
    low, mid, deck = ring(.86, 1.4, .8), ring(1.0), ring(.8, 3.6, 1.6)
    n = len(low)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*low[i], -2.5), (*low[j], -2.5), (*mid[j], .9), (*mid[i], .9)], "iron", "keel", base=.8, gain=2, layer="hull")
        m.face([(*mid[i], .9), (*mid[j], .9), (*deck[j], 4.6), (*deck[i], 4.6)], "iron", "side", base=3.0, gain=3.6)
    for i in range(1, n // 2 + 1):
        a, b = deck[i - 1], deck[i]
        m.face([(a[0], a[1], 4.6), (b[0], b[1], 4.6), (-b[0], b[1], 4.6), (-a[0], a[1], 4.6)], "iron", "deck", base=1.9, gain=2.4, layer="deck")
    for s in (1, -1):
        m.slab([(3.0 * s, -24.4), (6.8 * s, -20.4), (6.8 * s, -28.0)], 1.0, 4.0, "ashlar", "barb", inset=.1, base=2.4, gain=3.4, layer="super")
        for y in (-6.0, 1.0, 8.0, 15.0, 22.0):
            m.slab([(9.0 * s, y - 2.0), (12.8 * s, y + 2.6), (9.0 * s, y + 1.8)], 1.6, 3.4, "ashlar", "spur", base=3.2, gain=3, layer="deck")
    m.slab([(-3.6, -23.6), (3.6, -23.6), (1.6, -30.0), (-1.6, -30.0)], 1.0, 5.6, "ashlar", "ram", inset=.14, base=3.6, gain=3.4, layer="super")
    m.slab([(-1.6, -30.0), (1.6, -30.0), (0, -33.0)], 1.0, 4.4, "ashlar", "beak", base=3.6, gain=3.4, layer="super")
    m.slab(ngon(*MOUNT, 7.8, 6), 4.6, 6.6, "iron", "barbette", inset=.08, base=2.2, gain=4, layer="deck")
    m.paint(ngon(*MOUNT, 6.0, 6), "iron", "barbette", level=1, layer="deck")
    m.paint(ngon(*MOUNT, 3.4, 6), "iron", "barbette", level=0, layer="deck")

    m.slab(ngon(0, 6.0, 7.4, 6, turn=90), 4.6, 11.4, "iron", "tower", inset=.16, base=2.4, gain=4.4, layer="super")
    if state == "whole":
        m.slab(ngon(0, 6.0, 4.8, 6, turn=90), 11.4, 17.0, "iron", "shrine", inset=.2, base=2.8, gain=4.4, layer="super")
        for x in (-6.4, 6.4):
            m.slab(ngon(x, 12.0, 1.7, 4, turn=45), 4.6, 14.0, "ashlar", "pinnacle", inset=.5, base=2.6, gain=3.4, layer="super")
    else:
        m.slab([(-2, 7.4), (3, 5.6), (12, 13.4), (8.4, 17)], 8.0, 11.0, "iron", "shrine", base=1.6, gain=3, layer="super", weight=1.4)
    for s in (1, -1):
        m.slab([(1.6 * s, 23.0), (5.2 * s, 24.0), (7.4 * s, 33.0)], 3.0, 6.0, "ashlar", "horn", base=2.4, gain=3.4, layer="super")

    for y in (-4.0, 16.0, 20.4):
        m.paint([(-9, y), (-1.4, y + 2.6), (-1.4, y + 4.0), (-9, y + 1.4)], "ashlar", "deck", shift=2.4, layer="deck")
        m.paint([(9, y), (1.4, y + 2.6), (1.4, y + 4.0), (9, y + 1.4)], "ashlar", "deck", shift=2.4, layer="deck")
    m.paint([(-.7, -24.6), (.7, -24.6), (.7, -21.0), (-.7, -21.0)], "ashlar", "deck", shift=2.4, layer="deck")
    if standing:
        m.paint(ngon(0, 6.0, 6.2, 6, turn=90), "ashlar", "tower", shift=1.0, layer="super")
        m.paint(ngon(0, 6.0, 5.2, 6, turn=90), "iron", "tower", level=1, layer="super")
    m.paint(rect(-15, -30, 15, 30), "ashlar", "deck", shift=1.4, layer="deck")
    m.paint(rect(-15, -30, -2.0, 30), "ashlar", "deck", shift=-1, layer="deck")
    for y in (-4.0, 16.0, 20.4):
        for s in (1, -1):
            m.paint([(9 * s, y), (1.4 * s, y + 2.6), (1.4 * s, y + 4.0), (9 * s, y + 1.4)], "iron", "deck", level=2, layer="deck")
    return m


def scar(m, points, *parts, depth=0):
    p = np.array(points, float)
    centre = p.mean(0)
    m.paint(p, "iron", *parts, level=2 - depth, layer="damage")
    m.paint(centre + (p - centre) * .58, "iron", *parts, level=0, layer="damage")


def damaged():
    m = model("damaged")
    scar(m, [(3, -9), (5.4, -10.4), (8, -8.2), (11, -6), (11, -1), (7.4, -.4), (7.8, -3), (5, -4)], "deck", "side", "spur")
    scar(m, [(-11, 7.4), (-6.4, 8.4), (-6.8, 11), (-4.2, 13.4), (-6, 17), (-9, 15.6), (-11, 17)], "deck", "side", "spur")
    scar(m, [(1, 3), (3.8, 1.6), (6, 3.4), (7.4, 6), (4.4, 9.6), (2.2, 7.4)], "tower", "shrine")
    scar(m, [(-3.4, 20), (0, 21.4), (3, 20), (4.2, 23), (1, 25), (-2.6, 24)], "deck", depth=1)
    return m


def wreck():
    """Back broken forward of the tower: the halves point their own ways, the lamp is out and the tower lies over."""
    m = model("wreck")
    scar(m, [(-11.4, -9), (-6, -7.4), (-3, -9.4), (0, -6.6), (3, -8.6), (7, -6), (11.4, -8), (11.4, -2.4), (6, -3.4), (2, -4.8), (-2, -3.6), (-6, -4.6), (-11.4, -3)],
         "deck", "side", "barbette", "tower", "spur", depth=1)
    scar(m, [(-6, 2), (-2, 3.4), (2, 2), (6, 5), (5, 9.6), (0, 8), (-5, 10)], "tower", "shrine")
    scar(m, [(-8, 17), (-3, 15.6), (2, 18), (7.6, 16.6), (8, 21), (3, 23.4), (-4, 22), (-7.6, 23)], "deck", depth=1)
    fold = lambda p, turn, pitch, slip: (np.array(p) - [0, -5, 0]) @ forge.spin(heading=turn, pitch=pitch).T + [slip, -5 + slip * .9, 0]
    for f in m.faces:
        f.points = np.array([fold(p, -17, -8, -2.2) if p[1] < -5 else fold(p, 7, 5, 1.2) for p in f.points])
        f.base -= .5
    m.cut([(-16, -9), (-9, -8.6), (-5, -6.6), (-1, -7.4), (3, -5), (8, -5.6), (16, -3), (16, .8), (9, -1.8), (4, -1.4), (0, -3.8), (-5, -3), (-9, -5), (-16, -5.6)],
          "deck", "side", "keel", "barbette", "spur")
    return m


LAMP = [".00.",
        "0YX0",
        "0XW0",
        ".00."]


def frames(heading=180):
    makes = [model] * 6 + [damaged] * 3 + [wreck]
    out = []
    for k, (make, turn) in enumerate(zip(makes, turns(heading))):
        r = forge.render(make(), SIZE, turn, centre=CENTRE)
        INK.edge(r)
        if make is not wreck:
            x, y = navy.project((0, 6.0, 17.0), heading, CENTRE)
            INK.stamp(r, (x - 2, y - 2), LAMP, layer="glow", only="solid")
            for at in ((-9.6, -8, 4.6), (9.6, -8, 4.6), (-8.4, 19, 4.6), (8.4, 19, 4.6)):
                x, y = navy.project(at, heading, CENTRE)
                INK.paint(r, x, y, "X" if k % 6 < 3 else "W", "glow")
        out.append(r)
    return out
