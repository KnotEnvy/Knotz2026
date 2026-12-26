"""Shared finishing for the SKYFORGE craft: ivory enamel over soot iron, hand pixels, round fittings, damage and wreck pieces."""
import numpy as np
from scipy import ndimage

import forge
import palette

from craft import navy

SECTOR5 = palette.load("sector5")
palette.RAMPS.update(SECTOR5)
COLOURS = [(f"{ramp} {i}", c) for ramp, cols in {**palette.FLEET, **SECTOR5}.items() for i, c in enumerate(cols)]

KEY = {
    **{k: ("enamel", i) for i, k in enumerate("012345")},
    **{k: ("smoke", i) for i, k in enumerate("abcde")},
    **{k: ("steel", i) for i, k in enumerate("ghijkl")},
    **{k: ("fire", i) for i, k in enumerate("MNOPQRS")},
    **{k: ("amber", i) for i, k in enumerate("uvwyz")},
}


def blank(w, h):
    empty = lambda: np.full((h, w), "", object)
    return forge.Render(empty(), np.zeros((h, w), int), empty(), np.zeros((h, w)), empty())


def paint(r, x, y, key, layer="hull"):
    h, w = r.ramp.shape
    if not (0 <= x < w and 0 <= y < h):
        return
    if key == "-":
        r.ramp[y, x] = r.layer[y, x] = ""
        return
    r.ramp[y, x], r.level[y, x] = KEY[key]
    r.layer[y, x] = layer


def stamp(r, at, rows, layer="hull", only=None):
    """Hand-placed rows of KEY characters; '.' leaves a pixel, '-' clears it. only='solid' never grows the outline."""
    x0, y0 = at
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            if ch in ". " or (only == "solid" and not navy.solid(r, x0 + dx, y0 + dy)):
                continue
            paint(r, x0 + dx, y0 + dy, ch, layer)


def centred(r, at, rows, layer="hull", only=None):
    stamp(r, (at[0] - len(rows[0]) // 2, at[1] - len(rows) // 2), rows, layer, only)


def towards(dx, dy):
    """How squarely a rim facing (dx, dy) meets the upper-left light."""
    d = np.hypot(dx, dy) or 1.0
    return float(-(dx + dy) / d * .7071)


def disc(r, centre, radius, shade, layer="hull", inner=-1.0, only=None):
    """Every pixel between two radii, keyed by shade(dx, dy, distance)."""
    cx, cy = centre
    for y in range(int(cy - radius - 1), int(cy + radius + 2)):
        for x in range(int(cx - radius - 1), int(cx + radius + 2)):
            d = float(np.hypot(x - cx, y - cy))
            if inner < d <= radius and not (only == "solid" and not navy.solid(r, x, y)):
                k = shade(x - cx, y - cy, d)
                if k:
                    paint(r, x, y, k, layer)


def lit(bright, mid, shade, dark):
    """A four-step choice by how a rim faces the light."""
    def pick(dx, dy, d=0):
        t = towards(dx, dy)
        return bright if t > .6 else mid if t > 0 else shade if t > -.7 else dark
    return pick


def run(r, a, b, key, layer="hull", only="solid", step=1, skip=0):
    """A straight line of one colour; step and skip make dashes and rivet rows."""
    for n, (x, y) in enumerate(navy.line(a, b)):
        if (n + skip) % step == 0 and not (only == "solid" and not navy.solid(r, x, y)):
            paint(r, x, y, key, layer)


def rivets(r, a, b, pitch=4, light="5", dark="2"):
    for x, y in navy.line(a, b)[::pitch]:
        if navy.solid(r, x, y) and navy.solid(r, x + 1, y + 1) and r.layer[y, x] == "hull":
            paint(r, x, y, light)
            paint(r, x + 1, y + 1, dark)


def relief(r, floor=4):
    """Keep the upper-left rim of the outline bright and the lower-right rim dark, so ivory holds against gold cloud."""
    h, w = r.ramp.shape
    for y in range(h):
        for x in range(w):
            if not navy.solid(r, x, y) or r.ramp[y, x] != "enamel" or r.layer[y, x] != "hull":
                continue
            open_up = not navy.solid(r, x, y - 1) or not navy.solid(r, x - 1, y)
            open_down = not navy.solid(r, x, y + 1) or not navy.solid(r, x + 1, y)
            if open_up and not open_down:
                r.level[y, x] = max(r.level[y, x], floor)
            elif open_down and not open_up:
                r.level[y, x] = min(r.level[y, x], 1)


def render(model, size, centre, heading=0.0, bank=0.0, floor=4, **kw):
    r = forge.render(model, size, forge.spin(heading=heading, bank=bank), centre=centre, **kw)
    navy.tidy(r)
    if floor:
        relief(r, floor)
    return r


def glint(r):
    """Smoked furnace-orange glass with one hard spark on its upper-left corner."""
    r.level[r.layer == "canopy"] = np.minimum(r.level[r.layer == "canopy"], 3)
    glass = [(x + y, x, y) for y, x in zip(*np.nonzero(r.layer == "canopy"))]
    if glass:
        _, x, y = min(glass)
        r.ramp[y, x], r.level[y, x] = "fire", 5


def project(point, heading, centre):
    return navy.project(point, heading, centre)


HOLE = ["..bcdc...",
        ".cbaaabc.",
        "cbaaPaabd",
        "baaPQPaab",
        "cbaaPaabc",
        ".cbaaabc.",
        "..dcbcd.."]
GASH = [".cbb.d.",
        "cbaabc.",
        "baaPaab",
        "cbaaaac",
        ".dbaabc",
        "..ccbd."]
SPLIT = ["cc....", "baa...", ".baa..", "..baPc", "...baa", "....cb"]

TEAR = ["...dccb..cbd....",
        "..cbaaabbaabcc..",
        ".cbaaaaaaaaaabd.",
        "cbaadddddddaaab.",
        "baaaaaaPaaaaaab.",
        "cbaaaaPQPaaaacb.",
        "baadddddddddaab.",
        ".baaaaaaNaaaaac.",
        ".cbbaaaaaaaabc..",
        "...ccbbaabbcc...",
        "......cccc......"]

FLAMES = [["..O..", ".OP.O", ".PQP.", "OQRQP", "PQSQO", ".OPO."],
          [".O...", ".PO..", "OQPO.", ".QRQO", "PQSQP", ".PQO."],
          ["...O.", "O.OP.", ".PQPO", "PQRQ.", "OQSQP", ".OPP."]]
LICKS = [[".O.", ".P.", "OQO", "PRP", ".O."], ["O..", "PO.", ".QP", "ORO", ".P."], ["..O", ".OP", "PQ.", "ORO", ".O."]]


def breach(r, at, rows=HOLE):
    stamp(r, at, rows, layer="damage", only="solid")


def fire(r, at, rows):
    stamp(r, at, rows, layer="glow")


def clone(r):
    return forge.Render(r.ramp.copy(), r.level.copy(), r.layer.copy(), r.height.copy(), r.part.copy())


def scorch(r, cx, cy, radius):
    """A ragged burn on the ivory, two steps down at the heart and one round it."""
    for y in range(cy - radius, cy + radius + 1):
        for x in range(cx - radius, cx + radius + 1):
            d = np.hypot(x - cx, (y - cy) * 1.3) + ((x // 2 + y // 2) % 2) * .9
            if d < radius and navy.solid(r, x, y) and r.ramp[y, x] == "enamel" and r.layer[y, x] == "hull":
                r.level[y, x] = max(1, r.level[y, x] - (2 if d < radius * .55 else 1))


def piece(whole, outline, seed=0):
    """One part cut from the battered craft: charred where it tore away, a few embers still alight."""
    r = clone(whole)
    h, w = r.ramp.shape
    yy, xx = np.mgrid[0:h, 0:w] + .5
    keep = forge.inside(np.array(outline, float), xx, yy)
    was = r.ramp != ""
    r.ramp[~keep] = ""
    r.layer[~keep] = ""
    lost = was & ~keep
    edge = [(x, y) for y, x in zip(*np.nonzero(r.ramp != ""))
            if any(0 <= x + dx < w and 0 <= y + dy < h and lost[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for n, (x, y) in enumerate(sorted(edge, key=lambda p: (p[1], p[0]))):
        paint(r, x, y, "b" if n % 3 else "a", "damage")
        if (n + seed) % 6 == 2:
            paint(r, x, y, "P" if n % 2 else "O", "glow")
    ys, xs = np.nonzero(r.ramp != "")
    for n in range(len(xs) // 260 + 1):
        at = (n * 197 + seed * 71) % max(1, len(xs))
        scorch(r, int(xs[at]), int(ys[at]), 4 + (n + seed) % 3)
    navy.tidy(r, 1)
    navy.trim(r)
    label, count = ndimage.label(r.ramp != "", structure=np.ones((3, 3)))
    for n in range(1, count + 1):
        speck = label == n
        if speck.sum() < 14:
            r.ramp[speck] = r.layer[speck] = ""
    return r
