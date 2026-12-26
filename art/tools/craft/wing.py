"""BUTCHERBIRD line fighter: a blunt intake nose on a stocky hull, cranked gull wings with a gun in each crank."""
from forge import Model, SPINE, rect

from craft import navy

SIZE = (37, 37)
CENTRE = (18.5, 19)
GUNS = {"gun_l": (-8.8, -11.4, 1.2), "gun_r": (8.8, -11.4, 1.2)}
BREECH = {"gun_l": (-8.8, -7.4, 1.2), "gun_r": (8.8, -7.4, 1.2)}
NOZZLES = {"nozzle": (0, 14.2, 2.0)}
ANCHORS = {**GUNS, **NOZZLES}


def model():
    m = Model()
    m.wing([(2.5, -4.6, 6.6, 2.4, 1.8), (8.8, -8.2, 2.8, .2, 1.5), (15.8, -2.8, 3.8, 1.9, .5)],
           "oxblood", "wing", crest=.34, base=3.6, gain=3.6)
    m.wing([(1, 8.2, 13.0, 2.0, .9), (7.4, 9.8, 12.8, 2.2, .5)], "oxblood", "tail", crest=.45, base=3.4, gain=3.6)
    for x in (-8.8, 8.8):
        m.loft([(-8.4, x, .8, 1.2, 1.4), (-5, x, .8, 1.3, 1.4), (-2.4, x, .6, .7, .8)], "steel", "pod", profile=SPINE, base=3.4, gain=3.0)
    m.loft([(-11.5, 0, 1.6, 3.7, 3.8), (-8, 0, 1.4, 4.2, 4.6), (-2, 0, 1.4, 3.6, 4.4), (5, 0, 1.6, 2.6, 3.4), (12, 0, 1.8, 1.6, 2.2)],
           "oxblood", "body", profile=SPINE, base=3.7, gain=3.2)
    m.loft([(-13.8, 0, 1.6, 3.6, 3.6), (-11.2, 0, 1.6, 4.3, 4.4)], "steel", "cowl", profile=SPINE, base=3.8, gain=3.0)
    m.loft([(11.2, 0, 1.9, 2.0, 2.2), (14.0, 0, 2.0, 1.6, 1.7)], "steel", "nozzle", profile=SPINE, base=3.1, gain=2.6)
    m.loft([(-4.6, 0, 5.2, 1.4, .9), (-1.6, 0, 5.4, 2.2, 2.0), (3.6, 0, 4.8, .9, .8)], "glass", "canopy", profile=SPINE, base=2.0, gain=2.6,
           layer="canopy", shadow=False, weight=1.5)
    m.fin(7.4, 13, 0, 2.6, 3.8, "oxblood", "fin", sweep=2.6, thick=.8, base=3.0, gain=3, mirror=False)
    m.paint([(11.4, -12), (13.6, -12), (13.6, 10), (11.4, 10)], "ivory", "wingR", "wingL", shift=-.4, mirror=True)
    m.paint(rect(-6, -11.6, 6, -10.2), "ivory", "body", "cowl", shift=-.2)
    m.paint(rect(-1.4, -9.8, 1.4, -5.4), "steel", "body", shift=-.9, layer="hull")
    m.paint(rect(-6, 7.8, 6, 9.0), "ivory", "body", shift=-.6)
    m.paint([(8.3, -12), (9.4, -12), (9.4, 10), (8.3, 10)], "oxblood", "wingR", "wingL", shift=-1.2, mirror=True, layer="hull", weight=1.5)
    return navy.deepen(m, .45)


def finish(r, k):
    heading = k * 22.5
    navy.trim(r)
    navy.lift_edges(r)
    navy.glint(r)
    nose_down = 4 < k < 12
    if nose_down:
        x, y = navy.project((0, -13.6, 1.8), heading, CENTRE)
        if k == 8:
            navy.stamp(r, (x - 3, y - 2), [".twwwt.", "t01110t", "t00300g", ".gtttg."])
        elif k in (7, 9):
            navy.stamp(r, (x - 2, y - 2), [".www.", "t010t", "g000g", ".ggg."])
        else:
            navy.stamp(r, (x - 1, y - 1), [".w.", "w0w"], only="solid")
    for name in ("gun_l", "gun_r"):
        navy.barrel(r, navy.project(BREECH[name], heading, CENTRE), navy.project(GUNS[name], heading, CENTRE))
    x, y = navy.project(NOZZLES["nozzle"], heading, CENTRE)
    if nose_down:
        navy.paint(r, x, y, "e", "glow")
    else:
        navy.stamp(r, (x, y), ["H", "e"] if k in (15, 0, 1) else ["H"], layer="glow")
        if k in (15, 0, 1):
            navy.paint(r, x - 1, y, "f", "glow")
            navy.paint(r, x + 1, y, "f", "glow")


def frames():
    return navy.render_headings(model, SIZE, CENTRE, after=finish, banks=navy.BANKS)
