"""Sector 3, the Crown: a drowned caldera and the fortress on its rim.

Up the route: moonlit teeth in open sea, the Gate through the south wall, the Black Water, the Forge's lava coming down to the sea,
the citadel climbing both shores to the north wall and its bridge, then open water where THE CROWN waits.
"""
import numpy as np

import aseio
import crown
import palette
import stage
import structures
from caldera import BANNER, LIT, PILLARS, PLATED, ROCK, Caldera
from chart import EDGE, curve
from palette import ART

COLOURS = [(f"{r} {i}", c) for r, cols in palette.SECTOR3.items() for i, c in enumerate(cols)]

LENGTH, LOOP = 4920, [4860, 5560]


def approach(c):
    c.massif([(-40, 330), (10, 336), (40, 300), (58, 250), (44, 200), (12, 172), (-40, 180)], 46, 20)
    c.massif([(66, 292), (80, 286), (82, 264), (70, 256), (60, 270)], 22, 10, rough=8)
    c.massif([(50, 168), (62, 164), (62, 148), (48, 146)], 12, 8, rough=5)
    c.massif([(300, 560), (252, 556), (228, 520), (226, 470), (246, 432), (300, 424)], 58, 22)
    c.massif([(206, 500), (216, 494), (214, 474), (202, 476)], 26, 9, rough=8)
    c.massif([(222, 416), (236, 414), (236, 396), (222, 394)], 14, 8, rough=6)
    c.massif([(16, 640), (30, 634), (30, 612), (14, 612)], 18, 8, rough=6)


def south_wall(c):
    c.massif([(-40, 1230), (20, 1200), (62, 1140), (86, 1060), (84, 950), (88, 850), (74, 792), (34, 770), (-40, 744)], 58, 22, lip=.7, rough=9)
    c.massif([(300, 1300), (258, 1260), (214, 1160), (188, 1060), (190, 940), (184, 850), (200, 796), (240, 772), (300, 736)], 60, 22, lip=.7, rough=9)
    c.massif([(100, 772), (112, 766), (110, 750), (98, 752)], 10, 7, rough=5)
    c.massif([(150, 744), (160, 740), (158, 726), (148, 728)], 7, 6, rough=4)


def lake(c):
    c.massif([(-40, 1560), (8, 1540), (30, 1470), (22, 1380), (34, 1290), (40, 1200), (-40, 1190)], 40, 22, rough=12)
    c.massif([(300, 1700), (262, 1660), (250, 1560), (228, 1470), (226, 1380), (240, 1290), (300, 1240)], 34, 22, rough=12)
    c.massif([(-40, 2560), (0, 2540), (24, 2470), (16, 2390), (-40, 2360)], 38, 20, rough=12)


def forge(c):
    c.massif([(300, 3330), (230, 3310), (190, 3220), (182, 3110), (164, 3010), (158, 2900), (152, 2810), (170, 2756), (216, 2730), (250, 2660), (300, 2600)], 66, 60, lip=.3, rough=12)
    c.massif([(-40, 3350), (30, 3330), (70, 3270), (84, 3180), (72, 3090), (40, 3020), (-40, 2990)], 16, 26, lip=.5, rough=8)
    c.massif([(-40, 2800), (14, 2780), (24, 2720), (8, 2670), (-40, 2660)], 30, 18, rough=10)


def citadel_rock(c):
    c.massif([(-40, 3810), (40, 3806), (86, 3770), (92, 3680), (80, 3600), (90, 3530), (78, 3450), (40, 3410), (-40, 3400)], 14, 14, lip=.7, rough=6)
    c.massif([(-40, 4720), (40, 4716), (86, 4680), (92, 4600), (90, 4450), (62, 4432), (58, 4372), (88, 4340), (96, 4240), (88, 4080), (60, 4040), (-40, 4030)], 14, 14, lip=.7, rough=6)
    c.massif([(300, 3800), (240, 3796), (194, 3760), (182, 3680), (196, 3580), (216, 3470), (300, 3440)], 16, 14, lip=.7, rough=6)
    c.massif([(300, 4740), (226, 4724), (186, 4670), (180, 4580), (184, 4380), (172, 4220), (180, 4080), (210, 4046), (300, 4040)], 16, 14, lip=.7, rough=6)
    c.massif([(-40, 4730), (50, 4722), (88, 4660), (90, 4560), (84, 4470), (-40, 4460)], 50, 16, lip=.7, rough=8)
    c.massif([(300, 4750), (226, 4730), (184, 4660), (182, 4570), (212, 4530), (300, 4520)], 50, 16, lip=.7, rough=8)
    for x, y, r in ((62, 3850, 9), (218, 4010, 10), (232, 3826, 8)):
        c.massif([(x - r, y), (x, y + r), (x + r, y), (x, y - r)], 9, 7, rough=4)


def arena(c):
    c.massif([(-40, 5120), (6, 5110), (28, 5070), (22, 5020), (-40, 4990)], 22, 14, rough=8)
    c.massif([(300, 5330), (262, 5322), (244, 5280), (254, 5230), (300, 5210)], 24, 14, rough=8)
    c.massif([(38, 5060), (48, 5056), (46, 5042), (36, 5044)], 9, 7, rough=4)


RACE = [(240, 3046), (246, 3020), (240, 2996), (222, 2982), (206, 2962), (208, 2938), (226, 2922), (242, 2904), (240, 2880), (222, 2866), (200, 2858), (184, 2840), (186, 2816), (200, 2796), (196, 2774), (178, 2756), (160, 2738)]
FLUME = [(310, 3704), (262, 3706), (234, 3704), (219, 3692), (217, 3672), (228, 3654), (229, 3634), (216, 3616), (211, 3594), (222, 3572), (226, 3548), (217, 3526), (220, 3502), (236, 3484), (246, 3464), (238, 3442), (222, 3424), (220, 3400)]


def cooling(c):
    """Lava keeps its heat on the landward side and skins over as it nears the lane."""
    return np.clip(.4 + (c.x - 198) / 54 * .6, .36, 1.02)


def lava(c):
    crater, near, _ = c.carve([(238, 3044), (246, 3052), (242, 3062), (234, 3056)], 14, 38, 8)
    c.pour(crater, near * .7, 1.1)
    bed, near, _ = c.carve(RACE, 5, (38, 9), 5)
    c.pour(bed, near * .8, cooling(c))
    with c.aside(500):
        for x, y, rx, ry, z in ((240, 2894, 17, 19, 26), (241, 3010, 14, 13, 36), (193, 2806, 13, 11, 13)):
            pond = np.hypot((c.x - x) / rx, (c.y - y) / ry) + (c.noise(12) - .5) * .5
            c.rise = np.where((c.rise > 0) & (pond < 1.3), np.minimum(c.rise, z + np.clip((pond - 1) / .3, 0, 1) * 40), c.rise)
            c.pour((pond < 1) & (c.rise > 0), pond * .5, cooling(c))
    for points in ([(-10, 3300), (20, 3280), (34, 3240), (60, 3220), (78, 3180)], [(34, 3240), (24, 3190), (44, 3150), (40, 3100), (58, 3070)], [(24, 3190), (-10, 3160)], [(44, 3150), (74, 3130)],
                   [(262, 3300), (240, 3240), (214, 3210), (200, 3150)], [(240, 3240), (262, 3190), (250, 3130)], [(262, 2990), (252, 2920), (262, 2860), (240, 2800)]):
        bed, near, _ = c.carve(points, 1.8, 5 if points[0][0] < 100 else 24, 3)
        c.pour(bed, near, .7, thin=True)


def buttress(c, x, y, height, side, reach=12, half=7):
    """A pier against the wall of a terrace, stepping down into the lane."""
    a, b = sorted((x, x + side * reach))
    c.box(a, y - half, b, y + half, height * .55, tone=3)
    a, b = sorted((x, x + side * reach * .55))
    c.box(a, y - half + 2, b, y + half - 2, height + 5, tone=3)


def prop(c, image, x, y, z=0, tall=0, wet=False):
    """A modelled thing standing on the ground at z; tall: what it throws a shadow for."""
    c.add(image, x, y + z, 0, False, wet=wet)
    if tall:
        col, row = (int(round(v)) for v in c.at(x, y))
        c.thin[row - 2:row + 3, max(0, col - 2):col + 3] = z + tall


def lance(c, x, y, z, height=70):
    c.obelisk(x, y, 5, z, height)


def chain(c, points):
    """Links let down from the wall into the sea: (x, y, how far under)."""
    q = curve(points, False, 8)
    walked = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q[:, :2], axis=0).T))])
    for k, at in enumerate(np.arange(4, walked[-1], 8.5)):
        x, y, deep = (np.interp(at, walked, q[:, i]) for i in range(3))
        x1, y1 = (np.interp(at + 2, walked, q[:, i]) for i in range(2))
        turn = np.degrees(np.arctan2(x1 - x, y1 - y))
        image = structures.show(crown.link(14 if k % 2 else 12), (19, 19), heading=turn, roll=70 * (k % 2)).image()
        if deep > .2:
            image[..., :3] = image[..., :3] * (1 - deep) + np.array([16, 52, 66]) * deep
            c.wrecks.append((image, int(round(x)), y))
        else:
            c.add(image, x, y, 0, False)


def wreck(c, model, x, y, heading, roll=0, pitch=0, down=6):
    """A warship the water is still deciding about: dry above the line, seen through it below."""
    shot = structures.show(model.moved(dz=-down), (171, 171), heading=heading, roll=roll, pitch=pitch)
    image, up = shot.image(), shot.height
    dry, sunk = image.copy(), image.copy()
    dry[up < .6] = 0
    fathom = np.clip(np.ceil(-up / 6), 0, 3)[..., None] * .16
    sunk[..., :3] = np.where(up[..., None] < .6, sunk[..., :3] * (.5 - fathom * .7) + np.array([16, 48, 62]) * (.5 + fathom * .5), sunk[..., :3])
    c.wrecks.append((sunk, x, y))
    c.add(dry, x, y, 0, False, wet=True)
    ys, xs = np.nonzero(dry[..., 3])
    col, row = c.at(x, y)
    rows, cols = ys + int(row) - image.shape[0] // 2, xs + int(col) - image.shape[1] // 2
    ok = (cols >= 0) & (cols < c.w)
    c.thin[rows[ok], cols[ok]] = 9


def gate(c):
    for side in (-1, 1):
        at = lambda x: 135 + side * x
        rect = lambda a, b, y0, y1: [(min(at(a), at(b)), y0), (max(at(a), at(b)), y0), (max(at(a), at(b)), y1), (min(at(a), at(b)), y1)]
        c.deck(rect(52, 150, 880, 1050), 60, wall=4)
        c.inlay(rect(76, 82, 884, 1046), "hewn", 4)
        c.inlay(rect(56, 150, 962, 968), "hewn", 4)
        for y, z in ((806, 88), (1098, 82)):
            c.tower(at(61), y, 13, z)
        chain(c, [(at(48), 836, 0), (at(38), 822, 0), (at(28), 800, .3), (at(20), 772, .6), (at(26), 744, .8)] if side < 0 else [(at(48), 830, 0), (at(40), 808, .1), (at(36), 780, .45), (at(24), 756, .75)])
        c.box(min(at(75), at(96)), 800, max(at(75), at(96)), 812, 66, tone=2, wall=3)
    house(c, -16, 988, 42, 1032, 60, 16)
    house(c, -16, 894, 36, 942, 60, 16)
    c.drum(244, 1000, 26, 70, tone=3)
    c.drum(244, 1000, 21, 80, "forged", 2, PLATED)
    c.dome(244, 1000, 18, 80)
    c.drum(240, 912, 12, 74, "forged", 2, PLATED)
    c.dome(240, 912, 10, 74)


def house(c, x0, y0, x1, y1, floor, tall, skin=LIT, pitch=.55):
    """Walls under a hipped roof."""
    c.roof(x0, y0, x1, y1, floor + tall, skin=skin, pitch=pitch)
    if skin == LIT:
        for x in np.arange(max(8, x0 + 14), min(266, x1), 26):
            c.pools.append((float(x), float(y0 - 8 + floor), 34))


def lanterns(c):
    for x, y in ((50, 3475), (70, 3540), (80, 3600), (80, 3690), (68, 3760), (208, 3520), (196, 3660), (196, 3750), (242, 3800), (242, 3870), (242, 3940), (242, 4010), (84, 4090), (84, 4150),
                 (70, 4210), (70, 4290), (70, 4368), (72, 4434), (186, 4090), (186, 4170), (186, 4250), (186, 4320), (200, 4400), (82, 4500), (82, 4570), (188, 4610), (78, 900), (78, 1030), (192, 900), (192, 1030)):
        c.lantern(x, y, c.level(x, y))


def shore(c):
    tall = (30, 9, 28, 31, 14, 30, 5, 26, 29, 8, 22, 30, 12, 4, 24, 7, 10, 3)
    for k, (y, x) in enumerate((y, x) for y in range(1330, 1640, 36) for x in (232, 206)):
        c.drum(x - (y - 1330) // 7, y, 5, tall[k % 18], tone=4)
    c.deck([(246, 1310), (300, 1310), (300, 1440), (246, 1440)], 40, wall=3)
    house(c, 256, 1338, 304, 1404, 40, 24, PILLARS)
    for x, y, h in ((44, 1440, 20), (58, 1476, 9), (40, 1500, 15)):
        c.drum(x, y, 5, h, tone=4)
    wreck(c, crown.dreadnought("bow"), 52, 1690, 28, 9, -5, 8)
    wreck(c, crown.dreadnought("stern"), 224, 1800, 158, -16, 7, 9)
    wreck(c, crown.dreadnought("stern"), 26, 2356, 214, 14, 5, 9)
    # the aqueduct that fed the lower town, walking out over the lake
    for k in range(9):
        x, y = -4 + k * 34, 2470 + k * 15
        if k == 4:
            continue
        if k == 3:
            c.box(x - 6, y - 6, x + 6, y + 6, 7, tone=2)
            continue
        c.box(x - 8, y - 9, x + 8, y + 9, 8, tone=2)
        c.box(x - 6, y - 7, x + 6, y + 7, 40, tone=3)
        if k not in (2, 5):
            c.deck([(x - 17, y - 14), (x + 17, y + 1), (x + 17, y + 15), (x - 17, y)], 44, tone=3, wall=3)


def west_shore(c):
    # quay and granary
    c.deck([(-30, 3452), (44, 3452), (56, 3464), (56, 3520), (78, 3520), (78, 3570), (-30, 3570)], 20, wall=3)
    c.inlay([(38, 3460), (43, 3460), (43, 3566), (38, 3566)], "hewn", 4)
    house(c, -22, 3484, 26, 3544, 20, 26)
    # the temple on its court
    c.deck([(-30, 3570), (78, 3570), (88, 3580), (88, 3700), (74, 3714), (74, 3780), (-30, 3780)], 38, wall=3)
    c.stairs(36, 3544, 60, 3586, 20, 38)
    c.box(-24, 3614, 72, 3738, 42, tone=4)
    c.box(-20, 3622, 66, 3730, 46, tone=4)
    house(c, -14, 3630, 60, 3726, 46, 30, PILLARS, .4)
    # processional stair, down into the harbour
    away = np.hypot(c.x + 6, (c.y - 3916) * 1.05)
    for k in range(9):
        c.deck((away < 100 - k * 7) & (c.x < 110) & (c.y > 3790) & (c.y < 4046), 2 + k * 4, tone=4 if k < 8 else 3, tile=(10, 10))
    c.drum(6, 3916, 22, 40, tone=4)
    # the great dome
    c.deck([(-30, 4040), (82, 4040), (90, 4048), (90, 4170), (76, 4182), (76, 4358), (-30, 4358)], 54, wall=3)
    # the lighters' quay, down at the water between the terrace and the wall
    c.deck([(-30, 4358), (72, 4358), (78, 4364), (78, 4440), (-30, 4440)], 12, wall=0)
    c.stairs(34, 4336, 52, 4378, 12, 54)
    c.box(-20, 4392, 22, 4424, 30, tone=2, skin=LIT, wall=2)
    for x, y, z in ((60, 4376, 19), (66, 4384, 17), (58, 4386, 24), (64, 4428, 18), (40, 4430, 20)):
        c.box(x - 4, y - 4, x + 4, y + 4, z, "forged", 2)
    wreck(c, crown.hulk("bow", 92, 24), 92, 4398, 3, -4, 0, 2)
    house(c, -22, 4074, 44, 4144, 54, 32)
    c.drum(24, 4300, 48, 62, tone=3)
    c.drum(24, 4300, 40, 84, tone=2, skin=LIT)
    c.dome(24, 4300, 36, 86, "forged", .8, 12)
    c.pools.append((30, 4300, 70))
    c.tower(76, 4066, 9, 88)
    for y, x in ((3480, 56), (3545, 78)):
        buttress(c, x, y, 20, 1)
    for y, x in ((3620, 88), (3670, 88), (3744, 74)):
        buttress(c, x, y, 38, 1)
    for y, x in ((4110, 90), (4230, 76), (4320, 76)):
        buttress(c, x, y, 54, 1)
    lance(c, 4, 3916, 40, 84)
    lance(c, 62, 4206, 54, 60)


def east_shore(c):
    # foundry: the Forge's own river led through it and over the wall
    c.deck([(212, 3500), (300, 3500), (300, 3780), (190, 3780), (190, 3640), (204, 3626), (204, 3508)], 24, wall=3)
    with c.aside(520):
        near, along = c.course(FLUME)
        wide = 3.6 + c.noise(13) * 2.6 + 9 * np.exp(-((c.x - 248) ** 2 + (c.y - 3464) ** 2) / 160)
        race = (near < wide) & (c.rise > 0)
        curb = (near < wide + 2.6) & ~race & (c.y > 3500) & (c.rise == 24)
        c.rise[race], c.skin[race] = np.where(c.y > 3498, 20, np.clip(5 + (c.y - 3410) * .13, 4, 17))[race], ROCK
        c.pour(race, near / wide * .8, cooling(c) * .96)
        c.top_coat.lay(curb & (c.noise(5) > .3), "crag", 1)
    house(c, 232, 3530, 304, 3594, 24, 30)
    c.box(236, 3612, 300, 3676, 40, "forged", 2, LIT, wall=2)
    for x in (250, 274):
        c.drum(x, 3644, 8, 74, "forged", 2, PLATED)
        c.brazier(x, 3644, 70, .5)
    c.drum(250, 3742, 22, 44, "forged", 2, PLATED)
    c.dome(250, 3742, 19, 44)
    # inner quay, low, behind the basin
    c.deck([(236, 3780), (300, 3780), (300, 4060), (236, 4060)], 14, wall=0)
    c.box(256, 3800, 300, 3850, 40, tone=2, skin=LIT, wall=2)
    house(c, 252, 3890, 304, 3960, 14, 26)
    c.stairs(262, 4020, 290, 4070, 14, 56)
    # the keep
    c.deck([(182, 4060), (258, 4060), (258, 4070), (300, 4070), (300, 4440), (194, 4440), (194, 4350), (180, 4336), (180, 4062)], 56, wall=3)
    c.box(200, 4120, 300, 4340, 100, tone=2, skin=BANNER, cut=8, wall=4)
    c.box(214, 4170, 300, 4330, 130, "forged", 2, LIT, cut=6, wall=4)
    c.box(232, 4224, 300, 4316, 154, "forged", 2, LIT, cut=6, wall=4)
    c.drum(192, 4246, 27, 62, tone=3, wall=4)
    c.drum(192, 4246, 17, 74, tone=2, skin=LIT, wall=3)
    c.brazier(192, 4246, 74, .6)
    c.tower(204, 4128, 9, 124)
    for y, x, z in ((3560, 204, 24), (3700, 190, 24), (4110, 180, 56), (4310, 180, 56), (4400, 194, 56)):
        buttress(c, x, y, z, -1)
    lance(c, 206, 4380, 56, 60)
    wreck(c, crown.hulk("stern", 84, 26), 218, 3914, 184, 3, 0, 2)


def north_wall(c):
    """West of the span the wall still stands behind its great tower. East of it the sea has the upper hand."""
    c.deck([(-30, 4440), (90, 4440), (90, 4660), (-30, 4660)], 78, skin=BANNER, wall=4)
    c.inlay([(-30, 4544), (88, 4544), (88, 4552), (-30, 4552)], "hewn", 4)
    c.tower(76, 4458, 15, 116)
    c.tower(76, 4640, 11, 100, fire=False)
    c.drum(20, 4608, 42, 104, tone=3, wall=5)
    c.drum(20, 4608, 30, 128, tone=2, skin=LIT, wall=5)
    c.drum(20, 4608, 16, 142, "forged", 2, PLATED)
    c.dome(20, 4608, 13, 142)
    c.deck([(180, 4556), (208, 4552), (236, 4562), (262, 4554), (300, 4560), (300, 4660), (180, 4660)], 78, skin=BANNER, wear=.7, wall=4)
    c.tower(194, 4640, 11, 100, fire=False)
    c.box(230, 4590, 300, 4640, 92, tone=2, wall=3)
    c.box(236, 4596, 300, 4634, 79, tone=1)
    # what came down when it went
    c.deck([(214, 4440), (300, 4440), (300, 4560), (262, 4554), (236, 4562), (208, 4552), (222, 4520), (206, 4492)], 26, wear=.5, tone=2)
    rng = np.random.default_rng(31)
    for k in range(46):
        far = rng.random() ** 1.4
        x, y = 206 + rng.uniform(-14, 80), 4552 - far * 104
        w, d = rng.uniform(4, 9, 2) * (1.2 - far * .5)
        if x - w > 178 + max(0, 4500 - y) * .1:
            c.box(x - w, y - d, x + w, y + d, 58 * (1 - far) ** 1.3 + rng.uniform(3, 14), tone=int(rng.integers(1, 4)))
    c.drum(200, 4470, 13, 30, tone=2, wear=.6)
    c.drum(200, 4470, 8, 21, tone=1)


def build():
    c = Caldera(LENGTH, LOOP, seed=83)
    c.wrecks = []
    for part in (approach, south_wall, lake, forge, citadel_rock, arena):
        part(c)
    lava(c)
    heat = c.heat.copy()
    c.columns()
    c.heat = heat * (c.rise > 0)
    for part in (gate, shore, west_shore, east_shore, north_wall, lanterns):
        part(c)
    c.widen(8, 570, 4840)
    c.light()
    c.paint()
    for sunk, x, y in c.wrecks:
        c.sink(sunk, x, y)
    c.stand()
    c.land |= c.solid
    c.soundings()
    return c


def coded(c):
    """Packed for the sea: depth, distance to the shore, and shadow with how hard the swell breaks."""
    marks = c.wet * 128 + np.round(np.clip(c.surf, 0, 1) * 7).astype(int) * 8
    return np.dstack([255 - np.where(c.land, 255, np.minimum(c.depth, 249)), np.round(c.shore / 48 * 255), 255 - marks, np.full(c.shape, 255)]).astype(np.uint8)


LIFE = [
    dict(sprite="jelly", x=170, y=290, vx=5, vy=3, count=9, layer="swarm"),
    dict(sprite="petrel", tag="ne", x=20, y=330, vx=44, vy=10, count=5, layer="air"),
    dict(sprite="petrel", tag="nw", x=250, y=1180, vx=-46, vy=8, count=6, layer="air"),
    dict(sprite="jelly", x=90, y=1520, vx=5, vy=3, count=12, layer="swarm"),
    dict(sprite="wreck_bow", x=135, y=2070, radius=112, hulls=4, layer="eye"),
    dict(sprite="jelly", x=80, y=2620, vx=5, vy=3, count=10, layer="swarm"),
    dict(sprite="petrel", tag="ne", x=60, y=3380, vx=40, vy=12, count=5, layer="air"),
    dict(sprite="petrel", tag="nw", x=230, y=3700, vx=-42, vy=6, count=4, layer="air"),
    dict(sprite="petrel", tag="ne", x=30, y=4760, vx=48, vy=8, count=6, layer="air"),
    dict(sprite="jelly", x=60, y=4900, vx=5, vy=3, count=8, layer="swarm"),
    dict(sprite="wreck_bow", x=135, y=5175, layer="hold"),
    dict(sprite="jelly", x=214, y=5440, vx=-4, vy=3, count=9, layer="swarm"),
]


def tiles():
    c = build()
    maps, bed, ground, glow, pieces = coded(c), c.floor(), c.ground.image(), c.glowing, []
    for name, x, y, at in c.cells(LOOP[1]):
        h, w = maps[at].shape[:2]
        layers = [("chart", [maps[at]]), ("seabed", [bed[at]]), ("ground", [ground[at]]), ("standing", [c.over[at]])] + ([("glow", [glow[at]])] if glow[at].any() else [])
        aseio.write(ART / f"world/crown_{name}.aseprite", (w, h), layers, [100], (), (), COLOURS, hidden=("chart",))
        pieces.append(dict(chunk=f"crown_{name}", x=int(x), y=int(y)))
    solid = c.land[c.top - LOOP[1]:, EDGE:-EDGE]
    stage.save(dict(sector=3, width=270, length=LENGTH, loop=LOOP, speed=60, pieces=pieces, life=LIFE, fires=[[round(v, 2) for v in f] for f in c.fires], falls=c.falls(), pools=c.pools, sparks=c.sparks,
                    race=[[c.shift(x, y), int(y + 38 - 29 * k / (len(RACE) - 1))] for k, (x, y) in enumerate(RACE)], lanes=stage.agreed(solid, ART / "world/sector3.json")), ART / "world/sector3.json")


def bridge():
    """The span between the gate towers, flown over by aircraft and passed under by hulls. Same rules, its own small chart."""
    c = Caldera(120, [120, 240], seed=89, spare=0)
    c.columns()
    c.box(76, 100, 194, 128, 14, tone=3, wall=4)
    c.inlay([(76, 112), (194, 112), (194, 116), (76, 116)], "hewn", 4)
    for x in (112, 158):
        c.drum(x, 104, 5, 26, tone=3)
        c.brazier(x, 104, 24, .3)
    c.light()
    c.paint()
    at = (slice(c.top - 170, c.top - 90), slice(71 + EDGE, 199 + EDGE))
    aseio.write(ART / "world/crown_bridge.aseprite", (128, 80), [("ground", [c.ground.image()[at]])], [100], (), (), COLOURS)


JOBS = {"world/crown_land": tiles, "world/crown_bridge": bridge}


def look(path, y0, y1, scale=2):
    """A rough picture of a stretch without the game: python fortress.py out.png 700 1300"""
    from PIL import Image
    c = build()
    image = c.image()
    sea = np.zeros((*c.shape, 3), np.uint8) + np.array([9, 18, 32], np.uint8)
    seen = image[..., 3] > 0
    bed = c.floor()
    sea[bed[..., 3] > 0] = bed[bed[..., 3] > 0][:, :3]
    sea[seen] = image[seen][:, :3]
    over = c.over[..., 3] > 0
    sea[over] = c.over[over][:, :3]
    for k, (a, b) in enumerate(zip(y0, y1)):
        Image.fromarray(sea[c.top - b:c.top - a, EDGE:-EDGE]).resize((270 * scale, (b - a) * scale), 0).save(path.replace(".png", f"_{k}.png"))


if __name__ == "__main__":
    import sys
    spots = [int(v) for v in sys.argv[2:]]
    look(sys.argv[1], spots[::2], spots[1::2])
