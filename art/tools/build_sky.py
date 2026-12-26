"""Sources for the skies of Act II: the cloudscape and what lies under it, what floats among them, the night side of the Earth."""
import numpy as np

import aloft
import cloud
import cloudscape
import cumulus
import earth
import forge
import heavens
import orbital
import palette
import skyworks as works
import weather
import wreckage
from build_yards import write


def grey(value):
    g = np.clip(np.round(value * 255), 1, 255).astype(np.uint8)
    return np.dstack([g, g, g, np.full_like(g, 255)])


def tile(name, image, height):
    write(name, [("art", [image]), ("height", [grey(height)])], hidden=("height",))


def inked(ramp, tone, names):
    image = np.zeros((*tone.shape, 4), np.uint8)
    for k, name in enumerate(names):
        image += cloud.ink(tone, (ramp == k) & (tone >= 0), name)
    return image


def sky():
    (tone, ramp, height), hearts = cloudscape.strips()
    tile("cloudscape", inked(ramp, tone, cloudscape.RAMPS), height)
    write("thunder", [("glow", [cloud.ink(t, t >= 0, "bolt") for pair in hearts for t in pair])], [100] * 2 * len(hearts))


def vapours():
    ramps = ("plum", "soot", "high")
    write("wisp", [("art", [cloud.ink(t, t >= 0, ramp) for ramp in ramps for seed in (0, 1) for t in (cloudscape.wisp(seed, k) for k in range(6))])], [420] * 36, [(f"{ramp} {n}", 6 * (2 * i + n), 6 * (2 * i + n) + 5) for i, ramp in enumerate(ramps) for n in (0, 1)])
    write("steam", [("art", [cloud.ink(t, t >= 0, "soot") for seed in (1, 2, 3) for t in (cloudscape.steam(seed, k) for k in range(10))])], [100] * 30)


def under():
    for name, sheet in (("cloud_bank", cumulus.middle), ("cloud_low", cumulus.below)):
        tone, solid = sheet()
        tile(name, cloud.ink(tone, solid, cumulus.RAMP[sheet.__name__]), solid.astype(float))
    sea = cloudscape.abyss()
    tile("far_sea", cloud.ink(sea, sea >= 0, "deep"), np.ones(sea.shape))


def raised(name, model, size, foot, heading=0):
    r = forge.render(model, size, forge.spin(heading), lean=cloud.LEAN, centre=foot, relief=1.4)
    glow = r.image("glow")
    write(name, [("art", [r.image("hull")])] + ([("glow", [glow])] if glow[..., 3].any() else []), pivots=[("pivot", [(0, int(foot[0]), int(foot[1]))])])


def rooted(name, model, size, foot, wide, seed):
    """Something standing in the deck, once for each hour of its cloud."""
    r = forge.render(model, size, lean=cloud.LEAN, centre=foot, relief=1.4)
    body, glow, tone = r.image("hull"), r.image("glow"), cloudscape.collar(size, foot, wide, seed)
    glow[(body[..., 3] > 0) | (tone >= 0)] = 0
    frames = [np.where((tone >= 0)[..., None], cloud.ink(tone, tone >= 0, ramp), body) for ramp in ("plum", "soot", "high")]
    write(name, [("art", frames), ("glow", [glow] * 3)], [100] * 3, [("plum", 0, 0), ("soot", 1, 1), ("high", 2, 2)], [("pivot", [(0, *foot)])])


def industry():
    rooted("mooring_mast", works.mast(), (93, 183), (42, 142), 25, 2)
    rooted("flare_stack", works.stack(), (85, 163), (42, 122), 26, 6)
    raised("sky_balloon", works.balloon(), (43, 77), (21, 57))
    raised("sky_works", works.slung(), (161, 171), (80, 106), 14)
    raised("sky_liner", works.liner(), (111, 263), (55, 146))
    raised("airship", works.airship(), (53, 113), (26, 66))


def aloft_town():
    raised("sky_town", aloft.town(), (177, 233), (92, 126), 7)


def cranes():
    write("crane", [("art", [aloft.crane(k) for k in range(6)])], [110] * 6, [("fly", 0, 5)])


def lines():
    raised("pipeline_severed", aloft.severed(), (289, 151), (144, 90), 68)
    raised("sky_pipeline", works.pipeline(), (289, 131), (144, 88), 68)


def moving():
    write("far_ship", [("art", [works.far_ship(k) for k in range(4)])], [160] * 4, [("run", 0, 3)], [("pivot", [(0, 13, 12)])])
    write("slag", [("glow", [works.pour(k) for k in range(8)])], [70] * 8, [("pour", 0, 7)], [("pivot", [(0, 7, 1)])])
    write("gas_flare", [("glow", [works.jet(k) for k in range(8)])], [70] * 8, [("burn", 0, 7)], [("pivot", [(0, 7, 40)])])


def night_side():
    ramp, tone, lamp = earth.ground()
    tile("night_earth", inked(ramp, tone, ("night", "soil", "floe", "ember")), lamp)
    ramp, tone, height = weather.weather()
    tile("orbit_weather", inked(ramp, np.maximum(tone, 0), ("vapour", "ember", "boreal")), height)


def over_the_limb():
    step = heavens.aurora()
    tile("orbit_aurora", cloud.ink(step, step >= 0, "curtain"), (step + 1) / 8)
    step, behind = heavens.horizon()
    image = np.zeros((*step.shape, 4), np.uint8)
    for k, (ramp, n) in enumerate(heavens.LIGHTS):
        image[step == k] = (*palette.rgb(ramp, n), 255)
    tile("orbit_limb", image, np.where(behind, .75, step >= 0))


def hard(name, frames, times=100, tags=()):
    write(name, [("art", [r.image() for r in frames])], [times] * len(frames), tags)


def struck(model, size, turn, centre=None):
    return forge.render(model, size, forge.spin(*turn), centre=centre, relief=1.6, cast=2)


def ruins():
    write("station_gate", [("art", [inked(*wreckage.gate(), wreckage.RAMPS)])])
    write("station_hub", [("art", [inked(*wreckage.hub(), wreckage.RAMPS)])])
    hard("dead_ferry", [struck(orbital.ferry(), (151, 217), (12, 10, 6), (78, 112))])
    hard("dead_quay", [struck(orbital.quay(), (125, 341), (-5, -6, 2), (76, 172))])
    hard("dead_hull", [struck(orbital.skeleton(), (117, 273), (-8, 8, 4), (57, 140))])


def instrument():
    r = forge.render(orbital.atlas(), (239, 239), centre=(119, 119), relief=1.6, cast=2)
    write("atlas", [("art", [r.image()]), ("glow", [r.image("glow")])])


def tumbling():
    hard("dead_satellite", [struck(orbital.satellite(), (67, 67), (34 + 8 * np.sin(k / 16 * 2 * np.pi), k * 22.5, 18)) for k in range(16)], 260, [("roll", 0, 15)])
    for name, size, k, frames in (("debris_far", 13, .32, 8), ("debris_mid", 25, .66, 8), ("debris_near", 41, 1.12, 12)):
        turns = lambda kind: [struck(orbital.scrap(kind, k), (size, size), (30 + 360 * f / frames, 360 * f / frames, 24)) for f in range(frames)]
        hard(name, turns("wing") + turns("tank") + turns("truss"), 90, [(t, i * frames, i * frames + frames - 1) for i, t in enumerate("abc")])


JOBS = {"orbit/earth": night_side, "orbit/heavens": over_the_limb, "orbit/ruins": ruins, "orbit/atlas": instrument, "orbit/tumbling": tumbling, "sky/industry": industry, "sky/lines": lines, "sky/moving": moving, "sky/cloudscape": sky, "sky/under": under, "sky/vapours": vapours, "sky/town": aloft_town, "sky/cranes": cranes}
