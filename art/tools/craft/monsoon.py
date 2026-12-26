"""Shared kit for the sector 4 fleet: the wet gunmetal ramp, hand stamps, deck anchors and the build jobs."""
import importlib
from functools import partial

import numpy as np

import forge
import palette
from craft import act1, navy

SECTOR4 = palette.load("sector4")
palette.RAMPS.update(SECTOR4)
palette.LOOKUP.update({c: (r, i) for r, cols in SECTOR4.items() for i, c in enumerate(cols)})

KEY = {
    **{str(i): ("gunmetal", i) for i in range(7)},
    "k": ("amber", 0), "o": ("amber", 1), "O": ("amber", 2), "P": ("amber", 3),
    "i": ("ivory", 0), "u": ("ivory", 1), "g": ("ivory", 2), "t": ("ivory", 3), "w": ("ivory", 4), "W": ("ivory", 5),
    "n": ("glass", 0), "N": ("glass", 1), "c": ("glass", 2), "C": ("glass", 3),
    "x": ("smoke", 0), "X": ("smoke", 1), "z": ("smoke", 2), "Z": ("smoke", 3),
    "q": ("scarlet", 0), "r": ("scarlet", 1), "R": ("scarlet", 2), "S": ("scarlet", 3),
    "v": ("violet", 0), "v1": ("violet", 1), "V": ("violet", 2), "U": ("violet", 3),
}
SIN, COS = np.sin(forge.LEAN), np.cos(forge.LEAN)


def paint(r, x, y, key, layer="hull"):
    h, w = r.ramp.shape
    x, y = int(x), int(y)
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


def line(r, a, b, keys, layer="hull", only="solid"):
    """A run of pixels from a to b that cycles through keys."""
    for n, (x, y) in enumerate(navy.line(a, b)):
        key = keys[n % len(keys)]
        if key != "." and (only != "solid" or navy.solid(r, x, y)):
            paint(r, x, y, key, layer)


def shade(r, x, y, by, floor=0):
    """Nudge a pixel along its own ramp."""
    if navy.solid(r, x, y):
        r.level[y, x] = max(floor, min(len(palette.RAMPS[r.ramp[y, x]]) - 1, r.level[y, x] + by))


def streak(r, a, b, by, keep=("glow", "markings", "guns")):
    """Rain sheen or a water stain: a short run one step lighter or darker than whatever it crosses."""
    for x, y in navy.line(a, b):
        if navy.solid(r, x, y) and r.layer[y, x] not in keep:
            shade(r, x, y, by, 1)


def disc(r, centre, radius, key, layer="hull", inner=-1.0):
    """Every pixel whose distance from the centre lies in (inner, radius]; key may depend on the lit direction."""
    cx, cy = centre
    for y in range(int(cy - radius - 1), int(cy + radius + 2)):
        for x in range(int(cx - radius - 1), int(cx + radius + 2)):
            d = float(np.hypot(x - cx, y - cy))
            if inner < d <= radius:
                towards = -((x - cx) + (y - cy)) * .7071 / (d or 1)
                k = key(towards, d) if callable(key) else key
                if k:
                    paint(r, x, y, k, layer)


def mount(r, at, radius):
    """An empty turret seat: lipped ring, sunken floor, roller teeth and the pivot the turret drops onto."""
    x, y = at
    disc(r, (x + 1, y + 1), radius + .4, "1", inner=radius - 1.6)
    disc(r, at, radius, lambda t, d: "5" if t > .7 else "4" if t > .05 else "3" if t > -.6 else "2", inner=radius - 1.5)
    disc(r, at, radius - 1.5, lambda t, d: "0" if t > .2 and d > radius - 3 else "2" if t < -.55 and d > radius - 2.8 else "1")
    for k in range(8):
        a = k * np.pi / 4
        paint(r, round(x + np.cos(a) * (radius - 3.3)), round(y + np.sin(a) * (radius - 3.3)), "3")
    disc(r, at, 2.2, lambda t, d: "4" if t > .4 else "3" if t > -.5 else "2")
    paint(r, x, y, "0")


def project(point, turn, centre):
    """Sprite pixel that a model point lands on after turn."""
    p = turn @ np.array(point, float)
    return int(np.floor(centre[0] + p[0])), int(np.floor(centre[1] + p[1] * COS - p[2] * SIN))


def burst(r, at, size, seed):
    """A hit that burned in the wind: a ragged tear with a lit forward lip, then char, ash and dying embers dragged aft."""
    rng = np.random.default_rng(seed)
    x0, y0 = at
    reach = size // 2 + 1
    for n in range(-reach, reach + 1):
        x, run = x0 + n, int(size * (3.8 - 2.6 * abs(n) / reach) * rng.uniform(.55, 1.3))
        for step in range(run):
            y = y0 + step
            if step % 5 == 4 and rng.random() < .5:
                x += int(rng.integers(-1, 2))
            if not navy.solid(r, x, y) or r.layer[y, x] == "glow" or (step > run * .72 and step % 2):
                continue
            roll = rng.random()
            if roll < .05 and step > size:
                paint(r, x, y, "o" if step < run * .5 else "k", "damage")
            elif roll < .17:
                paint(r, x, y, "Z" if step < run * .4 else "z", "damage")
            elif step < run * .45 and n % 2 == 0:
                paint(r, x, y, "x" if step > size else "0", "damage")
            else:
                shade(r, x, y, -2 if step < run * .6 else -1, 0)
    half = max(2, int(size * .65))
    for n in range(-half, half + 1):
        top = y0 - int(rng.integers(1, size // 2 + 2)) + abs(n) // 2
        low = y0 + int((size + 2) * rng.uniform(.35, 1.0) * (1 - .6 * abs(n) / half))
        for y in range(top, low + 1):
            if navy.solid(r, x0 + n, y) and r.layer[y, x0 + n] != "glow":
                paint(r, x0 + n, y, ("5" if n <= 0 else "3") if y == top else "0", "damage")
    for dx, dy, key in ((1, 2, "k"), (-1, 3, "o"), (0, 1, "k")):
        if navy.solid(r, x0 + dx, y0 + dy):
            paint(r, x0 + dx, y0 + dy, key, "damage")


def fire(r, at, k, small=False):
    """One of three flickering tongues, rooted at at and laid aft by the wind."""
    rows = (LICKS if small else FLAMES)[k % 3]
    navy.stamp(r, (at[0] - len(rows[0]) // 2, at[1] - 2), rows, layer="glow")


FLAMES = [[".fEf.", "fEhHf", "eHhEe", ".EHe.", "feEf.", ".ef..", "..f.."],
          [".fEe.", "eHhEf", "fEhHe", ".eHEf", ".fEe.", "..fe.", "...f."],
          [".eEf.", "fHhEf", "eEhHf", "feHe.", ".eEf.", ".fe..", ".f..."]]
LICKS = [["fEf", "eHe", "fE.", ".e.", ".f."], ["eEf", "fHe", ".Ef", ".ef", "..f"], ["fEe", "eHf", "eE.", "f..", "..."]]


def piece(whole, polygon, seed):
    """One section cut from a battered hull: charred and torn where it parted, a few embers still alight."""
    r = navy.clone(whole)
    h, w = r.ramp.shape
    yy, xx = np.mgrid[0:h, 0:w] + .5
    keep = forge.inside(np.array(polygon, float), xx, yy)
    was = r.ramp != ""
    r.ramp[~keep] = ""
    r.layer[~keep] = ""
    r.part[~keep] = ""
    lost = was & ~keep
    edge = [(x, y) for y, x in zip(*np.nonzero(r.ramp != ""))
            if any(0 <= x + dx < w and 0 <= y + dy < h and lost[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (0, 2), (0, -2)))]
    rng = np.random.default_rng(seed)
    for n, (x, y) in enumerate(sorted(edge, key=lambda p: (p[1], p[0]))):
        paint(r, x, y, "x" if rng.random() < .6 else "0", "damage")
        if n % 9 == 3:
            paint(r, x, y, "o", "damage")
        if n % 13 == 5:
            navy.paint(r, x, y, "f", "glow")
    return r


def turning(craft, name, module, tags=(("dir", 0, 15),), layers=("hull", "canopy", "guns", "markings", "glow"), **set_globals):
    mod = importlib.import_module(f"craft.{module}")
    for k, v in set_globals.items():
        setattr(mod, k, v)
    count = tags[-1][2] + 1
    craft(module, "enemies", [80] * count, list(tags), list(layers), name=name)


def interceptor(craft, name):
    """The same dart in each later fleet's own paint."""
    importlib.import_module("craft.interceptor").LIVERY = name
    act1.turning(craft, name, "interceptor")


def scavenger(craft):
    """Open and clamped shut, each level and banked either way; the eye and the thrusters are carried round."""
    mod = importlib.import_module("craft.scavenger")
    sets = [(bank, lean + grip) for bank, lean in zip(navy.BANKS, ("", "left", "right")) for grip in ("", "closed")]
    names = {"": "dir", "left": "left", "right": "right", "closed": "closed", "leftclosed": "closed_left", "rightclosed": "closed_right"}
    tags = [(names[name], n * 16, n * 16 + 15) for n, (_, name) in enumerate(sets)]
    slices = [(point, [(n * 16 + k, *navy.project(p, k * 22.5, mod.CENTRE, bank=bank)) for n, (bank, _) in enumerate(sets) for k in range(16)])
              for point, p in mod.ANCHORS.items()]
    craft("scavenger", "enemies", [80] * len(sets) * 16, tags, ["hull", "canopy", "guns", "markings", "glow"], pivots=slices)


def hull(craft, name):
    """Twelve frames of roll with the radar turning, three burning, then the broken pieces."""
    mod = importlib.import_module(f"craft.{name}")
    n = len(mod.PIECES)
    tags = [("level", 0, 11), ("damaged", 12, 14), ("wreck", 15, 14 + n)]
    craft(name, "enemies", [190] * 12 + [100] * 3 + [100] * n, tags,
          ["waterline", "hull", "deck", "super", "guns", "damage", "markings", "glow"])


def launch(craft):
    mod = importlib.import_module("craft.launch")
    seat = [(k, *mod.seat(k)) for k in range(10)]
    craft("launch", "enemies", [200] * 6 + [100] * 3 + [100], [("level", 0, 5), ("damaged", 6, 8), ("wreck", 9, 9)],
          ["waterline", "hull", "deck", "super", "guns", "damage", "markings", "glow"], pivots=[("turret", seat)])


def jobs(craft):
    from craft import turrets
    out = {"destroyer": lambda: hull(craft, "destroyer"),
           "cruiser": lambda: hull(craft, "cruiser"),
           "launch": lambda: launch(craft),
           "turret_launch": lambda: turning(craft, "turret_launch", "turrets", KIND="launch"),
           **{name: partial(interceptor, craft, name) for name in ("interceptor", "foundry_interceptor", "mirror_interceptor")},
           "scavenger": lambda: scavenger(craft),
           "mine": lambda: craft("mine", "enemies", [220] * 8, [("level", 0, 3), ("armed", 4, 7)],
                                 ["waterline", "hull", "markings", "glow"]),
           "torpedo": lambda: turning(craft, "torpedo", "torpedo", layers=("hull", "markings", "glow")),
           "stump": lambda: craft("stump", "enemies", [100] * 2, [("destroyer", 0, 0), ("cruiser", 1, 1)],
                                  ["hull", "damage", "glow"], name="turret_stump")}
    for kind in turrets.KINDS:
        out[f"turret_{kind}"] = (lambda k: lambda: turning(craft, f"turret_{k}", "turrets", KIND=k))(kind)
    return out
