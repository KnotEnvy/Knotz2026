"""STILETTO ace: a needle nose with canards running back into one great delta, bone tips and a viper's-eye mark."""
import forge
from forge import Model, SPINE, rect

from craft import navy

SIZE = (45, 45)
CENTRE = (22.5, 23)
GUNS = {"gun_l": (-4.6, -10.5, 1.4), "gun_r": (4.6, -10.5, 1.4)}
BREECH = {"gun_l": (-4.2, -4, 1.4), "gun_r": (4.2, -4, 1.4)}
NOZZLES = {"nozzle_l": (-2.6, 17.4, 1.6), "nozzle_r": (2.6, 17.4, 1.6)}
ANCHORS = {**GUNS, **NOZZLES}


def model():
    m = Model()
    m.wing([(2.6, -6.0, 13.6, 1.6, 1.8), (9.0, 2.0, 12.4, 1.6, 1.2), (18.6, 11.0, 15.6, 1.2, .4)],
           "oxblood", "wing", crest=.46, base=3.6, gain=3.8)
    m.wing([(1.8, -12.6, -7.2, 2.2, .9), (8.4, -7.4, -5.4, 2.0, .3)], "oxblood", "canard", crest=.45, base=3.6, gain=3.6)
    m.loft([(-22.6, 0, 1.6, .7, .9), (-16, 0, 1.6, 1.7, 2.0), (-9, 0, 1.5, 2.6, 3.0), (-1, 0, 1.5, 3.4, 3.8), (8, 0, 1.6, 4.0, 3.6),
            (15.6, 0, 1.6, 3.8, 2.8)], "oxblood", "body", profile=SPINE, base=3.7, gain=3.4)
    for s in (1, -1):
        m.loft([(3.0, 3.9 * s, 1.4, 1.0, 2.0), (8.5, 4.2 * s, 1.4, 1.4, 2.6), (15.2, 3.0 * s, 1.5, 1.5, 2.4)], "steel", "duct",
               profile=SPINE, base=2.6, gain=2.8)
        m.loft([(14.6, 2.6 * s, 1.6, 1.6, 2.0), (17.4, 2.6 * s, 1.6, 1.3, 1.5)], "steel", "nozzle", profile=SPINE, base=3.0, gain=2.8)
    m.loft([(-12.4, 0, 4.2, .9, .8), (-8, 0, 4.6, 1.7, 2.2), (-3.0, 0, 4.4, .9, .8)], "glass", "canopy", profile=SPINE, base=2.0, gain=2.6,
           layer="canopy", shadow=False, weight=1.6)
    m.fin(7.6, 13.8, 6.4, 2.6, 4.6, "oxblood", "fin", cant=.34, sweep=3.2, thick=.6, base=2.8, gain=3)

    m.paint([(-3, -24), (3, -24), (3, -18.4), (-3, -18.4)], "ivory", "body", shift=.2)
    m.paint([(12.2, -2), (22, -2), (22, 20), (12.2, 20)], "ivory", "wingR", "wingL", shift=-.3, mirror=True)
    m.paint([(5.6, -8), (10, -8), (10, -4), (5.6, -4)], "ivory", "canardR", "canardL", shift=-.3, mirror=True)
    m.paint([(-.7, 3.5), (.7, 3.5), (.7, 10), (-.7, 10)], "ivory", "body", shift=-.6, weight=1.5)
    m.paint([(-8.2, 1.2), (-5.4, 6.4), (-8.2, 11.4), (-11, 6.4)], "ivory", "wingL", shift=-.2, weight=1.4)
    m.paint([(-8.2, 3.8), (-6.8, 6.4), (-8.2, 8.8), (-9.6, 6.4)], "amber", "wingL", level=3, weight=2.0)
    m.paint([(5.6, 7.2), (11.4, 7.2), (11.4, 8.4), (5.6, 8.4)], "steel", "wingR", shift=.2, weight=1.4)
    m.paint([(5.6, 9.8), (11.4, 9.8), (11.4, 11), (5.6, 11)], "steel", "wingR", shift=.2, weight=1.4)
    return navy.deepen(m, .55)


def finish(r, k):
    heading = k * 22.5
    navy.trim(r, keep=("ivory",))
    x, y = navy.project((-8.2, 6.4, 2.6), heading, CENTRE)
    if navy.solid(r, x, y) and r.ramp[y, x] == "amber":
        navy.paint(r, x, y, "1", "markings")
    navy.lift_edges(r)
    navy.glint(r)
    for name in ("gun_l", "gun_r"):
        navy.barrel(r, navy.project(BREECH[name], heading, CENTRE), navy.project(GUNS[name], heading, CENTRE))
    for name in ("nozzle_l", "nozzle_r"):
        x, y = navy.project(NOZZLES[name], heading, CENTRE)
        if 4 < k < 12:
            navy.paint(r, x, y, "e", "glow")
        else:
            navy.paint(r, x, y, "H", "glow")
            if k in (15, 0, 1):
                navy.paint(r, x, y + 1, "e", "glow")


def frames():
    return navy.render_headings(model, SIZE, CENTRE, after=finish)
