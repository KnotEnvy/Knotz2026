"""THE SOVEREIGN: a pointed glass standing between two unlike towers at the edge of space, with flying arms to an outer
pier on each side. The glass shows the morning you are flying towards and yourself in it; behind it is one great eye."""
import math

import numpy as np
from PIL import Image, ImageDraw

import aseio
import palette
from craft import daybreak

ART = palette.ART
KEY = {
    **{str(i): ("chrome", i) for i in range(6)},
    **{k: ("azure", i) for i, k in enumerate("stuvw")},
    **{k: ("nebula", i) for i, k in enumerate("mnop")},
    **{k: ("aurora", i) for i, k in enumerate("ghij")},
    **{k: ("danger", i) for i, k in enumerate("DEFGH")},
    **{k: ("fire", i) for i, k in enumerate("MNOPQRS")},
    "k0": ("slate", 2), "k1": ("slate", 3), "k2": ("chart", 0), "k3": ("slate", 4), "k4": ("chart", 2), "k5": ("chart", 3),
    "y": ("dawn", 7), "Y": ("fire", 6), "z": ("dawn", 6),
    **{f"q{i}": ("water", i) for i in range(1, 8)},
    **{f"a{i}": ("ivory", i) for i in range(6)},
    **{f"b{i}": ("amber", i) for i in range(5)},
    **{f"c{i}": ("cloud", i) for i in range(4, 8)},
    "rf": ("reef", 3), "jg": ("jungle", 2), "ox": ("oxblood", 4),
    **{f"h{i}": ("high", i) for i in range(4)}, "gm": ("gilt", 4),
}
COLOURS = [(f"{ramp} {i}", c) for ramp in sorted({r for r, _ in KEY.values()}) for i, c in enumerate(palette.RAMPS[ramp])]
SIZE, PIVOT = (256, 220), (128, 116)
HALF, SPRING, SILL = 36, -40, 52
ARC, REACH = 16, 52
EYE, IRIS = (0, 15), 28.5
HORIZON, SUN = 8, (11, -5)
SEATS = [(-22, 66), (22, 66), (-50, 66), (50, 66)]
PORTS = [(-55, 2), (56, 2)]
WEST = {"pier": (-124, -113), "top": -10, "low": 70, "tip": -32, "arm": ((-66, -30), (-114, -4)), "strut": ((-65, 54), (-114, 60)), "lamp": "j"}
EAST = {"pier": (111, 122), "top": 4, "low": 82, "tip": -14, "arm": ((69, -16), (112, 10)), "strut": ((68, 60), (112, 72)), "lamp": "o"}
HOLE = [(-30, -8), (-22, -22), (-10, -17), (-3, -34), (8, -21), (19, -28), (25, -11), (33, -5), (30, 10), (36, 26), (29, 40), (36, 53),
        (-36, 53), (-27, 42), (-36, 32), (-28, 18), (-36, 6)]
CRACKS = [((-3, -34), (-9, -56), (-3, -80)), ((19, -28), (26, -44), (33, -52)), ((-22, -22), (-30, -34), (-36, -36)),
          ((33, -5), (36, -9)), ((8, -21), (11, -40), (17, -62), (12, -74)), ((-9, -56), (-22, -62), (-31, -66))]
SHIFTED = [[(-9, -56), (-3, -80), (12, -74), (17, -62), (11, -40), (8, -21), (-3, -34)], [(-36, -36), (-30, -34), (-22, -22), (-30, -8), (-36, 6)]]
PANES = {"a": ([(-2, -22), (9, -12), (13, 6), (4, 20), (-12, 12), (-14, -6)], (0, -52)),
         "b": ([(-14, -16), (10, -20), (15, -2), (8, 18), (-10, 20), (-16, 2)], (10, -2)),
         "c": ([(-12, -18), (6, -22), (14, -6), (10, 16), (-4, 22), (-15, 6)], (8, 30))}
SHARDS = {"a": [(1, 0), (7, 2), (5, 8), (0, 6)], "b": [(4, 0), (8, 5), (2, 8)], "c": [(0, 2), (6, 0), (8, 6), (3, 8)]}
KINDS = ("power", "escort", "sidewinder", "signature")
MUZZLE = {"power": "PQ", "escort": "uv", "sidewinder": "FG", "signature": "op"}
LIGHTER = [["k0", "k1", "k2", "k3", "k4", "k5", "Y"], ["q1", "q2", "q3", "q4", "q5", "q6", "q7"], ["y", "Y"], ["c5", "c6", "c7"], ["a3", "a4", "a5"]]


def tone(key, step):
    for ramp in LIGHTER:
        if key in ramp:
            return ramp[max(0, min(len(ramp) - 1, ramp.index(key) + step))]
    return key


class Sheet:
    def __init__(self, size=SIZE, pivot=PIVOT):
        self.w, self.h = size
        self.pivot = pivot
        self.layers = {n: np.zeros((self.h, self.w, 4), np.uint8) for n in ("hull", "glow")}
        self.x, self.y = np.meshgrid(np.arange(self.w) - pivot[0], np.arange(self.h) - pivot[1])

    def put(self, x, y, key, layer="hull"):
        x, y = int(round(x)) + self.pivot[0], int(round(y)) + self.pivot[1]
        if 0 <= x < self.w and 0 <= y < self.h:
            self.layers[layer][y, x] = (0, 0, 0, 0) if key == "-" else (*palette.RAMPS[KEY[key][0]][KEY[key][1]], 255)

    def lamp(self, x, y, key):
        self.put(x, y, key)
        self.put(x, y, key, "glow")

    def rect(self, x0, y0, x1, y1, key, layer="hull"):
        for y in range(int(round(y0)), int(round(y1)) + 1):
            for x in range(int(round(min(x0, x1))), int(round(max(x0, x1))) + 1):
                self.put(x, y, key, layer)

    def box(self, x0, y0, x1, y1):
        return (self.x >= x0) & (self.x <= x1) & (self.y >= y0) & (self.y <= y1)

    def mask(self, points):
        image = Image.new("1", (self.w, self.h))
        ImageDraw.Draw(image).polygon([(x + self.pivot[0], y + self.pivot[1]) for x, y in points], fill=1)
        return np.array(image, bool)

    def fill(self, mask, pick, layer="hull"):
        for y, x in zip(*np.nonzero(mask)):
            key = pick(x - self.pivot[0], y - self.pivot[1]) if callable(pick) else pick
            if key:
                self.put(x - self.pivot[0], y - self.pivot[1], key, layer)

    def block(self, mask, base="3", lit="4", dark="1"):
        """A plate under the one light: its upper and left edges catch it, its lower and right edges lose it."""
        inside = np.pad(mask, 1)
        above, before = inside[:-2, 1:-1] & inside[1:-1, :-2], inside[2:, 1:-1] & inside[1:-1, 2:]
        for y, x in zip(*np.nonzero(mask)):
            px, py = x - self.pivot[0], y - self.pivot[1]
            key = lit if not above[y, x] else dark if not before[y, x] else base(px, py) if callable(base) else base
            self.put(px, py, key)

    def line(self, a, b, key, layer="hull"):
        steps = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1))
        for n in range(steps + 1):
            self.put(a[0] + (b[0] - a[0]) * n / steps, a[1] + (b[1] - a[1]) * n / steps, key, layer)

    def clear(self, mask):
        for layer in self.layers.values():
            layer[mask] = 0

    def solid(self, layer="hull"):
        return self.layers[layer][..., 3] > 0


def noise(x, y, seed=0):
    n = (int(x) * 374761393 + int(y) * 668265263 + seed * 2246822519) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535


def span(y):
    """Half the width of the pointed glass on one row, or less than nothing above its point."""
    if y >= SPRING:
        return HALF
    rise = SPRING - y
    return math.sqrt(REACH ** 2 - rise * rise) - ARC if rise < REACH else -1


def arch(s, grow=0, low=SILL):
    rise = np.clip(SPRING - s.y, 0, None)
    half = np.where(s.y >= SPRING, HALF + grow, np.sqrt(np.clip((REACH + grow) ** 2 - rise * rise, 0, None)) - ARC)
    return (np.abs(s.x + .5) <= half) & (s.y <= low) & (rise < REACH + grow)


def within(x, y):
    return y <= SILL and abs(x + .5) <= span(y)


def day(x, y, frame=0):
    """What the glass shows: the shore the route ends on, reversed, with the sun low over the sea."""
    if y < HORIZON:
        level = y + math.sin((x + 40) / 17) * 1.6 + math.sin(x / 7) * .6
        band = 0 if level < -68 else 1 if level < -45 else 2 if level < -27 else 3 if level < -12 else 4 if level < -2 else 5
        key = f"k{band}"
        d = math.hypot(x - SUN[0], y - SUN[1])
        if d < 3.6:
            key = "Y"
        elif d < 6.2:
            key = "y"
        elif d < 13 and band < 5:
            key = "k5" if d < 9.6 or band == 4 else "k4"
        if HORIZON - y <= 3 and abs(x - SUN[0]) < 26 - (HORIZON - y) * 5:
            key = "y"
        up = HORIZON - y
        hill = 4.5 - (x + 36) * .1 + math.sin(x * .7) * .8
        if x < -6 and up <= hill:
            key = "rf" if up > hill - 1.4 else "jg"
        cliff = 15 - (x + 36) * .95 + (1 if x % 4 == 0 else 0)
        if x < -21 and up <= cliff:
            key = "jg" if up > cliff - 2 else "c4" if (x + 36) % 5 == 4 else "a4" if (x + 36) % 5 < 2 else "a3"
        if x in (-14, -13) and up <= 10:
            key = "ox" if up in (4, 5, 9) else "a5"
        if x in (-15, -12) and up == 1:
            key = "a3"
    else:
        depth = y - HORIZON
        key = "q5" if depth < 3 else "q4" if depth < 11 else "q3" if depth < 25 else "q2"
        if depth > 1 and y % 2 == 0 and noise((x + y * 3 % 7) // 5, y, 6) > .62:
            key = tone(key, 1 if noise(x // 5, y, 2) > .4 else -1)
        if x < -18 and depth < 9 - (x + 36) * .2:
            key = tone(key, -1)
        off, reach = abs(x - SUN[0]), 1.6 + depth * .3
        if off < reach:
            if depth < 4:
                key = "y" if off > .8 else "Y"
            elif (y + frame) % 2 == 0 and noise((x + frame * 3) // (2 + depth // 14), y, 11 + frame % 4) > .42:
                key = "Y" if depth < 20 else "y" if depth < 34 else "q6"
    return key


def glare(x, y):
    """Before it has found you the glass is only the sun's glare."""
    d = x + y * .55
    key = "5" if d < -6 else "4" if d < 34 else "3"
    if -64 < d < -52 or -44 < d < -40:
        key = "w"
    if 46 < d < 50:
        key = "4"
    return key


def shaded(x, y, key):
    return tone(key, -1) if not within(x - 2, y - 2) else key


def bloom(x, y, grown):
    """The morning in the glass with its sun swelling until there is little else."""
    d = math.hypot(x - SUN[0], (y - SUN[1]) * (1.5 if y > HORIZON else 1))
    wide = (9, 17, 30)[grown]
    if d < wide * .55 or (abs(y - HORIZON) <= grown and abs(x - SUN[0]) < wide * 1.6):
        return "Y"
    if d < wide:
        return "y"
    key = day(x, y)
    return tone(key, 1) if d < wide * 1.7 and key[0] in "kq" else key


def glass():
    """The glare, six moments of the day with the light moving on the water, the broken glass, and the sun swelling."""
    out = []
    for state in ["glare"] + [("day", f) for f in range(6)] + ["theft"] + [("bloom", n) for n in range(3)]:
        s = Sheet((80, 148), (40, 92))
        pane = arch(s)
        if state == "glare":
            pick = lambda x, y: shaded(x, y, glare(x, y))
        elif state == "theft":
            hole, moved = s.mask(HOLE), s.mask(SHIFTED[0]) | s.mask(SHIFTED[1])
            pick = lambda x, y: None if hole[y + 92, x + 40] else shaded(x, y, day(x, y + (5 if moved[y + 92, x + 40] else 0)))
        elif state[0] == "bloom":
            pick = lambda x, y, n=state[1]: bloom(x, y, n)
        else:
            pick = lambda x, y, f=state[1]: shaded(x, y, day(x, y, f))
        s.fill(pane, pick)
        if state == "theft":
            lip = s.solid() & (np.roll(hole, 1, 0) | np.roll(hole, 1, 1))
            for y, x in zip(*np.nonzero(lip & pane)):
                s.put(x - 40, y - 92, "Y" if noise(x, y, 2) > .3 else "k5")
            for path in CRACKS:
                for a, b in zip(path, path[1:]):
                    s.line(a, b, "1")
                    if noise(a[0], b[1]) > .3:
                        s.line((a[0] + 1, a[1] + 1), (b[0] + 1, b[1] + 1), "Y")
            s.clear(~pane)
        out.append(s)
    return out


def vault():
    """Behind the glass: the dark, the ribs of the eye's cradle, and what it has taken hung up at the sides."""
    s = Sheet((80, 148), (40, 92))
    room = arch(s)

    def dark(x, y):
        d = math.hypot(x - EYE[0], (y - EYE[1]) * .92)
        if 31 < d < 34 or (38 < d < 40 and (x + y) % 2):
            return "m"
        if d < 31:
            return "0"
        return "1" if (y + 88) % 17 < 2 and abs(x) > 8 else "0"

    s.fill(room, dark)
    for n, (x, y) in enumerate(((-24, -58), (20, -64), (-12, -40), (26, -36), (2, -70))):
        for dx in range(-5, 6):
            for dy in range(-1 - (5 - abs(dx)) // 3, 2):
                if room[y + dy + 92, x + dx + 40]:
                    s.put(x + dx, y + dy + abs(dx) // 3, "2" if dx < 0 else "1")
        s.rect(x - 1, y - 5, x, y + 5, "2")
        s.put(x - 1, y - 6, "n" if n % 2 else "m")
        s.line((x, y - 7), (x, y - 12), "1")
    return [s]


def girder(s, a, b, wide=4, keys="4321"):
    """An open lattice between two points: a lit rail, a dark rail and the ties between them."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dy) or 1
    nx, ny = -dy / length * wide, dx / length * wide
    if nx + ny > 0:
        nx, ny = -nx, -ny
    lit, dark = ((a[0] + nx, a[1] + ny), (b[0] + nx, b[1] + ny)), ((a[0] - nx, a[1] - ny), (b[0] - nx, b[1] - ny))
    point = lambda rail, k: (rail[0][0] + (rail[1][0] - rail[0][0]) * k, rail[0][1] + (rail[1][1] - rail[0][1]) * k)
    for n in range(0, int(length), 8):
        k0, k1 = n / length, min(1, (n + 8) / length)
        s.line(point(lit, k0), point(dark, k1), keys[2])
        s.line(point(dark, k0), point(lit, k0), keys[3])
    for rail, key in ((dark, keys[2]), (lit, keys[1])):
        s.line(*rail, key)
        s.line((rail[0][0], rail[0][1] + 1), (rail[1][0], rail[1][1] + 1), keys[3] if rail is dark else key)
    s.line((lit[0][0], lit[0][1] - 1), (lit[1][0], lit[1][1] - 1), keys[0])


def side(s, plan, state, east):
    """A flying arm from the tower's shoulder to an outer pier, a strut below, and the pier with its lamp and its engine."""
    x0, x1 = plan["pier"]
    wreck = state == "ballet"
    a, b = plan["arm"]
    if wreck:
        girder(s, a, (a[0] + (b[0] - a[0]) * .34, a[1] + (b[1] - a[1]) * .34))
        if east:
            girder(s, (b[0] + 1, b[1] + 2), (b[0] - 14, b[1] + 38))
        else:
            girder(s, (b[0], b[1] + 18), (b[0] + 24, b[1] + 40))
    else:
        girder(s, a, b)
    if not (wreck and not east):
        p, q = plan["strut"]
        for dy, key in ((-1, "3" if east else "4"), (0, "2"), (1, "2"), (2, "1")):
            s.line((p[0], p[1] + dy), (q[0], q[1] + dy), key)
    top = plan["top"] + (26 if wreck and not east else 0)
    s.block(s.box(x0, top, x1, plan["low"]), lambda x, y: "4" if x == x0 + 1 else "3" if x == x0 + 2 else "1" if x >= x1 - 3 else "2", "5" if not east else "4", "0")
    for y in range(plan["top"] + 30, plan["low"] - 4, 19):
        s.rect(x0 + 1, y, x1 - 1, y, "1")
    mid = (x0 + x1) // 2
    if wreck and not east:
        for x in range(x0, x1 + 1):
            for y in range(top - 1 - (x * 3) % 4, top):
                s.put(x, y, "1" if (x + y) % 2 else "2")
    else:
        s.block(s.mask([(x0, top), (mid, plan["tip"]), (mid + 1, plan["tip"]), (x1 + 1, top)]), "2", "4", "1")
        s.rect(x0 + 2, top + 5, x1 - 2, top + 9, "1")
        s.rect(x0 + 3, top + 6, x1 - 3, top + 8, "0")
        if not (state == "theft" and east):
            s.lamp(mid, plan["tip"] - 1, plan["lamp"])
            s.lamp(mid, plan["tip"], plan["lamp"])
    s.block(s.mask([(x0 + 2, plan["low"] + 1), (x1 - 1, plan["low"] + 1), (x1 + 1, plan["low"] + 6), (x0, plan["low"] + 6)]), "1", "2", "0")
    if east:
        for y in range(top + 2, plan["low"]):
            s.put(x1, y, "m" if y % 19 else "1")


def windows(s, columns, rows, share, seed, odd=None):
    for n, y in enumerate(rows):
        for m, x in enumerate(columns):
            lit = noise(n, m, seed) < share
            for dx in (0, 1):
                for dy in (0, 1):
                    key = (odd if odd and noise(m, n, seed + 4) > .8 else "j" if dy == 0 else "i") if lit else "0"
                    s.put(x + dx, y + dy, key)
                    if lit:
                        s.put(x + dx, y + dy, key, "glow")


def decks(s, x0, x1, rows, share, seed):
    """Crew decks: a row of lit ports across the tower at each level, some of them dark."""
    for n, y in enumerate(rows):
        s.rect(x0 - 1, y + 1, x1 + 1, y + 1, "1")
        for m, x in enumerate(range(x0, x1, 3)):
            key = "j" if noise(n, m, seed) < share else "0"
            for dx in (0, 1):
                s.put(x + dx, y, key)
                if key == "j":
                    s.put(x + dx, y, "i" if dx else "j", "glow")


def hatch(s, x, y):
    s.rect(x - 3, y - 6, x + 2, y + 6, "1")
    s.rect(x - 3, y - 6, x + 2, y - 6, "3")
    s.rect(x - 3, y - 6, x - 3, y + 6, "3")
    s.rect(x - 1, y - 3, x, y + 3, "0")


def steel(x0, x1, bright):
    """Polished plate under a low sun: one hard band of light near its lit edge, then indigo, then its own shadow."""
    def pick(x, y):
        k = x - x0
        if bright:
            return "4" if k in (1, 2) else "5" if k == 3 else "3" if k < 8 else "2" if x < x1 - 3 else "1"
        return "3" if k in (1, 2) else "2" if k < 6 else "1"
    return pick


def torn(s, hole):
    s.fill(hole, lambda x, y: "0" if (x + y) % 5 else "1")
    rim = hole & ~np.roll(hole, 1, 0)
    for y, x in zip(*np.nonzero(rim)):
        s.put(x - s.pivot[0], y - s.pivot[1], "1")


def towers(s, state):
    """The west tower is the one that was built: crews, a lantern, a mast. The east one is its copy and is not right."""
    wreck, share = state == "ballet", {"intact": .8, "theft": .42, "ballet": .16}[state]
    s.block(s.box(-64, -40, -45, 66), steel(-64, -45, True), "5", "0")
    for y in (-12, 16, 44):
        s.rect(-63, y, -46, y, "1")
    s.rect(-56, 22, -50, 31, "3")
    for x, y in ((-56, 22), (-50, 22), (-56, 31), (-50, 31)):
        s.put(x, y, "5")
    s.rect(-48, -30, -48, -16, "0")
    for y in range(50, 61, 2):
        s.rect(-59, y, -49, y, "0")
    hatch(s, PORTS[0][0], PORTS[0][1])
    if wreck:
        cut = s.box(-64, -120, -44, 10) & (s.y < -40 + (s.x + 64) * .8 + ((s.x * 7) % 5 - 2))
        s.clear(cut)
        edge = s.solid() & np.roll(cut, 1, 0)
        for y, x in zip(*np.nonzero(edge)):
            s.put(x - PIVOT[0], y - PIVOT[1], "1" if (x + y) % 3 else "0")
        s.line((-60, -37), (-65, -50), "2")
        s.line((-52, -30), (-50, -42), "1")
        torn(s, s.mask([(-60, -6), (-54, -10), (-50, 0), (-53, 12), (-59, 8)]))
        torn(s, s.mask([(-62, 36), (-55, 34), (-52, 42), (-58, 47)]))
    else:
        s.block(s.box(-62, -60, -47, -41), steel(-62, -47, True), "5", "0")
        s.block(s.box(-65, -43, -44, -41), "3", "5", "1")
        for n, x in enumerate((-60, -56, -52)):
            s.rect(x, -56, x + 2, -46, "0")
            s.put(x + 1, -57, "0")
            if state == "intact" or n == 1:
                for y in range(-56, -46):
                    for dx in (0, 1):
                        s.lamp(x + dx, y, "j" if dx == 0 and y < -49 else "i")
                s.lamp(x + 1, -57, "i")
        s.block(s.mask([(-64, -60), (-56, -77), (-54, -77), (-45, -60)]), lambda x, y: "3" if x < -55 else "1", "5", "0")
        s.rect(-63, -61, -46, -61, "0")
        s.rect(-56, -100, -56, -78, "5")
        s.rect(-55, -100, -55, -78, "2")
        s.rect(-59, -92, -52, -92, "4")
        s.rect(-58, -85, -53, -85, "3")
        s.lamp(-56, -101, "F")
        s.lamp(-55, -101, "F")
        s.rect(-59, -36, -59, -16, "2")
        s.rect(-51, -36, -51, -16, "1")
        s.rect(-56, -35, -54, -17, "0")
        for n, y in enumerate(range(-33, -18, 4)):
            if noise(n, 2, 3) < share + .1:
                s.lamp(-55, y, "j")
                s.lamp(-55, y + 1, "i")
    if wreck:
        decks(s, -60, -49, (-27, -21), share, 3)

    body = s.mask([(44, -44), (58, -50), (68, -43), (68, 73), (44, 73)])
    s.block(body, steel(44, 67, False), "4", "0")
    shade = body & (s.y < -18 + (s.x - 44) * 1.3)
    for y, x in zip(*np.nonzero(shade)):
        px, py = x - PIVOT[0], y - PIVOT[1]
        if py > -42 and 45 < px < 67:
            s.put(px, py, "1")
    for y in range(-40, 72):
        s.put(68, y, "m" if y % 23 else "1")
    for y in (-14, 12, 36, 58):
        s.rect(45, y, 66, y, "0")
    for x in range(45, 67):
        s.put(x, 66, "4" if (x // 2) % 2 else "1")
        s.put(x, 67, "1" if (x // 2) % 2 else "3")
    windows(s, (50, 56, 61), range(-37, -18, 6), share * .5, 5, "o")
    hatch(s, PORTS[1][0], PORTS[1][1])
    if wreck:
        torn(s, s.mask([(60, -24), (69, -20), (69, 4), (59, 8), (63, -6)]))
        torn(s, s.mask([(47, 20), (55, 16), (58, 26), (50, 32)]))
        s.line((52, -52), (60, -59), "2")
        s.line((60, -59), (65, -54), "3")
    else:
        drum = (s.x >= 67) & (((s.x - 69.5) / 5.5) ** 2 + ((s.y + 9) / 13) ** 2 <= 1)
        s.block(drum, lambda x, y: "0" if y in (-16, -2) else "2" if x < 71 else "1", "3", "0")
        s.rect(49, -55, 61, -55, "4")
        s.rect(50, -54, 60, -54, "1")
        s.rect(55, -53, 55, -50, "2")
        s.put(55, -58, "5")
        s.put(55, -57, "3")


def hood(s, state):
    """The arch that holds the glass: thick, cut in stones like a door's, with a reveal deep enough to throw a shadow."""
    wreck = state == "ballet"
    band, ring, skin = arch(s, 8) & ~arch(s), arch(s, 2) & ~arch(s), arch(s, 7)
    gone = (36, 50, 60, 68) if state == "theft" else ()

    def stone(x, y):
        if y >= SPRING:
            west = x < 0
            if ring[y + PIVOT[1], x + PIVOT[0]]:
                return "0" if west else "k3" if state == "intact" else "3"
            if (y - SPRING) % 17 == 16:
                return "0"
            return ("2" if x <= -42 else "1") if west else ("3" if x <= 38 else "2" if x < 43 else "0")
        a = math.degrees(math.atan2(SPRING - y, x + .5))
        t = math.cos(math.radians(a - 135))
        if ring[y + PIVOT[1], x + PIVOT[0]]:
            return ("0" if t > .5 else "1") if t > -.1 else "k3" if state == "intact" else "3"
        if not skin[y + PIVOT[1], x + PIVOT[0]]:
            return "5" if t > .55 else "4" if t > .1 else "0"
        if a % 12 < 1.6:
            return "0" if t < .3 else "1"
        if gone and (gone[0] <= a < gone[1] or gone[2] <= a < gone[3]):
            return "1" if (x + y) % 3 else "0"
        old = noise(int(a // 12), 4, 7) > .7
        return ("3" if old else "4") if t > .55 else ("2" if old else "3") if t > 0 else "2" if t > -.5 and not old else "1"

    s.fill(band, stone)
    if wreck:
        lost = band & (s.x > 3 + ((s.y * 5) % 4)) & (s.y < -30 + ((s.x * 3) % 5))
        s.clear(lost)
        s.line((2, -98), (10, -104), "2")
        s.line((10, -104), (17, -99), "1")
        s.line((40, -32), (44, -41), "2")
        for x, y, long in ((-22, -70, 34), (-9, -84, 50)):
            s.line((x, y), (x + 3, y + long), "1")
    if state == "theft":
        s.line((31, -70), (39, -79), "2")
        s.line((39, -79), (43, -73), "1")


def crest(s, state):
    """Over the point of the arch: a crown of aerials, no two the same height."""
    if state == "ballet":
        return
    s.block(s.mask([(-11, -96), (-7, -103), (8, -103), (12, -96)]), "2", "5", "0")
    for n, (x, tip) in enumerate(((-8, -106), (-4, -109), (0, -105), (4, -108), (8, -104))):
        if state == "theft" and n in (1, 3):
            s.line((x, -103), (x, tip + 5), "4")
            s.line((x, tip + 5), (x + 4, tip + 3), "2")
            continue
        s.rect(x, tip, x, -103, "4")
        s.put(x, tip, "5")
    s.rect(-6, -107, -2, -107, "3")
    s.rect(3, -106, 6, -106, "2")
    if state == "intact":
        s.lamp(-4, -110, "j")


def base(s, state):
    """The sill the glass stands on, the rack under it with four empty seats, and the keel."""
    wreck = state == "ballet"
    s.block(s.box(-46, 53, 45, 57), "2", "k3" if state == "intact" else "4", "0")
    rack = s.mask([(-65, 58), (68, 58), (68, 62), (64, 68), (-61, 68), (-65, 62)])
    s.block(rack, lambda x, y: "0" if y == 58 else "2" if x < -20 else "1", "3", "0")
    for x, y in SEATS:
        s.rect(x - 6, y - 5, x + 5, y + 2, "1")
        s.rect(x - 4, y - 3, x + 3, y + 2, "0")
        s.put(x - 6, y - 5, "4")
        s.put(x + 5, y - 5, "3")
        s.rect(x - 6, y + 3, x - 5, y + 4, "3")
        s.rect(x + 4, y + 3, x + 5, y + 4, "2")
    s.block(s.mask([(-7, 69), (7, 69), (5, 81), (2, 97), (-2, 97), (-5, 81)]), lambda x, y: "3" if x < -1 else "1", "4", "0")
    for y in (73, 78, 83):
        s.lamp(-1, y, "E")
        s.lamp(0, y, "E")
    if state != "intact":
        s.line((-30, 53), (-27, 57), "0")
        s.line((18, 53), (22, 61), "0")
    if wreck:
        drop = s.box(12, 52, 70, 76)
        for layer in s.layers.values():
            part = np.where(drop[..., None], layer, 0)
            layer[drop] = 0
            moved = np.roll(part, 3, 0)
            layer[moved[..., 3] > 0] = moved[moved[..., 3] > 0]
        s.clear(s.box(9, 52, 12, 62))
        for (x0, y0, x1, y1) in ((-36, 12, -28, 18), (28, 12, 35, 18)):
            s.block(s.box(x0, y0, x1, y1), "2", "4", "0")
        s.block(s.box(-3, 44, 2, 52), "2", "4", "0")
        for points in ([(-36, 28), (-28, 40), (-36, 52)], [(35, 30), (28, 44), (35, 52)], [(-36, -38), (-31, -26), (-36, -16)], [(35, -36), (31, -24), (35, -18)]):
            tooth = s.mask(points) & arch(s)
            s.fill(tooth, lambda x, y: day(x, y))
            s.fill(tooth, lambda x, y: day(x, y), "glow")


def frame(state="intact"):
    s = Sheet()
    side(s, WEST, state, False)
    side(s, EAST, state, True)
    towers(s, state)
    hood(s, state)
    base(s, state)
    crest(s, state)
    return s


def hull():
    return [frame(state) for state in ("intact", "theft", "ballet")]


def ball(crack=0, frame=0):
    """The eye: a dark lens as wide as the glass, the limb of the Earth lying across it."""
    s = Sheet((64, 64), (32, 32))
    for y in range(-30, 30):
        for x in range(-30, 30):
            d = math.hypot(x + .5, y + .5)
            if d > IRIS:
                continue
            t = -(x + y + 1) / (d * 1.414 + .01)
            limb = 13 + x * x * .011
            key = "0" if y < limb else "2" if y < limb + 1 else "1"
            if y < limb - 3 and d < IRIS - 6 and noise(x, y, 5) > .965:
                key = "2"
            if y > limb + 3 and noise(x // 3, y, 7) > .88:
                key = "2"
            if d > IRIS - 1.6:
                key = "5" if t > .6 else "4" if t > .15 else "2" if t > -.45 else "n"
            elif d > IRIS - 4 and t > .5:
                key = "2"
            elif d > IRIS - 5 and t < -.55:
                key = "m"
            s.put(x, y, key)
    for x in range(-7, 8):
        for y in range(-4, 5):
            e = ((x + y * .7) / 6.4) ** 2 + ((y - x * .7) / 2.6) ** 2
            if e <= 1:
                s.put(-13 + x + frame, -14 + y, "5" if e < .5 else "4")
    s.rect(-20, -5, -19, -4, "4")
    if crack:
        paths = [((-3, -27), (2, -10), (-6, 4), (3, 27)), ((2, -10), (20, -17)), ((-6, 4), (-26, 10)), ((-6, 4), (11, 11), (25, 8)), ((2, -10), (-16, -19)),
                 ((11, 11), (15, 22)), ((-16, -19), (-21, -12))][:1 + crack * 2]
        for path in paths:
            for a, b in zip(path, path[1:]):
                s.line(a, b, "5" if crack > 1 else "3")
                if crack > 1:
                    s.line(a, b, "S" if crack > 2 else "Q", "glow")
                    if crack > 2:
                        s.line((a[0] + 1, a[1]), (b[0] + 1, b[1]), "Q", "glow")
    return s


def eye():
    return [ball(0, 0), ball(0, 1)] + [ball(crack) for crack in (1, 2, 3)]


def iris(wide=0.0, heat=0, frame=0):
    """What looks at you: a lens, not an animal's eye. A steel bezel, two rings of glass one inside the other, and six blades that close on the stolen morning when it is about to act."""
    s = Sheet((36, 36), (18, 18))
    hot = [None, ("E", "F", "G"), ("F", "G", "H"), ("G", "H", "H")][heat]
    open_ = (4.6, 3.4, 2.4)[heat - 1] if heat else 6.4 - wide * 3.4
    turn = math.radians(frame * 7 + heat * 16)
    for y in range(-17, 17):
        for x in range(-17, 17):
            fx, fy = x + .5, y + .5
            d = math.hypot(fx, fy)
            if d > 16.5:
                continue
            t = -(fx + fy) / (d * 1.414 + .01)
            if d > 14.2:
                s.put(x, y, "4" if t > .35 else "3" if t > -.2 else "1")
                continue
            if d > 13.2:
                s.put(x, y, "0")
                continue
            a = math.atan2(fy, fx)
            hexagon = max(abs(fx * math.cos(turn + k * math.pi / 3) + fy * math.sin(turn + k * math.pi / 3)) for k in range(3))
            if d > 11:
                ring = "wvut" if heat < 2 else "FEDD" if heat == 2 else "HGFE"
                key, lit = (ring[0] if t > .72 else ring[1] if t > .1 else ring[2] if t > -.5 else ring[3]), True
            elif d > 10.2:
                key, lit = "0", False
            elif d > 8.6:
                ring = ("vts", "FED", "GFE", "HGF")[heat]
                key, lit = (ring[0] if t > .8 else ring[1] if t > -.3 else ring[2]), True
            elif hexagon > open_ + 1:
                blade = (a - turn) % (math.pi / 3)
                key, lit = ("0" if blade < .16 else "3" if t > .3 else "2" if t > -.4 else "1"), False
            elif hexagon > open_:
                key, lit = (hot[2] if hot else "5" if t > 0 else "4"), bool(hot)
            elif hot:
                key, lit = (hot[1] if hexagon < open_ * .55 else hot[0]), True
            else:
                sun = math.hypot(fx, fy + .2)
                key, lit = (("y" if sun < 1.8 else "b3" if sun < 3.4 else "b2") if fy < 0 else "b4" if abs(fx) < 1.1 and fy < 3.6 else "u" if fy < 1 else "t"), True
            s.put(x, y, key)
            if lit:
                s.put(x, y, key, "glow")
    for x, y in ((-10, -8), (-9, -9), (-8, -10), (-10, -9), (-9, -10)):
        s.lamp(x, y, "w")
    for x, y in ((-6, -5), (-5, -6)):
        s.lamp(x, y, "v")
    return s


def irises():
    return [iris(w, 0, f) for f, w in enumerate((0, .2, .45, .2))] + [iris(.6 + h * .5, h, h) for h in (1, 2, 3)]


def leaf(points, shift, turn, size, pivot, small=False):
    """One piece of the glass turning about its upright axis: the day on its face, steel on its back, a line between."""
    s = Sheet(size, pivot)
    face = math.cos(math.radians(turn))
    ys = [p[1] for p in points]
    if abs(face) < .2:
        for y in range(min(ys) + 2, max(ys) - 1):
            s.put(0, y, "4" if y < (min(ys) + max(ys)) / 2 else "3")
        return s
    shape = s.mask([(x * face, y) for x, y in points])
    for y, x in zip(*np.nonzero(shape)):
        px, py = x - pivot[0], y - pivot[1]
        lit = not shape[y - 1, x] or not shape[y, x - 1]
        dark = not shape[min(s.h - 1, y + 1), x] or not shape[y, min(s.w - 1, x + 1)]
        if face > 0:
            key = "Y" if lit else "k0" if dark else ("k4" if (px * 2 + py) % 9 < 3 else "k2") if small else day(px / face + shift[0], py + shift[1])
            s.put(px, py, key)
            s.put(px, py, key, "glow")
        else:
            s.put(px, py, "3" if lit else "0" if dark else "1" if py % 7 else "2")
    return s


def panes():
    return [leaf(points, shift, turn, (34, 48), (17, 24)) for points, shift in PANES.values() for turn in range(0, 360, 45)]


def shards():
    return [leaf([(x - 4, y - 4) for x, y in points], (0, 0), turn, (11, 11), (5, 5), True) for points in SHARDS.values() for turn in (0, 90, 180, 270)]


def clamp(s):
    s.block(s.box(-8, 0, 7, 3), "3", "5", "1")
    s.rect(-8, 4, -7, 6, "2")
    s.rect(6, 4, 7, 6, "1")
    s.put(-1, 1, "n")
    s.put(0, 1, "o")


def livery(x0, x1):
    return lambda x, y: "a5" if x == x0 else "a2" if x >= x1 - 1 else "a4" if x < (x0 + x1) / 2 else "a3"


def gun(kind):
    """One of your own weapons hung under the glass: your ivory and orange, held in its steel."""
    s = Sheet((28, 46), (14, 2))
    if kind == "power":
        s.block(s.box(-8, 4, 7, 15), livery(-8, 7), "a5", "a1")
        s.rect(-7, 6, 6, 7, "b2")
        s.rect(-7, 6, -5, 6, "b3")
        s.rect(-2, 9, 1, 13, "b1")
        for x, y in ((-1, 10), (0, 10), (-1, 11), (0, 11), (-1, 12)):
            s.lamp(x, y, "b4" if y < 12 else "b3")
        for x0, low in ((-8, 30), (-2, 35), (4, 30)):
            s.block(s.box(x0, 16, x0 + 3, low), livery(x0, x0 + 3), "a5", "a1")
            s.rect(x0, low - 3, x0 + 3, low - 2, "u")
            s.put(x0, low - 3, "v")
            s.rect(x0 + 1, low + 1, x0 + 2, low + 1, "0")
    elif kind == "escort":
        s.block(s.mask([(-3, 5), (3, 5), (3, 30), (1, 37), (-1, 37), (-3, 30)]), livery(-3, 2), "a5", "a1")
        for flip in (-1, 1):
            wing = s.mask([(flip * 2, 11), (flip * 12, 7), (flip * 12, 13), (flip * 2, 24)] if flip > 0 else [(-3, 11), (-13, 7), (-13, 13), (-3, 24)])
            s.block(wing, "a4" if flip < 0 else "a3", "a5", "a1")
            tail = s.mask([(flip * 2, 4), (flip * 7, 3), (flip * 7, 7), (flip * 2, 9)] if flip > 0 else [(-3, 4), (-8, 3), (-8, 7), (-3, 9)])
            s.block(tail, "a3", "a4", "a1")
            for y in (8, 9, 10, 11):
                s.put(flip * 12 - (1 if flip < 0 else 0), y, "u")
        s.rect(-2, 26, 1, 30, "b2")
        s.rect(-2, 26, -1, 28, "b3")
        s.rect(-1, 14, 0, 20, "a2")
    elif kind == "sidewinder":
        s.block(s.box(-10, 4, 9, 6), "3", "5", "1")
        for x0 in (-8, 3):
            s.block(s.mask([(x0, 7), (x0 + 5, 7), (x0 + 5, 30), (x0 + 3, 37), (x0 + 2, 37), (x0, 30)]), livery(x0, x0 + 4), "a5", "a1")
            s.rect(x0, 31, x0 + 4, 33, "b2")
            s.rect(x0 + 1, 34, x0 + 3, 35, "b3")
            s.put(x0 + 2, 36, "b4")
            s.rect(x0, 13, x0 + 4, 14, "u")
            for dx in (-2, 5):
                s.rect(x0 + dx, 7, x0 + dx + 1, 11, "a2" if dx > 0 else "a4")
                s.put(x0 + dx + (1 if dx > 0 else 0), 12, "b2")
    else:
        ring = (s.x + .5) ** 2 + (s.y - 15.5) ** 2 <= 100
        s.block(ring, lambda x, y: "1" if (x + .5) ** 2 + (y - 15.5) ** 2 < 52 else "a4" if x + y < 15 else "a3", "a5", "a1")
        for x, y in ((0, 10), (-1, 10), (0, 11), (-1, 11), (0, 12), (-1, 12), (-5, 14), (-4, 14), (-3, 14), (-2, 14), (-1, 14), (0, 14), (1, 14), (2, 14), (3, 14), (4, 14),
                     (-3, 15), (-2, 15), (-1, 15), (0, 15), (1, 15), (2, 15), (-2, 16), (-1, 16), (0, 16), (1, 16), (-3, 17), (-2, 17), (1, 17), (2, 17), (-4, 18), (-3, 18), (2, 18), (3, 18), (-1, 13), (0, 13), (-2, 13), (1, 13)):
            s.lamp(x, y, "Y" if abs(x + .5) < 2 and y < 17 else "y")
        for x0 in (-7, 4):
            s.block(s.box(x0, 26, x0 + 2, 35), livery(x0, x0 + 2), "a5", "a1")
            s.rect(x0, 33, x0 + 2, 34, "u")
        s.rect(-3, 26, 2, 27, "a2")
    clamp(s)
    return s


def guns():
    """The seat empty; then each thing it can take from you, growing, hanging there, and about to fire."""
    out = []
    for kind in KINDS:
        whole = gun(kind)
        low = int(np.nonzero(whole.solid().any(1))[0].max()) - whole.pivot[1]
        for stage in ("grow", "idle", "charge"):
            s = gun(kind)
            if stage == "grow":
                s.clear(s.y > 13 + (s.x * 3) % 4)
                for x in range(-8, 8, 3):
                    tall = 3 + int(noise(x, 2, 6) * 5)
                    s.line((x, 14), (x + 1, 14 + tall), "Y")
                    s.line((x + 1, 14), (x + 1, 14 + tall - 2), "k3")
                    s.line((x, 14), (x + 1, 14 + tall), "Y", "glow")
            if stage == "charge":
                a, b = MUZZLE[kind]
                for x in range(-5, 5):
                    for y in range(low + 1, low + 6):
                        d = math.hypot(x + .5, (y - low - 2.5) * 1.3)
                        if d < 4.6:
                            s.put(x, y, b if d < 2.4 else a, "glow")
            out.append(s)
    return out


def tells():
    """Lights that come up before it acts: rings in the glass over the eye, a star at your reflection's nose, the hatches
    in the towers."""
    out = []
    for stage in range(3):
        s = Sheet((56, 56), (28, 28))
        for ring, radius in enumerate((8, 16, 24)[:stage + 1]):
            for a in range(0, 360, 2):
                x, y = math.cos(math.radians(a)) * radius, math.sin(math.radians(a)) * radius
                if (a // 12 + ring) % 2 or stage == 2:
                    s.put(x, y, "H" if stage == 2 and ring == 0 else "G" if ring <= stage - 1 else "F", "glow")
        s.rect(-1, -1, 0, 0, "H" if stage else "G", "glow")
        out.append(s)
    for stage in range(3):
        s = Sheet((24, 24), (12, 12))
        reach = (3, 6, 10)[stage]
        for d in range(reach + 1):
            key = "w" if d < reach * .5 else "v" if d < reach * .8 else "u"
            for x, y in ((d, 0), (-d, 0), (0, d), (0, -d)):
                s.put(x, y, key, "glow")
            if d < reach * .5:
                for x, y in ((d, d), (-d, d), (d, -d), (-d, -d)):
                    s.put(x, y, "v", "glow")
        out.append(s)
    for stage in range(2):
        s = Sheet((16, 16), (8, 8))
        s.rect(-1, -3, 0, 3, "G" if stage else "F", "glow")
        if stage:
            s.rect(-2, -2, 1, 2, "H", "glow")
            for x, y in ((-5, 0), (4, 0), (-1, -6), (0, 6), (-4, 5), (3, 5)):
                s.put(x, y, "G", "glow")
        out.append(s)
    return out


def seam():
    """The night cracks from side to side a moment before the glass falls out of it: a fracture that jumps and forks as it runs,
    then gapes, with the teeth that are about to drop hanging from its lower lip."""
    path, forks, y = {}, [], 0
    for x in range(-136, 136):
        if x % 5 == 0:
            n = noise(x // 5, 1, 4)
            jump = 3 if n > .88 else -3 if n < .12 else 1 if n > .56 else -1 if n < .44 else 0
            y = max(-5, min(5, y + jump))
            if abs(jump) == 3:
                forks.append((x, y, -1 if jump > 0 else 1, 1 if noise(x, 3, 1) > .5 else -1))
        path[x] = y
    out = []
    for stage, reach in enumerate((36, 84, 136, 136)):
        s = Sheet((272, 25), (136, 9))
        for x in range(-136, 136):
            far, y = reach - abs(x), path[x]
            if far < 0:
                continue
            if stage < 3:
                if (far < 14 and noise(x // 3, 5, 2) > .45) or (stage < 2 and noise(x // 4, 6, 7) > .78):
                    continue
                s.put(x, y, "k3" if far < 6 else "Y", "glow")
                if far >= 6:
                    s.put(x, y + 1, "k2", "glow")
                if stage and far > 20 and noise(x // 6, 3, 5) > .55:
                    s.put(x, y - 1, "k4", "glow")
                continue
            gape = 1 + int(noise(x // 9, 4, 6) * 2.6)
            s.put(x, y - 1, "k4", "glow")
            for d in range(gape):
                s.put(x, y + d, "Y", "glow")
            s.put(x, y + gape, "k2", "glow")
        for x, y, up, lean in forks:
            if reach - abs(x) < 16 or not stage:
                continue
            for d in range(1, 4 + stage):
                s.put(x + d * lean, y + up * (d + 1), "k3" if d < 3 else "k2", "glow")
        if stage == 3:
            for x in range(-127, 136, 12):
                top = path[x] + 2
                for d in range(7):
                    half = (3 - d) // 1 if d < 3 else 1 if d < 5 else 0
                    for dx in range(-max(half, 0), max(half, 0) + 1):
                        s.put(x + dx, top + d, "Y" if dx == -max(half, 0) or d == 0 else "k2" if dx == max(half, 0) and half else "k4", "glow")
        out.append(s)
    return out


def cloud():
    """Two small clouds for the sky in the glass, the colour the morning has them."""
    out = []
    for rows in ([(-2, -4, 1, "c6"), (-1, -7, 5, "c6"), (-1, -5, -1, "c7"), (0, -8, 8, "c5"), (0, -6, 3, "c6"), (1, -6, 3, "c5")],
                 [(-1, -2, 1, "c6"), (0, -4, 3, "c5"), (0, -3, 0, "c6"), (0, -2, -2, "c7"), (1, -3, 0, "c5")]):
        s = Sheet((20, 8), (10, 4))
        for y, x0, x1, key in rows:
            s.rect(x0, y, x1, y, key)
        out.append(s)
    return out


TORN = (0, 2, -1, 3, 1, -2, 0, 2, -3, 1)
PARTS = {"west": ((-66, -37, -120, -14), 1, -9, (1, 0)), "wbase": ((-66, -37, -14, 57), -1, 6, (1, 0)),
         "east": ((36, 74, -120, 2), 1, 8, (-1, 0)), "ebase": ((36, 74, 2, 60), -1, -6, (-1, 0)),
         "hood": ((-36, 35, -120, -41), 0, -10, (0, 1)), "wpier": ((-128, -67, -120, 104), 0, 8, (1, 0)),
         "epier": ((75, 127, -120, 104), 0, -8, (-1, 0)), "foot": ((-66, 2, 58, 104), 2, 7, (0, -1)), "heel": ((2, 74, 58, 104), -2, -7, (0, -1))}
TILTS = 4


def wreck():
    """What stands against the sun when the eye is gone, torn into nine pieces, each at four angles of its fall. The sun
    is behind them: they are dark, and only the edge that faces it is lit."""
    out, whole = [], frame("ballet")
    solid, tones = whole.solid(), whole.layers["hull"][..., :3].astype(int) @ np.array([.3, .59, .11])
    for (x0, x1, y0, y1), tear, step, sunward in PARTS.values():
        rag = np.take(TORN, (whole.x if abs(tear) == 1 else whole.y) % len(TORN))
        keep = solid & (whole.x >= x0 + (rag if tear == -2 else 0)) & (whole.x < x1 + (rag if tear == 2 else 1))
        keep &= (whole.y >= y0 + (rag if tear == -1 else 0)) & (whole.y < y1 + (rag if tear == 1 else 1))
        ys, xs = np.nonzero(keep)
        centre = (float(xs.mean()), float(ys.mean()))
        shade = np.where(keep, np.digitize(tones, (40, 84, 140)) + 1, 0).astype(np.uint8)
        for n in range(TILTS):
            turned = np.array(Image.fromarray(shade).rotate(step * n, Image.NEAREST, center=centre))
            body = turned > 0
            stands = body if n else solid
            edge = body & ~np.roll(stands, (-sunward[1], -sunward[0]), (0, 1))
            near = body & ~edge & ~np.roll(stands, (-2 * sunward[1], -2 * sunward[0]), (0, 1))
            s = Sheet()
            for y, x in zip(*np.nonzero(body)):
                s.put(x - PIVOT[0], y - PIVOT[1], "z" if edge[y, x] else "gm" if near[y, x] else f"h{turned[y, x] - 1}")
            out.append(s)
    return out


STARS = [((-24, -30), 0), ((21, 18), 1), ((-13, 34), 2), ((17, -46), 3), ((2, -4), 4)]


def cracks():
    """The glass gives a little more with every sector it has shown: one star of cracks each, and the old ones stay."""
    out = []
    for count in range(1, len(STARS) + 1):
        s = Sheet((80, 148), (40, 92))
        for (cx, cy), seed in STARS[:count]:
            arms = 5 + seed % 3
            for arm in range(arms):
                angle = arm * math.tau / arms + noise(arm, seed, 5) * .7
                x, y, long = cx, cy, 14 + noise(arm, seed, 8) * 24
                for joint in range(4):
                    bend = angle + (noise(arm * 7 + joint, seed, 3) - .5) * 1.1
                    nx, ny = x + math.cos(bend) * long / 4, y + math.sin(bend) * long / 4
                    s.line((x + 1, y + 1), (nx + 1, ny + 1), "1")
                    s.line((x, y), (nx, ny), "Y" if joint < 2 else "k5")
                    x, y = nx, ny
            for dx, dy in ((0, 0), (1, 0), (0, 1), (-1, 0), (0, -1)):
                s.put(cx + dx, cy + dy, "Y")
        s.clear(~arch(s))
        out.append(s)
    return out


SHEETS = {
    "sovereign": (hull, [100] * 3, [("intact", 0, 0), ("theft", 1, 1), ("ballet", 2, 2)], SIZE, PIVOT),
    "sovereign_glass": (glass, [100] + [170] * 6 + [100] * 4, [("glare", 0, 0), ("day", 1, 6), ("theft", 7, 7), ("bloom", 8, 10)], (80, 148), (40, 92)),
    "sovereign_cracks": (cracks, [100] * len(STARS), [], (80, 148), (40, 92)),
    "sovereign_vault": (vault, [100], [], (80, 148), (40, 92)),
    "sovereign_eye": (eye, [900, 900] + [100] * 3, [("idle", 0, 1), ("crack", 2, 4)], (64, 64), (32, 32)),
    "sovereign_iris": (irises, [260] * 4 + [100] * 3, [("idle", 0, 3), ("charge", 4, 6)], (36, 36), (18, 18)),
    "sovereign_pane": (panes, [100] * 24, [(n, i * 8, i * 8 + 7) for i, n in enumerate(PANES)], (34, 48), (17, 24)),
    "sovereign_shard": (shards, [80] * 12, [(n, i * 4, i * 4 + 3) for i, n in enumerate(SHARDS)], (11, 11), (5, 5)),
    "sovereign_gun": (guns, [100] * 12, [(k, i * 3, i * 3 + 2) for i, k in enumerate(KINDS)], (28, 46), (14, 2)),
    "sovereign_tell": (tells, [100] * 8, [("ripple", 0, 2), ("flare", 3, 5), ("port", 6, 7)], None, None),
    "sovereign_seam": (seam, [100] * 4, [("crack", 0, 3)], (272, 25), (136, 9)),
    "sovereign_cloud": (cloud, [100] * 2, [], (20, 8), (10, 4)),
    "sovereign_wreck": (wreck, [100] * len(PARTS) * TILTS, [(n, i * TILTS, i * TILTS + TILTS - 1) for i, n in enumerate(PARTS)], SIZE, PIVOT),
}


def padded(sheets):
    """Frames of unlike size share the largest canvas, each about its own pivot."""
    w, h = max(s.w for s in sheets), max(s.h for s in sheets)
    out = []
    for s in sheets:
        big = Sheet((w, h), (w // 2, h // 2))
        ox, oy = w // 2 - s.pivot[0], h // 2 - s.pivot[1]
        for layer in big.layers:
            big.layers[layer][oy:oy + s.h, ox:ox + s.w] = s.layers[layer]
        out.append(big)
    return out


def jobs():
    def job(name):
        draw, durations, tags, size, pivot = SHEETS[name]
        sheets = draw()
        if size is None:
            sheets = padded(sheets)
            size, pivot = (sheets[0].w, sheets[0].h), sheets[0].pivot
        aseio.write(ART / "bosses" / f"{name}.aseprite", size, [(layer, [s.layers[layer] for s in sheets]) for layer in ("hull", "glow")],
                    durations, tags, [("pivot", [(0, *pivot)])], COLOURS)
    return {**{name: (lambda name=name: job(name)) for name in SHEETS}, **daybreak.jobs()}
