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


BARREL = [[(0, -1), (0, -2), (0, -3)], [(1, -1), (2, -2)], [(1, 0), (2, 0), (3, 0)], [(1, 1), (2, 2)],
          [(0, 1), (0, 2), (0, 3)], [(-1, 1), (-2, 2)], [(-1, 0), (-2, 0), (-3, 0)], [(-1, -1), (-2, -2)]]
HANDS = {"run": [["...W...", "..tWtk.", "...tk..", "...tk..", "..1...."], ["...W...", "..tWtk.", "...tk..", "...tk..", "....1.."]],
         "stand": [["...W...", "..tWtk.", "...tk..", "...tk..", "..1.1.."]], "duck": [[".......", "...W...", "..tWtk.", "..1.1.."]],
         "signal": [["F..W...", ".FtWtWW", "...tk..", "...tk..", "..1.1.."], ["...W..F", "WWtWtF.", "...tk..", "...tk..", "..1.1.."]],
         "radar": [["tWWWt"], ["t..", ".W.", "..t"], ["t", "W", "t"], ["..t", ".W.", "t.."]],
         "piston": [[["xxx", "x4x", "x4x", "x4x", "x4x", "x4x"][r] if r < h else "555" if r == h else "x4x" for r in range(6)] for h in range(4)],
         "stoke": [["..x..", "5xx..", ".5x..", "..x..", ".x.x."], ["..x..", ".xx55", "..x..", "..x..", ".x.x."], ["..x.5", ".xx5.", "..x..", "..x..", ".x.x."],
                   [".....", "..x..", ".xxx.", ".x.x."]],
         "window": [["yYYYy", "YYYYY", "yYYYy"], ["yxYYy", "YxYYY", "yxYYy"], ["yYxYy", "YYxYY", "yYxYy"], ["yYYxy", "YYYxY", "yYYxy"], ["x000x", "00000", "x000x"]],
         "lid": [["44444"], ["44444", "33333", "22222"]]}
WAYS = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]


def helm(way):
    """A helmet seen from above, its goggles catching the light on the side it looks to."""
    dx, dy = way
    return [(x, y, "W" if (x, y) == (dx, dy) else "X" if (x, y) == (0, 0) else "x") for y in (-1, 0, 1) for x in (-1, 0, 1)]


def dish(way):
    """A small dish on its mount: the rim square to where it points, the feed out in front."""
    dx, dy = way
    far = np.hypot(dx, dy)
    ux, uy, vx, vy = dx / far, dy / far, -dy / far, dx / far
    at = lambda a, b: (int(np.round(ux * a + vx * b)), int(np.round(uy * a + vy * b)))
    pixels = {at(0, k): "3" for k in (-1, 0, 1)}
    pixels.update({at(1, k): "W" if abs(k) < 2 else "5" for k in (-2, -1, 0, 1, 2)})
    pixels[at(3, 0)] = "E"
    pixels[(0, 0)] = "1"
    return [(x, y, ch) for (x, y), ch in pixels.items()]


def kit(plain):
    """The small parts the fleets' crews move: a gun barrel in eight directions, a gunner's head, a lamp put out, a signaller running,
    standing, ducking and waving his two flags, a radar bar, a piston, a stoker at his fire, a lit window with its watchman and its
    shutter, a lens lid, a helmet and a dish that turn eight ways; and, all light, a lamp lit and a beacon."""
    key = {c: palette.rgb(*navy.KEY[c]) for c in navy.KEY}
    def cell(pixels):
        out = np.zeros((7, 7, 4), np.uint8)
        for x, y, ch in pixels:
            out[3 + y, 3 + x] = (*key[ch], 255)
        return out
    rows = lambda art: [(x - len(row) // 2, y - len(art) // 2, ch) for y, row in enumerate(art) for x, ch in enumerate(row) if ch != "."]
    cells, tags = [cell([(x, y, "5" if k == len(run) - 1 else "1") for k, (x, y) in enumerate(run)]) for run in BARREL], [("barrel", 0, 7)]
    for name, arts in (("head", [["u"]]), ("off", [["k"]]), *HANDS.items()):
        tags.append((name, len(cells), len(cells) + len(arts) - 1))
        cells += [cell(rows(a)) for a in arts]
    for name, draw in (("helm", helm), ("dish", dish)):
        tags.append((name, len(cells), len(cells) + 7))
        cells += [cell(draw(way)) for way in WAYS]
    lights = [cell([]) for _ in cells] + [cell([(0, 0, "Y")]), cell([(0, 0, "E")])]
    tags += [("lamp", len(cells), len(cells)), ("beacon", len(cells) + 1, len(cells) + 1)]
    cells += [cell([]), cell([])]
    plain("enemies/fleet_kit", cells, [100] * len(cells), tags, pivots=[("pivot", [(0, 3, 3)])], glow=lights)


def jobs(craft, plain):
    return {"scout": lambda: turning(craft, "scout", "scout"),
            "wing": lambda: turning(craft, "wing", "wing"),
            "ace": lambda: turning(craft, "ace", "ace"),
            "bomber": lambda: states(craft, "bomber", "bomber"),
            "carrier": lambda: states(craft, "carrier", "carrier"),
            "mini": lambda: capital(craft),
            "mini_fire": lambda: fire(plain),
            "fleet_kit": lambda: kit(plain)}
