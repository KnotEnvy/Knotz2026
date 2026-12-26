"""Enemy bullets: things that are hot and flying, never symbols. The standard shots are orbs of light told apart inside a
round form: amber is small and solid, magenta a double ring, rose big and slow to throb, and red, the aimed one, a
teardrop trailing back the way it came. Void is the inverse, a black disc in a burning corona. The needle, the splinter
and the sliver of polished steel point the way they fly."""
import numpy as np

import forge
import palette
from palette import rgb

palette.RAMPS.update(palette.load("bullets"))
RIM = ("steel", 0)
HOT = ("ivory", 5)
SCALE = 8

AMBER = ("amber", ["""
...kkk...
.kk222kk.
.k23332k.
k234W432k
k23WWW32k
k234W432k
.k23332k.
.kk222kk.
...kkk...
""", """
...kkk...
.kk333kk.
.k34443k.
k34WWW43k
k34WWW43k
k34WWW43k
.k34443k.
.kk333kk.
...kkk...
"""])

DOUBLE = ("orchid", ["""
...kkk...
.kk333kk.
.k31113k.
k31WWW13k
k31WWW13k
k31WWW13k
.k31113k.
.kk333kk.
...kkk...
""", """
...kkk...
.kk444kk.
.k41114k.
k41WWW14k
k41WWW14k
k41WWW14k
.k41114k.
.kk444kk.
...kkk...
"""])

HEAVY = ("danger", ["""
...kkkk...
.kk2222kk.
.k223322k.
k22333322k
k233WW332k
k233WW332k
k22333322k
.k223322k.
.kk2222kk.
...kkkk...
""", """
...kkkk...
.kk2222kk.
.k233332k.
k23444432k
k234WW432k
k234WW432k
k23444432k
.k233332k.
.kk2222kk.
...kkkk...
""", """
...kkkk...
.kk3333kk.
.k344443k.
k344WW443k
k34WWWW43k
k34WWWW43k
k344WW443k
.k344443k.
.kk3333kk.
...kkkk...
"""])

ORBS = {"amber": (AMBER, [90, 90]), "magenta": (DOUBLE, [120, 120]), "rose": (HEAVY, [170, 110, 170])}


def orb(ramp, rows):
    keys = {"k": RIM, "W": HOT, **{str(i): (ramp, i) for i in range(5)}}
    rows = rows.strip("\n").splitlines()
    out = np.zeros((len(rows), len(rows[0]), 4), np.uint8)
    for y, row in enumerate(rows):
        assert len(row) == len(rows[0]), row
        for x, ch in enumerate(row):
            if ch in keys:
                out[y, x] = (*rgb(*keys[ch]), 255)
    return out


def grid(size):
    """Sub-pixel coordinates about the middle of the canvas."""
    yy, xx = (np.mgrid[0:size * SCALE, 0:size * SCALE] + .5) / SCALE - size / 2
    return xx, yy


def settle(value, size, classes):
    """Each pixel takes the class covering most of it; hotter classes win ties so thin cores survive."""
    blocks = value.reshape(size, SCALE, size, SCALE).transpose(0, 2, 1, 3).reshape(size, size, -1)
    weight = 1 + .09 * np.arange(classes + 1)
    counts = np.stack([(blocks == v).sum(-1) for v in range(-1, classes)], -1) * weight
    return counts.argmax(-1) - 1


def rimmed(shape, inks):
    """Colour the classes and close the outline: every empty pixel beside the body becomes near-black."""
    body = shape >= 0
    near = np.zeros_like(body)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        near |= np.roll(body, (dy, dx), (0, 1))
    out = np.zeros((*shape.shape, 4), np.uint8)
    out[near & ~body] = (*rgb(*RIM), 255)
    for value, ink in enumerate(inks):
        out[shape == value] = (*rgb(*ink), 255)
    return out


def teardrop(k, flicker, size=23):
    """The aimed shot: a round white-hot head on the sim position and a tail streaming back along its path."""
    xx, yy = grid(size)
    a = k * np.pi / 8
    along, across = xx * np.sin(a) - yy * np.cos(a), np.abs(xx * np.cos(a) + yy * np.sin(a))
    head, length = np.hypot(xx, yy), 9.6 if flicker else 8.4
    half = 3.5 * np.clip(1 + along / length, 0, 1)
    tail = (along < 0) & (along > -length) & (across < half)
    value = np.full(xx.shape, -1)
    value[tail] = 1
    value[tail & (along < -length * .66)] = 0
    value[tail & (across < half * .45) & (along > -length * .55)] = 2
    for reach, ink in ((3.75, 1), (3.0, 2), (2.25, 3), (1.6 if flicker else 1.45, 4)):
        value[head < reach] = ink
    return rimmed(settle(value, size, 5), [("scarlet", 1), ("scarlet", 2), ("scarlet", 3), ("scarlet", 4), HOT])


def corona(k, size=13):
    """The shot nothing can sweep away: a hole in the sky with violet fire curling slowly round it."""
    xx, yy = grid(size)
    d, angle = np.hypot(xx, yy), np.arctan2(yy, xx)
    flame = 3.9 + 1.2 * np.clip(np.cos(7 * (angle - d * .3) - k * np.pi / 2), 0, 1)
    value = np.full(xx.shape, -1)
    for reach, ink in ((flame, 1), (3.9, 2), (3.2, 3), (2.2, 0)):
        value[d < reach] = ink
    return rimmed(settle(value, size, 4), [RIM, ("violet", 2), ("violet", 3), ("violet", 4)])


def needle(along, side, light, lit_side):
    """A lime lance: dim at the tail, white along the front."""
    t = (along + 6.5) / 13
    half = np.where(t > .74, (1 - t) / .26 * 2.2, .75 + 1.45 * np.clip(t, 0, 1) / .74)
    body = (t > 0) & (t < 1) & (np.abs(side) < half)
    value = np.full(along.shape, -1)
    value[body] = 1
    value[body & (t < .24)] = 0
    value[body & (t > .34) & (np.abs(side) < half - .6)] = 2
    value[body & (t > (.4 if light else .5)) & (t < .93) & (np.abs(side) < (.95 if light else .7))] = 3
    return value


def splinter(along, side, light, lit_side):
    """A lopsided crystal of hot glass with no notch to read as a heart, its lit face catching as it turns."""
    outline = np.array([(7.2, -.3), (-1.6, 3.5), (-6.0, 1.0), (-2.8, -2.9)])
    body = forge.inside(outline, along, side)
    ridge = side - .7 * (7.2 - along) / 13.2
    value = np.full(along.shape, -1)
    value[body] = 0
    value[body & (ridge * lit_side > 0)] = 1
    value[body & (np.abs(ridge) < (1.05 if light else .65)) & (along > (-3.2 if light else -2.2))] = 2
    value[body & (np.abs(ridge) < (.8 if light else .6)) & (along > -.8) & (along < (4.6 if light else 3.2))] = 3
    return value


def sliver(along, side, light, lit_side):
    """Polished steel: a long blade with one dark face and one bright, and a flash of light that runs down the edge."""
    t = (along + 8) / 16
    half = np.where(t > .7, (1 - t) / .3 * 2.6, .4 + 2.2 * np.clip(t, 0, 1) / .7)
    body = (t > 0) & (t < 1) & (np.abs(side) < half)
    value = np.full(along.shape, -1)
    value[body] = 0
    value[body & (side * lit_side > .1)] = 2
    value[body & (side * lit_side > .1) & (t < .22)] = 1
    flash = (.62, .92) if light else (.3, .6)
    value[body & (np.abs(side) < 1.1) & (t > flash[0]) & (t < flash[1])] = 3
    return value


DARTS = {
    "cyan": (needle, [("lime", 1), ("lime", 2), ("lime", 3), HOT], [("lime", 2), ("lime", 3), ("lime", 4), HOT]),
    "shard": (splinter, [("danger", 1), ("danger", 3), ("danger", 4), HOT], [("danger", 2), ("danger", 3), ("danger", 4), HOT]),
    "mirror": (sliver, [("steel", 3), ("steel", 4), ("ivory", 3), HOT], [("steel", 3), ("steel", 5), ("ivory", 4), HOT]),
}


def dart(shape, inks, light, k, size=19):
    xx, yy = grid(size)
    a = k * np.pi / 8
    along, side = xx * np.sin(a) - yy * np.cos(a), xx * np.cos(a) + yy * np.sin(a)
    lit_side = 1 if -np.cos(a) - np.sin(a) > 0 else -1
    return rimmed(settle(shape(along, side, light, lit_side), size, 4), inks)


def jobs(plain):
    colours = [(f"{r} {i}", c) for r in ("danger", "scarlet", "amber", "orchid", "violet", "lime", "steel", "ivory")
               for i, c in enumerate(palette.RAMPS[r])]

    def save(kind, frames, durations, tags):
        plain(f"fx/bullet_{kind}", frames, durations, tags, "glow", colours=colours)

    def build():
        for kind, ((ramp, rows), durations) in ORBS.items():
            save(kind, [orb(ramp, g) for g in rows], durations, [("fly", 0, len(rows) - 1)])
        headings = [("dir", 0, 15), ("pulse", 16, 31)]
        save("red", [teardrop(k, flicker) for flicker in (False, True) for k in range(16)], [100] * 32, headings)
        save("void", [corona(k) for k in range(4)], [130] * 4, [("fly", 0, 3)])
        for kind, (shape, dim, bright) in DARTS.items():
            save(kind, [dart(shape, inks, light, k) for light, inks in ((False, dim), (True, bright)) for k in range(16)],
                 [100] * 32, headings)

    return {"bullets": build}
