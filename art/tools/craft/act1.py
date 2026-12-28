"""Build jobs for the Act I enemy aircraft: tags, layers and the per-frame gun and nozzle slices."""
import importlib

import numpy as np

import palette

from craft import navy

HEADINGS = ["hull", "canopy", "guns", "markings", "glow"]
STATES = ["hull", "damage", "canopy", "guns", "markings", "glow"]
FLICKER = [120, 90, 90, 90]


def turning(craft, name, module):
    """Sixteen headings level, banked left and banked right, then any further banks the module rolls through; every anchor is carried round
    with the airframe."""
    mod = importlib.import_module(f"craft.{module}")
    rolls = getattr(mod, "ROLLS", ())
    turns = [(k * 22.5, bank) for bank in navy.BANKS + rolls for k in range(16)]
    slices = [(n, [(i, *navy.project(p, heading, mod.CENTRE, bank=bank)) for i, (heading, bank) in enumerate(turns)])
              for n, p in mod.ANCHORS.items()]
    craft(module, "enemies", [80] * len(turns), navy.TURNS + ([("roll", 48, len(turns) - 1)] if rolls else []), HEADINGS, name=name, pivots=slices)


def states(craft, name, module):
    """One level frame and three flickering damaged ones."""
    mod = importlib.import_module(f"craft.{module}")
    slices = [(n, [(k, *p) for k in range(4)]) for n, p in mod.SLICES.items()]
    craft(module, "enemies", FLICKER, [("level", 0, 0), ("damaged", 1, 3)], STATES, name=name, pivots=slices)


def capital(craft, module="mini", **kw):
    """A mid-boss: every pose whole, hurt and crippled, then one frame per part it sheds, each with a mark at its own middle."""
    mod = importlib.import_module(f"craft.{module}")
    frames = mod.frames()
    whole = 3 * mod.POSES
    pieces = [(whole + n, *mod.pivot(r)) for n, r in enumerate(frames[whole:])]
    centre = (int(mod.CENTRE[0]), int(mod.CENTRE[1]))
    slices = [(n, [(k, *navy.project(p, 0, mod.CENTRE)) for k in range(whole)]) for n, p in mod.SLICES.items()]
    slices.append(("pivot", [(0, *centre)]))
    slices.append(("mass", [(k, *centre) for k in range(whole)] + pieces))
    tags = [("level", 0, mod.POSES - 1), ("damaged", mod.POSES, 2 * mod.POSES - 1), ("crippled", 2 * mod.POSES, whole - 1), ("wreck", whole, len(frames) - 1)]
    craft(module, "enemies", [100] * len(frames), tags, STATES, pivots=slices, **kw)


def fire(plain):
    """The small fires a wounded mid-boss carries: a flame and a lick, three frames each, all light."""
    key = {c: palette.rgb(*navy.KEY[c]) for c in "FfeEHh"}
    def cell(rows):
        out = np.zeros((9, 7, 4), np.uint8)
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch in key:
                    out[9 - len(rows) + y, (7 - len(row)) // 2 + x] = (*key[ch], 255)
        return out
    plain("enemies/mini_fire", [cell(r) for r in navy.FLAMES + navy.LICKS], [90] * 6, [("flame", 0, 2), ("lick", 3, 5)], layer="glow", pivots=[("pivot", [(0, 3, 8)])])


def jobs(craft, plain):
    return {"scout": lambda: turning(craft, "scout", "scout"),
            "wing": lambda: turning(craft, "wing", "wing"),
            "ace": lambda: turning(craft, "ace", "ace"),
            "bomber": lambda: states(craft, "bomber", "bomber"),
            "carrier": lambda: states(craft, "carrier", "carrier"),
            "mini": lambda: capital(craft),
            "mini_fire": lambda: fire(plain)}
