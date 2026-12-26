"""World sources: island chunks, props, water tiles and wildlife. Jobs are registered in build.py."""
import numpy as np

import aseio
import flora
import life
import palette
import sector1
import water
from palette import ART

LAND = [(f"{r} {i}", c) for r, cols in palette.SECTOR1.items() for i, c in enumerate(cols)]


def plain(name, frames, durations=None, tags=(), layer="art"):
    h, w = frames[0].shape[:2]
    aseio.write(ART / f"world/{name}.aseprite", (w, h), [(layer, frames)], durations or [100] * len(frames), tags, (), LAND)


def chunk(name):
    def job():
        c = sector1.CHUNKS[name]()
        depth = np.dstack([c.depth] * 3 + [np.where(c.depth > 0, 255, 0)]).astype(np.uint8)
        h, w = c.depth.shape
        aseio.write(ART / f"world/{name}.aseprite", (w, h), [("depth", [depth]), ("seabed", [c.seabed]), ("ground", [c.ground]), ("canopy", [c.canopy])],
                    [100], (), (), LAND, hidden=("depth",))
    return job


def props():
    sets = {"palm": [flora.render(flora.palm(s, 10.5 + s % 3 * 1.2, 7 + s % 3), (33, 33), (16.5, 19)) for s in range(1, 9)],
            "crown": [flora.render(flora.crown(s, r, r * .9), (35, 35)) for s, r in ((1, 5.5), (2, 7), (3, 7), (4, 8.5), (5, 8.5), (6, 10.5))],
            "rock": [flora.render(flora.rock(s, a, b, c), (23, 23)) for s, a, b, c in ((1, 5, 4, 3), (2, 7, 6, 5), (3, 10, 8, 7), (4, 14, 10, 9))],
            "hut": [flora.render(flora.hut(14, 11), (25, 25)), flora.render(flora.hut(9, 8, 4, 4), (25, 25))]}
    for name, frames in sets.items():
        plain(name, frames)


def grey(a):
    return np.dstack([a, a, a, np.full(a.shape, 255)]).astype(np.uint8)


def stepped(tile, steps):
    out = np.zeros((*tile.shape, 4), np.uint8)
    for value, step in steps.items():
        out[tile == value] = (*palette.rgb("water", step), 255)
    return out


def water_tiles():
    steps = np.digitize(np.arange(256), water.DEPTH_STEPS)
    line = np.array([[(*palette.rgb("water", s), 255) for s in steps]] * 8, np.uint8)
    images = {"ripple": stepped(water.ripple_tile(), {-1: 1, 0: 2, 1: 3, 2: 4}), "swell": stepped(water.swell_tile(), {-2: 0, -1: 1, 0: 2, 1: 3, 2: 4, 3: 5}),
              "caustic": stepped(water.caustic_tile(), {0: 5, 1: 6, 2: 7}), "foam": grey(water.foam_tile()), "foam_streak": grey(water.streak_tile()),
              "foam_froth": grey(water.froth_tile()), "gust": grey(water.gust_tile()), "depth_ramp": line}
    for name, image in images.items():
        plain(f"water_{name}", [image])
    shoal = grey(water.shoal_tile())
    half = len(shoal) // 2
    plain("water_shoal", [shoal[:half], shoal[half:]], None, [("upper", 0, 0), ("lower", 1, 1)])


def wildlife():
    gulls, tags = life.gull_frames()
    plain("gull", gulls, [90, 80, 80, 110, 80, 90] * 4, tags)
    plain("ray", life.ray_frames(), [140] * 8, [("swim", 0, 7)], "under")
    plain("shoal", life.shoal_frames(), [160] * 8, [("swim", 0, 7)], "under")
    for name, boat in life.BOATS.items():
        boat = dict(boat)
        renders, masks = life.afloat(boat.pop("make"), boat.pop("size"), boat.pop("heading"), **boat)
        names = [n for n in ("hull", "deck", "sail", "canopy") if any((r.layer == n).any() for r in renders)]
        h, w = masks[0].shape[:2]
        aseio.write(ART / f"world/{name}.aseprite", (w, h), [("waterline", masks)] + [(n, [r.image(n) for r in renders]) for n in names],
                    [260, 220, 260, 260, 220, 260], [("rock", 0, 5)], (), LAND + [(f"{r} {i}", c) for r, cols in palette.FLEET.items() for i, c in enumerate(cols)])


JOBS = {**{f"world/{n}": chunk(n) for n in sector1.CHUNKS}, "world/props": props, "world/water": water_tiles, "world/life": wildlife}
