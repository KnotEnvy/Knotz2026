"""Things that stand on the islands, built as facets so they share the fleet's light: palms, crowns, rocks, huts."""
import numpy as np

import forge
from forge import Model


def palm(seed, reach=12, fronds=8, height=9):
    """Fronds arch from the crown; each is two leaf blades folded down from a midrib with a notched edge."""
    rng = np.random.default_rng(seed)
    m = Model()
    start = rng.uniform(0, 6.28)
    for k in range(fronds):
        a = start + (k + rng.uniform(-.28, .28)) * 2 * np.pi / fronds
        length = reach * rng.uniform(.78, 1.12)
        bend = rng.uniform(-.45, .45)
        rise = height + rng.uniform(-.8, 1.2)
        steps = np.linspace(0, 1, 6)
        rib = np.array([[np.cos(a + bend * t) * length * t, np.sin(a + bend * t) * length * t, rise + 3.2 * t - 7.5 * t * t] for t in steps])
        wide = np.array([.5, 1.7, 2.3, 2.1, 1.4, 0]) * reach / 11
        for i in range(5):
            along = rib[i + 1] - rib[i]
            side = np.array([-along[1], along[0], 0]) / (np.hypot(*along[:2]) + 1e-6)
            sweep = along * .75
            for s in (1, -1):
                edge0 = rib[i] + side * s * wide[i] * .55 + sweep * .4 - [0, 0, wide[i] * .5]
                edge1 = rib[i + 1] + side * s * wide[i + 1] + sweep * (.55 if i < 4 else 0) - [0, 0, wide[i + 1] * .8]
                m.face([rib[i], edge0, edge1, rib[i + 1]], "jungle", "frond", base=3.2, gain=4.6)
    m.slab(forge.ngon(0, 0, 1.1, 5), height - 1, height + 1.4, "timber", "heart", base=2, gain=3)
    return m


def crown(seed, radius=8, height=7, leaf=3.0, tone=2.9, ramp="jungle"):
    """A broadleaf crown: leaves laid over an uneven dome, each a single tilted plane."""
    rng = np.random.default_rng(seed)
    m = Model()
    lobes, phase = rng.integers(3, 5), rng.uniform(0, 6.28)
    dome = lambda a: radius * (1 + .2 * np.cos(a * lobes + phase) + .08 * np.cos(a * 2 - phase))
    m.slab(np.array([(np.cos(a) * dome(a) * .82, np.sin(a) * dome(a) * .82) for a in np.linspace(0, 6.28, 12, endpoint=False)]),
           0, height * .45, ramp, "under", inset=.2, base=.6, gain=1.5)
    count = int(5.2 * (radius / leaf) ** 2)
    for k in range(count):
        r = np.sqrt((k + .5) / count)
        a = k * 2.39996 + rng.uniform(-.25, .25)
        out = r * dome(a)
        z = height * (np.sqrt(max(0, 1 - (r * .93) ** 2)) * .75 + .25)
        turn = a + rng.uniform(-.7, .7)
        d, s = np.array([np.cos(turn), np.sin(turn)]), np.array([-np.sin(turn), np.cos(turn)])
        c = np.array([np.cos(a), np.sin(a)]) * out
        size = leaf * rng.uniform(.8, 1.25)
        droop = .25 + r * .75 + rng.uniform(-.2, .25)
        tip, tail = c + d * size, c - d * size * .7
        left, right = c + s * size * .62, c - s * size * .62
        m.face([(*tail, z + size * droop * .6), (*left, z - .3), (*tip, z - size * droop), (*right, z - .3)], ramp, "leaf", base=tone, gain=4.4)
    return m


def rock(seed, width=8, depth=6, height=6, sides=7):
    rng = np.random.default_rng(seed)
    m = Model()
    n = sides
    a = np.sort((np.arange(n) + rng.uniform(-.3, .3, n)) * 2 * np.pi / n)
    foot = np.stack([np.cos(a) * width / 2, np.sin(a) * depth / 2], 1) * rng.uniform(.85, 1.15, (n, 1))
    peak = rng.uniform(-.18, .18, 2) * [width, depth] - [.4, 1]
    ledge = peak + (foot - peak) * rng.uniform(.42, .72, (n, 1))
    high = height * rng.uniform(.75, 1, n)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*foot[i], -1), (*foot[j], -1), (*ledge[j], high[j]), (*ledge[i], high[i])], "rock", "rock", base=2.3, gain=3.6)
        m.face([(*ledge[i], high[i]), (*ledge[j], high[j]), (*peak, height * 1.12)], "rock", "rock", base=2.9, gain=3.6)
    return m


def crag(seed, width, depth, height, sides=13):
    """A cliff-sided block: broken walls in two courses with scree at the foot and scrub on the flat top."""
    rng = np.random.default_rng(seed)
    m = Model()
    a = np.sort((np.arange(sides) + rng.uniform(-.32, .32, sides)) * 2 * np.pi / sides)
    shape = np.stack([np.cos(a) * width / 2, np.sin(a) * depth / 2], 1) * rng.uniform(.78, 1.12, (sides, 1))
    course = shape * rng.uniform(.8, .92, (sides, 1))
    top = shape * rng.uniform(.6, .78, (sides, 1)) + [-1.5, -1.5]
    mid, high = height * rng.uniform(.4, .6, sides), height * rng.uniform(.88, 1.06, sides)
    for i in range(sides):
        j = (i + 1) % sides
        m.face([(*shape[i], -1), (*shape[j], -1), (*course[j], mid[j]), (*course[i], mid[i])], "rock", "foot", base=2.9, gain=3.4)
        split_ = course[i] * .5 + course[j] * .5
        crown_ = top[i] * .5 + top[j] * .5
        lip, brow = (mid[i] + mid[j]) / 2 + rng.uniform(-2, 1), (high[i] + high[j]) / 2
        bulge = split_ * rng.uniform(.94, 1.08)
        m.face([(*course[i], mid[i]), (*bulge, lip), (*crown_, brow), (*top[i], high[i])], "rock", "wall", base=3.3, gain=3.8)
        m.face([(*bulge, lip), (*course[j], mid[j]), (*top[j], high[j]), (*crown_, brow)], "rock", "wall", base=3.3, gain=3.8)
        m.face([(*top[i], high[i]), (*crown_, brow), (*top[j], high[j]), (*(top.mean(0)), height)], "jungle", "scrub", base=2.2, gain=0)
    return m


def coral(seed, kind, radius, ramp):
    """Reef growth seen through water: boulder heads, plates on a stalk, and staghorn thickets."""
    rng = np.random.default_rng(seed)
    if kind == "stag":
        return crown(seed, radius, radius * .5, leaf=1.9, tone=1.9, ramp=ramp)
    m = Model()
    n = 9
    a = np.arange(n) * 2 * np.pi / n + rng.uniform(0, 1)
    rim = np.stack([np.cos(a), np.sin(a) * .86], 1) * radius * rng.uniform(.8, 1.12, (n, 1))
    if kind == "plate":
        m.slab(rim * .9 + .8, 0, .3, ramp, "shade", base=0, gain=0)
        m.slab(rim, 2, 3, ramp, "plate", base=2.4, gain=2.4, inset=.06)
        m.slab(rim * .58 - .3, 3, 3.8, ramp, "tier", base=2.9, gain=2.4, inset=.1)
        return m
    levels = [(1, 0), (.86, .55), (.5, .92)]
    for (r0, z0), (r1, z1) in zip(levels, levels[1:]):
        for i in range(n):
            j = (i + 1) % n
            m.face([(*rim[i] * r0, z0 * radius), (*rim[j] * r0, z0 * radius), (*rim[j] * r1, z1 * radius), (*rim[i] * r1, z1 * radius)],
                   ramp, "head", base=2.0, gain=3)
    m.face([(*p * .5, .92 * radius) for p in rim], ramp, "head", base=2.2, gain=3)
    return m


def log(length=11, turn=20):
    m = Model()
    m.loft([(-length / 2, 0, 0, 1.3, 2), (length / 2, .6, 0, 1, 1.6)], "timber", "log", profile=forge.SPINE, base=3.2, gain=3.6)
    m.slab(forge.rect(.4, -1, 2.6, -.2), .4, 1.2, "timber", "stub", base=3, gain=3)
    return m


def hut(width=13, depth=10, wall=5, roof=5, ramp="timber"):
    m = Model()
    w, d = width / 2, depth / 2
    m.slab(forge.rect(-w + 1, -d + 1, w - 1, d - 1), 0, wall, "timber", "wall", base=2, gain=3)
    a, b, c, e = (-w, -d, wall), (w, -d, wall), (w, d, wall - .6), (-w, d, wall - .6)
    r0, r1 = (-w + 2.4, 0, wall + roof), (w - 2.4, 0, wall + roof)
    for f in ([a, b, r1, r0], [e, c, r1, r0], [a, e, r0], [b, c, r1]):
        m.face(f, ramp, "roof", base=3.1, gain=2.8)
    for x in np.arange(-w + 3, w - 2, 2.6):
        m.paint(forge.rect(x, -d, x + 1, d), ramp, "roof", shift=-1, layer="hull", weight=1.3)
    m.slab(forge.rect(-w + 2, -.6, w - 2, .6), wall + roof - .4, wall + roof + .5, ramp, "cap", base=3.6, gain=2, weight=1.4)
    return m


def jetty(length=34, width=6):
    m = Model()
    y = 0
    k = 0
    while y < length:
        run = 2.0
        m.slab(forge.rect(-width / 2 + (k % 5 == 3) * .8, y, width / 2, y + run), 2, 2.8, "timber", f"plank{k % 2}", base=3.1 if k % 3 else 2.4, gain=2)
        y += run
        k += 1
    for py in np.arange(2, length, 8):
        for s in (-1, 1):
            m.slab(forge.rect(s * width / 2 - .6, py, s * width / 2 + .6, py + 1.2), -1, 4.6, "timber", "post", base=1.6, gain=3)
    return m


def render(model, size, foot=None, cast=1.0, heading=0):
    r = forge.render(model, size, centre=foot or (size[0] / 2, size[1] / 2), relief=1.4, cast=cast, turn=forge.spin(heading))
    return r.image()
