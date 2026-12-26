"""Explosions worked out as moving gas and then put into flat palette steps: heat and smoke come from gas.py, everything here is how they are lit, watched and drawn."""
import numpy as np
from scipy import ndimage

import billow
import palette
from gas import WIND, Gas, lumps

SMOKE = 10
CROSS = ndimage.generate_binary_structure(2, 1)
soft = ndimage.gaussian_filter

GLOW = ((0, 6.9, .5), (.025, 6.95, 2.2), (.057, 6.1, 1.9), (.095, 6.1, 2.2), (.13, 6.2, 2.8), (.18, 6.1, 3.2), (.22, 5.8, 3.4), (.27, 5.5, 3.6), (.32, 5.1, 3.7), (.37, 4.8, 3.6),
        (.43, 4.4, 3.4), (.49, 3.9, 3.1), (.55, 3.4, 2.8), (.61, 3, 2.4), (.68, 2.6, 2), (.8, 2.2, 2), (1, 2, 2))


def burst(size, times, seed, reach, low=0, detail=1, acts=((0, 0, 0, 1),), pace=0, lobes=8, swell=30, push=1200, gust=130, roll=10, wind=260, drag=1.6, cool=1.45, sooty=1.3,
          thick=.12, thin=.1, fade=.7, linger=1.5, spread=.35, billow=.5, haze=.5, patch=14, tatter=1.2, hot=1.6, deep=.64, wild=1, crack=0, pierce=False, fine=4):
    """Frames of one explosion as maps of what is seen. times: milliseconds of each frame. reach: pixels the fire gets to. low: how far below the middle it starts, to
    leave room for the smoke to climb. detail: cells to a pixel. acts: (when, x, y, share of the reach) for each charge that goes up."""
    k = reach / 42
    pace = pace or 1600 / sum(times)
    g = Gas(size, min(size) * deep, seed, detail)
    g.centre[1] += low * detail
    r, cell = g.rng, detail
    lift = np.clip(1 + .8 * wild * lumps(g.shape, max(4, 14 * k) * cell, r), 0, None)
    uneven = 1 + .45 * wild * lumps(g.shape, max(4, 12 * k) * cell, r)
    gale = np.clip(1 + .7 * wild * lumps(g.shape, 22 * k * cell, r, 1), .1, 3)
    g.grain = lumps((3, *g.shape[1:]) if pierce else g.shape, max(2.5, patch * k) * cell, r)
    if pierce:
        g.grain = np.repeat(g.grain[1:2], g.shape[0], 0)
    breeze = np.array((-6 / wind if wind else 0, WIND[1], WIND[0]), np.float32)[:, None, None, None] * wind
    inset = [np.minimum(axis, n - 1 - axis) / (5 * cell) for axis, n in zip(g.grid[1:], g.shape[1:])]
    border = np.clip(np.minimum(*inset), 0, 1)
    waiting, lit, own, outward = list(acts), 0, k, 0

    def ignite(x, y, share):
        size, turn = k * share, r.uniform(0, 360)
        g.mark[:] = 0
        g.charge(x, y, 0, 11 * size, hot, .6 * sooty / 1.3)
        for n in range(lobes):
            a = np.radians(turn + n * 360 / lobes + r.uniform(-18, 18))
            far = r.uniform(6, 6 + 11 * spread) * size
            g.charge(x + np.sin(a) * far, y - np.cos(a) * far, r.uniform(-7, 7) * size, r.uniform(4, 7) * size, hot, .5 * sooty / 1.3)
        away = g.grid - (g.centre + np.array((0, y, x)) * cell)[:, None, None, None]
        return size, (away / (np.sqrt((away ** 2).sum(0)) + 1e-3)).astype(np.float32)

    shots, told = [], 0
    for ms in times:
        while waiting and waiting[0][0] <= told:
            _, x, y, share = waiting.pop(0)
            lit, (own, outward) = g.age, ignite(x, y, share)
        *shot, born = g.view(thick / k * np.exp(-max(0, g.age - lit - .4) * fade), .5 / k, .12 / k)
        shots.append((*shot, np.where(shot[1] > .02, (g.age - born / np.maximum(shot[1], .02)) / 1.6, (g.age - lit) / 1.6)))
        told += ms
        whole = ms / 1000 * pace
        steps = max(2, round(whole / (.013 if g.age - lit < .3 else .022)))
        dt = whole / steps
        for scale in (max(fine, 8 * k), 18 * k):
            g.churn(scale, gust * k * np.sqrt(whole) * np.exp(-g.age / linger))
        for _ in range(steps):
            t = g.age - lit
            grown = billow * min(1, 4 * max(0, t - .25)) * np.clip(g.soot, 0, 1)
            if t < .4:
                g.kick(outward * (g.mark * lift * push * own * cell * np.exp(-t / .09)), dt)
                grown = grown + swell * np.exp(-t / .055) * np.clip(g.mark * uneven, 0, 2)
            g.kick(breeze * (np.clip(g.heat + g.soot, 0, 2) / 2 * gale * k * cell * min(1, .3 + 2 * t)), dt)
            g.roll(roll * k * cell, dt)
            g.u *= np.exp(-dt * drag)
            g.project(grown)
            g.carry(dt)
            shelter = soft(g.heat, max(1, 2.5 * k * cell))
            was = g.heat
            g.heat = np.clip(was - cool * (.35 + 1.2 * np.clip(1 - shelter / .8, 0, 1)) * dt * np.exp(crack * np.clip(g.grain, -2, 2)), 0, None)
            g.soot = np.clip((g.soot + (was - g.heat) * sooty) * (1 - thin * dt) - .5 * dt * np.clip(t - .3, 0, 1), 0, None)
            if t > .28:
                g.soot *= np.exp(-dt * tatter * np.exp(np.clip(g.grain, -2, 2) * 1.2))
            g.age += dt
        g.heat *= border
        g.soot *= border
        if g.age - lit > .35:
            g.soot = soft(g.soot, haze * np.sqrt(whole) * 2 * k * cell)
    return shots


def loose(size, times, seed, reach, detail=1, streak=7, deep=.6, acts=((0, 0, 0, 1),)):
    """The same fire where there is no air to hold it in: every part flies straight on at the speed it was given, so it opens from the middle, draws out into streaks and
    goes dark thinnest first. acts: as for burst, the later ones in front."""
    lasts = sum(times)
    layers = [flung(size, times, seed + n * 100, reach * share, detail, streak * share ** .5, deep, (x, y), when, lasts * (.55 + .45 * share)) for n, (when, x, y, share) in enumerate(acts)]
    shots = []
    for shot in zip(*layers):
        fire, seen, lit, opaque, deep_at, age = shot[0]
        for f, s, l, o, d, a in shot[1:]:
            fire, seen, lit, deep_at = (new + (1 - o) * old for new, old in ((f, fire), (s, seen), (l, lit), (d, deep_at)))
            age, opaque = np.where(o > .5, a, age), 1 - (1 - o) * (1 - opaque)
        shots.append((fire, seen, lit, opaque, deep_at, age))
    return shots


def flung(size, times, seed, reach, detail, streak, deep, middle, when, lasts):
    g = Gas(size, min(size) * deep, seed, detail)
    r, begun = g.rng, reach * .27
    away = (g.grid - (g.centre + np.array((0, *middle[::-1])) * detail)[:, None, None, None]) / detail
    far = np.sqrt((away ** 2).sum(0)) + 1e-3
    globe = lambda field, radius: ndimage.map_coordinates(field, away / far * radius * detail + g.centre[:, None, None, None], order=1, mode="nearest")
    ball = min(g.shape) / detail / 2.3
    fine, broad = globe(lumps(g.shape, streak * detail, r), ball), globe(lumps(g.shape, streak * 3 * detail, r, 1), ball)
    speed = np.clip(.62 + .2 * broad + .13 * fine, .22, 1.15) * reach * .85
    grain, shots, told = lumps(g.shape, streak * .8 * detail, r), [], 0
    for ms in times:
        u = (told - when) / lasts
        told += ms
        if not 0 <= u < 1:
            shots.append([g.down(np.zeros(g.shape[1:], np.float32))] * 6)
            continue
        spread = 1 - (1 - min(1, u * 1.15)) ** 1.6
        was = (far - speed * spread) / (1 + spread * 1.1)
        thick = globe(grain, np.clip(ball * .7 + was * .5, 1, ball * 1.25))
        inside = np.clip((begun + fine * begun * .16 - was) * detail + .5, 0, 1) * np.clip((was + begun * (1.05 - 2 * spread)) / 2 + .5, 0, 1)
        edge = np.clip(np.minimum(*(np.minimum(axis, n - 1 - axis) for axis, n in zip(g.grid[1:], g.shape[1:]))) / (3 * detail), 0, 1)
        g.heat = (edge * inside * np.clip(1.6 - 1.15 * u + (.12 + .4 * u) * thick, .3, None) * np.clip((thick + .5 * fine + .3 * broad - 5.8 * u + 2.7) * 2.5, 0, 1)).astype(np.float32)
        *shot, _ = g.view(0, 20 / reach / (1 + 2.4 * spread) ** 1.5, 0)
        shots.append([*shot, np.full_like(shot[0], u)])
    return shots


def settle(grid, least):
    """Give every cluster smaller than `least` pixels to whatever surrounds it most."""
    grid = grid.copy()
    for need in range(2, least + 1):
        for v in np.unique(grid):
            found, n = ndimage.label(grid == v, CROSS)
            for k in np.nonzero(np.bincount(found.ravel())[1:] < need)[0] + 1:
                spot = found == k
                near = grid[ndimage.binary_dilation(spot, CROSS) & ~spot]
                values, counts = np.unique(near, return_counts=True)
                grid[spot] = values[counts.argmax()]
    return grid


def smoothed(grid, keep=1.5):
    values, weigh = np.unique(grid), np.array([[.7, 1, .7], [1, keep, 1], [.7, 1, .7]])
    return values[np.stack([ndimage.convolve((grid == v).astype(float), weigh, mode="nearest") for v in values], -1).argmax(-1)]


def drawn(shot, scale=1.0, least=6, glow=GLOW, form=.12, smokes=(-.12, .3, .62), burn=.38, thinning=.5, shade=.4, sieve=0, smoky=True):
    """One frame in flat steps: fire 0 to 6, smoke from SMOKE up, -1 where there is nothing. scale: how broad its forms are."""
    fire, seen, lit, opaque, deep, age = (f.astype(float) for f in shot)
    there = np.maximum(opaque, .15)
    face = np.minimum(soft(np.where(opaque > .15, deep / there, 40), scale), 45)
    down, across = np.gradient(face)
    facing = np.clip(-(down + across) / 2, -1.2, 1.2)
    grid = np.full(fire.shape, -1)
    solid = soft(opaque, .7 + .7 * scale * np.clip(age.min() * 1.6, 0, 1)) > .5
    veil = soft(np.clip(-np.log(np.clip(1 - opaque, 1e-3, 1)), 0, 6), 1.3 * scale)
    tone = SMOKE + np.digitize(np.exp(-veil * thinning) + shade * soft(facing, 2 * scale), smokes)
    if smoky and age.max() > .15:
        grid[solid] = tone[solid]
    bright = (soft(fire, .4 + .5 * scale) * .6 + .4 * soft(fire, 3.5 * scale)) * (1 + form * facing)
    alight = (soft(seen, .6) > burn) & (bright > .07)
    if alight.sum() > 6:
        at, peaks, spans = np.array(glow).T
        level = np.floor(np.interp(age, at, peaks) - np.interp(age, at, spans) * (1 - bright / np.percentile(bright[alight], 93)))
        out = smoky & alight & solid & (level < .7) & (age > .15)
        grid[alight] = np.clip(level, 1, 6)[alight]
        grid[out] = tone[out]
        grid[solid & (seen > .02) & (age < .012)] = 6
    grid = settle(smoothed(smoothed(grid)), least)
    if sieve:
        grid[(grid >= SMOKE) & (veil < sieve) & (np.indices(grid.shape).sum(0) % 2 > 0)] = -1
    return grid


def colourise(grid, ramp=None):
    """ramp: the (ramp, step) each fire level takes instead, for bursts that are not fire."""
    out = np.zeros((*grid.shape, 4), np.uint8)
    for v in np.unique(grid):
        if v >= 0:
            out[grid == v] = (*palette.rgb(*(("smoke", v - SMOKE) if v >= SMOKE else ramp[v] if ramp else ("fire", v))), 255)
    return out


def billowed(grids, scale):
    """The smoke of every frame redrawn as billows lit from the upper left: the biggest round mass that fits goes where the smoke is deepest, then the next
    beside it, down to small ones along the edge."""
    h, w = grids[0].shape
    yy, xx = np.mgrid[0:h, 0:w]
    smoky = [n for n, grid in enumerate(grids) if (grid >= SMOKE).any()]
    for n in smoky:
        grid, late = grids[n], (n - smoky[0]) / max(1, len(smoky) - 1) > .7
        mask = grid >= SMOKE
        deep = ndimage.distance_transform_edt(mask | (grid > 0))
        room, balls = np.where(mask, deep, 0), []
        while len(balls) < 60:
            y, x = np.unravel_index(room.argmax(), room.shape)
            r = min(room[y, x], 3 + 9 * scale)
            if r < 1.5:
                break
            balls.append((x, y, r + .8))
            room[(xx - x) ** 2 + (yy - y) ** 2 < (r * 1.05 + .5) ** 2] = 0
        tone = billow.tones(balls, w, h)
        if late:
            tone[tone == 0] = 1
        grid[mask] = np.where(tone >= 0, SMOKE + tone, -1)[mask]
    return grids


def frames(shots, scale=1.0, least=6, ramp=None, **look):
    return [colourise(grid, ramp) for grid in billowed([drawn(shot, scale, least, **look) for shot in shots], scale)]
