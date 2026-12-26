"""The dead station seen from straight above, drawn plane by plane with the light from the upper left: its hub with torn solar wings, and the two halves of its broken ring."""
import sys
from pathlib import Path

import numpy as np

sys.path.append(str(Path(__file__).resolve().parent / "ui"))
from draw import inside  # noqa: E402

ALLOY, MYLAR, GLASS = 0, 1, 2
RAMPS = ("alloy", "mylar", "vapour")


class Plate:
    """Tones on a slanted grid: a step along the spine is one pixel left and two down, a step across it two right and one down, so every edge runs in even stairs."""

    def __init__(self, w, h, origin):
        self.ramp, self.tone, self.origin = np.zeros((h, w), int), np.full((h, w), -1), origin

    def at(self, a, b):
        return self.origin[0] - a + 2 * b, self.origin[1] + 2 * a + b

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
    for tone, b0, b1 in ((tones[1], -r, -r * .35), (tones[3], r * .3, r), (tones[4], r * .78, r)):
        p.box(tone, a0, a1, b0, b1, ramp, whole)
    p.line(tones[0], a0 + cut, -r + .6, a1 - cut, -r + .6, ramp, whole)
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
