"""Explosions drawn as one form: a white flash, fire that tears into tongues and hooks round dark gaps, one body of smoke lit from the
upper left that thins and leaves with the wind."""
from functools import partial

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

import palette

SS = 4
WIND = np.array((.53, -.85)) / np.hypot(.53, .85)
SMOKE = 10
CRIMPS = ((25, .46), (80, .3), (138, .4), (196, .27), (251, .44), (312, .33))


def noise(size, cell, seed):
    rng = np.random.default_rng(seed)
    n = int(size / cell) + 4
    grid = rng.random((n, n))
    axis = np.arange(size) / cell + 1
    yy, xx = np.meshgrid(axis, axis, indexing="ij")
    return ndimage.map_coordinates(grid, [yy, xx], order=3, mode="nearest")


def disc(x, y, rx, ry=None, turn=0):
    ry = rx if ry is None else ry
    if min(rx, ry) < .3:
        return []
    a = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
    px, py = rx * np.cos(a), ry * np.sin(a)
    return [np.stack([x + px * c - py * s, y + px * s + py * c], 1)]


def puff(x, y, r, turn=0, squash=1.0):
    """A head of smoke: a mass with smaller ones seated on its rim, which roll round as it turns."""
    out = disc(x, y, r, r * squash)
    for angle, size in CRIMPS:
        a = np.radians(angle + turn)
        out += disc(x + np.cos(a) * r * (1 - size * .35), y + np.sin(a) * r * squash * (1 - size * .35), r * size)
    return out


def _stroke(x0, y0, x1, y1, bend, wide, profile):
    if wide < .5:
        return []
    a, b = np.array((x0, y0), float), np.array((x1, y1), float)
    along = b - a
    mid = (a + b) / 2 + np.array((-along[1], along[0])) / max(1e-6, np.hypot(*along)) * bend
    s = np.linspace(0, 1, 18)[:, None]
    points = (1 - s) ** 2 * a + 2 * s * (1 - s) * mid + s ** 2 * b
    heading = 2 * (1 - s) * (mid - a) + 2 * s * (b - mid)
    normal = np.stack([-heading[:, 1], heading[:, 0]], 1) / np.maximum(1e-6, np.hypot(heading[:, 0], heading[:, 1]))[:, None]
    half = (wide / 2 * profile(s[:, 0]))[:, None]
    return [np.concatenate([points + normal * half, (points - normal * half)[::-1]])], half[0, 0]


def lick(x0, y0, x1, y1, bend, wide):
    """A tongue: fat at the root, bent sideways by bend, drawn out to a point."""
    made = _stroke(x0, y0, x1, y1, bend, wide, lambda s: np.sqrt(np.sin(np.pi * (.18 + .82 * s))))
    return made[0] + disc(x0, y0, made[1]) if made else []


def sliver(x0, y0, x1, y1, bend, wide):
    """A hook or a shred: pointed at both ends, a crescent when bent."""
    made = _stroke(x0, y0, x1, y1, bend, wide, lambda s: np.sin(np.pi * s) ** .7)
    return made[0] if made else []


def slab(x0, y0, x1, y1, wide):
    """A straight length of wall, square at both ends."""
    a, b = np.array((x0, y0), float), np.array((x1, y1), float)
    long = np.hypot(*(b - a))
    if wide < .5 or long < .5:
        return []
    side = np.array((a[1] - b[1], b[0] - a[0])) / long * wide / 2
    return [np.array((a + side, b + side, b - side, a - side))]


JAGS = ((0, .9, -.7, .5, -1, .4, 0), (0, -.8, .6, -1, .3, -.5, 0), (0, .5, -1, .7, -.4, .8, 0), (0, -1, .4, -.6, .9, -.3, 0))
STEPS = (0, .16, .3, .5, .66, .84, 1)


def crooked(x0, y0, x1, y1, jag, way):
    a, b = np.array((x0, y0), float), np.array((x1, y1), float)
    side = np.array((a[1] - b[1], b[0] - a[0])) / max(1e-6, np.hypot(*(b - a)))
    return np.array([a + (b - a) * at + side * jag * off for at, off in zip(STEPS, JAGS[int(round(way)) % len(JAGS)])])


def fork(x0, y0, x1, y1, wide, jag, way=0):
    """A stroke of lightning: a crooked line, thick where it starts and drawn out to a point."""
    if wide < .5:
        return []
    points = crooked(x0, y0, x1, y1, jag, way)
    heading = np.gradient(points, axis=0)
    normal = np.stack([-heading[:, 1], heading[:, 0]], 1) / np.maximum(1e-6, np.hypot(heading[:, 0], heading[:, 1]))[:, None]
    half = (wide / 2 * np.maximum(.14, (1 - np.array(STEPS)) ** .7))[:, None]
    return [np.concatenate([points + normal * half, (points - normal * half)[::-1]])]


def shape(role, kind, *keys):
    """One drawn shape and where it is at each key frame: (frame, *what the kind takes). It is there from its first key to its last."""
    return role, kind, np.array(keys, float)


fire, tear, smoke, rift, fold = (partial(shape, role) for role in ("fire", "tear", "smoke", "rift", "fold"))


def keyed(t, keys):
    keys = np.asarray(keys, float)
    return [np.interp(t, keys[:, 0], column) for column in keys[:, 1:].T]


def moved(mask, dx, dy):
    out = np.zeros_like(mask)
    h, w = mask.shape
    out[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = mask[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]
    return out


class Blast:
    """shapes: fire and smoke, with tears cut from the fire, rifts cut from the smoke and folds where the smoke turns under into its own shadow.

    flash: discs (x, y, radius) of the first frame. heat: (frame, colour at the edge of the fire, colour at its deepest, pixels to each hotter
    plane) on the fire ramp. tone: (frame, tone of the smoke). relief: how deep its lit side and its shadow run.
    flecks: (angle, far, born, last) bright crumbs thrown clear, straight and unslowed where there is no air.
    """

    def __init__(self, size, frames, shapes, flash, heat, tone=((0, 0),), flecks=(), rim=(1.0, 1.9), relief=(8, 5), straight=False, ramp=None):
        self.shape = size if isinstance(size, tuple) else (size, size)
        self.frames, self.shapes, self.flash, self.heat, self.tone, self.flecks = frames, shapes, flash, heat, tone, flecks
        self.rim, self.relief, self.straight, self.ramp = rim, relief, straight, ramp

    def masks(self, t, shape, place):
        """Shapes go down in the order listed: a tear cuts the fire under it, a rift the smoke, and whatever is listed later lies over the cut."""
        w, h = shape
        sheets = {name: Image.new("1", (w * SS, h * SS)) for name in ("fire", "smoke", "fold")}
        for role, kind, keys in self.shapes:
            if not keys[0, 0] <= t <= keys[-1, 0]:
                continue
            pen = ImageDraw.Draw(sheets[{"tear": "fire", "rift": "smoke"}.get(role, role)])
            for outline in kind(*keyed(t, keys)):
                pen.polygon([tuple(p) for p in place(outline) * SS], fill=int(role not in ("tear", "rift")))
        return {name: np.array(sheet, bool) for name, sheet in sheets.items()}

    def images(self, mirrored=False):
        """mirrored: the same blast turned over about the wind, for a second look that still leaves the same way."""
        w, h = self.shape
        return paint(self.shape, self.frames, [(self, w / 2, h / 2, 0, mirrored)], self.relief, self.ramp)


def paint(size, frames, acts, relief=(8, 5), ramp=None):
    """Blasts (blast, x, y, delay, mirrored) on one canvas, shaded together so their smoke is one body."""
    return finished([colourise(grid(size, acts, t, relief), ramp) for t in range(frames)])


def grid(size, acts, t, relief):
    w, h = size
    yy, xx = (np.mgrid[0:h * SS, 0:w * SS] + .5) / SS
    burning, cloud, crease = np.zeros(xx.shape, bool), np.zeros(xx.shape, bool), np.zeros(xx.shape, bool)
    edge, deepest, band, tone = np.full(xx.shape, -9.0), np.full(xx.shape, -9.0), np.ones(xx.shape), np.full(xx.shape, 9.0)
    flashes, crumbs = [], []
    for blast, x, y, delay, mirrored in acts:
        u = t - delay
        if not 0 <= u < blast.frames:
            continue
        origin = np.array((x, y))

        def place(points, origin=origin, mirrored=mirrored):
            points = np.asarray(points, float)
            if mirrored:
                points = 2 * (points @ WIND)[..., None] * WIND - points
            return points + origin

        crumbs.append((blast, u, place))
        if u == 0:
            flashes.append((blast, place))
            continue
        masks = blast.masks(u, size, place)
        alight = masks["fire"]
        low, high, wide = keyed(u, blast.heat)
        hotter = alight & (high > deepest)
        edge[hotter], deepest[hotter], band[hotter] = low, high, wide
        burning |= alight
        billow = masks["smoke"]
        tone[billow] = np.minimum(tone[billow], keyed(u, blast.tone)[0])
        cloud |= billow
        crease |= masks["fold"]
    colour = np.full(xx.shape, -1)
    if cloud.any():
        toward, away = (max(1, int(round(k * SS * .7))) for k in relief)
        lit, shade = cloud & ~moved(cloud, toward, toward), cloud & ~moved(cloud, -away, -away)
        level = np.floor(tone) + (lit & ~shade) - ((shade & ~lit) | crease)
        colour[cloud] = (SMOKE + np.clip(level, 0, 4))[cloud]
    if burning.any():
        depth = ndimage.distance_transform_edt(burning) / SS
        lean = int(SS * .8)
        depth = np.minimum(depth, np.where(moved(burning, -lean, -lean), moved(depth, -lean, -lean), 0) + .5)
        colour[burning] = np.clip(np.floor(np.minimum(deepest, edge + depth / band)), 0, 6)[burning]
    for blast, place in flashes:
        for trim, level in ((0, 4), (blast.rim[0], 5), (blast.rim[1], 6)):
            for x, y, r in blast.flash:
                cx, cy = place((x, y))
                colour[np.hypot(xx - cx, yy - cy) < r - trim] = level
    out = vote(colour, w, h)
    for _ in range(2):
        out = _absorb(out)
    for blast, u, place in crumbs:
        _crumbs(out, blast, u, place)
    return out


def _crumbs(grid, blast, t, place):
    h, w = grid.shape
    for angle, far, born, last in blast.flecks:
        u = t - born
        if not 0 < u <= last - born:
            continue
        a = np.radians(angle)
        way = np.array((np.sin(a), -np.cos(a)))
        fresh = u / (last - born)
        d = far * fresh if blast.straight else far * (1 - np.exp(-u * .7))
        for k, level in enumerate((5 if fresh < .4 else 4 if fresh < .75 else 3, 4 if fresh < .4 else 3 if fresh < .75 else 2)):
            x, y = np.floor(place(way * (d - k * 1.2))).astype(int)
            if 0 <= x < w and 0 <= y < h and grid[y, x] < 0:
                grid[y, x] = level


def vote(colour, width, height, scale=SS):
    blocks = colour.reshape(height, scale, width, scale).transpose(0, 2, 1, 3).reshape(height, width, -1)
    values = np.unique(colour)
    votes = np.stack([(blocks == v).sum(-1) for v in values], -1)
    return values[votes.argmax(-1)]


def finished(images, least=3):
    last = max(k for k, i in enumerate(images) if (i[..., 3] > 0).sum() >= least)
    return images[:last + 1]


def _absorb(grid):
    cells = grid.tolist()
    out = grid.copy()
    h, w = grid.shape
    for y in range(1, h - 1):
        above, row, below = cells[y - 1], cells[y], cells[y + 1]
        for x in range(1, w - 1):
            v = row[x]
            cross = (above[x], below[x], row[x - 1], row[x + 1])
            if v < 0 or v in cross:
                continue
            count = sum(line[k] == v for line in (above, row, below) for k in (x - 1, x, x + 1))
            if count < 3 or cross.count(cross[0]) >= 3:
                out[y, x] = max(sorted(set(cross)), key=cross.count)
    return out


def colourise(grid, ramp=None):
    """ramp: the (ramp, step) each fire level takes instead, for bursts that are not fire."""
    out = np.zeros((*grid.shape, 4), np.uint8)
    for v in np.unique(grid):
        if v >= 0:
            out[grid == v] = (*palette.rgb(*(("smoke", v - SMOKE) if v >= SMOKE else ramp[v] if ramp else ("fire", v))), 255)
    return out


FLASH = [[(0, 0, 4.3), (-3.5, -1, 2.6), (2.2, -3.2, 2.3), (2.8, 2.6, 2.6)],
         [(0, 0, 7.5), (-6.5, -2, 4.8), (3, -6.5, 4.2), (7, 1.5, 4.6), (-1, 7, 4.4), (-10, 4, 2), (9.5, -6.5, 1.8)],
         [(0, 0, 13), (-10, -6, 8), (8, -10, 7), (13, 3, 8), (-4, 12, 8), (-14, 6, 5), (5, 14, 5), (15, -9, 4), (-9, -14, 4.5)]]


def large():
    shapes = [
        smoke(puff, (3, 2, 0, 14, 0), (11, 6, -6, 22, 40), (14, 12, -18, 13, 70), (16, 16, -26, 4, 90)),
        smoke(puff, (4, -8, 6, 10, 90), (12, -9, 1, 15, 60), (15, -2, -8, 5, 90)),
        smoke(puff, (5, 10, -8, 9, 200), (13, 21, -28, 14, 260), (16, 28, -40, 5, 300)),
        smoke(sliver, (9, 14, -20, 26, -34, 3, 6), (13, 22, -34, 40, -50, 4, 6), (17, 36, -46, 47, -55, 3, 3.5)),
        smoke(sliver, (10, -2, -22, 8, -34, -3, 5), (14, 4, -34, 16, -48, -4, 5), (17, 12, -44, 20, -54, -3, 3)),
        smoke(sliver, (12, -10, 0, 8, -16, 4, 8), (15, -2, -10, 16, -28, 4, 7), (17, 6, -20, 20, -34, 4, 4)),
        smoke(sliver, (13, 6, -10, 24, -28, -3, 8), (15, 14, -22, 30, -38, -3, 7), (17, 22, -32, 34, -44, -3, 4)),
        rift(sliver, (11, 0, -4, 20, -22, 2, 0), (16, 2, -10, 28, -32, 3, 5)),
        fold(sliver, (7, -6, -14, 16, 0, -9, 4), (11, -2, -22, 22, -6, -10, 5), (15, 8, -32, 26, -20, -8, 3)),
        fold(sliver, (8, -18, 2, -2, 14, -7, 3.5), (12, -18, -2, 0, 10, -8, 4), (15, -8, -10, 6, -2, -6, 2.5)),
        fire(disc, (1, 0, 0, 16), (2, 0, 0, 20), (4, 0, 0, 22), (8, -2, 2, 22), (11, -5, 5, 17)),
        fire(disc, (1, -12, -7, 9), (2, -14, -8, 12), (4, -15, -9, 13), (8, -17, -10, 11)),
        fire(disc, (1, 9, -12, 8), (2, 10, -14, 11), (4, 11, -15, 12), (8, 13, -18, 10)),
        fire(disc, (1, 14, 3, 8), (2, 16, 4, 11), (4, 18, 5, 12), (7, 20, 5, 10)),
        fire(disc, (1, -4, 13, 8), (2, -5, 15, 11), (4, -6, 16, 13), (9, -7, 18, 11)),
        fire(disc, (1, -17, 6, 5), (2, -19, 7, 7), (4, -21, 8, 8), (7, -23, 9, 7)),
        fire(disc, (1, 6, 16, 5), (2, 7, 18, 7), (4, 8, 20, 8), (7, 9, 22, 7)),
        tear(disc, (5, 32, -32, 8), (10, 17, -17, 17)),
        tear(disc, (5, 32, 19, 6), (10, 17, 12, 13)),
        tear(disc, (6, -36, -4, 6), (11, -21, -2, 11)),
        tear(disc, (6, 0, 38, 6), (11, -2, 23, 10)),
        tear(sliver, (4, -6, -10, 14, 4, -5, 1.5), (6, -5, -11, 16, 2, -6, 7), (11, -4, -14, 18, -2, -7, 22)),
        tear(sliver, (5, -14, 8, 4, 14, 4, 1.5), (7, -15, 8, 5, 15, 4, 5), (11, -16, 9, 6, 16, 4, 13)),
        tear(sliver, (5, -16, -6, -4, -18, 3, 1.5), (7, -17, -6, -4, -19, 3, 5), (11, -18, -6, -4, -20, 3, 12)),
        tear(sliver, (4, 12, -8, 20, 10, -4, 1.5), (6, 13, -9, 21, 10, -4, 6), (10, 14, -10, 22, 10, -5, 16)),
        fire(lick, (2, -10, -9, -17, -18, -2, 9), (4, -12, -10, -24, -27, -3, 12), (9, -12, -18, -17, -36, -5, 6)),
        fire(lick, (2, 6, -9, 13, -18, 2, 10), (4, 8, -12, 21, -28, 3, 14), (10, 15, -24, 28, -42, 6, 7)),
        fire(lick, (2, 12, 2, 20, 4, -2, 8), (4, 16, 2, 30, 6, -3, 11), (8, 22, 0, 36, -6, -5, 5)),
        fire(lick, (2, -3, 10, -5, 19, 2, 8), (4, -4, 14, -8, 30, 3, 11), (8, -6, 18, -6, 33, 4, 5)),
        fire(lick, (2, -12, 4, -20, 7, -2, 8), (4, -16, 6, -31, 10, -3, 10), (9, -20, 4, -34, 2, -5, 5)),
        fire(lick, (3, 9, 12, 15, 20, 1, 7), (4, 10, 14, 19, 25, 2, 8), (7, 13, 16, 24, 23, 3, 4)),
        fire(sliver, (8, -18, -6, 2, 18, 9, 9), (13, -15, -1, 2, 15, 7, 4)),
        fire(sliver, (8, -6, -18, 14, -14, -6, 7), (12, 0, -24, 16, -22, -5, 3.5)),
        fire(sliver, (8, 20, -6, 14, 14, -7, 6), (11, 24, -10, 20, 8, -6, 3.5)),
    ]
    flecks = [(a, 44 + (k % 3) * 3, 1 + k % 2, 6 + k % 3) for k, a in enumerate((8, 52, 118, 141, 196, 249, 283, 331))]
    heat = [(1, 4.5, 6.9, 2.5), (2, 4, 6.9, 3.5), (3, 3.7, 6.5, 5), (4, 3.4, 5.9, 5), (6, 3, 5.5, 5), (8, 2.4, 4.9, 4), (10, 2, 4, 4), (12, 1.3, 3, 3), (14, 1, 2, 3)]
    return Blast(112, 18, shapes, FLASH[2], heat, [(3, 1), (8, 1), (11, 2), (16, 3)], flecks, rim=(1.2, 2.6), relief=(13, 6))


def medium():
    shapes = [
        smoke(puff, (2, 1, 0, 8, 0), (7, 4, -4, 12, 40), (9, 8, -11, 9, 70), (11, 12, -17, 4, 90)),
        smoke(puff, (3, -5, 3, 6, 90), (8, -5, 0, 8, 60), (10, -1, -5, 4, 90)),
        smoke(puff, (3, 6, -5, 5, 200), (8, 12, -16, 8, 260), (11, 17, -24, 4, 300)),
        smoke(sliver, (6, 8, -11, 15, -19, 2, 4), (9, 13, -20, 23, -29, 2, 4.5), (11, 19, -25, 27, -31, 2, 3.5)),
        smoke(sliver, (8, -5, -1, 5, -10, 2, 5), (10, 0, -7, 10, -17, 2, 5), (11, 3, -11, 12, -20, 2, 4)),
        smoke(sliver, (8, 4, -6, 14, -16, -2, 5), (11, 11, -17, 20, -26, -2, 3.5)),
        rift(sliver, (7, 0, -2, 11, -12, 1, 0), (10, 1, -6, 16, -18, 2, 3)),
        fold(sliver, (5, -3, -8, 9, 0, -5, 2.5), (8, -1, -12, 12, -3, -6, 3), (10, 4, -17, 14, -10, -5, 2)),
        fire(disc, (1, 0, 0, 10), (2, 0, 0, 12.5), (5, -1, 1, 12.5), (7, -3, 3, 10)),
        fire(disc, (1, -7, -4, 6), (2, -8, -5, 7.5), (5, -9, -6, 6.5)),
        fire(disc, (1, 5, -7, 5), (2, 6, -8, 7), (5, 7, -10, 6)),
        fire(disc, (1, 8, 2, 5), (2, 10, 3, 7), (5, 11, 3, 6)),
        fire(disc, (1, -2, 7, 5), (2, -3, 9, 7.5), (6, -4, 10, 6.5)),
        tear(disc, (3, 19, -19, 5), (6, 10, -10, 10)),
        tear(disc, (4, 18, 11, 4), (7, 10, 7, 7)),
        tear(disc, (4, -20, -2, 4), (7, -12, -1, 6)),
        tear(sliver, (3, -3, -6, 8, 2, -3, 0), (5, -3, -6, 9, 1, -3, 4), (7, -2, -8, 10, -1, -4, 12)),
        tear(sliver, (3, -8, 4, 2, 8, 2, 0), (5, -8, 4, 3, 8, 2, 3), (7, -9, 5, 3, 9, 2, 7)),
        tear(sliver, (3, 7, -4, 11, 6, -2, 0), (5, 7, -5, 12, 6, -2, 3.5), (7, 8, -6, 12, 6, -3, 9)),
        fire(lick, (1, -5, -5, -9, -10, -1, 5), (3, -7, -6, -14, -15, -2, 7), (6, -7, -10, -10, -20, -3, 4)),
        fire(lick, (1, 4, -5, 8, -10, 1, 6), (3, 5, -7, 12, -16, 2, 8), (7, 9, -13, 16, -24, 3, 4)),
        fire(lick, (1, 7, 1, 10, 2, -1, 5), (3, 9, 1, 14, 3, -2, 6.5), (6, 12, 0, 18, -3, -3, 3.5)),
        fire(lick, (1, -2, 6, -3, 10, 1, 5), (3, -2, 8, -4, 14, 2, 6.5), (6, -3, 10, -3, 17, 2, 3.5)),
        fire(lick, (1, -7, 2, -11, 4, -1, 5), (3, -9, 3, -18, 6, -2, 6), (6, -11, 2, -19, 1, -3, 3.5)),
        fire(sliver, (5, -10, -3, 1, 10, 5, 5.5), (8, -8, -1, 1, 8, 4, 3)),
        fire(sliver, (5, -3, -10, 8, -8, -3, 4.5), (8, 0, -13, 9, -12, -3, 2.5)),
    ]
    flecks = [(15, 24, 1, 5), (85, 26, 1, 6), (155, 23, 1, 5), (230, 25, 1, 6), (300, 22, 2, 6)]
    heat = [(1, 4.4, 6.9, 2), (2, 3.8, 6.5, 3), (3, 3.4, 5.9, 3), (4, 3, 5.5, 3), (5, 2.5, 4.9, 2.5), (7, 2, 4, 2.5), (8, 1.3, 3, 2), (9, 1, 2, 2)]
    return Blast(64, 12, shapes, FLASH[1], heat, [(2, 1), (5, 1), (7, 2), (10, 3)], flecks, relief=(8, 4))


def small():
    shapes = [
        smoke(puff, (2, 0, 0, 4, 0), (4, 2, -2, 5.5, 40), (6, 4, -6, 4, 80), (7, 5, -8, 2.5, 100)),
        smoke(sliver, (5, 3, -6, 8, -11, 1, 2.5), (7, 6, -10, 10, -14, 1, 2)),
        fire(disc, (1, 0, 0, 4.6), (2, 0, 0, 5.6), (4, -1, 1, 5)),
        fire(disc, (1, -4, -3, 3), (2, -5, -3, 3.8), (3, -5, -4, 3.2)),
        fire(disc, (1, 4, -1, 2.8), (2, 5, -1, 3.4), (3, 6, -2, 3)),
        fire(disc, (1, 0, 4.5, 2.8), (2, -1, 5.5, 3.4), (3, -1, 6, 3)),
        tear(sliver, (2, -2, -3, 4, 1, -2, 0), (3, -2, -3, 5, 0, -2, 3), (4, -1, -4, 5, -1, -2, 7)),
        tear(disc, (3, 10, -9, 3), (4, 6, -5, 5)),
        fire(lick, (1, 2, -3, 5, -8, .5, 4), (2, 2, -4, 7, -11, 1, 5), (4, 4, -6, 8, -13, 2, 3.5)),
        fire(sliver, (3, -6, -2, 1, 6, 3, 4), (5, -5, 0, 1, 5, 2.5, 2.5)),
    ]
    heat = [(1, 4.4, 6.9, 1.2), (2, 3.6, 6, 1.6), (3, 3, 5, 1.5), (4, 2.3, 4, 1.5), (5, 1.5, 3, 1.5)]
    return Blast(32, 8, shapes, FLASH[0], heat, [(2, 1), (4, 2), (7, 3)], [(80, 10, 1, 4), (200, 11, 1, 5), (320, 9, 1, 4)], rim=(.7, 1.5), relief=(4, 2))


def ship():
    """A hull going up bow to stern: two hits, the magazine, then the boilers. Drawn for a vessel lying along the screen."""
    acts = [(small(), 44, 104, 0, False), (small(), 61, 82, 2, True), (medium(), 52, 98, 4, False), (small(), 42, 60, 4, False), (large(), 52, 74, 6, False),
            (medium(), 57, 42, 9, True), (small(), 40, 34, 11, True)]
    return paint((104, 144), 24, acts, relief=(13, 6))


def billow(reach, frames):
    """A puff of smoke on its own: it swells, pales, and is pulled out into shreds that thin and go."""
    k, n = reach / 5.5, frames / 9
    at = lambda f, *values: (1 + f * n, *(v * k for v in values))
    shapes = [smoke(puff, at(0, 0, 0, 3) + (0,), at(2, 0, -.5, 5.5) + (30,), at(5, 1, -1.5, 5) + (70,), at(8, 2, -3, 2.8) + (110,)),
              smoke(sliver, at(3, -3, 2, 3, -4, 1.5, 4), at(8, 0, -2, 5, -7, 1.5, 3.2)),
              smoke(sliver, at(5, 1, -2, 6, -6, -1, 3), at(8, 3, -5, 7, -8, -1, 2.4)),
              rift(sliver, at(4, -2, 1, 3, -3, 1, 0), at(8, -2, 0, 4, -5, 1, 2))]
    tone = [(1, 1), (1 + 2 * n, 1), (1 + 4 * n, 2), (1 + 8 * n, 3)]
    return Blast(21, frames + 1, shapes, [], [(1, 1, 1, 1)], tone, relief=(4 * k, 2 * k))


SPIKES = [[(20, 80, 26, 1), (95, 52, 18, -1), (150, 70, 22, 1), (215, 84, 28, -1), (290, 58, 20, 1)],
          [(12, 84, 22, 1), (64, 50, 13, -1), (104, 70, 18, 1), (160, 46, 12, 1), (198, 86, 24, -1), (246, 60, 15, 1), (294, 76, 20, -1)],
          [(6, 80, 19, 1), (40, 50, 11, -1), (72, 72, 16, 1), (112, 44, 10, -1), (140, 66, 15, 1), (190, 88, 24, -1), (226, 56, 13, 1), (256, 82, 20, -1), (300, 48, 11, 1),
           (328, 70, 16, -1)]]


def shell(size):
    """The same burst where there is no air: the fire splits along its cracks into spikes that break off and fly straight on, long on one side and
    short on the other, until they redden and go out. Nothing is left to smoke."""
    k, frames, canvas = ((.24, 7, 40), (.52, 10, 96), (1, 14, 176))[size]
    n = frames - 1
    shapes = [fire(disc, (1, 0, 0, 14 * k), (2, 0, 0, 19 * k), (n * .5, -3 * k, 4 * k, 17 * k), (n * .85, -5 * k, 6 * k, 8 * k))]
    shapes += [fire(disc, (1, x * k * .8, y * k * .8, r * k * .8), (2, x * k, y * k, r * k), (n * .5, x * k * 1.25, y * k * 1.25, r * k * .7))
               for x, y, r in ((-13, -8, 11), (10, -13, 10), (16, 5, 10), (-5, 15, 12))]
    for angle, long, wide in ((20, 30, 15), (85, 27, 11), (150, 32, 14)):
        a = np.radians(angle)
        x, y = np.sin(a) * long * k, -np.cos(a) * long * k
        shapes.append(tear(sliver, (2, -x, -y, x, y, 3 * k, 0), (n * .5, -x * 1.2, -y * 1.2, x * 1.2, y * 1.2, 4 * k, wide * k * 1.2), (n * .85, -x, -y, x, y, 4 * k, wide * k * .9)))
    for angle, reach, wide, curl in SPIKES[size]:
        a = np.radians(angle)
        way = np.array((np.sin(a), -np.cos(a))) * reach * k
        last = n if reach > 60 else n * .8
        shapes.append(fire(lick, *[(f, *(way * root), *(way * tip), wide * k * .2 * curl, wide * k * fat)
                                   for f, root, tip, fat in ((1, .04, .3, .9), (last * .3, .12, .64, 1), (last * .65, .4, .9, .7), (last, .7, 1, .36))]))
    heat = [(1, 4.4, 6.9, 1 + 1.6 * k), (n * .3, 3.6, 6, 1 + 2 * k), (n * .6, 2.6, 4.6, 1 + 1.6 * k), (n, 1.2, 2.6, 1 + k)]
    flecks = [(angle + 19, reach * k * 1.08, 0, n - (j % 2)) for j, (angle, reach, wide, curl) in enumerate(SPIKES[size])]
    return Blast(canvas, frames, shapes, FLASH[size], heat, flecks=flecks, rim=((.7, 1.5), (1.0, 1.9), (1.2, 2.6))[size], straight=True)


GOLD = [("fire", k) for k in (3, 3, 3, 4, 4, 5, 6)]
tinted = lambda name: [(name, k) for k in (1, 1, 2, 2, 3, 3, 4)]
around = lambda angle, far: (np.sin(np.radians(angle)) * far, -np.cos(np.radians(angle)) * far)


def nova():
    """The kestrel's special: a front of fire that rolls out from the aircraft, splits into arcs and tears as it thins. The middle is clear by the
    third frame so the aircraft and the bullets round it stay in sight."""
    front = [(2, 50, 38, 46), (3, 80, 42, 54), (4, 103, 38, 52), (5, 119, 28, 43), (6, 128, 17, 31), (7, 134, 9, 18)]
    shapes = [fire(disc, (1, 0, 0, 38), (2, 0, 0, 44)), tear(disc, (2, 0, 0, 30), (2, 0, 0, 30))]
    shapes += [fire(disc, (1, *around(a, 30), r), (2, *around(a, 38), r)) for a, r in ((20, 17), (95, 14), (160, 18), (230, 13), (300, 17))]
    for angle, long, thick, lead in ((8, 1.3, 1.15, 4), (58, .78, .8, -6), (104, 1.1, 1.0, 6), (158, .72, .85, -4), (203, 1.25, 1.2, 3), (262, .86, .8, -7), (312, 1.05, 1.0, 5)):
        arc, bites, tongues = [], [[], []], [[], []]
        for f, radius, wide, half in front:
            radius += lead * (f - 1) / 3
            span = np.degrees(half * long / radius)
            arc.append((f, *around(angle - span, radius), *around(angle + span, radius), -2 * radius * (1 - np.cos(np.radians(span))), wide * thick))
            for j, off in enumerate((-.42, .36)):
                bites[j].append((f, *around(angle + span * off, radius - wide * thick * (.66 - .1 * j)), wide * thick * (.3 + .08 * j) * min(1, f / 3, (8 - f) / 3)))
                root, tip = around(angle + span * off, radius + wide * thick * .2), around(angle + span * off + 8, radius + wide * thick * (.95 - .2 * j))
                tongues[j].append((f, *root, *tip, 3, wide * thick * (.5 - .1 * j) * min(1, (7 - f) / 3)))
        shapes += [fire(sliver, *arc), tear(disc, *bites[0]), tear(disc, *bites[1]), fire(lick, *tongues[0]), fire(lick, *tongues[1])]
    heat = [(1, 4.4, 6.9, 5), (2, 3.6, 6.9, 5), (3, 3, 5.9, 5), (4, 2.6, 5.2, 5), (5, 2.3, 4.6, 4), (6, 2, 4, 3), (7, 2, 3, 2)]
    flash = [(0, 0, 13), (-10, -6, 8), (8, -10, 7), (11, 6, 8), (-5, 11, 7.5)]
    flecks = [(a, 132, 1, 7) for a in (33, 81, 131, 180, 232, 287, 338)]
    return Blast(272, 8, shapes, flash, heat, flecks=flecks, rim=(1.2, 2.4), straight=True, ramp=GOLD)


def barrier():
    """The manta's special: a wall thrown up round the aircraft, two courses of slabs with their joints staggered, which opens at the joints as it
    goes out and comes apart slab by slab."""
    course = [(1, 22, 20, 1.0), (2, 50, 24, .95), (3, 80, 22, .92), (4, 104, 19, .84), (5, 120, 15, .64), (6, 129, 11, .42), (7, 134, 7, .22)]
    shapes = [fire(disc, (1, 0, 0, 26), (1, 0, 0, 26))]
    for k in range(8):
        for inner in (0, 1):
            angle = k * 45 + 22.5 * inner
            keys = []
            for f, radius, wide, long in course[:7 - 2 * inner]:
                if inner:
                    radius, wide = radius - wide * .5 - 3 - wide * .22, wide * .44
                long = long * (1, .8)[inner] - .1 * ((k * 3 + inner) % 4 == 0) * (f > 3)
                half = radius * np.tan(np.radians(22.5)) * max(.05, long)
                (cx, cy), (tx, ty) = around(angle, radius), around(angle + 90, half)
                keys.append((f, cx - tx, cy - ty, cx + tx, cy + ty, wide))
            shapes.append(fire(slab, *keys))
    heat = [(1, 3, 6.9, 2), (2, 1, 6.9, 1.7), (4, 1, 6.9, 1.6), (5, 1, 6, 1.4), (7, 1.6, 4.5, 1.2)]
    flash = [(0, 0, 12), (-9, 0, 8), (9, 0, 8), (0, -9, 7), (0, 9, 7)]
    return Blast(272, 8, shapes, flash, heat, flecks=[(a, 132, 1, 7) for a in (0, 45, 90, 135, 180, 225, 270, 315)], rim=(1.2, 2.4), straight=True, ramp=tinted("aqua"))


def storm():
    """The wraith's special: lightning out of the aircraft, forked and crooked, which strikes twice along different paths and is gone, leaving its
    far ends hanging for a frame."""
    first = ((14, 130), (88, 104), (150, 124), (222, 132), (296, 110))
    second = ((50, 110), (118, 128), (186, 104), (258, 122), (332, 126))
    shapes = [fire(disc, (1, 0, 0, 12), (2, 0, 0, 15), (3, 0, 0, 12), (4, 0, 0, 7))]

    def strike(frame, bolts, wide, begin=0, reach=1.0, twigs=True, turn=0):
        for k, (angle, far) in enumerate(bolts):
            a, b = np.array(around(angle, far * begin + 4)), np.array(around(angle, far * reach))
            jag = far * .085 * reach
            shapes.append(fire(fork, (frame, *a, *b, wide, jag, k + turn)))
            if twigs:
                joint = 2 + k % 2
                start = crooked(*a, *b, jag, k + turn)[joint]
                shapes.append(fire(fork, (frame, *start, *(start + np.array(around(angle + (36 if k % 2 else -40), far * .4 * reach))), wide * .6, jag * .6, k + joint + turn)))

    strike(1, first, 14, reach=.5, twigs=False)
    strike(2, first, 17)
    strike(3, second, 15, turn=1)
    strike(4, first, 13, begin=.22, twigs=False)
    strike(5, second, 11, begin=.5, turn=1, twigs=False)
    strike(6, first, 8, begin=.74, twigs=False, turn=2)
    heat = [(1, 2.6, 6.9, .8), (3, 2.6, 6.9, .8), (4, 2.4, 6, .8), (6, 2, 4.5, .8)]
    flash = [(0, 0, 9), (-7, -6, 6), (8, -5, 5.5), (5, 8, 6), (-8, 5, 5), (0, -11, 4)]
    flecks = [(a, 120 + (k % 3) * 6, 1 + k % 2, 6) for k, a in enumerate((25, 55, 84, 110, 142, 175, 206, 236, 266, 296, 325, 355))]
    return Blast(272, 7, shapes, flash, heat, flecks=flecks, rim=(1.2, 2.4), straight=True, ramp=tinted("violet"))
