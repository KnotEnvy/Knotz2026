"""What is left when a gun house is shot off its seat: the torn lip of the ring, a burnt well, sheared barrel roots and
two embers. Frame 0 fits the destroyer's seats, frame 1 the cruiser's."""
import numpy as np

import forge

from craft import monsoon, navy

SIZE = (27, 27)
CENTRE = (13, 13)
RADII = (8, 9.5)


def blank():
    w, h = SIZE
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.zeros((h, w)), np.full((h, w), "", object))


def frame(radius, seed):
    r = blank()
    rng = np.random.default_rng(seed)
    cx, cy = CENTRE
    monsoon.mount(r, CENTRE, radius)
    # the well is burnt out
    monsoon.disc(r, CENTRE, radius - 2.2, lambda t, d: "x" if d > radius - 3.4 else "0", layer="damage")
    # the ring is bitten through in two places
    for a0 in (2.7, 5.2):
        for a in np.linspace(a0, a0 + .5, 16):
            for d in np.arange(radius - 2.4, radius + 1.4, .6):
                monsoon.paint(r, int(round(cx + np.cos(a) * d)), int(round(cy + np.sin(a) * d)), "0" if d < radius else "x", "damage")
    # plates peeled up off the seat, torn to points and catching the light on their edges
    for a0, wide, reach in ((3.55, .9, 3.6), (4.75, .45, 2.4), (.15, .7, 2.8), (1.7, .5, 3.2), (5.85, .3, 2.0)):
        for a in np.linspace(a0, a0 + wide, int(wide * radius * 1.8)):
            point = 1 - abs((a - a0) / wide - .45) * 1.7
            far = radius - .4 + max(0, reach * point + rng.uniform(-.5, .5))
            lit = np.cos(a) + np.sin(a) < 0
            for d in np.arange(radius - 2.4, far + .1, .6):
                key = ("6" if lit else "4") if d > far - .7 else ("4" if lit else "2") if d > radius - 1 else ("2" if lit else "1")
                monsoon.paint(r, int(round(cx + np.cos(a) * d)), int(round(cy + np.sin(a) * d)), key, "damage")
    # sheared barrel roots and a fallen beam
    monsoon.line(r, (cx - 3, cy + 1), (cx + 4, cy - 4), "3332", layer="damage")
    monsoon.line(r, (cx - 3, cy + 2), (cx + 4, cy - 3), "1", layer="damage")
    monsoon.paint(r, cx + 4, cy - 4, "5", "damage")
    monsoon.stamp(r, (cx - 5, cy + 2), ["44.", "210"], layer="damage")
    monsoon.stamp(r, (cx + 1, cy + 3), ["k", "k"], layer="damage")
    for x, y, key in ((cx - 2, cy - 3, "f"), (cx + 2, cy + 2, "F"), (cx - 1, cy - 3, "e"), (cx + 3, cy + 2, "f")):
        navy.paint(r, x, y, key, "glow")
    return r


def model():
    return forge.Model()


def frames():
    return [frame(radius, 3 + n) for n, radius in enumerate(RADII)]
