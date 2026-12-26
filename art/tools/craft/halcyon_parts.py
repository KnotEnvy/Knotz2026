"""HALCYON's working parts, each a sheet of its own: the three bays whose shutters are its own feathers, and the metal
moving in its channels."""
import numpy as np

from forge import Model

from craft import halcyon, skyforge as sky
from craft.halcyon import BAYS, H, PIVOT, RX, RY, W, XX, YY

PART = "bays"
SIZE = halcyon.SIZE
TURNS = ((0, 1.0), (11, .88), (24, .72))
BAY_FRAMES = ["closed", "warn", 5, 10, 15, "open", "destroyed"]
PIECES = {
    "west": [(-122, -70), (-13, -38), (-14, -8), (-16, 28), (-40, 46), (-122, 46)],
    "east": [(122, -70), (13, -38), (14, -8), (16, 28), (40, 46), (122, 46)],
    "spine": [(-9, -72), (9, -72), (9, -33), (13, -33), (14, -8), (16, 31), (-16, 31), (-14, -8), (-13, -33), (-9, -33)],
    "tail": [(-26, 31), (26, 31), (26, 68), (-26, 68)],
}
SHARD_SIZE, SHARD_MID = (13, 11), (6, 5)
SHARDS = {"a": [(1, 2), (11, 0), (12, 3), (3, 6)], "b": [(2, 1), (10, 3), (5, 9)], "c": [(1, 3), (7, 1), (11, 5), (6, 9), (2, 7)], "d": [(4, 3), (9, 4), (7, 8)]}
SHEETS = {
    "bays": (halcyon.SIZE, PIVOT, [80] * 21, [("west", 0, 6), ("mid", 7, 13), ("east", 14, 20)]),
    "flow": (halcyon.SIZE, PIVOT, [90] * 24, [("hurt", 0, 11), ("ruin", 12, 23)]),
    "charge": (halcyon.SIZE, PIVOT, [90] * 41, [("fan_west", 0, 8), ("fan_east", 9, 17), ("tail", 18, 20), ("hangar", 21, 22), ("lattice", 23, 40)]),
    "wreck": (halcyon.SIZE, PIVOT, [100] * 9, [("west", 0, 2), ("east", 3, 5), ("spine", 6, 7), ("tail", 8, 8)]),
    "shard": (SHARD_SIZE, SHARD_MID, [70] * 16, [(n, k * 4, k * 4 + 3) for k, n in enumerate(SHARDS)]),
}
sky.KEY.update({"W": ("danger", 4), "V": ("danger", 3), "U": ("danger", 2), "T": ("danger", 1)})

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
    stubs = {0: 7, 1: 2, 2: 4}
    for y, x in zip(ys, xs):
        slat = min(2, (x - x0) // 7)
        if wrecked:
            keep = stubs[slat] - (x * 3 + slat) % 4
            covered = y - top < keep
            src = y
        else:
            src = y + travel
            covered = src < H and region[src, x] and (y - top < 3 or True)
            if travel and not covered and y - top < 3:
                covered, src = True, ys[xs == x].max() - (2 - (y - top))
        if covered:
            sky.paint(r, x, y, str(int(whole[src, x])))
            if wrecked and y - top >= stubs[slat] - (x * 3 + slat) % 4 - 1:
                sky.paint(r, x, y, "2" if (x + y) % 3 else "b", "damage")
            continue
        if y > ends[x] - 2 and not wrecked:
            sky.paint(r, x, y, "a" if y == ends[x] else "b")
            continue
        d = np.hypot((x - cx) / (x1 - x0 + 1) * 2, (y - cy) / (floor_end - top) * 2)
        shade = y - top < 5 + (0 if wrecked else 0)
        if wrecked:
            hole = np.hypot((x - cx - 1) / 7.5, (y - cy - 1) / 6.5) + halcyon.noise(x, y, 9) * .35
            if hole < 1:
                continue
            far = (x - cx) + (y - cy) > 0
            sky.paint(r, x, y, "a" if hole < 1.3 and not far else "c" if hole < 1.22 else "b", "damage")
            if hole < 1.16 and y < cy - 1:
                sky.paint(r, x, y, "P" if hole < 1.08 else "O", "glow")
            if abs(x - cx + 1) < 1.2 and y < cy - 3:
                sky.paint(r, x, y, "R" if abs(x - cx + 1) < .6 and (y + x) % 3 else "Q", "glow")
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
    if wrecked:
        for rail, bend in ((x0 + 5, 1), (x1 - 6, -1)):
            for n, y in enumerate(range(top + 3, int(cy) + 1)):
                x = rail + (bend * (n - 4) // 2 if n > 4 else 0)
                if region[y, x]:
                    sky.paint(r, x, y, "j" if n % 3 == 0 else "h" if bend > 0 else "g", "damage")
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
    out = []
    for state in ("hurt", "ruin"):
        for k in halcyon.POSES:
            halcyon.flex(k)
            iron, run = halcyon.truss()
            lv, bare = halcyon.exposed(state)
            for step in range(4):
                r = sky.blank(W, H)
                lit = bare & (run >= 0) & (((run - step * 4) % 16) < 5)
                for y, x in zip(*np.nonzero(lit)):
                    lead = ((run[y, x] - step * 4) % 16) > 3
                    sky.paint(r, x, y, "R" if lead else "Q", "glow")
                out.append(r)
    halcyon.pose()
    return out


def fan(side, stage):
    """Before a wing fires, the light of the metal climbs the slots between its feathers and stands on their tips."""
    r = sky.blank(W, H)
    whole = halcyon.dressed() >= 0
    reach = (.42, .7, .95)[stage]
    for (b0, t0, _), (b1, t1, _) in zip(halcyon.FINGERS, halcyon.FINGERS[1:]):
        a = ((b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2 + 3)
        b = ((t0[0] + t1[0]) / 2, (t0[1] + t1[1]) / 2)
        line = halcyon.navy.line(halcyon.at(a[0] * side - (side < 0), a[1]), halcyon.at((a[0] + (b[0] - a[0]) * reach) * side - (side < 0), a[1] + (b[1] - a[1]) * reach))
        for n, (x, y) in enumerate(line):
            if whole[y, x]:
                sky.paint(r, x, y, "Q" if n > len(line) - 4 and stage else "P" if n > len(line) * .4 or stage == 2 else "O", "glow")
    if stage:
        for base, tip, _ in halcyon.FINGERS:
            d = np.array([tip[0] - base[0], tip[1] - base[1]], float)
            d /= np.linalg.norm(d)
            for back in range(1, 2 + stage * 2):
                x, y = halcyon.at((tip[0] - d[0] * back) * side - (side < 0), tip[1] - d[1] * back)
                sky.paint(r, x, y, ("P", "Q", "R")[stage] if back < 3 else ("O", "P", "Q")[stage], "glow")
    return r


def tail(stage):
    r = sky.blank(W, H)
    for (x, y), key in {(-1, 39): "Q", (0, 39): "Q", (-1, 38): "P", (0, 38): "P"}.items():
        sky.paint(r, *halcyon.at(x, y), ("O", key, "R")[stage], "glow")
    if stage:
        for x in (-3, 2):
            for y in range(40, 43 + stage * 4):
                sky.paint(r, *halcyon.at(x - (x < 0) * (y - 40) * .25 + (x > 0) * (y - 40) * .25, y), "P" if stage > 1 and y < 45 else "O", "glow")
    return r


def hangar(stage):
    """The drone doors under the wing roots, a moment before they let go."""
    r = sky.blank(W, H)
    for side in (-1, 1):
        for dx in range(-3, 3):
            for dy in range(0, 2 + stage):
                sky.paint(r, *halcyon.at((17 + dx) * side - (side < 0), 21 + dy), ("O", "Q")[stage] if dy == 0 or abs(dx + .5) < 1.6 else ("N", "P")[stage], "glow")
    return r


def lattice(state, stage):
    """The ribs themselves are the lattice. The charge runs out along the wings from the spine, pools at the lower end of
    every rib and stands there hot a breath before the beams do."""
    r = sky.blank(W, H)
    iron, _ = halcyon.truss()
    _, bare = halcyon.exposed(state)
    bar = (iron != "") & (iron != "run")
    upright = bare & bar & (np.roll(bar, 1, 0) | np.roll(bar, -1, 0))
    ys, xs = np.nonzero(upright)
    if not len(xs):
        return r
    span = np.abs(xs - PIVOT[0]).max()
    reach = (.4, .72, 1.01)[stage] * span
    for y, x in zip(ys, xs):
        far = abs(x - PIVOT[0])
        if far > reach:
            continue
        below = 0
        while below < 7 and y + below + 1 < H and upright[y + below + 1, x]:
            below += 1
        front = stage < 2 and reach - far < span * .12
        left = right = 0
        while left < 4 and upright[y, x - left - 1]:
            left += 1
        while right < 4 and upright[y, x + right + 1]:
            right += 1
        if left + right > 2 and min(left, right) > 0 and below >= 2 + stage:
            continue
        sky.paint(r, x, y, "W" if below < 1 + stage or (front and below < 3) else "V" if below < 3 + stage else "U" if stage else "T", "glow")
    return r


def posed(draw):
    out = []
    for k in halcyon.POSES:
        halcyon.flex(k)
        out += draw()
    halcyon.pose()
    return out


def charge():
    return (posed(lambda: [fan(-1, k) for k in range(3)]) + posed(lambda: [fan(1, k) for k in range(3)]) + [tail(k) for k in range(3)]
            + [hangar(k) for k in range(2)] + [f for state in ("hurt", "ruin") for f in posed(lambda: [lattice(state, k) for k in range(3)])])


def ruined():
    """The last state in the present attitude, every bay already gone."""
    whole = halcyon.lit("ruin")
    if halcyon.POSE:
        return whole
    for name in BAYS:
        gone = bay(name, "destroyed")
        for y, x in zip(*np.nonzero(gone.ramp != "")):
            whole.ramp[y, x], whole.level[y, x], whole.layer[y, x] = gone.ramp[y, x], gone.level[y, x], gone.layer[y, x]
    return whole


def cut(name, seed):
    points = PIECES[name]
    if halcyon.POSE:
        points = [halcyon.POSE[0](x, y) for x, y in points]
    return sky.piece(ruined(), [(PIVOT[0] + x, PIVOT[1] + y) for x, y in points], seed)


def wreck():
    """What is left when it lets go: each wing swinging back and turning edge on as it drops, the neck and body
    pitching nose down, the tail."""
    out = []
    for side, name in ((-1, "west"), (1, "east")):
        for n, (degrees, narrow) in enumerate(TURNS):
            if n:
                halcyon.turn(side, degrees, narrow)
            out.append(cut(name, n + (side > 0)))
            halcyon.pose()
    out.append(cut("spine", 2))
    halcyon.turn(0, 0, 1.0, .8)
    out.append(cut("spine", 2))
    halcyon.pose()
    out.append(cut("tail", 3))
    return out


def shard():
    """A plate of enamel falling: its lit face, its edge, its shaded face, its edge."""
    out = []
    h, w = SHARD_SIZE[1], SHARD_SIZE[0]
    yy, xx = np.mgrid[0:h, 0:w] + .5
    for points in SHARDS.values():
        full = halcyon.forge.inside(np.array(points, float), xx, yy)
        cy = sum(p[1] for p in points) / len(points)
        for face in range(4):
            r = sky.blank(w, h)
            shape = full if face % 2 == 0 else full & (np.abs(yy - cy) < 1.1)
            for y, x in zip(*np.nonzero(shape)):
                rim = not (y + 1 < h and x + 1 < w and shape[y + 1, x] and shape[y, x + 1])
                sky.paint(r, x, y, ("5", "4", "3", "2")[face] if not rim else ("3", "2", "2", "1")[face])
            out.append(r)
    return out


def frames():
    return {"bays": bays, "flow": flow, "charge": charge, "wreck": wreck, "shard": shard}[PART]()
