"""TERRAPIN gunboat, bow down the screen: ram bow, tumblehome sides, turret ring forward, torpedo tubes aft."""
import numpy as np

import forge
from forge import Model, SPINE, ngon, rect

SIZE = (37, 77)
MOUNT = (0, -13.5)
HULL = [(0, -31.5), (3.8, -25), (7.4, -17), (10.2, -8), (11.8, 2), (12.2, 12), (11.2, 22), (8.6, 29.5)]


def ring(scale_x=1.0, bow=0.0, stern=0.0):
    side = [(x * scale_x, y) for x, y in HULL]
    side[0] = (0, HULL[0][1] + bow)
    side[-1] = (side[-1][0], HULL[-1][1] - stern)
    return np.array(side + [(-x, y) for x, y in side[:0:-1]])


def model():
    m = Model()
    low, mid, deck = ring(), ring(.97, .8, .5), ring(.8, 4.2, 1.6)
    n = len(low)
    sheer = lambda p: 4.4 + max(0, -p[1] - 8) * .09
    for i in range(n):
        j = (i + 1) % n
        m.face([(*low[i], -2.5), (*low[j], -2.5), (*mid[j], .7), (*mid[i], .7)], "oxblood", "keel", base=1.6, gain=2, layer="hull")
        m.face([(*mid[i], .7), (*mid[j], .7), (*deck[j], sheer(deck[j])), (*deck[i], sheer(deck[i]))], "steel", "side", base=3.3, gain=2.9)
    deck[:1]
    for i in range(1, n // 2 + 1):
        a, b = deck[i - 1], deck[i]
        m.face([(a[0], a[1], sheer(a)), (b[0], b[1], sheer(b)), (-b[0], b[1], sheer(b)), (-a[0], a[1], sheer(a))],
               "oxblood", "deck", base=2.1, gain=2.4, layer="deck")
    m.slab(ngon(*MOUNT, 5.6, 8, turn=22.5), 5, 6.4, "steel", "barbette", base=2.3, gain=4, layer="deck", inset=.08)
    m.paint(ngon(*MOUNT, 4.2, 8, turn=22.5), "steel", "barbette", level=1, layer="deck")
    m.paint(ngon(*MOUNT, 2.4, 8, turn=22.5), "steel", "barbette", level=0, layer="deck")

    m.slab([(-5, -5), (5, -5), (7, -1), (7, 13), (-7, 13), (-7, -1)], 4.4, 9, "steel", "house", inset=.07, base=3.3, gain=3.8, layer="super")
    m.slab([(-4, -4.6), (4, -4.6), (5.6, -1.4), (5.6, 4), (-5.6, 4), (-5.6, -1.4)], 9, 17, "steel", "bridge", inset=.04, base=4.1, gain=3.8, layer="super")
    m.slab(rect(-3.4, -2, 3.4, 3), 17, 18, "oxblood", "roof", inset=.05, base=3, gain=3, layer="super")
    for s in (1, -1):
        m.slab(rect(*sorted((3.6 * s, 8 * s))[:1], -1.2, *sorted((3.6 * s, 8 * s))[1:], 1.2), 13, 14.4, "steel", "wing", base=3.6, gain=3, layer="super")
        m.loft([(6.4, 3.3 * s, 9, 1.7, 3), (11.6, 3.3 * s, 9, 1.8, 4)], "steel", "stack", profile=SPINE, base=3.6, gain=3.6, layer="super")
        m.paint(rect(*sorted((2.2 * s, 4.4 * s))[:1], 9.6, *sorted((2.2 * s, 4.4 * s))[1:], 11.6), "steel", "stack", level=0, layer="super")
    for x0, x1 in ((-3.8, -1.5), (-1, 1), (1.5, 3.8)):
        m.face([(x0, -4.9, 12.4), (x1, -4.9, 12.4), (x1, -4.9, 16), (x0, -4.9, 16)], "amber", "windows", base=3, gain=0, layer="glow", weight=1.5)
    m.slab(rect(-.7, 9, .7, 10.4), 9, 24, "steel", "mast", base=3, gain=3, layer="super", weight=1.6)
    m.slab([(-5, 8), (5, 8), (3.4, 10.4), (-3.4, 10.4)], 24, 26.6, "ivory", "radar", side_ramp="steel", base=3.6, gain=3, layer="super", weight=1.2)

    tubes = Model()
    tubes.slab(ngon(0, 0, 3, 8), 4.4, 6, "steel", "tubes", base=2.6, gain=3, layer="deck")
    for x in (-1.7, 1.7):
        tubes.loft([(-6, x, 6, 1.3, 1.8), (5.4, x, 6, 1.3, 1.8)], "steel", "tubes", profile=SPINE, base=3.6, gain=3.8, layer="deck")
    a = np.radians(24)
    spin = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
    for f in tubes.faces:
        f.points = f.points @ spin.T
    m.faces += tubes.moved(0, 20.4).faces
    m.slab(rect(-8.6, 14.6, -5.8, 19), 4.4, 6.4, "amber", "raft", inset=.2, base=2.3, gain=2.4, layer="deck")
    m.slab(rect(5.8, 24, 8.4, 27), 4.4, 7, "steel", "crate", inset=.1, base=3.6, gain=3, layer="deck")

    m.paint([(-12, -20.4), (12, -20.4), (12, -18.6), (-12, -18.6)], "steel", "deck", level=5, layer="deck")
    m.paint(rect(-.6, -28, .6, -21), "oxblood", "deck", shift=-1, layer="deck", weight=1.3)
    m.paint(rect(-12, 15.4, 12, 16.4), "oxblood", "deck", shift=-1, layer="deck")
    return m


def frames():
    return [forge.render(model(), SIZE, forge.spin(heading=180), centre=(18.5, 40))]
