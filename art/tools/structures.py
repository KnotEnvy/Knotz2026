"""What people left in the lagoon: the picket station, moored craft and an old wreck. All facets, all lit by the forge."""
import numpy as np

import forge
from forge import Model, SPINE, rect


def hull(m, outline, height, part="side", ramp="timber", deck="timber", inset=.16, layer="hull", floor=None, base=3.0):
    """An open or decked small-craft hull with a wet strake under the waterline."""
    outline = np.asarray(outline, float)
    top = outline * [1, 1]
    low = outline * [1 - inset, 1 - inset * .4]
    n = len(outline)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*low[i], -1.6), (*low[j], -1.6), (*(low[j] * .4 + top[j] * .6), .5), (*(low[i] * .4 + top[i] * .6), .5)], ramp, "keel", base=1, gain=2)
        m.face([(*(low[i] * .4 + top[i] * .6), .5), (*(low[j] * .4 + top[j] * .6), .5), (*top[j], height), (*top[i], height)], ramp, part, base=base, gain=3.4)
    inner = outline * [1 - 2.0 / max(2.2, np.ptp(outline[:, 0])), 1 - 2.4 / np.ptp(outline[:, 1])]
    z = height if floor is None else floor
    for i in range(n):
        j = (i + 1) % n
        m.face([(*top[i], height), (*top[j], height), (*inner[j], height), (*inner[i], height)], ramp, "gunwale", base=base + 1, gain=2)
        if floor is not None:
            m.face([(*inner[i], height), (*inner[j], height), (*inner[j], z), (*inner[i], z)], ramp, "inside", base=base - .8, gain=3)
    m.face([(*p, z) for p in inner], deck, "deck", base=base - .3 if floor is None else base - 1.2, gain=2, layer="deck")


def skiff():
    """Clinker launch with thwarts and an outboard, 9 x 21."""
    m = Model()
    hull(m, [(0, -10.5), (2.6, -7), (4.2, -2), (4.3, 4), (3.4, 9.5), (-3.4, 9.5), (-4.3, 4), (-4.2, -2), (-2.6, -7)], 3, ramp="ivory", floor=1.2, base=3.4)
    for y in (-4, 1, 5.4):
        m.slab(rect(-3.4, y, 3.4, y + 1.4), 2, 2.7, "timber", "thwart", base=3.4, gain=2, layer="deck")
    m.slab(rect(-1.3, 9, 1.3, 11.4), 1.6, 5, "steel", "motor", base=2.8, gain=3, layer="deck")
    m.slab(rect(-2.4, -1.6, 1.4, .4), 1.4, 2.6, "amber", "nets", base=2, gain=2, layer="deck")
    return m


def fisher():
    """Working fishing boat, 13 x 31: high bow, white wheelhouse aft of midships, nets heaped forward, catch boxes astern."""
    m = Model()
    hull(m, [(0, -15.5), (3.2, -11), (5.6, -5), (6.4, 1), (6.2, 8), (5, 14.5), (-5, 14.5), (-6.2, 8), (-6.4, 1), (-5.6, -5), (-3.2, -11)], 4.2, ramp="timber", floor=2.6, base=3.3)
    m.slab([(0, -13.6), (2.6, -9.8), (4, -7), (-4, -7), (-2.6, -9.8)], 2.6, 4.4, "timber", "foredeck", base=3.8, gain=2, layer="deck")
    m.slab([(-3.4, -5.6), (1, -6.2), (3.6, -4.4), (3, -1.4), (-1.6, -.8), (-3.8, -2.6)], 2.6, 4.6, "rust", "nets", inset=.3, base=2.8, gain=3.6, layer="deck")
    m.slab(rect(-3.6, 1, 3.6, 8), 2.6, 9, "ivory", "house", inset=.06, base=3.3, gain=3.2, layer="canopy")
    m.slab(rect(-4.2, .4, 4.2, 6.4), 9, 9.8, "ivory", "roof", inset=.05, base=4.2, gain=2, layer="canopy")
    m.paint(rect(-3, 1.8, 3, 2.8), "rust", "roof", level=2, layer="canopy", weight=1.6)
    m.slab(rect(-.6, 5.6, .6, 6.8), 9.8, 15, "timber", "mast", base=3.6, gain=2, layer="canopy", weight=1.6)
    for x in (-3.4, .4):
        m.slab(rect(x, 10, x + 2.8, 12.8), 2.6, 4, "amber", "boxes", base=2.5, gain=.8, layer="deck")
    return m


def seaplane():
    """Picket's moored scout floatplane: high wing, twin floats, bone bands. 40 across."""
    m = Model()
    for s in (1, -1):
        m.loft([(-13, 6.4 * s, -.8, .5, .8), (-9, 6.4 * s, -.8, 1.7, 2.2), (4, 6.4 * s, -.8, 1.7, 2.2), (11, 6.4 * s, -.6, .6, 1)], "steel", "float", profile=SPINE, base=3.4, gain=3.6)
        m.slab(np.array(rect(-.5, -5, .5, 3)) + [4.6 * s, 0], 1, 5, "steel", "strut", base=2, gain=2)
    m.loft([(-13.5, 0, 4, 1.7, 2.2), (-10, 0, 3.6, 2.5, 3.4), (-2, 0, 3.6, 2.5, 4), (8, 0, 4, 1.5, 3), (17, 0, 4.6, .6, 1.4)], "oxblood", "body", profile=SPINE, base=3.3, gain=4)
    m.loft([(-14.6, 0, 4.2, 1.2, 1.6), (-13, 0, 4, 1.9, 2.4)], "steel", "cowl", profile=SPINE, base=4, gain=3)
    m.wing([(0, -7.5, .6, 7.6, 1.2), (12, -7.3, .2, 8, 1), (19.6, -6, -.8, 8.2, .5)], "oxblood", "wing", crest=.36, base=3.2, gain=4.2)
    m.wing([(0, 12.4, 17, 5.2, .7), (6.4, 13.4, 16.8, 5.2, .4)], "oxblood", "tail", crest=.4, base=3.2, gain=4)
    m.fin(11.6, 17.4, .4, 5.4, 4.6, "oxblood", "fin", sweep=2, thick=.6, base=2.8, gain=3, mirror=False)
    m.loft([(-8.4, 0, 7.6, 1, .8), (-6.4, 0, 8.4, 1.4, 1.2), (-3.4, 0, 8.4, .8, .7)], "glass", "canopy", profile=SPINE, base=1.6, gain=3, layer="canopy", shadow=False, weight=1.4)
    m.paint([(14, -9), (16.6, -9), (16.6, 3), (14, 3)], "steel", "wingR", "wingL", shift=1.4, mirror=True)
    return m


def scaled(model, k):
    for f in model.faces:
        f.points = f.points * k
    for d in model.decals:
        d.polygon = d.polygon * k
    return model


def show(model, size, heading=0, foot=None, roll=0, pitch=0):
    return forge.render(model, size, forge.spin(heading, roll, pitch), centre=foot, relief=1.4)
