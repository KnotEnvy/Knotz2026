"""Effects sources: explosions, spray, sparks, debris, shields and pickups. Jobs are registered in build.py."""
from concurrent.futures import ProcessPoolExecutor
from functools import partial

import aseio
import beams
import palette
import pickups
import sparks as metal
import spray
import blast
import fronts
import lightning
from palette import ART

INKS = [(f"{r} {i}", c) for ramps in (palette.FLEET, palette.EFFECTS, {k: palette.SECTOR1[k] for k in ("water", "foam")})
        for r, cols in ramps.items() for i, c in enumerate(cols)]


def plain(name, frames, durations, tags=(), layer="glow", pivots=()):
    durations = [durations] * len(frames) if isinstance(durations, int) else durations[:len(frames)]
    h, w = frames[0].shape[:2]
    aseio.write(ART / f"fx/{name}.aseprite", (w, h), [(layer, frames)], durations, tags, pivots, INKS)


def variants(name, sets, durations, layer="glow", pivots=()):
    frames, tags, times = [], [], []
    for tag, images in sets.items():
        tags.append((tag, len(frames), len(frames) + len(images) - 1))
        frames += images
        times += durations[:len(images)] if not isinstance(durations, int) else [durations] * len(images)
    plain(name, frames, times, tags, layer, [(n, [(0, x, y)]) for n, x, y in pivots])


TAGS = ("burst", "burst_b", "burst_c")


def bursts(name, make, seeds, durations, low=0):
    with ProcessPoolExecutor(len(seeds)) as pool:
        images = list(pool.map(make, seeds))
    h, w = images[0][0].shape[:2]
    variants(name, dict(zip(TAGS, images)), durations, pivots=[("pivot", w // 2, h // 2 + low)])


def small():
    bursts("blast_small", blast.small, ((1, 35), (4, 60), (10, 55)), blast.SMALL, 2)


def pop():
    bursts("pop", blast.pop, ((2, 40), (5, 60), (9, 50)), blast.POP, 3)


def medium():
    bursts("blast_medium", blast.medium, (10, 12, 15), blast.MEDIUM, 4)


def large():
    bursts("blast_large", blast.large, ((3, .45), (8, .4)), blast.LARGE, 8)


def ship():
    images = blast.ship()
    plain("blast_ship", images, blast.SHIP, [("burst", 0, len(images) - 1)])


def shells():
    for name, size, seeds, durations in (("small", 0, (4, 5), blast.SMALL), ("medium", 1, (1, 2, 4), blast.MEDIUM), ("large", 2, (9,), blast.LARGE)):
        bursts(f"shell_{name}", partial(blast.shell, size), seeds, durations)


def specials():
    for name, images in (("nova", fronts.nova(272, blast.SPECIAL)), ("barrier", fronts.barrier(272)), ("storm", lightning.storm())):
        plain(f"special_{name}", images, blast.SPECIAL, [("burst", 0, len(images) - 1)])


def smoke():
    variants("smoke", {"puff": blast.smoke(2, 6, 5.2, 7.4), "puff_b": blast.smoke(4, 6, 5.0, 7.8), "wisp": blast.smoke(10, 4, 3.6, 4.8)}, 80, pivots=[("pivot", *blast.PUFF_PIVOT)])


def water():
    for name, shape, times in (("splash", (19, 21, 9, 3.4, 6, 7, 3), 50), ("plume", (41, 43, 19, 7.5, 12, 10, 5), 60), ("splash_large", (73, 79, 36, 14, 21, 12, 8), 70)):
        w, h, _, wide = shape[:4]
        images = spray.plume(*shape)
        plain(name, images, times, [("burst", 0, len(images) - 1)], "art", [("pivot", [(0, w // 2, int(h - wide * 1.8 - 1))])])
    plain("ripple_ring", spray.ripple(33, 8), 80, [("spread", 0, 7)], "art")
    for name, size, seed in (("small", (30, 20), 3), ("medium", (44, 30), 8), ("large", (64, 42), 27)):
        plain(f"oil_{name}", [spray.slick(*size, seed)], 100, (), "art")
    frames, tags = spray.flotsam()
    plain("flotsam", frames, 420, tags, "art")


SKIN = (("aqua", 2), ("aqua", 3), ("aqua", 4))
MIRROR = (("violet", 2), ("violet", 3), ("violet", 4))


def sparks():
    for name, make, times in (("steel", metal.steel, [30, 33, 40, 50]), ("hull", metal.hull, [33, 33, 40, 50, 60, 70]), ("armour", metal.armour, [30, 33, 40, 50]),
                              ("core", metal.core, [33, 40, 50, 60, 70])):
        variants(f"spark_{name}", {"a": make(), "b": make(1)}, times)
    variants("spark_graze", {tag: metal.graze(k) for k, tag in enumerate("abcd")}, 40)
    flash = spray.gun_flash()
    plain("enemy_muzzle", flash, [40, 50] * 16, [("dir", 0, 31)])
    ember = []
    for step, size in ((6, 1.3), (5, 1.1), (4, 1.1), (3, .8), (3, .6), (2, .6)):
        p = spray.Plate(5, 5)
        p.dot(0, 0, size + .7 if size > 1 else size, ("fire", max(2, step - 2)))
        p.dot(0, 0, size * .75, ("fire", step))
        ember.append(p.image())
    plain("ember", ember, 70, [("fade", 0, 5)])
    for kind in spray.SCRAP:
        frames, tags = spray.debris(kind)
        plain(f"debris_{kind}", frames, 50, tags, "art")


def shields():
    hits = [(d, k * 5, k * 5 + 4) for k, d in enumerate(spray.EIGHT)]
    for name, inks, facets, radius in (("shield", SKIN, 0, 32), ("reflector", MIRROR, 8, 37)):
        plain(f"{name}_hit", spray.shield_hit(radius * 2 + 11, radius, inks, facets), [33, 40, 50, 60, 70] * 8, hits)
        plain(f"{name}_idle", spray.shield_idle(radius * 2 + 5, radius, inks, facets=facets), 70, [("idle", 0, 7)])


def capsules():
    for kind in pickups.CARGO:
        plain(f"pickup_{kind}", pickups.frames(kind), [260] + [60] * 6 + [160], [("idle", 0, 7)])


JOBS = {"fx/small": small, "fx/pop": pop, "fx/medium": medium, "fx/large": large, "fx/ship": ship, "fx/shells": shells, "fx/specials": specials, "fx/smoke": smoke, "fx/water": water, "fx/sparks": sparks,
        "fx/shields": shields, "fx/pickups": capsules, **beams.JOBS}
