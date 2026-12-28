"""The offing: open water south of the first atoll, where our own ship waits at first light. Its tones run on from the chart's first row."""
import numpy as np
from scipy import ndimage

import aseio
import palette
from chart import EDGE
from palette import ART

COLOURS = [(f"{r} {i}", c) for r, cols in palette.SECTOR1.items() for i, c in enumerate(cols)]
LONG, HALF = 540, 143
OPEN, FALL, SWELL, SLANT = 5.5, 1.3, 1.7, .8


def rolling(shape, cell, seed, long=2.2, lie=-38):
    """0..1 value noise in soft masses that lie along the lagoon's own grain, down from the north-east."""
    rng = np.random.default_rng(seed)
    rows, cols = np.mgrid[0:shape[0], 0:shape[1]].astype(float)
    a = np.radians(lie)
    u, v = (cols * np.cos(a) + rows * np.sin(a)) / (cell * long), (rows * np.cos(a) - cols * np.sin(a)) / cell
    u, v = u - u.min() + 1, v - v.min() + 1
    grid = rng.random((int(v.max()) + 3, int(u.max()) + 3))
    return ndimage.map_coordinates(grid, [v, u], order=2, mode="nearest")


def tones():
    """Every row below the chart's first, top row nearest to it: the shore's tones run out along the grain and let go
    into the open sea's own slow masses, which darken as the bottom falls away."""
    first = np.concatenate([aseio.read(ART / f"world/shallows_00{side}.aseprite", "chart")[0][-1, :, 0] for side in "we"]).astype(float)
    shore = ndimage.gaussian_filter1d((255 - first) // 8, 2.5, mode="nearest")
    shape = (LONG, 2 * HALF)
    rows, cols = np.mgrid[0:LONG, 0:2 * HALF].astype(float)
    carried = np.interp(cols + rows * SLANT, np.arange(2 * HALF), shore)
    sea = OPEN - FALL * rows / LONG + SWELL * (rolling(shape, 46, 11) - .5) + .8 * (rolling(shape, 19, 12) - .5)
    hold = np.clip(1 - (rows + .5) / (34 + 60 * rolling(shape, 30, 13)), 0, 1) ** 1.4
    return np.clip(np.round(carried * hold + sea * (1 - hold)), 1, 8).astype(int)


def pieces():
    return [dict(chunk=f"shallows_offing_{side}", x=c0 + HALF // 2 - EDGE, y=-LONG // 2) for side, c0 in (("w", 0), ("e", HALF))]


def tiles():
    tone = tones()
    chart = np.dstack([255 - tone * 8, np.full(tone.shape, 255), np.full(tone.shape, 255), np.full(tone.shape, 255)]).astype(np.uint8)
    empty = np.zeros((LONG, HALF, 4), np.uint8)
    for k, side in enumerate("we"):
        aseio.write(ART / f"world/shallows_offing_{side}.aseprite", (HALF, LONG), [("chart", [chart[:, k * HALF:(k + 1) * HALF]]), ("ground", [empty])],
                    [100], (), (), COLOURS, hidden=("chart",))


JOBS = {"world/offing": tiles}
