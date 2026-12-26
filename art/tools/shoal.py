"""The bottom near a shore, where the water is shallow enough to see it: flat shelves that step down from the land, each
with an edge that wanders and is chipped, and nothing drawn on them that the eye could take for a pattern."""
import numpy as np


def scatter(a, b=0):
    v = np.sin(np.asarray(a, float) * 127.1 + np.asarray(b, float) * 311.7) * 43758.5453
    return v - np.floor(v)


def wander(x, y, salt=0):
    """-1..1, slow, the same every time."""
    s = salt * 1.7
    return (np.sin(x / 23 + s) * np.sin(y / 31 + s * 2) + .6 * np.sin(x / 11 - y / 17 + s * 3) + .4 * np.sin(x / 7 + y / 9 + s * 5)) / 1.6


def shelves(away, x, y, salt=0, steps=(5, 11, 19, 30), reach=13.0):
    """How many shelves up from the deep a place lies, by how far it is from the land."""
    out = away + wander(x, y, salt) * reach + (scatter(np.floor(x / 4), np.floor(y / 3) + salt) - .5) * 2.4
    return sum((out < s).astype(int) for s in steps)
