"""What the Crown's builders set on the rock: drowned temples, iron towers, lances, chains, and what the sea did to visitors."""
import numpy as np

import palette
from forge import Model, SPINE, ngon, rect
from harbour import beam
from terrain import paint


def link(length=13):
    m = Model()
    a, b = length / 2, length * .3
    ring = [(0, -a), (b * .8, -a * .72), (b, 0), (b * .8, a * .72), (0, a), (-b * .8, a * .72), (-b, 0), (-b * .8, -a * .72)]
    for p, q in zip(ring, ring[1:] + ring[:1]):
        beam(m, p, q, 2.9, -1.4, 2.8, "iron", "link", base=2.8, gain=4)
    return m


def drum(m, x, y, r, z0, z1, ramp="ashlar", sides=8, base=2.6, gain=4, cap=True):
    ring = ngon(x, y, r, sides)
    for i in range(sides):
        j = (i + 1) % sides
        m.face([(*ring[i], z0), (*ring[j], z0), (*ring[j], z1), (*ring[i], z1)], ramp, "drum", base=base, gain=gain)
    if cap:
        m.face([(*p, z1) for p in ring], ramp, "cap", base=base + 1.2, gain=2)


def temple(cols=5, rows=3, gap=11, height=17, broken=.35, seed=1, light=True):
    """A colonnade on three steps with half its roof gone; whatever burns inside is violet."""
    rng = np.random.default_rng(seed)
    m = Model()
    w, d = (cols - 1) * gap / 2, (rows - 1) * gap / 2
    for k in range(3):
        g = 9 - k * 2.4
        m.slab(rect(-w - g, -d - g, w + g, d + g), k * 2.4, (k + 1) * 2.4, "ashlar", f"step{k}", base=2 + k * .4, gain=3)
    if light:
        m.slab(ngon(0, 0, 4.4, 8), 7.2, 7.6, "violet", "well", base=.6, gain=0, layer="glow", weight=1.4)
        m.slab(ngon(0, 0, 2, 8), 7.6, 8, "violet", "well", base=1.6, gain=0, layer="glow", weight=1.5)
    spots = [(c, r) for r in range(rows) for c in range(cols) if r in (0, rows - 1) or c in (0, cols - 1)]
    lost = {s for s in spots if rng.random() < broken}
    for c, r in spots:
        x, y = c * gap - w, r * gap - d
        drum(m, x, y, 2.7, 7, rng.uniform(10, 14) if (c, r) in lost else height)
    for (c, r), (e, f) in [((c, r), (c + 1, r)) for c, r in spots] + [((c, r), (c, r + 1)) for c, r in spots]:
        if (e, f) in spots and (c, r) not in lost and (e, f) not in lost:
            beam(m, (c * gap - w - 2 * (e > c), r * gap - d - 2 * (f > r)), (e * gap - w + 2 * (e > c), f * gap - d + 2 * (f > r)), 6, height, 4, "ashlar", "lintel", base=3, gain=3)
    return m


def battery(radius=23, seed=2):
    """A gun house from the first war: cracked iron dome on a stone ring, one barrel gone and the other bowed into the sea."""
    m = Model()
    for k, (r, z) in enumerate(((1.42, 5), (1.2, 10))):
        m.slab(ngon(0, 0, radius * r, 12), z - 5, z, "ashlar", f"ring{k}", inset=.02, base=2.2 + k * .5, gain=3)
    for a in np.arange(12) * np.pi / 6 + .26:
        m.slab(ngon(np.cos(a) * radius * 1.3, np.sin(a) * radius * 1.3, 3, 4), 5, 10, "ashlar", "tooth", base=2.6, gain=3)
    lower, upper, crown_ = ngon(0, 0, radius, 12), ngon(0, 0, radius * .82, 12), ngon(-1, -1, radius * .42, 12)
    for i in range(12):
        j = (i + 1) % 12
        m.face([(*lower[i], 10), (*lower[j], 10), (*upper[j], 17), (*upper[i], 17)], "iron", "wall", base=1.8, gain=4)
        if i != 1:
            m.face([(*upper[i], 17), (*upper[j], 17), (*crown_[j], 23), (*crown_[i], 23)], "iron", "dome", base=2.4, gain=4.4)
    m.slab(crown_, 23, 24, "iron", "hatch", base=2.6, gain=3)
    m.slab(ngon(-1, -1, radius * .24, 8), 24, 24.4, "iron", "bore", base=.4, gain=0)
    beam(m, (7, radius * .6), (12, radius * 1.9), 5, 13, 5, "iron", "barrel", base=2.4, gain=4)
    m.slab(rect(-10, radius * .74, -4, radius * .98), 12, 17, "iron", "port", base=.6, gain=1)
    return m


def tower(height=46, radius=11, fire=True):
    """Beacon: an iron tower tapering to a bowl held in a ring of spikes."""
    m = Model()
    levels = ((0, 1.25), (6, 1.25), (6.1, 1), (height * .55, .78), (height * .55 + .1, .92), (height * .55 + 4, .92), (height * .55 + 4.1, .7), (height, .6))
    for (z0, a), (z1, b) in zip(levels, levels[1:]):
        lo, hi = ngon(0, 0, radius * a, 8), ngon(0, 0, radius * b, 8)
        for i in range(8):
            j = (i + 1) % 8
            m.face([(*lo[i], z0), (*lo[j], z0), (*hi[j], z1), (*hi[i], z1)], "iron", f"wall{z0}", base=2.2, gain=4.4)
    m.slab(ngon(0, 0, radius * .86, 8), height, height + 3, "iron", "bowl", inset=-.12, base=2.8, gain=3)
    m.slab(ngon(0, 0, radius * .62, 8), height + 3, height + 3.4, "fire", "coals", base=1.6 if fire else 0, gain=0, layer="glow" if fire else "hull")
    for a in np.arange(8) * np.pi / 4 + .39:
        x, y = np.cos(a) * radius * .92, np.sin(a) * radius * .92
        m.slab(ngon(x, y, 1.5, 4), height + 2, height + 13, "iron", "spike", inset=.8, base=3, gain=4)
    for z in (height * .3, height * .72):
        m.face([(-1.2, radius * .82, z), (1.2, radius * .82, z), (1.2, radius * .8, z + 5), (-1.2, radius * .8, z + 5)], "violet", "slit", base=1.8, gain=0, layer="glow", weight=2)
    return m


def lance(height=96, radius=7, lit=True):
    """The Crown's mark: a four-sided iron blade standing on its butt, split by one line of light."""
    m = Model()
    m.slab(ngon(0, 0, radius * 1.7, 8), 0, 4, "ashlar", "plinth", inset=.06, base=2.6, gain=3)
    foot, wide = [(0, -radius * .7), (radius * .7, 0), (0, radius * .7), (-radius * .7, 0)], [(0, -radius), (radius, 0), (0, radius), (-radius, 0)]
    for i in range(4):
        j = (i + 1) % 4
        m.face([(*foot[i], 4), (*foot[j], 4), (*wide[j], height * .34), (*wide[i], height * .34)], "iron", f"low{i}", base=(2.4, 1.6, 3.6, 4)[i], gain=1.5)
        m.face([(*wide[i], height * .34), (*wide[j], height * .34), (0, 0, height)], "iron", f"blade{i}", base=(2.6, 1.4, 3.8, 4.4)[i], gain=1.5)
    if lit:
        m.face([(-.7, radius * .72, height * .2), (.7, radius * .72, height * .2), (.5, radius * .42, height * .62), (-.5, radius * .42, height * .62)], "violet", "seam", base=2.2, gain=0, layer="glow", weight=2)
    return m


def keep(width=58, depth=46, height=26):
    """Iron block house: battered walls, a stepped roof, teeth all round, narrow violet windows to the south."""
    m = Model()
    w, d = width / 2, depth / 2
    cut = lambda k: [(-w * k + 7, -d * k), (w * k - 7, -d * k), (w * k, -d * k + 7), (w * k, d * k - 7), (w * k - 7, d * k), (-w * k + 7, d * k), (-w * k, d * k - 7), (-w * k, -d * k + 7)]
    m.slab(cut(1.08), 0, 5, "ashlar", "foot", inset=.02, base=2.4, gain=3)
    m.slab(cut(1), 5, height, "iron", "wall", inset=.07, base=2, gain=4)
    m.slab(cut(.97), height, height + 4, "iron", "cornice", base=3, gain=3.4)
    for x in np.arange(-w + 8, w - 6, 8):
        for y in (-d * .97, d * .97 - 3):
            m.slab(rect(x, y, x + 4, y + 3), height + 4, height + 7.5, "iron", "tooth", base=3.2, gain=3)
    for y in np.arange(-d + 9, d - 8, 8):
        for x in (-w * .97, w * .97 - 3):
            m.slab(rect(x, y, x + 3, y + 4), height + 4, height + 7.5, "iron", "tooth", base=3.2, gain=3)
    m.slab(cut(.66), height + 4, height + 11, "iron", "upper", inset=.06, base=2.6, gain=4)
    m.slab(cut(.4), height + 11, height + 17, "iron", "top", inset=.14, base=3, gain=4)
    m.slab(ngon(0, 0, 4.4, 8), height + 17, height + 17.4, "violet", "eye", base=1.6, gain=0, layer="glow", weight=1.4)
    for x in np.arange(-w + 11, w - 9, 9):
        m.face([(x, d + .1, 10), (x + 2.2, d + .1, 10), (x + 2.2, d - .8, 18), (x, d - .8, 18)], "violet", "pane", base=1.7, gain=0, layer="glow", weight=2)
    return m


def hulk(part="bow", length=66, beam_=21):
    """Half a warship, torn across: rusted plates, a tilted deck, ribs at the break."""
    m = Model()
    h, b = length / 2, beam_ / 2
    if part == "bow":
        side = [(0, -h), (b * .5, -h * .7), (b * .84, -h * .34), (b, h * .1), (b, h * .7), (b * .8, h * .84), (b * .5, h * .6)]
    else:
        side = [(b * .3, -h * .66), (b * .7, -h * .86), (b, -h * .6), (b, h * .5), (b * .84, h * .82), (b * .4, h)]
    ring = np.array(side + [(-x, y - (3 if part == "bow" else -3)) for x, y in side[::-1] if x])
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*ring[i] * [.92, .98], -2), (*ring[j] * [.92, .98], -2), (*ring[j], 8), (*ring[i], 8)], "rust", "keel" if part == "hull" else "side", base=1.6, gain=3)
        m.face([(*ring[i], 8), (*ring[j], 8), (*ring[j] * [.86, .96], 8.2), (*ring[i] * [.86, .96], 8.2)], "rust", "rail", base=2.8, gain=2)
    m.face([(*p * [.86, .96], 7) for p in ring], "iron", "deck", base=1.8, gain=2)
    if part == "bow":
        m.slab(ngon(0, h * .02, 6.6, 8), 7, 12, "iron", "turret", inset=.1, base=2.4, gain=3)
        beam(m, (-2, -h * .1), (-5, -h * .52), 2, 9, 2, "iron", "gun", base=3)
        beam(m, (2, -h * .1), (3, -h * .5), 2, 9, 2, "iron", "gun", base=3)
        m.slab(rect(-6, h * .3, 6, h * .56), 7, 17, "iron", "bridge", inset=.12, base=2.6, gain=3)
    else:
        m.slab(ngon(0, -h * .3, 4.6, 8), 7, 14, "rust", "funnel", inset=.1, base=2.4, gain=4)
        m.slab(ngon(0, -h * .3, 3, 8), 14, 14.3, "rust", "bore", base=0, gain=0)
        m.slab(ngon(0, h * .3, 6.2, 8), 7, 11, "iron", "turret", inset=.1, base=2.4, gain=3)
        beam(m, (3, h * .4), (8, h * .8), 2, 8, 2, "iron", "gun", base=3)
    edge = h * .66 if part == "bow" else -h * .7
    for x in np.linspace(-b * .7, b * .7, 5):
        beam(m, (x, edge), (x * 1.1, edge + (9 if part == "bow" else -9)), 1.8, 1, 2, "rust", "rib", base=2.6)
    return m


def flame(k, frames=8, size=(15, 21)):
    """Beacon fire leaning downwind, drawn face on: tongues that climb, thin and part from the fire below them."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w] + .5
    up, t = (h - 1 - y) / (h - 3), k / frames
    field = np.zeros((h, w))
    for n, (at, tall, wide) in enumerate(((.32, .72, 3), (.5, 1, 3.8), (.7, .62, 2.6))):
        reach = tall * (.8 + .2 * np.sin(2 * np.pi * (t + n * .37)))
        mid = w * at + np.maximum(up, 0) ** 1.4 * 3.4 + np.sin(2 * np.pi * (up * 1.1 - t + n * .3)) * 1.3 * up
        body = 1 - np.abs(x - mid) / (wide * np.clip(1.05 - up / reach, .02, 1) ** .75)
        field = np.maximum(field, np.where(up < reach, body * (1 - .45 * up / reach), 0))
    cut = (field > .42) & (np.sin(2 * np.pi * (up * 1.6 - t)) > .93) & (up > .5)
    image = np.zeros((h, w, 4), np.uint8)
    for low, step in ((.12, 1), (.3, 2), (.48, 3), (.66, 4)):
        paint(image, (field > low) & ~cut, "fire", step)
    return image


def jelly(size=4, frames=8, seed=1):
    """A lantern of a jellyfish from above and a little behind: the bell squeezes, the skirt follows, the arms trail."""
    rng = np.random.default_rng(seed)
    w, h = size * 2 + 7, size * 4 + 9
    y, x = np.mgrid[0:h, 0:w] + .5
    arms = [(rng.uniform(-.7, .7) * size, rng.uniform(1.4, 2.3) * size, rng.uniform(0, 6)) for _ in range(size)]
    out = []
    for k in range(frames):
        t = 2 * np.pi * k / frames
        rx, ry = size * (1 + .16 * np.sin(t)), size * (.86 - .14 * np.sin(t))
        cx, cy = w / 2, size + 2 - .8 * np.sin(t)
        image = np.zeros((h, w, 4), np.uint8)
        for at, reach, phase in arms:
            for d in np.arange(0, reach, .5):
                px, py = int(cx + at * (1 - d / reach * .4) + np.sin(d * .7 - t + phase) * .9), int(cy + ry * .6 + d)
                if 0 <= py < h and 0 <= px < w:
                    image[py, px] = (*palette.rgb("biolum", 1 if d < reach * .6 else 0), 255)
        gap = np.hypot((x - cx) / rx, (y - cy) / ry)
        paint(image, gap < 1, "biolum", 1)
        paint(image, (gap < 1) & (gap > .72) & (y > cy - ry * .3), "biolum", 2)
        paint(image, np.hypot((x - cx + size * .2) / rx, (y - cy + size * .2) / ry) < .34, "biolum", 3 if size > 3 else 2)
        out.append(image)
    return out


def petrel(lift):
    """Storm petrel: soot black, long bent wings, one pale bar at the rump to find it by."""
    m = Model()
    s, c = np.sin(lift), np.cos(lift)
    for side in (1, -1):
        elbow, tip = (3.6 * c, -2.4, 3 + 3.6 * s), (7.4 * c, .8, 3 + 4.4 * s)
        m.face([(.4 * side, -1.4, 3), (elbow[0] * side, elbow[1], elbow[2]), (elbow[0] * side, elbow[1] + 2, elbow[2]), (.4 * side, 1, 3)], "basalt", "wing", base=3.4, gain=3)
        m.face([(elbow[0] * side, elbow[1], elbow[2]), (tip[0] * side, tip[1], tip[2]), (elbow[0] * side, elbow[1] + 2, elbow[2])], "basalt", "wing", base=2.8, gain=3)
    m.loft([(-3, 0, 2.8, .4, .5), (-1.8, 0, 2.7, .9, 1), (1.2, 0, 2.7, .8, 1), (3.6, 0, 2.8, 1, .3)], "basalt", "body", profile=SPINE, base=2.6, gain=2, weight=1.5)
    m.slab(rect(-.8, 1.4, .8, 2.3), 3.4, 3.8, "ashlar", "rump", base=4, gain=0, weight=2)
    return m
