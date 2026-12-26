"""Title aircraft in three-quarter view from behind and above. KESTREL is the finished hero; MANTA and WRAITH hold their slots."""
from dataclasses import replace

import numpy as np

import forge
from forge import Model, SPINE, rect

LEAN = np.radians(52)
BOX = [(-1, 0), (-.8, .8), (-.3, 1), (.3, 1), (.8, .8), (1, 0), (.6, -.4), (-.6, -.4)]
DOME = [(-1, 0), (-.6, .8), (0, 1), (.6, .8), (1, 0)]


def scaled(m, k):
    return Model([replace(f, points=f.points * k) for f in m.faces], [replace(d, polygon=d.polygon * k) for d in m.decals])


def kestrel():
    m = Model()
    m.wing([(5.5, -6, 10.5, 2.4, 1.7), (10, -8.2, 10.5, 2.5, 1.5), (14.5, -10, 6.4, 2.5, 1.3), (16.5, -10, 7.2, 2.4, 1.1), (23.5, 4, 10.5, 2.0, .4)],
           "ivory", "wing", crest=.36, base=4.5, gain=4.2)
    m.wing([(3.5, 15.5, 23, 2.4, 1.0), (12.5, 20.5, 25, 2.2, .4)], "ivory", "tail", crest=.4, base=4.3, gain=4.2)
    for s in (1, -1):
        m.loft([(-10.5, 6.1 * s, 2.2, 2.5, 2.4), (-4, 6.1 * s, 2.2, 2.7, 3.0), (4, 5.6 * s, 2.2, 2.4, 2.8), (11, 4.6 * s, 2.2, 1.4, 2.0)],
               "ivory", "intake", profile=BOX, base=4.2, gain=4)
        m.loft([(4, 2.8 * s, 3.4, .6, 1.6), (10, 2.8 * s, 3.2, 2.8, 4.6), (15.5, 2.8 * s, 3.2, 2.8, 4.5)], "ivory", "engine", profile=SPINE, base=4.3, gain=4)
        m.loft([(15.5, 2.8 * s, 3.2, 2.8, 4.5), (21.6, 2.8 * s, 3.2, 2.7, 4.3)], "steel", "band", profile=SPINE, base=3.6, gain=4, caps=False)
        m.loft([(21.4, 2.8 * s, 3.4, 2.5, 3.8), (25.5, 2.8 * s, 3.7, 2.0, 2.9)], "steel", "nozzle", profile=SPINE, base=1.6, gain=3)
        m.loft([(-14.5, 14.9 * s, 2.9, .8, 1.1), (-11.5, 14.9 * s, 2.9, 1.5, 1.7), (-7, 14.9 * s, 2.9, 1.8, 2.0)], "ivory", "gun", base=4.1, gain=4, weight=1.3)
        m.loft([(-16.5, 14.9 * s, 3.2, .5, .7), (-14.2, 14.9 * s, 3.1, .8, 1.0)], "steel", "barrel", base=1.8, gain=3, weight=1.5)
    m.loft([(-26.5, 0, 2.6, .5, .8), (-25, 0, 2.4, 1.3, 2.2), (-21, 0, 2.4, 2.4, 3.8), (-15, 0, 2.4, 3.2, 5.4), (-8, 0, 2.4, 3.6, 6.4), (0, 0, 2.4, 3.8, 6.6),
            (10, 0, 2.4, 3.8, 5.8), (18, 0, 2.4, 3.3, 4.0), (21, 0, 2.4, 2.8, 2.6)], "ivory", "body", profile=SPINE, base=4.6, gain=4)
    m.loft([(-20.4, 0, 5.6, .7, .7), (-17.5, 0, 6.4, 2.1, 2.4), (-12.5, 0, 7.3, 2.4, 2.9), (-9, 0, 8.2, 1.5, 1.2)],
           "amber", "canopy", profile=DOME, base=2.6, gain=2.6, layer="canopy", shadow=False, weight=1.6)
    m.fin(13.5, 23.5, 6.2, 4.6, 6.2, "slate", "fin", cant=.45, sweep=3.6, thick=.6, base=2.6, gain=3)

    m.paint(rect(-4, -27, 4, -23.2), "slate", "body", shift=-.6)
    m.paint(rect(-1.3, -7.5, 1.3, 16), "slate", "body", shift=-.4)
    m.paint([(17.4, -12), (26, -12), (26, 13), (15.4, 7)], "slate", "wingR", "wingL", shift=-1.2, mirror=True)
    m.paint([(15.9, -12), (17.4, -12), (15.4, 7), (13.9, 6)], "oxblood", "wingR", "wingL", level=4, mirror=True)
    m.paint(rect(10.2, 14, 14, 26), "slate", "tailR", "tailL", shift=-1.2, mirror=True)
    m.paint(rect(9.0, 14, 10.2, 26), "oxblood", "tailR", "tailL", level=4, mirror=True)
    m.paint(rect(10.4, .6, 12.8, 3.2), "oxblood", "wingR", level=4)
    m.paint(rect(-12.8, .6, -10.4, 3.2), "slate", "wingL", level=2)
    m.paint([(6.4, 7.6), (10.6, 7.6), (14.2, 3.8), (14.2, 4.6), (10.9, 8.4), (6.4, 8.4)], "ivory", "wingR", "wingL", shift=-1, layer="hull", weight=1.6, mirror=True)
    m.paint(rect(-3.4, -8.6, 3.4, -7.8), "ivory", "body", shift=-1, layer="hull", weight=1.4)
    return m


def manta():
    """Stand-in: a broad armoured wing with missile pods and amber bands."""
    m = Model()
    m.wing([(4, -12, 14, 2.4, 2.6), (12, -8, 15, 2.6, 2.2), (21, 0, 13, 2.4, 1.4), (27, 8, 14, 2.0, .5)], "ivory", "wing", crest=.4, base=3.8, gain=4.2)
    m.loft([(-20, 0, 2.4, 1.6, 2.0), (-14, 0, 2.4, 4.0, 4.6), (-4, 0, 2.4, 5.2, 6.0), (8, 0, 2.4, 5.0, 5.4), (17, 0, 2.4, 3.6, 3.4)], "ivory", "body", profile=SPINE, base=3.9, gain=4)
    m.loft([(-15, 0, 5.6, 1.0, 1.0), (-11, 0, 6.4, 2.6, 2.4), (-6, 0, 7.4, 1.8, 1.2)], "amber", "canopy", profile=DOME, base=2.4, gain=2.6, layer="canopy", shadow=False)
    for s in (1, -1):
        m.loft([(-6, 15 * s, 3.2, 1.8, 2.2), (6, 15 * s, 3.2, 2.0, 2.4)], "steel", "pod", profile=BOX, base=2.8, gain=3.5)
        m.loft([(12, 3.4 * s, 3.2, 2.6, 3.6), (20, 3.4 * s, 3.4, 2.2, 3.0)], "steel", "nozzle", profile=SPINE, base=1.8, gain=3)
    m.fin(8, 17, 8.5, 4.4, 4.6, "slate", "fin", cant=.5, sweep=3, thick=.6, base=2.6, gain=3)
    m.paint([(19, -4), (30, -4), (30, 16), (17, 16)], "amber", "wingR", "wingL", shift=-1.4, mirror=True)
    m.paint(rect(-6, -22, 6, -16.5), "amber", "body", shift=-.8)
    return m


def wraith():
    """Stand-in: a long needle with thin forward-swept wings and slate-violet trim."""
    m = Model()
    m.wing([(3, 2, 12, 2.4, 1.2), (12, -2, 6, 2.4, .9), (22, -9, -3, 2.2, .3)], "ivory", "wing", crest=.4, base=3.8, gain=4.2)
    m.wing([(2.5, 17, 23, 2.4, .8), (9, 21, 25, 2.2, .3)], "ivory", "tail", crest=.4, base=3.7, gain=4.2)
    m.loft([(-30, 0, 2.6, .4, .6), (-22, 0, 2.4, 1.6, 2.6), (-10, 0, 2.4, 2.6, 4.4), (4, 0, 2.4, 2.8, 4.8), (16, 0, 2.4, 2.4, 3.6), (23, 0, 2.6, 1.8, 2.4)],
           "ivory", "body", profile=SPINE, base=3.9, gain=4)
    m.loft([(-19, 0, 4.6, .7, .7), (-15, 0, 5.4, 1.8, 2.0), (-10, 0, 6.2, 1.2, 1.0)], "glass", "canopy", profile=DOME, base=2.0, gain=2.4, layer="canopy", shadow=False)
    m.loft([(22.6, 0, 2.8, 1.8, 2.6), (26, 0, 3.0, 1.4, 2.0)], "steel", "nozzle", profile=SPINE, base=1.8, gain=3)
    m.fin(15, 23, 0, 4.6, 5.4, "slate", "fin", cant=0, sweep=3.4, thick=.6, base=2.6, gain=3, mirror=False)
    m.paint([(13, -12), (24, -12), (24, 8), (11, 8)], "slate", "wingR", "wingL", shift=-1.0, mirror=True)
    m.paint(rect(-3, -31, 3, -24), "slate", "body", shift=-.6)
    return m


def view(model, k, size, centre, heading, bank, relief=1.35):
    return forge.render(scaled(model, k), size, forge.spin(heading=heading, bank=bank), lean=LEAN, centre=centre, relief=relief, cast=1.2)


def point(p, k, centre, heading, bank):
    """Where a model point lands on the canvas."""
    w = forge.spin(heading=heading, bank=bank) @ (np.array(p, float) * k)
    return centre[0] + w[0], centre[1] + w[1] * np.cos(LEAN) - w[2] * np.sin(LEAN)
