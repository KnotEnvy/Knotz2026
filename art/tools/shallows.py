"""Sector 1, the reef lanes at first light, painted whole.

Up the route: a broken atoll, Pearl Bank drying on the west with the coral wall across the lane from it, the ORION STAR on her reef,
The Needles, Lantern Cay with its village and its light, then the outer reef where VESPER waits: the picket's old forts,
her cruiser on the bottom, a blue hole and two cays nobody has named.
"""
from functools import lru_cache

import numpy as np
from scipy import ndimage

import aseio
import castaways
import crown as warships
import flats
import flora
import harbour
import offing
import palette
import sea
import stage
import structures
from chart import EDGE, SUN, Chart, curve
from palette import ART

COLOURS = [(f"{r} {i}", c) for r, cols in palette.SECTOR1.items() for i, c in enumerate(cols)]

LENGTH, LOOP = 4140, [4140, 6060]


def wall(c, shape, top, steep=5, lee=26, ragged=7):
    """A shelf: broken face where the swell strikes, a long easy slope behind."""
    d = c.distance(c.mask(shape))
    face, *_ = c.facing(d, 14)
    c.turn += 37
    d = d + (np.roll(c.rough, c.turn, 1) - .5) * ragged * 2.6
    run = np.where(face > 0, steep + (lee * .4) * (1 - face), steep + lee * np.clip(-face * 1.5, .25, 1))
    fall = np.clip(1 - np.maximum(d, 0) / run, 0, 1)
    c.raise_to(top * fall ** 1.5)
    return d


class Shallows(Chart):
    def __init__(self):
        super().__init__(LOOP, seed=71)
        self.reefs, self.coasts, self.flats, self.pits, self.turn = [], [], [], [], 0
        self.rough = self.fractal(26, 3)

    # the sea floor
    def shelf(self, shape, top, **kw):
        d = wall(self, shape, top, **kw)
        self.reefs.append((d, top))
        return d

    def cut(self, points, wide, to=40, soft=9):
        """A channel the tide has scoured."""
        d = np.full(self.shape, 999.0)
        for p, _ in self.echoes(points):
            q = curve(p, False, 14)
            m = np.ones(self.shape, bool)
            col, row = self.at(q[:, 0], q[:, 1])
            for x, y in zip(col, row):
                r, k = int(y), int(x)
                if 0 <= r < self.h and 0 <= k < self.w:
                    m[r, k] = False
            d = np.minimum(d, ndimage.distance_transform_edt(m))
        d = d - wide + (self.noise(17) - .5) * 9
        self.depth = np.where(d < soft, np.minimum(self.depth, to + (self.depth - to).clip(0) * np.clip(d / soft, 0, 1)), self.depth)
        return d

    def coast(self, shape, sandy=.35, ragged=6):
        """Dry land. sandy: how far round from the lee the beach reaches, -1 none, 1 all round."""
        d = self.distance(self.mask(shape))
        face, gx, gy = self.facing(d, 10)
        rock = np.clip((face - sandy) * 4 + (self.fractal(34, 2) - .5) * 2.4, 0, 1)
        d = d + (self.fractal(22, 3) - .5) * ragged * 2.2 + (self.fractal(6, 2) - .5) * (2 + 8 * rock)
        dry = d < 0
        self.land |= dry
        self.coasts.append((d, rock))
        return d, rock


def picture(model, size, foot=None, **turn):
    return structures.show(model, size, foot=foot, **turn).image()


def hole(c, x, y, r):
    """A blue hole: the roof of a cave fallen in, sixty fathoms straight down through the shelf."""
    for dy in (0, -c.span):
        wide = np.hypot(c.x - x, (c.y - y - dy) * 1.06) + (c.fractal(16, 2) - .5) * 13
        c.raise_to(np.clip(1 - np.maximum(wide - r - 14, 0) / 26, 0, 1) ** .8 * 212)
        c.depth = np.where(wide < r + 3, 128, c.depth)
        c.depth = np.where(wide < r - 1, 44 - np.clip((r - 1 - wide) / 6, 0, 1) * 44, c.depth)
        c.pits.append(wide - r)


def faro(c, x, y, r):
    """A ring of coral a fathom down, standing alone in deep water with a pool of its own inside."""
    a = np.arange(14) * 2 * np.pi / 14
    c.shelf([(x + np.cos(t) * r * (1 + .1 * np.sin(3 * t + x)), y + np.sin(t) * r * 1.16 * (1 + .08 * np.sin(2 * t + y))) for t in a], 150, steep=6, lee=22, ragged=7)
    inner = np.hypot(c.x - x + 2, (c.y - y) / 1.16) + (c.fractal(13, 2) - .5) * 11
    c.depth = np.where(inner < r * .72, np.minimum(c.depth, 74 + 60 * np.clip((inner - r * .5) / (r * .22), 0, 1)), c.depth)


def lay_floor(c):
    # atoll: one broken ring, high on the weather side, a pass to the east and sand spilled out of it
    c.shelf([(-40, 640), (30, 628), (84, 582), (116, 510), (126, 420), (118, 330), (92, 240), (52, 176), (-6, 142), (-40, 140)], 176, steep=6, lee=34)
    c.shelf([(100, 470), (150, 420), (168, 340), (158, 262), (118, 214), (90, 260)], 66, steep=16, lee=40, ragged=13)
    c.flats.append(c.shelf([(98, 344), (130, 352), (152, 326), (148, 288), (118, 270), (92, 292)], 196, steep=14, lee=26, ragged=10))
    # Pearl Bank: a whole bay of sand that dries, long lee tail
    c.shelf([(-40, 1650), (40, 1668), (104, 1610), (140, 1500), (146, 1350), (134, 1190), (112, 1050), (92, 930), (60, 830), (-40, 800)], 96, steep=10, lee=46, ragged=12)
    c.flats.append(c.shelf([(-40, 1606), (36, 1612), (88, 1562), (116, 1470), (120, 1340), (106, 1200), (90, 1080), (70, 960), (36, 880), (-40, 850)], 206, steep=7, lee=40, ragged=9))
    # the coral wall across the lane
    c.shelf([(300, 1480), (238, 1470), (206, 1400), (196, 1290), (206, 1160), (194, 1040), (212, 900), (250, 800), (300, 780)], 168, steep=5, lee=60, ragged=8)
    c.shelf([(300, 1540), (214, 1524), (174, 1420), (168, 1270), (176, 1120), (166, 1000), (186, 860), (240, 740), (300, 720)], 48, steep=12, lee=60, ragged=15)
    # ORION's reef
    c.shelf([(-40, 2230), (26, 2214), (70, 2130), (94, 2010), (84, 1890), (96, 1800), (62, 1716), (10, 1676), (-40, 1690)], 158, steep=5, lee=30, ragged=9)
    c.shelf([(-40, 2290), (50, 2270), (108, 2150), (128, 1990), (124, 1800), (90, 1690), (-40, 1640)], 46, steep=14, lee=40, ragged=16)
    # The Needles stand on a drowned plateau
    c.shelf([(300, 2820), (236, 2800), (188, 2700), (170, 2540), (160, 2360), (172, 2180), (160, 2020), (190, 1880), (244, 1810), (300, 1800)], 74, steep=9, lee=50, ragged=18)
    c.shelf([(300, 2500), (246, 2510), (206, 2440), (196, 2330), (218, 2240), (300, 2200)], 160, steep=8, lee=30, ragged=9)
    # Lantern Cay
    c.shelf([(-40, 3800), (44, 3796), (112, 3736), (146, 3630), (150, 3500), (138, 3380), (128, 3270), (130, 3160), (146, 3040), (156, 2900), (150, 2740), (134, 2590), (124, 2450),
             (84, 2396), (20, 2390), (-40, 2420)], 164, steep=6, lee=30, ragged=9)
    c.shelf([(-40, 3880), (70, 3870), (150, 3780), (184, 3640), (176, 3440), (160, 3240), (182, 3020), (192, 2860), (176, 2640), (160, 2440), (110, 2330), (-40, 2330)], 46, steep=14, lee=44, ragged=16)
    # the bar and the last key
    c.shelf([(176, 3420), (214, 3432), (262, 3394), (300, 3380), (300, 3230), (250, 3226), (206, 3262), (178, 3330)], 150, steep=5, lee=40, ragged=10)
    c.shelf([(300, 3940), (240, 3936), (200, 3866), (190, 3760), (206, 3640), (244, 3560), (300, 3540)], 160, steep=6, lee=34, ragged=9)
    c.shelf([(300, 4010), (220, 3990), (170, 3870), (160, 3720), (180, 3560), (230, 3480), (300, 3460)], 44, steep=16, lee=40, ragged=15)
    # outer reef, both sides of the deep where the flagship lies
    west = [(-40, 4120), (34, 4140), (58, 4240), (46, 4370), (66, 4500), (40, 4610), (-40, 4650)]
    c.shelf(west, 164, steep=5, lee=30, ragged=9)
    c.shelf([(-40, 4790), (40, 4800), (62, 4920), (48, 5060), (30, 5190), (54, 5330), (28, 5440), (-40, 5450)], 158, steep=5, lee=30, ragged=9)
    c.shelf([(-40, 5580), (30, 5590), (52, 5720), (40, 5860), (56, 5960), (-40, 5990)], 164, steep=5, lee=30, ragged=9)
    c.shelf([(300, 4300), (238, 4310), (216, 4430), (230, 4560), (212, 4690), (236, 4830), (300, 4850)], 160, steep=5, lee=40, ragged=9)
    c.shelf([(300, 5010), (228, 5030), (210, 5160), (232, 5300), (218, 5420), (240, 5530), (300, 5540)], 166, steep=5, lee=40, ragged=9)
    c.shelf([(300, 5680), (240, 5690), (220, 5800), (236, 5930), (212, 6030), (300, 6050)], 158, steep=5, lee=40, ragged=9)
    for x, side in ((84, -1), (188, 1)):
        c.shelf([(x, 4100), (x - side * 16, 4330), (x + side * 6, 4600), (x - side * 12, 4900), (x + side * 8, 5200), (x - side * 10, 5500), (x + side * 4, 5800), (x, 6080),
                 (135 + side * 170, 6080), (135 + side * 170, 4100)], 34, steep=18, lee=40, ragged=18)
    # a sandy lagoon over the drowned cruiser, tide bars at the head of the reef
    c.flats.append(c.shelf([(300, 4640), (252, 4650), (238, 4700), (246, 4770), (300, 4790)], 206, steep=12, lee=34, ragged=8))
    for bar in ([(-40, 5830), (16, 5836), (50, 5868), (58, 5900), (30, 5878), (-40, 5862)], [(-40, 5914), (12, 5918), (44, 5944), (28, 5950), (-40, 5940)]):
        c.flats.append(c.shelf(bar, 214, steep=6, lee=16, ragged=6))
    with c.aside(300):
        hole(c, 24, 5104, 41)
    with c.aside(380):
        faro(c, 104, 4034, 40)
        faro(c, 160, 3938, 19)
        faro(c, 158, 4102, 11)
    c.shelf([(-40, 5380), (40, 5372), (98, 5330), (104, 5280), (70, 5244), (-40, 5226)], 150, steep=9, lee=30, ragged=8)
    c.shelf([(180, 4650), (176, 4740), (200, 4800), (236, 4790), (262, 4660), (270, 4560), (228, 4540)], 118, steep=16, lee=30, ragged=9)
    # scour: passes and drains
    c.cut([(-30, 392), (40, 372), (88, 330), (140, 306), (196, 312)], 8, 34)
    c.count += 3
    c.cut([(300, 1236), (250, 1252), (214, 1226), (160, 1240)], 8, 40)
    c.cut([(20, 3130), (66, 3108), (108, 3120), (150, 3092), (200, 3088)], 11, 66)
    c.cut([(300, 2090), (240, 2100), (190, 2070), (150, 2080)], 10, 30)


def lay_coasts(c):
    c.coast([(-40, 606), (18, 594), (58, 560), (80, 512), (84, 466), (70, 440), (58, 470), (40, 510), (4, 538), (-40, 548)], .1)
    c.coast([(96, 414), (110, 398), (108, 372), (96, 364), (88, 384)], .5, 4)
    c.coast([(-40, 210), (4, 208), (44, 222), (76, 252), (86, 284), (78, 286), (54, 254), (14, 236), (-40, 238)], .6, 4)
    c.coast([(-40, 3742), (30, 3744), (84, 3706), (112, 3634), (114, 3540), (98, 3450), (72, 3376), (44, 3318), (24, 3250), (18, 3180), (30, 3120), (58, 3070), (92, 3030), (114, 2960),
             (122, 2860), (112, 2752), (96, 2660), (92, 2580), (98, 2510), (86, 2462), (62, 2456), (44, 2500), (16, 2540), (-40, 2560)], .16, 8)
    c.coast([(300, 3850), (252, 3838), (232, 3790), (234, 3720), (256, 3668), (300, 3650)], .2, 6)
    with c.aside(330):
        c.coast([(300, 4242), (270, 4240), (250, 4214), (246, 4176), (252, 4138), (270, 4112), (300, 4108)], .75, 5)
        c.coast([(300, 5574), (270, 5570), (253, 5540), (256, 5496), (251, 5462), (266, 5436), (300, 5430)], .55, 6)
        c.coast([(-40, 4884), (0, 4886), (20, 4868), (24, 4838), (11, 4822), (-40, 4826)], .8, 4)
        c.coast([(-40, 5344), (20, 5342), (58, 5332), (80, 5312), (84, 5290), (66, 5270), (36, 5264), (4, 5256), (-40, 5258)], .7, 4)


NEEDLES = ((232, 2412, 30, 112, 3, 4), (196, 2352, 17, 74, 5, 2), (258, 2316, 21, 84, 8, 3), (224, 2296, 9, 34, 12, 1), (216, 2560, 19, 88, 21, 3), (240, 2600, 9, 34, 14, 1), (246, 2700, 25, 98, 9, 4),
           (208, 2742, 9, 28, 33, 1), (228, 2170, 15, 62, 17, 2), (262, 2122, 24, 90, 27, 3), (246, 1952, 18, 70, 41, 3), (218, 1922, 8, 28, 44, 1))


@lru_cache(maxsize=None)
def crown(kind):
    r = (6, 7.5, 9, 10.5, 12.5)[kind % 5]
    size = int(r * 3) | 1
    return flora.render(flora.crown(900 + kind, r, height=r * .95, leaf=(2.6, 3.2)[kind % 2], tone=(2.4, 2.9, 3.3)[kind % 3]), (size, size))


@lru_cache(maxsize=None)
def palm(kind):
    return flora.render(flora.palm(40 + kind, reach=10 + kind % 4 * 1.3, fronds=7 + kind % 3, height=11), (35, 35), (17.5, 21))


@lru_cache(maxsize=None)
def stone(kind, w, d, h):
    size = int(max(w, d) + h) + 7 | 1
    return picture(castaways.karst(300 + kind, w / 2, h, 2), (size, size), (size / 2, size / 2 + h * .15))


def needle(c, x, y, r, h, seed, spires):
    r, h = r * .86, h * 1.65
    size = (int(r * 3.4) | 1, int(r * 2.7 + h * .42) | 1)
    foot = (size[0] / 2, size[1] - r * 1.4)
    c.add(picture(castaways.karst(seed, r, h, spires), size, foot), x, y + (foot[1] - size[1] // 2), h * .27, "peak", wet=True)


def floor_art(c):
    """Living reef on the weather faces, grass on the easy slopes, broken heads in the lee."""
    front = np.minimum.reduce([d for d, top in c.reefs if top > 130])
    face, gx, gy = c.facing(front, 8)
    grain = c.rank(c.comb(c.noise(4.2), gx, gy, 12))
    kinds = c.rank(c.noise(58))
    fine = c.fractal(5, 2)
    away = ndimage.distance_transform_edt(~c.land)
    near = (away > 13) & (c.depth > 60)
    living = (front > -23 + c.fractal(13, 2) * 12) & (front < 5) & (face > -.25) & near
    spur = living & (grain > .5 + .1 * np.clip(-front / 20, 0, 1))
    lit = c.relief(ndimage.gaussian_filter(grain * 3.2 + fine * 2.6, .7), 2.3)
    step = np.clip(np.floor(1.25 + lit * 1.5 + (fine - .5) * 1.6), 0, 3)
    for ramp, low, high in (("coral", 0, .42), ("reef", .42, .82), ("fan", .82, 1.01)):
        c.bed.lay(spur & (kinds >= low) & (kinds < high), ramp, step)
    c.spur = spur
    groove = living & ~spur & (front > -16)
    c.depth = np.where(groove, c.depth * .74, c.depth)
    lee = (front < -26) & near
    clump = c.rank(c.fractal(15, 2, stretch=2.2, tilt=38))
    c.lee = lee & (clump > .8)
    grass = (c.depth > 66) & (c.depth < 182) & (face < .1) & near & ~c.bed.on
    c.count += 1
    meadow = c.rank(c.fractal(34, 3, stretch=1.7, tilt=40))
    sea.meadows(c, grass & (meadow > .66))
    for d in c.pits:
        c.bed.lay((d > 1) & (d < 7 + fine * 7) & (grain > .56) & (c.depth > 100), "fan", step)
    c.surf = np.maximum(c.surf, np.clip(1.25 - np.abs(front + 6) / 11, 0, 1) * np.clip(face * 2 + .15, 0, 1) * np.clip(c.fractal(19, 2) * 2.6 - .5, .15, 1) * (c.depth > 90))


def dry_art(c):
    dry, away = c.land, ndimage.distance_transform_edt(~c.land)
    inland = ndimage.distance_transform_edt(dry)
    d = np.minimum.reduce([k[0] for k in c.coasts])
    rock = np.zeros(c.shape)
    for k, r in c.coasts:
        rock = np.where(k <= d + .01, r, rock)
    rock = np.where(c.bank | (c.bankside & (d > 20)), 0, rock)
    shell = c.bankside & (d > 12)
    with c.aside(370):
        apron = 9 + c.fractal(12, 2) * 9
    beach = ~dry & (away <= 4 + 7 * np.clip(c.fractal(15, 2) * 1.6 - .3, 0, 1)) & (away <= 8.5) & (rock < .5) & ~c.creek
    c.beach = beach
    c.raise_to(np.where(rock < .5, 249 - away * 2.6 - np.maximum(away - apron, 0) * 7, 216 - away * 13).clip(0) * ~dry * ~c.creek)
    c.bed.lay((beach | (dry & (ndimage.distance_transform_edt(dry) < 4))) & ~shell, "sand", 2)
    c.bed.lay((beach | c.bank) & shell, "pearl", 3)
    c.bed.lay(beach & ~shell & (away > 4.5), "sand", 1)
    drift, fine = c.fractal(17, 3), c.fractal(5, 2)
    lit = c.relief(ndimage.gaussian_filter(drift * 9 + fine * 1.5, 1), 1)
    sand = 3 + (lit > .3) - (lit < -.34)
    c.ground.lay(dry & ~shell, "sand", np.where(inland < 2.2, 2, sand))
    with c.aside(380):
        flats.sand(c)
    c.count += 2
    # weather coast: ledges broken off at the tide line
    ledge = c.fractal(8, 2)
    shelfy = (rock > .5) & (away < 5.5) & ~dry & (ledge > .5) & (away > 0)
    rim = dry & (rock > .45) & (inland < 3 + ledge * 13) & ~c.bank
    facet = np.floor(3.4 + c.relief(ndimage.gaussian_filter(ledge * 9 + fine * 4, .6), 1.6) * 1.5)
    c.ground.lay(rim | shelfy, "karst", np.clip(facet - shelfy * 2, 0, 6))
    c.land |= shelfy
    # scrub and grass above the storm line
    green = dry & ~c.bank & (d < -(8 - rock * 4) - c.fractal(15, 2) * 15) & ~(rim & (inland < 5))
    leaf = c.fractal(4.4, 2)
    tuft = np.floor(2.1 + c.relief(ndimage.gaussian_filter(leaf * 7, .6), 1) * 1.7)
    c.green = green
    c.ground.lay(green, "scrub", np.clip(tuft, 0, 4))
    c.ground.lay(green & (drift > .66), "sand", 2)
    c.inland, c.rock, c.d = inland, rock, d


def hills(c):
    """Lantern Cay's back: two rises of old reef under grass, broken into low cliffs."""
    high = np.zeros(c.shape)
    for shape, top in (([(-40, 2920), (30, 2960), (78, 2920), (92, 2840), (78, 2740), (56, 2650), (20, 2610), (-40, 2600)], 34), ([(-40, 3680), (30, 3690), (74, 3650), (88, 3560), (70, 3470), (36, 3400), (-40, 3380)], 30)):
        d = c.distance(c.mask(shape))
        high = np.maximum(high, top * np.clip(-d / 34, 0, 1) ** .8)
    high = high * (.55 + c.fractal(28, 3) * .9)
    stepped = high * .6 + np.round(high / 8.5) * 8.5 * .4
    stepped = ndimage.gaussian_filter(stepped, .8)
    gy, gx = np.gradient(stepped)
    steep = np.hypot(gx, gy)
    lit = gx * .74 + gy * .67
    on = (high > 3) & c.land
    leaf = c.fractal(4, 2)
    c.ground.lay(on, "scrub", np.clip(np.floor(2.1 + lit * 1.3 + (leaf - .5) * 1.8), 0, 3))
    cliff = on & (steep > .62 + c.fractal(11, 2) * .4) & (lit < .1)
    c.ground.lay(cliff, "karst", np.clip(np.floor(3.2 + lit * 1.7 + (leaf - .5) * 2), 0, 6))
    for k in range(2, 34, 2):
        dy, dx = int(round(SUN[1] * k)), int(round(SUN[0] * k))
        moved = np.zeros(c.shape)
        moved[dy:, dx:] = high[:-dy, :-dx]
        c.shade |= moved > high + k * .5 + 1
    c.high = high
    return cliff


def wood(c, where, seed, gap=.72):
    """Broadleaf canopy, crowns crowding upward from the shade."""
    rng = np.random.default_rng(seed)
    rows, cols = np.nonzero(where)
    taken, cell = {}, 16
    for k in rng.permutation(len(rows))[:9000]:
        r, q = rows[k], cols[k]
        kind = int(rng.integers(0, 15))
        size = (6, 7.5, 9, 10.5, 12.5)[kind % 5]
        close = [p for i in (-1, 0, 1) for j in (-1, 0, 1) for p in taken.get((r // cell + i, q // cell + j), ())]
        if any(np.hypot(q - b, (r - a) * 1.12) < (size + s) * gap for a, b, s in close):
            continue
        taken.setdefault((r // cell, q // cell), []).append((r, q, size))
        y = c.top - r
        if y < c.loop[1]:
            c.add(crown(kind), q - EDGE, y, size * .95)


def palms(c, *spots):
    for k, (x, y) in enumerate(spots):
        c.add(palm((int(x) * 7 + int(y) * 3) % 11), x, y + 4, 13, "palm")


def stones(c, *spots):
    for k, (x, y, w, h) in enumerate(spots):
        c.add(stone(k % 9, w, w * .8, h), x, y, h * .8, wet=True)


def village(c):
    """Round the bay: huts on the sand, two piers, nets."""
    def hut(x, y, w, d, ramp="timber", **kw):
        size = int(max(w, d) * 2) | 1
        c.add(picture(flora.hut(w, d, **kw, ramp=ramp), (size, size)), x, y, 8)
    for x, y, w, d in ((62, 3196, 13, 10), (46, 3222, 15, 11), (74, 3238, 11, 9), (56, 3262, 14, 10), (40, 3180, 11, 9), (78, 3040, 15, 11), (58, 3026, 12, 9), (96, 3018, 12, 10), (72, 3002, 14, 10)):
        hut(x, y, w, d)
    for x, y, length in ((92, 3166, 50), (112, 3046, 44)):
        c.add(flora.render(flora.jetty(length, 6), (length + 9, 17), (4, 8.5), heading=-90), x, y, 3, wet=True)


def light(c):
    """The lantern that gave the cay its name."""
    c.add(picture(harbour.lighthouse(74), (41, 57), (20.5, 42)), 78, 2508, 40)


def orion(c):
    """The ORION STAR: bow high on the reef, her back broken across the edge, the stern gone down in the channel."""
    bow = structures.show(castaways.orion_bow(), (101, 151), heading=-24, roll=-6, pitch=-3)
    ribs = structures.show(castaways.orion_ribs(), (91, 121), heading=-10, roll=3)
    stern = structures.show(castaways.orion_stern().moved(dz=-21), (121, 131), heading=24, roll=26, pitch=7)
    for shot, x, y, tall in ((stern, 101, 1800, 9), (ribs, 62, 1896, 7), (bow, 36, 2010, 17)):
        image, up = shot.image(), shot.height
        dry = image.copy()
        dry[up < .6] = 0
        sunk = image.copy()
        fathom = np.clip(np.ceil(-up / 6), 0, 3)[..., None] * .13
        tint = np.array([26, 100, 116])
        sunk[..., :3] = np.where(up[..., None] < .6, sunk[..., :3] * (.62 - fathom) + tint * (.38 + fathom), sunk[..., :3])
        c.sink(sunk, x, y)
        c.add(dry, x, y, tall, wet=True)
    for x, y, k in ((52, 1874, 0), (66, 1862, 1), (22, 1986, 0), (61, 1948, 5)):
        c.add(crown(k), x, y, 5, False)
    c.add(palm(3), 60, 1868, 14, "palm")


def cruiser(c):
    """The picket's cruiser, whole but for her back, three fathoms down in water you could read through."""
    for part, x, y, heading in (("stern", 236, 4614, 28), ("bow", 202, 4722, 15)):
        shot = structures.show(structures.scaled(warships.dreadnought(part), .86), (121, 141), heading=heading, roll=5)
        image = shot.image()
        grown = c.noise(7)[:image.shape[0], :image.shape[1]] > .72
        fathom = np.clip(np.floor((30 - shot.height) / 9), 0, 3)[..., None] * .07
        image[..., :3] = np.minimum(255, image[..., :3] * (.86 - fathom) + np.array([30, 108, 122]) * (.3 + fathom))
        image[grown & (image[..., 3] > 0), :3] = palette.rgb("reef", 1)
        c.sink(image, x, y)


def forts(c):
    for x, y, gun in ((28, 4430, True), (30, 5700, False)):
        c.add(picture(castaways.fort(gun), (61, 81), (30, 54)), x, y, 24, wet=True)
    with c.aside(430):
        cruiser(c)
    fallen = structures.show(castaways.fort(True).moved(dz=-9), (91, 91), heading=40, roll=64, pitch=10)
    image, up = fallen.image(), fallen.height
    dry, sunk = image.copy(), image.copy()
    dry[up < .6] = 0
    sunk[..., :3] = np.where(up[..., None] < .6, sunk[..., :3] * .5 + np.array([26, 100, 116]) * .5, sunk[..., :3])
    c.sink(sunk, 230, 5046)
    c.add(dry, 230, 5046, 10, wet=True)


def furnish(c):
    orion(c)
    forts(c)
    flats.camp(c, palms)
    for x, y, k in ((128, 1132, 5), (132, 1172, 4), (124, 1092, 3)):
        c.add(picture(castaways.racks(k), (41, 41), heading=-14), x, y, 3)
    c.add(picture(structures.skiff(), (25, 29), heading=-28, roll=-14), 40, 3150, 3)
    palms(c, (20, 572), (34, 560), (46, 552), (60, 536), (70, 516), (76, 494), (76, 468), (6, 566), (102, 392), (99, 374), (30, 224), (58, 236), (72, 262), (12, 218),
          (238, 3812), (246, 3700), (250, 3672), (240, 3740),
          (92, 2594), (100, 2680), (112, 2770), (118, 2850), (116, 2920), (104, 2986), (34, 3160), (52, 3290), (70, 3330), (84, 3374), (96, 3430), (108, 3500), (112, 3570), (108, 3640), (88, 3690),
          (30, 3240), (24, 3206), (86, 3060), (40, 3058), (66, 2546), (258, 4214), (254, 4190), (264, 4186), (260, 4140), (256, 5532), (264, 5546), (254, 5476), (266, 5452), (8, 4866), (58, 5318), (66, 5304), (50, 5324), (22, 5328), (30, 5274))
    c.add(picture(structures.seaplane(), (51, 51), heading=128, roll=11), 56, 5288, 5)
    deep = c.green & (c.d < -17) & (c.high < 5)
    wood(c, deep & ~((c.x > 20) & (c.y > 2985) & (c.y < 3275)) & ~((c.y < 2560) & (c.y > 2440)) & ~((c.y > 5240) & (c.y < 5360) & (c.x > 30)), 5)
    stones(c, (12, 618, 16, 8), (40, 610, 11, 6), (66, 584, 13, 7), (88, 552, 9, 5), (58, 606, 7, 4), (124, 3560, 12, 7), (122, 3646, 15, 9), (104, 3712, 12, 7), (134, 3610, 8, 4),
           (222, 3850, 14, 8), (216, 3808, 9, 5), (238, 3868, 10, 6), (110, 2524, 12, 7), (104, 2476, 14, 8), (74, 2438, 10, 5), (118, 2556, 8, 4), (216, 3336, 11, 5), (228, 3350, 8, 4))
    for n in NEEDLES:
        needle(c, *n)
    c.stacks = NEEDLES
    village(c)
    light(c)


def finish(c):
    c.throw()
    c.ground.shift(c.shade & c.ground.on, -1)
    wet = c.shade & ~c.land
    c.stand()
    with c.aside(440):
        flats.grass(c)
    c.land |= c.solid
    c.wet = wet
    c.shore = np.minimum(48, ndimage.distance_transform_edt(~c.land))
    flats.quiet(c)


def coded(c, tone, net):
    """What the sea needs to know, packed for the shader: the step of the water ramp and whether light nets it, distance to the shore, and in the third channel shadow, where surf runs up a beach, how hard the swell strikes a rock and how hard it breaks on a reef."""
    surf = ndimage.maximum_filter(c.beach, 7) & ~c.land & (c.shore < 11)
    face, *_ = c.facing(ndimage.distance_transform_edt(~c.land) - ndimage.distance_transform_edt(c.land), 3)
    # foam gathers at living rock, and round the foot of a stack but not round its spire
    foot = np.zeros(c.shape, bool)
    for x, y, r, *_ in NEEDLES:
        for dy in (0, -c.span, c.span):
            foot |= (np.abs(c.x - x) < r * 1.5 + 8) & (c.y - dy < y + r * .15) & (c.y - dy > y - r - 12)
    wild = c.land & (~c.solid | foot)
    near = ndimage.distance_transform_edt(~wild)
    rocks = ~c.land & ~surf & ~c.creek & (near < 7) & (c.shore < 7)
    collar = np.where(rocks, np.clip(np.round(3 + face * 4.5), 1, 7), 0).astype(int)
    collar = np.where(rocks & foot, np.maximum(collar, 5), collar)
    # and on the weather face of the reef the swell breaks in one line and drains across the coral to its lee: there the
    # distance kept is the way the wave has come, from five pixels off the coral taken as one mass
    # and where it lies: only where the mass turns its face to the weather, hardest where it meets the swell squarely,
    # so the line dies away towards the ends of the coral and never goes round one
    swell, mass = ndimage.gaussian_filter(c.surf, 2), ndimage.gaussian_filter(c.spur.astype(float), 4) > .22
    out = ndimage.distance_transform_edt(~mass) - ndimage.distance_transform_edt(mass)
    come = 5 - out
    square = np.clip((c.facing(out, 6)[0] - .34) / .4, 0, 1)
    hard = np.round(np.clip(ndimage.maximum_filter(swell, 15) * 6.5, 1, 7) * square).astype(int)
    reef = ~c.land & ~rocks & ~surf & ~c.creek & (c.shore > 8) & (come > 0) & (come <= 12.5) & (ndimage.distance_transform_edt(swell <= .3) <= 3) & (hard > 0)
    hard = np.where(reef, hard, 0)
    marks = c.wet * 128 + surf * 64 + collar * 8 + hard
    return np.dstack([np.where(c.land, 0, 255 - tone * 8 - net * 4), np.clip(np.round(np.where(reef, come, c.shore) / 48 * 255), reef, 255), 255 - marks, np.full(c.shape, 255)]).astype(np.uint8)


def build(props=True):
    c = Shallows()
    lay_floor(c)
    lay_coasts(c)
    with c.aside(400):
        flats.bank(c)
    c.count += 5
    floor_art(c)
    dry_art(c)
    hills(c)
    if props:
        furnish(c)
    finish(c)
    return c


LIFE = [
    dict(sprite="gull", tag="ne", x=92, y=300, vx=14, vy=10, count=5, layer="air"),
    dict(sprite="skiff_moored", x=58, y=458, layer="sea"),
    dict(sprite="skiff", x=36, y=300, layer="sea"),
    dict(sprite="fisher", x=196, y=690, vx=-2, vy=-4, layer="sea"),
    dict(sprite="ray", x=160, y=880, vx=-3, vy=-6, layer="under"),
    dict(sprite="shoal", x=182, y=1010, layer="under"),
    dict(sprite="skiff_moored", x=112, y=1226, layer="sea"),
    *(dict(sprite="wader", tag=tag, x=x, y=y, layer="shore") for tag, x, y in (("egret", 52, 1174), ("egret", 71, 1176), ("egret", 34, 1052), ("egret", 36, 1536), ("egret", 42, 1440),
                                                                               ("piper", 78, 1202), ("piper", 74, 1196), ("piper", 80, 1190), ("piper", 40, 976), ("piper", 34, 982), ("piper", 56, 1524), ("piper", 60, 1518))),
    dict(sprite="gull", tag="sw", x=176, y=1580, vx=-12, vy=-8, count=4, layer="air"),
    dict(sprite="shoal", x=170, y=1560, layer="under"),
    dict(sprite="gull", tag="nw", x=92, y=1960, vx=-10, vy=12, count=6, layer="air"),
    dict(sprite="ray", x=150, y=2240, vx=3, vy=-6, layer="under"),
    dict(sprite="fisher", x=160, y=2660, vx=-2, vy=-4, layer="sea"),
    dict(sprite="skiff_moored", x=112, y=3072, layer="sea"),
    dict(sprite="skiff", x=116, y=3136, layer="sea"),
    dict(sprite="skiff_moored", x=106, y=3196, layer="sea"),
    dict(sprite="seaplane", x=128, y=3236, layer="sea"),
    dict(sprite="shoal", x=196, y=3500, layer="under"),
    *(dict(sprite="ray", x=x, y=y, vx=-2, vy=7, layer="under") for x, y in ((184, 4046), (166, 4014), (206, 4012))),
    dict(sprite="shoal", x=102, y=4036, layer="under"),
    dict(sprite="gull", tag="se", x=186, y=3960, vx=12, vy=-9, count=5, layer="air"),
    dict(sprite="ray", x=192, y=4560, vx=-3, vy=-6, layer="under"),
    dict(sprite="shoal", x=84, y=5190, layer="under"),
]
MOORED = {"skiff_moored": (9, 22), "skiff": (9, 22), "seaplane": (38, 32)}


def tiles():
    """Cut the chart into sprites and write the layout that puts them back together."""
    c = build()
    tone, waves, net = sea.compose(c)
    maps, bed, ground, over, pieces = coded(c, tone, net), c.floor(), c.ground.image(), c.over, offing.pieces()
    for name, x, y, at in c.cells():
        h, w = maps[at].shape[:2]
        aseio.write(ART / f"world/shallows_{name}.aseprite", (w, h), [("chart", [maps[at]]), ("seabed", [bed[at]]), ("ground", [ground[at]]), ("standing", [over[at]])],
                    [100], (), (), COLOURS, hidden=("chart",))
        pieces.append(dict(chunk=f"shallows_{name}", x=int(x), y=int(y)))
    solid = c.land[c.top - LOOP[1]:, EDGE:-EDGE].copy()
    for e in LIFE:
        if e["sprite"] in MOORED:
            w, h = MOORED[e["sprite"]]
            row = LOOP[1] - e["y"]
            solid[row - h // 2:row + h // 2, max(0, e["x"] - w // 2):e["x"] + w // 2] = True
    stage.save(dict(sector=1, width=270, length=LENGTH, loop=LOOP, speed=60, pieces=pieces, life=LIFE, lanes=stage.agreed(solid, ART / "world/sector1.json"),
                    sea=dict(kinds=[[k, sea.PERIOD[k[0]]] for k in sea.KINDS], marks=sea.plan(waves), creep=list(sea.SWELLS.creep), beat=sea.SWELLS.ms / 1000)), ART / "world/sector1.json")


JOBS = {"world/shallows": tiles}
