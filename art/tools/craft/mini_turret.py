"""The gunship's great turret: an armoured house with two braked cannons, sixteen headings."""
import forge
from forge import Model, SPINE, ngon, rect

from craft import navy

SIZE = (43, 43)
CENTRE = (21.5, 22)
PIVOT = (0, 0, 2)
GUNS = {"gun_l": (-3.3, -19.0, 4.2), "gun_r": (3.3, -19.0, 4.2)}
ANCHORS = {**GUNS, "pivot": PIVOT}
HOUSE = [(-4.6, -8.2), (4.6, -8.2), (8.6, -3.6), (8.6, 4.4), (5.2, 8.8), (-5.2, 8.8), (-8.6, 4.4), (-8.6, -3.6)]


def model():
    m = Model()
    m.slab(ngon(0, 0, 9.2, 12, turn=15), 0, 1.8, "steel", "base", inset=.06, base=2.6, gain=3.4)
    m.slab(HOUSE, 1.8, 6.6, "oxblood", "house", inset=.2, base=3.4, gain=4.4)
    m.slab([(-3.6, -4.2), (3.6, -4.2), (4.8, 3.4), (-4.8, 3.4)], 6.6, 8.0, "steel", "lid", inset=.14, base=3.4, gain=4)
    m.slab(rect(-4.2, 7.8, 4.2, 11.6), 2.2, 5.6, "steel", "locker", inset=.12, base=2.8, gain=3.8)
    for x in (-3.3, 3.3):
        m.loft([(-16.4, x, 4.2, 1.8, 2.1), (-7.0, x, 4.0, 2.1, 2.4)], "steel", "barrel", profile=SPINE, base=3.6, gain=3.8, layer="guns", weight=1.4)
        m.loft([(-19.2, x, 4.2, 2.4, 2.6), (-15.8, x, 4.2, 2.4, 2.6)], "steel", "brake", profile=SPINE, base=2.8, gain=3.6, layer="guns")
    m.slab(rect(-5.6, -10.2, 5.6, -6.6), 2.2, 6.2, "steel", "mantlet", inset=.14, base=3.2, gain=3.8)
    m.paint(rect(-10, 4.2, 10, 6.4), "ivory", "house", shift=-.4)
    m.paint([(-1.2, -3.2), (1.2, -3.2), (1.2, 2.4), (-1.2, 2.4)], "oxblood", "lid", shift=.2)
    return navy.deepen(m, .3)


def finish(r, k):
    heading = k * 22.5
    navy.trim(r)
    navy.lift_edges(r)
    x, y = navy.project((2.6, 1.4, 8.2), heading, CENTRE)
    navy.stamp(r, (x - 1, y - 1), ["44", "31"], only="solid")
    x, y = navy.project((-2.6, -1.8, 8.2), heading, CENTRE)
    navy.paint(r, x, y, "c", "canopy")
    navy.paint(r, x + 1, y, "n", "canopy")
    x, y = navy.project((0, 9.8, 5.8), heading, CENTRE)
    navy.paint(r, x, y, "y", "glow")


def frames():
    return navy.render_headings(model, SIZE, CENTRE, after=finish)
