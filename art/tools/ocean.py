"""What rides the monsoon: tankers whole and broken, the lightship, the drowned rig, things adrift, waterspouts."""
from dataclasses import replace

import numpy as np

import palette
from forge import Model, ngon, rect
from harbour import beam

TAU = 2 * np.pi


def shell(m, ring, levels, deck, deck_ramp="redlead", deck_base=1.2):
    """Plating between outlines: levels are (scale x, scale y, z, ramp, part, base)."""
    n = len(ring)
    for (ax, ay, az, *_), (bx, by, bz, ramp, part, base) in zip(levels, levels[1:]):
        for i in range(n):
            j = (i + 1) % n
            m.face([(*ring[i] * [ax, ay], az), (*ring[j] * [ax, ay], az), (*ring[j] * [bx, by], bz), (*ring[i] * [bx, by], bz)], ramp, part, base=base, gain=2.4)
    sx, sy, _, *_ = levels[-1]
    m.face([(*p * [sx * .9, sy * .985], deck) for p in ring], deck_ramp, "deck", base=deck_base, gain=2, layer="deck")


def tanker(part="whole", length=236, beam_=50):
    """A laden tanker from above: blunt bow, one long rust deck split by its pipes, a white block of a house right aft."""
    m = Model()
    h, b, tear = length / 2, beam_ / 2, 12
    side = [(0, -h), (b * .46, -h + 4), (b * .8, -h + 13), (b * .97, -h + 27), (b, -h + 44), (b, h - 22), (b * .84, h - 5), (b * .6, h)]
    if part == "bow":
        side = [p for p in side if p[1] < 0] + [(b, tear - 10), (b * .8, tear + 1), (b * .52, tear - 6), (b * .2, tear + 5), (0, tear - 2)]
    if part == "stern":
        side = [(0, tear + 6), (b * .3, tear - 2), (b * .5, tear + 9), (b * .82, tear + 1), (b, tear + 11)] + [p for p in side if p[1] > 0]
    ring = np.array(side + [(-x, y + (0 if abs(y) > tear + 12 else (3, -4)[k % 2])) for k, (x, y) in enumerate(side[::-1]) if x])
    shell(m, ring, [(.95, .99, -3), (.985, 1, 1, "redlead", "keel", 1), (1, 1, 9, "steel", "side", .9), (.94, .986, 9, "steel", "rail", 2.4)], 8.2)
    spans = {"whole": (-h, h), "bow": (-h, tear - 12), "stern": (tear + 14, h)}[part]
    inside = lambda y0, y1: y0 >= spans[0] and y1 <= spans[1]
    for y in np.arange(-h + 40, h - 44, 27):
        if not inside(y, y + 27):
            continue
        m.paint(rect(-b, y, b, y + 1.2), "redlead", "deck", shift=-1, layer="deck", weight=1.2)
        for x in (-b * .56, b * .56):
            m.slab(ngon(x, y + 14, 3, 8), 8, 10.4, "redlead", "hatch", inset=.1, base=2.5, gain=3, layer="deck")
            m.paint(rect(x - 1, y + 13, x + 1, y + 15), "steel", "hatch", level=1, layer="deck")
    y0, y1 = max(-h + 34, spans[0]), min(h - 40, spans[1])
    for x, wide, ramp, base in ((-3.4, 1.8, "ochre", 1.9), (0, 2.6, "tin", 2.2), (3.6, 1.8, "ochre", 1.7)):
        m.slab(rect(x - wide / 2, y0, x + wide / 2, y1), 9.6, 12, ramp, "pipe", base=base, gain=3, layer="deck", weight=1.3)
    if inside(-8, 8) or part == "bow":
        y = -8 if part != "bow" else -22
        for k in range(4):
            m.slab(rect(-b + 4, y + k * 4.6, b - 4, y + 2 + k * 4.6), 10, 12.4, "tin", "manifold", base=2.6, gain=3, layer="deck", weight=1.2)
    if part != "stern":
        m.slab(rect(-5, -h + 17, 5, -h + 23), 8, 11, "steel", "windlass", base=2.6, gain=3, layer="deck")
        m.slab(rect(-1, -h + 27, 1, -h + 29), 8, 26, "ochre", "mast", base=2.8, gain=2, layer="super", weight=1.6)
        m.paint([(-b, -h + 32), (b, -h + 32), (b, -h + 34), (-b, -h + 34)], "ivory", "deck", level=1, layer="deck")
    if part != "bow":
        m.slab(rect(-b + 3, h - 34, b - 3, h - 9), 8, 18, "ivory", "house", inset=.03, base=2.2, gain=3, layer="super")
        m.slab(rect(-b + 7, h - 33, b - 7, h - 17), 18, 25, "ivory", "upper", inset=.04, base=2.5, gain=3, layer="super")
        m.slab(rect(-b - 1, h - 35, b + 1, h - 29), 25, 29, "ivory", "bridge", inset=.04, base=2.8, gain=3, layer="super")
        m.slab(rect(-6, h - 16, 6, h - 6), 14, 28, "redlead", "funnel", inset=.12, base=2.4, gain=3, layer="super")
        m.paint(rect(-7, h - 14.4, 7, h - 11.6), "ivory", "funnel", level=2, layer="super")
        m.slab(ngon(0, h - 11, 3.4, 8), 28, 28.4, "smoke", "bore", base=0, gain=0, layer="super")
        for x in np.arange(-b + 4, b - 4, 4.2):
            m.face([(x, h - 8.8, 11), (x + 2, h - 8.8, 11), (x + 2, h - 8.8, 13.8), (x, h - 8.8, 13.8)], "sodium", "pane", base=1.2, gain=0, layer="glow", weight=1.6)
        for x in (-b + 6, b - 6):
            m.slab(rect(x - 2, h - 26, x + 2, h - 18), 18, 21, "redlead", "boat", base=3, gain=3, layer="super")
    if part != "whole":
        edge = tear - 4 if part == "bow" else tear + 4
        out = 1 if part == "bow" else -1
        for x in np.linspace(-b * .8, b * .8, 6):
            beam(m, (x, edge - out * 6), (x * 1.06, edge + out * (4 + 5 * abs(np.sin(x * 3)))), 2.2, 2, 3, "rust", "rib", base=1.7)
        burn = [(-b * .7, edge - out * 26), (b * .3, edge - out * 34), (b * .9, edge - out * 18), (b, edge + out * 10), (-b, edge + out * 10)]
        m.paint(burn, "smoke", "deck", level=1, layer="deck", weight=1.2)
        m.paint(np.array(burn) * [.7, 1] + [2, out * 9], "smoke", "deck", level=0, layer="deck", weight=1.2)
    return m


def lightship():
    """The last lamp on the shelf: stout red hull, a white band round her, one tower amidships and a lantern on top."""
    m = Model()
    side = [(0, -42), (4.6, -35), (8.2, -25), (9.8, -12), (9.8, 24), (7.6, 36), (4, 41)]
    ring = np.array(side + [(-x, y) for x, y in side[:0:-1]])
    shell(m, ring, [(.93, .97, -2), (.97, .99, .8, "steel", "keel", 1), (1, 1, 7.4, "redlead", "side", 2.2), (.9, .97, 7.6, "redlead", "rail", 3.2)], 6.4, "timber", 1.8)
    m.paint(rect(-12, -6, 12, 8), "ivory", "side", "rail", level=3, layer="hull")
    m.slab(rect(-5.4, 14, 5.4, 32), 6, 12, "ivory", "house", inset=.05, base=2.6, gain=3, layer="super")
    m.slab(rect(-3, 17, 3, 23), 12, 19, "ochre", "funnel", inset=.14, base=2.6, gain=3, layer="super")
    m.slab(rect(-5.4, -24, 5.4, -14), 6, 11, "ivory", "house", inset=.05, base=2.6, gain=3, layer="super")
    m.slab(rect(-2, -34, 2, -30), 6, 9, "steel", "windlass", base=2.8, gain=3, layer="deck")
    m.slab(ngon(0, 1, 4.6, 8), 6, 34, "redlead", "tower", inset=.42, base=2.6, gain=3.4, layer="super")
    for z in (14, 24):
        m.slab(ngon(0, 1, 4.6 - z * .05, 8), z, z + 3.2, "ivory", "band", base=2.8, gain=3, layer="super", weight=1.2)
    m.slab(ngon(0, 1, 5, 8), 34, 35.6, "steel", "gallery", base=3, gain=3, layer="super")
    m.slab(ngon(0, 1, 3, 8), 35.6, 41, "sodium", "lantern", base=3.6, gain=.6, layer="glow", weight=1.6)
    m.slab(ngon(0, 1, 3.8, 8), 41, 43.4, "redlead", "cap", inset=.4, base=3, gain=3, layer="super")
    return m


def rig():
    """An oil rig going down by one corner. Four fat columns, a deck of modules, the derrick, a round pad for helicopters."""
    m = Model()
    for x in (-40, 40):
        for y in (-32, 32):
            m.slab(ngon(x, y, 9.6, 10), -46, -2, "ochre", "column", base=2, gain=3.6)
            m.slab(ngon(x, y, 10.6, 10), -26, -21, "rust", "collar", base=2.4, gain=3)
    for y in (-32, 32):
        m.slab(rect(-40, y - 4, 40, y + 4), -34, -27, "rust", "brace", base=1.8, gain=3)
    for x in (-40, 40):
        m.slab(rect(x - 4, -32, x + 4, 32), -34, -27, "rust", "brace", base=1.6, gain=3)
    plan = [(-52, -44), (46, -44), (54, -36), (54, 36), (46, 44), (-52, 44)]
    m.slab(plan, -3, 5, "rust", "edge", base=2.2, gain=3)
    m.face([(x * .97, y * .97, 5.2) for x, y in plan], "tin", "deck", base=1.8, gain=2)
    for x in (-34, -17, 17, 34):
        m.paint(rect(x, -44, x + 1, 44), "tin", "deck", shift=-1, layer="hull")
    for y in (-26, 0, 22):
        m.paint(rect(-52, y, 54, y + 1), "tin", "deck", shift=-1, layer="hull")
    for x0, y0, x1, y1, tall, ramp, base in ((-48, -38, -26, -8, 15, "ivory", 1.9), (-48, -5, -30, 16, 9, "redlead", 2), (24, -40, 50, -20, 10, "tin", 2.6), (28, 18, 50, 40, 13, "ochre", 1.9), (-22, 26, 8, 41, 8, "tin", 2.2)):
        m.slab(rect(x0, y0, x1, y1), 5, 5 + tall, ramp, f"module{x0}", inset=.04, base=base, gain=3)
        for t in np.arange(y0 + 4, y1 - 2, 6):
            m.paint(rect(x0 + 1, t, x1 - 1, t + 1), ramp, f"module{x0}", shift=-1, layer="hull")
    for x in (-44, -38, -32):
        m.face([(x, -7.9, 11), (x + 2.4, -7.9, 11), (x + 2.4, -7.9, 14), (x, -7.9, 14)], "sodium", "pane", base=1.6, gain=0, layer="glow", weight=1.8)
    m.slab(ngon(42, 0, 15, 8), 9, 11, "steel", "pad", base=2.2, gain=3)
    ring, core = ngon(42, 0, 11.4, 12), ngon(42, 0, 9.4, 12)
    m.paint(ring, "ochre", "pad", level=2, layer="hull")
    m.paint(core, "steel", "pad", level=2, layer="hull")
    for x0, x1, y0, y1 in ((38, 40, -5, 5), (44, 46, -5, 5), (40, 44, -1, 1)):
        m.paint(rect(x0, y0, x1, y1), "ivory", "pad", level=2, layer="hull")
    base, top = 13, 4.4
    m.slab(rect(-15, -15, 15, 15), 5, 10, "rust", "floor", base=2.6, gain=3)
    foot = [(-base, -base), (base, -base), (base, base), (-base, base)]
    head = [(-top, -top), (top, -top), (top, top), (-top, top)]
    for i in range(4):
        j = (i + 1) % 4
        m.face([(*foot[i], 10), (*foot[j], 10), (*head[j], 66), (*head[i], 66)], "rust", f"derrick{i}", base=(1.2, .9, 2, 2.8)[i], gain=1.2, layer="super")
        for z in np.arange(16, 62, 11):
            k, q = (z - 10) / 56, (z - 7) / 56
            at = lambda p, f: np.array(foot[p]) * (1 - f) + np.array(head[p]) * f
            m.face([(*at(i, k) * 1.03, z), (*at(j, k) * 1.03, z), (*at(j, q) * 1.03, z + 3), (*at(i, q) * 1.03, z + 3)], "rust", "rung", base=(.4, .2, .9, 1.4)[i], gain=.6, layer="super")
    m.slab(rect(-6, -6, 6, 6), 66, 70, "rust", "crown", base=2.8, gain=3, layer="super")
    m.slab(ngon(0, 0, 1.4, 6), 70, 74, "redlead", "beacon", base=4, gain=0, layer="glow", weight=2)
    beam(m, (-50, 34), (-82, 50), 7, 6, 6, "rust", "boom", base=2.2)
    m.slab(ngon(-82, 50, 5, 8), 6, 14, "smoke", "tip", base=1.4, gain=3)
    return m


def crate(ramp="redlead", length=19, sunk=0):
    """A box lost overboard, riding low."""
    m = Model()
    a, b = 4.4, length / 2
    m.slab(rect(-a, -b, a, b), -4 - sunk, 0, ramp, "keel", base=1.4, gain=3)
    m.slab(rect(-a, -b, a, b), 0, 3.6 - sunk, ramp, "box", base=2.4, gain=3)
    for t in np.arange(-b + 2.4, b - 1, 3.2):
        m.paint(rect(-a + .8, t, a - .8, t + 1), ramp, "box", shift=-1, layer="hull", weight=1.2)
    return m


def capsized():
    """A coaster floating bottom up: red lead and weed, bilge keels, one screw in the air."""
    m = Model()
    hull = [(-1, -.6), (-.96, .2), (-.6, .72), (-.14, .9), (0, 1), (.14, .9), (.6, .72), (.96, .2), (1, -.6)]
    m.loft([(-41, 0, -3, 1.4, 5), (-34, 0, -3, 6, 7), (-20, 0, -3, 10, 8.6), (14, 0, -3, 10.6, 9), (30, 0, -3, 8, 8), (39, 0, -3, 3, 6)], "redlead", "hull", profile=hull, base=2.3, gain=4)
    m.paint([(-12, -30), (-5, -34), (-4, 8), (-7, 30), (-12, 30)], "kelp", "hull", level=1, layer="hull")
    m.paint([(3, -8), (9, -12), (10, 12), (5, 16)], "smoke", "hull", level=1, layer="hull")
    for x in (-6.4, 6.4):
        beam(m, (x, -14), (x, 18), 1.4, 3, 3, "redlead", "bilge", base=3.2)
    beam(m, (0, -34), (0, 30), 1.6, 4.4, 2.4, "redlead", "keel", base=3.6)
    m.slab(rect(-1, 33, 1, 42), 2, 10, "tin", "rudder", base=2.6, gain=3)
    for a in np.arange(4) * np.pi / 2 + .5:
        beam(m, (0, 35), (np.cos(a) * 5, 35 + np.sin(a) * 4), 2.4, 6, 2, "ochre", "screw", base=2.6)
    return m


def timber(seed):
    """Deck cargo that floated off: sawn logs, half still in their chain."""
    m, rng = Model(), np.random.default_rng(seed)
    for k in range(9):
        loose = k > 5
        x, y = (-13 + k * 4.4, rng.uniform(-2, 2)) if not loose else rng.uniform(-18, 18, 2)
        turn = rng.uniform(-.08, .08) if not loose else rng.uniform(-1.3, 1.3)
        long_ = rng.uniform(13, 18)
        d = np.array([np.sin(turn), np.cos(turn)]) * long_
        beam(m, (x - d[0], y - d[1]), (x + d[0], y + d[1]), 3.6, -1.4, 3 + (k % 2) * .8, "rust", f"log{k}", base=2.3 + .5 * (k % 3), gain=3)
    beam(m, (-17, -6), (12, -4), 1, 1.8, 1, "smoke", "chain", base=2)
    return m


def raft():
    """A life float with its canopy up and a lamp still burning."""
    m = Model()
    m.slab(ngon(0, 0, 6.4, 10, 11), -2, 2.4, "tin", "tube", base=2.6, gain=4)
    m.slab(ngon(0, -1, 4.6, 10, 7), 2.4, 7, "tarnish", "canopy", inset=.5, base=2.4, gain=4)
    m.slab(rect(-2, 5, 2, 8), 2.6, 3, "smoke", "door", base=.6, gain=0)
    m.slab(ngon(0, 0, 1, 6), 7, 9, "sodium", "lamp", base=3, gain=0, layer="glow", weight=2)
    return m


def whale(beat, bend=0., size=1., lash=1.):
    """A sperm whale two fathoms down: block of a head, flukes at the end of a long back. bend is the angle its tail has swung round behind the flippers, in a turn."""
    m = Model()
    sway = lambda y: np.sin(beat - (y + 30) * .045) * max(0, y + 8) ** 1.5 * .012 * lash
    ribs = [(-34, 4.4, 5), (-31, 6.2, 7), (-18, 7.2, 8), (-4, 7.4, 8), (3, 6.8, 7.4), (10, 5.6, 6.4), (16, 4.4, 5.2), (22, 3, 4), (27, 2, 2.8), (31, 1.4, 2)]
    m.loft([(y, sway(y), 0, w, h) for y, w, h in ribs], "tin", "back", base=1.7, gain=2.6)
    for s in (-1, 1):
        m.face([(s * 6, -12, 1.6), (s * 12.5, -4, .6), (s * 11.4, -1, .6), (s * 6.4, -4, 1.6)][::s], "tin", "fin", base=1.2, gain=2)
        x = sway(31)
        m.face([(x, 29, 1.6), (x + s * 10.5, 36 + np.cos(beat) * 1.5, 1.2), (x + s * 9, 38.6 + np.cos(beat) * 1.5, 1.2), (x, 34, 1.6)][::s], "tin", "fluke", base=1.5, gain=2)
    for y in (16, 19.4, 22.6):
        m.slab(ngon(sway(y), y, 1, 6), 4, 6, "tin", "knuckle", base=2.6, gain=2, weight=1.3)
    m.slab(ngon(-1.6, -30, 1, 6), 6.4, 7.4, "steel", "blowhole", base=.6, gain=0, weight=1.4)

    def swung(points, start=-8., long=40.):
        x, y, z = points.T
        turn = np.radians(bend) / long
        s = np.clip(y - start, 0, long)
        a, past = turn * s, np.maximum(y - start - long, 0)
        back, side = (np.sin(a) / turn, (1 - np.cos(a)) / turn) if bend else (s, 0 * s)
        return np.stack([side + np.sin(a) * past + x * np.cos(a), np.minimum(y, start) + back + np.cos(a) * past - x * np.sin(a) * (y > start), z], 1) * size

    return m if not bend and size == 1 else Model([replace(f, points=swung(f.points)) for f in m.faces], m.decals)


def sheet(image, mask, ramp, step):
    image[mask] = (*palette.rgb(ramp, step), 255)


def spout(k, frames=12, size=(79, 189)):
    """A waterspout seen from high up and to the south: a rope of water from its boiling foot to the cloud, twisting as it goes."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w] + .5
    t, foot = k / frames, h - 20
    up = np.clip((foot - y) / (foot - 2), 0, 1)
    mid = w * .44 + 9 * np.sin(up * 3.6 + .4) - 7 * up + 1.6 * np.sin(TAU * (up * 1.5 - t))
    half = 2.6 + 3.2 * up + 20 * np.clip(up - .42, 0, 1) ** 1.7 + 4 * np.clip(.1 - up, 0, 1) / .1 + .8 * np.sin(TAU * (up * 5 - t * 2))
    q = (x - mid) / half
    image = np.zeros((h, w, 4), np.uint8)
    body = (np.abs(q) < 1) & (y < foot)
    twist = np.sin(TAU * (up * 7.5 - t * 2) + q * 2.1 + 2.6 * up)
    shade = 3.5 - 2.1 * q - .5 * (np.abs(q) > .78) + .95 * (twist > .5) - .8 * (twist < -.62) - 1.6 * np.clip(up - .35, 0, 1)
    for step in range(1, 8):
        sheet(image, body & (np.floor(shade) == step), "gale", step)
    sheet(image, body & (shade < 1), "gale", 1)
    bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
    screen = bayer[np.arange(h)[:, None] % 4, np.arange(w)[None] % 4]
    image[body & ((1 - up) * 3.4 < screen + .1)] = 0
    dx, dy = (x - mid[foot - 1, 0]) / 27, (y - foot) / 13
    r, a = np.hypot(dx, dy), np.arctan2(dy, dx)
    arm = np.sin(a * 5 - r * 7 + TAU * t) + .7 * np.sin(a * 9 - r * 4 + TAU * 2 * t + 1)
    ring = (r > .3) & (r < .86 + .1 * arm)
    sheet(image, ring & (arm > -.9), "spray", 0)
    sheet(image, ring & (arm > -.05), "spray", 1)
    sheet(image, ring & (arm > .8) & (r < .84), "spray", 2)
    toss = np.sin(x * 1.9 + 3 * np.sin(x * .7)) * 5 + 8
    leap = (np.abs(x - mid[foot - 1, 0]) < 15) & (y < foot + 2) & (y > foot - toss * (1 - np.abs(x - mid[foot - 1, 0]) / 17) * (.7 + .3 * np.sin(TAU * t + x)))
    sheet(image, leap, "spray", 1)
    sheet(image, leap & (np.sin(x * 2.3 + y * .8 - TAU * t) > .2), "spray", 2)
    return image


def blaze(k, frames=8, size=(41, 25), seed=0):
    """Oil burning on water, seen from above: a low ragged patch lying along the swell, hot in a few places, dark water in its
    slits, and short tongues licking down the wind."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w] + .5
    t, cx, cy = k / frames, w * .46, h * .4
    lie, wind = (.949, -.316), (.42, .91)
    u, v = (x - cx) * lie[0] + (y - cy) * lie[1], (y - cy) * lie[0] - (x - cx) * lie[1]
    a, b = w * .4, h * .25
    turn = np.arctan2(v / b, u / a)
    edge = 1 + .16 * np.sin(3 * turn + TAU * t + seed) + .1 * np.sin(5 * turn - 2 * TAU * t + seed * 1.7) + .07 * np.sin(8 * turn + TAU * t + seed * .6)
    field = 1 - np.hypot(u / a, v / b) / edge
    for n, (along, reach) in enumerate(((-.58, .75), (-.2, 1.1), (.22, .9), (.6, .7))):
        long = h * .38 * reach * (.65 + .35 * np.sin(TAU * (t + n * .29 + seed * .13)))
        px, py = x - cx - lie[0] * along * a, y - cy - lie[1] * along * a
        run = (px * wind[0] + py * wind[1]) / long
        off = px * wind[1] - py * wind[0] + np.sin(TAU * (run * .8 - t + n * .37)) * 1.2 * np.clip(run, 0, 1)
        lick = (1 - np.abs(off) / (3.6 * np.clip(1 - run, .02, 1) ** .7)) * (1 - .5 * run)
        field = np.maximum(field, np.where((run >= 0) & (run < 1), lick * .78, 0))
    hot = np.zeros((h, w))
    for n, along in enumerate((-.42, .04, .46)):
        hot = np.maximum(hot, 1 - np.hypot(u - along * a, (v + .6) * 1.5) / (b * (.62 + .2 * np.sin(TAU * (t + n * .4 + seed * .3)))))
    slit = np.sin(TAU * (v / 5.5 + t) + u * .35 + seed) > .9
    image = np.zeros((h, w, 4), np.uint8)
    for low, step in ((.05, 1), (.26, 2), (.5, 3)):
        sheet(image, (field > low + .22 * slit) & ~(slit & (field < .34)), "fire", step)
    sheet(image, (hot > .34) & (field > .5) & ~slit, "fire", 4)
    return image


def freighter(length=188, beam_=40):
    """A tramp with everything lashed down: five holds under green tarpaulin, lorries and crates on deck, her house amidships and derricks folded flat."""
    m = Model()
    h, b = length / 2, beam_ / 2
    side = [(0, -h), (b * .4, -h + 7), (b * .76, -h + 19), (b * .96, -h + 36), (b, -h + 56), (b, h - 26), (b * .88, h - 9), (b * .54, h - 1)]
    ring = np.array(side + [(0, h)] + [(-x, y) for x, y in side[:0:-1]])
    shell(m, ring, [(.94, .99, -3), (.98, 1, 1, "redlead", "keel", 1), (1, 1, 9, "slate", "side", .8), (.93, .985, 9, "steel", "rail", 2.4)], 8.2, "timber", 1.1)
    for k, (y0, y1) in enumerate(((-h + 28, -h + 46), (-h + 52, -h + 74), (h - 74, h - 54), (h - 48, h - 30))):
        half = b * (.44 if k == 0 else .6)
        m.slab(rect(-half - 1.4, y0 - 1.4, half + 1.4, y1 + 1.4), 8, 10.4, "steel", f"coaming{k}", base=1.8, gain=3, layer="deck")
        m.slab(rect(-half, y0, half, y1), 10.4, 13, "tarnish", f"tarp{k}", inset=.06, base=1.7, gain=3, layer="deck")
        for x in np.arange(-half + 4, half - 1, 5):
            m.paint(rect(x, y0, x + 1, y1), "tarnish", f"tarp{k}", shift=-1, layer="deck")
    for x, y, w, d, tall, ramp in ((-6, -h + 61, 5, 11, 5, "ochre"), (5, -h + 62, 5, 11, 5, "ochre"), (-4, h - 66, 9, 7, 6, "timber"), (6, h - 63, 6, 8, 4, "redlead"), (3, h - 40, 10, 8, 5, "timber")):
        m.slab(rect(x - w / 2, y - d / 2, x + w / 2, y + d / 2), 13, 13 + tall, ramp, f"cargo{x}{y}", inset=.08, base=2, gain=3, layer="super")
        if ramp == "ochre":
            m.slab(rect(x - w / 2 + .4, y - d / 2 + .5, x + w / 2 - .4, y - d / 2 + 4), 18, 20, "ochre", f"cab{x}", base=2.8, gain=3, layer="super")
    m.slab(rect(-b + 4, -14, b - 4, 14), 8, 17, "tin", "house", inset=.03, base=2, gain=3, layer="super")
    m.slab(rect(-b + 8, -12, b - 8, 5), 17, 24, "tin", "upper", inset=.04, base=2.5, gain=3, layer="super")
    m.slab(rect(-b, -14, b, -9), 24, 28, "tin", "bridge", inset=.04, base=2.9, gain=3, layer="super")
    m.slab(ngon(0, 8, 5, 10), 17, 33, "steel", "funnel", inset=.1, base=2, gain=3, layer="super")
    m.paint(rect(-7, 5, 7, 8.4), "ochre", "funnel", level=2, layer="super")
    m.slab(ngon(0, 8, 3.4, 8), 33, 33.4, "smoke", "bore", base=0, gain=0, layer="super")
    for x in np.arange(-b + 6, b - 6, 4.4):
        m.face([(x, 14.2, 11), (x + 2, 14.2, 11), (x + 2, 14.2, 14), (x, 14.2, 14)], "sodium", "pane", base=1.2, gain=0, layer="glow", weight=1.6)
    for y, out in ((-h + 49, 18), (h - 51, 18)):
        m.slab(rect(-1.4, y - 1.4, 1.4, y + 1.4), 8, 32, "ochre", "mast", base=2.4, gain=2, layer="super", weight=1.5)
        beam(m, (-9, y), (9, y), 1.6, 26, 2, "ochre", "yoke", base=2.4, layer="super", weight=1.4)
        for x in (-8, 8):
            for way in (-1, 1):
                beam(m, (x, y + way * 2), (x * .9, y + way * (out + 2)), 1.5, 15, 1.6, "ochre", "derrick", base=2, layer="super", weight=1.3)
    m.slab(rect(-4, -h + 15, 4, -h + 21), 8, 11, "steel", "windlass", base=2.6, gain=3, layer="deck")
    return m


def dock(length=150, beam_=62):
    """A floating dock on a tow line with a trawler still sitting in it on her blocks."""
    m = Model()
    h, b = length / 2, beam_ / 2
    m.slab(rect(-b, -h, b, h), -4, 5, "rust", "pontoon", base=1.6, gain=3)
    m.face([(-b + 8, -h + 1, 5.3), (b - 8, -h + 1, 5.3), (b - 8, h - 1, 5.3), (-b + 8, h - 1, 5.3)], "tin", "floor", base=.9, gain=2, layer="deck")
    for y in np.arange(-h + 8, h - 2, 9):
        m.paint(rect(-b, y, b, y + 1.2), "tin", "floor", shift=-1, layer="deck")
    for s in (-1, 1):
        wall = rect(s * b - (0 if s < 0 else 9), -h + 3, s * b + (9 if s < 0 else 0), h - 3)
        m.slab(wall, 5, 25, "rust", f"wall{s}", inset=.02, base=1.9, gain=3, layer="super")
        m.face([(x, y, 25.3) for x, y in rect(wall[0][0] + 1.4, -h + 5, wall[1][0] - 1.4, h - 5)], "tin", f"walk{s}", base=2, gain=2, layer="super")
        for y in np.arange(-h + 12, h - 8, 12):
            m.paint(rect(-b - 1, y, b + 1, y + 1), "tin", f"walk{s}", shift=-1, layer="super")
        for y in (-h + 16, h - 30):
            m.slab(rect(s * (b - 4.5) - 3, y, s * (b - 4.5) + 3, y + 13), 25, 32, "ochre" if y * s > 0 else "tin", f"hut{s}{y:.0f}", inset=.05, base=2.2, gain=3, layer="super")
        m.slab(ngon(s * (b - 4.5), 6, 1.6, 6), 25, 34, "redlead", "lamp", base=3, gain=0, layer="glow", weight=1.6)
    side = [(0, -50), (5, -42), (9, -28), (10.4, -10), (10.4, 26), (8.4, 40), (4.6, 46)]
    ring = np.array(side + [(-x, y) for x, y in side[:0:-1]])
    shell(m, ring, [(.5, .9, 7), (.9, .97, 12, "redlead", "belly", 1.4), (1, 1, 20, "steel", "strake", 1.6), (.9, .97, 20.2, "steel", "gunwale", 3)], 19, "timber", 1.6)
    m.slab(rect(-5.6, 10, 5.6, 28), 19, 27, "tin", "wheelhouse", inset=.05, base=2.6, gain=3, layer="super")
    m.slab(rect(-3, 22, 3, 27), 27, 35, "ochre", "stackpipe", inset=.1, base=2.2, gain=3, layer="super")
    m.slab(rect(-4.4, -24, 4.4, -12), 19, 21.4, "steel", "fishhold", base=2.2, gain=3, layer="deck")
    m.slab(rect(-1, -31, 1, -29), 19, 34, "ochre", "foremast", base=2.6, gain=2, layer="super", weight=1.6)
    for x, y in ((-15, -34), (15, -20), (-15, 20), (15, 34)):
        beam(m, (x * 1.4, y), (x * .7, y), 2, 14, 2.4, "timber", "shore", base=2.2, layer="deck", weight=1.2)
    return m


def barque(length=150, beam_=25):
    """A grain ship out of another age, running under bare poles: three masts with their yards braced round, two rags of canvas left."""
    m = Model()
    h, b = length / 2, beam_ / 2
    side = [(0, -h), (b * .3, -h + 9), (b * .64, -h + 21), (b * .92, -h + 40), (b, -h + 62), (b * .98, h - 34), (b * .8, h - 12), (b * .5, h)]
    ring = np.array(side + [(-x, y) for x, y in side[:0:-1]])
    shell(m, ring, [(.92, .99, -3), (.96, 1, 1, "redlead", "keel", 1), (1, 1, 6, "slate", "side", .9), (1, 1, 9, "ivory", "strake", 1.6), (.9, .985, 9.2, "timber", "rail", 3)], 7.6, "timber", 1.9)
    for x in np.arange(-b, b, 3):
        m.paint(rect(x, -h, x + .8, h), "timber", "deck", shift=-1, layer="deck")
    beam(m, (0, -h + 4), (0, -h - 17), 2.2, 10, 2, "ochre", "bowsprit", base=2.2, layer="super", weight=1.5)
    for y0, y1, half, tall in ((-h + 30, -h + 42, 5, 5), (-14, 4, 5.4, 6), (h - 30, h - 8, 7, 6)):
        m.slab(rect(-half, y0, half, y1), 7.6, 7.6 + tall, "tin", f"cabin{y0:.0f}", inset=.05, base=2.2, gain=3, layer="super")
    for y0 in (-26, 14):
        m.slab(rect(-4.4, y0, 4.4, y0 + 8), 7.6, 9.6, "tarnish", f"hatch{y0}", inset=.06, base=1.8, gain=3, layer="deck")
    for n, (y, reach) in enumerate(((-h + 48, 23), (6, 25), (h - 36, 19))):
        m.slab(ngon(0, y, 1.6, 6), 7, 62 - n * 4, "ochre", "mast", inset=.4, base=2.4, gain=2, layer="super", weight=1.6)
        for k, z in enumerate((22, 34, 45)):
            half, slew = reach * (1 - k * .2), .3 + .05 * k
            dx, dy = half * np.cos(slew), half * np.sin(slew)
            beam(m, (-dx, y + dy), (dx, y - dy), 1.7, z, 2, "ochre", f"yard{n}{k}", base=2.3, layer="super", weight=1.5)
            if (n, k) in ((0, 0), (1, 1)):
                cut = [(-.92, 0), (-.5, 8), (-.36, 4), (-.1, 11), (.12, 7), (.3, 10), (.42, 3), (.46, 0)]
                m.face([(t * dx, y - t * dy - d * .7, z + 1 - d * .35) for t, d in cut], "ivory", f"rag{n}", base=2.1, gain=3, layer="super")
            elif k < 2:
                beam(m, (-dx * .8, y + dy * .8 - 1), (dx * .8, y - dy * .8 - 1), 2.4, z + 1.6, 1.4, "ivory", f"furl{n}{k}", base=1.7, layer="super", weight=1.1)
    for x in (-b * .5, b * .5):
        m.face([(x - 1, h - 7.6, 9.6), (x + 1.2, h - 7.6, 9.6), (x + 1.2, h - 7.6, 12), (x - 1, h - 7.6, 12)], "sodium", "pane", base=1.6, gain=0, layer="glow", weight=1.8)
    return m
