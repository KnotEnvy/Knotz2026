"""Sector 3's rock and roofs, drawn by hand. Every plane, bed, crack and slate below stands where it was put: nothing here is
scattered or grown. A piece is drawn on its own sheet and laid over its place in the sector, inside the outline the ground already has."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

import aseio
import palette

ART = Path(__file__).resolve().parent.parent
COLOURS = [(f"{r} {i}", c) for r in ("crag", "kelp", "hewn", "forged", "iron", "scorch") for i, c in enumerate(palette.SECTOR3[r])]


class Sheet:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.image = np.zeros((h, w, 4), np.uint8)

    def ink(self, ink):
        return (*palette.rgb(*ink), 255)

    def plane(self, points, ink):
        mask = Image.new("1", (self.w, self.h))
        ImageDraw.Draw(mask).polygon([(x, y) for x, y in points], fill=1, outline=1)
        self.image[np.asarray(mask)] = self.ink(ink)

    def line(self, points, ink, skip=()):
        """A one-pixel line through the points; skip lists the steps along it left unpainted."""
        n = 0
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            steps = max(abs(x1 - x0), abs(y1 - y0))
            for k in range(steps + (points[-1] == (x1, y1))):
                x, y = round(x0 + (x1 - x0) * k / max(steps, 1)), round(y0 + (y1 - y0) * k / max(steps, 1))
                if n not in skip and 0 <= x < self.w and 0 <= y < self.h:
                    self.image[y, x] = self.ink(ink)
                n += 1

    def dots(self, ink, *points):
        for x, y in points:
            if 0 <= x < self.w and 0 <= y < self.h:
                self.image[y, x] = self.ink(ink)

    def rows(self, x, y, ink, *runs):
        """Runs of pixels one under the other: (shift, length) for each row from y down."""
        for k, (shift, long) in enumerate(runs):
            self.image[y + k, max(0, x + shift):x + shift + long] = self.ink(ink)


C = lambda step: ("crag", step)
K = lambda step: ("kelp", step)


def ledge(s, points, ink, shade, skip=(), bare=()):
    """A bed's edge: the tread that takes the light and the hollow under it; bare lists the steps where nothing overhangs."""
    s.line(points, ink, skip)
    s.line([(x, y + 1) for x, y in points], shade, tuple(skip) + tuple(bare))


def headland():
    """The crag on the east shore at the sector's start. One fault runs through it from the summit to the sea: west of it the
    summit stands a step higher and takes the moon, in three blocks parted by the joints at which its edge steps back; east of it
    the rock lies in the scarp's shade. A cliff drops to a terrace, lit on its west lobe and shaded under the summit; the sea
    cliff under that turns one face west. The beds dip east and lie lower east of the fault; the sea has cut a slot where the
    fault meets it. A stack off the west, a boulder at the foot."""
    s = Sheet(90, 274)
    s.plane([(0, 0), (89, 0), (89, 273), (0, 273)], K(1))
    rim = [(40, 103), (46, 100), (52, 101), (57, 98), (61, 97), (66, 94), (72, 90), (80, 90), (89, 85)]
    foot = [(40, 108), (44, 115), (50, 120), (58, 123), (66, 126), (76, 125), (89, 127)]
    brow = [(24, 157), (31, 160), (40, 164), (50, 168), (56, 166), (64, 169), (76, 170), (89, 172)]
    tide = [(24, 178), (27, 184), (28, 192), (32, 199), (40, 203), (50, 202), (58, 205), (66, 208), (74, 213), (82, 216), (89, 220)]
    fault = [(71, 22), (70, 30), (68, 36), (69, 44), (67, 52), (66, 62), (64, 68), (65, 76), (63, 84), (62, 90), (61, 96)]
    # summit
    s.plane([(0, 0), (89, 0)] + rim[::-1] + [(0, 101)], C(3))
    s.plane([(0, 0), (72, 0)] + fault + rim[3::-1] + [(0, 101)], C(4))
    s.plane([(x + 1, y) for x, y in fault] + [(65, 95), (66, 88), (68, 78), (68, 68), (70, 60), (71, 50), (72, 42), (72, 34), (73, 26)], C(2))
    s.line([(x + 1, y) for x, y in fault], C(1))
    s.line([(55, 53), (60, 55), (67, 54)], C(3), skip=(5, 6))
    s.line([(49, 71), (56, 73), (64, 72)], C(3), skip=(9, 10, 11))
    s.line([(67, 26), (65, 29), (62, 33), (62, 36), (59, 38), (56, 42), (55, 46)], C(5), skip=(7, 8))
    s.line([(55, 54), (49, 54), (49, 62)], C(5))
    s.line([(48, 72), (45, 76), (42, 80), (42, 87)], C(5), skip=(4,))
    s.line([(84, 16), (83, 21), (76, 22), (75, 24)], C(4))
    s.plane([(42, 91), (47, 90), (50, 93), (52, 101), (46, 100), (42, 102)], C(3))
    s.line([(70, 63), (76, 65), (82, 64), (89, 67)], C(2), skip=(9, 10))
    s.line([(70, 64), (76, 66), (82, 65), (89, 68)], C(1), skip=(0, 1, 8, 9, 10, 11))
    s.line([(78, 36), (77, 44), (79, 50)], C(2), skip=(6, 7, 8))
    s.line([(58, 60), (57, 66)], C(3))
    s.line([(60, 40), (61, 47)], C(3))
    s.line([(56, 80), (55, 86)], C(3))
    # the step down to the terrace: a thick cap bed, two thinner under it
    s.plane(rim + foot[::-1], C(1))
    s.plane([(40, 103), (46, 100), (52, 101), (53, 121), (50, 120), (44, 115), (40, 108)], C(2))
    s.plane([(40, 103), (46, 100), (52, 101), (53, 107), (47, 105), (41, 106)], C(3))
    s.line(rim[:5], C(5), skip=(3, 4, 12))
    s.line(rim[4:], C(4), skip=(9, 10, 22, 23))
    ledge(s, [(41, 107), (47, 106), (53, 108)], C(4), C(1), skip=(4,), bare=(0, 1, 9, 10, 11))
    ledge(s, [(45, 113), (53, 115)], C(3), C(1), bare=(0, 1))
    ledge(s, [(54, 109), (58, 109)], C(2), C(0))
    ledge(s, [(54, 116), (57, 117)], C(2), C(0), bare=(0,))
    ledge(s, [(60, 105), (66, 105), (72, 106), (78, 107), (84, 107), (89, 108)], C(2), C(0), skip=(15, 16, 17), bare=(0, 1, 2, 9, 10, 22, 23, 24))
    s.rows(67, 105, C(3), (0, 7))
    s.rows(80, 106, C(3), (0, 4))
    ledge(s, [(60, 114), (68, 115), (76, 116), (83, 117), (89, 118)], C(2), C(0), skip=(5, 6, 7, 8, 20, 21), bare=(0, 1, 14, 15, 16, 26, 27, 28))
    s.rows(72, 115, C(3), (0, 5))
    ledge(s, [(70, 121), (78, 122)], C(2), C(0), skip=(4,))
    s.line([(59, 99), (58, 110), (57, 122)], C(0))
    s.line([(77, 91), (77, 96), (78, 106)], C(0), skip=(7, 8))
    s.line(foot[2:], C(0), skip=(10, 11, 12, 25, 26, 27, 28))
    # the terrace
    s.plane([(28, 122), (35, 104), (36, 101), (41, 101)] + foot + brow[::-1] + [(24, 132), (28, 126)], C(3))
    s.plane([(46, 117), (50, 121), (58, 124), (66, 127), (76, 126), (89, 128), (89, 172), (80, 171), (78, 167), (73, 160), (71, 153), (66, 147), (63, 139), (57, 133), (54, 126)], C(2))
    s.plane([(30, 124), (35, 112), (37, 106), (40, 106), (41, 110), (45, 117), (50, 122), (52, 130), (46, 134), (44, 144), (36, 146), (33, 140), (27, 138)], C(4))
    s.line([(35, 112), (37, 106), (40, 106)], C(5))
    s.line([(31, 152), (38, 154), (46, 152), (52, 155), (60, 153)], C(2), skip=(8, 9, 20, 21, 22))
    s.line([(57, 125), (56, 136), (54, 150), (53, 162), (53, 167)], C(1), skip=(13, 14, 15, 28, 29))
    s.line([(70, 134), (72, 144), (71, 152)], C(1), skip=(7, 8, 9))
    s.line([(82, 140), (84, 150), (83, 158)], C(1), skip=(6, 7, 8, 9))
    s.line([(37, 118), (39, 128), (38, 136)], C(3), skip=(8, 9, 10))
    for x, y, w, ink in ((61, 126, 4, 3), (67, 129, 3, 3), (73, 127, 5, 3), (52, 123, 3, 5), (79, 130, 2, 3)):    # fallen blocks under the step
        s.rows(x, y, C(ink), (0, w), (0, w))
        s.rows(x, y + 2, C(0), (1, w))
    # the sea cliff
    s.plane(brow + tide[::-1], C(1))
    s.plane([(24, 157), (31, 160), (40, 164), (41, 176), (40, 188), (41, 203), (32, 199), (28, 192), (27, 184), (24, 178)], C(2))
    s.plane([(24, 157), (31, 160), (40, 164), (41, 168), (32, 166), (24, 165)], C(3))
    s.line(brow[:4], C(5), skip=(5, 6, 7, 17, 18))
    s.line([(56, 166), (64, 169)], C(3))
    s.line([(74, 170), (76, 170), (89, 172)], C(3), skip=(8, 9, 10))
    s.rows(66, 175, C(3), (0, 8), (1, 6))
    ledge(s, [(24, 166), (32, 167), (41, 169)], C(4), C(1), skip=(6, 7), bare=(0, 1, 2, 14, 15, 16, 17))
    ledge(s, [(25, 175), (33, 177), (41, 178)], C(3), C(1), skip=(10, 11, 12), bare=(0, 1, 2, 3))
    s.rows(27, 174, C(4), (0, 5))
    ledge(s, [(28, 187), (34, 188), (41, 189)], C(3), C(1), skip=(3, 4), bare=(9, 10, 11, 12, 13))
    ledge(s, [(33, 195), (41, 196)], C(3), C(0), skip=(4, 5))
    ledge(s, [(42, 178), (50, 179)], C(2), C(0), bare=(6, 7, 8))
    ledge(s, [(42, 189), (50, 190)], C(2), C(0), skip=(3, 4), bare=(0, 1))
    s.rows(44, 188, C(3), (0, 4))
    ledge(s, [(42, 196), (49, 197)], C(2), C(0), skip=(0, 1, 2))
    ledge(s, [(56, 181), (64, 182), (72, 182), (80, 184), (89, 185)], C(2), C(0), skip=(19, 20, 21), bare=(0, 1, 2, 10, 11, 12, 13, 27, 28, 29))
    s.rows(58, 180, C(3), (0, 6))
    s.rows(79, 183, C(3), (0, 6))
    ledge(s, [(56, 191), (66, 192), (76, 194), (89, 195)], C(2), C(0), skip=(6, 7, 8, 9, 24, 25), bare=(0, 1, 15, 16, 17, 18))
    s.rows(68, 192, C(3), (0, 5))
    ledge(s, [(60, 200), (70, 202), (80, 204), (89, 205)], C(2), C(0), skip=(0, 1, 2, 12, 13, 14, 15), bare=(8, 9, 22, 23, 24))
    s.line([(83, 186), (84, 194)], C(0))
    s.line([(63, 170), (63, 181)], C(0), skip=(4, 5))
    s.plane([(52, 169), (54, 168), (55, 190), (56, 204), (49, 203), (51, 190)], C(0))
    # wet rock at the tide, rocks fallen into it
    s.plane([(24, 176), (27, 181), (28, 190), (32, 197), (40, 201), (44, 199), (50, 200), (58, 202), (62, 206), (66, 205), (74, 210), (78, 214), (82, 213), (89, 217)] + tide[::-1], C(0))
    for x, y, w in ((35, 199, 4), (44, 201, 3), (63, 205, 5), (77, 213, 4), (86, 216, 3)):
        s.rows(x, y, C(2), (0, w))
        s.rows(x, y + 1, C(1), (0, w + 1))
    # the stack off the west side
    s.plane([(24, 128), (29, 124), (29, 150), (24, 152)], C(1))
    s.plane([(25, 130), (28, 127), (28, 136), (25, 138)], C(2))
    s.plane([(5, 136), (11, 139), (20, 138), (25, 134), (25, 150), (22, 155), (17, 158), (10, 154), (5, 148)], C(1))
    s.plane([(5, 136), (11, 139), (12, 155), (10, 154), (5, 148)], C(2))
    s.plane([(5, 133), (9, 128), (13, 124), (19, 124), (23, 127), (25, 134), (20, 138), (11, 139), (5, 136)], C(4))
    s.plane([(15, 131), (23, 129), (25, 134), (20, 138), (14, 138)], C(3))
    s.line([(5, 133), (9, 128), (13, 124), (18, 124)], C(5))
    s.line([(5, 136), (11, 139)], C(5), skip=(3,))
    ledge(s, [(5, 143), (11, 145)], C(3), C(1))
    ledge(s, [(13, 146), (20, 145), (24, 143)], C(2), C(0), skip=(4, 5))
    s.line([(16, 139), (16, 145)], C(0))
    s.line([(5, 148), (10, 154), (17, 158), (22, 155), (25, 150)], C(0))
    # the boulder at the foot, on the shelf the sea washes over
    s.plane([(32, 227), (40, 225), (56, 226), (68, 226), (66, 231), (58, 233), (50, 236), (38, 235), (34, 231)], C(1))
    s.plane([(34, 227), (40, 226), (56, 227), (66, 227), (63, 230), (50, 232), (39, 231)], C(2))
    s.plane([(38, 220), (44, 226), (57, 225), (60, 219), (60, 222), (57, 228), (44, 229), (38, 224)], C(1))
    s.plane([(38, 220), (44, 226), (44, 229), (38, 224)], C(2))
    s.plane([(41, 213), (55, 213), (60, 219), (57, 225), (44, 226), (38, 220)], C(3))
    s.plane([(41, 213), (51, 213), (49, 220), (41, 222), (38, 220)], C(4))
    s.line([(41, 213), (49, 213)], C(5))
    s.line([(38, 220), (41, 222)], C(5), skip=(1,))
    s.line([(34, 231), (38, 235), (50, 236), (58, 233), (66, 231)], C(0))
    # weed in the wash: dark under the rock, pale at the tips
    for x, y, w in ((25, 180, 3), (29, 194, 4), (33, 201, 6), (41, 205, 8), (52, 205, 5), (59, 207, 6), (67, 210, 6), (75, 215, 7), (84, 219, 6), (7, 152, 4), (10, 158, 9), (19, 157, 4),
                    (35, 232, 3), (40, 237, 10), (52, 236, 12), (64, 233, 4)):
        s.rows(x, y, K(0), (0, w), (1, w - 2))
    s.dots(K(2), (26, 186), (31, 199), (36, 206), (46, 209), (61, 212), (70, 214), (79, 219), (87, 222), (9, 163), (15, 166), (42, 241), (47, 240), (58, 239), (63, 237), (33, 229), (66, 229))
    return s


F = lambda step: ("forged", step)
H = lambda step: ("hewn", step)
M = lambda step: ("magma", step)
S = lambda step: ("scorch", step)


def dormer(s, x, y):
    """A dormer on a slope that faces south: its little ridge runs back into the roof, its window is lit from inside
    and the light lies on the lead below the sill."""
    s.plane([(x + 3, y), (x + 3, y + 7), (x - 1, y + 10)], F(3))
    s.plane([(x + 3, y), (x + 3, y + 7), (x + 7, y + 10)], F(1))
    s.line([(x + 3, y), (x + 3, y + 7)], F(4))
    s.plane([(x - 1, y + 10), (x + 3, y + 7), (x + 7, y + 10)], H(2))
    s.plane([(x, y + 10), (x + 6, y + 10), (x + 6, y + 16), (x, y + 16)], H(2))
    s.line([(x - 1, y + 10), (x + 3, y + 7)], H(4))
    s.rows(x + 2, y + 11, M(3), (0, 3))
    s.rows(x + 2, y + 12, M(4), (0, 3), (0, 3), (0, 3))
    s.dots(M(5), (x + 3, y + 13))
    s.rows(x + 1, y + 15, H(4), (0, 5))
    s.rows(x, y + 16, H(1), (0, 7))
    s.rows(x, y + 17, H(3), (0, 7), (1, 5))
    s.rows(x + 2, y + 19, F(3), (0, 3))


def hall():
    """The roof of the hall on the west shore: lead, its ridge on the axis that points at the apse over the water. The north
    slope takes the moon, the south slope and the east hip lie in shade. A parapet with its coping and gutter runs round the
    eaves, a pier on each corner; a lantern stands on the ridge and its light falls on the lead under it; two dormers; and
    a hole where the lead has fallen in, the lit room showing between the rafters."""
    s = Sheet(70, 120)
    # slopes, rolls and drips
    s.plane([(0, 44), (44, 44), (59, 108), (0, 108)], F(2))
    s.plane([(0, 17), (59, 17), (44, 43), (0, 43)], F(4))
    s.plane([(59, 17), (59, 108), (44, 43)], F(1))
    for x in (8, 18, 28, 38):
        s.line([(x, 18), (x, 42)], F(3))
    s.line([(48, 18), (48, 35)], F(3))
    s.line([(9, 30), (17, 30)], F(3))
    s.line([(29, 26), (37, 26)], F(3))
    s.line([(39, 33), (46, 33)], F(3))
    for x in (13, 23, 33, 43):
        s.line([(x, 45), (x, 107)], F(3))
    s.line([(53, 84), (53, 107)], F(3))
    for x0, x1, y in ((1, 12, 74), (14, 22, 98), (24, 32, 82), (34, 42, 96), (44, 50, 72), (1, 12, 100), (24, 32, 62)):
        s.line([(x0, y), (x1, y)], F(3))
        s.line([(x0, y + 1), (x1, y + 1)], F(1))
    for x0, x1, y in ((50, 58, 34), (47, 58, 52), (51, 58, 70), (55, 58, 88)):
        s.line([(x0, y), (x1, y)], F(2))
    s.line([(0, 43), (44, 43)], F(5))
    s.line([(0, 44), (44, 44)], F(1))
    s.line([(44, 43), (59, 17)], F(5))
    s.line([(44, 44), (59, 108)], F(3))
    s.line([(45, 44), (59, 104)], F(0), skip=tuple(range(0, 60, 3)))
    # the hole
    s.plane([(44, 87), (47, 84), (52, 86), (52, 90), (54, 94), (52, 100), (48, 102), (45, 99), (45, 95), (42, 92)], F(0))
    s.plane([(45, 89), (51, 88), (52, 95), (51, 99), (47, 100), (46, 94)], S(1))
    s.plane([(47, 91), (50, 91), (50, 96), (48, 97)], S(2))
    s.dots(S(3), (49, 93), (48, 95))
    s.line([(46, 85), (46, 100)], F(1))
    s.line([(50, 86), (50, 101)], F(1))
    s.line([(44, 93), (53, 93)], F(1), skip=(2, 6))
    s.dots(F(3), (43, 87), (53, 89), (53, 101), (44, 100), (41, 92), (48, 83))
    s.dots(F(4), (49, 103), (55, 96), (46, 104))
    # the lantern on the ridge
    s.plane([(33, 40), (41, 50), (41, 60), (33, 52)], F(1))
    s.plane([(20, 36), (32, 36), (32, 50), (20, 50)], H(2))
    s.line([(20, 36), (20, 50)], H(3))
    s.line([(32, 37), (32, 50)], H(1))
    s.line([(20, 50), (32, 50)], H(1))
    for x in (22, 27):
        s.rows(x + 1, 39, M(3), (0, 2))
        s.rows(x, 40, M(4), (0, 4), (0, 4), (0, 4), (0, 4), (0, 4), (0, 4))
        s.rows(x, 46, M(2), (0, 4))
        s.line([(x + 1, 41), (x + 1, 44)], M(5))
    s.plane([(20, 26), (20, 36), (26, 22)], F(5))
    s.plane([(32, 26), (32, 36), (26, 22)], F(2))
    s.plane([(20, 36), (32, 36), (26, 22)], F(3))
    s.line([(20, 36), (26, 22)], F(5))
    s.line([(32, 36), (26, 22)], F(1))
    s.line([(19, 36), (33, 36)], H(4))
    s.dots(("crag", 6), (26, 21), (26, 20))
    s.rows(15, 51, F(3), (0, 8), (0, 8), (0, 8), (0, 8), (1, 7), (1, 7), (3, 5))
    s.rows(24, 51, F(3), (0, 9), (0, 9), (0, 9), (0, 9), (0, 9), (0, 9), (0, 8), (0, 8), (0, 6), (1, 4))
    s.rows(34, 51, F(3), (0, 3), (0, 2), (0, 1))
    s.rows(18, 51, H(3), (0, 5), (1, 4), (2, 3))
    s.rows(24, 51, H(3), (0, 8), (0, 8), (0, 7), (0, 6), (1, 4))
    s.rows(21, 51, H(4), (0, 2))
    s.rows(24, 51, H(4), (0, 7), (1, 5))
    s.line([(23, 51), (23, 60)], S(3), skip=(4, 7, 9))
    s.line([(33, 51), (33, 55)], S(2), skip=(3,))
    s.dots(S(4), (23, 51), (23, 52))
    dormer(s, 35, 58)
    dormer(s, 15, 76)
    # parapet: coping, the face under it, the gutter behind; a stretch of the south side has gone over the edge
    s.plane([(0, 11), (63, 11), (63, 13), (0, 13)], H(4))
    s.line([(0, 11), (58, 11)], H(5), skip=(14, 15, 16, 30, 44, 45))
    s.plane([(0, 14), (59, 14), (59, 15), (0, 15)], H(2))
    s.line([(0, 16), (59, 16)], F(0))
    s.plane([(61, 11), (63, 11), (63, 113), (61, 113)], H(4))
    s.line([(60, 16), (60, 108)], F(0))
    s.dots(H(2), *[(x, y) for y in (22, 33, 41, 53, 62, 74, 83, 95) for x in (61, 62, 63)])
    s.dots(H(2), *[(x, y) for x in (9, 21, 30, 42, 51) for y in (12, 13)])
    s.line([(0, 108), (59, 108)], F(0))
    s.plane([(0, 109), (63, 109), (63, 111), (0, 111)], H(4))
    s.line([(0, 109), (58, 109)], H(5), skip=(10, 11, 40, 41, 42, 52))
    s.dots(H(2), *[(x, y) for x in (12, 37, 46, 55) for y in (110, 111)])
    s.plane([(0, 112), (63, 112), (63, 114), (0, 114)], H(2))
    s.line([(0, 115), (63, 115)], H(0))
    s.plane([(24, 109), (31, 109), (30, 113), (25, 113)], H(1))
    s.plane([(25, 109), (30, 109), (29, 111), (26, 111)], F(0))
    s.dots(H(3), (23, 110), (32, 111), (27, 112), (29, 114))
    s.dots(H(4), (26, 107), (30, 106), (31, 107))
    for y in (8, 105):
        s.plane([(59, y), (65, y), (65, y + 6), (59, y + 6)], H(4))
        s.line([(59, y + 6), (59, y), (65, y)], H(5))
        s.plane([(59, y + 7), (65, y + 7), (65, y + 10), (59, y + 10)], H(2))
        s.line([(59, y + 11), (65, y + 11)], H(0))
        s.rows(61, y + 2, H(5), (0, 3), (0, 3))
        s.dots(H(6), (61, y + 2))
        s.dots(H(3), (63, y + 3), (62, y + 4), (63, y + 4))
    return s


# name: drawing, left edge, and how far north of the sector's start its top row lies
PIECES = {"crag_headland": (headland, 196, 634), "hall_roof": (hall, 0, 3816)}


def write():
    for name, (draw, *_) in PIECES.items():
        s = draw()
        aseio.write(ART / f"ground/{name}.aseprite", (s.w, s.h), [("ground", [s.image])], [100], (), (), COLOURS)


def lay(ground, top):
    """The hand-drawn pieces over the sector's ground, inside the outline it has."""
    for name, (_, x, north) in PIECES.items():
        piece = aseio.read(ART / f"ground/{name}.aseprite", "ground")[0]
        h, w = piece.shape[:2]
        under = ground[top - north:top - north + h, x:x + w]
        on = (piece[..., 3] > 0) & (under[..., 3] > 0)
        under[on] = piece[on]
    return ground

