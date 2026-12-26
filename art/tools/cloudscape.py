"""Sector 5's sky as one picture 7,680 rows long, cut into lengths for the game: the deck placed by hand in cumulus, the folds of its great masses lit from inside, the breath of the stacks and the sea far below."""
import numpy as np

import cumulus
from brush import Mass, Sheet, curve, leaning, tidy

WIDE, TALL, STRIPS, FOOT = cumulus.WIDE, cumulus.TALL, 8, cumulus.FOOT
RAMPS = ("gilt", "rosy", "plum", "soot", "high", "kiln")
HEARTS = cumulus.HEARTS


def picture():
    """Tone, ramp, height, and the tones of the great masses alone. Ramps: 0 gilt, 1 rose, 2 plum, 3 soot, 4 high evening, 5 forge light."""
    tone, ramp, top, masses = cumulus.whole()
    height = np.where(top < 0, .12, np.clip(.22 + .78 * (np.clip(top, 0, 110) / 110) ** .7, .22, 1))
    return tone, ramp, np.where(tone >= 0, height, 0), masses


def lighted(high, solid, cuts=(-1.2, -.4, .14, .5, 1.1)):
    """Tone of every cell under the one sun."""
    return np.clip(tidy(np.digitize(leaning(np.where(solid, high, 0.0), .8), cuts) + 1, solid, 9), 0, 7)


def strips():
    """The picture cut into lengths and laid side by side, the first length leftmost; and the hearts of the thunderheads lit from inside."""
    tone, ramp, height, boiling = picture()
    cut = lambda v: np.concatenate(np.split(v, STRIPS)[::-1], 1)
    return [cut(v) for v in (tone, ramp, height)], [kindled(boiling, *heart) for heart in HEARTS]


def kindled(masses, x, y, r, half=48):
    """Lightning behind the cloud: first in the folds at the core alone, then out of every fold near, catching the flank beside it."""
    row, col = TALL - FOOT - y, x + 17
    near = np.full((2 * half + 1, 2 * half + 1), -1)
    left, right = max(0, col - half), min(WIDE, col + half + 1)
    near[:, left - col + half:right - col + half] = masses[row - half:row + half + 1, left:right]
    v, u = np.mgrid[-half:half + 1, -half:half + 1]
    d = np.hypot(u, v) / r
    fold, flank = near == 0, near == 1
    wall = lambda far: flank & np.any([cumulus.moved(fold, k, round(k * .3)) for k in range(1, far + 1)], 0)
    core = np.where(fold & (d < .62), 3, np.where(wall(3) & (d < .5), 1, -1))
    full = np.where(fold & (d < 1.05), 2, np.where(wall(5) & (d < .9), 1, np.where(wall(13) & (d < .8), 0, -1)))
    return core, full


def steam(seed, frame, frames=10, size=(37, 37)):
    """One breath from a stack: a tight knot that swells, turns over, opens in the middle and is gone."""
    w, h = size
    u, rng = (frame + .5) / frames, np.random.default_rng(seed)
    m = Mass(Sheet(w, h, -(w // 2)), seed)
    for k in range(7):
        a, r = rng.uniform(0, 2 * np.pi), (3 + 7 * u ** .7) * rng.uniform(.5, 1) * (1 if u < .55 else 1 - (u - .55) * 1.7)
        out = 9 * u ** .6 * rng.uniform(.4, 1.1)
        if r > .8:
            m.dome(np.cos(a + u) * out, h / 2 + np.sin(a + u) * out * .8, r, r * 1.1, .92, 1.4, 3)
    solid = m.high > .7
    tone = lighted(m.high, solid)
    hole = u > .5
    if hole:
        v, x = np.mgrid[-(h // 2):h // 2 + 1, -(w // 2):w // 2 + 1]
        solid &= np.hypot(x - 1, v - 1) > (u - .5) * 15 + 2 * np.sin(np.arctan2(v, x) * 3 + seed)
    return np.where(solid, np.clip(tone + 1, 2, 7), -1)


def abyss():
    """The sea from the height of the storm: ranks of swell, short bright strokes on the backs of the nearest."""
    s, rng = Sheet(320, 640), np.random.default_rng(6)
    tone, calm = np.where(s.drift(3, 3, 5, 1) > .56, 0, 1), s.drift(8, 4, 7, 1)
    for y in range(0, 640, 8):
        x = rng.uniform(0, 20)
        while x < 320:
            long_ = rng.uniform(7, 26)
            line = curve([(x, y + .22 * x), (x + long_ * .5, y + .22 * x + long_ * .11 + 1.6), (x + long_, y + .22 * (x + long_))], 1)
            bright = calm[s.cell(np.array([x]), np.array([y + .22 * x]))][0]
            tone[s.stroke(line, 1)] = 3 if bright > .66 and long_ > 15 else 2
            x += long_ + rng.uniform(5, 22) * (1.6 - bright)
    return tone
