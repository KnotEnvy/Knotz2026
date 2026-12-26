"""REAPER bomber, jaws down the screen: a crescent with its horns swept back, two hexagonal engine towers, a forked tail."""
from forge import Model, SPINE, ngon, rect

from craft import navy, squadron as sq

SIZE = (57, 57)
CENTRE = (28.5, 29)
INK = sq.CROWN
HEADING = 180
FACET = [(-1, 0), (-.7, .7), (0, 1), (.7, .7), (1, 0), (.55, -.45), (-.55, -.45)]
TOWER_X = 11.4
CORE = (0, -.6, 11.0)


def model():
    m = Model()
    m.wing([(3.0, -11.0, 6.0, 4.0, 2.6), (11.0, -11.6, 3.0, 4.0, 2.3), (18.4, -7.4, 4.8, 4.0, 1.8), (23.2, 1.0, 10.4, 4.0, 1.2),
            (25.4, 11.6, 14.0, 4.0, .4)], "iron", "crescent", crest=.32, base=1.4, gain=4.2)
    for s in (1, -1):
        m.wing([(1.6, 8.0, 15.4, 4.2, 1.6), (6.4, 11.6, 20.6, 4.2, 1.3), (11.0, 19.4, 24.0, 4.2, .4)], "iron", f"fork{s}",
               crest=.4, base=1.6, gain=4.0, mirror=False) if s > 0 else m.wing(
            [(-11.0, 19.4, 24.0, 4.2, .4), (-6.4, 11.6, 20.6, 4.2, 1.3), (-1.6, 8.0, 15.4, 4.2, 1.6)], "iron", "fork-1",
            crest=.4, base=1.6, gain=4.0, mirror=False)
        m.slab([(2.6 * s, -17.0), (7.6 * s, -14.6), (7.0 * s, -22.0), (4.2 * s, -22.4)], 1.6, 4.6, "ashlar", "jaw", inset=.14, base=2.6, gain=3.4)
        m.slab([(4.2 * s, -22.4), (7.0 * s, -22.0), (1.0 * s, -28.0)], 1.6, 3.6, "ashlar", "fang", inset=.1, base=2.6, gain=3.4)
        m.slab(ngon(TOWER_X * s, -2.6, 5.4, 6, ry=6.4, turn=90), 2.0, 9.6, "iron", "tower", inset=.2, base=1.8, gain=4.4)
        m.slab(ngon(TOWER_X * s, -2.6, 2.9, 6, ry=3.4, turn=90), 9.6, 11.0, "iron", "cap", inset=.16, base=2.4, gain=4)
        m.loft([(3.0, TOWER_X * s, 2.4, 3.0, 4.0), (9.4, TOWER_X * s, 3.0, 2.0, 2.6)], "iron", "exhaust", profile=FACET, base=1.4, gain=4)
    m.loft([(-19.4, 0, 1.8, 3.0, 3.2), (-13.0, 0, 1.2, 4.6, 5.6), (0, 0, 1.2, 4.8, 6.0), (10.0, 0, 2.0, 3.0, 4.4), (15.6, 0, 2.8, 1.0, 2.0)],
           "iron", "body", profile=FACET, base=1.8, gain=4.4)
    m.slab(ngon(0, -.6, 4.6, 6, turn=90), 6.0, 10.0, "iron", "reliquary", inset=.26, base=2.2, gain=4.4)

    m.paint([(3.0, -11.6), (11.0, -12.4), (18.6, -8.2), (24.0, .6), (26.4, 12.4), (24.4, 10.0), (22.0, 2.4), (17.6, -4.8), (11.0, -9.0),
             (3.0, -8.4)], "ashlar", "crescentR", "crescentL", shift=2.6, mirror=True)
    for x in (16.6, 20.2):
        m.paint([(x, -4.0), (x + 1.3, -3.0), (x - 1.4, 5.0), (x - 2.6, 4.2)], "ashlar", "crescentR", "crescentL", shift=1.4, mirror=True)
    m.paint([(-.8, 4.6), (.8, 4.6), (.8, 14.6), (-.8, 14.6)], "ashlar", "body", shift=1.6)
    for y in (6.0, 9.4):
        m.paint([(-4, y), (0, y + 2.0), (4, y), (4, y + 1.2), (0, y + 3.2), (-4, y + 1.2)], "ashlar", "body", shift=1.6)
    m.paint([(-4, -18), (0, -15), (4, -18), (4, -16.4), (0, -13), (-4, -16.4)], "ashlar", "body", shift=2.4)
    m.paint(rect(5.6, -14, 27, 16), "ashlar", "crescentR", "crescentL", shift=1.4, mirror=True)
    for x in (16.6, 20.2):
        m.paint([(x, -4.0), (x + 1.3, -3.0), (x - 1.4, 5.0), (x - 2.6, 4.2)], "iron", "crescentR", "crescentL", level=2, mirror=True)
    return m


def render():
    return sq.render(INK, model(), SIZE, CENTRE, heading=HEADING)


def spot(point):
    return sq.project(point, HEADING, CENTRE)


SLICES = {"gun_dorsal": spot(CORE), "gun_nose": spot((0, -21.0, 3.0)), "nozzle_l": spot((TOWER_X, 9.6, 4.0)), "nozzle_r": spot((-TOWER_X, 9.6, 4.0))}
EYE = [".aaaa.",
       "a0110c",
       "a1YX1c",
       "a1XW1c",
       "a0110b",
       ".cbbb."]
HEX = [".444.",
       "40003",
       "40W03",
       ".333."]


def details(r):
    navy.trim(r, keep=("iron", "ashlar"))
    x, y = spot(CORE)
    INK.stamp(r, (x - 3, y - 3), EYE, only="solid")
    for dx, dy in ((0, -1), (1, -1), (0, 0), (-1, -1)):
        INK.paint(r, x + dx, y + dy, "Y" if (dx, dy) == (0, -1) else "X", "glow")
    for s in (1, -1):
        x, y = spot((TOWER_X * s, -2.6, 11.0))
        INK.stamp(r, (x - 2, y - 2), HEX, only="solid")
        x, y = spot((TOWER_X * s, 9.6, 4.0))
        INK.paint(r, x, y, "X", "glow")
        INK.paint(r, x, y - 1, "W", "glow")
        x, y = spot((3.0 * s, -21.0, 4.6))
        INK.paint(r, x, y, "1")


def damage(r, k):
    sq.breach(INK, r, (35, 26))
    sq.breach(INK, r, (13, 28), sq.GASH)
    sq.breach(INK, r, (26, 14), sq.SPLIT)
    for x, y in ((6, 26), (6, 27), (7, 27), (49, 20), (50, 20), (50, 21), (51, 21)):
        INK.paint(r, x, y, "-")
    sq.fire(INK, r, (36, 24), sq.FLAMES[k])
    sq.fire(INK, r, (14, 25), sq.LICKS[(k + 1) % 3])
    sq.fire(INK, r, (26, 11), sq.LICKS[(k + 2) % 3])


def frames():
    level = render()
    details(level)
    out = [level]
    for k in range(3):
        r = sq.clone(level)
        damage(r, k)
        out.append(r)
    return out
