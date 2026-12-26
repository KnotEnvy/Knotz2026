"""THE SOVEREIGN: a standing glass at the edge of space. It shows the day you are flying towards and yourself in it;
behind the glass is the dark and one small eye; when the frame is bare the glass dances round it."""
import math

import numpy as np
from PIL import Image, ImageDraw

import aseio
import palette

ART = palette.ART
RAMPS = {**palette.FLEET, **palette.load("sector6")}
KEY = {
    **{str(i): ("chrome", i) for i in range(6)},
    **{k: ("azure", i) for i, k in enumerate("stuvw")},
    **{k: ("nebula", i) for i, k in enumerate("mnop")},
    **{k: ("aurora", i) for i, k in enumerate("ghij")},
    **{k: ("danger", i) for i, k in enumerate("DEFGH")},
    **{k: ("fire", i) for i, k in enumerate("MNOPQRS")},
}
COLOURS = [(f"{ramp} {i}", c) for ramp in ("chrome", "azure", "nebula", "aurora", "danger", "fire") for i, c in enumerate(RAMPS[ramp])]
SIZE, PIVOT = (132, 192), (66, 110)
LEFT, RIGHT, TOP, BASE = -48, 47, -88, 66
GLASS = (-40, -72, 39, 55)
CORE = (0, 15)
RADIUS = 16.5
SOCKETS = [(-53, 28), (53, 28), (-53, -24), (53, -24)]
PORTS = [(-54, 2), (54, 2)]
TURNS = (90, 74, 56, 38, 18)
HOLE = [(-27, -6), (-19, -18), (-8, -13), (-2, -27), (7, -16), (17, -22), (22, -8), (31, -3), (27, 12), (34, 26), (26, 41), (30, 55),
        (-28, 55), (-23, 44), (-33, 33), (-25, 20), (-34, 8)]
CRACKS = [((-2, -27), (-9, -52), (-4, -72)), ((17, -22), (27, -41), (39, -50)), ((-19, -18), (-31, -30), (-40, -31)),
          ((31, -3), (39, -9)), ((-34, 8), (-40, 5)), ((7, -16), (10, -34), (21, -58), (18, -72)), ((-9, -52), (-24, -60), (-40, -66))]
SHIFTED = [[(-9, -52), (-4, -72), (18, -72), (21, -58), (10, -34), (7, -16), (-2, -27)], [(-40, -31), (-31, -30), (-19, -18), (-27, -6), (-34, 8), (-40, 5)]]
PANES = {"a": [(-9, -13), (6, -11), (9, 2), (2, 13), (-8, 8)], "b": [(-7, -12), (8, -6), (5, 12), (-9, 5)], "c": [(-10, -4), (-1, -13), (9, -7), (7, 9), (-4, 12)]}
SHARDS = {"a": [(1, 0), (7, 2), (5, 8), (0, 6)], "b": [(4, 0), (8, 5), (2, 8)], "c": [(0, 2), (6, 0), (8, 6), (3, 8)]}
KINDS = ("power", "escort", "sidewinder", "signature")
GEM = {"power": "PQ", "escort": "uv", "sidewinder": "FG", "signature": "op"}


class Sheet:
    def __init__(self, size=SIZE, pivot=PIVOT):
        self.w, self.h = size
        self.pivot = pivot
        self.layers = {n: np.zeros((self.h, self.w, 4), np.uint8) for n in ("hull", "glow")}

    def put(self, x, y, key, layer="hull"):
        x, y = int(round(x)) + self.pivot[0], int(round(y)) + self.pivot[1]
        if 0 <= x < self.w and 0 <= y < self.h:
            self.layers[layer][y, x] = (0, 0, 0, 0) if key == "-" else (*RAMPS[KEY[key][0]][KEY[key][1]], 255)

    def rect(self, x0, y0, x1, y1, key, layer="hull"):
        for y in range(int(round(y0)), int(round(y1)) + 1):
            for x in range(int(round(min(x0, x1))), int(round(max(x0, x1))) + 1):
                self.put(x, y, key, layer)

    def mask(self, points):
        image = Image.new("1", (self.w, self.h))
        ImageDraw.Draw(image).polygon([(x + self.pivot[0], y + self.pivot[1]) for x, y in points], fill=1)
        return np.array(image, bool)

    def fill(self, mask, pick, layer="hull"):
        for y, x in zip(*np.nonzero(mask)):
            key = pick(x - self.pivot[0], y - self.pivot[1]) if callable(pick) else pick
            if key:
                self.put(x - self.pivot[0], y - self.pivot[1], key, layer)

    def line(self, a, b, key, layer="hull"):
        steps = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1))
        for n in range(steps + 1):
            self.put(a[0] + (b[0] - a[0]) * n / steps, a[1] + (b[1] - a[1]) * n / steps, key, layer)

    def solid(self, x, y, layer="hull"):
        x, y = x + self.pivot[0], y + self.pivot[1]
        return 0 <= x < self.w and 0 <= y < self.h and self.layers[layer][y, x, 3] > 0


def noise(x, y, seed=0):
    n = (int(x) * 374761393 + int(y) * 668265263 + seed * 2246822519) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535


SEA, SUN = 10, (15, 1)


def day(x, y, shift=0, sheen=None):
    """What the glass shows: a cold bright day over the sea, the sun low on the water, two hard bars of light across it."""
    y += shift
    if y < SEA:
        t = (y - GLASS[1]) / (SEA - GLASS[1])
        band = "t" if t < .3 else "u" if t < .64 else "v"
        d = math.hypot(x - SUN[0], y - SUN[1])
        if d < 5.2:
            band = "w"
        if y in (-34, -33) and -30 < x + (y % 2) * 3 < -6 or y == -21 and 2 < x < 30 or y == -20 and 8 < x < 22:
            band = "w" if band != "t" else "v"
        rise = 6.5 - (x + 40) * .2 + (1.5 if -34 < x < -27 else 0) - (1 if -24 < x < -20 else 0)
        if x < -9 and SEA - y <= rise:
            band = "t" if SEA - y < rise - 1.5 or x % 5 else "u"
        if -18 <= x <= -17 and SEA - y <= 7:
            band = "w" if SEA - y < 6 else "F"
    else:
        depth = y - SEA
        band = "u" if depth < 2 else "t" if depth < 34 else "s"
        spread = 2 + depth * .32
        if abs(x - SUN[0]) < spread and noise(x // 2, y, 11) > (.2 if depth < 6 else .52):
            band = "w" if depth < 16 or noise(x, y, 3) > .5 else "v"
        elif noise(x // 3, y, 6) > .9 and depth > 3:
            band = "u"
    if sheen is not None:
        d = (x + y * .5 - sheen) % 150
        if d < 9 or 14 <= d < 17:
            band = {"s": "t", "t": "u", "u": "v", "v": "w"}.get(band, band)
    return band


def girder(s, a, b, wide=3, keys="5321"):
    """An open lattice between two points: a lit rail, a dark rail and the ties between them."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dy) or 1
    nx, ny = -dy / length * wide, dx / length * wide
    if nx + ny > 0:
        nx, ny = -nx, -ny
    lit, dark = ((a[0] + nx, a[1] + ny), (b[0] + nx, b[1] + ny)), ((a[0] - nx, a[1] - ny), (b[0] - nx, b[1] - ny))
    for n in range(0, int(length), 6):
        k0, k1 = n / length, min(1, (n + 6) / length)
        p = lambda rail, k: (rail[0][0] + (rail[1][0] - rail[0][0]) * k, rail[0][1] + (rail[1][1] - rail[0][1]) * k)
        s.line(p(lit, k0), p(dark, k1), keys[2])
        s.line(p(dark, k0), p(lit, k0), keys[3])
    s.line(*dark, keys[2])
    s.line(*lit, keys[1])
    ox, oy = (-1 if nx < 0 else 1, 0) if abs(nx) >= abs(ny) else (0, -1)
    s.line((lit[0][0] + ox, lit[0][1] + oy), (lit[1][0] + ox, lit[1][1] + oy), keys[0])


def socket(s, cx, cy, side):
    """A bracket on the frame with an empty seat, waiting for something of yours."""
    x0, x1 = cx - 4, cx + 3
    s.rect(x0, cy - 6, x1, cy + 6, "2")
    s.rect(x0, cy - 6, x1, cy - 6, "4")
    s.rect(x0 if side < 0 else x1, cy - 6, x0 if side < 0 else x1, cy + 6, "4" if side < 0 else "1")
    s.rect(x0, cy + 6, x1, cy + 6, "1")
    s.rect(cx - 2, cy - 3, cx + 1, cy + 3, "0")
    s.put(cx - 3 if side < 0 else cx + 2, cy - 5, "5")


def crew(s, X, x0, x1):
    """The crew's end: a bridge the width of the glass with a deckhouse, a mast and a dish on its roof."""
    s.rect(X(-36), -83, X(35), -80, "1")
    for n, x in enumerate(range(-34, 34, 4)):
        if X(x) == X(x + 4) or not x0 + 3 < X(x) < x1 - 4:
            continue
        lit = noise(n, 3) > .22
        for dx in (0, 1):
            for dy in (0, 1):
                s.put(X(x) + dx, -82 + dy, ("j" if dy == 0 else "i") if lit else "2")
                if lit:
                    s.put(X(x) + dx, -82 + dy, "j" if dy == 0 and n % 3 == 0 else "i", "glow")
    a, b = X(-35), X(-17)
    if b - a > 5:
        s.rect(a, -94, b, -89, "3")
        s.rect(a, -94, b, -94, "5")
        s.rect(a, -94, a, -89, "4")
        s.rect(b, -93, b, -89, "1")
        for x in range(a + 2, b - 1, 3):
            s.put(x, -91, "j")
            s.put(x, -91, "j", "glow")
    x = X(-26)
    s.rect(x, -102, x, -95, "4")
    s.rect(x - 3, -99, x + 3, -99, "3")
    s.put(x, -103, "F")
    s.put(x, -103, "F", "glow")
    d = X(22)
    if d - x > 10:
        s.rect(d - 6, -92, d + 6, -90, "3")
        s.rect(d - 6, -92, d + 6, -92, "5")
        s.rect(d - 4, -93, d + 4, -93, "4")
        s.rect(d - 1, -89, d, -89, "2")


def slab(turn=0.0, state="intact", shift=0):
    """The whole machine, turned by an angle about its upright axis: face on it is a glass in a frame, edge on a line."""
    s = Sheet()
    face, edge = math.cos(math.radians(turn)), round(9 * math.sin(math.radians(turn)))
    X = lambda x: int(round(x * face)) + (edge + 1) // 2
    x0, x1 = X(LEFT), X(RIGHT)
    bare = state == "ballet"
    if edge:
        s.rect(x0 - edge, TOP + 5, x0 - 1, BASE - 5, "3")
        s.rect(x0 - edge, TOP + 5, x0 - edge, BASE - 5, "5")
        for y in range(TOP + 11, BASE - 6, 9):
            s.rect(x0 - edge + 1, y, x0 - 1, y, "2")
        if edge > 5:
            for y in range(TOP + 15, BASE - 8, 18):
                s.put(x0 - edge // 2, y, "j")
                s.put(x0 - edge // 2, y, "j", "glow")
    if x1 - x0 < 3:
        s.rect(x0, TOP + 5, x1, BASE - 5, "5")
        s.rect(x0, TOP + 5, x1, BASE - 5, "w", "glow")
        crew(s, X, x0, x1)
        return s
    cut = max(1, round(6 * face))
    outline = [(x0 + cut, TOP), (x1 - cut, TOP), (x1, TOP + 6), (x1, BASE - 6), (x1 - cut, BASE), (x0 + cut, BASE), (x0, BASE - 6), (x0, TOP + 6)]
    body = s.mask(outline) | s.mask([(x + 1, y) for x, y in outline]) | s.mask([(x, y + 1) for x, y in outline])
    g0, g1 = X(GLASS[0]), X(GLASS[2])
    if g1 - g0 < 2:
        g0, g1 = x0 + 1, x1 - 1
    wide = g0 - x0 > 5

    def frame(x, y):
        if g0 <= x <= g1 and GLASS[1] <= y <= GLASS[3]:
            return None
        if bare and y > GLASS[3] - 2:
            return None
        if y == TOP or x == x0 or (x - x0) + (y - TOP) <= cut:
            return "5"
        if y >= BASE or x >= x1 or (x1 - x) + (BASE - y) <= cut:
            return "1"
        if (y == TOP + 1 or x == x0 + 1) and wide:
            return "4"
        if (y == BASE - 1 or x == x1 - 1) and wide:
            return "2"
        if x == g0 - 1 or y == GLASS[1] - 1:
            return "1"
        if x == g1 + 1 or y == GLASS[3] + 1:
            return "4"
        if y < GLASS[1] - 1:
            return "2" if y == GLASS[1] - 3 else "3"
        if y > GLASS[3] + 1:
            vent = 60 <= y <= 62 and wide and (x - x0) % 6 in (2, 3, 4) and g0 + 6 < x < g1 - 6
            return "1" if vent else "2" if y >= BASE - 2 else "3"
        seam = (y - TOP) % 19 == 9
        if x < 0:
            return "2" if seam else "4" if x == x0 + 3 and wide else "3"
        return "1" if seam else "2" if x >= x1 - 3 and wide else "3"

    s.fill(body, frame)
    if bare:
        for side, (xa, xb) in ((-1, (x0, g0 - 1)), (1, (g1 + 1, x1))):
            for y in range(GLASS[1], GLASS[3] - 1):
                for x in range(xa + 2, xb - 1):
                    if (x + y) % 7 > 1 and (x - y) % 7 > 1:
                        s.put(x, y, "-")
            for x in range(xa, xb + 1):
                for y in range(GLASS[3] - 2, GLASS[3] + 2 + (x * 5 + side) % 4):
                    s.put(x, y, "2" if (x + y) % 3 else "1")
    crew(s, X, x0, x1)
    if not bare:
        glass = np.zeros((s.h, s.w), bool)
        glass[GLASS[1] + s.pivot[1]:GLASS[3] + 1 + s.pivot[1], g0 + s.pivot[0]:g1 + 1 + s.pivot[0]] = True
        theft = state == "theft"
        hole = s.mask(HOLE) & glass if theft else np.zeros_like(glass)
        moved = (s.mask(SHIFTED[0]) | s.mask(SHIFTED[1])) & glass if theft else hole

        def pane(x, y):
            if hole[y + s.pivot[1], x + s.pivot[0]]:
                return None
            k = day((x - (edge + 1) // 2) / max(face, .2), y, 6 if moved[y + s.pivot[1], x + s.pivot[0]] else 0, None if theft else 30 + shift)
            if y - GLASS[1] < 3 or x - g0 < 2:
                k = {"w": "v", "v": "u", "u": "t", "t": "s"}.get(k, k)
            return k

        s.fill(glass, pane)
        s.fill(glass, pane, "glow")
        if theft:
            vault(s, hole)
            for path in CRACKS:
                for a, b in zip(path, path[1:]):
                    s.line(a, b, "1")
                    s.line(a, b, "-", "glow")
                    if noise(a[0], b[1]) > .3:
                        s.line((a[0] + 1, a[1] + 1), (b[0] + 1, b[1] + 1), "w", "glow")
        k0, k1 = X(-8), X(7)
        s.rect(k0, BASE + 1, k1, BASE + 5, "2")
        s.rect(k0, BASE + 1, k0, BASE + 5, "4")
        s.rect(k0 + 2, BASE + 6, k1 - 2, BASE + 7, "1")
        for x in (-4, -1, 2):
            s.put(X(x), BASE + 4, "E")
            s.put(X(x), BASE + 4, "E", "glow")
    if face > .95:
        for cx, cy in SOCKETS:
            socket(s, cx, cy, -1 if cx < 0 else 1)
        for cx, cy in PORTS:
            side = -1 if cx < 0 else 1
            s.rect(cx - 3, cy - 5, cx + 2, cy + 5, "2")
            s.rect(cx - 3, cy - 5, cx + 2, cy - 5, "4")
            s.rect(cx - 3 if side < 0 else cx + 2, cy - 5, cx - 3 if side < 0 else cx + 2, cy + 5, "4" if side < 0 else "1")
            s.rect(cx - 1, cy - 2, cx, cy + 2, "0")
    if bare:
        s.rect(-1, GLASS[1], 0, CORE[1] - 20, "3")
        s.rect(-1, GLASS[1], -1, CORE[1] - 20, "5")
        s.rect(-4, GLASS[1], 3, GLASS[1] + 2, "2")
        s.rect(-3, CORE[1] - 20, 2, CORE[1] - 19, "4")
        for (x, y), dx in (((GLASS[0], GLASS[1]), 1), ((GLASS[2], GLASS[1]), -1)):
            teeth = s.mask([(x, y), (x + dx * 17, y), (x + dx * 5, y + 9), (x, y + 24)])
            s.fill(teeth, lambda px, py: day(px, py))
            s.fill(teeth, lambda px, py: day(px, py), "glow")
    return s


def vault(s, hole):
    """Behind the glass: the dark, the racks of what it has taken, and the eye at the back of it."""
    edge = hole & ~np.roll(hole, 1, 0) | hole & ~np.roll(hole, 1, 1)
    lip = hole & ~np.roll(hole, -1, 0) | hole & ~np.roll(hole, -1, 1)
    for y, x in zip(*np.nonzero(hole)):
        px, py = x - s.pivot[0], y - s.pivot[1]
        d = math.hypot(px - CORE[0], (py - CORE[1]) * .9)
        key = "0"
        if 19 < d < 23 or (28 < d < 30 and (px + py) % 2):
            key = "m"
        if py in (-2, 34) and abs(px) > 9 and (px // 2) % 4:
            key = "1"
        s.put(px, py, key)
        s.put(px, py, "-", "glow")
        if edge[y, x]:
            s.put(px, py, "0")
        if lip[y, x] and not edge[y, x]:
            s.put(px, py, "w" if noise(px, py, 2) > .35 else "u")
            s.put(px, py, "w" if noise(px, py, 2) > .35 else "u", "glow")
    for n, (x, y) in enumerate(((-21, 3), (-15, 39), (19, 2), (17, 40), (-22, 24))):
        for dx in range(-4, 5):
            if hole[y + s.pivot[1], x + dx + s.pivot[0]]:
                s.put(x + dx, y - abs(dx) // 2, "1" if dx < 0 else "2")
        s.put(x, y + 2, "n" if n % 2 else "m")
    ball(s, CORE, 0, dim=True)


def ball(s, at, frame=0, dim=False, charge=0, crack=0):
    """The eye: a sphere of mirror with the whole sky in it, the limb of the Earth across the middle."""
    cx, cy = at
    r = RADIUS
    for y in range(-19, 20):
        for x in range(-19, 20):
            d = math.hypot(x + .5, y + .5)
            if d > r:
                continue
            horizon = 3 + x * x * .014
            key = "0" if y < horizon - 1 else "v" if y < horizon else "t" if y < horizon + 1 else "1" if y < horizon + 5 else "2"
            if y < horizon - 1 and noise(x, y, 5) > .93:
                key = "3"
            if y > horizon + 2 and noise(x // 2, y, 7) > .86:
                key = "3"
            t = -(x + y) / (d * 1.414 + .01)
            if d > r - 1.6:
                key = "5" if t > .55 else "4" if t > .1 else "2" if t > -.5 else "n"
            elif d > r - 3 and t < -.6:
                key = "m"
            if dim:
                key = {"5": "3", "4": "2", "v": "2", "t": "1", "3": "1", "2": "1", "n": "m"}.get(key, key)
            s.put(cx + x, cy + y, key)
    spark = [(-8, -9), (-7, -9), (-8, -8), (-7, -8), (-9, -8), (-8, -10), (-6, -8), (-8, -7)] + ([(-5, -8), (-8, -6)] if frame % 2 else []) + ([(-10, -10), (-5, -11)] if frame == 2 else [])
    for x, y in spark:
        s.put(cx + x, cy + y, "3" if dim else "5")
        if not dim:
            s.put(cx + x, cy + y, "5", "glow")
    if not dim:
        for x in range(-15, 16):
            y = int(3 + x * x * .014 - 1)
            if math.hypot(x, y) < r - 1:
                s.put(cx + x, cy + y, "w" if abs(x - (frame * 5 - 8)) < 3 else "v", "glow")
    if charge:
        reach = (4, 8, 12)[charge - 1]
        for y in range(-reach, reach + 1):
            for x in range(-reach, reach + 1):
                d = math.hypot(x, y * 1.1)
                if d <= reach:
                    s.put(cx + x, cy + y + 1, "H" if d < reach * .35 else "G" if d < reach * .7 else "F", "glow")
    if crack:
        paths = [((-2, -16), (1, -6), (-4, 3), (2, 15)), ((1, -6), (12, -10)), ((-4, 3), (-15, 6)), ((-4, 3), (7, 7), (14, 5)), ((1, -6), (-10, -11))][:1 + crack * 2 - (crack == 1)]
        for path in paths:
            for a, b in zip(path, path[1:]):
                s.line((cx + a[0], cy + a[1]), (cx + b[0], cy + b[1]), "5" if crack > 1 else "0")
                if crack > 1:
                    s.line((cx + a[0], cy + a[1]), (cx + b[0], cy + b[1]), "S" if crack > 2 else "Q", "glow")


def core():
    out = []
    for frame in range(4):
        s = Sheet((40, 40), (20, 20))
        ball(s, (0, 0), frame)
        out.append(s)
    for charge in (1, 2, 3):
        s = Sheet((40, 40), (20, 20))
        ball(s, (0, 0), 0, charge=charge)
        out.append(s)
    for crack in (1, 2, 3):
        s = Sheet((40, 40), (20, 20))
        ball(s, (0, 0), 0, crack=crack)
        out.append(s)
    return out


def leaf(points, turn, size, pivot):
    """One piece of the glass turning about its upright axis: the day on its face, steel on its back, a line between."""
    s = Sheet(size, pivot)
    face = math.cos(math.radians(turn))
    if abs(face) < .2:
        ys = [p[1] for p in points]
        for y in range(min(ys) + 1, max(ys)):
            s.put(0, y, "5")
            s.put(0, y, "w", "glow")
        return s
    shape = s.mask([(x * face, y) for x, y in points])
    front = face > 0
    for y, x in zip(*np.nonzero(shape)):
        px, py = x - pivot[0], y - pivot[1]
        rim_lit = not shape[y - 1, x] or not shape[y, x - 1]
        rim_dark = not shape[min(s.h - 1, y + 1), x] or not shape[y, min(s.w - 1, x + 1)]
        if front:
            key = "w" if rim_lit else "t" if rim_dark else "v" if (px * 2 + py) % 11 < 3 else "u"
            s.put(px, py, key)
            s.put(px, py, key, "glow")
        else:
            s.put(px, py, "4" if rim_lit else "0" if rim_dark else "2" if (py % 5) else "1")
    return s


def panes():
    return [leaf(points, turn, (24, 30), (12, 15)) for points in PANES.values() for turn in range(0, 360, 45)]


def shards():
    return [leaf([(x - 4, y - 4) for x, y in points], turn, (11, 11), (5, 5)) for points in SHARDS.values() for turn in (0, 90, 180, 270)]


def sockets():
    """The seat empty, then what grows in it: a gun of your own, wrong, in glass and steel; and the moment before it fires."""
    out = []
    blank = Sheet((16, 20), (8, 8))
    out.append(blank)
    for kind in KINDS:
        for stage in ("grow", "idle", "charge"):
            s = Sheet((16, 20), (8, 8))
            tall = 3 if stage == "grow" else 8
            s.rect(-2, -3, 2, 0, "3")
            s.rect(-2, -3, -2, 0, "5")
            s.rect(2, -3, 2, 0, "1")
            for y in range(1, tall + 1):
                wide = 2 if y < 3 else 1
                if kind == "escort" and y > 3:
                    for x in (-3, 2):
                        s.put(x, y, "4")
                        s.put(x + 1, y, "2")
                else:
                    s.rect(-wide, y, wide - 1, y, "3")
                    s.put(-wide, y, "5")
                    s.put(wide - 1, y, "1")
            if kind == "sidewinder" and stage != "grow":
                for x in (-4, 3):
                    s.rect(x, 2, x, 6, "4")
                    s.put(x, 7, GEM[kind][0], "glow")
            if kind == "signature" and stage != "grow":
                for x, y in ((-3, 5), (2, 5), (-4, 7), (3, 7)):
                    s.put(x, y, "v")
                    s.put(x, y, "v", "glow")
            s.put(-1, -2, GEM[kind][0])
            s.put(0, -2, GEM[kind][1])
            s.put(-1, -2, GEM[kind][0], "glow")
            s.put(0, -2, GEM[kind][1], "glow")
            if stage == "charge":
                for x, y, k in ((-1, tall + 1, 1), (0, tall + 1, 1), (-2, tall + 2, 0), (1, tall + 2, 0), (-1, tall + 2, 1), (0, tall + 2, 1), (-1, tall + 3, 0), (0, tall + 3, 0)):
                    s.put(x, y, GEM[kind][k], "glow")
            out.append(s)
    return out


def tells():
    """Lights that come up before it acts: rings in the glass over the eye, a star at your reflection's nose, the ports
    in the frame, and the line the falling glass comes from."""
    out = []
    for stage in range(3):
        s = Sheet((44, 44), (22, 22))
        for ring, radius in enumerate((6, 12, 18)[:stage + 1]):
            for a in range(0, 360, 3):
                x, y = math.cos(math.radians(a)) * radius, math.sin(math.radians(a)) * radius * .8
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
        s.rect(-1, -2, 1, 2, "v" if stage else "u", "glow")
        if stage:
            s.rect(-2, -1, 2, 1, "w", "glow")
            for x, y in ((-4, 0), (4, 0), (0, -5), (0, 5), (-3, 4), (3, 4)):
                s.put(x, y, "v", "glow")
        out.append(s)
    return out


def seam():
    """The night cracks from side to side a moment before the glass falls out of it."""
    out = []
    for stage, reach in enumerate((36, 84, 136, 136)):
        s = Sheet((272, 11), (136, 5))
        y = 0
        for x in range(-136, 136):
            if x % 7 == 0 and noise(x // 7, 1, 4) > .45:
                y = max(-2, min(2, y + (1 if noise(x, 2, 9) > .5 else -1)))
            if abs(x) > reach:
                continue
            tip = reach - abs(x) < 10 and stage < 3
            s.put(x, y, "v" if tip else "w", "glow")
            if not tip:
                s.put(x, y + 1, "w" if stage == 3 else "v", "glow")
                s.put(x, y - 1, "u" if stage < 3 else "v", "glow")
            if stage == 3:
                s.put(x, y + 2, "u", "glow")
                if noise(x // 2, 8, 3) > .72:
                    s.put(x, y + 3, "t", "glow")
        out.append(s)
    return out


def wreck():
    """What is left when the eye goes out: the bridge in two halves and the two posts, each drawn at four slow angles."""
    out = []
    whole = slab(0, "ballet")
    for x0, x1 in ((-49, -3), (-2, 48)):
        s = Sheet()
        for layer in s.layers:
            keep = np.zeros((s.h, s.w), bool)
            keep[:PIVOT[1] + GLASS[1], PIVOT[0] + x0:PIVOT[0] + x1 + 1] = True
            s.layers[layer][keep] = whole.layers[layer][keep]
        for y in range(TOP, GLASS[1]):
            x = x1 if x0 < -10 else x0
            if noise(x, y, 3) > .4:
                s.put(x, y, "1")
            if noise(x, y, 8) > .7:
                s.put(x + (1 if x0 < -10 else -1), y, "-")
        out.append(s)
    for side in (-1, 1):
        for step in range(4):
            s = Sheet()
            a = math.radians(side * step * 9)
            top, low = (side * 44, GLASS[1]), (side * 44 + math.sin(a) * 124, GLASS[1] + math.cos(a) * 124)
            girder(s, top, low)
            for k in (.36, .8):
                x, y = top[0] + (low[0] - top[0]) * k, top[1] + (low[1] - top[1]) * k
                s.rect(x - 4 + side * 6, y - 4, x + 4 + side * 6, y + 4, "2")
                s.rect(x - 4 + side * 6, y - 4, x + 4 + side * 6, y - 4, "4")
                s.rect(x - 1 + side * 6, y - 1, x + 1 + side * 6, y + 2, "0")
            out.append(s)
    return out


def hull():
    return [slab(turn) for turn in TURNS] + [slab(0, "intact", shift) for shift in range(0, 150, 25)] + [slab(0, "theft"), slab(0, "ballet")]


SHEETS = {
    "sovereign": (hull, [220] * 5 + [140] * 6 + [100, 100], [("turn", 0, 4), ("intact", 5, 10), ("theft", 11, 11), ("ballet", 12, 12)], SIZE, PIVOT),
    "sovereign_core": (core, [160] * 4 + [100] * 6, [("idle", 0, 3), ("charge", 4, 6), ("crack", 7, 9)], (40, 40), (20, 20)),
    "sovereign_pane": (panes, [100] * 24, [(n, i * 8, i * 8 + 7) for i, n in enumerate(PANES)], (24, 30), (12, 15)),
    "sovereign_shard": (shards, [80] * 12, [(n, i * 4, i * 4 + 3) for i, n in enumerate(SHARDS)], (11, 11), (5, 5)),
    "sovereign_socket": (sockets, [100] * 13, [("empty", 0, 0)] + [(k, 1 + i * 3, 3 + i * 3) for i, k in enumerate(KINDS)], (16, 20), (8, 8)),
    "sovereign_tell": (tells, [100] * 8, [("ripple", 0, 2), ("flare", 3, 5), ("port", 6, 7)], None, None),
    "sovereign_seam": (seam, [100] * 4, [("crack", 0, 3)], (272, 11), (136, 5)),
    "sovereign_wreck": (wreck, [100] * 10, [("bridge", 0, 1), ("west", 2, 5), ("east", 6, 9)], SIZE, PIVOT),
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
    return {name: (lambda name=name: job(name)) for name in SHEETS}
