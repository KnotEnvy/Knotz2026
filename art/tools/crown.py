"""What lies and lives in the Crown's water: chain, broken warships, fire, jellyfish, petrels."""
import numpy as np

import palette
from forge import Model, SPINE, ngon, rect
from harbour import beam
from yard import paint


def link(length=13):
    m = Model()
    a, b = length / 2, length * .3
    ring = [(0, -a), (b * .8, -a * .72), (b, 0), (b * .8, a * .72), (0, a), (-b * .8, a * .72), (-b, 0), (-b * .8, -a * .72)]
    for p, q in zip(ring, ring[1:] + ring[:1]):
        beam(m, p, q, 2.9, -1.4, 2.8, "iron", "link", base=2.8, gain=4)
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
    m.face([(*p * [.86, .96], 7) for p in ring], "forged", "deck", base=1.8, gain=2)
    if part == "bow":
        m.slab(ngon(0, h * .02, 6.6, 8), 7, 12, "forged", "turret", inset=.1, base=2.4, gain=3)
        beam(m, (-2, -h * .1), (-5, -h * .52), 2, 9, 2, "forged", "gun", base=3)
        beam(m, (2, -h * .1), (3, -h * .5), 2, 9, 2, "forged", "gun", base=3)
        m.slab(rect(-6, h * .3, 6, h * .56), 7, 17, "forged", "bridge", inset=.12, base=2.6, gain=3)
    else:
        m.slab(ngon(0, -h * .3, 4.6, 8), 7, 14, "rust", "funnel", inset=.1, base=2.4, gain=4)
        m.slab(ngon(0, -h * .3, 3, 8), 14, 14.3, "rust", "bore", base=0, gain=0)
        m.slab(ngon(0, h * .3, 6.2, 8), 7, 11, "forged", "turret", inset=.1, base=2.4, gain=3)
        beam(m, (3, h * .4), (8, h * .8), 2, 8, 2, "forged", "gun", base=3)
    edge = h * .66 if part == "bow" else -h * .7
    for x in np.linspace(-b * .7, b * .7, 5):
        beam(m, (x, edge), (x * 1.1, edge + (9 if part == "bow" else -9)), 1.8, 1, 2, "rust", "rib", base=2.6)
    return m


def dreadnought(part="bow"):
    """Half a battleship of the last war, 124 long: two gun houses, tiers of bridge or a dead funnel, plating rusted through, frames bare at the break."""
    m = Model()
    if part == "bow":
        side = [(0, -62), (5, -50), (10, -34), (14.5, -14), (16.5, 8), (17, 40), (13, 56), (6, 48)]
    else:
        side = [(6, -50), (12, -58), (17, -40), (17, 8), (15.5, 30), (11, 46), (5, 56), (0, 60)]
    ring = np.array(side + [(-x, y - (4 if part == "bow" else -4)) for x, y in side[::-1] if x])
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*ring[i] * [.9, .98], -14), (*ring[j] * [.9, .98], -14), (*ring[j], 2), (*ring[i], 2)], "rust", "keel", base=1, gain=2)
        m.face([(*ring[i], 2), (*ring[j], 2), (*ring[j], 11), (*ring[i], 11)], "forged", "side", base=2, gain=3)
        m.face([(*ring[i], 11), (*ring[j], 11), (*ring[j] * [.92, .98], 11.4), (*ring[i] * [.92, .98], 11.4)], "forged", "rail", base=4, gain=2)
    m.face([(*p * [.92, .98], 10) for p in ring], "timber", "deck", base=.9, gain=1.5)

    def house(y, turn, lost=False):
        c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
        at = lambda u, v: (u * c - v * s, y + u * s + v * c)
        m.slab(ngon(0, y, 9, 10), 10, 13, "forged", "barbette", base=2.4, gain=3)
        m.slab([at(-6.5, 7), at(-7.5, -1), at(-4.5, -7.5), at(4.5, -7.5), at(7.5, -1), at(6.5, 7)], 13, 19, "forged", "turret", inset=.1, base=3, gain=3.4)
        for u, reach in ((-3, 21), (0, 21), (3, 9 if lost else 20)):
            beam(m, at(u, -6), at(u, -reach), 1.8, 15.5, 1.8, "forged", "gun", base=3.4, gain=3)

    def block(x0, y0, x1, y1, z0, z1, ramp="forged", base=2.8, inset=.05):
        m.slab(rect(x0, y0, x1, y1), z0, z1, ramp, "tier", inset=inset, base=base, gain=3.4)
    if part == "bow":
        house(-26, 14)
        house(-6, -24, True)
        block(-9, 9, 9, 33, 10, 17)
        block(-7, 11, 7, 27, 17, 24, base=3)
        block(-5, 12, 5, 21, 24, 32, base=3.2)
        m.slab(ngon(0, 16.5, 3.4, 8), 32, 37, "forged", "top", base=3.8, gain=3)
        beam(m, (-9, 19), (9, 18), 1.4, 34, 1.4, "forged", "finder", base=3.6)
        for y in (13, 18, 23, 28):
            for x in (-12.4, 12.4):
                m.slab(ngon(x, y, 2.4, 6), 10, 13.5, "forged", "mount", base=2.8, gain=3)
        for x in (-2.6, 2.6):
            beam(m, (x, -57), (x * 1.4, -39), 1.2, 10.6, .8, "rust", "chain", base=2.6)
    else:
        house(20, 188, True)
        block(-9, -40, 9, -4, 10, 16)
        m.slab(ngon(0, -29, 7.5, 10), 16, 30, "forged", "funnel", inset=.1, base=2.8, gain=4.4)
        m.slab(ngon(0, -29, 5, 10), 30, 30.4, "forged", "bore", base=0, gain=0)
        block(-6, -17, 6, -7, 16, 22, base=3)
        beam(m, (0, -12), (15, 6), 1.6, 24, 1.6, "rust", "boom", base=3)
        beam(m, (0, -12), (-3, -13), 3, 22, 14, "forged", "mast", base=3.4)
    for a, b, w, h in ((-.7, .1, 9, 13), (.3, .35, 11, 8), (-.2, -.5, 8, 9), (.55, -.2, 7, 14), (-.5, .62, 8, 8)):
        m.paint([(a * 14 - w / 2, b * 60 - h / 2), (a * 14 + w / 2, b * 60 - h / 3), (a * 14 + w / 3, b * 60 + h / 2), (a * 14 - w / 3, b * 60 + h / 3)], "rust", "deck", "tier", level=1.4)
    m.paint([(2, -4), (9, 0), (7, 8), (0, 6)], "forged", "deck", level=0)
    edge = 47 if part == "bow" else -49
    away = 13 if part == "bow" else -13
    for x in np.linspace(-13, 13, 7):
        beam(m, (x, edge), (x * 1.1, edge + away * (.6 + .4 * abs(np.sin(x)))), 1.6, 0, 1.6, "rust", "rib", base=3)
        beam(m, (x, edge), (x * 1.06, edge + away * .5), 1.4, 8, 1.4, "rust", "rib", base=3.6)
    return m


def portico(gap=36, lean=-5):
    """Two shafts of the drowned forum under the beam they still share."""
    m = Model()
    for y, x in ((-gap / 2, -lean / 2), (gap / 2, lean / 2)):
        m.slab(rect(x - 7, y - 6, x + 7, y + 6), -2, 4, "hewn", "plinth", base=3, gain=3)
        for k in range(5):
            m.slab(ngon(x, y, 4.8 - k * .2, 10), 4 + k * 9, 12.6 + k * 9, "hewn", "shaft", base=2.8, gain=5)
        m.slab(rect(x - 6, y - 5.5, x + 6, y + 5.5), 49, 53, "hewn", "cap", base=3.4, gain=3)
    a, b = -gap / 2 - 7, gap / 2 + 7
    x = -lean / 2
    m.slab([(x - 4, a), (x + 4, a), (-x + 4, b), (-x - 4, b)], 53, 59, "hewn", "beam", base=3, gain=3)
    return m


def crane():
    """A quay crane gone to rust: four legs, a cab, the jib out over the water with its chain."""
    m = Model()
    for x in (-6, 6):
        for y in (-6, 6):
            beam(m, (x * 1.3, y * 1.3), (x, y), 1.8, 0, 22, "rust", "leg", base=2.6, gain=3)
    m.slab(rect(-8, -8, 8, 8), 22, 25, "forged", "deck", base=2.8, gain=3)
    m.slab(rect(-4, -6, 7, 6), 25, 35, "rust", "cab", inset=.08, base=2.6, gain=4)
    m.slab(rect(7, -5, 14, 5), 26, 33, "forged", "weight", inset=.1, base=2.4, gain=3)
    beam(m, (-2, -2.5), (-40, 4), 1.8, 34, 2, "rust", "jib", base=3.4, gain=3)
    beam(m, (-2, 5.5), (-40, 5), 1.8, 34, 2, "rust", "jib", base=2.6, gain=3)
    for k in range(4):
        beam(m, (-9 - k * 8, -1 + k * 1.4), (-14 - k * 8, 5), 1.2, 34, 1.4, "rust", "lace", base=2.4)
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
