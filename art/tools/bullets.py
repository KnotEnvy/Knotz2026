"""The one enemy shot that no sector draws for itself: magenta, a double ring round a white heart, told from the others by its form."""
import numpy as np

import palette
from palette import rgb

RAMP = "orchid"
INKS = {"k": ("steel", 0), "W": ("ivory", 5), **{str(step): (RAMP, step) for step in range(5)}}
RING = ["""
...kkk...
.kk333kk.
.k31113k.
k31WWW13k
k31WWW13k
k31WWW13k
.k31113k.
.kk333kk.
...kkk...
""", """
...kkk...
.kk444kk.
.k41114k.
k41WWW14k
k41WWW14k
k41WWW14k
.k41114k.
.kk444kk.
...kkk...
"""]


def drawn(rows):
    rows = rows.strip("\n").splitlines()
    out = np.zeros((len(rows), len(rows[0]), 4), np.uint8)
    for y, row in enumerate(rows):
        assert len(row) == len(rows[0]), row
        for x, ch in enumerate(row):
            if ch in INKS:
                out[y, x] = (*rgb(*INKS[ch]), 255)
    return out


def jobs(plain):
    colours = [(f"{ramp} {i}", c) for ramp in ("steel", RAMP, "ivory") for i, c in enumerate(palette.RAMPS[ramp])]
    return {"bullets": lambda: plain("fx/bullet_magenta", [drawn(rows) for rows in RING], [120, 120], [("fly", 0, 1)], "glow", colours=colours)}
