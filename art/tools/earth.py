"""The night side seen from orbit, drawn as one climb from south to north: open ocean, lit coasts, one great storm, a line of thunder, the ice under the aurora."""
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree

import cloud
from cloud import fleece, settle

LONG = 1440
FIRST = 724


def climbed(h):
    """How far up the climb each row lies: 0 at the foot of the first screen."""
    return np.mod(FIRST - np.arange(h) - .5, h)


def ramp(j, *points):
    xs, ys = zip(*points)
    return np.interp(j, xs, ys)


def inland(dry):
    return dry & np.roll(dry, 1, 0) & np.roll(dry, -1, 0) & np.roll(dry, 1, 1) & np.roll(dry, -1, 1)


def floes(w, h, seed, gap):
    """Pack ice: plates between leads. Returns distance to the nearest lead, a number for each plate and how far up the climb it lies."""
    rng = np.random.default_rng(seed)
    points = np.array(cloud.scatter(rng, w, h, gap, 5000))
    y, x = np.mgrid[0:h, 0:w] + .5
    x = x + 3 * (fleece(x / w * 20, y / h * 90, seed + 1, 20, 90) - .5)
    tree = cKDTree(points * [1, 1.3], boxsize=(w, h * 1.3))
    near, who = tree.query(np.dstack([np.mod(x, w), y * 1.3]), k=2)
    first, second, who = near[..., 0], near[..., 1], who[..., 0]
    return second - first, rng.random(len(points))[who], np.mod(FIRST - points[who, 1], h)


CITIES = [(96, 356, 44), (262, 452, 30), (150, 640, 22)]


def metropolis(light, rng, cx, cy, reach, river):
    """A capital: a bright heart, avenues running out of it, broken ring roads, suburbs in clumps, the dark line of a river through the middle."""
    lobes = [(rng.uniform(1, 4), rng.uniform(0, 6.3), k) for k in (2, 3, 5)]
    out = lambda a: 1 + sum(g * .07 * np.sin(k * a + t) for g, t, k in lobes)
    put = lambda a, d, power: light(cx + np.cos(a) * d * 1.1 * out(a), cy + np.sin(a) * d * out(a), power)
    for a in rng.uniform(0, 2 * np.pi, 9):
        bend, long_ = rng.uniform(-.7, .7), reach * rng.uniform(1.1, 2.3)
        for d in np.arange(3, long_, .8):
            if rng.random() < 1.05 - d / long_ * .8:
                put(a + bend * d / reach, d, .9 if d < reach * .3 else .55 if d < reach * .7 else .25)
    for r, start, span in ((.42, .4, 4.6), (.8, 2.6, 3.9)):
        for a in np.arange(start, start + span, .8 / (r * reach)):
            if rng.random() < .75:
                put(a, r * reach, .55)
    for _ in range(int(reach * .8)):
        a, d = rng.uniform(0, 2 * np.pi), reach * 1.25 * rng.random() ** .8
        size = rng.uniform(2, 6.5) * (1.3 - d / reach * .6)
        for _ in range(int(size * size * 1.1)):
            x, y = cx + np.cos(a) * d * 1.1 * out(a) + rng.normal(0, size * .5), cy + np.sin(a) * d * out(a) + rng.normal(0, size * .4)
            if abs(x - river(y)) > 2.4:
                light(x, y, .9 if d < reach * .22 else .55 if d < reach * .6 and rng.random() < .6 else .25)


def ground(w, h, seed=61):
    """Tone of sea, land and ice, and how brightly people have lit each point. Tones 5 to 8 are ice."""
    y, x = np.mgrid[0:h, 0:w] + .5
    j = climbed(h)[:, None]
    u, v, k = x / w, y / h, h // 80
    bend = fleece(u * 4, v * k, seed + 9, 4, k) * .5
    m = int(k * .75)
    rise = fleece(u * 3 + bend, v * m + bend, seed, 3, m) * .56 + fleece(u * 9, v * m * 3, seed + 1, 9, m * 3) * .25 + fleece(u * 26, v * m * 9, seed + 2, 26, m * 9) * .13 + fleece(u * 70, v * m * 23, seed + 3, 70, m * 23) * .06
    rise = rise + ramp(j, (0, -.13), (170, -.1), (300, .1), (620, .12), (760, .02), (860, -.05), (1000, .06), (1150, -.12), (1300, -.2), (1440, -.13))
    shore = .5
    dry = rise > shore
    fold = np.abs(fleece(u * 14, v * m * 5, seed + 4, 14, m * 5) - .5)
    level = np.where(dry, 2, 0)
    level[dry & (rise > shore + .06) & (fold < .07)] = 3
    level[dry & (rise > shore + .15)] = 3
    level[~dry & (rise > shore - .05)] = 1
    level[dry & ~inland(dry)] = 4
    level = settle(level, np.ones_like(dry), 5, True)
    river = lambda row: 92 + 26 * np.sin(np.asarray(row) * .031) + 9 * np.sin(np.asarray(row) * .083 + 1)
    flow = (np.abs(x - river(y)) < np.where(j < 420, 1.5, .8)) & dry & (j > 300) & (j < 700)
    level[flow] = 1

    lead, plate, high = floes(w, h, seed + 20, 11)
    wide, weld, up = floes(w, h, seed + 25, 27)
    lead, plate, high = np.where(wide > 1.7, lead, 0), np.where(weld < .5, weld * 1.7 % 1, plate), np.where(weld < .5, up, high)
    chill = lambda at: ramp(at, (0, 0), (840, 0), (980, .85), (1180, .9), (1330, 0), (1440, 0))
    cold = chill(j)
    pack = ~dry & (plate < chill(high) * 1.05) & ((lead > 1.2) | (weld < .5) & (lead > 0)) & (wide > 1.7)
    snow = dry & (cold > 0) & (fleece(u * 12, v * m * 4, seed + 6, 12, m * 4) < cold * 1.3)
    level[pack] = 5 + (plate[pack] * 37 % 1 > .55)
    level[snow] = 6
    level[snow & (rise > shore + .05)] = 7
    crag = np.abs(fleece(u * 11, v * m * 4, seed + 11, 11, m * 4) - .5) * .5 + np.abs(fleece(u * 27, v * m * 9, seed + 12, 27, m * 9) - .5) * .4 + np.abs(fleece(u * 60, v * m * 21, seed + 13, 60, m * 21) - .5) * .2
    facing = crag - np.roll(crag, (2, 2), (0, 1))
    hills = snow & (rise > shore + .03)
    level[hills & (facing > .05)] = 5
    level[hills & (facing < -.055)] = 8

    lamp = np.zeros((h, w))
    rng = np.random.default_rng(seed)

    def light(px, py, power):
        a, b = int(np.floor(py)) % h, int(np.floor(px)) % w
        if dry[a, b] and not flow[a, b]:
            lamp[a, b] = max(lamp[a, b], power)

    row = lambda climb: FIRST - climb
    for cx, climb, reach in CITIES:
        metropolis(light, rng, cx, row(climb), reach, river)
    coast = dry & (rise < shore + .035)
    ys, xs = np.nonzero(coast)
    towns = []
    for n in rng.permutation(len(ys)):
        p, big = (xs[n], ys[n]), rng.random()
        here = float(climbed(h)[p[1]])
        room = (16 + 26 * big) / max(.12, float(ramp(here, (0, .8), (250, 1.1), (600, 1), (820, .5), (950, .16), (1440, .3))))
        near = lambda a, b, far: np.hypot((p[0] - a + w / 2) % w - w / 2, (p[1] - b + h / 2) % h - h / 2) > far
        if all(near(a, b, room) for a, b, _ in towns) and all(near(a, row(b), r * 1.2) for a, b, r in CITIES):
            towns.append((*p, 1.4 + 6.5 * big ** 3.2))
        if len(towns) > 90:
            break
    for n, (cx, cy, r) in enumerate(towns):
        roads = rng.uniform(0, 2 * np.pi, int(4 + r))
        for a in roads:
            for d in np.arange(0, r * rng.uniform(1.6, 3), .8):
                if rng.random() < 1.05 - d / (r * 3.2):
                    light(cx + np.cos(a) * d * 1.15 + rng.uniform(-.5, .5), cy + np.sin(a) * d + rng.uniform(-.5, .5), .9 if d < r * .3 else .55 if d < r * .85 else .25)
        for _ in range(int(r * r * 1.3)):
            a, d = rng.uniform(0, 2 * np.pi), r * rng.random() ** .8
            light(cx + np.cos(a) * d * 1.2, cy + np.sin(a) * d, .9 if d < r * .34 else .55 if d < r * .7 else .25)
        close = sorted(towns[:n], key=lambda t: np.hypot(t[0] - cx, t[1] - cy))[:2]
        for a, b, _ in close:
            far = np.hypot(a - cx, b - cy)
            if far < 90:
                sag, d = rng.uniform(-7, 7), 0.0
                while d < far:
                    t = d / far
                    light(cx + (a - cx) * t + np.sin(np.pi * t) * sag, cy + (b - cy) * t + np.sin(np.pi * t) * sag * .6, .25)
                    d += rng.choice([1, 1, 2, 3, 6])
    edge = np.nonzero(dry & ~inland(dry))
    for i, j in zip(*edge):
        if rng.random() < .1:
            light(j, i, .25)
    return level, lamp


STORMS = [(60, 876, 34), (128, 838, 52), (214, 862, 46), (286, 812, 40), (30, 790, 30)]
EYE = (214, 612, 148)


def weather(w, h, seed=71):
    """Moonlit cloud: fair weather in streets, one great wheel, a line of thunderheads, combed ice cloud thinning to nothing. Returns tone, coverage and height."""
    y, x = np.mgrid[0:h, 0:w] + .5
    j = climbed(h)[:, None]
    cx, climb, reach = EYE
    cy, k = FIRST - climb, h // 320
    dx, dy = (x - cx + w / 2) % w - w / 2, (y - cy + h / 2) % h - h / 2
    r, a = np.hypot(dx, dy * 1.1), np.arctan2(dy * 1.1, dx)
    pull = np.clip(1 - r / reach, 0, 1)
    turn = pull ** 1.6 * 4.6
    u, v = (cx + dx * np.cos(turn) - dy * np.sin(turn)) / w, (cy + dx * np.sin(turn) + dy * np.cos(turn)) / h
    bend = fleece(u * 5, v * 5 * k, seed + 8, 5, 5 * k) - .5
    kink = fleece(u * 11, v * 11 * k, seed + 7, 11, 11 * k) - .5
    p, q = u + bend * .16 + kink * .05, v + bend * .03 + kink * .02
    mass = sum(g * fleece(p * n, q * n * m, seed + n, n, n * m) for n, m, g in ((3, k + 1, .42), (8, k + 1, .25), (19, k + 1, .17), (44, k + 1, .1), (90, k, .06)))
    ring = np.cos(2 * a + np.log(r + 9) * 6.4)
    fine = np.cos(7 * a + np.log(r + 9) * 17 + 3 * kink)
    mass += pull ** .5 * (.14 + .13 * ring + .05 * fine) + .16 * np.clip(pull - .5, 0, 1) - .9 * np.clip(1 - r / 7, 0, 1) - .1 * np.clip(pull * 2, 0, 1) * (ring < -.55)
    sag = v * 26 * k + 1.1 * np.sin(2 * np.pi * (u + v * k)) + .4 * np.sin(2 * np.pi * (u * 2 - v * k)) + bend * .8
    comb = fleece(u * 4, sag, seed + 30, 4, 26 * k) * .5 + fleece(u * 13, sag * 3, seed + 31, 13, 78 * k) * .3 + fleece(u * 30, sag * 6, seed + 32, 30, 156 * k) * .2
    high = ramp(j, (0, 0), (900, 0), (1000, 1), (1440, .6))
    mass = mass * (1 - high) + comb * high
    cover = ramp(j, (0, .68), (300, .67), (400, .665), (490, .585), (760, .585), (860, .62), (960, .64), (1060, .6), (1180, .66), (1300, .74), (1440, .68))
    soft = ndimage.gaussian_filter(mass, .8, mode="wrap")
    slope = soft - np.roll(soft, (2, 2), (0, 1))
    tone = np.clip(np.floor((soft - cover) * 11 + slope * 17 + 1), 0, 4 - np.round(high * 2)).astype(int)
    solid = mass > cover
    heap = cloud.Billows(seed)
    for sx, up, size in STORMS:
        for _ in range(int(size * .4)):
            t, d = heap.rng.uniform(0, 2 * np.pi), size * heap.rng.random() ** .7
            heap.swell(sx + np.cos(t) * d, FIRST - up + np.sin(t) * d * .7, 0, heap.rng.uniform(4, 12) * (1.25 - .6 * d / size), 2, 1, buds=9)
    for px, py in cloud.scatter(heap.rng, w, 380, 5.5, 5000):
        lie = fleece(np.array([px / w * 5]), np.array([(py + px * .3) / 380 * 9]), seed + 40, 5, 9)[0]
        if lie > .67 + max(0, py - 230) * .003:
            heap.swell(px, FIRST - py, 0, heap.rng.uniform(1.1, 2.6) + (lie - .67) * 24, 1, 1, buds=7)
    lit, _, tops = cloud.shade(heap, (w, h), 0, True, 6, .5, 10, floor=.24, gain=.8)
    tone[tops], solid = np.clip(lit[tops], 0, 5), solid | tops
    tone = settle(tone, solid, 6, True)
    height = np.where(tops, np.where(j < 480, .7, .92), np.where(solid, np.clip(.56 + (soft - cover) * 1.4, .56, .88), .1))
    return tone, solid, height
