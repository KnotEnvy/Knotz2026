from dataclasses import dataclass, field

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage


@dataclass
class Part:
    name: str
    mask: np.ndarray
    top: np.ndarray
    bot: np.ndarray
    mat: str
    layer: str
    weight: float = 1.0
    cant: float = 0.0
    relief: float = 1.0
    glow: bool = False
    under: str = None
    paints: list = field(default_factory=list)
    under_paints: list = field(default_factory=list)


class Model:
    """A sprite sculpted as stacked height-field parts in native pixel units.

    x runs right, y runs down the screen (nose at -y), z rises toward the camera.
    The origin is the canvas centre, which is the simulation position.
    """

    def __init__(self, w, h, density=12, axis_z=0.0, solid=True):
        self.w, self.h, self.d, self.solid = w, h, density, solid
        self.axis_z = axis_z
        xs = (np.arange(w * density) + 0.5) / density - w / 2
        ys = (np.arange(h * density) + 0.5) / density - h / 2
        self.X, self.Y = np.meshgrid(xs, ys)
        self.parts = []
        self.lines = []
        self.dots = []
        self.materials = {}

    def material(self, name, ramp=None, **opts):
        self.materials[name] = dict(ramp=ramp or name, **opts)
        return name

    def mat(self, name):
        return self.materials.get(name) or dict(ramp=name)

    def poly(self, pts, mirror=False):
        d = self.d
        img = Image.new('1', (self.w * d, self.h * d), 0)
        draw = ImageDraw.Draw(img)
        sets = [pts, [(-x, y) for x, y in pts]] if mirror else [pts]
        for s in sets:
            draw.polygon([((x + self.w / 2) * d - 0.5, (y + self.h / 2) * d - 0.5) for x, y in s], fill=1)
        return np.array(img, bool)

    def ellipse(self, cx, cy, rx, ry, mirror=False):
        m = ((self.X - cx) / rx) ** 2 + ((self.Y - cy) / ry) ** 2 <= 1
        if mirror:
            m |= ((self.X + cx) / rx) ** 2 + ((self.Y - cy) / ry) ** 2 <= 1
        return m

    def rect(self, x0, y0, x1, y1, mirror=False):
        m = (self.X >= x0) & (self.X < x1) & (self.Y >= y0) & (self.Y < y1)
        if mirror:
            m |= (self.X >= -x1) & (self.X < -x0) & (self.Y >= y0) & (self.Y < y1)
        return m

    def inside(self, mask):
        return ndimage.distance_transform_edt(mask) / self.d

    def edge(self, a, b):
        """Signed distance from the line a->b, positive on its right-hand side in screen terms."""
        (ax, ay), (bx, by) = a, b
        n = np.hypot(bx - ax, by - ay)
        return ((self.X - ax) * (by - ay) - (self.Y - ay) * (bx - ax)) / -n

    def bevel(self, mask, height, run):
        return height * np.clip(self.inside(mask) / run, 0, 1)

    def chord(self, mask):
        """Position along the chord for every column of a wing: 0 at the leading edge, 1 at the trailing edge."""
        rows = np.arange(mask.shape[0])[:, None]
        first = np.where(mask, rows, mask.shape[0]).min(0)
        last = np.where(mask, rows, -1).max(0)
        return np.clip((rows - first) / np.maximum(last - first, 1), 0, 1)

    def airfoil(self, mask, thick, crest=0.3):
        s = self.chord(mask)
        return thick * np.minimum(s / crest, (1 - s) / (1 - crest))

    def add(self, name, mask, top, bot=0.0, mat='ivory', layer='hull', **kw):
        top = np.broadcast_to(np.asarray(top, np.float32), mask.shape).copy()
        bot = np.broadcast_to(np.asarray(bot, np.float32), mask.shape).copy()
        part = Part(name, mask, top, bot, mat, layer, **kw)
        self.parts.append(part)
        return part

    def part(self, name):
        return next(p for p in self.parts if p.name == name)

    def paint(self, mask, mat, on=None, under=False):
        for p in self.parts:
            if on is None or p.name in on:
                (p.under_paints if under else p.paints).append((mask, mat))

    def line(self, pts, on, tone=-2, mat=None, mirror=False, under=False):
        self.lines.append(dict(pts=pts, on=on, tone=tone, mat=mat, under=under))
        if mirror:
            self.lines.append(dict(pts=[(-x, y) for x, y in pts], on=on, tone=tone, mat=mat, under=under))

    def dot(self, x, y, on, mat, tone, glow=False, mirror=False, under=False):
        self.dots.append(dict(x=x, y=y, on=on, mat=mat, tone=tone, glow=glow, under=under))
        if mirror:
            self.dots.append(dict(x=-x, y=y, on=on, mat=mat, tone=tone, glow=glow, under=under))

    def height_at(self, part, x, y, under=False):
        d = self.d
        ix = np.clip(np.floor((np.asarray(x) + self.w / 2) * d).astype(int), 0, self.w * d - 1)
        iy = np.clip(np.floor((np.asarray(y) + self.h / 2) * d).astype(int), 0, self.h * d - 1)
        return (part.bot if under else part.top)[iy, ix]

    def material_names(self):
        names = []
        for p in self.parts:
            for n in [p.mat, p.under] + [m for _, m in p.paints + p.under_paints]:
                if n and n not in names:
                    names.append(n)
        for item in self.lines + self.dots:
            if item['mat'] and item['mat'] not in names:
                names.append(item['mat'])
        return names

    def cloud(self):
        """Every part as surface points: position, normal, part index, material index."""
        names = self.material_names()
        d = self.d
        P, N, I, M = [], [], [], []
        for index, p in enumerate(self.parts):
            if not p.mask.any():
                continue
            mat = np.full(p.mask.shape, names.index(p.mat), np.int16)
            for mask, m in p.paints:
                mat[mask] = names.index(m)
            near = ndimage.distance_transform_edt(~p.mask, return_distances=False, return_indices=True)
            filled_top = p.top[near[0], near[1]]
            gy, gx = np.gradient(filled_top)
            iy, ix = np.nonzero(p.mask)
            x, y, z = self.X[iy, ix], self.Y[iy, ix], p.top[iy, ix]
            n = np.stack([-gx[iy, ix] * d * p.relief, -gy[iy, ix] * d * p.relief, np.ones(len(iy))], 1)
            P.append(np.stack([x, y, z], 1))
            N.append(n)
            M.append(mat[iy, ix])

            filled_bot = p.bot[near[0], near[1]]
            by, bx = np.gradient(filled_bot)
            below = np.full(p.mask.shape, names.index(p.under), np.int16) if p.under else mat.copy()
            for mask, m in p.under_paints:
                below[mask] = names.index(m)
            keep = slice(None) if self.solid else slice(0, 0)
            P.append(np.stack([x, y, p.bot[iy, ix]], 1)[keep])
            N.append(np.stack([bx[iy, ix] * d, by[iy, ix] * d, -np.ones(len(iy))], 1)[keep])
            M.append(below[iy, ix][keep])

            rim = p.mask & ~ndimage.binary_erosion(p.mask)
            soft = ndimage.gaussian_filter(p.mask.astype(float), d * 0.35)
            oy, ox = np.gradient(soft)
            ry, rx = np.nonzero(rim)
            span = np.maximum(p.top[ry, rx] - p.bot[ry, rx], 0)
            count = np.ceil(span * d).astype(int) + 1
            rep = np.repeat(np.arange(len(ry)), count)
            step = np.arange(count.sum()) - np.repeat(np.cumsum(count) - count, count)
            wz = p.bot[ry, rx][rep] + step / d
            P.append(np.stack([self.X[ry, rx][rep], self.Y[ry, rx][rep], wz], 1))
            N.append(np.stack([-ox[ry, rx][rep], -oy[ry, rx][rep], np.zeros(len(rep))], 1))
            M.append(np.where(wz < (p.top[ry, rx][rep] + p.bot[ry, rx][rep]) / 2, below[ry, rx][rep], mat[ry, rx][rep]))

            total = len(iy) * (2 if self.solid else 1) + len(rep)
            I.append(np.full(total, index, np.int16))
            if p.cant:
                for block, normal in zip(P[-3:], N[-3:]):
                    block[:, 0] += block[:, 2] * p.cant
                    normal[:, 2] -= normal[:, 0] * p.cant
        P, N = np.concatenate(P), np.concatenate(N)
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)
        return P, N, np.concatenate(I), np.concatenate(M), names
