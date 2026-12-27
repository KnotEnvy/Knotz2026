"""PETREL garrison scout: a floatplane whose forward-swept wings end in two fat floats that jut ahead like a fork. Sixteen headings."""
from forge import Model, SPINE, rect

from craft import navy, squadron as sq

SIZE = (37, 37)
CENTRE = (18.5, 19)
INK = sq.HARBOUR
FLOAT_X = 10.6
LAMPS = {"port": (-FLOAT_X, -10.0, 3.0), "starboard": (FLOAT_X, -10.0, 3.0)}
NOZZLES = {"nozzle": (0, 11.4, 1.8)}
ANCHORS = {"nose": (0, -11.2, 2.4), **NOZZLES}


def model():
    m = Model()
    m.wing([(2.4, -2.8, 6.6, 1.8, 1.4), (7.0, -3.8, 4.0, 1.8, 1.2), (10.4, -5.4, 2.2, 1.8, 1.0)], "gunmetal", "wing", crest=.36, base=3.3, gain=4.4)
    for s in (1, -1):
        m.loft([(-12.4, FLOAT_X * s, 1.2, 1.1, 1.2), (-9.4, FLOAT_X * s, .6, 2.7, 3.4), (-1.4, FLOAT_X * s, .6, 2.8, 3.4), (3.6, FLOAT_X * s, 1.2, 1.4, 1.8)],
               "gunmetal", "float", profile=SPINE, base=3.5, gain=4.2)
    m.loft([(-9.6, 0, 1.4, 2.2, 2.6), (-6, 0, .8, 3.1, 4.0), (1, 0, .8, 2.9, 4.0), (7.6, 0, 1.4, 1.7, 2.4), (11.2, 0, 1.6, 1.2, 1.6)],
           "gunmetal", "body", profile=SPINE, base=3.4, gain=4.2)
    m.loft([(-11.0, 0, 1.4, 2.0, 2.2), (-9.0, 0, 1.2, 2.5, 3.0)], "steel", "cowl", profile=SPINE, base=3.6, gain=3)
    m.loft([(-4.8, 0, 4.4, 1.0, .9), (-2.4, 0, 4.7, 1.5, 1.7), (1.4, 0, 4.6, .8, .8)], "glass", "canopy", profile=SPINE, base=1.4, gain=3,
           layer="canopy", shadow=False, weight=1.4)
    m.fin(6.0, 11.4, 2.2, 2.0, 4.4, "gunmetal", "tail", cant=.55, sweep=2.4, thick=.8, base=3.2, gain=3)
    m.paint([(3.0, -1.6), (6.4, -2.4), (6.4, 3.4), (3.0, 5.0)], "oxblood", "wingR", "wingL", shift=-.2, mirror=True)
    m.paint(rect(FLOAT_X - 3.4, -8.2, FLOAT_X + 3.4, -5.8), "ochre", "float", mirror=True)
    m.paint([(-3.6, 5.4), (0, 2.8), (3.6, 5.4), (3.6, 7.4), (0, 4.8), (-3.6, 7.4)], "ochre", "body", shift=-.4)
    m.paint(rect(-3.6, -8.8, 3.6, -7.2), "oxblood", "body", shift=.3)
    m.paint(rect(2.4, -8, 9.0, 9), "ochre", "wingR", "wingL", shift=-1, mirror=True)
    return m


def finish(r, k):
    heading = k * 22.5
    navy.trim(r, keep=("gunmetal",))
    sq.glint(r)
    if 6 <= k <= 10:
        x, y = sq.project((0, -11.2, 2.4), heading, CENTRE)
        INK.centred(r, (x, y), [".eee.", "eaaac", "ca0ac", ".ccc."] if k == 8 else [".ee.", "ea0c", ".cc."])
    for name, key in (("port", "O"), ("starboard", "U")):
        x, y = sq.project(LAMPS[name], heading, CENTRE)
        if navy.solid(r, x, y):
            INK.paint(r, x, y, key, "glow")
    x, y = sq.project(NOZZLES["nozzle"], heading, CENTRE)
    if k in (13, 14, 15, 0, 1, 2, 3):
        INK.paint(r, x, y, "R", "glow")
        if k in (15, 0, 1):
            INK.paint(r, x, y + 1, "P", "glow")


def frames():
    return sq.headings(INK, model, SIZE, CENTRE, after=finish)
