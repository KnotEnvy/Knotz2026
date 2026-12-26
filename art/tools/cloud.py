"""Cumulus built from billows on billows, lit by one low sun and settled on a few flat tones."""
import numpy as np
from scipy import ndimage

import palette

SUN = np.array([-.74, -.52, .36])
SUN /= np.linalg.norm(SUN)
SIDE = np.array([-.8, .16, .58])
SIDE /= np.linalg.norm(SIDE)
LEAN = .75


class Billows:
    """A heap of spheres, each remembering the great form it belongs to. x right, y south, z up."""

    def __init__(self, seed):
        self.rng = np.random.default_rng(seed)
        self.balls = []

    def ball(self, x, y, z, r, home=None):
        self.balls.append((x, y, z, r, *(home or (x, y, z, r))))

    def swell(self, x, y, z, r, depth=3, squash=1.0, home=None, buds=13):
        """One billow and the smaller ones crowding its upper half."""
        rng, home = self.rng, home or (x, y, z, r)
        self.ball(x, y, z, r, home)
        if not depth or r < 2.6:
            return
        for _ in range(int(buds * rng.uniform(.8, 1.25))):
            a, up = rng.uniform(0, 2 * np.pi), rng.uniform(-.12, .9) ** 1.0 if rng.random() < .8 else rng.uniform(-.3, .2)
            out = np.sqrt(max(0, 1 - up * up))
            size = r * rng.uniform(.3, .52)
            self.swell(x + np.cos(a) * out * r * .86, y + np.sin(a) * out * r * .86, z + up * r * .86 * squash, size, depth - 1, squash, home, max(5, buds - 4))


def cast(balls, size, right, down, toward, wrap=None, lit=None):
    """Depth buffer of the heap seen along one axis: nearest depth, unit normal and owner per pixel."""
    w, h = size
    near, normal, form = np.full((h, w), -1e9), np.zeros((h, w, 3)), np.zeros((h, w, 3))
    order = np.argsort([-(b[3]) for b in balls])
    for n in order:
        x, y, z, r, hx, hy, hz, hr = balls[n]
        p = np.array([x, y, z])
        cx, cy, cz = p @ right, p @ down, p @ toward
        x0, x1, y0, y1 = int(np.floor(cx - r)), int(np.ceil(cx + r)) + 1, int(np.floor(cy - r)), int(np.ceil(cy + r)) + 1
        if not wrap:
            x0, y0, x1, y1 = max(0, x0), max(0, y0), min(w, x1), min(h, y1)
            if x0 >= x1 or y0 >= y1:
                continue
        xs, ys = np.arange(x0, x1), np.arange(y0, y1)
        dx, dy = (xs + .5 - cx)[None] / r, (ys + .5 - cy)[:, None] / r
        d = dx * dx + dy * dy
        inside = d < 1
        up = np.sqrt(np.where(inside, 1 - d, 0))
        depth = np.where(inside, cz + up * r, -1e9)
        at = np.ix_(ys % h, xs % w) if wrap else np.ix_(ys, xs)
        won = depth > near[at]
        if not won.any():
            continue
        near[at] = np.where(won, depth, near[at])
        if lit is None:
            world = dx[..., None] * right + dy[..., None] * down + up[..., None] * toward
            normal[at] = np.where(won[..., None], world, normal[at])
            place = p + world * r - np.array([hx, hy, hz])
            form[at] = np.where(won[..., None], place / hr, form[at])
    return near, normal, form


def basis(lean):
    c, s = np.cos(lean), np.sin(lean)
    return np.array([1., 0, 0]), np.array([0, c, -s]), np.array([0, s, c])


def shade(heap, size, lean=0.0, wrap=False, tones=9, body=.6, reach=26, shift=(0, 0), sun=SUN, floor=.19, foot=None, gain=.78):
    """Tone (0 dark to tones-1 lit), depth toward the eye and coverage of a heap."""
    right, down, toward = basis(lean)
    w, h = size
    balls = [(x, y, z, r, hx, hy, hz, hr) for x, y, z, r, hx, hy, hz, hr in heap.balls]
    if shift != (0, 0):
        move = right * shift[0] + down * shift[1]
        balls = [(b[0] + move[0], b[1] + move[1], b[2] + move[2], b[3], b[4] + move[0], b[5] + move[1], b[6] + move[2], b[7]) for b in balls]
    near, normal, form = cast(balls, size, right, down, toward, wrap)
    solid = near > -1e8
    length = np.maximum(np.linalg.norm(form, axis=2, keepdims=True), 1e-6)
    grand = form / length
    turn = normal * (1 - body) + grand * body
    turn /= np.maximum(np.linalg.norm(turn, axis=2, keepdims=True), 1e-6)
    light = turn @ sun
    sx, sy, sz = sun @ right, sun @ down, sun @ toward
    dark = np.zeros((h, w))
    ys, xs = np.mgrid[0:h, 0:w]
    for k in np.arange(3, reach * 3, 2.0):
        ax, ay = np.round(xs + sx * k).astype(int), np.round(ys + sy * k).astype(int)
        if wrap:
            ahead = near[ay % h, ax % w]
        else:
            ok = (ax >= 0) & (ay >= 0) & (ax < w) & (ay < h)
            ahead = np.where(ok, near[np.clip(ay, 0, h - 1), np.clip(ax, 0, w - 1)], -1e9)
        dark = np.maximum(dark, np.clip((ahead - near - sz * k - 1.5) / 5, 0, 1))
    sky = np.array([-.42, -.3, .86]) if foot is None else np.array([-.8, .1, .6])
    value = floor + .24 * np.clip(turn @ sky, 0, 1) ** 1.5 + (1 - dark) * np.clip(light - .12, 0, 1) ** 1.3 * gain
    rng, mode = np.random.default_rng(len(balls)), "grid-wrap" if wrap else "nearest"
    value += .035 * ripple(rng, size, 11, wrap) + .03 * ripple(rng, size, 5, wrap)
    push = [ys + 2.4 * ripple(rng, size, 23, wrap) + .8 * ripple(rng, size, 7, wrap), xs + 2.4 * ripple(rng, size, 23, wrap) + .8 * ripple(rng, size, 7, wrap)]
    value, near = (ndimage.map_coordinates(v, push, order=0, mode=mode, cval=-1e9) for v in (value, near))
    solid = near > -1e8
    if foot:
        sunk = np.clip((ys - foot[0]) / foot[1], 0, 1)
        value = value * (1 - .7 * sunk) + .27 * .7 * sunk
    level = np.clip(np.floor(value * tones), 0, tones - 1).astype(int)
    for _ in range(2):
        level = settle(level, solid, tones, wrap)
    return level, near, solid


def ripple(rng, size, cell, wrap):
    """Smooth noise around zero, seamless when the picture is."""
    w, h = size
    grid = rng.uniform(-1, 1, (max(2, round(h / cell)), max(2, round(w / cell))))
    pad = np.pad(grid, 3, "wrap" if wrap else "edge")
    ys, xs = np.mgrid[0:h, 0:w]
    return ndimage.map_coordinates(pad, [ys / h * grid.shape[0] + 3, xs / w * grid.shape[1] + 3], order=3)


def settle(level, solid, tones, wrap):
    """Give lone pixels the tone their neighbours agree on."""
    mode = "wrap" if wrap else "nearest"
    votes = np.stack([ndimage.uniform_filter(((level == k) & solid).astype(float), 3, mode=mode) * 9 for k in range(tones)])
    own = np.take_along_axis(votes, level[None], 0)[0]
    return np.where(own < 3.5, votes.argmax(0), level)


def ink(level, solid, ramp):
    out = np.zeros((*level.shape, 4), np.uint8)
    for k in range(len(palette.RAMPS[ramp])):
        out[solid & (level == k)] = (*palette.rgb(ramp, k), 255)
    return out


def scatter(rng, w, h, gap, tries=4000):
    """Points spread evenly on a torus."""
    out = []
    for _ in range(tries):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        if all(np.hypot((x - a + w / 2) % w - w / 2, (y - b + h / 2) % h - h / 2) > gap for a, b in out):
            out.append((x, y))
    return out


def deck(w, h, seed, sizes, gap, squash=1, tones=9, body=.6, sink=.62):
    """A seamless sheet of cumulus seen from above, with its height."""
    heap = Billows(seed)
    rng = heap.rng
    for x, y in scatter(rng, w, h, gap):
        r = rng.choice(sizes) * rng.uniform(.85, 1.15)
        heap.swell(x, y, -r * sink, r, 3, squash)
    level, near, solid = shade(heap, (w, h), 0, True, tones, body)
    level[~solid] = 1
    return level, near, solid


def tower(seed, width, height, lean_x=0.0, crown=1.35, size=None, skirt=True):
    """A turret of cumulus climbing out of the deck: a broad ragged foot, a waist, a boiling crown."""
    heap = Billows(seed)
    rng, r0 = heap.rng, width / 2
    z, steps = 0.0, int(height / (r0 * .42)) + 1
    for k in range(steps):
        t = k / max(1, steps - 1)
        reach = r0 * (1.05 - .5 * np.sin(np.pi * min(1, t * 1.25)) * .8 + (crown - .95) * max(0, t - .6) / .4 * .5)
        for _ in range(3 if t > .55 else 2):
            a, d = rng.uniform(0, 2 * np.pi), rng.uniform(.1, .5) * reach
            r = reach * rng.uniform(.52, .74)
            heap.swell(lean_x * t + np.cos(a) * d, np.sin(a) * d * .8, t * height + rng.uniform(-.1, .1) * r0, r, 3, 1, buds=12)
    if skirt:
        for k in range(11):
            a, d = 2 * np.pi * k / 11 + rng.uniform(-.2, .2), r0 * rng.uniform(.8, 1.25)
            r = r0 * rng.uniform(.26, .44)
            heap.swell(np.cos(a) * d, np.sin(a) * d * .75, -r * .5, r, 2, 1)
    return heap


def anvil(seed, rx, ry):
    """The top of a dead-ripe thunderhead from above: one dome still boiling through a sheet combed out by the high wind."""
    heap = Billows(seed)
    rng = heap.rng
    for _ in range(9):
        a, d = rng.uniform(0, 2 * np.pi), rng.uniform(0, .5) * rx * .5
        heap.swell(-rx * .2 + np.cos(a) * d, -ry * .2 + np.sin(a) * d * .8, 26 + rng.uniform(-6, 10), rx * rng.uniform(.16, .27), 3, 1)
    return heap


def fleece(x, y, seed, w, h):
    """Smooth value noise on a torus, 0 to 1, for coordinates already scaled to whole cells."""
    rng = np.random.default_rng(seed)
    grid = rng.random((h, w))
    return ndimage.map_coordinates(np.pad(grid, 3, "wrap"), [np.mod(y, h) + 3, np.mod(x, w) + 3], order=3)


def spread(seed, rx, ry, size, at):
    """The anvil itself: vapour combed outward from the dome, bright where it faces the sun, frayed to strands at its edge."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w] + .5
    dx, dy = (x - at[0]) / rx, (y - at[1]) / ry
    r, a = np.hypot(dx, dy) + 1e-6, np.arctan2(dy, dx) / (2 * np.pi)
    sway = a + .012 * np.sin(r * 5 + seed)
    strand = fleece(sway * 90, r * 2.2, seed, 90, 9) * .5 + fleece(sway * 210, r * 3.4, seed + 1, 210, 13) * .5
    round_ = fleece(a * 7, r * 0 + .5, seed + 2, 7, 4)
    edge = .74 + .12 * round_ + .2 * np.clip(fleece(sway * 150, r * 0 + 1.5, seed + 3, 150, 4), 0, 1) ** 1.6
    solid = (r < edge) & ~((r > edge - .22) & (strand < .36))
    face = -(dx * .74 + dy * .52) / np.maximum(r, .25)
    value = .43 + .13 * face * np.clip(r * 1.4, 0, 1) + (strand - .5) * .42 * np.clip(r * 1.5, .25, 1) + .12 * (r > edge - .09)
    value -= .16 * np.clip(1 - np.hypot(dx - .16, dy - .14) / .42, 0, 1)
    level = np.clip(np.floor(value * 9), 1, 7).astype(int)
    for _ in range(2):
        level = settle(level, solid, 9, False)
    return level, solid


def scud(w, h, seed):
    """Torn low cloud racing between us and the deck."""
    y, x = np.mgrid[0:h, 0:w] + .5
    lean = x / w * 3 - y / h * 3
    bank = fleece(lean, y / h * 9, seed, 3, 9)
    torn = fleece(x / w * 11 - y / h * 11, y / h * 40, seed + 1, 11, 40)
    fine = fleece(x / w * 34 - y / h * 34, y / h * 96, seed + 2, 34, 96)
    return np.clip(bank * .62 + torn * .27 + fine * .13, 0, 1)


def ocean_floor(w, h, seed):
    """The sea a long way down: slow swell in broad bands and here and there a crest."""
    y, x = np.mgrid[0:h, 0:w] + .5
    swell = fleece(x / w * 7 + y / h * 2, y / h * 14 - x / w * 2, seed, 7, 14) * .7 + fleece(x / w * 16, y / h * 34, seed + 1, 16, 34) * .3
    chop = fleece(x / w * 80, y / h * 160, seed + 2, 80, 160)
    level = np.clip(np.floor(swell * 4.2 - .6), 0, 3).astype(int)
    level[(chop > .92) & (swell > .56)] = 4
    return level
