"""Explosions built from lumpy puffs: each has a scalloped outline, a height for lighting and its own cooling clock.

Early on colour follows heat (white core to red rim). As puffs cool they turn to smoke lit from the upper left, with
fire left only in the creases between them, and finally tear open from the inside.
"""
import numpy as np
from scipy import ndimage

import palette

SS = 4


def noise(size, cell, seed):
    rng = np.random.default_rng(seed)
    n = int(size / cell) + 4
    grid = rng.random((n, n))
    axis = np.arange(size) / cell + 1
    yy, xx = np.meshgrid(axis, axis, indexing="ij")
    return ndimage.map_coordinates(grid, [yy, xx], order=3, mode="nearest")


def star(size, centre, spikes, seed):
    """A hard flash: uneven spikes, never a disc. spikes = (count, inner radius, outer radius)."""
    rng = np.random.default_rng(seed)
    count, inner, outer = spikes
    y, x = np.mgrid[0:size, 0:size] - np.array(centre).reshape(2, 1, 1) + .5
    angle, radius = np.arctan2(y, x), np.hypot(x, y)
    edges = np.sort((np.arange(count) + rng.uniform(-.3, .3, count)) * 2 * np.pi / count)
    reach = rng.uniform(.62, 1, count) * outer
    out = np.zeros((size, size))
    for a, r in zip(edges, reach):
        off = np.abs((angle - a + np.pi) % (2 * np.pi) - np.pi)
        out = np.maximum(out, inner + (r - inner) * np.clip(1 - off / (np.pi / count * 1.15), 0, 1) ** 1.8)
    return out / np.maximum(radius, .5)


class Blast:
    """pace: how fast it burns through its life. hot: starting heat, 1 gives plain smoke. smoke: ramp cooled puffs use."""

    def __init__(self, size=64, reach=17, puffs=15, seed=4, wind=(.45, -.75), frames=12, pace=1.0, hot=7.7, flash=2, sparks=9, lobe=1.0, core=1.0, linger=.84):
        self.size, self.reach, self.frames, self.wind = size, reach, frames, np.array(wind)
        self.pace, self.hot, self.flash, self.detail = pace, hot, flash, max(1.0, reach / 17) ** .5
        rng = np.random.default_rng(seed)
        self.seed = seed
        turn = rng.uniform(0, 6.28)
        self.puffs = []
        for k in range(puffs):
            inner = k < puffs // 3
            self.puffs.append(dict(
                angle=turn + k * 2.399 + rng.uniform(-.3, .3), far=reach * (rng.uniform(.1, .4) / core if inner else rng.uniform(.62, 1.05)),
                radius=lobe * reach * (core * rng.uniform(.5, .62) if inner else rng.uniform(.3, .5)), birth=0 if inner else rng.uniform(.3, 1.8),
                cool=rng.uniform(.75, 1.2) * (.9 if inner else 1.15), lobes=rng.integers(5, 8), phase=rng.uniform(0, 6.28),
                lift=rng.uniform(.6, 1.3), life=linger * rng.choice([rng.uniform(5.5, 8), rng.uniform(9, 14.5)])))
        cell = SS * self.detail
        self.grain = noise(size * SS, 2.4 * cell, seed + 5)
        for p in self.puffs:
            count = 6
            p["billows"] = [(p["phase"] + b * 6.28 / (count - 1) + rng.uniform(-.35, .35), 0 if b == count - 1 else rng.uniform(.5, .74),
                             rng.uniform(.42, .62), rng.uniform(.78, 1.15)) for b in range(count)]
        self.sparks = [(rng.uniform(0, 6.28), rng.uniform(1.1, 1.75) * reach, rng.integers(5, 9)) for _ in range(sparks)]

    def frame(self, step):
        n = self.size * SS
        t = step if step < self.flash else self.flash + (step - self.flash) * self.pace
        colour = np.full((n, n), -1)
        if step < self.flash:
            spikes = ((7, 4 * SS * min(1, self.reach / 14), self.reach * .8 * SS), (9, self.reach * .55 * SS, self.reach * 1.45 * SS))[step]
            f = star(n, (n / 2, n / 2), spikes, self.seed + step)
            for level, cut in ((3, 1.0), (4, 1.16), (5, 1.42), (6, 1.8)):
                colour[f > cut] = level
            if step == 0:
                return self._settle(colour)
        yy, xx = (np.mgrid[0:n, 0:n] + .5) / SS
        height = np.full((n, n), -9.0)
        heat = np.zeros((n, n))
        second = np.full((n, n), -9.0)
        age_map = np.zeros((n, n))
        for p in self.puffs:
            age = t - p["birth"]
            if age <= 0:
                continue
            spread = 1 - np.exp(-age * .95)
            cx, cy = self.size / 2 + np.array([np.cos(p["angle"]), np.sin(p["angle"])]) * p["far"] * spread \
                + self.wind * p["lift"] * max(0, age - 2.5)
            r = p["radius"] * (.55 + .72 * (1 - np.exp(-age * .6)) + .05 * max(0, age - 6))
            reach = r * 2.1 + 2
            box = tuple(slice(max(0, int((c - reach) * SS)), max(0, int((c + reach) * SS))) for c in (cy, cx))
            px, py = xx[box], yy[box]
            if not px.size:
                continue
            grain = self.grain[box]
            dx, dy = px - cx, py - cy
            a = np.arctan2(dy, dx)
            scallop = 1 - .17 * np.abs(np.sin(a * p["lobes"] / 2 + p["phase"])) ** .6 - .1 * np.cos(a * 2 + p["phase"] * 2)
            q = np.hypot(dx, dy) / (r * scallop)
            z = np.sqrt(np.clip(1 - q * q, 0, 1)) * r
            on = q < 1
            fade = np.clip((age - p["life"] * .3) / (p["life"] * .7), 0, 1.2)
            if fade > 0:
                z, on = self._billows(p, px, py, cx, cy, r, fade)
                q = np.clip(q, 0, 1)
            top, under = height[box], second[box]
            front = on & (z > top)
            second[box] = np.where(front, np.maximum(under, top), np.where(on, np.maximum(under, z), under))
            height[box] = np.where(front, z, top)
            warm = self.hot - age * 1.0 / p["cool"] - q * q * 3.0 + (grain - .5) * 1.7
            heat[box] = np.where(front, warm, heat[box])
            age_map[box] = np.where(front, age / p["cool"], age_map[box])
        body = height > -5
        old = np.clip((age_map - 5) / 4, 0, 1)
        relief = height / self.detail ** 2
        shape = ndimage.gaussian_filter(np.where(body, relief + (self.grain - .5) * np.clip(t - 3, 0, 4) * .9 * (age_map < 5), 0), SS * .8 * self.detail)
        gy, gx = np.gradient(shape)
        light = (gx * .62 + gy * .56) * SS * .75 * self.detail * (1 - .55 * old)
        crease = np.clip(1 - (height - np.maximum(second, 0)) / (3.2 * self.detail), 0, 1) * (second > -5)
        fire = np.clip(np.floor(heat), 1, 6)
        smoke = np.clip(np.floor(1.75 + light * 1.9 + old * 1.25), np.where(old > .5, 2, np.where(old > .1, 1, 0)), 4)
        still_hot = heat + crease * 2.4 > 2.05
        ember = np.clip(np.floor(heat * .55 + crease * 2.6 + .2), 1, 4)
        cooled = heat < 2.9
        value = np.where(cooled, np.where(still_hot & (crease > .35) & (self.hot > 3), ember, smoke + 10), fire)
        paint = body & ((colour < 0) | (step > 1))
        colour[paint] = value[paint]
        for a, far, last in self.sparks:
            if 1 <= t <= last:
                d = far * (1 - np.exp(-t * .5)) * 1.12
                tail = max(1.2, 5 - t * .7)
                ux, uy = np.cos(a), np.sin(a)
                along = (xx - self.size / 2) * ux + (yy - self.size / 2) * uy
                across = np.abs((xx - self.size / 2) * uy - (yy - self.size / 2) * ux)
                streak = (along < d) & (along > d - tail) & (across < .62)
                colour[streak & ~body] = 5 if t < 4 else 4 if t < 6 else 3
        return self._settle(colour)

    def _billows(self, p, xx, yy, cx, cy, r, fade):
        """A puff past its prime: round billows that shrink at their own rates and draw out down the wind."""
        wx, wy = self.wind / np.hypot(*self.wind)
        z, on = np.full(xx.shape, -9.0), np.zeros(xx.shape, bool)
        for angle, far, size, rate in p["billows"]:
            left = 1 - fade * rate
            if left <= .2:
                continue
            stretch = 1 + .45 * fade
            bx = cx + np.cos(angle) * far * r * (1.1 - .5 * fade) + wx * fade * r * (rate - .4) * 1.2
            by = cy + np.sin(angle) * far * r * (1.1 - .5 * fade) + wy * fade * r * (rate - .4) * 1.2
            br = r * size * left ** .55
            dx, dy = xx - bx, yy - by
            along, across = (dx * wx + dy * wy) / stretch ** .8, (dy * wx - dx * wy) * stretch ** .1
            q = np.hypot(along, across) / br
            hit = q < 1
            z = np.where(hit, np.maximum(z, np.sqrt(np.clip(1 - q * q, 0, 1)) * br), z)
            on |= hit
        return z, on

    def _settle(self, colour):
        """Vote each native pixel to one colour, then absorb strays into their neighbours."""
        out = vote(colour, self.size, self.size)
        for _ in range(2):
            out = _absorb(out)
        return out

    def grids(self):
        return [self.frame(t) for t in range(self.frames)]

    def images(self):
        return finished([colourise(g) for g in self.grids()])


def vote(colour, width, height, scale=SS):
    blocks = colour.reshape(height, scale, width, scale).transpose(0, 2, 1, 3).reshape(height, width, -1)
    values = np.unique(colour)
    votes = np.stack([(blocks == v).sum(-1) for v in values], -1)
    return values[votes.argmax(-1)]


def chain(size, frames, parts):
    """Several blasts on one canvas: (Blast, x, y, delay). Later ones burn over earlier ones."""
    w, h = size
    runs = [(b.grids(), x - b.size // 2, y - b.size // 2, delay) for b, x, y, delay in parts]
    out = []
    for t in range(frames):
        canvas = np.full((h, w), -1)
        for grids, x0, y0, delay in sorted(runs, key=lambda r: r[3]):
            k = t - delay
            if not 0 <= k < len(grids):
                continue
            g = grids[k]
            n = len(g)
            top, left = max(0, -y0), max(0, -x0)
            part = g[top:min(n, h - y0), left:min(n, w - x0)]
            spot = canvas[y0 + top:y0 + top + part.shape[0], x0 + left:x0 + left + part.shape[1]]
            spot[part >= 0] = part[part >= 0]
        out.append(colourise(canvas))
    return finished(out)


def finished(images, least=12):
    """Drop the tail once nothing but crumbs is left."""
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


def colourise(grid):
    out = np.zeros((*grid.shape, 4), np.uint8)
    for v in np.unique(grid):
        if v >= 0:
            out[grid == v] = (*palette.rgb("smoke" if v >= 10 else "fire", v % 10), 255)
    return out
