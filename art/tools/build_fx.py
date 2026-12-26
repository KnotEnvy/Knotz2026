"""Effects sources: explosions, spray, sparks, debris, shields and pickups. Jobs are registered in build.py."""
import aseio
import palette
import pickups
import sparks as metal
import spray
import blast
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


def small():
    variants("blast_small", {"burst": blast.small().images(), "burst_b": blast.small().images(True)}, [30, 30, 40, 50, 50, 60, 70, 80])


def medium():
    variants("blast_medium", {"burst": blast.medium().images(), "burst_b": blast.medium().images(True)}, [33, 40, 50, 60, 60, 70, 70, 80, 90, 90, 100, 110])


LARGE = [40, 50, 60, 60, 70, 70, 80, 80, 80, 90, 90, 100, 100, 110, 110, 120, 130, 140]


def large():
    images = blast.large().images()
    plain("blast_large", images, LARGE, [("burst", 0, len(images) - 1)])


def ship():
    images = blast.ship()
    plain("blast_ship", images, [50] * 6 + [60] * 4 + [80] * 6 + [100] * 4 + [120] * 4, [("burst", 0, len(images) - 1)])


def shells():
    variants("shell_small", {"burst": blast.shell(0).images(), "burst_b": blast.shell(0).images(True)}, [30, 40, 50, 50, 60, 70, 80])
    variants("shell_medium", {"burst": blast.shell(1).images(), "burst_b": blast.shell(1).images(True)}, [33, 40, 50, 60, 60, 70, 80, 90, 100, 110])
    images = blast.shell(2).images()
    plain("shell_large", images, LARGE, [("burst", 0, len(images) - 1)])


def specials():
    for make in (blast.nova, blast.barrier, blast.storm):
        images = make().images()
        plain(f"special_{make.__name__}", images, [33, 40, 45, 50, 55, 60, 70, 80], [("burst", 0, len(images) - 1)])


def smoke():
    variants("smoke", {"puff": blast.billow(5.6, 9).images()[1:], "puff_b": blast.billow(5, 9).images(True)[1:], "wisp": blast.billow(3.2, 7).images()[1:]}, 80)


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


JOBS = {"fx/small": small, "fx/medium": medium, "fx/large": large, "fx/ship": ship, "fx/shells": shells, "fx/specials": specials, "fx/smoke": smoke, "fx/water": water, "fx/sparks": sparks,
        "fx/shields": shields, "fx/pickups": capsules}
