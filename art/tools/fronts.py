"""Rings that roll out from the aircraft. The fire is worked out on a strip that closes on itself, one row for each pixel of radius, and bent round the middle afterwards."""
import numpy as np
from scipy import ndimage

from fireball import colourise, drawn, settle, smoothed, soft
from gas import Gas, lumps

ROUND, BACK, FRONT = 640, 82, 34


def about(size):
    """Radius and angle of every pixel, the angle as a fraction of the whole turn from straight up."""
    y, x = np.mgrid[0:size, 0:size] + .5 - size / 2
    return np.hypot(x, y), (np.arctan2(x, -y) / (2 * np.pi)) % 1


def bent(strip, size, radius, bow):
    far, turn = about(size)
    column = turn * ROUND
    row = FRONT + radius + np.interp(column, np.arange(ROUND), bow, period=ROUND) - far
    strip = ndimage.gaussian_filter1d(strip, max(.01, ROUND / (2 * np.pi * max(8, radius)) * .7 - .6), axis=1, mode="wrap")
    wrapped = np.concatenate([strip, strip[:, :2]], 1)
    return ndimage.map_coordinates(wrapped, [np.clip(row, 0, BACK - 1), column % ROUND], order=1)


def wave(rng, scale, reach):
    return lumps((1, 1, ROUND), scale, rng, 2)[0, 0] * reach


def nova(size, times, seed=1, radii=(17, 38, 61, 77, 89, 96, 100, 102)):
    """A front of fire: thrown out as one ring, it rolls forward in lobes, leaves its tongues behind and is torn through as it thins."""
    g = Gas((ROUND, BACK), 34, seed, edge="grid-wrap")
    r = g.rng
    edge = wave(r, 60, 3)
    off = np.sqrt(((g.grid[1] - FRONT - 5 + edge) / 1.1) ** 2 + (g.grid[0] - g.centre[0]) ** 2)
    inside = np.clip(6.5 + wave(r, 70, 1.3) + 2 * lumps(g.shape, 11, r) - off, 0, 1)
    g.heat, g.soot, g.mark = inside * 1.6, inside * .3, inside.copy()
    g.grain = lumps(g.shape, 11, r)
    lift = np.clip(1 + lumps(g.shape, 13, r), 0, None)
    way = np.zeros((3, *g.shape), np.float32)
    way[1] = -1
    out = (g.grid[1] - FRONT - 5) / 9
    apart = np.stack([(g.grid[0] - g.centre[0]) / 9, out, np.zeros(g.shape, np.float32)]).astype(np.float32)
    border = np.clip(np.minimum(g.grid[1], BACK - 1 - g.grid[1]) / 5, 0, 1)
    bow = wave(r, 150, 3)
    pace, pictures = 1.75, []
    for ms, radius in zip(times, radii):
        *shot, born = g.view(.12, .5, .12)
        shot.append(np.full_like(born, g.age / 1.6))
        flat = [bent(f, size, radius, bow * min(1, radius / 80)) for f in shot]
        flat[4] = np.where(flat[3] > .15, flat[4], 0)
        if g.age == 0:
            hub = about(size)[0] < radius - 2
            flat[1][hub] = flat[3][hub] = 1
        pictures.append(flat)
        whole = ms / 1000 * pace
        for scale in (8, 18):
            g.churn(scale, 150 * np.sqrt(whole))
        for _ in range(steps := max(2, round(whole / .016))):
            dt, t = whole / steps, g.age
            g.kick(way * (g.mark * lift * 1250 * np.exp(-t / .12)) + apart * g.mark * 900 * np.exp(-t / .1), dt)
            g.kick(-way * (np.clip(1.2 - g.heat, 0, 1) * np.clip(g.heat + g.soot, 0, 1) * 330), dt)
            g.roll(11, dt)
            g.u *= np.exp(-dt * 1.6)
            g.project(20 * np.exp(-t / .08) * g.mark)
            g.carry(dt)
            shelter = soft(g.heat, 2.5)
            was = g.heat
            g.heat = np.clip(was - 1.5 * (.35 + 1.2 * np.clip(1 - shelter / .8, 0, 1)) * dt, 0, None)
            g.soot += (was - g.heat) * .5
            fray = np.exp(-dt * 2.6 * np.exp(np.clip(g.grain, -2, 2) * 1.3) * min(1, 4 * t))
            g.heat *= fray
            g.soot *= fray
            g.age += dt
        g.heat *= border
        g.soot *= border
    return [colourise(drawn(p, 1, 8)) for p in pictures]


def barrier(size, radii=(17, 40, 66, 88, 104, 115, 122, 127), depths=(0, 15, 24, 27, 26, 22, 17, 12), seed=4):
    """A wall of pressed water: a steep face outward, a heaped crest, a long back that drags in ridges, lit from the upper left, and at the end only the foam it leaves."""
    r = np.random.default_rng(seed)
    strip = lambda across, along: np.stack([soft(f, (along / 2.6, across / 2.6), mode="wrap") for f in r.standard_normal((2, BACK * 2, ROUND))])
    even = lambda f: f / f.std()
    ridges, swell, froth = (even(strip(*s)[0]) for s in ((12, 46), (60, 44), (8, 8)))
    far, turn = about(size)
    bow = wave(r, 120, .7) + wave(r, 40, .5)
    pictures = []
    for n, (radius, deep) in enumerate(zip(radii, depths)):
        front = radius + np.interp(turn * ROUND, np.arange(ROUND), bow, period=ROUND) * (1 + n * .35)
        behind = front - far
        at = lambda f, drift, lean=0: ndimage.map_coordinates(ndimage.gaussian_filter1d(f, max(.01, ROUND / (6.28 * radius) * .7 - .6), axis=1, mode="wrap"),
                                                      [(behind + drift) % f.shape[0], (turn * ROUND + lean * behind) % ROUND], order=1, mode="grid-wrap")
        if n == 0:
            grid = np.where(behind > 0, 4, -1)
            grid[(behind > 0) & (behind < 3)] = 3
            pictures.append(grid)
            continue
        ridge, heap, foam = at(ridges, n * 4, .9), at(swell, n * 2), at(froth, n * 5)
        long = np.maximum(3, deep * (1 + .28 * heap + .1 * ridge + .1 * foam))
        rise, fall = np.clip(behind / 5, 0, 1), np.clip(1 - (behind - 5) / long, 0, 1)
        height = rise * (2 - rise) * fall ** .8 * (1 + .12 * ridge)
        down, across = np.gradient(soft(height, .8) * 7)
        light = 1.7 + .6 * (down + across) + .9 * height + .62 * ridge * np.clip(behind / 8, 0, 1)
        late = max(0, (n - 3) / (len(radii) - 4))
        there = (behind > 0) & (height > .16 + .2 * late) & (foam < 2.6 - 3.1 * late + 1.6 * np.clip(1 - behind / 7, 0, 1))
        grid = np.where(there, np.clip(np.floor(light), 0, 3), -1).astype(int)
        crest = there & (behind > 1) & (behind < 3.6 + 1.1 * foam + 1.4 * (down + across))
        grid[crest] = 4
        pictures.append(settle(smoothed(settle(smoothed(grid), 6)), 6))
    return [colourise(p, [("aqua", k) for k in range(5)]) for p in pictures]
