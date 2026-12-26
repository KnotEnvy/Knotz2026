"""Build every .aseprite source from its model: python art/tools/build.py [name ...]"""
import importlib
import sys
from dataclasses import replace

import numpy as np

import aseio
import blast
import flora
import forge
import lettering
import palette
import pixels
import sector1
import water
from palette import ART

FLEET = [(f"{r} {i}", c) for r, cols in palette.FLEET.items() for i, c in enumerate(cols)]
LAND = [(f"{r} {i}", c) for r, cols in palette.SECTOR1.items() for i, c in enumerate(cols)]


def craft(module, group, durations, tags, layers, name=None, pivots=(), finish=None):
    """Split each lit frame into editable layers: bare structure, then paintwork, then everything named in layers."""
    mod = importlib.import_module(f"craft.{module}")
    lit = mod.frames()
    bare_model = mod.model
    mod.model = lambda *a: (lambda m: replace(m, decals=[d for d in m.decals if d.layer != "markings"]))(bare_model(*a))
    bare = mod.frames()
    mod.model = bare_model
    if finish:
        finish(lit, bare)
    stacks = {n: [] for n in layers}
    for full, base in zip(lit, bare):
        whole = full.image()
        used = np.zeros(whole.shape[:2], bool)
        for n in layers:
            if n in ("markings", "waterline"):
                continue
            stacks[n].append(base.image(n))
            used |= stacks[n][-1][..., 3] > 0
        if "markings" in stacks:
            under = np.zeros_like(whole)
            for n in layers:
                if n not in ("markings", "waterline"):
                    top = stacks[n][-1]
                    under[top[..., 3] > 0] = top[top[..., 3] > 0]
            diff = (under != whole).any(-1) & (whole[..., 3] > 0)
            stacks["markings"].append(np.where(diff[..., None], whole, 0).astype(np.uint8))
        if "waterline" in stacks:
            mask = np.zeros_like(whole)
            mask[(full.part == "keel") | ((full.part == "side") & (full.height < 1.0))] = (*palette.rgb("foam", 1), 255)
            stacks["waterline"].append(mask)
    size = mod.SIZE
    aseio.write(ART / group / f"{name or module}.aseprite", size, list(stacks.items()), durations, tags, pivots, FLEET)


def plain(path, frames, durations, tags=(), layer="art", pivots=(), colours=FLEET):
    h, w = frames[0].shape[:2]
    aseio.write(ART / f"{path}.aseprite", (w, h), [(layer, frames)], durations, tags, pivots, colours)


def project(point, turn, centre):
    p = turn @ np.array(point, float)
    return int(np.floor(centre[0] + p[0])), int(np.floor(centre[1] + p[1] * np.cos(forge.LEAN) - p[2] * np.sin(forge.LEAN)))


def kestrel():
    from craft.kestrel import BANKS
    turns = [forge.spin(bank=b) for b in BANKS]
    marks = {"nozzle_l": (-3, 20.5, 2), "nozzle_r": (3, 20.5, 2), "gun_l": (-11, -13, 3), "gun_r": (11, -13, 3)}
    pivots = [(n, [(i, *project(p, t, (25.5, 26))) for i, t in enumerate(turns)]) for n, p in marks.items()]
    craft("kestrel", "aircraft", [80] * 7, [("bank", 0, 6)], ["hull", "canopy", "markings"], pivots=pivots)


def scout():
    craft("scout", "enemies", [80] * 16, [("dir", 0, 15)], ["hull", "canopy", "markings"])


EMBERS = [((34, 18), ["..2..", ".343.", ".2542", "1354.", ".243.", "..32.", "...1."]), ((7, 19), ["1..", "23.", ".42", "343", ".32", "..1"])]


def bomber():
    mod = importlib.import_module("craft.bomber")
    single = mod.frames
    mod.frames = lambda: (lambda f: [f[0]] + [forge.render(mod.model(True), mod.SIZE, forge.spin(heading=180), centre=(25.5, 25)) for _ in range(3)])(single())

    def burn(lit, bare):
        for k in range(1, 4):
            for (x, y), rows in EMBERS:
                shift = [0, 1, -1][k - 1]
                hot = {c: ("fire", min(5, max(1, int(c) + shift))) for c in "12345"}
                for r in (lit[k], bare[k]):
                    keep = r.ramp.copy()
                    forge.touch(r, rows, (x, y), hot, layer="glow")
                    gone = keep == ""
                    r.ramp[gone] = ""
    craft("bomber", "enemies", [120, 90, 90, 90], [("level", 0, 0), ("damaged", 1, 3)], ["hull", "damage", "canopy", "markings", "glow"], finish=burn)
    mod.frames = single


def gunboat():
    from craft.gunboat import MOUNT
    x, y = project((*MOUNT, 6.4), forge.spin(180), (18.5, 40))
    craft("gunboat", "enemies", [100], [("level", 0, 0)], ["waterline", "hull", "deck", "super", "glow"], pivots=[("pivot", [(0, 18, 40)]), ("turret", [(0, x, y)])])


def deck_turret():
    craft("deck_turret", "enemies", [80] * 16, [("dir", 0, 15)], ["hull", "guns", "markings"], pivots=[("pivot", [(0, 14, 16)])])


def effects():
    frames = blast.Blast().images()
    plain("fx/blast_medium", frames, [40, 50, 60, 60, 70, 70, 80, 80, 90, 90, 100, 110], [("burst", 0, len(frames) - 1)], "glow")
    g = pixels.grid
    plain("fx/kestrel_shot", [g(t) for t in pixels.SHOT], [50, 50], [("fly", 0, 1)], "glow")
    plain("fx/kestrel_muzzle", [g(t) for t in pixels.MUZZLE], [33, 33], [("flash", 0, 1)], "glow", [("pivot", [(0, 4, 6)])])
    plain("fx/kestrel_flame", [g(t) for t in pixels.FLAME], [50, 50, 50], [("burn", 0, 2)], "glow", [("pivot", [(0, 2, 0)])])
    plain("fx/shot_round", [g(t) for t in pixels.ROUND], [90, 90], [("fly", 0, 1)], "glow")
    plain("fx/shot_needle", pixels.needle_frames(), [80] * 16, [("dir", 0, 15)], "glow")
    plain("fx/pickup_power", pixels.power_frames(), [260] + [60] * 6 + [160], [("idle", 0, 7)], "glow")


def lettering_sheets():
    for font in ("small", "large"):
        order, frames = lettering.sheet(font)
        aseio.write(ART / f"ui/font_{font}.aseprite", frames[0].shape[1::-1], [("ink", frames)], [100] * len(frames),
                    [(f"u{ord(c):04x}", i, i) for i, c in enumerate(order)], (), FLEET)


def world():
    for name, make in sector1.CHUNKS.items():
        c = make()
        depth = np.dstack([c.depth] * 3 + [np.where(c.depth > 0, 255, 0)]).astype(np.uint8)
        h, w = c.depth.shape
        aseio.write(ART / f"world/{name}.aseprite", (w, h), [("depth", [depth]), ("seabed", [c.seabed]), ("ground", [c.ground]), ("canopy", [c.canopy])],
                    [100], (), (), LAND, hidden=("depth",))
    props = {"palm": [flora.render(flora.palm(s, 10.5 + s % 3 * 1.2, 7 + s % 3), (33, 33), (16.5, 19)) for s in range(1, 9)],
             "crown": [flora.render(flora.crown(s, r, r * .9), (35, 35)) for s, r in ((1, 5.5), (2, 7), (3, 7), (4, 8.5), (5, 8.5), (6, 10.5))],
             "rock": [flora.render(flora.rock(s, a, b, c), (23, 23)) for s, a, b, c in ((1, 5, 4, 3), (2, 7, 6, 5), (3, 10, 8, 7), (4, 14, 10, 9))],
             "hut": [flora.render(flora.hut(14, 11), (25, 25)), flora.render(flora.hut(9, 8, 4, 4), (25, 25))]}
    for name, frames in props.items():
        plain(f"world/{name}", frames, [100] * len(frames), colours=LAND)
    t = water.tiles()
    ramp = lambda v: (*palette.rgb("water", v), 255)
    swell = np.zeros((*t["ripple"].shape, 4), np.uint8)
    for v, step in ((-1, 1), (0, 2), (1, 3), (2, 4)):
        swell[t["ripple"] == v] = ramp(step)
    net = np.zeros((*t["caustic"].shape, 4), np.uint8)
    for v, step in ((0, 5), (1, 6), (2, 7)):
        net[t["caustic"] == v] = ramp(step)
    grey = lambda a: np.dstack([a, a, a, np.full(a.shape, 255)]).astype(np.uint8)
    steps = np.digitize(np.arange(256), water.DEPTH_STEPS)
    line = np.array([[ramp(s) for s in steps]] * 8, np.uint8)
    for name, image in dict(water_ripple=swell, water_caustic=net, water_foam=grey(t["foam"]), water_gust=grey(t["gust"]), water_shoal=grey(water.shoal_tile()), water_depth_ramp=line).items():
        plain(f"world/{name}", [image], [100], colours=LAND)


JOBS = dict(kestrel=kestrel, scout=scout, bomber=bomber, gunboat=gunboat, deck_turret=deck_turret, effects=effects, lettering=lettering_sheets, world=world)

if __name__ == "__main__":
    for job in sys.argv[1:] or JOBS:
        JOBS[job]()
        print("built", job)
