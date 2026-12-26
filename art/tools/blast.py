"""Explosions drawn as lobes: a white flash, fire in flat planes, a core that burns out dark, smoke that leaves with the wind."""
import numpy as np
from scipy import ndimage

import palette

SS = 4
WIND = np.array((.53, -.85))
LIGHT = np.array((-.7, -.7))
SMOKE = 10
COOLED = 3.5


def noise(size, cell, seed):
    rng = np.random.default_rng(seed)
    n = int(size / cell) + 4
    grid = rng.random((n, n))
    axis = np.arange(size) / cell + 1
    yy, xx = np.meshgrid(axis, axis, indexing="ij")
    return ndimage.map_coordinates(grid, [yy, xx], order=3, mode="nearest")


def lobe(angle, far, radius, born=0, heat=6.6, cool=.9, gone=11, lift=1.0, fling=1.0, pale=.45, glow=1.0, at=(0, 0), heart=False, ash=1):
    """One ball of the blast. angle in degrees clockwise from north, far and radius in pixels, born and gone in frames.

    heat is its colour on the fire ramp when born and cool what it loses each frame; once COOLED it is smoke. A heart burns on behind the smoke.
    """
    a = np.radians(angle)
    return dict(way=np.array((np.sin(a), -np.cos(a))), far=far, radius=radius, born=born, heat=heat, cool=cool, gone=gone, lift=lift, fling=fling,
                pale=pale, glow=glow, at=np.array(at, float), heart=heart, ash=ash)


def soot(angle, far, radius, born=1, gone=11, **more):
    return lobe(angle, far, radius, born, heat=0, cool=1, gone=gone, glow=0, ash=0, **more)


class Blast:
    """flash: discs (x, y, radius) of the first frame. flecks: (angle, far, born, last) bright crumbs thrown clear.

    airless: nothing slows the pieces and nothing is left to smoke; they fly straight, redden and go out.
    """

    def __init__(self, size, lobes, frames, flash, flecks=(), rim=(1.0, 1.9), drift=1.0, wind=WIND, deep=8, airless=False, ramp=None):
        self.deep, self.airless, self.ramp = deep, airless, ramp
        self.size, self.lobes, self.frames, self.flash, self.flecks = size, lobes, frames, flash, flecks
        self.rim, self.drift, self.wind = rim, drift, np.array(wind)
        self.shape = size if isinstance(size, tuple) else (size, size)

    def _state(self, p, t):
        u = t - p["born"]
        if u <= 0 or t >= p["gone"]:
            return None
        heat = p["heat"] - p["cool"] * u
        swell = .6 + .4 * (1 - np.exp(-u * 1.7))
        if self.airless:
            if heat < 1.5:
                return None
            return p["at"] + p["way"] * p["far"] * (.1 + .125 * u), p["radius"] * swell * np.clip((heat - 1.2) / 3, 0, 1) ** .5, max(heat, 2.2), 0
        spent = max(0, (p["heat"] - COOLED) / p["cool"])
        smoke = max(0, u - spent)
        out = 1 - np.exp(-u * p["fling"])
        centre = p["at"] + p["way"] * p["far"] * (out + .03 * u) + self.wind * p["lift"] * self.drift * smoke ** 1.25
        radius = p["radius"] * swell
        if p["heart"]:
            radius *= np.clip((p["gone"] - t) / 3, 0, 1) ** .5
        if smoke > 0:
            left = np.clip((p["gone"] - t) / max(1e-6, p["gone"] - p["born"] - spent), 0, 1)
            radius *= (1 + .05 * min(smoke, 3)) * left ** .55
        return centre, radius, heat, smoke

    def frame(self, t):
        w, h = self.shape
        yy, xx = (np.mgrid[0:h * SS, 0:w * SS] + .5) / SS
        xx, yy = xx - w / 2, yy - h / 2
        colour = np.full(xx.shape, -1)
        if t == 0:
            for trim, level in ((0, 4), (self.rim[0], 5), (self.rim[1], 6)):
                for x, y, r in self.flash:
                    colour[np.hypot(xx - x, yy - y) < r - trim] = level
            return self._settle(colour)
        live = [(p, s) for p in self.lobes if (s := self._state(p, t)) is not None and s[1] > .8]
        self._burn(colour, xx, yy, [l for l in live if l[0]["heart"] and l[1][2] >= COOLED])
        top = np.full(xx.shape, -9.0)
        tone = np.full(xx.shape, -1)
        lit, crown = np.zeros(xx.shape, bool), np.zeros(xx.shape, bool)
        creases = []
        for p, (c, r, heat, smoke) in live:
            if heat >= COOLED or self.airless:
                continue
            away = np.hypot(xx - c[0], yy - c[1])
            on = away < r
            lit |= on & (np.hypot(xx - c[0] - LIGHT[0] * r * .3, yy - c[1] - LIGHT[1] * r * .3) < r * .8)
            if r > self.deep * .5:
                crown |= on & (np.hypot(xx - c[0] - LIGHT[0] * r * .5, yy - c[1] - LIGHT[1] * r * .5) < r * .42)
            front = on & (r * r - away * away > top * np.abs(top))
            top[front] = np.sqrt(r * r - away[front] ** 2)
            tone[front] = min(2, int(smoke * p["pale"] + p["ash"]))
            warm = (heat - 1.6) * p["glow"]
            if warm > 0 and p["far"] > 0:
                thick = r * (.22 + .2 * warm)
                creases.append((front & (np.hypot(xx - c[0] - p["way"][0] * thick, yy - c[1] - p["way"][1] * thick) > r), 3 if warm > .7 else 2))
        cloud = tone >= 0
        colour[cloud] = (SMOKE + tone + lit + crown)[cloud]
        for crease, level in creases:
            colour[crease] = level
        self._burn(colour, xx, yy, [l for l in live if not l[0]["heart"] and (l[1][2] >= COOLED or self.airless)])
        return self._crumbs(self._settle(colour), t)

    def _burn(self, colour, xx, yy, live):
        """Fire in planes that follow the outline inward: hottest where the mass is deepest, a darker rim away from the light."""
        mass, hot, on = np.zeros(xx.shape), np.full(xx.shape, -9.0), np.zeros(xx.shape, bool)
        for p, (c, r, heat, smoke) in live:
            shift = min(r * .3, self.deep * .25)
            inside = np.hypot(xx - c[0], yy - c[1]) < r
            mass += np.maximum(0, r - np.hypot(xx - c[0] - LIGHT[0] * shift, yy - c[1] - LIGHT[1] * shift)) ** 2 * inside
            hot = np.where(inside, np.maximum(hot, heat), hot)
            on |= inside
        drop = .9 + 2.3 * np.clip((hot - COOLED) / 3, 0, 1)
        field = np.where(on, hot - drop * np.maximum(0, 1 - np.sqrt(mass) / self.deep) ** 1.5, -9.0)
        burning = field > -5
        colour[burning] = np.clip(np.floor(field[burning]), 1, 6)

    def _crumbs(self, grid, t):
        h, w = grid.shape
        def put(x, y, value, over=False):
            x, y = int(np.floor(x + w / 2)), int(np.floor(y + h / 2))
            if 0 <= x < w and 0 <= y < h and (over or grid[y, x] < 0):
                grid[y, x] = value
        for angle, far, born, last in self.flecks:
            u = t - born
            if not 0 < u <= last - born:
                continue
            a = np.radians(angle)
            way = np.array((np.sin(a), -np.cos(a)))
            d = far * (1 - np.exp(-u * .7))
            fresh = u / (last - born)
            if self.airless:
                d = far * u / (last - born)
            for k, level in enumerate((5 if fresh < .4 else 4 if fresh < .75 else 3, 4 if fresh < .4 else 3 if fresh < .75 else 2)):
                put(*(way * (d - k * 1.2)), level)
        return grid

    def _settle(self, colour):
        out = vote(colour, self.shape[0], self.shape[1])
        for _ in range(2):
            out = _absorb(out)
        return out

    def grids(self):
        return [self.frame(t) for t in range(self.frames)]

    def images(self):
        return finished([colourise(g, self.ramp) for g in self.grids()])


def vote(colour, width, height, scale=SS):
    blocks = colour.reshape(height, scale, width, scale).transpose(0, 2, 1, 3).reshape(height, width, -1)
    values = np.unique(colour)
    votes = np.stack([(blocks == v).sum(-1) for v in values], -1)
    return values[votes.argmax(-1)]


def chain(size, frames, parts):
    """Several blasts on one canvas: (Blast, x, y, delay). Later ones burn over earlier ones."""
    w, h = size
    runs = [(b.grids(), x - b.shape[0] // 2, y - b.shape[1] // 2, delay) for b, x, y, delay in parts]
    out = []
    for t in range(frames):
        canvas = np.full((h, w), -1)
        for grids, x0, y0, delay in sorted(runs, key=lambda r: r[3]):
            k = t - delay
            if not 0 <= k < len(grids):
                continue
            g = grids[k]
            gh, gw = g.shape
            top, left = max(0, -y0), max(0, -x0)
            part = g[top:min(gh, h - y0), left:min(gw, w - x0)]
            spot = canvas[y0 + top:y0 + top + part.shape[0], x0 + left:x0 + left + part.shape[1]]
            spot[part >= 0] = part[part >= 0]
        out.append(colourise(canvas))
    return finished(out)


def finished(images, least=3):
    last = max(k for k, i in enumerate(images) if (i[..., 3] > 0).sum() >= least)
    return images[:last + 1]


def _absorb(grid):
    cells = grid.tolist()
    out = grid.copy()
    h, w = grid.shape
    for y in range(1, h - 1):
        above, row, below = cells[y - 1], cells[y], cells[y + 1]
        for x in range(1, w - 1):
            v = row[x]
            cross = (above[x], below[x], row[x - 1], row[x + 1])
            if v < 0 or v in cross:
                continue
            count = sum(line[k] == v for line in (above, row, below) for k in (x - 1, x, x + 1))
            if count < 3 or cross.count(cross[0]) >= 3:
                out[y, x] = max(sorted(set(cross)), key=cross.count)
    return out


def colourise(grid, ramp=None):
    """ramp: the (ramp, step) each fire level takes instead, for bursts that are not fire."""
    out = np.zeros((*grid.shape, 4), np.uint8)
    for v in np.unique(grid):
        if v >= 0:
            out[grid == v] = (*palette.rgb(*(("smoke", v - SMOKE) if v >= SMOKE else ramp[v] if ramp else ("fire", v))), 255)
    return out


def ring(count, turn, far, radius, born, heat, cool, gone=11, uneven=(1.0, .9, 1.06, .86, 1.0, .94, 1.1, .9), **more):
    """Lobes round the centre, none quite the same size or as far out as its neighbour."""
    return [lobe(turn + k * 360 / count + (7, -9, 4, -5, 8, -6, 3)[k % 7], far * (1.04, .95, 1.0, 1.07, .93, 1.02, .97)[k % 7], radius * uneven[k % len(uneven)],
                 born + (k * 3 % 2) * .5 * (born > 0), heat - (k % 3) * .15, cool * (1.0, 1.08, .94, 1.04)[k % 4], gone - (k * 5 % 4), **more) for k in range(count)]


def small(variant=0):
    turn = (20, 80)[variant]
    lobes = [soot(135, 1.2, 5, born=2, gone=5, lift=.5), lobe(0, 0, 5, heat=7.8, cool=1.9, gone=6, lift=.8)]
    lobes += ring(3, turn, 5, 3.6, 0, 7.4, 1.05, 8, uneven=(1.1, .82, .95))
    flash = [(0, 0, 4.3), (-3.5, -1, 2.6), (2.2, -3.2, 2.3), (2.8, 2.6, 2.6)]
    if variant:
        flash = [(-y, x, r) for x, y, r in flash]
    return Blast(32, lobes, 8, flash, [(turn + 60, 10, 1, 4), (turn + 180, 11, 1, 5), (turn + 300, 9, 1, 4)], rim=(.7, 1.5), drift=.6, deep=4)


def medium(variant=0):
    turn = (15, 52)[variant]
    lobes = [soot(135, 2.5, 11.5, born=2, gone=8, lift=.5), soot(250, 6, 8, born=2, gone=10, lift=.6), soot(335, 7, 7, born=2, gone=12, lift=1.2), soot(85, 7, 6.5, born=3, gone=11, lift=1.5),
             soot(170, 7.5, 5, born=3, gone=9, lift=.8),
             lobe(0, 0, 6, born=2, heat=6.6, cool=.3, gone=8.5, heart=True, lift=.3), lobe(40, 5, 4, born=3, heat=6, cool=.3, gone=8, heart=True, lift=.5),
             lobe(0, 0, 10.5, heat=8.2, cool=1.5, gone=8, lift=.8)]
    lobes += ring(5, turn, 9.8, 7, 0, 7.7, .68, 12, uneven=(1.12, .8, 1.0, .74, .95)) + ring(5, turn + 36, 16.2, 4, 1, 6.8, .75, 10, uneven=(.8, 1.15, .7, 1.0, .9))
    flash = [(0, 0, 7.5), (-6.5, -2, 4.8), (3, -6.5, 4.2), (7, 1.5, 4.6), (-1, 7, 4.4), (-10, 4, 2), (9.5, -6.5, 1.8)]
    if variant:
        flash = [(y, -x, r) for x, y, r in flash]
    flecks = [(turn + 15, 24, 1, 5), (turn + 85, 26, 1, 6), (turn + 155, 23, 1, 5), (turn + 230, 25, 1, 6), (turn + 300, 22, 2, 6)]
    return Blast(64, lobes, 12, flash, flecks, deep=8)


def large():
    lobes = [soot(135, 5, 23, born=2, gone=12, lift=.4), soot(250, 11, 15, born=3, gone=15, lift=.8), soot(325, 13, 14, born=3, gone=18, lift=1.1), soot(70, 13, 13, born=4, gone=17, lift=1.4),
             soot(165, 13, 10, born=4, gone=14, lift=.7),
             lobe(0, 0, 11, born=3, heat=6.8, cool=.22, gone=11.5, heart=True, lift=.3), lobe(30, 9, 7, born=4, heat=6.2, cool=.22, gone=11, heart=True, lift=.5),
             lobe(0, 0, 19, heat=8.4, cool=1.1, gone=11, lift=.7)]
    lobes += ring(6, 10, 17.5, 12, 0, 7.9, .58, 15, uneven=(1.15, .8, 1.0, .72, 1.05, .9), lift=1.3) + ring(7, 35, 29.5, 7, 1, 7.2, .6, 13, uneven=(.8, 1.2, .7, 1.0, .85, 1.1, .75), lift=1.6)
    lobes += [lobe(0, 0, 8, born=4, heat=8.6, cool=1.7, gone=11, at=(-9, 6)), lobe(0, 0, 7, born=5.5, heat=8.6, cool=1.7, gone=12, at=(11, -4)),
              lobe(0, 0, 6, born=7, heat=8.4, cool=1.8, gone=13, at=(-2, -12))]
    flash = [(0, 0, 13), (-10, -6, 8), (8, -10, 7), (13, 3, 8), (-4, 12, 8), (-14, 6, 5), (5, 14, 5), (15, -9, 4), (-9, -14, 4.5)]
    flecks = [(a, 44 + (k % 3) * 3, 1 + k % 2, 6 + k % 3) for k, a in enumerate((8, 52, 118, 141, 196, 249, 283, 331))]
    return Blast(112, lobes, 18, flash, flecks, rim=(1.2, 2.6), drift=1.25, deep=14)


def magazine():
    """A hull's magazine: two hearts along the keel, so the fire stands taller than it is wide and the smoke climbs off as a column."""
    lobes = [soot(135, 4, 20, born=2, gone=12, lift=.4), soot(0, 0, 15, born=3, gone=17, lift=1.0, at=(-2, -9)), soot(0, 0, 14, born=3, gone=16, lift=.7, at=(3, 9)),
             soot(0, 0, 11, born=4, gone=18, lift=1.5, at=(6, -16)),
             lobe(0, 0, 9, born=3, heat=6.8, cool=.22, gone=11, heart=True, lift=.3, at=(0, -6)), lobe(0, 0, 8, born=4, heat=6.4, cool=.22, gone=12, heart=True, lift=.3, at=(1, 8)),
             lobe(0, 0, 15, heat=8.4, cool=1.15, gone=11, lift=.7, at=(0, -9)), lobe(0, 0, 14, born=1, heat=8.4, cool=1.15, gone=11, lift=.6, at=(1, 10))]
    lobes += ring(5, 20, 14, 9.5, 0, 7.8, .6, 15, uneven=(1.1, .8, 1.0, .75, .95), lift=1.3, at=(0, -9)) + ring(5, 200, 13, 9, 1, 7.7, .62, 14, uneven=(.8, 1.1, .75, 1.0, .9), lift=1.0, at=(1, 10))
    lobes += ring(6, 0, 27, 5.5, 2, 7, .65, 12, uneven=(.8, 1.2, .7, 1.0, .85, 1.1), lift=1.5)
    flash = [(0, -8, 11), (1, 8, 10), (-8, -13, 6), (9, -3, 6.5), (-9, 4, 6), (7, 15, 5.5), (-3, 19, 4.5), (5, -20, 4.5)]
    flecks = [(a, 40 + (k % 3) * 3, 1 + k % 2, 6 + k % 3) for k, a in enumerate((15, 70, 110, 165, 205, 255, 290, 340))]
    return Blast(104, lobes, 18, flash, flecks, rim=(1.2, 2.4), drift=1.3, deep=12)


def ship():
    """A hull going up bow to stern: two hits, the magazine, then the boilers. Drawn for a vessel lying along the screen."""
    return chain((104, 144), 24, [(small(), 44, 104, 0), (small(1), 61, 82, 2), (medium(), 52, 98, 4), (small(), 42, 60, 4), (magazine(), 52, 74, 6), (medium(1), 57, 42, 9),
                                  (small(1), 40, 34, 11)])


def shell(size, variant=0):
    """The same burst where there is no air: its petals keep going."""
    turn = (0, 40)[variant]
    if size == 0:
        lobes = [lobe(0, 0, 4.4, heat=7.8, cool=1.5)] + ring(4, turn + 20, 20, 3.3, 0, 7.4, .95, 9, uneven=(1.1, .8, 1.0, .7))
        return Blast(40, lobes, 7, small(variant).flash, [(turn + 65, 22, 0, 6), (turn + 190, 24, 0, 6), (turn + 300, 21, 0, 5)], rim=(.7, 1.5), deep=4, airless=True)
    if size == 1:
        lobes = [lobe(0, 0, 9.5, heat=8.2, cool=1.2)] + ring(5, turn + 15, 30, 6.8, 0, 7.7, .66, 11, uneven=(1.12, .8, 1.0, .74, .95)) \
            + ring(5, turn + 50, 42, 4, 0, 6.9, .62, 10, uneven=(.8, 1.15, .7, 1.0, .9))
        flecks = [(turn + a, 46, 0, 9) for a in (30, 105, 170, 250, 320)]
        return Blast(96, lobes, 10, medium(variant).flash, flecks, deep=8, airless=True)
    lobes = [lobe(0, 0, 17, heat=8.4, cool=.9)] + ring(6, 10, 38, 12, 0, 7.9, .45, 15, uneven=(1.15, .8, 1.0, .72, 1.05, .9)) \
        + ring(7, 35, 58, 7, 0, 7.2, .45, 13, uneven=(.8, 1.2, .7, 1.0, .85, 1.1, .75)) + ring(5, 60, 20, 6, 2, 7, .6, 12, uneven=(.8, 1.0, .7, 1.1, .9))
    flecks = [(a, 84, 0, 12) for a in (8, 52, 118, 141, 196, 249, 283, 331)]
    return Blast(176, lobes, 14, large().flash, flecks, rim=(1.2, 2.6), deep=14, airless=True)


GOLD = [("fire", k) for k in (3, 3, 3, 4, 4, 5, 6)]
tinted = lambda name: [(name, k) for k in (1, 1, 2, 2, 3, 3, 4)]


def special(kind):
    """The player's own bursts: a ring of lobes thrown outward and nothing left behind. Gold for the nova, a wall of aqua for the barrier, a
    scatter of violet for the storm."""
    if kind == "nova":
        lobes = ring(22, 0, 54, 10, 0, 7.6, .66, uneven=(1.1, .85, 1.0, .9, 1.15, .8, 1.0, .9))
        flecks = [(a, 66, 0, 8) for a in (10, 55, 100, 150, 190, 235, 280, 325)]
        return Blast(144, lobes, 9, [(0, 0, 11), (-8, -5, 7), (7, -8, 6), (9, 5, 7), (-4, 9, 6.5)], flecks, rim=(1.2, 2.4), deep=7, airless=True, ramp=GOLD)
    if kind == "barrier":
        lobes = ring(12, 15, 50, 17, 0, 7.4, .62, uneven=(1.0, .92, 1.05, .95, 1.0, .9))
        return Blast(144, lobes, 9, [(0, 0, 12), (-9, 0, 8), (9, 0, 8), (0, -9, 7), (0, 9, 7)], [(a, 66, 0, 8) for a in (0, 60, 120, 180, 240, 300)], rim=(1.2, 2.4), deep=10,
                     airless=True, ramp=tinted("aqua"))
    lobes = ring(26, 0, 56, 7, 0, 7.6, .7, uneven=(1.25, .7, 1.0, .8, 1.2, .65, .95, 1.1)) + ring(9, 15, 38, 4.5, 1, 7.2, .85, uneven=(.8, 1.2, .7, 1.0, .9, 1.1, .75))
    flecks = [(a, 60 + (k % 3) * 4, k % 2, 8) for k, a in enumerate((5, 32, 61, 98, 127, 160, 189, 222, 251, 284, 313, 342))]
    return Blast(144, lobes, 9, [(0, 0, 9), (-7, -6, 6), (8, -5, 5.5), (5, 8, 6), (-8, 5, 5), (0, -11, 4)], flecks, rim=(1.2, 2.4), deep=7, airless=True, ramp=tinted("violet"))
