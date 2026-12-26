"""Island chunks. Each is a stamp: a depth layer that merges with its neighbours by "lighten", ground, seabed and canopy."""
from dataclasses import dataclass

import numpy as np
from scipy import ndimage

import flora
import palette
from blast import noise
from forge import inside


MARGIN = 56


@dataclass
class Chunk:
    depth: np.ndarray
    seabed: np.ndarray
    ground: np.ndarray
    canopy: np.ndarray
    home: tuple = (0, 0)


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


def split(r):
    """A half-sunk render as (above water, below water): what is under takes the reef's colours."""
    image = r.image()
    under = (r.height < .4) & (image[..., 3] > 0)
    drowned = np.zeros_like(image)
    for y, x in zip(*np.nonzero(under)):
        drowned[y, x] = (*palette.rgb("coral", max(0, r.level[y, x] - 1)), 255)
    image[under] = 0
    return image, drowned


def grow(seabed, reef, shore, rng, amount, growth, dim=0):
    """Coral in gardens: broad patches of one colour, a few big heads with small ones in their lee, clean sand between."""
    h, w = reef.shape
    names, weights = zip(*growth)
    share = np.cumsum(np.array(weights) / sum(weights))
    region = noise(max(h, w), 26, int(rng.integers(1e6)))[:h, :w]
    region = np.argsort(np.argsort(region.ravel())).reshape(h, w) / region.size
    alley = noise(max(h, w), 9, int(rng.integers(1e6)))[:h, :w]
    rim = (reef > -12) & (reef < -1) & (shore > 14)
    inner = (reef <= -12) & (shore > 20)
    spots = np.argwhere((rim | (inner & (rng.random((h, w)) < .22))) & (alley > .46))
    items, taken = [], []
    for _ in range(int(len(spots) * amount / 46)):
        cy, cx = spots[rng.integers(len(spots))]
        ramp = names[int(np.searchsorted(share, region[cy, cx]).clip(0, len(names) - 1))]
        kind = rng.choice(["head", "plate", "stag"], p=[.3, .4, .3])
        lead = rng.choice([4.5, 6.5, 8.5], p=[.45, .38, .17])
        for k in range(rng.integers(2, 5)):
            r = lead if k == 0 else max(2.3, lead * rng.uniform(.35, .6))
            a, d = rng.uniform(-.6, 2.6), (0 if k == 0 else lead + r * .55)
            px, py = cx + np.cos(a) * d, cy + np.sin(a) * d
            if not (4 < px < w - 5 and 4 < py < h - 5) or shore[int(py), int(px)] < 13 or reef[int(py), int(px)] > 1:
                continue
            if any(np.hypot(px - q, py - p) < (r + s) * .9 for q, p, s in taken):
                continue
            taken.append((px, py, r))
            items.append((py, px, r, kind if r > 3 else "head", ramp))
    for k, (py, px, r, kind, ramp) in enumerate(sorted(items)):
        size = int(r * 3.4) | 1
        sprite = flora.render(flora.coral(k * 7 + w, kind, r, ramp), (size, size), cast=.8)
        if dim:
            for y, x in zip(*np.nonzero(sprite[..., 3])):
                sprite[y, x, :3] = palette.darker(sprite[y, x, :3], dim)
        layer = np.zeros_like(seabed)
        stamp(layer, sprite, px, py)
        mask = layer[..., 3] > 0
        shade = np.roll(mask, (2, 2), (0, 1)) & ~mask
        paint(seabed, shade, "reef", 0)
        seabed[mask] = layer[mask]


def smooth(mask, rounds=2):
    for _ in range(rounds):
        mask = ndimage.convolve(mask.astype(int), np.ones((3, 3), int), mode="nearest") >= 5
    return mask


def island(size, land, shelf=(), jungle=(), seed=1, palms=(), rocks=(), extras=(), shelf_drop=15, fingers=4.5,
           coral=0.0, growth=(("coral", .45), ("fan", .3), ("reef", .25)), sunk=(), awash=(), top=158, pads=(), dim=0, ragged=0.0, pit=None):
    """land, shelf, jungle: ridges of (x, y, radius) lists. palms: (x, y, variant). rocks: (x, y, w, d, h).
    coral: how much of the shelf rim is grown over. sunk: (x, y, Render) half-drowned structures. awash: extra rocks
    standing in the water with surf round them. top: depth value of the shelf. extras: (x, y, sprite, shadow).
    dim: steps the coral is darkened with depth. ragged: breaks a drop-off into bays and buttresses.
    pit: (x, y, radius) of a shaft too deep to see into, painted because depth can only ever be raised."""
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
        if ragged:
            reef = reef + ragged * sum((noise(big, c, seed + int(c))[:h, :w] - .5) * c for c in (31, 15, 7, 4))
        lagoon = noise(big, 17, seed + 3)[:h, :w]
        top = top + (lagoon - .5) * 96
        depth = np.maximum(depth, np.where(reef < 0, top, top - reef * top / shelf_drop))
        zone = np.where((reef > -14) & (reef < 2) & (shore > 12), 1.0, np.where((reef < -12) & (shore > 17), .13, 0))
        field = np.full((h, w), 99.0)
        for _ in range(0 if dim else int(zone.sum() / 5)):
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
        if coral:
            grow(seabed, reef, shore, np.random.default_rng(seed + 77), coral, growth, dim)
    if pit:
        gap = np.hypot(x - pit[0], (y - pit[1]) * 1.1) - pit[2] + (noise(big, 6, seed + 31)[:h, :w] - .5) * 7
        for limit, step in ((4, 2), (0, 1), (-3, 0)):
            paint(seabed, gap < limit, "water", step)
        lip = (gap > 1) & (gap < 5) & (y < pit[1] + 6)
        paint(seabed, lip, "coral", 0)
        paint(seabed, (gap > 0) & (gap < 3) & (y > pit[1] + 6), "reef", 3)
        depth = np.where(gap < 3, np.minimum(depth, 150), depth)
    solid = np.zeros((h, w), bool)
    wrecks = np.zeros((h, w, 4), np.uint8)
    for px, py, r in sunk:
        above, below = split(r)
        stamp(seabed, below, px + MARGIN, py + MARGIN)
        layer = np.zeros_like(seabed)
        stamp(layer, above, px + MARGIN, py + MARGIN)
        lee = np.zeros((h, w), bool)
        for k in (1, 2, 3, 4):
            lee |= np.roll(layer[..., 3] > 0, (k, k), (0, 1))
        paint(seabed, lee & (seabed[..., 3] == 0), "reef", 0)
        wrecks[layer[..., 3] > 0] = layer[layer[..., 3] > 0]
        solid |= layer[..., 3] > 0
    for px, py, rw, rd, rh in awash:
        solid |= np.hypot((x - px) / (rw / 2 + .5), (y - py + rh * .1) / (rd / 2 + .5)) < 1
    if solid.any():
        depth = np.maximum(depth, 255 - 13 * ndimage.distance_transform_edt(~solid))
    depth = np.clip(depth, 0, 255)
    dry = shore < 0
    dry = smooth(dry, 1)
    depth = np.where(dry | solid, 255, np.minimum(depth, 254))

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

    for pad in pads:
        flat = inside(np.asarray(pad, float), x, y) & dry
        paint(ground, flat, "rock", 3)
        paint(ground, flat & ~np.roll(flat, (-1, -1), (0, 1)), "rock", 2)
        paint(ground, flat & (((x + 3) % 16 < 1) | ((y + 5) % 14 < 1)), "rock", 2)
        paint(ground, flat & ~np.roll(flat, (1, 1), (0, 1)), "rock", 4)
        paint(ground, flat & (noise(big, 6, seed + 21)[:h, :w] > .7), "rock", 2)
    wrack = noise(big, 3.4, seed + 15)[:h, :w]
    if coral:
        paint(ground, dry & (inland < -4) & (inland > -5.3) & (wrack > .7) & (ridge > .5), "timber", 2)

    canopy = wrecks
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
    for px, py, rw, rd, rh in (*rocks, *awash):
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
    return Chunk(depth.astype(np.uint8)[box], seabed[box], ground[box], canopy[box],
                 ((xs.min() + xs.max() + 1) // 2 - MARGIN, (ys.min() + ys.max() + 1) // 2 - MARGIN))
