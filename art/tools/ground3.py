"""Sector 3's ground, drawn by hand: its rock, its masonry, its lava. Every piece is drawn on its own sheet by the
coordinates below, kept as an Aseprite file in art/ground, and laid at its place in the sector; the pieces together are the
land. Edges of rock are broken by one routine that knocks a line's points out of true, the same every time; what stands
where, and every stone, stair, roof and lamp, is put there by hand."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

import aseio
import palette
from chart import EDGE

ART = Path(__file__).resolve().parent.parent
COLOURS = [(f"{r} {i}", c) for r in ("crag", "kelp", "hewn", "forged", "iron", "scorch") for i, c in enumerate(palette.SECTOR3[r])]


LIGHT = (-.74, -.67)
# what a sheet's hidden layer of marks says: a beacon fire, a lantern's flame with its pool, a pool of window light, lava falling
MARKS = {"fire": (255, 0, 0, 255), "lamp": (255, 255, 0, 255), "pool": (255, 128, 0, 255), "fall": (255, 0, 255, 255), "afloat": (0, 0, 255, 255)}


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
        self.marks = np.zeros((h, w, 4), np.uint8)
        self.afloat = np.zeros((h, w), bool)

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

    def ledge(self, points, ink, shade, skip=(), bare=(), gaps=(), hollow=()):
        """A bed's edge: the tread that takes the light and the hollow under it; bare and hollow say where nothing overhangs."""
        self.line(points, ink, skip, gaps)
        self.line([(x, y + 1) for x, y in points], shade, tuple(skip) + tuple(bare), tuple(gaps) + tuple(hollow))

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


    def darken(self, mask, by=1):
        """What lies in shade: every colour a step down its own ramp."""
        mask = mask & self.on
        for rgb in {tuple(c) for c in self.image[mask][:, :3]}:
            ramp, step = palette.LOOKUP[rgb]
            self.image[mask & (self.image[..., :3] == rgb).all(-1)] = self.ink((ramp, max(0, step - by)))

    def raised(self, top, tall):
        """Everything of a thing we see: its top and what stands under the top's southern edges."""
        body = top.copy()
        for k in range(1, tall + 1):
            body[k:] |= top[:-k]
        return body

    def box(self, x0, y0, x1, y1):
        m = np.zeros((self.h, self.w), bool)
        m[max(0, y0):max(0, y1), max(0, x0):max(0, x1)] = True
        return m

    def cast(self, top, tall, reach=.5):
        """The shade of something standing so high, its top as we see it: it lies on the ground from the thing's foot away
        from the moon; the ground there goes a step darker, the water takes it as shade."""
        body, foot = self.raised(top, tall), np.zeros_like(top)
        foot[tall:] = top[:self.h - tall]
        far = np.zeros_like(top)
        for k in range(1, max(2, int(tall * reach)) + 1):
            dx, dy = int(round(k * .8)), int(round(k * .55))
            far[dy:, dx:] |= foot[:self.h - dy, :self.w - dx]
        far &= ~body
        self.shade |= far & ~self.on
        self.darken(far)
        return far

    def crag(self, points, tall, top, salt, deep=1.2, run=4.0, wet=0, lip=5, shade=.5, ribs=1.0, ramp="crag", face=1):
        """A mass of rock standing so high above what is round it: its top inside the points, and under the top's southern
        edges its cliff: lighter where it turns to the moon, darker where it turns away, ribbed, black where the sea keeps
        it wet. Returns where its top is."""
        if isinstance(top, tuple):
            ramp, top = top
        t = self.area(broken(points, salt, deep, run, True))
        if shade:
            self.cast(t, tall, shade)
        body = self.raised(t, tall)
        if self.only is not None:
            t, body = t & self.only, body & self.only
        cliff = body & ~t
        rim, last = np.full((self.h, self.w), -1), np.full(self.w, -1)
        for y in range(self.h):
            last = np.where(t[y], y, last)
            rim[y] = last
        east, west = np.roll(rim, -2, 1), np.roll(rim, 2, 1)
        turn = np.sign(np.where(east < 0, rim, east) - np.where(west < 0, rim, west))
        turn = np.where(np.abs(np.where(east < 0, rim, east) - np.where(west < 0, rim, west)) < 2, 0, turn)
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        step = np.clip(face + turn, 0, 6)
        self.image[t] = self.ink((ramp, top))
        for v in range(7):
            self.image[cliff & (step == v)] = self.ink((ramp, v))
        hold = self.only
        self.only = cliff
        x = int(np.nonzero(cliff.any(0))[0].min()) if cliff.any() else 0
        n = 0
        while cliff.any() and x <= np.nonzero(cliff.any(0))[0].max():
            rows = np.nonzero(cliff[:, x])[0]
            if len(rows) and scatter(n, salt + 5) < ribs:
                high = len(rows)
                long = max(3, int(high * (.45 + .5 * scatter(n, salt + 9))))
                v = int(step[rows[0], x])
                self.rib(x, rows[0], long, 2 + (scatter(n, salt + 11) > .55), (ramp, min(6, v + 1)), (ramp, max(0, v - 1)), salt + n)
            x += 4 + int(scatter(n, salt + 13) * 4)
            n += 1
        self.only = hold
        below = np.zeros_like(body)
        below[:-1] = body[1:]
        foot = body & ~below
        self.image[foot & cliff & (scatter(xx // 3, salt + 1) < .8)] = self.ink((ramp, 0))
        if wet:
            low = np.zeros_like(body)
            for k in range(1, wet + 1):
                low[:-k] |= foot[k:]
            self.image[(low | foot) & cliff] = self.ink((ramp, 0))
        under = np.zeros_like(t)
        under[:-1] = cliff[1:]
        self.image[t & under & (scatter(xx // 3, salt + 2) < .78)] = self.ink((ramp, lip))
        return t

    def gorge(self, points, salt, ramp="crag", lip=5):
        """A cleft through a top: under its far rim the wall we see, ribbed, and the dark of its floor."""
        m = self.area(broken(points, salt, 1.0, 3.0, True))
        if self.only is not None:
            m = m & self.only
        for x in np.nonzero(m.any(0))[0]:
            rows = np.nonzero(m[:, x])[0]
            wall = max(2, int(len(rows) * .62))
            rib = scatter(x // 2, salt + 3) > .6
            for i, y in enumerate(rows):
                v = 0 if i >= wall or i == 0 else 2 if rib and x % 2 == 0 and i < wall - 1 else 0 if rib and i > 2 else 1
                self.image[y, x] = self.ink((ramp, v))
            if rows[0] > 0 and scatter(x // 3, salt + 2) < .8:
                self.image[rows[0] - 1, x] = self.ink((ramp, lip))
            if rows[-1] + 1 < self.h and scatter(x // 4, salt + 6) < .6 and self.on[rows[-1] + 1, x]:
                self.image[rows[-1] + 1, x] = self.ink((ramp, lip))
            if len(rows) > 5 and scatter(x // 5, salt + 8) < .5:
                self.glow[rows[-2], x] = (*palette.rgb("magma", 1 if scatter(x, salt) < .7 else 2), 255)
        return m

    # fire
    def warm(self, mask):
        """Rock in the light of lava: its own steps, in the colours of scorched stone."""
        mask = mask & self.on
        for rgb in {tuple(c) for c in self.image[mask][:, :3]}:
            ramp, step = palette.LOOKUP[rgb]
            if ramp in ("crag", "hewn", "forged"):
                self.image[mask & (self.image[..., :3] == rgb).all(-1)] = self.ink(("scorch", min(3, max(1, step - 1))))

    def lava(self, points, wide=5.0, salt=0, glow=3):
        """Lava down its bed: skinned over dark, lighter in the seams of the skin, open and bright along the thread of the
        current, plates of crust riding on it; the banks stand in its light."""
        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(float)
        best, along, off, run = np.full((self.h, self.w), 1e9), np.zeros((self.h, self.w)), np.zeros((self.h, self.w)), 0.0
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            dx, dy = x1 - x0, y1 - y0
            long = np.hypot(dx, dy)
            t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / long ** 2, 0, 1)
            d = np.hypot(xx - (x0 + t * dx), yy - (y0 + t * dy))
            near = d < best
            best, along = np.where(near, d, best), np.where(near, run + t * long, along)
            off = np.where(near, np.sign((xx - x0) * dy - (yy - y0) * dx) * d, off)
            run += long
        half = wide / 2 * (.75 + .6 * scatter(along // 9, salt))
        bed = (best <= half) & self.on
        self.warm((best <= half + glow) & ~bed)
        self.image[bed] = self.ink(("scorch", 0))
        self.glow[bed] = (*palette.rgb("magma", 0), 255)
        seam = bed & (np.abs(off - (scatter(along // 10, salt + 1) - .5) * half * 1.3) < .7) & (scatter(along // 5, salt + 2) < .7)
        self.glow[seam] = (*palette.rgb("magma", 2), 255)
        thread = bed & (np.abs(off + (scatter(along // 12, salt + 3) - .5) * half * .9) < .6) & (scatter(along // 7, salt + 4) < .6)
        self.glow[thread] = (*palette.rgb("magma", 3), 255)
        self.glow[thread & (scatter(along // 7, salt + 5) < .3)] = (*palette.rgb("magma", 4), 255)
        plate = bed & (scatter(along // 8, salt + 6) > .78) & (np.abs(off) > half * .35) & ~seam
        self.glow[plate] = 0
        self.image[plate] = self.ink(("scorch", 1))
        return bed

    def fall(self, x, y0, y1, half=2, mark=True):
        """Lava going over an edge: threads of it down the face, the face beside it in its light."""
        self.warm(self.box(x - half - 3, y0 - 1, x + half + 4, y1 + 2))
        for dx in range(-half, half + 1):
            for y in range(y0, y1 + 1):
                thread = scatter(x + dx, 0) * .6 + scatter((x + dx) // 2 + (y - y0) // 5, 5) * .6
                level = int(np.clip(np.floor(.4 + thread * 2.6), 0, 3))
                self.image[y, x + dx] = self.ink(("scorch", 0))
                self.glow[y, x + dx] = (*palette.rgb("magma", level), 255)
                if mark:
                    self.marks[y, x + dx] = MARKS["fall"]

    def pool(self, cx, cy, rx, ry, deep=6, salt=0):
        """A pit with lava standing in it: the far wall in the light from below, the skin with its seams, and the place
        where it wells up white."""
        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(float)
        pit = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
        level = ((xx - cx) / rx) ** 2 + ((yy - cy - deep) / ry) ** 2 <= 1
        wall, lake = pit & ~level, pit & level
        self.image[wall] = self.ink(("scorch", 2))
        self.image[wall & (scatter(xx // 3, salt) < .35)] = self.ink(("scorch", 1))
        self.image[wall & (scatter(xx // 3, salt) > .8)] = self.ink(("scorch", 3))
        lip = np.zeros_like(pit)
        lip[1:] = pit[1:] & ~pit[:-1]
        self.image[lip] = self.ink(("scorch", 0))
        self.image[lake] = self.ink(("scorch", 0))
        self.glow[lake] = (*palette.rgb("magma", 0), 255)
        wx, wy = cx - rx * .3, cy + deep + ry * .1
        d = np.hypot((xx - wx) / rx, (yy - wy) / ry)
        a = np.arctan2(yy - wy, xx - wx)
        ray = np.abs(((a * 5 / (2 * np.pi) + scatter(np.floor(d * 6), salt + 1) * .25) % 1) - .5) < .06 + .05 / (1 + d * 6)
        ring = np.abs(d - .5 - .1 * np.sin(a * 3 + salt)) < .05
        self.glow[lake & (ray | ring) & (scatter(np.floor(a * 9) + np.floor(d * 9) * 7, salt + 2) < .8)] = (*palette.rgb("magma", 2), 255)
        self.glow[lake & (d < .28)] = (*palette.rgb("magma", 2), 255)
        self.glow[lake & (d < .2)] = (*palette.rgb("magma", 3), 255)
        self.glow[lake & (d < .11)] = (*palette.rgb("magma", 4), 255)
        edge = lake.copy()
        edge[:-1] &= ~lake[1:]
        self.glow[edge] = (*palette.rgb("magma", 1), 255)

    def crack(self, points, salt=0):
        """A crack with fire in it."""
        hold, self.only = self.only, self.on if self.only is None else self.only
        self.line([(x + 1, y) for x, y in points], ("scorch", 1))
        self.line([(x - 1, y) for x, y in points], ("scorch", 2), gaps=((.2, .3), (.7, .8)))
        self.line(points, ("scorch", 0))
        cells = []
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            steps = int(max(abs(x1 - x0), abs(y1 - y0)))
            cells += [(round(x0 + (x1 - x0) * k / max(steps, 1)), round(y0 + (y1 - y0) * k / max(steps, 1))) for k in range(steps)]
        for n, (x, y) in enumerate(cells):
            if 0 <= x < self.w and 0 <= y < self.h and self.only[y, x] and scatter(n // 4, salt) < .7:
                self.glow[y, x] = (*palette.rgb("magma", 2 if scatter(n // 4, salt + 1) < .7 else 3), 255)
        self.only = hold

    def mark(self, x, y, kind):
        self.marks[y, x] = MARKS[kind]

    # what people built
    def tones(self, x0, y0, x1, y1, ramp, steps):
        """A patch of one ramp, a step for every pixel."""
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(self.w, x1), min(self.h, y1)
        m = np.zeros((self.h, self.w), bool)
        m[y0:y1, x0:x1] = True
        if self.only is not None:
            m &= self.only
        cols = np.array([(*c, 255) for c in palette.RAMPS[ramp]], np.uint8)
        full = np.zeros((self.h, self.w), int)
        full[y0:y1, x0:x1] = np.clip(steps, 0, len(cols) - 1)[:y1 - y0, :x1 - x0]
        self.image[m] = cols[full[m]]

    def courses(self, x0, y0, x1, y1, ink=("hewn", 2), tall=5, long=9, salt=0):
        """A wall face in courses. The bed joints run with gaps, an upright joint stands only here and there, and the
        face is darker under its coping and at its foot."""
        ramp, step = ink
        yy, xx = np.mgrid[y0:y1, x0:x1]
        up = y1 - 1 - yy
        k = up // tall
        along = xx + (k % 2) * (long // 2)
        bed = (up % tall == tall - 1) & (scatter((xx + k * 5) // 7, k + salt) < .76)
        joint = (along % long == 0) & (scatter(along // long, k * 3 + salt) < .38) & ~bed
        pale = (scatter(along // long, k * 7 + salt + 1) > .93) & (up % tall < tall - 1)
        self.tones(x0, y0, x1, y1, ramp, step - (bed | joint) + pale - (yy < y0 + 1) - (up < 2))

    def paving(self, x0, y0, x1, y1, ink=("hewn", 3), flag=13, salt=0, long=None, show=.5):
        """A paved level: flags so high and so long whose joints show only in stretches."""
        ramp, step = ink
        long = long or flag
        yy, xx = np.mgrid[y0:y1, x0:x1]
        row = yy // flag
        along = xx + (row % 2) * (long // 2)
        bed = (yy % flag == 0) & (scatter(xx // 8, row + salt) < show)
        joint = (along % long == 0) & (scatter(along // long, row * 5 + salt) < show * .9)
        self.tones(x0, y0, x1, y1, ramp, step - (bed | joint))

    def way(self, x0, y0, x1, y1, ink=("hewn", 3), slab=10, salt=0):
        """A processional way: broad slabs between two kerbs, laid across it, every other one in two halves."""
        ramp, step = ink
        yy, xx = np.mgrid[y0:y1, x0:x1]
        along, across, wide = (yy, xx - x0, x1 - x0) if x1 - x0 < y1 - y0 else (xx, yy - y0, y1 - y0)
        kerb = ((across == 0) | (across == wide - 1)) & (scatter(along // 9, salt + across) < .86)
        joint = ((along + salt) % slab == 0) & (scatter(along // slab, salt) < .8)
        seam = (across == wide // 2) & (((along + salt) // slab) % 2 == 0)
        self.tones(x0, y0, x1, y1, ramp, np.where(kerb, step + 1, step - (joint | seam)))

    def worn(self, points, wide=5, ink=("hewn", 2), salt=0):
        """Where feet have gone: the joints rubbed out along a path."""
        ramp, step = ink
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        d = np.full((self.h, self.w), 1e9)
        for (ax, ay), (bx, by) in zip(points, points[1:]):
            dx, dy = bx - ax, by - ay
            t = np.clip(((xx - ax) * dx + (yy - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
            d = np.minimum(d, np.hypot(xx - ax - t * dx, yy - ay - t * dy))
        dark = (self.image == self.ink((ramp, step - 1))).all(-1)
        self.image[dark & (d < wide / 2 + (scatter(xx // 3, yy // 3 + salt) - .5) * 2)] = self.ink((ramp, step))

    def coping(self, x0, y0, x1, y1, ink=("hewn", 4), cut=0, salt=0):
        """The top of a parapet from above: a band of stone with its joints, lighter along the edge toward the moon; cut is
        the spacing of its crenels, if it has them."""
        ramp, step = ink
        yy, xx = np.mgrid[y0:y1, x0:x1]
        flat = x1 - x0 >= y1 - y0
        along = xx if flat else yy
        joint = (along + salt) % 8 == 0
        edge = (yy == y0) if flat else (xx == x0)
        crenel = ((along + salt * 3) % cut < 3) if cut else np.zeros_like(joint)
        self.tones(x0, y0, x1, y1, ramp, np.where(crenel, step - 2, step - joint + (edge & (scatter(along // 3, salt) < .7))))

    def terrace(self, x0, y0, x1, y1, wall=0, sides="nesw", cut=10, ink=("hewn", 3), thick=3, salt=0, cope=None, floor="yard"):
        """A paved level behind its parapet, and the wall that holds its south side up. floor: a yard in square flags, or a
        wharf in long stones with its edge course toward the water."""
        ramp, step = ink
        cope = step + 1 if cope is None else cope
        if wall:
            self.cast(self.box(x0, y0, x1, y1), wall, .4)
        if floor == "wharf":
            self.paving(x0, y0, x1, y1, ink, 7, salt, 22, .62)
        else:
            self.paving(x0, y0, x1, y1, ink, salt=salt)
        if wall:
            self.courses(x0, y1, x1, y1 + wall, (ramp, step - 1), salt=salt)
            self.tones(x0, y1, x1, y1 + 1, ramp, np.full((1, x1 - x0), step - 2))
        if "w" in sides:
            self.tones(x0 + thick, y0, x0 + thick + 2, y1, ramp, np.full((y1 - y0, 2), step - 1))
            self.coping(x0, y0, x0 + thick, y1, (ramp, cope), cut, salt)
        if "n" in sides:
            self.tones(x0, y0 + thick, x1, y0 + thick + 2, ramp, np.full((2, x1 - x0), step - 1))
            self.coping(x0, y0, x1, y0 + thick, (ramp, cope), cut, salt + 1)
        if "e" in sides:
            self.coping(x1 - thick, y0, x1, y1, (ramp, cope), cut, salt + 2)
        if "s" in sides:
            self.coping(x0, y1 - thick, x1, y1, (ramp, cope), cut, salt + 3)

    def rooms(self, y, *groups, tall=4):
        """Lit windows in a wall that faces south, a group for every room behind it: (x of the first, how many, how far apart)."""
        for x, count, apart in groups:
            for k in range(count):
                self.window(x + k * apart, y, tall)

    def buttress(self, x, y0, y1, wide=5, ink=("hewn", 2)):
        """A pier against a wall that faces south: its sloped cap, the edge of it toward the moon, its shade on the wall."""
        ramp, step = ink
        self.tones(x + wide, y0 + 2, x + wide + 2, y1, ramp, np.full((y1 - y0 - 2, 2), step - 1))
        self.tones(x, y0, x + wide, y1, ramp, np.full((y1 - y0, wide), step))
        self.tones(x, y0, x + 1, y1, ramp, np.full((y1 - y0, 1), step + 1))
        self.tones(x, y0, x + wide, y0 + 2, ramp, np.array([[step + 2] * wide, [step + 1] * wide]))
        self.tones(x, y1 - 2, x + wide, y1, ramp, np.full((2, wide), step - 1))

    def stair(self, x0, y0, x1, y1, ink=("hewn", 3)):
        """A flight climbing north: every step its lit tread and the riser under it."""
        ramp, step = ink
        yy, xx = np.mgrid[y0:y1, x0:x1]
        self.tones(x0, y0, x1, y1, ramp, np.where((yy - y0) % 3 == 2, step - 2, step + ((yy - y0) % 3 == 0)) - (xx == x1 - 1))

    def window(self, x, y, tall=4, wide=2, frame=("hewn", 3)):
        """A lit window in a wall that faces south: the light on the glow layer, its sill and jambs on the wall."""
        for k in range(tall):
            for j in range(wide):
                self.glow[y + k, x + j] = (*palette.rgb("fire", 3 if k == 0 or j == wide - 1 else 4), 255)
        self.rows(x - 1, y + tall, frame, (0, wide + 2))
        self.rows(x - 1, y - 1, ("hewn", 0), (0, wide + 2))

    def slit(self, x, y, tall=5):
        for k in range(tall):
            self.glow[y + k, x] = (*palette.rgb("fire", 3 if k in (0, tall - 1) else 4), 255)
        self.dots(("scorch", 2), (x - 1, y + 1), (x + 1, y + 1), (x - 1, y + 3), (x + 1, y + 3))

    def door(self, x, y, wide=5, tall=8):
        """An arched doorway in a wall that faces south."""
        self.rows(x, y, ("hewn", 0), (1, wide - 2), *[(0, wide)] * (tall - 1))
        self.rows(x - 1, y, ("hewn", 3), (1, 1))
        self.dots(("hewn", 3), (x + wide - 1, y), (x - 1, y + 2), (x + wide, y + 2))
        self.rows(x - 1, y + tall, ("hewn", 4), (0, wide + 2))

    def lamp(self, x, y):
        """A lantern on its post. The flame is the sector's own, and so is its light on the ground at the post's foot."""
        self.rows(x - 1, y + 2, ("forged", 1), (0, 2), (0, 1), (0, 1), (0, 1), (-1, 3))
        self.dots(("forged", 4), (x - 1, y + 2))
        self.mark(x, y, "lamp")

    def tower(self, x0, x1, top, tall, bowl=True, ink=("hewn", 2), band=("forged", 1), salt=0, shade=.45):
        """A square tower: its face in courses bound with iron, battered at the foot; the head stands out over the face
        on corbels, crenellated, with the fire's bowl in the middle of its floor."""
        ramp, step = ink
        w = x1 - x0
        y0, y1 = top + w, top + w + tall
        self.cast(self.box(x0 - 2, top - 2, x1 + 2, y0), tall, shade)
        for k, wide in enumerate((1, 2)):
            self.tones(x0 - wide, y1 - 9 * (2 - k), x1 + wide, y1, ramp, np.full((9 * (2 - k), w + 2 * wide), step - 1))
        self.courses(x0, y0, x1, y1, ink, 6, 10, salt)
        self.tones(x0, y0, x0 + 1, y1, ramp, np.full((tall, 1), step + 1))
        self.tones(x1 - 1, y0, x1, y1, ramp, np.full((tall, 1), step - 1))
        for y in (y0 + tall // 3, y0 + 2 * tall // 3):
            self.rows(x0, y, band, (0, w))
            self.dots(("forged", 3), *[(x, y) for x in range(x0 + 2, x1, 5)])
        self.slit(x0 + w // 3, y0 + tall // 3 + 5)
        self.slit(x1 - w // 3, y0 + 2 * tall // 3 + 5)
        self.tones(x0, y0, x1, y0 + 3, ramp, np.array([[step - 2] * w, [step - 2] * w, [step - 1] * w]))
        a, b = x0 - 2, x1 + 2
        self.tones(a, top - 2, b, y0, ramp, np.full((w + 2, w + 4), step - 1))
        self.tones(a, y0, b, y0 + 2, ramp, np.array([[step] * (w + 4), [step - 2] * (w + 4)]))
        for x in range(a + 1, b - 1, 4):
            self.dots((ramp, step - 2), (x, y0), (x + 1, y0))
        self.coping(a, top - 2, b, top + 1, (ramp, step + 2), 7, salt)
        self.tones(a + 3, top + 1, b - 3, top + 3, ramp, np.full((2, w - 2), step - 2))
        self.coping(a, y0 - 3, b, y0, (ramp, step + 2), 7, salt + 1)
        self.coping(a, top - 2, a + 3, y0, (ramp, step + 2), 7, salt + 2)
        self.coping(b - 3, top - 2, b, y0, (ramp, step + 2), 7, salt + 3)
        if bowl:
            cx, cy = (x0 + x1) // 2, top + w // 2 - 1
            yy, xx = np.mgrid[0:self.h, 0:self.w]
            d = np.hypot(xx - cx + .5, (yy - cy + .5) * 1.15)
            inside = (xx > a + 2) & (xx < b - 3) & (yy > top + 2) & (yy < y0 - 3)
            self.put(inside & (d < 9.5), ("scorch", 1))
            self.put(inside & (d < 7.5), ("scorch", 2))
            self.put(d < 5.2, ("forged", 2))
            self.put(d < 3.6, ("scorch", 3))
            self.put((d < 5.2) & (d >= 3.6) & (xx < cx) & (yy < cy), ("forged", 4))
            self.mark(cx, cy, "fire")

    def roof(self, x0, y0, x1, y1, ridge=None, east=0, west=0, rolls=10, salt=0, ramp="forged"):
        """A lead roof whose ridge runs east and west: the north slope takes the moon, the south slope lies in shade and
        shows more of itself; hipped at an end by so many pixels. Rolls run down both slopes, with their drips staggered."""
        ridge = y0 + int((y1 - y0) * .36) if ridge is None else ridge
        F_ = lambda step: (ramp, step)
        self.put(self.area([(x0, ridge + 1), (x1, ridge + 1), (x1, y1), (x0, y1)]), F_(3))
        self.put(self.area([(x0, y0), (x1, y0), (x1, ridge), (x0, ridge)]), F_(4))
        for k, x in enumerate(range(x0 + (salt * 3) % rolls + 2, x1, rolls)):
            self.line([(x + rolls // 2, y0 + 1), (x + rolls // 2, ridge - 1)], F_(3))
            self.line([(x, ridge + 2), (x, y1 - 1)], F_(4))
            drip = ridge + 6 + (k * 7 + salt * 5) % max(4, y1 - ridge - 12)
            self.line([(x + 1, drip), (x + rolls - 1, drip)], F_(4))
            self.line([(x + 1, drip + 1), (x + rolls - 1, drip + 1)], F_(2))
        if east:
            self.put(self.area([(x1, y0), (x1, y1), (x1 - east, ridge)]), F_(2))
            self.line([(x1 - east, ridge), (x1, y0)], F_(5))
            self.line([(x1 - east, ridge + 1), (x1, y1)], F_(4))
        if west:
            self.put(self.area([(x0, y0), (x0, y1), (x0 + west, ridge)]), F_(5))
            self.line([(x0 + west, ridge + 1), (x0, y1)], F_(3))
        self.line([(x0 + west, ridge), (x1 - east, ridge)], F_(5))
        self.line([(x0 + west, ridge + 1), (x1 - east, ridge + 1)], F_(1))
        self.line([(x0, y1), (x1, y1)], F_(0))

    def dome(self, cx, cy, r, drum=10, ribs=8, salt=0):
        """A lead dome on its drum, seen from the south and above: the drum's wall under it, the cornice round its foot, the
        dome's crown standing north of its middle; the side toward the moon takes the light and the far side loses it."""
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        disc = np.hypot(xx - cx, yy - cy) <= r
        body = self.raised(disc, drum)
        self.cast(disc, drum + r // 2, .6)
        wall = body & ~disc
        side = np.clip((xx - cx) / r, -1, 1)
        up = np.where(wall, yy - cy - np.sqrt(np.clip(r * r - (xx - cx) ** 2, 0, None)), 0)
        joint = (up.astype(int) % 5 == 4) & (scatter(xx // 6, up.astype(int) // 5 + salt) < .7)
        step = np.where(side < -.45, 3, np.where(side < .35, 2, 1)) - joint
        for v in range(4):
            self.image[wall & (step == v)] = self.ink(("hewn", v))
        ring = np.hypot(xx - cx, yy - cy)
        toward = (-(xx - cx) * .74 - (yy - cy) * .67) / r
        self.image[disc] = self.ink(("hewn", 2))
        self.image[disc & (ring > r - 2.2)] = self.ink(("hewn", 3))
        self.image[disc & (ring > r - 2.2) & (toward > .2)] = self.ink(("hewn", 5))
        self.image[disc & (ring > r - 2.2) & (toward < -.55)] = self.ink(("hewn", 2))
        self.image[disc & (ring <= r - 2.2) & (ring > r - 3.4)] = self.ink(("forged", 0))
        ay = cy - r * .22
        lead = np.hypot(xx - cx, (yy - ay) * 1.12) <= r - 3.4
        lead &= disc
        far = np.hypot(xx - cx, (yy - ay) * 1.12) / (r - 3.4)
        lit = (-(xx - cx) * .74 - (yy - ay) * .67) / (r - 3.4)
        step = np.where(lit > .52, 4, np.where(lit > .05, 3, np.where(lit > -.5, 2, 1)))
        step = np.where((far > .86) & (lit < .1), step - 1, step)
        for v in range(6):
            self.image[lead & (step == v)] = self.ink(("forged", v))
        hold, self.only = self.only, lead
        for k in range(ribs):
            a = (k + .5) * 2 * np.pi / ribs
            ex, ey = cx + np.cos(a) * (r - 3.4), ay + np.sin(a) * (r - 3.4) / 1.12
            brighter = -(np.cos(a) * .74 + np.sin(a) * .67) > 0
            self.line([(cx, int(round(ay))), (int(round(ex)), int(round(ey)))], ("forged", 5 if brighter else 0), gaps=((0, .12), (.55, .62)))
        self.only = hold
        hx, hy = int(round(cx - r * .3)), int(round(ay - r * .32))
        self.rows(hx, hy, ("forged", 5), (0, 3), (-1, 4), (0, 2))
        top = int(round(ay))
        self.rows(cx - 1, top - 1, ("forged", 1), (0, 3), (0, 3), (0, 3))
        self.dots(("forged", 5), (cx - 1, top - 1), (cx, top - 1), (cx - 1, top))
        self.dots(("crag", 6), (cx, top - 3), (cx, top - 2))

    def column(self, x, y, tall, r=2, whole=True, wet=0, ink=("hewn", 3)):
        """A column from its head at (x, y) down to its foot: capital and shaft in drums, or the shaft broken off short;
        wet: how many rows of its foot the water darkens."""
        ramp, step = ink
        self.cast(self.box(x - r, y - r, x + r + 1, y + r + 1), tall, .5)
        for k in range(tall):
            row = y + r + 1 + k
            joint = k % 6 == 5
            for j, dx in enumerate(range(-r, r + 1)):
                v = step + 1 if j == 0 else step - 1 if j == 2 * r else step
                self.dots((ramp, v - joint - (2 if k >= tall - wet else 0)), (x + dx, row))
        if whole:
            self.rows(x - r - 1, y - r, (ramp, step + 2), *[(0, 2 * r + 3)] * (2 * r + 1))
            self.rows(x - r - 1, y - r, (ramp, step + 3), (0, 2 * r + 2))
            self.rows(x - r - 1, y + r + 1, (ramp, step - 1), (0, 2 * r + 3))
            self.dots((ramp, step + 1), *[(x + r + 1, y - r + k) for k in range(1, 2 * r + 1)])
        else:
            self.rows(x - r, y - r + 1, (ramp, step + 2), (1, 2 * r - 1), *[(0, 2 * r + 1)] * (2 * r - 1))
            self.dots((ramp, step - 1), (x, y), (x + r, y + r - 1))
            self.dots((ramp, step + 3), (x - r + 1, y - r + 1))

    def drum(self, x, y, long, r=2, ink=("hewn", 3)):
        """A length of fallen shaft lying east and west."""
        ramp, step = ink
        for k in range(long):
            joint = k % 6 == 5 or k == 0
            self.dots((ramp, step + 2 - joint), (x + k, y))
            for j in range(1, 2 * r):
                self.dots((ramp, step - joint - (j > r)), (x + k, y + j))
            self.dots((ramp, 0), (x + k, y + 2 * r))
        self.rows(x + long, y + 1, (ramp, step - 2), *[(0, 1)] * (2 * r - 1))

    def arcade(self, x0, x1, top, rise=.25, tall=24, bay=20, pier=6, start=0, west=None, east=None):
        """An aqueduct running up to the east by so much a column: its channel between two copings, the wall under it carried
        on round arches we see the water through, the piers dark at the waterline. west, east: the edge of the last pier
        standing at an end that is broken off; the arch beyond it has fallen but for its haunch."""
        deck = (("hewn", 5), ("hewn", 1), ("crag", 1), ("crag", 1), ("hewn", 4), ("hewn", 2))
        R = (bay - pier) / 2
        for x in range(max(0, x0), min(self.w, x1)):
            t = int(round(top - (x - x0) * rise))
            u = (x - x0 + start) % bay
            off = u - pier - R + .5
            for r in range(len(deck) + tall):
                y = t + r
                if not 0 <= y < self.h:
                    continue
                ragged = 10 - r * .6 + (scatter(r // 2, 7) - .5) * 3
                if (east is not None and x - east > ragged) or (west is not None and west - x > ragged):
                    continue
                if r < len(deck):
                    ink = deck[r]
                    if r == 0 and scatter(x // 5, 3) > .8:
                        ink = ("hewn", 3)
                    if r in (2, 3) and scatter(x // 3, r) > .86:
                        ink = ("crag", 3)
                    self.dots(ink, (x, y))
                    continue
                f = r - len(deck)
                if u < pier:
                    v = 3 if u == 0 else 1 if u == pier - 1 else 2
                    if f % 6 == 5 and scatter(x // 4, f) < .7:
                        v -= 1
                    if f >= tall - 4:
                        v = 0
                    self.dots(("hewn", v), (x, y))
                    continue
                crown = 5 + R - np.sqrt(max(0, R * R - off * off))
                if f < crown - 1.2:
                    v = 2 - (f % 5 == 4 and scatter(x // 6, f // 5) < .7) - (f == 0)
                    self.dots(("hewn", v), (x, y))
                elif f < crown:
                    self.dots(("hewn", 3 if off < 0 else 2), (x, y))
                elif f < crown + 2 and f < 5 + R:
                    self.dots(("hewn", 0), (x, y))

    def bastion(self, cx, cy, r, tall, ink=("hewn", 2), cope=4, cut=7, bowl=False, salt=0):
        """A round bastion or tower with a flat head: its wall in courses, lit on the side toward the moon; its floor behind
        a ring of parapet; the fire's bowl in the middle if it carries one."""
        ramp, step = ink
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        disc = np.hypot(xx - cx, yy - cy) <= r
        self.cast(disc, tall, .5)
        wall = self.raised(disc, tall) & ~disc
        side = np.clip((xx - cx) / r, -1, 1)
        up = np.where(wall, yy - cy - np.sqrt(np.clip(r * r - (xx - cx) ** 2, 0, None)), 0).astype(int)
        joint = (up % 5 == 4) & (scatter(xx // 6, up // 5 + salt) < .7)
        v = np.where(side < -.5, step + 1, np.where(side < .4, step, step - 1)) - joint - (up >= tall - 2)
        for k in range(7):
            self.image[wall & (v == k)] = self.ink((ramp, k))
        ring = np.hypot(xx - cx, yy - cy)
        a = np.arctan2(yy - cy, xx - cx)
        self.image[disc] = self.ink((ramp, step))
        self.image[disc & (ring > r - 5) & (ring <= r - 3)] = self.ink((ramp, step - 1))
        cren = ((a * r / cut) % 1 < .3) if cut else np.zeros_like(disc)
        self.image[disc & (ring > r - 3)] = self.ink((ramp, cope))
        self.image[disc & (ring > r - 3) & cren] = self.ink((ramp, step))
        self.image[disc & (ring > r - 1.2) & ((-(xx - cx) * .74 - (yy - cy) * .67) / r > .3) & ~cren] = self.ink((ramp, cope + 1))
        if bowl:
            d = np.hypot(xx - cx + .5, (yy - cy + .5) * 1.15)
            self.put(disc & (ring <= r - 5) & (d < 8.5), ("scorch", 1))
            self.put(disc & (ring <= r - 5) & (d < 6.5), ("scorch", 2))
            self.put(d < 4.6, ("forged", 2))
            self.put(d < 3.2, ("scorch", 3))
            self.put((d < 4.6) & (d >= 3.2) & (xx < cx) & (yy < cy), ("forged", 4))
            self.mark(cx, cy, "fire")
        return disc

    def banner(self, x, y, tall=18, wide=5):
        """A banner of the Crown hung down a wall: its cloth in the colour that is the Crown's own, lit from within."""
        self.rows(x - 1, y - 1, ("forged", 4), (0, wide + 2))
        for k in range(tall):
            for j in range(wide):
                v = 3 if j == 0 else 1 if j == wide - 1 else 2
                if k >= tall - 2 and abs(j - wide // 2) < (k - tall + 3):
                    continue
                self.glow[y + k, x + j] = (*palette.rgb("violet", v + (k % 7 == 3 and j in (1, 2))), 255)
                self.image[y + k, x + j] = self.ink(("hewn", 0))

    def drumtower(self, cx, cy, r, tall, windows=(), stair=None, ink=("hewn", 2), salt=0):
        """A round tower. Its drum in courses that follow the curve, bound by two string courses, battered at the foot; lit
        windows by rooms: (how far east of the middle, how far under the rim, how tall); a stair that winds up round it:
        (east, under) at its foot and at its head; the head stands out on corbels behind its merlons, the fire's bowl on its floor."""
        ramp, step = ink
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        ring = np.hypot(xx - cx, yy - cy)
        disc, head = ring <= r, ring <= r + 2
        self.cast(head, tall, .55)
        arc = np.sqrt(np.clip(r * r - (xx - cx) ** 2, 0, None))
        wall = self.raised(disc, tall) & ~disc
        up = np.where(wall, yy - cy - arc, 0).astype(int)
        side = np.clip((xx - cx) / r, -1, 1)
        for k, wide in enumerate((1, 2)):
            foot = (np.abs(xx - cx) <= r + wide) & (yy >= cy + tall - 6 * (2 - k)) & (yy <= cy + tall + np.sqrt(np.clip((r + wide) ** 2 - (xx - cx) ** 2, 0, None)))
            self.image[foot & ~wall & ~disc] = self.ink((ramp, step - 1))
        course = up // 5
        joint = (up % 5 == 4) & (scatter(xx // 6, course + salt) < .78)
        upright = ((xx + (course % 2) * 4) % 8 == 0) & (up % 5 != 4) & (scatter(xx // 8, course * 3 + salt) < .34)
        v = np.where(side < -.84, step + 2, np.where(side < -.5, step + 1, np.where(side < .32, step, np.where(side < .8, step - 1, step - 2))))
        v = v - (joint | upright) - (up >= tall - 2)
        for band in (tall // 3, 2 * tall // 3):
            v = np.where(up == band, np.where(side < .32, step + 1, step), np.where(up == band + 1, step - 2, v))
        v = np.where(up < 3, step - 2, v)
        v = np.where((up == 2) & ((xx + salt) % 4 < 2), np.where(side < .2, step, step - 1), v)
        for k in range(7):
            self.image[wall & (np.clip(v, 0, 6) == k)] = self.ink((ramp, k))
        if stair:
            (ax, au), (bx, bu) = stair
            for n, x in enumerate(range(min(ax, bx), max(ax, bx) + 1)):
                t = (x - ax) / (bx - ax)
                y = int(round(cy + np.sqrt(max(0, r * r - x * x)) + au + (bu - au) * t))
                x_ = cx + x
                lit = x < r * .3
                self.dots((ramp, (step + 2 if lit else step + 1) - (n % 3 == 2)), (x_, y))
                self.dots((ramp, step if lit else step - 1), (x_, y + 1))
                self.dots((ramp, 0), (x_, y + 2), (x_, y + 3))
                if n % 7 == 3:
                    self.dots((ramp, 0), (x_, y + 4), (x_, y + 5))
        for dx, under, high in windows:
            x, y = cx + dx, int(round(cy + np.sqrt(max(0, r * r - dx * dx)) + under))
            if high > 5:
                self.rows(x - 1, y - 1, (ramp, 0), (1, 3), (0, 5))
                for k in range(high):
                    self.glow[y + k, x:x + 3] = (*palette.rgb("fire", 2 if k == 0 else 3 if k < 3 else 4), 255)
                self.rows(x - 1, y + high, (ramp, step + 2), (0, 5))
            else:
                self.window(x, y, high)
        band = self.raised(head, 3) & ~head
        self.image[band] = self.ink((ramp, step + 1))
        self.image[band & (side > .3)] = self.ink((ramp, step))
        low = band.copy()
        low[:-1] &= ~band[1:]
        self.image[low & ((xx + salt) % 4 < 2)] = self.ink((ramp, step - 2))
        a = np.arctan2(yy - cy, xx - cx)
        toward = (-(xx - cx) * .74 - (yy - cy) * .67) / (r + 2)
        self.image[head] = self.ink((ramp, step - 1))
        self.image[head & (ring > r - 3) & (ring <= r - 1)] = self.ink((ramp, step - 2))
        cren = (a * (r + 2) / 7) % 1 < .32
        self.image[head & (ring > r - 1)] = self.ink((ramp, step + 2))
        self.image[head & (ring > r - 1) & cren] = self.ink((ramp, step - 1))
        self.image[head & (ring > r + .8) & (toward > .25) & ~cren] = self.ink((ramp, step + 3))
        self.image[head & (ring > r - 1) & (toward < -.6) & ~cren] = self.ink((ramp, step + 1))
        d = np.hypot(xx - cx + .5, (yy - cy + .5) * 1.15)
        floor = head & (ring <= r - 3)
        self.put(floor & (d < 9.5), ("scorch", 1))
        self.put(floor & (d < 7.5), ("scorch", 2))
        self.put(d < 5.2, ("forged", 2))
        self.put(d < 3.6, ("scorch", 3))
        self.put((d < 5.2) & (d >= 3.6) & (xx < cx) & (yy < cy), ("forged", 4))
        self.mark(cx, cy, "fire")

    def awning(self, x, y, w, d, ramp, pale=2):
        """A stall: its cloth stretched over it in broad stripes, lit along the edges toward the moon, scalloped along the
        front; under the front edge the dark of the stall, and the lantern that hangs in it."""
        self.cast(self.box(x, y, x + w, y + d), 5, .7)
        yy, xx = np.mgrid[y:y + d, x:x + w]
        stripe = ((xx - x) // 4) % 2 == 1
        tone = np.where(stripe, pale - 2, pale - 1) + (yy == y) + ((xx == x) & (yy > y)) - (yy >= y + d - 2)
        self.tones(x, y, x + w, y + d, ramp, np.clip(tone, 0, 5))
        for k in range(3, w, 4):
            self.dots(("hewn", 0), (x + k, y + d - 1))
        self.rows(x, y + d, ("hewn", 0), (0, w), (0, w), (1, w - 2))
        self.dots(("forged", 4), (x, y + d), (x + w - 1, y + d))
        self.dots(("forged", 2), (x, y + d + 1), (x + w - 1, y + d + 1))
        self.glow[y + d, x + w // 2 - 1:x + w // 2 + 1] = (*palette.rgb("fire", 4), 255)
        self.glow[y + d + 1, x + w // 2 - 1:x + w // 2 + 1] = (*palette.rgb("fire", 2), 255)

    def tent(self, x, y, w=10, d=8, ramp="hewn"):
        """A soldiers' tent, its ridge east and west: the slope toward the moon, the slope away, the dark of its mouth."""
        self.cast(self.box(x, y, x + w, y + d), 5, .7)
        half = d // 2
        self.tones(x, y, x + w, y + half, ramp, np.full((half, w), 4))
        self.tones(x, y + half, x + w, y + d, ramp, np.full((d - half, w), 2))
        self.tones(x, y + half - 1, x + w, y + half, ramp, np.full((1, w), 5))
        self.tones(x, y + d - 1, x + w, y + d, ramp, np.full((1, w), 1))
        self.rows(x + w - 3, y + half + 1, (ramp, 0), (1, 1), (0, 3), (0, 3))
        self.dots((ramp, 3), (x, y), (x + w - 1, y))
        self.dots(("forged", 4), (x - 1, y + d), (x + w, y + d))

    def goods(self, x, y, kind):
        """What is set down in a yard: a crate, a barrel, a sack, a basket."""
        if kind == "crate":
            self.rows(x, y, ("iron", 3), (0, 5), (0, 5), (0, 5))
            self.rows(x, y, ("iron", 4), (0, 5))
            self.rows(x, y + 3, ("iron", 1), (0, 5), (0, 5))
            self.dots(("iron", 2), (x + 2, y + 1), (x + 2, y + 2))
            self.rows(x + 5, y + 2, ("hewn", 0), (0, 1), (0, 2), (0, 2))
        elif kind == "barrel":
            self.rows(x, y, ("hewn", 4), (1, 2), (0, 4), (0, 4))
            self.rows(x, y + 3, ("hewn", 2), (0, 4), (1, 2))
            self.dots(("hewn", 5), (x + 1, y))
            self.dots(("forged", 1), (x + 1, y + 1), (x + 2, y + 1))
            self.rows(x + 4, y + 2, ("hewn", 0), (0, 1), (0, 2))
        elif kind == "sack":
            self.rows(x, y, ("hewn", 4), (1, 3), (0, 5), (0, 5))
            self.rows(x, y + 3, ("hewn", 2), (0, 5))
            self.dots(("hewn", 5), (x + 1, y), (x + 2, y))
            self.dots(("hewn", 3), (x + 3, y + 1))
        else:
            self.rows(x, y, ("kelp", 2), (1, 2), (0, 4))
            self.rows(x, y + 2, ("kelp", 0), (0, 4))
            self.dots(("hewn", 5), (x + 1, y))

    def cart(self, x, y, load=None):
        """A two-wheeled cart, its shafts on the ground toward the west."""
        self.rows(x - 5, y + 1, ("hewn", 4), (0, 5))
        self.rows(x - 5, y + 3, ("hewn", 4), (0, 5))
        self.rows(x, y, ("iron", 3), (0, 8), (0, 8), (0, 8), (0, 8))
        self.rows(x, y, ("iron", 4), (0, 8))
        self.rows(x, y + 4, ("iron", 1), (0, 8))
        self.rows(x + 2, y + 5, ("forged", 0), (0, 4), (0, 4), (1, 2))
        self.dots(("forged", 4), (x + 2, y + 5), (x + 3, y + 6))
        self.rows(x + 8, y + 3, ("hewn", 0), (0, 2), (0, 3), (0, 3))
        if load:
            self.rows(x + 1, y - 1, load, (1, 5), (0, 6), (0, 6))
            self.dots((load[0], load[1] + 2), (x + 2, y - 1), (x + 3, y - 1))

    def shot(self, x, y):
        """Round shot stacked on its rack: three, two, one."""
        self.rows(x - 1, y + 6, ("hewn", 4), (0, 11))
        self.rows(x - 1, y + 7, ("hewn", 0), (0, 12), (1, 11))
        for row, count in enumerate((1, 2, 3)):
            for k in range(count):
                bx, by = x + 3 - row * 3 // 2 + k * 3, y + row * 2
                self.rows(bx, by, ("forged", 2), (0, 3), (0, 3))
                self.dots(("forged", 4), (bx, by))
                self.dots(("forged", 0), (bx + 2, by + 1), (bx + 1, by + 1))

    def skiff(self, x, y, turned=False):
        """A small boat from above, bow to the north, or lying east and west; it floats, so it is no land."""
        before = self.on.copy()
        if turned:
            self.rows(x, y, ("hewn", 4), (2, 8), (1, 10), (0, 11), (1, 10), (2, 8))
            self.rows(x + 2, y + 1, ("hewn", 1), (0, 8), (0, 8), (0, 8))
            self.rows(x, y + 3, ("hewn", 3), (1, 10), (2, 8))
            for k in (4, 7):
                self.rows(x + k, y + 1, ("hewn", 3), (0, 1), (0, 1), (0, 1))
            self.rows(x + 2, y + 5, ("crag", 0), (0, 8))
        else:
            self.rows(x, y, ("hewn", 4), (2, 1), (1, 3), (0, 5), (0, 5), (0, 5), (0, 5), (0, 5), (0, 5), (0, 5), (1, 3))
            self.rows(x + 1, y + 2, ("hewn", 1), (0, 3), (0, 3), (0, 3), (0, 3), (0, 3), (0, 3), (0, 3))
            self.rows(x + 4, y + 2, ("hewn", 3), (0, 1), (0, 1), (0, 1), (0, 1), (0, 1), (0, 1), (0, 1))
            self.rows(x + 1, y + 9, ("hewn", 3), (0, 3))
            for k in (4, 7):
                self.rows(x + 1, y + k, ("hewn", 3), (0, 3))
            self.rows(x + 5, y + 3, ("crag", 0), (0, 1), (0, 1), (0, 1), (0, 1), (0, 1), (0, 1))
        self.afloat |= self.on & ~before

    def rope(self, points, ink=("hewn", 4)):
        """A mooring rope: slack, so it shows only in stretches."""
        before = self.on.copy()
        self.line(points, ink, gaps=((.3, .42), (.7, .8)))
        self.afloat |= self.on & ~before

    def burnt(self, cx, cy, r, salt=0):
        """Where a fire has been on the flags: soot blown out away from it, the stone in the middle split and still warm."""
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        a = np.arctan2(yy - cy, xx - cx)
        d = np.hypot(xx - cx, (yy - cy) * 1.25)
        reach = r * (.62 + .38 * scatter(np.floor(a * 5.5), salt)) + (scatter(xx // 2, yy // 2 + salt) - .5) * 2.2
        self.darken(self.on & (d < reach) & (d >= reach * .55))
        self.darken(self.on & (d < reach * .55), 2)
        self.put(self.on & (d < r * .24), ("scorch", 0))
        self.put(self.on & (d < r * .24) & (scatter(xx // 2, yy + salt) > .7), ("scorch", 1))
        self.dots(("scorch", 3), (cx - 1, cy), (cx + 2, cy - 1))

    def needle(self, x, y, tall, base=4):
        """An obelisk standing on its plinth at (x, y): the face toward the moon, the face away, its point."""
        self.cast(self.box(x - 2, y - 2, x + 3, y + 3), tall, .55)
        self.block(x - base, y - base + 1, 2 * base + 1, base + 2, 3, ("hewn", 4), ("hewn", 1), ("hewn", 5))
        for k in range(tall):
            half = 2.6 * (1 - k / tall) + .4
            row = y - k
            for dx in range(-3, 4):
                if abs(dx) <= half:
                    self.dots(("hewn", 5 if dx < 0 else 3 if dx == 0 else 2), (x + dx, row))
        self.dots(("crag", 6), (x, y - tall), (x, y - tall + 1), (x - 1, y - tall + 3))

    def boatgate(self, x, y, wide=14, tall=18):
        """An arch a boat goes in under: the dark of the vault, a lamp far inside and its light on the water."""
        R = wide / 2
        for dx in range(wide):
            crown = R - np.sqrt(max(0, R * R - (dx - R + .5) ** 2))
            for k in range(tall):
                if k >= crown:
                    self.dots(("hewn", 0), (x + dx, y + k))
                elif k >= crown - 1.5:
                    self.dots(("hewn", 3 if dx < R else 2), (x + dx, y + k))
        cx = x + wide // 2
        for k, v in ((5, 4), (6, 3), (tall - 4, 3), (tall - 3, 2), (tall - 2, 2)):
            self.glow[y + k, cx - (1 if k > 6 else 0):cx + (2 if k > 6 else 1)] = (*palette.rgb("fire", v), 255)

    def paste(self, other, x, y):
        """Another sheet laid into this one; whatever in it burns goes to the glow."""
        h, w = other.image.shape[:2]
        on = other.image[..., 3] > 0
        hot = on & np.isin(other.image[..., :3].astype(int) @ np.array([65536, 256, 1]), [r * 65536 + g * 256 + b for r, g, b in palette.RAMPS["magma"]])
        self.image[y:y + h, x:x + w][on] = other.image[on]
        self.glow[y:y + h, x:x + w][hot] = other.image[hot]
        self.image[y:y + h, x:x + w][hot] = self.ink(("scorch", 1))
        lit = other.glow[..., 3] > 0
        self.glow[y:y + h, x:x + w][lit] = other.glow[lit]

    def chimney(self, x, y, lit=False):
        """A stack through a south slope: its cap, its face, its shade on the lead."""
        self.rows(x + 4, y + 2, ("forged", 1), (0, 2), (0, 3), (1, 3), (2, 2))
        self.rows(x, y, ("hewn", 4), (0, 4), (0, 4))
        self.rows(x, y + 2, ("hewn", 2), (0, 4), (0, 4), (0, 4), (0, 4))
        self.dots(("hewn", 0), (x + 1, y), (x + 2, y))
        self.dots(("hewn", 5), (x, y))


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
    s.tuft(48, 121, 4)
    # steps somebody cut, long ago: up the summit's cliff, across its low step, to the hearth of an old beacon
    s.stair(40, 102, 46, 116, C(4))
    s.line([(39, 103), (39, 115)], C(0))
    s.line([(46, 101), (46, 117)], C(0), skip=(6,))
    s.stair(46, 85, 51, 91, C(4))
    s.dots(C(5), (43, 99), (44, 96), (45, 93))
    s.block(55, 66, 9, 5, 3, C(5), C(1), C(6))
    s.rows(58, 67, C(0), (0, 3), (0, 3))
    s.dots(S(1), (59, 68))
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
    s.stair(33, 166, 38, 196, C(4))    # and down the west face to a landing the sea has nearly taken
    s.line([(32, 166), (32, 195)], C(0), skip=(9, 10, 21))
    s.line([(38, 167), (38, 196)], C(0), skip=(14, 15))
    s.rows(31, 196, C(4), (0, 9), (0, 9))
    s.rows(31, 198, C(1), (0, 9))
    s.dots(C(6), (31, 196), (32, 196))
    s.rows(38, 193, C(5), (0, 1), (0, 1), (0, 1))
    s.stair(38, 147, 43, 153, C(4))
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
    s.plane([(x + 3, y), (x + 3, y + 7), (x - 1, y + 10)], F(4))
    s.plane([(x + 3, y), (x + 3, y + 7), (x + 7, y + 10)], F(2))
    s.line([(x + 3, y), (x + 3, y + 7)], F(5))
    s.plane([(x - 1, y + 10), (x + 3, y + 7), (x + 7, y + 10)], H(2))
    s.plane([(x, y + 10), (x + 6, y + 10), (x + 6, y + 16), (x, y + 16)], H(2))
    s.line([(x - 1, y + 10), (x + 3, y + 7)], H(4))
    s.rows(x + 2, y + 11, M(3), (0, 3))
    s.rows(x + 2, y + 12, M(4), (0, 3), (0, 3), (0, 3))
    s.dots(M(5), (x + 3, y + 13))
    s.rows(x + 1, y + 15, H(4), (0, 5))
    s.rows(x, y + 16, H(1), (0, 7))
    s.rows(x, y + 17, H(3), (0, 7), (1, 5))
    s.rows(x + 2, y + 19, F(4), (0, 3))


def hall():
    """The roof of the hall on the west shore: lead, its ridge on the axis that points at the apse over the water. The north
    slope takes the moon, the south slope and the east hip lie in shade. A parapet with its coping and gutter runs round the
    eaves, a pier on each corner; a lantern stands on the ridge and its light falls on the lead under it; two dormers; and
    a hole where the lead has fallen in, the lit room showing between the rafters."""
    s = Sheet(70, 120)
    # slopes, rolls and drips
    s.plane([(0, 44), (44, 44), (59, 108), (0, 108)], F(3))
    s.plane([(0, 17), (59, 17), (44, 43), (0, 43)], F(4))
    s.plane([(59, 17), (59, 108), (44, 43)], F(2))
    for x in (8, 18, 28, 38):
        s.line([(x, 18), (x, 42)], F(3))
    s.line([(48, 18), (48, 35)], F(3))
    s.line([(9, 30), (17, 30)], F(3))
    s.line([(29, 26), (37, 26)], F(3))
    s.line([(39, 33), (46, 33)], F(3))
    for x in (13, 23, 33, 43):
        s.line([(x, 45), (x, 107)], F(4))
    s.line([(53, 84), (53, 107)], F(3))
    for x0, x1, y in ((1, 12, 74), (14, 22, 98), (24, 32, 82), (34, 42, 96), (44, 50, 72), (1, 12, 100), (24, 32, 62)):
        s.line([(x0, y), (x1, y)], F(4))
        s.line([(x0, y + 1), (x1, y + 1)], F(2))
    for x0, x1, y in ((50, 58, 34), (47, 58, 52), (51, 58, 70), (55, 58, 88)):
        s.line([(x0, y), (x1, y)], F(1))
    s.line([(0, 43), (44, 43)], F(5))
    s.line([(0, 44), (44, 44)], F(1))
    s.line([(44, 43), (59, 17)], F(5))
    s.line([(44, 44), (59, 108)], F(4))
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
    s.plane([(33, 40), (41, 50), (41, 60), (33, 52)], F(2))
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
    s.rows(15, 51, F(4), (0, 8), (0, 8), (0, 8), (0, 8), (1, 7), (1, 7), (3, 5))
    s.rows(24, 51, F(4), (0, 9), (0, 9), (0, 9), (0, 9), (0, 9), (0, 9), (0, 8), (0, 8), (0, 6), (1, 4))
    s.rows(34, 51, F(4), (0, 3), (0, 2), (0, 1))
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


def house(s, x0, y0, x1, y1, wall=16, east=12, windows=(), door=None, salt=0, stack=None, west=0):
    """A house under a lead roof, its south wall below the eaves with its lit windows; their light lies on the paving."""
    s.cast(s.box(x0, y0, x1, y1), wall + 6, .6)
    s.roof(x0, y0, x1, y1, east=east, west=west, salt=salt)
    s.courses(x0, y1 + 1, x1, y1 + wall, H(2), 5, 9, salt)
    s.tones(x0, y1 + 1, x1, y1 + 3, "hewn", np.array([[0] * (x1 - x0), [1] * (x1 - x0)]))
    s.tones(x1 - 1, y1 + 1, x1, y1 + wall, "hewn", np.full((wall, 1), 1))
    for x in windows:
        s.window(x, y1 + 6)
        s.mark(x, y1 + wall + 5, "pool")
    if door is not None:
        s.door(door, y1 + wall - 9)
    if stack is not None:
        s.chimney(*stack)


def gate_west():
    """The west side of the gate. A crag of its own, cut off from the shore north of it by a gut of water; on the crag a
    terrace with two guardhouses, held up on the south by a buttressed wall; behind its north edge and before its south
    wall the two towers that carry the gate's fires, the south one standing its whole height out of the rock with a gun
    platform at its side. The rock climbs west in steps on the north cape and falls to the sea in a ribbed cliff on the south."""
    s = Sheet(116, 580)
    s.crag([(0, 18), (14, 15), (28, 17), (40, 22), (50, 30), (56, 42), (59, 58), (61, 76), (59, 92), (61, 104), (66, 113), (74, 117), (90, 118), (97, 126), (100, 142), (98, 170),
            (102, 200), (100, 240), (103, 280), (101, 330), (104, 372), (102, 410), (106, 440), (105, 480), (100, 512), (90, 530), (78, 540), (64, 540), (50, 543), (36, 548), (20, 554),
            (8, 557), (0, 559)], 5, C(2), 61, wet=5, shade=0, lip=3, deep=1.8)
    # the north cape: it climbs to the north-west in three steps, their cliffs looking south-east
    s.keep()
    s.crag([(0, 196), (58, 196), (58, 112), (52, 104), (55, 92), (49, 84), (52, 72), (46, 62), (47, 50), (40, 42), (36, 32), (26, 28), (14, 24), (0, 26)], 8, C(3), 62)
    s.crag([(0, 150), (7, 149), (11, 141), (19, 140), (23, 131), (30, 129), (33, 119), (40, 116), (42, 105), (48, 101), (49, 90), (54, 84), (53, 72), (56, 64), (54, 54), (56, 20), (0, 20)],
           16, C(4), 63, deep=1.0)
    s.crag([(0, 96), (6, 95), (10, 88), (17, 87), (20, 78), (27, 76), (29, 66), (35, 63), (36, 52), (41, 46), (40, 36), (43, 30), (43, 14), (0, 14)], 16, C(4), 64, lip=6, deep=1.0)
    s.riser([(0, 50), (8, 52), (13, 45), (21, 46), (25, 38), (33, 36)], C(3), C(5), gaps=((.2, .3), (.62, .72)))
    s.riser([(0, 74), (6, 75), (10, 68), (15, 68)], C(3), C(5), gaps=((.4, .55),))
    s.riser([(0, 128), (8, 129), (12, 122), (20, 121), (24, 113)], C(3), C(5), gaps=((.15, .25), (.6, .7)))
    s.riser([(35, 99), (39, 93), (45, 89), (46, 81)], C(3), C(5), gaps=((.35, .5),))
    s.riser([(4, 183), (14, 181), (20, 175), (30, 174), (36, 168)], C(2), C(4), gaps=((.25, .38), (.7, .8)))
    s.riser([(40, 150), (47, 146), (50, 138), (56, 136)], C(2), C(4), gaps=((.4, .55),))
    for line in ([(6, 28), (9, 38), (8, 44)], [(18, 30), (20, 40)], [(30, 44), (31, 54)], [(4, 104), (8, 112)], [(28, 92), (30, 102)], [(48, 66), (50, 76)], [(12, 164), (16, 172)], [(46, 160), (48, 172)]):
        s.line(line, C(3), skip=(4, 5))
    for x, y, w, ink in ((3, 114, 3, 4), (9, 108, 2, 3), (15, 105, 4, 4), (22, 96, 2, 3), (27, 88, 3, 4), (32, 82, 2, 3), (38, 70, 3, 3), (5, 168, 3, 3), (13, 162, 2, 4), (25, 152, 4, 3),
                         (35, 140, 2, 3), (43, 126, 3, 4), (51, 112, 2, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.block(20, 160, 6, 3, 2, C(4), C(1), C(5))
    s.plane([(3, 58), (10, 56), (13, 62), (7, 66), (2, 64)], K(1), salt=68, deep=.7, run=3)
    s.rows(4, 59, K(2), (0, 4), (1, 4))
    s.plane([(30, 108), (35, 104), (38, 110), (34, 114)], K(1), salt=69, deep=.7, run=3)
    s.dots(K(2), (32, 108), (34, 110))
    s.rows(38, 32, C(6), (0, 2), (0, 3), (1, 2))
    s.line([(39, 35), (39, 44)], C(6), skip=(2, 3, 6))
    s.dots(C(6), (22, 60), (30, 50), (52, 60))
    s.free()
    # the south cape: a sea cliff under the wall, the tower on its brow
    s.keep(s.on & (np.mgrid[0:580, 0:116][0] > 400))
    s.crag([(0, 520), (8, 522), (13, 514), (22, 515), (27, 506), (36, 507), (41, 498), (50, 499), (55, 494), (64, 497), (70, 505), (78, 503), (84, 494), (90, 491), (93, 480), (97, 470),
            (95, 458), (99, 446), (96, 432), (98, 418), (96, 404), (0, 404)], 30, C(3), 65, deep=1.0)
    s.crag([(0, 478), (7, 479), (11, 471), (19, 472), (23, 463), (30, 462), (33, 452), (31, 440), (35, 430), (33, 418), (30, 406), (0, 406)], 14, C(4), 66, deep=1.0)
    s.free()
    s.keep(s.on & (np.mgrid[0:580, 0:116][0] > 406))
    s.riser([(0, 440), (8, 442), (13, 436), (22, 437), (26, 430)], C(3), C(5), gaps=((.2, .3), (.62, .72)))
    s.riser([(40, 476), (48, 478), (52, 472), (58, 472)], C(2), C(4), gaps=((.4, .52),))
    s.riser([(52, 460), (58, 458), (66, 462)], C(2), C(4), gaps=((.3, .45),))
    s.riser([(88, 440), (92, 446), (90, 456)], C(2), C(4))
    for line in ([(6, 414), (9, 424), (8, 430)], [(18, 446), (21, 456)], [(46, 484), (48, 494)], [(72, 488), (74, 498)], [(90, 412), (92, 424)]):
        s.line(line, C(2), skip=(4, 5))
    for x, y, w, ink in ((3, 496, 3, 4), (10, 490, 2, 3), (16, 488, 4, 4), (23, 482, 2, 3), (30, 470, 3, 4), (36, 458, 2, 3), (38, 446, 3, 3), (50, 486, 3, 3), (90, 470, 3, 3), (94, 428, 2, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.plane([(4, 452), (11, 450), (15, 456), (9, 460), (3, 458)], K(1), salt=70, deep=.7, run=3)
    s.rows(5, 453, K(2), (0, 4), (1, 4))
    s.dots(C(6), (12, 474), (24, 466), (60, 496), (80, 500))
    s.free()
    # the terrace, its south wall, what stands on it
    s.terrace(0, 200, 84, 370, wall=36, sides="nes", salt=3)
    s.paving(63, 204, 70, 366, H(4), 7, 5)
    s.paving(4, 280, 80, 286, H(4), 7, 6)
    for x in (10, 32, 52):
        s.buttress(x, 372, 406)
    s.door(42, 397)
    house(s, 0, 206, 42, 246, windows=(14, 30), door=21, salt=1, stack=(26, 228))
    house(s, 0, 294, 36, 338, windows=(12, 26), salt=2)
    s.lamp(75, 226)
    s.lamp(75, 346)
    s.tower(61, 87, 113, 61, salt=1)
    s.stair(42, 406, 48, 430, H(2))
    s.terrace(40, 430, 61, 446, wall=14, sides="sw", cut=7, salt=7)
    s.tower(61, 87, 399, 60, salt=2)
    # where the parapet has gone over the edge, and what lies on the shelf under the east wall
    s.paving(81, 300, 84, 315, H(3), 13, 3)
    s.dots(H(1), (81, 299), (82, 299), (83, 299), (81, 315), (82, 315))
    s.dots(H(5), (82, 316), (83, 298))
    for x, y, w, ink in ((87, 306, 4, 3), (93, 311, 3, 2), (89, 318, 2, 3), (96, 322, 3, 2), (86, 326, 3, 3), (91, 250, 3, 2), (95, 214, 2, 2), (88, 380, 3, 2), (94, 396, 4, 3), (97, 160, 2, 3),
                         (92, 136, 3, 2)):
        s.stone(x, y, w, H(ink) if 300 < y < 330 else C(ink), C(0))
    for x, y, w in ((2, 562, 5), (16, 558, 6), (30, 553, 5), (44, 548, 6), (58, 544, 5), (72, 545, 6), (86, 536, 5), (97, 518, 5), (103, 486, 4), (103, 446, 4), (100, 350, 4), (101, 262, 4),
                    (99, 176, 4), (95, 128, 5), (60, 96, 4), (58, 52, 4), (46, 28, 5), (22, 18, 6), (101, 552, 5)):
        s.tuft(x, y, w)
    # the rock that stands off the cape
    s.crag([(98, 534), (103, 530), (109, 532), (112, 538), (110, 546), (104, 549), (99, 545)], 9, C(3), 67, wet=3, deep=.8, run=3)
    return s


def gate_east():
    """The east side of the gate, on a crag of its own that climbs to the north-east, so that its cliffs look south-west
    and take what light there is. The terrace carries the magazine under its great lead dome and a lesser dome beside it;
    the two towers stand toward the channel as their twins do, the south one with its gun platform."""
    s = Sheet(110, 610)
    row = np.mgrid[0:610, 0:110][0]
    s.crag([(110, 14), (92, 13), (78, 16), (68, 22), (62, 34), (60, 50), (54, 63), (47, 71), (45, 86), (45, 104), (41, 113), (22, 116), (14, 120), (9, 132), (8, 160), (10, 200), (7, 240),
            (9, 290), (6, 340), (8, 380), (6, 420), (9, 450), (7, 480), (12, 504), (16, 520), (24, 534), (36, 544), (58, 548), (68, 556), (74, 566), (84, 574), (96, 580), (110, 584)],
           5, C(2), 71, wet=5, shade=0, lip=3, deep=1.5)
    s.keep()
    s.crag([(50, 196), (52, 150), (49, 120), (52, 104), (49, 90), (53, 76), (59, 66), (63, 52), (65, 38), (71, 26), (82, 20), (110, 18), (110, 196)], 8, C(3), 72)
    s.crag([(52, 96), (57, 100), (60, 110), (67, 113), (71, 124), (79, 127), (83, 138), (91, 141), (95, 152), (103, 155), (110, 164), (110, 14), (58, 14)], 16, C(4), 73, deep=1.0)
    s.crag([(64, 30), (69, 34), (71, 44), (77, 47), (80, 58), (87, 60), (91, 72), (99, 75), (103, 88), (110, 92), (110, 14), (66, 14)], 16, C(4), 74, lip=6, deep=1.0)
    s.riser([(76, 30), (84, 28), (90, 34), (98, 33), (104, 40)], C(3), C(5), gaps=((.2, .3), (.62, .72)))
    s.riser([(92, 52), (98, 56), (104, 55), (110, 60)], C(3), C(5), gaps=((.4, .55),))
    s.riser([(66, 84), (72, 90), (80, 89), (86, 96), (94, 98)], C(3), C(5), gaps=((.15, .25), (.6, .7)))
    s.riser([(100, 112), (106, 118), (110, 117)], C(3), C(5))
    s.riser([(58, 150), (64, 158), (74, 157), (80, 164), (90, 166)], C(2), C(4), gaps=((.25, .38), (.7, .8)))
    s.riser([(96, 178), (102, 184), (110, 183)], C(2), C(4))
    for line in ([(74, 22), (76, 30)], [(88, 40), (90, 50)], [(104, 62), (106, 72)], [(74, 98), (77, 106)], [(98, 122), (100, 132)], [(60, 124), (62, 134)], [(70, 172), (73, 182)]):
        s.line(line, C(3), skip=(4, 5))
    for x, y, w, ink in ((66, 52, 3, 4), (73, 66, 2, 3), (82, 79, 4, 4), (93, 93, 2, 3), (104, 108, 3, 4), (54, 116, 3, 3), (62, 130, 2, 4), (73, 144, 4, 3), (85, 158, 2, 3), (97, 172, 3, 4),
                         (105, 178, 2, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.block(88, 176, 6, 3, 2, C(4), C(1), C(5))
    s.plane([(96, 24), (103, 22), (106, 28), (100, 32), (95, 30)], K(1), salt=75, deep=.7, run=3)
    s.rows(97, 25, K(2), (0, 4), (1, 4))
    s.plane([(60, 162), (65, 158), (68, 164), (64, 168)], K(1), salt=76, deep=.7, run=3)
    s.dots(K(2), (62, 162), (64, 164))
    s.rows(66, 32, C(6), (0, 2), (0, 3), (1, 2))
    s.line([(67, 35), (67, 44)], C(6), skip=(2, 3, 6))
    s.dots(C(6), (84, 70), (100, 96), (58, 108))
    s.free()
    s.keep(s.on & (row > 400))
    s.crag([(10, 404), (12, 420), (9, 434), (13, 448), (11, 462), (16, 474), (20, 486), (30, 492), (38, 500), (50, 503), (58, 512), (70, 515), (78, 524), (90, 527), (98, 536), (110, 538),
            (110, 404)], 30, C(3), 77, deep=1.0)
    s.crag([(60, 406), (64, 418), (62, 430), (68, 440), (72, 452), (80, 455), (86, 466), (96, 469), (102, 480), (110, 482), (110, 406)], 14, C(4), 78, deep=1.0)
    s.free()
    s.keep(s.on & (row > 406))
    s.riser([(74, 426), (82, 430), (90, 428), (96, 434), (104, 433)], C(3), C(5), gaps=((.2, .3), (.62, .72)))
    s.riser([(24, 470), (30, 476), (40, 476), (46, 482)], C(2), C(4), gaps=((.4, .52),))
    s.riser([(78, 500), (86, 506), (94, 505), (100, 512)], C(2), C(4), gaps=((.3, .45),))
    for line in ([(92, 412), (95, 422)], [(16, 440), (18, 452)], [(52, 486), (54, 496)], [(100, 498), (103, 508)]):
        s.line(line, C(2), skip=(4, 5))
    for x, y, w, ink in ((62, 446, 3, 4), (69, 458, 2, 3), (76, 471, 4, 4), (88, 482, 2, 3), (100, 494, 3, 4), (16, 458, 3, 3), (56, 494, 2, 3), (20, 420, 3, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.plane([(92, 440), (99, 438), (103, 444), (97, 448), (91, 446)], K(1), salt=79, deep=.7, run=3)
    s.rows(93, 441, K(2), (0, 4), (1, 4))
    s.dots(C(6), (84, 440), (40, 490), (66, 506))
    s.free()
    s.terrace(28, 200, 110, 370, wall=36, sides="nws", salt=4)
    s.paving(42, 204, 49, 366, H(4), 7, 8)
    s.paving(32, 302, 106, 308, H(4), 7, 9)
    for x in (56, 78, 100):
        s.buttress(x, 372, 406)
    s.dome(82, 250, 24, 12)
    s.dome(80, 338, 11, 8, 6, salt=3)
    s.lamp(37, 226)
    s.lamp(37, 346)
    s.tower(23, 49, 113, 61, salt=3)
    s.terrace(49, 430, 71, 446, wall=14, sides="se", cut=7, salt=8)
    s.tower(23, 49, 399, 60, salt=4)
    for x, y, w in ((14, 124, 5), (8, 168, 4), (8, 250, 4), (6, 330, 4), (6, 400, 4), (8, 470, 4), (14, 522, 5), (28, 540, 6), (46, 550, 5), (62, 556, 5), (76, 572, 6), (92, 582, 5),
                    (62, 30, 4), (56, 62, 4), (46, 92, 4), (84, 16, 6)):
        s.tuft(x, y, w)
    return s


def lake_west():
    """The lake's west shore: rock that climbs west in three steps, and on its low shelf by the water what is left of a
    stoa, a paved floor with its row of columns, two of them broken short and one lying in the shallows."""
    s = Sheet(76, 300)
    s.crag([(0, 14), (10, 12), (20, 16), (26, 24), (24, 34), (32, 38), (42, 44), (47, 56), (44, 68), (36, 74), (34, 84), (40, 92), (50, 96), (53, 106), (50, 114), (60, 118), (69, 126),
            (70, 140), (66, 150), (58, 156), (56, 166), (52, 174), (44, 178), (38, 188), (40, 200), (44, 208), (42, 220), (36, 226), (34, 238), (39, 247), (42, 259), (50, 267), (57, 273),
            (56, 282), (48, 288), (36, 286), (28, 292), (14, 290), (0, 294)], 4, C(2), 81, wet=4, shade=0, lip=3, deep=1.2)
    s.keep()
    s.crag([(0, 20), (9, 18), (17, 22), (21, 29), (20, 38), (29, 43), (38, 48), (42, 58), (39, 66), (31, 71), (29, 84), (36, 95), (46, 100), (48, 108), (46, 116), (56, 121), (64, 129),
            (64, 140), (60, 147), (53, 152), (52, 164), (48, 170), (40, 174), (33, 186), (35, 200), (39, 209), (37, 218), (31, 224), (29, 238), (34, 248), (38, 259), (45, 266), (51, 273),
            (50, 279), (44, 282), (34, 279), (26, 285), (14, 283), (0, 286)], 8, C(3), 82, deep=1.0)
    s.crag([(0, 240), (6, 239), (10, 231), (17, 230), (20, 221), (25, 219), (27, 208), (26, 196), (30, 186), (29, 176), (36, 170), (44, 165), (46, 156), (44, 146), (40, 138), (41, 126),
            (38, 116), (40, 104), (33, 98), (26, 92), (24, 80), (27, 70), (34, 64), (36, 56), (32, 50), (24, 46), (15, 42), (14, 32), (12, 26), (0, 24)], 16, C(4), 83, deep=1.0)
    s.crag([(0, 154), (6, 153), (10, 145), (16, 143), (19, 133), (25, 130), (27, 119), (31, 112), (29, 102), (22, 98), (18, 88), (20, 76), (16, 66), (10, 60), (8, 48), (0, 44)], 16, C(4), 84,
           lip=6, deep=1.0)
    s.riser([(0, 80), (8, 82), (13, 75), (21, 76), (25, 68), (30, 66)], C(3), C(5), gaps=((.2, .3), (.62, .72)))
    s.riser([(0, 196), (8, 197), (12, 190), (20, 189), (24, 181)], C(3), C(5), gaps=((.15, .25), (.6, .7)))
    s.riser([(4, 268), (14, 266), (20, 260), (30, 259)], C(2), C(4), gaps=((.25, .38), (.7, .8)))
    for line in ([(6, 44), (9, 54), (8, 60)], [(18, 50), (20, 60)], [(4, 172), (8, 180)], [(28, 150), (30, 160)], [(12, 250), (16, 258)], [(36, 220), (38, 232)]):
        s.line(line, C(3), skip=(4, 5))
    for x, y, w, ink in ((3, 168, 3, 4), (9, 160, 2, 3), (15, 157, 4, 4), (22, 147, 2, 3), (28, 134, 3, 4), (5, 254, 3, 3), (13, 246, 2, 4), (24, 234, 4, 3), (31, 220, 2, 3), (37, 204, 3, 4)):
        s.stone(x, y, w, C(ink), C(1))
    s.plane([(3, 100), (10, 98), (13, 104), (7, 108), (2, 106)], K(1), salt=85, deep=.7, run=3)
    s.rows(4, 101, K(2), (0, 4), (1, 4))
    s.rows(30, 50, C(6), (0, 2), (0, 3), (1, 2))
    s.dots(C(6), (22, 96), (12, 60), (38, 172))
    s.free()
    # the stoa
    s.terrace(44, 124, 70, 146, wall=5, sides="", salt=5)
    s.tones(44, 124, 70, 125, "hewn", np.full((1, 26), 4))
    for x, tall, whole in ((49, 18, True), (57, 8, False), (65, 18, True)):
        s.column(x, 141 - tall, tall, 3, whole)
    s.column(52, 104, 10, 3, False)
    s.stone(60, 132, 3, H(4), H(1))
    s.drum(55, 152, 13, 3)
    s.block(69, 134, 4, 3, 2, H(4), H(1), H(5))
    for x, y, w in ((30, 22, 5), (44, 48, 4), (50, 92, 4), (66, 126, 4), (64, 156, 4), (50, 184, 4), (42, 232, 4), (50, 278, 5), (30, 294, 6), (8, 296, 5)):
        s.tuft(x, y, w)
    return s


def lake_east():
    """The lake's east shore, most of it beyond the edge of what we see: rock climbing east, and standing out of it toward
    the water the south flank of a temple, its lead roof over a row of columns on three steps. Columns of the colonnade
    that led out to it still stand in the lake, and lengths of fallen shaft lie on plinths between them."""
    s = Sheet(126, 410)
    s.crag([(126, 18), (114, 16), (104, 22), (98, 34), (102, 46), (108, 52), (104, 62), (96, 70), (90, 84), (92, 98), (98, 104), (96, 116), (88, 126), (84, 142), (88, 156), (94, 162),
            (92, 174), (86, 184), (88, 198), (96, 206), (104, 212), (106, 226), (100, 236), (96, 250), (94, 330), (102, 340), (108, 344), (106, 356), (100, 364), (104, 376), (112, 384),
            (120, 394), (126, 398)], 4, C(2), 86, wet=4, shade=0, lip=3, deep=1.2)
    s.keep()
    s.crag([(126, 24), (116, 22), (108, 28), (103, 37), (106, 46), (112, 54), (108, 64), (101, 73), (96, 86), (97, 97), (103, 104), (101, 117), (94, 128), (90, 142), (93, 154), (99, 161),
            (97, 174), (92, 185), (93, 196), (100, 203), (108, 210), (110, 226), (105, 237), (103, 250), (106, 262), (106, 330), (112, 342), (110, 356), (106, 364), (109, 374), (116, 382),
            (126, 390)], 8, C(3), 87, deep=1.0)
    s.crag([(98, 100), (103, 104), (105, 114), (111, 117), (114, 128), (120, 131), (126, 140), (126, 24), (118, 26), (112, 32), (108, 40), (112, 52), (110, 64), (104, 76), (100, 88)],
           16, C(4), 88, deep=1.0)
    s.crag([(96, 176), (101, 180), (104, 190), (111, 193), (115, 204), (122, 207), (126, 214), (126, 160), (118, 156), (110, 160), (102, 164)], 12, C(4), 89, deep=1.0)
    s.riser([(108, 60), (114, 66), (120, 65), (126, 70)], C(3), C(5), gaps=((.4, .55),))
    s.riser([(110, 150), (116, 156), (126, 155)], C(3), C(5))
    for x, y, w, ink in ((100, 122, 3, 4), (108, 136, 2, 3), (116, 148, 4, 4), (98, 196, 3, 3), (108, 212, 2, 4), (118, 224, 3, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.rows(110, 36, C(6), (0, 2), (0, 3), (1, 2))
    s.dots(C(6), (114, 90), (104, 160))
    s.free()
    # the temple: its steps, the row of columns before the dark of the porch, the roof over them
    for k in range(3):
        s.tones(98 - 2 * k, 322 + 2 * k, 126, 324 + 2 * k, "hewn", np.array([[4] * 40, [2] * 40]))
    s.tones(100, 302, 126, 322, "hewn", np.full((20, 26), 0))
    s.cast(s.box(100, 252, 126, 304), 20, .5)
    s.roof(100, 252, 126, 304, ridge=276, west=10, salt=4)
    s.tones(100, 304, 126, 306, "hewn", np.array([[4] * 26, [1] * 26]))
    for x in (104, 113, 122):
        s.column(x, 308, 12, 3, False)
        s.rows(x - 4, 306, H(4), (0, 9), (0, 9))
    # the colonnade in the lake
    for x, y, tall, whole in ((88, 232, 18, True), (66, 246, 9, False), (40, 222, 18, True), (28, 190, 18, True), (62, 196, 10, False), (20, 100, 18, True), (44, 84, 9, False),
                              (80, 320, 18, True)):
        s.column(x, y, tall, 3, whole, wet=3)
    s.block(48, 236, 9, 6, 4, H(4), H(1), H(5))
    s.block(30, 118, 9, 6, 4, H(3), H(1), H(4))
    s.block(70, 206, 9, 6, 4, H(4), H(1), H(5))
    s.drum(50, 258, 12, 3)
    s.drum(20, 212, 10, 3)
    for x, y, w in ((104, 28, 5), (96, 60, 4), (88, 100, 4), (86, 152, 4), (86, 202, 4), (100, 236, 4), (100, 334, 4), (106, 370, 4), (116, 396, 5)):
        s.tuft(x, y, w)
    return s


def aqueduct_west():
    """The aqueduct's west end. It comes off the rock along a low shelf, between a knoll to the north and a higher one to
    the south, and strides out over the lake on its arches until the span the ships pass through, which has fallen."""
    s = Sheet(116, 212)
    s.crag([(0, 4), (12, 2), (24, 6), (32, 14), (36, 24), (34, 34), (40, 44), (46, 58), (50, 74), (47, 90), (40, 98), (42, 110), (48, 120), (46, 134), (38, 142), (30, 150), (32, 164),
            (26, 176), (16, 182), (8, 192), (0, 196)], 4, C(2), 91, wet=4, shade=0, lip=3, deep=1.2)
    s.keep()
    s.crag([(0, 10), (11, 8), (22, 12), (28, 19), (31, 28), (30, 38), (36, 47), (41, 60), (45, 75), (42, 87), (35, 94), (37, 108), (43, 119), (41, 131), (34, 138), (26, 145), (27, 160),
            (22, 171), (13, 177), (6, 186), (0, 188)], 8, C(3), 92, deep=1.0)
    s.crag([(0, 30), (7, 29), (12, 23), (18, 22), (20, 15), (16, 11), (8, 10), (0, 12)], 9, C(4), 93, lip=6, deep=.8)
    s.free()
    s.cast(s.area([(0, 42), (116, 13), (116, 19), (0, 48)]), 24, .5)
    s.arcade(0, 116, 42, start=0, east=105)
    s.keep(s.on & ~s.box(0, 0, 116, 78))
    s.crag([(0, 152), (6, 151), (10, 143), (17, 142), (20, 133), (25, 131), (27, 120), (26, 108), (30, 98), (29, 90), (24, 85), (16, 87), (8, 83), (0, 85)], 16, C(4), 94, deep=1.0)
    s.riser([(0, 118), (8, 120), (13, 113), (20, 113)], C(3), C(5), gaps=((.4, .55),))
    s.riser([(4, 172), (12, 170), (18, 164), (24, 163)], C(2), C(4), gaps=((.3, .42),))
    for line in ([(6, 94), (9, 104)], [(16, 124), (18, 134)], [(34, 104), (36, 114)], [(30, 60), (33, 70)]):
        s.line(line, C(3), skip=(4, 5))
    for x, y, w, ink in ((3, 170, 3, 4), (10, 163, 2, 3), (16, 160, 4, 4), (23, 151, 2, 3), (29, 138, 3, 4), (36, 78, 3, 3), (40, 86, 2, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.plane([(5, 100), (12, 98), (15, 104), (9, 108), (4, 106)], K(1), salt=95, deep=.7, run=3)
    s.rows(6, 101, K(2), (0, 4), (1, 4))
    s.dots(C(6), (22, 94), (14, 136))
    s.free()
    s.block(108, 52, 6, 4, 2, H(4), H(1), H(5))
    s.stone(100, 58, 3, H(3), H(0))
    for x, y, w in ((26, 8, 5), (38, 44, 4), (48, 76, 4), (42, 100, 4), (46, 122, 4), (32, 152, 4), (26, 178, 5), (8, 194, 5)):
        s.tuft(x, y, w)
    return s


def aqueduct_east():
    """The aqueduct beyond the fallen span, going on over the lake toward the forge."""
    s = Sheet(123, 74)
    s.cast(s.area([(0, 39), (123, 8), (123, 14), (0, 45)]), 24, .5)
    s.arcade(0, 123, 39, start=10, west=10)
    s.block(2, 66, 6, 4, 2, H(4), H(1), H(5))
    return s


def forge_east():
    """The forge: the mountain on the east shore, climbing east in four great steps whose cliffs look south-west. The lava
    wells up in a pit on the highest of them and runs down the mountain's whole length, over each cliff in turn and at
    last over the shore into the sea. North of the pit the mountain goes on up in two steps more."""
    s = Sheet(146, 780)
    s.crag([(146, 8), (130, 6), (118, 12), (110, 22), (112, 34), (104, 42), (100, 54), (104, 66), (96, 76), (84, 82), (74, 90), (66, 102), (60, 116), (64, 130), (58, 142), (60, 156),
            (66, 164), (62, 176), (52, 184), (44, 196), (42, 212), (48, 224), (46, 240), (40, 252), (42, 274), (35, 288), (32, 310), (36, 330), (32, 352), (30, 372), (29, 392), (28, 414),
            (27, 430), (16, 440), (8, 460), (12, 476), (6, 490), (4, 520), (10, 548), (14, 566), (20, 580), (24, 596), (28, 608), (36, 616), (50, 621), (58, 630), (64, 646), (72, 660),
            (86, 670), (98, 677), (102, 690), (106, 706), (114, 716), (126, 722), (138, 726), (146, 728)], 4, C(2), 101, wet=4, shade=0, lip=3, deep=1.2)
    s.keep()
    s.crag([(146, 14), (131, 12), (121, 17), (115, 25), (117, 35), (109, 45), (105, 54), (109, 66), (100, 80), (87, 87), (78, 94), (71, 104), (65, 117), (69, 130), (63, 143), (65, 155),
            (71, 164), (66, 179), (56, 188), (49, 198), (47, 212), (53, 224), (51, 241), (45, 253), (47, 275), (40, 290), (37, 310), (41, 330), (37, 352), (35, 372), (34, 392), (33, 414),
            (31, 432), (21, 443), (13, 461), (17, 476), (11, 491), (9, 520), (15, 546), (19, 563), (25, 577), (29, 593), (33, 604), (40, 611), (51, 615), (60, 626), (68, 642), (76, 654),
            (89, 663), (102, 671), (107, 687), (111, 702), (118, 711), (128, 716), (146, 721)], 8, C(3), 102, deep=1.0)
    north = [(146, 0), (0, 0)]
    for rim, top, salt, lip in (([(14, 548), (24, 552), (30, 566), (44, 568), (54, 562), (62, 572), (66, 584), (78, 585), (88, 590), (94, 602), (108, 604), (118, 598), (128, 608), (134, 620),
                                  (146, 628)], 4, 103, 5),
                                ([(10, 450), (20, 456), (26, 470), (38, 474), (48, 468), (56, 480), (54, 494), (62, 500), (74, 504), (82, 516), (96, 520), (104, 512), (116, 520), (124, 534),
                                  (138, 538), (146, 550)], 3, 104, 5),
                                ([(30, 372), (40, 376), (48, 388), (46, 400), (58, 408), (72, 404), (84, 410), (92, 422), (104, 426), (114, 420), (124, 428), (134, 430), (146, 440)], 4, 105, 5),
                                ([(36, 300), (46, 312), (50, 326), (60, 330), (68, 328), (76, 335), (84, 340), (88, 352), (98, 356), (110, 352), (120, 360), (128, 372), (140, 374), (146, 382)],
                                 3, 106, 5),
                                ([(56, 148), (64, 152), (70, 166), (84, 168), (92, 160), (102, 170), (106, 184), (118, 188), (128, 182), (138, 194), (146, 210)], 4, 107, 5),
                                ([(72, 54), (80, 58), (86, 72), (98, 74), (108, 68), (116, 80), (120, 92), (132, 94), (146, 104)], 4, 108, 6)):
        s.crag([(0, rim[0][1])] + rim + north, 16, C(top), salt, lip=lip, deep=1.3, run=4)
    # the pit and the lava's way down
    s.crag([(92, 276), (98, 266), (110, 262), (124, 264), (134, 272), (136, 284), (128, 294), (114, 298), (100, 294)], 5, C(4), 109, deep=.8, run=3)
    s.pool(114, 279, 17, 10, 5)
    s.lava([(115, 291), (117, 306), (98, 324), (82, 332), (77, 334)], 5, 1)
    s.fall(76, 335, 351)
    s.lava([(75, 352), (68, 377), (88, 395), (118, 419), (123, 427)], 5, 2)
    s.fall(124, 428, 444)
    s.lava([(125, 445), (106, 467), (76, 479), (65, 497)], 5, 3)
    s.fall(63, 499, 515)
    s.lava([(61, 516), (68, 544), (86, 566), (80, 582)], 5, 4)
    s.fall(79, 585, 601)
    s.lava([(77, 602), (64, 612), (52, 619)], 5, 5)
    s.free()
    s.fall(50, 620, 628)
    s.keep()
    s.crack([(96, 262), (86, 250), (84, 236), (74, 224)], 1)
    s.crack([(132, 262), (140, 248), (138, 232)], 2)
    s.crack([(100, 130), (110, 142), (108, 158), (118, 170)], 3)
    s.crack([(40, 480), (30, 492), (32, 506), (22, 516)], 4)
    s.crack([(110, 560), (122, 572), (120, 586)], 5)
    # steps, stones under the cliffs, what grows away from the heat
    s.riser([(88, 26), (96, 32), (106, 31), (114, 38), (124, 40)], C(3), C(5), gaps=((.2, .3), (.62, .72)))
    s.riser([(66, 108), (74, 114), (84, 113), (92, 120)], C(3), C(5), gaps=((.4, .55),))
    s.riser([(120, 128), (128, 134), (138, 133), (146, 140)], C(3), C(5), gaps=((.3, .42),))
    s.riser([(52, 232), (60, 238), (70, 237), (78, 244)], C(2), C(4), gaps=((.4, .55),))
    s.riser([(46, 344), (54, 350), (62, 349)], C(3), C(5))
    s.riser([(92, 372), (100, 378), (110, 377), (118, 384)], C(3), C(5), gaps=((.3, .42),))
    s.riser([(20, 478), (28, 484), (36, 483)], C(2), C(4))
    s.riser([(92, 478), (100, 484), (112, 483), (120, 490), (132, 492)], C(2), C(4), gaps=((.2, .3), (.62, .72)))
    s.riser([(22, 524), (30, 530), (40, 529), (48, 536)], C(3), C(5), gaps=((.4, .55),))
    s.riser([(100, 552), (108, 558), (118, 557), (126, 564)], C(3), C(5), gaps=((.3, .42),))
    s.riser([(96, 630), (104, 636), (114, 635), (122, 642)], C(2), C(4), gaps=((.4, .55),))
    for x, y, w, ink in ((62, 172, 3, 4), (74, 184, 2, 3), (86, 196, 4, 4), (98, 204, 2, 3), (112, 214, 3, 4), (130, 222, 2, 3), (44, 328, 3, 3), (56, 338, 2, 4), (96, 368, 3, 3), (118, 380, 2, 3),
                         (38, 402, 3, 4), (52, 412, 2, 3), (78, 428, 4, 3), (100, 440, 2, 3), (18, 474, 3, 3), (30, 486, 2, 4), (82, 526, 3, 3), (104, 540, 2, 3), (128, 556, 3, 4),
                         (22, 574, 3, 3), (44, 590, 2, 3), (96, 618, 4, 3), (120, 632, 2, 3), (136, 640, 3, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.plane([(118, 22), (125, 20), (129, 26), (123, 30), (117, 28)], K(1), salt=110, deep=.7, run=3)
    s.rows(119, 23, K(2), (0, 4), (1, 4))
    s.plane([(124, 660), (131, 658), (135, 664), (129, 668), (123, 666)], K(1), salt=111, deep=.7, run=3)
    s.rows(125, 661, K(2), (0, 4), (1, 4))
    s.rows(78, 58, C(6), (0, 2), (0, 3), (1, 2))
    s.dots(C(6), (112, 100), (70, 140), (132, 180), (20, 470), (120, 700))
    s.free()
    s.crag([(70, 46), (75, 40), (82, 42), (86, 50), (84, 60), (77, 64), (71, 58)], 12, C(3), 112, wet=3, deep=.8, run=3)
    for x, y, w in ((110, 14, 5), (96, 42, 4), (74, 62, 4), (60, 104, 4), (54, 144, 4), (46, 192, 4), (42, 254, 4), (34, 300, 4), (32, 356, 4), (28, 420, 4), (8, 466, 4), (6, 524, 4),
                    (16, 572, 4), (30, 612, 4), (64, 652, 4), (88, 674, 5), (104, 710, 4), (128, 726, 5)):
        s.tuft(x, y, w)
    return s


def forge_west():
    """The shore over against the forge: low, broad, black with old flows and cracked, fire in the cracks. One upland
    stands in the middle of it with a knoll on its back, and in the north a thin stream still runs down to the sea."""
    s = Sheet(104, 390)
    s.crag([(0, 14), (16, 12), (30, 16), (40, 24), (50, 22), (60, 30), (68, 42), (72, 54), (76, 63), (86, 73), (90, 84), (100, 96), (98, 112), (90, 122), (96, 140), (92, 156), (86, 168), (84, 184),
            (86, 200), (80, 216), (74, 228), (76, 244), (70, 258), (72, 274), (66, 288), (60, 300), (62, 316), (54, 328), (46, 340), (40, 352), (36, 365), (26, 371), (12, 376), (0, 380)],
           4, C(2), 121, wet=4, shade=0, lip=3, deep=1.2)
    s.keep()
    s.crag([(0, 20), (15, 18), (28, 22), (38, 30), (49, 28), (57, 35), (63, 45), (67, 56), (71, 65), (80, 76), (85, 87), (94, 99), (92, 110), (84, 121), (90, 139), (86, 154), (80, 166), (78, 184),
            (80, 199), (74, 214), (68, 226), (70, 243), (64, 257), (66, 273), (60, 286), (54, 298), (56, 314), (49, 325), (41, 337), (35, 349), (31, 361), (23, 366), (11, 371), (0, 374)],
           6, C(3), 122, deep=1.0)
    s.crag([(0, 300), (8, 298), (14, 288), (24, 286), (30, 274), (40, 270), (44, 258), (54, 254), (56, 240), (64, 234), (66, 220), (60, 208), (62, 196), (56, 186), (48, 180), (46, 166),
            (38, 160), (30, 150), (28, 130), (34, 112), (30, 96), (20, 84), (8, 80), (0, 82)], 14, C(4), 123, deep=1.3)
    s.crag([(0, 200), (6, 198), (10, 188), (18, 186), (22, 176), (20, 164), (14, 154), (6, 150), (0, 152)], 14, C(4), 124, lip=6, deep=1.0)
    s.lava([(0, 50), (14, 54), (26, 48), (40, 56), (54, 52), (60, 54), (65, 57)], 4, 6)
    s.free()
    s.fall(67, 58, 66, 1)
    s.keep()
    for k, points in enumerate(([(20, 332), (30, 320), (28, 308), (36, 300)], [(62, 270), (54, 262), (56, 248)], [(82, 132), (74, 140), (76, 152), (66, 160)], [(40, 100), (50, 110), (48, 124)],
                                [(16, 250), (24, 240), (22, 226)], [(70, 92), (60, 86), (58, 72)], [(72, 196), (66, 206), (68, 216)], [(8, 120), (16, 130), (14, 142)])):
        s.crack(points, 10 + k)
    s.riser([(6, 30), (14, 34), (24, 33), (32, 40)], C(2), C(4), gaps=((.4, .55),))
    s.riser([(50, 70), (58, 76), (68, 75), (76, 82)], C(2), C(4), gaps=((.3, .42),))
    s.riser([(60, 104), (68, 110), (78, 109), (84, 116)], C(2), C(4), gaps=((.4, .55),))
    s.riser([(4, 110), (12, 108), (18, 100)], C(3), C(5))
    # the upland is split: a cleft from its east edge through to the west, a stone jammed in it, what came down at its mouth
    s.gorge([(52, 162), (45, 170), (40, 180), (33, 190), (28, 206), (20, 222), (10, 230), (0, 234), (0, 246), (12, 242), (24, 232), (33, 216), (38, 200), (45, 190), (50, 182), (58, 174)], 127)
    s.rows(30, 204, C(4), (1, 3), (0, 5))
    s.rows(30, 206, C(1), (0, 5), (1, 3))
    s.dots(C(6), (31, 204))
    for x, y, w, ink in ((54, 176, 4, 4), (58, 181, 3, 3), (50, 186, 3, 4), (61, 172, 2, 3)):
        s.stone(x, y, w, C(ink), C(0))
    # and its east flank has crumbled: scree from the rim down across the low ground, the big stones farthest
    s.plane([(60, 196), (67, 198), (75, 206), (80, 218), (80, 232), (74, 242), (66, 248), (59, 242), (63, 232), (65, 218), (61, 206)], C(2), salt=128, deep=1.2, run=3)
    s.plane([(55, 192), (61, 196), (64, 208), (64, 222), (60, 234), (54, 230), (51, 216), (52, 202)], C(3), salt=129, deep=1.2, run=3)
    s.line([(55, 192), (52, 202), (51, 216), (54, 230)], C(1), gaps=((.3, .38),))
    s.line([(54, 192), (51, 202), (50, 216), (53, 230)], C(6), gaps=((.1, .2), (.5, .62), (.85, 1)))
    for a, b in (((56, 198), (72, 218)), ((56, 210), (75, 230)), ((57, 222), (70, 242)), ((60, 198), (77, 214))):
        s.line([a, b], C(1), gaps=((.3, .45), (.7, .8)))
    for x, y, w, ink in ((61, 198, 2, 5), (64, 203, 2, 4), (62, 210, 2, 4), (66, 208, 3, 5), (64, 220, 2, 4), (68, 216, 3, 4), (71, 210, 3, 5), (67, 228, 3, 5), (72, 224, 4, 4), (75, 216, 4, 5),
                         (70, 236, 5, 5), (75, 230, 6, 5), (78, 222, 5, 5), (65, 241, 5, 4), (62, 234, 2, 4), (55, 204, 2, 5), (57, 214, 2, 5), (54, 222, 2, 4)):
        s.stone(x, y, w, C(ink), C(0), 1 + (w > 3))
    s.rows(58, 192, C(5), (0, 3), (0, 4))
    s.rows(58, 194, C(1), (0, 4))
    s.rows(63, 188, C(5), (0, 2))
    s.rows(63, 189, C(1), (0, 2))
    s.riser([(8, 336), (16, 342), (26, 341), (32, 348)], C(2), C(4), gaps=((.4, .55),))
    for x, y, w, ink in ((3, 316, 3, 4), (11, 306, 2, 3), (22, 302, 4, 4), (33, 290, 2, 3), (46, 274, 3, 4), (58, 256, 2, 3), (50, 200, 3, 4), (40, 172, 2, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.plane([(6, 92), (13, 90), (16, 96), (10, 100), (5, 98)], K(1), salt=125, deep=.7, run=3)
    s.rows(7, 93, K(2), (0, 4), (1, 4))
    s.dots(C(6), (22, 120), (10, 166), (40, 240))
    s.free()
    for x, y, w in ((28, 14, 5), (58, 30, 4), (74, 64, 4), (98, 98, 4), (94, 142, 4), (84, 186, 4), (74, 230, 4), (70, 276, 4), (60, 318, 4), (44, 344, 4), (24, 374, 5)):
        s.tuft(x, y, w)
    return s


def forge_rock():
    """A rock of the west shore below the forge."""
    s = Sheet(48, 160)
    s.crag([(0, 10), (12, 8), (22, 14), (30, 24), (34, 38), (32, 54), (38, 66), (36, 82), (30, 94), (32, 108), (26, 122), (18, 132), (8, 138), (0, 142)], 4, C(2), 126, wet=4, shade=0, lip=3)
    s.keep()
    s.crag([(0, 16), (11, 14), (19, 19), (25, 27), (29, 39), (27, 54), (33, 67), (31, 80), (25, 91), (27, 106), (21, 118), (15, 126), (7, 132), (0, 135)], 8, C(3), 127, deep=1.0)
    s.crag([(0, 100), (6, 99), (10, 90), (16, 88), (18, 78), (24, 74), (26, 62), (22, 50), (24, 38), (18, 28), (8, 22), (0, 24)], 14, C(4), 128, lip=6, deep=1.0)
    s.riser([(0, 60), (8, 62), (13, 55), (20, 56)], C(3), C(5), gaps=((.4, .55),))
    for x, y, w, ink in ((4, 118, 3, 4), (12, 108, 2, 3), (20, 96, 3, 4)):
        s.stone(x, y, w, C(ink), C(1))
    s.rows(18, 30, C(6), (0, 2), (0, 3), (1, 2))
    s.free()
    for x, y, w in ((22, 12, 5), (34, 40, 4), (36, 84, 4), (26, 124, 4), (6, 140, 5)):
        s.tuft(x, y, w)
    return s


PAVED = dict(ink=("hewn", 2), cope=4)


def bollards(s, x, ys):
    for y in ys:
        s.rows(x, y, F(1), (0, 2), (0, 2), (0, 2))
        s.dots(F(4), (x, y))


def citadel_hall():
    """The citadel's south-west block. On the rock's southern cape a low quay with the granary; a broad stair up to the
    court; at the court's head the hall on its three steps, a row of columns before the dark of its porch, the lead roof
    with its lantern over them, the apse at its east end pointing at the water, and at the corner of the walk round it the
    small round bastion that carries a fire."""
    s = Sheet(112, 446)
    s.crag([(0, 20), (70, 18), (79, 24), (80, 46), (97, 54), (104, 66), (102, 90), (106, 120), (103, 160), (105, 200), (102, 240), (104, 280), (101, 312), (98, 324), (86, 330), (84, 350),
            (86, 372), (82, 388), (76, 400), (72, 412), (60, 420), (44, 424), (28, 430), (12, 432), (0, 436)], 4, C(2), 131, wet=4, shade=0, lip=3)
    s.keep()
    s.crag([(0, 22), (67, 21), (76, 27), (79, 38), (0, 44)], 4, C(3), 132, deep=.8)
    s.crag([(0, 392), (76, 392), (72, 404), (67, 410), (55, 413), (41, 416), (27, 421), (11, 424), (0, 427)], 8, C(3), 133, deep=1.0)
    s.crag([(0, 394), (30, 394), (34, 402), (28, 409), (16, 411), (6, 415), (0, 415)], 8, C(4), 134, deep=1.0)
    for x, y, w, ink in ((36, 410, 3, 4), (60, 406, 3, 3), (20, 420, 2, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.free()
    # the quay, the court above it, the walk round the hall's east end
    s.terrace(0, 330, 78, 384, wall=12, sides="es", salt=11, floor="wharf", **PAVED)
    s.terrace(66, 48, 96, 174, sides="ne", salt=13, **PAVED)
    s.terrace(0, 174, 96, 316, wall=14, sides="es", salt=12, **PAVED)
    s.paving(66, 170, 93, 178, H(2), 13, 12)
    s.way(49, 176, 62, 300, H(3), 10, 2)
    s.worn([(49, 232), (26, 238), (6, 262)], 6, H(2), 3)
    s.worn([(62, 204), (80, 190), (88, 176), (84, 120), (86, 60)], 5, H(2), 4)
    s.worn([(62, 268), (84, 284), (90, 306)], 5, H(2), 5)
    for x in (8, 30, 72, 88):
        s.buttress(x, 317, 330, 4)
    for x in (10, 34, 52):
        s.buttress(x, 385, 396, 4)
    s.rooms(320, (15, 3, 5), (79, 2, 5))
    s.mark(20, 336, "pool")
    s.mark(82, 336, "pool")
    # the stair from the quay to the court, the stair from the quay to the rock
    s.tones(44, 300, 66, 330, "hewn", np.full((30, 22), 1))
    s.stair(46, 300, 64, 330, H(3))
    s.tones(44, 300, 46, 330, "hewn", np.full((30, 2), 4))
    s.tones(64, 300, 66, 330, "hewn", np.full((30, 2), 3))
    s.stair(62, 384, 70, 398, H(2))
    # the hall
    s.dome(77, 74, 11, 18, 6, salt=5)
    s.tones(0, 146, 66, 168, "hewn", np.full((22, 66), 0))
    s.tones(0, 146, 66, 148, "hewn", np.array([[2] * 66, [1] * 66]))
    for x in (3, 13, 23, 33, 43, 53):
        s.tones(x, 149, x + 5, 167, "hewn", np.tile([4, 3, 3, 2, 1], (18, 1)))
        s.tones(x - 1, 148, x + 6, 149, "hewn", np.full((1, 7), 4))
        s.tones(x - 1, 166, x + 6, 167, "hewn", np.full((1, 7), 3))
    s.tones(59, 146, 66, 168, "hewn", np.tile([3, 2, 2, 2, 2, 2, 1], (22, 1)))
    for x in (19, 39):
        for y in range(153, 166):
            s.glow[y, x:x + 3] = (*palette.rgb("fire", 3 if y < 155 else 4), 255)
        s.mark(x + 1, 180, "pool")
    for k in range(3):
        s.tones(0, 168 + 2 * k, 68 + 2 * k, 170 + 2 * k, "hewn", np.array([[4] * (68 + 2 * k), [1] * (68 + 2 * k)]))
    s.paste(hall(), 0, 30)
    s.bastion(82, 152, 9, 10, bowl=True, salt=6)
    # what stands on the quay and in the court
    house(s, 0, 334, 40, 358, wall=12, east=10, windows=(10, 26), door=17, salt=3)
    bollards(s, 72, (338, 352, 366))
    s.worn([(22, 376), (44, 372), (55, 336)], 6, H(2), 6)
    for x, y, kind in ((44, 364, "crate"), (50, 364, "crate"), (47, 359, "crate"), (57, 366, "barrel"), (62, 364, "barrel")):
        s.goods(x, y, kind)
    s.rows(66, 356, H(4), (1, 3), (0, 1), (0, 1), (1, 3))
    s.dots(H(4), (70, 357), (70, 358))
    # the market in the court: three stalls along the way, two more over against them, carts, what is for sale
    for x, y, ramp, pale in ((31, 184, "scorch", 3), (31, 198, "kelp", 2), (31, 212, "iron", 3), (65, 244, "iron", 3), (65, 258, "scorch", 3)):
        s.awning(x, y, 16, 8, ramp, pale)
    for x, y, kind in ((23, 188, "crate"), (17, 190, "sack"), (24, 202, "basket"), (19, 203, "basket"), (24, 216, "barrel"), (19, 217, "barrel"), (13, 214, "crate"), (83, 248, "sack"),
                       (89, 250, "sack"), (83, 262, "crate"), (89, 263, "basket")):
        s.goods(x, y, kind)
    s.cart(12, 232, H(4))
    s.cart(72, 278)
    for x, y in ((60, 344), (42, 294), (68, 294), (8, 184), (62, 184), (86, 268)):
        s.lamp(x, y)
    s.block(74, 206, 9, 6, 4, H(4), H(1), H(5))
    s.rows(77, 201, H(4), (0, 3), (0, 3), (0, 3), (-1, 5), (-1, 5))
    s.dots(H(5), (77, 201), (76, 204))
    s.dots(H(1), (79, 202), (80, 205))
    s.keep()
    s.skiff(44, 401, True)
    s.free()
    s.line([(56, 403), (64, 398)], H(4), gaps=((.4, .6),))
    for x, y, w in ((76, 22, 5), (98, 56, 4), (104, 92, 4), (102, 162, 4), (103, 242, 4), (100, 314, 4), (84, 352, 4), (80, 392, 4), (62, 422, 5), (30, 432, 5), (6, 436, 5)):
        s.tuft(x, y, w)
    return s


def citadel_rotunda():
    """The theatre north of the hall. A round wall with two storeys of arches, some of them lit; a walk round its top; inside,
    seven tiers of seats stepping down to the floor, where the needle stands and throws its shade like the hand of a dial.
    Toward the water the tiers have slid out through the wall and lie on the rock and in the sea."""
    s = Sheet(106, 194)
    s.crag([(0, 24), (60, 22), (84, 40), (98, 66), (102, 96), (100, 126), (92, 150), (78, 170), (58, 184), (30, 190), (0, 188)], 4, C(2), 141, wet=4, shade=0, lip=3)
    cx, cy, r, tall = 34, 86, 58, 20
    yy, xx = np.mgrid[0:194, 0:106]
    ring, a = np.hypot(xx - cx, yy - cy), np.arctan2(yy - cy, xx - cx)
    disc = ring <= r
    s.cast(disc, tall, .5)
    wall = s.raised(disc, tall) & ~disc
    under = np.where(wall, yy - cy - np.sqrt(np.clip(r * r - (xx - cx) ** 2, 0, None)), 0).astype(int)
    side = np.clip((xx - cx) / r, -1, 1)
    joint = (under % 5 == 4) & (scatter(xx // 6, under // 5 + 7) < .7)
    v = np.where(side < -.5, 3, np.where(side < .4, 2, 1)) - joint - (under >= tall - 2) - (under < 1)
    for k in range(4):
        s.image[wall & (v == k)] = s.ink(H(k))
    for n, x in enumerate(range(cx - r + 6, cx + r - 22, 9)):
        base = int(cy + np.sqrt(r * r - (x + 2 - cx) ** 2))
        s.rows(x, base + 10, H(0), (1, 3), *[(0, 5)] * 8)
        s.dots(H(3), (x, base + 10), (x + 4, base + 10))
        s.rows(x + 1, base + 3, H(0), (0, 3), (0, 3), (0, 3), (0, 3))
        if n in (4, 5, 6, 8, 9):
            for k in range(13, 18):
                s.glow[base + k, x + 1:x + 4] = (*palette.rgb("fire", 3 if k < 15 else 4), 255)
        if n in (5, 9):
            s.glow[base + 4:base + 7, x + 2] = (*palette.rgb("fire", 4), 255)
    # the walk round the top
    toward = (-(xx - cx) * .74 - (yy - cy) * .67) / r
    s.image[disc] = s.ink(H(2))
    s.image[disc & (ring > r - 2.4)] = s.ink(H(4))
    s.image[disc & (ring > r - 1.2) & (toward > .3)] = s.ink(H(5))
    s.image[disc & (ring > r - 2.4) & (toward < -.5)] = s.ink(H(3))
    s.image[disc & (ring > r - 2.4) & ((a * r / 9) % 1 < .1)] = s.ink(H(2))
    # the tiers, each a step lower and so a step nearer us
    R, c, tread, drop, allowed = r - 7.0, float(cy), 4.6, 2, disc
    for k in range(7):
        far = np.hypot(xx - cx, yy - c)
        lee = ((xx - cx) * .74 + (yy - c) * .67) / R
        tier = (far <= R) & allowed
        s.image[tier] = s.ink(H(3))
        s.image[tier & (lee < -.2)] = s.ink(H(2))
        s.image[tier & (far > R - 1.3) & (lee < .15)] = s.ink(H(1))
        s.image[tier & (far <= R - tread + 1.1) & (lee > -.5)] = s.ink(H(4))
        inner = (far <= R - tread) & allowed
        east = (xx - cx) / R
        s.image[inner] = s.ink(H(1))
        s.image[inner & (east < -.3)] = s.ink(H(0))
        s.image[inner & (east > .3)] = s.ink(H(2))
        allowed, R, c = inner, R - tread, c + drop
    far = np.hypot(xx - cx, yy - c)
    floor = (far <= R) & allowed
    s.image[floor] = s.ink(H(2))
    s.image[floor & (((xx - cx) * .74 + (yy - c) * .67) / R < -.45)] = s.ink(H(1))
    s.image[floor & (np.abs(far - R * .55) < .6) & (scatter(np.floor(a * 6), 3) < .7)] = s.ink(H(1))
    # the stairs down through the seats
    mid = cy + 7
    rise = np.hypot(xx - cx, yy - mid)
    turn = np.arctan2(yy - mid, xx - cx)
    for at in (-2.5, -1.57, -.75, 1.0, 2.3):
        aisle = disc & ~floor & (ring < r - 7) & (rise > R + 3) & (np.abs(((turn - at + np.pi) % (2 * np.pi)) - np.pi) * rise < 1.3)
        s.image[aisle & (rise.astype(int) % 2 == 0)] = s.ink(H(4))
        s.image[aisle & (rise.astype(int) % 2 == 1)] = s.ink(H(1))
    s.needle(cx, int(c) + 2, 40)
    # the gate at its foot and the steps down to the rock
    s.rows(30, 152, H(0), (2, 5), (1, 7), *[(0, 9)] * 10)
    s.dots(H(4), (31, 152), (30, 153), (37, 152), (38, 153))
    for k in range(156, 163):
        s.glow[k, 33:36] = (*palette.rgb("fire", 3 if k < 158 else 4), 255)
    s.stair(29, 164, 40, 173, H(3))
    s.mark(34, 168, "pool")
    # where it has gone out through the wall
    half = .15 + .15 * scatter(ring // 5, 9) + .12 * np.clip((ring - R - 12) / 30, 0, 1)
    gone = (np.abs(a + .1) < half) & (ring > R + 9 + scatter(np.floor(a * 14), 2) * 6) & (ring <= r + 1)
    gone |= wall & (xx > 83) & (yy < cy + 26 - (xx - 83))
    s.image[gone] = s.ink(H(1))
    s.image[gone & (scatter(xx // 3, yy // 2 + 5) > .72)] = s.ink(H(2))
    s.image[gone & (scatter(xx // 4, yy // 3 + 8) > .9)] = s.ink(H(0))
    cut = gone & ~np.roll(gone, 1, 0) & disc
    s.image[cut | (np.roll(cut, 1, 0) & gone)] = s.ink(H(0))
    for x, y, w, ink in ((62, 76, 4, 4), (68, 70, 5, 4), (71, 82, 6, 5), (78, 74, 4, 3), (80, 86, 5, 4), (86, 78, 6, 4), (88, 90, 4, 3), (75, 92, 4, 4), (93, 84, 5, 5), (84, 97, 5, 4),
                        (95, 96, 4, 3), (91, 104, 4, 4), (97, 74, 3, 3), (66, 88, 3, 3)):
        s.stone(x, y, w, H(ink), H(0), 2)
    for x, y, w in ((100, 88, 4), (102, 100, 3), (99, 112, 3), (103, 80, 2)):
        s.stone(x, y, w, H(3), C(0))
    for x, y in ((70, 46), (62, 136), (8, 150)):
        s.lamp(x, y)
    for x, y, w in ((70, 28, 5), (94, 62, 4), (100, 128, 4), (80, 172, 5), (40, 192, 5), (8, 192, 5)):
        s.tuft(x, y, w)
    return s


def citadel_dome():
    """The west shore's middle block. The water gate at its south end, two arches the lighters go in under, a walk along
    its top; behind it the lighters' quay with its storehouse, and the tower that carries the quay's fire; above the quay,
    up a stair, the terrace of the great lead dome with the Crown's banners down its wall."""
    s = Sheet(112, 430)
    s.crag([(0, 8), (62, 6), (73, 12), (76, 30), (75, 110), (73, 200), (72, 284), (78, 290), (110, 291), (111, 330), (110, 352), (0, 352)], 4, C(2), 142, wet=0, shade=0, lip=3)
    s.terrace(0, 352, 108, 372, wall=26, sides="s", cut=7, salt=21, **PAVED)
    s.tones(0, 394, 108, 398, "hewn", np.full((4, 108), 0))
    for x in (20, 62):
        s.boatgate(x, 378, 14, 20)
        s.mark(x + 7, 404, "pool")
    for x in (22, 25, 28, 31):
        s.rows(x, 380 + (x in (22, 31)) * 2, F(3), *[(0, 1)] * (16 - (x in (22, 31)) * 2))
    s.rows(21, 387, F(2), (0, 12))
    s.rows(21, 393, F(2), (0, 12))
    s.glow[383:386, 26:29] = 0
    for k, x in enumerate(range(61, 77)):
        s.dots(F(5 if k % 2 else 3), (x, 391 + int(round(2.6 * (1 - ((k - 7.5) / 7.5) ** 2)))))
    for x in (6, 44, 88, 101):
        s.buttress(x, 373, 398, 4)
    s.terrace(0, 204, 68, 352, sides="e", salt=22, floor="wharf", **PAVED)
    s.terrace(0, 16, 70, 180, wall=24, sides="nes", salt=23, **PAVED)
    for x in (10, 56):
        s.buttress(x, 181, 204, 4)
    s.banner(20, 183, 17)
    s.banner(44, 183, 17)
    s.door(32, 195)
    s.glow[198:203, 33:36] = (*palette.rgb("fire", 3), 255)
    s.rooms(186, (14, 1, 5), (51, 1, 5), (62, 1, 5))
    s.mark(34, 212, "pool")
    s.stair(29, 204, 41, 216, H(3))
    s.dome(30, 84, 34, 14, 12, salt=8)
    for x, y in ((63, 26), (63, 164), (8, 164), (60, 300), (60, 214)):
        s.lamp(x, y)
    house(s, 0, 228, 44, 258, wall=12, east=12, windows=(12,), door=20, salt=5)
    # the store's roof has come down at its east end: the wall plate, what is left of the rafters, the lead on the quay
    hole = s.area([(24, 240), (28, 236), (33, 238), (36, 234), (43, 238), (44, 258), (26, 258), (22, 250)])
    s.put(hole, H(0))
    s.put(hole & s.box(27, 250, 44, 258), H(1))
    s.line([(24, 240), (28, 236), (33, 238), (36, 234), (43, 238)], F(5))
    s.line([(22, 250), (26, 258)], F(1))
    for a, b in (((28, 239), (40, 252)), ((34, 240), (31, 256)), ((38, 238), (43, 250))):
        s.line([a, b], H(4))
        s.line([(a[0] + 1, a[1]), (b[0] + 1, b[1])], H(2))
    s.line([(26, 246), (43, 244)], H(5))
    s.line([(26, 247), (43, 245)], H(2))
    s.tones(26, 259, 44, 262, "hewn", np.array([[0] * 18, [1] * 18, [2] * 18]))
    for x in (30, 38):
        s.tones(x, 262, x + 3, 270, "hewn", np.full((8, 3), 0))
    for x, y, w, ink in ((46, 250, 5, 3), (50, 256, 4, 4), (47, 262, 3, 3), (53, 246, 3, 4)):
        s.stone(x, y, w, F(ink), F(0))
    s.worn([(22, 276), (40, 290), (56, 330), (40, 350)], 6, H(2), 7)
    s.worn([(34, 218), (50, 226), (60, 250)], 5, H(2), 8)
    for x, y, kind in ((10, 282, "crate"), (16, 282, "crate"), (13, 277, "crate"), (23, 284, "barrel"), (28, 282, "barrel"), (48, 300, "sack"), (54, 302, "sack"), (51, 297, "sack"),
                       (10, 322, "barrel"), (15, 324, "barrel"), (12, 318, "barrel"), (22, 326, "crate")):
        s.goods(x, y, kind)
    s.rows(56, 312, H(4), (1, 3), (0, 1), (0, 1), (1, 3))
    s.dots(H(4), (60, 313), (60, 314))
    bollards(s, 63, (226, 246, 266, 286, 320, 340))
    s.tower(80, 106, 288, 38, salt=5)
    # boats before the water gate, made fast to its wall
    s.skiff(40, 403)
    s.skiff(48, 406)
    s.skiff(84, 402, True)
    s.skiff(90, 409, True)
    s.rope([(42, 402), (42, 398)])
    s.rope([(50, 405), (51, 398)])
    s.rope([(89, 401), (92, 398)])
    s.rope([(96, 408), (99, 398)])
    for x, y, w in ((66, 8, 5), (76, 60, 4), (74, 150, 4), (73, 250, 4)):
        s.tuft(x, y, w)
    return s


def citadel_north_west():
    """The west end of the north wall. A terrace over a high wall hung with banners, the tower the bridge springs from
    standing on it; behind, a walk along a second wall, the round tower under its lead cap and the gate tower beside it."""
    s = Sheet(112, 340)
    s.crag([(0, 12), (50, 10), (92, 20), (97, 40), (98, 98), (104, 108), (106, 150), (104, 300), (102, 316), (96, 326), (80, 330), (40, 332), (0, 334)], 4, C(2), 143, wet=4, shade=0, lip=3)
    s.keep()
    s.crag([(0, 304), (99, 304), (97, 314), (90, 321), (76, 324), (40, 326), (0, 328)], 6, C(3), 144, deep=1.0)
    s.crag([(0, 16), (48, 14), (90, 24), (95, 40), (96, 60), (0, 60)], 6, C(3), 145, deep=1.0)
    s.free()
    s.dome(30, 58, 22, 30, 10, salt=9)
    s.tower(66, 92, 40, 30, bowl=False, salt=6)
    s.terrace(0, 100, 100, 130, wall=20, sides="nes", salt=24, **PAVED)
    s.rooms(136, (16, 7, 4), (58, 1, 5), (84, 2, 5))
    s.door(73, 141, 5, 8)
    s.glow[144:149, 74:77] = (*palette.rgb("fire", 3), 255)
    s.terrace(0, 150, 96, 280, wall=30, sides="es", salt=25, **PAVED)
    s.way(69, 152, 82, 207, H(3), 10, 4)
    s.worn([(69, 200), (48, 236), (30, 262), (6, 266)], 6, H(2), 9)
    # a court that has burnt: soot on the flags, the banner and its pole lying where they came down
    s.burnt(32, 196, 19, 3)
    s.line([(14, 204), (48, 186)], F(4))
    s.line([(14, 205), (48, 187)], F(1))
    for k, row in enumerate(range(199, 205)):
        for x in range(20 + k, 37 + k - (k > 3) * 3):
            s.glow[row, x] = (*palette.rgb("violet", 1 if k in (1, 2) and x % 5 else 0), 255)
            s.image[row, x] = s.ink(H(0))
    s.put(s.box(34, 201, 42, 206) & (scatter(*np.mgrid[0:340, 0:112][::-1]) > .45), S(0))
    for x, y, w, ink in ((44, 204, 4, 3), (24, 214, 3, 3), (50, 196, 3, 2)):
        s.stone(x, y, w, H(ink), H(0))
    s.rooms(288, (38, 2, 7), (78, 1, 5))
    for x, y in ((24, 156), (60, 156), (84, 156)):
        s.mark(x, y, "pool")
    for x in (8, 52, 86):
        s.buttress(x, 281, 310, 5)
    s.banner(24, 284, 20)
    s.banner(68, 284, 20)
    s.tower(63, 89, 209, 40, salt=7)
    for x, y in ((10, 170), (46, 262), (88, 262)):
        s.lamp(x, y)
    s.dome(91, 274, 6, 30, 6, salt=12)
    for x, y, w in ((60, 12, 5), (96, 44, 4), (104, 112, 4), (104, 220, 4), (100, 318, 4), (60, 332, 5), (10, 334, 5)):
        s.tuft(x, y, w)
    return s


def mould(s, x, y, heat):
    """A casting mould let into the floor: its iron frame, the metal in it by how long ago it was poured."""
    s.tones(x, y, x + 12, y + 8, "forged", np.full((8, 12), 1))
    s.tones(x, y, x + 12, y + 1, "forged", np.full((1, 12), 3))
    s.tones(x + 1, y + 1, x + 11, y + 7, "scorch", np.full((6, 10), 1 if heat else 0))
    for k, row in enumerate(range(y + 2, y + 6)):
        if heat:
            s.glow[row, x + 2:x + 10] = (*palette.rgb("magma", min(4, heat - (k in (0, 3)))), 255)
    if heat > 1:
        s.glow[y + 3, x + 4:x + 7] = (*palette.rgb("magma", heat + 1), 255)


def citadel_foundry():
    """The foundry, the citadel's south-east block. On the upper terrace the furnace house under its lead roof with the
    two stacks; from the mouth in its wall the metal runs out, over the wall and down a channel in the floor of the casting
    yard past the moulds, over the yard's wall, across the rock and into the sea. The crane stands at the upper terrace's
    edge over the water."""
    s = Sheet(106, 446)
    s.crag([(106, 20), (40, 18), (24, 26), (18, 44), (8, 52), (6, 90), (8, 140), (6, 184), (16, 193), (18, 250), (16, 300), (20, 340), (21, 356), (25, 372), (36, 384), (50, 388), (58, 392),
            (64, 400), (70, 413), (82, 424), (106, 430)], 4, C(2), 151, wet=4, shade=0, lip=3)
    s.keep()
    s.crag([(106, 24), (42, 23), (28, 30), (23, 46), (106, 50)], 4, C(3), 152, deep=.8)
    s.crag([(106, 366), (28, 366), (30, 372), (39, 379), (52, 382), (60, 385), (67, 398), (73, 409), (84, 417), (106, 422)], 8, C(3), 153, deep=.8)
    s.crag([(106, 368), (70, 368), (76, 380), (72, 390), (82, 398), (94, 402), (106, 408)], 8, C(4), 154, deep=1.0)
    s.free()
    s.terrace(22, 196, 106, 356, wall=14, sides="ws", salt=31, **PAVED)
    s.terrace(12, 56, 106, 176, wall=20, sides="nws", salt=32, **PAVED)
    for x in (30, 52, 74, 98):
        s.buttress(x, 357, 370, 4)
    for x in (20, 44, 100):
        s.buttress(x, 177, 196, 4)
    s.tones(82, 168, 98, 196, "hewn", np.full((28, 16), 1))
    s.stair(84, 168, 96, 196, H(3))
    s.rooms(183, (29, 2, 7), (55, 1, 5))
    s.worn([(90, 198), (84, 222), (70, 226), (46, 222)], 5, H(2), 11)
    s.worn([(90, 198), (96, 280), (88, 316)], 5, H(2), 12)
    # the furnace house and what runs out of it
    house(s, 50, 62, 106, 104, wall=16, east=0, west=12, salt=6)
    s.chimney(64, 66)
    s.chimney(88, 66)
    for x in (65, 89):
        s.glow[65, x:x + 2] = (*palette.rgb("magma", 2), 255)
    s.boatgate(60, 108, 10, 12)
    for y in range(112, 120):
        s.glow[y, 62:68] = (*palette.rgb("magma", 3 if y < 114 else 2), 255)
    s.glow[114:117, 64:66] = (*palette.rgb("magma", 4), 255)
    s.lava([(65, 121), (65, 150), (64, 174)], 4, 7)
    s.fall(64, 176, 195)
    s.lava([(64, 197), (64, 230), (52, 246), (52, 300), (40, 318), (40, 354)], 4, 8)
    s.fall(40, 356, 369)
    s.keep()
    s.lava([(40, 371), (38, 380), (34, 386)], 4, 9)
    s.free()
    s.fall(33, 384, 390, 1)
    for k, (x, y) in enumerate(((72, 232), (88, 232), (72, 246), (88, 246), (72, 260), (88, 260))):
        mould(s, x, y, (3, 0, 1, 2, 0, 1)[k])
    s.crack([(66, 236), (72, 236)], 20)
    # the crane's footing, lamps, what is broken
    s.bastion(46, 160, 8, 4, cut=0, salt=8)
    for x, y in ((30, 210), (30, 330), (98, 300), (20, 70), (20, 140), (98, 140)):
        s.lamp(x, y)
    s.block(88, 320, 8, 5, 3, F(2), F(0), F(4))
    s.block(78, 326, 6, 4, 3, F(2), F(0), F(4))
    # shot stacked by the channel, a cart of it, coal for the furnace
    for x, y in ((28, 204), (41, 204), (34, 215)):
        s.shot(x, y)
    s.cart(32, 232, F(2))
    s.plane([(22, 94), (28, 85), (38, 82), (46, 87), (49, 97), (42, 103), (27, 103)], F(0), 14, .8, 3)
    s.plane([(24, 93), (29, 86), (38, 84), (41, 90), (34, 96)], F(1), 15, .6, 3)
    s.line([(24, 92), (29, 86), (38, 83)], F(3), gaps=((.4, .5),))
    s.dots(F(4), (31, 90), (36, 87))
    s.dots(F(2), (40, 95), (44, 92), (33, 99))
    s.rows(26, 104, H(0), (0, 22))
    s.cart(30, 114, F(0))
    for x, y, kind in ((84, 284, "crate"), (90, 284, "crate"), (87, 279, "crate"), (28, 302, "barrel"), (33, 304, "barrel")):
        s.goods(x, y, kind)
    for x, y, w in ((30, 22, 5), (8, 56, 4), (4, 110, 4), (6, 186, 4), (14, 252, 4), (16, 320, 4), (22, 374, 4), (50, 392, 5), (68, 414, 5), (92, 430, 5)):
        s.tuft(x, y, w)
    return s


def citadel_quay_east():
    """The quay where the lighters lie on the east shore, most of it beyond the edge: two storehouses, a row of bollards."""
    s = Sheet(80, 196)
    s.crag([(80, 14), (52, 12), (42, 20), (40, 40), (47, 62), (50, 80), (51, 170), (46, 180), (50, 188), (80, 190)], 4, C(2), 155, wet=4, shade=0, lip=3)
    s.terrace(52, 30, 80, 176, wall=10, sides="nws", salt=33, floor="wharf", **PAVED)
    house(s, 60, 40, 80, 70, wall=10, east=0, west=8, windows=(66,), salt=7)
    house(s, 62, 104, 80, 134, wall=10, east=0, west=8, windows=(68,), salt=8)
    bollards(s, 56, (48, 90, 110, 130, 150, 166))
    s.lamp(57, 82)
    s.lamp(57, 158)
    for x, y, w in ((46, 14, 5), (40, 44, 4), (46, 182, 4)):
        s.tuft(x, y, w)
    return s


def citadel_keep():
    """The keep, on the east shore over against the great dome. A walk along the wall at the water with lit windows under
    it; the lower ward; the keep's terrace over a wall hung with banners, the tower that carries its fire on the corner;
    the great tower itself, lead-roofed inside its battlements, with the Crown's banners down its face; behind, the upper
    ward with the barracks, and the round tower at its corner."""
    s = Sheet(116, 450)
    s.crag([(116, 10), (30, 8), (16, 14), (8, 30), (6, 100), (5, 200), (4, 300), (5, 400), (7, 440), (40, 446), (116, 448)], 4, C(2), 156, wet=4, shade=0, lip=3)
    s.terrace(24, 30, 116, 130, wall=20, sides="nws", salt=34, **PAVED)
    house(s, 60, 44, 116, 80, wall=14, east=0, west=12, windows=(70, 86, 102), salt=9, stack=(80, 62))
    s.dome(42, 62, 10, 8, 6, salt=10)
    for x in (34, 58, 82, 106):
        s.buttress(x, 131, 150, 4)
    s.terrace(14, 150, 116, 276, wall=24, sides="ws", salt=35, **PAVED)
    s.way(45, 152, 58, 276, H(3), 10, 6)
    s.rooms(137, (66, 2, 6), (89, 4, 4))
    s.drumtower(30, 108, 20, 54, windows=((-8, 6, 4), (-3, 6, 4), (2, 6, 4), (-13, 40, 4), (-8, 41, 4), (-3, 41, 4), (-16, 5, 7), (7, 45, 7)), stair=((17, 50), (-13, 13)), ink=H(3), salt=9)
    for x in (24, 54, 78, 102):
        s.buttress(x, 277, 300, 4)
    s.banner(64, 279, 18)
    s.banner(88, 279, 18)
    s.rooms(284, (30, 2, 6))
    s.terrace(8, 300, 116, 396, sides="w", salt=37, **PAVED)
    s.tones(42, 292, 58, 318, "hewn", np.full((26, 16), 1))
    s.stair(44, 292, 56, 318, H(3))
    s.terrace(8, 396, 116, 416, wall=24, sides="ws", cut=7, salt=39, **PAVED)
    s.rooms(422, (26, 5, 4), (62, 1, 5), (86, 2, 8))
    for x in (33, 63, 91):
        s.mark(x, 444, "pool")
    for x in (18, 48, 76, 104):
        s.buttress(x, 417, 440, 4)
    # the great tower and the corner tower
    s.tower(64, 104, 176, 44, bowl=False, salt=8)
    s.cast(s.box(68, 182, 100, 212), 6, .6)
    s.roof(68, 182, 100, 212, east=12, west=12, salt=9)
    s.banner(72, 222, 20)
    s.banner(92, 222, 20)
    s.rooms(248, (82, 2, 5))
    s.tower(16, 42, 249, 38, salt=9)
    for x, y in ((30, 160), (104, 160), (22, 310), (104, 310), (30, 384), (104, 384), (34, 40), (108, 100)):
        s.lamp(x, y)
    s.bastion(80, 366, 7, 3, cut=0, salt=10)
    s.dots(F(0), (79, 365), (80, 365), (81, 365), (79, 366), (80, 366), (81, 366), (80, 367))
    s.block(20, 330, 7, 5, 3, H(3), H(1), H(4))
    s.worn([(50, 320), (54, 344), (74, 362)], 6, H(2), 13)
    s.worn([(50, 326), (30, 352), (24, 388), (40, 404), (100, 406)], 5, H(2), 14)
    for x, y, kind in ((90, 374, "barrel"), (95, 376, "barrel"), (92, 370, "barrel"), (100, 374, "crate")):
        s.goods(x, y, kind)
    for x in (66, 79, 92):
        s.tent(x, 318)
    s.cart(92, 344, H(4))
    for x, y, w in ((20, 10, 5), (6, 60, 4), (4, 250, 4), (4, 420, 4)):
        s.tuft(x, y, w)
    return s


def citadel_north_east():
    """The east end of the north wall: the terrace over its banners, the bridge's other tower, the walk behind with the
    barracks and the gate tower."""
    s = Sheet(110, 300)
    s.crag([(110, 12), (60, 10), (18, 20), (13, 40), (12, 98), (6, 108), (4, 150), (6, 270), (8, 286), (14, 294), (30, 298), (110, 298)], 4, C(2), 157, wet=4, shade=0, lip=3)
    s.keep()
    s.crag([(110, 16), (62, 14), (22, 24), (17, 40), (16, 60), (110, 60)], 6, C(3), 158, deep=1.0)
    s.free()
    house(s, 52, 50, 110, 84, wall=14, east=0, west=12, windows=(62, 80, 98), salt=11, stack=(74, 68))
    s.tower(18, 44, 40, 30, bowl=False, salt=10)
    s.terrace(10, 100, 110, 130, wall=20, sides="nws", salt=40, **PAVED)
    s.rooms(136, (26, 2, 6), (50, 5, 4))
    s.terrace(14, 150, 110, 268, wall=22, sides="ws", salt=41, **PAVED)
    s.way(29, 152, 42, 207, H(3), 10, 8)
    s.worn([(42, 200), (62, 236), (84, 250), (106, 252)], 6, H(2), 15)
    s.rooms(276, (50, 1, 5), (66, 3, 4))
    for x, y in ((28, 156), (52, 156), (88, 156)):
        s.mark(x, y, "pool")
    for x in (22, 58, 100):
        s.buttress(x, 269, 290, 5)
    s.banner(40, 271, 16)
    s.banner(80, 271, 16)
    s.tower(22, 48, 209, 40, salt=11)
    for x, y in ((90, 200), (64, 256), (20, 256)):
        s.lamp(x, y)
    s.block(72, 214, 9, 6, 4, H(3), H(1), H(4))
    s.dome(18, 262, 6, 22, 6, salt=13)
    for x, y, kind in ((84, 224, "crate"), (90, 224, "crate"), (87, 219, "crate"), (58, 172, "barrel"), (63, 174, "barrel")):
        s.goods(x, y, kind)
    for x in (52, 66):
        s.tent(x, 186)
    for x, y, w in ((40, 14, 5), (12, 44, 4), (4, 152, 4), (6, 272, 4), (20, 298, 5)):
        s.tuft(x, y, w)
    return s


def islet():
    """The islet in the approach, off the west shore."""
    s = Sheet(44, 56)
    s.crag([(6, 16), (15, 9), (27, 10), (36, 18), (38, 30), (32, 40), (20, 44), (8, 40), (4, 28)], 4, C(2), 161, wet=4, shade=0, lip=3, deep=.9, run=3)
    s.keep()
    s.crag([(10, 17), (18, 12), (27, 14), (33, 21), (34, 29), (28, 33), (19, 35), (11, 32), (8, 24)], 11, C(4), 162, lip=6, deep=.9, run=3)
    s.free()
    s.rows(20, 14, C(6), (0, 2), (0, 3), (1, 2))
    s.line([(21, 17), (21, 24)], C(6), skip=(2, 3, 6))
    s.riser([(12, 24), (18, 26), (24, 24), (30, 26)], C(3), C(5), gaps=((.4, .55),))
    for x, y, w in ((8, 42, 5), (26, 46, 5), (36, 32, 4)):
        s.tuft(x, y, w)
    return s


def arena_west():
    """The rock on the west side of the water where the Crown waits, and the stone that stands off it."""
    s = Sheet(64, 136)
    s.crag([(0, 8), (14, 6), (26, 12), (34, 24), (40, 40), (44, 60), (41, 78), (34, 92), (36, 106), (28, 118), (14, 124), (0, 128)], 4, C(2), 163, wet=4, shade=0, lip=3)
    s.keep()
    s.crag([(0, 14), (13, 12), (23, 17), (30, 28), (35, 42), (39, 60), (36, 76), (29, 89), (31, 103), (24, 112), (13, 117), (0, 120)], 8, C(3), 164, deep=1.0)
    s.crag([(0, 92), (6, 91), (10, 82), (17, 80), (20, 70), (26, 66), (28, 54), (24, 42), (26, 32), (20, 24), (10, 20), (0, 22)], 14, C(4), 165, lip=6, deep=1.0)
    s.riser([(0, 56), (8, 58), (13, 51), (20, 52)], C(3), C(5), gaps=((.4, .55),))
    for x, y, w, ink in ((4, 110, 3, 4), (12, 100, 2, 3), (22, 88, 3, 4), (30, 72, 2, 3)):
        s.stone(x, y, w, C(ink), C(1))
    s.plane([(6, 34), (13, 32), (16, 38), (10, 42), (5, 40)], K(1), salt=166, deep=.7, run=3)
    s.rows(7, 35, K(2), (0, 4), (1, 4))
    s.free()
    s.crag([(50, 74), (55, 70), (60, 72), (62, 79), (59, 85), (53, 86), (49, 81)], 8, C(3), 167, wet=3, deep=.8, run=3)
    for x, y, w in ((24, 10, 5), (40, 44, 4), (42, 80, 4), (34, 108, 4), (12, 126, 5)):
        s.tuft(x, y, w)
    return s


def arena_east():
    """The rock on the east side of that water."""
    s = Sheet(46, 150)
    s.crag([(46, 8), (30, 6), (18, 14), (10, 28), (8, 46), (12, 64), (6, 82), (10, 100), (16, 114), (14, 126), (24, 136), (46, 140)], 4, C(2), 168, wet=4, shade=0, lip=3)
    s.keep()
    s.crag([(46, 14), (31, 12), (22, 19), (15, 31), (13, 46), (17, 63), (11, 81), (15, 98), (21, 111), (19, 123), (27, 130), (46, 133)], 8, C(3), 169, deep=1.0)
    s.crag([(20, 52), (26, 56), (28, 66), (34, 69), (37, 80), (42, 83), (46, 92), (46, 16), (32, 18), (25, 26), (22, 38)], 14, C(4), 170, lip=6, deep=1.0)
    s.riser([(30, 34), (36, 40), (46, 39)], C(3), C(5))
    for x, y, w, ink in ((22, 74, 3, 4), (30, 86, 2, 3), (38, 98, 3, 4)):
        s.stone(x, y, w, C(ink), C(1))
    s.rows(34, 20, C(6), (0, 2), (0, 3), (1, 2))
    s.free()
    for x, y, w in ((24, 8, 5), (8, 48, 4), (6, 84, 4), (14, 128, 4), (34, 140, 5)):
        s.tuft(x, y, w)
    return s


def bridge():
    """The span between the towers of the north wall, flown over by aircraft and passed under by hulls: a paved way between
    two parapets on three arches, the water showing through them."""
    s = Sheet(128, 80)
    s.terrace(0, 26, 128, 54, wall=14, sides="ns", cut=8, salt=51, **PAVED)
    s.paving(0, 37, 128, 43, H(3), 7, 52)
    for x in (8, 48, 88):
        R = 16
        for dx in range(32):
            crown = R - np.sqrt(max(0, R * R - (dx - R + .5) ** 2)) * .75
            for k in range(14):
                if k >= crown:
                    s.image[54 + k, x + dx] = 0
                elif k >= crown - 1.5:
                    s.dots(H(3 if dx < R else 2), (x + dx, 54 + k))
    for x in (2, 42, 82, 122):
        s.buttress(x, 55, 68, 4)
    s.shade[:] = False
    return s


# name: drawing, left edge, how far north of the sector's start its top row lies
PIECES = {"crag_headland": (headland, 196, 634), "crag_bluff": (bluff, 0, 365), "gate_west": (gate_west, 0, 1310), "gate_east": (gate_east, 176, 1310), "lake_west": (lake_west, 0, 1610), "lake_east": (lake_east, 160, 1722), "aqueduct_west": (aqueduct_west, 0, 2562), "aqueduct_east": (aqueduct_east, 163, 2600), "forge_east": (forge_east, 140, 3380), "forge_west": (forge_west, 0, 3370), "forge_rock": (forge_rock, 0, 2810), "citadel_hall": (citadel_hall, 0, 3846), "citadel_rotunda": (citadel_rotunda, 0, 4046), "citadel_dome": (citadel_dome, 0, 4462),
          "citadel_north_west": (citadel_north_west, 0, 4800), "citadel_foundry": (citadel_foundry, 180, 3846), "citadel_quay_east": (citadel_quay_east, 206, 4046),
          "citadel_keep": (citadel_keep, 170, 4500), "citadel_north_east": (citadel_north_east, 176, 4800), "crag_islet": (islet, 0, 652),
          "arena_west": (arena_west, 0, 5140), "arena_east": (arena_east, 240, 5356)}


def write():
    s = bridge()
    aseio.write(ART / "world/crown_bridge.aseprite", (s.w, s.h), [("ground", [s.image])], [100], (), (), COLOURS)
    for name, (draw, *_) in PIECES.items():
        s = draw()
        shade = np.zeros((s.h, s.w, 4), np.uint8)
        shade[s.shade & ~s.on] = (0, 0, 0, 255)
        marks = s.marks.copy()
        marks[s.afloat & s.on] = MARKS["afloat"]
        aseio.write(ART / f"ground/{name}.aseprite", (s.w, s.h), [("shade", [shade]), ("ground", [s.image]), ("glow", [s.glow]), ("marks", [marks])], [100], (), (), COLOURS,
                    hidden=("shade", "marks"))


def lay(c):
    """The pieces at their places: the picture, what glows, where the land is, where its shade lies on the water, and the
    fires, lamps and falls of lava the pieces mark."""
    c.picture, c.glowing, c.cast = np.zeros((*c.shape, 4), np.uint8), np.zeros((*c.shape, 4), np.uint8), np.zeros(c.shape)
    c.fires, c.pools, c.sparks, c.falling = [], [], [], []
    for name, (_, x, north) in PIECES.items():
        ground, glow, shade, marks = (aseio.read(ART / f"ground/{name}.aseprite", layer)[0] for layer in ("ground", "glow", "shade", "marks"))
        h, w = ground.shape[:2]
        at = (slice(c.top - north, c.top - north + h), slice(x, x + w))
        on = ground[..., 3] > 0
        c.picture[at][on] = ground[on]
        c.land[at][on & ~(marks == MARKS["afloat"]).all(-1)] = True
        c.glowing[at][glow[..., 3] > 0] = glow[glow[..., 3] > 0]
        c.cast[at][shade[..., 3] > 0] = 9
        fall = (marks == MARKS["fall"]).all(-1)
        for col in np.nonzero(fall.any(0))[0]:
            rows = np.nonzero(fall[:, col])[0]
            for run in np.split(rows, np.nonzero(np.diff(rows) > 1)[0] + 1):
                foot = run[-1] + 1
                c.falling.append([int(x + col - EDGE), int(north - run[0]), int(north - foot), int(foot >= h or not on[foot, col])])
        for kind in ("fire", "lamp", "pool"):
            for row, col in zip(*np.nonzero((marks == MARKS[kind]).all(-1))):
                px, py = int(x + col - EDGE), int(north - row)
                if kind == "fire":
                    c.fires.append([px, py, 1.0])
                else:
                    c.pools.append([px, py - 7 * (kind == "lamp"), 40 if kind == "lamp" else 34])
                    if kind == "lamp":
                        c.sparks.append([px, py])
