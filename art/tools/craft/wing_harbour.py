"""CORMORANT garrison fighter: two long floats carry the guns under a broad square wing, a round radial nose between them. Sixteen headings."""
from forge import Model, SPINE, ngon, rect

from craft import navy, squadron as sq

SIZE = (37, 37)
CENTRE = (18.5, 19)
INK = sq.HARBOUR
FLOAT_X = 9.0
GUNS = {"gun_l": (-8.8, -11.4, 1.2), "gun_r": (8.8, -11.4, 1.2)}
NOZZLES = {"nozzle": (0, 14.2, 2.0)}
ANCHORS = {**GUNS, **NOZZLES}
LAMPS = {"port": (-15.4, -.6, 3.4), "starboard": (15.4, -.6, 3.4)}
ROUND = [(-1, 0), (-.82, .62), (-.34, 1), (.34, 1), (.82, .62), (1, 0), (.62, -.45), (-.62, -.45)]


def model():
    m = Model()
    for s in (1, -1):
        m.loft([(-11.6, FLOAT_X * s, -1.0, 1.0, 1.2), (-9.0, FLOAT_X * s, -1.4, 2.5, 3.0), (4.0, FLOAT_X * s, -1.4, 2.6, 3.0), (9.6, FLOAT_X * s, -.6, 1.0, 1.4)],
               "gunmetal", "float", profile=SPINE, base=3.2, gain=4.2)
    m.wing([(2.6, -5.4, 4.6, 2.6, 1.6), (9.0, -5.6, 4.2, 2.6, 1.3), (15.4, -3.8, 2.8, 2.8, .7)], "gunmetal", "wing", crest=.34, base=3.4, gain=4.0)
    m.wing([(1.2, 8.4, 13.0, 2.2, .9), (7.6, 9.6, 12.6, 2.4, .5)], "gunmetal", "tail", crest=.45, base=3.3, gain=3.6)
    m.loft([(-11.0, 0, 1.0, 3.5, 3.6), (-7.0, 0, .8, 3.8, 4.6), (1.0, 0, 1.0, 3.0, 4.2), (8.4, 0, 1.6, 2.0, 3.0), (13.4, 0, 2.0, 1.2, 1.7)],
           "gunmetal", "body", profile=ROUND, base=3.4, gain=4.0)
    m.loft([(-13.4, 0, 1.2, 3.3, 3.4), (-10.8, 0, 1.0, 3.9, 4.2)], "steel", "cowl", profile=ROUND, base=3.6, gain=3.2)
    m.loft([(-3.8, 0, 4.4, 1.3, .9), (-.8, 0, 4.6, 2.0, 2.0), (3.6, 0, 4.2, .9, .8)], "glass", "canopy", profile=SPINE, base=1.6, gain=2.8,
           layer="canopy", shadow=False, weight=1.5)
    m.fin(7.8, 13.4, 0, 3.0, 4.6, "gunmetal", "fin", sweep=2.8, thick=.9, base=3.2, gain=3, mirror=False)
    m.paint([(3.4, -5.6), (6.4, -5.8), (6.4, 4.8), (3.4, 4.9)], "oxblood", "wingR", "wingL", shift=-.1, mirror=True)
    m.paint([(11.6, -7), (14.0, -7), (14.0, 6), (11.6, 6)], "ochre", "wingR", "wingL", shift=-.5, mirror=True)
    m.paint(rect(-6, -10.8, 6, -9.0), "oxblood", "body", shift=.2)
    m.paint(rect(-8, 10.0, 8, 11.6), "ochre", "tail", shift=-.6)
    m.paint(rect(-12, -9.2, -6, -7.4), "steel", "float", shift=.6, mirror=True)
    m.paint(rect(4.6, -9, 16, 7), "gunmetal", "wingR", "wingL", shift=2, mirror=True)
    m.paint([(11.6, -7), (14.0, -7), (14.0, 6), (11.6, 6)], "ochre", "wingR", "wingL", shift=-.5, mirror=True)
    return m


def finish(r, k):
    heading = k * 22.5
    navy.trim(r, keep=("gunmetal",))
    sq.glint(r)
    if 5 <= k <= 11:
        x, y = sq.project((0, -13.4, 2.6), heading, CENTRE)
        INK.centred(r, (x, y), [".dddd.", "daaaac", "daeeac", "caaaac", ".cccc."] if k in (7, 8, 9) else [".dd.", "daac", ".cc."], only="solid")
    for name in ("gun_l", "gun_r"):
        x, y, z = GUNS[name]
        INK.barrel(r, sq.project((x, y + 3.4, z), heading, CENTRE), sq.project((x, y - 1.6, z), heading, CENTRE), "d", "b")
    for name, key in (("port", "O"), ("starboard", "U")):
        x, y = sq.project(LAMPS[name], heading, CENTRE)
        if navy.solid(r, x, y):
            INK.paint(r, x, y, key, "glow")
    x, y = sq.project(NOZZLES["nozzle"], heading, CENTRE)
    if k in (13, 14, 15, 0, 1, 2, 3):
        INK.paint(r, x, y, "R", "glow")
        if k in (15, 0, 1):
            INK.paint(r, x - 1, y, "P", "glow")
            INK.paint(r, x + 1, y, "P", "glow")


def frames():
    return sq.headings(INK, model, SIZE, CENTRE, after=finish)
