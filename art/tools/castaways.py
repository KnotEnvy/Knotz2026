"""What the reef keeps: the ORION STAR broken in three, the picket's old sea forts, needles of karst, the pearl fishers' racks. Waterline at z 0."""
import numpy as np

import forge
from forge import Model, ngon, rect
from harbour import beam

TUBE = [(np.cos(a), np.sin(a)) for a in np.arange(10) * np.pi / 5]


def pipe(m, a, b, r, ramp, part, base=3.0, gain=4.0, ends=0, **kw):
    """A round bar between two points in space."""
    a, b = np.array(a, float), np.array(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    u = np.cross(d, [0, 0, 1.0] if abs(d[2]) < .9 else [1.0, 0, 0])
    u /= np.linalg.norm(u)
    v = np.cross(u, d)
    ring = [u * c + v * s for c, s in TUBE]
    for i in range(10):
        j = (i + 1) % 10
        m.face([a + ring[i] * r, a + ring[j] * r, b + ring[j] * r, b + ring[i] * r], ramp, part, base=base, gain=gain, **kw)
    for p in (a, b):
        m.face([p + q * r for q in ring], ramp, part + "end", base=base if not ends else ends, gain=1 if ends else gain, **kw)


def plating(m, ring, deck, torn=(), foot=-9):
    """Hull sides in three strakes: red boot, black topsides, a bright sheer strake."""
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        a, b = np.array(ring[i]), np.array(ring[j])
        za, zb = deck(a[1]), deck(b[1])
        if i in torn:
            m.face([(*a, foot), (*b, foot), (*b, zb), (*a, za)], "rust", "torn", base=.2, gain=.6)
            continue
        flare = np.array([.84, .97])
        m.face([(*a * flare, foot), (*b * flare, foot), (*b * [.97, .99], 3), (*a * [.97, .99], 3)], "rust", "boot", base=2.2, gain=3.2)
        m.face([(*a * [.97, .99], 3), (*b * [.97, .99], 3), (*b, zb - 2.4), (*a, za - 2.4)], "steel", "side", base=2.5, gain=3)
        m.face([(*a, zb - 2.4), (*b, zb - 2.4), (*b, zb), (*a, za)], "rust", "sheer", base=3.2, gain=3)


def orion_bow():
    """Stem to number two hold: high and nearly whole, open at the break with her two decks showing."""
    m = Model()
    deck = lambda y: 17 + max(0, -y - 4) ** 2 / 420
    half = [(4.6, -55), (9.6, -45), (14, -31), (17.4, -13), (19, 8), (19, 36)]
    tear = [(17, 41), (12, 38), (8.4, 39.4), (6, 46), (2.4, 45), (-1, 37), (-7, 39), (-10, 50), (-14, 47), (-16, 40)]
    ring = [(0, -61), *half, *tear, *[(-x, y + (6 if k == 0 else 0)) for k, (x, y) in enumerate(half[::-1])]]
    first = len(half)
    plating(m, ring, deck, range(first, first + len(tear) + 1))
    for x0, x1, y in ((-17, -7, 44), (-5, 4, 45), (6, 16, 42)):
        m.slab([(x0, y - 9), (x1, y - 9), (x1 - 1.6, y + 1), (x0 + 1, y - 1.4)], 5.6, 7, "rust", "tween", base=3.4, gain=2)
    back = [p for p in ring if p[1] <= 50]
    m.face([(p[0] * .95, p[1] * .985, deck(p[1]) - .3) for p in back], "rust", "deck", base=2.8, gain=3)
    for i in range(len(ring)):
        a, b = np.array(ring[i]), np.array(ring[(i + 1) % len(ring)])
        if max(a[1], b[1]) < 37 and min(a[1], b[1]) < 30:
            m.face([(*a, deck(a[1])), (*b, deck(b[1])), (*b * [.93, .98], deck(b[1])), (*a * [.93, .98], deck(a[1]))], "rust", "rail", base=4, gain=2)
    castle = [(0, -58), (4.4, -52), (9, -43), (13, -30), (15, -22), (-15, -22), (-13, -30), (-9, -43), (-4.4, -52)]
    m.slab(castle, 19, 27, "steel", "castle", inset=.02, base=3.0, gain=3.4)
    m.face([(p[0] * .9, p[1] * .96 - 1.4, 27.2) for p in castle], "timber", "castledeck", base=3, gain=3)
    for x in (-6, -2, 2, 6):
        m.paint(rect(x, -56, x + .9, -20), "timber", "castledeck", shift=-1)
    m.slab(rect(-5, -41, 5, -35), 27, 30, "steel", "windlass", base=2.6, gain=4)
    pipe(m, (-6, -38, 29.6), (6, -38, 29.6), 2, "rust", "drum", base=3)
    for x in (-3.4, 3.4):
        beam(m, (x, -41), (x * .7, -53), 1.3, 27.2, .8, "steel", "chain", base=1.4)
    m.slab(rect(-10, -15, 10, 0), 17, 20, "rust", "hatch", inset=.03, base=3.6, gain=3)
    for y in (-12.4, -9.2, -6, -2.8):
        m.paint(rect(-9.4, y, 9.4, y + .9), "rust", "hatch", shift=-1.4)
    m.paint([(1, -12), (8, -13), (8.6, -6), (3, -5)], "rust", "hatch", level=0)
    m.slab(rect(-11, 10, 11, 33), 17, 19.6, "rust", "coaming", base=3.6, gain=3)
    m.paint(rect(-9.6, 11.6, 9.6, 31.6), "rust", "coaming", level=0)
    for y in (15.6, 21, 26.4):
        m.paint(rect(-9.6, y, 9.6, y + 1.4), "rust", "coaming", level=2, weight=1.3)
    m.paint([(-9.6, 22), (-3, 24), (-1, 31.6), (-9.6, 31.6)], "scrub", "coaming", level=1)
    m.paint([(-9, 26), (-5, 26), (-4, 30), (-8, 31)], "scrub", "coaming", level=2)
    for x in (-7, 7):
        pipe(m, (x, 4.6, 17), (x, 4.6, 42), 1.3, "ochre", "post", base=2.9)
    pipe(m, (-8, 4.6, 40), (8, 4.6, 40), .9, "ochre", "yard", base=3)
    pipe(m, (7, 5, 21), (34, 21, 6), 1, "ochre", "boom", base=3)
    pipe(m, (-7, 6, 21), (-9, 34, 23), 1, "ochre", "boom2", base=3)
    m.paint([(-19, -10), (-8, -14), (-10, 2), (-19, 8)], "rust", "deck", shift=1)
    m.paint([(10, 0), (19, -4), (19, 10), (12, 9)], "rust", "deck", shift=-1)
    for y in (-40, -22, -6, 9, 24):
        m.paint(rect(-20, y, -9, y + 3), "rust", "side", level=2)
        m.paint(rect(9, y + 4, 20, y + 6), "rust", "side", level=1)
    return m


def orion_ribs():
    """Amidships: her back is broken. Frames, two boilers and the engine, open to the sky."""
    rng = np.random.default_rng(12)
    m = Model()
    m.face([(-14, -46, -3), (-3, -50, -3), (12, -44, -3), (15, 0, -3), (13, 34, -3), (4, 42, -3), (-9, 37, -3), (-15, 2, -3)], "rust", "floor", base=1.2, gain=1)
    m.slab(rect(-1.6, -48, 1.6, 46), -3, .8, "rust", "keelson", base=2.6, gain=2)
    for k, y in enumerate(np.arange(-44, 38, 7.4)):
        for s in (-1, 1):
            tall = float(np.clip(rng.normal(10, 5), 1, 18)) * (1 if s < 0 else .72)
            lean = rng.uniform(0, 3.5) + (2.5 if s > 0 else 0)
            x = 14 + 3 * np.cos((y + 4) / 40)
            m.slab([(s * 2, y), (s * x, y), (s * x, y + 1.8), (s * 2, y + 1.8)], -3, .4, "rust", "floors", base=2.4, gain=2)
            line = [(x, -2), (x + 3.4, 4), (x + 4 + lean * .4, 4 + tall * .5), (x + 3.4 + lean, 4 + tall)]
            for (xa, za), (xb, zb) in zip(line, line[1:]):
                for w in (0, 1.8):
                    m.face([(s * xa, y + w, za), (s * xb, y + w, zb), (s * (xb - 1.8), y + w, zb), (s * (xa - 1.8), y + w, za)], "rust", "rib", base=2.6, gain=2.4)
                m.face([(s * xa, y, za), (s * xb, y, zb), (s * xb, y + 1.8, zb), (s * xa, y + 1.8, za)], "rust", "rib", base=2.8, gain=3)
                m.face([(s * (xa - 1.8), y, za), (s * (xb - 1.8), y, zb), (s * (xb - 1.8), y + 1.8, zb), (s * (xa - 1.8), y + 1.8, za)], "rust", "rib", base=2, gain=3)
                m.face([(s * xb, y, zb), (s * (xb - 1.8), y, zb), (s * (xb - 1.8), y + 1.8, zb), (s * xb, y + 1.8, zb)], "rust", "tip", base=4, gain=1)
    for y0, y1, z in ((-44, -22, 12), (0, 14, 7)):
        m.face([(-17.6, y0, 0), (-17.6, y1, 0), (-18.4, y1 - 3, z), (-18.4, y0 + 1, z + 3)], "steel", "plate", base=2.6, gain=3)
    m.face([(17, 6, -1), (17.6, 30, -1), (27, 27, 2), (26, 10, 1)], "rust", "fallen", base=3.2, gain=3)
    for x in (-7, 6.6):
        pipe(m, (x, -14, 4.4), (x, 8, 4.4), 6, "rust", "boiler", base=2.6, gain=5)
        for y in (-9, -2, 4):
            m.paint(rect(x - 7, y, x + 7, y + 1), "rust", "boiler", shift=-1)
    m.slab(rect(-6, 13, 6, 29), -2, 7, "steel", "engine", inset=.06, base=2.6, gain=3)
    for y in (16, 21, 26):
        pipe(m, (0, y, 7), (0, y, 11), 2.4, "steel", "cylinder", base=3.4, gain=4)
    pipe(m, (0, 29, 1), (1, 50, -2), 1.2, "rust", "shaft", base=3)
    return m


def orion_stern():
    """Bridge, funnel stump and counter, rolled over in deep water."""
    m = Model()
    deck = lambda y: 14 + max(0, y - 10) ** 2 / 700
    half = [(18.6, -36), (19, -8), (18, 16), (14.4, 32), (8, 42)]
    tear = [(-12, -46), (-6, -35), (2, -45), (9, -38)]
    ring = [*half, (0, 45), *[(-x, y) for x, y in half[::-1]], *tear]
    n = len(half) * 2 + 1
    plating(m, ring, deck, range(n - 1, len(ring)))
    m.face([(p[0] * .95, p[1] * .98, deck(p[1]) - .3) for p in ring], "rust", "deck", base=2.7, gain=3)
    m.slab([(-13, -14), (13, -14), (13, 20), (9, 25), (-9, 25), (-13, 20)], 14, 21, "ivory", "house", inset=.02, base=2.9, gain=3.4)
    m.slab(rect(-12, -14, 12, 2), 21, 28, "ivory", "bridge", inset=.03, base=3.2, gain=3.4)
    m.slab(rect(-19, -13.6, 19, -8), 25, 26.6, "ivory", "wings", base=3.8, gain=3)
    m.slab(rect(-12.6, -14.6, 12.6, 2.6), 28, 29.2, "ivory", "roof", inset=.02, base=4.2, gain=2.4)
    for x in np.arange(-10, 10, 4):
        m.face([(x, 2.2, 23), (x + 2.4, 2.2, 23), (x + 2.4, 2.2, 26), (x, 2.2, 26)], "steel", "pane", base=.4, gain=0)
    m.slab(ngon(0, 11, 6, 10, ry=7), 21, 27, "ochre", "funnel", base=3, gain=4)
    m.slab(ngon(0, 11, 4.4, 10, ry=5.4), 27, 27.3, "rust", "bore", base=0, gain=0)
    pipe(m, (0, -4, 29), (0, -4, 46), 1, "ochre", "mast", base=3)
    pipe(m, (-7, -4, 40), (7, -4, 40), .8, "ochre", "yard", base=3)
    m.slab(rect(-9, -31, 9, -19), 14, 16.6, "rust", "hatch", base=3.4, gain=3)
    m.paint(rect(-7.6, -29.6, 7.6, -20.4), "rust", "hatch", level=0)
    m.slab(rect(-4, 29, 4, 36), 15, 18, "steel", "winch", base=2.8, gain=3)
    m.paint([(-13, 6), (-4, 9), (-6, 25), (-13, 20)], "rust", "house", shift=0)
    m.paint([(4, -14), (12, -14), (12, -4)], "rust", "roof", level=3)
    return m


def fort(gun=True, seed=1):
    """One of the picket's towers from the last war: a plated house on four splayed legs, left to the birds."""
    m = Model()
    for x, y in ((-9, -8), (9, -8), (9, 8), (-9, 8)):
        pipe(m, (x * 1.7, y * 1.7, -3), (x * .8, y * .8, 27), 2, "concrete", "leg", base=2.6)
        m.slab(ngon(x * 1.68, y * 1.68, 4.2, 8), -3, 2, "concrete", "foot", base=2, gain=3)
    for a, b in (((-9, -8), (9, -8)), ((-9, 8), (9, 8)), ((-9, -8), (-9, 8)), ((9, -8), (9, 8))):
        pipe(m, (a[0] * 1.35, a[1] * 1.35, 10), (b[0] * 1.35, b[1] * 1.35, 10), .9, "rust", "brace", base=2.6)
    m.slab(ngon(0, 0, 17.5, 8, turn=22.5), 26, 28.4, "rust", "shelf", base=3, gain=3)
    m.slab(ngon(0, 0, 13.4, 8, turn=22.5), 28, 40, "rust", "house", inset=.04, base=2.5, gain=4)
    m.slab(ngon(0, 0, 14.4, 8, turn=22.5), 40, 41.4, "concrete", "roof", base=3.8, gain=3)
    m.paint([(-12, -6), (-3, -12), (4, -9), (-2, -2), (-9, 2)], "pearl", "roof", level=5)
    m.paint([(2, 4), (9, 2), (7, 9), (1, 10)], "rust", "roof", level=3)
    m.slab(rect(-4.4, -4, 5, 4), 41, 45, "rust", "hut", inset=.08, base=3, gain=4)
    for x in (-7.4, -1.4, 4.6):
        m.face([(x, 12.7, 33), (x + 2.6, 12.7, 33), (x + 2.6, 12.6, 36), (x, 12.6, 36)], "steel", "port", base=0, gain=0)
    if gun:
        m.slab(ngon(8.6, -6, 3.4, 8), 41, 43.4, "steel", "mount", base=2.4, gain=3)
        pipe(m, (8.6, -6, 43), (19, -14, 48), .9, "steel", "gun", base=2.8)
    else:
        pipe(m, (-7, 5, 41), (-7, 5, 60), .8, "rust", "pole", base=3)
        pipe(m, (-12, 5, 57), (-1, 5, 55), .7, "rust", "arm", base=3)
    return m


def shaft(m, x, y, r, height, rng, sides=13, foot=True, crown=.3):
    """A fluted spire of karst: undercut at the tide line, ribs running up to a broken point."""
    a = (np.arange(sides) + rng.uniform(-.22, .22, sides)) * 2 * np.pi / sides
    flute = 1 + .17 * np.where(np.arange(sides) % 2, 1, -1) * rng.uniform(.5, 1.2, sides)
    ring = np.stack([np.cos(a), np.sin(a) * .88], 1) * r * flute[:, None]
    lean = rng.uniform(-.2, .2, 2) * r
    courses = [(-2, .8), (3, .78), (6, 1.06), (height * .3, .92), (height * .55, .74), (height * .78, .5), (height, .16)]
    wild = rng.uniform(-.09, .09, (len(courses), sides)) * height
    peak = rng.uniform(.8, 1.12, sides)
    rings = []
    for n, (z, k) in enumerate(courses):
        zz = z * np.where(n > 3, peak, 1) + (wild[n] if n > 2 else 0)
        rings.append(np.c_[ring * k * rng.uniform(.9, 1.1, (sides, 1)) + np.array([x, y]) + lean * z / height, zz])
    for n, (low, high) in enumerate(zip(rings, rings[1:])):
        for i in range(sides):
            j = (i + 1) % sides
            green = n == 3 and rng.random() < crown
            m.face([low[i], low[j], high[j], high[i]], "scrub" if green else "karst", f"w{n}{i % 2}", base=(1.6 if n == 0 else 3.1 if n < 3 else 3.7) + rng.uniform(-.45, .45) - (.4 if i % 2 else 0) - (.6 if green else 0), gain=4.4)
    m.face(rings[-1], "karst", "tip", base=5, gain=1)


def karst(seed, r, height, spires=3):
    """A needle: one tall spire with lesser ones broken off round its foot."""
    rng = np.random.default_rng(seed)
    m = Model()
    shaft(m, 0, 0, r * .66, height, rng)
    turn = rng.uniform(0, 6.28)
    for k in range(spires):
        t = turn + k * 6.28 / spires + rng.uniform(-.5, .5)
        size = rng.uniform(.34, .52) * r
        shaft(m, np.cos(t) * r * .62, np.sin(t) * r * .56, size, height * rng.uniform(.26, .6), rng, 9, crown=.5)
    return m


def racks(rows=5, length=26, gap=6):
    """Oyster racks: stakes and slung lines standing in a few feet of water."""
    m = Model()
    for k in range(rows):
        y = (k - (rows - 1) / 2) * gap
        for x in np.linspace(-length / 2, length / 2, 5):
            m.slab(rect(x - .7, y - .7, x + .7, y + .7), 0, 5, "timber", "stake", base=2.6, gain=3)
        m.slab(rect(-length / 2, y - .5, length / 2, y + .6), 2, 3, "timber", "line", base=1.6 + k % 2, gain=2)
    return m
