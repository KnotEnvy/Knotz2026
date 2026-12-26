"""Sector 3 as one height map: rock in jointed columns, masonry in courses, lava in channels, all seen from the south at a slant.

Everything is laid out in plan, then lifted: a point h high is drawn h rows up the screen and shows the wall below it.
"""
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

import palette
from chart import CODE, EDGE, SUN, Chart, Coat

REACH = 1.15
STEP = 4
ROCK, COURSED, PLATED, PILLARS, LIT, PORTAL, BANNER, CURVED, SEAM = range(9)


def scatter(a, b, salt=0):
    """0..1 from whole numbers, the same every time."""
    v = np.sin(np.asarray(a) * 127.1 + np.asarray(b) * 311.7 + salt * 74.7) * 43758.5453
    return v - np.floor(v)


class Caldera(Chart):
    def __init__(self, *args, **kw):
        super().__init__(*args, **kw)
        self.rise = np.zeros(self.shape)
        self.skin = np.zeros(self.shape, np.uint8)
        self.stuff = np.zeros(self.shape, np.uint8)
        self.top_coat = Coat(self.shape)
        self.heat = np.zeros(self.shape)
        self.cast = np.zeros(self.shape)
        self.round = np.zeros(self.shape)
        self.thin = np.zeros(self.shape)
        self.bare = np.zeros(self.shape, bool)
        self.grit, self.ruin = self.fractal(5, 2), self.rank(self.fractal(21, 3))
        self.lamps = []
        self.fires, self.sparks, self.pools = [], [], []
        self.r, self.c = np.mgrid[0:self.h, 0:self.w]

    # rock
    def massif(self, shape, top, run=24, lip=.45, rough=14, warp=.6, cell=30):
        d = self.distance(self.mask(shape), warp)
        d = d + (self.fractal(24, 3) - .5) * 16
        body = np.clip(-d / run, 0, 1) ** .7
        rise = top * (lip + (1 - lip) * body) + (self.fractal(cell, 2) - .5) * rough * 2 * (.35 + body)
        self.rise = np.where(d < 0, np.maximum(self.rise, rise.clip(2)), self.rise)
        return d

    def carve(self, points, wide, to, soft=5):
        """Cut a bed through rock; to is its height at each end, or one number."""
        near, along = self.course(points)
        floor = to if np.isscalar(to) else to[0] + (to[1] - to[0]) * along
        wide = wide * (.8 + .5 * self.noise(14))
        bed = near < wide
        self.rise = np.where((self.rise > 0) & (near < wide + soft), np.minimum(self.rise, floor + np.clip((near - wide) / soft, 0, 1) * 40), self.rise)
        self.rise = np.where(bed & (self.rise > 0), floor, self.rise)
        return bed & (self.rise > 0), near / np.maximum(wide, 1), along

    def course(self, points):
        """Distance to a run of points and how far along it."""
        from chart import curve
        q = curve(points, False, 12)
        keep = (self.y > q[:, 1].min() - 80) & (self.y < q[:, 1].max() + 80)
        near, at = np.full(self.shape, 999.0), np.zeros(self.shape)
        d, i = cKDTree(q).query(np.stack([self.x[keep], self.y[keep]], 1))
        near[keep], at[keep] = d, i / (len(q) - 1)
        return near, at

    def columns(self, size=8.5):
        """Settle the rock into jointed columns that share heights in steps."""
        rng = np.random.default_rng(self.seed * 13 + 5)
        rows, cols = int(self.h / (size * .82)) + 3, int(self.w / size) + 3
        gy, gx = np.mgrid[-1:rows - 1, -1:cols - 1].astype(float)
        cx = ((gx + .5 * (gy % 2)) * size + rng.uniform(-size * .2, size * .2, gx.shape)).ravel()
        cy = (gy * size * .82 + rng.uniform(-size * .16, size * .16, gx.shape)).ravel()
        _, cell = cKDTree(np.stack([cx, cy], 1)).query(np.stack([self.c.ravel(), self.r.ravel()], 1))
        n, weight = len(cx), np.bincount(cell, minlength=len(cx)).clip(1)
        mean = lambda f: np.bincount(cell, f.ravel(), n) / weight
        share = mean((self.rise > 0).astype(float))
        height = mean(self.rise) / share.clip(.01)
        height = np.round((height + rng.uniform(-.4, .4, n) * STEP) / STEP) * STEP + rng.integers(0, 2, n)
        height = np.where(share > .5, height.clip(2), 0)
        self.cell = cell.reshape(self.shape)
        self.local = self.c - cx[self.cell]
        self.rise = height[self.cell]
        slope = mean(self.relief(ndimage.gaussian_filter(self.rise, 7), 1))
        crown = height - mean(ndimage.gaussian_filter(self.rise, 14))
        tone = 2 + (slope > .35) + (crown > 9) - (slope < -.5) + (rng.random(n) < .1) - (rng.random(n) < .12)
        self.tone = tone.clip(1, 4)
        self.own = rng.random(n)
        self.top_coat.lay(self.rise > 0, "crag", self.tone[self.cell])
        edge = np.zeros(self.shape, bool)
        for dr, dc in ((1, 0), (0, 1)):
            edge |= (np.roll(self.cell, (dr, dc), (0, 1)) != self.cell) & (np.roll(self.rise, (dr, dc), (0, 1)) >= self.rise - 1)
        self.top_coat.shift(edge & (self.rise > 0), -1)

    # what people built
    def plan(self, points):
        return self.mask(points, smooth=False)

    def deck(self, points, height, ramp="hewn", tone=3, skin=COURSED, tile=(14, 14), wear=.88, wall=0, kerb=True):
        """A paved level. wall: a parapet with gaps, that many pixels high. wear: how much of it is still whole."""
        m = points if isinstance(points, np.ndarray) and points.dtype == bool else self.plan(points)
        self.rise[m], self.skin[m], self.stuff[m], self.round[m] = height, skin, CODE[ramp], 0
        w, h = tile
        row, col = np.floor(self.y / h).astype(int), np.floor(self.x / w).astype(int)
        own = scatter(col, row, height)
        fine = self.grit
        joint = ((np.floor(self.y) % h == 0) | (np.floor(self.x) % w == 0)) & (fine > .36)
        self.top_coat.lay(m, ramp, tone - (own < .13) + (own > .9))
        self.top_coat.shift(m & joint, -1)
        gone = m & (self.ruin > wear) & (fine > .3)
        self.top_coat.lay(gone, "crag", 1 + (fine > .55).astype(int))
        self.top_coat.lay(m & (np.roll(gone, (1, 1), (0, 1)) & ~gone), ramp, tone + 1)
        self.heat[m] = 0
        if kerb and not wall:
            self.top_coat.lay(m & ~ndimage.binary_erosion(m, iterations=2), ramp, tone + 1)
        if wall:
            rim = m & ~ndimage.binary_erosion(m, iterations=3)
            self.rise[rim] = height + np.where(np.floor(self.x + self.y) % 10 < 3, max(1, wall - 3), wall)[rim]
            self.top_coat.lay(rim, ramp, tone + 1)
        return m

    def inlay(self, points, ramp, step):
        m = self.plan(points)
        self.top_coat.lay(m, ramp, step)

    def drum(self, x, y, radius, height, ramp="hewn", tone=3, skin=COURSED, **kw):
        m = np.hypot(self.x - x, self.y - y) < radius
        self.deck(m, height, ramp, tone, skin, **kw)
        self.round[m] = ((self.x - x) / radius)[m]

    def dome(self, x, y, radius, base, ramp="forged", tall=.9, ribs=8):
        d = np.hypot(self.x - x, self.y - y)
        m = d < radius
        self.rise[m] = (base + np.sqrt((radius ** 2 - d ** 2).clip(0)) * tall)[m]
        self.skin[m], self.stuff[m], self.heat[m] = CURVED, CODE[ramp], 0
        lit = (-(self.x - x) * .8 + (self.y - y) * .5) / radius
        turn = np.arctan2(self.y - y, self.x - x) / (2 * np.pi) * ribs
        seam = (np.abs(turn - np.round(turn)) * d < .9) & (d > radius * .25)
        self.top_coat.lay(m, ramp, np.clip(np.floor(2.5 + lit * 2.4), 1, 5))
        self.top_coat.shift(m & seam, -1)
        self.top_coat.lay(d < radius * .16, ramp, 5)

    def roof(self, x0, y0, x1, y1, base, ramp="forged", pitch=.55, seam=5, skin=LIT):
        """Hipped: every slope takes the moon its own way."""
        self.box(x0, y0, x1, y1, base, "hewn", 2, skin, kerb=False)
        m = self.plan([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
        edges = np.stack([self.x - x0, self.y - y0, x1 - self.x, y1 - self.y])
        side = edges.argmin(0)
        eave = m & (edges.min(0) < 1)
        self.rise[m] = (base + edges.min(0) * pitch)[m]
        self.skin[m & ~eave], self.stuff[m & ~eave] = CURVED, CODE[ramp]
        tone = np.choose(side, [4, 2, 1, 3])
        rib = np.where((side == 0) | (side == 2), np.floor(self.y) % seam == 0, np.floor(self.x) % seam == 0)
        self.top_coat.lay(m, ramp, tone - rib)
        two = np.sort(edges, 0)
        self.top_coat.lay(m & (two[1] - two[0] < 1), ramp, 5)

    def box(self, x0, y0, x1, y1, height, ramp="hewn", tone=3, skin=COURSED, cut=0, **kw):
        k = cut
        points = [(x0 + k, y0), (x1 - k, y0), (x1, y0 + k), (x1, y1 - k), (x1 - k, y1), (x0 + k, y1), (x0, y1 - k), (x0, y0 + k)] if k else [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        return self.deck(points, height, ramp, tone, skin, **kw)

    def stairs(self, x0, y0, x1, y1, low, high, tread=3, across=False):
        """Steps up from low at (x0, y0) to high at (x1, y1): north, or sideways."""
        m = self.plan([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
        along = (self.x - x0) / (x1 - x0) if across else (self.y - y0) / (y1 - y0)
        count = max(1, int(abs((x1 - x0) if across else (y1 - y0)) / tread))
        k = np.clip(np.floor(along * count), 0, count - 1)
        self.rise[m] = np.round(low + (high - low) * (k + 1) / count)[m]
        self.skin[m], self.stuff[m] = COURSED, CODE["hewn"]
        self.top_coat.lay(m, "hewn", 4)
        self.top_coat.shift(m & (scatter(np.floor(self.x / 3), k) < .25), -1)
        self.heat[m] = 0

    def tower(self, x, y, half, height, ramp="forged", skin=PLATED, fire=True, cap=6):
        """Square, battered at the foot, a gallery at the head and a bowl for the fire."""
        self.box(x - half - 3, y - half - 3, x + half + 3, y + half + 3, self.level(x, y) + 7, "hewn", 3)
        self.box(x - half, y - half, x + half, y + half, height, ramp, 2, skin)
        head = self.plan([(x - half - 2, y - half - 2), (x + half + 2, y - half - 2), (x + half + 2, y + half + 2), (x - half - 2, y + half + 2)])
        rim = head & ~ndimage.binary_erosion(head, iterations=4) & (self.rise >= height)
        self.rise[rim] = height + np.where((np.floor(self.x - x + half) % 8 < 5) & (np.floor(self.y - y + half) % 8 < 5), cap, cap - 4)[rim]
        self.top_coat.lay(rim, ramp, 4)
        if fire:
            self.box(x - 4, y - 4, x + 4, y + 4, height + 5, ramp, 3, cut=2)
            self.brazier(x, y, height + 5)

    def obelisk(self, x, y, half, z, tall):
        """The Crown's mark: an iron blade on end, split by one line of light."""
        self.box(x - half - 3, y - half - 3, x + half + 3, y + half + 3, z + 4, tone=4)
        m = np.maximum(np.abs(self.x - x), np.abs(self.y - y)) < half
        near = np.maximum(np.abs(self.x - x), np.abs(self.y - y)) / half
        self.rise[m] = (z + tall - near * tall * .3)[m]
        self.skin[m], self.stuff[m], self.round[m] = SEAM, CODE["forged"], ((self.x - x) / half)[m] + .001
        self.top_coat.lay(m, "forged", np.where(self.x < x, 4, 1))

    def lantern(self, x, y, z):
        self.box(x - 1, y - 1, x + 1, y + 1, z + 7, "forged", 2, PLATED, kerb=False)
        self.sparks.append((x, y + z + 8))
        self.pools.append((x, y + z - 1, 40))

    def level(self, x, y):
        c, r = self.at(x, y)
        return float(self.rise[int(r), int(np.clip(c, 0, self.w - 1))])

    def brazier(self, x, y, z, power=1.0):
        self.fires.append((x, y + z, power))
        self.lamps.append((x, y, z, power))

    def pour(self, bed, near, heat=1.0, thin=False):
        """Fill a bed with lava. thin: a crack, too narrow to skin over."""
        self.bare[bed] = thin
        self.heat = np.where(bed, np.maximum(self.heat, np.clip(heat * (1.12 - near * .5), .1, 1)), self.heat)

    def widen(self, by, low, high, ease=70):
        """Move the two shores apart, with everything that stands on them."""
        out = lambda y: np.round(by * np.clip(np.minimum(y - low, high - y) / ease, 0, 1))
        push, mid = out(self.y).astype(int), 135 + EDGE
        west = self.c + push < mid
        east = self.c - push >= mid
        source = np.where(west, self.c + push, np.where(east, self.c - push, self.c))
        gap = ~(west | east)
        coat = self.top_coat
        for name in ("rise", "skin", "stuff", "heat", "bare", "round", "thin", "cell", "local"):
            moved = getattr(self, name)[self.r, source]
            if name in ("rise", "heat", "bare", "thin"):
                moved[gap] = 0
            setattr(self, name, moved)
        coat.ramp, coat.step = coat.ramp[self.r, source], coat.step[self.r, source]
        shift = self.shift = lambda x, y: x + int(out(y)) * (1 if x >= 135 else -1)
        for name in ("fires", "sparks", "pools", "lamps", "wrecks"):
            at = 1 if name == "wrecks" else 0
            setattr(self, name, [(*e[:at], shift(e[at], e[at + 1]), *e[at + 1:]) for e in getattr(self, name)])
        self.props = [(cy, shift(cx - EDGE, self.top - cy) + EDGE, *rest) for cy, cx, *rest in self.props]

    # light
    def light(self):
        """How far up the moon's shadow reaches over each point of the ground, and what the fires add."""
        high = np.maximum(self.rise, self.thin)
        for t in range(2, 96, 2):
            dy, dx = int(round(SUN[1] * t)), int(round(SUN[0] * t))
            moved = np.zeros(self.shape)
            moved[dy:, dx:] = high[:-dy, :-dx]
            self.cast = np.maximum(self.cast, moved - t / REACH)
        glow = (self.heat > .1) * np.where(self.bare, .4 + self.heat, .1 + self.heat * .85)
        points = np.zeros(self.shape)
        for x, y, z, power in self.lamps:
            c, r = self.at(x, y)
            if 0 <= r < self.h and 0 <= c < self.w:
                points[int(r), int(c)] += 230 * power
        source = glow + points
        near, mid, far = (ndimage.gaussian_filter(source, s) for s in (7, 17, 38))
        self.warm = near * .8 + mid * 1.1 + far * .9
        self.lean = np.gradient(mid * 26 + far * 34, axis=0)

    # projection
    def lift(self):
        rise = np.round(self.rise).astype(int)
        source, up = self.r.copy(), np.zeros(self.shape, int)
        for k in range(1, int(rise.max()) + 1):
            head = np.zeros(self.shape, int)
            head[:-k] = rise[k:]
            hit = head >= k
            source[hit] = self.r[hit] + k
            up[hit] = k
        tall = rise[source, self.c]
        self.source, self.up, self.tall = source, up, tall
        self.land = tall > 0
        self.flat = self.land & (up >= tall)
        self.wall = self.land & ~self.flat

    def paint(self):
        self.lift()
        out, at = self.ground, (self.source, self.c)
        flat, wall = self.flat, self.wall
        ramp, step = self.top_coat.ramp[at], self.top_coat.step[at].astype(int)
        rise = self.rise
        rim = np.zeros(self.shape, bool)
        for dr, dc in ((1, 0), (0, 1)):
            rim |= np.roll(rise, (dr, dc), (0, 1)) < rise - 2
        curved = self.skin == CURVED
        rim &= ~curved
        dark = self.cast > rise + np.where(curved, 7, 1)
        grain = self.fractal(7, 2)
        bright = rim & ~dark
        step = step + np.where(bright, 2 - (grain < .42), 0)[at] - (dark[at] & (step > 0)) * 1
        out.ramp[flat], out.step[flat] = ramp[flat], step[flat].clip(0, 6)
        self.faces(out, wall)
        self.blaze(out, flat, wall)

    def faces(self, out, wall):
        """What a wall shows at a height: k above its foot, n below its head."""
        r, c, k, h = self.source[wall], self.c[wall], self.up[wall], self.tall[wall]
        n, x, foot = h - k, np.floor(self.x[wall]).astype(int), np.floor(self.y[r, c]).astype(int)
        skin, ramp = self.skin[r, c], self.stuff[r, c].copy()
        step = np.zeros(len(r), int)
        # jointed rock
        rock = skin == ROCK
        cell = self.cell[r, c]
        along = self.local[r, c] / 8.5 + .5
        level = np.where(along < .24, 2, np.where(along < .68, 1, 0)) + (n < 2) - (k < h * .3) * (along < .68)
        level += (self.own[cell] > .72) & (n < h * .5)
        notch = (n + (self.own[cell] * 11).astype(int)) % 11 == 0
        level -= notch & (along < .7)
        step[rock], ramp[rock] = level[rock], CODE["crag"]
        # masonry
        course, brick = n // 6, 11
        shift = x + (course % 2) * 5
        own = scatter(shift // brick, course + foot * 3)
        level = 2 - (n > 16) + (own > .8) - (own < .16) - ((n % 6 == 5) | (shift % brick == 0)) + (n < 2)
        for kind in (COURSED, LIT, BANNER):
            step[skin == kind] = level[skin == kind]
        # iron
        level = 1 + (x % 10 < 2) - (x % 10 == 9) + (n < 2) * 2 - (n % 18 == 6) + ((n % 18 == 8) & (x % 5 == 2)) - (n > 34)
        step[skin == PLATED] = level[skin == PLATED]
        # a colonnade: dark between the shafts
        shaft = x % 12 < 5
        level = np.where(n < 5, 3 - (n == 4), np.where(shaft, 3 - (x % 12 > 1) - (x % 12 > 3) + (n == 5), np.where(k < 3, 2, 0)))
        step[skin == PILLARS] = level[skin == PILLARS]
        # a leaf of the great door, and cloth
        level = np.where((n < 3) | (k < 2), 3, 1 + (x % 6 == 0) - (n % 9 == 4))
        step[skin == PORTAL] = level[skin == PORTAL]
        turn = self.round[r, c]
        level = np.where(turn < 0, 3, 1) + (np.abs(turn) > .8) - (n % 17 == 16)
        step[skin == SEAM] = level[skin == SEAM]
        step += ((turn != 0) & (skin != SEAM)) * ((turn < -.45).astype(int) - (turn > .3) - (turn > .75))
        curved = skin == CURVED
        step[curved], ramp[curved] = self.top_coat.step[r, c][curved], self.top_coat.ramp[r, c][curved]
        out.ramp[wall], out.step[wall] = ramp, step.clip(0, 6)
        self.panes(wall, skin, x, n, k, h, foot)

    def panes(self, wall, skin, x, n, k, h, foot):
        glow = np.zeros((len(x), 4), np.uint8)
        put = lambda m, ramp, step: glow.__setitem__(m, (*palette.rgb(ramp, step), 255))
        storey = (n - 6) // 13
        inside = (n >= 6) & ((n - 6) % 13 < 6) & (k > 4)
        slot = x // 8
        on = (skin == LIT) & inside & (x % 8 < 3) & (scatter(slot, storey + foot) < .62)
        put(on, "fire", 3)
        put(on & ((n - 6) % 13 == 0), "fire", 2)
        put(on & (x % 8 == 1) & ((n - 6) % 13 > 1), "fire", 4)
        cloth = (skin == BANNER) & (np.abs(x % 28 - 14) < 5) & (n > 3) & (n < 30 - np.abs(x % 28 - 14))
        weave = np.where(np.abs(x % 28 - 14) == 4, 3, np.where((np.abs(x % 28 - 14) + (n - 14)) % 8 == 0, 3, 1 + (x % 28 < 14)))
        slit = (skin == PLATED) & (x % 20 // 2 == 5) & (n > 13) & (n < 20) & (k > 8)
        put(slit, "fire", 3)
        turn = np.abs(self.round[self.source[wall], self.c[wall]])
        put((skin == SEAM) & (turn < .3) & (n > h * .16) & (n < h * .62) & (k > 9), "violet", 2)
        put((skin == SEAM) & (turn < .3) & (n > h * .24) & (n < h * .5), "violet", 3)
        full = np.zeros((*self.shape, 4), np.uint8)
        full[wall] = glow
        rows, cols = np.nonzero(wall)
        self.ground.ramp[rows[cloth], cols[cloth]] = CODE["violet"]
        self.ground.step[rows[cloth], cols[cloth]] = (weave - (n > 18))[cloth].clip(0)
        self.glowing = full

    def blaze(self, out, flat, wall):
        """Lava on the level and over the edge, then its light on whatever faces it."""
        at = (self.source, self.c)
        heat, warm = self.heat[at], self.warm[at]
        self.warm_wall = np.maximum(self.lean, 0)[at]
        block = np.where(self.skin == ROCK, self.own[self.cell], scatter(self.c // 6, self.r // 6)) if hasattr(self, "cell") else .5
        block = block[at] - .5
        lit = np.where(wall, self.warm_wall * 1.5 + warm * .35, warm) * (1 + block * .5)
        molten = heat > .1
        shine = self.land & ~molten & (lit > .26)
        base = out.step.astype(int)
        tone = np.round(base * .55 + np.minimum(lit, 1.5) * 2 - .5)
        out.lay(shine, "scorch", tone.clip(0, np.where(lit > 1.15, 4, 3)))
        crust = self.fractal(9, 2, stretch=1.6, tilt=60)[at]
        with self.aside(700):
            seams = np.minimum(np.abs(self.noise(11) - .5), np.abs(self.noise(9, stretch=1.5, tilt=50) - .5))[at]
            well = self.fractal(19, 2)[at]
        thin = self.bare[at]
        # skin over most of it, light in the seams, open only where it is hottest
        level = np.where(seams < .035 + heat * .05, np.where(heat > .82, 2, 1), 0)
        level = np.where((heat > .5) & (well < heat * .52) & (level < 2), np.where(seams < .07, 2, 1), level)
        level = np.where((heat > .8) & (well < heat * .54), np.where((crust < .42) & (seams < .1), 3, 1), level)
        level = np.where((heat > .92) & (well < .4) & (crust < .38), 3, level)
        level = np.where(thin, np.floor(heat * 3.9 + (crust - .5) * 3.6 - .8).clip(0, 2), level)
        fall = wall & molten
        thread = scatter(self.c, 0, 3)[...] * .6 + scatter(self.c // 3, self.up // 17 + self.c, 5) * .6
        level = np.where(fall, np.floor(.3 + thread * (1.1 + heat * 1.7)).clip(0, 3), level)
        for step in range(6):
            self.glowing[molten & (level == step)] = (*palette.rgb("magma", step), 255)
        dark_crust = flat & molten & np.where(thin, (crust > .66) & (heat < .8), level == 0)
        self.glowing[dark_crust] = 0
        out.lay(molten, "scorch", np.where(crust > .5, 1, 0))
        self.molten = molten

    def image(self):
        image = self.ground.image()
        lit = self.glowing[..., 3] > 0
        image[lit] = self.glowing[lit]
        return image

    # what the sea is told
    def soundings(self):
        """Drowned columns step down from the rock into the dark."""
        away = ndimage.distance_transform_edt(~self.land)
        out = away + (self.own[self.cell] - .5) * 9 + (self.fractal(30, 2) - .5) * 26
        shelf = np.select([out < 5, out < 11, out < 19, out < 30], [212, 168, 120, 74], 0)
        self.depth = np.where(self.land, 255, np.maximum(self.depth, shelf))
        self.shore = np.minimum(48, away)
        self.wet = (self.cast > 1) & ~self.land
        wet = (self.depth > 60) & (away > 0)
        joint = (np.roll(self.cell, 1, 0) != self.cell) | (np.roll(self.cell, 1, 1) != self.cell)
        tone = np.select([self.depth > 200, self.depth > 150, self.depth > 100], [3, 2, 1], 0)
        self.bed.lay(wet & (away < 34), "drown", tone)
        self.bed.shift(wet & joint, -1)
        face, *_ = self.facing(away, 8)
        self.surf = np.clip(1.2 - np.abs(away - 5) / 7, 0, 1) * np.clip(face * 1.4 + .3, 0, 1) * (self.fractal(19, 2) * 2.4 - .5).clip(.1, 1)

    def falls(self):
        """Every column of lava going over an edge: x, stage y of lip and foot."""
        fall = self.molten & self.wall
        out = []
        for c in np.nonzero(fall.any(0))[0]:
            rows = np.nonzero(fall[:, c])[0]
            for run in np.split(rows, np.nonzero(np.diff(rows) > 1)[0] + 1):
                if len(run) > 7:
                    foot = run[-1] + 1
                    out.append([int(c - EDGE), int(self.top - run[0]), int(self.top - foot), int(foot < self.h and not self.land[foot, c])])
        return out
