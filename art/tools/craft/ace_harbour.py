"""GANNET garrison ace: a needle nose and square canards over a cranked delta with a torpedo float at each tip and twin canted fins. Sixteen headings."""
from forge import Model, SPINE, rect

from craft import navy, squadron as sq

SIZE = (51, 51)
CENTRE = (25.5, 26)
INK = sq.HARBOUR
TIP_X = 16.0
GUNS = {"gun_l": (-4.6, -10.5, 1.4), "gun_r": (4.6, -10.5, 1.4)}
NOZZLES = {"nozzle_l": (-2.8, 17.6, 1.6), "nozzle_r": (2.8, 17.6, 1.6)}
ANCHORS = {**GUNS, **NOZZLES}
LAMPS = {"port": (-TIP_X, -.4, 2.0), "starboard": (TIP_X, -.4, 2.0)}


def model():
    m = Model()
    m.wing([(2.6, -8.4, 13.0, 1.6, 2.0), (7.6, 1.6, 12.6, 1.6, 1.6), (15.4, 5.4, 12.8, 1.4, .9)], "gunmetal", "wing", crest=.42, base=4.0, gain=4.2)
    for s in (1, -1):
        m.loft([(-1.6, TIP_X * s, .2, .9, 1.0), (1.8, TIP_X * s, -.2, 2.4, 2.8), (13.4, TIP_X * s, -.2, 2.4, 2.8), (17.6, TIP_X * s, .4, .9, 1.2)],
               "gunmetal", "float", profile=SPINE, base=3.8, gain=4.2)
    m.wing([(1.8, -13.8, -8.6, 2.4, 1.0), (8.4, -11.8, -8.8, 2.2, .5)], "gunmetal", "canard", crest=.45, base=4.1, gain=3.8)
    m.loft([(-21.6, 0, 1.6, 1.2, 1.4), (-16, 0, 1.6, 2.4, 2.8), (-9, 0, 1.5, 3.0, 3.4), (-1, 0, 1.5, 3.4, 3.8), (8, 0, 1.6, 4.2, 3.8),
            (15.6, 0, 1.6, 3.9, 2.8)], "gunmetal", "body", profile=SPINE, base=4.1, gain=3.8)
    for s in (1, -1):
        m.loft([(14.6, 2.8 * s, 1.6, 1.9, 2.6), (17.8, 2.8 * s, 1.6, 1.6, 2.0)], "steel", "nozzle", profile=SPINE, base=3.2, gain=2.6)
    m.fin(8.4, 16.4, 4.4, 3.0, 5.4, "gunmetal", "fin", cant=.42, sweep=3.0, thick=.9, base=3.6, gain=3.4)
    m.loft([(-12.6, 0, 4.2, .9, .8), (-8, 0, 4.6, 1.7, 2.2), (-2.6, 0, 4.4, .9, .8)], "glass", "canopy", profile=SPINE, base=1.8, gain=2.8,
           layer="canopy", shadow=False, weight=1.6)
    m.paint([(-3, -24), (3, -24), (3, -17.6), (-3, -17.6)], "ochre", "body", shift=-.2)
    m.paint([(8.6, 2.6), (13.4, 5.4), (13.4, 11.8), (8.6, 11.4)], "oxblood", "wingR", "wingL", shift=-.1, mirror=True)
    m.paint([(-6.6, -.6), (-4.2, .8), (-9.4, 7.2), (-7.4, 7.4), (-12.6, 10.6), (-9.8, 8.2), (-11.6, 8.0)], "ochre", "wingL", shift=-.3, weight=1.6)
    m.paint(rect(-18, 5.4, -14, 7.6), "ochre", "float", mirror=True)
    m.paint([(-3.4, 7.0), (3.4, 7.0), (4.2, 15), (-4.2, 15)], "gunmetal", "body", shift=-.6)
    m.paint([(1.2, -7.6), (3.2, -7.6), (3.8, 5.4), (1.6, 5.4)], "oxblood", "body", shift=.2, mirror=True)
    m.paint([(2.2, -9.4), (7.6, -.6), (16.0, 4.6), (16.0, 9.4), (7.6, 7.2), (2.2, -.6)], "ochre", "wingR", "wingL", shift=-1, mirror=True)
    m.paint([(1.4, -15), (9, -12.4), (9, -8), (1.4, -8.6)], "ochre", "canardR", "canardL", shift=-1, mirror=True)
    return m


def finish(r, k):
    heading = k * 22.5
    navy.trim(r, keep=("gunmetal", "ochre"))
    sq.glint(r)
    for name, key in (("port", "O"), ("starboard", "U")):
        x, y = sq.project(LAMPS[name], heading, CENTRE)
        if navy.solid(r, x, y):
            INK.paint(r, x, y, key, "glow")
    for name in NOZZLES:
        x, y = sq.project(NOZZLES[name], heading, CENTRE)
        if 4 < k < 12:
            INK.paint(r, x, y, "O", "glow")
        else:
            INK.paint(r, x, y, "R", "glow")
            if k in (15, 0, 1):
                INK.paint(r, x, y + 1, "P", "glow")
    for name in GUNS:
        x, y, z = GUNS[name]
        INK.barrel(r, sq.project((x * .8, -4, z), heading, CENTRE), sq.project((x, y, z), heading, CENTRE), "d", "b")


def frames():
    return sq.headings(INK, model, SIZE, CENTRE, after=finish)
