"""Sector 3, the Crown: a drowned caldera and the fortress on its rim.

Up the route: moonlit teeth in open sea, the Gate through the south wall, the Black Water, the Forge's lava coming down to the sea,
the citadel climbing both shores to the north wall and its bridge, then open water where THE CROWN waits.
"""
import numpy as np
from scipy import ndimage

import aseio
import palette
import stage
from caldera import BANNER, COURSED, LIT, PILLARS, PLATED, PORTAL, Caldera
from chart import EDGE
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
    c.massif([(300, 3330), (230, 3310), (190, 3220), (182, 3110), (164, 3010), (160, 2900), (176, 2810), (216, 2750), (250, 2660), (300, 2600)], 66, 60, lip=.3, rough=12)
    c.massif([(-40, 3350), (30, 3330), (70, 3270), (84, 3180), (72, 3090), (40, 3020), (-40, 2990)], 16, 26, lip=.5, rough=8)
    c.massif([(-40, 2800), (14, 2780), (24, 2720), (8, 2670), (-40, 2660)], 30, 18, rough=10)


def citadel_rock(c):
    c.massif([(-40, 4720), (40, 4716), (86, 4680), (92, 4600), (88, 4400), (96, 4240), (88, 4060), (96, 3900), (84, 3740), (90, 3600), (78, 3470), (40, 3410), (-40, 3400)], 14, 14, lip=.7, rough=6)
    c.massif([(300, 4740), (226, 4724), (186, 4670), (180, 4580), (184, 4380), (172, 4220), (180, 4040), (188, 3900), (182, 3760), (196, 3620), (216, 3480), (300, 3440)], 16, 14, lip=.7, rough=6)
    c.massif([(-40, 4730), (50, 4722), (88, 4660), (90, 4560), (84, 4470), (-40, 4460)], 50, 16, lip=.7, rough=8)
    c.massif([(300, 4750), (226, 4730), (184, 4660), (182, 4560), (188, 4470), (300, 4460)], 50, 16, lip=.7, rough=8)


def arena(c):
    c.massif([(-40, 5120), (6, 5110), (28, 5070), (22, 5020), (-40, 4990)], 22, 14, rough=8)
    c.massif([(300, 5330), (262, 5322), (244, 5280), (254, 5230), (300, 5210)], 24, 14, rough=8)
    c.massif([(38, 5060), (48, 5056), (46, 5042), (36, 5044)], 9, 7, rough=4)


RACE = [(236, 3044), (216, 3012), (206, 2960), (190, 2922), (178, 2880), (170, 2820)]


def lava(c):
    crater, near, _ = c.carve([(238, 3044), (246, 3052), (242, 3062), (234, 3056)], 14, 38, 8)
    c.pour(crater, near * .7, 1.1)
    bed, near, _ = c.carve(RACE, 5, (36, 20), 5)
    c.pour(bed, near, 1.05)
    for points in ([(-10, 3300), (20, 3280), (34, 3240), (60, 3220), (78, 3180)], [(34, 3240), (24, 3190), (44, 3150), (40, 3100), (58, 3070)], [(24, 3190), (-10, 3160)], [(44, 3150), (74, 3130)],
                   [(262, 3300), (240, 3240), (214, 3210), (200, 3150)], [(240, 3240), (262, 3190), (250, 3130)], [(262, 2990), (252, 2920), (262, 2860), (240, 2800)]):
        bed, near, _ = c.carve(points, 1.8, 5 if points[0][0] < 100 else 24, 3)
        c.pour(bed, near, .7)


def buttress(c, x, y, height, side, reach=12, half=7):
    """A pier against the wall of a terrace, stepping down into the lane."""
    a, b = sorted((x, x + side * reach))
    c.box(a, y - half, b, y + half, height * .55, tone=3)
    a, b = sorted((x, x + side * reach * .55))
    c.box(a, y - half + 2, b, y + half - 2, height + 5, tone=3)


def lance(c, x, y, z, height=46):
    c.lances.append((x, y, z, height))
    c.box(x - 6, y - 5, x + 6, y + 5, z + 5, tone=4)


def gate(c):
    for side in (-1, 1):
        at = lambda x: 135 + side * x
        rect = lambda a, b, y0, y1: [(min(at(a), at(b)), y0), (max(at(a), at(b)), y0), (max(at(a), at(b)), y1), (min(at(a), at(b)), y1)]
        c.deck(rect(52, 150, 880, 1050), 60, wall=4)
        c.inlay(rect(76, 82, 884, 1046), "hewn", 4)
        c.inlay(rect(56, 150, 962, 968), "hewn", 4)
        for y, z in ((806, 88), (1098, 82)):
            c.tower(at(61), y, 13, z)
        c.box(min(at(75), at(96)), 800, max(at(75), at(96)), 812, 66, tone=2, wall=3)
    c.box(-14, 990, 40, 1030, 74, tone=2, skin=LIT)
    c.roof(-16, 988, 42, 1032, 76)
    c.box(-14, 896, 34, 940, 72, tone=2, skin=LIT)
    c.roof(-16, 894, 36, 942, 74)
    c.drum(244, 1000, 26, 70, tone=3)
    c.drum(244, 1000, 21, 80, "forged", 2, PLATED)
    c.dome(244, 1000, 18, 80)
    c.drum(240, 912, 12, 74, "forged", 2, PLATED)
    c.dome(240, 912, 10, 74)


def shore(c):
    tall = (30, 9, 28, 31, 14, 30, 5, 26, 29, 8, 22, 30, 12, 4, 24, 7, 10, 3)
    for k, (y, x) in enumerate((y, x) for y in range(1330, 1640, 36) for x in (232, 206)):
        c.drum(x - (y - 1330) // 7, y, 5, tall[k % 18], tone=4)
    c.deck([(246, 1310), (300, 1310), (300, 1440), (246, 1440)], 40, wall=3)
    c.box(258, 1340, 300, 1400, 62, tone=2, skin=PILLARS)
    c.roof(255, 1337, 303, 1403, 64)
    for x, y, h in ((44, 1440, 20), (58, 1476, 9), (40, 1500, 15)):
        c.drum(x, y, 5, h, tone=4)


def west_shore(c):
    c.deck([(-30, 3452), (44, 3452), (56, 3464), (56, 3520), (78, 3520), (78, 3580), (62, 3580), (62, 3700), (-30, 3700)], 20, wall=3)
    c.inlay([(38, 3460), (43, 3460), (43, 3696), (38, 3696)], "hewn", 4)
    c.box(-20, 3490, 24, 3546, 44, tone=2, skin=LIT)
    c.roof(-22, 3488, 26, 3548, 46)
    c.box(-20, 3592, 28, 3656, 50, tone=2, skin=LIT)
    c.roof(-22, 3590, 30, 3658, 52)
    c.deck([(-30, 3700), (74, 3700), (84, 3710), (84, 3880), (70, 3880), (70, 4040), (-30, 4040)], 38, wall=3)
    c.stairs(38, 3672, 60, 3716, 20, 38)
    c.box(-24, 3764, 66, 3900, 42, tone=4)
    c.box(-20, 3772, 60, 3892, 46, tone=4)
    c.box(-14, 3780, 54, 3884, 74, tone=3, skin=PILLARS)
    c.roof(-18, 3776, 58, 3888, 76, pitch=.4)
    lance(c, 14, 3944, 38, 62)
    c.deck([(-30, 4040), (82, 4040), (90, 4048), (90, 4180), (76, 4180), (76, 4440), (-30, 4440)], 54, wall=3)
    c.stairs(6, 4008, 40, 4056, 38, 54)
    c.box(-20, 4096, 46, 4160, 86, tone=2, skin=LIT)
    c.roof(-22, 4094, 48, 4162, 88)
    c.drum(24, 4300, 48, 62, tone=3, wall=0)
    c.drum(24, 4300, 40, 84, tone=2, skin=LIT)
    c.dome(24, 4300, 36, 86, "forged", .8, 12)
    c.tower(76, 4066, 9, 86)
    for y in (3480, 3560, 3640):
        buttress(c, 62 if y != 3560 else 78, y, 20, 1)
    for y, x in ((3740, 84), (3810, 84), (3930, 70), (3996, 70)):
        buttress(c, x, y, 38, 1)
    for y, x in ((4110, 90), (4230, 76), (4320, 76), (4390, 76)):
        buttress(c, x, y, 54, 1)


def east_shore(c):
    c.deck([(212, 3500), (300, 3500), (300, 3780), (190, 3780), (190, 3640), (204, 3626), (204, 3508)], 22, wall=3)
    c.box(228, 3530, 300, 3600, 54, "forged", 2, LIT)
    c.roof(226, 3528, 304, 3602, 56)
    c.drum(246, 3690, 25, 40, "forged", 2, PLATED)
    c.dome(246, 3690, 22, 40)
    c.deck([(196, 3780), (300, 3780), (300, 4060), (182, 4060), (182, 3940), (196, 3926)], 40, wall=3)
    c.inlay([(196, 3850), (300, 3850), (300, 3856), (196, 3856)], "hewn", 4)
    c.deck([(180, 4060), (300, 4060), (300, 4440), (194, 4440), (194, 4350), (180, 4336)], 56, wall=3)
    c.stairs(212, 4016, 252, 4076, 40, 56)
    c.box(200, 4120, 300, 4340, 100, tone=2, skin=BANNER, cut=8, wall=4)
    c.box(214, 4170, 300, 4330, 128, "forged", 2, LIT, cut=6, wall=4)
    c.box(232, 4220, 300, 4310, 150, "forged", 2, PLATED, cut=6, wall=4)
    c.tower(204, 4128, 9, 122)
    lance(c, 206, 3890, 40, 58)
    lance(c, 262, 3890, 40, 58)
    for y, x, z in ((3560, 204, 22), (3700, 190, 22), (3820, 196, 40), (3890, 196, 40), (3990, 182, 40), (4110, 180, 56), (4200, 180, 56), (4290, 180, 56), (4400, 194, 56)):
        buttress(c, x, y, z, -1)


def north_wall(c):
    c.deck([(-30, 4440), (90, 4440), (90, 4660), (-30, 4660)], 78, skin=BANNER, wall=4)
    c.deck([(180, 4440), (300, 4440), (300, 4660), (180, 4660)], 78, skin=BANNER, wall=4)
    c.inlay([(-30, 4544), (88, 4544), (88, 4552), (-30, 4552)], "hewn", 4)
    c.inlay([(182, 4544), (300, 4544), (300, 4552), (182, 4552)], "hewn", 4)
    for x in (76, 194):
        c.tower(x, 4458, 15, 116)
        c.tower(x, 4640, 11, 100, fire=False)
    c.box(-20, 4580, 40, 4630, 98, tone=2, skin=LIT)
    c.roof(-22, 4578, 42, 4632, 100)
    c.box(226, 4580, 300, 4630, 98, tone=2, skin=LIT)
    c.roof(224, 4578, 302, 4632, 100)


def build():
    c = Caldera(LENGTH, LOOP, seed=83)
    c.lances = []
    for part in (approach, south_wall, lake, forge, citadel_rock, arena):
        part(c)
    lava(c)
    heat = c.heat.copy()
    c.columns()
    c.heat = heat * (c.rise > 0)
    for part in (gate, shore, west_shore, east_shore, north_wall):
        part(c)
    c.light()
    c.paint()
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
    dict(sprite="wreck_bow", x=135, y=2070, radius=96, hulls=4, layer="eye"),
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
        layers = [("chart", [maps[at]]), ("seabed", [bed[at]]), ("ground", [ground[at]])] + ([("glow", [glow[at]])] if glow[at].any() else [])
        aseio.write(ART / f"world/crown_{name}.aseprite", (w, h), layers, [100], (), (), COLOURS, hidden=("chart",))
        pieces.append(dict(chunk=f"crown_{name}", x=int(x), y=int(y)))
    solid = c.land[c.top - LOOP[1]:, EDGE:-EDGE]
    stage.save(dict(sector=3, width=270, length=LENGTH, loop=LOOP, speed=60, pieces=pieces, life=LIFE, fires=[[round(v, 2) for v in f] for f in c.fires], falls=c.falls(),
                    race=[[x, int(y + 36 - 16 * k / (len(RACE) - 1))] for k, (x, y) in enumerate(RACE)], lanes=stage.lanes(solid)), ART / "world/sector3.json")


def bridge():
    """The span between the gate towers, flown over by aircraft and passed under by hulls. Same rules, its own small chart."""
    c = Caldera(120, [120, 240], seed=89, spare=0)
    c.columns()
    c.box(80, 100, 190, 128, 14, tone=3, wall=4)
    c.inlay([(80, 112), (190, 112), (190, 116), (80, 116)], "hewn", 4)
    for x in (112, 158):
        c.drum(x, 104, 5, 26, tone=3)
        c.brazier(x, 104, 24, .3)
    c.light()
    c.paint()
    at = (slice(c.top - 170, c.top - 90), slice(75 + EDGE, 195 + EDGE))
    aseio.write(ART / "world/crown_bridge.aseprite", (120, 80), [("ground", [c.ground.image()[at]])], [100], (), (), COLOURS)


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
    for k, (a, b) in enumerate(zip(y0, y1)):
        Image.fromarray(sea[c.top - b:c.top - a, EDGE:-EDGE]).resize((270 * scale, (b - a) * scale), 0).save(path.replace(".png", f"_{k}.png"))


if __name__ == "__main__":
    import sys
    spots = [int(v) for v in sys.argv[2:]]
    look(sys.argv[1], spots[::2], spots[1::2])
