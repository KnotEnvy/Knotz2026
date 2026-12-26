"""SHARD: two forward-curved iron blades, bone along their edges, round a hexagonal core that carries a violet lamp. Sixteen headings."""
from forge import Model, SPINE, ngon, rect

from craft import navy, squadron as sq

SIZE = (37, 37)
CENTRE = (18.5, 19)
INK = sq.CROWN
NOZZLES = {"nozzle": (0, 9.6, 2.0)}
ANCHORS = dict(NOZZLES)
CORE = (0, 1.4, 4.4)


def model():
    m = Model()
    m.wing([(2.4, -2.8, 5.4, 1.2, 1.8), (7.2, -.8, 6.6, 1.2, 1.5), (11.4, -3.8, 4.4, 1.2, 1.3)], "iron", "blade", crest=.36, base=1.4, gain=4.2)
    for s in (1, -1):
        m.slab([(10.6 * s, -3.6), (13.8 * s, -6.0), (11.6 * s, 4.4), (10.0 * s, 4.0)], 1.0, 2.6, "iron", "hook", base=1.6, gain=3.6)
        m.slab([(10.6 * s, -3.6), (13.8 * s, -6.0), (11.0 * s, -14.0)], 1.0, 2.4, "iron", "tip", base=1.8, gain=3.6)
    m.loft([(-10.0, 0, 1.4, .5, .8), (-6.0, 0, 1.0, 1.7, 2.6), (.6, 0, .8, 2.6, 3.4), (6.0, 0, 1.2, 1.6, 2.4), (9.4, 0, 1.6, .9, 1.4)],
           "iron", "body", profile=SPINE, base=1.6, gain=4.2)
    m.slab(ngon(0, 1.4, 3.7, 6), 1.0, 4.4, "iron", "core", inset=.22, base=2.4, gain=4.4)
    for s in (1, -1):
        m.slab([(1.0 * s, 5.4), (3.2 * s, 4.8), (3.8 * s, 13.2)], .6, 1.8, "iron", "barb", base=2.2, gain=3)
    m.paint([(2.2, -3.2), (7.2, -1.2), (11.2, -4.4), (11.0, -2.0), (7.2, 1.4), (2.2, -.8)], "ashlar", "bladeR", "bladeL", shift=2.8, mirror=True)
    m.paint([(11.2, -4.6), (14.4, -6.2), (11.2, -15.0), (10.6, -12.0), (12.0, -6.0)], "ashlar", "tip", "hook", shift=2.8, mirror=True)
    m.paint([(-2, -11), (2, -11), (.6, -5.6), (-.6, -5.6)], "ashlar", "body", shift=2.8)
    m.paint(rect(3.4, -18, 16, 8), "ashlar", "bladeR", "bladeL", "hook", "tip", shift=1.4, mirror=True)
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
    x, y = sq.project(NOZZLES["nozzle"], heading, CENTRE)
    if k in (13, 14, 15, 0, 1, 2, 3):
        INK.paint(r, x, y, "W", "glow")


def frames():
    return sq.headings(INK, model, SIZE, CENTRE, after=finish)
