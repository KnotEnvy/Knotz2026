"""The three aircraft in three-quarter view from behind and above, built to the plans of the in-game sprites."""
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
    """The balanced striker: a cranked wing with guns at the wrists, twin engines under twin fins."""
    m = Model()
    m.wing([(6, -6.5, 11, 2.4, 1.7), (10.5, -8.9, 11, 2.5, 1.5), (13.5, -10.5, 7.3, 2.5, 1.3), (16.5, -10.5, 6.3, 2.4, 1.1), (23.5, 3.5, 10, 2.0, .4)],
           "ivory", "wing", crest=.36, base=4.5, gain=4.2)
    m.wing([(3, 15.5, 23.6, 2.4, 1.0), (12.6, 21, 25.4, 2.2, .4)], "ivory", "tail", crest=.4, base=4.3, gain=4.2)
    for s in (1, -1):
        m.loft([(-10.5, 5.7 * s, 2.2, 2.6, 2.4), (-4, 5.8 * s, 2.2, 2.7, 3.0), (6, 5.7 * s, 2.2, 2.6, 2.8), (12, 5.2 * s, 2.2, 2.0, 2.2)],
               "ivory", "intake", profile=BOX, base=4.2, gain=4)
        m.loft([(-10.9, 5.7 * s, 2.5, 2.1, 1.8), (-10.4, 5.7 * s, 2.5, 2.1, 1.8)], "steel", "duct", profile=BOX, base=.6, gain=1.5)
        m.loft([(7, 4.6 * s, 3.2, 1.0, 1.8), (11, 4.6 * s, 3.0, 2.2, 3.6), (15, 4.6 * s, 3.0, 2.7, 4.4), (17.6, 4.6 * s, 3.0, 2.7, 4.4)], "ivory", "engine", profile=SPINE, base=4.3, gain=4)
        m.loft([(17.6, 4.6 * s, 3.0, 2.7, 4.4), (21.6, 4.6 * s, 3.0, 2.6, 4.2)], "steel", "band", profile=SPINE, base=3.6, gain=4, caps=False)
        m.loft([(21.4, 4.6 * s, 3.2, 2.4, 3.7), (24.6, 4.6 * s, 3.5, 2.0, 2.9)], "steel", "nozzle", profile=SPINE, base=1.6, gain=3)
        m.loft([(-12.5, 15.5 * s, 2.9, 1.0, 1.3), (-11, 15.5 * s, 2.9, 1.9, 1.9), (-8, 15.5 * s, 2.9, 1.9, 2.0)], "ivory", "gun", base=4.1, gain=4, weight=1.3)
        m.loft([(-17, 15.5 * s, 3.2, .7, .9), (-12.2, 15.5 * s, 3.1, 1.0, 1.2)], "steel", "barrel", base=2.4, gain=3.4, weight=1.5)
    m.loft([(-27.5, 0, 2.6, .4, .8), (-26, 0, 2.4, 1.1, 1.8), (-22, 0, 2.4, 2.0, 3.4), (-15, 0, 2.4, 2.9, 5.2), (-7, 0, 2.4, 3.3, 6.4), (2, 0, 2.4, 3.3, 6.4),
            (12, 0, 2.4, 2.9, 5.4), (19, 0, 2.4, 2.2, 3.6), (21.5, 0, 2.4, 1.6, 2.4)], "ivory", "body", profile=SPINE, base=4.6, gain=4)
    m.loft([(-20.1, 0, 5.4, .7, .7), (-17.5, 0, 6.2, 2.0, 2.4), (-13, 0, 7.2, 2.3, 2.9), (-9, 0, 8.0, 1.5, 1.2)],
           "amber", "canopy", profile=DOME, base=2.6, gain=2.6, layer="canopy", shadow=False, weight=1.6)
    m.fin(11, 24, 6.6, 4.6, 6.0, "ivory", "fin", cant=.42, sweep=3.6, thick=.6, base=4.0, gain=4)

    m.paint(rect(-4, -28, 4, -23.6), "slate", "body", shift=-.6)
    m.paint(rect(-4, -7.4, 4, -5.8), "oxblood", "body", level=4)
    m.paint(rect(4, 13, 14, 21.4), "slate", "finR", shift=-1.4)
    m.paint(rect(-14, 13, -4, 21.4), "slate", "finL", shift=-1.4)
    m.paint(rect(4, 21.4, 14, 30), "oxblood", "finR", level=4)
    m.paint(rect(-14, 21.4, -4, 30), "oxblood", "finL", level=4)
    m.paint([(17.6, -12), (26, -12), (26, 13), (15.6, 7)], "slate", "wingR", "wingL", shift=-1.2, mirror=True)
    m.paint([(16.0, -12), (17.6, -12), (15.6, 7), (14.0, 6.2)], "oxblood", "wingR", "wingL", level=4, mirror=True)
    m.paint(rect(10.4, 14, 14, 26), "slate", "tailR", "tailL", shift=-1.2, mirror=True)
    m.paint(rect(12, .8, 13.6, 2.8), "oxblood", "wingR", level=4)
    m.paint(rect(-13.4, .6, -11.2, 3.4), "slate", "wingL", level=2)
    m.paint([(7, 7.4), (10.8, 7.4), (14.2, 3.6), (14.2, 4.4), (11.1, 8.2), (7, 8.2)], "ivory", "wingR", "wingL", shift=-1, layer="hull", weight=1.6, mirror=True)
    m.paint(rect(-3.2, .6, 3.2, 1.4), "ivory", "body", shift=-1, layer="hull", weight=1.4)
    m.paint(rect(-2.6, -21, 2.6, -20.3), "ivory", "body", shift=-1, layer="hull", weight=1.4)
    m.paint(rect(3.4, .6, 8.2, 1.4), "ivory", "intake", shift=-1, layer="hull", weight=1.4, mirror=True)
    return m


def manta():
    """The armoured missile hunter: a broad plank of a wing, a wide hull, and a rack of missile tubes over each shoulder."""
    m = Model()
    m.wing([(5, -11, 17, 2.4, 2.4), (10.5, -10.3, 17, 2.5, 2.2), (15.5, -9.7, 11.5, 2.5, 1.9), (17, -9.5, 12.2, 2.5, 1.7), (22, -5, 14.5, 2.3, 1.1),
            (26.4, -1, 9.5, 2.0, .5)], "ivory", "wing", crest=.38, base=4.4, gain=4.2)
    m.wing([(4, 16, 23, 2.4, 1.1), (15, 20.5, 24, 2.2, .4)], "ivory", "tail", crest=.4, base=4.2, gain=4.2)
    m.loft([(-21.5, 0, 2.4, .9, 1.4), (-19, 0, 2.2, 2.3, 2.8), (-14, 0, 2.2, 5.2, 4.4), (-6, 0, 2.2, 6.8, 5.2), (6, 0, 2.2, 6.8, 5.2), (12, 0, 2.2, 6.8, 4.8),
            (21, 0, 2.4, 6.0, 3.2)], "ivory", "body", profile=BOX, base=4.5, gain=4)
    m.loft([(-19, 0, 4.6, .8, 1.0), (-14, 0, 5.8, 2.2, 2.2), (-6, 0, 6.6, 2.6, 2.6), (6, 0, 6.6, 2.6, 2.4), (16, 0, 5.8, 2.0, 1.6)], "ivory", "spine", profile=SPINE, base=4.7, gain=4)
    m.loft([(-15.2, 0, 6.0, .9, .8), (-13, 0, 6.8, 2.4, 2.2), (-10, 0, 7.6, 2.5, 2.4), (-7.8, 0, 8.2, 1.6, 1.0)],
           "amber", "canopy", profile=DOME, base=3.4, gain=2.6, layer="canopy", shadow=False, weight=1.6)
    for s in (1, -1):
        m.loft([(-15.5, 12.2 * s, 3.4, 3.8, 3.4), (1, 12.2 * s, 3.4, 3.8, 3.4), (3.4, 11.4 * s, 3.4, 3.0, 2.6)], "slate", "rack", profile=BOX, base=2.4, gain=3.2)
        m.loft([(-16, 12.2 * s, 3.8, 3.2, 2.5), (-15.4, 12.2 * s, 3.8, 3.2, 2.5)], "steel", "tubes", profile=BOX, base=.4, gain=1.4)
        m.loft([(16, 3.4 * s, 3.0, 2.2, 3.0), (20.5, 3.4 * s, 3.0, 2.3, 3.2)], "steel", "band", profile=BOX, base=3.4, gain=4, caps=False)
        m.loft([(20.3, 3.4 * s, 3.2, 2.1, 2.8), (22.8, 3.4 * s, 3.4, 1.8, 2.3)], "steel", "nozzle", profile=BOX, base=1.6, gain=3)
    m.fin(10, 22.4, 7.9, 4.4, 5.0, "ivory", "fin", cant=.4, sweep=3.2, thick=.6, base=4.0, gain=4)

    m.paint(rect(-6, -23, 6, -17.4), "slate", "body", "spine", shift=-.6)
    m.paint(rect(-3, -5.6, 3, -3.8), "amber", "spine", level=2)
    m.paint(rect(7.6, -10.4, 17, -8.8), "amber", "rack", level=2, mirror=True)
    m.paint(rect(5, 12, 15, 19.6), "slate", "finR", shift=-1.4)
    m.paint(rect(-15, 12, -5, 19.6), "slate", "finL", shift=-1.4)
    m.paint(rect(5, 19.6, 15, 28), "amber", "finR", level=2)
    m.paint(rect(-15, 19.6, -5, 28), "amber", "finL", level=2)
    m.paint([(21.6, -8), (28, -8), (28, 16), (20, 16)], "slate", "wingR", "wingL", shift=-1.2, mirror=True)
    m.paint([(19.6, -8), (21.6, -8), (20, 16), (18, 16)], "amber", "wingR", "wingL", level=2, mirror=True)
    m.paint(rect(12.4, 18, 16, 26), "slate", "tailR", "tailL", shift=-1.2, mirror=True)
    m.paint(rect(-6.6, 5.6, 6.6, 6.4), "ivory", "body", "spine", shift=-1, layer="hull", weight=1.4)
    m.paint(rect(8, 9.6, 17.5, 10.4), "ivory", "wingR", "wingL", shift=-1, layer="hull", weight=1.5, mirror=True)
    return m


def wraith():
    """The precision rail wing: two long rails for a nose, blades swept forward, one fin."""
    m = Model()
    m.wing([(2, 1.5, 13.5, 2.4, 1.3), (9.4, -4.1, 12.5, 2.4, 1.1), (10, -4.5, 7, 2.4, 1.1), (20.6, -12.5, -3.8, 2.3, .6), (23.4, -11.5, -6.7, 2.2, .3)],
           "ivory", "wing", crest=.4, base=4.4, gain=4.2)
    m.wing([(1.5, 17.5, 26.4, 2.4, .9), (11.6, 24.6, 28.2, 2.2, .3)], "ivory", "tail", crest=.4, base=4.2, gain=4.2)
    for s in (1, -1):
        m.loft([(-30.5, 1.6 * s, 2.6, .8, 1.2), (-22, 1.6 * s, 2.6, 1.0, 1.8), (-14, 1.6 * s, 2.6, 1.1, 2.4)], "slate", "rail", profile=BOX, base=2.4, gain=3.4, weight=1.3)
    m.loft([(-18, 0, 2.4, 1.5, 2.2), (-15, 0, 2.4, 2.7, 3.8), (-9, 0, 2.4, 3.0, 5.6), (0, 0, 2.4, 3.1, 6.2), (12, 0, 2.4, 2.9, 5.4), (22, 0, 2.4, 2.4, 3.8),
            (27.5, 0, 2.6, 1.9, 2.4)], "ivory", "body", profile=SPINE, base=4.6, gain=4)
    m.loft([(-11.6, 0, 5.4, .7, .7), (-9, 0, 6.6, 1.8, 2.0), (-5, 0, 7.6, 2.0, 2.4), (-1.6, 0, 8.2, 1.3, 1.0)],
           "amber", "canopy", profile=DOME, base=3.4, gain=2.6, layer="canopy", shadow=False, weight=1.6)
    m.loft([(27.2, 0, 2.8, 1.8, 2.6), (30, 0, 3.0, 1.4, 2.0)], "steel", "nozzle", profile=SPINE, base=1.6, gain=3)
    m.fin(13, 26, 0, 6.6, 6.4, "ivory", "fin", cant=0, sweep=3.8, thick=.6, base=4.0, gain=4, mirror=False)

    m.paint(rect(-4, -19, 4, -15.4), "slate", "body", shift=-.6)
    m.paint(rect(-4, 1, 4, 2.6), "jade", "body", level=2)
    m.paint(rect(-3, 15, 3, 23), "slate", "finR", shift=-1.4)
    m.paint(rect(-3, 23, 3, 32), "jade", "finR", level=2)
    m.paint([(17.4, -16), (26, -16), (26, 0), (13.2, 9)], "slate", "wingR", "wingL", shift=-1.2, mirror=True)
    m.paint([(15.2, -16), (17.4, -16), (13.2, 9), (11, 9)], "jade", "wingR", "wingL", level=2, mirror=True)
    m.paint(rect(9.4, 20, 13, 30), "slate", "tailR", "tailL", shift=-1.2, mirror=True)
    m.paint(rect(-3, 11.6, 3, 12.4), "ivory", "body", shift=-1, layer="hull", weight=1.4)
    return m


def view(model, k, size, centre, heading, bank, relief=1.35):
    return forge.render(scaled(model, k), size, forge.spin(heading=heading, bank=bank), lean=LEAN, centre=centre, relief=relief, cast=1.2)


def point(p, k, centre, heading, bank):
    """Where a model point lands on the canvas."""
    w = forge.spin(heading=heading, bank=bank) @ (np.array(p, float) * k)
    return centre[0] + w[0], centre[1] + w[1] * np.cos(LEAN) - w[2] * np.sin(LEAN)
