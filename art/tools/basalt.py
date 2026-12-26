"""Rock the sea carved: jointed basalt raised from a height field, column by column, back to front."""
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

import forge
import palette
from terrain import capsule, paint, stamp
from yard import Yard


class Cliff(Yard):
    slime = "biolum"

    def __init__(self, *args, **kw):
        super().__init__(*args, **kw)
        self.rise = np.zeros((self.h, self.w))
        self.lot = (.08, .93)

    def ridge(self, points, power=1.0, rough=.35, cell=26):
        """points: (x, y, radius, height). Raises the field along a crest; rough breaks the flanks into gullies."""
        for p, q in zip(points, points[1:] or points):
            (ax, ay, ar, ah), (bx, by, br, bh) = p, q
            dx, dy = bx - ax, by - ay
            t = np.clip(((self.x - ax) * dx + (self.y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
            gap = np.hypot(self.x - ax - t * dx, self.y - ay - t * dy) / (ar + (br - ar) * t)
            gap += (self.noise(cell, 80) - .5) * rough * 2
            self.rise = np.maximum(self.rise, (ah + (bh - ah) * t) * np.clip(1 - gap, 0, 1) ** power)
        return self

    def notch(self, points, radius, depth):
        """Wear a channel or a cave mouth into the field."""
        away = np.minimum.reduce([capsule(self.x, self.y, p, q, radius, radius) for p, q in zip(points, points[1:] or points)])
        self.rise = np.maximum(0, self.rise - depth * np.clip(-away / radius * 1.6, 0, 1))
        return self

    def raise_columns(self, size=9, step=5, jitter=.28, ramp="basalt", tone=3, floor=1.2, glow=True, lift=0):
        """Turn the field into columns. Neighbours share heights in steps, so tops read as ledges, not gravel.
        lift: leave them hanging that far over open water, as the span of an arch."""
        rng = np.random.default_rng(self.seed * 13 + 5)
        self.rise = self.rise * np.clip(np.minimum(self.y - 26, self.h - 28 - self.y) / 34 + (self.noise(15, 84) - .5) * .8, 0, 1)
        rows, cols = int(self.h / (size * .8)) + 3, int(self.w / size) + 3
        gy, gx = np.mgrid[-1:rows - 1, -1:cols - 1].astype(float)
        cx = ((gx + .5 * (gy % 2)) * size + rng.uniform(-size * .22, size * .22, gx.shape)).ravel()
        cy = (gy * size * .8 + rng.uniform(-size * .18, size * .18, gx.shape)).ravel()
        px, py = self.x - self.x0, self.y
        _, cell = cKDTree(np.stack([cx, cy], 1)).query(np.stack([px.ravel(), py.ravel()], 1))
        cell = cell.reshape(self.h, self.w)
        ids = np.unique(cell)
        mean = ndimage.mean(self.rise, cell, ids)
        patch = ndimage.mean(self.noise(27, 81), cell, ids)
        top = np.zeros(len(cx), int)
        for i, m, p in zip(ids, mean, patch):
            if m > floor:
                h = m + (p - .5) * step * 2 + rng.uniform(-jitter, jitter) * step
                top[i] = max(1, int(round(max(1, h) / step) * step) + int(rng.integers(0, 2)))
        flat = top[cell]
        land = flat > lift
        shade = np.zeros_like(land)
        for k in range(2, 34, 2):
            from_nw = np.zeros_like(flat)
            from_nw[k:, k:] = flat[:-k, :-k]
            shade |= from_nw - k * 1.15 > flat + 1
        dark = np.zeros(len(cx))
        dark[ids] = ndimage.mean(shade, cell, ids)
        peak = max(1, np.quantile(flat[land], .97)) if land.any() else 1
        base = np.where(dark > .5, tone - 1, tone).astype(int)
        gy_, gx_ = np.gradient(ndimage.gaussian_filter(self.rise, 9))
        facing = np.zeros(len(cx))
        facing[ids] = ndimage.mean((gx_ + gy_ * .7) + (self.noise(20, 85) - .5) * .5, cell, ids)
        base += ((facing > .5) | (top > peak * .8)) & (dark <= .5)
        base -= facing < -.55
        joints = self.noise(13, 86) > .5
        base += (rng.random(len(cx)) < .05) & (dark <= .5)
        order = [i for i in ids[np.argsort(cy[ids])] if top[i] > lift]
        boxes = ndimage.find_objects(cell + 1)
        if not lift:
            self.solid |= land
        for i in order:
            ys, xs = boxes[i]
            mine = cell[ys, xs] == i
            r, c = np.nonzero(mine)
            r, c, h, t = r + ys.start, c + xs.start, top[i], base[i]
            left, right = c.min(), c.max()
            foot = {}
            for y, x in zip(r, c):
                foot[x] = max(foot.get(x, 0), y)
            for x, y in foot.items():
                along = (x - left) / max(1, right - left)
                level = t - 1 if along < .2 else t - 2 if along < .62 else t - 3
                y1 = y - h
                self._column(x, y1, y - lift, ramp, max(0, level))
            for y, x in zip(r, c):
                yy = y - h
                if yy < 0:
                    continue
                self._put(yy, x, ramp, t)
                for dy, dx, lit in ((-1, 0, 1), (0, -1, 1), (0, 1, 0), (1, 0, 0)):
                    v, u = y + dy, x + dx
                    if 0 <= v < self.h and 0 <= u < self.w and cell[v, u] != i:
                        drop = h - top[cell[v, u]]
                        if lit and drop > 1:
                            self._put(yy, x, ramp, t + (2 if drop > step and dark[i] <= .5 else 1))
                        elif not lit and abs(drop) <= 1 and dark[i] <= .5 and joints[y, x]:
                            self._put(yy, x, ramp, t - 1)
                        break
        if glow and not lift:
            foam = ndimage.binary_dilation(~land, iterations=2) & land
            low = foam & (self.noise(5, 82) > .42)
            paint(self.ground, low & self._wall(1), "biolum", 1)
            paint(self.ground, low & self._wall(1) & (self.noise(3, 83) > .62), "biolum", 2)
        return self

    def _wall(self, reach):
        """Pixels at the very foot of a south face, where the surf lights the stone."""
        return self.solid & ~np.roll(self.solid, -reach - 1, 0)

    def _column(self, x, y0, y1, ramp, level):
        self.ground[max(0, y0):y1 + 1, x] = (*palette.rgb(ramp, level), 255)

    def _put(self, y, x, ramp, level):
        self.ground[y, x] = (*palette.rgb(ramp, max(0, level)), 255)

    def scree(self, reach=20, top=150):
        """Broken columns under water round the foot of the rock, with weed that glows where the swell stirs it."""
        gap = ndimage.distance_transform_edt(~self.solid)
        self.bank = np.maximum(self.bank, np.where(self.solid, 255, top * np.clip(1 - gap / reach, 0, 1) + (self.noise(7, 60) - .5) * 40 * (gap < reach)))
        lump = self.noise(5.5, 61)
        blocks = (gap < reach * .75) & (lump > .54) & ~self.solid
        paint(self.seabed, blocks, "abyss", 2)
        paint(self.seabed, blocks & ~np.roll(blocks, (1, 1), (0, 1)), "abyss", 3)
        weed = blocks & (self.noise(9, 62) > .6)
        paint(self.seabed, weed, "biolum", 0)
        paint(self.seabed, weed & (self.noise(3, 63) > .66), "biolum", 1)
        return self

    def chain(self, points, link=13, sunk=None):
        """Forged links from end to end, alternately flat and on edge. sunk: (from, to) along it, 0 to 1, that lies under water."""
        import crown
        line = np.array(points, float)
        legs = np.hypot(*np.diff(line, axis=0).T)
        far = np.concatenate([[0], np.cumsum(legs)])
        count = int(far[-1] / (link * .62))
        for k in range(count + 1):
            at = k * far[-1] / count
            x, y = np.interp(at, far, line[:, 0]), np.interp(at, far, line[:, 1])
            i = min(len(legs) - 1, int(np.searchsorted(far, at, "right")) - 1)
            dx, dy = line[i + 1] - line[i]
            image = forge.render(crown.link(link), (23, 23), forge.spin(np.degrees(np.arctan2(dx, -dy)), 78 * (k % 2)), relief=1.6).image()
            under = sunk and sunk[0] < at / far[-1] < sunk[1]
            layer = np.zeros_like(self.ground)
            stamp(layer, image, x - self.x0, y)
            mask = layer[..., 3] > 0
            if under:
                paint(self.seabed, mask, "abyss", 3)
                continue
            self._shade(mask, 3)
            self.canopy[mask] = layer[mask]
