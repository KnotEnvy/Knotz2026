"""BOLLARD gunship, nose down the screen: a blunt tug hull hung with fenders, two lift fans astern, a flak battery on one flank and a
searchlight and long rifle on the other. Level, three damaged, then five wreck pieces."""
import numpy as np

from forge import Model, SPINE, rect

from craft import navy, squadron as sq

SIZE = (73, 71)
CENTRE = (36.5, 36)
INK = sq.HARBOUR
HEADING = 180
HEAVY_X, LIGHT_X = 22.0, -23.0
RING = (36, 35)
FANS = [(28, 10), (45, 10)]
SLICES = {"turret": RING, "gun_l": (9, 65), "gun_l2": (16, 65), "gun_r": (61, 64), "nozzle_l": (29, 4), "nozzle_r": (42, 4)}
ARMOUR = [(-1, 0), (-.9, .7), (-.55, 1), (.55, 1), (.9, .7), (1, 0), (.7, -.4), (-.7, -.4)]


def model():
    m = Model()
    hull = [(-5, -31), (5, -31), (11.4, -25), (13.8, -12), (13.8, 13), (11.4, 20), (-11.4, 20), (-13.8, 13), (-13.8, -12), (-11.4, -25)]
    m.slab(hull, 0, 7.4, "gunmetal", "hull", inset=.14, base=3.4, gain=4.4)
    m.slab(rect(-9.6, -14, 9.6, 13), 7.4, 8.2, "gunmetal", "deck", inset=.06, base=2.6, gain=3)
    m.slab([(-7.4, -28), (7.4, -28), (8.6, -17), (-8.6, -17)], 7.4, 14.0, "gunmetal", "house", inset=.2, base=3.8, gain=4.4)
    m.slab(rect(-6, 13.5, 6, 20), 7.4, 10.4, "gunmetal", "stern", inset=.16, base=3.4, gain=4)

    m.slab([(14, -12), (19, -14), (19, 9), (14, 11)], 1.0, 5.0, "steel", "root", inset=.08, base=2.6, gain=3.6)
    box = [(16.6, -12), (20, -16), (28.6, -16), (32, -11), (32, 9), (28.6, 13), (20, 13), (16.6, 9)]
    m.slab(box, .4, 7.0, "gunmetal", "heavy", inset=.13, base=3.4, gain=4.4)
    m.slab(rect(18.6, -9, 29.6, 8), 7.0, 9.6, "gunmetal", "battery", inset=.14, base=3.6, gain=4)
    for x in (19.8, 23.0, 26.2, 29.0):
        m.loft([(-26.0, x, 6.4, 1.0, 1.3), (-9.0, x, 6.4, 1.1, 1.4)], "steel", "flak", profile=SPINE, base=3.2, gain=3.6, layer="guns", weight=1.6)
    m.slab([(-13.8, -5), (-20, -2), (-20, 6), (-13.8, 8)], 1.4, 4.6, "gunmetal", "strut", inset=.1, base=2.8, gain=3.8)
    m.loft([(-13, LIGHT_X, 3.0, 3.0, 3.6), (-9, LIGHT_X, 2.8, 5.2, 6.0), (9, LIGHT_X, 2.8, 5.4, 6.0), (15, LIGHT_X, 2.8, 3.0, 3.6)],
           "gunmetal", "light", profile=ARMOUR, base=3.4, gain=4.4)
    m.loft([(-30.0, LIGHT_X, 4, 1.4, 1.8), (-12, LIGHT_X, 4, 1.9, 2.4)], "steel", "rifle", profile=SPINE, base=3.4, gain=3.6, layer="guns", weight=1.6)
    m.loft([(-33, LIGHT_X, 4, 2.2, 2.5), (-29.4, LIGHT_X, 4, 2.2, 2.5)], "steel", "brake", profile=SPINE, base=2.8, gain=3.6, layer="guns")

    m.paint([(-9, -13.4), (-4, -13.4), (-9, -7)], "oxblood", "deck", shift=.6)
    m.paint([(9, -13.4), (4, -13.4), (9, -7)], "oxblood", "deck", shift=.6)
    m.paint([(-9, 12.4), (-4, 12.4), (-9, 6)], "oxblood", "deck", shift=.6)
    m.paint([(9, 12.4), (4, 12.4), (9, 6)], "oxblood", "deck", shift=.6)
    m.paint(rect(16, 9.0, 33, 11.6), "ochre", "heavy", shift=-.4)
    m.paint(rect(-30, -8.8, -16, -6.2), "ochre", "light", shift=-.4)
    m.paint(rect(-30, 7.0, -16, 9.0), "oxblood", "light", shift=.2)
    for x in (-10, -5, 0, 5):
        m.paint([(x, -28), (x + 2.6, -28), (x + 5.2, -23.6), (x + 2.6, -23.6)], "ochre", "house", shift=-.5)
    m.paint(rect(-16, -33, 16, 22), "gunmetal", "hull", "house", "stern", shift=2)
    m.paint(rect(-16, -33, -1.0, 22), "gunmetal", "hull", "house", "stern", shift=-1)
    m.paint(rect(-9.6, -13.4, 9.6, 12.4), "gunmetal", "deck", shift=0)
    for x0, x1 in ((27.0, 34), (-34, -27.0)):
        m.paint(rect(x0, -18, x1, 18), "gunmetal", "heavy", "light", shift=2)
    return m


def render():
    return sq.render(INK, model(), SIZE, CENTRE, heading=HEADING)


FENDER = [".ssss.",
          "sSttSs",
          "st00ts",
          "st00ts",
          "sSttSs",
          ".ssss."]
WINDOWS = ["IHtIHtIHtIH"]
LAMP = ["..5555..",
        ".5IJJH4.",
        "5IJKJIH4",
        "4HIJIHG3",
        ".4HGGG3.",
        "..3333.."]


def mount(r):
    """The turret seat: a lipped steel ring, a sunken floor and the pivot the turret drops onto."""
    INK.disc(r, RING, 11.4, lambda t, d: "0" if t < -.1 else None, inner=10.4)
    INK.disc(r, RING, 10.4, lambda t, d: "e" if t > .7 else "d" if t > .1 else "c" if t > -.6 else "b")
    INK.disc(r, RING, 8.4, lambda t, d: "0" if t > .25 and d > 6 else "2" if t < -.55 and d > 6.6 else "1")
    cx, cy = RING
    for dx, dy in ((0, -6), (4, -4), (6, 0), (4, 4), (0, 6), (-4, 4), (-6, 0), (-4, -4)):
        INK.paint(r, cx + dx, cy + dy, "3")
    INK.disc(r, RING, 3.0, lambda t, d: "d" if t > .4 else "c" if t > -.5 else "b")
    INK.paint(r, cx, cy, "0")


def details(r):
    for x in (22, 46):
        for y in (20, 40):
            if x == 22 and y == 20:
                continue
            INK.stamp(r, (x, y), FENDER)
    INK.stamp(r, (22, 20), FENDER)
    mount(r)
    INK.stamp(r, (31, 52), WINDOWS, layer="glow", only="solid")
    INK.run(r, (31, 53), (41, 53), "0")
    for x in (30, 42):
        INK.stamp(r, (x, 19), ["cccc", "0000", "cccc", "0000"], only="solid")
    for n, centre in enumerate(FANS):
        sq.duct(INK, r, centre, 7.6, n * 1.3 + .4)
    INK.stamp(r, (32, 4), [".dddd.", "daaaac", ".cccc."], only="solid")
    INK.stamp(r, (55, 30), LAMP)
    INK.stamp(r, (56, 40), ["ddddd", "0b0b0", "ddddd", "0b0b0", "ccccc"], only="solid")
    # ammunition feed from the battery into the hull, and the battery's hatches
    INK.stamp(r, (21, 33), ["yw", "00", "yw", "00", "yw", "00", "yw"], only="solid")
    for y in (31, 40):
        INK.stamp(r, (12, y), ["4444444", "1111111"], only="solid")
    for x, y in ((23, 16), (48, 16), (23, 50), (48, 50)):
        INK.paint(r, x, y, "5")
        INK.paint(r, x + 1, y + 1, "1")
    for x, y, key in ((4, 26, "O"), (67, 28, "U")):
        if navy.solid(r, x, y):
            INK.paint(r, x, y, key, "glow")


def scars(r):
    sq.breach(INK, r, (10, 29))
    sq.breach(INK, r, (58, 24), sq.GASH)
    sq.breach(INK, r, (25, 24), sq.GASH)
    sq.breach(INK, r, (43, 41), sq.SPLIT)
    sq.breach(INK, r, (32, 56), sq.SPLIT)
    for x, y in ((6, 20), (7, 20), (6, 21), (7, 21), (8, 20), (6, 22), (65, 44), (66, 44), (66, 43), (65, 45)):
        INK.paint(r, x, y, "-")


def fires(r, k):
    sq.fire(INK, r, (12, 27), sq.FLAMES[k])
    sq.fire(INK, r, (25, 21), sq.FLAMES[(k + 2) % 3])
    sq.fire(INK, r, (59, 21), sq.LICKS[(k + 1) % 3])
    sq.fire(INK, r, (44, 39), sq.LICKS[k])
    sq.fire(INK, r, (34, 53), sq.LICKS[(k + 2) % 3])


# five pieces, each a jagged outline in sprite pixels; together they cover the whole craft
PIECES = {
    "fans": [(18, 0), (54, 0), (54, 20), (48, 23), (43, 19), (39, 24), (35, 20), (31, 25), (27, 21), (20, 23)],
    "heavy": [(0, 0), (18, 0), (20, 23), (25, 29), (22, 33), (25, 38), (22, 43), (24, 48), (22, 71), (0, 71)],
    "light": [(54, 0), (73, 0), (73, 71), (50, 71), (48, 48), (50, 42), (47, 37), (50, 31), (47, 26), (54, 20)],
    "core": [(20, 23), (27, 21), (31, 25), (35, 20), (39, 24), (43, 19), (48, 23), (54, 20), (47, 26), (50, 31), (47, 37), (50, 42),
             (48, 48), (44, 46), (40, 50), (36, 46), (31, 50), (27, 47), (24, 48), (22, 43), (25, 38), (22, 33), (25, 29)],
    "house": [(24, 48), (27, 47), (31, 50), (36, 46), (40, 50), (44, 46), (48, 48), (50, 71), (22, 71)],
}


def frames():
    level = render()
    details(level)
    out = [level]
    for k in range(3):
        r = sq.clone(level)
        scars(r)
        fires(r, k)
        out.append(r)
    battered = sq.clone(level)
    scars(battered)
    return out + [sq.piece(INK, battered, outline, n) for n, outline in enumerate(PIECES.values())]


def pivot(r):
    return sq.middle(r)
