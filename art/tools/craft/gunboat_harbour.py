"""BULLDOG armoured tug, the STORM WALL turret boat: a blunt rounded bow, black fenders down both sides, a tall lit wheelhouse and one fat
funnel behind the gun ring, a towing winch on the stern."""
import numpy as np

import forge
from forge import Model, ngon, rect

from craft import gunboat, squadron as sq

SIZE = (47, 77)
MOUNT = (0, -13.5)
INK = sq.HARBOUR
HULL = [(0, -29.5), (5.8, -27.8), (9.6, -22.4), (11.8, -12), (12.3, 4), (11.8, 18), (9.6, 29.4)]
turns = gunboat.turns
WOUNDS = [(8.4, -4, 6), (-7.8, 12, 6), (3, 9, 10)]
WALK = {"walk_aft": (0, 27, 4.8), "walk_gun": (0, 1, 18)}


def ring(scale=1.0, bow=0.0, stern=0.0):
    side = [(x * scale, y) for x, y in HULL]
    side[0] = (0, HULL[0][1] + bow)
    side[-1] = (side[-1][0], HULL[-1][1] - stern)
    return np.array(side + [(-x, y) for x, y in side[:0:-1]])


def model(state="whole"):
    m = Model()
    standing = state != "wreck"
    low, mid, deck = ring(.9, 1.0, .6), ring(1.0), ring(.82, 3.2, 1.8)
    n = len(low)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*low[i], -2.5), (*low[j], -2.5), (*mid[j], 1.0), (*mid[i], 1.0)], "oxblood", "keel", base=1.4, gain=2, layer="hull")
        m.face([(*mid[i], 1.0), (*mid[j], 1.0), (*deck[j], 4.8), (*deck[i], 4.8)], "gunmetal", "side", base=4.4, gain=3.2)
    for i in range(1, n // 2 + 1):
        a, b = deck[i - 1], deck[i]
        m.face([(a[0], a[1], 4.8), (b[0], b[1], 4.8), (-b[0], b[1], 4.8), (-a[0], a[1], 4.8)], "gunmetal", "deck", base=3.3, gain=2.4, layer="deck")
    for y in (-13, -2.5, 8, 18.5):
        for s in (1, -1):
            m.slab(ngon(11.8 * s, y, 1.8, 8, ry=3.2), .6, 3.4, "gunmetal", "fender", inset=.3, base=.6, gain=2.4, layer="deck")
    m.slab(ngon(*MOUNT, 7.6, 8, turn=22.5), 5, 6.6, "steel", "barbette", base=1.6, gain=3, layer="deck", inset=.06)
    m.paint(ngon(*MOUNT, 6.0, 8, turn=22.5), "steel", "barbette", level=1, layer="deck")
    m.paint(ngon(*MOUNT, 3.4, 8, turn=22.5), "steel", "barbette", level=0, layer="deck")

    m.slab([(-6.8, -4), (6.8, -4), (8.2, 0), (8.2, 13), (-8.2, 13), (-8.2, 0)], 4.8, 9.4, "gunmetal", "house", inset=.08, base=4.2, gain=4, layer="super")
    m.slab([(-5.6, -4), (5.6, -4), (7, -1), (7, 4.6), (-7, 4.6), (-7, -1)], 9.4, 16.4, "gunmetal", "bridge", inset=.04, base=4.8, gain=4, layer="super")
    m.slab([(-6.4, -5), (6.4, -5), (7.8, -1), (7.8, 5.4), (-7.8, 5.4), (-7.8, -1)], 16.4, 18.0, "oxblood", "roof", inset=.06, base=2.5, gain=3.4, layer="super")
    for y, x0 in [(y, x0) for y in (-4.4, 5.3) for x0 in (-5.2, -1.2, 2.8)] if standing else ():
        m.face([(x0, y, 11.4), (x0 + 2.4, y, 11.4), (x0 + 2.4, y, 15.2), (x0, y, 15.2)], "sodium", "windows", base=2, gain=0,
               layer="glow", weight=1.8)
    if state == "whole":
        m.slab(ngon(0, 11.0, 4.6, 10, turn=18), 9.4, 17.6, "gunmetal", "funnel", inset=.04, base=4.4, gain=4, layer="super", weight=1.3)
        m.paint(ngon(0, 11.0, 3.6, 10, turn=18), "ochre", "funnel", shift=-.1, layer="super", weight=1.3)
        m.paint(ngon(0, 11.0, 2.3, 10, turn=18), "gunmetal", "funnel", level=0, layer="super", weight=1.5)
    else:
        m.slab([(-2, 7.4), (4, 6.6), (13, 13.4), (8.4, 17)], 8.4, 12.4, "gunmetal", "funnel", base=2.4, gain=3, layer="super", weight=1.4)
        m.paint(rect(3, 9, 7, 14), "ochre", "funnel", shift=-1.2, layer="super")
    m.loft([(20.4, -4.4, 6.4, 1.8, 2.2), (20.4, 4.4, 6.4, 1.8, 2.2)], "steel", "winch", base=3.0, gain=3, layer="deck")
    m.slab(rect(-4.6, 19.0, 4.6, 24.6), 4.8, 6.6, "steel", "winchbed", inset=.14, base=2.4, gain=3, layer="deck")
    for x in (-6.4, 6.4):
        m.slab(ngon(x, 24.8, 1.6, 6), 4.8, 7.6, "steel", "bollard", base=3.4, gain=3, layer="deck")

    m.paint([(-9, -18.6), (0, -25), (9, -18.6), (9, -16.6), (0, -23), (-9, -16.6)], "ochre", "deck", shift=-.4, layer="deck")
    m.paint([(-12, -4), (-8.4, -4), (-8.4, 14), (-12, 14)], "oxblood", "deck", shift=.6, layer="deck")
    m.paint([(12, -4), (8.4, -4), (8.4, 14), (12, 14)], "oxblood", "deck", shift=.6, layer="deck")
    m.paint(rect(-12, 16.0, 12, 17.0), "steel", "deck", level=3, layer="deck")
    m.paint(rect(-15, -30, 15, 30), "gunmetal", "deck", shift=2, layer="deck")
    m.paint(rect(-15, -30, -2.0, 30), "gunmetal", "deck", shift=-1, layer="deck")
    m.paint([(-9, -18.6), (0, -25), (9, -18.6), (9, -16.6), (0, -23), (-9, -16.6)], "ochre", "deck", shift=-1, layer="deck")
    return m


def scar(m, points, *parts, depth=0):
    p = np.array(points, float)
    centre = p.mean(0)
    m.paint(p, "steel", *parts, level=1 - depth, layer="damage")
    m.paint(centre + (p - centre) * .58, "gunmetal", *parts, level=0, layer="damage")


def damaged():
    m = model("damaged")
    scar(m, [(4, -9), (6.4, -10.4), (9, -8.2), (13, -6), (13, -1), (8.4, -.4), (8.8, -3), (6, -4)], "deck", "side", "fender")
    scar(m, [(-13, 7.4), (-7.4, 8.4), (-7.8, 11), (-5.2, 13.4), (-7, 17), (-10, 15.6), (-13, 17)], "deck", "side", "fender")
    scar(m, [(1, 6), (3.8, 4.6), (6, 6.4), (7.4, 9), (4.4, 12.6), (2.2, 10.4)], "house", "funnel")
    scar(m, [(-6.8, -3), (-3, -2.4), (-2.6, .6), (-4.2, 2.6), (-7, 1.4)], "bridge", "roof")
    scar(m, [(-3.4, 24), (0, 25.4), (3, 24), (4.2, 27), (1, 29), (-2.6, 28)], "deck", depth=1)
    return m


def wreck():
    """Back broken forward of the wheelhouse: the halves point their own ways and everything is burnt."""
    m = model("wreck")
    scar(m, [(-13.4, -9), (-7, -7.4), (-4, -9.4), (0, -6.6), (4, -8.6), (8, -6), (13.4, -8), (13.4, -2.4), (7, -3.4), (3, -4.8), (-2, -3.6), (-7, -4.6), (-13.4, -3)],
         "deck", "side", "barbette", "house", "fender", depth=1)
    scar(m, [(-6, -4), (0, -5), (6, -3), (6.6, 1), (2, 3.4), (-3, 2.6), (-6.6, 0)], "bridge", "roof")
    scar(m, [(-7, 5), (-2, 6.4), (2, 5), (7, 8), (6, 12.6), (0, 11), (-6, 13)], "house", "funnel")
    scar(m, [(-9, 17), (-3, 15.6), (2, 18), (8.6, 16.6), (9, 21), (3, 23.4), (-4, 22), (-8.6, 23)], "deck", "winch", "winchbed", depth=1)
    fold = lambda p, turn, pitch, slip: (np.array(p) - [0, -5, 0]) @ forge.spin(heading=turn, pitch=pitch).T + [slip, -5 + slip * .9, 0]
    for f in m.faces:
        f.points = np.array([fold(p, -17, -8, -2.2) if p[1] < -5 else fold(p, 7, 5, 1.2) for p in f.points])
        f.base -= .5
        if f.part in ("bridge", "roof"):
            f.points[:, 2] = np.minimum(f.points[:, 2], 12.6)
    m.cut([(-16, -9), (-9, -8.6), (-5, -6.6), (-1, -7.4), (3, -5), (8, -5.6), (16, -3), (16, .8), (9, -1.8), (4, -1.4), (0, -3.8), (-5, -3), (-9, -5), (-16, -5.6)],
          "deck", "side", "keel", "barbette", "fender")
    return m


def frames(heading=180):
    makes = [model] * 6 + [damaged] * 3 + [wreck]
    out = [forge.render(make(), SIZE, turn, centre=(23.5, 40)) for make, turn in zip(makes, turns(heading))]
    for r in out:
        INK.edge(r)
    return out
