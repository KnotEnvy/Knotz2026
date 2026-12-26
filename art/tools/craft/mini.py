"""BASTION gunship, nose down the screen: a slab-armoured hull and ring mount, one great twin-cannon sponson against a lighter single gun."""
import numpy as np
from scipy import ndimage

import forge
from forge import Model, SPINE, ngon, rect

from craft import navy

SIZE = (73, 71)
CENTRE = (36.5, 36)
HEADING = 180
ARMOUR = [(-1, 0), (-.9, .7), (-.55, 1), (.55, 1), (.9, .7), (1, 0), (.7, -.4), (-.7, -.4)]
HEAVY_X, LIGHT_X = 23.5, -25.0
MOUNT = (0, -1.0)


def model():
    m = Model()
    hull = [(-4.5, -30), (4.5, -30), (11.5, -20), (12.5, 13), (8.5, 21), (-8.5, 21), (-12.5, 13), (-11.5, -20)]
    m.slab(hull, 0, 7, "oxblood", "hull", inset=.14, base=3.4, gain=4.2)
    m.slab([(-3.5, -27.5), (3.5, -27.5), (8.2, -19), (8.2, -14), (-8.2, -14), (-8.2, -19)], 7, 8.6, "oxblood", "prow",
           inset=.12, base=3.6, gain=4)
    m.slab([(-9, 11), (9, 11), (7, 18.5), (-7, 18.5)], 7, 9, "steel", "deck", inset=.16, base=3.4, gain=4)

    for x in (-6.8, 6.8):
        m.loft([(9.0, x, 4.6, 3.6, 4.2), (13, x, 4.6, 5.2, 6.4), (23, x, 4.4, 5.0, 6.0), (27, x, 4.4, 3.8, 4.4)],
               "oxblood", "engine", profile=ARMOUR, base=3.4, gain=4.2)
        m.loft([(26.6, x, 4.4, 3.4, 3.8), (30.2, x, 4.4, 2.7, 3.0)], "steel", "nozzle", profile=ARMOUR, base=2.8, gain=3)

    m.slab([(10, -7), (18, -9), (18, 9), (10, 11)], 1, 5, "steel", "root", inset=.08, base=2.8, gain=3.6)
    box = [(17, -13), (20.5, -16), (27.5, -16), (31, -12), (31, 10), (27.5, 14), (20.5, 14), (17, 10)]
    m.slab(box, 0, 8, "oxblood", "heavy", inset=.13, base=3.4, gain=4.2)
    m.slab([(19.4, -10), (28.6, -10), (28.6, 8), (19.4, 8)], 8, 9.4, "steel", "heavytop", inset=.14, base=3.4, gain=4)
    for x in (HEAVY_X - 3.4, HEAVY_X + 3.4):
        m.loft([(-28.5, x, 4, 1.9, 2.2), (-15, x, 4, 2.2, 2.6)], "steel", "cannon", profile=SPINE, base=3.4, gain=3.8, layer="guns", weight=1.5)
        m.loft([(-31.8, x, 4, 2.7, 2.8), (-28.2, x, 4, 2.7, 2.8)], "steel", "brake", profile=SPINE, base=2.8, gain=3.6, layer="guns")
    m.slab(rect(HEAVY_X - 6.4, -18.4, HEAVY_X + 6.4, -13.4), 2, 8, "steel", "mantlet", inset=.14, base=3.0, gain=3.8)
    m.slab([(-10, -4), (-22, -1), (-22, 6), (-10, 7)], 1.4, 4.6, "oxblood", "strut", inset=.1, base=2.8, gain=3.8)
    m.loft([(-15, LIGHT_X, 3.6, 2.2, 2.6), (-11, LIGHT_X, 3.4, 4.2, 5.2), (8, LIGHT_X, 3.4, 4.4, 5.4), (15, LIGHT_X, 3.4, 2.4, 3.0)],
           "oxblood", "light", profile=ARMOUR, base=3.4, gain=4.2)
    m.loft([(-27.5, LIGHT_X, 4, 1.4, 1.8), (-14, LIGHT_X, 4, 1.9, 2.4)], "steel", "rifle", profile=SPINE, base=3.6, gain=3.6, layer="guns", weight=1.6)
    m.loft([(-31, LIGHT_X, 4, 2.3, 2.5), (-27.2, LIGHT_X, 4, 2.3, 2.5)], "steel", "brake", profile=SPINE, base=2.8, gain=3.6, layer="guns")
    m.slab(ngon(LIGHT_X, 3.0, 5.0, 10), 8, 11.4, "steel", "drum", inset=.2, base=3.4, gain=4)
    m.fin(9.0, 17.0, LIGHT_X, 6, 5.0, "oxblood", "fin", sweep=3.0, thick=1.7, mirror=False, base=3.2, gain=3.2)
    m.fin(8.0, 17.0, 29.2, 5, 5.0, "oxblood", "fin", sweep=3.0, thick=1.7, mirror=False, base=3.2, gain=3.2)

    m.paint([(-9, -20.6), (0, -26), (9, -20.6), (9, -18), (0, -23.4), (-9, -18)], "ivory", "prow", "hull", shift=-.3)
    m.paint(rect(16, 9.6, 33, 12.4), "ivory", "heavy", shift=-.3)
    m.paint(rect(-32, -10.6, -18, -8.0), "ivory", "light", shift=-.3)
    m.paint(rect(-14, 14.6, 14, 17.2), "ivory", "engine", shift=-.4)
    return navy.deepen(m, .4)


def render():
    r = forge.render(model(), SIZE, forge.spin(heading=HEADING), centre=CENTRE)
    navy.tidy(r)
    navy.lift_edges(r)
    return r


RING = (36, 35)
LAUNCHER = ["444444444443",
            "4..........1",
            "4.233.233..1",
            "4.201.201..1",
            "4.311.311..1",
            "4..........1",
            "4.233.233..1",
            "4.201.201..1",
            "4.311.311..1",
            "4..........1",
            "311111111111"]
BRIDGE = [".44444444433.",
          "4cCc4Ncc4NNn2",
          "3NNN3NNN3nnn1",
          ".22222222111."]
GRILLE = ["4444444",
          "0000000",
          "3333332",
          "0000000",
          "3333332",
          "0000000"]
VENT = ["4444", "0001", "3332", "0001", "2221"]
RIVETS = [(28, 25), (44, 25), (28, 45), (44, 45), (30, 19), (42, 19), (31, 56), (41, 56)]
SLICES = {"turret": RING, "gun_l": (9, 66), "gun_l2": (16, 66), "gun_r": (61, 64), "nozzle_l": (29, 4), "nozzle_r": (42, 4)}


def disc(r, centre, radius, shade, layer="hull", inner=0.0):
    """Every pixel between two radii, shaded by shade(unit dx, unit dy, distance)."""
    cx, cy = centre
    for y in range(int(cy - radius - 1), int(cy + radius + 2)):
        for x in range(int(cx - radius - 1), int(cx + radius + 2)):
            d = float(np.hypot(x - cx, y - cy))
            if inner <= d <= radius:
                k = shade((x - cx) / (d or 1), (y - cy) / (d or 1), d)
                if k:
                    navy.paint(r, x, y, k, layer)


def ring_mount(r):
    """The turret seat: a lipped ring, a sunken floor, the gear teeth and the pivot the turret drops onto."""
    towards = lambda x, y: -(x + y) * .7071
    disc(r, RING, 11.6, lambda x, y, d: "k" if towards(x, y) < -.2 else None, inner=10.6)
    disc(r, RING, 10.6, lambda x, y, d: "5" if towards(x, y) > .7 else "4" if towards(x, y) > .1 else "3" if towards(x, y) > -.6 else "2")
    disc(r, RING, 8.6, lambda x, y, d: "0" if towards(x, y) > .25 and d > 6.2 else "2" if towards(x, y) < -.55 and d > 6.8 else "1")
    cx, cy = RING
    for dx, dy in ((0, -7), (5, -5), (7, 0), (5, 5), (0, 7), (-5, 5), (-7, 0), (-5, -5)):
        navy.paint(r, cx + dx, cy + dy, "3")
    disc(r, RING, 3.2, lambda x, y, d: "4" if towards(x, y) > .4 else "3" if towards(x, y) > -.5 else "2")
    navy.paint(r, cx, cy, "0")
    for dx, dy in ((-10, -4), (-4, -10), (4, -10), (10, -4), (10, 4), (-10, 4), (-4, 10), (4, 10)):
        navy.paint(r, cx + dx, cy + dy, "1")


def drum(r, centre):
    towards = lambda x, y: -(x + y) * .7071
    disc(r, (centre[0] + 1, centre[1] + 1), 5.6, lambda x, y, d: "1")
    disc(r, centre, 5.4, lambda x, y, d: "5" if towards(x, y) > .75 else "4" if towards(x, y) > 0 else "3" if towards(x, y) > -.6 else "2")
    disc(r, centre, 3.0, lambda x, y, d: "2" if towards(x, y) > 0 else "3")
    navy.paint(r, centre[0], centre[1], "0")
    navy.paint(r, centre[0] - 1, centre[1] - 1, "5")


def details(r):
    # armour seams and lit lips on the big plates
    for y, k in ((23, "j"), (24, "o"), (47, "j"), (48, "o")):
        navy.stamp(r, (26, y), [k * 21], only="solid")
    for x in (29, 43):
        navy.stamp(r, (x, 17), ["j"] * 6, only="solid")
        navy.stamp(r, (x, 50), ["j"] * 7, only="solid")
    for x, y in RIVETS:
        navy.paint(r, x, y, "p" if x < 36 else "r")
        navy.paint(r, x + 1, y + 1, "j")
    navy.stamp(r, (33, 17), GRILLE)
    ring_mount(r)
    navy.stamp(r, (30, 50), BRIDGE, layer="canopy")
    for x in (27, 45):
        navy.stamp(r, (x, 50), ["Y", "y"], layer="glow")
    # heavy sponson: launcher box, bolts, feed belt into the hull
    navy.stamp(r, (9, 29), LAUNCHER)
    for x, y in ((8, 27), (21, 27), (8, 42), (21, 42)):
        navy.paint(r, x, y, "5")
        navy.paint(r, x + 1, y + 1, "1")
    navy.stamp(r, (21, 31), ["ya", "11", "ya", "11", "ya", "11", "ya"])
    navy.stamp(r, (9, 44), ["jjjjjjjjjjjj"], only="solid")
    # light outrigger: drum magazine, feed, vent
    navy.stamp(r, (47, 33), ["444444", "yayaya", "111111"], only="solid")
    drum(r, (55, 33))
    navy.stamp(r, (59, 24), VENT, only="solid")
    navy.stamp(r, (59, 39), ["jjjjj"], only="solid")
    # cooling jacket on the long gun, clamp bands on the twins
    navy.stamp(r, (58, 46), ["554432",
                             "544321",
                             "500021",
                             "544321",
                             "500021",
                             "544321",
                             "433211",
                             ".1111."])
    for x in (8, 15):
        for y in (51, 58):
            navy.stamp(r, (x, y), ["55443", "11111"], only="solid")
    # exhausts
    for x in (28, 41):
        navy.stamp(r, (x, 5), ["2332", "1001"], only="solid")
        navy.stamp(r, (x, 3), [".ee.", "eHHf"], layer="glow")
    navy.paint(r, 6, 22, "Y", "glow")
    navy.paint(r, 63, 24, "f", "glow")


BLOWN = ["..XxXX...",
         ".Xx00xXX.",
         "Xx0200x0X",
         "x000x2000",
         "x02000x0x",
         "Xx00200xX",
         ".Xx0x0xX.",
         "..XXxxX.."]
GASH = [".XX.X.",
        "Xx0xX.",
        "x0200x",
        "x00x0X",
        "Xx200x",
        ".x00xX",
        "..XxX."]
SPLIT = ["XX....", "x0X...", ".x0X..", "..x0XX", "...x0x", "....xX"]


def scars(r):
    """Everything the guns have torn open, without the fire."""
    navy.breach(r, (10, 31), BLOWN)
    navy.breach(r, (58, 26), GASH)
    navy.breach(r, (25, 10), GASH)
    navy.breach(r, (43, 40), SPLIT)
    navy.breach(r, (36, 57), SPLIT)
    navy.stamp(r, (33, 50), ["n.Cn..n", ".n..n..", "n....n."], layer="canopy", only="solid")
    for x, y in ((6, 16), (7, 16), (6, 17), (7, 17), (6, 18), (7, 18), (6, 19), (64, 42), (65, 42), (65, 43), (64, 41), (65, 41), (46, 8), (46, 9), (45, 8)):
        navy.paint(r, x, y, "-")


def fires(r, k):
    navy.stamp(r, (12, 29), navy.FLAMES[k], layer="glow")
    navy.stamp(r, (25, 7), navy.FLAMES[(k + 2) % 3], layer="glow")
    navy.stamp(r, (59, 23), navy.LICKS[(k + 1) % 3], layer="glow")
    navy.stamp(r, (44, 38), navy.LICKS[k], layer="glow")
    navy.stamp(r, (38, 54), navy.LICKS[(k + 2) % 3], layer="glow")


# five pieces, each a jagged outline in sprite pixels; together they cover the whole hull
PIECES = {
    "engines": [(23, 0), (49, 0), (49, 21), (45, 23), (42, 20), (39, 24), (35, 21), (31, 25), (27, 21), (23, 24)],
    "heavy": [(0, 0), (23, 0), (23, 24), (25, 29), (22, 33), (25, 38), (22, 43), (24, 48), (23, 71), (0, 71)],
    "light": [(49, 0), (73, 0), (73, 71), (49, 71), (48, 48), (50, 42), (47, 37), (50, 31), (47, 26), (49, 21)],
    "core": [(23, 24), (27, 21), (31, 25), (35, 21), (39, 24), (42, 20), (45, 23), (49, 21), (47, 26), (50, 31), (47, 37), (50, 42),
             (48, 48), (44, 46), (40, 50), (36, 46), (31, 50), (27, 47), (24, 48), (22, 43), (25, 38), (22, 33), (25, 29)],
    "prow": [(24, 48), (27, 47), (31, 50), (36, 46), (40, 50), (44, 46), (48, 48), (49, 71), (23, 71)],
}


def wreck(whole, name):
    """One piece cut from the battered hull: charred where it parted, a few embers still alight."""
    r = navy.clone(whole)
    h, w = r.ramp.shape
    yy, xx = np.mgrid[0:h, 0:w] + .5
    keep = forge.inside(np.array(PIECES[name], float), xx, yy)
    was = r.ramp != ""
    r.ramp[~keep] = ""
    r.layer[~keep] = ""
    lost = was & ~keep
    edge = [(x, y) for y, x in zip(*np.nonzero(r.ramp != ""))
            if any(0 <= x + dx < w and 0 <= y + dy < h and lost[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for n, (x, y) in enumerate(sorted(edge, key=lambda p: (p[1], p[0]))):
        navy.paint(r, x, y, "x" if n % 3 else "0", "damage")
        if n % 7 == 2:
            navy.paint(r, x, y, "f" if n % 2 else "E", "glow")
    for y, x in zip(*np.nonzero(r.ramp != "")):
        if r.ramp[y, x] == "oxblood" and (x * 3 + y * 5) % 23 < 7:
            r.level[y, x] = max(0, r.level[y, x] - 1)
    navy.tidy(r, 1)
    navy.trim(r)
    label, count = ndimage.label(r.ramp != "", structure=np.ones((3, 3)))
    for n in range(1, count + 1):
        speck = label == n
        if speck.sum() < 8:
            r.ramp[speck] = r.layer[speck] = ""
    return r


def pivot(r):
    ys, xs = np.nonzero(r.ramp != "")
    return int(round(xs.mean())), int(round(ys.mean()))


def frames():
    level = render()
    details(level)
    out = [level]
    for k in range(3):
        r = navy.clone(level)
        scars(r)
        fires(r, k)
        out.append(r)
    battered = navy.clone(level)
    scars(battered)
    return out + [wreck(battered, name) for name in PIECES]
