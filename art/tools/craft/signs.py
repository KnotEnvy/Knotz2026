"""What a small enemy shows of itself: exhaust by throttle, the light in a gun before it fires, the flash of each weapon, a burning wound."""
import numpy as np

import palette
from spray import Plate

HOT = ("ivory", 5)
FLAMES = {"jet": [("fire", 2), ("fire", 4), ("fire", 6)],
          "jet_crown": [("violet", 1), ("violet", 2), ("violet", 4)],
          "mirror_jet": [("chrome", 2), ("chrome", 4), ("chrome", 5)]}
POWERS = ("idle", "cruise", "burn")
WEAPONS = {"red": "scarlet", "amber": "amber", "rose": "danger", "cyan": "lime", "magenta": "orchid", "void": "violet",
           "mirror": "chrome", "shard": "danger"}
STEPS = {"chrome": (3, 4, 5)}
AIMED = ("red", "amber", "cyan", "mirror", "shard")
ROUND = ("rose", "magenta", "void")
CHARGED = [kind for kind in WEAPONS if kind != "shard"]


def frame(k):
    """Along and across a heading: along runs the way the nose points."""
    a = k * np.pi / 8
    ux, uy = np.sin(a), -np.cos(a)
    return lambda along, across=0.0: (ux * along - uy * across, uy * along + ux * across)


def flame(k, power, flick, inks, size=23):
    at, p = frame(k), Plate(size, size)
    back = lambda d, across=0.0: at(-d, across)
    outer, body, core = inks
    if power == 0:
        p.line(back(-0.5), back(1.9 + flick * 0.8), 1.35, outer, 0.5)
        p.dot(*back(0.2), 0.85, body)
    elif power == 1:
        p.line(back(-0.5), back(4.4 + flick * 1.2), 1.8, outer, 0.45)
        p.line(back(-0.5), back(2.7 + flick * 0.7), 1.2, body, 0.4)
        p.dot(*back(0.3), 0.8, core)
    else:
        p.line(back(-0.5), back(7.4 + flick * 1.8), 2.3, outer, 0.45)
        p.line(back(-0.5), back(5.2 + flick * 1.0), 1.6, body, 0.45)
        p.line(back(-0.5), back(2.4 + flick * 0.4), 1.0, core, 0.45)
        p.dot(*back(4.3 + flick * 0.9), 0.85, core)
    return p.image()


def flames(name):
    return [flame(k, power, flick, FLAMES[name]) for power in range(3) for k in range(16) for flick in (0, 1)]


LIGHTS = [[".......", ".......", "...1...", "..131..", "...1...", ".......", "......."],
          [".......", "...1...", "...2...", ".12421.", "...2...", "...1...", "......."],
          [".......", "...2...", "..132..", ".23432.", "..231..", "...2...", "......."],
          ["...2...", "...3...", "..232..", "2334332", "..232..", "...3...", "...2..."]]


def light(rows, ramp):
    out = np.zeros((len(rows), len(rows[0]), 4), np.uint8)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                out[y, x] = (*palette.rgb(ramp, int(ch) + (ramp in STEPS)), 255)
    return out


def tells():
    return [light(rows, WEAPONS[kind]) for kind in CHARGED for rows in LIGHTS]


def inks(kind):
    ramp = WEAPONS[kind]
    return [(ramp, step) for step in STEPS.get(ramp, (1, 2, 3))]


def aimed(kind, k, late, size=25):
    at, p = frame(k), Plate(size, size)
    dim, mid, bright = inks(kind)
    if kind == "red":
        if late:
            p.line(at(3), at(9), 0.8, mid, 0.3)
        else:
            for s in (-1, 1):
                p.line(at(0.5), at(4.2, s * 3.4), 1.0, mid, 0.2)
            p.line(at(0), at(10), 1.5, mid, 0.2)
            p.line(at(0), at(7), 1.0, bright, 0.2)
            p.line(at(0), at(3.2), 0.6, HOT, 0.3)
    elif kind == "amber":
        fan = (-0.62, 0, 0.62)
        for s in fan:
            reach = 7.0 if late else 7.6
            tip = (np.cos(s) * reach, np.sin(s) * reach)
            root = (np.cos(s) * (4.0 if late else 0.4), np.sin(s) * (4.0 if late else 0.4))
            p.line(at(*root), at(*tip), 0.8 if late else 1.25, mid, 0.3 if late else 0.2)
        if not late:
            for s in fan:
                p.line(at(0.4), at(np.cos(s) * 4.6, np.sin(s) * 4.6), 0.8, bright, 0.2)
            p.dot(*at(1.0), 1.7, bright)
            p.dot(*at(0.8), 1.0, HOT)
    elif kind == "cyan":
        for s in (-1.7, 1.7):
            if late:
                p.line(at(4.5, s), at(10.5, s), 0.5, mid, 0.2)
            else:
                p.line(at(-0.5, s), at(10, s), 0.95, mid, 0.2)
                p.line(at(-0.5, s), at(6, s), 0.55, bright, 0.2)
                p.dot(*at(0.4, s), 0.75, HOT)
    else:
        if late:
            p.line(at(3), at(11), 0.5, mid, 0.2)
            p.line(at(1.6, -2.2), at(1.6, 2.2), 0.4, dim, 0.3)
        else:
            p.line(at(-1), at(11.5), 1.2, mid, 0.3)
            p.line(at(1.6, -4.2), at(1.6, 4.2), 1.0, mid, 0.3)
            p.line(at(-0.5), at(8), 0.6, bright, 0.2)
            p.line(at(1.6, -2.4), at(1.6, 2.4), 0.5, bright, 0.2)
            p.dot(*at(1.6), 1.0, HOT)
    return p.image()


def round_flash(kind, step, size=25):
    p = Plate(size, size)
    dim, mid, bright = inks(kind)
    r = np.hypot(p.x, p.y)
    turn = np.arctan2(p.y, p.x)
    if kind == "rose":
        petals = 0.5 + 0.5 * np.cos(turn * 5 + 0.6)
        if step == 0:
            p.paint(r < 3.6 + 2.0 * petals, mid)
            p.paint(r < 2.6 + 1.2 * petals, bright)
            p.paint(r < 1.7, HOT)
        elif step == 1:
            p.paint((r < 5.0 + 2.6 * petals) & (r > 2.6), mid)
            p.paint((r < 4.2 + 1.6 * petals) & (r > 3.3), bright)
        else:
            p.paint((r < 6.6 + 2.2 * petals) & (r > 5.6 + 1.2 * petals) & (petals > 0.55), dim)
    elif kind == "magenta":
        arm = np.minimum(np.abs(p.x), np.abs(p.y))
        long = np.maximum(np.abs(p.x), np.abs(p.y))
        slant = np.abs(np.abs(p.x) - np.abs(p.y)) / 1.414
        if step == 0:
            p.paint((arm < 1.3 - long * 0.13) & (long < 8), mid)
            p.paint((slant < 0.9 - r * 0.2) & (r < 4), mid)
            p.paint((arm < 0.8 - long * 0.1) & (long < 6), bright)
            p.paint(r < 1.6, HOT)
        elif step == 1:
            p.paint((arm < 0.75 - long * 0.05) & (long < 10) & (long > 2), mid)
            p.paint((slant < 0.6) & (r < 5.5) & (r > 2.4), dim)
            p.paint(r < 1.2, bright)
        else:
            p.paint((arm < 0.5) & (long < 11) & (long > 7), dim)
    else:
        if step == 0:
            p.paint(np.abs(r - 7.4) < 0.75, dim)
            p.paint((np.abs(r - 7.4) < 0.75) & (p.x + p.y < -2), mid)
        elif step == 1:
            p.paint(np.abs(r - 4.6) < 0.9, mid)
            p.paint((np.abs(r - 4.6) < 0.6) & (p.x + p.y < 0), bright)
        else:
            p.paint(r < 2.7, mid)
            p.paint(r < 1.9, bright)
            p.paint(r < 1.0, HOT)
    return p.image()


CHAR = [["..xx...", ".xXXx..", "xXfEXx.", ".xXeXx.", "..xxx.."],
        ["..xx...", ".xXeXx.", "xXEhfx.", ".xXfXx.", "..xxx.."],
        ["..xx...", ".xfXXx.", "xXeEXx.", ".xXXfx.", "..xxx.."]]
CHAR_INKS = {"x": ("smoke", 0), "X": ("smoke", 1), "f": ("fire", 2), "e": ("fire", 3), "E": ("fire", 4), "h": ("fire", 5)}


def wound(rows):
    out = np.zeros((len(rows), len(rows[0]), 4), np.uint8)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                out[y, x] = (*palette.rgb(*CHAR_INKS[ch]), 255)
    return out


def jobs(plain):
    ramps = ("fire", "smoke", "ivory", "chrome", *dict.fromkeys(WEAPONS.values()))
    colours = [(f"{ramp} {i}", c) for ramp in ramps for i, c in enumerate(palette.RAMPS[ramp])]

    def jets():
        tags = [(name, n * 32, n * 32 + 31) for n, name in enumerate(POWERS)]
        for name in FLAMES:
            plain(f"enemies/{name}", flames(name), [70] * 96, tags, layer="glow", colours=colours)

    def tell():
        tags = [(kind, n * 4, n * 4 + 3) for n, kind in enumerate(CHARGED)]
        plain("enemies/tell", tells(), [80] * len(tags) * 4, tags, layer="glow", colours=colours)

    def muzzles():
        frames, tags, times = [], [], []
        for kind in AIMED:
            tags.append((kind, len(frames), len(frames) + 31))
            frames += [aimed(kind, k, late) for k in range(16) for late in (0, 1)]
            times += [40, 50] * 16
        for kind in ROUND:
            tags.append((kind, len(frames), len(frames) + 2))
            frames += [round_flash(kind, step) for step in range(3)]
            times += [40, 50, 60]
        plain("enemies/muzzle", frames, times, tags, layer="glow", colours=colours)

    def wounds():
        plain("enemies/wound", [wound(rows) for rows in CHAR], [90] * 3, [("burn", 0, 2)], layer="glow", pivots=[("pivot", [(0, 3, 2)])], colours=colours)

    return {"jets": jets, "tell": tell, "muzzles": muzzles, "wound": wounds}
