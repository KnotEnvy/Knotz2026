"""Shared finishing for the garrison squadrons of STORM WALL and THE CROWN: their inks, rims, lamps, damage and wreck pieces."""
import numpy as np
from scipy import ndimage

import forge
import palette

from craft import navy

for name in ("sector4", "squadrons"):
    palette.RAMPS.update(palette.load(name))


class Livery:
    """One squadron's hand-pixel keys and the two ramps its outline is carried by."""

    def __init__(self, keys, rim, inks, lift=None, floor=None):
        self.key = {c: (ramp, start + i) for ramp, start, chars in keys for i, c in enumerate(chars)}
        self.rim, self.lift, self.floor = rim, lift or {}, floor or {}
        ramps = {**palette.FLEET, **{n: palette.RAMPS[n] for n in inks}}
        self.colours = [(f"{n} {i}", c) for n, cols in ramps.items() for i, c in enumerate(cols)]

    def paint(self, r, x, y, key, layer="hull"):
        h, w = r.ramp.shape
        if not (0 <= x < w and 0 <= y < h):
            return
        if key == "-":
            r.ramp[y, x] = r.layer[y, x] = ""
            return
        r.ramp[y, x], r.level[y, x] = self.key[key]
        r.layer[y, x] = layer

    def stamp(self, r, at, rows, layer="hull", only=None):
        """Hand-placed rows of keys; '.' leaves a pixel, '-' clears it. only='solid' never grows the outline."""
        x0, y0 = at
        for dy, row in enumerate(rows):
            for dx, ch in enumerate(row):
                if ch in ". " or (only == "solid" and not navy.solid(r, x0 + dx, y0 + dy)):
                    continue
                self.paint(r, x0 + dx, y0 + dy, ch, layer)

    def centred(self, r, at, rows, layer="hull", only=None):
        self.stamp(r, (at[0] - len(rows[0]) // 2, at[1] - len(rows) // 2), rows, layer, only)

    def run(self, r, a, b, key, layer="hull", only="solid", step=1):
        for n, (x, y) in enumerate(navy.line(a, b)):
            if n % step == 0 and not (only == "solid" and not navy.solid(r, x, y)):
                self.paint(r, x, y, key, layer)

    def barrel(self, r, breech, muzzle, shaft, tip):
        """A gun tube one pixel wide that only shows where it clears the airframe."""
        line = navy.line(breech, muzzle)
        for x, y in line[:-1]:
            if not navy.solid(r, x, y):
                self.paint(r, x, y, shaft, "guns")
        self.paint(r, *line[-1], tip, "guns")

    def disc(self, r, centre, radius, shade, layer="hull", inner=-1.0, only=None):
        """Every pixel between two radii, keyed by shade(toward the light, distance)."""
        cx, cy = centre
        for y in range(int(cy - radius - 1), int(cy + radius + 2)):
            for x in range(int(cx - radius - 1), int(cx + radius + 2)):
                d = float(np.hypot(x - cx, y - cy))
                if inner < d <= radius and not (only == "solid" and not navy.solid(r, x, y)):
                    k = shade(-((x - cx) + (y - cy)) / (d or 1.0) * .7071, d)
                    if k:
                        self.paint(r, x, y, k, layer)

    def edge(self, r):
        """Keep every face off the ground's value, light the upper-left lip of the outline and set the lower-right one."""
        lit_skin = ~np.isin(r.layer, ("damage", "glow"))
        for ramp, steps in self.lift.items():
            r.level[(r.ramp == ramp) & lit_skin] += steps
        for ramp, least in self.floor.items():
            flat = (r.ramp == ramp) & lit_skin
            r.level[flat] = np.maximum(r.level[flat], least)
        h, w = r.ramp.shape
        for y in range(h):
            for x in range(w):
                if not navy.solid(r, x, y) or r.layer[y, x] != "hull" or r.ramp[y, x] not in self.rim:
                    continue
                lit, low, high = self.rim[r.ramp[y, x]]
                open_up = not navy.solid(r, x, y - 1) or not navy.solid(r, x - 1, y)
                open_down = not navy.solid(r, x, y + 1) or not navy.solid(r, x + 1, y)
                if open_up and not open_down:
                    r.level[y, x] = max(r.level[y, x], lit)
                elif open_down and not open_up:
                    r.level[y, x] = min(max(r.level[y, x], low), high)


HARBOUR = Livery(
    [("gunmetal", 0, "0123456"), ("steel", 0, "abcdef"), ("oxblood", 0, "jkmrop"), ("ochre", 0, "qwxyz"), ("sodium", 0, "GHIJK"),
     ("fire", 1, "MOPQR"), ("glass", 0, "nNvV"), ("jade", 2, "TUW"), ("smoke", 0, "sStu")],
    {"gunmetal": (5, 1, 2), "oxblood": (4, 1, 2), "ochre": (3, 1, 2), "steel": (4, 1, 2)},
    ("gunmetal", "ochre", "sodium"))

CROWN = Livery(
    [("iron", 0, "012345"), ("ashlar", 0, "abcdef"), ("violet", 0, "VWXY"), ("fire", 1, "MOPQR"), ("smoke", 0, "sStu"), ("biolum", 2, "xyz")],
    {"iron": (4, 3, 3), "ashlar": (5, 3, 4)},
    ("iron", "ashlar", "violet", "biolum"), lift={"iron": 1}, floor={"iron": 1, "ashlar": 4})


def project(point, heading, centre):
    return navy.project(point, heading, centre)


def render(livery, model, size, centre, heading=0.0, **kw):
    r = forge.render(model, size, forge.spin(heading=heading), centre=centre, **kw)
    navy.tidy(r)
    livery.edge(r)
    return r


def headings(livery, model, size, centre, after=None, **kw):
    """Sixteen headings, tidied and rimmed, then handed to after(render, frame index) for the hand pass."""
    out = []
    for k in range(16):
        r = render(livery, model(), size, centre, heading=k * 22.5, **kw)
        if after:
            after(r, k)
        out.append(r)
    return out


def glint(r, level=3):
    """One hard spark on the upper-left corner of each canopy."""
    glass = r.layer == "canopy"
    r.level[glass] = np.minimum(r.level[glass], level - 1)
    found = [(x + y, x, y) for y, x in zip(*np.nonzero(glass))]
    if found:
        _, x, y = min(found)
        r.level[y, x] = level


HOLE = ["..tSS...",
        ".tSssSt.",
        "tSsOsSSu",
        "SssQPsSS",
        "tSssOsSt",
        ".tSsssSt",
        "..uStSu."]
GASH = [".tSS.u.",
        "tSsSSt.",
        "SsOssSS",
        "tSssssS",
        ".uSssSt",
        "..ttSu."]
SPLIT = ["tt....", "Sss...", ".Sss..", "..SsOt", "...sSS", "....tS"]
FLAMES = [["..O..", ".OP.O", ".PQP.", "OPRPQ", "OQPRO", ".OQO."],
          [".O...", ".PO..", "OPQO.", ".PRPQ", "OQPRP", ".PQO."],
          ["...O.", "O.OP.", ".PQPO", "PQRP.", "ORPQO", ".OQP."]]
LICKS = [[".O.", ".P.", "OQO", "PRP", ".O."], ["O..", "PO.", ".QP", "ORO", ".P."], ["..O", ".OP", "PQ.", "ORO", ".O."]]


def breach(livery, r, at, rows=HOLE):
    livery.stamp(r, at, rows, layer="damage", only="solid")


def fire(livery, r, at, rows):
    livery.stamp(r, at, rows, layer="glow")


def clone(r):
    return forge.Render(r.ramp.copy(), r.level.copy(), r.layer.copy(), r.height.copy(), r.part.copy())


def piece(livery, whole, outline, seed=0):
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
        livery.paint(r, x, y, "S" if n % 3 else "s", "damage")
        if (n + seed) % 7 == 2:
            livery.paint(r, x, y, "Q" if n % 2 else "O", "glow")
    ys, xs = np.nonzero(r.ramp != "")
    for n in range(len(xs) // 300 + 1):
        at = (n * 197 + seed * 71) % max(1, len(xs))
        cx, cy, radius = int(xs[at]), int(ys[at]), 4 + (n + seed) % 3
        for y in range(cy - radius, cy + radius + 1):
            for x in range(cx - radius, cx + radius + 1):
                if np.hypot(x - cx, (y - cy) * 1.3) + ((x // 2 + y // 2) % 2) * .9 < radius and navy.solid(r, x, y) and r.layer[y, x] == "hull":
                    r.level[y, x] = max(0, r.level[y, x] - 1)
    navy.tidy(r, 1)
    navy.trim(r)
    label, count = ndimage.label(r.ramp != "", structure=np.ones((3, 3)))
    for n in range(1, count + 1):
        speck = label == n
        if speck.sum() < 12:
            r.ramp[speck] = r.layer[speck] = ""
    return r


def duct(livery, r, centre, radius, phase):
    """A lift rotor in its armoured ring: a shallow well, three broad blades at this phase and a hub."""
    cx, cy = centre
    livery.disc(r, (cx + 1, cy + 1.4), radius, lambda t, d: "0")
    livery.disc(r, centre, radius, lambda t, d: "6" if t > .75 else "5" if t > .35 else "4" if t > -.15 else "3" if t > -.65 else "2")
    livery.disc(r, centre, radius - 2.0, lambda t, d: "1" if t > .1 else "2")
    for k in range(3):
        a = phase + k * 2 * np.pi / 3
        for side, key in ((0.0, "e"), (.17, "d"), (.34, "b")):
            for n in np.linspace(2.0, radius - 2.6, 14):
                livery.paint(r, int(np.floor(cx + np.cos(a + side) * n + .5)), int(np.floor(cy + np.sin(a + side) * n + .5)), key)
    livery.disc(r, centre, min(2.4, radius * .3), lambda t, d: "f" if t > .3 else "d" if t > -.5 else "b")


def middle(r):
    ys, xs = np.nonzero(r.ramp != "")
    return int(round(xs.mean())), int(round(ys.mean()))
