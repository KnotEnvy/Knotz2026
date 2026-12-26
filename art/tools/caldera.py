"""Sector 3 as one height map: rock in jointed columns, masonry in courses, lava in channels, all seen from the south at a slant.

Everything is laid out in plan, then lifted: a point h high is drawn h rows up the screen and shows the wall below it.
"""
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

import palette
from chart import CODE, EDGE, SUN, Chart, Coat

REACH = 1.15
SIZES = (6.6, 9, 13.5, 25, 4.6)
ROCK, COURSED, PLATED, PILLARS, LIT, PORTAL, BANNER, CURVED, SEAM, FLUTED = range(10)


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

    def stream(self, points, wide, levels, spread=1.7):
        """A river of lava stepping down: a wide pool under every fall, skinning over toward the next lip. levels: (how far along, height)."""
        near, along = self.course(points)
        starts, heights = np.array(levels).T
        at = np.searchsorted(starts, along, "right") - 1
        since = (along - starts[at]) / (np.append(starts, 1.0)[at + 1] - starts[at])
        with self.aside(500):
            wide = wide * (.75 + .5 * self.noise(14)) * (1 + (spread - 1) * np.exp(-((since - .3) / .28) ** 2))
        land, floor = self.rise > 0, heights[at]
        bank = land & (near < wide + 8)
        self.rise = np.where(bank, np.minimum(self.rise, floor + 3 + ((near - wide) / 8).clip(0, 1) * 30), self.rise)
        bed = land & (near < wide)
        self.rise[bed] = floor[bed]
        self.skin[bed] = ROCK
        self.pour(bed, near / np.maximum(wide, 1) * .7, 1.02 - since * .42)
        return bed

    def course(self, points):
        """Distance to a run of points and how far along it."""
        from chart import curve
        q = curve(points, False, 12)
        keep = (self.y > q[:, 1].min() - 80) & (self.y < q[:, 1].max() + 80)
        near, at = np.full(self.shape, 999.0), np.zeros(self.shape)
        d, i = cKDTree(q).query(np.stack([self.x[keep], self.y[keep]], 1))
        near[keep], at[keep] = d, i / (len(q) - 1)
        return near, at

    def terraces(self, tread=18):
        """Rock breaks along levels: broad treads, sheer risers, and clefts that part it into masses."""
        land = self.rise > 0
        with self.aside(900):
            lift = self.rise / tread + (self.fractal(44, 2) - .5) * 1.5
            seam = self.fractal(46, 2, stretch=1.7, tilt=35) > .5
            wide = self.noise(17)
        step = np.floor(lift)
        rise = (step + np.clip((lift - step - .78) / .22, 0, 1)) * tread + 4
        edge = seam != ndimage.binary_erosion(seam)
        cleft = ndimage.distance_transform_edt(~edge) < .8 + wide * 3.2
        rise = np.where(cleft & (rise > 15), rise * .45, rise)
        self.rise = np.where(land, np.maximum(rise, 3), 0)

    def columns(self):
        """Settle the rock into jointed columns, thick and thin by district, with massive beds between them and scree at the foot of the risers."""
        rng = np.random.default_rng(self.seed * 13 + 5)
        bed = (self.heat > .1) & ~self.bare
        floor = self.rise.copy()
        self.terraces()
        with self.aside(910):
            place = self.rank(self.fractal(38, 2))
        kind = np.digitize(place, (.26, .6, .78))
        low = ndimage.gaussian_filter(self.rise, 6) - self.rise
        kind[(low > 3.2) & (self.rise < 34)] = 4
        spots, kinds = [], []
        for k, (size, loose) in enumerate(zip(SIZES, (.18, .2, .16, .42, .45))):
            rows, cols = int(self.h / (size * .82)) + 3, int(self.w / size) + 3
            gy, gx = np.mgrid[-1:rows - 1, -1:cols - 1].astype(float)
            x = ((gx + .5 * (gy % 2)) * size + rng.uniform(-size * loose, size * loose, gx.shape)).ravel()
            y = (gy * size * .82 + rng.uniform(-size * loose * .8, size * loose * .8, gx.shape)).ravel()
            here = kind[y.clip(0, self.h - 1).astype(int), x.clip(0, self.w - 1).astype(int)] == k
            spots.append(np.stack([x, y], 1)[here])
            kinds.append(np.full(here.sum(), k))
        spots, kinds = np.concatenate(spots), np.concatenate(kinds)
        _, cell = cKDTree(spots).query(np.stack([self.c.ravel(), self.r.ravel()], 1))
        n, weight = len(spots), np.bincount(cell, minlength=len(spots)).clip(1)
        mean = lambda f: np.bincount(cell, f.ravel(), n) / weight
        share = mean((self.rise > 0).astype(float))
        at = tuple(spots[:, ::-1].round().astype(int).clip(0, np.array(self.shape) - 1).T)
        height = np.round(np.where((kinds < 4) & (self.rise[at] > 0), self.rise[at], mean(self.rise) / share.clip(.01)))
        odd = rng.random(n)
        stagger = np.select([kinds == 4, kinds == 3], [rng.integers(-2, 4, n), rng.integers(0, 2, n) * 2], np.select([odd < .7, odd < .88, odd < .94], [0, 1, -2], rng.integers(-7, 6, n)))
        height = np.where(share > .5, (height + stagger).clip(2), 0)
        self.cell, self.kinds, self.own = cell.reshape(self.shape), kinds, rng.random(n)
        self.local = self.c - spots[:, 0][self.cell]
        rough = self.rise
        self.rise = height[self.cell]
        slope = mean(self.relief(ndimage.gaussian_filter(rough, 8), 1))
        crown = height - mean(ndimage.gaussian_filter(self.rise, 17))
        tone = 2 + (slope > .3) + (crown > 7) - (slope < -.45) - (crown < -8) - (rng.random(n) < .05)
        self.tone = tone.clip(1, 4)
        coat, rock = self.top_coat, self.rise > 0
        coat.lay(rock, "crag", self.tone[self.cell])
        kind = kinds[self.cell]
        massive = rock & (kind >= 3)
        coat.lay(massive, "forged", self.tone[self.cell])
        edge = np.zeros(self.shape, bool)
        for dr, dc in ((1, 0), (0, 1)):
            edge |= (np.roll(self.cell, (dr, dc), (0, 1)) != self.cell) & (np.roll(self.rise, (dr, dc), (0, 1)) >= self.rise - 1)
        coat.shift(edge & rock, -1)
        self.weather(rock, kind)
        self.rise = np.where(bed & rock, floor, self.rise)
        self.levee(bed & rock)

    def weather(self, rock, kind):
        """Cracks and flow lines over the massive beds, weed where the swell reaches."""
        with self.aside(920):
            crack, band = self.fractal(13, 2) > .5, self.fractal(26, 2, stretch=2.4, tilt=28)
            patch = self.fractal(9, 2)
        coat, slab = self.top_coat, rock & (kind == 3)
        lines = np.floor(band * 26)
        coat.shift(slab & (lines != np.roll(lines, 1, 0)) & (patch > .5), 1)
        coat.shift(slab & (crack != np.roll(crack, 1, 1)) & (patch < .6), -1)
        tide = rock & (self.rise < 8) & (ndimage.distance_transform_edt(rock) < 3 + patch * 16)
        coat.lay(tide & (patch > .5), "kelp", 0)
        coat.lay(tide & (patch > .62), "kelp", 1)

    def levee(self, bed):
        """Cooled lips either side of a stream, thrown up a little above it."""
        near, at = ndimage.distance_transform_edt(~bed, return_indices=True)
        lip = (near > 0) & (near < 3.4) & (self.rise > 0)
        self.rise[lip] = (self.rise[tuple(at)] + 4 - (near > 2) * 2)[lip]
        self.top_coat.lay(lip, "crag", np.where(near > 2, 1, 2))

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

    def flood(self, points):
        """Take the ground away and let the sea in."""
        m = self.mask(points)
        self.rise[m], self.heat[m] = 0, 0

    def fallen(self, x0, y0, x1, y1, radius, z=0, ramp="hewn"):
        """A shaft on its side, come apart at the joints."""
        length = np.hypot(x1 - x0, y1 - y0)
        ux, uy = (x1 - x0) / length, (y1 - y0) / length
        t, off = (self.x - x0) * ux + (self.y - y0) * uy, -(self.x - x0) * uy + (self.y - y0) * ux
        drum = np.floor(t / (radius * 2.6))
        slip = off + (scatter(drum, length) - .5) * radius * .7
        m = (t > 0) & (t < length) & (np.abs(slip) < radius) & (t % (radius * 2.6) > 1.2)
        up = z + np.sqrt((radius ** 2 - slip ** 2).clip(0)) * 1.1 + 1
        light = -slip * uy * -.8 + slip * ux * .5
        self.rise[m] = np.maximum(self.rise, up)[m]
        self.skin[m], self.stuff[m], self.heat[m] = CURVED, CODE[ramp], 0
        self.top_coat.lay(m, ramp, np.clip(np.floor(2.6 + light / radius * 2.2), 1, 5))
        self.top_coat.shift(m & (np.floor(slip) % 3 == 0), -1)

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
        rock = (self.skin == ROCK) & (rise > 0)
        sheer = np.maximum(rise - np.roll(rise, 1, 0), rise - np.roll(rise, 1, 1)) > 7
        gleam = np.where(rock & ~sheer, 1, 2 - (grain < .42))
        step = step + np.where(bright, gleam, 0)[at] - (dark[at] & (step > 0)) * 1
        out.ramp[flat], out.step[flat] = ramp[flat], step[flat].clip(0, 6)
        self.faces(out, wall)
        self.blaze(out, flat, wall)

    def faces(self, out, wall):
        """What a wall shows at a height: k above its foot, n below its head."""
        r, c, k, h = self.source[wall], self.c[wall], self.up[wall], self.tall[wall]
        n, x, foot = h - k, np.floor(self.x[wall]).astype(int), np.floor(self.y[r, c]).astype(int)
        skin, ramp = self.skin[r, c], self.stuff[r, c].copy()
        step = np.zeros(len(r), int)
        foot_wet = np.zeros(self.shape, bool)
        foot_wet[:-1] = self.rise[1:] <= 0
        # jointed rock
        rock = skin == ROCK
        cell = self.cell[r, c]
        kind, own = self.kinds[cell], self.own[cell]
        along = self.local[r, c] / np.array(SIZES)[kind] + .5
        level = np.where(along < .24, 2, np.where(along < .68, 1, 0)) + (n < 2) - (k < h * .3) * (along < .68)
        level += (own > .72) & (n < h * .5)
        level -= ((n + (own * 11).astype(int)) % 11 == 0) & (along < .7)
        # massive beds: strata with broken ends
        lift = n + np.round(np.sin(x * .13 + own * 9) * 1.6).astype(int)
        block = scatter((x + lift // 6 * 7) // 13, lift // 6, 9)
        bedded = 1 + (n < 2) + (lift % 6 == 0) - (lift % 6 == 5) - (k < h * .25) + (block > .7) - (block < .2)
        level = np.where(kind == 3, bedded, np.where(kind == 4, 1 + (n < 2) - (k < 2), level))
        weed = (k < 3 + own * 4) & (foot_wet[r, c])
        step[rock] = level[rock]
        ramp[rock] = np.where(kind >= 3, CODE["forged"], CODE["crag"])[rock]
        step[rock & weed], ramp[rock & weed] = np.where(along < .5, 1, 0)[rock & weed], CODE["kelp"]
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
        level = np.where(turn < -.55, 3, np.where(turn < .15, 2, np.where(turn < .65, 1, 0))) - (np.round(turn * 5) % 3 == 0) * (turn > -.5) - (n % 13 == 12) + (n < 2)
        step[skin == FLUTED] = level[skin == FLUTED]
        step += ((turn != 0) & (skin != SEAM) & (skin != FLUTED)) * ((turn < -.45).astype(int) - (turn > .3) - (turn > .75))
        curved = skin == CURVED
        step[curved], ramp[curved] = self.top_coat.step[r, c][curved], self.top_coat.ramp[r, c][curved]
        out.ramp[wall], out.step[wall] = ramp, step.clip(0, 6)
        self.panes(wall, skin, x, n, k - self.rise[np.minimum(r + 1, self.h - 1), c].astype(int), h, foot)

    def front(self, x, foot):
        """The face standing on a line: which cells are its, how far along it they are, how high up."""
        on = self.wall & (np.abs(self.y[self.source, self.c] - foot) < 4) & (self.heat[self.source, self.c] < .1)
        return on, np.floor(self.x - self.shift(x, foot)).astype(int), self.up

    def string(self, foot, x0, x1, k):
        """A string course: a lit lip, its shadow, and gaps where stones have gone."""
        on, dx, up = self.front(x0, foot)
        on &= (dx >= 0) & (dx < x1 - x0) & (scatter(self.c // 7, foot) > .14)
        for at, by in ((k + 1, 2), (k, 1), (k - 1, -1), (k - 2, -1)):
            self.ground.shift(on & (up == at), by)

    def arch(self, x, foot, half, tall):
        """A blind arch: the wall steps back a hand's breadth inside it."""
        on, dx, up = self.front(x, foot)
        spring = tall - half
        reach = np.where(up <= spring, np.abs(dx), np.hypot(dx, up - spring))
        ring, inside = on & (reach >= half) & (reach < half + 2), on & (reach < half)
        self.ground.shift(ring & ((self.c + up) % 4 > 0), 1)
        self.ground.shift(inside, -1)
        self.ground.shift(inside & ((dx < 2 - half) | (reach > half - 2) & (up > spring)), -1)

    def window(self, x, foot, k):
        """Three by six, round headed, a sill to catch the light."""
        on, dx, up = self.front(x, foot)
        pane = on & (np.abs(dx) <= 1) & (up >= k) & (up < k + 6 - (dx != 0))
        for part, step in ((pane, 3), (pane & (dx == 0) & (up < k + 4), 4), (pane & (up == k + 3), 2)):
            self.glowing[part] = (*palette.rgb("fire", step), 255)
        self.ground.lay(on & (np.abs(dx) <= 2) & (up == k - 1), "scorch", 4)
        self.ground.lay(on & (np.abs(dx) == 2) & (up >= k) & (up < k + 5), "scorch", 2)

    def drain(self, x, foot, k):
        """A mouth in the wall and the stain a hundred years of it have left."""
        on, dx, up = self.front(x, foot)
        ragged = scatter(up // 3, x) * 1.6
        run = on & (up < k) & (np.abs(dx + np.round(np.sin(up * .5 + x)).astype(int)) < 1.2 + ragged)
        self.ground.shift(run, -1)
        self.ground.lay(run & (dx == 0) & (up < k * .7) & (up % 5 > 0), "kelp", 1)
        self.ground.lay(run & (up < k * .3), "kelp", 0)
        mouth = on & (np.abs(dx) <= 2) & (up >= k) & (up < k + 4 - (np.abs(dx) == 2))
        self.ground.lay(mouth, "hewn", 0)
        self.ground.lay(on & (np.abs(dx) <= 3) & (up == k - 1), "hewn", 4)

    def panes(self, wall, skin, x, n, k, h, foot):
        glow = np.zeros((len(x), 4), np.uint8)
        put = lambda m, ramp, step: glow.__setitem__(m, (*palette.rgb(ramp, step), 255))
        storey = (n - 6) // 13
        inside = (n >= 6) & ((n - 6) % 13 < 6) & (k > 9 - (n - 6) % 13)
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
        source = (self.heat > .1).astype(float)
        lava = (ndimage.gaussian_filter(source * self.rise, 14) + 1e-9) / (ndimage.gaussian_filter(source, 14) + 1e-9)
        over = self.up - lava[at]
        near = ndimage.gaussian_filter(source, 14)[at] > .004
        lit = np.where(near, lit * np.clip(1.25 - over / 44, .25, 1.1), lit)
        shine = self.land & ~molten & (lit > np.where(wall, .3, .5))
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
                if len(run) > 3:
                    foot = run[-1] + 1
                    wet = foot < self.h and not self.land[foot, c]
                    if wet or len(run) > 7:
                        out.append([int(c - EDGE), int(self.top - run[0]), int(self.top - foot), int(wet)])
        return out
