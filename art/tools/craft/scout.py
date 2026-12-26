"""SHRIKE scout: a tailless forward-swept interceptor built round one big intake. Sixteen headings."""
import forge
from forge import Model, SPINE, rect

from craft import navy

SIZE = (33, 33)
CENTRE = (16.5, 17)
ANCHORS = {"nose": (0, -11.4, 1.3), "nozzle": (0, 11.0, 1.6)}


def model():
    m = Model()
    m.wing([(2, -1.5, 7.5, 1, 1.5), (7.5, -4.5, 2.6, 1.6, 1.2), (13.2, -10.5, -5.6, 2.6, .5)], "oxblood", "wing", crest=.36, base=3.1, gain=4.4)
    m.loft([(-9.2, 0, 1.2, 2.7, 2.8), (-6, 0, 1, 3.3, 4), (1, 0, 1, 3.2, 4.4), (7, 0, 1.2, 2.3, 3.2)], "oxblood", "body", profile=SPINE, base=3.3, gain=4)
    m.loft([(-11, 0, 1.3, 2.2, 2.2), (-8.8, 0, 1.2, 2.9, 3)], "steel", "ring", profile=SPINE, base=4.4, gain=3)
    m.loft([(6.6, 0, 1.3, 2.4, 3), (10.6, 0, 1.6, 1.5, 1.8)], "steel", "nozzle", profile=SPINE, base=2.4, gain=3.4)
    m.loft([(-5, 0, 4.6, 1.2, .9), (-2.6, 0, 4.9, 1.5, 1.7), (1.6, 0, 5, .8, .8)], "glass", "canopy", profile=SPINE, base=1.2, gain=3, layer="canopy", shadow=False, weight=1.4)
    m.fin(3.6, 9.4, 4.4, 2, 4.2, "oxblood", "fin", cant=.42, sweep=2.4, thick=.6, base=2.4, gain=3)
    m.paint([(9.6, -12), (11.4, -12), (11.4, 0), (9.6, 0)], "steel", "wingR", "wingL", shift=1.2, mirror=True)
    m.paint(rect(-1.6, -11.4, 1.6, -10.1), "steel", "ring", level=0)
    m.paint([(4, 1.4), (9, -1.6), (9, -.4), (4, 2.6)], "oxblood", "wingR", "wingL", shift=-1.1, layer="hull", weight=1.4, mirror=True)
    return m


def frames():
    return navy.banked(navy.BANKS, lambda k, turn: forge.render(model(), SIZE, turn, centre=CENTRE))
