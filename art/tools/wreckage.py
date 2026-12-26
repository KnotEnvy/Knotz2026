"""What is left in orbit, seen from straight above and drawn plane by plane with the light from the upper left: the station's hub with torn solar wings and the two halves of its broken ring,
a ferry with its bay open, a quay with its arms, the frame of a hull, and the satellites and scrap that turn as they drift."""
import sys
from pathlib import Path

import numpy as np

sys.path.append(str(Path(__file__).resolve().parent / "ui"))
from draw import inside  # noqa: E402

ALLOY, MYLAR, GLASS = 0, 1, 2
RAMPS = ("alloy", "mylar", "vapour")


class Plate:
    """Tones on a slanted grid: a step along the spine is one pixel left and two down, a step across it two right and one down, so every edge runs in even stairs.
    Other slants are given as the two steps; `side` is -1 where the far side of the spine is the one that faces the light."""

    def __init__(self, w, h, origin, along=(-1, 2), across=(2, 1)):
        self.ramp, self.tone, self.origin, self.along, self.across = np.zeros((h, w), int), np.full((h, w), -1), origin, along, across
        self.side = -1 if across[0] + across[1] < 0 else 1

    def at(self, a, b):
        return self.origin[0] + a * self.along[0] + b * self.across[0], self.origin[1] + a * self.along[1] + b * self.across[1]

    def moved(self, a, b):
        """The same sheet with its origin somewhere else."""
        other = Plate.__new__(Plate)
        other.__dict__.update(self.__dict__, origin=self.at(a, b))
        return other

    def area(self, corners):
        return inside([self.at(a, b) for a, b in corners], self.tone.shape[1], self.tone.shape[0])

    def fill(self, tone, corners, ramp=ALLOY, on=None):
        hit = self.area(corners) & (True if on is None else on)
        self.tone[hit], self.ramp[hit] = tone, ramp
        return hit

    def box(self, tone, a0, a1, b0, b1, ramp=ALLOY, on=None):
        return self.fill(tone, [(a0, b0), (a1, b0), (a1, b1), (a0, b1)], ramp, on)

    def trace(self, a0, b0, a1, b1):
        """The pixels of a line one pixel thick."""
        hit = np.zeros(self.tone.shape, bool)
        for t in np.linspace(0, 1, int(max(abs(a1 - a0), abs(b1 - b0)) * 4) + 2):
            x, y = self.at(a0 + (a1 - a0) * t, b0 + (b1 - b0) * t)
            if 0 <= int(y) < hit.shape[0] and 0 <= int(x) < hit.shape[1]:
                hit[int(y), int(x)] = True
        return hit

    def line(self, tone, a0, b0, a1, b1, ramp=ALLOY, on=None):
        hit = self.trace(a0, b0, a1, b1) & (True if on is None else on)
        self.tone[hit], self.ramp[hit] = tone, ramp

    def score(self, a0, b0, a1, b1):
        """A seam: whatever the line crosses goes one tone darker."""
        hit = self.trace(a0, b0, a1, b1) & (self.tone > 0)
        self.tone[hit] -= 1


def drum(p, a0, a1, r, tones=(5, 4, 3, 2, 1), ramp=ALLOY, cut=1):
    """A cylinder lying along the spine: a bright line where it turns to the light, then its planes falling away to the right."""
    shape = [(a0 + cut, -r), (a1 - cut, -r), (a1, -r + cut), (a1, r - cut), (a1 - cut, r), (a0 + cut, r), (a0, r - cut), (a0, -r + cut)]
    whole = p.fill(tones[2], shape, ramp)
    s = p.side
    for tone, b0, b1 in ((tones[1], -r, -r * .35), (tones[3], r * .3, r), (tones[4], r * .78, r)):
        p.box(tone, a0, a1, s * b0, s * b1, ramp, whole)
    p.line(tones[0], a0 + cut, s * (-r + .6), a1 - cut, s * (-r + .6), ramp, whole)
    return whole


def collar(p, a, r):
    p.box(1, a, a + 1, -r, r, on=p.tone >= 0)
    p.line(5, a + 1.2, -r + 1, a + 1.2, r * .2, on=p.tone >= 0)


def hatch(p, a, b, size=2):
    p.box(1, a, a + size, b, b + size)
    p.line(5, a, b, a + size, b)
    p.line(5, a, b, a, b + size)


def torn(p, holes, bars):
    """Holes with what is left in them: the frame's bars still crossing, and the glass round each hole catching the light on the side that faces it."""
    gone = np.zeros(p.tone.shape, bool)
    for hole in holes:
        gone |= p.area(hole)
    gone &= p.ramp == GLASS
    p.tone[gone] = -1
    for a0, b0, a1, b1 in bars:
        p.line(4, a0, b0, a1, b1, on=gone)
    glass = (p.ramp == GLASS) & (p.tone >= 0)
    empty = gone & (p.tone < 0)
    lit = glass & (np.roll(empty, (1, 1), (0, 1)) | np.roll(empty, 1, 0))
    dark = glass & (np.roll(empty, (-1, -1), (0, 1)) | np.roll(empty, -1, 1)) & ~lit
    p.tone[lit], p.ramp[lit] = 5, ALLOY
    p.tone[dark] = 0


def wing(p, a0, a1, b0, b1, mast):
    """A field of dark glass in a bright frame, its cells three steps by four."""
    pane = p.box(2, a0, a1, b0, b1, GLASS)
    lo, hi = min(b0, b1), max(b0, b1)
    p.fill(3, [(a0, lo + 5), (a0, lo + 9), (a1, lo + 15), (a1, lo + 11)], GLASS, pane)
    for a in np.arange(a0, a1 + .1, 3):
        p.line(3, a, lo, a, hi, on=pane)
    for b in np.arange(lo, hi + .1, 4):
        p.line(3, a0, b, a1, b, on=pane)
    for a in (a0, a1 - .3):
        p.line(4, a, lo, a, hi)
    for b in (lo, hi - .3):
        p.line(4, a0, b, a1, b)
    p.box(2, mast - .5, mast + .5, lo, hi)
    p.line(4, mast - .5, lo, mast - .5, hi)
    return pane


def hub():
    """Four modules in a row with a docking node between them, the last one broken open; two pairs of wings, one pair torn short."""
    p = Plate(171, 201, (124, 14))
    for b0, b1 in ((9, 36), (-28, -9)):
        p.box(2, 47, 49, b0, b1)
        p.line(4, 47, b0, 47, b1)
    wing(p, 31, 43, 12, 36, 37)
    wing(p, 53, 65, 12, 36, 59)
    wing(p, 31, 43, -28, -12, 37)
    wing(p, 53, 62, -24, -12, 58)
    shade = (p.ramp == GLASS) & p.area([(31, 12), (65, 12), (65, 15), (31, 15)]) & (p.tone > 0)
    p.tone[shade] -= 1
    torn(p, [
        [(32, 19), (36, 16), (38, 20), (42, 18), (43, 26), (40, 25), (39, 30), (35, 28), (33, 24)],
        [(53, 25), (56, 23), (58, 27), (61, 25), (62, 31), (65, 30), (65, 36), (55, 36), (54, 31)],
        [(55, 13), (58, 12), (59, 16), (57, 18), (55, 16)],
        [(31, -28), (37, -28), (36, -25), (38, -23), (35, -21), (34, -24), (31, -23)],
        [(53, -24), (62, -24), (62, -17), (60, -19), (58, -16), (57, -20), (55, -18), (53, -21)],
        [(38, -17), (41, -20), (43, -16), (43, -12), (39, -12)],
    ], [
        (36, 16, 36, 29), (39, 16, 40, 29), (33, 20, 43, 20), (35, 24, 42, 24), (56, 24, 56, 36), (59, 26, 60, 36), (62, 27, 62, 36), (53, 28, 65, 28), (54, 32, 65, 33),
        (34, -28, 34, -20), (31, -24, 38, -25), (56, -24, 56, -15), (59, -24, 60, -17), (53, -20, 62, -20), (40, -18, 40, -12),
    ])
    for a0, a1, r in ((18, 21, 4), (41, 44, 5), (52, 55, 5), (72, 75, 4)):
        drum(p, a0 - 1, a1 + 1, r, (4, 3, 2, 1, 1), cut=0)
    first = drum(p, 0, 18, 7)
    second = drum(p, 21, 41, 8)
    third = drum(p, 55, 72, 7)
    p.box(0, 78, 85, -6, 6)
    drum(p, 75, 81, 7)
    edge = [(78, -8), (80, -6), (79, -4), (82, -2), (80, 0), (81, 2), (79, 4), (81, 6), (79, 8), (86, 8), (86, -8)]
    lost = p.area(edge) & (p.tone > 0)
    p.tone[lost] = 0
    for a in (81.5, 83.5):
        p.line(3, a, -6, a, 0)
        p.line(2, a, 0, a, 6)
    for b, tone, far in ((-6, 4, 85), (-2, 3, 86), (3, 2, 84), (6, 2, 85)):
        p.line(tone, 79, b, far, b)
    node = p.fill(3, [(44, -6), (46, -9), (50, -9), (52, -6), (52, 6), (50, 9), (46, 9), (44, 6)])
    p.fill(4, [(44, -6), (46, -9), (50, -9), (52, -6), (50, -4), (46, -4)], on=node)
    p.fill(2, [(46, 4), (50, 4), (52, 6), (50, 9), (46, 9), (44, 6)], on=node)
    p.line(5, 46, -8.6, 50, -8.6, on=node)
    p.fill(1, [(46, -2), (47, -3), (49, -3), (50, -2), (50, 2), (49, 3), (47, 3), (46, 2)])
    p.fill(2, [(47, -1), (49, -1), (49, 1), (47, 1)])
    p.line(5, 46.3, -2, 47, -2.8)
    p.line(5, 47, -2.8, 49, -2.8)
    for a, r in ((1, 7), (16, 7), (22, 8), (39, 8), (56, 7), (70, 7), (76, 7)):
        collar(p, a, r)
    for a, whole in ((6, first), (11, first), (27, second), (34, second), (61, third), (66, third)):
        hit = p.trace(a, -8, a, 8) & whole & (p.tone > 1)
        p.tone[hit] -= 1
    hatch(p, 8, -2)
    hatch(p, 30, 1)
    hatch(p, 63, -3)
    breach = p.fill(0, [(24, -5), (26, -7), (27, -4), (30, -5), (29, -2), (31, 0), (28, 1), (27, -1), (25, 0), (25, -3)])
    p.line(2, 26, -6, 26, 0, on=breach)
    p.line(2, 28.5, -4, 28.5, 1, on=breach)
    rim = (p.tone > 0) & ~breach & (np.roll(breach, (1, 1), (0, 1)) | np.roll(breach, 1, 0))
    p.tone[rim] = 5
    p.box(2, 8, 10, 7, 11)
    q = Plate(171, 201, (124 + 28, 14 + 14))
    drum(q, 3, 15, 3, (3, 3, 2, 1, 0), MYLAR)
    q.score(7, -3, 7, 3)
    q.score(11, -3, 11, 3)
    put = q.tone >= 0
    p.tone[put], p.ramp[put] = q.tone[put], q.ramp[put]
    return p.ramp, p.tone


LIGHT = np.array([-.71, -.71])


class Ring:
    """A stretch of the ring: a flat top between two rims, each rim bright where it faces the light and dark where it turns away."""

    def __init__(self, ramp, tone, centre, outer, inner):
        self.ramp, self.tone, self.outer, self.inner = ramp, tone, outer, inner
        y, x = np.mgrid[0:tone.shape[0], 0:tone.shape[1]]
        self.dx, self.dy = x + .5 - centre[0], y + .5 - centre[1]
        self.r = np.hypot(self.dx, self.dy)
        self.turn = np.degrees(np.arctan2(self.dy, self.dx)) % 360
        self.facing = (self.dx * LIGHT[0] + self.dy * LIGHT[1]) / np.maximum(self.r, 1)

    def span(self, a0, a1, r0=None, r1=None):
        r0, r1 = self.inner if r0 is None else r0, self.outer if r1 is None else r1
        return ((self.turn - a0) % 360 < (a1 - a0) % 360) & (self.r >= r0) & (self.r < r1)

    def skin(self, a0, a1, start, end):
        """The plating from one torn end to the other; each end is given as how many degrees each fifth of the width reaches past it."""
        width = self.outer - self.inner
        lane = np.clip(((self.r - self.inner) / width * len(start)).astype(int), 0, len(start) - 1)
        whole = ((self.turn - a0 + np.array(start)[lane]) % 360 < (a1 - a0 + np.array(start)[lane] + np.array(end)[lane]) % 360) & (self.r >= self.inner) & (self.r < self.outer)
        self.tone[whole], self.ramp[whole] = 3, ALLOY
        out, inn = whole & (self.r >= self.outer - 4), whole & (self.r < self.inner + 4)
        self.tone[out] = np.where(self.facing > .3, 4, np.where(self.facing > -.3, 3, 2))[out]
        self.tone[out & (self.r >= self.outer - 1)] = np.where(self.facing > .3, 5, np.where(self.facing > -.3, 4, 1))[out & (self.r >= self.outer - 1)]
        self.tone[inn] = np.where(self.facing < -.3, 4, np.where(self.facing < .3, 2, 1))[inn]
        self.tone[inn & (self.r < self.inner + 1)] = np.where(self.facing < -.3, 5, 1)[inn & (self.r < self.inner + 1)]
        middle = (self.inner + self.outer) / 2
        self.tone[whole & (np.abs(self.r - middle) < .6)] = 2
        return whole

    def seam(self, at, on):
        hit = on & (np.abs((self.turn - at + 180) % 360 - 180) * np.pi / 180 * self.r < .6) & (self.tone > 1)
        self.tone[hit] -= 1

    def foil(self, a0, a1, on):
        hit = on & self.span(a0, a1, self.inner + 4, self.outer - 4)
        self.ramp[hit] = MYLAR
        self.tone[hit] = np.where(self.r < (self.inner + self.outer) / 2, np.where(self.facing < 0, 3, 2), np.where(self.facing > 0, 2, 1))[hit]
        for at in np.arange(a0 + 3, a1 - 1, 3):
            crease = hit & (np.abs((self.turn - at + 180) % 360 - 180) * np.pi / 180 * self.r < .6)
            self.tone[crease] = np.maximum(0, self.tone[crease] - 1)

    def block(self, at, half, r0, r1, top=4):
        """A housing standing on the ring: its shadow thrown down to the right, its top, and the two edges that catch the light."""
        across = ((self.turn - at + 180) % 360 - 180) * np.pi / 180 * self.r
        hit = (np.abs(across) < half) & (self.r >= r0) & (self.r < r1)
        cast = np.roll(hit, (3, 3), (0, 1)) & ~hit & (self.tone > 0)
        self.tone[cast], self.ramp[cast] = np.maximum(0, np.where(self.ramp[cast] == MYLAR, 0, self.tone[cast] - 2)), self.ramp[cast]
        self.tone[hit], self.ramp[hit] = top, ALLOY
        lit = hit & ~np.roll(hit, (1, 1), (0, 1))
        low = hit & ~np.roll(hit, (-1, -1), (0, 1)) & ~lit
        self.tone[lit], self.tone[low] = 5, 2
        lid = (np.abs(across) < half - 4) & (self.r >= r0 + 9) & (self.r < r1 - 9)
        self.tone[lid] = 2
        self.tone[lid & ~np.roll(lid, (-1, -1), (0, 1))] = 5
        return hit

    def ribs(self, a0, a1, rings, spokes):
        """The frame where the plating is gone: hoops running on past the torn end and the ribs between them."""
        for r, reach in rings:
            hit = self.span(min(a0, a0 + reach), max(a0, a0 + reach), r - .5, r + .5) & (self.tone < 0)
            self.tone[hit], self.ramp[hit] = (3 if r > (self.inner + self.outer) / 2 else 2), ALLOY
        for at, r0, r1 in spokes:
            hit = (np.abs((self.turn - at + 180) % 360 - 180) * np.pi / 180 * self.r < .6) & (self.r >= r0) & (self.r < r1) & (self.tone < 0)
            self.tone[hit], self.ramp[hit] = 3, ALLOY

    def strut(self, at, long, wide=3, ends=0):
        """A spoke broken off short of the middle."""
        across = ((self.turn - at + 180) % 360 - 180) * np.pi / 180 * self.r
        tip = self.inner - long + ends * np.sign(across) * np.minimum(3, np.abs(across))
        hit = (np.abs(across) < wide) & (self.r < self.inner + 1) & (self.r >= tip)
        side = across * (1 if np.cos(np.radians(at)) * LIGHT[1] - np.sin(np.radians(at)) * LIGHT[0] > 0 else -1)
        self.tone[hit], self.ramp[hit] = np.where(side > wide - 1.4, 5, np.where(side > 0, 3, 2))[hit], ALLOY


def gate():
    """The ring in its two halves, the right one knocked out of true: plating in long segments, housings and foil, both ends of each half torn back to the frame, three spokes broken off."""
    ramp, tone = np.zeros((247, 277), int), np.full((247, 277), -1)
    west = Ring(ramp, tone, (128, 128), 112, 90)
    for at, long in ((150, 62), (214, 34)):
        west.strut(at, long, 3, 1)
    whole = west.skin(112, 248, [0, 5, 1, 7, 2], [3, 0, 6, 1, 4])
    for at in (126, 139, 152, 171, 184, 197, 216, 229, 240):
        west.seam(at, whole)
    west.foil(156, 168, whole)
    west.foil(202, 212, whole)
    west.ribs(112, 248, [(91, -11), (101, -7), (111, -13)], [(108, 90, 112), (103, 96, 112)])
    west.ribs(248, 112, [(91, 9), (101, 13), (111, 6)], [(252, 90, 112), (257, 92, 104)])
    for at, half, top in ((132, 9, 4), (177, 8, 4), (222, 10, 4), (244, 6, 3)):
        west.block(at, half, 86, 117, top)
    east = Ring(ramp, tone, (151, 119), 112, 90)
    east.strut(22, 46, 3, -1)
    whole = east.skin(292, 64, [4, 0, 6, 2, 0], [0, 6, 2, 7, 1])
    for at in (304, 317, 330, 349, 2, 15, 34, 47):
        east.seam(at, whole)
    east.foil(336, 346, whole)
    east.foil(38, 46, whole)
    east.ribs(292, 64, [(91, -8), (101, -12), (111, -6)], [(288, 90, 112), (283, 98, 112)])
    east.ribs(64, 292, [(91, 12), (101, 7), (111, 10)], [(68, 90, 112), (73, 90, 100)])
    for at, half, top in ((298, 7, 3), (323, 9, 4), (8, 8, 4), (54, 9, 4)):
        east.block(at, half, 86, 117, top)
    return ramp, tone


UPRIGHT = dict(along=(-.2425, .9701), across=(.9701, .2425))
TURNS = [(1, 0), (2, 1), (1, 1), (1, 2), (0, 1), (-1, 2), (-1, 1), (-2, 1), (-1, 0), (-2, -1), (-1, -1), (-1, -2), (0, -1), (1, -2), (1, -1), (2, -1)]


def edged(p, hit, lit=5, dark=2):
    """The edges of a part that face the light, and those that turn from it."""
    up = hit & ~np.roll(hit, (1, 1), (0, 1))
    down = hit & ~np.roll(hit, (-1, -1), (0, 1)) & ~up
    p.tone[up], p.tone[down] = lit, dark


def slab(p, corners, tone, ramp=ALLOY, deep=2, lit=5, dark=2, wall=1):
    """A part with thickness: the wall it shows below and to the right, its top, and its edges."""
    top = p.area(corners)
    side = np.any([np.roll(top, (k, k), (0, 1)) for k in range(1, deep + 1)], 0) & ~top
    p.tone[side], p.ramp[side] = wall, ALLOY
    p.tone[top], p.ramp[top] = tone, ramp
    edged(p, top, lit, dark)
    return top


def limb(p, a0, b0, a1, b1, half=2, tone=3):
    far = np.hypot(a1 - a0, b1 - b0)
    da, db = (b1 - b0) / far * half, -(a1 - a0) / far * half
    return slab(p, [(a0 + da, b0 + db), (a1 + da, b1 + db), (a1 - da, b1 - db), (a0 - da, b0 - db)], tone, deep=1)


def knuckle(p, a, b, r=3.5, tone=4):
    return slab(p, [(a - r, b - r * .4), (a - r * .4, b - r), (a + r * .4, b - r), (a + r, b - r * .4), (a + r, b + r * .4), (a + r * .4, b + r), (a - r * .4, b + r), (a - r, b + r * .4)], tone, deep=1)


def pane(p, a0, a1, b0, b1, cell=6, tone=2):
    """Dark glass in a bright frame."""
    glass = p.box(tone, a0, a1, b0, b1, GLASS)
    lo, hi = min(b0, b1), max(b0, b1)
    for b in np.arange(lo + cell, hi - 1, cell):
        p.line(tone + 1, a0, b, a1, b, GLASS, glass)
    for a, b, c, d in ((a0, lo, a0, hi), (a1, lo, a1, hi), (a0, lo, a1, lo), (a0, hi, a1, hi)):
        p.line(4, a, b, c, d)
    return glass


def ferry():
    """A ferry adrift nose first: the bay open with a tank still in it, one door gone, the right wing torn back to its spars, and an engine pod that has worked loose."""
    p = Plate(151, 217, (24, 8), (.4472, .8944), (.8944, -.4472))
    left = slab(p, [(62, -8), (118, -48), (138, -48), (140, -8)], 3)
    right = slab(p, [(62, 8), (104, 38), (112, 33), (118, 40), (126, 34), (132, 40), (138, 30), (140, 8)], 3, dark=1)
    for a0, b0, a1, b1 in ((104, 38, 113, 47), (118, 40, 128, 48), (132, 40, 138, 46)):
        p.line(3, a0, b0, a1, b1)
    for wing, sign in ((left, -1), (right, 1)):
        for b in (20, 34):
            hit = p.trace(84 + b * .8, sign * b, 139, sign * b) & wing & (p.tone == 3)
            p.tone[hit] = 2
        for a in (100, 120):
            hit = p.trace(a, sign * 8, a, sign * 48) & wing & (p.tone == 3)
            p.tone[hit] = 2
        p.box(2, 131, 137, sign * 12, sign * 44, on=wing & (p.tone == 3))
        p.line(4, 131, sign * 12, 131, sign * 44, on=wing & (p.tone == 2))
    slab(p, [(34, -17), (104, -17), (104, -10), (34, -10)], 4, deep=1)
    slab(p, [(34, 10), (80, 10), (80, 17), (34, 17)], 3, deep=1)
    for a in (57, 80):
        p.score(a, -17, a, -10)
    p.score(57, 10, 57, 17)
    for a in (84, 92, 100):
        p.box(3, a, a + 2, 9, 13)
    drum(p, 14, 140, 9)
    nose = p.fill(3, [(0, -3), (0, 3), (14, 9), (14, -9)])
    p.fill(4, [(0, -3), (14, -9), (14, -3), (0, 0)], on=nose)
    p.fill(2, [(0, 3), (14, 9), (14, 4), (0, 1)], on=nose)
    p.fill(2, [(0, -3), (0, 3), (5, 5), (5, -5)], on=nose)
    p.line(5, 1, -3.4, 14, -8.6, on=nose)
    pane(p, 17, 23, -6, 6, 4)
    p.line(5, 16.4, -6, 16.4, 6)
    bay = p.box(2, 34, 104, -6, 6)
    p.box(1, 34, 104, -6, -4, on=bay)
    for a in range(44, 104, 10):
        p.line(3, a, -4, a, 6, on=bay)
    p.line(5, 34, 6.4, 104, 6.4)
    tank = p.moved(0, 1)
    drum(tank, 48, 80, 4.5, (3, 3, 2, 1, 0), MYLAR)
    for a in (58, 70):
        tank.score(a, -4.5, a, 4.5)
    for a in (33, 105, 131):
        collar(p, a, 9)
    drum(p, 132, 146, 8, (4, 3, 2, 1, 1), cut=0)
    for b in (-5.5, 0, 5.5):
        drum(p.moved(0, b), 146, 152, 2.6, (4, 3, 2, 1, 1), cut=0)
    p.line(5, 112, 0, 140, 0)
    p.line(1, 112, 1.2, 140, 1.2)
    pod = p.moved(176, -30)
    drum(pod, -9, 9, 6)
    collar(pod, -4, 6)
    slab(pod, [(9, -4), (15, -6), (15, 6), (9, 4)], 2, deep=1, lit=4, dark=1)
    return p.ramp, p.tone


def quay():
    """A length of the station's quay torn loose: an open truss, a berthing module on it, a tank lashed to its side, three arms left reaching."""
    p = Plate(125, 341, (92, 14), **UPRIGHT)
    for a, b in ((40, -11), (170, -11), (262, -11)):
        knuckle(p, a, b)
    for bones in (((40, -11), (50, -30), (36, -46)), ((170, -11), (158, -32), (172, -44)), ((262, -11), (278, -22), (268, -33))):
        for (a0, b0), (a1, b1) in zip(bones, bones[1:]):
            limb(p, a0, b0, a1, b1)
        knuckle(p, *bones[1], 3)
        a, b = bones[2]
        slab(p, [(a - 4, b - 4), (a + 4, b - 2), (a + 4, b + 2), (a - 4, b + 4)], 4, deep=1)
    for a in range(0, 290, 30):
        if a % 60:
            p.line(2, a + 3, -8, a + 30, 8)
        else:
            p.line(2, a + 3, 8, a + 30, -8)
        p.box(3, a, a + 3, -8, 8)
        p.line(4, a, -8, a, 8)
    slab(p, [(0, -11), (292, -11), (296, -9), (288, -8), (0, -8)], 4, deep=1)
    slab(p, [(0, 8), (280, 8), (286, 10), (300, 11), (0, 11)], 3, deep=1)
    block = slab(p, [(96, -14), (100, -18), (136, -18), (140, -14), (140, 14), (136, 18), (100, 18), (96, 14)], 3, deep=3)
    p.box(4, 96, 140, -18, -6, on=block & (p.tone == 3))
    slab(p, [(108, -9), (111, -12), (125, -12), (128, -9), (128, 5), (125, 8), (111, 8), (108, 5)], 4, deep=1)
    slab(p, [(113, -6), (123, -6), (123, 2), (113, 2)], 3, deep=1)
    slab(p, [(130, 9), (135, 9), (135, 14), (130, 14)], 4, deep=1)
    for a in (104, 132):
        p.score(a, -18, a, 18)
    tank = p.moved(0, 18)
    drum(tank, 178, 214, 6, (3, 3, 2, 1, 0), MYLAR, cut=2)
    for a in (188, 204):
        tank.score(a, -6, a, 6)
    for a in (182, 208):
        p.box(4, a, a + 2, 9, 14)
    return p.ramp, p.tone


def hull():
    """A hull that was never plated past the bow: keel, ribs, the stringer along each side, the engine block at the stern; the right side has gone short."""
    p = Plate(117, 273, (88, 8), **UPRIGHT)
    wide = lambda a: float(np.interp(a, (0, 46, 92, 200, 244), (0, 17, 26, 26, 19)))
    for a, reach in ((58, 1), (76, .9), (94, 1), (112, .62), (130, .7), (148, 1), (166, .5), (184, .82), (202, 1)):
        for sign, far in ((-1, 1), (1, reach)):
            rib = p.box(3, a, a + 2.6, 0, sign * wide(a) * far)
            p.box(2, a, a + 2.6, sign * wide(a) * .7, sign * wide(a) * far, on=rib)
            p.line(4, a, 0, a, sign * wide(a) * far * .7)
    steps = list(range(46, 245, 6))
    slab(p, [(a, -wide(a)) for a in steps] + [(a, -wide(a) + 2.6) for a in steps[::-1]], 4, deep=1)
    for a0, a1 in ((46, 100), (112, 124), (148, 160), (184, 244)):
        part = [a for a in steps if a0 <= a <= a1]
        slab(p, [(a, wide(a) - 2.6) for a in part] + [(a, wide(a)) for a in part[::-1]], 3, deep=1)
    for a0, a1, inner in ((94, 112, 9), (112, 130, 14), (184, 202, 8)):
        skin = slab(p, [(a0 + 2.6, -wide(a0)), (a1, -wide(a1)), (a1, -inner), (a0 + 2.6, -inner - 3)], 3, deep=1)
        p.score((a0 + a1) / 2 + 1, -wide(a0), (a0 + a1) / 2 + 1, -inner)
    slab(p, [(0, -1.6), (246, -1.6), (246, 1.6), (0, 1.6)], 3, deep=1)
    bow = slab(p, [(0, 0), (20, -8), (46, -17), (52, -12), (48, -6), (54, 0), (48, 5), (52, 11), (46, 17), (20, 8)], 3, deep=2)
    p.fill(4, [(0, 0), (20, -8), (46, -17), (52, -12), (48, -6), (54, 0)], on=bow & (p.tone == 3))
    for a in (16, 32):
        p.score(a, -wide(a), a, wide(a))
    p.line(5, 2, 0, 50, 0, on=bow)
    stern = slab(p, [(214, -13), (218, -15), (244, -15), (248, -11), (248, 11), (244, 15), (218, 15), (214, 13)], 3, deep=3)
    p.box(4, 214, 248, -15, -5, on=stern & (p.tone == 3))
    p.score(231, -15, 231, 15)
    slab(p, [(220, 2), (228, 2), (228, 10), (220, 10)], 4, deep=1)
    strap = p.box(2, 236, 240, -15, 15, MYLAR, stern)
    p.box(3, 236, 240, -15, -5, MYLAR, strap)
    for b in (-8, 0, 8):
        drum(p.moved(0, b), 248, 256, 3.4, (4, 3, 2, 1, 1), cut=0)
    return p.ramp, p.tone


def turned(size, k):
    """A sheet for something that turns: frame k of sixteen, each a slant whose edges run in even stairs."""
    x, y = np.array(TURNS[k % 16]) / np.hypot(*TURNS[k % 16])
    return Plate(size, size, (size / 2, size / 2), (x, y), (y, -x))


def satellite(k):
    """A dead satellite, one of sixteen turns: a foil body, a dish, a whole wing and a torn one that narrow as it rolls."""
    p = turned(67, k)
    roll = (1, .8, .5, .8)[k % 4]
    p.line(4, 0, -26, 0, 20)
    whole = pane(p, -5 * roll, 5 * roll, -27, -8, 6, 3 if roll == 1 else 2)
    short = pane(p, -5 * roll, 5 * roll, 8, 20, 6, 3 if roll == 1 else 2)
    gone = p.area([(-6, 17), (-2, 15), (0, 18), (3, 14), (6, 17), (6, 22), (-6, 22)]) & (short | (p.tone >= 0))
    p.tone[gone] = -1
    for a in (-5 * roll, 5 * roll):
        p.line(3, a, 14, a, 23)
    p.tone[whole & p.area([(-6, -27), (6, -27), (6, -24), (-6, -24)]) & (p.ramp == GLASS)] = 1
    slab(p, [(-6, -5), (6, -5), (6, 5), (-6, 5)], 2, MYLAR, 2, 3, 1, 0)
    p.score(-1, -5, -1, 5)
    slab(p, [(8, -2), (10, -4), (13, -4), (15, -2), (15, 2), (13, 4), (10, 4), (8, 2)], 4, deep=1)
    p.box(3, 10.6, 12.6, -1, 1)
    p.line(4, -6, 0, -13, 0)
    p.line(5, -13, 0, -14, 0)
    return p.ramp, p.tone


def scrap(kind, size, k):
    """A piece of wreckage turning over: a pane of a solar wing, a tank, or a length of truss."""
    p = turned(size, k)
    u, roll = size / 41, (1, .82, .55, .82)[k % 4]
    if kind == "wing":
        glass = pane(p, -9 * u * roll, 9 * u * roll, -16 * u, 14 * u, max(3, 7 * u), 3 if roll == 1 else 2)
        gone = p.area([(-10 * u, 8 * u), (-3 * u, 10 * u), (0, 6 * u), (4 * u, 11 * u), (10 * u, 9 * u), (10 * u, 16 * u), (-10 * u, 16 * u)])
        p.tone[gone] = -1
        if size > 20:
            for a in (-9 * u * roll, 9 * u * roll):
                p.line(3, a, 8 * u, a, 15 * u)
    elif kind == "tank":
        r = 6.5 * u * (.8 + .2 * roll)
        drum(p, -15 * u, 15 * u, r, cut=min(2, r / 2))
        band = p.box(2, -3 * u, 3 * u, -r, r, MYLAR, p.tone >= 0)
        p.box(3, -3 * u, 3 * u, p.side * -r, p.side * -r * .2, MYLAR, band)
        if size > 20:
            collar(p, -11 * u, r)
    else:
        w = 6 * u * roll
        for a in np.arange(-15 * u, 13 * u, max(4, 9 * u)):
            p.line(3, a, -w, a, w)
        p.line(2, -15 * u, -w, -6 * u, w)
        p.line(4, -17 * u, -w, 17 * u, -w)
        p.line(3, -17 * u, w, 11 * u, w)
        if size > 20:
            p.line(4, -17 * u, -w + 1, 17 * u, -w + 1)
    return p.ramp, p.tone
