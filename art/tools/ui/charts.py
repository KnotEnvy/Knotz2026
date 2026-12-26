"""The atlas: one printed plate for each sector, and the folded route sheet that carries all six as strips."""
import numpy as np
from scipy.ndimage import binary_dilation, distance_transform_edt

import ase
import glyphs
from draw import Art, inside, outline, shift
from faces import face, write
from palette import ART
from tone import INK, INK_FAINT, INK_SOFT, RED, RED_DEEP, SWATCHES, c

W, H = 178, 236
YY, XX = np.mgrid[0:H, 0:W]
TINY = {line[0]: glyphs.rows(line[2:]) for line in glyphs.TINY.strip().splitlines()}
TINT, WASH, LINE, DEEP = c("chart", 2), c("chart", 3), c("chart", 1), c("chart", 0)
SAND, SAND_LO = c("sand", 4), c("sand", 3)


def tiny(a, x, y, text, ink=INK_SOFT):
    for ch in text:
        if ch in TINY:
            a.mask(TINY[ch], ink, x, y)
            x += 4
        else:
            x += 2
    return x


def curve(points, rounds=2, closed=True):
    """Corners cut twice, so a few hand-placed points give a drawn line."""
    p = np.asarray(points, float)
    for _ in range(rounds):
        q = np.roll(p, -1, 0)
        cut = np.stack([p * .75 + q * .25, p * .25 + q * .75], 1).reshape(-1, 2)
        p = cut if closed else np.vstack([p[:1], cut[1:-2], p[-1:]])
    return p


def shape(points, rounds=2):
    return inside(curve(points, rounds), W, H)


def near(m, n):
    return distance_transform_edt(~m) <= n


def dots(m, period=3):
    return outline(m) & ((XX + YY) % period == 0)


def walk(points, step):
    """Positions and directions at even spacing along a line."""
    p = np.asarray(points, float)
    out, carry = [], 0.0
    for a, b in zip(p, p[1:]):
        length = np.hypot(*(b - a))
        if length == 0:
            continue
        t = (b - a) / length
        d = carry
        while d < length:
            out.append((a + t * d, t))
            d += step
        carry = d - length
    return out


def stroke(a, x, y, dx, dy, length, ink):
    a.line(round(x), round(y), round(x + dx * length), round(y + dy * length), ink)


def hachure(a, ridge, length, ink=INK_SOFT, step=3, within=None):
    """Hill shading the engraver's way: short strokes falling away from a ridge, long and short by turns."""
    for n, ((x, y), (tx, ty)) in enumerate(walk(curve(ridge, 2, False), step)):
        for side in (1, -1):
            reach = length * (1 if (n + (side > 0)) % 2 else .55)
            ex, ey = x - ty * side * reach, y + tx * side * reach
            if within is None or (0 <= int(ey) < H and 0 <= int(ex) < W and within[int(ey), int(ex)]):
                stroke(a, x - ty * side, y + tx * side, -ty * side, tx * side, reach, ink)


def reef(a, line, ink=INK_SOFT):
    """Coral, as charts draw it: a broken row of small crosses."""
    for n, ((x, y), _) in enumerate(walk(curve(line, 2, False), 5)):
        x, y = round(x), round(y) + (n % 2)
        a.rect(x - 1, y, 3, 1, ink)
        a.rect(x, y - 1, 1, 3, ink)


def rock(a, x, y, ink=INK):
    a.rect(x, y - 2, 1, 1, ink)
    a.rect(x - 1, y - 1, 3, 1, ink)
    a.rect(x - 1, y, 3, 1, ink)
    a.rect(x - 2, y + 1, 5, 1, ink)


def light(a, x, y, turn=None, reach=14):
    """A light: a ringed point, and the arc it shows over."""
    a.ring(x + .5, y + .5, 3.5, 1, INK)
    a.rect(x, y, 1, 1, RED_DEEP)
    if turn:
        for deg in range(turn[0], turn[1] + 1, 6):
            r = np.radians(deg)
            a.rect(round(x + np.cos(r) * reach), round(y + np.sin(r) * reach), 1, 1, INK_SOFT)
        for deg in turn:
            r = np.radians(deg)
            a.line(round(x + np.cos(r) * 5), round(y + np.sin(r) * 5), round(x + np.cos(r) * reach), round(y + np.sin(r) * reach), INK_FAINT, dash=(2, 2))


def anchor(a, x, y, ink=INK):
    a.rect(x, y - 4, 1, 8, ink)
    a.rect(x - 2, y - 2, 5, 1, ink)
    a.rect(x - 1, y - 5, 3, 1, ink)
    for dx, dy in ((-3, 1), (-3, 2), (-2, 3), (-1, 4), (3, 1), (3, 2), (2, 3), (1, 4)):
        a.rect(x + dx, y + dy, 1, 1, ink)


def barb(a, x, y, dx, dy, ink=INK_SOFT, feathers=2):
    """Wind: the shaft flies with it, feathers at the tail."""
    stroke(a, x, y, dx, dy, 11, ink)
    for k in range(feathers):
        stroke(a, x + dx * k * 3, y + dy * k * 3, -dy * .8 - dx * .5, dx * .8 - dy * .5, 4, ink)


def arrow(a, x, y, dx, dy, length, ink=INK_SOFT):
    stroke(a, x, y, dx, dy, length, ink)
    ex, ey = x + dx * length, y + dy * length
    stroke(a, ex, ey, -dx * .7 - dy * .7, -dy * .7 + dx * .7, 3, ink)
    stroke(a, ex, ey, -dx * .7 + dy * .7, -dy * .7 - dx * .7, 3, ink)


def rose(a, x, y, r=12):
    x = a.fit(x, r + 2, 18)
    if x is None:
        return
    ring = np.hypot(XX - x, YY - y) < r + 2
    a.clear(ring)
    a.held |= ring | ((np.abs(XX - x) < 5) & (np.abs(YY - y + r + 5) < 6))
    for k, (dx, dy) in enumerate(((0, -1), (1, 0), (0, 1), (-1, 0))):
        a.line(x, y, x + dx * (r + 1 if k == 0 else r - 3), y + dy * (r + 1 if k == 0 else r - 3), INK)
    for dx, dy in ((1, -1), (1, 1), (-1, 1), (-1, -1)):
        a.line(x, y, x + dx * (r // 3 + 1), y + dy * (r // 3 + 1), INK_SOFT)
    a.ring(x + .5, y + .5, r * .6 + .5, 1, INK_SOFT)
    tiny(a, x - 1, y - r - 8, "N", INK)


def scale_bar(a, x, y):
    x = a.fit(x + 16, 19, 16)
    if x is None:
        return
    x -= 16
    box = (XX >= x - 3) & (XX < x + 36) & (YY >= y - 4) & (YY < y + 10)
    a.clear(box)
    a.held |= box
    a.rect(x, y, 31, 1, INK)
    for k in range(4):
        a.rect(x + k * 10, y - 2, 1, 3, INK)
    a.rect(x, y - 1, 10, 1, INK)
    a.rect(x + 20, y - 1, 10, 1, INK)
    tiny(a, x - 1, y + 3, "0", INK_SOFT)
    tiny(a, x + 27, y + 3, "30", INK_SOFT)


def graticule(a, ox=10, oy=8, step=28):
    for x in range(ox, W, step):
        a.rect(x, 0, 1, H, TINT)
    for y in range(oy, H, step):
        a.rect(0, y, W, 1, TINT)


def coast(a, land, cut=None):
    """Land: a flat tint, a shaded lee shore and an inked coastline."""
    a.mask(land, SAND)
    a.mask(land & shift(~land, -1, -1), SAND_LO)
    if cut is not None:
        a.mask(cut & land, TINT)
        a.mask(outline(cut) & land, INK)
        land = land & ~cut
    a.mask(outline(land), INK)


def soundings(a, marks):
    for x, y, text in marks:
        a.say(x, y, text, "tiny", INK_FAINT, (6, 5))


def plan(route, flagship=True):
    """The pencilled route, a ring where it starts and the flagship's mark where it ends."""
    a = Art(W, H)
    a.path(route, INK_SOFT, dash=(3, 3))
    sx, sy = route[0]
    a.ring(sx + .5, sy + 4.5, 4.5, 1, INK)
    fx, fy = route[-1]
    a.box(fx - 4, fy - 9, 9, 9, RED_DEEP)
    a.line(fx - 2, fy - 7, fx + 2, fy - 3, RED_DEEP)
    a.line(fx + 2, fy - 7, fx - 2, fy - 3, RED_DEEP)
    return a


def inked(route, progress):
    """The run so far in red over the pencil."""
    a = Art(W, H)
    lengths = [np.hypot(x1 - x0, y1 - y0) for (x0, y0), (x1, y1) in zip(route, route[1:])]
    left = sum(lengths) * progress
    for ((x0, y0), (x1, y1)), length in zip(zip(route, route[1:]), lengths):
        if left <= 0:
            break
        t = min(1, left / length)
        a.line(x0, y0, round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t), RED, t=2)
        left -= length
    return a


FULL = (0, W)


INKED = {INK: 9, INK_SOFT: 3, RED_DEEP: 9}
GAP = np.ones((3, 5), bool)


def lettering(text, font):
    """The word's own pixels and how far its cap line sits below their top."""
    if font != "tiny":
        return face(font).mask(text), face(font).cap_top
    a = Art(4 * len(text) + 2, 7)
    tiny(a, 0, 0, text, INK)
    return a.solid(), 0


class Plate(Art):
    """A chart that is set last: lines go down first, then each word looks for clear paper near its place, and
    whatever line still runs under it is broken round the letters."""

    def __init__(self, window=FULL):
        super().__init__(W, H)
        self.window, self.words, self.held = window, [], np.zeros((H, W), bool)

    def fit(self, x, reach, slack):
        lo, hi = self.window
        to = min(max(x, lo + reach + 2), hi - reach - 2)
        return to if to - reach >= lo and abs(to - x) <= slack else None

    def say(self, x, y, text, font, ink, slack=(16, 12)):
        self.words.append((x, y, text, font, ink, slack))

    def flat(self):
        """Where a tint is laid, as against a line drawn on it."""
        code = self.a.astype(np.int64) @ np.array([1 << 24, 1 << 16, 1 << 8, 1])
        block = (code[1:, 1:] == code[:-1, 1:]) & (code[1:, 1:] == code[1:, :-1]) & (code[1:, 1:] == code[:-1, :-1])
        flat = np.zeros((H, W), bool)
        for dy in (0, 1):
            for dx in (0, 1):
                flat[dy:H - 1 + dy, dx:W - 1 + dx] |= block
        for ink in INKED:
            flat &= ~(self.a == ink).all(-1)
        return flat

    def clear(self, m):
        """Take the lines out of an area and leave the tints they were printed on."""
        flat = self.flat()
        at = distance_transform_edt(~flat, return_distances=False, return_indices=True)
        self.a[m] = self.a[tuple(at)][m]

    def settle(self, route, title):
        lo, hi = self.window
        (sx, sy), (fx, fy) = route[0], route[-1]
        self.clear((np.hypot(XX - sx, YY - sy - 4) < 6) | ((abs(XX - fx) < 6) & (abs(YY - fy + 5) < 6)))
        cost = np.where(self.flat(), 0, .8)
        for ink, weight in INKED.items():
            cost[(self.a == ink).all(-1)] = weight
        busy = near(plan(route).solid() | inked(route, 1).solid(), 2)
        if self.window == FULL:
            busy[:19, :title + 6] = True
        for x, y, text, font, ink, slack in sorted(self.words, key=lambda word: word[3] == "tiny"):
            if hi - lo < 60 and font != "tiny":
                continue
            glyphs_, rise = lettering(text, font)
            m = np.pad(glyphs_, 3)
            halo = binary_dilation(m, GAP)
            halo = np.maximum.accumulate(halo, 1) & np.maximum.accumulate(halo[:, ::-1], 1)[:, ::-1]
            h, w = m.shape
            best = None
            for dy in range(-slack[1], slack[1] + 1):
                for dx in range(-slack[0], slack[0] + 1):
                    x0, y0 = x + dx - 3, y + dy - rise - 3
                    if x0 + 1 < lo + 2 or x0 + w - 1 > hi - 2 or y0 < 0 or y0 + h > H:
                        continue
                    part = np.s_[y0:y0 + h, x0:x0 + w]
                    if (busy[part] & halo).any() or (self.held[part] & halo).any():
                        continue
                    score = (cost[part] * halo).sum() + np.hypot(dx, dy * 1.3) * 1.2
                    if best is None or score < best[0]:
                        best = score, x0, y0
            if best is None:
                continue
            _, x0, y0 = best
            full, ground = np.zeros((H, W), bool), np.zeros((H, W), bool)
            full[y0:y0 + h, x0:x0 + w], ground[y0:y0 + h, x0:x0 + w] = m, halo
            self.clear(ground)
            self.a[full] = ink
            self.held |= ground
        return self


def shallows(window=FULL):
    """Plate 01: reef lanes. A hilled cay with a light, a bank of sand that dries, an atoll, a line of rocks."""
    a = Plate(window)
    cay = shape([(14, 44), (26, 37), (40, 40), (50, 46), (57, 56), (52, 63), (43, 60), (39, 66), (46, 73), (58, 74), (65, 83), (60, 93), (47, 97), (33, 92),
                 (23, 83), (15, 70), (10, 57)])
    islet = shape([(124, 34), (132, 28), (141, 31), (144, 38), (136, 43), (127, 40)], 1)
    yy, xx = YY + .5, XX + .5
    turn = np.degrees(np.arctan2(yy - 204, xx - 44))
    ring = (((xx - 44) / 16) ** 2 + ((yy - 204) / 11) ** 2 <= 1) & (((xx - 45) / 11) ** 2 + ((yy - 204) / 6.5) ** 2 > 1)
    atoll = ring & ~((turn > 20) & (turn < 48)) & ~((turn > -150) & (turn < -128))
    bank = shape([(16, 150), (34, 142), (58, 146), (70, 158), (64, 172), (44, 178), (24, 174), (12, 162)])
    key = shape([(27, 157), (34, 154), (39, 158), (35, 163), (28, 162)], 1)
    needles = [(124, 88), (131, 95), (127, 103), (137, 105), (143, 113), (136, 119), (147, 123), (152, 115)]
    danger = shape([(118, 82), (134, 84), (150, 104), (160, 116), (152, 130), (136, 126), (122, 110)])
    reefs = [[(70, 114), (75, 126), (72, 140)], [(113, 150), (118, 166), (111, 182)], [(102, 60), (111, 53), (120, 57)], [(66, 196), (74, 204), (72, 214)]]
    land = cay | islet | atoll | key
    shoal = near(land, 8) | near(bank, 3) | near(danger, 2)
    for line in reefs:
        for (x, y), _ in walk(curve(line, 2, False), 2):
            shoal |= np.hypot(XX - x, YY - y) < 6
    graticule(a)
    a.mask(dots(near(land | bank, 18)), LINE)
    a.mask(shoal, TINT)
    a.mask(outline(shoal), DEEP)
    a.mask(bank & ((XX + 2 * YY) % 4 == 0) & (YY % 2 == 0), c("sand", 2))
    a.mask(dots(bank, 2), INK_SOFT)
    coast(a, land)
    a.mask((((xx - 45) / 11) ** 2 + ((yy - 204) / 6.5) ** 2 <= 1) & ~atoll, WASH)
    hachure(a, [(19, 55), (28, 47), (40, 48), (48, 54)], 5, within=cay)
    hachure(a, [(24, 74), (34, 82), (47, 87), (57, 84)], 5, within=cay)
    hachure(a, [(128, 35), (138, 35)], 3, within=islet)
    a.mask(outline(danger) & ((XX + YY) % 4 < 2), INK_SOFT)
    for x, y in needles:
        rock(a, x, y)
    for line in reefs:
        reef(a, line)
    light(a, 52, 99, (10, 120), 11)
    soundings(a, [(84, 152, "7"), (62, 132, "9"), (120, 72, "12"), (66, 104, "5"), (70, 23, "18"), (152, 150, "14"), (158, 62, "22"), (98, 200, "8"), (12, 122, "11"),
                  (140, 176, "16"), (88, 60, "6"), (164, 222, "25")])
    rose(a, 150, 204)
    a.say(6, 112, "Lantern Cay", "text", INK_SOFT)
    a.say(116, 134, "The Needles", "text", INK_SOFT)
    a.say(20, 181, "Pearl Bank", "text", INK_SOFT)
    return a, [(92, 222), (92, 204), (102, 186), (104, 162), (94, 138), (86, 114), (94, 90), (104, 68), (98, 46), (90, 26)]


def storm_wall(window=FULL):
    """Plate 02: a harbour in a gale. Town and piers behind two breakwaters with lights; the front stands offshore."""
    a = Plate(window)
    land = shape([(-6, -6), (58, -6), (63, 16), (54, 34), (58, 52), (50, 64), (30, 70), (22, 84), (22, 120), (28, 134), (46, 142), (53, 156), (44, 172), (49, 192),
                  (40, 210), (45, 242), (-6, 242)])
    front = np.array(curve([(142, -4), (150, 30), (144, 70), (153, 110), (146, 150), (155, 190), (149, 240)], 2, False))
    edge = np.interp(np.arange(H), front[:, 1], front[:, 0])
    behind = XX > edge[:, None]
    graticule(a)
    a.mask(behind & ((XX - YY) % 5 == 0), INK_FAINT)
    a.mask(near(land, 7) & ~land, TINT)
    a.mask(outline(near(land, 7)), DEEP)
    basin = shape([(23, 72), (52, 66), (74, 76), (82, 100), (78, 126), (62, 140), (30, 136)], 1) & ~land
    a.mask(basin, WASH)
    coast(a, land)
    for bx, by in ((4, 76), (11, 76), (4, 84), (12, 85), (5, 93), (13, 94), (4, 102), (12, 103), (5, 112), (13, 112), (4, 121), (12, 122), (6, 130), (30, 54), (38, 50),
                   (24, 46), (33, 42), (10, 60), (18, 62)):
        a.rect(bx, by, 5, 5, c("sand", 2))
        a.box(bx, by, 5, 5, INK_SOFT)
    for py in (88, 96, 104, 112, 120):
        a.rect(23, py, 9 if py != 104 else 13, 2, INK)
    for mole in ([(50, 64), (62, 68), (73, 75)], [(46, 142), (62, 141), (75, 130), (81, 116), (82, 102)]):
        line = [tuple(p) for p in np.round(curve(mole, 2, False)).astype(int)]
        a.path(line, INK, t=2)
        for n, ((x, y), (tx, ty)) in enumerate(walk(line, 4)):
            stroke(a, x + ty * 2, y - tx * 2, ty, -tx, 2, INK_SOFT)
    light(a, 75, 74, (-60, 60), 12)
    light(a, 83, 100, (-80, 40), 12)
    light(a, 63, 15, (-50, 70), 16)
    a.line(84, 88, 106, 92, INK_SOFT, dash=(4, 3))
    anchor(a, 66, 180)
    a.mask(dots(np.hypot(XX - 66, YY - 180) < 13), INK_SOFT)
    for n, ((x, y), (tx, ty)) in enumerate(walk(front, 13)):
        tip = (x + ty * 5, y - tx * 5)
        a.poly([(x - tx * 3, y - ty * 3), (x + tx * 3, y + ty * 3), tip], INK)
    a.path([tuple(p) for p in np.round(front).astype(int)], INK, t=2)
    for off, dash in ((16, (5, 3)), (30, (2, 4))):
        a.path([(int(x - off - (y % 60) * .05), int(y)) for x, y in front[::3]], INK_SOFT, dash=dash)
    for x, y in ((126, 34), (128, 96), (124, 160), (130, 214)):
        barb(a, x, y, -.86, .5)
    soundings(a, [(36, 100, "4"), (56, 112, "6"), (60, 90, "5"), (96, 69, "14"), (92, 150, "17"), (70, 206, "9"), (88, 190, "12"), (106, 24, "20"), (112, 118, "19"),
                  (58, 226, "7")])
    rose(a, 20, 212, 10)
    a.say(4, 144, "Halyard", "text", INK_SOFT)
    a.say(82, 132, "The Mole", "text", INK_SOFT)
    a.say(66, 194, "Roads", "text", INK_SOFT)
    a.say(100, 8, "The Wall", "text", INK)
    return a, [(96, 222), (100, 200), (110, 178), (112, 152), (104, 128), (108, 104), (116, 80), (108, 56), (98, 40), (94, 26)]


def crown(window=FULL):
    """Plate 03: the caldera. A broken ring of basalt hachured down its outer slopes, black water inside, a gate to the south."""
    a = Plate(window)
    cx, cy = 92, 122
    yy, xx = YY + .5 - cy, XX + .5 - cx
    turn = np.degrees(np.arctan2(yy, xx)) % 360
    r = np.hypot(xx, yy * 1.08)
    knots = np.array([0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360])
    outer = np.interp(turn, knots, [61, 64, 58, 60, 65, 59, 63, 66, 60, 57, 62, 65, 61])
    inner = np.interp(turn, knots, [43, 41, 44, 42, 40, 43, 45, 42, 41, 44, 42, 40, 43])
    gaps = [(79, 101), (286, 302), (192, 199)]
    open_water = np.zeros((H, W), bool)
    for lo, hi in gaps:
        open_water |= (turn >= lo) & (turn <= hi)
    rim = (r <= outer) & (r >= inner) & ~open_water
    water = r < inner - 2
    graticule(a)
    a.mask(near(rim, 7) & ~water, TINT)
    a.mask(outline(near(rim, 7)) & ~water, DEEP)
    a.mask(r < inner + 1, DEEP)
    a.mask(dots(r < 27, 3) | dots(r < 15, 2), INK_SOFT)
    coast(a, rim)
    for deg in range(0, 360, 4):
        if any(lo - 2 <= deg <= hi + 2 for lo, hi in gaps):
            continue
        rad = np.radians(deg)
        ux, uy = np.cos(rad), np.sin(rad) / 1.08
        o, i = np.interp(deg, knots, [61, 64, 58, 60, 65, 59, 63, 66, 60, 57, 62, 65, 61]), np.interp(deg, knots, [43, 41, 44, 42, 40, 43, 45, 42, 41, 44, 42, 40, 43])
        reach = 9 if deg % 8 == 0 else 5
        stroke(a, cx + ux * (o - 1), cy + uy * (o - 1), -ux, -uy, reach, INK_SOFT)
        if deg % 8 == 4:
            stroke(a, cx + ux * (i + 1), cy + uy * (i + 1), ux, uy, 3, INK)
    spiral = [(cx + np.cos(t) * (2 + t * 1.25), cy + np.sin(t) * (2 + t * 1.25) / 1.08) for t in np.linspace(0, 8.6, 60)]
    a.path([(round(x), round(y)) for x, y in spiral], INK)
    fort = (86, 171)
    a.box(fort[0], fort[1], 13, 11, INK_SOFT)
    for dx, dy in ((-2, -2), (11, -2), (-2, 9), (11, 9)):
        a.box(fort[0] + dx, fort[1] + dy, 4, 4, INK)
    a.mask(dots(near(inside([(84, 169), (101, 169), (101, 184), (84, 184)], W, H), 5), 2), INK_SOFT)
    for x, y, tall, tx, ty in ((40, 104, "412", 43, 95), (142, 132, "377", 137, 136), (70, 76, "290", 65, 80)):
        a.poly([(x - 3, y + 2), (x, y - 3), (x + 4, y + 2)], INK)
        if window[0] < x < window[1]:
            a.say(tx, ty, tall, "tiny", INK, (1, 1))
    soundings(a, [(14, 72, "31"), (156, 60, "28"), (12, 170, "40"), (150, 200, "36"), (122, 40, "22"), (60, 216, "19"), (126, 222, "24"), (164, 122, "33"), (8, 122, "35")])
    rose(a, 26, 214, 11)
    scale_bar(a, 136, 226)
    a.say(106, 186, "The Gate", "text", INK_SOFT)
    a.say(60, 132, "Black", "text", INK, (3, 1))
    a.say(60, 141, "Water", "text", INK, (3, 1))
    return a, [(92, 224), (92, 200), (92, 178), (98, 158), (106, 138), (107, 114), (104, 96), (108, 76), (105, 50), (100, 28)]


SHIP = ["..X..", ".XXX.", ".XXX.", "XXXXX", "XXXXX", "XXXXX", "XXXXX", "XXXXX", ".XXX.", ".XXX."]
PICKET = [".X.", "XXX", "XXX", "XXX", "XXX", ".X."]
FLAG = ["...X...", "..XXX..", ".XXXXX.", ".XXXXX.", "XXXXXXX", "XXXXXXX", "XX.X.XX", "XXXXXXX", "XXXXXXX", "XX.X.XX", "XXXXXXX", "XXXXXXX", ".XXXXX.", ".XXXXX."]


def stamp(a, rows, x, y, ink=INK):
    m = np.array([[ch == "X" for ch in row] for row in rows])
    a.mask(m, ink, x - m.shape[1] // 2, y - m.shape[0] // 2)


def monsoon(window=FULL):
    """Plate 04: the fleet's steaming order. Stations ruled round the flagship, the rain in bands across it, the
    typhoon's rings coming up from the south-west."""
    a = Plate(window)
    cx, cy = 96, 78
    graticule(a)
    band = (((XX * .5 + YY) % 104) < 34) & (YY > 20)
    a.mask(band, WASH)
    a.mask(band & ((XX + YY) % 6 == 0), LINE)
    eye = (22, 214)
    reach = np.hypot((XX - eye[0]) * .9, YY - eye[1])
    for ring, dash in ((34, 5), (62, 4), (96, 6), (134, 5), (176, 7)):
        a.mask((np.abs(reach - ring) < .6) & ((XX + YY * 2) % (dash + 3) < dash), INK_SOFT)
    a.ring(eye[0] + .5, eye[1] + .5, 6.5, 2, INK)
    for sign in (1, -1):
        for t in np.linspace(0, 1, 9):
            ang = np.radians(-90 * sign + 90 + t * 70 * sign) if sign > 0 else np.radians(90 + t * 70)
            a.rect(round(eye[0] + np.cos(ang) * (8 + t * 5) * sign), round(eye[1] - np.sin(ang) * (8 + t * 5) * sign), 2 if t < .5 else 1, 2 if t < .5 else 1, INK)
    for x, y, dx, dy in ((58, 196, .5, -.86), (84, 222, .86, -.5), (40, 160, .2, -.98), (120, 206, .92, -.38), (150, 150, .8, -.6)):
        barb(a, x, y, dx, dy, INK_SOFT, 3)
    for deg in range(0, 360, 30):
        rad = np.radians(deg)
        a.line(round(cx + np.cos(rad) * 12), round(cy + np.sin(rad) * 12), round(cx + np.cos(rad) * 60), round(cy + np.sin(rad) * 60), LINE)
    for ring in (28, 52):
        a.mask(dots(np.hypot(XX + .5 - cx, YY + .5 - cy) < ring, 3), INK_SOFT)
    for deg in range(0, 360, 45):
        rad = np.radians(deg)
        stamp(a, PICKET, round(cx + np.cos(rad) * 52), round(cy + np.sin(rad) * 52))
    for dx, dy in ((-22, -18), (22, -18), (-22, 6), (22, 6), (-22, 30), (22, 30), (0, -30)):
        stamp(a, SHIP, cx + dx, cy + dy)
    stamp(a, FLAG, cx, cy + 2)
    stamp(a, SHIP, cx, cy + 34)
    a.box(cx - 2, cy + 31, 5, 6, INK)
    arrow(a, 160, 62, 0, -1, 22, INK)
    a.say(152, 68, "000", "tiny", INK_SOFT, (5, 5))
    a.say(cx + 30, cy - 4, "1", "tiny", INK_SOFT, (4, 5))
    a.say(cx + 56, cy - 4, "2", "tiny", INK_SOFT, (4, 5))
    soundings(a, [(14, 40, "210"), (150, 104, "186"), (52, 172, "240"), (132, 176, "224")])
    rose(a, 152, 210, 11)
    a.say(cx - 7 - face("label").width("LEVIATHAN"), cy + 14, "LEVIATHAN", "label", INK)
    a.say(16, 120, "Screen", "text", INK_SOFT)
    a.say(104, 142, "Rain", "text", INK_SOFT)
    a.say(34, 222, "Typhoon", "text", INK)
    return a, [(96, 224), (100, 204), (108, 184), (106, 162), (98, 142), (94, 122), (96, 108), (96, 98)]


def scallops(cx, cy, rx, ry, size, count, turn=0.0):
    """A cloud top in plan: lobes round an oval, so the edge is a run of arcs."""
    m = ((XX + .5 - cx) / rx) ** 2 + ((YY + .5 - cy) / ry) ** 2 <= 1
    for k in range(count):
        ang = turn + k * 2 * np.pi / count
        r = size * (1 + .45 * np.sin(k * 2.4 + turn * 3))
        m |= np.hypot(XX + .5 - cx - np.cos(ang) * rx, YY + .5 - cy - np.sin(ang) * ry) < r
    return m


def forge_mark(a, x, y):
    a.rect(x - 3, y - 2, 7, 5, INK)
    a.rect(x - 1, y, 3, 1, c("amber", 2))
    a.rect(x + 1, y - 6, 2, 4, INK)
    for k, (dx, dy) in enumerate(((3, -8), (5, -10), (8, -11), (11, -13))):
        a.rect(x + dx, y + dy, 2, 1, INK_SOFT)


def skyforge(window=FULL):
    """Plate 05: above the weather. Cloud decks drawn like hills, by contour, with their heights; the furnaces stand
    on the highest tops and the lanes between them are ruled."""
    a = Plate(window)
    graticule(a)
    low = scallops(70, 150, 62, 52, 11, 14, .3) | scallops(124, 74, 44, 46, 10, 12, 1.1)
    mid = scallops(62, 156, 40, 32, 8, 11, .9) | scallops(126, 70, 27, 30, 7, 10, .2) | scallops(100, 118, 14, 12, 5, 7, 2)
    high = scallops(54, 160, 20, 15, 6, 8, 1.6) | scallops(128, 62, 13, 15, 5, 7, .7)
    peak = scallops(50, 162, 8, 6, 3, 6, .4) | scallops(129, 58, 5, 6, 3, 5, 2.2)
    for m, tint in ((low, WASH), (mid, TINT), (high, c("ivory", 5)), (peak, c("ivory", 5))):
        a.mask(m, tint)
    a.mask(outline(low), INK_SOFT)
    a.mask(outline(mid), INK_SOFT)
    a.mask(outline(high), INK)
    a.mask(outline(peak) & ((XX + YY) % 2 == 0), INK_SOFT)
    a.mask(low & shift(~low, -1, -1), LINE)
    a.mask(mid & shift(~mid, -1, -1), LINE)
    a.mask(high & shift(~high, -1, -1), TINT)
    for x, y, text in ((60, 206, "090"), (30, 176, "180"), (40, 166, "270"), (150, 108, "090"), (142, 92, "180"), (134, 76, "270"), (92, 124, "180")):
        a.say(x, y, text, "tiny", INK, (4, 4))
    forges = [(52, 160), (129, 60), (100, 116)]
    a.line(forges[0][0], forges[0][1], forges[2][0], forges[2][1], INK_SOFT, dash=(4, 3))
    a.line(forges[2][0], forges[2][1], forges[1][0], forges[1][1], INK_SOFT, dash=(4, 3))
    for x, y in forges:
        forge_mark(a, x, y)
    for stream in ([(4, 60), (40, 44), (84, 40), (116, 20)], [(40, 228), (90, 214), (140, 200), (176, 170)]):
        line = [tuple(p) for p in np.round(curve(stream, 3, False)).astype(int)]
        a.path(line, INK_FAINT, dash=(7, 4))
        (x0, y0), (x1, y1) = line[-4], line[-1]
        d = np.hypot(x1 - x0, y1 - y0)
        arrow(a, x1, y1, (x1 - x0) / d, (y1 - y0) / d, 1, INK_FAINT)
    for x, y in ((24, 100), (160, 150), (120, 220)):
        arrow(a, x, y + 6, 0, -1, 9, INK_SOFT)
        a.rect(x - 2, y + 7, 5, 1, INK_SOFT)
    a.rect(6, 24, 1, 196, INK)
    for k in range(15):
        a.rect(4, 24 + k * 14, 5 if k % 2 == 0 else 3, 1, INK)
        if k % 2 == 0:
            a.say(11, 22 + k * 14, f"{42 - k * 3:02d}", "tiny", INK_SOFT, (0, 0))
    rose(a, 156, 204, 10)
    a.say(24, 222, "Lower Works", "text", INK_SOFT)
    a.say(132, 26, "Crucible", "text", INK_SOFT)
    a.say(110, 124, "Anvil", "text", INK_SOFT)
    return a, [(90, 224), (86, 204), (92, 182), (102, 160), (106, 136), (98, 112), (90, 90), (94, 66), (102, 46), (98, 26)]


def meridian(window=FULL):
    """Plate 06: the edge of space. The curve of the world at the foot of the sheet with its shells of air, orbits
    ruled above it, and the zero meridian carried straight up to where the flagship keeps station."""
    a = Plate(window)
    ex, ey, world = 89, 536, 344
    d = np.hypot(XX + .5 - ex, YY + .5 - ey)
    turn = np.degrees(np.arctan2(XX + .5 - ex, ey - YY - .5))
    ground = d <= world
    a.mask(ground, TINT)
    a.mask(ground & (np.abs(turn % 4 - 2) > 1.93), LINE)
    for ring in (12, 26):
        a.mask(np.abs(d - world + ring) < .5, LINE)
    shore = shape([(-6, 214), (10, 204), (30, 206), (38, 214), (52, 212), (62, 222), (56, 232), (64, 242), (-6, 242)]) | shape([(126, 214), (134, 210), (140, 216), (134, 222)], 1) \
        | shape([(146, 222), (156, 219), (162, 226), (154, 231)], 1) | shape([(166, 230), (184, 226), (184, 242), (170, 242)], 1)
    coast(a, shore & (d < world - 3))
    a.mask(np.abs(d - world) < 1, INK)
    a.mask((d > world) & (d < world + 7), WASH)
    a.mask(np.abs(d - world - 7) < .5, LINE)
    a.mask((np.abs(d - world - 16) < .5) & ((XX // 3) % 2 == 0), INK_SOFT)
    a.mask((np.abs(d - world - 30) < .5) & (XX % 4 == 0), INK_SOFT)
    for x, y in ((14, 20), (40, 52), (22, 96), (60, 30), (150, 44), (166, 100), (130, 22), (146, 138), (30, 142), (64, 112), (120, 96), (168, 164), (10, 170)):
        a.rect(x - 1, y, 3, 1, INK_SOFT)
        a.rect(x, y - 1, 1, 3, INK_SOFT)
    for x, y in ((50, 80), (110, 60), (160, 70), (36, 20), (74, 150), (134, 124), (20, 126), (100, 16), (156, 14)):
        a.rect(x, y, 1, 1, INK_SOFT)
    for lift, dash in ((70, None), (118, (6, 3))):
        ring = np.abs(d - world - lift) < .5
        a.mask(ring if dash is None else ring & ((XX // 3) % 3 < 2), INK)
    for x in (30, 150):
        y = round(ey - np.sqrt((world + 70) ** 2 - (x - ex) ** 2))
        a.box(x - 2, y - 2, 5, 5, INK)
        a.rect(x - 5, y, 3, 1, INK)
        a.rect(x + 3, y, 3, 1, INK)
    tilt = ((XX + .5 - 89) * .94 + (YY + .5 - 96) * .34) / 82, (-(XX + .5 - 89) * .34 + (YY + .5 - 96) * .94) / 22
    oval = tilt[0] ** 2 + tilt[1] ** 2
    a.mask((np.abs(oval - 1) < .035) & ((XX + YY) % 5 < 3), INK_SOFT)
    a.rect(ex, 40, 1, round(ey - world) - 40, INK)
    for k, y in enumerate(range(52, round(ey - world), 10)):
        a.rect(ex - (3 if k % 2 else 0), y, 4, 1, INK)
    tiny(a, ex + 5, 60, "0", INK)
    a.box(ex + 9, 59, 3, 3, INK)
    a.ring(ex + .5, 32.5, 7.5, 1, INK)
    a.poly([(ex - 3, 32), (ex + .5, 28), (ex + 4, 32), (ex + .5, 37)], INK)
    for dx, dy in ((0, -11), (0, 9), (-11, 0), (10, 0)):
        a.rect(ex + dx - (dy == 0), 32 + dy - (dx == 0), 3 if dy == 0 else 1, 3 if dx == 0 else 1, INK)
    a.say(126, round(ey - world) - 22, "100", "tiny", INK_SOFT, (8, 4))
    scale_bar(a, 12, 226)
    a.say(104, 27, "Station", "text", INK_SOFT)
    a.say(116, round(ey - world) - 34, "Limit of air", "text", INK_SOFT)
    a.say(16, 56, "High orbit", "text", INK_SOFT)
    a.say(96, 150, "Meridian", "text", INK)
    return a, [(84, 224), (80, 204), (86, 184), (96, 164), (100, 142), (94, 120), (87, 98), (91, 80), (89, 66), (89, 53)]


PLATES = [("sector1", shallows), ("sector2", storm_wall), ("sector3", crown), ("sector4", monsoon), ("sector5", skyforge), ("sector6", meridian)]

SECTORS = ["THE SHALLOWS", "STORM WALL", "THE CROWN", "IRON MONSOON", "SKYFORGE", "ZERO MERIDIAN"]
FLAGSHIPS = ["VESPER", "AURELIA", "THE CROWN", "LEVIATHAN", "HALCYON", "THE SOVEREIGN"]
DIM = {SAND: SAND_LO, SAND_LO: c("sand", 2), c("sand", 2): c("sand", 1), WASH: TINT, TINT: LINE, LINE: DEEP, DEEP: c("slate", 3), c("ivory", 5): c("ivory", 4),
       c("ivory", 4): c("ivory", 3), RED: RED_DEEP, c("amber", 2): c("amber", 1)}
CUTS = dict(wide=dict(size=(800, 450), at=(22, 104), strip=126, crop=26, head=26, foot=40),
            phone=dict(size=(270, 284), at=(9, 4), strip=42, crop=76, head=18, foot=16))
CLIMB = [2, 3, 3, 3, 8, 15, 24]


def printed(k, window=FULL):
    plate, route = PLATES[k][1](window)
    return plate.settle(route, face("label").width(f"{k + 1:02d} {SECTORS[k]}") + 14), route


def dimmed(image):
    """The same print out of the lamp: every tint a step down."""
    out = image.copy()
    for a, b in DIM.items():
        out[(image == a).all(-1)] = b
    return out


def route_sheet(cut):
    """All six plates as strips on one sheet folded like a concertina. Frame n is the sheet with sector n+1 under
    the lamp: `sheet` is the whole thing in half light, `lit` the present strip, `route` the pencil, `inked` what
    has been flown. Returns the layers and the lit rectangle for each frame."""
    spec = CUTS[cut]
    (w, h), (ax, ay), strip, crop, head, foot = spec["size"], spec["at"], spec["strip"], spec["crop"], spec["head"], spec["foot"]
    tall = head + H + foot
    plates = [printed(k, (crop, crop + strip)) for k in range(6)]
    base = ay + head + H + foot - 5
    profile = [(ax + k * strip, base - round(CLIMB[k] * foot / 56)) for k in range(7)]

    def panel(k, lit):
        a = Art(w, h)
        x, y = ax + k * strip, ay
        a.rect(x, y, strip, tall, c("ivory", 4))
        art, route = plates[k]
        a.blit(art.a[:, crop:crop + strip], x, y + head)
        a.rect(x + 3, y + head - 1, strip - 6, 1, INK_SOFT)
        a.rect(x + 3, y + head + H, strip - 6, 1, INK_SOFT)
        if lit:
            a.rect(x + 3, y + head - 3, strip - 6, 1, INK_SOFT)
        number = f"{k + 1:02d}"
        if cut == "wide":
            write(a, x + 6, y + 6, number, "display", RED_DEEP if lit else INK_SOFT)
            write(a, x + 31, y + 10, SECTORS[k], "label", INK if lit else INK_SOFT)
            a.box(x + 6, y + head + H + 5, 7, 7, RED_DEEP if lit else INK_SOFT)
            a.line(x + 8, y + head + H + 7, x + 10, y + head + H + 9, RED_DEEP if lit else INK_SOFT)
            a.line(x + 10, y + head + H + 7, x + 8, y + head + H + 9, RED_DEEP if lit else INK_SOFT)
            write(a, x + 17, y + head + H + 5, FLAGSHIPS[k].title(), "text", INK if lit else INK_SOFT)
        else:
            write(a, x + strip // 2, y + 2, number, "display", RED_DEEP if lit else INK_SOFT, align="centre")
        (x0, y0), (x1, y1) = profile[k], profile[k + 1]
        for px in range(x0 + 2, x1 - 1):
            top = round(y0 + (y1 - y0) * (px - x0) / (x1 - x0))
            if px % 3 == 0:
                a.rect(px, top + 1, 1, base - top, LINE)
            a.rect(px, top, 1, 1, INK_SOFT)
        a.rect(x + 2, base + 1, strip - 4, 1, INK_SOFT)
        if lit and cut == "wide":
            a.poly([(x + strip - 13, y + 5), (x + strip - 3, y + 9), (x + strip - 13, y + 13)], RED)
            a.rect(x + strip - 14, y + 4, 1, 14, INK)
        if not lit:
            a.a[...] = dimmed(a.a)
        a.rect(x, y, 1, tall, c("ivory", 2) if k else c("ivory", 5 if lit else 4))
        if k % 2 == 0 and k:
            a.rect(x + 1, y, 1, tall, c("ivory", 5 if lit else 4))
        a.rect(x + strip - 1, y, 1, tall, c("ivory", 2))
        return a, (x, y, strip, tall)

    sheet = Art(w, h)
    for k in range(6):
        x, y = ax + k * strip, ay
        sheet.rect(x + 3, y + 4, strip, tall, c("table", 0))
    pencil = Art(w, h)
    for k in range(6):
        sheet.blit(panel(k, False)[0])
        x, y = ax + k * strip, ay
        marks = plan(plates[k][1]).a[:, crop:crop + strip]
        pencil.blit(marks, x, y + head)
    lit, flown, boxes = [], [], []
    for present in range(6):
        a, box = panel(present, True)
        lit.append(a.a)
        boxes.append(box)
        red = Art(w, h)
        for k in range(present):
            x, y = ax + k * strip, ay
            red.blit(inked(plates[k][1], 1).a[:, crop:crop + strip], x, y + head)
            (x0, y0), (x1, y1) = profile[k], profile[k + 1]
            for px in range(x0 + 2, x1 - 1):
                red.rect(px, round(y0 + (y1 - y0) * (px - x0) / (x1 - x0)), 1, 1, RED_DEEP)
        flown.append(red.a)
    layers = [("sheet", [sheet.a] * 6), ("lit", lit), ("route", [pencil.a] * 6), ("inked", flown)]
    return layers, boxes, (ax, ay, strip * 6, tall + 2)


def build(save_picture):
    from kit import panel
    plates = [(name, *printed(k)) for k, (name, _) in enumerate(PLATES)]
    page = Art(6 * 214 + 8, 276, c("table", 1))
    for n, (name, art, route) in enumerate(plates):
        pencil = plan(route)
        ase.write(ART / f"ui/chart_{name}.aseprite", (W, H), [("print", [art.a] * 17), ("route", [pencil.a] * 17), ("inked", [inked(route, k / 16).a for k in range(17)])],
                  [100] * 17, [("progress", 0, 16)], [("start", [(0, *route[0], 1, 1)], None, None), ("flagship", [(0, *route[-1], 1, 1)], None, None)], SWATCHES)
        page.blit(panel("panel_chart", W + 27, H + 27), 6 + n * 214, 6)
        for layer in (art, pencil, inked(route, .25 + n * .12)):
            page.blit(layer.a, 18 + n * 214, 18)
    save_picture(page, "atlas-plates", (1,))
    for n in range(6):
        save_picture(page.a[:, n * 214:n * 214 + 220], f"atlas-plate-{n + 1:02d}", (3,))
    for cut in CUTS:
        layers, boxes, whole = route_sheet(cut)
        name = "chart_route" if cut == "wide" else "chart_route_phone"
        ase.write(ART / f"ui/{name}.aseprite", CUTS[cut]["size"], layers, [100] * 6, [(f"sector{k + 1}", k, k) for k in range(6)],
                  [("lit", [(k, *boxes[k]) for k in range(6)], None, None), ("sheet", [(0, *whole)], None, None)], SWATCHES)
        still = Art(*CUTS[cut]["size"], c("table", 1))
        for name_, frames in layers:
            still.blit(frames[3])
        save_picture(still, f"route-chart-{cut}", (1, 3) if cut == "phone" else (1,))
