"""Build every .aseprite source from its model: python art/tools/build.py [name ...]"""
import importlib
import sys
from concurrent.futures import ProcessPoolExecutor
from dataclasses import replace

import numpy as np

import aseio
import arms
import bullets
import dread
import folk
import build_fx
import build_ocean
import build_sky
import build_world
import build_yards
import forge
import fortress
import offing
import palette
import sea
import shallows
import shots
import survivors
from craft import act1, act1_fleets, act5, angler, balloonist, copycat, crane, downed, torch_crown, giant, giant_parts, giant_wreck, hermit, fireboat, hunter, periscope, halcyon, leviathan, memory, monsoon, omens, postman, puffer, signs, sleepers, sovereign, tether, tug, zero
from palette import ART

FLEET = [(f"{r} {i}", c) for r, cols in palette.FLEET.items() for i, c in enumerate(cols)]


def craft(module, group, durations, tags, layers, name=None, pivots=(), finish=None, colours=FLEET):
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
        for n in layers:
            if n in ("markings", "waterline"):
                continue
            stacks[n].append(base.image(n))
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
    aseio.write(ART / group / f"{name or module}.aseprite", size, list(stacks.items()), durations, tags, pivots, colours)


def plain(path, frames, durations, tags=(), layer="art", pivots=(), colours=FLEET, glow=None):
    h, w = frames[0].shape[:2]
    aseio.write(ART / f"{path}.aseprite", (w, h), [(layer, frames)] + ([("glow", glow)] if glow else []), durations, tags, pivots, colours)


def project(point, turn, centre):
    p = turn @ np.array(point, float)
    return int(np.floor(centre[0] + p[0])), int(np.floor(centre[1] + p[1] * np.cos(forge.LEAN) - p[2] * np.sin(forge.LEAN)))


def sculpted(module):
    """Sprites made with the sculpt package: the module's build() returns finished sheets."""
    def job():
        for sheet in importlib.import_module(f"craft.{module}").build():
            sheet.save()
    return job


FIRES = [(3, ["..2..", ".232.", ".343.", "24542", "1355.", ".243.", "..21."]), (2, [".2..", "243.", "3542", "1343", ".21."]), (2, ["..2.", ".343", "2454", ".321"])]


def gunboat(name="gunboat_north", module="gunboat", colours=FLEET):
    """Bow up the screen, on her way south."""
    mod = importlib.import_module(f"craft.{module}")
    single, centre = mod.frames, (23.5, 40)
    turns = mod.turns(0)
    mod.frames = lambda: single(0)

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
    deck = [(n, [(k, *project(p, t, centre)) for k, t in enumerate(turns)]) for n, p in getattr(mod, "WALK", {}).items()]
    craft(module, "enemies", [260, 220, 260, 260, 220, 260, 90, 90, 90, 100], [("level", 0, 5), ("damaged", 6, 8), ("wreck", 9, 9)],
          ["waterline", "hull", "deck", "super", "damage", "glow"], name=name, pivots=[("pivot", [(0, 23, 40)]), ("turret", seat)] + deck, finish=burn,
          colours=colours)
    mod.frames = single


def deck_turret():
    craft("deck_turret", "enemies", [80] * 16, [("dir", 0, 15)], ["hull", "guns", "markings"], pivots=[("pivot", [(0, 20, 22)])])


SCULPTED = ("kestrel", "manta", "wraith", "escort", "player_fx", "vesper", "vesper_parts")
JOBS = {
    **{k: sculpted(k) for k in SCULPTED},
    **{k: sculpted(k) for k in ("aurelia", "aurelia_parts")},
    **{k: sculpted(k) for k in ("crown", "crown_parts")},
    "homeship": sculpted("homeship"),
    "gunboat_north": gunboat,
    "deck_turret": deck_turret,
    **build_world.JOBS,
    **folk.JOBS,
    **shallows.JOBS,
    **offing.JOBS,
    **sea.JOBS,
    **fortress.JOBS,
    **build_fx.JOBS,
    **dread.JOBS,
    **build_yards.JOBS,
    **build_ocean.JOBS,
    **build_sky.JOBS,
    **act1.jobs(craft, plain),
    **act1_fleets.jobs(craft, gunboat),
    **downed.jobs(),
    **survivors.JOBS,
    **angler.jobs(craft, plain),
    **torch_crown.jobs(craft),
    **hermit.jobs(),
    **puffer.jobs(),
    **fireboat.jobs(),
    **periscope.jobs(),
    **postman.jobs(),
    **balloonist.jobs(),
    **copycat.jobs(),
    **crane.jobs(),
    **sleepers.jobs(),
    **tug.jobs(),
    **monsoon.jobs(craft),
    **leviathan.jobs(craft),
    **omens.jobs(),
    **halcyon.jobs(craft),
    **sovereign.jobs(),
    **memory.jobs(),
    **act5.jobs(craft),
    **hunter.jobs(craft),
    **zero.jobs(craft),
    **tether.jobs(plain),
    **bullets.jobs(plain),
    **shots.jobs(plain),
    **arms.jobs(plain),
    **signs.jobs(plain),
    "giant": giant.build,
    "giant_parts": giant_parts.build,
    "giant_wreck": giant_wreck.build,
}


def run(job):
    JOBS[job]()
    return job


if __name__ == "__main__":
    with ProcessPoolExecutor(8) as pool:
        for job in pool.map(run, [j for j in JOBS if not sys.argv[1:] or any(j.startswith(a) for a in sys.argv[1:])]):
            print("built", job)
