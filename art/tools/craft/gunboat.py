"""TERRAPIN gunboat, bow down the screen: ram bow, tumblehome sides, turret ring forward, torpedo tubes aft."""
import numpy as np

import forge
from forge import Model, SPINE, ngon, rect

SIZE = (47, 77)
MOUNT = (0, -13.5)
WALK = {"walk_aft": (-7.4, 20, 4.6), "walk_gun": (-7.4, -3.5, 4.6)}
HULL = [(0, -31.5), (3.8, -25), (7.4, -17), (10.2, -8), (11.8, 2), (12.2, 12), (11.2, 22), (8.6, 29.5)]


def ring(scale_x=1.0, bow=0.0, stern=0.0):
    side = [(x * scale_x, y) for x, y in HULL]
    side[0] = (0, HULL[0][1] + bow)
    side[-1] = (side[-1][0], HULL[-1][1] - stern)
    return np.array(side + [(-x, y) for x, y in side[:0:-1]])


def model(state="whole"):
    m = Model()
    standing = state != "wreck"
    low, mid, deck = ring(), ring(.97, .8, .5), ring(.8, 4.2, 1.6)
    n = len(low)
    sheer = lambda p: 4.4 + max(0, -p[1] - 8) * .09
    for i in range(n):
        j = (i + 1) % n
        m.face([(*low[i], -2.5), (*low[j], -2.5), (*mid[j], .7), (*mid[i], .7)], "oxblood", "keel", base=1.6, gain=2, layer="hull")
        m.face([(*mid[i], .7), (*mid[j], .7), (*deck[j], sheer(deck[j])), (*deck[i], sheer(deck[i]))], "steel", "side", base=3.3, gain=2.9)
    for i in range(1, n // 2 + 1):
        a, b = deck[i - 1], deck[i]
        m.face([(a[0], a[1], sheer(a)), (b[0], b[1], sheer(b)), (-b[0], b[1], sheer(b)), (-a[0], a[1], sheer(a))],
               "oxblood", "deck", base=2.1, gain=2.4, layer="deck")
    m.slab(ngon(*MOUNT, 7.4, 8, turn=22.5), 5, 6.4, "steel", "barbette", base=1.6, gain=3, layer="deck", inset=.06)
    m.paint(ngon(*MOUNT, 5.8, 8, turn=22.5), "steel", "barbette", level=1, layer="deck")
    m.paint(ngon(*MOUNT, 3.4, 8, turn=22.5), "steel", "barbette", level=0, layer="deck")

    m.slab([(-5, -5), (5, -5), (7, -1), (7, 13), (-7, 13), (-7, -1)], 4.4, 9, "steel", "house", inset=.07, base=3.3, gain=3.8, layer="super")
    m.slab([(-4, -4.6), (4, -4.6), (5.6, -1.4), (5.6, 4), (-5.6, 4), (-5.6, -1.4)], 9, 17, "steel", "bridge", inset=.04, base=4.1, gain=3.8, layer="super")
    m.slab(rect(-3.4, -2, 3.4, 3), 17, 18, "oxblood", "roof", inset=.05, base=3, gain=3, layer="super")
    for s in (1, -1):
        m.slab(rect(*sorted((3.6 * s, 8 * s))[:1], -1.2, *sorted((3.6 * s, 8 * s))[1:], 1.2), 13, 14.4, "steel", "wing", base=3.6, gain=3, layer="super")
        m.loft([(6.4, 3.3 * s, 9, 1.7, 3), (11.6, 3.3 * s, 9, 1.8, 4)], "steel", "stack", profile=SPINE, base=3.6, gain=3.6, layer="super")
        m.paint(rect(*sorted((2.2 * s, 4.4 * s))[:1], 9.6, *sorted((2.2 * s, 4.4 * s))[1:], 11.6), "steel", "stack", level=0, layer="super")
    for x0, x1 in ((-3.8, -1.5), (-1, 1), (1.5, 3.8)) if standing else ():
        m.face([(x0, -4.9, 12.4), (x1, -4.9, 12.4), (x1, -4.9, 16), (x0, -4.9, 16)], "amber", "windows", base=3, gain=0, layer="glow", weight=1.5)
    if state == "whole":
        m.slab(rect(-.7, 9, .7, 10.4), 9, 24, "steel", "mast", base=3, gain=3, layer="super", weight=1.6)
        m.slab([(-5, 8), (5, 8), (3.4, 10.4), (-3.4, 10.4)], 24, 26.6, "ivory", "radar", side_ramp="steel", base=3.6, gain=3, layer="super", weight=1.2)
    else:
        m.slab([(-1, 8.6), (.4, 8), (10.6, 12.4), (10, 13.8)], 9, 10.6, "steel", "mast", base=3, gain=3, layer="super", weight=1.6)
        m.slab([(8.6, 9.6), (12.4, 11.2), (11.2, 15.4), (7.6, 14)], 8, 9.6, "ivory", "radar", side_ramp="steel", base=2.8, gain=3, layer="super", weight=1.2)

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


def scar(m, points, *parts, depth=0):
    """A torn plate: charred rim, black middle."""
    p = np.array(points, float)
    centre = p.mean(0)
    m.paint(p, "steel", *parts, level=1 - depth, layer="damage")
    m.paint(centre + (p - centre) * .58, "steel", *parts, level=0, layer="damage")


def damaged():
    m = model("damaged")
    scar(m, [(4, -9), (6.4, -10.4), (9, -8.2), (12, -6), (12, -2), (8.4, -1.4), (8.8, -4), (6, -5)], "deck", "side")
    scar(m, [(-12, 7.4), (-7.4, 8.4), (-7.8, 11), (-5.2, 13.4), (-7, 17), (-10, 15.6), (-12.4, 17)], "deck", "side", "raft")
    scar(m, [(1, 6), (3.8, 4.6), (6, 6.4), (7.4, 9), (4.4, 12.6), (2.2, 10.4)], "house")
    scar(m, [(-5.8, -3), (-3, -2.4), (-2.6, .6), (-4.2, 2.6), (-6, 1.4)], "bridge", "roof")
    scar(m, [(-3.4, 22), (0, 23.4), (3, 22), (4.2, 25), (1, 27), (-2.6, 26)], "deck", depth=1)
    return m


def wreck():
    """Back broken forward of the bridge: the two halves point their own ways and everything is burnt."""
    m = model("wreck")
    scar(m, [(-12.4, -9), (-7, -7.4), (-4, -9.4), (0, -6.6), (4, -8.6), (8, -6), (12.4, -8), (12.4, -2.4), (7, -3.4), (3, -4.8), (-2, -3.6), (-7, -4.6), (-12.4, -3)],
         "deck", "side", "barbette", "house", depth=1)
    scar(m, [(-5, -4), (0, -5), (5, -3), (5.6, 1), (2, 3.4), (-3, 2.6), (-5.6, 0)], "bridge", "roof")
    scar(m, [(-7, 5), (-2, 6.4), (2, 5), (7, 8), (6, 12.6), (0, 11), (-6, 13)], "house", "stack")
    scar(m, [(-9, 17), (-3, 15.6), (2, 18), (8.6, 16.6), (9, 21), (3, 23.4), (-4, 22), (-8.6, 23)], "deck", "tubes", depth=1)
    fold = lambda p, turn, pitch, slip: (np.array(p) - [0, -5, 0]) @ forge.spin(heading=turn, pitch=pitch).T + [slip, -5 + slip * .9, 0]
    for f in m.faces:
        f.points = np.array([fold(p, -17, -8, -2.2) if p[1] < -5 else fold(p, 7, 5, 1.2) for p in f.points])
        f.base -= .5
        if f.part in ("bridge", "roof", "wing"):
            f.points[:, 2] = np.minimum(f.points[:, 2], 13)
    m.cut([(-16, -9), (-9, -8.6), (-5, -6.6), (-1, -7.4), (3, -5), (8, -5.6), (15, -3), (15, .8), (9, -1.8), (4, -1.4), (0, -3.8), (-5, -3), (-9, -5), (-16, -5.6)],
          "deck", "side", "keel", "barbette")
    return m


WOUNDS = [(8, -5, 6), (-7.6, 11.5, 6), (4, 9, 10)]


ROCK = [(np.sin(k * np.pi / 3), np.cos(k * np.pi / 3)) for k in range(6)]


def turns(heading=180):
    """Six frames of slow roll, three of the damaged hull with a list, one of the wreck."""
    swell = [forge.spin(heading, 3.2 * a, 1.1 * b) for a, b in ROCK]
    return swell + [forge.spin(heading, -4.5, 0)] * 3 + [forge.spin(heading, -9, 0)]


def frames(heading=180):
    makes = [model] * 6 + [damaged] * 3 + [wreck]
    return [forge.render(make(), SIZE, turn, centre=(23.5, 40)) for make, turn in zip(makes, turns(heading))]
