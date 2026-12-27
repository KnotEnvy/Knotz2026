"""Sector 2 chunks, drawn in playfield x: outer breakwater, container port, naval dockyard, inner basin."""
import numpy as np

import harbour as H
from forge import rect
from yard import Yard


def mole_light():
    """The long west breakwater: it comes in off the left edge, bends, and ends in the lighthouse head."""
    y = Yard(-24, 140, 380, seed=3)
    line = [(-30, 356), (0, 300), (26, 220), (46, 140), (78, 76)]
    head = y.disc(82, 62, 25, .9)
    y.rubble(y.path(line, 26) | y.disc(82, 62, 34), 30)
    y.tetrapods((y.path(line, 25) | y.disc(82, 62, 35, .95)))
    y.deck(y.path(line, 10), tone=3, face=5, joint=(400, 14))
    y.deck(head, tone=3, face=7, joint=(17, 17))
    wall = y.path([(-38, 350), (-8, 294), (18, 216), (38, 136), (66, 70)], 2.6) & y.solid
    y.deck(wall, tone=4, face=3, joint=(400, 14), wear=.2)
    for x, at in ((-12, 318), (20, 226), (42, 140)):
        y.lamp(x + 6, at, .8)
    y.add(H.lighthouse(), 82, 52, (45, 81), tall=20, foot=(22.5, 58))
    y.mark("beam", (82, 43))
    y.add(H.tower(15, 11, 8, seed=2), 70, 84, (23, 23), tall=6)
    y.puddles(amount=.26)
    return y.finish(silt=60)


def mole_east():
    """Caissons sunk end to end from the right; the storm has shifted two of them and thrown one over."""
    y = Yard(150, 294, 330, seed=11)
    row = [(276, 40, -14), (247, 60, -38), (226, 90, -62), (212, 126, -74), (203, 164, -80), (193, 206, -70), (206, 246, -84)]
    core = [(300, 34), (246, 62), (214, 122), (202, 180), (202, 250)]
    y.rubble(y.path(core, 24), 30)
    y.tetrapods(y.path([(300, 18), (240, 42), (200, 108), (186, 176)], 12), seed=2)
    y.tetrapods(y.path([(204, 262), (214, 284)], 10), seed=5)
    for k, (cx, cy, turn) in enumerate(row):
        a = np.radians(turn)
        box = np.array(rect(-17, -11, 17, 11)) @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]) + [cx, cy]
        slumped = k == 5
        y.deck(box, tone=2 if slumped else 3, face=3 if slumped else 7, joint=None, wear=.7 if slumped else .3)
        inner = np.array(rect(-13, -7.4, 13, 7.4)) @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]) + [cx, cy]
        y.line([*inner, inner[0]], "concrete", 2 if not slumped else 1, 1.2)
        for s in (-6, 6):
            y.flat(y.disc(cx + np.cos(a) * s, cy + np.sin(a) * s, 2.3), "concrete", 0)
    y.add(H.silo(4.5, 17, "redlead", True), 206, 238, (17, 25), tall=9)
    y.lamp(228, 86, .8)
    y.lamp(204, 160, .8)
    y.puddles(amount=.3, cell=9)
    return y.finish(silt=60)


def mole_drowned():
    """An older breakwater, beaten flat: a bank of tetrapods and the shell of a caisson with the sea in it."""
    y = Yard(-24, 100, 190, seed=19)
    y.rubble(y.path([(-20, 60), (40, 84), (66, 130)], 22), 28, 190)
    y.tetrapods(y.path([(-24, 56), (18, 66), (36, 84)], 14))
    y.tetrapods(y.path([(60, 120), (64, 142)], 9), seed=3)
    box = [(28, 88), (54, 82), (62, 112), (36, 119)]
    y.deck(box, tone=2, face=4, joint=None, wear=.8)
    y.flat([(33, 92), (51, 88), (57, 109), (39, 114)], "silt", 0)
    y.flat([(35, 97), (52, 93), (57, 109), (39, 114)], "silt", 2)
    return y.finish(silt=70)


def terminal():
    """Container terminal down the west side: crane rails on the quay edge, stacks, a truck road and a gate shed."""
    y = Yard(-24, 104, 600, seed=23)
    edge = [(-30, 18), (60, 18), (80, 38), (80, 560), (62, 578), (-30, 578)]
    y.deck(edge, tone=2, face=7, joint=(20, 20), fenders=14)
    y.flat(rect(48, 40, 78, 558), "concrete", 3)
    y.line([(47.5, 40), (47.5, 558)], "concrete", 4)
    y.flat(rect(34, 22, 46, 574), "concrete", 1, (6, .7, 1))
    y.line([(40, 24), (40, 572)], "ochre", 2, 1, dash=(9, 9))
    y.rails([(52, 40), (52, 558)], 1.2, False)
    y.rails([(75, 40), (75, 558)], 1.2, False)
    for at in (58, 260, 420):
        for k in range(6):
            y.line([(57, at + k * 5), (69, at + k * 5 + 5)], "ochre", 2, 1.6)
    for k, (at, rows, seed) in enumerate(((78, 4, 5), (168, 4, 8), (268, 5, 13), (376, 4, 17), (470, 4, 29))):
        y.add(H.boxes(rows, 7, seed), 4, at, (65, rows * 18 + 20), tall=11)
    y.add(H.boxes(2, 2, 41, tall=1, sparse=.1), 62, 214, (23, 45), tall=4)
    y.add(H.boxes(1, 2, 44, tall=2, sparse=0), 62, 386, (23, 31), tall=5)
    y.add(H.shed(48, 24, 8, 5, lights=3, doors=3, seed=6), -2, 536, (57, 44), tall=8)
    for x, at, turn, load in ((37, 120, 0, "tarnish"), (43, 206, 180, None), (37, 330, 0, "redlead"), (43, 448, 180, "ochre")):
        y.add(H.truck(load=load), x, at, (15, 33), heading=turn, tall=4)
    for at in range(56, 560, 72):
        y.lamp(47, at, 1.0, (5, 0))
    for at in range(48, 560, 34):
        y.add(H.silo(1.5, 2, "ochre", False), 78, at, (7, 9), tall=2)
    y.puddles(amount=.2)
    return y.finish()


def terminal_east():
    """The newer terminal across the fairway: fewer, taller stacks, reefers under lights, and a ro-ro ramp at its south end."""
    y = Yard(176, 294, 470, seed=29)
    y.deck([(194, 40), (212, 20), (300, 20), (300, 410), (252, 410), (252, 446), (214, 446), (214, 410), (194, 396)], tone=2, face=7, joint=(20, 20), fenders=14)
    y.flat(rect(196, 42, 224, 394), "concrete", 3)
    y.line([(224.5, 42), (224.5, 394)], "concrete", 4)
    y.rails([(199, 42), (199, 394)], 1.2, False)
    y.rails([(222, 42), (222, 394)], 1.2, False)
    y.flat(rect(226, 22, 238, 408), "concrete", 1, (6, .7, 1))
    y.line([(232, 24), (232, 440)], "ochre", 2, 1, dash=(9, 9))
    for k in range(5):
        y.line([(217 + k * 7, 444), (221 + k * 7, 436)], "ochre", 2, 1.8)
    for at, rows, seed in ((74, 4, 61), (166, 3, 67), (262, 4, 73)):
        y.add(H.boxes(rows, 5, seed, tall=4), 262, at, (49, rows * 18 + 26), tall=13)
    y.add(H.shed(70, 40, 9, 6, "brick", lights=4, doors=3, seed=64), 270, 356, (81, 65), tall=9)
    y.add(H.boxes(1, 2, 47, tall=1, sparse=0), 210, 118, (23, 25), tall=4)
    y.add(H.boxes(2, 2, 49, tall=1, sparse=.1), 210, 330, (23, 45), tall=4)
    for x, at, turn, load in ((229, 130, 0, "ochre"), (235, 224, 180, "tin"), (229, 300, 0, "tarnish"), (229, 424, 0, "redlead")):
        y.add(H.truck(load=load), x, at, (15, 33), heading=turn, tall=4)
    for at in range(56, 400, 68):
        y.lamp(225, at, 1.0, (-5, 0))
    y.lamp(248, 428, .9, (-4, 0))
    y.puddles(amount=.2)
    return y.finish()


def pier():
    """Finger pier on the east side: a transit shed with its doors open, rails down the middle, a berth on each side."""
    y = Yard(196, 294, 420, seed=31)
    y.deck([(230, 34), (240, 22), (300, 22), (300, 398), (240, 398), (230, 386)], tone=2, face=7, joint=(16, 20), fenders=12)
    y.flat(rect(231, 34, 246, 390), "concrete", 3)
    y.rails([(240, 26), (240, 396)], 4.4)
    y.add(H.shed(150, 40, 9, 7, lights=9, doors=0, seed=12), 274, 116, (69, 171), heading=90, tall=9)
    y.add(H.shed(120, 40, 9, 7, lights=7, doors=0, seed=15), 274, 292, (69, 141), heading=90, tall=9)
    for at, kind, ramp in ((60, "box", "brick"), (78, "box", "tin"), (96, "flat", "ochre"), (236, "tank", "tarnish"), (254, "tank", "redlead"), (330, "box", "brick")):
        y.add(H.wagon(kind, ramp), 240, at, (11, 23), tall=3)
    y.add(H.engine(), 240, 116, (11, 29), tall=4)
    y.add(H.boxes(1, 3, 3, tall=1, sparse=0), 272, 206, (33, 27), tall=4)
    for at in (44, 150, 212, 300, 372):
        y.lamp(248, at, 1.0, (-5, 0))
    y.puddles(amount=.22)
    return y.finish()


def fuel_farm():
    """Tank farm behind earth bunds, pipe run to a loading jetty with two arms."""
    y = Yard(168, 294, 330, seed=43)
    y.deck([(218, 30), (240, 16), (300, 16), (300, 312), (232, 312), (214, 292)], tone=2, face=7, joint=(22, 22))
    y.deck(rect(180, 150, 222, 172), tone=3, face=4, joint=(9, 60), wear=.3)
    y.deck(rect(180, 128, 194, 196), tone=3, face=5, joint=(60, 10), fenders=6)
    for box in ((228, 26, 294, 104), (228, 112, 294, 190), (228, 200, 294, 300)):
        rim = [(box[0], box[1]), (box[2] + 12, box[1]), (box[2] + 12, box[3]), (box[0], box[3])]
        y.flat(rim, "concrete", 4)
        y.flat(rect(box[0] + 2, box[1] + 2, box[2] + 10, box[3] - 1), "concrete", 1, (8, .62, 1))
    for x, at, r, h, ramp, roofed in ((250, 60, 18, 12, "tin", True), (288, 56, 16, 12, "tin", True), (252, 150, 19, 13, "tin", False), (290, 152, 16, 12, "concrete", True),
                                       (246, 226, 13, 11, "tin", True), (276, 226, 13, 11, "redlead", True), (246, 270, 13, 11, "tin", True), (278, 270, 14, 11, "tin", False)):
        y.add(H.silo(r, h, ramp, roofed), x, at, (r * 2 + 5, r * 2 + 13), tall=h)
    for off, ramp in ((0, "redlead"), (3, "tin"), (6, "ochre")):
        y.line([(184, 157 + off), (224, 157 + off)], ramp, 3, 1.4)
        y.line([(222 + off * .4, 40), (222 + off * .4, 290)], ramp, 2, 1.2)
    for at in (140, 184):
        y.add(H.truck("redlead"), 186, at, (15, 33), heading=90, tall=5)
    for x, at, power in ((224, 108, .8), (224, 200, .8), (190, 131, .5), (226, 296, .8)):
        y.lamp(x, at, power, (-3, 0))
    y.puddles(amount=.2)
    return y.finish()


def rail_yard():
    """Three tracks on gravel beds with wagons standing on them, a turntable and its half-round shed, on a pitched stone bank."""
    y = Yard(-24, 112, 440, seed=53)
    y.rubble([(-30, 20), (84, 30), (88, 410), (-30, 420)], 12, 150)
    y.deck([(-30, 22), (58, 22), (84, 52), (86, 390), (66, 416), (-30, 416)], tone=3, face=8, joint=(7, 7), wear=.3)
    y.deck([(-30, 28), (54, 28), (77, 54), (79, 386), (62, 408), (-30, 408)], ramp="steel", tone=1, face=1, joint=None, wear=.9, lip=False)
    y.flat(y.noise(24, 3) > .66, "concrete", 0, (6, .74, 1))
    y.flat(y.area(y.x > 78) | y.area(y.y > 408) | y.area(y.y < 28), "concrete", 3)
    y.kerb([(-30, 22), (58, 22), (84, 52), (86, 390), (66, 416), (-30, 416)], (400, 14))
    main, long, short = [(70, 58), (70, 406)], [(70, 352), (44, 326), (44, 132)], [(44, 290), (18, 264), (18, 115)]
    y.tracks([main, long, short])
    for x, at in ((70, 56), (44, 130)):
        y.flat(rect(x - 4, at, x + 5, at + 3), "brick", 2)
        y.flat(rect(x - 4, at, x + 5, at + 1), "brick", 4)
    hub = (18.5, 92)
    y.flat(y.disc(*hub, 24), "concrete", 3)
    y.flat(y.disc(*hub, 21.5), "concrete", 0)
    y.flat(y.disc(*hub, 20) & (y.y > 78), "concrete", 1)
    y.flat(rect(14, 71, 23, 114), "steel", 2)
    y.flat(rect(14, 71, 15, 114), "steel", 3)
    y.tracks([[(18, 71), (18, 113)]], bed=False)
    for a in (-2.75, -2.25, -1.75, -1.25):
        x, at = hub[0] + np.cos(a) * 47, hub[1] + np.sin(a) * 47
        y.rails([(hub[0] + np.cos(a) * 24, hub[1] + np.sin(a) * 24), (hub[0] + np.cos(a) * 36, hub[1] + np.sin(a) * 36)], 4, False, 1)
        y.add(H.shed(25, 26, 8, 5, "tin", lights=2, seed=int(a * -100)), x, at, (43, 43), heading=np.degrees(a) + 90, tall=8)
    cars = (("box", "brick"), ("box", "tin"), ("tank", "tarnish"), ("flat", "tin"), ("box", "tarnish"), ("tank", "tin"))
    for k, (x, first, last) in enumerate(((18, 150, 240), (44, 142, 280), (70, 74, 150))):
        for n, at in enumerate(range(first, last, 18)):
            y.add(H.wagon(*cars[(k * 2 + n // 2 + (n % 3 == 2)) % 6]), x + .5, at, (11, 23), tall=3)
    y.add(H.engine(), 70.5, 250, (11, 29), tall=4)
    for x, at, k, ramp, tone in ((-10, 334, 1, "concrete", .9), (12, 352, 2, "concrete", .9), (-12, 374, 3, "concrete", .9), (14, 388, 4, "concrete", 1.2)):
        y.add(H.heap(k, 14, 11, 9, ramp, tone), x, at, (37, 35), tall=6)
    y.add(H.tower(13, 11, 10, seed=4), 46, 374, (21, 25), tall=6)
    for x, at in ((57, 84), (57, 176), (31, 250), (4, 240), (57, 300), (30, 318)):
        y.lamp(x, at, 1.0, (4, 0))
    y.puddles(amount=.14, cell=9)
    return y.finish()


def dry_dock():
    """A graving dock cut into the east yard with a cruiser on the blocks, and the flooded entrance below its gate."""
    y = Yard(138, 294, 520, seed=61)
    y.deck([(166, 40), (182, 24), (300, 24), (300, 494), (182, 494), (166, 478)], tone=2, face=8, joint=(20, 20), fenders=15)
    for step, (inset, tone) in enumerate(((0, 4), (2, 3), (4, 1), (7, 2), (10, 1))):
        y.flat(rect(190 + inset, 96 + inset * 1.4, 254 - inset, 300), "concrete", tone)
        if step:
            y.flat(rect(190 + inset, 96 + inset * 1.4, 191.5 + inset, 300), "concrete", 0)
    y.flat(rect(200, 110, 244, 300), "concrete", 0, (7, .6, 1))
    for at in range(116, 296, 9):
        y.flat(rect(217, at, 227, at + 4), "timber", 1)
    y.flat(rect(188, 300, 256, 312), "redlead", 2)
    y.flat(rect(188, 300, 256, 302), "redlead", 4)
    y.flat(rect(188, 309, 256, 312), "redlead", 0)
    for x in range(194, 254, 8):
        y.flat(rect(x, 302, x + 1, 309), "redlead", 1)
    y.cut(rect(196, 312, 248, 530))
    y.decked &= ~y.area(rect(188, 94, 256, 505))
    y.mark("weld", (207, 158), (236, 176), (222, 134), (240, 212))
    y.add(H.hull_on_blocks(168, 38), 222, 200, (55, 187), tall=9)
    y.add(H.shed(110, 32, 12, 7, "tin", lights=7, seed=22), 278, 160, (61, 131), heading=90, tall=11)
    y.add(H.shed(40, 60, 10, 6, "tin", lights=3, bays=3, doors=2, seed=25), 278, 262, (55, 83), tall=10)
    y.add(H.shed(66, 34, 10, 6, "brick", lights=4, doors=3, seed=27), 250, 56, (77, 59), tall=9)
    y.add(H.tower(28, 26, 16, seed=3), 277, 340, (39, 53), tall=9)
    y.add(H.boxes(2, 2, 71, tall=1), 274, 400, (25, 45), tall=4)
    for k in range(5):
        y.line([(262, 440 + k * 7), (292, 440 + k * 7)], "redlead", 2 + k % 2, 3)
    y.rails([(178, 50), (178, 480)], 5, False)
    for x, at in ((186, 100), (186, 170), (186, 250), (258, 120), (258, 210), (258, 316), (186, 330), (186, 420), (252, 440), (186, 40)):
        y.lamp(x, at, 1.0, (4 if x < 200 else -4, 0))
    y.puddles(amount=.2)
    return y.finish()


def sub_pens():
    """Bomb-proof pens on the west side, boats nosing out of two of the slots."""
    y = Yard(-24, 128, 300, seed=71)
    y.deck([(-30, 22), (66, 22), (80, 36), (80, 60), (60, 60), (60, 236), (80, 236), (80, 262), (64, 276), (-30, 276)], tone=2, face=7, joint=(22, 22), fenders=14)
    for at in (90, 124, 158, 192):
        y.deck(rect(56, at + 11, 84, at + 17), tone=3, face=5, joint=None, wear=.3)
    for at, sail in ((106, 78), (174, 66)):
        y.add(H.submarine(104), sail, at, (119, 37), heading=90, tall=3, order=0)
    y.add(H.pens(4, 34, 92), 18, 148, (105, 175), tall=16)
    y.add(H.tower(20, 16, 10, seed=6), 40, 40, (31, 33), tall=7)
    y.add(H.boxes(1, 3, 13, tall=1, sparse=0), 8, 258, (31, 25), tall=4)
    for x, at in ((70, 46), (70, 98), (70, 132), (70, 166), (70, 200), (70, 250), (20, 254)):
        y.lamp(x, at, .85, (4, 0))
    y.puddles(amount=.24)
    for at in (90, 124, 158, 192):
        y.solid[y.area(rect(62, at - 2, 90, at + 9))] = False
    keep = ~y.solid
    y.ground[keep] = 0
    return y.finish()


def arsenal():
    """The old dockyard: a curved masonry wharf, clock house, saw-roofed shops and a foundry with its fires lit."""
    y = Yard(-24, 116, 420, seed=83)
    y.deck([(-30, 20), (30, 20), (62, 34), (82, 62), (90, 100), (90, 300), (80, 344), (58, 380), (24, 400), (-30, 400)], ramp="brick", tone=2, face=9, joint=(11, 8), wear=.5, fenders=18)
    y.deck([(-30, 28), (28, 28), (57, 41), (75, 66), (82, 101), (82, 299), (73, 340), (53, 373), (22, 392), (-30, 392)], tone=2, face=1, joint=(12, 12), lip=False)
    y.add(H.tower(44, 26, 18, clock=True), 30, 66, (55, 77), tall=11, foot=(27.5, 50))
    y.add(H.shed(66, 92, 11, 7, "tin", lights=5, bays=4, doors=4, seed=33), 12, 166, (79, 119), tall=11)
    y.add(H.shed(58, 58, 12, 8, "brick", lights=4, bays=2, doors=3, seed=37), 8, 280, (71, 89), tall=11)
    y.mark("smoke", (48, 264), (48, 298))
    y.add(H.chimney(), 48, 266, (17, 41), tall=15, foot=(8.5, 30))
    y.add(H.chimney(), 48, 300, (17, 41), tall=15, foot=(8.5, 30))
    y.add(H.tower(30, 18, 12, seed=8), 20, 352, (41, 41), tall=8)
    y.rails([(74, 80), (74, 330)], 5, True)
    y.add(H.wagon("flat", "redlead"), 74, 150, (11, 23), tall=3)
    y.add(H.wagon("flat", "tin"), 74, 170, (11, 23), tall=3)
    y.add(H.engine(), 74, 196, (11, 29), tall=4)
    for x, at in ((62, 96), (62, 150), (62, 212), (62, 322), (54, 356), (62, 44)):
        y.lamp(x, at, 1.0, (4, 0))
    y.puddles(amount=.22)
    return y.finish()


def lock():
    """The basin entrance: two masonry pier heads with their gates folded back, signal lamps on both."""
    y = Yard(-24, 294, 230, seed=97)
    for side in (-1, 1):
        flip = lambda pts: [(135 + side * (x - 135), at) for x, at in pts]
        y.deck(flip([(300, 40), (226, 40), (206, 54), (198, 76), (198, 150), (206, 176), (226, 190), (300, 190)]), ramp="brick", tone=2, face=9, joint=(12, 8), fenders=0)
        y.deck(flip([(300, 47), (228, 47), (212, 58), (205, 78), (205, 148), (212, 170), (228, 183), (300, 183)]), tone=3, face=1, joint=(16, 16), lip=False)
        gate = flip([(198, 84), (205, 84), (205, 140), (198, 140)])
        y.flat(gate, "timber", 1)
        y.line(flip([(199.5, 86), (199.5, 138)]), "timber", 3, 1.4)
        y.line(flip([(203.5, 86), (203.5, 138)]), "steel", 3, 1)
        y.add(H.tower(18, 14, 9, seed=5 + side), 135 + side * 98, 110, (29, 29), tall=7)
        y.add(H.silo(4, 6, "redlead" if side < 0 else "tarnish", True), 135 + side * 84, 66, (15, 19), tall=6)
        y.add(H.boxes(1, 2, 90 + side, tall=1, sparse=0), 135 + side * 132, 150, (23, 25), tall=4)
        for at in (72, 158):
            y.lamp(135 + side * 80, at, .9, (-3 * side, 0))
        y.lamp(135 + side * 122, 90, .9, (-3 * side, 0))
    y.puddles(amount=.2)
    return y.finish()


def bare(y):
    """Where the fight is the yard stands a step down in every colour, so that nothing on it is taken for a thing in the air."""
    y.settle()
    whole = np.ones(y.solid.shape, bool)
    y.darken(whole)
    y.darken(whole, layer=y.canopy)
    return y.finish()


def basin_west(fight=False):
    """The inner basin's quay: low, plain, ending exactly as it begins so it can run on for as long as the fight lasts. fight: as it lies under AURELIA, grey sheds and an empty road."""
    y = Yard(-24, 74, 540, seed=101)
    y.deck(rect(-30, -20, 40, 560), tone=2, face=7, joint=(20, 20), fenders=0)
    y.flat(rect(22, -20, 39, 560), "concrete", 3)
    y.line([(21.5, -20), (21.5, 560)], "concrete", 4)
    y.rails([(31, -20), (31, 560)], 4.4)
    y.deck([(36, 196), (52, 202), (52, 238), (36, 244)], tone=3, face=5, joint=(60, 12), wear=.3)
    if fight:
        y.add(H.shed(76, 26, 8, 5, lights=2, seed=44, stone="concrete"), 4, 66, (49, 97), heading=90, tall=8)
        y.add(H.tower(26, 26, 13, seed=9, stone="concrete"), 4, 148, (37, 49), tall=8)
        y.add(H.shed(96, 26, 8, 5, "tin", lights=2, seed=48, stone="concrete"), 4, 324, (49, 117), heading=90, tall=8)
        y.add(H.silo(9, 9, "tin", True), 2, 408, (23, 31), tall=8)
        y.add(H.silo(9, 9, "tin", False), 2, 432, (23, 31), tall=8)
        y.add(H.shed(50, 26, 8, 5, lights=1, seed=53, stone="concrete"), 4, 490, (49, 71), heading=90, tall=8)
        for at in (128, 146, 366):
            y.add(H.wagon("box", "tin"), 31, at, (11, 23), tall=3)
        for at in (114, 262, 456):
            y.lamp(20, at, .9, (4, 0))
        y.puddles(rect(-24, 12, 60, 528), amount=.1)
        return bare(y)
    y.add(H.shed(76, 26, 8, 5, lights=5, seed=44), 4, 66, (49, 97), heading=90, tall=8)
    y.add(H.tower(26, 26, 13, seed=9), 4, 148, (37, 49), tall=8)
    y.add(H.boxes(2, 3, 52, tall=2), 4, 222, (35, 53), tall=6)
    y.add(H.shed(96, 26, 8, 5, "brick", lights=6, seed=48), 4, 324, (49, 117), heading=90, tall=8)
    y.add(H.silo(9, 9, "tin", True), 2, 408, (23, 31), tall=8)
    y.add(H.silo(9, 9, "redlead", True), 2, 432, (23, 31), tall=8)
    y.add(H.shed(50, 26, 8, 5, lights=3, seed=53), 4, 490, (49, 71), heading=90, tall=8)
    for at, kind, ramp in ((128, "box", "brick"), (146, "box", "tin"), (330, "tank", "tarnish"), (348, "tank", "tin"), (366, "box", "redlead")):
        y.add(H.wagon(kind, ramp), 31, at, (11, 23), tall=3)
    y.add(H.engine(), 31, 390, (11, 29), tall=4)
    for at in (30, 114, 190, 262, 384, 456):
        y.lamp(20, at, .9, (4, 0))
    y.puddles(rect(-24, 12, 60, 528), amount=.2)
    return y.finish()


def basin_east(fight=False):
    y = Yard(196, 294, 540, seed=103)
    y.deck(rect(230, -20, 300, 560), tone=2, face=7, joint=(20, 20), fenders=0)
    y.flat(rect(231, -20, 246, 560), "concrete", 3)
    y.line([(246.5, -20), (246.5, 560)], "concrete", 4)
    y.deck([(234, 420), (218, 426), (218, 462), (234, 468)], tone=3, face=5, joint=(60, 12), wear=.3)
    if fight:
        y.add(H.shed(84, 30, 9, 6, "tin", lights=2, seed=58, stone="concrete"), 266, 70, (53, 105), heading=90, tall=9)
        y.add(H.tower(24, 24, 14, seed=12, stone="concrete"), 266, 150, (35, 47), tall=9)
        y.add(H.silo(13, 11, "tin", True), 266, 206, (31, 41), tall=9)
        y.add(H.silo(13, 11, "tin", False), 266, 242, (31, 41), tall=9)
        y.add(H.shed(110, 30, 9, 6, "tin", lights=3, seed=61, stone="concrete"), 266, 336, (53, 131), heading=90, tall=9)
        y.add(H.truck(), 239, 170, (15, 33), tall=4)
        for at in (122, 300, 500):
            y.lamp(250, at, .9, (-4, 0))
        y.puddles(rect(196, 12, 300, 528), amount=.1)
        return bare(y)
    y.add(H.shed(84, 30, 9, 6, "brick", lights=5, seed=58), 266, 70, (53, 105), heading=90, tall=9)
    y.add(H.tower(24, 24, 14, seed=12), 266, 150, (35, 47), tall=9)
    y.add(H.silo(13, 11, "tin", True), 266, 206, (31, 41), tall=9)
    y.add(H.silo(13, 11, "tin", False), 266, 242, (31, 41), tall=9)
    y.add(H.shed(110, 30, 9, 6, "tin", lights=7, seed=61), 266, 336, (53, 131), heading=90, tall=9)
    y.add(H.boxes(2, 3, 64, tall=2, sparse=0), 266, 446, (33, 53), tall=6)
    y.add(H.boxes(1, 2, 66, tall=1, sparse=0), 240, 300, (23, 25), tall=4)
    y.add(H.truck(load="tarnish"), 239, 170, (15, 33), tall=4)
    for at in (30, 122, 216, 300, 410, 500):
        y.lamp(250, at, .9, (-4, 0))
    y.puddles(rect(196, 12, 300, 528), amount=.2)
    return y.finish()


def basin_slip():
    """Between two runs of plain quay: a berth cut back into the yard, and the town's gas on a round pier head. The fight goes on over it: grey roofs, nothing stacked."""
    y = Yard(-24, 74, 540, seed=107)
    y.deck(rect(-30, -20, 40, 560), tone=2, face=7, joint=(20, 20), fenders=0)
    y.deck(y.disc(34, 330, 27, 1.06), tone=2, face=7, joint=(20, 20), fenders=0)
    y.flat(rect(22, -20, 39, 80), "concrete", 3)
    y.flat(rect(22, 372, 39, 560), "concrete", 3)
    y.line([(21.5, -20), (21.5, 80)], "concrete", 4)
    y.line([(21.5, 372), (21.5, 560)], "concrete", 4)
    y.rails([(31, -20), (31, 74)], 4.4)
    y.rails([(31, 380), (31, 560)], 4.4)
    y.flat(rect(26, 74, 37, 78), "steel", 2)
    y.cut([(4, 104), (12, 96), (40, 96), (40, 272), (12, 272), (4, 264)])
    y.add(H.shed(56, 26, 8, 5, "tin", lights=1, seed=71, stone="concrete"), 4, 40, (49, 77), heading=90, tall=8)
    y.add(H.shed(110, 20, 7, 4, "tin", lights=3, seed=73, stone="concrete"), -12, 180, (43, 131), heading=90, tall=7)
    y.add(H.silo(20, 17, "tin", True), 34, 332, (47, 61), tall=13)
    y.add(H.silo(9, 9, "tin", False), 0, 306, (23, 31), tall=8)
    y.add(H.silo(9, 9, "tin", True), 0, 330, (23, 31), tall=8)
    y.add(H.tower(24, 24, 13, seed=15, stone="concrete"), 2, 366, (35, 47), tall=8)
    y.add(H.shed(70, 30, 9, 5, "tin", lights=2, bays=2, seed=79, stone="concrete"), 2, 440, (53, 91), heading=90, tall=9)
    y.add(H.chimney(5, 30), 14, 492, (17, 51), tall=20)
    y.add(H.wagon("tank", "tin"), 31, 402, (11, 23), tall=3)
    y.add(H.wagon("tank", "tin"), 31, 420, (11, 23), tall=3)
    for x, at in ((0, 118), (54, 330), (20, 408), (20, 500)):
        y.lamp(x, at, .9, (4, 0))
    y.puddles(amount=.1)
    return bare(y)


def basin_liner():
    """The passenger berth: the quay stands back, and the evening boat lies where it was."""
    y = Yard(196, 294, 540, seed=109)
    y.deck([(230, -20), (300, -20), (300, 560), (230, 560), (230, 424), (257, 404), (257, 86), (230, 66)], tone=2, face=7, joint=(20, 20), fenders=0)
    y.flat([(231, -20), (246, -20), (246, 60), (231, 60)], "concrete", 3)
    y.flat(rect(258, 90, 266, 400), "concrete", 3)
    y.flat([(231, 430), (246, 430), (246, 560), (231, 560)], "concrete", 3)
    y.line([(266.5, 90), (266.5, 400)], "concrete", 4)
    y.add(H.shed(50, 30, 9, 6, "tin", lights=1, seed=83, stone="concrete"), 268, 34, (53, 71), heading=90, tall=9)
    y.add(H.shed(178, 22, 10, 5, "tin", lights=6, seed=89, stone="concrete"), 283, 226, (47, 199), heading=90, tall=10)
    y.add(H.tower(24, 24, 22, seed=21, clock=True, stone="concrete"), 280, 340, (39, 61), tall=14)
    y.add(H.shed(40, 28, 8, 5, "tin", lights=1, seed=91, stone="concrete"), 280, 382, (49, 61), heading=90, tall=8)
    y.add(H.silo(13, 11, "tin", True), 262, 452, (31, 41), tall=9)
    for at in (130, 300):
        y.add(H.truck(), 262, at, (15, 33), tall=3)
    for x, at in ((250, 30), (262, 150), (262, 280), (262, 390), (250, 516)):
        y.lamp(x, at, .9, (-4, 0))
    y.puddles(rect(196, 12, 300, 528), amount=.1)
    return bare(y)


CHUNKS = dict(mole_light=mole_light, mole_east=mole_east, mole_drowned=mole_drowned, terminal=terminal, terminal_east=terminal_east, pier=pier, fuel_farm=fuel_farm, rail_yard=rail_yard,
              dry_dock=dry_dock, sub_pens=sub_pens, arsenal=arsenal, lock=lock, basin_west=basin_west, basin_east=basin_east, basin_slip=basin_slip, basin_liner=basin_liner,
              basin_west_bare=lambda: basin_west(True), basin_east_bare=lambda: basin_east(True))
