"""Every explosion in the game: which gas goes up, where, and for how long. The moving is done by fireball.py and fronts.py."""
import numpy as np
from scipy import ndimage

import billow
import palette
from fireball import burst, frames, loose

SS = 4
PUFF, PUFF_PIVOT = (32, 36), (13, 25)


def noise(size, cell, seed):
    rng = np.random.default_rng(seed)
    n = int(size / cell) + 4
    grid = rng.random((n, n))
    axis = np.arange(size) / cell + 1
    yy, xx = np.meshgrid(axis, axis, indexing="ij")
    return ndimage.map_coordinates(grid, [yy, xx], order=3, mode="nearest")


def vote(colour, width, height, scale=SS):
    blocks = colour.reshape(height, scale, width, scale).transpose(0, 2, 1, 3).reshape(height, width, -1)
    values = np.unique(colour)
    votes = np.stack([(blocks == v).sum(-1) for v in values], -1)
    return values[votes.argmax(-1)]


def finished(images, least=3):
    last = max(k for k, i in enumerate(images) if (i[..., 3] > 0).sum() >= least)
    return images[:last + 1]


SMALL = [30, 30, 40, 50, 50, 60, 70, 80]
MEDIUM = [33, 40, 50, 60, 60, 70, 70, 80, 90, 90, 100, 110]
LARGE = [40, 50, 60, 60, 70, 70, 80, 80, 80, 90, 90, 100, 100, 110, 110, 120, 130, 140]
SHIP = [50] * 6 + [60] * 4 + [80] * 6 + [100] * 4 + [120] * 4
SPECIAL = [33, 40, 45, 50, 55, 60, 70, 80]
POP = [25, 25, 30, 30, 35, 40, 50, 60, 70]


def small(job):
    seed, gust = job
    shots = burst((32, 36), SMALL, seed, reach=12, low=2, detail=2, swell=33, push=450, gust=gust, roll=7, wind=200, cool=2.3, sooty=1.8, wild=.2, lobes=10, deep=.7, patch=11,
                  crack=.6, tatter=4, pierce=True, fine=2.5)
    return finished(frames(shots, .35, 3), 8)[:-2]


def pop(job):
    """A small craft going up all at once: wider than the small burst and over sooner, with next to no smoke."""
    seed, gust = job
    shots = burst((48, 52), POP, seed, reach=18, low=3, detail=2, swell=40, push=760, gust=gust, roll=8, wind=200, cool=2.5, sooty=1.1, wild=.3, lobes=12, deep=.7, patch=10,
                  crack=.5, tatter=4, pierce=True, fine=2.5)
    return finished(frames(shots, .5, 4), 10)


def medium(seed):
    shots = burst((64, 72), MEDIUM, seed, reach=21, low=4, detail=2, push=1000, gust=110, thin=0, fade=.6, wild=.35, lobes=14, patch=9, tatter=1.8, crack=.2)
    return finished(frames(shots, .65, 5), 24)


def large(job):
    seed, wild = job
    return finished(frames(burst((112, 128), LARGE, seed, reach=42, low=8, wild=wild, lobes=16, patch=11, tatter=1.8, crack=.15), 1, 8), 30)


def ship():
    """A hull going up bow to stern: two hits, the magazine, then the boilers. For a vessel lying along the screen."""
    acts = ((0, -8, 34, .4), (100, 6, 16, .4), (200, 2, 26, .6), (300, -2, 2, 1), (400, 9, -26, .72), (520, -14, -14, .45), (620, 2, -44, .4))
    return finished(frames(burst((104, 144), SHIP, 3, reach=34, low=6, pace=1.05, acts=acts, lobes=7, tatter=1.6), .9, 7))


def shell(size, seed):
    canvas, times, reach, streak, detail, scale, least = ((40, SMALL[:7], 12, 3, 3, .35, 3), (96, MEDIUM[:10], 30, 5, 1, .6, 5), (176, LARGE[:14], 50, 8, 1, 1, 9))[size]
    acts = ((0, 0, 0, .9), (110, 20, 10, .6), (180, -16, -20, .6)) if size > 1 else ((0, 0, 0, 1),)
    return finished(frames(loose((canvas, canvas), times, seed, reach, detail, streak, acts=acts), scale, least, smoky=False), 5 * least)


def smoke(seed, lobes, reach, spread):
    """A puff off something burning: sooty where it leaves, paler as it swells, and gone in pieces."""
    soot = [palette.rgb("smoke", n) for n in range(5)]
    life = (soot[:4], soot[:4], soot[:4], soot[1:], soot[1:], soot[1:], (soot[2], soot[2], soot[3], soot[3]), (soot[2], soot[2], soot[2], soot[3]))
    sets = billow.puff(PUFF, PUFF_PIVOT, len(life), seed, lobes=lobes, reach=reach, spread=spread, rise=8, wind=4)
    images = [billow.paint(billow.tones(balls, *PUFF), colours) for balls, colours in zip(sets, life)]
    return [i for i in images if (i[..., 3] > 0).sum() >= 3]
