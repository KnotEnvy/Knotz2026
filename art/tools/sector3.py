"""Sector 3 chunks, drawn in playfield x: scattered rocks, the ring wall, the fortress, the eye."""
import numpy as np

import crown as C
from basalt import Cliff
from forge import rect
from terrain import paint

def teeth_west():
    """Three broken stacks in a row, each standing in the last one's surf."""
    y = Cliff(-24, 110, 300, seed=7)
    y.ridge([(8, 250, 46, 26), (4, 226, 40, 44)]).ridge([(40, 168, 30, 58), (46, 150, 22, 40)]).ridge([(66, 96, 17, 34)]).ridge([(20, 84, 20, 16)])
    y.raise_columns().scree(24)
    return y.finish(silt=70)


def stack_east():
    """One great stack with its head higher than anything near it, and the stump of its twin."""
    y = Cliff(170, 294, 230, seed=16)
    y.ridge([(244, 140, 38, 62), (256, 128, 34, 74)], .7).ridge([(206, 178, 20, 22)]).ridge([(284, 196, 34, 24)])
    y.raise_columns(size=10).scree(24)
    return y.finish(silt=70)


def arch_east():
    """A sea arch: the ridge walks off the shore, bridges a channel and comes down on a pier of its own."""
    y = Cliff(120, 294, 230, seed=23)
    y.ridge([(316, 124, 52, 44), (284, 120, 24, 50)], .8).ridge([(158, 142, 19, 44)], .6).ridge([(150, 180, 12, 10)])
    y.raise_columns(size=8)
    y.rise[:] = 0
    y.ridge([(156, 142, 13, 56), (190, 128, 12, 62), (232, 122, 12, 62), (286, 122, 16, 58)], .3, rough=.15)
    y.raise_columns(size=8, step=3, floor=20, lift=40)
    y.scree(22)
    under = y.path([(168, 122), (206, 112), (262, 108)], 9) & ~y.solid
    paint(y.seabed, under & (y.noise(5, 9) > .3), "abyss", 0)
    return y.finish(silt=70)


def causeway():
    """A pavement of cut columns stepping down into the sea, pools of living light left in the low ones."""
    y = Cliff(-24, 130, 360, seed=31)
    y.ridge([(-30, 40, 46, 40), (-24, 180, 60, 34), (-30, 330, 50, 40)], .8)
    y.ridge([(-20, 110, 90, 12), (10, 200, 96, 12), (-20, 290, 80, 10)], .45, rough=.25)
    y.ridge([(70, 120, 26, 8), (96, 170, 22, 6)], .5)
    y.raise_columns(size=12, step=3, jitter=.3)
    low = (y.rise > 4) & (y.rise < 9) & (y.noise(16, 5) > .6)
    pools = low & (y.ground[..., 3] > 0)
    paint(y.ground, pools, "biolum", 0)
    paint(y.ground, pools & np.roll(~pools, -1, 0), "biolum", 1)
    paint(y.glow, pools & (y.noise(4, 6) > .66), "biolum", 1)
    y.scree(26)
    return y.finish(silt=90)


def needles():
    """Five needles on a drowned reef, shrinking as they go out."""
    y = Cliff(150, 294, 330, seed=41)
    for x, at, r, h in ((268, 80, 26, 66), (232, 134, 17, 52), (258, 190, 22, 60), (206, 206, 13, 34), (230, 268, 15, 40), (282, 276, 24, 46), (184, 252, 9, 16)):
        y.ridge([(x, at, r, h)], .6)
    y.raise_columns(size=8).scree(28)
    return y.finish(silt=100)


def wreck_reef():
    """A cruiser that came looking for the Crown, broken across a reef."""
    y = Cliff(150, 294, 270, seed=47)
    y.ridge([(300, 60, 46, 36), (276, 120, 30, 20), (292, 210, 40, 30)]).ridge([(214, 150, 17, 9), (240, 170, 20, 12)], .6).ridge([(196, 96, 12, 8)], .6)
    y.raise_columns(size=9, step=4)
    y.add(C.hulk("bow", 84, 25), 206, 122, (91, 91), heading=-34, tall=6, tilt=(12, 3))
    y.add(C.hulk("stern", 70, 25), 244, 202, (81, 81), heading=18, tall=6, tilt=(-16, 0))
    y.scree(24)
    y.finish(silt=100)
    return y


def wall_west():
    """The ring from inside its western flank: one crest the length of three screens' cliffs, gullied, a lit cave at its waist."""
    y = Cliff(-24, 132, 640, seed=59)
    y.ridge([(-10, 600, 44, 30), (18, 520, 58, 56), (6, 420, 60, 70), (34, 320, 64, 62), (14, 220, 62, 74), (30, 120, 56, 60), (0, 50, 46, 40)], .75, rough=.42)
    y.ridge([(84, 470, 20, 20)]).ridge([(94, 268, 18, 26)]).ridge([(88, 96, 20, 30)])
    y.notch([(100, 384), (40, 372)], 15, 60)
    y.raise_columns(size=10, step=6)
    cave = y.disc(58, 372, 13, .55) & y.solid
    paint(y.ground, cave, "basalt", 0)
    paint(y.glow, y.disc(60, 375, 8, .4) & cave, "violet", 0)
    y.mark("violet", (62, 376))
    y.scree(26)
    return y.finish(silt=80)


def wall_east():
    """The eastern flank, split by a gully the sea runs up, with a dead lance on its crest."""
    y = Cliff(140, 294, 600, seed=61)
    y.ridge([(290, 560, 46, 34), (262, 470, 58, 62), (276, 380, 56, 68)], .75, rough=.42)
    y.ridge([(286, 280, 52, 58), (246, 190, 60, 72), (262, 90, 54, 56), (296, 40, 40, 30)], .75, rough=.42)
    y.ridge([(190, 420, 18, 24)]).ridge([(176, 226, 16, 22), (182, 206, 12, 14)])
    y.raise_columns(size=10, step=6)
    y.add(C.lance(lit=False), 254, 150, (31, 109), tall=16, foot=(15, 92))
    y.scree(26)
    return y.finish(silt=80)


def boom_chain():
    """The chain across the gap: anchor blocks on both walls, links dipping under in the fairway."""
    y = Cliff(-24, 294, 210, seed=67)
    y.ridge([(-20, 90, 70, 44), (40, 84, 36, 26)], .7).ridge([(290, 100, 70, 44), (232, 92, 36, 26)], .7)
    y.raise_columns(size=9, step=5)
    for side in (-1, 1):
        flip = lambda pts: [(135 + side * (x - 135), at) for x, at in pts]
        y.deck(flip([(292, 50), (222, 50), (212, 60), (212, 92), (222, 100), (292, 100)]), ramp="ashlar", tone=2, face=14, joint=(12, 12), wear=.2, dry=True)
        y.add(C.lance(), 135 + side * 116, 78, (31, 109), tall=16, foot=(15, 92))
        y.mark("violet", (135 + side * 116, 103))
    y.scree(22)
    y.settle()
    y.chain([(58, 80), (80, 92), (104, 106), (135, 112), (166, 106), (190, 92), (212, 80)], 15, sunk=(.31, .69))
    y.chain([(50, 66), (212, 66)], 15, sunk=(.18, .82))
    return y.finish(silt=70)


def bastion_west():
    """First works: terraces cut out of the rock, a ruined gun house on the lower one, a temple above it, stairs between."""
    y = Cliff(-24, 128, 500, seed=71)
    y.ridge([(-20, 470, 50, 40), (-10, 380, 70, 50), (10, 250, 84, 30), (0, 110, 78, 56), (-10, 40, 50, 40)], .65)
    y.raise_columns(size=10, step=6)
    y.deck([(-30, 236), (52, 236), (84, 262), (92, 300), (84, 340), (58, 362), (-30, 362)], ramp="ashlar", tone=2, face=20, joint=(14, 12), wear=.2, dry=True)
    y.deck([(-30, 120), (40, 120), (58, 138), (58, 196), (44, 208), (-30, 208)], ramp="ashlar", tone=3, face=26, joint=(14, 12), wear=.2, dry=True)
    for k in range(9):
        y.flat(rect(6, 208 + k * 3, 24, 210 + k * 3), "ashlar", 4 if k % 2 else 1)
    y.add(C.battery(24), 48, 300, (81, 101), tall=11, foot=(40, 46))
    y.add(C.temple(4, 3, 12, 18, .3, 3), 14, 166, (75, 71), tall=9, foot=(37, 42))
    y.add(C.lance(), -2, 262, (31, 109), tall=16, foot=(15, 92))
    y.add(C.lance(), 72, 354, (31, 109), tall=16, foot=(15, 92))
    y.mark("violet", (14, 160), (72, 379), (-2, 287))
    y.scree(24)
    return y.finish(silt=80)


def colonnade():
    """A processional way the sea has taken: two rows of columns wading out, half of them down."""
    y = Cliff(140, 294, 460, seed=79)
    y.ridge([(300, 40, 46, 40), (296, 220, 40, 50), (300, 430, 46, 40)], .7)
    y.raise_columns(size=10, step=6)
    y.deck([(204, 60), (280, 60), (280, 398), (204, 398)], ramp="ashlar", tone=1, face=5, joint=(13, 13), wear=.4)
    y.deck([(216, 70), (270, 70), (270, 390), (216, 390)], ramp="ashlar", tone=2, face=3, joint=(18, 18), wear=.35, dry=True)
    y.cut([(200, 176), (232, 184), (244, 206), (226, 226), (200, 222)], wall=2, ramp="ashlar")
    y.cut([(284, 300), (252, 312), (246, 330), (284, 344)], wall=2, ramp="ashlar")
    rng = np.random.default_rng(5)
    from forge import Model
    for k, at in enumerate(range(84, 392, 34)):
        for x in (210, 276):
            m = Model()
            whole = rng.random() > .4
            C.drum(m, 0, 0, 5.2, 0, 4, base=2.2)
            C.drum(m, 0, 0, 3.8, 4, 34 if whole else rng.uniform(8, 18))
            if whole:
                C.drum(m, 0, 0, 5.2, 34, 37, base=3)
            if y.solid[at, int(x - y.x0)]:
                y.add(m, x, at, (17, 41), tall=10 if whole else 4, foot=(8, 32))
    m = Model()
    for k in range(4):
        C.drum(m, 0, 0, 3.8, k * 9 - 18, k * 9 - 10)
    y.add(m, 240, 250, (51, 31), heading=20, tall=3, tilt=(84, 0))
    y.add(C.temple(3, 3, 13, 20, .2, 9), 244, 112, (61, 71), tall=9, foot=(30, 42))
    y.mark("violet", (244, 106))
    y.scree(24)
    return y.finish(silt=110)


def keep_east():
    """The garrison: an iron keep on a cut terrace, its beacon burning over the channel, a water gate under it."""
    y = Cliff(140, 294, 480, seed=83)
    y.ridge([(300, 440, 60, 40), (280, 340, 70, 34), (276, 200, 78, 40), (296, 60, 66, 56)], .65)
    y.raise_columns(size=10, step=6)
    y.deck([(300, 160), (214, 160), (194, 182), (194, 300), (212, 322), (300, 322)], ramp="ashlar", tone=2, face=22, joint=(14, 12), wear=.2, dry=True)
    y.deck([(194, 226), (178, 230), (178, 262), (194, 266)], ramp="ashlar", tone=3, face=16, joint=(30, 12), wear=.3)
    y.flat([(236, 323), (268, 323), (268, 343), (236, 343)], "basalt", 0)
    for x in range(238, 268, 5):
        y.line([(x + .5, 324), (x + .5, 342)], "iron", 2, 1)
    y.line([(235, 323), (269, 323)], "ashlar", 4, 2)
    y.add(C.keep(62, 54, 28), 250, 240, (85, 101), tall=17, foot=(42, 64))
    y.add(C.tower(50, 12), 206, 296, (39, 89), tall=19, foot=(19, 68))
    y.mark("fire", (206, 303))
    y.mark("violet", (226, 276), (270, 276), (250, 334))
    y.scree(24)
    return y.finish(silt=80)


def gate():
    """The last door: two iron towers standing in the sea, a broken lintel, chains let down between them."""
    y = Cliff(-24, 294, 330, seed=89)
    y.ridge([(-26, 120, 60, 50), (-10, 220, 50, 40)], .7).ridge([(296, 120, 60, 50), (284, 220, 50, 40)], .7)
    y.raise_columns(size=10, step=6)
    for side in (-1, 1):
        flip = lambda pts: [(135 + side * (x - 135), at) for x, at in pts]
        y.deck(flip([(296, 90), (216, 90), (200, 106), (200, 186), (216, 202), (296, 202)]), ramp="ashlar", tone=2, face=18, joint=(14, 12))
        y.deck(flip([(218, 200), (206, 206), (206, 240), (218, 246), (240, 246), (240, 200)]), ramp="ashlar", tone=2, face=12, joint=(14, 12))
        x = 135 + side * 98
        y.add(C.keep(54, 62, 40), x, 152, (77, 121), tall=22, foot=(38, 78))
        y.add(C.lance(110, 8), 135 + side * 88, 228, (35, 121), tall=18, foot=(17, 102))
        y.add(C.lance(84, 6), 135 + side * 74, 116, (31, 97), tall=15, foot=(15, 80))
        y.mark("violet", (x, 186), (135 + side * 88, 255), (135 + side * 74, 137))
    y.scree(24)
    y.settle()
    for side in (-1, 1):
        flip = lambda pts: [(135 + side * (x - 135), at) for x, at in pts]
        y.chain(flip([(206, 150), (190, 164), (172, 176), (150, 182)]), 13, sunk=(.62, 1.1))
    return y.finish(silt=80)


def shard(seed, side, spots, height=260):
    def draw():
        y = Cliff(-24 if side < 0 else 180, 90 if side < 0 else 294, height, seed=seed)
        for x, at, r, h in spots:
            y.ridge([(x if side < 0 else 270 - x, at, r, h), (x + 6 if side < 0 else 264 - x, at - 14, r * .7, h * .9)], .65)
        y.raise_columns(size=9).scree(20)
        return y.finish(silt=60)
    return draw


CHUNKS = dict(teeth_west=teeth_west, stack_east=stack_east, arch_east=arch_east, causeway=causeway, needles=needles, wreck_reef=wreck_reef, wall_west=wall_west, wall_east=wall_east,
              boom_chain=boom_chain, bastion_west=bastion_west, colonnade=colonnade, keep_east=keep_east, gate=gate,
              shard_a=shard(101, -1, ((-6, 190, 38, 52), (22, 130, 20, 34), (4, 90, 14, 16))),
              shard_b=shard(103, 1, ((-8, 180, 40, 60), (26, 214, 13, 18), (10, 112, 18, 30))),
              shard_c=shard(107, -1, ((-10, 160, 32, 36), (10, 208, 16, 22), (34, 176, 9, 12))),
              shard_d=shard(109, 1, ((-4, 200, 30, 44), (4, 120, 24, 50), (32, 150, 10, 14))))
