"""The night side seen from orbit: dark land, lit coasts, moonlit weather."""
import numpy as np
from scipy import ndimage

import cloud
from cloud import fleece, settle


def inland(dry):
    return dry & np.roll(dry, 1, 0) & np.roll(dry, -1, 0) & np.roll(dry, 1, 1) & np.roll(dry, -1, 1)


def ground(w, h, seed=61):
    """Tone of sea and land, and how brightly people have lit each point."""
    y, x = np.mgrid[0:h, 0:w] + .5
    u, v = x / w, y / h
    bend = fleece(u * 4, v * 12, seed + 9, 4, 12) * .5
    rise = fleece(u * 3 + bend, v * 9 + bend, seed, 3, 9) * .56 + fleece(u * 9, v * 27, seed + 1, 9, 27) * .25 + fleece(u * 26, v * 78, seed + 2, 26, 78) * .13 + fleece(u * 70, v * 210, seed + 3, 70, 210) * .06
    shore = np.quantile(rise, .56)
    dry = rise > shore
    fold = np.abs(fleece(u * 14, v * 42, seed + 4, 14, 42) - .5)
    level = np.where(dry, 2, 0)
    level[dry & (rise > shore + .06) & (fold < .07)] = 3
    level[dry & (rise > shore + .13)] = 3
    level[~dry & (rise > shore - .05)] = 1
    level[dry & ~inland(dry)] = 4
    level = settle(level, np.ones_like(dry), 5, True)
    lamp = np.zeros((h, w))
    rng = np.random.default_rng(seed)

    def light(px, py, power):
        i, j = int(np.floor(py)) % h, int(np.floor(px)) % w
        if dry[i, j]:
            lamp[i, j] = max(lamp[i, j], power)

    coast = dry & (rise < shore + .035)
    ys, xs = np.nonzero(coast)
    towns = []
    for n in rng.permutation(len(ys)):
        p, big = (xs[n], ys[n]), rng.random()
        room = 16 + 26 * big
        if all(np.hypot((p[0] - a + w / 2) % w - w / 2, (p[1] - b + h / 2) % h - h / 2) > room for a, b, _ in towns):
            towns.append((*p, 1.4 + 6.5 * big ** 3.2))
        if len(towns) > 74:
            break
    for n, (cx, cy, r) in enumerate(towns):
        roads = rng.uniform(0, 2 * np.pi, int(4 + r))
        for a in roads:
            for d in np.arange(0, r * rng.uniform(1.6, 3), .8):
                if rng.random() < 1.05 - d / (r * 3.2):
                    light(cx + np.cos(a) * d * 1.15 + rng.uniform(-.5, .5), cy + np.sin(a) * d + rng.uniform(-.5, .5), .9 if d < r * .3 else .55 if d < r * .85 else .25)
        for _ in range(int(r * r * 1.3)):
            a, d = rng.uniform(0, 2 * np.pi), r * rng.random() ** .8
            light(cx + np.cos(a) * d * 1.2, cy + np.sin(a) * d, .9 if d < r * .34 else .55 if d < r * .7 else .25)
        near = sorted(towns[:n], key=lambda t: np.hypot(t[0] - cx, t[1] - cy))[:2]
        for a, b, _ in near:
            far = np.hypot(a - cx, b - cy)
            if far < 90:
                sag, d = rng.uniform(-7, 7), 0.0
                while d < far:
                    t = d / far
                    light(cx + (a - cx) * t + np.sin(np.pi * t) * sag, cy + (b - cy) * t + np.sin(np.pi * t) * sag * .6, .25)
                    d += rng.choice([1, 1, 2, 3, 6])
    edge = np.nonzero(dry & ~inland(dry))
    for i, j in zip(*edge):
        if rng.random() < .1:
            light(j, i, .25)
    return level, lamp


STORMS = [(84, 330, 58), (236, 420, 66), (150, 520, 50), (290, 610, 40)]
EYE = (196, 170, 118)


def weather(w, h, seed=71):
    """Moonlit cloud: streets and fronts, one great wheel, and thunderheads in clusters. Returns tone, coverage and height."""
    y, x = np.mgrid[0:h, 0:w] + .5
    cx, cy, reach = EYE
    dx, dy = (x - cx + w / 2) % w - w / 2, (y - cy + h / 2) % h - h / 2
    r, a = np.hypot(dx, dy * 1.12), np.arctan2(dy * 1.12, dx)
    pull = np.clip(1 - r / reach, 0, 1)
    turn = pull ** 1.6 * 4.6
    u, v = (cx + dx * np.cos(turn) - dy * np.sin(turn)) / w, (cy + dx * np.sin(turn) + dy * np.cos(turn)) / h
    bend = fleece(u * 5, v * 15, seed + 8, 5, 15) - .5
    kink = fleece(u * 11, v * 33, seed + 7, 11, 33) - .5
    p, q = u + bend * .16 + kink * .05, v + bend * .03 + kink * .02
    mass = sum(k * fleece(p * n, q * n * m, seed + n, n, n * m) for n, m, k in ((3, 4, .42), (8, 4, .25), (19, 4, .17), (44, 4, .1), (90, 3, .06)))
    ring = np.cos(2 * a + np.log(r + 9) * 6.4)
    fine = np.cos(7 * a + np.log(r + 9) * 17 + 3 * kink)
    mass += pull ** .5 * (.14 + .13 * ring + .05 * fine) + .16 * np.clip(pull - .5, 0, 1) - .9 * np.clip(1 - r / 6, 0, 1) - .1 * np.clip(pull * 2, 0, 1) * (ring < -.55)
    cover = np.quantile(mass, .71)
    soft = ndimage.gaussian_filter(mass, .8, mode="wrap")
    slope = soft - np.roll(soft, (2, 2), (0, 1))
    tone = np.clip(np.floor((soft - cover) * 11 + slope * 17 + 1), 0, 4).astype(int)
    solid = mass > cover
    heap = cloud.Billows(seed)
    for sx, sy, size in STORMS:
        for _ in range(int(size * .34)):
            t, d = heap.rng.uniform(0, 2 * np.pi), size * heap.rng.random() ** .7
            heap.swell(sx + np.cos(t) * d, sy + np.sin(t) * d * .7, 0, heap.rng.uniform(4, 12) * (1.25 - .6 * d / size), 2, 1, buds=9)
    lit, _, tops = cloud.shade(heap, (w, h), 0, True, 6, .5, 10, floor=.24, gain=.8)
    tone[tops], solid = np.clip(lit[tops], 0, 5), solid | tops
    tone = settle(tone, solid, 6, True)
    height = np.where(tops, .92, np.where(solid, np.clip(.56 + (soft - cover) * 1.4, .56, .88), .1))
    return tone, solid, height
