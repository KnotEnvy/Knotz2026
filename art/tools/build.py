"""Build every .aseprite source from its model: python art/tools/build.py [name ...]"""
import importlib
import sys
from concurrent.futures import ProcessPoolExecutor
from dataclasses import replace

import numpy as np

import aseio
import build_fx
import build_world
import forge
import lettering
import palette
import pixels
from palette import ART

FLEET = [(f"{r} {i}", c) for r, cols in palette.FLEET.items() for i, c in enumerate(cols)]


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


FIRES = [(3, ["..2..", ".232.", ".343.", "24542", "1355.", ".243.", "..21."]), (2, [".2..", "243.", "3542", "1343", ".21."]), (2, ["..2.", ".343", "2454", ".321"])]


def gunboat(name="gunboat", heading=180):
    mod = importlib.import_module("craft.gunboat")
    single, centre = mod.frames, (23.5, 40)
    turns = mod.turns(heading)
    mod.frames = lambda: single(heading)

    def burn(lit, bare):
        for k in range(6, 9):
            for n, wound in enumerate(mod.WOUNDS):
                wide, rows = FIRES[n]
                x, y = project(wound, turns[k], centre)
                shift = (0, 1, -1)[(k + n) % 3]
                rows = [r[::-1] for r in rows] if (k + n) % 2 else rows
                hot = {c: ("fire", min(6, max(1, int(c) + shift))) for c in "12345"}
                for r in (lit[k], bare[k]):
                    keep = r.ramp.copy()
                    forge.touch(r, rows, (x - wide + 1, y - len(rows) + 2), hot, layer="glow")
                    r.ramp[keep == ""] = ""
    seat = [(k, *project((*mod.MOUNT, 6.4), t, centre)) for k, t in enumerate(turns)]
    craft("gunboat", "enemies", [260, 220, 260, 260, 220, 260, 90, 90, 90, 100], [("level", 0, 5), ("damaged", 6, 8), ("wreck", 9, 9)],
          ["waterline", "hull", "deck", "super", "damage", "glow"], name=name, pivots=[("pivot", [(0, 23, 40)]), ("turret", seat)], finish=burn)
    mod.frames = single


def gunboat_north():
    gunboat("gunboat_north", 0)


def deck_turret():
    craft("deck_turret", "enemies", [80] * 16, [("dir", 0, 15)], ["hull", "guns", "markings"], pivots=[("pivot", [(0, 20, 22)])])


def effects():
    g = pixels.grid
    plain("fx/kestrel_shot", [g(t) for t in pixels.SHOT], [50, 50], [("fly", 0, 1)], "glow")
    plain("fx/kestrel_muzzle", [g(t) for t in pixels.MUZZLE], [33, 33], [("flash", 0, 1)], "glow", [("pivot", [(0, 4, 6)])])
    plain("fx/kestrel_flame", [g(t) for t in pixels.FLAME], [50, 50, 50], [("burn", 0, 2)], "glow", [("pivot", [(0, 2, 0)])])
    plain("fx/shot_round", [g(t) for t in pixels.ROUND], [90, 90], [("fly", 0, 1)], "glow")
    plain("fx/shot_needle", pixels.needle_frames(), [80] * 16, [("dir", 0, 15)], "glow")


def lettering_sheets():
    for font in ("small", "large"):
        order, frames = lettering.sheet(font)
        aseio.write(ART / f"ui/font_{font}.aseprite", frames[0].shape[1::-1], [("ink", frames)], [100] * len(frames),
                    [(f"u{ord(c):04x}", i, i) for i, c in enumerate(order)], (), FLEET)


JOBS = dict(kestrel=kestrel, scout=scout, bomber=bomber, gunboat=gunboat, gunboat_north=gunboat_north, deck_turret=deck_turret, effects=effects, lettering=lettering_sheets)
JOBS.update({**build_world.JOBS, **build_fx.JOBS})


def run(job):
    JOBS[job]()
    return job


if __name__ == "__main__":
    with ProcessPoolExecutor(8) as pool:
        for job in pool.map(run, [j for j in JOBS if not sys.argv[1:] or any(j.startswith(a) for a in sys.argv[1:])]):
            print("built", job)
