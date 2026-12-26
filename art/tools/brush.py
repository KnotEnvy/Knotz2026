"""Drawing on a sheet that joins itself on all four sides: curves, tapered strokes, filled shapes, heights and the light on them. x runs right, j runs up."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

from cloud import fleece


def curve(points, step=.5, closed=False):
    """A smooth line through the points, as evenly spaced samples."""
    p = np.asarray(points, float)
    p = np.vstack([p[-1], p, p[:2]]) if closed else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        t = np.arange(0, 1, step / max(step, np.hypot(*(c - b)[:2])))[:, None]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack([*out, p[-2][None]])


def ragged(points, seed, rough=.18, depth=4, closed=True):
    """A coast through the points: every stretch broken again and again, by less each time."""
    rng = np.random.default_rng(seed)
    p = [np.asarray(q, float) for q in points] + ([np.asarray(points[0], float)] if closed else [])
    for _ in range(depth):
        out = [p[0]]
        for a, b in zip(p, p[1:]):
            far = b - a
            long_ = np.hypot(*far)
            if long_ > 3 and far[0]:
                out.append((a + b) / 2 + np.array([-far[1], far[0]]) * rng.uniform(-rough, rough))
            out.append(b)
        p = out
    return np.array(p[:-1] if closed else p)


class Sheet:
    def __init__(self, w, h, left=0):
        self.w, self.h, self.left = w, h, left

    def blank(self, value=0.0, kind=float):
        return np.full((self.h, self.w), value, kind)

    def climb(self):
        """How far up each row lies."""
        return (self.h - .5 - np.arange(self.h))[:, None]

    def across(self):
        return (np.arange(self.w) + .5 + self.left)[None]

    def drift(self, seed, wide, tall, lean=0):
        """Slow noise, 0 to 1: so many swells across and up, slanting by whole swells."""
        u, v = np.broadcast_arrays((self.across() - self.left) / self.w, self.climb() / self.h)
        return fleece(u * wide, v * tall + u * lean, seed, wide, tall)

    def cell(self, x, j):
        return (self.h - 1 - np.floor(j).astype(int)) % self.h, (np.floor(x).astype(int) - self.left) % self.w

    def window(self, x, j, reach, tall=None):
        """The cells within reach of a point and how far each lies from it."""
        tall = tall or reach
        xs, js = np.arange(int(np.floor(x - reach)), int(np.ceil(x + reach)) + 1), np.arange(int(np.floor(j - tall)), int(np.ceil(j + tall)) + 1)
        xs, js = xs[:self.w], js[:self.h]
        return np.ix_((self.h - 1 - js) % self.h, (xs - self.left) % self.w), xs[None] + .5 - x, js[:, None] + .5 - j

    def fill(self, outline):
        image = Image.new("1", (self.w * 3, self.h * 3))
        pen = ImageDraw.Draw(image)
        for a in (0, 1, 2):
            for b in (0, 1, 2):
                pen.polygon([(x - self.left + a * self.w, (self.h - 1 - j) + b * self.h) for x, j in outline], fill=1)
        a = np.array(image)
        return a[self.h:2 * self.h, self.w:2 * self.w]

    def stroke(self, line, width):
        """A line as wide as asked at each of its samples."""
        out = self.blank(False, bool)
        width = np.broadcast_to(width, len(line))
        for (x, j), wide in zip(line, width):
            if wide <= 1:
                if wide > 0:
                    out[self.cell(np.array([x]), np.array([j]))] = True
                continue
            at, dx, dj = self.window(x, j, wide / 2 + 1)
            out[at] |= dx * dx + dj * dj < wide * wide / 4
        return out

    def far(self, mask):
        """How far each cell lies outside the shape, across the joins."""
        pad = 60
        return ndimage.distance_transform_edt(~np.pad(mask, pad, "wrap"))[pad:-pad, pad:-pad]


def shifted(field, right, up):
    return np.roll(field, (-up, right), (0, 1))


def sway(line, amount, waves, phase=0.0):
    """Bend a line to and fro across its own way."""
    t = np.linspace(0, 1, len(line))
    d = np.gradient(line, axis=0)
    n = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(1e-6, np.hypot(*d.T))[:, None]
    return line + n * (amount * np.sin(2 * np.pi * waves * t + phase))[:, None]


def melt(a, b, k):
    """The higher of two heights with the crease between them filled."""
    if k <= 0:
        return np.maximum(a, b)
    t = np.clip(.5 + .5 * (a - b) / k, 0, 1)
    return b + (a - b) * t + k * t * (1 - t)


def leaning(height, soft=0.0):
    """How far each cell faces the light, which comes low from the upper left."""
    f = ndimage.gaussian_filter(height, soft, mode="wrap") if soft else height
    return (shifted(f, -1, 1) - shifted(f, 1, -1)) / 2 * .6 + (shifted(f, -1, 0) - shifted(f, 1, 0)) / 2 * .4


def shaded(height, fall=.7, reach=30):
    """What lies in the shadow of something higher towards the light."""
    dark = np.full_like(height, -1e9)
    for n in range(1, reach):
        dark = np.maximum(dark, shifted(height, n, -n) - n * 1.41 * fall)
    return dark - height


def tidy(level, solid, least=5):
    """Give every scrap smaller than `least` the tone around it."""
    level = level.copy()
    for tone in np.unique(level[solid]):
        parts, count = ndimage.label((level == tone) & solid, np.ones((3, 3)))
        if not count:
            continue
        size = ndimage.sum_labels(np.ones_like(parts), parts, np.arange(count + 1))
        small = (parts > 0) & (size[parts] < least)
        if small.any():
            keep = solid & ~small
            _, (a, b) = ndimage.distance_transform_edt(~keep, return_indices=True)
            level[small] = level[a, b][small]
    return level


def whole(mask, least=6):
    """The shape without crumbs and pinholes."""
    for flip in (False, True):
        m = ~mask if flip else mask
        parts, count = ndimage.label(m)
        size = ndimage.sum_labels(np.ones_like(parts), parts, np.arange(count + 1))
        small = (parts > 0) & (size[parts] < least)
        mask = mask | small if flip else mask & ~small
    return mask


class Mass:
    """Heights built up from domes, with the creases between them filled."""

    def __init__(self, sheet, seed):
        self.sheet, self.high, self.rng = sheet, sheet.blank(-9.0), np.random.default_rng(seed)

    def dome(self, x, j, r, top, tall=1.0, k=1.5, flat=2.0):
        at, dx, dj = self.sheet.window(x, j, r, r * tall)
        d = np.clip((dx / r) ** 2 + (dj / (r * tall)) ** 2, 0, None)
        lens = np.where(d < 1, top * np.clip(1 - d ** (flat / 2), 0, 1) ** .5, -9)
        self.high[at] = np.where(d < 1, melt(self.high[at], lens, k), self.high[at])

    def puff(self, x, j, r, top, buds=6, k=1.2):
        """A head of cumulus: one dome and a few smaller ones on its rim, most of them towards the light."""
        self.dome(x, j, r, top, .9, k)
        for a in self.rng.uniform(0, 2 * np.pi, buds):
            s = r * self.rng.uniform(.34, .58)
            self.dome(x + np.cos(a) * r * .8, j + np.sin(a) * r * .72, s, top * self.rng.uniform(.55, .95), .9, k * .6)

    def street(self, points, sizes, gap=.95, top=1.1, buds=5, loose=.3):
        """Heads in file, swelling and dying as the sizes say."""
        line = curve(points, .5)
        at = 0
        while at < len(line):
            r = np.interp(at / len(line), np.linspace(0, 1, len(sizes)), sizes) * self.rng.uniform(1 - loose, 1 + loose)
            if r > .9:
                x, j = line[at] + self.rng.uniform(-loose, loose, 2) * r
                self.puff(x, j, r, r * top, buds if r > 3 else 2)
            at += max(3, int(r * gap * 2 * self.rng.uniform(.8, 1.2 + loose * .6)))

    def plume(self, points, widths, top, k=2.0):
        """A long smooth ribbon of ice cloud."""
        line = curve(points, 1)
        for t, (x, j) in zip(np.linspace(0, 1, len(line)), line):
            r = np.interp(t, np.linspace(0, 1, len(widths)), widths)
            if r > .6:
                self.dome(x, j, r, np.interp(t, (0, .2, .8, 1), (top * .5, top, top, top * .4)), 1, k, 3)
