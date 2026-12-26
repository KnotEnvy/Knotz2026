"""The sky over the edge of the Earth, drawn flat: each picture stands on a straight horizon, and the game bends it along the limb one whole column at a time."""
import sys
from pathlib import Path

import numpy as np

sys.path.append(str(Path(__file__).resolve().parent / "ui"))
from stroke import Tones, edge  # noqa: E402

WIDE, TALL = 384, 112
RAKE = [(2, 0), (2, 3), (3, -1), (2, 5), (2, 1), (1, -2), (4, 0), (2, 4), (2, -3), (3, 2), (1, 3), (2, -1), (1, 1), (3, -2), (2, 3), (2, 0), (1, -3), (2, 2), (4, -1), (2, 5), (1, 0), (3, 1)]
TEETH = np.array([lift for wide, lift in RAKE for _ in range(wide)])
RAMP = [6, 5, 4, 3, 2, 1, 0]
SHARES = [.07, .24, .44, .64, .84, 1]


def drape(step, hem, pleats, rake=0):
    """One hanging of the curtain. hem: anchors (x, height over the horizon, swell). pleats, from the left: (width, how far
    its rays reach above the hem, how many steps dimmer than a lit pleat it is, how much its top climbs to the right);
    a dimness of -1 is a fold, where the curtain turns and is seen along its length. The tones stand in order from the
    hem up, a dimmer pleat starting further down the ramp, and their upper edges are raked into rays."""
    px, py = zip(*edge(hem))
    left = hem[0][0]
    for wide, reach, dim, climb in pleats:
        fold, dim = dim < 0, max(dim, 0)
        for x in range(left, left + wide):
            low = int(round(np.interp(x, px, py)))
            tall = reach + climb * ((x - left) / max(1, wide - 1) - .5)
            tops, under = [2 if fold else 1], SHARES[dim - 1] if dim else 0
            for band, share in enumerate(SHARES[dim:], dim):
                tooth = TEETH[(x + rake + 5 * band) % len(TEETH)] * (.3 + .28 * band) * min(1, tall / 40)
                tops.append(max(tops[-1], round(tall * min(1, (share - under) / (1 - under) * (1.35 if fold else 1)) + tooth)))
            from_ = 0
            for tone, top in zip(RAMP[dim:], tops):
                step[max(0, TALL - low - top):max(0, TALL - low - from_), x % WIDE] = tone
                from_ = top
        left += wide


CURTAINS = [
    dict(hem=[(2, 5, 1), (30, 6, -1), (58, 5, 0)], pleats=[(10, 8, 4, 3), (14, 14, 3, 2), (6, 10, 4, 0), (16, 16, 3, -4), (10, 8, 4, -3)], rake=3),
    dict(hem=[(196, 6, 0), (224, 4, 1), (250, 5, 0)], pleats=[(9, 7, 4, 2), (15, 13, 3, 3), (5, 9, 4, 0), (14, 15, 3, -3), (11, 8, 4, -4)], rake=11),
    dict(hem=[(296, 6, 1), (330, 5, 0)], pleats=[(8, 8, 4, 3), (16, 14, 3, 0), (10, 8, 4, -4)], rake=5),
    dict(hem=[(366, 5, 1), (394, 6, 0)], pleats=[(9, 9, 4, 3), (11, 13, 3, 0), (8, 7, 4, -3)], rake=9),
    dict(hem=[(118, 31, 1), (140, 33, -2), (176, 26, 1), (196, 20, 0)], pleats=[(8, 40, 1, -10), (4, 28, 3, 0), (12, 38, 1, 10), (3, 8, 4, 0), (10, 34, 1, -12), (6, 26, 2, 6), (9, 24, 2, -8), (5, 16, 3, 0), (8, 20, 3, -8), (7, 12, 4, -6), (6, 8, 5, -4)], rake=7),
    dict(hem=[(26, 8, 2), (60, 7, -3), (96, 13, -4), (123, 30, 0)], pleats=[(4, 10, 4, 6), (5, 18, 3, 8), (7, 26, 2, 10), (14, 40, 0, 14), (3, 30, 2, -6), (11, 46, 0, -12), (6, 40, 1, 10), (2, 6, 4, 0), (16, 52, 0, 16), (5, 36, 2, -8), (9, 48, 0, -12), (4, 42, 1, 6), (8, 54, 0, 12), (3, 62, -1, 0)]),
    dict(hem=[(266, 26, 0), (284, 28, 1), (306, 22, 0)], pleats=[(7, 34, 1, -8), (3, 22, 3, 0), (10, 28, 1, -10), (6, 22, 2, 6), (8, 16, 3, -8), (6, 9, 4, -5)], rake=17),
    dict(hem=[(222, 10, 1), (246, 9, -3), (271, 26, 0)], pleats=[(4, 9, 4, 4), (6, 18, 2, 8), (12, 32, 0, 12), (3, 22, 2, 0), (10, 38, 0, -10), (2, 6, 4, 0), (9, 42, 0, 10), (3, 50, -1, 0)], rake=23),
    dict(hem=[(322, 9, 1), (344, 12, 0), (366, 8, 0)], pleats=[(5, 8, 4, 4), (8, 16, 2, 8), (10, 26, 1, 8), (3, 16, 3, 0), (9, 22, 1, -10), (9, 12, 3, -8)], rake=29),
]


def aurora():
    """The curtains standing over the pole, as steps of the curtain ramp and -1 where the stars show."""
    step = np.full((TALL, WIDE), -1)
    for hanging in CURTAINS:
        drape(step, **hanging)
    return step


DAWN = [("ember", k) for k in range(5)] + [("daybreak", k) for k in range(6)] + [("air", k) for k in range(5)]
E0, E1, E2, E3, E4, D0, D1, D2, D3, D4, D5, A0, A1, A2, A3, A4 = range(16)
SPAN, OVER, UNDER, DISC = 304, 96, 112, 16
SUN = 88
AIR = [
    (A0, [(0, 0, 0), (2, 7, 1), (40, 11, 1), (88, 16, 1), (130, 13, 0), (180, 10, 0), (240, 7, 0), (302, 5, 0), (304, 0, 0)]),
    (A1, [(14, 0, 1), (50, 7, 1), (92, 10, 1), (134, 8, 0), (190, 6, 0), (250, 4, 0), (300, 0, 0)]),
    (A2, [(118, 0, 1), (150, 4, 0), (204, 4, 1), (250, 2, 0), (278, 0, 0)]),
    (D1, [(34, 0, 1), (64, 4, 1), (100, 6, 1), (128, 4, 0), (156, 0, 0)]),
    (D2, [(52, 0, 1), (74, 3, 0), (96, 4, 1), (116, 3, 0), (136, 0, 0)]),
]
SKIN = [(D4, 44, 150), (D5, 70, 110), (A3, 150, 292), (A4, 164, 236)]
BANKS = [(28, 10, 1), (31, 5, 2), (116, 10, 2), (118, 6, 3), (140, 14, 2), (143, 8, 4), (145, 4, 5), (196, 9, 1), (199, 4, 2), (236, 12, 2), (239, 6, 3), (270, 7, 1)]
BARS = [(SUN - 15, 5, 24), (SUN + 12, 2, 34), (SUN - 38, 2, 20)]
HAZE = [(E1, [(0, 5), (60, 8), (100, 10), (160, 7), (240, 5), (304, 4)]), (E2, [(24, 0), (70, 4), (110, 5), (160, 3), (200, 0)])]
GLINTS = [(124, 2, 4), (132, 3, 6), (144, 2, 3), (152, 4, 7), (166, 3, 5), (176, 2, 3), (190, 4, 6), (204, 3, 4), (222, 2, 5), (236, 4, 6), (250, 3, 3), (262, 2, 5), (280, 4, 6), (60, 3, 5), (48, 2, 3), (38, 4, 6), (24, 3, 4), (10, 4, 5)]
STREETS = [
    ([(114, 8, 0), (118, 7, 1), (126, 7, 0), (130, 8, 0)], 9),
    ([(144, 7, 0), (150, 5, 1), (156, 6, 1), (164, 7, 0)], 8),
    ([(182, 9, 0), (186, 8, 1), (196, 8, 0), (204, 9, 1), (214, 9, 0), (220, 10, 0)], 11),
    ([(236, 8, 0), (240, 6, 1), (246, 7, 0), (250, 8, 0)], 9),
    ([(266, 10, 0), (272, 9, 1), (282, 9, 0), (290, 11, 0)], 12),
    ([(126, 17, 0), (132, 14, 2), (140, 15, 1), (150, 17, 0)], 18),
    ([(164, 19, 0), (172, 17, 1), (184, 18, 0), (190, 16, 2), (198, 19, 0)], 20),
    ([(224, 16, 0), (230, 15, 1), (240, 15, 0), (244, 17, 0)], 18),
    ([(258, 21, 0), (266, 19, 1), (280, 18, 2), (290, 21, 0)], 23),
    ([(138, 31, 0), (146, 28, 2), (158, 29, 1), (172, 32, 0)], 33),
    ([(196, 33, 0), (204, 31, 1), (216, 32, 0), (226, 31, 1), (236, 34, 0)], 35),
    ([(254, 36, 0), (264, 33, 2), (278, 32, 2), (292, 36, 0)], 38),
    ([(42, 9, 0), (48, 7, 1), (56, 8, 0), (60, 9, 0)], 10),
    ([(10, 8, 0), (16, 7, 1), (24, 7, 0), (28, 9, 0)], 10),
    ([(22, 18, 0), (30, 16, 1), (42, 15, 2), (50, 18, 0)], 19),
]
FINGERS = [(20, 14), (44, 10), (70, 8), (104, 9), (126, 14), (150, 20), (176, 16), (206, 24), (232, 18), (262, 26), (288, 20)]
PATH = [(SUN - 22, 0, 46, D4), (SUN - 20, 1, 40, D4), (SUN - 14, 2, 30, D3), (SUN - 12, 3, 24, D3), (SUN - 8, 7, 18, D3), (SUN - 3, 10, 10, D2), (SUN - 6, 14, 12, D2), (SUN - 1, 19, 7, D2), (SUN - 4, 25, 8, D1), (SUN, 32, 4, D1), (SUN - 2, 40, 5, D0)]


def glow(far):
    return D4 if far < 28 else D3 if far < 60 else D2 if far < 100 else D1 if far < 150 else E4


def dawn():
    """The last hour: the sun clear of the horizon, its light running along the limb to the right, and under it cloud
    seen against the light, each bank rimmed along its top with its shadow lying away from the sun. Returns the steps
    of DAWN, -1 where nothing is painted, and which of them lie behind the sun. The horizon is between rows OVER - 1
    and OVER; the sun's disc stands apart in the DISC columns on the right, because a disc must not be bent."""
    t = Tones(SPAN + DISC, OVER + UNDER)
    for tone, tops in AIR:
        t.mass(tone, [(x, OVER - high, swell) for x, high, swell in tops] + [(tops[-1][0], OVER, 0), (tops[0][0], OVER, 0)])
    yy, xx = np.mgrid[0:OVER + UNDER, 0:SPAN + DISC]
    above = (yy < OVER) & (xx < SPAN)
    t.mass(D3, [(SUN - 40, OVER - 3, 3), (SUN - 17, OVER - 16, 5), (SUN + 17, OVER - 16, 4), (SUN + 40, OVER - 6, 0), (SUN + 68, OVER - 3, 1), (SUN + 30, OVER - 1, 0), (SUN - 26, OVER - 1, 0)], above)
    t.mass(D4, [(SUN - 26, OVER - 4, 2), (SUN - 11, OVER - 11, 4), (SUN + 11, OVER - 11, 3), (SUN + 38, OVER - 4, 1), (SUN + 18, OVER - 2, 0), (SUN - 14, OVER - 2, 0)], above)
    for x, high, wide in BARS:
        t.mass(E2, [(x, OVER - high, 0), (x + wide * .4, OVER - high - 2, 1), (x + wide, OVER - high, 0), (x + wide * .5, OVER - high + 1, 0)])
        t.runs(D3, [(x + 3, OVER - high + 1, wide - 7)], [D4, D5])
    for tone, a, b in SKIN:
        t.runs(tone, [(a, OVER - 1, b - a)])
    for x, wide, high in BANKS:
        t.step[OVER - high:OVER, x:x + wide] = E1
    for tone, tops in HAZE:
        t.mass(tone, [(tops[0][0], OVER, 0), (tops[-1][0], OVER, 0)] + [(x, OVER + deep, 0) for x, deep in tops[::-1]])
    edge_x, edge_deep = zip(*HAZE[0][1])
    for x, reach in FINGERS:
        deep = np.interp(x, edge_x, edge_deep)
        lean = np.array([x - SUN, deep + 3]) / np.hypot(x - SUN, deep + 3)
        t.fill(E1, [(x - 4, OVER + deep - 1), (x + 4, OVER + deep - 1), (x + lean[0] * reach, OVER + deep + lean[1] * reach)])
    for top, base in STREETS:
        a, b, thick = top[0][0], top[-1][0], base - min(deep for _, deep, _ in top)
        side, low, long = (1 if a > SUN else -1), OVER + base, (b - a) * 1.5
        near = a + 2 + (b - a) * .25 if side > 0 else b - 2 - (b - a) * .25
        t.fill(E0, [(near, low), (near + side * long, low), (near + side * long * .7, low + thick), (near + side * 3, low + thick)])
    for top, base in STREETS:
        a, b, thick = top[0][0], top[-1][0], base - min(deep for _, deep, _ in top)
        far, outline = np.hypot((a + b) / 2 - SUN, base * 2.2), [(x, OVER + deep, swell) for x, deep, swell in top]
        whole = t.mass(E2, outline + [(b, OVER + base, 0), (a, OVER + base, 0)])
        t.runs(E1, [(a + 1, OVER + base - 1, b - a - 2)], whole)
        if thick > 2:
            t.cap(D1 if far < 100 else E4 if far < 150 else E3, outline, (0, 1), whole, [2] * len(top))
        t.cap(glow(far), outline, (0, 1), whole, [1] * len(top))
    for x, deep, wide in GLINTS:
        t.runs(glow(np.hypot(x + wide / 2 - SUN, deep * 2.2)), [(x, OVER + deep, wide)])
    for x, deep, wide, tone in PATH:
        t.runs(tone, [(x, OVER + deep, wide)])
    t.step[np.hypot(xx - SPAN - DISC / 2 + .5, yy - DISC / 2 + .5) < 7.2] = D5
    t.runs(E3, [(SPAN + 1, 12, 13)])
    t.runs(D3, [(SPAN + 3, 13, 10)])
    return t.step, above & np.isin(t.step, [D1, D2, D3, D4, A0, A1, A2])
