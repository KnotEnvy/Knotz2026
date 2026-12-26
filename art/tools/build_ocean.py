"""Sources for the monsoon: ships of the supply line, the drowned rig, things adrift, waterspouts and burning oil."""
from functools import partial

import numpy as np

import forge
import harbour
import life
import ocean
import palette
import spray
from build_yards import SWELL, write

SHIPS = {
    "tanker": dict(make=ocean.tanker, size=(77, 267), heading=0, sway=1.6),
    "tanker_bow": dict(make=partial(ocean.tanker, "bow"), size=(89, 177), heading=11, sway=4, foot=(44, 142)),
    "tanker_stern": dict(make=partial(ocean.tanker, "stern"), size=(99, 153), heading=-16, sway=3, foot=(50, 24)),
    "freighter": dict(make=ocean.freighter, size=(59, 213), heading=0, sway=2.4),
    "dock": dict(make=ocean.dock, size=(83, 173), heading=0, sway=1.6),
    "barque": dict(make=ocean.barque, size=(69, 193), heading=0, sway=5, foot=(34, 112)),
    "lightship": dict(make=ocean.lightship, size=(33, 109), heading=0, sway=5, foot=(16.5, 60)),
    "crate_red": dict(make=partial(ocean.crate, "redlead", sunk=1), size=(29, 29), heading=38, sway=14),
    "crate_teal": dict(make=partial(ocean.crate, "tarnish"), size=(29, 29), heading=-64, sway=12),
    "crate_tin": dict(make=partial(ocean.crate, "tin", sunk=1.6), size=(29, 29), heading=100, sway=12),
    "capsized": dict(make=ocean.capsized, size=(69, 97), heading=28, sway=6),
    "timber_a": dict(make=partial(ocean.timber, 2), size=(61, 61), heading=52, sway=9),
    "timber_b": dict(make=partial(ocean.timber, 7), size=(61, 61), heading=-34, sway=9),
    "life_raft": dict(make=ocean.raft, size=(29, 29), heading=20, sway=12),
}


def ship(name):
    spec = dict(SHIPS[name])
    renders, masks = life.afloat(spec.pop("make"), spec.pop("size"), spec.pop("heading"), **spec)
    names = [n for n in ("hull", "deck", "super", "glow") if any((r.layer == n).any() for r in renders)]
    write(name, [("waterline", masks)] + [(n, [r.image(n) for r in renders]) for n in names], SWELL, [("rock", 0, 5)])


def rig():
    r = forge.render(ocean.rig().moved(0, 0, 7), (211, 191), forge.spin(14, 17, -13), centre=(112, 104), relief=1.4)
    dry = (r.ramp != "") & (r.height >= 0)
    keep = lambda image, on: np.where(on[..., None], image, 0).astype(np.uint8)
    tone = np.where(dry & (r.height < 3), 255, np.where(dry, 1, 0))
    depth = np.dstack([tone] * 3 + [np.where(dry, 255, 0)]).astype(np.uint8)
    write("rig", [("depth", [depth]), ("seabed", [keep(r.image(), ~dry)]), ("ground", [keep(r.image("hull") + r.image("super"), dry)]), ("glow", [keep(r.image("glow"), dry)])], hidden=("depth",))


def lost():
    """The second evening boat, on her beam ends with her lights still burning."""
    r = forge.render(harbour.liner().moved(0, 0, -3), (121, 235), forge.spin(9, 58, 4), centre=(60, 118), relief=1.4)
    dry = (r.ramp != "") & (r.height >= 0)
    keep = lambda image, on: np.where(on[..., None], image, 0).astype(np.uint8)
    depth = np.dstack([np.where(dry & (r.height < 3), 255, np.where(dry, 1, 0))] * 3 + [np.where(dry, 255, 0)]).astype(np.uint8)
    write("liner_lost", [("depth", [depth]), ("seabed", [keep(r.image(), ~dry)]), ("ground", [keep(r.image("hull") + r.image("deck") + r.image("super"), dry)]), ("glow", [keep(r.image("glow"), dry)])], hidden=("depth",))


WHALES = {
    "whale": dict(), "whale_calf": dict(size=.7, lash=1.4, frame=(41, 67)), "whale_turn": dict(bend=46, heading=-30, frame=(75, 91)), "whale_round": dict(bend=-38, heading=36, frame=(75, 91)),
    "whale_sound": dict(bend=14, heading=-4, pitch=-30, frame=(55, 81)),
}


def whales():
    for name, pose in WHALES.items():
        pose = dict(pose)
        frame, turn = pose.pop("frame", (45, 91)), forge.spin(pose.pop("heading", 14), 0, pose.pop("pitch", 0))
        write(name, [("under", [forge.render(ocean.whale(k * np.pi / 4, **pose), frame, turn, cast=0).image() for k in range(8)])], [190] * 8, [("swim", 0, 7)])


def darkened(image):
    """Oil smoke at night: every tone two steps down its ramp."""
    out = image.copy()
    for step in range(5):
        out[(image[..., :3] == palette.rgb("smoke", step)).all(2) & (image[..., 3] > 0), :3] = palette.rgb("smoke", max(0, step - 2))
    return out


def weather():
    write("waterspout", [("art", [ocean.spout(k) for k in range(12)])], [70] * 12, [("turn", 0, 11)])
    for name, size, seed in (("sea_fire", (41, 25), 0), ("sea_fire_small", (27, 17), 3)):
        write(name, [("glow", [ocean.blaze(k, 8, size, seed) for k in range(8)])], [80] * 8, [("burn", 0, 7)])

    puffs = [darkened(i) for seed in (5, 19) for i in spray.puffs(43, 11, 9, 13, seed)[:8]] + [darkened(i) for seed in (7, 23) for i in spray.puffs(43, 5, 5, 13, seed)[:8]]
    write("pall", [("art", puffs)], [150] * 32, [("a", 0, 7), ("b", 8, 15), ("low_a", 16, 23), ("low_b", 24, 31)])


JOBS = {**{f"ocean/{n}": partial(ship, n) for n in SHIPS}, "ocean/rig": rig, "ocean/lost": lost, "ocean/whales": whales, "ocean/weather": weather}
