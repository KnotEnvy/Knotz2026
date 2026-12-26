"""Smoke and steam drawn as billows: round masses of gas lit from the upper left, in a few flat tones, that swell, roll and come apart."""
import numpy as np

LIGHT = np.array((-.58, -.66, .48))
STEPS = (-.3, .2, .66)


def tones(balls, w, h, steps=STEPS, lean=1):
    """balls: (x, y, radius). Gives each pixel 0 (deep) to 3 (lit), or -1 where there is no gas. lean: 1 puts the billows lower and further right in front, so each shows its lit crown; -1 puts them behind, so each shows its shaded side."""
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    top = np.full((h, w), -1e9)
    out = np.full((h, w), -1)
    owner = np.full((h, w), -1)
    for n, (x, y, r) in enumerate(balls):
        if r < 1.25:
            continue
        dx, dy = xx - x, yy - y
        d2 = dx * dx + dy * dy
        here = d2 < r * r
        nz = np.sqrt(np.clip(1 - d2 / (r * r), 0, 1))
        height = (x + y) * .35 * lean + nz * r
        facing = (dx * LIGHT[0] + dy * LIGHT[1]) / r + nz * LIGHT[2]
        win = here & (height > top)
        top[win] = height[win]
        owner[win] = n
        out[win] = np.digitize(facing, steps)[win]
    for reach in (1, 2):
        front, lies = np.roll(owner, (-reach * lean, -reach * lean), (0, 1)), np.roll(top, (-reach * lean, -reach * lean), (0, 1))
        under = (owner >= 0) & (front >= 0) & (front != owner) & (lies > top + .5)
        out[under] = np.maximum(out[under] - 1, 0) if reach == 1 else np.minimum(out[under], 2)
    return tidy(out)


def tidy(grid):
    """No single pixels of a tone standing alone: each takes the tone most of its neighbours have."""
    for _ in range(2):
        same = sum((np.roll(grid, s, a) == grid) for a in (0, 1) for s in (-1, 1))
        lone = (grid >= 0) & (same == 0)
        if not lone.any():
            break
        around = np.stack([np.roll(grid, s, a) for a in (0, 1) for s in (-1, 1)])
        for y, x in zip(*np.nonzero(lone)):
            near = around[:, y, x]
            near = near[near >= 0]
            grid[y, x] = np.bincount(near).argmax() if len(near) else -1
    return grid


def paint(grid, colours):
    """colours: four RGB from deep to lit."""
    img = np.zeros((*grid.shape, 4), np.uint8)
    for tone, rgb in enumerate(colours):
        img[grid == tone] = (*rgb, 255)
    return img


def puff(size, pivot, frames, seed, lobes=5, reach=4.5, spread=3.2, rise=5.0, wind=2.5, curl=.9, part=.45):
    """A breath of gas over its life: lobes leave the pivot together, swell as they climb, roll about each other and shrink one after another so the edge opens and curls away.
    Gives the list of ball sets, one per frame."""
    rng = np.random.default_rng(seed)
    w, h = size
    px, py = pivot
    born = [(rng.uniform(0, 2 * np.pi), rng.uniform(.25, 1), rng.uniform(.6, 1), rng.uniform(0, .35), rng.uniform(-1, 1)) for _ in range(lobes)]
    born[0] = (born[0][0], 0, 1, 0, born[0][4])
    out = []
    for n in range(frames):
        t = (n + 1) / frames
        swell = 1 - (1 - min(1, t / .4)) ** 2
        balls = []
        for a, far, big, late, spin in born:
            fade = np.clip((t - part - late * .5) / (1 - part - late * .5 + 1e-6), 0, 1)
            angle = a + curl * spin * t * 2
            out_by = spread * far * (.35 + .9 * t)
            x = px + np.cos(angle) * out_by + wind * t * (.4 + far)
            y = py + np.sin(angle) * out_by * .8 - rise * t * (.6 + .5 * far)
            balls.append((x, y, reach * big * swell * (1 - fade) ** .8))
        out.append(balls)
    return out
