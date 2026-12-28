"""PETREL, our own ship: an ivory tender under a planked flight deck, slate island to starboard, vermilion at the waterline and the round-down.
Drawn in plan, bow up: s runs aft from the stem, x to starboard from the centre line."""
import numpy as np
from scipy.interpolate import PchipInterpolator

from craft import homeship_crew
from sculpt import Palette, Sheet

W, H, MID, STEM, LONG = 125, 367, 62, 5, 356
KEY = {**{str(i): ("ivory", i) for i in range(6)},
       **{c: ("slate", i) for i, c in enumerate("qwert")},
       **{c: ("steel", i) for i, c in enumerate("zcvbnm")},
       **{c: ("fire", i) for i, c in enumerate("_ROY")},
       **{c: ("amber", i) for i, c in enumerate("asdfg")},
       **{c: ("timber", i) for i, c in enumerate("ABDEF")},
       **{c: ("glass", i) for i, c in enumerate("GHJK")}}
ORDER = ("waterline", "hull", "deck", "super", "markings", "glow")
SLOPE = 1.15

SIDE = PchipInterpolator([0, 6, 14, 24, 36, 50, 66, 84, 104, 290, 316, 336, 348, 354, 356], [.5, 5, 11, 18, 25, 31, 36, 39, 40, 40, 38, 33, 26, 17, 9])
FLIGHT = PchipInterpolator([30, 32, 36, 46, 62, 80, 328, 342, 348, 350], [15, 20, 23, 29, 34, 36, 36, 33, 30, 27])
RIM = 2
ISLAND = (116, 196, 56)
LIFT = (202, 240, 52)
WATER, GALLERY, FLAT = 0, 6, 10


class Plan:
    def __init__(self):
        self.ramp = np.full((H, W), "", object)
        self.level = np.zeros((H, W), int)
        self.layer = np.full((H, W), "", object)
        self.tall = np.zeros((H, W))
        self.keep = np.zeros((H, W), bool)
        self.s = np.arange(H)[:, None] - STEM + np.zeros((1, W))
        self.x = np.arange(W)[None, :] - MID + np.zeros((H, 1))

    def at(self, x, s):
        return MID + int(x), STEM + int(s)

    def solid(self, px, py):
        return 0 <= px < W and 0 <= py < H and self.ramp[py, px] != ""

    def fill(self, mask, key, layer, tall=None):
        self.ramp[mask], self.level[mask] = KEY[key]
        self.layer[mask] = layer
        if tall is not None:
            self.tall[mask] = tall

    def put(self, px, py, key, layer=None, tall=None, grow=False):
        if not (0 <= px < W and 0 <= py < H) or (not grow and self.ramp[py, px] == ""):
            return
        if key == "-":
            self.ramp[py, px] = self.layer[py, px] = ""
            self.tall[py, px] = 0
            return
        self.ramp[py, px], self.level[py, px] = KEY[key]
        if layer or not self.layer[py, px]:
            self.layer[py, px] = layer or "deck"
        if tall is not None:
            self.tall[py, px] = tall

    def stamp(self, x, s, rows, layer="super", tall=None, grow=False, flat=False):
        """Hand-placed rows whose top left corner lies at (x, s); '.' leaves a pixel alone. Unless flat, the pixels are kept out of the shadow pass."""
        px, py = self.at(x, s)
        for dy, row in enumerate(rows):
            for dx, ch in enumerate(row):
                if ch != ".":
                    self.put(px + dx, py + dy, ch, layer, tall, grow)
                    if not flat and 0 <= px + dx < W and 0 <= py + dy < H:
                        self.keep[py + dy, px + dx] = True

    def shade(self, mask, by, floor=0):
        on = mask & (self.ramp != "")
        self.level[on] = np.clip(self.level[on] + by, floor, 9)

    def cast(self, reach=9):
        """Short shadows thrown down and to the right by whatever stands taller up and to the left."""
        dark = np.zeros((H, W), int)
        for t in range(1, reach + 1):
            high = np.zeros((H, W))
            high[t:, t:] = self.tall[:-t, :-t]
            over = high - self.tall
            dark = np.maximum(dark, (over > t * SLOPE + .5).astype(int))
        dark[self.keep | (self.layer == "glow")] = 0
        for ramp in set(self.ramp[self.ramp != ""]):
            on = (self.ramp == ramp) & (dark > 0)
            self.level[on] = np.maximum(self.level[on] - dark[on], np.minimum(self.level[on], 1 if ramp != "timber" else 0))

    def image(self, layer=None):
        out = np.zeros((H, W, 4), np.uint8)
        for ramp in set(self.ramp[self.ramp != ""]):
            cols = np.array(PAL.ramps[ramp], np.uint8)
            on = (self.ramp == ramp) & ((self.layer == layer) if layer else True)
            out[on, :3] = cols[np.clip(self.level[on], 0, len(cols) - 1)]
            out[on, 3] = 255
        return out


PAL = Palette("fleet", "sector1")
NUMBER = {"2": [".44444.", "44...44", "44...44", ".....44", "....44.", "...44..", "..44...", ".44....", "44.....", "44.....", "4444444"],
          "6": ["..4444.", ".44....", "44.....", "44.....", "44444..", "44..44.", "44...44", "44...44", "44...44", ".44.44.", "..444.."]}
NAME = ["444.444.444.444.444.4..", "4.4.4....4..4.4.4...4..", "444.44...4..44..44..4..", "4...4....4..4.4.4...4..", "4...444..4..4.4.444.444"]
FOLDED = [
    "....e....",
    "....e....",
    "...541...",
    "...541...",
    "...5g1...",
    "OO.gf1.RR",
    "nb4gf22vc",
    "nb44432vc",
    "nb34432vc",
    "nb34432vc",
    "bv33432cz",
    "cz13431zz",
    "...432...",
    "...432...",
    ".5543221.",
    "554432221",
    "111ccc11q",
]
BOAT = [".54.", "5EE3", "5DD2", "5EE2", "5DD2", "5EE2", "5DD2", "5EE2", "5DD2", "4EE2", "4DD2", ".32."]
TRACTOR = ["YOOR", "Oz3R", "OzzR", "c..c"]
CAPSTAN = [".n.", "nbv", ".c."]
VENT = ["54", "zc"]
SKYLIGHT = ["5553", "4fd2", "4df2", "3221"]
LOCKER = ["554", "322"]
REEL = [".nb.", "nOOv", "bRRc", ".vc."]


def beam(table, s, low, high):
    return np.where((s >= low) & (s <= high), table(np.clip(s, low, high)), -1)


def inside(mask, by=1):
    out = mask.copy()
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        out &= np.roll(mask, (dy * by, dx * by), (0, 1))
    return out


def hull(p):
    """Ivory sides flaring out to a vermilion boot top, the slate weather deck inside them, sponsons for the island and the side lift."""
    s, x = p.s, p.x
    side = beam(SIDE, s, 0, LONG)
    star = np.where((s >= ISLAND[0]) & (s <= ISLAND[1]), np.minimum(ISLAND[2], side + np.minimum(s - ISLAND[0], ISLAND[1] - s) * 1.5 + 1), side)
    port = np.where((s >= LIFT[0]) & (s <= LIFT[1]), np.minimum(LIFT[2], side + np.minimum(s - LIFT[0], LIFT[1] - s) * 4 + 3), side)
    reach = np.where(x >= 0, star, port)
    flare = np.interp(s, [0, 8, 40, 90, 300, 340, 356], [1, 3, 5, 3, 3, 4, 3])
    far = np.abs(x)
    deck = (far <= reach) & (side >= 0) & (s <= LONG - 4)
    body = ((far <= reach + flare) & (side >= 0)) | np.roll(deck, 1, 0) | np.roll(deck, 2, 0) | np.roll(deck, 3, 0)
    body |= np.roll(body, -1, 0) & (s < 3) & (far < 1.5)
    p.fill(body, "3", "hull", 2)
    out = far - reach
    p.fill(body & ~deck & (x < 0), "4", "hull", 2)
    p.fill(body & ~deck & (x < 0) & (out <= 1.2) & (s > 30), "5", "hull", 3)
    p.fill(body & ~deck & (x > 0), "2", "hull", 2)
    p.fill(body & ~deck & (x > 0) & (out > flare - 1.6), "1", "hull", 2)
    aft = body & ~deck & (s > LONG - 12) & ~np.roll(deck, -1, 0) & (np.roll(deck, 3, 0) | np.roll(deck, 2, 0) | np.roll(deck, 1, 0))
    p.fill(aft, "2", "hull", 2)
    p.fill(aft & ~np.roll(deck, 2, 0), "1", "hull", 2)
    edge = body & ~inside(body)
    p.fill(edge & ((x > 0) | aft | (s > LONG - 3)), "R", "hull", 1)
    p.fill(edge & (x <= 0) & ~aft & (s <= LONG - 3), "O", "hull", 1)
    p.water = edge | (body & ~inside(body, 2) & ~deck)
    p.fill(deck, "e", "deck", GALLERY)
    lip = deck & ~(np.roll(deck, 1, 1) & np.roll(deck, 1, 0))
    p.fill(lip, "r", "deck", GALLERY)
    low = deck & ~(np.roll(deck, -1, 1) & np.roll(deck, -1, 0))
    p.fill(low & ~lip, "w", "deck", GALLERY)
    p.weather = deck


def planks(p, on):
    """Teak laid fore and aft with the butts staggered board by board; the boards the wheels use are worn pale."""
    s, x = p.s.astype(int), p.x.astype(int)
    board = (x + 2) // 5
    seam = ((x + 2) % 5 == 0) & ((s + board * 5) % 7 != 0)
    butt = (s + board * 13) % 41 == 0
    length = (s + board * 13) // 41
    run = (np.abs(x) < 13) & (s > 122) & (s < 262)
    pale = ((run & ((board * 7 + length * 5) % 9 < 1)) | ((board * 5 + length * 3) % 29 == 3)) & ((s + board * 13) % 41 % 23 < 13) & ((s + board * 13) % 41 > 2)
    tone = np.where(pale, 3, 2)
    tone[seam | butt] = 1
    tone[(seam | butt) & pale] = 2
    for level, key in ((1, "B"), (2, "D"), (3, "E")):
        p.fill(on & (tone == level), key, "deck", FLAT)


def flight(p):
    """The flight deck: planking inside a steel waterway, a sliver of its south wall where it stands over the weather deck."""
    s, x = p.s, p.x
    half = beam(FLIGHT, s, 30, 350)
    on = (np.abs(x) <= half) & (half >= 0)
    inner = inside(inside(on)) & np.roll(on, (1, 1), (0, 1)) & np.roll(on, (-1, -1), (0, 1)) & np.roll(on, (1, -1), (0, 1)) & np.roll(on, (-1, 1), (0, 1))
    wall = np.roll(on, 1, 0) & ~on
    p.fill(wall, "c", "deck", GALLERY, )
    p.fill(on, "v", "deck", FLAT)
    planks(p, inner)
    way = on & ~inner
    p.fill(way & ~(np.roll(on, 1, 1) & np.roll(on, 1, 0)), "n", "deck", FLAT)
    p.fill(way & ~(np.roll(on, -1, 1) & np.roll(on, -1, 0)) & (p.level == 2), "c", "deck", FLAT)
    p.flight, p.planked = on, inner


def painted(p, x, s, rows, worn=6, key=None):
    """Paint on the planking, rubbed thin where boots and wheels have been at it."""
    px, py = p.at(x, s)
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            if ch != "." and p.planked[py + dy, px + dx] and (dx * 3 + dy * 7 + px * 5 + py) % worn:
                p.put(px + dx, py + dy, key or ch, "markings")


def markings(p):
    painted(p, -9, 41, NUMBER["2"], 9)
    painted(p, 2, 41, NUMBER["6"], 9)
    for s in range(62, 326):
        if (s - 62) % 14 < 8 and not 84 <= s <= 120:
            painted(p, 0, s, ["4"], 7)
    for side in (-31, 31):
        for s in range(66, 330):
            painted(p, side, s, ["3"], 5)
    for s in (244, 245):
        painted(p, -20, s, ["O" * 41], 6)
    for k, x in enumerate(range(-32, 33)):
        for s in range(340, 349):
            if p.planked[p.at(x, s)[::-1]] or p.flight[p.at(x, s)[::-1]] and abs(x) < 30:
                p.put(*p.at(x, s), "O" if (x + 32) // 4 % 2 == 0 else "4", "markings")
    painted(p, -11, 331, NAME, 17)


def lift(p):
    """The forward lift: its own planking a shade apart, a dark joint all round and steel at the corners."""
    x0, x1, s0, s1 = -15, 15, 84, 118
    for x in range(x0, x1 + 1):
        for s in range(s0, s1 + 1):
            px, py = p.at(x, s)
            rim = x in (x0, x1) or s in (s0, s1)
            if rim:
                p.put(px, py, "A", "deck")
            elif (x in (x0 + 1, x1 - 1) or s in (s0 + 1, s1 - 1)):
                p.put(px, py, "b" if x == x0 + 1 or s == s0 + 1 else "v", "deck")
    for x, s in ((x0 - 2, s0 - 2), (x1 - 1, s0 - 2), (x0 - 2, s1 - 1), (x1 - 1, s1 - 1)):
        p.stamp(x, s, ["nbb", "bvv", "bvc"], "deck", flat=True)
    for k in range(x0 + 4, x1 - 3, 4):
        for s in (s0 - 2, s1 + 2):
            p.stamp(k, s, ["O4"], "markings", flat=True)
    for k in range(s0 + 4, s1 - 3, 4):
        for x in (x0 - 2, x1 + 2):
            p.stamp(x, k, ["O", "4"], "markings", flat=True)


def wires(p):
    for s in (300, 309, 318, 327):
        for x in range(-33, 34):
            px, py = p.at(x, s)
            if p.flight[py, px]:
                p.put(px, py, "b" if x % 7 == 3 else "c", "deck")
                if p.planked[py + 1, px] and p.ramp[py + 1, px] == "timber":
                    p.level[py + 1, px] = max(0, p.level[py + 1, px] - 1)
        for side in (-1, 1):
            p.stamp(side * 34 - (side > 0), s - 1, ["nb", "vc", "cz"], "deck", flat=True)


def lamps(p):
    half = beam(FLIGHT, p.s, 30, 350)
    for s in range(70, 330, 26):
        for side in (-1, 1):
            x = side * int(half[STEM + s, 0])
            p.put(*p.at(x, s), "f", "glow")
            p.keep[p.at(x, s)[::-1]] = True


def foredeck(p):
    """Under the round-up: a breakwater, two capstans and their cables going down the hawse."""
    for k in range(0, 13):
        for side in (-1, 1):
            p.put(*p.at(side * k, 14 + k // 2 + (1 if k > 9 else 0)), "5" if side < 0 or k < 2 else "3", "deck", GALLERY + 2)
            p.put(*p.at(side * k, 15 + k // 2 + (1 if k > 9 else 0)), "2", "deck", GALLERY + 2)
    for side in (-1, 1):
        p.stamp(side * 6 - 1, 20, CAPSTAN, "deck", GALLERY + 2)
        for k in range(8):
            if k % 2 == 0:
                p.put(*p.at(side * (5 - k // 3), 19 - k * 1.6), "c", "deck")
        p.put(*p.at(side * 2, 6), "q", "deck")
    p.put(*p.at(0, 1), "5", "super", GALLERY + 6)
    p.put(*p.at(0, 2), "3", "super", GALLERY + 6)


def box(p, x0, x1, s0, s1, tall, face=("2", "1"), top="4", lip="5", low="3"):
    """One storey as it is seen: its roof with lit lips north and west, then the rows of its south wall."""
    for s in range(s0, s1 + 1):
        for x in range(x0, x1 + 1):
            p.put(*p.at(x, s), lip if s == s0 or x == x0 else low if s == s1 or x == x1 else top, "super", tall, grow=True)
    for n, key in enumerate(face):
        for x in range(x0, x1 + 1):
            px, py = p.at(x, s1 + 1 + n)
            p.put(px, py, "1" if x == x1 and key != "1" else key, "super", tall - 2 * (n + 1), grow=True)
            p.keep[py, px] = True


def funnel(p, x, s):
    """A raked oval stack: slate cap round the black of its throat, then its south side in ivory under a vermilion band."""
    rows = [
        "...rrrrr...",
        ".rreqqqwww.",
        "reqzzzzzqww",
        "rqzzzzzzzqw",
        "eqzzzzzzzqq",
        "ewqzzzzzqwq",
        "5ewwqqqwwq1",
        "544wwwww221",
        "5OOOOOORRR1",
        "5OOOOOORRR1",
        "54443332221",
        "54443332221",
        "54443332221",
        ".444333222.",
        "..2111111..",
    ]
    p.stamp(x - 5, s, rows, "super", 32, grow=True)


def island(p):
    """To starboard on its sponson: the deckhouse, the bridge stepped up on it forward with its windows lit and a wing over the deck edge,
    the wheelhouse on that, then mast, funnel, skylights and a searchlight aft."""
    box(p, 38, 54, 122, 186, 16, face=("2", "2", "1"))
    box(p, 39, 53, 120, 144, 24, face=("z", "2", "1"))
    for x in range(40, 53):
        if x % 4 != 2:
            p.put(*p.at(x, 145), "f" if x % 4 == 1 else "d", "glow")
    box(p, 32, 37, 126, 131, 22, face=("1",), top="e", low="w")
    box(p, 42, 51, 121, 131, 30, face=("2", "1"), top="e", lip="r", low="w")
    for x in (43, 45, 47, 49):
        p.put(*p.at(x, 132), "z", "super")
    p.stamp(45, 124, ["nbv", "bGc", "vcc"], "super", 31)
    p.stamp(40, 137, ["ee.ee", "wq.wq"], "super", 24)
    p.stamp(50, 137, ["nb", "vc"], "super", 26)
    for x in range(40, 53):
        p.put(*p.at(x, 152), "v" if x % 3 else "n", "super", 34)
        p.keep[p.at(x, 152)[::-1]] = True
    p.stamp(44, 150, [".nbv.", "nbGvc", ".vcc."], "super", 36)
    funnel(p, 46, 157)
    p.stamp(40, 175, SKYLIGHT, "super", 17)
    p.stamp(40, 181, SKYLIGHT, "super", 17)
    for s in (176, 181):
        p.stamp(52, s, VENT, "super", 18)
    p.stamp(46, 179, [".55.", "5gg3", "4gf2", ".22."], "super", 20)
    p.put(*p.at(47, 180), "g", "glow")
    p.stamp(40, 191, TRACTOR, "super", GALLERY + 3)
    p.stamp(47, 191, REEL, "super", GALLERY + 2)
    p.stamp(44, 117, LOCKER, "super", GALLERY + 2)
    p.stamp(49, 117, LOCKER, "super", GALLERY + 2)


def galleries(p):
    for s in (98, 268):
        p.stamp(-41, s, BOAT, "super", GALLERY + 3)
    p.stamp(38, 286, BOAT, "super", GALLERY + 3)
    for s in (150, 158, 166, 174):
        p.stamp(-40, s, ["O4", "Rw"], "super", GALLERY + 1)
    for s in (72, 250, 312):
        p.stamp(39, s, LOCKER, "super", GALLERY + 2)
    for s in (60, 132, 300):
        p.stamp(-40, s, VENT, "super", GALLERY + 2)
    for s in (210, 232):
        p.stamp(38, s, ["O4", "Rw"], "super", GALLERY + 1)
    x0, x1, s0, s1 = -52, -38, 203, 239
    for x in range(x0, x1 + 1):
        for s in range(s0, s1 + 1):
            px, py = p.at(x, s)
            if not p.weather[py, px] or p.flight[py, px]:
                continue
            rim = not (p.weather[py, px - 1] and p.weather[py - 1, px] and p.weather[py + 1, px])
            p.put(px, py, ("O" if (s - s0 + x) % 4 < 2 else "4") if rim else "b" if (x - x0) % 5 == 2 and (s + x) % 9 else "v", "markings" if rim else "deck")
    p.stamp(-50, 213, FOLDED, "super", GALLERY + 3)
    p.stamp(25, 214, FOLDED, "super", FLAT + 3)
    p.put(*p.at(0, 353), "5", "super", GALLERY + 6)
    p.put(*p.at(0, 354), "3", "super", GALLERY + 6)


def frame():
    p = Plan()
    hull(p)
    flight(p)
    markings(p)
    lift(p)
    wires(p)
    foredeck(p)
    island(p)
    galleries(p)
    lamps(p)
    p.cast()
    return p


def build():
    p = frame()
    sheet = Sheet("world", "homeship", W, H, PAL)
    layers = {name: p.image(name) for name in ORDER if name != "waterline"}
    mask = np.zeros((H, W, 4), np.uint8)
    mask[p.water] = (*PAL["ivory3"], 255)
    layers["waterline"] = mask
    sheet.frame({name: layers[name] for name in ORDER}, 100)
    return [sheet, homeship_crew.sheet(PAL)]
