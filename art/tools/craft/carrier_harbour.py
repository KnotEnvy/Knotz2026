"""SKYCRANE garrison carrier, nose down the screen: four ducted lift rotors on two booms and a gantry, drones slung in the open frame between."""
import numpy as np

from forge import Model, SPINE, rect

from craft import navy, squadron as sq

SIZE = (65, 55)
CENTRE = (32.5, 27)
INK = sq.HARBOUR
HEADING = 180
BOOM_X = 9.6
ROTORS = [(12, 13), (52, 13), (12, 41), (52, 41)]
ROTOR = 9.4
SLICES = {"gun_l": (22, 52), "gun_r": (42, 52), "nozzle_l": (22, 6), "nozzle_r": (42, 6),
          "well_l": (25, 20), "well_r": (39, 20), "lamp_l": (3, 13), "lamp_r": (61, 13)}


def model():
    m = Model()
    for s in (1, -1):
        m.loft([(-25.0, BOOM_X * s, 1.0, 2.0, 2.2), (-19.0, BOOM_X * s, .4, 4.8, 5.0), (17.0, BOOM_X * s, .4, 4.6, 4.8), (23.0, BOOM_X * s, 1.4, 2.2, 2.6)],
               "gunmetal", "boom", profile=SPINE, base=3.4, gain=4.2)
        for y in (-13.0, 15.0):
            m.slab(rect(*sorted((BOOM_X * s, 17.0 * s))[:1], y - 3.6, *sorted((BOOM_X * s, 17.0 * s))[1:], y + 3.6), 1.2, 4.0, "gunmetal", "arm",
                   inset=.04, base=3.0, gain=3)
    m.slab(rect(-BOOM_X, -8.0, BOOM_X, 10.0), .4, 2.4, "gunmetal", "deck", base=1.6, gain=3)
    m.slab(rect(-BOOM_X, -13.6, BOOM_X, -6.4), 3.0, 8.0, "gunmetal", "gantry", inset=.08, base=3.6, gain=4)
    m.slab([(-8, 9.4), (8, 9.4), (10.4, 16.0), (6, 20.0), (-6, 20.0), (-10.4, 16.0)], 3.0, 8.4, "gunmetal", "power", inset=.14, base=3.4, gain=4.4)
    m.slab([(-7.4, -22.0), (7.4, -22.0), (9.4, -14.4), (-9.4, -14.4)], .8, 7.6, "gunmetal", "cab", inset=.14, base=3.6, gain=4)

    for s in (1, -1):
        m.paint([(BOOM_X * s - 4, -20), (BOOM_X * s + 4, -20), (BOOM_X * s + 4, -16.4), (BOOM_X * s - 4, -16.4)], "oxblood", "boom", shift=.1)
        m.paint([(BOOM_X * s - 4, 16.2), (BOOM_X * s + 4, 16.2), (BOOM_X * s + 4, 19.8), (BOOM_X * s - 4, 19.8)], "oxblood", "boom", shift=.1)
    for x in (-8, -3, 2):
        m.paint([(x, -13.6), (x + 2.6, -13.6), (x + 5.4, -6.4), (x + 2.8, -6.4)], "ochre", "gantry", shift=-.6)
    m.paint([(-7, 11.0), (7, 11.0), (7, 13.0), (-7, 13.0)], "oxblood", "power", shift=0)
    m.paint(rect(-30, -30, 30, 30), "ochre", "boom", "arm", "gantry", shift=-1)
    return m


def render():
    return sq.render(INK, model(), SIZE, CENTRE, heading=HEADING)


def ring_marks(r, centre, key):
    cx, cy = centre
    for a in (0.0, np.pi / 2, np.pi, 3 * np.pi / 2):
        for da in (-.12, 0, .12):
            INK.paint(r, int(np.floor(cx + np.cos(a + da) * (ROTOR - 1) + .5)), int(np.floor(cy + np.sin(a + da) * (ROTOR - 1) + .5)), key)


DRONE = ["....6....",
         "...656...",
         "y..545..y",
         "y6554456y",
         "z443I344z",
         "...3.3..."]
GLAZING = ["vVvvVvvvvn",
           "nnnnnnnnnn"]
GRILLE = ["ccccccccccccc",
          "0000000000000",
          "bbbbbbbbbbbbb",
          "0000000000000",
          "bbbbbbbbbbbbb"]


def details(r, spin):
    # the open cradle: a dark deck with a lit lip, three drones hung from the gantry over it
    for y in range(21, 39):
        for x in range(25, 40):
            INK.paint(r, x, y, "1" if y % 5 == 1 else "0")
        INK.paint(r, 24, y, "4")
        INK.paint(r, 40, y, "2")
    for x, y in ((23, 21), (33, 21), (28, 30)):
        INK.run(r, (x + 4, y - 2), (x + 4, y), "b", only=None)
        INK.stamp(r, (x, y), DRONE)
    INK.stamp(r, (28, 46), GLAZING, layer="canopy", only="solid")
    for x, y in ((29, 42), (35, 42)):
        INK.paint(r, x, y, "I", "glow")
    INK.stamp(r, (26, 7), GRILLE, only="solid")
    for n, centre in enumerate(ROTORS):
        sq.duct(INK, r, centre, ROTOR, spin * (1 if n in (0, 3) else -1) + n * .7)
        ring_marks(r, centre, "y")
    for x, y, key in ((3, 13, "O"), (61, 13, "U"), (3, 41, "O"), (61, 41, "U")):
        if navy.solid(r, x, y):
            INK.paint(r, x, y, key, "glow")
    for x in (21, 42):
        for y in range(12, 46, 5):
            INK.paint(r, x, y, "5")
            INK.paint(r, x + 1, y + 1, "1")


def scars(r):
    sq.breach(INK, r, (19, 19))
    sq.breach(INK, r, (38, 31), sq.GASH)
    sq.breach(INK, r, (8, 38), sq.SPLIT)
    sq.breach(INK, r, (48, 10), sq.GASH)
    for x, y in ((59, 8), (60, 9), (61, 10), (59, 9), (60, 10), (5, 45), (6, 46), (7, 47), (6, 45), (5, 44)):
        INK.paint(r, x, y, "-")


def damage(r, k):
    scars(r)
    sq.fire(INK, r, (20, 16), sq.FLAMES[k])
    sq.fire(INK, r, (38, 28), sq.FLAMES[(k + 1) % 3])
    sq.fire(INK, r, (10, 35), sq.LICKS[(k + 2) % 3])
    sq.fire(INK, r, (49, 7), sq.LICKS[k])


LEVELS = 4


def frames():
    base = render()
    out = []
    for k in range(LEVELS):
        r = sq.clone(base)
        details(r, k * 2 * np.pi / 3 / LEVELS)
        out.append(r)
    for k in range(3):
        r = sq.clone(base)
        details(r, k * 2 * np.pi / 3 / 3 * .5)
        damage(r, k)
        out.append(r)
    return out
