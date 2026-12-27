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
    write("wisp", [("art", [cloud.ink(t, t >= 0, ramp) for ramp in ramps for seed in (0, 1) for t in (cumulus.wisp(seed, k) for k in range(6))])], [420] * 36, [(f"{ramp} {n}", 6 * (2 * i + n), 6 * (2 * i + n) + 5) for i, ramp in enumerate(ramps) for n in (0, 1)])
    write("steam", [("art", [cloud.ink(t, t >= 0, "soot") for seed in (1, 2, 3) for t in (cloudscape.steam(seed, k) for k in range(10))])], [100] * 30)


def under():
    tone, solid = cumulus.middle()
    tile("cloud_bank", cloud.ink(tone, solid, "high"), solid.astype(float))
    sea = cloudscape.abyss()
    tile("far_sea", cloud.ink(sea, sea >= 0, "deep"), np.ones(sea.shape))


def raised(name, model, size, foot, heading=0):
    r = forge.render(model, size, forge.spin(heading), lean=cloud.LEAN, centre=foot, relief=1.4)
    glow = r.image("glow")
    write(name, [("art", [r.image("hull")])] + ([("glow", [glow])] if glow[..., 3].any() else []), pivots=[("pivot", [(0, int(foot[0]), int(foot[1]))])])


HAZE = dict(tin=(2, 5), ochre=(2, 4), rust=(1, 4), iron=(0, 3), smoke=(0, 2))


def hazed(name, model, size, foot, scale, hours=("rosy", "plum", "soot", "high")):
    """A craft far below the flight level, in the haze over the deck: smaller, and in the tones of its hour's cloud. One frame for each hour."""
    r = forge.render(model, size, forge.spin(0) * scale, lean=cloud.LEAN, centre=foot, relief=1.4)
    glow, solid = r.image("glow"), (r.ramp != "") & (r.layer == "hull")
    frames = []
    for hour in hours:
        frame = np.zeros((size[1], size[0], 4), np.uint8)
        for y, x in zip(*np.nonzero(solid)):
            ramp, level = r.ramp[y, x], r.level[y, x]
            if ramp == "redlead":
                frame[y, x] = (*palette.rgb("kiln", min(1, level // 3)), 255)
                continue
            low, top = HAZE[ramp]
            frame[y, x] = (*palette.rgb(hour, low + round(level / (len(palette.RAMPS[ramp]) - 1) * (top - low))), 255)
        frames.append(frame)
    write(name, [("art", frames), ("glow", [glow] * len(frames))], [100] * len(frames), [(hour, n, n) for n, hour in enumerate(hours)], [("pivot", [(0, int(foot[0]), int(foot[1]))])])


def rooted(name, model, size, foot, hours):
    """Something standing in the deck, once for each hour of its cloud."""
    r = forge.render(model, size, lean=cloud.LEAN, centre=foot, relief=1.4)
    body, glow, tone = r.image("hull"), r.image("glow"), cumulus.collar(size, foot)
    glow[(body[..., 3] > 0) | (tone >= 0)] = 0
    frames = [np.where((tone >= 0)[..., None], cloud.ink(tone, tone >= 0, ramp), body) for ramp in hours]
    write(name, [("art", frames), ("glow", [glow] * len(hours))], [100] * len(hours), [(hour, n, n) for n, hour in enumerate(hours)], [("pivot", [(0, *foot)])])


def industry():
    rooted("mooring_mast", works.mast(), (93, 183), (42, 142), ("plum", "high"))
    rooted("flare_stack", works.stack(), (85, 163), (42, 122), ("soot", "high"))
    raised("sky_works", works.slung(), (161, 171), (80, 106), 14)
    hazed("sky_balloon", works.balloon(), (43, 77), (21, 57), .86)
    hazed("sky_liner", works.liner(), (111, 263), (55, 146), .8, ("plum",))
    hazed("airship", works.airship(), (53, 113), (26, 66), .84)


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
    tile("night_earth", inked(ramp, tone, ("night", "soil", "floe", "ember")), 1 - lamp)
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


def ruins():
    for name in ("gate", "hub"):
        write("station_" + name, [("art", [inked(*getattr(wreckage, name)(), wreckage.RAMPS)])])
    for name, draw in (("dead_ferry", wreckage.ferry), ("dead_quay", wreckage.quay), ("dead_hull", wreckage.hull)):
        write(name, [("art", [inked(*draw(), wreckage.RAMPS)])])


def instrument():
    r = forge.render(orbital.atlas(), (239, 239), centre=(119, 119), relief=1.6, cast=2)
    write("atlas", [("art", [r.image()]), ("glow", [r.image("glow")])])


def tumbling():
    write("dead_satellite", [("art", [inked(*wreckage.satellite(k), wreckage.RAMPS) for k in range(16)])], [260] * 16, [("roll", 0, 15)])
    for name, size, turns in (("debris_far", 13, 8), ("debris_mid", 25, 8), ("debris_near", 41, 16)):
        frames = [inked(*wreckage.scrap(kind, size, k * 16 // turns), wreckage.RAMPS) for kind in ("wing", "tank", "truss") for k in range(turns)]
        write(name, [("art", frames)], [90] * len(frames), [(t, i * turns, i * turns + turns - 1) for i, t in enumerate("abc")])


JOBS = {"orbit/earth": night_side, "orbit/heavens": over_the_limb, "orbit/ruins": ruins, "orbit/atlas": instrument, "orbit/tumbling": tumbling, "sky/industry": industry, "sky/lines": lines, "sky/moving": moving, "sky/cloudscape": sky, "sky/under": under, "sky/vapours": vapours, "sky/town": aloft_town, "sky/cranes": cranes}
