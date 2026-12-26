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


def struck(image, seed, stage):
    """The first instants of a burst are a flash with a shape: tongues thrown out unevenly, split toward the core, pieces of it already loose."""
    alpha = image[..., 3] > 0
    if alpha.sum() < 6:
        return image
    h, w = alpha.shape
    ys, xs = np.nonzero(alpha)
    cx, cy, radius = xs.mean() + .5, ys.mean() + .5, np.sqrt(alpha.sum() / np.pi)
    y, x = (np.mgrid[0:h * SS, 0:w * SS] + .5) / SS
    r, t = np.hypot(x - cx, y - cy), np.arctan2(y - cy, x - cx)
    rng = np.random.default_rng(seed)
    count = int(rng.integers(6, 9))
    base = radius * (.6, .82)[stage]
    rim = np.full(r.shape, base)
    tongues = [(k / count * 2 * np.pi + rng.uniform(-.3, .3), rng.uniform(1.2, 1.9), rng.uniform(.2, .42)) for k in range(count)]
    for at, reach, half in tongues:
        off = np.abs((t - at + np.pi) % (2 * np.pi) - np.pi)
        rim = np.maximum(rim, base + (radius * (reach if not stage else 1 + (reach - 1) * .7) - base) * np.clip(1 - off / half, 0, 1))
    body = r < rim
    for k in range(2 + stage):
        at = tongues[k * 2 % count][0] + np.pi / count
        off = np.abs((t - at + np.pi) % (2 * np.pi) - np.pi)
        body &= ~((off < .11 * r / radius + .02) & (r > radius * (.3 + .15 * stage)))
    tone = np.where(r < rim * (.74, .5)[stage], 3, np.where(r < rim * (1, .8)[stage], 2, 1))
    cells = np.where(body, tone, 0)
    for at, reach, half in tongues[::2]:
        far = radius * reach + 1.5 + stage * 1.5
        cells[np.hypot(x - cx - np.cos(at) * far, y - cy - np.sin(at) * far) < max(.75, radius * .1)] = 2
    won = vote(cells, w, h)
    out = np.zeros_like(image)
    for value, ink in ((1, ("fire", 4)), (2, ("fire", 5)), (3, ("fire", 6))):
        out[won == value] = (*palette.rgb(*ink), 255)
    return out


def torn(image, seed, stage):
    """The fireball that follows the flash is still coming apart: the flash's tongues stand out of it, its splits are open, and it burns orange at the rim."""
    alpha = image[..., 3] > 0
    if alpha.sum() < 6:
        return image
    h, w = alpha.shape
    ys, xs = np.nonzero(alpha)
    cx, cy, radius = xs.mean() + .5, ys.mean() + .5, np.sqrt(alpha.sum() / np.pi)
    y, x = (np.mgrid[0:h * SS, 0:w * SS] + .5) / SS
    r, t = np.hypot(x - cx, y - cy), np.arctan2(y - cy, x - cx)
    rng = np.random.default_rng(seed)
    count = int(rng.integers(6, 9))
    tongues = [(k / count * 2 * np.pi + rng.uniform(-.3, .3), rng.uniform(1.2, 1.9), rng.uniform(.2, .42)) for k in range(count)]
    rim = np.zeros(r.shape)
    for at, reach, half in tongues:
        off = np.abs((t - at + np.pi) % (2 * np.pi) - np.pi)
        rim = np.maximum(rim, radius * (1 + (reach - 1) * (.42, .2)[stage]) * np.clip(1 - off / (half * 1.5), 0, 1))
    body = np.kron(alpha, np.ones((SS, SS), bool)) | (r < rim)
    for k in range(3):
        at = tongues[k * 2 % count][0] + np.pi / count
        off = np.abs((t - at + np.pi) % (2 * np.pi) - np.pi)
        body &= ~((off < (.2, .13)[stage] * (r / radius - (.4, .58)[stage])) & (r > radius * (.4, .58)[stage]))
    depth = ndimage.distance_transform_edt(body) / SS
    shade = (x - cx) + (y - cy) > 0
    band = (1.2, 1.7)[stage] * max(1, radius / 9)
    tone = np.where(depth < band * np.where(shade, 1, .55), np.where(shade & (depth < band * .5), 1, 2), np.where(r < radius * (.5, .36)[stage], 4, 3))
    won = vote(np.where(body, tone, 0), w, h)
    out = np.zeros_like(image)
    for value, ink in ((1, ("fire", 3)), (2, ("fire", 4)), (3, ("fire", 5)), (4, ("fire", 6))):
        out[won == value] = (*palette.rgb(*ink), 255)
    return out


def flash(images, seed):
    return [struck(image, seed, k) if k < 2 else torn(image, seed, k - 2) if k < 4 else image for k, image in enumerate(images)]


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
