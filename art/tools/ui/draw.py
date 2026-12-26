"""A pixel canvas: every mark lands on whole pixels in one palette colour."""
import numpy as np

ROUND = {0: [], 1: [1], 2: [2, 1], 3: [3, 1, 1], 4: [4, 2, 1, 1], 5: [5, 3, 2, 1, 1], 6: [6, 4, 3, 2, 1, 1]}


def rounded(w, h, r=0, corners="abcd"):
    """Boolean plate with pixel-round corners; corners named a b / d c clockwise from top left."""
    m = np.ones((h, w), bool)
    for k, cut in enumerate(ROUND[r]):
        if "a" in corners:
            m[k, :cut] = False
        if "b" in corners:
            m[k, w - cut:] = False
        if "c" in corners:
            m[h - 1 - k, w - cut:] = False
        if "d" in corners:
            m[h - 1 - k, :cut] = False
    return m


def inside(points, w, h):
    """Polygon fill sampled at pixel centres."""
    y, x = np.mgrid[0:h, 0:w] + .5
    hit = np.zeros((h, w), bool)
    p = np.asarray(points, float)
    for (x0, y0), (x1, y1) in zip(p, np.roll(p, -1, 0)):
        cross = (y0 > y) != (y1 > y)
        hit ^= cross & (x < (x1 - x0) * (y - y0) / (y1 - y0 if y1 != y0 else 1e-9) + x0)
    return hit


def outline(m, corners=False):
    """Pixels just outside a mask."""
    p = np.pad(m, 1)
    near = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    if corners:
        near |= p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:]
    return near & ~m


def shift(m, dx, dy):
    out = np.zeros_like(m)
    h, w = m.shape[:2]
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    out[yd, xd] = m[ys, xs]
    return out


class Art:
    def __init__(self, w, h, fill=None):
        self.a = np.zeros((h, w, 4), np.uint8)
        if fill:
            self.a[:] = fill

    @property
    def w(self):
        return self.a.shape[1]

    @property
    def h(self):
        return self.a.shape[0]

    def px(self, x, y, colour):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[y, x] = colour

    def rect(self, x, y, w, h, colour):
        x0, y0, x1, y1 = max(0, x), max(0, y), min(self.w, x + w), min(self.h, y + h)
        if x1 > x0 and y1 > y0:
            self.a[y0:y1, x0:x1] = colour

    def box(self, x, y, w, h, colour, t=1):
        for k in range(t):
            self.rect(x + k, y + k, w - 2 * k, 1, colour)
            self.rect(x + k, y + h - 1 - k, w - 2 * k, 1, colour)
            self.rect(x + k, y + k, 1, h - 2 * k, colour)
            self.rect(x + w - 1 - k, y + k, 1, h - 2 * k, colour)

    def line(self, x0, y0, x1, y1, colour, dash=None, t=1):
        """dash=(on, off) skips pixels along the run."""
        dx, dy = abs(x1 - x0), abs(y1 - y0)
        n = max(dx, dy)
        for k in range(n + 1):
            if dash and k % sum(dash) >= dash[0]:
                continue
            x = x0 + (round((x1 - x0) * k / n) if n else 0)
            y = y0 + (round((y1 - y0) * k / n) if n else 0)
            self.rect(x, y, t if dy >= dx else 1, t if dx > dy else 1, colour)

    def path(self, points, colour, dash=None, t=1):
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            self.line(x0, y0, x1, y1, colour, dash, t)

    def mask(self, m, colour, x=0, y=0):
        h, w = m.shape
        x0, y0, x1, y1 = max(0, x), max(0, y), min(self.w, x + w), min(self.h, y + h)
        if x1 > x0 and y1 > y0:
            self.a[y0:y1, x0:x1][m[y0 - y:y1 - y, x0 - x:x1 - x]] = colour

    def poly(self, points, colour):
        self.mask(inside(points, self.w, self.h), colour)

    def disc(self, cx, cy, r, colour, ry=None):
        y, x = np.mgrid[0:self.h, 0:self.w] + .5
        self.mask(((x - cx) / r) ** 2 + ((y - cy) / (ry or r)) ** 2 <= 1, colour)

    def ring(self, cx, cy, r, t, colour, ry=None):
        y, x = np.mgrid[0:self.h, 0:self.w] + .5
        d = ((x - cx) / r) ** 2 + ((y - cy) / (ry or r)) ** 2
        e = ((x - cx) / (r - t)) ** 2 + ((y - cy) / ((ry or r) - t)) ** 2
        self.mask((d <= 1) & (e > 1), colour)

    def blit(self, image, x=0, y=0):
        image = image.a if isinstance(image, Art) else image
        self.mask(image[..., 3] > 0, None, x, y) if False else None
        h, w = image.shape[:2]
        x0, y0, x1, y1 = max(0, x), max(0, y), min(self.w, x + w), min(self.h, y + h)
        if x1 > x0 and y1 > y0:
            src = image[y0 - y:y1 - y, x0 - x:x1 - x]
            on = src[..., 3] > 0
            self.a[y0:y1, x0:x1][on] = src[on]

    def solid(self):
        return self.a[..., 3] > 0

    def remap(self, table):
        """Swap exact colours: {from: to}."""
        for a, b in table.items():
            self.a[(self.a == a).all(-1)] = b

    def scaled(self, k):
        return np.repeat(np.repeat(self.a, k, 0), k, 1)


def tint(image, colour):
    """Every opaque pixel in one colour."""
    out = np.zeros_like(image)
    out[image[..., 3] > 0] = colour
    return out


def nine(image, box, w, h):
    """Stretch a nine-slice: box is the centre (x, y, w, h); edges and centre tile."""
    cx, cy, cw, ch = box
    ih, iw = image.shape[:2]
    left, top, right, bottom = cx, cy, iw - cx - cw, ih - cy - ch
    out = np.zeros((h, w, 4), np.uint8)
    cols = [(0, left, 0, left), (left, w - right, cx, cx + cw), (w - right, w, iw - right, iw)]
    rows = [(0, top, 0, top), (top, h - bottom, cy, cy + ch), (h - bottom, h, ih - bottom, ih)]
    for y0, y1, sy0, sy1 in rows:
        for x0, x1, sx0, sx1 in cols:
            if y1 <= y0 or x1 <= x0:
                continue
            tile = image[sy0:sy1, sx0:sx1]
            reps = (-(-(y1 - y0) // tile.shape[0]), -(-(x1 - x0) // tile.shape[1]), 1)
            out[y0:y1, x0:x1] = np.tile(tile, reps)[:y1 - y0, :x1 - x0]
    return out
