"""Twin-gun deck turret for the gunboat's forward ring. Sixteen headings."""
import forge
from forge import Model, SPINE, rect

SIZE = (29, 29)


def model():
    m = Model()
    m.slab(forge.ngon(0, 0, 4.8, 8, turn=22.5), 0, 1.4, "steel", "base", base=2, gain=3)
    house = [(-2.6, -5), (2.6, -5), (4.8, -2), (4.8, 3), (2.8, 5.4), (-2.8, 5.4), (-4.8, 3), (-4.8, -2)]
    m.slab(house, 1.4, 5.6, "steel", "house", inset=.22, base=4.2, gain=4)
    for x in (-1.6, 1.6):
        m.loft([(-12.4, x, 3, .5, 1), (-3.5, x, 2.8, .75, 1.3)], "steel", "gun", profile=SPINE, base=4.4, gain=3, weight=2.2, layer="guns")
        m.loft([(-12.8, x, 2.8, .8, 1.5), (-11.2, x, 2.8, .7, 1.4)], "steel", "muzzle", profile=SPINE, base=1.2, gain=2, weight=1.6, layer="guns")
    m.slab(rect(-6, .2, 6, 1.7), 2.4, 4, "steel", "ears", base=3, gain=3, weight=1.2)
    m.slab(rect(.7, 1.2, 3, 3.6), 5.6, 7, "oxblood", "hatch", inset=.15, base=3.2, gain=3)
    m.paint(rect(-3.6, -2.6, 3.6, -1.4), "oxblood", "house", shift=-.4, weight=1.4)
    return m


def frames():
    return [forge.render(model(), SIZE, forge.spin(heading=k * 22.5), centre=(14.5, 16)) for k in range(16)]
