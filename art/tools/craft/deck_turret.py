"""Twin-gun deck turret for the gunboat's forward ring: pale armoured roof, black gun slots, bone barrels. Sixteen headings."""
import forge
from forge import Model, SPINE, rect

SIZE = (41, 41)
CENTRE = (20.5, 22)


def model():
    m = Model()
    m.slab(forge.ngon(0, .6, 6.6, 8, turn=22.5), 0, 1.6, "steel", "base", base=1.2, gain=2.4)
    house = [(-4, -6.4), (4, -6.4), (6.8, -2.6), (6.8, 4), (4.2, 7.4), (-4.2, 7.4), (-6.8, 4), (-6.8, -2.6)]
    m.slab(house, 1.6, 6.8, "ivory", "house", inset=.2, side_ramp="steel", base=3.5, gain=3.2)
    for x in (-2.5, 2.5):
        m.loft([(-16.4, x, 3.4, .85, 1.5), (-5, x, 3.2, 1.05, 1.8)], "ivory", "gun", profile=SPINE, base=4.2, gain=3, weight=2.6, layer="guns")
        m.loft([(-17.2, x, 3.2, 1.2, 1.9), (-15, x, 3.2, 1.2, 1.9)], "steel", "muzzle", profile=SPINE, base=.8, gain=1.6, weight=2, layer="guns")
        m.paint(rect(x - 1.5, -8, x + 1.5, -3.2), "steel", "house", level=0, weight=1.6)
    m.paint(rect(-7, 1.6, 7, 3.2), "oxblood", "house", level=3, weight=1.6)
    m.slab(rect(-1.4, -1.6, 1.4, .8), 6.8, 7.8, "steel", "hatch", inset=.15, base=2.2, gain=3)
    return m


def frames():
    return [forge.render(model(), SIZE, forge.spin(heading=k * 22.5), centre=CENTRE) for k in range(16)]
