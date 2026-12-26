"""Build jobs for the Act I enemy aircraft: tags, layers and the per-frame gun and nozzle slices."""
import importlib

from craft import navy

HEADINGS = ["hull", "canopy", "guns", "markings", "glow"]
STATES = ["hull", "damage", "canopy", "guns", "markings", "glow"]
FLICKER = [120, 90, 90, 90]


def turning(craft, name, module):
    """A sixteen-heading set; every anchor is carried round with the airframe."""
    mod = importlib.import_module(f"craft.{module}")
    slices = [(n, [(k, *navy.project(p, k * 22.5, mod.CENTRE)) for k in range(16)]) for n, p in mod.ANCHORS.items()]
    craft(module, "enemies", [80] * 16, [("dir", 0, 15)], HEADINGS, name=name, pivots=slices)


def states(craft, name, module):
    """One level frame and three flickering damaged ones."""
    mod = importlib.import_module(f"craft.{module}")
    slices = [(n, [(k, *p) for k in range(4)]) for n, p in mod.SLICES.items()]
    craft(module, "enemies", FLICKER, [("level", 0, 0), ("damaged", 1, 3)], STATES, name=name, pivots=slices)


def jobs(craft):
    return {"wing": lambda: turning(craft, "wing", "wing"),
            "ace": lambda: turning(craft, "ace", "ace"),
            "bomber": lambda: states(craft, "bomber", "bomber"),
            "carrier": lambda: states(craft, "carrier", "carrier")}
