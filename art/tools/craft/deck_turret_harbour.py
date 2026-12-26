"""The tug's gun: a low round drum with twin long barrels, ochre collar and a sodium sight. Sixteen headings."""
import forge
from forge import Model, SPINE, ngon, rect

from craft import squadron as sq

SIZE = (41, 41)
CENTRE = (20.5, 22)
INK = sq.HARBOUR


def model():
    m = Model()
    m.slab(ngon(0, .6, 6.8, 10, turn=18), 0, 1.6, "steel", "base", base=1.2, gain=2.4)
    m.slab(ngon(0, 1.0, 6.2, 8, turn=22.5), 1.6, 6.8, "gunmetal", "house", inset=.3, base=4.2, gain=4.4)
    for x in (-2.5, 2.5):
        m.loft([(-16.4, x, 3.4, 1.0, 1.5), (-5, x, 3.2, 1.2, 1.8)], "steel", "gun", profile=SPINE, base=4.2, gain=3, weight=2.6, layer="guns")
        m.loft([(-17.4, x, 3.2, 1.3, 1.9), (-15, x, 3.2, 1.3, 1.9)], "steel", "muzzle", profile=SPINE, base=1.0, gain=1.6, weight=2, layer="guns")
    m.slab(rect(-4.8, -7.0, 4.8, -3.6), 1.6, 5.4, "gunmetal", "mantlet", inset=.16, base=3.0, gain=4)
    m.paint([(-8, 3.0), (8, 3.0), (8, 5.0), (-8, 5.0)], "ochre", "house", shift=-.3, weight=1.6)
    m.paint([(-1.4, -3.0), (1.4, -3.0), (1.4, 1.6), (-1.4, 1.6)], "oxblood", "house", shift=.4, weight=1.6)
    m.paint(rect(-8, -3, 8, 9), "ochre", "house", shift=-1)
    return m


def frames():
    out = []
    for k in range(16):
        r = forge.render(model(), SIZE, forge.spin(heading=k * 22.5), centre=CENTRE)
        INK.edge(r)
        x, y = sq.project((2.8, .2, 6.9), k * 22.5, CENTRE)
        INK.paint(r, x, y, "J", "glow")
        out.append(r)
    return out
