"""Island chunks. Each is a stamp: a depth layer that merges with its neighbours by "lighten", ground, seabed and canopy."""
from dataclasses import dataclass

import numpy as np
from scipy import ndimage

import flora
import palette
from blast import noise


MARGIN = 56


@dataclass
class Chunk:
    depth: np.ndarray
    seabed: np.ndarray
    ground: np.ndarray
    canopy: np.ndarray


def capsule(x, y, a, b, ra, rb):
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    t = np.clip(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
    return np.hypot(x - ax - t * dx, y - ay - t * dy) - (ra + (rb - ra) * t)


def merge(fields, k=7.0):
    out = fields[0]
    for f in fields[1:]:
        m = np.clip(.5 + .5 * (out - f) / k, 0, 1)
        out = out * (1 - m) + f * m - k * m * (1 - m)
    return out


def spine(x, y, points):
    """points: (x, y, radius) along a ridge; returns signed distance, negative inside."""
    return merge([capsule(x, y, p[:2], q[:2], p[2], q[2]) for p, q in zip(points, points[1:])] or [np.hypot(x - points[0][0], y - points[0][1]) - points[0][2]])


def paint(image, mask, ramp, step):
    image[mask] = (*palette.rgb(ramp, step), 255)


def stamp(image, sprite, x, y):
    """Drop a sprite with its foot at x, y."""
    h, w = sprite.shape[:2]
    x0, y0 = int(round(x)) - w // 2, int(round(y)) - h // 2
    ys, xs = np.nonzero(sprite[..., 3])
    H, W = image.shape[:2]
    ok = (ys + y0 >= 0) & (ys + y0 < H) & (xs + x0 >= 0) & (xs + x0 < W)
    image[ys[ok] + y0, xs[ok] + x0] = sprite[ys[ok], xs[ok]]


def cast(sprite_mask, target, dx, dy, steps=1):
    """Darken target wherever the mask, shifted, falls on it."""
    moved = np.zeros_like(sprite_mask)
    h, w = sprite_mask.shape
    moved[max(0, dy):, max(0, dx):] = sprite_mask[:h - dy, :w - dx]
    for y, x in zip(*np.nonzero(moved & (target[..., 3] > 0))):
        target[y, x, :3] = palette.darker(target[y, x, :3], steps)


def smooth(mask, rounds=2):
    for _ in range(rounds):
        mask = ndimage.convolve(mask.astype(int), np.ones((3, 3), int), mode="nearest") >= 5
    return mask


def island(size, land, shelf=(), jungle=(), seed=1, palms=(), rocks=(), extras=(), shelf_drop=15, fingers=4.5):
    """land, shelf, jungle: ridges of (x, y, radius) lists. palms: (x, y, variant). rocks: (x, y, w, d, h)."""
    w, h = size[0] + 2 * MARGIN, size[1] + 2 * MARGIN
    y, x = np.mgrid[0:h, 0:w] + .5 - MARGIN
    big = max(w, h)
    rough = (noise(big, 13, seed)[:h, :w] - .5) * 9 + (noise(big, 5, seed + 1)[:h, :w] - .5) * 3.4
    rng = np.random.default_rng(seed)

    shore = merge([spine(x, y, r) for r in land]) + rough if land else np.full((h, w), 999.0)
    depth = np.where(shore < 16, 255 - 4 * shore, 191 - 5.4 * (shore - 16))
    seabed = np.zeros((h, w, 4), np.uint8)
    if shelf:
        reef = merge([spine(x, y, r) for r in shelf])
        gy, gx = np.gradient(ndimage.gaussian_filter(reef, 6))
        around = np.arctan2(gy, gx)
        run = (around * 34 + rough * 2.2)
        groove = np.abs(((run / 7.5) % 1) - .5) * 2
        reef = reef + rough * .9 + (groove - .4) * fingers * np.clip((reef + 9) / 8, 0, 1)
        lagoon = noise(big, 17, seed + 3)[:h, :w]
        top = 158 + (lagoon - .5) * 96
        depth = np.maximum(depth, np.where(reef < 0, top, top - reef * top / shelf_drop))
        zone = np.where((reef > -14) & (reef < 2) & (shore > 12), 1.0, np.where((reef < -12) & (shore > 17), .13, 0))
        field = np.full((h, w), 99.0)
        for _ in range(int(zone.sum() / 5)):
            px, py = rng.uniform(0, w), rng.uniform(0, h)
            if rng.random() > zone[int(py), int(px)]:
                continue
            r, a = rng.choice([1.3, 2.2, 3.3, 4.6], p=[.34, .34, .22, .1]), rng.uniform(0, 6.28)
            field = np.minimum(field, capsule(x + MARGIN, y + MARGIN, (px, py), (px + np.cos(a) * r, py + np.sin(a) * r * .7), r, r * .6))
        heads = field + (noise(big, 2.6, seed + 6)[:h, :w] - .5) * 2.4 < 0
        heads = smooth(heads, 1) & (shore > 11)
        paint(seabed, heads, "reef", 0)
        tops = heads & np.roll(heads, (-1, -1), (0, 1)) & np.roll(heads, (-2, -2), (0, 1))
        paint(seabed, tops, "reef", 1)
        crest = heads & ~np.roll(heads, (2, 1), (0, 1)) & np.roll(heads, (-1, -1), (0, 1))
        paint(seabed, crest, "reef", 2)
        paint(seabed, crest & (noise(big, 9, seed + 8)[:h, :w] > .56), "reef", 3)
    depth = np.clip(depth, 0, 255)
    dry = shore < 0
    dry = smooth(dry, 1)
    depth = np.where(dry, 255, np.minimum(depth, 254))

    ground = np.zeros((h, w, 4), np.uint8)
    inland = -ndimage.distance_transform_edt(dry) + 0.0
    paint(ground, dry, "sand", 3)
    paint(ground, dry & (inland > -2.6 + rough * .12), "sand", 2)
    paint(ground, dry & (inland > -1.2), "sand", 1)
    ridge = noise(big, 7, seed + 11)[:h, :w]
    gy, gx = np.gradient(ndimage.gaussian_filter(ridge, 1.4))
    slope = -(gx * .6 + gy * .9)
    berm = (inland < -3.4) & (inland > -5.6 + rough * .3) & (ridge > .42)
    paint(ground, dry & smooth(berm, 1), "sand", 4)
    paint(ground, dry & (inland < -5.5) & smooth(slope > .042, 1), "sand", 4)
    paint(ground, dry & (inland < -5.5) & smooth(slope < -.046, 1), "sand", 2)

    canopy = np.zeros((h, w, 4), np.uint8)
    props = []
    if jungle:
        wood = merge([spine(x, y, r) for r in jungle]) + rough * .8
        floor = dry & (wood < 1.5 + (noise(big, 2.6, seed + 13)[:h, :w] - .5) * 5) & (inland < -3)
        paint(ground, smooth(floor, 1), "jungle", 2)
        paint(ground, smooth(floor & (wood < -1.5), 1), "jungle", 1)
        spots = []
        for _ in range(4000):
            px, py = rng.uniform(0, w), rng.uniform(0, h)
            v = wood[int(py), int(px)]
            if v > -2.5 or not dry[int(py), int(px)]:
                continue
            r = rng.choice([5.5, 7, 8.5, 10.5], p=[.25, .3, .28, .17]) * (1 if v < -9 else .8)
            if all(np.hypot(px - a, (py - b) * 1.15) > (r + c) * .74 for a, b, c in spots):
                spots.append((px, py, r))
        for k, (px, py, r) in enumerate(spots):
            size_ = int(r * 3) | 1
            tone = rng.choice([2.5, 2.9, 3.3], p=[.3, .45, .25])
            sprite = flora.render(flora.crown(seed * 100 + k, r, height=r * .9, leaf=rng.choice([2.6, 3.2]), tone=tone), (size_, size_))
            props.append((True, py, px, sprite, (3, 3)))
    for px, py, variant in palms:
        props.append((False, py + 4, px, flora.render(flora.palm(variant, reach=10.5 + variant % 3 * 1.2, fronds=7 + variant % 3), (33, 33), (16.5, 19)), (6, 6)))
    for px, py, rw, rd, rh in rocks:
        size_ = int(max(rw, rd) + rh) + 6 | 1
        props.append((False, py, px, flora.render(flora.rock(int(px * 7 + py), rw, rd, rh), (size_, size_)), (max(1, int(rh * .4)),) * 2))
    for px, py, sprite, drop in extras:
        props.append((False, py, px, sprite, (drop, drop)))
    props = [(py + (0 if own else MARGIN), px + (0 if own else MARGIN), sprite, drop) for own, py, px, sprite, drop in props]
    for py, px, sprite, (dx, dy) in sorted(props, key=lambda p: p[0]):
        layer = np.zeros_like(canopy)
        stamp(layer, sprite, px, py)
        mask = layer[..., 3] > 0
        cast(mask, ground, dx, dy)
        cast(mask, canopy, dx - 1, dy - 1)
        canopy[mask] = layer[mask]
    ys, xs = np.nonzero(depth >= 1)
    box = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
    return Chunk(depth.astype(np.uint8)[box], seabed[box], ground[box], canopy[box])
