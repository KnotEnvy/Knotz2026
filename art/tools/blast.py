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
    def __init__(self, size=64, reach=17, puffs=15, seed=4, wind=(.45, -.75), frames=12):
        self.size, self.reach, self.frames, self.wind = size, reach, frames, np.array(wind)
        rng = np.random.default_rng(seed)
        self.seed = seed
        turn = rng.uniform(0, 6.28)
        self.puffs = []
        for k in range(puffs):
            inner = k < puffs // 3
            self.puffs.append(dict(
                angle=turn + k * 2.399 + rng.uniform(-.3, .3), far=reach * (rng.uniform(.1, .4) if inner else rng.uniform(.62, 1.05)),
                radius=reach * (rng.uniform(.5, .62) if inner else rng.uniform(.3, .5)), birth=0 if inner else rng.uniform(.3, 1.8),
                cool=rng.uniform(.75, 1.2) * (.9 if inner else 1.15), lobes=rng.integers(5, 8), phase=rng.uniform(0, 6.28),
                lift=rng.uniform(.6, 1.3), life=rng.uniform(9.2, 13.5) - (1.5 if inner else 0)))
        self.wisp = noise(size * SS, 4.2 * SS, seed + 9)
        self.grain = noise(size * SS, 2.4 * SS, seed + 5)
        self.sparks = [(rng.uniform(0, 6.28), rng.uniform(1.1, 1.75) * reach, rng.integers(5, 9)) for _ in range(9)]

    def frame(self, t):
        n = self.size * SS
        colour = np.full((n, n), -1)
        if t < 2:
            f = star(n, (n / 2, n / 2), ((7, 4 * SS, self.reach * .8 * SS), (9, self.reach * .55 * SS, self.reach * 1.45 * SS))[t], self.seed + t)
            for level, cut in ((3, 1.0), (4, 1.16), (5, 1.42), (6, 1.8)):
                colour[f > cut] = level
            if t == 0:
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
            r = p["radius"] * (.55 + .72 * (1 - np.exp(-age * .6)))
            dx, dy = xx - cx, yy - cy
            a = np.arctan2(dy, dx)
            scallop = 1 - .17 * np.abs(np.sin(a * p["lobes"] / 2 + p["phase"])) ** .6 - .1 * np.cos(a * 2 + p["phase"] * 2)
            q = np.hypot(dx, dy) / (r * scallop)
            z = np.sqrt(np.clip(1 - q * q, 0, 1)) * r
            on = q < 1
            tear = np.clip((age - p["life"] * .42) / (p["life"] * .58), 0, 1.2)
            on &= .62 * self.wisp + .22 * self.grain + .3 * np.sqrt(np.clip(1 - q, 0, 1)) + .06 > tear * 1.02
            front = on & (z > height)
            second = np.where(front, np.maximum(second, height), np.where(on, np.maximum(second, z), second))
            height = np.where(front, z, height)
            warm = 7.7 - age * 1.0 / p["cool"] - q * q * 3.0 + (self.grain - .5) * 1.7
            heat = np.where(front, warm, heat)
            age_map = np.where(front, age / p["cool"], age_map)
        body = height > -5
        shape = ndimage.gaussian_filter(np.where(body, height + (self.grain - .5) * np.clip(t - 3, 0, 4) * .9, 0), SS * .8)
        gy, gx = np.gradient(shape)
        light = (gx * .62 + gy * .56) * SS * .75
        crease = np.clip(1 - (height - np.maximum(second, 0)) / 3.2, 0, 1) * (second > -5)
        fire = np.clip(np.floor(heat), 1, 6)
        smoke = np.clip(np.floor(1.75 + light * 1.9 + np.clip(age_map - 4, 0, 4) * .36), min(2, max(0, (t - 5) // 2)), 4)
        still_hot = heat + crease * 2.4 > 2.05
        ember = np.clip(np.floor(heat * .55 + crease * 2.6 + .2), 1, 4)
        cooled = heat < 2.9
        value = np.where(cooled, np.where(still_hot & (crease > .35), ember, smoke + 10), fire)
        paint = body & ((colour < 0) | (t > 1))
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

    def _settle(self, colour):
        """Vote each native pixel to one colour, then absorb strays into their neighbours."""
        s = self.size
        blocks = colour.reshape(s, SS, s, SS).transpose(0, 2, 1, 3).reshape(s, s, -1)
        values = np.unique(colour)
        votes = np.stack([(blocks == v).sum(-1) for v in values], -1)
        out = values[votes.argmax(-1)]
        for _ in range(2):
            out = _absorb(out)
        return out

    def images(self):
        return [colourise(self.frame(t)) for t in range(self.frames)]


def _absorb(grid):
    out = grid.copy()
    h, w = grid.shape
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            v = grid[y, x]
            cross = [grid[y - 1, x], grid[y + 1, x], grid[y, x - 1], grid[y, x + 1]]
            if v < 0 or v in cross:
                continue
            block = grid[y - 1:y + 2, x - 1:x + 2]
            if (block == v).sum() < 3 or cross.count(cross[0]) >= 3:
                kinds, counts = np.unique(cross, return_counts=True)
                out[y, x] = kinds[counts.argmax()]
    return out


def colourise(grid):
    out = np.zeros((*grid.shape, 4), np.uint8)
    for v in np.unique(grid):
        if v >= 0:
            out[grid == v] = (*palette.rgb("smoke" if v >= 10 else "fire", v % 10), 255)
    return out
