"""Moored sea mine: a wet black iron ball bristling with bone-tipped horns, a lamp on its crown, awash to a third of
its height. Four frames of rise and fall with a slow lamp, four more with it flashing when the fuse runs down."""
import numpy as np

import forge

from craft import monsoon

SIZE = (21, 21)
CENTRE = (10, 10)
SEA_ROW = 14
RADIUS = 6.5
HORNS = 6


def ball(r, cx, cy):
    """The iron sphere, lit as a whole: four plane steps and one hard wet spark."""
    for y in range(cy - 7, cy + 8):
        for x in range(cx - 7, cx + 8):
            u, v = (x - cx) / RADIUS, (y - cy) / RADIUS
            if u * u + v * v > 1.02:
                continue
            dot = np.dot((u, v, np.sqrt(max(0, 1 - u * u - v * v))), forge.LIGHT)
            monsoon.paint(r, x, y, "5" if dot > .86 else "4" if dot > .6 else "3" if dot > .2 else "2" if dot > -.2 else "1")


def blank():
    w, h = SIZE
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.zeros((h, w)), np.full((h, w), "", object))


def horn(r, cx, cy, angle):
    """A short Hertz horn: a thick iron boss carrying a lead cap, two pixels wide so it keeps its mass."""
    ux, uy = np.sin(angle), -np.cos(angle)
    lit = ux + uy < .1
    for reach, keys in ((6.2, "43"), (7.3, "54"), (8.5, "wt")):
        x, y = cx + ux * reach, cy + uy * reach
        for n, side in enumerate((-.55, .55)):
            key = keys[n] if lit else {"5": "3", "4": "2", "3": "2", "w": "g", "t": "u"}[keys[n]]
            monsoon.paint(r, int(round(x - uy * side)), int(round(y + ux * side)), key)


def frame(k, armed):
    r = blank()
    lift = (0, -1, -1, 0)[k]
    cx, cy = CENTRE[0], CENTRE[1] + lift
    ball(r, cx, cy)
    for n in range(HORNS):
        horn(r, cx, cy, n * 2 * np.pi / HORNS + .12 * (k in (1, 2)))
    monsoon.paint(r, cx - 3, cy - 4, "6")
    monsoon.paint(r, cx - 4, cy - 3, "6")
    # a painted hazard band round the belt, rust where it meets the sea
    for dx in range(-6, 7):
        y = cy + 1 + (abs(dx) < 5) + (abs(dx) < 2)
        monsoon.paint(r, cx + dx, y, "P" if dx < -3 else "O" if dx < 3 else "o")
        monsoon.paint(r, cx + dx, y + 1, "o" if dx < 3 else "k", "hull")
    for dx, key in ((-5, "o"), (-4, "k"), (1, "k"), (4, "o"), (5, "k")):
        monsoon.paint(r, cx + dx, SEA_ROW - 1 + (dx == 1), key)
    # the lamp on the crown
    on = (k % 2 == 0) if armed else k == 0
    monsoon.stamp(r, (cx - 2, cy - 5), [".000.", "01110", "01110", ".000."], only="solid")
    if on:
        monsoon.stamp(r, (cx - 1, cy - 4), ["SSR", "SRr"] if armed else ["SRr", "Rrr"], layer="glow")
    else:
        monsoon.stamp(r, (cx - 1, cy - 4), ["rrq", "rqq"], layer="glow")
    # everything under the sea line is left to the water
    r.ramp[SEA_ROW + 3:] = ""
    r.layer[SEA_ROW + 3:] = ""
    wet = (np.arange(SIZE[1])[:, None] >= SEA_ROW) & (r.ramp != "")
    r.part[r.ramp != ""] = "ball"
    r.part[wet] = "keel"
    r.level[wet & (r.ramp == "gunmetal")] = np.maximum(r.level[wet & (r.ramp == "gunmetal")] - 1, 0)
    return r


def model():
    return forge.Model()


def frames():
    return [frame(k, False) for k in range(4)] + [frame(k, True) for k in range(4)]
