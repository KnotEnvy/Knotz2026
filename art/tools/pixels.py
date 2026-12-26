"""Small sprites placed pixel by pixel. Each character is a palette colour from KEY."""
import numpy as np

from palette import rgb

KEY = {
    "k": ("danger", 0), "m": ("danger", 1), "p": ("danger", 2), "q": ("danger", 3), "W": ("danger", 4),
    "w": ("ivory", 5), "i": ("ivory", 4), "t": ("ivory", 3), "g": ("ivory", 2), "u": ("ivory", 1), "v": ("ivory", 0),
    "Y": ("amber", 4), "y": ("amber", 3), "o": ("amber", 2), "r": ("amber", 1), "d": ("amber", 0),
    "n": ("slate", 0), "N": ("slate", 1), "b": ("slate", 2), "B": ("slate", 3), "c": ("slate", 4),
    "1": ("fire", 1), "2": ("fire", 2), "3": ("fire", 3), "4": ("fire", 4), "5": ("fire", 5), "6": ("fire", 6),
}


def grid(text, size=None):
    rows = [r for r in text.strip("\n").splitlines()]
    w = max(map(len, rows))
    out = np.zeros((len(rows), w, 4), np.uint8)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in KEY:
                out[y, x] = (*rgb(*KEY[ch]), 255)
    return out
