"""KESTREL, the player's balanced striker: falcon wing with cranked wrists, slate head, banded fan tail."""
import forge
from forge import Model, SPINE, rect

SIZE = (51, 51)
BANKS = (-48, -32, -16, 0, 16, 32, 48)
WING = [(3, -2.5, 10, 1.2, 1.4), (11, -8, 6.8, 2.7, 1.4), (16.5, -3.5, 7.8, 2.0, 1.1), (22.8, 9.8, 13.4, -.6, .3)]


def model():
    m = Model()
    m.wing(WING, "ivory", "wing", crest=.34, base=3.8, gain=4.2)
    m.wing([(4, 12, 18, 1.2, .6), (12.2, 18, 23.4, .6, .5)], "ivory", "tail", crest=.45, base=3.6, gain=4.2)
    for s in (1, -1):
        cowl = [(-1, 0), (-.5, 1), (1.05, 1), (1.05, -.5), (-.5, -.5)]
        cowl = [(-x * s, z) for x, z in cowl]
        m.loft([(-6.5, 5.6 * s, 1, 2.0, 2.4), (-2, 5.4 * s, 1, 2.6, 3.4), (7, 4.5 * s, 1, 2.6, 3.4), (15, 3.4 * s, 1, 2.1, 2.6)],
               "ivory", "cowl", profile=cowl, base=3.5, gain=4)
        m.loft([(14.6, 3.3 * s, 1.1, 2.1, 2.7), (17.3, 3.3 * s, 1.2, 2.2, 2.6), (20.8, 3.1 * s, 1.3, 1.5, 1.6)],
               "steel", "nozzle", profile=SPINE, base=2.7, gain=4)
        m.loft([(-13, 11 * s, 2.6, .6, .8), (-3, 11 * s, 2.8, .8, 1.3)], "steel", "cannon", base=3.0, gain=4, weight=1.4)
    m.loft([(-24.5, 0, 1.6, .5, .6), (-21, 0, 1.5, 1.6, 1.5), (-15, 0, 1.3, 3.2, 2.6), (-7, 0, 1.2, 3.8, 4.0), (2, 0, 1.4, 2.7, 5),
            (12, 0, 1.6, 1.8, 4), (19, 0, 1.6, .6, 1.8)], "ivory", "body", profile=SPINE, base=3.9, gain=4)
    m.loft([(-15.5, 0, 3.2, .9, .7), (-12, 0, 3.4, 1.9, 2.6), (-6.5, 0, 4.4, 1.9, 3.2), (-1.4, 0, 5.2, .9, 1.2)],
           "glass", "canopy", profile=[(-1, 0), (-.5, 1), (.85, 1), (1, 0)], base=1.75, gain=2.7, layer="canopy", shadow=False, weight=1.6)
    m.fin(7, 15.5, 6.8, 3, 5.5, "slate", "fin", cant=.28, sweep=3.4, thick=.6, base=2.5, gain=3)

    m.paint(rect(-5, -21.6, 5, -8), "slate", "body", shift=-.55)
    m.paint(rect(-3, -26, 3, -21.6), "amber", "body", shift=-.9)
    m.paint([(-5, -8.1), (-1, -8.1), (-2.4, -2), (-5, .5)], "slate", "body", shift=-1.4, mirror=True)
    m.paint([(17.8, -8), (26, 4), (26, 16), (16.2, 16)], "slate", "wingR", "wingL", shift=-1.4, mirror=True)
    m.paint([(-15.8, -7), (-13.8, -7), (-12.4, 14), (-14.4, 14)], "amber", "wingL", shift=-1.3)
    m.paint([(13.8, -7), (15.8, -7), (15.4, -1), (13.6, -1)], "amber", "wingR", shift=-1)
    m.paint([(3, 16.4), (13, 21.4), (13, 26), (3, 26)], "slate", "tailR", "tailL", shift=-1.5, mirror=True)
    m.paint(rect(2, -7, 9, -4.8), "ivory", "cowl", level=0, layer="hull", mirror=True)
    m.paint([(6, 4.6), (16.6, 3.8), (16.6, 4.8), (6, 5.6)], "ivory", "wingR", "wingL", shift=-1, layer="hull", weight=1.6, mirror=True)
    m.paint(rect(2, 4.2, 8, 5.2), "ivory", "cowl", shift=-1, layer="hull", weight=1.6, mirror=True)
    m.paint(rect(2, 10.6, 8, 12.6), "amber", "cowl", shift=-1.2, mirror=True)
    m.paint([(11.6, -2.4), (14, 0), (11.6, 2.4), (9.2, 0)], "slate", "wingR", level=1.4, weight=1.3)
    return m


def frames():
    return [forge.render(model(), SIZE, forge.spin(bank=bank), centre=(25.5, 26.0), relief=1.15 if bank > 0 else 1.5) for bank in BANKS]
