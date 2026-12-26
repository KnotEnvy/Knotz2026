"""HALCYON's working parts, each a sheet of its own: the three bays whose shutters are its own feathers, and the metal
moving in its channels."""
import numpy as np

from forge import Model

from craft import halcyon, skyforge as sky
from craft.halcyon import BAYS, H, PIVOT, RX, RY, W, XX, YY

PART = "bays"
SIZE = halcyon.SIZE
TRAVEL = (5, 10, 15)
BAY_FRAMES = ["closed", "warn", 5, 10, 15, "open", "destroyed"]
SHEETS = {
    "bays": (halcyon.SIZE, PIVOT, [80] * 21, [("west", 0, 6), ("mid", 7, 13), ("east", 14, 20)]),
    "flow": (halcyon.SIZE, PIVOT, [90] * 8, [("hurt", 0, 3), ("ruin", 4, 7)]),
}

CRAFT = ["...a...",
         "..aaa..",
         "..aba..",
         "aaabaaa",
         ".aaaaa.",
         "...a...",
         "..aaa.."]


def model():
    return Model()


def bay(name, stage):
    """One bay at one moment. The shutters are the feathers themselves, drawn back under the coverts; behind them the
    casting floor, an aircraft in its cradle, and the furnace light."""
    r = sky.blank(W, H)
    whole = halcyon.dressed()
    region = halcyon.well(name) & (whole >= 0)
    ys, xs = np.nonzero(region)
    top, x0, x1 = ys.min(), xs.min(), xs.max()
    ends = {x: ys[xs == x].max() for x in range(x0, x1 + 1)}
    floor_end = min(ends.values()) - 1
    cx, cy = (x0 + x1) / 2, (top + 3 + floor_end) / 2
    wrecked = stage == "destroyed"
    travel = stage if isinstance(stage, int) else 18 if stage == "open" else 0
    stubs = {0: 5, 1: 0, 2: 8}
    for y, x in zip(ys, xs):
        slat = min(2, (x - x0) // 7)
        if wrecked:
            keep = stubs[slat] - (x + slat) % 3
            covered = y - top < keep
            src = y
        else:
            src = y + travel
            covered = src < H and region[src, x] and (y - top < 3 or True)
            if travel and not covered and y - top < 3:
                covered, src = True, ys[xs == x].max() - (2 - (y - top))
        if covered:
            sky.paint(r, x, y, str(int(whole[src, x])))
            if wrecked and y - top >= stubs[slat] - (x + slat) % 3 - 1:
                sky.paint(r, x, y, "b" if (x + y) % 2 else "c", "damage")
            continue
        if y > ends[x] - 2 and not wrecked:
            sky.paint(r, x, y, "a" if y == ends[x] else "b")
            continue
        d = np.hypot((x - cx) / (x1 - x0 + 1) * 2, (y - cy) / (floor_end - top) * 2)
        shade = y - top < 5 + (0 if wrecked else 0)
        if wrecked:
            hole = np.hypot((x - cx - 1) / 6.5, (y - cy - 3) / 5.0) + halcyon.noise(x, y, 9) * .35
            if hole < 1:
                continue
            sky.paint(r, x, y, "a" if hole > 1.5 else "b", "damage")
            if hole < 1.22:
                sky.paint(r, x, y, "O" if halcyon.noise(x, y, 4) > .4 else "N", "glow")
            if abs(x - cx) < 1.5 and y < cy - 2:
                sky.paint(r, x, y, "Q" if abs(x - cx) < .6 else "P", "glow")
            continue
        heat = "Q" if d < .3 else "P" if d < .62 else "O" if d < .95 else "N"
        if travel < 10:
            heat = {"Q": "P", "P": "O", "O": "N", "N": "M"}[heat]
        if shade and travel >= 5:
            heat = {"Q": "O", "P": "N", "O": "M", "N": "M", "M": "M"}[heat]
        sky.paint(r, x, y, heat, "glow")
        if x in (x0 + 3, x1 - 3):
            sky.paint(r, x, y, "a")
    if travel >= 10:
        sky.stamp(r, (int(cx) - 3, int(cy) - 2), CRAFT, layer="glow" if False else "hull")
    lamps = [(x0, top), (x1, top)]
    for x, y in lamps:
        if stage == "closed" or wrecked:
            sky.paint(r, x, y, "h")
        else:
            sky.paint(r, x, y, "Q", "glow")
    if stage == "warn":
        for x in (x0 + 7, x0 + 14):
            for y in range(top + 3, floor_end - 3):
                if region[y, x] and y % 2:
                    sky.paint(r, x, y, "O", "glow")
    return r


def bays():
    return [bay(name, stage) for name in ("west", "mid", "east") for stage in BAY_FRAMES]


def flow():
    """The metal on its way out to the feathers: a brighter pulse every sixteen pixels of channel, four steps to pass."""
    iron, run = halcyon.truss()
    out = []
    for state in ("hurt", "ruin"):
        lv, bare = halcyon.exposed(state)
        for step in range(4):
            r = sky.blank(W, H)
            lit = bare & (run >= 0) & (((run - step * 4) % 16) < 5)
            for y, x in zip(*np.nonzero(lit)):
                lead = ((run[y, x] - step * 4) % 16) > 3
                sky.paint(r, x, y, "R" if lead else "Q", "glow")
            out.append(r)
    return out


def frames():
    return {"bays": bays, "flow": flow}[PART]()
