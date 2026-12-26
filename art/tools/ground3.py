"""Sector 3's rock and roofs, drawn by hand. Every plane, bed, crack and slate below stands where it was put: nothing here is
scattered or grown. A piece is drawn on its own sheet and laid over its place in the sector, inside the outline the ground already has."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

import aseio
import palette

ART = Path(__file__).resolve().parent.parent
COLOURS = [(f"{r} {i}", c) for r in ("crag", "kelp", "hewn", "forged", "iron", "scorch") for i, c in enumerate(palette.SECTOR3[r])]


LIGHT = (-.74, -.67)


def scatter(a, b=0):
    """0..1 from whole numbers, the same every time."""
    v = np.sin(np.asarray(a, float) * 127.1 + np.asarray(b, float) * 311.7) * 43758.5453
    return v - np.floor(v)


def broken(points, salt, deep=1.2, run=5.0, closed=False):
    """An edge as rock has it: straight runs of uneven length, each end knocked out of the line, and the runs broken once more by less."""
    p = [np.asarray(q, float) for q in points]
    if closed:
        p.append(p[0])
    for turn, (deep, run) in enumerate(((deep, run * 1.6), (deep * .6, run * .6))):
        out = []
        for k, (a, b) in enumerate(zip(p, p[1:])):
            far = b - a
            long = np.hypot(*far)
            out.append(a)
            at, n = 0.0, 0
            while long > 0:
                at += run * (.55 + scatter(k * 31 + n, salt + turn * 3) * .9)
                if at > long - run * .5:
                    break
                off = (scatter(k * 17 + n, salt + 7 + turn * 3) - .5) * 2 * deep
                out.append(a + far * at / long + np.array([-far[1], far[0]]) / long * off)
                n += 1
        out.append(p[-1])
        p = out
    return [tuple(q) for q in (p[:-1] if closed else p)]


class Sheet:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.image = np.zeros((h, w, 4), np.uint8)
        self.glow = np.zeros((h, w, 4), np.uint8)
        self.shade = np.zeros((h, w), bool)
        self.only = None

    def ink(self, ink):
        return (*palette.rgb(*ink), 255)

    @property
    def on(self):
        return self.image[..., 3] > 0

    def keep(self, mask=None):
        """From here on, paint only where something is painted already (or inside the mask)."""
        self.only = self.on if mask is None else mask

    def free(self):
        self.only = None

    def area(self, points):
        mask = Image.new("1", (self.w, self.h))
        ImageDraw.Draw(mask).polygon([(float(x), float(y)) for x, y in points], fill=1, outline=1)
        return np.asarray(mask)

    def put(self, mask, ink):
        if self.only is not None:
            mask = mask & self.only
        self.image[mask] = self.ink(ink)
        return mask

    def plane(self, points, ink, salt=None, deep=1.2, run=5.0):
        return self.put(self.area(broken(points, salt, deep, run, True) if salt is not None else points), ink)

    def line(self, points, ink, skip=(), gaps=()):
        """A one-pixel line through the points; skip lists the steps along it left unpainted, gaps the stretches (from, to) as shares of its length."""
        cells = []
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            steps = int(max(abs(x1 - x0), abs(y1 - y0)))
            for k in range(steps + (points[-1] == (x1, y1))):
                cells.append((round(x0 + (x1 - x0) * k / max(steps, 1)), round(y0 + (y1 - y0) * k / max(steps, 1))))
        for n, (x, y) in enumerate(cells):
            if n in skip or any(a <= n / max(len(cells) - 1, 1) <= b for a, b in gaps):
                continue
            if 0 <= x < self.w and 0 <= y < self.h and (self.only is None or self.only[y, x]):
                self.image[y, x] = self.ink(ink)

    def dots(self, ink, *points):
        for x, y in points:
            if 0 <= x < self.w and 0 <= y < self.h and (self.only is None or self.only[y, x]):
                self.image[y, x] = self.ink(ink)

    def rows(self, x, y, ink, *runs):
        """Runs of pixels one under the other: (shift, length) for each row from y down."""
        for k, (shift, long) in enumerate(runs):
            mask = np.zeros((self.h, self.w), bool)
            mask[y + k, max(0, x + shift):max(0, x + shift + long)] = True
            self.put(mask, ink)

    def slab(self, points, ink, salt, lip=None, drop=None, deep=1.0, whole=.72):
        """A slab standing a step above what is round it: its edges toward the moon take the light, with gaps, and the
        ground under its far edges lies in its shade."""
        m = self.area(broken(points, salt, deep, 5.0, True))
        if self.only is not None:
            m = m & self.only
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        if drop is not None:
            cast = np.zeros_like(m)
            cast[1:, 1:] = m[:-1, :-1]
            cast[1:, :] |= m[:-1, :]
            under = cast & ~m & self.on
            self.image[under] = self.ink(drop)
        self.image[m] = self.ink(ink)
        if lip is not None:
            out = np.ones_like(m)
            out[1:, :] &= m[:-1, :]
            edge = m & ~out
            left = np.ones_like(m)
            left[:, 1:] = m[:, :-1]
            edge |= m & ~left
            edge &= scatter((xx + 2 * yy) // 4, salt) < whole
            self.image[edge] = self.ink(lip)
        return m

    def ledge(self, points, ink, shade, skip=(), bare=(), gaps=(), hollow=()):
        """A bed's edge: the tread that takes the light and the hollow under it; bare and hollow say where nothing overhangs."""
        self.line(points, ink, skip, gaps)
        self.line([(x, y + 1) for x, y in points], shade, tuple(skip) + tuple(bare), tuple(gaps) + tuple(hollow))

    def cliff(self, rim, foot, cut, jog=(), turn=0, beds=(), wet=0, dull=(), ramp="crag"):
        """A face from its rim down to its foot, standing in upright bosses. cut: their widths from the west end. jog: how far
        each one's head stands below the rim line (or above it, if negative); one that stands four or more below is a column
        broken short, with its own lit top and the wall behind it in its shade. turn: 0 a face looking south, 1 one turned to
        the moon. beds: (depth under the head, bosses that lack it) for every joint that crosses. wet: how many rows above
        the foot the sea keeps dark. dull: bosses whose head takes no light."""
        rx, ry = zip(*rim)
        fx, fy = zip(*foot)
        base, x0 = 1 + turn, int(rx[0])
        ink = lambda step: (ramp, max(0, min(6, step)))
        for i, w in enumerate(cut):
            a, b = x0, x0 + w
            x0 = b
            shift = jog[i] if i < len(jog) else 0
            short = shift >= 4
            for x in range(a, min(b, self.w)):
                edge, low = int(round(np.interp(x, rx, ry))), int(round(np.interp(x, fx, fy)))
                head = edge + shift
                first, last = x == a, x == b - 1
                for y in range(max(0, min(head, edge)), min(self.h, low + 1)):
                    if self.only is not None and not self.only[y, x]:
                        continue
                    if y < head:
                        step = base + 2 + turn if y == edge and i not in dull else base - 1
                    elif short and y < head + 2:
                        step = base + 2 + turn - (y - head) - (1 if last else 0)
                    else:
                        step = base + (1 if first and y < head + (low - head) * .7 else 0) - (1 if last and y > head + 1 else 0)
                        if y == head:
                            step = base + 1 if i in dull else base + 2 + turn + (1 if first else 0)
                        for depth, lacking in beds:
                            at = head + depth + (x - int(rx[0])) // 9 + (i * 5) % 7 - 3
                            if i not in lacking and not last and at > head + 2:
                                step = base + 1 + (1 if first else 0) if y == at else base - 1 if y == at + 1 and not first else step
                    if y > low - wet + (i % 3 == 1) - (shift > 0) and y >= head:
                        step = 1 if first and y < low - 1 else 0
                    if y == low:
                        step = 0
                    self.image[y, x] = self.ink(ink(step))

    def face(self, rim, foot, ink):
        """The face between a rim and its foot, both drawn west to east."""
        return self.put(self.area(list(rim) + list(foot)[::-1]), ink)

    def rib(self, x, y, long, wide, lit, dark, salt=0, lean=0.0):
        """A rib of rock running down a face: its flank toward the moon, the flank away from it, both thinning to nothing."""
        cx = float(x)
        for k in range(long):
            if k and k % 4 == 0:
                cx += np.round(scatter(k // 4, salt) * 2.4 - 1.2) * .5 + lean * 4
            w = wide * (1 - k / long) ** .55
            a, b = max(1, int(round(w))), max(1, int(round(w * .8)))
            row = y + k
            if 0 <= row < self.h:
                m = np.zeros((self.h, self.w), bool)
                m[row, max(0, int(round(cx))):max(0, int(round(cx)) + a)] = True
                self.put(m, lit)
                m = np.zeros((self.h, self.w), bool)
                m[row, max(0, int(round(cx)) + a):max(0, int(round(cx)) + a + b)] = True
                self.put(m, dark)

    def riser(self, points, ink, lip=None, tall=1, gaps=(), dark=()):
        """A low step across a top, seen from its low side: the lit lip of the upper slab and the face under it."""
        for k in range(tall):
            self.line([(x, y + k) for x, y in points], ink, gaps=dark)
        if lip:
            self.line([(x, y - 1) for x, y in points], lip, gaps=gaps)

    def tuft(self, x, y, w, ramp="kelp"):
        """Turf or weed: a low clump, lighter where it stands up."""
        self.rows(x, y, (ramp, 1), (1, w - 2), (0, w))
        self.dots((ramp, 2), (x + 1, y), (x + w - 2, y))
        self.dots((ramp, 0), (x + w // 2, y + 1))

    def stone(self, x, y, w, top, side=("crag", 0), tall=1):
        """A fallen stone: its top, and the side of it we see."""
        self.rows(x, y, top, *[(0 if k else 1, w - (0 if k else 1)) for k in range(max(1, w // 3))])
        self.rows(x, y + max(1, w // 3), side, *[(0, w)] * tall)

    def block(self, x, y, w, d, tall, top, face, lip=None):
        """A block standing clear: top d deep, face tall high."""
        self.put(self.area([(x + 1, y), (x + w - 2, y), (x + w - 1, y + d - 1), (x, y + d - 1)]), top)
        self.put(self.area([(x, y + d), (x + w - 1, y + d), (x + w - 1, y + d + tall - 1), (x, y + d + tall - 1)]), face)
        if lip:
            self.line([(x + 1, y), (x + w - 3, y)], lip)
            self.dots(lip, (x, y + 1))


C = lambda step: ("crag", step)
K = lambda step: ("kelp", step)


def headland():
    """The crag on the east shore at the sector's start. One fault runs through it from the summit to the sea, the east side
    thrown down: west of it the summit stands a step higher and takes the moon, east of it the rock lies in the scarp's shade,
    and the terrace under the summit's cliff steps down eastward across the same line. The sea cliff turns one face west;
    the sea has cut a slot where the fault meets it. A stack stands off the west side, joined to the terrace by an arch;
    birds keep the stack white. A boulder and two blocks lie off the foot."""
    s = Sheet(90, 274)
    rim = [(37, 103), (42, 101), (46, 99), (52, 101), (57, 98), (61, 97), (66, 94), (72, 90), (80, 90), (89, 85)]
    foot = [(37, 108), (44, 115), (50, 120), (58, 123), (66, 126), (76, 125), (89, 127)]
    fault = [(71, 20), (70, 30), (68, 36), (69, 44), (67, 52), (66, 62), (64, 68), (65, 76), (63, 84), (62, 90), (61, 96)]
    slip = [(57, 124), (56, 136), (54, 150), (53, 168)]
    brow = [(27, 159), (33, 161), (40, 164), (50, 167), (53, 168), (54, 170), (60, 169), (68, 172), (69, 175), (76, 174), (89, 177)]
    tide = [(26, 180), (28, 190), (31, 197), (38, 203), (46, 206), (52, 204), (58, 208), (66, 211), (73, 216), (80, 218), (89, 223)]
    body = s.plane([(89, 10), (84, 13), (80, 13), (77, 19), (72, 19), (70, 24), (65, 24), (63, 29), (64, 33), (59, 35), (57, 40), (58, 46), (54, 48), (55, 53), (50, 55), (47, 61), (50, 66), (48, 71),
                    (44, 73), (45, 79), (41, 82), (42, 90), (39, 93), (40, 98), (36, 101), (36, 108), (33, 112), (32, 120), (34, 124), (33, 130), (35, 138), (33, 146), (34, 152), (30, 160), (27, 170)]
                   + tide, C(1), salt=1, deep=1.0, run=4)
    s.keep(body)
    # the terrace: three slabs, each a step lower than the one west of it, the summit's shade lying across them
    s.plane([(33, 128), (32, 120), (33, 112), (36, 106), (38, 108)] + foot[1:4] + slip + [(50, 167), (40, 164), (33, 161), (27, 159), (33, 152), (34, 140)], C(3))
    s.plane(slip[::-1] + [(66, 127), (69, 128), (70, 140), (68, 156), (68, 172), (60, 169), (54, 170)], C(2))
    s.plane([(69, 129), (76, 126), (89, 128), (89, 177), (76, 174), (68, 175), (68, 156), (70, 140)], C(2))
    s.plane([(55, 132), (61, 139), (65, 147), (68, 151), (68, 172), (60, 169), (54, 170), (54, 150)], C(3), salt=3, deep=.9, run=4)
    s.plane([(69, 157), (74, 162), (79, 169), (84, 176), (76, 174), (68, 175)], C(3), salt=4, deep=.9, run=4)
    s.plane([(46, 117), (50, 121), (57, 124), (56, 130), (51, 127), (47, 122)], C(2), salt=5, deep=.8)
    s.line(slip, C(1), gaps=((.3, .36),))
    s.line([(x + 1, y) for x, y in slip], C(1), gaps=((0, .12), (.3, .4), (.7, .78)))
    s.line([(69, 129), (70, 140), (68, 156), (68, 174)], C(1), gaps=((.42, .5),))
    s.line([(70, 131), (71, 140), (69, 156)], C(1), gaps=((0, .2), (.5, .7)))
    s.plane([(35, 124), (37, 113), (39, 110), (41, 110), (45, 117), (50, 122), (52, 130), (47, 134), (45, 144), (39, 146), (36, 140), (35, 132)], C(4), salt=6, deep=.9, run=4)
    s.riser([(36, 147), (42, 149), (49, 147), (53, 150)], C(2), C(5), gaps=((.2, .32), (.7, .8)))
    s.line([(39, 118), (41, 130), (40, 140)], C(3), gaps=((.4, .55),))
    s.line([(45, 126), (47, 131)], C(3))
    s.line([(60, 152), (62, 160), (61, 166)], C(2), gaps=((.4, .55),))
    s.line([(82, 136), (84, 146), (83, 156)], C(1), gaps=((.4, .6),))
    s.line([(74, 132), (75, 142)], C(1), gaps=((.4, .6),))
    s.line([(40, 153), (44, 157), (43, 162)], C(2), gaps=((.5, .6),))
    # the summit
    s.plane([(0, 0), (89, 0)] + rim[::-1] + [(0, 103)], C(3))
    s.plane([(x + 1, y) for x, y in fault] + [(65, 95), (66, 88), (68, 78), (68, 68), (70, 60), (71, 50), (72, 42), (72, 34), (73, 26)], C(2))
    s.riser([(73, 58), (79, 60), (85, 58), (89, 60)], C(2), C(4), gaps=((.3, .45),), dark=((.9, 1),))
    s.riser([(70, 78), (76, 80), (83, 79), (89, 76)], C(2), C(4), gaps=((0, .1), (.5, .62)))
    s.plane([(0, 0), (72, 0)] + fault + rim[4::-1] + [(0, 103)], C(4))
    s.line([(x + 1, y) for x, y in fault], C(1), gaps=((.52, .56),))
    s.plane([(40, 86), (48, 84), (56, 87), (61, 90), (61, 96), (57, 98), (52, 101), (46, 99), (42, 101), (37, 103), (38, 96)], C(3))
    s.riser([(40, 86), (48, 84), (56, 87), (61, 90)], C(1), C(5), gaps=((.1, .2), (.44, .62), (.9, 1)), dark=((.44, .5),))
    s.riser([(50, 60), (56, 62), (61, 60), (66, 62)], C(3), C(5), gaps=((0, .15), (.55, .7)))
    s.line([(55, 53), (60, 54), (67, 53)], C(3), skip=(5, 6))
    s.line([(46, 75), (52, 77), (58, 76), (64, 77)], C(3), skip=(9, 10, 11))
    s.line([(66, 26), (63, 28), (61, 34), (57, 38), (56, 44)], C(5), skip=(5, 6))
    s.line([(54, 51), (50, 54), (49, 60)], C(5), skip=(4,))
    s.line([(48, 70), (45, 75), (43, 80), (43, 87)], C(5), skip=(5, 12))
    s.line([(84, 14), (80, 14), (77, 20), (71, 22)], C(4), skip=(6, 7))
    s.line([(78, 22), (77, 30), (79, 35)], C(2), skip=(6, 7))
    s.line([(53, 79), (52, 84)], C(3))
    s.line([(61, 38), (62, 47)], C(3), skip=(4,))
    s.line([(58, 64), (57, 70)], C(3))
    s.line([(82, 40), (83, 50)], C(2), skip=(4, 5))
    for x, y, w, ink in ((66, 79, 3, 4), (64, 85, 4, 3), (67, 89, 3, 3), (63, 91, 3, 4), (68, 71, 2, 3), (70, 61, 2, 3), (69, 83, 2, 4)):    # rubble under the scarp
        s.stone(x, y, w, C(ink), C(1))
    s.plane([(43, 89), (49, 88), (53, 91), (51, 95), (45, 95), (42, 93)], K(1), salt=21, deep=.8, run=3)    # lichen on the low step
    s.rows(45, 90, K(2), (0, 3), (1, 4))
    s.dots(K(0), (48, 94), (44, 93), (51, 93))
    s.rows(55, 92, K(1), (0, 4), (1, 2))
    s.plane([(50, 62), (54, 63), (55, 67), (51, 68)], K(1), salt=22, deep=.6, run=3)
    s.dots(K(2), (51, 63), (52, 65))
    s.dots(C(6), (62, 34), (60, 37), (58, 41), (51, 55), (46, 74))
    s.dots(C(5), (59, 39), (63, 31), (50, 58), (52, 54), (44, 78))
    # the summit's cliff; the corner by its west end has come away and lies on the terrace
    s.plane(rim + foot[::-1], C(1))
    s.plane([(37, 103), (42, 101), (46, 99), (52, 101), (53, 121), (50, 120), (44, 115), (37, 108)], C(2))
    s.plane([(37, 103), (42, 101), (46, 99), (52, 101), (53, 106), (47, 105), (40, 107)], C(3), salt=31, deep=.7, run=3)
    for x, y, long, wide in ((39, 104, 5, 2), (44, 101, 13, 3), (49, 101, 18, 3)):
        s.rib(x, y, long, wide, C(4), C(1), x)
    for x, y, long, wide in ((55, 100, 21, 3), (61, 98, 11, 2), (65, 96, 28, 4), (72, 91, 17, 3), (77, 91, 33, 4), (84, 89, 20, 3)):
        s.rib(x, y, long, wide, C(2), C(0), x)
    s.ledge([(57, 110), (62, 111)], C(2), C(0))
    s.ledge([(68, 112), (75, 113)], C(3), C(0), bare=(0, 1))
    s.ledge([(80, 108), (87, 109)], C(2), C(0), skip=(3,))
    s.ledge([(82, 119), (89, 119)], C(2), C(0))
    s.ledge([(60, 118), (66, 119)], C(2), C(0), bare=(0,))
    s.line(rim[2:6], C(5), skip=(3, 4, 12))
    s.line(rim[5:], C(4), gaps=((.3, .4), (.72, .8)))
    s.line([(59, 99), (58, 110), (57, 122)], C(0))
    s.line(foot[2:], C(0), gaps=((.2, .3), (.6, .72)))
    s.plane([(37, 97), (41, 96), (44, 99), (44, 104), (38, 106), (36, 103)], C(2), salt=11, deep=.8)
    s.line([(37, 97), (41, 96), (44, 99)], C(4))
    s.block(33, 109, 6, 3, 2, C(4), C(1), C(5))
    for x, y, w, ink in ((61, 127, 4, 3), (67, 129, 3, 3), (73, 127, 5, 3), (52, 123, 3, 5), (79, 130, 2, 3), (40, 113, 2, 5), (58, 128, 2, 3), (56, 141, 3, 3), (55, 147, 2, 4)):
        s.stone(x, y, w, C(ink), C(0))
    s.tuft(46, 119, 5)
    s.tuft(42, 116, 3)
    # the sea cliff
    s.plane(brow + tide[::-1] + [(27, 170)], C(1))
    s.plane([(27, 159), (33, 161), (40, 164), (41, 176), (40, 188), (41, 204), (31, 197), (28, 190), (26, 180), (27, 170)], C(2))
    s.plane([(27, 159), (33, 161), (40, 164), (41, 169), (33, 167), (27, 167)], C(3), salt=32, deep=.7, run=3)
    for x, y, long, wide in ((28, 161, 15, 2), (32, 162, 25, 3), (37, 164, 31, 3)):
        s.rib(x, y, long, wide, C(4), C(1), x)
    for x, y, long, wide in ((43, 166, 28, 3), (48, 167, 19, 3), (57, 171, 30, 4), (62, 171, 16, 2), (66, 173, 33, 4), (72, 176, 21, 3), (77, 175, 36, 4), (83, 177, 23, 3), (87, 178, 30, 3)):
        s.rib(x, y, long, wide, C(2), C(0), x)
    s.ledge([(42, 180), (47, 181)], C(2), C(0))
    s.ledge([(58, 186), (64, 187)], C(3), C(0), bare=(0,))
    s.ledge([(70, 190), (76, 191)], C(2), C(0))
    s.ledge([(80, 196), (87, 197)], C(2), C(0), skip=(3,))
    s.ledge([(44, 193), (50, 194)], C(2), C(0), bare=(0, 1))
    s.ledge([(29, 180), (34, 181)], C(4), C(1))
    s.line(brow[:5], C(5), skip=(5, 6, 7, 17, 18))
    s.line(brow[5:8], C(4), skip=(8, 9))
    s.line(brow[8:], C(4), gaps=((.2, .3), (.6, 1)))
    s.plane([(26, 175), (27, 182), (29, 190), (32, 195), (37, 199), (44, 203), (50, 200), (57, 203), (62, 207), (66, 206), (73, 211), (78, 215), (83, 215), (89, 219), (89, 230), (20, 230)], C(0), salt=33, deep=1.2, run=3)
    s.plane([(52, 171), (54, 170), (55, 190), (57, 207), (50, 206), (51, 190)], C(0))
    s.line([(36, 181), (36, 189), (35, 196)], C(1), skip=(5,))    # a seep down the west face
    s.dots(C(4), (36, 184), (35, 193))
    for x, y, w in ((35, 201, 4), (44, 204, 3), (63, 208, 5), (77, 215, 4), (86, 220, 3), (52, 199, 3), (53, 203, 2)):
        s.stone(x, y, w, C(2), C(1))
    s.free()
    # the stack, and the arch that still joins it to the terrace
    stack = s.plane([(2, 130), (6, 123), (11, 119), (16, 120), (19, 125), (20, 132), (20, 152), (17, 158), (12, 161), (6, 158), (2, 150), (1, 140)], C(1), salt=13, deep=.8, run=4)
    s.keep(stack)
    s.plane([(2, 130), (6, 123), (11, 119), (16, 120), (19, 125), (20, 132), (15, 137), (8, 139), (2, 135)], C(4))
    s.plane([(11, 129), (17, 126), (20, 132), (15, 137), (10, 136)], C(3), salt=14, deep=.6)
    s.plane([(1, 135), (8, 139), (9, 159), (5, 156), (1, 147)], C(2))
    s.rib(2, 136, 12, 2, C(4), C(1), 2)
    s.rib(6, 139, 15, 2, C(3), C(1), 6)
    s.rib(11, 139, 16, 3, C(2), C(0), 11)
    s.rib(16, 137, 12, 2, C(2), C(0), 16)
    s.ledge([(10, 148), (15, 148)], C(2), C(0))
    s.plane([(0, 151), (6, 155), (12, 158), (20, 152), (20, 165), (0, 165)], C(0), salt=34, deep=.8, run=3)
    s.line([(2, 130), (6, 123), (11, 119), (15, 120)], C(5), skip=(6,))
    s.rows(5, 125, C(6), (1, 3), (0, 3), (0, 2))
    s.rows(9, 121, C(6), (0, 3), (1, 3))
    s.dots(C(5), (8, 126), (12, 122), (7, 128), (4, 130))
    s.line([(3, 137), (3, 146)], C(6), skip=(3, 7))
    s.line([(4, 138), (4, 142)], C(5))
    s.line([(6, 140), (6, 148)], C(5), skip=(2, 3, 6))
    s.free()
    span = s.plane([(18, 124), (24, 121), (32, 119), (34, 127), (33, 137), (31, 134), (28, 132), (24, 132), (21, 134), (20, 139), (19, 131)], C(1))
    s.keep(span | body | stack)
    s.plane([(18, 124), (24, 121), (32, 119), (34, 122), (33, 127), (26, 129), (19, 130)], C(4))
    s.line([(18, 124), (24, 121), (32, 119)], C(5), skip=(4, 5, 10))
    s.line([(20, 131), (26, 130), (33, 128)], C(2), skip=(6,))
    s.line([(20, 138), (21, 135), (24, 133), (28, 133), (31, 135), (33, 138)], C(0))
    s.free()
    # off the foot: a boulder on the shelf the sea washes over, two blocks that came down with it
    s.plane([(33, 227), (40, 225), (56, 226), (68, 226), (66, 231), (58, 233), (50, 236), (39, 235), (35, 231)], C(1), salt=15, deep=.8)
    s.plane([(35, 227), (40, 226), (56, 227), (66, 227), (63, 230), (50, 232), (40, 231)], C(2))
    s.plane([(38, 220), (44, 226), (57, 225), (60, 219), (60, 222), (57, 228), (44, 229), (38, 224)], C(1))
    s.plane([(38, 220), (44, 226), (44, 229), (38, 224)], C(2))
    s.plane([(41, 213), (55, 213), (60, 219), (57, 225), (44, 226), (38, 220)], C(3), salt=16, deep=.6)
    s.plane([(41, 213), (51, 213), (49, 220), (41, 222), (38, 220)], C(4))
    s.line([(41, 213), (49, 213)], C(5))
    s.line([(38, 220), (41, 222)], C(5), skip=(1,))
    s.line([(35, 231), (39, 235), (50, 236), (58, 233), (66, 231)], C(0))
    s.block(17, 197, 8, 4, 4, C(3), C(1), C(5))
    s.rows(16, 205, C(0), (0, 10))
    s.block(70, 226, 6, 3, 3, C(3), C(1), C(4))
    s.rows(69, 232, C(0), (0, 8))
    for x, y, w in ((26, 186, 4), (32, 203, 6), (45, 208, 7), (59, 212, 6), (74, 219, 7), (84, 224, 5), (3, 159, 6), (12, 162, 6), (38, 236, 6), (53, 235, 8), (17, 206, 5), (70, 233, 5)):
        s.tuft(x, y, w)
    # the shade it throws on the water
    s.shade |= s.area([(44, 208), (58, 211), (89, 226), (89, 256), (72, 240), (54, 224)]) | s.area([(20, 150), (24, 158), (30, 174), (23, 168), (16, 162)]) | s.area([(21, 134), (33, 137), (36, 150), (26, 146)])
    return s


def down(line, by):
    return [(x, y + by) for x, y in line]


def bluff():
    """The west shore at the sector's start: a bluff that climbs to the north-west in three steps, each with its cliff
    looking south-east and so in the dark, its shade lying on the step below. The Tooth stands off its corner with a lesser
    one at its side, and a reef the sea washes over lies to the south."""
    s = Sheet(110, 225)
    high = [(0, 70), (5, 70), (9, 64), (14, 65), (17, 57), (23, 55), (25, 46), (29, 44), (30, 34), (34, 30), (33, 20), (37, 14), (36, 9)]
    mid = [(0, 128), (6, 127), (10, 120), (17, 119), (21, 110), (28, 108), (31, 98), (37, 95), (40, 84), (45, 80), (46, 68), (50, 62), (49, 50), (53, 44), (52, 34), (50, 24)]
    low = [(0, 172), (8, 171), (12, 165), (20, 164), (26, 158), (33, 156), (38, 148), (44, 144), (48, 134), (54, 130), (56, 118), (60, 112), (61, 102), (64, 94), (62, 84), (63, 72), (58, 60)]
    body = s.plane([(0, 6), (20, 4), (30, 6), (36, 8), (40, 14), (46, 13), (48, 20), (50, 24), (56, 30), (54, 38), (59, 46), (58, 60)] + down(low, 18)[::-1], C(1), salt=41, deep=1.3, run=4)
    s.keep(body)
    s.plane([(0, 0), (60, 0), (64, 60)] + low[::-1], C(3))
    s.plane([(0, 0), (56, 0)] + mid[::-1], C(4))
    # shade under the two upper cliffs, then the cliffs
    s.plane(down(mid, 20) + down(mid, 27)[::-1], C(2), salt=42, deep=1.2, run=4)
    s.plane(down(high, 18) + down(high, 24)[::-1], C(3), salt=43, deep=1.2, run=4)
    for rim, tall, ribs in ((high, 18, ((2, 14, 3), (7, 9, 2), (12, 16, 3), (18, 11, 2), (22, 17, 3), (27, 12, 2), (31, 15, 3))),
                            (mid, 20, ((3, 15, 3), (8, 10, 2), (13, 18, 3), (19, 12, 2), (25, 19, 4), (30, 11, 2), (35, 17, 3), (41, 13, 3), (45, 18, 3), (49, 10, 2))),
                            (low, 18, ((2, 12, 3), (7, 16, 3), (14, 9, 2), (19, 15, 3), (24, 11, 2), (29, 16, 3), (35, 12, 3), (41, 15, 3), (46, 10, 2), (51, 14, 3), (56, 11, 2), (60, 13, 2)))):
        s.face(rim, down(rim, tall), C(1))
        rx, ry = zip(*rim)
        for x, long, wide in ribs:
            s.rib(x, int(np.interp(x, rx, ry)) + 1, long, wide, C(2), C(0), x)
        s.line(rim, C(5), gaps=((.08, .16), (.3, .34), (.44, .53), (.7, .78), (.93, 1)))
        s.line(down(rim, tall), C(0), gaps=((.2, .3), (.55, .65)))
    # the steps: low risers, joints, what has fallen from the cliffs, what grows where the moon reaches
    s.riser([(0, 38), (7, 40), (12, 34), (20, 36), (24, 28)], C(3), C(5), gaps=((.2, .3), (.6, .72)))
    s.riser([(0, 104), (9, 106), (14, 98), (22, 99), (26, 90)], C(3), C(5), gaps=((.1, .2), (.55, .68)))
    s.riser([(34, 78), (40, 72), (39, 62), (44, 56)], C(3), C(5), gaps=((.3, .45),))
    s.riser([(8, 158), (18, 156), (24, 148), (32, 147)], C(2), C(4), gaps=((.15, .28), (.7, .8)))
    s.riser([(46, 124), (50, 114), (56, 108), (57, 98)], C(2), C(4), gaps=((.4, .55),))
    for line in ([(6, 20), (9, 30), (8, 36)], [(14, 10), (16, 22)], [(8, 96), (12, 104), (11, 112)], [(26, 70), (30, 82)], [(44, 40), (46, 50)], [(20, 142), (24, 150)], [(40, 112), (44, 122)], [(56, 76), (57, 90)]):
        s.line(line, C(3), skip=(4, 5))
    for x, y, w, ink in ((4, 92, 3, 4), (10, 88, 2, 3), (15, 82, 4, 4), (21, 74, 2, 3), (27, 62, 3, 4), (31, 52, 2, 3), (6, 150, 3, 3), (14, 146, 2, 4), (24, 136, 4, 3), (33, 126, 2, 3), (41, 112, 3, 4),
                         (47, 96, 2, 3), (51, 80, 3, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.block(17, 138, 6, 3, 2, C(4), C(1), C(5))
    s.plane([(2, 48), (9, 46), (12, 52), (6, 56), (1, 54)], K(1), salt=48, deep=.7, run=3)
    s.rows(3, 49, K(2), (0, 4), (1, 4))
    s.plane([(34, 66), (39, 62), (42, 68), (38, 73)], K(1), salt=49, deep=.7, run=3)
    s.dots(K(2), (36, 66), (38, 68))
    s.rows(28, 14, K(1), (0, 4), (1, 3))
    s.rows(34, 10, C(6), (0, 2), (0, 3), (1, 2))
    s.dots(C(6), (30, 36), (24, 48), (50, 52))
    s.dots(C(5), (32, 14), (36, 13), (46, 70))
    s.line([(23, 164), (23, 170), (22, 176)], C(0), skip=(4,))
    s.dots(C(4), (23, 166), (22, 173))
    s.plane(down(low, 13) + down(low, 22)[::-1], C(0), salt=50, deep=1.3, run=3)
    s.free()
    # the Tooth and its neighbour
    tooth = s.plane([(78, 58), (82, 52), (86, 54), (88, 60), (90, 72), (92, 90), (93, 108), (90, 118), (84, 123), (77, 120), (74, 110), (74, 92), (75, 74)], C(1), salt=51, deep=.9, run=4)
    s.keep(tooth)
    s.plane([(75, 74), (79, 66), (80, 90), (78, 112), (77, 122), (73, 112), (73, 92)], C(2))
    s.plane([(78, 58), (82, 52), (86, 54), (88, 60), (85, 66), (79, 66)], C(4))
    s.line([(78, 58), (82, 52), (85, 53)], C(5))
    s.rows(80, 54, C(6), (1, 3), (0, 3), (0, 2))
    s.line([(79, 60), (79, 70)], C(6), skip=(2, 3, 7))
    s.line([(77, 68), (76, 80)], C(5), skip=(3, 4, 8))
    s.rib(75, 76, 30, 2, C(4), C(1), 75)
    s.rib(81, 67, 40, 3, C(2), C(0), 81)
    s.rib(86, 66, 28, 2, C(2), C(0), 86)
    s.rib(89, 76, 34, 2, C(2), C(0), 89)
    s.ledge([(81, 92), (86, 93)], C(2), C(0))
    s.ledge([(84, 106), (90, 106)], C(2), C(0))
    s.plane([(72, 112), (78, 116), (84, 118), (94, 112), (94, 126), (72, 126)], C(0), salt=52, deep=.8, run=3)
    s.free()
    small = s.plane([(66, 101), (69, 96), (72, 99), (73, 106), (72, 115), (69, 118), (66, 114), (65, 106)], C(1))
    s.keep(small)
    s.plane([(66, 101), (69, 96), (72, 99), (71, 102), (67, 103)], C(4))
    s.dots(C(5), (67, 100), (69, 97))
    s.plane([(65, 104), (67, 103), (68, 116), (65, 112)], C(2))
    s.rib(69, 103, 11, 2, C(2), C(0), 69)
    s.plane([(64, 112), (69, 115), (74, 112), (74, 120), (64, 120)], C(0))
    s.free()
    # the reef
    s.plane([(52, 199), (58, 194), (66, 195), (71, 200), (69, 208), (60, 213), (53, 210)], C(0), salt=53, deep=1.0, run=3)
    s.plane([(53, 199), (58, 195), (66, 196), (70, 200), (67, 205), (59, 208), (54, 205)], C(2), salt=54, deep=.7, run=3)
    s.plane([(55, 198), (59, 196), (64, 197), (62, 201), (56, 202)], C(3), salt=55, deep=.5, run=3)
    s.line([(54, 199), (58, 195), (63, 196)], C(4), skip=(3,))
    s.line([(60, 203), (64, 201)], C(1))
    for x, y, w in ((2, 190, 5), (14, 186, 6), (27, 179, 5), (39, 168, 6), (49, 154, 5), (57, 137, 5), (62, 120, 4), (75, 124, 6), (86, 121, 5), (64, 118, 4), (51, 211, 5), (62, 212, 6), (69, 204, 3)):
        s.tuft(x, y, w)
    s.shade |= s.area([(40, 170), (58, 140), (64, 100), (74, 124), (72, 160), (56, 186)]) | s.area([(90, 118), (94, 108), (104, 126), (106, 150), (94, 136)]) | s.area([(73, 114), (78, 126), (72, 124)])
    return s


F = lambda step: ("forged", step)
H = lambda step: ("hewn", step)
M = lambda step: ("magma", step)
S = lambda step: ("scorch", step)


def dormer(s, x, y):
    """A dormer on a slope that faces south: its little ridge runs back into the roof, its window is lit from inside
    and the light lies on the lead below the sill."""
    s.plane([(x + 3, y), (x + 3, y + 7), (x - 1, y + 10)], F(3))
    s.plane([(x + 3, y), (x + 3, y + 7), (x + 7, y + 10)], F(1))
    s.line([(x + 3, y), (x + 3, y + 7)], F(4))
    s.plane([(x - 1, y + 10), (x + 3, y + 7), (x + 7, y + 10)], H(2))
    s.plane([(x, y + 10), (x + 6, y + 10), (x + 6, y + 16), (x, y + 16)], H(2))
    s.line([(x - 1, y + 10), (x + 3, y + 7)], H(4))
    s.rows(x + 2, y + 11, M(3), (0, 3))
    s.rows(x + 2, y + 12, M(4), (0, 3), (0, 3), (0, 3))
    s.dots(M(5), (x + 3, y + 13))
    s.rows(x + 1, y + 15, H(4), (0, 5))
    s.rows(x, y + 16, H(1), (0, 7))
    s.rows(x, y + 17, H(3), (0, 7), (1, 5))
    s.rows(x + 2, y + 19, F(3), (0, 3))


def hall():
    """The roof of the hall on the west shore: lead, its ridge on the axis that points at the apse over the water. The north
    slope takes the moon, the south slope and the east hip lie in shade. A parapet with its coping and gutter runs round the
    eaves, a pier on each corner; a lantern stands on the ridge and its light falls on the lead under it; two dormers; and
    a hole where the lead has fallen in, the lit room showing between the rafters."""
    s = Sheet(70, 120)
    # slopes, rolls and drips
    s.plane([(0, 44), (44, 44), (59, 108), (0, 108)], F(2))
    s.plane([(0, 17), (59, 17), (44, 43), (0, 43)], F(4))
    s.plane([(59, 17), (59, 108), (44, 43)], F(1))
    for x in (8, 18, 28, 38):
        s.line([(x, 18), (x, 42)], F(3))
    s.line([(48, 18), (48, 35)], F(3))
    s.line([(9, 30), (17, 30)], F(3))
    s.line([(29, 26), (37, 26)], F(3))
    s.line([(39, 33), (46, 33)], F(3))
    for x in (13, 23, 33, 43):
        s.line([(x, 45), (x, 107)], F(3))
    s.line([(53, 84), (53, 107)], F(3))
    for x0, x1, y in ((1, 12, 74), (14, 22, 98), (24, 32, 82), (34, 42, 96), (44, 50, 72), (1, 12, 100), (24, 32, 62)):
        s.line([(x0, y), (x1, y)], F(3))
        s.line([(x0, y + 1), (x1, y + 1)], F(1))
    for x0, x1, y in ((50, 58, 34), (47, 58, 52), (51, 58, 70), (55, 58, 88)):
        s.line([(x0, y), (x1, y)], F(2))
    s.line([(0, 43), (44, 43)], F(5))
    s.line([(0, 44), (44, 44)], F(1))
    s.line([(44, 43), (59, 17)], F(5))
    s.line([(44, 44), (59, 108)], F(3))
    s.line([(45, 44), (59, 104)], F(0), skip=tuple(range(0, 60, 3)))
    # the hole
    s.plane([(44, 87), (47, 84), (52, 86), (52, 90), (54, 94), (52, 100), (48, 102), (45, 99), (45, 95), (42, 92)], F(0))
    s.plane([(45, 89), (51, 88), (52, 95), (51, 99), (47, 100), (46, 94)], S(1))
    s.plane([(47, 91), (50, 91), (50, 96), (48, 97)], S(2))
    s.dots(S(3), (49, 93), (48, 95))
    s.line([(46, 85), (46, 100)], F(1))
    s.line([(50, 86), (50, 101)], F(1))
    s.line([(44, 93), (53, 93)], F(1), skip=(2, 6))
    s.dots(F(3), (43, 87), (53, 89), (53, 101), (44, 100), (41, 92), (48, 83))
    s.dots(F(4), (49, 103), (55, 96), (46, 104))
    # the lantern on the ridge
    s.plane([(33, 40), (41, 50), (41, 60), (33, 52)], F(1))
    s.plane([(20, 36), (32, 36), (32, 50), (20, 50)], H(2))
    s.line([(20, 36), (20, 50)], H(3))
    s.line([(32, 37), (32, 50)], H(1))
    s.line([(20, 50), (32, 50)], H(1))
    for x in (22, 27):
        s.rows(x + 1, 39, M(3), (0, 2))
        s.rows(x, 40, M(4), (0, 4), (0, 4), (0, 4), (0, 4), (0, 4), (0, 4))
        s.rows(x, 46, M(2), (0, 4))
        s.line([(x + 1, 41), (x + 1, 44)], M(5))
    s.plane([(20, 26), (20, 36), (26, 22)], F(5))
    s.plane([(32, 26), (32, 36), (26, 22)], F(2))
    s.plane([(20, 36), (32, 36), (26, 22)], F(3))
    s.line([(20, 36), (26, 22)], F(5))
    s.line([(32, 36), (26, 22)], F(1))
    s.line([(19, 36), (33, 36)], H(4))
    s.dots(("crag", 6), (26, 21), (26, 20))
    s.rows(15, 51, F(3), (0, 8), (0, 8), (0, 8), (0, 8), (1, 7), (1, 7), (3, 5))
    s.rows(24, 51, F(3), (0, 9), (0, 9), (0, 9), (0, 9), (0, 9), (0, 9), (0, 8), (0, 8), (0, 6), (1, 4))
    s.rows(34, 51, F(3), (0, 3), (0, 2), (0, 1))
    s.rows(18, 51, H(3), (0, 5), (1, 4), (2, 3))
    s.rows(24, 51, H(3), (0, 8), (0, 8), (0, 7), (0, 6), (1, 4))
    s.rows(21, 51, H(4), (0, 2))
    s.rows(24, 51, H(4), (0, 7), (1, 5))
    s.line([(23, 51), (23, 60)], S(3), skip=(4, 7, 9))
    s.line([(33, 51), (33, 55)], S(2), skip=(3,))
    s.dots(S(4), (23, 51), (23, 52))
    dormer(s, 35, 58)
    dormer(s, 15, 76)
    # parapet: coping, the face under it, the gutter behind; a stretch of the south side has gone over the edge
    s.plane([(0, 11), (63, 11), (63, 13), (0, 13)], H(4))
    s.line([(0, 11), (58, 11)], H(5), skip=(14, 15, 16, 30, 44, 45))
    s.plane([(0, 14), (59, 14), (59, 15), (0, 15)], H(2))
    s.line([(0, 16), (59, 16)], F(0))
    s.plane([(61, 11), (63, 11), (63, 113), (61, 113)], H(4))
    s.line([(60, 16), (60, 108)], F(0))
    s.dots(H(2), *[(x, y) for y in (22, 33, 41, 53, 62, 74, 83, 95) for x in (61, 62, 63)])
    s.dots(H(2), *[(x, y) for x in (9, 21, 30, 42, 51) for y in (12, 13)])
    s.line([(0, 108), (59, 108)], F(0))
    s.plane([(0, 109), (63, 109), (63, 111), (0, 111)], H(4))
    s.line([(0, 109), (58, 109)], H(5), skip=(10, 11, 40, 41, 42, 52))
    s.dots(H(2), *[(x, y) for x in (12, 37, 46, 55) for y in (110, 111)])
    s.plane([(0, 112), (63, 112), (63, 114), (0, 114)], H(2))
    s.line([(0, 115), (63, 115)], H(0))
    s.plane([(24, 109), (31, 109), (30, 113), (25, 113)], H(1))
    s.plane([(25, 109), (30, 109), (29, 111), (26, 111)], F(0))
    s.dots(H(3), (23, 110), (32, 111), (27, 112), (29, 114))
    s.dots(H(4), (26, 107), (30, 106), (31, 107))
    for y in (8, 105):
        s.plane([(59, y), (65, y), (65, y + 6), (59, y + 6)], H(4))
        s.line([(59, y + 6), (59, y), (65, y)], H(5))
        s.plane([(59, y + 7), (65, y + 7), (65, y + 10), (59, y + 10)], H(2))
        s.line([(59, y + 11), (65, y + 11)], H(0))
        s.rows(61, y + 2, H(5), (0, 3), (0, 3))
        s.dots(H(6), (61, y + 2))
        s.dots(H(3), (63, y + 3), (62, y + 4), (63, y + 4))
    return s


# name: drawing, left edge, how far north of the sector's start its top row lies, and whether it takes the place of
# everything inside its sheet or only lies over what is there
PIECES = {"crag_headland": (headland, 196, 634, True), "crag_bluff": (bluff, 0, 365, True), "hall_roof": (hall, 0, 3816, False)}


def write():
    for name, (draw, *_) in PIECES.items():
        s = draw()
        shade = np.zeros((s.h, s.w, 4), np.uint8)
        shade[s.shade & ~s.on] = (0, 0, 0, 255)
        aseio.write(ART / f"ground/{name}.aseprite", (s.w, s.h), [("shade", [shade]), ("ground", [s.image]), ("glow", [s.glow])], [100], (), (), COLOURS, hidden=("shade",))


def lay(c):
    """The hand-drawn pieces in place of what the chart had inside their sheets: the picture, what glows, where the land is
    and where its shade lies on the water."""
    c.picture = c.ground.image()
    for name, (_, x, north, whole) in PIECES.items():
        ground, glow, shade = (aseio.read(ART / f"ground/{name}.aseprite", layer)[0] for layer in ("ground", "glow", "shade"))
        h, w = ground.shape[:2]
        at = (slice(c.top - north, c.top - north + h), slice(x, x + w))
        if whole:
            c.picture[at], c.glowing[at], c.over[at] = ground, glow, 0
            c.land[at], c.solid[at] = ground[..., 3] > 0, False
            c.cast[at] = np.where(shade[..., 3] > 0, 9, 0)
        else:
            on = (ground[..., 3] > 0) & c.land[at]
            c.picture[at][on], c.glowing[at][on] = ground[on], glow[on]
