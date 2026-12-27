"""The morning THE SOVEREIGN kept behind her glass, let out: the shore of the first sector the right way round, the sun
half up where her eye was, cloud lit from beneath and the light lying on the sea."""
import math

import numpy as np
from PIL import Image, ImageDraw

import aseio
import palette

ART = palette.ART
W, H = 290, 450
SUN, HORIZON, DISC = (145, 147), 157, 14
RAMPS = {"d": "dawn", "g": "gilt", "w": "water", "f": "fire", "h": "high", "i": "ivory", "o": "oxblood", "s": "soot"}
COLOURS = [(f"{ramp} {i}", c) for ramp in RAMPS.values() for i, c in enumerate(palette.RAMPS[ramp])]
RAGGED = (0, 3, -2, 5, 1, -4, 2, -1, 4, -3, 0, 2)
SKY = [(15, "d7"), (31, "d6"), (56, "d5"), (80, "d4"), (106, "d3"), (134, "d2"), (166, "d1"), (999, "d0")]
RAYS = [(-52, 10, 215), (-12, 5, 132), (36, 7, 180)]
SHADE = 8
CLOUDS = [[(58, 36, 60, 9), (88, 29, 30, 5), (30, 44, 34, 4)], [(232, 26, 54, 8), (208, 33, 36, 4), (262, 19, 26, 4)],
          [(14, 66, 36, 6), (34, 61, 20, 3)], [(268, 58, 40, 7), (244, 64, 26, 3)], [(100, 86, 42, 5), (122, 82, 22, 3)],
          [(204, 80, 34, 4), (186, 84, 20, 2)], [(36, 106, 30, 4), (54, 103, 16, 2)], [(250, 104, 34, 4)], [(112, 122, 26, 3), (96, 125, 16, 2)],
          [(188, 128, 30, 3)], [(58, 136, 24, 2)], [(118, 143, 15, 2)], [(164, 152, 22, 2)]]
STARS = [(12, 9), (41, 22), (73, 6), (104, 15), (131, 4), (166, 11), (197, 5), (226, 17), (259, 7), (281, 30), (6, 41), (88, 30), (243, 45)]
SEA = [(2, "w9"), (5, "w8"), (11, "w7"), (24, "w6"), (48, "w5"), (88, "w4"), (142, "w3"), (212, "w2"), (999, "w1")]
PATH = [(4, "f6"), (24, "f5"), (76, "d7"), (160, "d6"), (236, "w9"), (999, "w8")]


def noise(x, y, seed=0):
    n = (int(x) * 374761393 + int(y) * 668265263 + seed * 2246822519) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535


def moved(mask, dx, dy):
    out = np.zeros_like(mask)
    h, w = mask.shape
    out[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = mask[max(0, -dy):h - max(0, dy), max(0, -dx):w - max(0, dx)]
    return out


class Canvas:
    def __init__(self, w=W, h=H, key=""):
        self.w, self.h = w, h
        self.ink = np.full((h, w), key, dtype="<U2")
        self.y, self.x = np.mgrid[0:h, 0:w]

    def paint(self, mask, key):
        self.ink[mask] = key

    def poly(self, *points):
        image = Image.new("1", (self.w, self.h))
        ImageDraw.Draw(image).polygon(points, fill=1)
        return np.array(image, bool)

    def dash(self, x, y, long, key, tall=1):
        self.ink[max(0, y):max(0, y + tall), max(0, x):max(0, x + long)] = key

    def step(self, mask, ramp, by=1, most=7):
        """Light through the air or on the water: every colour of one ramp in its way is a step lighter."""
        order = range(most - 1, -1, -1) if by > 0 else range(1, most + 1)
        for n in order:
            self.paint(mask & (self.ink == f"{ramp}{n}"), f"{ramp}{n + by}")

    def image(self):
        out = np.zeros((self.h, self.w, 4), np.uint8)
        for key in np.unique(self.ink):
            if key:
                out[self.ink == key] = (*palette.rgb(RAMPS[key[0]], int(key[1])), 255)
        return out


def streak(c, cx, cy, rx, ry):
    """A bar of cloud: level rows of unlike length about one line, longest in the middle."""
    body = np.zeros((c.h, c.w), bool)
    for row in range(-math.ceil(ry), math.ceil(ry) + 1):
        half = rx * math.sqrt(max(0, 1 - (row / (ry + .5)) ** 2))
        lean = RAGGED[(row + cy) % len(RAGGED)] * rx / 22
        body |= (c.y == cy + row) & (c.x >= cx - half + lean) & (c.x <= cx + half + lean * .4)
    return body


def sky(c):
    wobble = np.round(np.sin(c.x / 23) * 2 + np.sin(c.x / 9 + c.y / 14))
    level = np.hypot((c.x - SUN[0]) / 2.8, c.y - HORIZON + 4) + wobble
    above = c.y < HORIZON
    for edge, key in reversed(SKY):
        c.paint(above & (level < edge), key)
    for x, y in STARS:
        c.dash(x, y, 1, "h7" if (x + y) % 3 else "d7")
    turn = np.degrees(np.arctan2(c.x - SUN[0], SUN[1] - c.y))
    far = np.hypot(c.x - SUN[0], c.y - SUN[1])
    cloud = np.zeros((c.h, c.w), bool)
    for bars in CLOUDS:
        for bar in bars:
            cloud |= streak(c, *bar)
    for at, wide, long in RAYS:
        away = (math.sin(math.radians(at)), -math.cos(math.radians(at)))
        shade = np.zeros_like(cloud)
        for n in range(1, SHADE):
            shade |= moved(cloud, round(away[0] * n), round(away[1] * n))
        c.step(above & (np.abs(turn - at) < wide / 2) & (far > 30) & (far < long) & ~shade, "d", most=5)


def clouds(c):
    for bars in CLOUDS:
        cx, cy, rx, ry = bars[0]
        body = np.zeros((c.h, c.w), bool)
        for bar in bars:
            body |= streak(c, *bar)
        near = math.hypot(cx - SUN[0], (cy - SUN[1]) * 1.6)
        dark, mid, lit = ("g5", "g6", "d7") if near < 60 else ("g4", "g5", "g7") if near < 130 else ("g3", "g4", "g6")
        side = 0 if abs(cx - SUN[0]) < 30 else 3 if cx < SUN[0] else -3
        c.paint(body, mid)
        c.paint(body & moved(body, 0, 2 if ry > 3 else 1) & moved(body, -side, 1), dark)
        c.paint(body & ~moved(body, -side, -1), lit)
        if ry > 4:
            c.paint(body & moved(body, -side, -1) & ~moved(body, -side * 2, -2), mid if lit == "g6" else "g6")


def sun(c):
    far = np.hypot(c.x + .5 - SUN[0], c.y + .5 - SUN[1])
    above = c.y < HORIZON
    c.paint(above & (far < DISC + 1.5) & (c.ink == "d7"), "f5")
    c.paint(above & (far < DISC), "f4")
    c.paint(above & (far < DISC - 1.5), "f5")
    c.paint(above & (far < DISC - 5), "f6")


def shore(c):
    """The lighthouse headland on the right, as it stands and not as the glass turned it, and what lies beyond."""
    for x0, x1, tall in ((20, 76, 3), (196, 290, 6)):
        for x in range(x0, x1):
            top = tall * math.sin(math.pi * (x - x0) / (x1 - x0)) ** .6 + (1 if x % 7 < 3 else 0)
            c.dash(x, HORIZON - round(top), 1, "d3", round(top))
    head = c.poly((290, HORIZON), (206, HORIZON), (211, 153), (219, 151), (224, 146), (233, 144), (238, 139), (249, 137), (256, 131),
                  (268, 129), (275, 124), (290, 122))
    c.paint(head, "h2")
    c.paint(head & ~moved(head, 3, 5), "h3")
    for x0, y0, x1, y1 in ((262, 132, 250, 156), (279, 126, 270, 156), (243, 139, 236, 156)):
        c.paint(head & c.poly((x0, y0), (x0 + 5, y0), (x1 + 2, y1), (x1 - 3, y1)), "h1")
    c.paint(head & ~moved(head, 1, 1) & ~moved(head, 2, 0), "d5")
    c.paint(head & ~moved(head, 1, 1) & (c.x < 240), "d6")
    for y in range(120, 145):
        half = 2 + (y - 120) / 14
        x0, x1 = round(229 - half), round(229 + half)
        red = (y - 120) // 5 % 2 == 1
        c.dash(x0, y, x1 - x0 + 1, "o2" if red else "i2")
        c.dash(x0, y, 1, "o4" if red else "i4")
    c.dash(226, 118, 7, "h1", 2)
    c.dash(227, 113, 5, "h1", 5)
    c.dash(228, 114, 2, "f5", 3)
    c.dash(227, 111, 5, "h2")
    c.dash(228, 110, 3, "h2")
    c.dash(229, 107, 1, "h2", 3)
    c.dash(226, 114, 1, "f4", 2)


def swell(c):
    below = c.y >= HORIZON
    depth = c.y - HORIZON
    roll = np.round(np.sin(c.x / (7 + depth * .22) + depth * .31) * (.4 + depth * .022))
    for edge, key in reversed(SEA):
        c.paint(below & (depth + roll < edge), key)
    c.paint(below & (depth < 1) & (np.abs(c.x - SUN[0]) < 62), "d7")
    c.paint(below & (depth < 2) & (np.abs(c.x - SUN[0]) < 24), "f6")
    y = HORIZON + 3
    while y < H:
        d = y - HORIZON
        long, gap = 3 + d * .1, 5 + d * .12
        x = -round(noise(y, 1, 3) * (long + gap))
        while x < W:
            reach = round(long * (.5 + noise(x, y, 5)))
            if noise(x, y, 7) > .34:
                crest = c.ink[y, max(0, min(W - 1, x))]
                if crest[0] == "w":
                    lighter = f"w{min(9, int(crest[1]) + 1)}"
                    c.dash(x, y, reach, lighter, 1 if d < 90 else 2)
                    if d > 36:
                        c.dash(x + 2, y + (1 if d < 90 else 2), max(2, reach - 3), f"w{max(0, int(crest[1]) - 1)}")
            x += reach + round(gap * (.5 + noise(x, y, 9)))
        y += 2 + round(d * .05)
    for x0, low in ((208, 7), (236, 13), (262, 20)):
        c.step(below & (c.x >= x0 + np.take(RAGGED, depth % len(RAGGED))) & (depth < low) & (depth > 0) & (depth % 2 == 0), "w", -2, 9)
        c.step(below & (c.x >= x0 + 3 + np.take(RAGGED, depth % len(RAGGED))) & (depth < low - 2) & (depth > 0) & (depth % 2 == 1), "w", -1, 9)
    flush = below & (depth > 1) & (depth < 26) & (np.abs(c.x - SUN[0]) > 30 + depth) & (c.y % 2 == 0)
    for x in range(0, W, 9):
        for y in range(HORIZON + 2, HORIZON + 26, 2):
            if noise(x, y, 13) > .55:
                long = 4 + round(noise(x, y, 14) * 6)
                c.paint(flush & (c.x >= x) & (c.x < x + long) & (c.y == y), "d4" if y - HORIZON > 10 else "d5")


def reach(depth):
    return 5 + depth * .17


def light(c, seed, only=False):
    """The sun's road on the water: broken level strokes, closer and brighter towards the sun."""
    y = HORIZON + 2
    while y < H:
        d = y - HORIZON
        half = reach(d)
        key = next(k for edge, k in PATH if d < edge)
        tall = 1 if d < 70 else 2
        long, share = 2 + d * .075, .92 - d * .0021
        x = SUN[0] - half + (noise(y, seed, 2) - .5) * long
        while x < SUN[0] + half:
            run = max(2, round(long * (.6 + noise(x, y, seed) * .9)))
            off = abs(x + run / 2 - SUN[0]) / half
            if noise(x, y, seed + 31) < share * (1.15 - off * .75):
                c.dash(round(x), y, run, key if off < .62 or d < 16 else PATH[min(len(PATH) - 1, [k for _, k in PATH].index(key) + 1)][1], tall)
            x += run + max(1, round(long * .35 * (.5 + noise(x, y, seed + 7))))
        y += tall + (0 if d < 14 else 1 if d < 150 else 2)


def dawn():
    c = Canvas()
    sky(c)
    clouds(c)
    sun(c)
    shore(c)
    swell(c)
    depth = c.y - HORIZON
    wide = reach(depth) * .8 + np.take(RAGGED, c.y // 2 % len(RAGGED)) * (.4 + depth * .012)
    c.step((depth >= 2) & (np.abs(c.x - SUN[0] - np.take(RAGGED, (c.y // 2 + 5) % len(RAGGED)) * depth * .01) < wide), "w", 1, 8)
    return c


def glitter():
    out = []
    for seed in (11, 23, 37, 53):
        c = Canvas()
        light(c, seed)
        out.append(c)
    return out


BEATS = 6
FLAMES = {
    "blaze": ((32, 42), 13, 38, 9, ((-4, .5, 5), (1, 1, 6.4), (5.5, .7, 4.4)), ((.6, .95), (.82, .9)), 8),
    "streamer": ((28, 48), 9, 45, 14, ((0, 1, 4.2), (2.4, .4, 3)), ((.48, .94), (.7, .9), (.88, .86)), 4),
    "fringe": ((40, 20), 17, 17, 5, ((-9, .5, 4.6), (-2.5, .8, 4.4), (4.5, 1, 5), (10.5, .52, 4)), ((.7, .92),), 13),
    "lick": ((16, 18), 6, 15, 4, ((-1, 1, 3.2), (2, .55, 2.4)), ((.74, .92),), 3),
}
def fire(shape, beat):
    """Fire on something that falls: rooted along a torn edge, dragged upward and aside, its tongues unlike, thinning and
    parting from the fire below them."""
    (w, h), foot, tall, lean, tongues, cuts, bed = FLAMES[shape]
    c = Canvas(w, h)
    up, t = (h - 2.5 - c.y) / tall, beat / BEATS
    field = np.zeros((h, w))
    for n, (at, high, wide) in enumerate(tongues):
        reach = high * (.78 + .22 * np.sin(math.tau * (t + n * .37)))
        rise = np.clip(up, 0, None)
        mid = foot + at * (1 - .25 * rise) + rise ** 1.3 * lean * (.8 + .2 * high) + np.sin(math.tau * (rise * 1.3 - t + n * .31)) * (.5 + wide * .3) * rise
        body = 1 - np.abs(c.x + .5 - mid) / (wide * np.clip(1.06 - rise / reach, .02, 1) ** .7)
        field = np.maximum(field, np.where((up >= 0) & (rise < reach), body * (1 - .5 * rise / reach), 0))
    root = np.clip(1 - np.abs(c.x + .5 - foot - np.clip(up, 0, None) * lean * .3) / bed, 0, 1) * np.clip(1 - up / .3, 0, 1)
    field = np.maximum(field, np.where(up >= 0, root * 1.5, 0))
    torn = np.zeros((h, w), bool)
    for n, (at, sharp) in enumerate(cuts):
        torn |= (np.sin(math.tau * (up * (1.2 + n * .5) - t - at)) > sharp) & (up > at * .8)
    for low, key in ((.1, "f1"), (.24, "f2"), (.42, "f3"), (.62, "f4")):
        c.paint((field > low) & ~torn, key)
    c.paint((field > .9) & (up < .16) & ~torn, "f5")
    return c


def trail(long, beat):
    """The smoke a falling fire drags behind it: one ragged ribbon that climbs, leans, thins and comes apart at its end."""
    w, h = 30, long + 6
    c = Canvas(w, h)
    up, t = (h - 2.5 - c.y) / long, beat / BEATS
    rise = np.clip(up, 0, None)
    mid = 9 + rise ** 1.2 * 13 + np.sin(math.tau * (rise * 1.6 - t)) * (.6 + 2.6 * rise)
    puff = np.abs(np.sin(math.tau * (rise * 3.4 - t * .5))) * 2.2 + np.abs(np.sin(math.tau * (rise * 7.3 + t))) * .9
    wide = (1.2 + 2.4 * np.clip(rise / .3, 0, 1) + puff) * np.clip(1.15 - rise, .12, 1) ** .7
    lean = c.x + .5 - mid + (c.y % 3 - 1) * .5
    body = 1 - np.abs(lean) / wide
    parted = (np.sin(math.tau * (rise * 3.2 - t * 2) + lean * .5) > 1.55 - rise * 1.1) & (rise > .4)
    whole = (up >= 0) & (rise < .9 + .1 * np.sin(math.tau * t)) & (body > 0) & ~parted
    c.paint(whole, "s3")
    c.paint(whole & (body > .3), "s4")
    c.paint(whole & (body > .45) & (c.x + .5 < mid) & (rise < .6), "s5")
    return c


def write(name, frames, durations, tags, pivot):
    size = (frames[0].w, frames[0].h)
    aseio.write(ART / "bosses" / f"{name}.aseprite", size, [("hull", [c.image() for c in frames])], durations, tags, [("pivot", [(0, *pivot)])], COLOURS)


def jobs():
    return {
        "sovereign_dawn": lambda: write("sovereign_dawn", [dawn()], [100], [], SUN),
        "sovereign_glitter": lambda: write("sovereign_glitter", glitter(), [150] * 4, [("lie", 0, 3)], SUN),
        **{f"sovereign_{name}": (lambda name=name: write(f"sovereign_{name}", [fire(name, beat) for beat in range(BEATS)], [70] * BEATS, [("burn", 0, BEATS - 1)],
                                                     (FLAMES[name][1], FLAMES[name][0][1] - 3))) for name in FLAMES},
        "sovereign_trail": lambda: write("sovereign_trail", [trail(64, beat) for beat in range(BEATS)], [90] * BEATS, [("drift", 0, BEATS - 1)], (9, 67)),
    }
