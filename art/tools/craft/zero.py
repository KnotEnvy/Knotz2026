"""Shared kit for sector 6: the mirrored steel ramp, its hard reflections and the sector's build jobs."""
import importlib

import numpy as np

import forge
import palette
from craft import navy
from palette import rgb

SECTOR6 = palette.load("sector6")
palette.RAMPS.update(SECTOR6)
palette.LOOKUP.update({c: (r, i) for r, cols in SECTOR6.items() for i, c in enumerate(cols)})
INKS = [(f"{r} {i}", c) for r, cols in SECTOR6.items() for i, c in enumerate(cols)]


KEY = {
    **{str(i): ("chrome", i) for i in range(6)},
    "a": ("aurora", 0), "b": ("aurora", 1), "g": ("aurora", 2), "G": ("aurora", 3),
    "n": ("nebula", 0), "m": ("nebula", 1), "v": ("nebula", 2), "V": ("nebula", 3),
    "k": ("amber", 1), "o": ("amber", 2), "W": ("ivory", 5),
}
SIN, COS = np.sin(forge.LEAN), np.cos(forge.LEAN)


def paint(r, x, y, key, layer="hull"):
    h, w = r.ramp.shape
    x, y = int(x), int(y)
    if not (0 <= x < w and 0 <= y < h):
        return
    if key == "-":
        r.ramp[y, x] = r.layer[y, x] = r.part[y, x] = ""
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


def line(r, a, b, keys, layer="hull", only=None):
    for n, (x, y) in enumerate(navy.line(a, b)):
        key = keys[n % len(keys)]
        if key != "." and (only != "solid" or navy.solid(r, x, y)):
            paint(r, x, y, key, layer)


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


def shade(r, x, y, by, floor=0):
    if navy.solid(r, x, y):
        r.level[y, x] = max(floor, min(len(palette.RAMPS[r.ramp[y, x]]) - 1, r.level[y, x] + by))


def reflect(r, sweep=0, parts=None):
    """The same band of sky and band of void the copies wear, laid across the polished plate, with a thread of aurora."""
    h, w = r.ramp.shape
    for y, x in zip(*np.nonzero(r.ramp == "chrome")):
        if r.layer[y, x] == "glow" or (parts and r.part[y, x] not in parts) or r.level[y, x] < 2:
            continue
        d = ((x - w / 2) + 1.4 * (y - h / 2) + sweep) % 62 - 31
        if -9 <= d < -3:
            shade(r, x, y, 1)
        elif 1 <= d < 6:
            shade(r, x, y, -1, 1)
        if r.level[y, x] >= 3 and -5.4 <= d < -3:
            paint(r, x, y, "g" if d < -4.2 else "V", "markings")


def rim(r):
    """An indigo edge on the dark side keeps the black shadows from dissolving into the sky."""
    h, w = r.ramp.shape
    for y, x in zip(*np.nonzero(r.ramp == "chrome")):
        if (not navy.solid(r, x + 1, y) or not navy.solid(r, x, y + 1)) and navy.solid(r, x - 1, y) and navy.solid(r, x, y - 1):
            r.level[y, x] = max(2, r.level[y, x])


def arc(r, at, seed, size=5):
    """A crawling electric arc: with no air there is no fire, only shorting circuits."""
    rng = np.random.default_rng(seed)
    x, y = at
    dx = rng.choice((-1, 1))
    for n in range(size):
        paint(r, x, y, "W" if n < 2 else "V" if n < 4 else "v", "glow")
        x += dx if rng.random() < .7 else 0
        y += int(rng.integers(-1, 2))


def torn(r, polygon, seed):
    """One section cut from a broken structure, its parted edge charred and still sparking."""
    out = navy.clone(r)
    h, w = out.ramp.shape
    yy, xx = np.mgrid[0:h, 0:w] + .5
    keep = forge.inside(np.array(polygon, float), xx, yy)
    lost = (out.ramp != "") & ~keep
    out.ramp[~keep] = out.layer[~keep] = out.part[~keep] = ""
    edge = [(x, y) for y, x in zip(*np.nonzero(out.ramp != ""))
            if any(0 <= x + dx < w and 0 <= y + dy < h and lost[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (0, 2), (2, 0), (-2, 0)))]
    rng = np.random.default_rng(seed)
    for n, (x, y) in enumerate(edge):
        paint(out, x, y, "0" if rng.random() < .55 else "1", "damage")
        if n % 11 == 4:
            paint(out, x, y, "o", "glow")
        if n % 17 == 8:
            paint(out, x, y, "V", "glow")
    return out


def jobs(craft):
    echo = lambda: importlib.import_module("craft.echo")
    out = {}
    for ship in ("kestrel", "manta", "wraith"):
        out[f"echo_{ship}"] = lambda s=ship: echo().echo(s).save()
        out[f"mirror_{ship}"] = lambda s=ship: echo().mirror(s).save()
    layers = ["hull", "damage", "markings", "glow"]
    out["satellite"] = lambda: craft("satellite", "enemies", [190] * 12 + [100] * 3, [("tumble", 0, 11), ("wreck", 12, 14)], layers)
    out["station"] = lambda: craft("station", "enemies", [220] * 4 + [90] * 3 + [100] * 3,
                                   [("level", 0, 3), ("damaged", 4, 6), ("wreck", 7, 9)], layers)
    for gun in ("mix", "shard", "void"):
        out[f"station_turret_{gun}"] = (lambda g: lambda: turret(craft, g, layers))(gun)
    out["station_stump"] = lambda: turret(craft, "stump", layers)
    return out


def turret(craft, gun, layers):
    mod = importlib.import_module("craft.station_turrets")
    mod.GUN = gun
    if gun == "stump":
        craft("station_turrets", "enemies", [100], [("stump", 0, 0)], layers, name="station_stump")
    else:
        craft("station_turrets", "enemies", [80] * 16, [("dir", 0, 15)], layers, name=f"station_turret_{gun}")
