"""KEEP gunship, facing down the screen: a hexagonal tower platform ringed with basalt columns, siege lances on one flank, a crystal
spike on the other, two lanterns for thrusters. Level, three damaged, then five wreck pieces."""
import numpy as np

from forge import Model, ngon, rect

from craft import navy, squadron as sq

SIZE = (73, 73)
CENTRE = (36.5, 38)
INK = sq.CROWN
HEADING = 180
FACET = [(-1, 0), (-.7, .7), (0, 1), (.7, .7), (1, 0), (.55, -.45), (-.55, -.45)]
RING = (36, 35)


def model():
    m = Model()
    m.slab(ngon(0, -1, 18.6, 6), 0.0, 6.0, "iron", "keep", inset=.12, base=1.6, gain=4.4)
    for n, (x, y) in enumerate(ngon(0, -1, 14.6, 6, turn=30)):
        m.slab(ngon(x, y, 5.2, 6, turn=30), 5.0, (11.0, 9.0, 10.0, 11.0, 9.0, 10.0)[n], "iron", "column", inset=.16, base=2.0, gain=4.4)
    for s in (1, -1):
        m.slab([(14.0 * s, -8.0), (20.0 * s, -6.0), (20.0 * s, 6.0), (14.0 * s, 8.0)], 1.0, 4.6, "iron", "strut", base=1.4, gain=3.6)
        m.loft([(14.0, 8.6 * s, 1.0, 4.4, 5.4), (20.0, 8.6 * s, 1.0, 5.6, 7.0), (27.0, 8.6 * s, 1.6, 3.0, 4.0)], "iron", "lantern",
               profile=FACET, base=1.6, gain=4.4)
        m.slab([(2.0 * s, -17.0), (9.4 * s, -17.0), (3.6 * s, -27.0)], 1.0, 5.4, "ashlar", "gate", inset=.1, base=2.4, gain=3.4)

    m.slab([(19.0, -13.0), (26.0, -16.0), (31.0, -9.0), (31.0, 8.0), (26.0, 14.0), (19.0, 9.0)], 1.0, 7.8, "iron", "siege", inset=.12,
           base=1.8, gain=4.4)
    for x, reach in ((20.6, -27.0), (24.6, -33.0), (28.6, -29.0)):
        m.loft([(reach, x, 5.0, .4, .6), (reach + 6.0, x, 4.6, 1.9, 2.4), (reach + 8.0, x, 4.6, 1.3, 1.6), (-9.0, x, 4.6, 1.7, 2.0)],
               "ashlar", "lance", profile=FACET, base=2.4, gain=3.4, weight=1.6, layer="guns")
    m.slab([(-19.0, -12.0), (-25.0, -16.0), (-31.0, -8.0), (-30.0, 10.0), (-24.0, 16.0), (-19.0, 9.0)], 1.0, 7.0, "iron", "shrine", inset=.14,
           base=1.8, gain=4.4)
    m.loft([(-33.0, -24.4, 5.0, .3, .5), (-24.0, -24.4, 4.4, 4.4, 5.4), (-13.0, -24.4, 5.0, 3.4, 4.4), (-7.0, -24.4, 6.0, 1.2, 1.6)],
           "lamp", "crystal", profile=FACET, base=.4, gain=2.4, layer="guns", weight=1.4)
    m.slab([(19.0, -19.0), (30.0, -19.0), (31.0, -15.6), (19.0, -15.6)], 4.0, 8.6, "iron", "yoke", base=2.0, gain=3.4, weight=1.4)
    for x0, x1, x2 in ((-30.4, -27.4, -28.0), (-18.4, -21.4, -20.8)):
        m.slab([(x0, -11.0), (x1, -12.0), (x2, -20.0)], 4.0, 9.0, "ashlar", "claw", base=2.4, gain=3.4, weight=1.6)

    for i in range(6):
        a, b = ngon(0, -1, 17.4, 6)[[i, (i + 1) % 6]]
        inward = -((a + b) / 2 - [0, -1])
        inward = inward / np.linalg.norm(inward) * 2.0
        run = [a + (b - a) * .14, a + (b - a) * .86]
        m.paint([run[0], run[1], run[1] + inward, run[0] + inward], "ashlar", "keep", shift=2.4)
    m.paint([(19.0, -13.0), (26.0, -16.0), (31.0, -9.0), (29.0, -8.4), (25.6, -13.4), (20.0, -10.8)], "ashlar", "siege", shift=2.4)
    m.paint([(-19.0, -12.0), (-25.0, -16.0), (-31.0, -8.0), (-28.8, -7.4), (-24.8, -13.4), (-20.0, -10.0)], "ashlar", "shrine", shift=2.4)
    m.paint([(19.0, 9.0), (26.0, 14.0), (31.0, 8.0), (29.0, 6.8), (25.4, 11.6), (20.0, 7.6)], "ashlar", "siege", shift=1.2)
    m.paint([(-19.0, 9.0), (-24.0, 16.0), (-30.0, 10.0), (-28.0, 8.8), (-23.6, 13.6), (-20.0, 7.6)], "ashlar", "shrine", shift=1.2)
    m.paint(rect(-24, -24, 24, 22), "ashlar", "column", shift=1.4)
    m.paint(rect(-24, -24, 24, 22), "ashlar", "keep", shift=1.0)
    m.paint([(-40, 36), (36, -40), (-40, -40)], "ashlar", "column", "keep", shift=-1)
    return m


def render():
    return sq.render(INK, model(), SIZE, CENTRE, heading=HEADING)


def spot(point):
    return sq.project(point, HEADING, CENTRE)


SLICES = {"turret": RING, "gun_l": spot((28.6, -29.0, 5.0)), "gun_l2": spot((20.6, -27.0, 5.0)), "gun_r": spot((-24.4, -33.0, 5.0)),
          "nozzle_l": spot((8.6, 27.0, 3.0)), "nozzle_r": spot((-8.6, 27.0, 3.0))}
LANTERN = ["..dddd..",
           ".d0000c.",
           "d01XX10c",
           "d0XYXW0c",
           "d0XXWW0c",
           "d01WW10b",
           ".c0000b.",
           "..bbbb.."]
RUNE = ["e.e",
        ".X.",
        "c.c"]


def mount(r):
    """The turret seat: a bone ring, a sunken floor cut with six marks and the pivot the turret drops onto."""
    INK.disc(r, RING, 11.4, lambda t, d: "0" if t < -.1 else None, inner=10.4)
    INK.disc(r, RING, 10.4, lambda t, d: "e" if t > .7 else "d" if t > .1 else "c" if t > -.6 else "b")
    INK.disc(r, RING, 8.4, lambda t, d: "0" if t > .25 and d > 6 else "2" if t < -.55 and d > 6.6 else "1")
    cx, cy = RING
    for dx, dy in ((0, -6), (5, -3), (5, 3), (0, 6), (-5, 3), (-5, -3)):
        INK.paint(r, cx + dx, cy + dy, "W", "glow")
    INK.disc(r, RING, 3.0, lambda t, d: "d" if t > .4 else "c" if t > -.5 else "b")
    INK.paint(r, cx, cy, "0")


def details(r):
    navy.trim(r, keep=("iron", "ashlar"))
    mount(r)
    for s in (1, -1):
        x, y = spot((8.6 * s, 20.0, 8.0))
        INK.stamp(r, (x - 4, y - 4), LANTERN, only="solid")
        for dx, dy in ((-1, -1), (0, -1), (-1, 0), (0, 0)):
            INK.paint(r, x + dx, y + dy, "Y" if (dx, dy) == (0, -1) else "X", "glow")
    # the crystal keeps a lit edge, so it holds against violet rock
    ys, xs = np.nonzero((r.ramp == "lamp"))
    rows = np.unique(ys)
    for y in rows:
        INK.paint(r, int(xs[ys == y].min()), int(y), "X")
    for y in rows[len(rows) // 2: len(rows) // 2 + 2]:
        INK.paint(r, int(xs[ys == y].min()) + 1, int(y), "Y", "glow")
    for point in ((25.0, -1.0, 7.8), (-25.0, -1.0, 7.0)):
        x, y = spot(point)
        for dy in (-7, 0, 7):
            INK.stamp(r, (x - 1, y + dy - 1), RUNE, only="solid")
    for n, (x, y) in enumerate(ngon(0, -1, 14.6, 6, turn=30)):
        x, y = spot((x, y, (11.0, 9.0, 10.0, 11.0, 9.0, 10.0)[n]))
        for dx, dy, key in ((0, 0, "1"), (-1, 0, "4"), (0, -1, "4"), (1, 0, "1"), (0, 1, "1")):
            if np.hypot(x + dx - RING[0], y + dy - RING[1]) > 11.6:
                INK.paint(r, x + dx, y + dy, key)


def scars(r):
    sq.breach(INK, r, (8, 29))
    sq.breach(INK, r, (59, 25), sq.GASH)
    sq.breach(INK, r, (22, 23), sq.GASH)
    sq.breach(INK, r, (43, 43), sq.SPLIT)
    sq.breach(INK, r, (31, 54), sq.SPLIT)
    for x, y in ((6, 27), (7, 27), (6, 28), (7, 28), (8, 27), (6, 29), (66, 44), (65, 44), (66, 43), (65, 45), (65, 46)):
        INK.paint(r, x, y, "-")


def fires(r, k):
    sq.fire(INK, r, (10, 27), sq.FLAMES[k])
    sq.fire(INK, r, (22, 20), sq.FLAMES[(k + 2) % 3])
    sq.fire(INK, r, (60, 22), sq.LICKS[(k + 1) % 3])
    sq.fire(INK, r, (44, 41), sq.LICKS[k])
    sq.fire(INK, r, (33, 51), sq.LICKS[(k + 2) % 3])


# five pieces, each a jagged outline in sprite pixels; together they cover the whole craft
PIECES = {
    "stern": [(18, 0), (54, 0), (54, 21), (48, 24), (43, 20), (39, 25), (35, 21), (31, 26), (27, 22), (20, 24)],
    "siege": [(0, 0), (18, 0), (20, 24), (25, 30), (22, 34), (25, 39), (22, 44), (24, 49), (22, 73), (0, 73)],
    "shrine": [(54, 0), (73, 0), (73, 73), (50, 73), (48, 49), (50, 43), (47, 38), (50, 32), (47, 27), (54, 21)],
    "core": [(20, 24), (27, 22), (31, 26), (35, 21), (39, 25), (43, 20), (48, 24), (54, 21), (47, 27), (50, 32), (47, 38), (50, 43),
             (48, 49), (44, 47), (40, 51), (36, 47), (31, 51), (27, 48), (24, 49), (22, 44), (25, 39), (22, 34), (25, 30)],
    "gate": [(24, 49), (27, 48), (31, 51), (36, 47), (40, 51), (44, 47), (48, 49), (50, 73), (22, 73)],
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
