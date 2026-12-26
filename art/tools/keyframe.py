"""A picture of the playfield put together from the .aseprite sources, for review exports."""
from functools import lru_cache

import numpy as np
from scipy import ndimage

import aseio
import lettering
import palette
import water
from palette import ART, rgb

W, H = 270, 450


@lru_cache(None)
def frames(name, layer=None):
    return aseio.read(ART / f"{name}.aseprite", layer)


class Scene:
    def __init__(self, width=W, height=H):
        W, H = self.size = width, height
        self.depth = np.zeros((H, W), np.uint8)
        self.seabed = np.zeros((H, W, 4), np.uint8)
        self.land = np.zeros((H, W, 4), np.uint8)
        self.foam = np.zeros((H, W))
        self.swell = np.zeros((H, W), int)
        self.shade = np.zeros((H, W), int)
        self.glare = np.zeros((H, W), int)
        self.calm = np.zeros((H, W), bool)
        self.image = None

    def open_water(self, scroll=60):
        bank = np.vstack(frames("world/water_shoal"))[..., 0]
        self.depth = np.roll(bank, scroll, 0)[:H].copy()

    def region(self, sprite, x, y):
        W, H = self.size
        h, w = sprite.shape[:2]
        ys, xs = np.nonzero(sprite[..., 3])
        ys, xs, sy, sx = ys + y - h // 2, xs + x - w // 2, ys, xs
        ok = (ys >= 0) & (ys < H) & (xs >= 0) & (xs < W)
        return ys[ok], xs[ok], sy[ok], sx[ok]

    def shadow(self, sprite, x, y, steps=1):
        ys, xs, _, _ = self.region(sprite, x, y)
        self.shade[ys, xs] = np.maximum(self.shade[ys, xs], steps)

    def light(self, x, y, radius, steps=2):
        W, H = self.size
        yy, xx = np.mgrid[0:H, 0:W]
        d = np.hypot(xx - x, (yy - y) * 1.15)
        check = ((xx + yy) % 2) * 2.0
        for k in range(steps):
            self.glare[d + check < radius * (1 - k / steps * .55)] = k + 1

    def surface(self, time):
        land = self.land[..., 3] > 0
        dry = (self.depth == 255) & land
        sea = water.sea(self.depth.astype(int) + np.where(dry, 9, 0), time, seabed=self.seabed, foam=self.foam,
                        shadow=self.shade * 1, bright=self.glare + self.swell, calm=self.calm)
        self.image = sea
        ground = self.land[..., :3].copy()
        for y, x in zip(*np.nonzero(land & ((self.shade > 0) | (self.glare > 0)))):
            ground[y, x] = palette.darker(ground[y, x], int(self.shade[y, x]) - min(1, int(self.glare[y, x])))
        self.image[land] = ground[land]

    def put(self, sprite, x, y):
        ys, xs, sy, sx = self.region(sprite, x, y)
        self.image[ys, xs] = sprite[sy, sx, :3]

    def put_at(self, sprite, x, y):
        h, w = sprite.shape[:2]
        self.put(sprite, x + w // 2, y + h // 2)


def moor(scene, hull, x, y, moving=False):
    """A small boat: a thin skirt of foam, darker water in its lee, and a short wake if it is under way."""
    W, H = scene.size
    y0, y1 = max(0, y - 90), min(H, y + 40)
    box = np.zeros((y1 - y0, W), bool)
    ys, xs, _, _ = scene.region(hull, x, y)
    box[ys - y0, xs] = True
    out = ndimage.distance_transform_edt(~box)
    skirt = np.clip(1.15 - out / 2.2, 0, 1) * .62
    if moving:
        foam, _ = water.wake((W, y1 - y0), (x + .5, ys.max() + 1 - y0), (x + .5, ys.min() + 3 - y0), 4, length=60, speed=.7)
        skirt = np.maximum(skirt, foam)
    scene.foam[y0:y1] = np.maximum(scene.foam[y0:y1], skirt)
    lee = np.zeros_like(box)
    for k in (1, 2, 3):
        lee |= np.roll(box, (k, k), (0, 1))
    scene.shade[y0:y1][lee & ~box] = 1


def afloat(scene, hull, mask, x, y):
    """Seat a hull: churned skirt round the waterline, dark water in its lee, wake astern."""
    h, w = mask.shape[:2]
    ys, xs, _, _ = scene.region(hull, x, y)
    solid = np.zeros((H, W), bool)
    solid[ys, xs] = True
    bow, stern = (x + .5, ys.max() + 1), (x + .5, ys.min() + 6)
    foam, swell = water.wake((W, H), bow, stern, 11)
    out = ndimage.distance_transform_edt(~solid)
    yy = np.mgrid[0:H, 0:W][0]
    along = np.clip((yy - ys.min()) / np.ptp(ys), 0, 1)
    skirt = np.clip(1.35 - out / (1.1 + 1.5 * along ** 3), 0, 1) * (yy > ys.min() - 2)
    scene.foam = np.maximum.reduce([scene.foam, foam, skirt * .9])
    scene.swell += swell
    lee = np.zeros((H, W), bool)
    for k in range(1, 6):
        lee |= np.roll(solid, (k, k), (0, 1))
    scene.shade[lee & ~solid] = 1


def hud(scene, score="0148250", chain="3.2", lives=3, bombs=2, hull=3, wake=.7):
    put = lambda s, x, y: scene.put_at(s, x, y)
    put(lettering.write(score, "large", ("ivory", 5), ("ivory", 3)), 7, 6)
    put(lettering.write(f"*{chain}", ink=("amber", 3)), 7, 19)
    put(lettering.write("CHAIN", ink=("ivory", 3)), 33, 19)
    for k in range(lives):
        put(_icon(LIFE), W - 17 - k * 13, 6)
    for k in range(bombs):
        put(_icon(BOMB), W - 14 - k * 10, 19)
    put(lettering.write("HULL", ink=("ivory", 3)), 7, H - 24)
    put(lettering.write("WAKE", ink=("ivory", 3)), 7, H - 14)
    for k in range(4):
        feather(scene, 38 + k * 11, H - 23, 9, ("ivory", 5) if k < hull else None)
    for k in range(12):
        fill = k < round(wake * 12)
        feather(scene, 38 + k * 6, H - 13, 4, ("amber", 3) if fill else None)


def feather(scene, x, y, w, ink):
    """A slanted vane: the gauges are flight feathers, filled or bare."""
    for r in range(6):
        for c in range(-1, w + 1):
            px, py = x + c + (5 - r) // 2, y + r
            if not (0 <= px < W and 0 <= py < H):
                continue
            edge = c in (-1, w) or r == 5
            if edge:
                colour = rgb("slate", 0)
            elif ink:
                colour = rgb(ink[0], ink[1] - (r >= 3) - (c == w - 1 and r >= 3))
            else:
                colour = rgb("slate", 1)
            scene.image[py, px] = colour


LIFE = """
.....n.....
....nyn....
....nBn....
..nnnbnnn..
.nwwwiwitn.
nwwiiiitttn
nbnnitunnNn
nn.nitun.nn
...nwnun...
...nn.nn...
"""
BOMB = """
.nnnnn.
nwiiitn
nYyyyon
nyooorn
nyoorrn
.nyorn.
..nrn..
...n...
"""


def _icon(text):
    import pixels
    return pixels.grid(text)
