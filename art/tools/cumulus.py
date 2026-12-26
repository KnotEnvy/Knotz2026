"""Sector 5's cloud placed by hand, seen from above and from the south: a deck with rifts in it down to the sea, banks
standing on it and great masses heaped up out of it, and under the rifts a far sheet of banks. Light comes low from the
upper left. Every heap is drawn once with its own light, half-tone and shadow; a mass is several of them overlapping,
the far ones first, with the deep folds between them drawn in."""
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy import ndimage

sys.path.append(str(Path(__file__).resolve().parent / "ui"))
from stroke import Tones  # noqa: E402

WIDE, TALL, EDGE = 304, 530, 64
SHELF, WALL, FOLD = 16, 8, -1
LEVELS = {"A": ((3, 4, 6), 78), "B": ((2, 4, 5), 64), "C": ((2, 3, 4), 54), "d": ((2, 3, 4), 38), "e": ((1, 2, 3), 30)}

HEAPS = {
    "dome": ([(6, 70, 3), (2, 56, 4), (5, 42, -1), (8, 36, 4), (14, 22, 5), (26, 12, -1), (30, 9, 4), (44, 3, 5), (60, 5, -1), (64, 7, 4), (78, 14, 4), (88, 24, -1), (90, 28, 4),
              (95, 44, 3), (92, 58, -1), (90, 62, 3), (80, 76, 2), (62, 81, -1), (58, 83, 2), (34, 84, 2), (18, 78, 1)],
             (10, [(72, 16, 3), (66, 30, -2), (60, 34, 5), (46, 50, -2), (40, 50, 4), (26, 64, -2), (20, 62, 3), (10, 74, 0)]),
             (11, [(84, 28, 3), (80, 44, -2), (74, 48, 4), (62, 62, -2), (56, 62, 3), (40, 74, 2), (24, 80, 0)]),
             (3, 9, [(56, 14, 2), (46, 13, -1), (40, 20, 3), (30, 24, -1), (26, 22, 2), (18, 34, 2), (14, 42, 0)]), 70),
    "head": ([(5, 48, 2), (2, 36, 4), (6, 24, -1), (9, 19, 4), (18, 8, 4), (30, 3, -1), (34, 3, 4), (48, 6, 4), (58, 14, -1), (60, 18, 3), (64, 32, 3), (60, 44, -1), (58, 48, 2), (46, 56, 1), (28, 57, 1), (14, 54, 2)],
             (7, [(44, 10, 3), (40, 22, -2), (34, 24, 4), (22, 38, -2), (18, 36, 3), (8, 48, 0)]),
             (8, [(56, 20, 3), (52, 32, -2), (46, 34, 4), (32, 48, 2), (16, 54, 0)]),
             (3, 7, [(30, 10, 2), (22, 14, -1), (18, 13, 2), (13, 24, 0)]), 48),
    "knob": ([(4, 30, 2), (2, 20, 3), (6, 10, 3), (14, 3, -1), (17, 3, 3), (28, 4, 3), (37, 12, 2), (40, 24, 2), (34, 34, 1), (18, 37, 1), (8, 35, 1)],
             (5, [(26, 8, 2), (22, 18, -1), (18, 18, 3), (8, 30, 0)]), (6, [(34, 14, 2), (30, 24, 3), (18, 34, 1), (8, 35, 0)]), None, 31),
    "shoulder": ([(4, 44, 2), (2, 32, 3), (8, 22, -1), (12, 16, 4), (24, 6, 4), (38, 5, -1), (42, 8, 3), (52, 12, -1), (56, 9, 4), (70, 4, 4), (84, 8, -1), (88, 11, 3), (100, 18, -1),
                  (102, 22, 3), (108, 36, 2), (104, 46, -1), (100, 49, 2), (80, 55, 1), (40, 55, 0), (16, 52, 1)],
                 (10, [(80, 12, 3), (74, 24, -2), (66, 24, 4), (52, 36, -2), (46, 30, 4), (30, 40, -2), (24, 38, 3), (10, 46, 0)]),
                 (12, [(98, 24, 3), (92, 36, -2), (84, 38, 4), (66, 48, -1), (58, 46, 3), (40, 52, 2), (18, 52, 0)]), None, 46),
    "billow": ([(4, 36, 2), (2, 26, 3), (10, 16, -1), (14, 12, 4), (30, 5, 3), (46, 6, -1), (50, 4, 4), (68, 3, 3), (82, 8, -1), (86, 6, 3), (100, 10, 3), (110, 18, -1), (112, 22, 3),
                (116, 34, 2), (108, 43, 1), (70, 45, 0), (30, 45, 0), (12, 43, 1)],
               (9, [(78, 14, 3), (70, 22, -2), (62, 20, 4), (46, 30, -2), (38, 26, 4), (22, 36, -1), (16, 34, 2), (8, 40, 0)]),
               (11, [(106, 22, 3), (98, 32, -2), (88, 32, 4), (70, 40, -1), (60, 38, 3), (40, 44, 1), (14, 43, 0)]), None, 38),
    "twin": ([(5, 50, 2), (2, 38, 3), (7, 28, -1), (10, 22, 4), (20, 12, 4), (32, 10, -1), (36, 6, 4), (50, 3, 4), (64, 8, 3), (74, 16, -1), (76, 20, 3), (81, 34, 3), (78, 48, -1),
              (76, 52, 2), (62, 60, 1), (40, 61, 1), (16, 58, 2)],
             (8, [(60, 12, 3), (54, 24, -2), (48, 26, 4), (36, 38, -2), (30, 34, 4), (18, 46, -1), (14, 44, 2), (8, 52, 0)]),
             (9, [(72, 22, 3), (68, 36, -2), (60, 38, 4), (46, 52, 2), (22, 58, 0)]),
             (5, 8, [(48, 9, 1), (42, 16, -1), (38, 14, 2), (34, 16, 0)]), 52),
    "swell": ([(4, 28, 2), (2, 20, 3), (12, 10, -1), (16, 8, 3), (36, 3, 3), (58, 4, -1), (62, 3, 3), (84, 5, 3), (104, 10, 2), (122, 18, 2), (127, 26, 1), (110, 31, 0), (60, 32, 0), (20, 31, 1)],
              (9, [(96, 14, 2), (82, 12, -1), (70, 16, 3), (54, 12, -1), (42, 18, 3), (26, 14, -1), (18, 22, 2), (8, 28, 0)]),
              (10, [(116, 24, 1), (96, 22, -1), (84, 26, 2), (60, 22, -1), (44, 28, 2), (22, 30, 0)]), None, 29),
    "bud": ([(3, 18, 2), (2, 10, 3), (8, 3, 3), (18, 3, 2), (25, 10, 2), (24, 19, 1), (13, 23, 1)], (3, [(14, 6, 2), (12, 12, -1), (7, 17, 0)]), (4, [(21, 10, 2), (16, 18, 1), (8, 21, 0)]),
            None, 19),
}

RIFTS = [
    dict(north=[(118, 34, 0), (134, 24, -3), (156, 28, 2), (170, 18, -3), (190, 24, -2), (204, 36, 0)],
         east=[(210, 52, -3), (204, 70, 2), (212, 88, -4), (202, 106, -2), (194, 122, 0), (198, 134, -2)],
         south=[(184, 146, -3), (164, 152, 2), (146, 144, -2)],
         west=[(130, 136, -3), (120, 118, 2), (112, 100, -4), (118, 80, -3), (108, 62, 2), (112, 46, -2)]),
    dict(north=[(110, 200, 0), (128, 190, -3), (152, 196, 2), (172, 186, -4), (198, 192, -2), (214, 204, 0)],
         east=[(224, 222, -4), (230, 244, 2), (220, 262, -4), (226, 284, -3), (214, 302, 2), (204, 318, -3), (190, 332, 0)],
         south=[(174, 342, -3), (152, 346, 2), (132, 338, -2)],
         west=[(118, 326, -3), (122, 308, 2), (104, 296, -4), (96, 274, -3), (102, 254, 2), (92, 236, -4), (98, 216, -2)]),
    dict(north=[(130, 384, 0), (148, 374, -3), (172, 380, 2), (190, 370, -3), (212, 378, 0)],
         east=[(226, 392, -4), (232, 414, 2), (222, 432, -4), (230, 452, -3), (218, 472, 2), (208, 488, -2)],
         south=[(192, 498, -3), (172, 504, 2), (154, 498, -2)],
         west=[(140, 486, -3), (144, 468, 2), (126, 456, -4), (118, 436, -3), (124, 416, 2), (116, 400, -2)]),
]
COAST = [(-64, 522, 0), (-30, 516, -3), (0, 524, -3), (36, 518, 2), (70, 526, -3), (104, 520, -3), (140, 527, 2), (176, 522, -3), (212, 527, -3), (246, 520, 2), (282, 526, -3), (320, 518, -3), (368, 524, 0)]
STANDING = [
    ("shoulder", 4, -4, "d"), ("head", 76, -8, "e"), ("swell", -30, 36, "d", "l"), ("billow", 96, -22, "d"),
    ("dome", 8, 62, "A", "g"), ("head", 66, 88, "B"), ("twin", -42, 100, "A"), ("shoulder", -16, 130, "A", "f"), ("head", 34, 146, "A", "f"), ("knob", 84, 154, "C"),
    ("dome", -42, 178, "B", "f"), ("twin", 28, 190, "A", "f"), ("knob", 86, 212, "C"), ("bud", 106, 196, "C"), ("billow", -6, 238, "d", "l"),
    ("swell", 10, 290, "d"), ("head", -10, 306, "d"), ("shoulder", 34, 322, "d", "l"), ("swell", -50, 356, "e"),
    ("twin", -6, 404, "B"), ("dome", -30, 418, "A"), ("shoulder", 40, 428, "A", "f"), ("head", 0, 452, "A", "f"), ("knob", 70, 468, "C"), ("billow", 50, 484, "d", "l"),
    ("billow", 106, 150, "d"), ("swell", 100, 346, "d"), ("bud", 170, 342, "e"), ("swell", 112, 494, "d"),
    ("swell", 196, 0, "d"), ("head", 270, 14, "e"), ("billow", 214, 40, "d"), ("knob", 266, 96, "d"), ("swell", 204, 150, "e"),
    ("dome", 208, 196, "A", "g"), ("head", 268, 222, "C"), ("shoulder", 198, 246, "A", "f"), ("twin", 240, 268, "B", "f"), ("knob", 206, 292, "A", "f"), ("bud", 194, 282, "C"),
    ("billow", 212, 316, "d", "l"),
    ("swell", 200, 356, "d"), ("head", 262, 362, "e"), ("shoulder", 216, 384, "d"), ("knob", 204, 410, "d"),
    ("twin", 226, 428, "B", "g"), ("dome", 250, 436, "B"), ("shoulder", 214, 466, "A", "f"), ("head", 268, 462, "C"),
]
COLLAR = [("knob", -2, -30, "C"), ("head", -38, -26, "B"), ("bud", 10, 6, "B")]
WISPS = [
    ([(4, 22, 0, 0), (10, 14, 3, 3), (22, 9, 4, 4), (36, 10, -1, 3), (40, 7, 4, 4), (56, 6, 3, 4), (68, 11, -1, 3), (72, 10, 3, 3), (86, 12, 2, 3), (96, 17, -1, 2), (100, 16, 2, 2), (112, 18, 1, 2),
      (121, 22, 0, 0)],
     [(108, 24, 0), (98, 25, -1), (90, 23, 0), (78, 26, 0), (66, 25, -2), (58, 27, 0), (44, 26, 0), (36, 29, 1), (22, 27, 0), (12, 26, 1)]),
    ([(6, 20, 0, 0), (14, 13, 3, 3), (28, 10, 3, 4), (40, 12, -1, 3), (44, 9, 3, 4), (58, 8, 3, 4), (72, 12, -2, 2), (80, 14, 2, 2), (94, 12, 3, 3), (106, 15, 2, 2), (118, 20, 0, 0)],
     [(110, 23, 0), (98, 22, -1), (86, 24, 0), (76, 22, -1), (64, 25, 0), (50, 24, -1), (40, 27, 0), (26, 25, -1), (14, 24, 0)]),
]

RIDGE = [(14, 105, 0), (11, 97, 2), (20, 91, 3), (30, 90, -1), (32, 88, 2), (38, 80, 4), (50, 72, -1), (54, 66, 4), (64, 52, 5), (78, 40, -1), (82, 36, 4), (96, 26, 5), (114, 28, 3),
         (124, 38, -1), (128, 42, 3), (140, 46, 3), (148, 58, -1), (154, 60, 3), (166, 54, 4), (182, 52, 3), (192, 60, -1), (198, 64, 2), (212, 66, 3), (226, 72, 2), (236, 82, -1),
         (244, 84, 2), (256, 86, -1), (262, 90, 1), (278, 87, 0), (266, 96, -1), (250, 100, 0), (232, 102, 0), (214, 106, 1), (196, 103, 0), (150, 105, 0), (120, 104, 0), (96, 108, 1),
         (70, 105, 0), (40, 107, 0), (22, 107, 0)]
RIDGE_LIGHT = [RIDGE[1:13] + [(120, 40, 2), (112, 50, -1), (108, 48, 3), (100, 62, -1), (94, 60, 3), (84, 74, -1), (78, 72, 2), (68, 84, -1), (62, 82, 2), (52, 94, 0), (36, 99, 0), (18, 102, 0)],
               RIDGE[16:20] + [(188, 66, 2), (178, 70, -1), (172, 68, 2), (162, 78, -1), (154, 76, 2), (146, 70, 0)], RIDGE[21:25] + [(230, 84, 1), (218, 82, -1), (210, 84, 1), (200, 76, 0)]]
RIDGE_CREST = [[(64, 52, 5), (78, 40, -1), (82, 36, 4), (96, 26, 5), (112, 28, 0), (106, 36, 2), (96, 36, -1), (90, 44, 2), (80, 48, -1), (74, 56, 1), (68, 60, 0)],
               [(154, 60, 3), (166, 54, 4), (180, 52, 0), (174, 58, 1), (164, 60, -1), (158, 64, 0)]]
RIDGE_DEEP = [[(40, 109, 0), (70, 101, 1), (110, 99, 0), (150, 98, 1), (200, 98, 0), (240, 95, 0), (278, 87, 0), (278, 110, 0)],
              [(128, 44, 0), (138, 48, 0), (146, 58, 0), (144, 68, 0), (134, 74, -1), (128, 62, 0)]]


@lru_cache(None)
def heap(kind):
    """One heap on a canvas of its own: where it is, its light, its half-tone and light together, the plane the last light takes, and how it swells."""
    outline, (lit, turn), (dim, turned), glow, _ = HEAPS[kind]
    t = Tones(max(x for x, _, _ in outline) + 8, max(y for _, y, _ in outline) + 6)
    body = t.mass(0, outline)
    half = t.mass(1, outline[:dim] + turned, body)
    light = t.mass(2, outline[:lit] + turn, body)
    rose = t.mass(3, outline[glow[0]:glow[1]] + glow[2], body) if glow else np.zeros_like(body)
    return body, light, (half | light) & body, rose, np.minimum(1, ndimage.distance_transform_edt(body) / 11)


def lifted(mask, dx, dy):
    """The mask and all of it up to that far toward the light."""
    out = mask.copy()
    for k in range(1, max(dx, dy) + 1):
        x, y = round(k * dx / max(dx, dy)), round(k * dy / max(dx, dy))
        out[:mask.shape[0] - y, :mask.shape[1] - x] |= mask[y:, x:]
    return out


class Deck:
    """The picture as it grows: tone, height and where the rose lies."""

    def __init__(self, wide, tall):
        self.tone, self.high, self.rose = np.full((tall, wide + 2 * EDGE), -1), np.zeros((tall, wide + 2 * EDGE)), np.zeros((tall, wide + 2 * EDGE), bool)

    def window(self, mask, x, y):
        rows, cols = slice(max(0, y), min(self.tone.shape[0], y + mask.shape[0])), slice(max(0, x + EDGE), min(self.tone.shape[1], x + EDGE + mask.shape[1]))
        return (rows, cols), (slice(rows.start - y, rows.stop - y), slice(cols.start - x - EDGE, cols.stop - x - EDGE))

    def put(self, kind, x, y, level, marks=""):
        """Stand a heap on what is there. Its shadow falls on the flat cloud beyond it; the heap behind keeps a seam along it, and a deep
        fold where asked ("f"); "l" stands it on a level foot, "g" gives its summit the last light."""
        body, light, half, rose, swell = heap(kind)
        (dark, mid, lit), top = LEVELS[level]
        if "l" in marks:
            body = body & (np.arange(body.shape[0])[:, None] < HEAPS[kind][4])
        far = 11 if top > 50 else 7
        there, part = self.window(body, x + far, y + far - 2)
        flat = body[part] & (self.high[there] <= SHELF) & (self.tone[there] >= 3)
        self.tone[there][flat] = 2
        there, part = self.window(body, x, y)
        on, behind = body[part], self.high[there] > SHELF
        seam = lifted(body, 2, 2)[part] & ~on & behind
        self.tone[there][seam] = np.minimum(self.tone[there][seam], dark)
        if "f" in marks:
            fold = lifted(body, 5, 6)[part] & ~on & behind
            self.tone[there][fold], self.high[there][fold], self.rose[there][fold] = 1, FOLD, False
        self.tone[there][on] = np.where(light[part], lit, np.where(half[part], mid, dark))[on]
        self.high[there][on] = (top * (.6 + .4 * swell[part]))[on]
        self.rose[there][on] = False
        if "g" in marks:
            self.tone[there][on & light[part]], self.rose[there][on & light[part]] = 6, True
            self.tone[there][on & rose[part]] = 7
        if "l" in marks:
            foot = np.zeros_like(body)
            foot[HEAPS[kind][4] - 2:] = body[HEAPS[kind][4] - 2:]
            self.tone[there][foot[part]] = dark - 1


def shelf(deck):
    """The flat deck: whole but for the rifts and the open sea south of its coast, with the wall of the sheet under each far rim and light on the rims that face it."""
    t = Tones(deck.tone.shape[1], deck.tone.shape[0], EDGE)
    t.step[:] = 3
    for rift in RIFTS:
        hole = t.mass(-1, rift["north"] + rift["east"] + rift["south"] + rift["west"])
        t.cap(4, rift["south"] + rift["west"][:1], (0, 1), ~hole, [3] * (len(rift["south"]) + 1))
        t.cap(4, rift["east"], (1, .2), ~hole, [0] + [3] * (len(rift["east"]) - 2) + [0])
        t.cap(2, rift["west"], (-1, -.2), ~hole, [0] + [2] * (len(rift["west"]) - 2) + [0])
        wall = t.cap(1, rift["west"][-1:] + rift["north"] + rift["east"][:1], (0, 1), hole, [0] + [WALL] * len(rift["north"]) + [0])
        deck.high[wall] = WALL
    sea = t.mass(-1, COAST + [(deck.tone.shape[1] - EDGE, deck.tone.shape[0] + 8, 0), (-EDGE, deck.tone.shape[0] + 8, 0)])
    deck.high[t.cap(1, COAST, (0, 1), sea, [WALL] * len(COAST))] = WALL
    deck.tone[:] = t.step
    deck.high[:] = np.where(t.step >= 0, np.where(deck.high == WALL, WALL, SHELF), 0)


def scene():
    """One stretch of the deck, 304 by 530: tone, height, and where the last light lies. The far heaps go down first."""
    deck = Deck(WIDE, TALL)
    shelf(deck)
    for kind, x, y, *rest in sorted(STANDING, key=lambda one: one[2] + HEAPS[one[0]][4]):
        deck.put(kind, x, y, *rest)
    keep = slice(EDGE, EDGE + WIDE)
    return deck.tone[:, keep], deck.high[:, keep], deck.rose[:, keep]


def collar(size, foot):
    """Cloud heaped round the foot of something that stands in the deck, seen in front of it."""
    deck = Deck(*size)
    for kind, x, y, level in COLLAR:
        deck.put(kind, foot[0] + x, foot[1] + y, level)
    return deck.tone[:, EDGE:EDGE + size[0]]


def wisp(kind, frame, frames=6, size=(125, 39)):
    """Cloud torn off and carried: a lobed head thinning into two tails down wind, which rise and fall. A lit back and an under side, no more."""
    back, under = WISPS[kind]
    turn = 2 * np.pi * frame / frames
    blown = lambda points: [(x, y + 1.6 * (x / size[0]) ** 2 * np.sin(turn + y * .3), swell) for x, y, swell, *_ in points]
    t = Tones(*size)
    body = t.mass(3, blown(back) + blown(under))
    t.cap(4, blown(back), (.2, 1), body, [depth for *_, depth in back])
    return t.step


def bank():
    """A bank of the far sheet: a ridge of heads on one level foot. Tones 0 to 3."""
    t = Tones(280, 112)
    body = t.mass(1, RIDGE)
    for deep in RIDGE_DEEP:
        t.mass(0, deep, body)
    for light in RIDGE_LIGHT:
        t.mass(2, light, body)
    for crest in RIDGE_CREST:
        t.mass(3, crest, body)
    return t.step


def middle():
    """The far sheet, 320 by 960, seen through the rifts: tones, and where there is cloud."""
    ridge = bank()
    out = np.full((960, 320), -1)
    for left, top in ((20, 60), (190, 300), (90, 540), (240, 780)):
        rows, cols = np.ix_((np.arange(ridge.shape[0]) + top) % 960, (np.arange(ridge.shape[1]) + left) % 320)
        out[rows, cols] = np.where(ridge >= 0, ridge, out[rows, cols])
    return out, out >= 0
