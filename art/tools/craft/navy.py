"""Shared finishing for the Act I navy air wing: cluster clean-up, hand stamps, projected anchors."""
import numpy as np
from scipy import ndimage

import forge
import palette

KEY = {
    "k": ("oxblood", 0), "j": ("oxblood", 1), "m": ("oxblood", 2), "r": ("oxblood", 3), "o": ("oxblood", 4), "p": ("oxblood", 5),
    "0": ("steel", 0), "1": ("steel", 1), "2": ("steel", 2), "3": ("steel", 3), "4": ("steel", 4), "5": ("steel", 5),
    "i": ("ivory", 0), "u": ("ivory", 1), "g": ("ivory", 2), "t": ("ivory", 3), "w": ("ivory", 4), "W": ("ivory", 5),
    "n": ("glass", 0), "N": ("glass", 1), "c": ("glass", 2), "C": ("glass", 3),
    "d": ("amber", 0), "a": ("amber", 1), "A": ("amber", 2), "y": ("amber", 3), "Y": ("amber", 4),
    "F": ("fire", 1), "f": ("fire", 2), "e": ("fire", 3), "E": ("fire", 4), "H": ("fire", 5), "h": ("fire", 6),
    "x": ("smoke", 0), "X": ("smoke", 1), "z": ("smoke", 2), "Z": ("smoke", 3),
}
FIXED = ("glow", "canopy", "markings", "guns")


def deepen(model, by):
    """Sink the red planes toward true oxblood; rims and lips stay lit."""
    for f in model.faces:
        if f.ramp == "oxblood":
            f.base -= by
    return model


BANKS = (0, -26, 26)
TURNS = [("dir", 0, 15), ("left", 16, 31), ("right", 32, 47)]
tilt = [0]


def project(point, heading, centre, lean=forge.LEAN, bank=None):
    """Sprite pixel that a model point lands on at this heading, banked as the frame being drawn is."""
    p = forge.spin(heading=heading, bank=tilt[0] if bank is None else bank) @ np.array(point, float)
    return int(np.floor(centre[0] + p[0])), int(np.floor(centre[1] + p[1] * np.cos(lean) - p[2] * np.sin(lean)))


def paint(r, x, y, key, layer="hull"):
    h, w = r.ramp.shape
    if not (0 <= x < w and 0 <= y < h):
        return
    if key == "-":
        r.ramp[y, x] = ""
        r.layer[y, x] = ""
        return
    r.ramp[y, x], r.level[y, x] = KEY[key]
    r.layer[y, x] = layer


def stamp(r, at, rows, layer="hull", only=None):
    """Hand-placed rows of KEY characters; '.' leaves a pixel, '-' clears it. only='solid' never grows the outline."""
    x0, y0 = at
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            if ch in ". ":
                continue
            x, y = x0 + dx, y0 + dy
            if only == "solid" and not solid(r, x, y):
                continue
            paint(r, x, y, ch, layer)


def line(a, b):
    """Pixels of a straight run from a to b, one per step along the longer axis."""
    (x0, y0), (x1, y1) = a, b
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    return [(int(x0 + (x1 - x0) * i / n + .5), int(y0 + (y1 - y0) * i / n + .5)) for i in range(n + 1)]


def barrel(r, breech, muzzle, shaft="4", tip="2"):
    """A one-pixel gun tube that only shows where it clears the airframe."""
    run = line(breech, muzzle)
    for x, y in run[:-1]:
        if not solid(r, x, y):
            paint(r, x, y, shaft, "guns")
    paint(r, *run[-1], tip, "guns")


def solid(r, x, y):
    h, w = r.ramp.shape
    return 0 <= x < w and 0 <= y < h and r.ramp[y, x] != ""


def _around(r, x, y, diagonal=False):
    steps = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    if diagonal:
        steps += [(1, 1), (-1, -1), (1, -1), (-1, 1)]
    return [(x + dx, y + dy) for dx, dy in steps if solid(r, x + dx, y + dy)]


def _colour(r, x, y):
    return r.ramp[y, x], r.level[y, x]


def _take(r, x, y, source):
    sx, sy = source
    r.ramp[y, x], r.level[y, x], r.layer[y, x] = r.ramp[sy, sx], r.level[sy, sx], r.layer[sy, sx]


def tidy(r, passes=2):
    """Trim one-pixel spurs, fill one-pixel notches, fold stray pixels into the cluster round them."""
    h, w = r.ramp.shape
    for _ in range(passes):
        for y in range(h):
            for x in range(w):
                if solid(r, x, y) and r.layer[y, x] not in ("guns", "glow"):
                    if len(_around(r, x, y)) <= 1 and len(_around(r, x, y, True)) <= 2:
                        r.ramp[y, x] = r.layer[y, x] = ""
        fills = []
        for y in range(h):
            for x in range(w):
                if not solid(r, x, y):
                    near = [p for p in _around(r, x, y) if r.layer[p[1], p[0]] not in ("guns", "glow")]
                    if len(near) >= 3:
                        fills.append((x, y, _common(r, near)))
        for x, y, source in fills:
            _take(r, x, y, source)
        for y in range(h):
            for x in range(w):
                if not solid(r, x, y) or r.layer[y, x] in FIXED:
                    continue
                near = [p for p in _around(r, x, y) if r.layer[p[1], p[0]] not in ("glow",)]
                if not near:
                    continue
                same = [p for p in near if _colour(r, *p) == _colour(r, x, y)]
                others = [p for p in near if _colour(r, *p) != _colour(r, x, y)]
                if not same:
                    _take(r, x, y, _common(r, near))
                elif len(same) == 1 and len(others) == 3 and len({_colour(r, *p) for p in others}) == 1:
                    _take(r, x, y, others[0])


def trim(r, keep=()):
    """Take off nubs that hang on by one side. keep names the ramps whose points are meant, such as painted tips."""
    nubs = [(x, y) for y, x in zip(*np.nonzero(r.ramp != ""))
            if r.layer[y, x] not in ("guns", "glow") and r.ramp[y, x] not in keep and len(_around(r, x, y)) <= 1]
    for x, y in nubs:
        r.ramp[y, x] = r.layer[y, x] = ""


def _common(r, points):
    return max(points, key=lambda p: (sum(_colour(r, *q) == _colour(r, *p) for q in points), r.level[p[1], p[0]]))


def glint(r):
    """One hard spark on the upper-left corner of the canopy."""
    r.level[r.layer == "canopy"] = np.minimum(r.level[r.layer == "canopy"], 2)
    glass = [(x + y, x, y) for y, x in zip(*np.nonzero(r.layer == "canopy"))]
    if glass:
        _, x, y = min(glass)
        r.level[y, x] = 3


def lift_edges(r, floor=4):
    """Keep the lit upper-left rim of the outline light enough to survive a night sea."""
    h, w = r.ramp.shape
    for y in range(h):
        for x in range(w):
            if not solid(r, x, y) or r.ramp[y, x] != "oxblood" or r.layer[y, x] != "hull":
                continue
            open_up = not solid(r, x, y - 1) or not solid(r, x - 1, y)
            open_down = not solid(r, x, y + 1) or not solid(r, x + 1, y)
            if open_up and not open_down:
                r.level[y, x] = max(r.level[y, x], floor)


def banked(banks, draw):
    """Sixteen headings for each bank, level first; project() follows the bank while a frame is in hand."""
    out = []
    for bank in banks:
        tilt[0] = bank
        out += [draw(k, forge.spin(heading=k * 22.5, bank=bank)) for k in range(16)]
    tilt[0] = 0
    return out


def steady(frames, most=0.3):
    """Over dark water a bank may shade a part by less than a step from the level frame at the same heading, no further."""
    for n, r in enumerate(frames[16:], 16):
        flat = frames[n % 16]
        for part in set(r.part[r.ramp != ""]):
            for ramp in set(r.ramp[(r.part == part) & (r.ramp != "")]):
                here = (r.part == part) & (r.ramp == ramp) & (r.layer != "glow")
                there = (flat.part == part) & (flat.ramp == ramp) & (flat.layer != "glow")
                if not here.any() or not there.any():
                    continue
                lift = int(np.floor(flat.level[there].mean() - r.level[here].mean() - most + 0.5))
                if lift > 0:
                    r.level[here] = np.minimum(r.level[here] + lift, len(palette.RAMPS[ramp]) - 1)
    return frames


def render_headings(model, size, centre, after=None, banks=(0,), **kw):
    """Sixteen headings, tidied, then handed to after(render, heading index) for the hand pass. banks adds a set per bank angle."""
    def draw(k, turn):
        r = forge.render(model(), size, turn, centre=centre, **kw)
        tidy(r)
        if after:
            after(r, k)
        return r
    return banked(banks, draw)


FLAMES = [["..f..", ".fe.f", ".eEe.", "feHEe", "fEhHf", ".fEf."],
          [".f...", ".ef..", "feEf.", ".eHEf", "fEhEe", ".eEf."],
          ["...f.", "f.fe.", ".eEef", "eEHe.", "fHhEf", ".fEe."]]
LICKS = [[".f.", ".e.", "fEf", "eHe", ".f."], ["f..", "ef.", ".Ee", "fHf", ".e."], ["..f", ".fe", "eE.", "fHf", ".f."]]


def breach(r, at, rows):
    """A torn opening: charred lip, dark insides and a rib or two, on the damage layer."""
    stamp(r, at, rows, layer="damage", only="solid")


def scorch(r, centre, radius):
    """Burnt plating: a stepped patch one tone down."""
    cx, cy = centre
    for y in range(cy - radius, cy + radius + 1):
        for x in range(cx - radius - 2, cx + radius + 3):
            if solid(r, x, y) and r.layer[y, x] == "hull" and abs(x - cx) + abs(y - cy) * 1.4 + ((x + y) // 3 % 2) * 2 < radius * 1.3:
                r.level[y, x] = max(0, r.level[y, x] - 1)


def sever(r, outline, char):
    """Take away everything inside outline, as a part shot off; char(r, x, y, n) burns each pixel of the new edge."""
    h, w = r.ramp.shape
    yy, xx = np.mgrid[0:h, 0:w] + .5
    gone = forge.inside(np.array(outline, float), xx, yy) & (r.ramp != "")
    if not gone.any():
        return
    r.ramp[gone] = r.layer[gone] = r.part[gone] = ""
    edge = [(x, y) for y, x in zip(*np.nonzero(r.ramp != ""))
            if any(0 <= x + dx < w and 0 <= y + dy < h and gone[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for n, (x, y) in enumerate(sorted(edge, key=lambda q: (q[1], q[0]))):
        char(r, x, y, n)
    trim(r)
    label, count = ndimage.label(r.ramp != "", structure=np.ones((3, 3)))
    for n in range(1, count + 1):
        if (label == n).sum() < 10:
            r.ramp[label == n] = r.layer[label == n] = ""


def clone(r):
    return forge.Render(r.ramp.copy(), r.level.copy(), r.layer.copy(), r.height.copy(), r.part.copy())
