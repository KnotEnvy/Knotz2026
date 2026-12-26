"""Built shore: decks with real edges, wet ground, rails and lamps, and the shadows of what stands on them.
A yard is drawn in playfield x, so a chunk's home is where its canvas centre belongs."""
import numpy as np
from scipy import ndimage

import forge
import palette
import shoal
from blast import noise
from forge import inside

SHADOW = .42


def capsule(x, y, a, b, ra, rb):
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    t = np.clip(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
    return np.hypot(x - ax - t * dx, y - ay - t * dy) - (ra + (rb - ra) * t)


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


class Yard:
    slime = "weed"

    def __init__(self, left, right, height, seed=1):
        self.x0, self.w, self.h, self.seed = left, right - left, height, seed
        self.home = (left + self.w // 2, height // 2)
        self.y, self.x = np.mgrid[0:height, 0:self.w] + .5
        self.x += left
        self.big = max(self.w, height)
        self.rng = np.random.default_rng(seed)
        blank = lambda: np.zeros((height, self.w, 4), np.uint8)
        self.ground, self.canopy, self.seabed, self.glow = blank(), blank(), blank(), blank()
        self.solid = np.zeros((height, self.w), bool)
        self.over = np.zeros((height, self.w), bool)
        self.decked = np.zeros((height, self.w), bool)
        self.bank = np.zeros((height, self.w))
        self.lot = (.2, .84)
        self.lamps, self.queue, self.marks = [], [], {}

    def noise(self, cell, salt=0):
        return noise(self.big, cell, self.seed * 31 + salt)[:self.h, :self.w]

    def area(self, shape):
        if isinstance(shape, np.ndarray) and shape.dtype == bool:
            return shape
        return inside(np.asarray(shape, float), self.x, self.y)

    def disc(self, x, y, r, squash=1.0):
        return np.hypot(self.x - x, (self.y - y) / squash) < r

    def path(self, points, r):
        return np.minimum.reduce([capsule(self.x, self.y, p, q, r, r) for p, q in zip(points, points[1:])]) < 0

    def deck(self, shape, ramp="concrete", tone=3, face=6, joint=(18, 16), wear=.5, lip=True, fenders=0, dry=False):
        """A slab at quay height: lit lips to the north and west, a wall below its south edge, wet unless it stands on dry ground."""
        top = self.area(shape)
        wall = np.zeros_like(top)
        for k in range(1, face + 1):
            wall[k:] |= top[:-k]
        wall &= ~top & (dry | ~self.solid)
        paint(self.ground, wall, ramp, 1)
        deep = wall & ~np.roll(top, 2, 0) & ~np.roll(top, 1, 0)
        streak = (self.noise(3, 5) > .5) & (np.floor(self.x) % 5 < 2)
        paint(self.ground, wall & ~deep, ramp, max(0, tone - 1))
        paint(self.ground, deep & streak, ramp, 2 if tone > 2 else 1)
        foot = wall & ~np.roll(wall, -2, 0) & ~np.roll(top, -2, 0)
        if not dry:
            paint(self.ground, foot, self.slime, 0)
            paint(self.ground, foot & (self.noise(4, 6) > .55), self.slime, 1)
        if fenders:
            posts = wall & (np.floor(self.x) % fenders < 3)
            paint(self.ground, posts, "steel", 0)
            paint(self.ground, posts & (np.floor(self.x) % fenders < 1), "steel", 1)
        self.solid |= top | wall
        self.decked = (self.decked & ~wall) | top
        paint(self.ground, top, ramp, tone)
        if joint:
            jx, jy = joint
            cx, cy = np.floor(self.x / jx).astype(int), np.floor(self.y / jy).astype(int)
            lot = np.random.default_rng(self.seed + 3).random((64, 64))[cy % 64, cx % 64]
            paint(self.ground, top & (lot > self.lot[1]), ramp, tone + 1)
            paint(self.ground, top & (lot < self.lot[0]), ramp, tone - 1)
            seam = (np.floor(self.x) % jx == 0) | (np.floor(self.y) % jy == 0)
            self.darken(top & seam)
        if wear:
            stain = self.noise(15, 1) * .65 + self.noise(6, 2) * .35
            self.darken(top & (stain > .69 - wear * .2))
        if lip:
            self.edge(top, ramp, tone)
        return top

    def edge(self, top, ramp, tone):
        """Rim pixels take one step each by the way they face, so a slanted edge is as clean as a straight one."""
        soft = ndimage.gaussian_filter(np.pad(top, 4, mode="edge").astype(float), 2.2)[4:-4, 4:-4]
        gy, gx = np.gradient(soft)
        facing = (gx * .6 + gy * .8) / (np.hypot(gx, gy) + 1e-6)
        plus = ndimage.generate_binary_structure(2, 1)
        rim = top & ~ndimage.binary_erosion(top, plus, border_value=1)
        inner = top & ~rim & ~ndimage.binary_erosion(top & ~rim, plus, border_value=1)
        paint(self.ground, rim & (facing > .12), ramp, tone + 2)
        paint(self.ground, rim & (facing <= .12), ramp, tone + 1)
        paint(self.ground, rim & (facing < -.35), ramp, tone + 1)
        paint(self.ground, inner & (facing <= -.1), ramp, tone - 1)

    def kerb(self, shape, joint, ramp="concrete", tone=3):
        """Give a repainted border back its joints and lips."""
        top = self.area(shape)
        same = top & (self.ground[..., :3] == palette.rgb(ramp, tone)).all(-1)
        self.darken(same & ((np.floor(self.x) % joint[0] == 0) | (np.floor(self.y) % joint[1] == 0)))
        self.darken(same & (self.noise(12, 1) > .62))
        self.edge(top, ramp, tone)

    def cut(self, shape, wall=7, ramp="concrete"):
        """Open a basin in the deck and let the sea in; its north wall shows."""
        hole = self.area(shape)
        far = hole & ~np.roll(hole, wall, 0)
        rim = ndimage.binary_dilation(hole, iterations=2) & ~hole & self.solid
        paint(self.ground, rim, ramp, 4)
        self.ground[hole] = 0
        paint(self.ground, far, ramp, 1)
        paint(self.ground, far & ~np.roll(far, -2, 0), "weed", 0)
        self.solid[hole & ~far] = False
        self.decked[ndimage.binary_dilation(hole, iterations=3)] = False

    def flat(self, shape, ramp, tone, texture=None):
        """Repaint part of a deck: roads, plates, gravel."""
        on = self.area(shape) & (self.ground[..., 3] > 0)
        paint(self.ground, on, ramp, tone)
        if texture:
            cell, cut, step = texture
            paint(self.ground, on & (self.noise(cell, 9) > cut), ramp, tone + step)
        return on

    def darken(self, mask, steps=1, layer=None):
        layer = self.ground if layer is None else layer
        for colour in np.unique(layer[mask & (layer[..., 3] > 0)][:, :3], axis=0):
            same = mask & (layer[..., :3] == colour).all(-1) & (layer[..., 3] > 0)
            layer[same, :3] = palette.darker(tuple(int(v) for v in colour), steps)

    def line(self, points, ramp, step, wide=1.0, dash=None):
        for p, q in zip(points, points[1:]):
            on = capsule(self.x, self.y, p, q, wide / 2, wide / 2) < 0
            if dash:
                run = np.hypot(self.x - p[0], self.y - p[1]) % (dash[0] + dash[1])
                on &= run < dash[0]
            paint(self.ground, on & (self.ground[..., 3] > 0), ramp, step)

    def rails(self, points, gauge=5, sleepers=True, shine=3):
        """Track in the deck: sleepers under two rails, worn bright where trains still run."""
        for p, q in zip(points, points[1:]):
            dx, dy = q[0] - p[0], q[1] - p[1]
            size = np.hypot(dx, dy)
            along = ((self.x - p[0]) * dx + (self.y - p[1]) * dy) / size
            across = ((self.x - p[0]) * dy - (self.y - p[1]) * dx) / size
            near = (along >= 0) & (along <= size) & (self.ground[..., 3] > 0)
            if sleepers:
                paint(self.ground, near & (np.abs(across) < gauge / 2 + 2) & (np.floor(along) % 4 < 2), "brick", 0)
            for s in (-1, 1):
                rail = near & (np.abs(across - s * gauge / 2) < .55)
                paint(self.ground, rail, "tin", shine)
                paint(self.ground, near & (np.abs(across - s * gauge / 2 + (1 if dy >= 0 else -1)) < .5), "concrete", 0)

    def tracks(self, lines, bed=True, gauge=2, shine=3):
        """Track that runs up the picture: a gravel bed, timbers a wagon wide, two rails. Each line is (x, y) points."""
        rows = np.floor(self.y)
        laid = []
        for k, line in enumerate(lines):
            line = sorted(line, key=lambda p: p[1])
            mid = np.round(np.interp(rows[:, 0], [p[1] for p in line], [p[0] for p in line]))[:, None]
            on = (rows >= line[0][1]) & (rows <= line[-1][1]) & (self.ground[..., 3] > 0)
            laid.append((on, np.floor(self.x) - mid, k))
        for on, off, k in laid if bed else ():
            wide = gauge + 4 + (shoal.scatter(rows // 3, k * 7 + np.sign(off)) > .55)
            gravel, grit = on & (np.abs(off) <= wide), shoal.scatter(self.x * 1.3 + k, self.y * .7)
            paint(self.ground, gravel, "concrete", 1)
            paint(self.ground, gravel & (grit > .9), "concrete", 2)
            paint(self.ground, gravel & (grit < .12), "concrete", 0)
        for on, off, k in laid if bed else ():
            tie = on & (np.abs(off) <= gauge + 2) & ((rows + k * 2) % 5 < 2)
            paint(self.ground, tie, "timber", 1)
            paint(self.ground, tie & ((rows + k * 2) % 5 == 1), "timber", 0)
        for on, off, k in laid:
            paint(self.ground, on & (np.abs(off) == gauge), "tin", shine)

    def puddles(self, shape=None, amount=.2, cell=13):
        """Standing water: flat dark sky with one bright broken edge, warmed where a lamp hangs over it."""
        free = ndimage.binary_erosion(self.decked & (self.canopy[..., 3] == 0), iterations=3, border_value=1)
        if shape is not None:
            free &= self.area(shape)
        pool = self.noise(cell, 40) * .78 + self.noise(cell * .5, 41) * .22
        wet = free & (pool > np.quantile(pool, 1 - amount * .62))
        wet = ndimage.binary_opening(wet, ndimage.generate_binary_structure(2, 1), iterations=2)
        paint(self.ground, wet, "puddle", 1)
        paint(self.ground, wet & ~np.roll(wet, -1, 0) & (self.noise(6, 44) > .46), "puddle", 2)
        gleam = wet & (np.abs((self.y + self.noise(9, 42) * 7) % 11 - 5) < .8) & (self.noise(7, 43) > .56)
        paint(self.ground, gleam, "puddle", 2)
        for lx, ly, power in self.lamps:
            down, off = self.y - ly, np.abs(self.x - lx - .5 + np.round(np.sin(self.y * 1.7)))
            streak = wet & (down > 2) & (down < 20 * power) & (np.floor(self.y) % 3 != 0)
            paint(self.glow, streak & (off < 1.6), "sodium", 1)
            paint(self.glow, streak & (off < 1) & (down < 11 * power), "sodium", 2)
        return wet

    def lamp(self, x, y, power=1.0, arm=(4, 0)):
        """A sodium lamp on a leaning post; its pool of light is thrown by the renderer."""
        self.lamps.append((x + arm[0], y + arm[1], power))
        self.queue.append(("lamp", y + 6, (x, y, arm)))

    def mark(self, kind, *spots):
        """Places the renderer brings to life: welders, chimneys, a lantern."""
        self.marks.setdefault(kind, []).extend(spots)

    def add(self, model, x, y, size, heading=0, tall=6, foot=None, relief=1.4, tilt=(0, 0), order=None):
        """Stand a model on the yard. tall: how far its shadow reaches."""
        w, h = size[0] | 1, size[1] | 1
        self.queue.append(("model", y if order is None else order, (model, x, y, (w, h), heading, tall, foot, relief, tilt)))

    def _shade(self, mask, reach):
        cast = np.zeros_like(mask)
        for k in range(1, max(2, int(reach * SHADOW * 2)) + 1):
            cast[k:, k:] |= mask[:-k, :-k]
        self.darken(cast & ~mask)
        self.darken(cast & ~mask, layer=self.canopy)

    def settle(self):
        """Draw what was queued, back to front."""
        for kind, _, item in sorted(self.queue, key=lambda q: q[1]):
            if kind == "lamp":
                x, y, (ax, ay) = item
                px, py = int(x - self.x0), int(y)
                tip = (px + ax, py + ay)
                n = max(abs(ax), abs(ay), 1)
                for k in range(n + 1):
                    qx, qy = px + round(ax * k / n), py + round(ay * k / n)
                    self._dot(self.canopy, qx, qy, "tin", 3)
                    self._dot(self.canopy, qx, qy + 1, "concrete", 0)
                for k in range(1, 6):
                    self._dot(self.canopy, px, py + k, "tin", 2)
                    self._dot(self.canopy, px + 1, py + k, "concrete", 0)
                for dx, dy, step in ((0, 0, 4), (1, 0, 4), (-1, 0, 3), (2, 0, 3), (0, 1, 3), (1, 1, 3)):
                    self._dot(self.glow, tip[0] + dx, tip[1] + dy, "sodium", step)
                continue
            model, x, y, size, heading, tall, foot, relief, (roll, pitch) = item
            r = forge.render(model, size, forge.spin(heading, roll, pitch), centre=foot or (size[0] / 2, size[1] / 2), relief=relief)
            image = r.image()
            layer = np.zeros_like(self.canopy)
            stamp(layer, image, x - self.x0, y)
            mask = layer[..., 3] > 0
            self._shade(mask, tall)
            self.canopy[mask] = layer[mask]
            self.glow[mask] = 0
            light = r.image("glow")
            if light[..., 3].any():
                layer = np.zeros_like(self.glow)
                stamp(layer, light, x - self.x0, y)
                on = layer[..., 3] > 0
                self.glow[on] = layer[on]
                self.darken(on, 2, self.canopy)
        self.queue = []

    def _dot(self, layer, x, y, ramp, step):
        if 0 <= x < self.w and 0 <= y < self.h:
            layer[y, x] = (*palette.rgb(ramp, step), 255)

    def tetrapods(self, shape, seed=1, gap=7.4):
        """Heap tetrapods over an area. The outer ones sit low and dark, the inner ones ride on their backs."""
        import harbour
        on = self.area(shape)
        rng = np.random.default_rng(self.seed * 7 + seed)
        kinds = [forge.render(harbour.tetrapod(k), (17, 17), centre=(8.5, 10), relief=1.4).image() for k in range(20)]
        deep = ndimage.distance_transform_edt(on)
        spots, cells = [], np.argwhere(on)
        for cy, cx in cells[rng.permutation(len(cells))]:
            if all((cx - a) ** 2 + (cy - b) ** 2 > gap * gap for a, b in spots):
                spots.append((cx, cy))
        body = ndimage.binary_erosion(on, iterations=2)
        paint(self.ground, body, "concrete", 0)
        self.solid |= body
        for tier in (0, 1):
            for cx, cy in sorted(spots, key=lambda s: s[1]):
                if tier and (deep[cy, cx] < 7 or rng.random() < .35):
                    continue
                layer = np.zeros_like(self.canopy)
                stamp(layer, kinds[rng.integers(20)], cx + (rng.integers(-3, 4) if tier else 0), cy - 4 * tier)
                mask = layer[..., 3] > 0
                self._shade(mask, 3)
                if not tier and deep[cy, cx] < 5:
                    self.darken(mask, 1, layer)
                self.ground[mask] = layer[mask]
                self.solid |= mask
                self.decked &= ~mask

    def rubble(self, shape, reach=26, top=170):
        """The bank a mole stands on: two flat shelves seen through the water."""
        gap = ndimage.distance_transform_edt(~self.area(shape))
        self.bank = np.maximum(self.bank, top - gap * top / reach + (self.noise(7, 60) - .5) * 60 * (gap < reach))
        step = shoal.shelves(gap, self.x, self.y, self.seed, (reach * .24, reach * .56), reach * .16)
        paint(self.seabed, step >= 1, "silt", 1)
        paint(self.seabed, step >= 2, "silt", 2)

    def finish(self, silt=86, reach=22):
        self.settle()
        gap = ndimage.distance_transform_edt(~self.solid)
        depth = np.maximum(self.bank, silt * (1 - gap / reach) + (self.noise(9, 70) - .5) * 26 * (gap < reach))
        depth = np.clip(depth, 0, 246)
        depth[self.over] = np.maximum(depth[self.over], 1)
        above = ((self.ground[..., 3] > 0) | (self.canopy[..., 3] > 0) | (self.glow[..., 3] > 0)) & ~self.solid
        depth[above] = np.maximum(depth[above], 1)
        depth[self.solid] = 255
        self.depth = depth.astype(np.uint8)
        return self
