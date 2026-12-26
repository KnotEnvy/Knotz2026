"""SCYTHE: blades that reach forward and then hook back past a chamfered prow, and a forked tail of bone. Sixteen headings."""
from forge import Model, SPINE, ngon

from craft import navy, squadron as sq

SIZE = (39, 39)
CENTRE = (19.5, 20)
INK = sq.CROWN
GUNS = {"gun_l": (-8.0, -8.6, 2.0), "gun_r": (8.0, -8.6, 2.0)}
NOZZLES = {"nozzle": (0, 9.4, 2.0)}
ANCHORS = {**GUNS, **NOZZLES}
CORE = (0, -2.0, 5.2)
FACET = [(-1, 0), (-.7, .7), (0, 1), (.7, .7), (1, 0), (.55, -.45), (-.55, -.45)]


def model():
    m = Model()
    m.wing([(2.4, -4.4, 4.4, 1.4, 2.0), (8.0, -8.4, -1.2, 1.2, 1.7), (12.4, -6.4, 1.6, 1.2, 1.4), (15.6, 4.2, 9.6, 1.1, .5)],
           "iron", "blade", crest=.36, base=1.4, gain=4.2)
    for s in (1, -1):
        m.slab([(1.0 * s, 5.0), (3.4 * s, 4.6), (5.6 * s, 14.2), (4.4 * s, 14.4)], .8, 2.4, "ashlar", "prong", base=2.8, gain=3.2)
    m.loft([(-14.0, 0, 1.4, .5, .9), (-9.4, 0, .8, 2.4, 3.2), (-1.0, 0, .8, 3.6, 4.4), (5.4, 0, 1.2, 2.6, 3.4), (9.0, 0, 1.8, 1.4, 1.8)],
           "iron", "body", profile=FACET, base=1.4, gain=4.4)
    m.paint([(2.2, -4.8), (8.0, -9.0), (12.6, -7.0), (16.4, 4.4), (14.2, 1.0), (11.8, -4.4), (8.0, -6.2), (2.2, -2.2)],
            "ashlar", "bladeR", "bladeL", shift=2.8, mirror=True)
    m.paint([(-3, -15), (3, -15), (1.2, -8.6), (-1.2, -8.6)], "ashlar", "body", shift=2.8)
    m.paint([(-5, 2.6), (0, 6.4), (5, 2.6), (5, 4.4), (0, 8.2), (-5, 4.4)], "ashlar", "body", shift=2.0)
    m.paint([(2.2, -4.8), (8.0, -9.4), (12.8, -7.4), (16.8, 4.4), (16.2, 10.6), (13.4, 3.4), (11.2, -2.8), (8.0, -4.0), (2.2, -.4)],
            "ashlar", "bladeR", "bladeL", shift=1.4, mirror=True)
    return m


LAMP = [".00.",
        "0YX0",
        "0XW0",
        ".00."]


def finish(r, k):
    heading = k * 22.5
    navy.trim(r, keep=("iron", "ashlar"))
    x, y = sq.project(CORE, heading, CENTRE)
    INK.stamp(r, (x - 2, y - 2), LAMP, layer="glow", only="solid")
    for name in ("gun_l", "gun_r"):
        x, y, z = GUNS[name]
        INK.barrel(r, sq.project((x, y + 3.0, z), heading, CENTRE), sq.project((x, y - 2.4, z), heading, CENTRE), "2", "e")
    x, y = sq.project(NOZZLES["nozzle"], heading, CENTRE)
    if k in (13, 14, 15, 0, 1, 2, 3):
        INK.paint(r, x, y, "W", "glow")


def frames():
    return sq.headings(INK, model, SIZE, CENTRE, after=finish)
