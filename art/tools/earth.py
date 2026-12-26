"""The night side seen from orbit, one picture from south to north: dusk on open ocean, a coast of cities, the last towns under the first snow, mountains and a frozen bay, the polar pack."""
import numpy as np
from scipy import ndimage

import brush
from brush import Sheet, curve, ragged

SHEET = Sheet(384, 1600, -67)
LEFT, RIGHT = -67, 317

SOUTH = [(LEFT, 272), (-30, 288), (4, 300), (34, 296), (62, 312), (92, 322), (118, 350), (128, 388), (120, 420), (98, 436), (84, 452), (62, 458), (52, 474), (60, 492), (80, 500), (104, 494), (124, 486), (142, 500), (156, 532), (154, 566), (138, 594), (110, 612), (84, 610), (60, 624), (24, 640), (-20, 632), (LEFT, 640)]
NORTH = [(RIGHT, 520), (276, 528), (246, 548), (214, 556), (188, 578), (172, 606), (170, 634), (152, 652), (146, 676), (128, 690), (120, 712), (96, 726), (84, 748), (58, 756), (30, 772), (-14, 776), (LEFT, 790), (LEFT, 862), (-20, 852), (24, 866), (62, 860), (96, 876), (118, 906), (112, 940), (128, 968), (112, 1004), (84, 1022), (70, 1052), (34, 1066), (0, 1092), (LEFT, 1100), (LEFT, 1216), (-10, 1204), (44, 1222), (96, 1190), (150, 1206), (206, 1176), (262, 1196), (RIGHT, 1180)]
ISLES = [[(44, 690), (58, 700), (62, 714), (52, 728), (34, 732), (20, 722), (18, 704), (28, 692)], [(-22, 700), (-6, 712), (-14, 728), (-34, 722)], [(196, 224), (214, 232), (222, 246), (208, 250), (194, 240)], [(236, 254), (254, 262), (262, 278), (248, 280), (238, 268)], [(268, 288), (284, 292), (290, 304), (274, 302)], [(168, 212), (178, 214), (180, 222), (170, 222)], [(88, 776), (100, 770), (108, 780), (98, 790)]]
FJORDS = [([(150, 652), (166, 668), (190, 676), (206, 694)], 7), ([(120, 712), (142, 722), (156, 742), (182, 748)], 6), ([(84, 748), (100, 764), (128, 770)], 5), ([(170, 620), (196, 622), (214, 612)], 5), ([(118, 906), (142, 912), (160, 904)], 8)]
RANGES = [
    ([(-60, 560), (-26, 572), (8, 560), (38, 574), (70, 564)], 15), ([(-40, 372), (-6, 384), (24, 372)], 10),
    ([(228, 640), (250, 668), (246, 700), (268, 732), (300, 748)], 17), ([(150, 800), (176, 822), (180, 852), (204, 880), (200, 916), (224, 950), (222, 990), (246, 1030), (240, 1080), (268, 1130)], 27),
    ([(250, 820), (274, 850), (296, 856)], 18), ([(150, 1000), (172, 1040), (164, 1084), (186, 1130)], 20), ([(40, 1130), (80, 1144), (110, 1128)], 13), ([(-50, 806), (-10, 820), (30, 814), (76, 826)], 13),
    ([(86, 1040), (104, 1066), (96, 1098), (116, 1124)], 15), ([(206, 1136), (228, 1150), (262, 1146), (296, 1162)], 12), ([(-44, 1136), (-16, 1150), (12, 1144)], 11),
]
BARRENS = [(LEFT, 900), (-24, 892), (30, 884), (74, 896), (120, 906), (164, 892), (212, 884), (264, 896), (RIGHT, 900)]
TORRENTS = [
    ([(134, 1012), (126, 1050), (140, 1088), (130, 1130), (146, 1168), (140, 1200)], (1, 2.4)), ([(206, 1016), (198, 1056), (214, 1092), (204, 1130), (188, 1160), (190, 1186)], (1, 2.2)),
    ([(60, 1092), (48, 1120), (62, 1150), (52, 1180), (60, 1214)], (1, 2)), ([(164, 960), (150, 978), (128, 972)], (1, 2)), ([(250, 1158), (240, 1176), (252, 1192)], (1, 1.8)),
    ([(126, 1050), (108, 1040)], (1, 1)), ([(214, 1092), (232, 1100), (240, 1120)], (1, 1)), ([(62, 1150), (84, 1158)], (1, 1)),
]
RIVERS = [([(-8, 556), (10, 536), (2, 516), (24, 500), (50, 490)], (.6, 2)), ([(262, 712), (238, 690), (242, 664), (222, 650), (226, 626), (206, 612), (180, 612)], (.6, 2.2)), ([(30, 384), (52, 392), (60, 412), (84, 420), (98, 436)], (.6, 1.6))]
LAKES = [[(246, 590), (258, 600), (262, 614), (254, 618), (246, 606)], [(-24, 480), (-10, 486), (-6, 500), (-20, 498)], [(262, 640), (272, 644), (270, 656), (260, 652)]]


def masses():
    s = SHEET
    land = s.fill(ragged(SOUTH, 3)) | s.fill(ragged(NORTH, 5))
    for n, isle in enumerate(ISLES):
        land |= s.fill(ragged(isle, 20 + n, .22, 3))
    for n, (path, wide) in enumerate(FJORDS):
        line = curve(ragged(path, 40 + n, .16, 2, False))
        land &= ~s.stroke(line, np.linspace(wide, 1.4, len(line)))
    for n, lake in enumerate(LAKES):
        land &= ~s.fill(ragged(lake, 60 + n, .2, 3))
    return brush.whole(land, 7)


def mountains():
    """Ridges with spurs falling to either side."""
    s, high = SHEET, SHEET.blank(-1e3)
    for n, (path, tall) in enumerate(RANGES):
        rng = np.random.default_rng(80 + n)
        line = curve(ragged(path, 90 + n, .14, 2, False), 1)
        ends = np.minimum(1, np.minimum(np.arange(len(line)), np.arange(len(line))[::-1]) / 24)
        peaks = tall * (.35 + .65 * ends) * (.74 + .26 * np.sin(np.arange(len(line)) * .17 + n * 2) * np.cos(np.arange(len(line)) * .071 + n))
        crests = [(line, peaks)]
        at, side = 4, 1
        while at < len(line) - 4:
            way = line[min(len(line) - 1, at + 3)] - line[at - 3]
            way = np.arctan2(way[1], way[0]) + side * rng.uniform(.9, 1.5)
            long_ = peaks[at] * rng.uniform(.8, 1.35)
            turn = rng.uniform(-.5, .5)
            t = np.arange(0, long_)
            path_ = line[at] + np.stack([np.cos(way + turn * t / long_) * t, np.sin(way + turn * t / long_) * t], 1)
            crests.append((path_, peaks[at] * (1 - .85 * t / long_)))
            at, side = at + int(rng.uniform(5, 11)), -side
        for path_, tops in crests:
            for (x, j), top in zip(path_, tops):
                cells, dx, dj = s.window(x, j, top)
                high[cells] = np.maximum(high[cells], top - np.hypot(dx, dj) * 1.15)
    return high


LEADS = [
    ([(-67, 1012), (-30, 992), (-4, 1000), (22, 976), (48, 980), (74, 952), (98, 948)], 5), ([(22, 976), (16, 944), (30, 920), (24, 890), (34, 866)], 4), ([(-30, 992), (-40, 960), (-28, 930), (-44, 900)], 3), ([(48, 980), (58, 1008), (50, 1036)], 3), ([(30, 920), (56, 912), (72, 896)], 2.4), ([(-28, 930), (-6, 924)], 2),
    ([(-67, 1330), (-20, 1316), (30, 1338), (72, 1322), (120, 1350), (170, 1338), (226, 1362), (317, 1344)], 7), ([(72, 1322), (84, 1290), (70, 1262), (90, 1236)], 5), ([(170, 1338), (190, 1300), (180, 1268), (204, 1240), (196, 1200)], 6), ([(190, 1300), (226, 1290), (250, 1262), (290, 1256)], 3.5), ([(-20, 1316), (-10, 1276), (-32, 1250)], 3.5), ([(120, 1350), (130, 1388), (112, 1420)], 5), ([(226, 1362), (244, 1396), (236, 1430)], 5),
]
SHEETS = [([(-67, 1000), (-20, 990), (20, 972), (14, 930), (-10, 900), (-67, 890)], 0), ([(30, 920), (60, 910), (80, 890), (60, 862), (30, 866)], 2), ([(56, 1000), (90, 960), (112, 1000), (84, 1020)], 0), ([(-67, 1220), (0, 1210), (30, 1230), (20, 1300), (-67, 1316)], 0), ([(196, 1200), (260, 1200), (250, 1262), (200, 1290)], 0), ([(90, 1236), (170, 1210), (176, 1290), (120, 1330)], 0)]


def pack(water):
    """Fast ice in broad sheets opened by a few long leads, breaking into floes at its edge. Returns which cells are ice and their tone."""
    s, rng = SHEET, np.random.default_rng(7)
    ice = s.fill(ragged([(LEFT, 874), (-30, 884), (0, 868), (40, 850), (130, 860), (180, 940), (130, 1060), (LEFT, 1110)], 11, .16)) | s.fill(ragged([(LEFT, 1170), (RIGHT, 1170), (RIGHT, 1404), (270, 1420), (210, 1400), (150, 1424), (90, 1396), (30, 1412), (-20, 1390), (LEFT, 1404)], 12, .16))
    tone = s.blank(1, int)
    for n, (area, level) in enumerate(SHEETS):
        tone[s.fill(ragged(area, 30 + n, .2))] = level
    edge = s.far(ice)
    for n, (path, wide) in enumerate(LEADS):
        line = ragged(path, 50 + n, .17, 4, False)
        line = np.vstack([np.linspace(a, b, max(2, int(np.hypot(*(b - a)) * 2)), endpoint=False) for a, b in zip(line, line[1:])])
        t = np.linspace(0, 1, len(line))
        ice &= ~s.stroke(line, wide * (1 - t ** 1.6) * (.7 + .3 * np.sin(t * 31 + n)) + .3)
        for k in range(int(wide * 1.4)):
            at = int(rng.uniform(.1, .9) * (len(line) - 1))
            way, long_ = rng.uniform(0, 2 * np.pi), rng.uniform(9, 26)
            side = ragged([line[at], line[at] + long_ * np.array([np.cos(way), np.sin(way)])], 200 + n * 9 + k, .2, 3, False)
            side = np.vstack([np.linspace(a, b, 8) for a, b in zip(side, side[1:])])
            ice &= ~s.stroke(side, np.linspace(1.8, .4, len(side)))
    room = s.far(ice)
    taken = ice.copy()
    for x, j in zip(rng.uniform(LEFT, RIGHT, 5200), rng.uniform(800, 1480, 5200)):
        cell = s.cell(np.array([x]), np.array([j]))
        gap = float(edge[cell][0])
        if not water[cell][0] or not 1 < gap < 46 or rng.random() < gap / 52:
            continue
        r = rng.uniform(.5, 1) ** 2 * max(1.2, 9 - gap * .22)
        n = rng.integers(5, 8)
        a = np.sort(rng.uniform(0, 2 * np.pi, n))
        shape = s.fill(np.stack([x + np.cos(a) * r * 1.2, j + np.sin(a) * r], 1)) if r > 1.6 else s.stroke(np.array([[x, j]]), 2)
        if (ndimage.binary_dilation(shape) & taken).any():
            continue
        taken |= shape
        tone[shape] = rng.choice([0, 1, 1, 2])
    return taken & water, tone, room


def lights(land):
    """What people have lit. Streets run in rows, coasts are strung with towns, roads are dots, a village is one."""
    s, lamp, rng = SHEET, SHEET.blank(), np.random.default_rng(12)

    def put(x, j, power, over=False):
        at = s.cell(np.array([x]), np.array([j]))
        if over or land[at][0]:
            lamp[at] = max(lamp[at][0], power)

    def city(x, j, r, u=(4, 1), v=(-1, 3), heart=.24, lobes=(1, .3, .5), dense=1.0):
        """Blocks on a slanted grid thinning outward from a solid heart, with broad avenues along both ways of the grid."""
        k, phase, deep = lobes
        edge = lambda a: r * (1 + deep * .35 * np.sin(k * a + phase) + .12 * np.sin(5 * a + phase * 3))
        reach = int(r * 1.6 / 3) + 2
        for a in range(-reach, reach):
            for b in range(-reach, reach):
                px, pj = x + a * u[0] + b * v[0], j + a * u[1] + b * v[1]
                d = np.hypot(px - x, pj - j) / edge(np.arctan2(pj - j, px - x))
                if d > 1.25:
                    continue
                avenue = a % 6 == 0 or b % 6 == 0
                if rng.random() < dense * (1.15 - d * (.55 if avenue else .85)):
                    put(px, pj, .9 if d < .42 else .55 if d < .85 or avenue and d < 1.1 else .25)
                for (ux, uj), main in ((u, b % 6 == 0), (v, a % 6 == 0)):
                    if main and d < 1.2 or d < .5:
                        for t in (.34, .67) if main or d < .3 else (.5,):
                            if rng.random() < 1.1 - d * .6:
                                put(px + ux * t, pj + uj * t, .9 if main and d < .55 else .55 if d < .7 or main and d < 1 else .25)
        h = r * heart
        for px in np.arange(-round(h), h + 1):
            for pj in np.arange(-round(h), h + 1):
                away = np.hypot(px, pj * 1.15) / (h * (1 + .3 * np.sin(3 * np.arctan2(pj, px) + phase)))
                if away < 1 and ((px % 3 and pj % 4) or away < .45):
                    put(x + px, j + pj, .9)

    def town(x, j, size):
        for dx, dj, power in ((0, 0, .9), (1, 0, .55), (0, -1, .55), (-1, 0, .25), (1, 1, .55), (2, -1, .25), (-1, 2, .25), (0, 1, .9), (3, 0, .25), (-2, -2, .25), (1, -3, .25), (2, 2, .25), (-3, 1, .25))[:size]:
            put(x + dx, j + dj, power)

    def road(points, step=3, power=.25, over=False, sag=.1, seed=1):
        line = curve(ragged(points, seed, sag, 1, False), .5)
        gone = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
        for d in np.arange(0, gone[-1], step):
            i = min(len(line) - 1, np.searchsorted(gone, d))
            put(*line[i], power, over)

    city(58, 440, 25, heart=.3, lobes=(2, 2.2, .5))
    city(96, 508, 17, (3, 1), (-1, 4), .32, (3, .4, .5))
    city(196, 602, 27, (4, -1), (1, 3), .32, (3, 1.2, .45))
    city(34, 712, 10, (3, 1), (-1, 3), .2, (2, .4, .3))
    city(116, 372, 9, (3, 1), (-1, 3), .26, (2, 1, .6))
    city(262, 566, 12, (3, 1), (-1, 3), .24, (2, 1, .6))
    city(-24, 440, 13, (4, 1), (-1, 4), .2, (3, 1, .5))
    city(290, 610, 11, (4, 1), (-1, 3), .24, (3, 2, .5))
    for x, j, size in ((14, 320, 9), (44, 318, 6), (86, 336, 9), (22, 412, 6), (2, 350, 3), (52, 352, 4), (78, 384, 5), (134, 532, 11), (142, 566, 7), (118, 594, 12), (70, 598, 8), (34, 622, 10), (-6, 612, 6), (28, 536, 5), (62, 528, 4), (96, 552, 3), (108, 566, 5), (8, 592, 2), (226, 568, 8), (180, 652, 10), (168, 664, 5), (208, 660, 6), (236, 620, 4), (158, 688, 8), (136, 706, 5), (196, 716, 6), (112, 738, 8), (150, 752, 5), (204, 742, 3), (72, 764, 6), (28, 784, 7), (118, 790, 5), (176, 778, 4), (222, 772, 3), (256, 600, 5), (276, 656, 6), (206, 238, 9), (248, 270, 6), (174, 217, 3), (280, 297, 4), (98, 780, 2), (-22, 712, 5), (52, 838, 4), (6, 844, 3), (104, 846, 3), (132, 884, 5), (150, 868, 1), (250, 1010, 1), (128, 1060, 3), (92, 1072, 1), (190, 960, 1)):
        town(x, j, size)
    for n, (points, step, power) in enumerate((
        ([(58, 440), (86, 384), (116, 372)], 2, .55), ([(116, 372), (86, 336), (44, 318), (14, 320), (-30, 312)], 3, .25), ([(58, 440), (22, 412), (-24, 440)], 2, .55), ([(-24, 440), (2, 350), (14, 320)], 3, .25), ([(96, 508), (134, 532), (142, 566), (118, 594), (70, 598), (34, 622), (-6, 612)], 3, .55),
        ([(96, 508), (108, 566), (118, 594)], 3, .25), ([(96, 508), (62, 528), (28, 536), (8, 592)], 4, .25), ([(196, 602), (226, 568), (262, 566), (310, 556)], 2, .55), ([(196, 602), (180, 652), (158, 688), (136, 706), (112, 738), (72, 764), (28, 784)], 3, .55), ([(196, 602), (236, 620), (256, 600), (290, 610)], 3, .25),
        ([(196, 602), (208, 660), (196, 716), (204, 742), (222, 772)], 4, .25), ([(28, 784), (6, 844), (52, 838), (104, 846), (132, 884)], 5, .25), ([(112, 738), (150, 752), (176, 778), (118, 790), (104, 846)], 5, .25), ([(290, 610), (276, 656), (292, 700)], 4, .25))):
        road(points, step, power, seed=n)
    road([(60, 462), (74, 476), (86, 498)], 2, .55, True, 0)
    road([(153, 556), (166, 572), (182, 590)], 2, .55, True, 0)
    for x, j in ((108, 470), (100, 462), (118, 474), (150, 470), (178, 540), (166, 526), (196, 520), (140, 636), (120, 660), (92, 690), (76, 676), (150, 440), (206, 470), (150, 260), (120, 210), (234, 330)):
        put(x, j, .55, True)
    coast = land & (s.far(~land) <= 1.5)
    rows, cols = np.nonzero(coast)
    for a, b in zip(rows, cols):
        j = s.h - .5 - a
        x = b + LEFT
        near = max(np.exp(-np.hypot(x - cx, j - cj) / r) for cx, cj, r in ((58, 440, 34), (96, 508, 30), (190, 600, 40), (34, 712, 18), (262, 560, 30)))
        busy = np.interp(j, (280, 330, 640, 760, 800), (.03, .1, .1, .05, 0))
        if rng.random() < busy + near * .4:
            lamp[a, b] = max(lamp[a, b], .55 if rng.random() < near * 1.3 else .25)
    return lamp


def glint():
    """The last of the sunset lying in dashes on the open sea."""
    s, rng, out = SHEET, np.random.default_rng(15), SHEET.blank(0, int)
    for row in range(-60, 330, 2):
        middle, wide = 34 + 16 * np.sin(row * .021), 58 - abs(row - 130) * .13
        for _ in range(9):
            off = rng.normal(0, .5)
            if abs(off) > 1.1 or rng.random() < abs(off) * .7 + .25:
                continue
            x, long_ = middle + off * wide, int(rng.uniform(2, 15) * (1.1 - abs(off) * .7))
            at = s.cell(np.arange(long_) + x, np.full(long_, row + .5))
            out[at] = np.maximum(out[at], 2 if abs(off) < .4 and long_ > 5 else 1)
    return out


def ground():
    """Tone and ramp of every cell, and how brightly it is lit. Ramps: 0 sea, 1 land, 2 ice and snow, 3 last light on the water."""
    s = SHEET
    land, high = masses(), mountains()
    j = np.broadcast_to(s.climb(), land.shape)
    ramp, tone = np.where(land, 1, 0), s.blank(0, int)
    off = s.far(land)
    swell = s.drift(5, 5, 26, -3)
    tone[~land] = np.where(off[~land] < 3 + 5 * swell[~land], 2, np.where((off < 13 + 16 * swell)[~land], 1, 0))
    tone[~land & (off > 13) & (swell > .56) & (j < 700)] = 1
    up = np.where(land, high, -1e3)
    face = brush.leaning(np.maximum(up, 0))
    plain = s.drift(6, 9, 38) * .62 + s.drift(9, 27, 110, 4) * .26 + s.drift(10, 64, 270, 9) * .12
    tone[land] = np.where(plain[land] > .56, 1, 0)
    hill = land & (up > 0)
    tone[hill] = np.digitize(face, (-.3, .3, .62))[hill]
    tone[hill & (up < 4)] = np.minimum(2, tone[hill & (up < 4)])
    snow = land & (s.drift(8, 14, 60, 3) * .5 + s.drift(13, 40, 170, 6) * .32 + s.drift(14, 90, 370, 9) * .18 + np.maximum(up, 0) * .035 > np.interp(j, (640, 730, 780, 830, 880, 900), (1.4, 1.0, .74, .5, .25, -9)))
    snow = brush.whole(snow, 12)
    ramp[snow] = 2
    tone[snow] = np.where(plain[snow] > .52, 3, 2)
    tone[snow & hill] = np.digitize(face, (-.72, -.3, .02, .34, .66))[snow & hill]
    north = s.fill(ragged(BARRENS + [(RIGHT, 1270), (LEFT, 1270)], 71, .12))
    bare = snow & north
    tone[bare & ~hill] = np.where(brush.shaded(np.maximum(up, 0), .8, 26) > 1.2, 0, 1)[bare & ~hill]
    tone[bare & hill] = np.maximum(0, tone[bare & hill] - 1)
    dusk = snow & ~north & (j > 800)
    tone[dusk] = np.maximum(np.where(hill, 0, 1), tone - 1)[dusk]
    for n, (path, (thin, wide)) in enumerate(TORRENTS):
        line = curve(ragged(path, 120 + n, .14, 2, False))
        tone[s.stroke(line, np.linspace(thin, wide, len(line))) & bare & ~hill] = 0
    ice, sheet, _ = pack(~land)
    ice &= ~((j > 930) & (s.far(land) < 2.5 + 5 * s.drift(17, 9, 40)))
    ramp[ice] = 2
    tone[ice] = sheet[ice]
    seam = ice & (s.far(land) < 1.5)
    tone[seam] = 0
    water = ~land & ~ice
    lip = ice & (brush.shifted(water, 1, 0) | brush.shifted(water, 0, -1))
    tone[lip] = np.minimum(4, tone[lip] + 1)
    cold = water & (j > 850)
    tone[cold] = 0
    warm = glint()
    lit = (warm > 0) & water & (off > 8)
    ramp[lit], tone[lit] = 3, warm[lit]
    for path, (thin, wide) in RIVERS:
        line = curve(path)
        flow = s.stroke(line, np.linspace(thin, wide, len(line))) & land
        ramp[flow], tone[flow], land[flow] = 0, 2, False
    shore = land & (brush.shifted(~land & ~ice, 1, 0) | brush.shifted(~land & ~ice, 0, -1))
    tone[shore & (ramp == 1)] = 3
    tone[shore & (ramp == 2)] = 4
    for k in range(3):
        area = ramp == k
        tone[area] = brush.tidy(tone, area, 6)[area]
    return ramp, tone, lights(land & (j < 1100))
