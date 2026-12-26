"""PELICAN bomber, nose down the screen: slab wing over a fat bomb hull, two engine drums, twin boom tail."""
import forge
from forge import Model, SPINE, rect

SIZE = (51, 49)
BROAD = [(-1, 0), (-.72, .72), (-.3, 1), (.3, 1), (.72, .72), (1, 0), (.6, -.4), (-.6, -.4)]


def model(damaged=False):
    m = Model()
    m.wing([(3, -6, 7.5, 3, 2), (13, -5.4, 6.6, 3.2, 1.7), (23, -3, 4.2, 3.8, .7)],
           "oxblood", "wingE", crest=.38, mirror=False, base=3.0, gain=4.2)
    left = Model()
    left.wing([(3, -6, 7.5, 3, 2), (13, -5.4, 6.6, 3.2, 1.7), (23, -3, 4.2, 3.8, .7)], "oxblood", "wingW", crest=.38, mirror=False, base=3.0, gain=4.2)
    for f in left.faces:
        f.points = f.points * [-1, 1, 1]
    m.faces += left.faces
    for s in (1, -1):
        m.loft([(3, 9.6 * s, 2.6, 1.7, 2.4), (12, 9.4 * s, 2.6, 1.2, 1.8), (19.5, 9.2 * s, 2.8, .8, 1.3)], "oxblood", "boom", profile=SPINE, base=3.1, gain=4)
        m.loft([(-9.5, 9.8 * s, 2.4, 2.5, 3.6), (-7, 9.8 * s, 2.2, 3.4, 4.8), (1.5, 9.8 * s, 2.4, 3.3, 5), (6, 9.7 * s, 2.6, 2.2, 3.4)],
               "steel", "drum", profile=BROAD, base=3.0, gain=4)
        m.fin(14.5, 21, 9.3, 3.6, 4.6, "oxblood", "fin", sweep=1.8, thick=.7, base=2.8, gain=3)
    m.wing([(0, 15.6, 20.2, 3.6, 1), (9.4, 16, 20, 3.6, .8)], "oxblood", "stab", crest=.4, base=3.1, gain=4)
    m.loft([(-19.5, 0, 1.4, 1.6, 2), (-16.5, 0, 1, 3.4, 4), (-9, 0, .6, 4.6, 6.4), (3, 0, .8, 4.5, 6.6), (11, 0, 1.6, 2.8, 4.6), (16.5, 0, 2.6, 1.0, 2)],
           "oxblood", "body", profile=BROAD, base=3.3, gain=4)
    m.loft([(-19, 0, 2, 1.7, 1.8), (-16.6, 0, 2, 3, 3.6), (-14, 0, 2.6, 3.1, 3.9)], "glass", "nose", profile=BROAD, base=2.2, gain=3.4, layer="canopy")
    m.loft([(-10.5, 0, 6.2, 1.2, .8), (-8.6, 0, 6.2, 1.9, 2), (-5.4, 0, 6.4, 1.2, .9)], "glass", "cabin", profile=SPINE, base=1.3, gain=3, layer="canopy", shadow=False)
    m.slab(forge.ngon(0, 5, 2.3, 8), 6, 9, "steel", "dorsal", inset=.3, base=3.4, gain=4)
    m.loft([(5.2, 0, 8, .45, .7), (10.4, 0, 8.6, .45, .7)], "steel", "gun", profile=SPINE, base=1.5, gain=2, weight=1.6)
    m.paint(rect(-9, -15.2, 9, -14), "steel", "body", "nose", shift=.4, layer="hull")
    m.paint([(17, -8), (19.4, -8), (19.4, 9), (17, 9)], "steel", "wingER", "wingWR", shift=1.3, mirror=True)
    m.paint(rect(7.2, -10, 12.6, -8.6), "steel", "drum", level=0, layer="hull", mirror=True)
    m.paint(rect(5, -3.4, 14, -2.2), "amber", "drum", shift=-1.3, mirror=True)
    m.paint([(4, 3.9), (23, 2.2), (23, 3.2), (4, 4.9)], "oxblood", "wingER", "wingWR", shift=-1, layer="hull", weight=1.4, mirror=True)
    m.paint(rect(-6, -4.2, 6, -3.2), "oxblood", "body", shift=-1, layer="hull", weight=1.4)
    if damaged:
        m.cut([(18.4, -9), (17, -4), (19.6, -1.4), (17.4, .4), (19, 3), (16.6, 5), (17.6, 9), (27, 9), (27, -9)], "wingER")
        m.cut([(-19.8, 9), (-19, 3.4), (-16.8, 1.8), (-15.6, 4), (-14, 9)], "wingWR")
        m.paint([(14.6, -7), (18, -7), (18, 9), (15.8, 9), (14.6, 4), (16, 1), (14, -2)], "smoke", "wingER", shift=-2.2, layer="damage")
        m.paint([(-12, -3.4), (-13.6, -1), (-12.4, 2), (-13.4, 5), (-9.4, 6), (-7.4, 2), (-9, -1), (-7.6, -3)], "smoke", "drum", "wingWR", shift=-2.4, layer="damage")
        m.paint([(1, -2), (3.4, -4), (4.6, -1), (4, 1.8), (2.4, 1.2)], "smoke", "body", shift=-2, layer="damage")
    return m


def frames():
    return [forge.render(model(d), SIZE, forge.spin(heading=180), centre=(25.5, 25)) for d in (False, True)]
