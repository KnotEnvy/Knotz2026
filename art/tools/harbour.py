"""What stands in the storm harbour: cranes, stacks, sheds, tanks, tetrapods, hulls in dock. All facets, all lit by the forge."""
import numpy as np

import forge
from forge import Model, SPINE, ngon, rect

BOXES = ("redlead", "teal", "ochre", "tin", "brick", "ivory", "slate")


def beam(m, a, b, wide, z, tall, ramp, part, base=3.2, gain=3, layer="hull", weight=1.0):
    """A box girder between two plan points."""
    a, b = np.array(a, float), np.array(b, float)
    d = (b - a) / np.hypot(*(b - a))
    s = np.array([-d[1], d[0]]) * wide / 2
    m.slab([a + s, b + s, b - s, a - s], z, z + tall, ramp, part, base=base, gain=gain, layer=layer, weight=weight)


def tetrapod(seed):
    """Four concrete legs; three hold the ground and one points where it was dropped."""
    rng = np.random.default_rng(seed)
    m = Model()
    turn = rng.uniform(0, 360)
    legs = np.array([[0, 0, 1], [.94, 0, -.33], [-.47, .82, -.33], [-.47, -.82, -.33]])
    legs = legs @ forge.spin(turn, rng.uniform(-38, 38), rng.uniform(-38, 38)).T
    for d in legs:
        side = np.cross(d, [0, 0, 1] if abs(d[2]) < .9 else [1, 0, 0])
        side /= np.linalg.norm(side)
        up = np.cross(side, d)
        ring = lambda far, r: [d * far + (side * np.cos(a) + up * np.sin(a)) * r + [0, 0, 5] for a in np.arange(6) * np.pi / 3]
        low, high = ring(.6, 3.0), ring(6.4, 1.9)
        for i in range(6):
            j = (i + 1) % 6
            m.face([low[i], low[j], high[j], high[i]], "concrete", "leg", base=3.0, gain=4.2)
        m.face(high, "concrete", "end", base=3.4, gain=4)
    return m


def boxes(rows, cols, seed, tall=3, gap=.7, sparse=.12, size=(7, 16)):
    """A container block; each stack its own height, ribs across every lid."""
    rng = np.random.default_rng(seed)
    m = Model()
    w, d = size
    for c in range(cols):
        for r in range(rows):
            if rng.random() < sparse:
                continue
            n = int(rng.integers(1, tall + 1))
            x, y = (c - cols / 2) * (w + gap), (r - rows / 2) * (d + 1.4)
            for k in range(max(0, n - 2), n):
                ramp = BOXES[int(rng.choice(len(BOXES), p=[.24, .17, .14, .17, .14, .06, .08]))]
                m.slab(rect(x, y, x + w, y + d), k * 5.2, (k + 1) * 5.2 - .3, ramp, f"box{r}.{c}", base=2.9 if ramp != "ivory" else 2.4, gain=3)
            for t in np.arange(y + 2.2, y + d - 1, 3.2):
                m.paint(rect(x + 1, t, x + w - 1, t + 1), ramp, f"box{r}.{c}", shift=-1, layer="hull", weight=1.2)
    return m


def shed(width, depth, wall=9, roof=6, ramp="tin", lights=4, doors=0, bays=1, seed=1, stone="brick"):
    """A long pitched shed or a run of them: ribbed roof, lit skylights, vents along the ridge."""
    rng = np.random.default_rng(seed)
    m = Model()
    w, d = width / 2, depth / 2
    m.slab(rect(-w + 1, -d + 1, w - 1, d - .6), 0, wall, stone, "wall", base=2, gain=2.4)
    run = depth / bays
    for b in range(bays):
        y0, y1 = -d + b * run, -d + (b + 1) * run
        mid, top = (y0 + y1) / 2, wall + roof
        m.face([(-w, y0, wall), (w, y0, wall), (w, mid, top), (-w, mid, top)], ramp, f"north{b}", base=3.1, gain=2.6)
        m.face([(-w, y1, wall), (w, y1, wall), (w, mid, top), (-w, mid, top)], ramp, f"south{b}", base=2.5, gain=2.2)
        for x in (-w, w):
            m.face([(x, y0, wall), (x, y1, wall), (x, mid, top)], stone, "gable", base=2, gain=3)
        for x in np.arange(-w + 4, w - 2, 5):
            m.paint(rect(x, y0, x + 1, y1), ramp, f"north{b}", f"south{b}", shift=-1, layer="hull", weight=1.1)
        m.slab(rect(-w, mid - .8, w, mid + .8), top - .4, top + .6, ramp, "ridge", base=3.8, gain=2, weight=1.4)
        if lights:
            span = width / lights
            for k in range(lights):
                x = -w + (k + .5) * span
                if rng.random() < .22:
                    m.paint(rect(x - 3, mid + run * .14, x + 3, mid + run * .34), "puddle", f"south{b}", level=1, layer="hull", weight=1.4)
                    continue
                m.paint(rect(x - 3, mid + run * .14, x + 3, mid + run * .34), "sodium", f"south{b}", level=1, layer="glow", weight=1.5)
                m.paint(rect(x - 3, mid + run * .14, x, mid + run * .24), "sodium", f"south{b}", level=2, layer="glow", weight=1.5)
                m.paint(rect(x - .4, mid + run * .12, x + .5, mid + run * .36), ramp, f"south{b}", level=1, layer="hull", weight=2)
        for k in range(int(width / 26)):
            x = -w + 13 + k * 26 + rng.uniform(-3, 3)
            m.slab(rect(x - 2, mid - 2, x + 2, mid + 2), top - 1, top + 3, "concrete", "vent", inset=.15, base=2.6, gain=3)
    for k in range(doors):
        x = -w + (k + .5) * width / doors
        m.face([(x - 3.4, d - .5, 0), (x + 3.4, d - .5, 0), (x + 3.4, d - .5, 7), (x - 3.4, d - .5, 7)], "sodium", "door", base=2, gain=0, layer="glow", weight=2)
    return m


def silo(radius=9, height=14, ramp="concrete", roofed=True):
    m = Model()
    rim = ngon(0, 0, radius, 12)
    for i in range(12):
        j = (i + 1) % 12
        m.face([(*rim[i], 0), (*rim[j], 0), (*rim[j], height), (*rim[i], height)], ramp, "wall", base=2.4, gain=3)
        m.face([(*rim[i], height), (*rim[j], height), (*rim[j] * .9, height + .8), (*rim[i] * .9, height + .8)], ramp, "rim", base=3.6, gain=3)
    if roofed:
        for i in range(12):
            j = (i + 1) % 12
            m.face([(*rim[i] * .9, height + .8), (*rim[j] * .9, height + .8), (0, 0, height + 3)], ramp, "roof", base=3.3, gain=4)
        m.slab(ngon(0, 0, 1.6, 6), height + 2.6, height + 4, "redlead", "cap", base=3, gain=3)
        m.slab([(radius * .5, -radius * .9), (radius * .75, -radius * .7), (1.4, 0), (0, -.8)], height + 1.4, height + 3.2, ramp, "stair", base=1.8, gain=2)
    else:
        m.face([(*p * .88, height - 4) for p in rim], ramp, "float", base=1.6, gain=1)
        m.paint(rect(-.8, -radius, .8, radius), "ochre", "float", level=2, layer="hull")
    return m


def chimney(radius=5, height=34):
    m = Model()
    a, b = ngon(0, 0, radius, 10), ngon(0, 0, radius * .72, 10)
    for i in range(10):
        j = (i + 1) % 10
        m.face([(*a[i], 0), (*a[j], 0), (*b[j], height), (*b[i], height)], "brick", "wall", base=3, gain=3)
    m.slab(b * 1.16, height - 2, height, "concrete", "lip", base=3.8, gain=3)
    m.slab(b * .7, height, height + .3, "concrete", "bore", base=0, gain=0)
    return m


def gantry(reach=62, back=26, span=24):
    """Quayside crane. Boom runs east over the water, machinery house over the quay; the legs straddle its rails."""
    m = Model()
    half = span / 2
    for x in (-14, 10):
        for y in (-half, half):
            m.slab(rect(x - 2, y - 2, x + 2, y + 2), 0, 27, "ochre", "leg", base=2.4, gain=3.4)
            m.slab(rect(x - 3.4, y - 3, x + 3.4, y + 3), 0, 3, "steel", "bogie", base=2, gain=3)
        beam(m, (x, -half), (x, half), 3.4, 26, 4, "ochre", "portal", base=3)
    for y in (-half, half):
        beam(m, (-14, y), (10, y), 2.6, 12, 3, "ochre", "sill", base=2.2)
    for y in (-4.4, 4.4):
        beam(m, (-back, y), (reach, y), 3.2, 30, 5, "ochre", "boom", base=3.3, gain=3.4, weight=1.2)
    for k, x in enumerate(np.arange(-back + 2, reach + 1, 9)):
        beam(m, (x, -4), (x, 4), 1.8, 31, 2.6, "ochre", "tie", base=2.2, gain=3)
        if x + 9 <= reach:
            beam(m, (x, -4 if k % 2 else 4), (x + 9, 4 if k % 2 else -4), 1.3, 31, 1.6, "ochre", "lace", base=1.7, gain=2, weight=1.1)
    m.slab(rect(-back - 3, -7, -back + 15, 7), 34, 43, "tin", "house", inset=.06, base=3.3, gain=3)
    for x in (-back + 1, -back + 6, -back + 11):
        m.paint(rect(x - 2, -7, x - 1, 7), "tin", "house", shift=-1, layer="hull")
    m.slab(rect(-back + 2, -3, -back + 8, 3), 43, 45, "concrete", "fan", base=2, gain=3)
    m.slab(rect(-3, -2.4, 0, 2.4), 34, 52, "ochre", "mast", base=3, gain=3)
    for y in (-1.6, 1.6):
        m.face([(-1.5, y - .5, 51), (-1.5, y + .5, 51), (reach * .72, y * 2.6 + .5, 35.4), (reach * .72, y * 2.6 - .5, 35.4)], "ochre", "stay", base=3.8, gain=1, weight=1.8)
    m.paint(rect(reach - 9, -8, reach, 8), "ivory", "boom", level=3, layer="markings")
    m.paint(rect(reach - 6, -8, reach - 3, 8), "redlead", "boom", level=2, layer="markings")
    m.slab(ngon(reach - 1, 0, 1.3, 5), 35, 36.6, "scarlet", "beacon", base=3, gain=0, layer="glow", weight=2)
    return m


def trolley():
    m = Model()
    m.slab(rect(-4, -6.4, 4, 6.4), 35, 38, "steel", "trolley", base=3, gain=3)
    m.slab(rect(-6, 3, -2, 7.4), 27, 33, "ivory", "cab", base=2.8, gain=3)
    m.slab(rect(-2.6, -8.4, 2.6, 8.4), 13, 15, "redlead", "spreader", base=3, gain=3)
    return m


def hammerhead(arm=58, tail=24):
    """The dockyard's fixed giant: a lattice tower, a long arm one way and a counterweight the other."""
    m = Model()
    for x, y in ((-8, -8), (8, -8), (8, 8), (-8, 8)):
        m.slab(rect(x - 2, y - 2, x + 2, y + 2), 0, 34, "teal", "leg", base=2.2, gain=3)
    m.slab(rect(-10, -10, 10, 10), 33, 36, "teal", "deck", base=2.6, gain=3)
    m.slab(ngon(0, 0, 8, 10), 36, 41, "teal", "ring", base=2.4, gain=3.4)
    for x in (-5.2, 5.2):
        beam(m, (x, -tail), (x, arm), 3.4, 42, 5, "teal", "arm", base=3.4, gain=3.4, weight=1.2)
    for k, y in enumerate(np.arange(-tail + 3, arm, 8.5)):
        beam(m, (-5, y), (5, y), 1.8, 43, 2.4, "teal", "tie", base=2.2)
        beam(m, (-5 if k % 2 else 5, y), (5 if k % 2 else -5, min(arm, y + 8.5)), 1.3, 43, 1.6, "teal", "lace", base=1.7, weight=1.1)
    m.slab(rect(-9, -tail - 5, 9, -tail + 8), 40, 50, "concrete", "weight", inset=.05, base=3, gain=3)
    m.slab(rect(-7, -10, 7, 3), 46, 53, "brick", "winch", inset=.05, base=3.2, gain=3)
    m.slab(rect(-3, -8, 3, 1), 53, 54, "brick", "lid", base=3.8, gain=3)
    m.slab(rect(-7.4, 26, 7.4, 32), 47, 50, "steel", "crab", base=3.2, gain=3)
    m.slab(ngon(0, arm, 1.3, 5), 47, 49, "scarlet", "beacon", base=3, gain=0, layer="glow", weight=2)
    return m


def lighthouse(height=84):
    """Banded tower on a round base, gallery and lantern on top."""
    m = Model()
    m.slab(ngon(0, 0, 14, 12), 0, 5, "concrete", "base", inset=.06, base=3.2, gain=3)
    m.slab(ngon(0, 0, 10.5, 12), 5, 8, "concrete", "step", inset=.06, base=3.6, gain=3)
    n = 12
    bands = ((8, "ivory", 2.9), (26, "redlead", 2.6), (44, "ivory", 2.9), (62, "redlead", 2.6), (height - 3, "ivory", 3))
    radius = lambda z: 8.4 - 3.2 * (z - 8) / (height - 8)
    for (z0, ramp, tone), (z1, _, _) in zip(bands, bands[1:]):
        a, b = ngon(0, 0, radius(z0), n), ngon(0, 0, radius(z1), n)
        for i in range(n):
            j = (i + 1) % n
            m.face([(*a[i], z0), (*a[j], z0), (*b[j], z1), (*b[i], z1)], ramp, "tower", base=tone + .8, gain=2.6)
    m.slab(ngon(0, 0, 7.6, 10), height - 3, height - 1.6, "steel", "gallery", base=3.2, gain=3)
    m.slab(ngon(0, 0, 4.4, 8), height - 1.6, height + 9, "sodium", "lantern", base=3.6, gain=0, layer="glow", weight=1.5)
    m.slab(ngon(0, 0, 4.2, 8), height + 9, height + 12, "redlead", "cap", base=2.6, gain=4, inset=.6)
    return m


def wagon(kind="box", ramp="brick", length=17):
    m = Model()
    h = length / 2
    m.slab(rect(-2.6, -h, 2.6, h), 1, 2.6, "steel", "frame", base=1.6, gain=2)
    if kind == "box":
        m.slab(rect(-3.2, -h + .8, 3.2, h - .8), 2.6, 8, ramp, "body", inset=.05, base=2.8, gain=3)
        for y in np.arange(-h + 3, h - 1, 3.4):
            m.paint(rect(-3, y, 3, y + 1), ramp, "body", shift=-1, layer="hull")
    elif kind == "tank":
        m.loft([(-h + 1, 0, 4, 2.2, 3), (-h + 2.4, 0, 3.4, 3, 4.4), (h - 2.4, 0, 3.4, 3, 4.4), (h - 1, 0, 4, 2.2, 3)], ramp, "tank", profile=SPINE, base=3, gain=4)
        m.slab(ngon(0, 0, 1.4, 6), 7.4, 9, ramp, "dome", base=3.4, gain=3)
    else:
        m.slab(rect(-3.2, -h + .8, 3.2, h - .8), 2.6, 3.4, "timber", "bed", base=2.4, gain=2)
        for x in (-1.8, 1.8):
            m.slab(rect(x - 1.1, -h + 2, x + 1.1, h - 2), 3.4, 5.6, ramp, "load", base=3, gain=3)
    return m


def engine():
    m = Model()
    m.slab(rect(-2.8, -11, 2.8, 11), 1, 3, "steel", "frame", base=1.6, gain=2)
    m.slab(rect(-2.6, -10, 2.6, 3), 3, 8, "ochre", "hood", inset=.05, base=3, gain=3)
    m.slab(rect(-3.4, 3, 3.4, 9), 3, 11, "ochre", "cab", inset=.05, base=3.2, gain=3)
    m.slab(rect(-3.6, 3.4, 3.6, 8.6), 11, 11.8, "redlead", "roof", base=2.6, gain=2)
    m.slab(rect(-1, -7, 1, -4), 8, 9.4, "steel", "stack", base=1.4, gain=2)
    m.slab(rect(-1.6, -11.4, 1.6, -10), 5, 6.6, "sodium", "lamp", base=4, gain=0, layer="glow", weight=2)
    return m


def truck(ramp="slate", load=None):
    m = Model()
    m.slab(rect(-3, -10, 3, 9), 1, 2.4, "steel", "bed", base=1.6, gain=2)
    m.slab(rect(-3, -12.6, 3, -7.4), 2, 7, ramp, "cab", inset=.08, base=3, gain=3)
    m.paint(rect(-3, -12, 3, -10.8), "puddle", "cab", level=2, layer="hull")
    if load:
        m.slab(rect(-3.4, -6.4, 3.4, 9.6), 2.4, 7.6, load, "box", base=3, gain=3)
        for y in (-3, .4, 3.8, 7):
            m.paint(rect(-3, y, 3, y + 1), load, "box", shift=-1, layer="hull")
    for x in (-2, 2):
        m.slab(rect(x - .6, -13.2, x + .6, -12.4), 3, 4, "sodium", "lamp", base=3, gain=0, layer="glow", weight=2)
    return m


def tower(width=26, depth=22, height=16, seed=1, clock=False, stone="brick"):
    """Dockyard office: brick block, slate roof with a parapet, lit windows on the south front."""
    m = Model()
    w, d = width / 2, depth / 2
    m.slab(rect(-w, -d, w, d), 0, height, stone, "wall", base=2.6, gain=3)
    m.slab(rect(-w + 2, -d + 2, w - 2, d - 2), height, height + .6, "tin", "roof", base=2.4, gain=2)
    m.slab(rect(-w + 4, -d + 4, w - 6, 0), height + .6, height + 4, "tin", "attic", inset=.2, base=3, gain=3)
    m.slab(rect(w - 7, -d + 3, w - 4, -d + 6), height, height + 6, stone, "chimney", base=3, gain=3)
    for z in (3, 9):
        for x in np.arange(-w + 3, w - 2, 4):
            lit = (int(x * 7 + z) + seed) % 5 < 3
            m.face([(x, d + .1, z), (x + 2, d + .1, z), (x + 2, d + .1, z + 3.4), (x, d + .1, z + 3.4)], "sodium" if lit else "puddle", "pane", base=2 if lit else 0, gain=0,
                   layer="glow" if lit else "hull", weight=2.4)
    if clock:
        m.slab(rect(-4, d - 9, 4, d - 1), height, height + 20, stone, "clock", base=3, gain=3)
        m.slab(rect(-5, d - 10, 5, d), height + 20, height + 22, "concrete", "cornice", base=3.4, gain=3)
        m.slab(rect(-4, d - 9, 4, d - 1), height + 22, height + 30, "tin", "spire", inset=.8, base=3, gain=4)
        m.face([(*p, 0) for p in np.zeros((3, 2))], "tin", "none")
        m.face([(x * 3, d - .9, height + 14 + z * 3) for x, z in ngon(0, 0, 1, 8)], "sodium", "dial", base=3, gain=0, layer="glow", weight=2)
    return m


def pens(bays=3, span=34, depth=70):
    """Submarine pens: a stepped slab metres thick over side-by-side slots that open east."""
    m = Model()
    h = bays * span / 2 + 6
    m.slab(rect(-depth / 2, -h, depth / 2 - 6, h), 0, 22, "concrete", "wall", base=2.4, gain=3)
    m.slab(rect(-depth / 2 - 2, -h - 2, depth / 2, h + 2), 22, 27, "concrete", "slab", base=2.9, gain=3)
    m.slab(rect(-depth / 2 + 4, -h + 4, depth / 2 - 10, h - 4), 27, 31, "concrete", "burster", base=3.3, gain=3, inset=.03)
    for k in range(1, 2 * bays):
        y = -h + 6 + k * span / 2
        m.paint(rect(-depth / 2 + 4, y - 1, depth / 2 - 10, y + .6), "concrete", "burster", shift=-1, layer="hull")
    for x in np.arange(-depth / 2 + 12, depth / 2 - 14, 13):
        m.paint(rect(x, -h, x + 1.2, h), "concrete", "burster", shift=-1, layer="hull")
    for x, y in ((-depth / 4, -h * .5), (depth * .16, h * .42)):
        m.slab(ngon(x, y, 5, 8), 31, 34, "concrete", "vent", base=2.7, gain=3)
        m.slab(ngon(x, y, 3.4, 8), 34, 34.4, "steel", "grille", base=1, gain=1)
    for x, y, r in ((depth * .02, -h * .46, 8), (-depth * .3, h * .46, 6)):
        rng = np.random.default_rng(int(r * 9))
        torn = ngon(x, y, r, 9) + rng.uniform(-2, 2, (9, 2))
        m.paint(torn, "concrete", "burster", shift=-1, layer="hull")
        m.paint((torn - [x, y]) * .55 + [x, y], "concrete", "burster", level=0, layer="hull")
    m.slab(rect(-depth / 2 + 8, -4, depth / 2 - 30, 4), 31, 32.4, "concrete", "walk", base=3.9, gain=2)
    m.slab(rect(depth / 2 - 30, -8, depth / 2 - 16, 8), 31, 39, "concrete", "plant", inset=.06, base=3, gain=3)
    m.slab(rect(depth / 2 - 27, -5, depth / 2 - 20, 1), 39, 41, "tin", "fan", base=2.6, gain=3)
    return m


def submarine(length=104):
    """Bow north, saddle tanks low in the water, sail well forward so it shows outside the pen."""
    m = Model()
    h = length / 2
    m.loft([(-h, 0, 0, 1.6, 1.4), (-h * .93, 0, 0, 4.2, 2.4), (-h * .74, 0, 0, 6.8, 3.4), (h * .5, 0, 0, 7.4, 3.4), (h, 0, 0, 1, 1.4)], "tin", "keel", profile=SPINE, base=1.6, gain=3)
    m.slab([(0, -h + 1), (2, -h * .84), (3.4, -h * .6), (3.4, h * .6), (-3.4, h * .6), (-3.4, -h * .6), (-2, -h * .84)], 3, 4.6, "tin", "casing", base=2.6, gain=3)
    for y in np.arange(-h * .8, h * .5, 6):
        m.paint(rect(-3, y, 3, y + 1), "tin", "casing", shift=-1, layer="hull")
    m.slab([(0, -h * .42), (3, -h * .36), (3, -h * .12), (0, -h * .02), (-3, -h * .12), (-3, -h * .36)], 4, 13, "tin", "sail", inset=.1, base=3.4, gain=3)
    m.slab(rect(-1.4, -h * .34, 1.4, -h * .24), 13, 13.4, "concrete", "bridge", base=.6, gain=0)
    m.slab(rect(-.6, -h * .2, .6, -h * .17), 13, 20, "tin", "scope", base=3.8, gain=2, weight=1.6)
    m.slab(rect(-1.8, -h * .62, 1.8, -h * .54), 4, 6.4, "concrete", "mount", base=2.4, gain=3)
    m.slab(rect(-.7, -h * .72, .7, -h * .56), 5.4, 6.8, "concrete", "gun", base=3.8, gain=3, weight=1.4)
    return m


def heap(seed, rx=15, ry=11, height=9, ramp="concrete", tone=1.2):
    """Coal or ore tipped from a grab: two or three cones run together, planes falling away from the light."""
    rng = np.random.default_rng(seed)
    m = Model()
    for k in range(3):
        x, y = rng.uniform(-.42, .42) * rx * (k > 0), rng.uniform(-.3, .3) * ry * (k > 0)
        size, top = (1, height) if k == 0 else (rng.uniform(.6, .75), height * rng.uniform(.6, .8))
        ring = ngon(0, 0, 1, 9) * rng.uniform(.86, 1.08, (9, 1)) * [rx * size, ry * size] + [x, y]
        for i in range(9):
            j = (i + 1) % 9
            m.face([(*ring[i], 0), (*ring[j], 0), (x, y, top)], ramp, f"heap{k}", base=tone, gain=4.4)
    return m


def hull_on_blocks(length=150, beam_=42):
    """A cruiser half plated: finished aft, bare ribs forward, staging down both sides."""
    m = Model()
    h, b = length / 2, beam_ / 2
    width = lambda y: b * np.clip(1 - max(0, -(y + h * .3) / (h * .7)) ** 1.7, .04, 1) * (1 if y < h * .55 else 1 - .3 * ((y - h * .55) / (h * .45)) ** 2)
    rows = np.linspace(-h, h, 23)
    for k, (y0, y1) in enumerate(zip(rows, rows[1:])):
        w0, w1 = width(y0), width(y1)
        plated = y0 > -h * .12
        for s in (-1, 1):
            if plated or (k % 4 == 1 and y0 > -h * .5):
                m.face([(w0 * s * .8, y0, 1), (w1 * s * .8, y1, 1), (w1 * s, y1, 13), (w0 * s, y0, 13)], "redlead", "shell", base=2.8, gain=3)
        m.slab([(-1.4, y0), (1.4, y0), (1.4, y1), (-1.4, y1)], 0, 3, "redlead", "keel", base=2.6, gain=3)
        if not plated:
            for s in (-1, 1):
                m.face([(0, y0, 2), (0, y0 + 1.7, 2), (w0 * s * .8, y0 + 1.7, 3), (w0 * s * .8, y0, 3)], "redlead", "rib", base=3.4, gain=2, weight=1.3)
                m.face([(w0 * s * .8, y0, 3), (w0 * s * .8, y0 + 1.7, 3), (w0 * s, y0 + 1.7, 13), (w0 * s, y0, 13)], "redlead", "rib", base=3.8, gain=3, weight=1.3)
        elif y0 > h * .2:
            m.face([(-w0 + .8, y0, 12), (w0 - .8, y0, 12), (w1 - .8, y1, 12), (-w1 + .8, y1, 12)], "redlead", "deck", base=2.6, gain=2)
        elif k % 2 == 0:
            m.slab(rect(-w0 + 1, y0, w0 - 1, y0 + 2), 10, 12, "redlead", "beam", base=3.4, gain=2)
        for s in (-1, 1):
            m.slab(rect(*sorted((w0 * s, (w0 + 1.2) * s))[:1], y0, *sorted((w0 * s, (w0 + 1.2) * s))[1:], y1), 12.4, 13.4, "redlead", "strake", base=4, gain=2)
    m.slab(ngon(0, h * .42, 9, 10), 12, 15, "steel", "barbette", base=2.6, gain=3)
    m.slab(ngon(0, h * .42, 6.4, 10), 15, 15.2, "steel", "well", base=.6, gain=0)
    m.slab(rect(-9, h * .02, 9, h * .2), 12, 17, "tin", "deckhouse", inset=.05, base=2.8, gain=3)
    m.paint([(-b, h * .6), (b, h * .52), (b, h * .8), (-b, h * .86)], "tin", "deck", level=2, layer="hull")
    return m


def coaster(length=112, beam_=26, seed=4, loaded=True, light=False):
    """A feeder ship alongside: bow north, boxes in her waist, bridge aft. light: discharged, her hatches shut, in grey."""
    m = Model()
    h, b = length / 2, beam_ / 2
    side = [(0, -h), (b * .5, -h + 9), (b * .86, -h + 19), (b, -h + 32), (b, h - 8), (b * .8, h)]
    ring = np.array(side + [(-x, y) for x, y in side[:0:-1]])
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*ring[i] * [.96, .99], -2), (*ring[j] * [.96, .99], -2), (*ring[j] * [.98, 1], 1), (*ring[i] * [.98, 1], 1)], "redlead", "keel", base=1.6, gain=2)
        m.face([(*ring[i] * [.98, 1], 1), (*ring[j] * [.98, 1], 1), (*ring[j], 8), (*ring[i], 8)], "slate", "side", base=1.8, gain=2.6)
    m.face([(*p * [.94, .985], 7.4) for p in ring], "steel" if light else "brick", "deck", base=2.2, gain=2, layer="deck")
    for i in range(n):
        j = (i + 1) % n
        m.face([(*ring[i], 8), (*ring[j], 8), (*ring[j] * [.92, .98], 8), (*ring[i] * [.92, .98], 8)], "slate", "rail", base=3, gain=1)
    m.slab(rect(-b + 3, h - 24, b - 3, h - 8), 7, 15, "ivory", "house", inset=.03, base=2.7, gain=3, layer="super")
    m.slab(rect(-b + 1, h - 24, b - 1, h - 18), 15, 19, "ivory", "bridge", inset=.05, base=3.2, gain=3, layer="super")
    m.slab(rect(-3, h - 15, 3, h - 9.6), 15, 22, "steel" if light else "redlead", "funnel", inset=.1, base=2.8, gain=3, layer="super")
    for x in np.arange(-b + 4, b - 4, 4):
        m.face([(x, h - 7.9, 10), (x + 2, h - 7.9, 10), (x + 2, h - 7.9, 12.6), (x, h - 7.9, 12.6)], "sodium", "pane", base=2, gain=0, layer="glow", weight=2)
    m.slab(rect(-3, -h + 12, 3, -h + 16), 7.4, 9.4, "steel", "windlass", base=2.8, gain=3, layer="deck")
    m.slab(rect(-.7, -h + 20, .7, -h + 21.4), 7.4, 20, "ochre", "mast", base=3.4, gain=2, layer="super", weight=1.6)
    rng = np.random.default_rng(seed)
    for r in range(3):
        for c in range(3):
            x, y = (c - 1.5) * 7.4 + .3, -h + 26 + r * 19.6
            n_ = 0 if light else int(rng.integers(0 if loaded else -1, 3))
            if n_ < 1:
                m.slab(rect(x, y, x + 6.8, y + 18), 7.4, 8.4, "steel", "hatch", base=2.4, gain=2, layer="deck")
                continue
            ramp = BOXES[int(rng.integers(0, 5))]
            m.slab(rect(x, y, x + 6.8, y + 18), 7.4, 8 + n_ * 5, ramp, f"cargo{r}{c}", base=2.9, gain=3, layer="cargo")
            for t in np.arange(y + 2.4, y + 17, 3.2):
                m.paint(rect(x + .8, t, x + 6, t + 1), ramp, f"cargo{r}{c}", shift=-1, layer="cargo", weight=1.2)
    return m


def liner(length=196, beam_=33):
    """The evening boat, still lit for passengers who never boarded: black hull, white tiers, two raked funnels, boats swung in."""
    m = Model()
    h, b = length / 2, beam_ / 2
    side = [(0, -h), (b * .34, -h + 12), (b * .66, -h + 28), (b * .9, -h + 48), (b, -h + 72), (b, h - 34), (b * .86, h - 14), (b * .5, h - 3)]
    ring = np.array(side + [(0, h)] + [(-x, y) for x, y in side[:0:-1]])
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*ring[i] * [.95, .99], -2), (*ring[j] * [.95, .99], -2), (*ring[j] * [.97, 1], 1), (*ring[i] * [.97, 1], 1)], "redlead", "keel", base=1.4, gain=2)
        m.face([(*ring[i] * [.97, 1], 1), (*ring[j] * [.97, 1], 1), (*ring[j], 9), (*ring[i], 9)], "slate", "side", base=1.2, gain=2.4)
        m.face([(*ring[i], 9), (*ring[j], 9), (*ring[j] * [.93, .985], 9.4), (*ring[i] * [.93, .985], 9.4)], "ivory", "rail", base=2, gain=1.4)
    m.face([(*p * [.93, .985], 8.6) for p in ring], "timber", "deck", base=1.6, gain=1.4, layer="deck")
    tiers = ((-h + 46, h - 22, b - 3.4, 8.6, 14), (-h + 54, h - 34, b - 5.4, 14, 19), (-h + 60, h - 52, b - 8, 19, 23.4))
    for k, (y0, y1, half, z0, z1) in enumerate(tiers):
        m.slab([(0, y0 - 5), (half * .7, y0 - 2), (half, y0 + 4), (half, y1), (-half, y1), (-half, y0 + 4), (-half * .7, y0 - 2)], z0, z1, "ivory", f"tier{k}", inset=.02, base=1.5 + k * .3, gain=2.4, layer="super")
        for y in np.arange(y0 + 6, y1 - 4, 5.2):
            if (int(y * 7) + k) % 5:
                m.face([(half + .1, y, z0 + 1.4), (half + .1, y + 2.6, z0 + 1.4), (half + .1, y + 2.6, z0 + 3.6), (half + .1, y, z0 + 3.6)], "sodium", "pane", base=2, gain=0, layer="glow", weight=1.6)
        for x in np.arange(-half + 2, half - 2, 3.6):
            m.face([(x, y1 + .1, z0 + 1.4), (x + 2, y1 + .1, z0 + 1.4), (x + 2, y1 + .1, z0 + 3.6), (x, y1 + .1, z0 + 3.6)], "sodium", "pane", base=2, gain=0, layer="glow", weight=1.8)
    m.slab(rect(-b + 2, -h + 58, b - 2, -h + 65), 19, 25, "ivory", "wing", inset=.03, base=2.2, gain=3, layer="super")
    for y in np.arange(-h + 78, h - 42, 13):
        for x in (-1, 1):
            m.slab([(x * (b - 5.6) - 1.3, y + 1.6), (x * (b - 5.6), y), (x * (b - 5.6) + 1.3, y + 1.6), (x * (b - 5.6) + 1.3, y + 8), (x * (b - 5.6), y + 9.6), (x * (b - 5.6) - 1.3, y + 8)], 19, 21.4, "ochre", "boat", base=2.6, gain=3, layer="super", weight=1.3)
    for y in (-h + 84, -h + 118):
        m.loft([(y - 5.6, 0, 23.4, 2.6, 13), (y - 3, 0, 23.4, 4, 13), (y + 3.4, 0, 23.4, 4, 13), (y + 6, 0, 23.4, 2.6, 13)], "redlead", "funnel", base=2.9, gain=4, layer="super")
        m.slab(rect(-3, y - 3.6, 3, y + 4), 36.2, 37.2, "slate", "cap", base=1.2, gain=2, layer="super")
    m.slab(rect(-4, -h + 134, 4, -h + 141), 23.4, 25, "puddle", "skylight", base=2.4, gain=2, layer="super")
    for y in (-h + 30, h - 16):
        m.slab(rect(-.8, y, .8, y + 1.6), 8.6, 30, "ochre", "mast", base=3.4, gain=2, layer="super", weight=1.6)
    for x in (-5, 3):
        m.slab(rect(x, -h + 32, x + 2.4, -h + 38), 8.6, 10.6, "slate", "winch", base=2.4, gain=3, layer="deck")
    return m


def tug():
    """Broad and low, tyres all round, wheelhouse forward and a towing deck aft."""
    m = Model()
    side = [(0, -17), (4.4, -13.4), (7.4, -7), (8.2, 2), (7.8, 10), (5.6, 15.6)]
    ring = np.array(side + [(-x, y) for x, y in side[:0:-1]])
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*ring[i] * .94, -2), (*ring[j] * .94, -2), (*ring[j] * .98, .8), (*ring[i] * .98, .8)], "redlead", "keel", base=1.4, gain=2)
        m.face([(*ring[i] * .98, .8), (*ring[j] * .98, .8), (*ring[j], 5), (*ring[i], 5)], "steel", "side", base=1.4, gain=2.4)
        m.face([(*ring[i], 5), (*ring[j], 5), (*ring[j] * .86, 5.2), (*ring[i] * .86, 5.2)], "steel", "fender", base=2.6, gain=2)
    m.face([(*p * .86, 4) for p in ring], "redlead", "deck", base=2.3, gain=2, layer="deck")
    m.slab([(-4, -9), (4, -9), (5, -5), (5, 4), (-5, 4), (-5, -5)], 4, 10, "ivory", "house", inset=.05, base=2.8, gain=3, layer="super")
    m.slab([(-3.4, -8), (3.4, -8), (4, -5), (4, -1), (-4, -1), (-4, -5)], 10, 15, "ivory", "wheel", inset=.08, base=3.4, gain=3, layer="super")
    m.slab(rect(-2.6, 0, 2.6, 4), 10, 16, "ochre", "funnel", inset=.12, base=3, gain=3, layer="super")
    m.paint(rect(-3, 1, 3, 2.4), "steel", "funnel", level=1, layer="super")
    m.slab(rect(-1.6, 7, 1.6, 9.4), 4, 6.6, "steel", "winch", base=3, gain=3, layer="deck")
    for x in (-3, 1.4):
        m.face([(x, -8.4, 11.6), (x + 1.8, -8.4, 11.6), (x + 1.8, -8.2, 14), (x, -8.2, 14)], "sodium", "pane", base=3, gain=0, layer="glow", weight=2)
    m.slab(rect(-.7, -2.6, .7, -1.2), 15, 21, "sodium", "masthead", base=3, gain=0, layer="glow", weight=1.8)
    return m


def workboat():
    m = Model()
    side = [(0, -12.6), (3, -8.6), (4.6, -2), (4.6, 7), (3.8, 11.4)]
    ring = np.array(side + [(-x, y) for x, y in side[:0:-1]])
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*ring[i] * .92, -1.6), (*ring[j] * .92, -1.6), (*ring[j] * .97, .6), (*ring[i] * .97, .6)], "tin", "keel", base=1, gain=2)
        m.face([(*ring[i] * .97, .6), (*ring[j] * .97, .6), (*ring[j], 3.6), (*ring[i], 3.6)], "ochre", "side", base=2.6, gain=2.6)
    m.face([(*p * .86, 3) for p in ring], "tin", "deck", base=1.9, gain=2, layer="deck")
    m.slab(rect(-3, -6, 3, 0), 3, 8, "ivory", "house", inset=.08, base=3, gain=3, layer="super")
    m.slab(rect(-3.2, -5.4, 3.2, -1), 8, 8.8, "ochre", "roof", base=3.2, gain=2, layer="super")
    m.slab(rect(-2, 4, 2, 8), 3, 5, "redlead", "gear", base=2.8, gain=3, layer="deck")
    m.slab(rect(-.7, -3.6, .7, -2.2), 8.8, 12, "sodium", "masthead", base=3, gain=0, layer="glow", weight=1.8)
    return m


def barge(seed=1, load="concrete"):
    """A dumb hopper barge, square at both ends, coal heaped in her holds."""
    m = Model()
    for a, b, inset, z0, z1, ramp, part, base in ((10, 27, .06, -2, 1, "brick", "keel", 1), (10.4, 27.6, .02, 1, 5, "tin", "side", 1.4)):
        m.slab([(-a + 3, -b), (a - 3, -b), (a, -b + 5), (a, b), (-a, b), (-a, -b + 5)], z0, z1, ramp, part, inset=inset, base=base, gain=2.6)
    for k, y in enumerate((-15, 1, 17)):
        m.slab(rect(-7.6, y - 6.8, 7.6, y + 6.8), 5, 5.3, "concrete", "hold", base=.6, gain=0, layer="deck")
        rng = np.random.default_rng(seed * 9 + k)
        ring = ngon(0, 0, 1, 8) * rng.uniform(.88, 1.05, (8, 1)) * [6.8, 6.2] + [0, y]
        for i in range(8):
            j = (i + 1) % 8
            m.face([(*ring[i], 5.4), (*ring[j], 5.4), (rng.uniform(-1, 1), y, 9)], load, "load", base=1.3 if load == "concrete" else 2.2, gain=4, layer="cargo")
    m.slab(rect(-2, -26, 2, -24), 5, 7, "steel", "bitts", base=3, gain=3, layer="deck")
    return m


def log_raft(seed=4):
    """Three cribs of timber chained nose to tail, waiting for a mill that has shut."""
    m, rng = Model(), np.random.default_rng(seed)
    for k, y in enumerate((-30, 0, 30)):
        for n, x in enumerate(np.arange(-12.4, 13, 3.6)):
            a, b = y - 13 + rng.uniform(-1.6, 1.6), y + 13 + rng.uniform(-1.6, 1.6)
            m.slab(rect(x - 1.6, a, x + 1.6, b), -1.6, .8, "timber", "keel", base=1, gain=2)
            m.slab(rect(x - 1.7, a, x + 1.7, b), .8, 3 + rng.uniform(0, .8), "timber", f"log{k}{n}", inset=.05, base=rng.choice([1.5, 1.9, 2.3]), gain=3, layer="deck")
        for t in (-9, 9):
            beam(m, (-14, y + t), (14, y + t), 1.6, 3.8, 1.2, "steel", "chain", base=2, layer="deck", weight=1.2)
    return m


def net_boom():
    """The harbour's gate against submarines: steel floats and spiked baulks holding a net nobody sees."""
    m = Model()
    for k, x in enumerate(np.arange(-42, 43, 14)):
        y = 2.4 * np.sin(k * 1.1)
        m.slab(ngon(x, y, 3.9, 8), -1.6, .8, "redlead", "keel", base=1.2, gain=3)
        m.slab(ngon(x, y, 4.2, 8), .8, 5, "redlead" if k % 3 == 0 else "tin", f"float{k}", inset=.16, base=2.2, gain=3.6)
        m.slab(ngon(x, y, 1.2, 6), 5, 6.6, "steel", f"eye{k}", base=3, gain=3)
        if x < 42:
            z = 2.4 * np.sin((k + 1) * 1.1)
            beam(m, (x + 4, y), (x + 10, z), 3, .4, 2.4, "timber", "baulk", base=1.8)
            for t in (5.4, 7, 8.6):
                beam(m, (x + t, (y + z) / 2 - 3), (x + t, (y + z) / 2 + 3), 1, 2.8, 1, "steel", "spike", base=2.6, weight=1.3)
    return m


def buoy(ramp="redlead"):
    """Channel buoy: a drum, an open cage and a lamp."""
    m = Model()
    m.slab(ngon(0, 0, 4.2, 8), -1.5, .8, ramp, "keel", base=1.2, gain=3)
    m.slab(ngon(0, 0, 4.6, 8), .8, 3, ramp, "drum", inset=.08, base=2.8, gain=3.4)
    m.slab(ngon(0, 0, 2.4, 6), 3, 10, ramp, "cage", inset=.4, base=2.4, gain=4)
    m.slab(ngon(0, 0, 1.2, 6), 10, 12, "sodium", "lamp", base=3, gain=0, layer="glow", weight=2)
    return m
