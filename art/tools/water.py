"""The sector 1 sea in still form, written the way the shader should do it: every pixel picks one step of the water ramp.

  step = ramp[depth] + ripple(depth, swell tiles) + caustic(shallow only)      then foam, glints and shadows on top

Inputs are a depth map (0 deep .. 255 waterline, land above) and three small tiles. No blending anywhere.
"""
import numpy as np
from scipy import ndimage

import palette

DEPTH_STEPS = (14, 48, 88, 128, 166, 202, 232)
WIND = np.array([.78, .62])
DRIFT_A, DRIFT_B, DRIFT_FOAM, DRIFT_SWELL = (5, 3), (9, 4), (3, 2), (7, 6)


def _wrap_blur(a, s):
    return ndimage.gaussian_filter(a, s, mode="wrap")


def ripple_tile(size=128, seed=3, count=112, slope=-.2):
    """Swell strokes: a lit crest one or two pixels thick with its trough tucked under it. Values -1, 0, 1, 2."""
    rng = np.random.default_rng(seed)
    tile = np.zeros((size, size), int)
    taken = np.zeros((size, size), bool)
    placed = tries = 0
    while placed < count and tries < 9000:
        tries += 1
        x, y = rng.integers(0, size, 2)
        length = int(rng.choice([4, 6, 7, 9, 12, 16, 21], p=[.12, .2, .2, .18, .14, .1, .06]))
        bow = rng.uniform(.6, 2.4) * length / 14
        tilt = slope + rng.uniform(-.1, .1)
        t = np.linspace(-1, 1, length)
        xs = (x + np.arange(length)) % size
        ys = np.round(y + tilt * np.arange(length) + bow * t * t).astype(int) % size
        pad = [((ys + dy) % size, (xs + dx) % size) for dy in range(-3, 5) for dx in (-3, 0, 3)]
        if any(taken[p].any() for p in pad):
            continue
        for dy in (-1, 0, 1, 2):
            taken[(ys + dy) % size, xs] = True
        placed += 1
        core = np.abs(t) < .62
        tile[ys, xs] = 1
        if length >= 7:
            tile[(ys + 1) % size, xs] = np.where(np.abs(t + .1) < .8, -1, tile[(ys + 1) % size, xs])
        if length >= 12:
            tile[ys[core], xs[core]] = 2
            tile[(ys[core] - 1) % size, xs[core]] = 1
            tile[(ys[core] + 2) % size, xs[core]] = -1
    return tile


def swell_tile(size=256, seed=31, count=15, slope=-.2):
    """Long ocean swells for open water: a lit shoulder, a bright broken crest and a dark back. Values -2..3."""
    rng = np.random.default_rng(seed)
    tile = np.zeros((size, size), int)
    placed = []
    for _ in range(4000):
        if len(placed) == count:
            break
        x, y, length = rng.integers(0, size), rng.integers(0, size), int(rng.choice([34, 46, 62, 84], p=[.35, .3, .22, .13]))
        if any(abs((y - b + size / 2) % size - size / 2) < 13 and abs((x + length / 2 - a - n / 2 + size / 2) % size - size / 2) < (length + n) / 2 + 6 for a, b, n in placed):
            continue
        placed.append((x, y, length))
        kink = np.cumsum(rng.normal(0, .16, length))
        kink -= np.linspace(0, kink[-1], length)
        gap = rng.uniform(.3, .7)
        for i in range(length):
            t = i / (length - 1) * 2 - 1
            body = (1 - t * t) ** .5
            yy = y + slope * i + 3.2 * t * t + kink[i]
            up, down = int(round(1 + 2.2 * body)), int(round(1 + 2.6 * body))
            for k in range(up):
                tile[int(round(yy - k)) % size, (x + i) % size] = 1
            for k in range(1, down + 1):
                tile[int(round(yy + k)) % size, (x + i) % size] = -1 if k > 1 or body < .6 else -2
            if body > .45 and abs((t + 1) / 2 - gap) > .07:
                tile[int(round(yy)) % size, (x + i) % size] = 2 if body < .8 else 3
    return tile


def caustic_tile(size=96, seed=8, cells=34):
    """Light net on the sand: cell borders of a drifting mosaic, opened up so it never closes into a uniform mesh."""
    rng = np.random.default_rng(seed)
    pts = rng.uniform(0, size, (cells, 2)) * [1, 1]
    yy, xx = np.mgrid[0:size, 0:size] + .5
    xx = xx + 2.2 * np.sin(yy * 2 * np.pi / size * 3) + 1.3 * np.sin(yy * 2 * np.pi / size * 7 + 1)
    yy = yy + 1.8 * np.sin(xx * 2 * np.pi / size * 4 + 2)
    d = []
    for px, py in pts:
        dx = (xx - px + size / 2) % size - size / 2
        dy = ((yy - py + size / 2) % size - size / 2) * 1.55
        d.append(np.hypot(dx, dy))
    d = np.sort(np.array(d), 0)
    edge = d[1] - d[0]
    gate = _wrap_blur(rng.random((size, size)), 7)
    gate = (gate - gate.min()) / np.ptp(gate)
    line = edge < .5 + 1.5 * gate
    line &= gate > .36
    knot = (d[2] - d[0] < 2.6) & (gate > .5)
    return line.astype(int) + (knot & line)


def streak_tile(size=128, seed=61):
    """Foam drawn out in windrows, for lee water, prop wash that is dying and heavy weather. Same thresholds as foam_tile."""
    rng = np.random.default_rng(seed)
    v, u = np.mgrid[0:size, 0:size] * 2 * np.pi / size
    n = _wrap_blur(rng.random((size, size)), 1.1)
    n = ndimage.gaussian_filter1d(n, 9, axis=1, mode="wrap")
    shift = np.round(5 * np.sin(u) + 2.4 * np.sin(2 * u + 1)).astype(int)
    rows = (np.arange(size)[:, None] + shift) % size
    n = np.take_along_axis(n, rows, 0)
    return np.clip((np.argsort(np.argsort(n.ravel())) / n.size).reshape(n.shape) * 8, 0, 7).astype(int) * 36


def froth_tile(size=64, seed=71):
    """Tight bubbles for the first second of a splash or a hull going down. Same thresholds as foam_tile."""
    rng = np.random.default_rng(seed)
    pts = rng.uniform(0, size, (150, 2))
    radius = rng.uniform(.7, 1.5, 150)
    yy, xx = np.mgrid[0:size, 0:size] + .5
    d = np.sort([np.hypot((xx - px + size / 2) % size - size / 2, (yy - py + size / 2) % size - size / 2) / r for (px, py), r in zip(pts, radius)], 0)
    v = d[0] - d[1] * .55 + _wrap_blur(rng.random((size, size)), 5) * 14
    return np.clip((np.argsort(np.argsort(v.ravel())) / v.size).reshape(v.shape) * 8, 0, 7).astype(int) * 36


def foam_tile(size=64, seed=21):
    """Lace for shorelines, wakes and hulls: 0-255 thresholds, so foam thins into holes and threads as it fades."""
    rng = np.random.default_rng(seed)
    pts = rng.uniform(0, size, (58, 2))
    v, u = (np.mgrid[0:size, 0:size] + .5) * 2 * np.pi / size
    xx = u * size / (2 * np.pi) + 2.1 * np.sin(3 * v + 1) + 1.3 * np.sin(5 * v + 2 * u)
    yy = v * size / (2 * np.pi) + 2.3 * np.sin(3 * u) + 1.2 * np.sin(4 * u - 3 * v + 2)
    d = np.sort([np.hypot((xx - px + size / 2) % size - size / 2, (yy - py + size / 2) % size - size / 2) for px, py in pts], 0)
    lace = 1 - np.clip((d[1] - d[0]) / 5.5, 0, 1)
    lump = _wrap_blur(rng.random((size, size)), 3.2)
    lump = (lump - lump.min()) / np.ptp(lump)
    v = .66 * lace + .34 * lump
    return np.clip((np.argsort(np.argsort(v.ravel())) / v.size).reshape(v.shape) * 8, 0, 7).astype(int) * 36


def gust_tile(size=256, seed=5):
    """Broad patches of ruffled and calm water, stretched along the wind. 0-255."""
    n = np.random.default_rng(seed).random((size, size))
    n = ndimage.gaussian_filter(n, (12, 22), mode="wrap")
    return (np.argsort(np.argsort(n.ravel())) / n.size * 255).reshape(n.shape).astype(int)


def shoal_tile(width=270, height=1080, seed=12):
    """Depth of the open bank between chunks: broad shoals and one winding channel. Repeats down the sector."""
    y, x = np.mgrid[0:height, 0:width]
    rng = np.random.default_rng(seed)
    n = sum(k * ndimage.gaussian_filter(rng.random((height, width)), s, mode=("wrap", "reflect")) * s[0]
            for k, s in ((1, (34, 26)), (.4, (11, 13)), (.16, (4, 6))))
    n = (n - n.min()) / np.ptp(n)
    turn = 2 * np.pi * y / height
    stray = ndimage.gaussian_filter(rng.random((height, width)), (15, 12), mode=("wrap", "reflect"))
    stray = (stray - stray.mean()) / stray.std() * 17
    channel = np.exp(-((x - 158 - 40 * np.sin(turn) - 22 * np.sin(3 * turn + 1) - stray) / 40.0) ** 2)
    return np.clip(80 + 92 * (n - .45) - 42 * channel, 22, 132).astype(int)


def tiles():
    return dict(ripple=ripple_tile(), caustic=caustic_tile(), foam=foam_tile(), gust=gust_tile(), swell=swell_tile())


def sample(tile, x, y):
    h, w = tile.shape
    return tile[np.floor(y).astype(int) % h, np.floor(x).astype(int) % w]


def wake(size, bow, stern, half_beam, length=130, speed=1.0):
    """Foam strength and swell offset behind a hull that heads down the screen: two arms and a churned lane."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w] + .5
    dx, back = x - bow[0], bow[1] - y
    foam, swell = np.zeros((h, w)), np.zeros((h, w), int)
    fade = np.clip(1 - back / length, 0, 1)
    for side in (-1, 1):
        out = dx * side
        arm = 1.5 + np.clip(back, 0, None) ** .84 * .62
        off = out - arm
        wide = 2.0 + back * .034
        behind = back > 0
        rung = (back + out * .9 + 1.6 * np.sin(back * .19)) % 11
        foam = np.maximum(foam, behind * fade ** 1.7 * np.clip(1.5 - np.abs(off + (rung - 5) * .3) / wide, 0, 1) * (.75 + .5 * (rung < 6)))
        band = behind & (np.abs(off) < 1.5 + wide * .9) & (fade > .12)
        swell += (band & (rung > 5.5) & (rung < 7.4)) * -1
        swell += (band & (rung > 1) & (rung < 3.6)) * 1
    aft = stern[1] - y
    lane = half_beam * (.62 + np.clip(aft, 0, 80) * .007) + 1.5 * np.sin(aft * .21) + np.sin(aft * .47 + np.sign(dx))
    trail = np.clip(1 - aft / (length * .95), 0, 1)
    churn = (aft > -3) * trail ** 1.1 * np.clip(1.45 - np.abs(dx) / lane * 1.15, 0, 1)
    seam = (aft + np.abs(dx) * .8 + 2 * np.sin(aft * .3 + dx * .2)) % 8
    swell += ((aft > 6) & (np.abs(dx) < lane * (.5 + .6 * trail)) & (seam < 1 + 4.5 * trail) & (trail > .06)) * 1
    return np.maximum(foam, churn * .9) * speed, np.clip(swell, -1, 1)


def sea(depth, time=0.0, tile=None, seabed=None, foam=None, shadow=None, bright=None, scroll=0, calm=None):
    """depth HxW 0-255 (land = 256+). foam: 0-1 strength from wakes. shadow: steps down. bright: steps up."""
    t = tile or tiles()
    h, w = depth.shape
    y, x = np.mgrid[0:h, 0:w].astype(float)
    wy = y - scroll
    a = sample(t["ripple"], x - DRIFT_A[0] * time, wy - DRIFT_A[1] * time)
    b = sample(t["ripple"].T[::-1, ::-1].T, x - DRIFT_B[0] * time + 37, wy - DRIFT_B[1] * time + 51)
    gust = sample(t["gust"], x - 12 * time, wy - 5 * time)
    wobble = np.round(np.sin(wy * .21 + time * 1.3 + np.sin(x * .07) * 1.4) * 1.2)

    ragged = depth + a * 9 + wobble * 3
    step = np.digitize(np.where(depth > 0, ragged, depth), DEPTH_STEPS)
    deep = depth < 150
    lift = np.where(gust > 105, a, np.where(np.abs(a) > 1, np.sign(a), 0))
    lift = np.where((gust > 175) & (a == 0), b.clip(-1, 1), lift)
    lift = np.where(deep, lift, np.where(depth < 214, lift.clip(-1, 1) * (gust > 95), 0))
    roll = sample(t["swell"], x - DRIFT_SWELL[0] * time, wy - DRIFT_SWELL[1] * time)
    open_sea = (depth < 96) & (roll != 0)
    lift = np.where(open_sea, np.sign(roll) + (roll == 3), lift)
    if calm is not None:
        lift = np.where(calm, 0, lift)
    step = step + lift
    net = sample(t["caustic"], x + np.round(np.sin(wy * .13 + time)) - 2 * time, wy + np.round(np.sin(x * .11 + time * .8)))
    step = step + ((net > 0) & (depth > 158) & (depth < 246)) * 1
    step = np.clip(step, 0, 7)

    out = np.zeros((h, w, 3), np.uint8)
    ramp = np.array(palette.RAMPS["water"], np.uint8)
    if shadow is not None:
        step = np.clip(step - shadow, 0, 7)
    if bright is not None:
        step = np.clip(step + bright, 0, 7)
    out[:] = ramp[step]
    if seabed is not None:
        sx = np.clip(x + wobble * (depth < 225), 0, w - 1).astype(int)
        bed = seabed[y.astype(int), sx]
        show = (bed[..., 3] > 0) & (lift <= 0) & (net == 0)
        out[show] = bed[show][:, :3]
        if shadow is not None:
            for yy, xx in zip(*np.nonzero(show & (shadow > 0))):
                out[yy, xx] = palette.darker(out[yy, xx], 1)

    lace = sample(t["foam"], x - DRIFT_FOAM[0] * time, wy - DRIFT_FOAM[1] * time)
    foamy = palette.RAMPS["foam"]
    gy, gx = np.gradient(ndimage.gaussian_filter(depth.astype(float), 3))
    exposed = np.clip(.55 + (gx * WIND[0] + gy * WIND[1]) * .16, .12, 1)
    set_ = .5 + .5 * np.sin(time * .9 + x * .05 + wy * .03)
    near = (255 - depth) / 4
    edge = near < .5 + 2.6 * exposed * (.5 + .5 * set_)
    front = 3.2 + 3.4 * exposed + 1.6 * set_
    second = (np.abs(near - front) < .55 + .5 * exposed) & (lace > 215 - 170 * exposed)
    trail = (near < front) & (lace > 262 - 100 * exposed)
    wet = depth <= 255
    out[second & wet] = foamy[0]
    out[trail & wet] = foamy[1]
    out[edge & wet & (lace > 150 - 150 * exposed)] = foamy[2]
    if foam is not None:
        for cut, colour in ((.2, 0), (.5, 1), (.86, 2)):
            out[wet & (foam * 1.25 > cut + (1 - lace / 255) * .7)] = foamy[colour]
    glint = (a == 2) & (gust > 214) & deep & (sample(t["foam"], x * 1.0 + 9, wy) > 170)
    out[glint & wet & ((shadow if shadow is not None else 0) == 0)] = foamy[0]
    return out
