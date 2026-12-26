"""OSSUARY carrier, tusks down the screen: a hexagonal iron ring round an open well where the drones hang in their niches."""
import numpy as np

from forge import Model, ngon, rect

from craft import navy, squadron as sq

SIZE = (67, 63)
CENTRE = (33.5, 31)
INK = sq.CROWN
HEADING = 180
LEVELS = 4
LEVEL_MS = 220
FACET = [(-1, 0), (-.7, .7), (0, 1), (.7, .7), (1, 0), (.55, -.45), (-.55, -.45)]
OUTER = np.array([(-13.0, -20.0), (13.0, -20.0), (27.0, 0.0), (15.0, 19.0), (-15.0, 19.0), (-27.0, 0.0)])
INNER = np.array([(-7.6, -11.6), (7.6, -11.6), (15.6, 0.0), (8.6, 11.0), (-8.6, 11.0), (-15.6, 0.0)])


def model():
    m = Model()
    m.slab(INNER * 1.08, 0.0, 1.0, "iron", "floor", base=0.0, gain=1.0)
    for i in range(6):
        j = (i + 1) % 6
        quad = [OUTER[i], OUTER[j], INNER[j], INNER[i]]
        m.slab(quad, 1.0, 6.6, "iron", f"wall{i}", inset=.1, base=1.8, gain=4.4)
    for x, y in OUTER:
        m.slab(ngon(x * .94, y * .94, 4.4, 6), 1.0, 10.4, "iron", "pier", inset=.24, base=2.0, gain=4.4)
    for s in (1, -1):
        m.slab([(7.0 * s, -18.0), (16.0 * s, -18.0), (13.4 * s, -26.4), (7.4 * s, -25.0)], 2.0, 6.0, "ashlar", "tusk", inset=.12, base=2.6, gain=3.4)
        m.slab([(7.4 * s, -25.0), (13.4 * s, -26.4), (2.0 * s, -31.0)], 2.0, 4.6, "ashlar", "tuskTip", inset=.12, base=2.6, gain=3.4)
        m.loft([(16.0, 8.6 * s, 1.0, 4.4, 5.4), (23.4, 8.6 * s, 1.6, 2.6, 3.2)], "iron", "thruster", profile=FACET, base=1.6, gain=4.2)
    for i in (0, 1, 2, 3, 4, 5):
        j = (i + 1) % 6
        a, b = OUTER[i], OUTER[j]
        inward = -(a + b) / 2 / np.linalg.norm((a + b) / 2)
        run = [a + (b - a) * .18, a + (b - a) * .82]
        m.paint([run[0], run[1], run[1] + inward * 1.9, run[0] + inward * 1.9], "ashlar", f"wall{i}", shift=2.6)
    # brightest toward the light, at the screen's upper left
    for i, lit in enumerate((0.0, .8, 2.0, 1.4, .6, -.4)):
        m.paint(rect(-30, -30, 30, 30), "ashlar", f"wall{i}", shift=lit)
    return m


def render():
    return sq.render(INK, model(), SIZE, CENTRE, heading=HEADING)


def spot(point):
    return sq.project(point, HEADING, CENTRE)


SLICES = {"bay": spot((0, 0, 4)), "gun_l": spot((8.6, -22.0, 5.0)), "gun_r": spot((-8.6, -22.0, 5.0)),
          "nozzle_l": spot((8.6, 23.4, 3.0)), "nozzle_r": spot((-8.6, 23.4, 3.0))}
DRONE = ["e.......c",
         "de.....cb",
         "dde...ccb",
         ".3de.cc2.",
         "..3eXc2..",
         "...4X2...",
         "....e...."]
LANTERN = [".ee.",
           "e00c",
           "e00c",
           ".cc."]


def details(r, k):
    navy.trim(r, keep=("iron", "ashlar"))
    cx, cy = spot((0, 0, 2))
    # hexagonal tiles in the well, the chains, then three drones hung from them
    for y in range(cy - 14, cy + 14):
        for x in range(cx - 17, cx + 18):
            if r.part[y, x] == "floor" and r.ramp[y, x] == "iron":
                row = y // 4
                INK.paint(r, x, y, "1" if y % 4 == 0 or (x + row * 3) % 6 == 0 else "0")
    for dx, dy in ((-8, -3), (8, -3), (0, 4)):
        for y in range(cy - 12, cy + dy - 3):
            INK.paint(r, cx + dx, y, "3" if y % 2 else "1")
        INK.stamp(r, (cx + dx - 4, cy + dy - 3), DRONE)
    for i, (x, y) in enumerate(OUTER * .94):
        x, y = spot((x, y, 10.4))
        INK.stamp(r, (x - 2, y - 2), LANTERN, only="solid")
        # the lamps breathe round the ring
        lit = (i - k * 6 // LEVELS) % 6
        for dx, dy, key in ((0, 0, "X"), (-1, 0, "X"), (0, -1, "X"), (-1, -1, "Y")):
            INK.paint(r, x + dx, y + dy, key if lit < 2 else "W" if key == "Y" else "V", "glow")
    for s in (1, -1):
        x, y = spot((8.6 * s, 23.4, 3.0))
        INK.paint(r, x, y, "X", "glow")
        INK.paint(r, x - 1, y, "W", "glow")


def damage(r, k):
    sq.breach(INK, r, (12, 22))
    sq.breach(INK, r, (46, 34), sq.GASH)
    sq.breach(INK, r, (30, 46), sq.SPLIT)
    sq.breach(INK, r, (44, 13), sq.GASH)
    for x, y in ((6, 27), (7, 27), (6, 28), (7, 28), (8, 28), (52, 44), (53, 43), (52, 43), (51, 45), (52, 45)):
        INK.paint(r, x, y, "-")
    sq.fire(INK, r, (13, 19), sq.FLAMES[k])
    sq.fire(INK, r, (46, 31), sq.FLAMES[(k + 1) % 3])
    sq.fire(INK, r, (31, 43), sq.LICKS[(k + 2) % 3])
    sq.fire(INK, r, (45, 10), sq.LICKS[k])


def frames():
    base = render()
    out = []
    for k in range(LEVELS):
        r = sq.clone(base)
        details(r, k)
        out.append(r)
    for k in range(3):
        r = sq.clone(base)
        details(r, k * 3)
        damage(r, k)
        out.append(r)
    return out
