"""Build jobs for the later sectors' squadrons: sector 1's tags, layers and slices under a suffix, in each squadron's own inks."""
import importlib
from functools import partial

from craft import act1, heron, scout_mirror, squadron as sq

SQUADRONS = {"harbour": sq.HARBOUR, "crown": sq.CROWN}


def carrier(craft, name):
    """Turning rotors or breathing lamps: a whole carrier is never still, so level is a short loop."""
    mod = importlib.import_module(f"craft.{name}")
    count = mod.LEVELS + 3
    slices = [(n, [(k, *p) for k in range(count)]) for n, p in mod.SLICES.items()]
    craft(name, "enemies", [getattr(mod, "LEVEL_MS", 70)] * mod.LEVELS + act1.FLICKER[1:], [("level", 0, mod.LEVELS - 1), ("damaged", mod.LEVELS, count - 1)],
          act1.STATES, pivots=slices)


def squadron(craft, gunboat, suffix, livery):
    inked = partial(craft, colours=livery.colours)
    named = lambda base: f"{base}_{suffix}"
    turning = {named(n): partial(act1.turning, inked, named(n), named(n)) for n in ("scout", "wing", "ace")}
    return {**turning,
            named("carrier"): partial(carrier, inked, named("carrier")),
            named("mini"): partial(act1.capital, inked, named("mini")),
            named("gunboat"): partial(gunboat, named("gunboat"), named("gunboat"), livery.colours),
            named("deck_turret"): partial(inked, named("deck_turret"), "enemies", [80] * 16, [("dir", 0, 15)], act1.HEADINGS,
                                          pivots=[("pivot", [(0, 20, 22)])])}


def flight(craft, name):
    heron.wear(name)
    act1.turning(partial(craft, colours=heron.INK.colours), name, "heron")


def jobs(craft, gunboat):
    harbour, crown = (partial(craft, colours=livery.colours) for livery in (sq.HARBOUR, sq.CROWN))
    own = {"bomber_harbour": partial(act1.states, harbour, "bomber_harbour", "bomber_harbour"),
           "mate_harbour": partial(act1.capital, harbour, "mate_harbour"), "mate_crown": partial(act1.capital, crown, "mate_crown"),
           "mirror_scout": partial(act1.turning, partial(craft, colours=scout_mirror.INK.colours), "mirror_scout", "scout_mirror"),
           **{name: partial(flight, craft, name) for name in heron.FLIGHTS}}
    return {**{name: job for suffix, livery in SQUADRONS.items() for name, job in squadron(craft, gunboat, suffix, livery).items()}, **own}
