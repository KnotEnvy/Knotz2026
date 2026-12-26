"""The slant everything in the sky is seen at, drawings turned to colour, and slow noise."""
import numpy as np
from scipy import ndimage

import palette

LEAN = .75


def ink(level, solid, ramp):
    out = np.zeros((*level.shape, 4), np.uint8)
    for k in range(len(palette.RAMPS[ramp])):
        out[solid & (level == k)] = (*palette.rgb(ramp, k), 255)
    return out


def fleece(x, y, seed, w, h):
    """Smooth value noise on a torus, 0 to 1, for coordinates already scaled to whole cells."""
    rng = np.random.default_rng(seed)
    grid = rng.random((h, w))
    return ndimage.map_coordinates(np.pad(grid, 3, "wrap"), [np.mod(y, h) + 3, np.mod(x, w) + 3], order=3)
