"""Sector 1 chunks. The large ones are drawn in playfield x, so their home position is where they were composed for."""
import math

import flora
import structures
import terrain


def atoll():
    hut = flora.render(flora.hut(14, 11), (25, 25))
    small = flora.render(flora.hut(9, 8, 4, 4), (19, 19))
    pier = flora.render(flora.jetty(36, 5), (45, 13), (4, 6.5), heading=-90)
    return terrain.island(
        (176, 232), seed=7,
        land=[[(28, 40, 20), (44, 70, 27), (40, 112, 26), (30, 150, 24), (52, 182, 17), (84, 198, 10), (106, 196, 5)], [(28, 40, 20), (58, 22, 11), (86, 22, 6)]],
        jungle=[[(24, 44, 13), (36, 74, 18), (30, 112, 17), (22, 148, 15), (42, 178, 8)], [(28, 36, 12), (52, 24, 5)]],
        shelf=[[(40, 40, 36), (76, 84, 38), (74, 130, 40), (70, 176, 34), (112, 192, 22)], [(60, 40, 36), (100, 36, 22), (118, 58, 12)]],
        palms=[(62, 56, 1), (70, 76, 2), (66, 101, 3), (57, 130, 5), (52, 152, 4), (70, 186, 6), (86, 196, 7), (62, 26, 8), (47, 172, 2)],
        rocks=[(92, 24, 10, 8, 7), (101, 29, 6, 5, 4), (106, 193, 8, 6, 5), (68, 120, 6, 5, 4)],
        extras=[(57, 90, hut, 3), (50, 104, small, 2), (82, 96, pier, 2)], coral=.35)


def islet():
    return terrain.island(
        (112, 104), seed=23, land=[[(48, 44, 17), (62, 56, 14)]], jungle=[[(46, 43, 10), (58, 52, 7)]],
        shelf=[[(46, 46, 32), (68, 60, 26)]], palms=[(66, 62, 3), (36, 56, 1), (58, 38, 5)],
        rocks=[(72, 48, 9, 7, 7), (30, 42, 7, 6, 5), (77, 55, 5, 4, 3)], coral=.4)


def sandbar():
    return terrain.island((128, 72), seed=41, land=[[(30, 42, 5), (58, 34, 8), (92, 38, 3)]],
                          shelf=[[(26, 40, 15), (60, 36, 20), (100, 38, 14)]], rocks=[(88, 34, 5, 4, 3)], palms=[(56, 34, 4)], coral=.3)


def reef():
    return terrain.island((112, 112), land=[], shelf=[[(40, 38, 22), (66, 58, 24), (70, 78, 16)]], seed=57, shelf_drop=20, coral=1.0)


def built(model, size, foot=None, **turn):
    return structures.show(model, size, foot=foot, **turn).image()


def barrier():
    """West side: a long wooded motu broken by one pass, bare sand at the cut."""
    return terrain.island(
        (120, 470), seed=131,
        land=[[(-14, 24, 18), (4, 66, 24), (18, 108, 17), (30, 140, 7)], [(34, 196, 5), (26, 226, 13), (6, 268, 24), (-2, 322, 28), (12, 372, 20), (34, 414, 10), (50, 440, 4)]],
        jungle=[[(-16, 30, 12), (-2, 68, 16), (10, 104, 9)], [(12, 236, 5), (-4, 272, 17), (-12, 324, 20), (0, 372, 11)]],
        shelf=[[(0, 20, 40), (28, 80, 42), (52, 140, 28)], [(56, 200, 26), (44, 262, 38), (40, 330, 42), (52, 392, 34), (66, 440, 16)]],
        palms=[(20, 48, 3), (30, 80, 6), (28, 118, 1), (34, 224, 7), (32, 262, 2), (28, 300, 5), (24, 344, 8), (30, 388, 4), (40, 418, 1)],
        rocks=[(34, 138, 7, 6, 5), (36, 196, 6, 5, 4)], awash=[(44, 152, 9, 7, 6), (54, 162, 5, 4, 3), (46, 184, 6, 5, 4), (66, 446, 7, 6, 5)], coral=.75)


def atoll_east():
    """East side: a village on the lagoon shore, pier towards the channel."""
    hut = built(flora.hut(15, 11), (25, 25))
    low = built(flora.hut(11, 9, 4, 4), (21, 21))
    pier = flora.render(flora.jetty(40, 5), (49, 13), (45, 6.5), heading=90)
    return terrain.island(
        (290, 300), seed=211,
        land=[[(204, 34, 4), (228, 32, 9), (256, 46, 20), (270, 96, 30), (276, 152, 32), (262, 206, 24), (240, 244, 13), (212, 264, 5)]],
        jungle=[[(258, 48, 10), (276, 94, 20), (284, 150, 22), (268, 208, 14), (248, 240, 5)]],
        shelf=[[(214, 40, 24), (214, 96, 44), (216, 160, 48), (214, 220, 38), (196, 262, 20)], [(260, 60, 40), (270, 230, 40)]],
        palms=[(236, 36, 2), (250, 66, 5), (243, 92, 7), (246, 142, 1), (244, 172, 3), (246, 206, 8), (232, 244, 6), (222, 258, 4)],
        rocks=[(208, 34, 7, 5, 4), (246, 188, 6, 5, 4)], awash=[(196, 32, 8, 6, 6), (201, 270, 6, 5, 4)],
        extras=[(252, 112, hut, 3), (256, 130, low, 2), (250, 156, low, 2), (227, 122, pier, 2)], coral=.7,
        growth=(("reef", .45), ("coral", .4), ("fan", .15)))


def cays():
    """Five small keys either side of a straight channel."""
    return terrain.island(
        (270, 330), seed=307,
        land=[[(24, 40, 13), (40, 50, 9)], [(228, 84, 13), (242, 98, 12)], [(60, 134, 6), (72, 126, 4)], [(20, 222, 17), (36, 240, 10)], [(214, 262, 6), (232, 254, 10), (246, 250, 7)]],
        jungle=[[(24, 40, 7), (32, 44, 4)], [(232, 88, 9), (240, 96, 6)], [(18, 220, 11), (26, 230, 6)], [(236, 252, 4), (240, 251, 4)]],
        shelf=[[(28, 44, 30), (52, 60, 14)], [(226, 88, 30), (240, 110, 24)], [(62, 130, 19)], [(26, 228, 36), (50, 250, 14)], [(224, 258, 26)]],
        palms=[(42, 50, 2), (16, 50, 4), (222, 78, 1), (246, 106, 6), (64, 132, 3), (38, 236, 5), (22, 244, 7), (226, 258, 8), (246, 248, 2)],
        rocks=[(28, 28, 6, 5, 4)], awash=[(80, 140, 6, 5, 4), (212, 74, 8, 6, 6), (204, 270, 5, 4, 3), (52, 258, 7, 6, 5)], coral=.8)


def wreck():
    """The ORION STAR, broken over the reef edge with her stern in the deep cut."""
    bow = structures.show(structures.scaled(structures.wreck_bow(), 1.4), (91, 119), heading=24, roll=-7, pitch=-3)
    stern = structures.show(structures.scaled(structures.wreck_stern(), 1.4), (95, 95), heading=52, roll=13, pitch=5)
    return terrain.island(
        (280, 250), seed=401, land=[[(252, 40, 4), (240, 60, 6), (246, 78, 3)]],
        shelf=[[(214, 40, 34), (212, 96, 40), (226, 150, 42), (230, 206, 26)], [(200, 160, 24), (190, 180, 18)]], sunk=[(204, 82, bow), (184, 166, stern)],
        awash=[(232, 128, 7, 6, 4), (180, 60, 6, 5, 3)], coral=1.25, growth=(("coral", .6), ("fan", .3), ("reef", .1)), top=150, fingers=7)


def picket():
    """The enemy's picket station: radar, three fuel tanks, a bunker, and a jetty for the floatplane."""
    pier = flora.render(flora.jetty(52, 7), (61, 17), (4, 8.5), heading=-90)
    tank = built(structures.tank(8.5, 7), (27, 25))
    small = built(structures.tank(6, 5), (21, 19))
    radar = built(structures.radar(), (35, 41), foot=(17.5, 28))
    return terrain.island(
        (150, 270), seed=503,
        land=[[(4, 30, 16), (26, 60, 26), (30, 110, 34), (22, 164, 30), (8, 208, 18)], [(52, 74, 10), (60, 128, 14)]],
        jungle=[[(-4, 30, 13), (4, 58, 14), (-6, 100, 14)], [(-2, 180, 16), (4, 206, 8)]],
        shelf=[[(20, 40, 44), (58, 90, 44), (60, 150, 44), (30, 210, 34)]],
        palms=[(28, 40, 6), (20, 200, 3), (36, 184, 1), (10, 146, 5)],
        rocks=[(56, 66, 8, 6, 5), (52, 160, 7, 6, 5)], awash=[(76, 74, 6, 5, 4), (72, 172, 8, 6, 5)],
        extras=[(34, 74, radar, 5), (22, 108, built(structures.bunker(24, 15), (35, 29)), 4), (56, 96, tank, 4), (60, 118, small, 3), (42, 128, tank, 4),
                (90, 140, pier, 2), (62, 142, built(structures.crates(), (19, 17)), 2), (20, 134, built(structures.drums(4), (17, 15)), 2), (12, 162, built(flora.hut(16, 11, ramp="steel"), (27, 25)), 3)],
        pads=[[(20, 76), (66, 82), (72, 130), (66, 146), (14, 146), (8, 100)]], coral=.5)


def headland():
    """A drowned volcano's rim on the east side: cliffs with scrub on top, jungle in the lap, stacks standing off it."""
    crag = lambda k, w, d, h: flora.render(flora.crag(k, w, d, h), (int(w * 1.2) | 1, int(d * 1.2 + h) | 1), (w * .6, d * .6 + h * .6), cast=1.2)
    return terrain.island(
        (290, 280), seed=601,
        land=[[(252, 36, 13), (258, 80, 27), (260, 140, 33), (268, 200, 26), (256, 238, 11)]],
        jungle=[[(258, 52, 9), (272, 74, 14)], [(248, 128, 7), (262, 146, 12), (276, 160, 16)], [(262, 206, 13), (276, 218, 14), (258, 236, 6)]],
        shelf=[[(246, 40, 36), (232, 100, 38), (230, 160, 42), (246, 226, 34)]],
        palms=[(244, 40, 4), (238, 206, 2), (250, 240, 7)],
        extras=[(266, 104, crag(7, 66, 50, 30), 8), (258, 182, crag(12, 52, 34, 22), 7), (239, 128, crag(5, 26, 20, 13), 5),
                *((x, y, built(flora.crown(k, r, r), (int(r * 3) | 1,) * 2), 2) for k, (x, y, r) in enumerate(
                    ((254, 106, 7), (266, 105, 9), (278, 107, 8), (262, 113, 8), (274, 116, 7), (249, 183, 6), (260, 184, 8), (269, 186, 7), (237, 129, 5))))],
        rocks=[(238, 84, 9, 7, 6), (232, 146, 8, 7, 6), (238, 168, 7, 6, 4)],
        awash=[(204, 116, 15, 12, 13), (214, 131, 8, 7, 6), (194, 126, 6, 5, 4), (216, 196, 11, 9, 9), (226, 58, 10, 8, 7), (208, 206, 5, 4, 3)], coral=.4,
        growth=(("reef", .5), ("fan", .4), ("coral", .1)))


def stacks():
    return terrain.island((90, 110), land=[], shelf=[[(38, 34, 20), (52, 66, 22)]], seed=661, top=140, shelf_drop=22,
                          awash=[(36, 34, 15, 11, 13), (50, 44, 9, 7, 7), (30, 50, 6, 5, 4), (56, 74, 11, 9, 9), (44, 80, 6, 5, 4)], coral=.6)


def spit():
    """A bare curved spit with one palm and a drift log, tide pools behind it."""
    return terrain.island(
        (170, 190), seed=709, land=[[(-6, 26, 9), (22, 40, 10), (46, 66, 8), (58, 98, 6), (54, 128, 3)]],
        shelf=[[(0, 40, 30), (40, 70, 34), (50, 120, 26), (30, 150, 16)]], palms=[(18, 36, 6)], rocks=[(-1, 24, 6, 5, 4)],
        extras=[(40, 60, flora.render(flora.log(), (17, 17), heading=40), 1)], awash=[(56, 142, 6, 5, 4)], coral=.7, growth=(("coral", .7), ("reef", .3)))


def blue_hole():
    """A ring of living reef round a shaft of deep water."""
    ring = [(74 + math.cos(t) * 44, 72 + math.sin(t) * 40, 15 + 4 * math.sin(t * 2 + 1)) for t in (k * math.tau / 9 for k in range(9))]
    return terrain.island((150, 150), land=[], shelf=[[*ring, ring[0]]], seed=811, shelf_drop=11, fingers=6, coral=1.7, top=172, pit=(74, 72, 24),
                          growth=(("coral", .5), ("fan", .4), ("reef", .1)))


def garden():
    """The richest reef: three lobes along the west side, corals over most of it."""
    return terrain.island((120, 280), land=[], shelf=[[(24, 30, 26), (36, 76, 32), (20, 130, 26)], [(30, 176, 28), (52, 216, 26), (30, 248, 20)]],
                          seed=907, shelf_drop=18, fingers=8, coral=1.9, top=166, growth=(("coral", .55), ("fan", .3), ("reef", .15)))


def bank_west():
    """Drop-off: no land, just the ragged lip where the shoal falls into the channel."""
    return terrain.island((150, 420), land=[], shelf=[[(0, 20, 40), (34, 96, 44), (16, 180, 52), (52, 262, 46), (28, 340, 52), (4, 400, 40)]],
                          seed=1009, shelf_drop=26, fingers=0, ragged=1.5, coral=.16, dim=1, top=100, growth=(("fan", .8), ("reef", .2)))


def bank_east():
    return terrain.island((290, 420), land=[], shelf=[[(270, 16, 44), (236, 84, 40), (262, 164, 54), (226, 248, 44), (250, 330, 54), (276, 404, 38)]],
                          seed=1103, shelf_drop=26, fingers=0, ragged=1.5, coral=.16, dim=1, top=100, growth=(("fan", .8), ("reef", .2)))


CHUNKS = dict(atoll=atoll, islet=islet, sandbar=sandbar, reef=reef, barrier=barrier, atoll_east=atoll_east, cays=cays, wreck=wreck, picket=picket,
              headland=headland, stacks=stacks, spit=spit, blue_hole=blue_hole, garden=garden, bank_west=bank_west, bank_east=bank_east)


def place(depth, seabed, land, chunk, x, y):
    """Stamp a chunk into the world: depth by lighten, everything else where it is opaque."""
    h, w = chunk.depth.shape
    H, W = depth.shape
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x0 >= x1 or y0 >= y1:
        return
    here, there = (slice(y0, y1), slice(x0, x1)), (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x))
    wins = chunk.depth[there] >= depth[here]
    depth[here] = depth[here].clip(chunk.depth[there])
    for source, target in ((chunk.seabed, seabed), (chunk.ground, land), (chunk.canopy, land)):
        s = source[there]
        on = (s[..., 3] > 0) & (wins if source is chunk.seabed else True)
        target[here][on] = s[on]
