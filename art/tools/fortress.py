"""Sector 3, the Crown: a drowned caldera and the fortress on its rim.

Up the route: moonlit teeth in open sea, the Gate through the south wall, the Black Water, the Forge's lava coming down to the sea,
the citadel climbing both shores to the north wall and its bridge, then open water where THE CROWN waits.
"""
import numpy as np
from scipy import ndimage

import aseio
import crown
import ground3
import palette
import stage
import structures
from caldera import BANNER, FLUTED, LIT, PILLARS, PLATED, ROCK, Caldera
from chart import CODE, EDGE, curve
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
    for shape in ([(60, 4140), (96, 4134), (99, 4090), (94, 4056), (60, 4040)], [(60, 4374), (88, 4362), (98, 4310), (92, 4266), (60, 4256)], [(60, 4500), (96, 4494), (99, 4450), (60, 4444)], [(60, 3690), (100, 3680), (106, 3650), (98, 3618), (60, 3610)]):
        c.massif(shape, 12, 10, lip=.7, rough=5)
    for shape in ([(230, 4150), (174, 4146), (167, 4104), (174, 4060), (230, 4050)], [(230, 4290), (174, 4284), (164, 4246), (174, 4212), (230, 4206)]):
        c.massif(shape, 12, 10, lip=.7, rough=5)
    for x, y, r in ((62, 3850, 9), (218, 4010, 10), (232, 3826, 8)):
        c.massif([(x - r, y), (x, y + r), (x + r, y), (x, y - r)], 9, 7, rough=4)


def arena(c):
    c.massif([(-40, 5120), (6, 5110), (28, 5070), (22, 5020), (-40, 4990)], 22, 14, rough=8)
    c.massif([(300, 5330), (262, 5322), (244, 5280), (254, 5230), (300, 5210)], 24, 14, rough=8)
    c.massif([(38, 5060), (48, 5056), (46, 5042), (36, 5044)], 9, 7, rough=4)


RACE = [(238, 3050), (241, 3026), (222, 3008), (198, 2992), (192, 2966), (212, 2948), (242, 2936), (250, 2910), (230, 2888), (200, 2876), (184, 2850), (192, 2822), (210, 2800), (200, 2774), (176, 2756), (146, 2732)]
STEPS = [(0, 48), (.17, 37), (.4, 25), (.65, 14), (.86, 5)]
BRANCH = [(246, 2922), (249, 2892), (230, 2862), (240, 2830), (224, 2796), (232, 2762), (248, 2734), (236, 2700), (244, 2664), (232, 2620)]
FLUME = [(256, 3634), (250, 3608), (232, 3600), (216, 3590), (208, 3572), (216, 3550), (222, 3530), (212, 3510), (208, 3490), (224, 3474), (240, 3462), (232, 3440), (212, 3426), (206, 3400)]
SPILL = [(242, 3466), (258, 3446), (252, 3420), (264, 3396)]


def lava(c):
    c.stream(RACE, 6.5, STEPS)
    c.stream(BRANCH, 4.5, [(0, 25), (.22, 18), (.52, 11), (.85, 4)])
    with c.aside(500):
        crater = np.hypot((c.x - 240) / 19, (c.y - 3056) / 14) + (c.noise(12) - .5) * .4
        c.rise = np.where((c.rise > 0) & (crater < 1.35), np.minimum(c.rise, 48 + np.clip((crater - 1) / .35, 0, 1) * 30), c.rise)
        c.pour((crater < 1) & (c.rise > 0), crater * .4, 1.1)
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
    for x, y in ((50, 3475), (70, 3540), (80, 3600), (80, 3694), (68, 3760), (210, 3520), (196, 3750), (242, 3800), (242, 3870), (242, 3940), (242, 4010), (102, 4084), (102, 4112),
                 (46, 4196), (92, 4324), (70, 4368), (72, 4434), (170, 4084), (200, 4200), (200, 4310), (216, 4384), (82, 4500), (82, 4570), (188, 4610), (78, 900), (78, 1030), (192, 900), (192, 1030)):
        c.lantern(x, y, c.level(x, y))


def raise_(c, model, x, y, z=0, heading=0):
    """Something open enough to see under, set on the chart whole."""
    c.add(structures.show(model.moved(dz=z), (141, 141), heading=heading).image(), x, y, 0, False)


def column(c, x, y, tall, r=5):
    """A shaft snapped off, one shard of it still standing up at the back."""
    c.drum(x, y, r, tall, tone=4, skin=FLUTED, kerb=False, wear=1)
    d = np.hypot(c.x - x, c.y - y) < r
    shard = (c.y - y) * .8 - (c.x - x) * .6 > 1.6
    c.rise[d] = (tall + np.where(shard, 3, 0))[d]
    c.top_coat.lay(d, "hewn", np.where(shard, 5, 3))


def colonnade(c):
    """The drowned forum's double row. Where two still face each other they carry their beam; the rest lies where the wave left it."""
    row = lambda x, y: x - (y - 1330) // 7
    for y, turn in ((1352, 82), (1424, 86), (1562, 80)):
        raise_(c, crown.portico(29), row(219, y), y, 0, turn)
    for x, y, tall in ((206, 1318, 15), (232, 1390, 24), (206, 1388, 9), (206, 1470, 25), (232, 1500, 12), (206, 1526, 16), (232, 1600, 20), (206, 1626, 8)):
        column(c, row(x, y), y, tall)
    c.fallen(184, 1446, 200, 1460, 5)
    c.fallen(186, 1494, 214, 1484, 5)
    c.fallen(194, 1596, 201, 1622, 5)
    for x, y in ((206, 1500), (206, 1598)):
        c.box(row(x, y) - 8, y - 6, row(x, y) + 8, y + 6, 5, tone=2)


def shore(c):
    colonnade(c)
    c.deck([(246, 1310), (300, 1310), (300, 1440), (246, 1440)], 40, wall=3)
    house(c, 256, 1338, 304, 1404, 40, 24, PILLARS)
    for x, y, h in ((44, 1440, 20), (40, 1500, 15)):
        column(c, x, y, h)
    c.fallen(48, 1462, 57, 1484, 5)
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
    # the oracle's apse, out over the water
    c.drum(83, 3650, 23, 38, wall=3)
    c.drum(84, 3650, 13, 44, tone=4)
    c.drum(84, 3650, 9, 47, tone=2)
    for turn in np.radians((-80, -40, 0, 40, 80)):
        c.drum(84 + np.cos(turn) * 18, 3650 + np.sin(turn) * 18, 2.5, 60, tone=4, skin=FLUTED, kerb=False)
    c.brazier(84, 3650, 47, .5)
    # a mole of tipped stone with its light
    rng = np.random.default_rng(12)
    for k in np.linspace(0, 1, 13):
        x, y = 72 + k * 14, 3512 - k * 46
        c.box(x - rng.uniform(4, 7), y - rng.uniform(4, 6), x + rng.uniform(4, 7), y + rng.uniform(4, 6), rng.integers(6, 13), tone=int(rng.integers(2, 4)))
    # processional stair, down into the harbour
    away = np.hypot(c.x + 6, (c.y - 3916) * 1.05)
    for k in range(9):
        c.deck((away < 100 - k * 7) & (c.x < 110) & (c.y > 3790) & (c.y < 4046), 2 + k * 4, tone=4 if k < 8 else 3, tile=(10, 10))
    c.drum(6, 3916, 22, 40, tone=4)
    # the great dome
    c.deck([(-30, 4040), (92, 4040), (108, 4056), (108, 4118), (96, 4130), (52, 4130), (52, 4246), (76, 4254), (76, 4358), (-30, 4358)], 54, wall=3)
    c.deck((np.hypot(c.x - 40, c.y - 4300) < 60) & (c.x > 40), 54, wall=3)
    # the water gate: a dock let into the terrace, its stair, and a lighter alongside
    c.flood([(54, 4136), (110, 4126), (114, 4250), (92, 4250), (54, 4244)])
    c.deck([(52, 4130), (68, 4130), (68, 4246), (52, 4246)], 9, tone=3, wall=0)
    c.stairs(54, 4206, 64, 4246, 9, 50)
    for y in (4186, 4214):
        c.box(68, y - 3, 73, y + 3, 11, "forged", 2)
    wreck(c, crown.hulk("bow", 70, 18), 86, 4212, 3, 0, 0, 1)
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
    c.tower(94, 4064, 10, 92)
    for x, y in ((60, 4100), (84, 4100)):
        c.box(x - 6, y - 6, x + 6, y + 6, 58, tone=4)
        c.obelisk(x, y, 3, 58, 26)
    for y, x in ((3480, 56), (3545, 78)):
        buttress(c, x, y, 20, 1)
    for y, x in ((3594, 88), (3744, 74)):
        buttress(c, x, y, 38, 1)
    for y, x in ((4342, 76),):
        buttress(c, x, y, 54, 1)
    lance(c, 4, 3916, 40, 84)
    lance(c, 82, 4284, 54, 60)


def east_shore(c):
    # foundry: the lava leaves the crucible house by an arch, casts its pigs and is let down over the wall in two arms
    c.deck([(226, 3500), (300, 3500), (300, 3780), (204, 3780), (190, 3766), (190, 3690), (190, 3640), (196, 3626), (196, 3540), (206, 3526), (206, 3508)], 24, wall=3)
    c.deck([(228, 3596), (300, 3596), (300, 3700), (228, 3700)], 34, wall=2)
    bed = c.stream(FLUME, 4.6, [(0, 34), (.12, 22), (.5, 16), (.62, 9), (.88, 4)], 1.5)
    c.stream(SPILL, 3.6, [(0, 9), (.6, 4)], 1.4)
    runner = c.plan([(222, 3604), (225, 3604), (225, 3652), (222, 3652)])
    moulds = np.zeros(c.shape, bool)
    for y in range(3612, 3652, 6):
        moulds |= c.plan([(202, y), (222, y), (222, y + 3), (202, y + 3)])
    c.box(199, 3608, 228, 3655, 25, "forged", 1, wear=1)
    for m, hot in ((runner, 1), (moulds, .97)):
        c.rise[m], c.skin[m] = 23, ROCK
        c.heat[m] = (hot - np.floor((c.y - 3612) / 6).clip(0, 6) * .05)[m]
        c.bare[m] = True
    curb = ndimage.binary_dilation(bed, iterations=3) & ~bed & (c.y > 3503) & (c.y < 3600)
    c.rise[curb], c.skin[curb], c.stuff[curb] = 27, PLATED, CODE["forged"]
    c.top_coat.lay(curb, "forged", 3)
    c.box(238, 3620, 300, 3676, 58, "forged", 2, LIT, wall=2)
    c.top_coat.lay(c.plan([(238, 3620), (300, 3620), (300, 3676), (238, 3676)]) & (np.floor(c.y) % 7 == 0), "forged", 1)
    for x, tall in ((248, 92), (270, 80)):
        c.drum(x, 3656, 8, tall, "forged", 2, PLATED)
        c.brazier(x, 3656, tall - 4, .5)
    house(c, 238, 3512, 304, 3558, 24, 24)
    c.drum(250, 3742, 22, 44, "forged", 2, PLATED)
    c.dome(250, 3742, 19, 44)
    # the loading pier and its crane
    c.box(174, 3662, 194, 3690, 14, tone=2)
    for x, y in ((180, 3684), (187, 3685), (181, 3667)):
        c.box(x - 3, y - 3, x + 3, y + 3, 19, "forged", 2)
    raise_(c, crown.crane(), 200, 3677, 24)
    # inner quay, low, behind the basin
    c.deck([(236, 3780), (300, 3780), (300, 4060), (236, 4060)], 14, wall=0)
    c.box(256, 3800, 300, 3850, 40, tone=2, skin=LIT, wall=2)
    house(c, 252, 3890, 304, 3960, 14, 26)
    c.stairs(262, 4020, 290, 4070, 14, 56)
    # the keep
    c.deck([(174, 4060), (258, 4060), (258, 4070), (300, 4070), (300, 4440), (226, 4440), (219, 4420), (222, 4404), (208, 4392), (206, 4372), (194, 4358), (194, 4196), (206, 4186), (206, 4146), (174, 4146), (164, 4136), (164, 4070)], 56, wall=3)
    # where a boat is met: a landing in the crook of the wall
    c.flood([(158, 4152), (184, 4146), (204, 4150), (204, 4190), (184, 4206), (158, 4204)])
    c.deck([(188, 4146), (206, 4146), (206, 4190), (188, 4190)], 8, tone=3, wall=0)
    c.stairs(196, 4150, 206, 4186, 8, 50)
    # the wall that slid into the lane
    c.flood([(196, 4364), (224, 4408), (228, 4440), (180, 4440), (176, 4380)])
    rng = np.random.default_rng(44)
    for k in range(26):
        t, off = rng.random(), rng.uniform(-13, 7)
        x, y = 196 + t * 26 + off, 4366 + t * 66 - off * .5
        w, d = rng.uniform(3, 8, 2)
        c.box(x - w, y - d, x + w, y + d, 6 + (off + 13) * 1.5 + rng.uniform(0, 7), tone=int(rng.integers(1, 4)))
    c.box(200, 4120, 300, 4340, 100, tone=2, skin=BANNER, cut=8, wall=4)
    c.box(214, 4170, 300, 4330, 130, "forged", 2, LIT, cut=6, wall=4)
    c.box(232, 4224, 300, 4316, 154, "forged", 2, LIT, cut=6, wall=4)
    c.drum(188, 4246, 30, 62, tone=3, wall=4)
    c.drum(188, 4246, 19, 78, tone=2, skin=LIT, wall=3)
    c.brazier(188, 4246, 78, .6)
    c.tower(180, 4122, 11, 112)
    for y, x, z in ((3580, 196, 24), (3730, 190, 24), (4310, 194, 56), (4342, 194, 56)):
        buttress(c, x, y, z, -1)
    lance(c, 208, 4336, 56, 60)
    wreck(c, crown.hulk("stern", 84, 26), 218, 3914, 184, 3, 0, 2)


TERRACE, KEEP = 4040, 4060


def buttresses(c):
    """Battered piers holding the two great terraces up against the water."""
    for y, height, spots in ((TERRACE, 54, (12, 78)), (KEEP, 56, (184, 232))):
        for x in spots:
            c.box(x - 6, y - 10, x + 6, y + 1, height * .34, tone=2)
            c.box(x - 4, y - 6, x + 4, y + 1, height * .8, tone=3)


def dress(c):
    """What a wall shows when it has stood in the wet for a century: a string course, blind arches, drains with their stains, a window where somebody is still in."""
    c.string(TERRACE, -30, 96, 40)
    c.string(KEEP, 168, 262, 42)
    for x in (32, 56):
        c.arch(x, TERRACE, 8, 27)
    c.window(32, TERRACE, 13)
    c.drain(94, TERRACE, 29)
    c.drain(67, TERRACE, 33)
    c.drain(206, KEEP, 31)
    for x in (246, 253):
        c.window(x, KEEP, 24)
    c.arch(216, KEEP, 7, 22)
    c.drain(238, 3500, 13)
    c.drain(28, 3452, 11)


def north_wall(c):
    """West of the span the wall still stands behind its great tower. East of it the sea has the upper hand."""
    c.deck([(-30, 4440), (90, 4440), (90, 4660), (-30, 4660)], 78, skin=BANNER, wall=4)
    c.inlay([(-30, 4544), (88, 4544), (88, 4552), (-30, 4552)], "hewn", 4)
    c.deck([(84, 4442), (100, 4442), (107, 4449), (107, 4474), (100, 4482), (84, 4482)], 58, wall=3)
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
    for part in (gate, shore, west_shore, east_shore, buttresses, north_wall, lanterns):
        part(c)
    c.widen(8, 570, 4840)
    c.light()
    c.paint()
    dress(c)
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
    ground3.write()
    maps, bed, ground, glow, pieces = coded(c), c.floor(), ground3.lay(c.ground.image(), c.top), c.glowing, []
    for name, x, y, at in c.cells(LOOP[1]):
        h, w = maps[at].shape[:2]
        layers = [("chart", [maps[at]]), ("seabed", [bed[at]]), ("ground", [ground[at]]), ("standing", [c.over[at]])] + ([("glow", [glow[at]])] if glow[at].any() else [])
        aseio.write(ART / f"world/crown_{name}.aseprite", (w, h), layers, [100], (), (), COLOURS, hidden=("chart",))
        pieces.append(dict(chunk=f"crown_{name}", x=int(x), y=int(y)))
    solid = c.land[c.top - LOOP[1]:, EDGE:-EDGE]
    stage.save(dict(sector=3, width=270, length=LENGTH, loop=LOOP, speed=60, pieces=pieces, life=LIFE, fires=[[round(v, 2) for v in f] for f in c.fires], falls=c.falls(), pools=c.pools, sparks=c.sparks,
                    race=[[c.shift(x, y), int(y + [z for at, z in STEPS if at <= k / (len(RACE) - 1)][-1])] for k, (x, y) in enumerate(RACE)], lanes=stage.agreed(solid, ART / "world/sector3.json")), ART / "world/sector3.json")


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
