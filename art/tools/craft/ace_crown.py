"""GLAIVE: a leaf-shaped spear head on a long neck, hooked canards and a delta whose trailing edge is cut into teeth. Sixteen headings."""
from forge import Model, SPINE

from craft import navy, squadron as sq

SIZE = (51, 51)
CENTRE = (25.5, 26)
INK = sq.CROWN
GUNS = {"gun_l": (-4.6, -9.0, 2.0), "gun_r": (4.6, -9.0, 2.0)}
NOZZLES = {"nozzle_l": (-2.6, 17.0, 2.0), "nozzle_r": (2.6, 17.0, 2.0)}
ANCHORS = {**GUNS, **NOZZLES}
CORE = (0, 2.0, 5.8)
FACET = [(-1, 0), (-.7, .7), (0, 1), (.7, .7), (1, 0), (.55, -.45), (-.55, -.45)]


def model():
    m = Model()
    m.wing([(2.6, -7.6, 11.0, 1.2, 2.0), (7.4, -1.8, 15.6, 1.2, 1.6), (7.9, -1.2, 8.6, 1.2, 1.5), (12.6, 4.2, 15.4, 1.2, 1.2),
            (13.1, 4.8, 9.6, 1.2, 1.1), (18.6, 11.0, 16.6, 1.2, .4)], "iron", "delta", crest=.34, base=1.3, gain=4.2)
    m.wing([(1.6, -10.8, -6.6, 2.2, 1.1), (6.8, -9.4, -6.4, 2.2, .8), (8.6, -13.6, -11.0, 2.2, .4)], "iron", "canard",
           crest=.42, base=2.4, gain=4.0)
    for s in (1, -1):
        m.loft([(9.0, 2.6 * s, 1.0, 2.0, 2.8), (17.4, 2.6 * s, 1.4, 1.6, 2.2)], "iron", "engine", profile=FACET, base=1.2, gain=4)
    m.loft([(-21.0, 0, 1.8, .5, .8), (-16.6, 0, 1.4, 3.4, 2.2), (-13.0, 0, 1.6, 1.3, 2.0), (-8.0, 0, 1.2, 2.4, 3.4), (2.0, 0, 1.0, 3.6, 4.8),
            (11.0, 0, 1.4, 2.6, 3.6), (14.6, 0, 1.8, 1.2, 1.8)], "iron", "body", profile=FACET, base=1.4, gain=4.4)
    m.paint([(2.4, -8.2), (7.6, -2.4), (12.8, 3.6), (18.8, 10.6), (19, 13.0), (12.6, 6.6), (7.4, .8), (2.4, -5.4)],
            "ashlar", "deltaR", "deltaL", shift=2.8, mirror=True)
    for x in (6.0, 11.0):
        m.paint([(x, x * .7 + 1.0), (x + 1.3, x * .7 + 1.6), (x - .4, x * .5 + 9.4), (x - 1.6, x * .5 + 8.8)], "ashlar", "deltaR", "deltaL",
                shift=1.4, mirror=True)
    m.paint([(-5, -22), (5, -22), (3.6, -16.4), (.8, -13.6), (-.8, -13.6), (-3.6, -16.4)], "ashlar", "body", shift=2.8)
    m.paint([(6.4, -10.2), (9.6, -14.6), (10, -10), (7, -8)], "ashlar", "canardR", "canardL", shift=2.8, mirror=True)
    m.paint([(-.7, -13.6), (.7, -13.6), (.7, -3), (-.7, -3)], "ashlar", "body", shift=2.0)
    m.paint([(-4, 8.4), (0, 11.6), (4, 8.4), (4, 10.2), (0, 13.6), (-4, 10.2)], "ashlar", "body", shift=2.0)
    m.paint([(2.2, -9.0), (7.6, -2.8), (12.8, 3.2), (19.2, 10.4), (19.4, 17), (13.0, 9.4), (8.0, 6.0), (2.2, 1.0)],
            "ashlar", "deltaR", "deltaL", shift=1.4, mirror=True)
    return m


LAMP = [".00.",
        "0YX0",
        "0XW0",
        ".00."]


def finish(r, k):
    heading = k * 22.5
    navy.trim(r, keep=("iron",))
    x, y = sq.project(CORE, heading, CENTRE)
    INK.stamp(r, (x - 2, y - 2), LAMP, layer="glow", only="solid")
    for name in ("gun_l", "gun_r"):
        x, y, z = GUNS[name]
        INK.barrel(r, sq.project((x * .8, -4, z), heading, CENTRE), sq.project((x, y - 1.0, z), heading, CENTRE), "2", "e")
    for name in NOZZLES:
        x, y = sq.project(NOZZLES[name], heading, CENTRE)
        if k in (13, 14, 15, 0, 1, 2, 3):
            INK.paint(r, x, y, "W", "glow")


def frames():
    return sq.headings(INK, model, SIZE, CENTRE, after=finish)
