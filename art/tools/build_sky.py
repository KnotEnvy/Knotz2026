"""Sources for the skies of Act II: cloud decks, towers and the anvil, what floats among them, the night side of the Earth."""
from functools import partial

import numpy as np
from scipy import ndimage

import aloft
import cloud
import earth
import forge
import orbital
import skyworks as works
import weather
from build_yards import write


def grey(value):
    g = np.clip(np.round(value * 255), 1, 255).astype(np.uint8)
    return np.dstack([g, g, g, np.full_like(g, 255)])


def ranked(field, soft, low=.04):
    """Heights as even shares of the sheet, so a threshold of .3 opens three tenths of it."""
    smooth = ndimage.gaussian_filter(field, soft, mode="wrap")
    order = smooth.ravel().argsort().argsort().reshape(field.shape) / field.size
    return low + (1 - low) * order


def tile(name, image, height):
    write(name, [("art", [image]), ("height", [grey(height)])], hidden=("height",))


def decks():
    level, near, solid = cloud.deck(320, 960, 5, [60, 46, 32, 22], 27)
    tile("cloud_deck", cloud.ink(level, np.ones_like(solid), "dusk"), ranked(near, 2.2))
    level, near, solid = cloud.deck(320, 480, 19, [40, 28, 18], 22, sink=.7)
    tile("storm_deck", cloud.ink(np.clip((level + 1) // 2, 0, 4), np.ones_like(solid), "murk"), ranked(ndimage.gaussian_filter(near, 8, mode="wrap") + near * .22, 1.4))
    veil = cloud.scud(320, 480, 31)
    tile("cloud_wisps", cloud.ink(np.where(veil > .74, 5, 4), veil > 0, "dusk"), veil)
    sea = cloud.ocean_floor(320, 320, 51)
    tile("far_sea", cloud.ink(sea, sea >= 0, "deep"), np.ones(sea.shape))


TOWERS = {"tower_a": (3, 74, 116), "tower_b": (8, 92, 158), "tower_c": (11, 58, 84), "tower_d": (21, 104, 104), "tower_e": (34, 66, 190)}


def standing(name):
    seed, wide, tall = TOWERS[name]
    w, h = int(wide * 1.9) | 1, int(tall * .74 + wide * 1.75) | 1
    foot = h - int(wide * .72)
    level, _, solid = cloud.shade(cloud.tower(seed, wide, tall), (w, h), cloud.LEAN, shift=(w * .48, foot), sun=cloud.SIDE, floor=.35, foot=(foot - wide * .1, wide * .5), gain=.56, body=.42, reach=40)
    write(name, [("art", [cloud.ink(level, solid, "dusk")])], pivots=[("pivot", [(0, w // 2, foot)])])


def thunderhead():
    """The one great cloud of the crossing, its crown standing far above the deck."""
    size, foot = (221, 277), (100, 208)
    level, _, solid = cloud.shade(cloud.tower(41, 118, 170, 6, 1.9), size, cloud.LEAN, shift=foot, sun=cloud.SIDE, floor=.31, foot=(foot[1] - 8, 62), gain=.5, body=.5, reach=60)
    write("thunderhead", [("art", [cloud.ink(level, solid, "dusk")])], pivots=[("pivot", [(0, *foot)])])


def collar(image, foot, wide, seed):
    """Bank cloud round the foot of something that stands in the deck."""
    h, w = image.shape[:2]
    heap = cloud.Billows(seed)
    rng = heap.rng
    for k in range(15):
        a, r = np.pi * (k / 14 * 1.3 - .15), wide * rng.uniform(.24, .42)
        heap.swell(np.cos(a) * wide * rng.uniform(.75, 1.15), np.sin(a) * wide * rng.uniform(.5, .8) + 4, -r * .5, r, 2, 1)
    level, _, solid = cloud.shade(heap, (w, h), cloud.LEAN, shift=foot, sun=cloud.SIDE, floor=.26, gain=.5, body=.45)
    image[solid] = cloud.ink(level, solid, "dusk")[solid]


def raised(name, model, size, foot, heading=0, bank=0, seed=1):
    r = forge.render(model, size, forge.spin(heading), lean=cloud.LEAN, centre=foot, relief=1.4)
    body, glow = r.image("hull"), r.image("glow")
    if bank:
        collar(body, foot, bank, seed)
        glow[(body[..., 3] > 0)] = 0
    write(name, [("art", [body])] + ([("glow", [glow])] if glow[..., 3].any() else []), pivots=[("pivot", [(0, int(foot[0]), int(foot[1]))])])


def industry():
    raised("mooring_mast", works.mast(), (93, 183), (42, 142), 0, 25, 2)
    raised("flare_stack", works.stack(), (85, 163), (42, 122), 0, 26, 6)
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
    write("far_ship", [("art", [works.far_ship(k) for k in range(4)])], [160] * 4, [("run", 0, 3)], [("pivot", [(0, 5, 7)])])
    write("slag", [("glow", [works.pour(k) for k in range(8)])], [70] * 8, [("pour", 0, 7)], [("pivot", [(0, 7, 1)])])
    write("gas_flare", [("glow", [works.jet(k) for k in range(8)])], [70] * 8, [("burn", 0, 7)], [("pivot", [(0, 7, 40)])])


def inked(ramp, tone, names):
    image = np.zeros((*tone.shape, 4), np.uint8)
    for k, name in enumerate(names):
        image += cloud.ink(tone, (ramp == k) & (tone >= 0), name)
    return image


def night_side():
    ramp, tone, lamp = earth.ground()
    tile("night_earth", inked(ramp, tone, ("night", "soil", "floe", "ember")), lamp)
    ramp, tone, height = weather.weather()
    tile("orbit_weather", inked(ramp, np.maximum(tone, 0), ("vapour", "ember", "boreal")), height)


def hard(name, frames, times=100, tags=()):
    write(name, [("art", [r.image() for r in frames])], [times] * len(frames), tags)


def struck(model, size, turn, centre=None):
    return forge.render(model, size, forge.spin(*turn), centre=centre, relief=1.6, cast=2)


def ruins():
    hard("station_gate", [struck(orbital.gate(), (277, 247), (8, 20, 14))])
    hard("station_hub", [struck(orbital.hub(), (171, 201), (24, 14, 6))])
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


JOBS = {"orbit/earth": night_side, "orbit/ruins": ruins, "orbit/atlas": instrument, "orbit/tumbling": tumbling, "sky/industry": industry, "sky/lines": lines, "sky/moving": moving, "sky/decks": decks, "sky/thunderhead": thunderhead, "sky/town": aloft_town, "sky/cranes": cranes, **{f"sky/{n}": partial(standing, n) for n in TOWERS}}
