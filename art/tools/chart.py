"""A sector painted as one long chart: depth from shelves, walls and channels, coasts by how the swell strikes them, one low sun for every shadow.

x runs 0..270 across the playfield with a margin either side, y up the stage. Everything above `loop[0]` is drawn again one span
below and above, so the top of the loop meets its foot.
"""
from contextlib import contextmanager
from functools import cached_property

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

import palette

EDGE = 8
WINDWARD = np.array([-.74, -.67])
SUN = np.array([.78, .63])


def curve(points, closed=True, steps=10):
    """Catmull-Rom through hand-placed points."""
    p = np.asarray(points, float)
    n = len(p)
    at = (lambda i: p[i % n]) if closed else (lambda i: p[max(0, min(n - 1, i))])
    out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
        for t in np.arange(steps) / steps:
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out if closed else out + [p[-1]])


LIST = sorted(palette.RAMPS)
CODE = {name: k + 1 for k, name in enumerate(LIST)}
DEPTHS = np.array([0] + [len(palette.RAMPS[n]) - 1 for n in LIST])
TABLE = np.zeros((len(LIST) + 1, max(len(c) for c in palette.RAMPS.values()), 4), np.uint8)
for _k, _n in enumerate(LIST):
    for _s in range(TABLE.shape[1]):
        TABLE[_k + 1, _s] = (*palette.rgb(_n, _s), 255)


class Coat:
    """A paint layer kept as ramp and step, so a shadow is always a step down its own ramp."""

    def __init__(self, shape):
        self.ramp = np.zeros(shape, np.uint8)
        self.step = np.zeros(shape, np.int8)

    def lay(self, mask, ramp, step):
        self.ramp[mask] = CODE[ramp]
        self.step[mask] = step[mask] if isinstance(step, np.ndarray) else step

    def shift(self, mask, by):
        self.step[mask] += by[mask] if isinstance(by, np.ndarray) else by

    def image(self):
        return TABLE[self.ramp, np.clip(self.step, 0, DEPTHS[self.ramp])]

    @property
    def on(self):
        return self.ramp > 0


class Chart:
    def __init__(self, length, loop, seed=1, width=270, spare=140):
        self.loop, self.seed, self.w = loop, seed, width + 2 * EDGE
        self.top = loop[1] + spare
        self.h = self.top
        self.span = loop[1] - loop[0]
        r, c = np.mgrid[0:self.h, 0:self.w]
        self.x, self.y = c + .5 - EDGE, self.top - r - .5
        self.shape = (self.h, self.w)
        self.depth = np.zeros(self.shape)
        self.bed, self.ground = Coat(self.shape), Coat(self.shape)
        self.land = np.zeros(self.shape, bool)
        self.beach = np.zeros(self.shape, bool)
        self.surf = np.zeros(self.shape)
        self.shade = np.zeros(self.shape, bool)
        self.props = []
        self.over = np.zeros((*self.shape, 4), np.uint8)
        self.solid = np.zeros(self.shape, bool)
        self.drowned = np.zeros((*self.shape, 4), np.uint8)
        self.count = 0

    def at(self, x, y):
        """Array column and row of a stage point."""
        return x + EDGE, self.top - y

    @contextmanager
    def aside(self, start):
        """Draw noise from a run of its own, so that what is painted afterwards keeps the shape it had."""
        held, self.count = self.count, start
        yield
        self.count = held

    def noise(self, cell, stretch=1.0, tilt=0.0, salt=None):
        """0..1 value noise, long axis turned by tilt degrees, fading into its own foot at the head of the loop."""
        self.count += 1
        rng = np.random.default_rng(self.seed * 1000 + (self.count if salt is None else 500 + salt))
        a = np.radians(tilt)
        u = (self.x * np.cos(a) + self.y * np.sin(a)) / (cell * stretch)
        v = (-self.x * np.sin(a) + self.y * np.cos(a)) / cell
        u, v = u - u.min() + 2, v - v.min() + 2
        grid = rng.random((int(v.max()) + 5, int(u.max()) + 5))
        return self.join(ndimage.map_coordinates(grid, [v, u], order=2, mode="nearest"), 160)

    def fractal(self, cell, octaves=3, **kw):
        total, weight = 0, 0
        for k in range(octaves):
            total = total + self.noise(cell / 2 ** k, **kw) * .55 ** k
            weight += .55 ** k
        return total / weight

    def join(self, field, blend):
        """Make a field at the head of the loop run on into the loop's foot."""
        head, foot = self.top - self.loop[1], self.top - self.loop[0]
        out = field.copy()
        out[:head] = field[foot - head:foot]
        k = np.linspace(1, 0, blend)[:, None]
        out[head:head + blend] = field[foot:foot + blend] * k + field[head:head + blend] * (1 - k) if foot + blend <= self.h else field[head:head + blend]
        return out

    def echoes(self, points):
        """A shape at one end of the loop is drawn again at the other: (points, lowest y that counts)."""
        p = np.asarray(points, float)
        yield p, 0
        if p[:, 1].max() > self.loop[1] - 60:
            yield p - [0, self.span], self.loop[0] - 50
        if p[:, 1].max() > self.loop[0] and p[:, 1].min() < self.loop[0] + 200:
            yield p + [0, self.span], 0

    def mask(self, *shapes, smooth=True, wide=None):
        total = np.zeros(self.shape, bool)
        for shape in shapes:
            for p, low in self.echoes(shape):
                image = Image.new("1", (self.w * 2, self.h * 2))
                pen = ImageDraw.Draw(image)
                c = curve(p, wide is None) if smooth else p
                q = [tuple(v) for v in np.stack(self.at(c[:, 0], c[:, 1]), 1) * 2]
                if wide is None:
                    pen.polygon(q, fill=1)
                else:
                    pen.line(q, fill=1, width=int(wide * 2), joint="curve")
                total |= np.asarray(image)[1::2, ::2] & (self.y >= low)
        return total

    def distance(self, mask, warp=1.0):
        """Signed distance to a shape's edge, negative inside, bent by the chart's own drift so that no edge stays a drawn curve."""
        rows = np.nonzero(mask.any(1))[0]
        r0, r1 = max(0, rows[0] - 110), min(self.h, rows[-1] + 110)
        m = mask[r0:r1]
        d = ndimage.distance_transform_edt(~m) - ndimage.distance_transform_edt(m)
        if warp:
            r, c = np.mgrid[0:r1 - r0, 0:self.w].astype(float)
            bx, by = self.bend
            d = ndimage.map_coordinates(d, [r + by[r0:r1] * warp, c + bx[r0:r1] * warp], order=1, mode="nearest")
        out = np.full(self.shape, 110.0)
        out[r0:r1] = d
        return out

    @cached_property
    def bend(self):
        return tuple(sum((self.noise(cell) - .5) * push for cell, push in ((74, 34), (31, 19), (13, 7))) for _ in range(2))

    def facing(self, field, blur=9):
        """How squarely an edge meets the swell, -1 lee to 1 windward, and the outward direction."""
        gy, gx = np.gradient(ndimage.gaussian_filter(field, blur))
        size = np.hypot(gx, gy) + 1e-6
        gx, gy = gx / size, gy / size
        return gx * WINDWARD[0] + gy * WINDWARD[1], gx, gy

    def comb(self, source, gx, gy, reach=11):
        """Drag noise along a direction field: grooves that run down a slope."""
        r, c = np.mgrid[0:self.h, 0:self.w].astype(float)
        total = 0
        for k in np.linspace(-reach, reach, 9):
            total = total + ndimage.map_coordinates(source, [r + gy * k, c + gx * k], order=1, mode="nearest")
        total /= 9
        return (total - total.min()) / (np.ptp(total) + 1e-6)

    def raise_to(self, value):
        self.depth = np.maximum(self.depth, value)

    def rank(self, field, where=None):
        """A field evened out so that a threshold is a share of the area."""
        pick = field[where] if where is not None else field.ravel()
        edges = np.quantile(pick, np.linspace(0, 1, 65))
        return np.interp(field, edges, np.linspace(0, 1, 65))

    def relief(self, height, gain=1.0):
        """Slope towards the sun, for steps up and down a ramp."""
        gy, gx = np.gradient(height)
        return (gx * .74 + gy * .67) * gain

    def add(self, image, x, y, tall=8, cast=True, sway=None, wet=False):
        """A prop standing at a stage point: drawn in order down the screen, with a shadow as long as the hour."""
        for dy in (0, *((-self.span,) if y > self.loop[1] - 80 else ()), *((self.span,) if self.loop[0] - 80 < y < self.loop[0] + 140 else ())):
            if -60 < y + dy < self.top + 60:
                self.props.append((self.top - y - dy, x + EDGE, image, tall, cast, wet))

    def silhouette(self, image, cx, cy, target, scale=1.0):
        h, w = image.shape[:2]
        ys, xs = np.nonzero(image[..., 3])
        if scale != 1:
            ys, xs = (ys - h / 2) * scale + h / 2, (xs - w / 2) * scale + w / 2
        r, c = np.round(ys + cy - h // 2).astype(int), np.round(xs + cx - w // 2).astype(int)
        ok = (r >= 0) & (r < self.h) & (c >= 0) & (c < self.w)
        target[r[ok], c[ok]] = True

    def throw(self, long=1.7):
        """Every prop's shadow on ground and water."""
        for cy, cx, image, tall, cast, _ in self.props:
            if not cast:
                continue
            reach = tall * long
            if cast == "palm":
                self.silhouette(image, cx + SUN[0] * reach, cy + SUN[1] * reach, self.shade, .92)
                for t in np.arange(0, reach, .7):
                    r, c = int(cy + 3 + SUN[1] * t), int(cx + SUN[0] * t)
                    if 0 <= r < self.h and 0 <= c < self.w:
                        self.shade[r, c] = True
                continue
            for t in np.arange(0, reach + 1, 1.5):
                self.silhouette(image, cx + SUN[0] * t, cy + SUN[1] * t, self.shade, 1 - (.55 if cast == "peak" else .12) * t / max(reach, 1))

    def sink(self, image, x, y):
        """A picture lying under water, seen through it."""
        h, w = image.shape[:2]
        ys, xs = np.nonzero(image[..., 3])
        rows, cols = ys + int(round(self.top - y)) - h // 2, xs + x + EDGE - w // 2
        ok = (rows >= 0) & (rows < self.h) & (cols >= 0) & (cols < self.w)
        self.drowned[rows[ok], cols[ok]] = image[ys[ok], xs[ok]]

    def floor(self):
        """Everything on the bottom, running a little way under the land so that ripples never find a gap."""
        bed = self.bed.image()
        bed[self.drowned[..., 3] > 0] = self.drowned[self.drowned[..., 3] > 0]
        bed[ndimage.distance_transform_edt(self.land) > 4] = 0
        return bed

    def stand(self):
        for cy, cx, image, *_ , wet in sorted(self.props, key=lambda p: p[0]):
            h, w = image.shape[:2]
            ys, xs = np.nonzero(image[..., 3])
            r, c = ys + int(round(cy)) - h // 2, xs + int(round(cx)) - w // 2
            ok = (r >= 0) & (r < self.h) & (c >= 0) & (c < self.w)
            self.over[r[ok], c[ok]] = image[ys[ok], xs[ok]]
            if wet:
                self.solid[r[ok], c[ok]] = True

    def cells(self, height, tall=300):
        """Cut the chart into tiles: (name suffix, centre x, centre y, slices)."""
        half = self.w // 2
        for k, y0 in enumerate(range(0, self.loop[1], tall)):
            y1 = min(self.loop[1], y0 + tall)
            if y0 < self.loop[0] < y1:
                parts = [(y0, self.loop[0], "a"), (self.loop[0], y1, "b")]
            else:
                parts = [(y0, y1, "")]
            for a, b, part in parts:
                for side, c0 in (("w", 0), ("e", half)):
                    yield f"{k:02d}{part}{side}", c0 + half // 2 - EDGE, b - (b - a) // 2, (slice(self.top - b, self.top - a), slice(c0, c0 + half))
