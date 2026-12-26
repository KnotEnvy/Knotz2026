"""A small three-dimensional gas: hot fuel is lit, swells, rolls over itself, cools from outside in and thins to smoke. Arrays are (depth, y, x), nearest layer first."""
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from scipy import fft, ndimage

WIND = np.array((.53, -.85))
POOL = ThreadPoolExecutor(3)


def lumps(shape, scale, rng, octaves=2):
    """Smooth random field, zero mean and unit spread, with features about `scale` cells across."""
    k2 = sum(np.meshgrid(*(f(n) ** 2 for f, n in zip((fft.fftfreq, fft.fftfreq, fft.rfftfreq), shape)), indexing="ij")).astype(np.float32)
    hat = fft.rfftn(rng.standard_normal(shape, np.float32), workers=3)
    keep = sum(np.exp(-2 * (np.pi * scale / 2.6 / 2 ** k) ** 2 * k2) * 2 ** (-1.5 * k) / 1.8 ** k for k in range(octaves))
    out = fft.irfftn(hat * keep, shape, workers=3)
    return out / out.std()


class Gas:
    def __init__(self, size, depth, seed, scale=1.0, edge="nearest"):
        """size: (width, height) of the picture in pixels; scale: cells to a pixel.
        edge: what lies past the sides, "grid-wrap" for a strip that closes on itself."""
        self.scale, self.edge = scale, edge
        w, h = (int(round(v * scale)) for v in size)
        self.shape = (int(round(depth * scale)), h, w)
        self.rng = np.random.default_rng(seed)
        self.u = np.zeros((3, *self.shape), np.float32)
        self.heat, self.soot, self.mark, self.grain, self.born = (np.zeros(self.shape, np.float32) for _ in range(5))
        self.grid = np.stack(np.meshgrid(*(np.arange(n, dtype=np.float32) for n in self.shape), indexing="ij"))
        self.centre = np.array([(n - 1) / 2 for n in self.shape], np.float32)
        k = [fft.fftfreq(n) * 2 * np.pi for n in self.shape[:2]] + [fft.rfftfreq(self.shape[2]) * 2 * np.pi]
        self.k = np.stack(np.meshgrid(*k, indexing="ij")).astype(np.float32)
        self.k2 = (self.k ** 2).sum(0)
        self.k2[0, 0, 0] = 1
        self.age = 0

    def at(self, x, y, z=0):
        """Distance in pixels from a point given in pixels from the middle."""
        c = self.centre + np.array((z, y, x)) * self.scale
        return np.sqrt(sum((g - o) ** 2 for g, o in zip(self.grid, c))) / self.scale

    def charge(self, x, y, z, r, heat=1.0, soot=0.0, ragged=.2):
        d = self.at(x, y, z) + lumps(self.shape, max(3, r * .8) * self.scale, self.rng) * r * ragged
        inside = np.clip((r - d) * self.scale + .5, 0, 1)
        self.born[ndimage.maximum_filter(inside, 5) > 0] = self.age
        self.heat = np.maximum(self.heat, inside * heat)
        self.soot = np.maximum(self.soot, inside * soot)
        self.mark = np.maximum(self.mark, inside)

    def kick(self, force, dt):
        self.u += force * dt

    def project(self, swell):
        """swell: how fast each cell grows; everything else keeps its volume."""
        hat = fft.rfftn(self.u, axes=(1, 2, 3), workers=3)
        grown = fft.rfftn(swell - swell.mean(), workers=3)
        lack = (1j * (self.k * hat).sum(0) - grown) / self.k2
        self.u = fft.irfftn(hat + 1j * self.k * lack, self.shape, axes=(1, 2, 3), workers=3)

    def carry(self, dt):
        back = self.grid - self.u * dt
        take = lambda f: ndimage.map_coordinates(f, back, order=1, mode=self.edge, prefilter=False)
        ahead = self.grid + self.u * dt

        def keen(f):
            """Taken there and back to see what the grid smeared, and mended by half of that, within what was there before."""
            there = take(f)
            mended = there + (f - ndimage.map_coordinates(there, ahead, order=1, mode=self.edge, prefilter=False)) / 2
            return np.clip(mended, ndimage.minimum_filter(there, 3), ndimage.maximum_filter(there, 3))
        done = list(POOL.map(lambda job: job[0](job[1]), [(take, c) for c in self.u] + [(keen, self.heat), (keen, self.soot), (take, self.mark), (take, self.grain), (take, self.born)]))
        self.u, (self.heat, self.soot, self.mark, self.grain, self.born) = np.stack(done[:3]), done[3:]

    def curl(self, u):
        d = lambda f, axis: (np.roll(f, -1, axis) - np.roll(f, 1, axis)) / 2
        return np.stack((d(u[2], 1) - d(u[1], 2), d(u[0], 2) - d(u[2], 0), d(u[1], 0) - d(u[0], 1)))

    def roll(self, strength, dt):
        """Vorticity confinement: gives back to the eddies what the grid rubs out."""
        w = self.curl(self.u)
        size = np.sqrt((w ** 2).sum(0))
        n = np.stack(np.gradient(size))
        n /= np.sqrt((n ** 2).sum(0)) + 1e-5
        self.u += strength * dt * np.stack((n[1] * w[2] - n[2] * w[1], n[2] * w[0] - n[0] * w[2], n[0] * w[1] - n[1] * w[0]))

    def churn(self, scale, strength):
        """A divergence-free gust at one scale, felt only where there is gas."""
        gust = self.curl(lumps((3 * self.shape[0], *self.shape[1:]), scale * self.scale, self.rng, 1).reshape(3, *self.shape))
        gust /= gust.std()
        self.u += gust * strength * self.scale * np.clip(self.heat + self.soot, 0, 1)

    def view(self, thick=.12, glow=.5, light=.1):
        """What is seen from above: (fire, how much of it is seen, how brightly the smoke is lit, how opaque all of it is, how deep its face lies, when
        the fire was lit), each averaged down to pixels."""
        through = np.ones(self.shape[1:], np.float32)
        sun = np.ones(self.shape[1:], np.float32)
        fire, lit, seen, deep, born = (np.zeros(self.shape[1:], np.float32) for _ in range(5))
        step = 1 / self.scale
        for z, (heat, soot, lit_at) in enumerate(zip(self.heat, self.soot, self.born)):
            smoke = 1 - np.exp(-soot * thick * step)
            flame = 1 - np.exp(-np.clip(heat, 0, None) * glow * step)
            fire += through * flame * heat
            seen += through * flame
            born += through * flame * lit_at
            lit += through * (1 - flame) * smoke * sun
            sun = ndimage.shift(sun * np.exp(-soot * light * step), (step * .8 * self.scale,) * 2, order=1, mode="constant", cval=1)
            deep += through * (1 - (1 - smoke) * (1 - flame)) * z * step
            through *= (1 - smoke) * (1 - flame)
        opaque = 1 - through
        return tuple(self.down(f) for f in (fire, seen, lit, opaque, deep, born))

    def down(self, f):
        k = int(round(self.scale))
        if k == 1:
            return f
        h, w = f.shape
        return f.reshape(h // k, k, w // k, k).mean((1, 3))
