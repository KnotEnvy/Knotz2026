"""Build jobs for the sector 5 skyforge: tags, layers and the mount and nozzle slices."""
import importlib

import palette
from forge import spin

from craft import navy, skyforge as sky

HEADINGS = ["hull", "canopy", "guns", "markings", "glow"]
STATES = ["hull", "damage", "canopy", "guns", "markings", "glow"]
FLICKER = [120, 90, 90, 90]
COLD = [(f"{ramp} {i}", c) for ramp in ("chrome", "violet") for i, c in enumerate(palette.RAMPS[ramp])]


def module(name):
    return importlib.import_module(f"craft.{name}")


def fixed(points, count):
    return [(n, [(k, *p) for k in range(count)]) for n, p in points.items()]


def bomber(craft, name, heading):
    """The dive is the plain sprite; the climb is its nose-up twin."""
    mod = module("box_bomber")
    mod.SKIN = name
    single, centre = mod.frames, mod.CENTRE
    sign = 1 if heading == 0 else -1
    seats = {f"gunner_{k}": (int(centre[0]) + x, int(centre[1]) + mod.GALLERY_Y * sign) for k, x in (("l", -7), ("c", 0), ("r", 7))}
    mod.frames = lambda: single(heading)
    craft("box_bomber", "enemies", FLICKER, [("level", 0, 0), ("damaged", 1, 3)], STATES, name=name, pivots=fixed(seats, 4),
          colours=sky.COLOURS + COLD)
    mod.frames = single


def ace(craft, name="sky_ace"):
    mod = module("sky_ace")
    mod.SKIN = name

    def project(point, heading, bank):
        p = spin(heading=heading, bank=bank) @ point
        return navy.project(p, 0, mod.CENTRE)
    rolls = len(mod.ROLL)
    turns = [(k * 22.5, 0) for k in range(16)] + [(180, b) for b in mod.ROLL] + [(k * 22.5, b) for b in navy.BANKS[1:] for k in range(16)]
    slices = [(n, [(k, *project(p, *t)) for k, t in enumerate(turns)]) for n, p in mod.ANCHORS.items()]
    tags = [("dir", 0, 15), ("roll", 16, 15 + rolls), ("left", 16 + rolls, 31 + rolls), ("right", 32 + rolls, 47 + rolls)]
    craft("sky_ace", "enemies", [80] * 16 + [60] * rolls + [80] * 32, tags, HEADINGS, name=name, pivots=slices, colours=sky.COLOURS + COLD)


def turret(craft, name, throat, skin=None):
    mod = module(name)
    mod.SKIN = skin or name
    slices = [("muzzle", [(k, *navy.project(throat, k * 22.5, mod.CENTRE)) for k in range(16)])]
    craft(name, "enemies", [80] * 17, [("dir", 0, 15), ("stump", 16, 16)], STATES, name=skin or name, pivots=slices, colours=sky.COLOURS + COLD)


def foundry(craft, name):
    mod = module(name)
    count = mod.kit.LEVELS * 2 + len(mod.PIECES)
    mounts = {f"bay_{n}": mod.at(*p) for n, p in enumerate(mod.BAYS)}
    mounts |= {f"turret_{n}": mod.at(*p) for n, p in enumerate(getattr(mod, "TURRETS", []))}
    tags = [("level", 0, mod.kit.LEVELS - 1), ("damaged", mod.kit.LEVELS, mod.kit.LEVELS * 2 - 1), ("wreck", mod.kit.LEVELS * 2, count - 1)]
    stacks = [(f"stack_{n}", [(k, *mod.on(x, mod.down(y), 15 if n == mod.SNAPPED and k >= mod.kit.LEVELS else top))
                              for k in range(count)]) for n, (x, y, top) in enumerate(mod.STACKS)]
    craft(name, "enemies", [70] * count, tags, STATES, pivots=fixed(mounts, count) + stacks, colours=sky.COLOURS)


def bay(craft):
    mod = module("foundry_bay")
    craft("foundry_bay", "enemies", [80] * 6, [(n, a, b) for n, (a, b) in mod.FRAMES.items()], STATES, colours=sky.COLOURS)


def jobs(craft):
    return {"box_bomber": lambda: bomber(craft, "box_bomber", 180),
            "box_bomber_north": lambda: bomber(craft, "box_bomber_north", 0),
            "mirror_box_bomber": lambda: bomber(craft, "mirror_box_bomber", 180),
            "mirror_box_bomber_north": lambda: bomber(craft, "mirror_box_bomber_north", 0),
            "mirror_tail_gunner": lambda: turret(craft, "tail_gunner", (0, -10.4, 3.4), "mirror_tail_gunner"),
            "sky_ace": lambda: ace(craft),
            "mirror_sky_ace": lambda: ace(craft, "mirror_sky_ace"),
            "drone": lambda: craft("drone", "enemies", [50] * 4, [("spin", 0, 3)], STATES, colours=sky.COLOURS),
            "tail_gunner": lambda: turret(craft, "tail_gunner", (0, -10.4, 3.4)),
            "foundry_turret": lambda: turret(craft, "foundry_turret", (0, -15.8, 4.6)),
            "foundry_bay": lambda: bay(craft),
            "foundry_small": lambda: foundry(craft, "foundry_small"),
            "foundry_large": lambda: foundry(craft, "foundry_large")}
