"""What THE SOVEREIGN's glass remembers: one tall picture for each sector flown before her, all five in the one cool
palette of a reflection. The glass shows rows 47 to 191 first and slides to rows 1 to 145, so each subject stands between."""
import numpy as np
from PIL import Image, ImageDraw

import aseio
import palette

W, H = 80, 192
PIVOT = (40, 139)
RAMPS = {"m": "mercury", "b": "brine", "l": "lichen", "f": "flush", "g": "gloaming"}
COLOURS = [(f"{ramp} {i}", c) for ramp in RAMPS.values() for i, c in enumerate(palette.RAMPS[ramp])]
STEPS = (0, 1, 3, 2, 0, -1, 1, 2, -1, 0)


def moved(mask, dx, dy):
    out = np.zeros_like(mask)
    out[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = mask[max(0, -dy):H - max(0, dy), max(0, -dx):W - max(0, dx)]
    return out


def lit(mask, wide=1):
    """The edge of a shape that faces the light, upper left."""
    return mask & ~moved(mask, wide, wide)


def dim(mask, wide=1):
    return mask & ~moved(mask, -wide, -wide)


class Plate:
    def __init__(self, key="m0"):
        self.ink = np.full((H, W), key, dtype="<U2")
        self.y, self.x = np.mgrid[0:H, 0:W]

    def paint(self, mask, key):
        self.ink[mask] = key

    def poly(self, *points):
        image = Image.new("1", (W, H))
        ImageDraw.Draw(image).polygon(points, fill=1)
        return np.array(image, bool)

    def box(self, x0, y0, x1, y1):
        return (self.x >= x0) & (self.x <= x1) & (self.y >= y0) & (self.y <= y1)

    def oval(self, cx, cy, rx, ry, lean=0):
        return ((self.x - cx) / rx) ** 2 + ((self.y - cy + (self.x - cx) * lean) / ry) ** 2 <= 1

    def under(self, *knots, drop=0):
        """Everything below a line drawn through the knots."""
        xs, ys = zip(*knots)
        return self.y >= np.round(np.interp(self.x, xs, ys)) + drop

    def beyond(self, *knots):
        """Everything right of a line that runs down the picture, its edge cut in short level steps like a shore."""
        xs, ys = zip(*knots)
        return self.x >= np.round(np.interp(self.y // 2 * 2, ys, xs)) + np.take(STEPS, self.y // 2 % len(STEPS))

    def bands(self, mask, levels, wave=None):
        """Flat bands from the top down, each ending on its own row, their edges rising and falling together."""
        level = self.y + (wave(self.x) if wave else 0)
        for edge, key in reversed(levels):
            self.paint(mask & (level < edge), key)

    def dash(self, x, y, long, key, tall=1):
        self.ink[max(0, y):max(0, y + tall), max(0, x):max(0, x + long)] = key

    def dashes(self, key, *marks):
        for x, y, long in marks:
            self.dash(x, y, long, key)

    def line(self, a, b, key):
        steps = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1))
        for n in range(steps + 1):
            x, y = round(a[0] + (b[0] - a[0]) * n / steps), round(a[1] + (b[1] - a[1]) * n / steps)
            if 0 <= x < W and 0 <= y < H:
                self.ink[y, x] = key

    def lobe(self, shape, base, light, shade, wide=2):
        """One plain shape under the one light: its upper left edge bright, its lower right edge dark."""
        self.paint(shape, base)
        self.paint(dim(shape, wide), shade)
        self.paint(lit(shape, wide), light)

    def mass(self, lumps, tones, cuts, fall=0, clip=None):
        """Rounded lumps packed into one body. Each pixel takes the light of the lump that stands highest there, in as
        many flat tones as there are cuts and one more; fall darkens the body towards its right side."""
        high, light = np.full((H, W), -1.0), np.zeros((H, W))
        for cx, cy, rx, ry, *lift in lumps:
            u, v = (self.x - cx) / rx, (self.y - cy) / ry
            z = np.sqrt(np.clip(1 - u * u - v * v, 0, None))
            top = z * min(rx, ry) + (lift[0] if lift else 0)
            here = (u * u + v * v <= 1) & (top > high)
            high[here] = top[here]
            light[here] = (-u * .66 - v * .66 + z * .36 - np.clip(self.x - 40, 0, None) * fall)[here]
        body = high >= 0
        if clip is not None:
            body &= clip
        self.paint(body, tones[-1])
        for cut, key in reversed(list(zip(cuts, tones))):
            self.paint(body & (light > cut), key)
        return body

    def tint(self, mask, ramp="m", most=4):
        """A beam of light through the air: everything of one ramp in its way is a step lighter."""
        for step in range(most, -1, -1):
            self.paint(mask & (self.ink == f"{ramp}{step}"), f"{ramp}{step + 1}")

    def raise_by(self, rows, key):
        self.ink = np.vstack([self.ink[rows:], np.full((rows, W), key)])

    def image(self):
        out = np.zeros((H, W, 4), np.uint8)
        for key in np.unique(self.ink):
            out[self.ink == key] = (*palette.rgb(RAMPS[key[0]], int(key[1])), 255)
        return out


def shallows():
    """THE SHALLOWS: the lighthouse on its island in the first light, the lagoon pale around it."""
    p = Plate()
    roll = lambda x: np.round(np.sin((x + 12) / 15) * 1.4 + np.sin(x / 6) * .5)
    p.bands(p.y < 58, [(17, "m3"), (33, "m4"), (45, "m5"), (53, "m6"), (58, "f4")], roll)
    for cx, cy, rx in ((22, 24, 15), (58, 38, 12), (30, 49, 9)):
        p.paint(p.oval(cx, cy, rx, 1.6), "m6")
        p.paint(p.oval(cx + 2, cy + 1, rx - 3, .8), "f4")
    p.paint(p.poly((6, 58), (11, 56), (20, 55), (29, 56), (33, 58)), "b2")
    p.paint(p.poly((55, 58), (60, 56), (68, 55), (79, 56), (79, 58)), "b2")

    sea = p.y >= 58
    p.bands(sea, [(60, "b4"), (70, "b3"), (192, "b2")])
    p.paint(sea & (p.y >= 72) & p.beyond((66, 72), (60, 86), (70, 110), (72, 140), (63, 162), (49, 178), (38, 191)), "b1")
    p.paint(sea & (p.y >= 150) & p.beyond((79, 150), (71, 168), (61, 180), (52, 191)), "b0")
    p.paint((p.y >= 122) & (p.y < 172) & ~p.beyond((66, 122), (70, 128), (68, 138), (59, 146), (59, 156), (49, 164), (33, 168), (0, 172)), "b3")
    p.paint((p.y >= 128) & (p.y < 140) & ~p.beyond((67, 128), (66, 131), (56, 135), (30, 137), (0, 139)), "b4")
    p.paint(p.oval(21, 156, 17, 3.2), "b4")
    p.paint(p.oval(18, 155.5, 10, 1.4), "f4")
    p.dashes("b3", (8, 76, 6), (30, 80, 4), (46, 73, 7), (20, 90, 5), (2, 98, 4), (36, 176, 6), (12, 182, 8), (26, 187, 4))
    p.dashes("b2", (67, 96, 5), (74, 122, 4), (63, 172, 6), (70, 150, 4), (50, 186, 7), (71, 184, 5))

    sand = p.poly((0, 117), (14, 120), (30, 121), (42, 119), (54, 120), (62, 123), (64, 126), (58, 129), (44, 130), (30, 129), (14, 130), (0, 132))
    p.paint(sand, "f4")
    p.paint(dim(sand, 2) & (p.y > 124), "f3")
    p.lobe(p.poly((41, 121), (45, 116), (52, 115), (58, 117), (62, 122), (57, 125), (46, 125)), "m3", "m5", "m2")

    for (bx, by), (cx, cy) in (((29, 103), (32, 89)), ((10, 97), (7, 83))):
        p.line((bx, by), (cx, cy), "f1")
        for dx, dy, key in ((-5, 2, "l1"), (-4, -3, "l2"), (0, -4, "l2"), (4, -2, "l1"), (5, 2, "l0"), (-2, 4, "l0"), (3, 4, "l0")):
            p.line((cx, cy), (cx + dx, cy + dy), key)
            p.line((cx, cy + 1), (cx + dx // 2, cy + dy // 2 + 1), key)
    p.mass(((4, 103, 9, 8), (15, 100, 9, 8, 1), (26, 104, 8, 7, 1), (35, 110, 6, 6), (9, 95, 4, 3), (21, 94, 4, 3), (31, 99, 4, 3),
            (1, 113, 8, 7, 4), (11, 112, 9, 7, 5), (22, 114, 8, 6, 5), (32, 116, 7, 5, 4), (39, 119, 4, 3, 3)),
           ("l3", "l2", "l1", "l0"), (.72, .4, -.1))

    for y in range(78, 119):
        half = 3.4 + 1.6 * (y - 78) / 40
        x0, x1 = round(50 - half), round(50 + half)
        rose = (y - 78) // 8 % 2 == 1
        p.dash(x0, y, x1 - x0, "f2" if rose else "m6")
        p.dash(x1 - 3, y, 3, "f1" if rose else "m5")
    p.dash(44, 75, 13, "m4")
    p.dash(44, 76, 13, "m2", 2)
    p.dash(47, 68, 7, "m2", 7)
    p.dash(48, 69, 2, "m6", 5)
    p.dash(50, 69, 3, "m4", 5)
    for y, x0, x1 in ((67, 46, 54), (66, 47, 53), (65, 48, 52), (64, 49, 51)):
        p.dash(x0, y, x1 - x0 + 1, "f1")
        p.dash(x0, y, 2, "f2")
        p.dash(x1, y, 1, "f0")
    p.dash(50, 62, 1, "m2", 2)

    for n, (y, long, key) in enumerate(((133, 9, "m5"), (135, 8, "f2"), (137, 9, "m5"), (140, 7, "f2"), (143, 8, "m5"), (147, 6, "f2"),
                                        (151, 7, "m5"), (156, 5, "f1"), (162, 5, "m4"))):
        p.dash(46 + (n % 3) - 1 + (9 - long) // 2, y, long, key)

    p.dash(65, 105, 9, "m1")
    p.dash(66, 104, 7, "f1")
    p.dash(68, 102, 2, "m5", 2)
    p.dashes("b3", (75, 106, 4), (60, 107, 4))
    return p


def harbour():
    """STORM WALL: a quay crane with its load in the air, the wall of cloud standing behind the harbour."""
    p = Plate()
    roll = lambda x: np.round(np.sin((x + 30) / 13) * 2.2 + np.sin(x / 5) * .7)
    p.bands(p.y < 148, [(22, "m2"), (100, "m3"), (112, "m4"), (124, "m5"), (148, "f3")], roll)
    wall = (p.y >= 58) & (p.y + roll(p.x) < 100)
    p.paint(wall, "m2")
    p.paint(wall & (p.y + roll(p.x) * 2 >= 82), "m1")
    p.mass(((4, 51, 10, 9, 2), (18, 44, 12, 11, 3), (34, 48, 11, 10, 2), (49, 41, 13, 12, 3), (65, 46, 12, 10, 2), (78, 51, 9, 8, 1),
            (10, 61, 14, 9, 5), (30, 62, 15, 9, 5), (52, 59, 16, 10, 5), (72, 61, 13, 9, 5)), ("m4", "m3", "m2", "m1"), (.74, .42, -.6))
    p.paint((p.y >= 96) & (p.y < 132) & p.beyond((56, 96), (66, 132)) & (p.y + roll(p.x) >= 100), "m3")
    p.paint((p.y >= 96) & (p.y < 132) & p.beyond((68, 96), (75, 132)) & (p.y + roll(p.x) >= 100), "m2")
    p.paint(p.poly((0, 129), (14, 128), (30, 130), (30, 133), (0, 133)), "m3")

    hull = p.poly((45, 124), (79, 121), (79, 148), (53, 148), (49, 138), (46, 130))
    p.paint(hull, "m1")
    p.paint(hull & (p.y >= 143), "f1")
    p.paint(lit(hull), "m2")
    p.dash(51, 131, 2, "m3", 3)
    for x, y, key in ((55, 116, "m3"), (63, 115, "f1"), (71, 114, "b1"), (59, 110, "b1"), (67, 109, "m3")):
        p.dash(x, y, 8, key, 6)
        p.dash(x, y, 8, {"m3": "m4", "f1": "f2", "b1": "b2"}[key])
        p.dash(x + 7, y, 1, "m1", 6)

    p.dash(0, 134, 49, "m4", 2)
    p.dash(0, 136, 49, "m2", 12)
    p.dash(0, 144, 49, "m1", 4)
    for x, y, key in ((0, 127, "f1"), (9, 127, "m3"), (0, 120, "b1"), (27, 127, "b1"), (27, 120, "f1")):
        p.dash(x, y, 9, key, 7)
        p.dash(x, y, 9, {"m3": "m4", "f1": "f2", "b1": "b2"}[key])
        p.dash(x + 8, y, 1, "m1", 7)

    for x in (20, 42):
        p.dash(x, 84, 3, "f1", 50)
        p.dash(x, 84, 1, "f2", 50)
        p.dash(x - 3, 130, 9, "m1", 4)
    p.dash(20, 108, 25, "f1", 3)
    p.dash(20, 108, 25, "f2")
    for n in range(2):
        p.line((22 + n, 107), (42 + n, 87), "f0")
    p.dash(6, 82, 70, "f1", 3)
    p.dash(6, 82, 70, "f2")
    p.dash(44, 85, 32, "f0")
    for n in range(2):
        p.line((21 + n, 82), (37 + n, 58), "f1")
        p.line((44 - n, 82), (39 - n, 58), "f0")
    p.line((38, 58), (75, 81), "m0")
    p.line((38, 58), (58, 81), "m0")
    p.line((37, 58), (7, 81), "m0")
    p.dash(10, 74, 17, "f1", 8)
    p.dash(10, 74, 17, "f2")
    p.dash(10, 74, 1, "f2", 8)
    p.dash(26, 75, 1, "f0", 7)
    p.dash(13, 77, 10, "f0", 2)

    p.dash(53, 85, 8, "m1", 5)
    p.dash(55, 87, 3, "m4", 2)
    for x in (55, 59):
        p.dash(x, 90, 1, "m0", 10)
    p.dash(52, 100, 11, "m1", 2)
    p.dash(51, 102, 13, "b1", 6)
    p.dash(51, 102, 13, "b2")
    p.dash(63, 102, 1, "b0", 6)

    sea = p.y >= 148
    p.bands(sea, [(160, "m2"), (176, "m1"), (192, "m0")], lambda x: np.round(np.sin((x + 8) / 9) * 1.5))
    p.dashes("m5", (0, 148, 9), (12, 148, 6), (22, 149, 12), (38, 148, 8), (48, 149, 8), (60, 148, 5))
    p.dashes("m4", (4, 150, 5), (30, 151, 4), (54, 150, 9), (70, 149, 9))
    p.dashes("m3", (2, 154, 10), (26, 157, 8), (8, 163, 12), (50, 160, 9), (66, 166, 10), (34, 170, 7), (14, 176, 9))
    p.dashes("m2", (44, 180, 12), (4, 185, 8), (62, 186, 9), (26, 189, 6))
    for x in (20, 42):
        p.dash(x, 151, 3, "m1", 5)
        p.dash(x, 158, 3, "m1", 3)
        p.dash(x + 1, 163, 2, "m1", 2)
        p.dash(x, 168, 2, "m0")
    p.dashes("f1", (58, 152, 16), (64, 155, 12), (60, 159, 9))
    return p


def crown():
    """THE CROWN: the drowned citadel's gate, two crowned towers of basalt and the chain between, over black water."""
    p = Plate("m0")
    roll = lambda x: np.round(np.sin((x + 5) / 16) * 2.5 + np.sin(x / 7) * .8)
    p.bands(p.y < 134, [(22, "m0"), (58, "g0"), (100, "g1"), (134, "g2")], roll)
    for points in (((0, 44), (30, 40), (52, 43), (40, 46), (14, 48), (0, 49)), ((36, 62), (60, 57), (79, 58), (79, 63), (58, 64)),
                   ((0, 16), (26, 13), (44, 16), (20, 19), (0, 20))):
        p.paint(p.poly(*points), "g0" if points[0][1] > 30 else "m0")

    inside = p.box(29, 101, 52, 133)
    p.bands(inside, [(108, "g2"), (134, "g3")])
    keep = p.oval(40.5, 128, 8, 9) | p.box(33, 128, 48, 134) | p.box(40, 110, 41, 120) | p.box(31, 122, 32, 134) | p.box(49, 124, 50, 134)
    p.paint(keep & inside, "g0")
    p.paint(lit(keep) & inside, "g1")

    for x0, top, tall, tones in ((5, 62, (0, 6, 4, 8, 5, 3, 7, 1), "43323211"), (53, 70, (1, 7, 4, 8, 3, 6, 0), "4332211")):
        for n, (dip, tone) in enumerate(zip(tall, tones)):
            x, tone = x0 + n * 3, int(tone)
            p.dash(x, top + dip, 3, f"m{tone}", 141 - top - dip)
            p.dash(x, top + dip, 3, f"m{min(4, tone + 1)}")
            p.dash(x + 2, top + dip + 1, 1, f"m{max(0, tone - 1)}", 140 - top - dip)
            for joint in (14, 30, 22, 38, 18, 34, 26, 12)[n], (44, 58, 50, 62, 46, 56, 52, 42)[n]:
                p.dash(x, top + dip + joint, 2, f"m{max(0, tone - 1)}")
        wide = len(tall) * 3
        p.dash(x0 - 1, 140, wide + 2, "b3")
        p.dash(x0 - 2, 141, wide + 4, "b2")
    p.dash(29, 90, 24, "m2", 11)
    p.dash(29, 90, 24, "m3")
    p.dash(29, 96, 24, "m1", 5)
    for x in (30, 36, 42, 48):
        p.dash(x, 87, 3, "m2", 3)
        p.dash(x, 87, 3, "m3")
    p.dash(29, 101, 24, "m0")
    for y in range(102, 118):
        gap = max(0, round(np.sqrt(17 ** 2 - (117 - y) ** 2) - 5.5))
        p.dash(29, y, 12 - gap, "m1")
        p.dash(41 + gap, y, 12 - gap, "m0")
    for x in range(29, 53):
        y = round(118 + 7 * (1 - ((x - 40.5) / 11.5) ** 2))
        p.ink[y, x] = "m3" if x % 3 else "m4"

    p.paint(p.y >= 142, "m0")
    p.paint(p.box(29, 134, 52, 141), "g1")
    p.dashes("g3", (33, 135, 14), (36, 137, 10), (31, 139, 8), (42, 140, 9))
    p.dashes("g2", (32, 143, 14), (38, 145, 10), (30, 148, 9), (41, 150, 11), (34, 153, 8), (44, 156, 9), (29, 158, 7))
    p.dashes("g1", (36, 161, 10), (27, 164, 8), (46, 163, 7))
    p.dashes("b2", (6, 144, 9), (20, 143, 6), (56, 144, 10), (68, 146, 5), (10, 148, 5), (60, 149, 6))
    turn = np.arctan2((p.y - 174) / .34, p.x - 40.0)
    reach = np.hypot(p.x - 40.0, (p.y - 174) / .34)
    arm = (reach - 5 - (turn % (2 * np.pi)) * 4.6) % 14.5
    whirl = (reach > 5) & (reach < 39) & (arm < 3.2) & (p.y >= 146)
    p.paint(whirl, "b1")
    p.paint(whirl & (arm < 1.7) & (p.x < 46), "b2")
    p.paint(whirl & (arm < .9) & (p.x < 30) & (p.y < 176), "b3")
    p.paint(p.oval(40, 174, 4, 1.6), "m0")
    return p


def monsoon():
    """IRON MONSOON: the liner carried up a mountain of green-black water, her forefoot out in the air."""
    p = Plate("m1")
    lean = lambda x: np.round(np.sin((x + 20) / 12) * 2 + np.sin(x / 5) * .8 - x * .2)
    p.bands(p.y < 160, [(40, "m0"), (78, "m1"), (100, "m2"), (160, "m3")], lean)
    p.paint(p.poly((0, 104), (22, 102), (36, 105), (28, 108), (8, 110), (0, 111)), "m4")
    p.paint(p.poly((0, 106), (17, 105), (11, 107), (0, 108)), "m5")
    p.paint((p.y < 150) & p.beyond((62, 0), (72, 150)), "m1")
    p.paint((p.y < 150) & p.beyond((72, 0), (78, 150)), "m0")
    p.tint((p.y < 122) & p.poly((43, 117), (45, 117), (79, 52), (79, 30), (64, 30)), most=3)
    far = p.under((0, 122), (12, 118), (26, 124), (40, 127), (79, 124))
    p.paint(far, "l0")
    p.paint(lit(far, 2) & (p.x < 22), "l1")
    p.dashes("m4", (5, 119, 8))

    crest = ((0, 152), (6, 147), (30, 138), (46, 132), (52, 131), (58, 134), (66, 142), (74, 152), (79, 158))
    wave = p.under(*crest)
    p.paint(wave, "l1")
    p.paint(p.under((0, 168), (16, 158), (34, 153), (50, 144), (56, 132)) | (wave & (p.x > 55)), "l0")
    p.paint(p.under((0, 184), (22, 178), (44, 164), (62, 158), (79, 170)), "b0")
    p.paint(wave & ~p.under(*crest, drop=5) & (p.x < 50), "l2")
    for cx, cy, rx, ry, key in ((15, 158, 9, 1.7, "m3"), (38, 149, 7, 1.4, "m3"), (27, 166, 6, 1.2, "l1"), (47, 158, 5, 1.1, "l1"), (8, 172, 7, 1.3, "l1")):
        p.paint(p.oval(cx, cy, rx, ry, 1 / 3) & wave, key)

    def ship(x, y, long, key, tall=1, air=False):
        for n in range(long):
            px, py = 6 + x + n, 146 - (x + n) // 3 + y
            for row in range(py, py + tall):
                if not (air and wave[row, px]):
                    p.ink[row, px] = key
    for row in range(-8, 6):
        start, end = round((row + 8) * .45), 56 - round((row + 8) * .5)
        ship(start, row, end - start, "f1" if row < -1 else "f0", air=row >= 0)
    ship(0, -8, 56, "f2")
    ship(40, 0, 13, "f1", air=True)
    for x0, x1, y0, tall in ((8, 46, -12, 4), (13, 41, -15, 3), (33, 41, -18, 3)):
        ship(x0, y0, x1 - x0, "m5", tall)
        ship(x0, y0, x1 - x0, "m6")
        ship(x1 - 2, y0, 2, "m4", tall)
    ship(10, -10, 33, "m3")
    ship(15, -14, 23, "m3")
    ship(35, -17, 5, "m2")
    for x0 in (17, 26):
        ship(x0, -24, 5, "f1", 9)
        ship(x0, -24, 5, "m1", 2)
        ship(x0, -22, 1, "f2", 7)
        ship(x0 + 4, -22, 1, "f0", 7)
    ship(4, -17, 1, "m2", 9)
    ship(49, -16, 1, "m2", 8)
    smoke = p.poly((33, 112), (27, 110), (14, 104), (0, 101), (0, 92), (10, 96), (22, 100), (31, 106), (36, 109))
    p.paint(smoke, "m1")
    p.paint(lit(smoke, 2), "m2")
    p.paint(dim(smoke), "m0")

    p.paint(p.poly((56, 131), (61, 131), (69, 139), (77, 149), (79, 153), (79, 157), (73, 151), (65, 143), (57, 136)), "m3")
    p.paint(p.poly((56, 131), (61, 131), (67, 137), (62, 134)), "m4")
    p.mass([(2 + n * 5, 147 - n * 5 // 3 + (n % 3 == 1), 3.5 + (n % 2), 2.2 + (n % 3) * .4, n % 2) for n in range(10)] +
           [(52, 130, 5, 4, 3), (58, 132, 4, 3, 2), (47, 133, 3, 2, 1)], ("m6", "m5", "m4"), (.7, -.1))

    near = p.under((0, 180), (14, 174), (30, 172), (46, 176), (62, 184), (79, 188))
    p.paint(near, "m0")
    p.paint(lit(near, 2) & (p.x < 46), "b0")
    p.mass(((5, 178, 5, 2), (13, 175, 6, 2.5, 1), (23, 172, 8, 3, 2), (34, 172, 6, 2.5, 1), (43, 174, 5, 2), (51, 178, 4, 1.5)),
           ("m5", "m4", "m3"), (.6, 0), clip=near | moved(near, 0, -3))
    p.raise_by(14, "m0")
    return p


def skyforge():
    """SKYFORGE: one thunderhead standing out of the cloud deck into the last of the sun."""
    p = Plate("g0")
    roll = lambda x: np.round(np.sin((x + 10) / 14) * 1.6 + np.sin(x / 6) * .6)
    p.bands(p.y < 160, [(22, "g0"), (58, "g1"), (96, "g2"), (132, "g3"), (160, "f3")], roll)
    p.paint(p.oval(58, 12, 20, 1.5), "g1")

    cloud, cuts = ("f4", "f3", "g3", "g2", "g1"), (.9, .5, .06, -.66)
    p.mass(((50, 45, 48, 7, 4), (30, 41, 17, 6, 5), (62, 39, 22, 6, 5), (42, 35, 11, 5, 6), (8, 47, 9, 4, 3)), cloud, cuts, .004)
    p.mass(((41, 60, 15, 10, 8), (54, 63, 9, 8, 5), (29, 66, 7, 6, 5),
            (33, 80, 16, 13, 10), (51, 82, 12, 11, 7), (60, 76, 6, 5, 3), (20, 87, 7, 6, 6),
            (44, 100, 17, 14, 9), (25, 104, 15, 13, 11), (60, 100, 8, 8, 4), (12, 110, 6, 5, 5),
            (34, 124, 19, 15, 12), (54, 122, 13, 12, 7), (16, 128, 12, 10, 9), (66, 130, 7, 6, 3),
            (24, 144, 20, 12, 11), (48, 144, 18, 12, 9), (66, 146, 10, 8, 5), (5, 146, 9, 7, 6)), cloud, cuts, .014)

    for lumps, tones, floor in ((((2, 156, 18, 4), (26, 153, 22, 5, 1), (52, 156, 16, 4), (72, 153, 20, 5, 1)), ("f3", "g3", "g2"), 157),
                                (((14, 170, 24, 5, 1), (44, 168, 18, 5), (70, 171, 22, 5, 1)), ("g3", "g2", "g1"), 172),
                                (((0, 185, 18, 5), (28, 183, 24, 6, 1), (60, 186, 20, 5), (82, 183, 14, 5, 1)), ("g2", "g1", "g0"), 187)):
        p.paint(p.y >= floor, tones[-1])
        p.mass(lumps, tones, (.8, .2))
    return p


PICTURES = [shallows, harbour, crown, monsoon, skyforge]


def frames():
    return [picture().image() for picture in PICTURES]


def jobs():
    def job():
        images = frames()
        aseio.write(palette.ART / "bosses" / "sovereign_memory.aseprite", (W, H), [("art", images)], [100] * len(images),
                    [("sector", 0, len(images) - 1)], [("pivot", [(0, *PIVOT)])], COLOURS)
    return {"sovereign_memory": job}
