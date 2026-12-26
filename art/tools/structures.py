"""What people left in the lagoon: the picket station, moored craft and an old wreck. All facets, all lit by the forge."""
import numpy as np

import forge
from forge import Model, SPINE, ngon, rect

ROUND = [(-1, 0), (-.8, .6), (-.32, 1), (.32, 1), (.8, .6), (1, 0)]


def tank(radius=8, height=6):
    """Fuel tank: a drum with a shallow cone roof, a stair and a bone band."""
    m = Model()
    rim, n = ngon(0, 0, radius, 12), 12
    for i in range(n):
        j = (i + 1) % n
        m.face([(*rim[i], 0), (*rim[j], 0), (*rim[j], height), (*rim[i], height)], "steel", "wall", base=2.6, gain=3)
        m.face([(*rim[i], height), (*rim[j], height), (0, 0, height + 2.2)], "steel", "roof", base=3.7, gain=4.4)
    m.slab(ngon(0, 0, 1.4, 6), height + 1.8, height + 3, "oxblood", "cap", base=3, gain=3)
    m.slab([(radius * .55, -radius * .95), (radius * .75, -radius * .75), (radius * .1, -radius * .1), (-.1, -.3)], height + .2, height + 1.8, "steel", "stair", base=2, gain=2)
    return m


def bunker(width=20, depth=13, height=6):
    m = Model()
    w, d = width / 2, depth / 2
    m.slab([(-w, -d), (w - 3, -d), (w, -d + 3), (w, d), (-w, d)], 0, height, "steel", "block", inset=.06, base=3.5, gain=3.4)
    m.slab(rect(-w + 3, -d + 2.4, 1, d - 3), height, height + 3.4, "steel", "tower", inset=.1, base=3.9, gain=3.4)
    m.slab(rect(-w + 4, -d + 3.6, 0, d - 4), height + 3.4, height + 4.2, "oxblood", "lid", inset=.1, base=2.8, gain=3)
    m.slab(rect(4, -2, 7, 2), height, height + 1.4, "steel", "vent", base=2.2, gain=3)
    for x in (-w + 3.6, -w + 6.2):
        m.face([(x, d - 2.7, height + .9), (x + 1.8, d - 2.7, height + .9), (x + 1.8, d - 2.9, height + 2.8), (x, d - 2.9, height + 2.8)], "amber", "pane", base=3, gain=0, layer="glow", weight=2)
    m.paint(rect(1.6, -d, 3, d), "oxblood", "block", shift=-1)
    return m


def radar(height=15):
    """A braced mast on a square foot with a slatted reflector turned to the south-west."""
    m = Model()
    m.slab(rect(-5, -5, 5, 5), 0, 1.4, "steel", "pad", base=2.8, gain=3)
    for x, y in ((-3.4, -3.4), (3.4, -3.4), (3.4, 3.4), (-3.4, 3.4)):
        m.face([(x - .7, y, 1), (x + .7, y, 1), (x * .3 + .6, y * .3, height), (x * .3 - .6, y * .3, height)], "steel", "leg", base=2.6, gain=2.6, weight=1.6)
    m.slab(rect(-2.4, -2.4, 2.4, 2.4), height - 1, height + 1, "steel", "top", base=3.6, gain=3)
    bend = lambda x: abs(x / 11) ** 2
    for x0, x1 in ((-11, -6), (-6, 0), (0, 6), (6, 11)):
        for z0, z1 in ((0, 4), (5, 10)):
            low = lambda x: (x, 2.4 - 2.2 * bend(x) - z0 * .7, height + 1 + z0 + 1.6 * bend(x) * (z0 == 0))
            high = lambda x: (x, 2.4 - 2.2 * bend(x) - z1 * .7, height + 1 + z1 - 2.4 * bend(x) * (z1 == 10))
            m.face([low(x0), low(x1), high(x1), high(x0)], "ivory", f"dish{z0}", base=3.6 - .35 * (x0 >= 0), gain=2.4)
    m.face([(-9.6, 1.4, height + 2), (9.6, 1.4, height + 2), (9.6, -4.4, height + 9), (-9.6, -4.4, height + 9)], "steel", "back", base=1, gain=1)
    m.slab(rect(-.7, 1.6, .7, 6), height + 2, height + 3.2, "oxblood", "horn", base=3.4, gain=2, weight=1.5)
    return m


def drums(seed=1):
    rng = np.random.default_rng(seed)
    m = Model()
    for x, y in ((0, 0), (3.4, .4), (1.6, 3), (5.4, 3.2), (-2.4, 3.4)):
        m.slab(ngon(x + rng.uniform(-.3, .3), y, 1.5, 6), 0, 2.6, "oxblood" if rng.random() < .6 else "steel", "drum", base=3.2, gain=3)
    return m


def crates():
    m = Model()
    for x, y, w, d, h, t in ((-4, -2, 5, 4, 3.4, .1), (2, -2.6, 4, 4, 3, -.1), (-1, 2.4, 6, 3.4, 2.6, 0), (-3.4, -1.8, 3.4, 3, 6, .2)):
        m.slab(np.array(rect(0, 0, w, d)) + [x, y], 0 if h < 5 else 3.4, h, "timber", "crate", base=3.3, gain=3, inset=.04)
    return m


def boardwalk(length, width=6, ramp="timber"):
    import flora
    return flora.jetty(length, width)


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


def wreck_bow():
    """Forward half of the ORION STAR: flared bow, one hatch still covered, the break showing deck edges and hold."""
    m = Model()
    side = [(0, -34), (4.4, -28), (8.4, -19), (10.4, -8), (10.8, 6), (10.4, 13)]
    ring = np.array(side + [(-10.6, 9), (-10.8, 2)] + [(-x, y) for x, y in side[3:0:-1]])
    deck = 9
    for i in range(len(ring)):
        j = (i + 1) % len(ring)
        torn = i == len(side) - 1
        lo, hi = ring[i], ring[j]
        m.face([(*lo * [.86, .97], -4), (*hi * [.86, .97], -4), (*hi, deck), (*lo, deck)], "rust", "side", base=2.0 if not torn else .4, gain=3)
    m.face([(*p * [.97, .985], deck - .2) for p in ring], "rust", "deck", base=2.7, gain=2)
    m.slab(rect(-8.4, -20, 8.4, -18.6), deck - .3, deck + 1, "rust", "breakwater", base=3, gain=3)
    m.slab(rect(-2.4, -28, 2.4, -24), deck, deck + 1.8, "steel", "windlass", base=2.4, gain=3)
    m.slab(rect(-6, -15.6, 6, -6), deck, deck + 2, "rust", "hatch", inset=.05, base=3.4, gain=3)
    m.paint(rect(-6, -12.6, 6, -11.8), "rust", "hatch", shift=-1)
    m.paint(rect(-6, -9.4, 6, -8.6), "rust", "hatch", shift=-1)
    m.slab(rect(-6.4, -2.4, 6.4, 8), deck - .2, deck + 1.2, "rust", "coaming", base=3.2, gain=3)
    m.paint(rect(-5.2, -1.2, 5.2, 7), "rust", "coaming", level=0)
    for y in (.6, 2.8, 5):
        m.paint(rect(-5.2, y, 5.2, y + .8), "rust", "coaming", level=1, weight=1.4)
    m.slab(rect(-.8, -5.2, .8, -3.6), deck, deck + 14, "rust", "mast", base=3, gain=3, weight=1.6)
    m.slab(rect(-7, -4.9, 7, -4), deck + 9, deck + 10, "rust", "yard", base=3.4, gain=2, weight=1.6)
    m.paint([(3, -34), (12, -20), (12, -12), (6.6, -20)], "rust", "deck", shift=-1)
    return m


def wreck_stern():
    """After half, lying over to starboard: bridge front, funnel, and the propeller end awash."""
    m = Model()
    side = [(10.2, -14), (10.6, -2), (10, 12), (7.6, 20), (3.4, 24)]
    ring = np.array(side + [(-x, y) for x, y in side[::-1]])
    deck = 8
    for i in range(len(ring)):
        j = (i + 1) % len(ring)
        torn = i == len(ring) - 1
        m.face([(*ring[i] * [.86, .97], -4), (*ring[j] * [.86, .97], -4), (*ring[j], deck), (*ring[i], deck)], "rust", "side", base=2.0 if not torn else .4, gain=3)
    m.face([(*p * [.97, .985], deck - .2) for p in ring], "rust", "deck", base=2.6, gain=2)
    m.slab([(-8, -7), (8, -7), (8, 8), (6, 10), (-6, 10), (-8, 8)], deck, deck + 5, "ivory", "house", inset=.05, base=2.8, gain=3)
    m.slab([(-7, -5.6), (7, -5.6), (5.4, 1), (-5.4, 1)], deck + 5, deck + 9, "ivory", "bridge", inset=.05, base=3.2, gain=3)
    m.slab(rect(-5.4, -4.4, 5.4, -.4), deck + 9, deck + 9.6, "rust", "roof", base=3.2, gain=2)
    m.loft([(3.4, 0, deck + 5, 2.8, 6), (8.6, 0, deck + 5, 2.8, 6)], "rust", "funnel", profile=ROUND, base=2.6, gain=3)
    m.paint(rect(-2, 3.6, 2, 8.4), "rust", "funnel", level=0)
    m.paint([(-8, 4), (-2, 4), (-3.4, 10), (-8, 10)], "rust", "house", shift=-.8)
    m.paint([(4.6, -7), (8, -7), (8, 1), (6, 2)], "rust", "house", shift=-.8)
    m.slab(rect(-3, 14, 3, 18.4), deck, deck + 1.6, "rust", "winch", base=3.3, gain=3)
    m.paint([(-12, -14), (-2, -14), (-4, -9), (-9, -4), (-12, -6)], "rust", "deck", shift=1)
    m.paint([(4, 11), (11, 8), (9, 20), (5, 24)], "rust", "deck", shift=-1)
    m.paint([(-9, 12), (-4, 11), (-3, 24), (-7, 22)], "rust", "deck", shift=1)
    return m


def scaled(model, k):
    for f in model.faces:
        f.points = f.points * k
    for d in model.decals:
        d.polygon = d.polygon * k
    return model


def show(model, size, heading=0, foot=None, roll=0, pitch=0):
    return forge.render(model, size, forge.spin(heading, roll, pitch), centre=foot, relief=1.4)
