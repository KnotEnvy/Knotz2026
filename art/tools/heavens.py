"""The sky over the edge of the Earth, drawn flat: each picture stands on a straight horizon, and the game bends it along the limb one whole column at a time."""
import sys
from pathlib import Path

import numpy as np

sys.path.append(str(Path(__file__).resolve().parent / "ui"))
from stroke import Tones, edge  # noqa: E402

WIDE, TALL, BEATS = 384, 112, 6
RAKE = [(2, 0), (2, 3), (3, -1), (2, 5), (2, 1), (1, -2), (4, 0), (2, 4), (2, -3), (3, 2), (1, 3), (2, -1), (1, 1), (3, -2), (2, 3), (2, 0), (1, -3), (2, 2), (4, -1), (2, 5), (1, 0), (3, 1)]
TEETH = np.array([lift for wide, lift in RAKE for _ in range(wide)])
RAMP = [6, 5, 4, 3, 2, 1, 0]
SHARES = [.07, .24, .44, .64, .84, 1]


def drape(step, hem, pleats, rake=0, beat=0):
    """One hanging of the curtain. hem: anchors (x, height over the horizon, swell). pleats, from the left: (width, how far
    its rays reach above the hem, how many steps dimmer than a lit pleat it is, how much its top climbs to the right);
    a dimness of -1 is a fold, where the curtain turns and is seen along its length. The tones stand in order from the
    hem up, a dimmer pleat starting further down the ramp, and their upper edges are raked into rays. From beat to
    beat a wave runs along the hem: each fold gives way to it in turn by a pixel or two, and the hem rides over it."""
    px, py = zip(*edge(hem))
    turn = lambda k: 2 * np.pi * (beat / BEATS - k)
    joins = [hem[0][0]]
    for wide, *_ in pleats:
        joins.append(joins[-1] + wide)
    for n in range(1, len(pleats)):
        joins[n] += int(round(min(2, (pleats[n - 1][0] - 1) // 2, (pleats[n][0] - 1) // 2) * np.sin(turn(n * .23))))
    for n, (wide, reach, dim, climb) in enumerate(pleats):
        fold, dim = dim < 0, max(dim, 0)
        left, wide = joins[n], joins[n + 1] - joins[n]
        reach = reach * (1 + .09 * np.sin(turn(n * .23 - .2)))
        for x in range(left, left + wide):
            low = int(round(np.interp(x, px, py) + 1.3 * np.sin(turn(x / 46))))
            tall = reach + climb * ((x - left) / max(1, wide - 1) - .5)
            tops, under = [2 if fold else 1], SHARES[dim - 1] if dim else 0
            for band, share in enumerate(SHARES[dim:], dim):
                tooth = TEETH[(x + rake + 5 * band) % len(TEETH)] * (.3 + .28 * band) * min(1, tall / 40)
                tops.append(max(tops[-1], round(tall * min(1, (share - under) / (1 - under) * (1.35 if fold else 1)) + tooth)))
            from_ = 0
            for tone, top in zip(RAMP[dim:], tops):
                step[max(0, TALL - low - top):max(0, TALL - low - from_), x % WIDE] = tone
                from_ = top


CURTAINS = [
    dict(hem=[(2, 5, 1), (30, 6, -1), (58, 5, 0)], pleats=[(10, 8, 4, 3), (14, 14, 3, 2), (6, 10, 4, 0), (16, 16, 3, -4), (10, 8, 4, -3)], rake=3),
    dict(hem=[(196, 6, 0), (224, 4, 1), (250, 5, 0)], pleats=[(9, 7, 4, 2), (15, 13, 3, 3), (5, 9, 4, 0), (14, 15, 3, -3), (11, 8, 4, -4)], rake=11),
    dict(hem=[(296, 6, 1), (330, 5, 0)], pleats=[(8, 8, 4, 3), (16, 14, 3, 0), (10, 8, 4, -4)], rake=5),
    dict(hem=[(366, 5, 1), (394, 6, 0)], pleats=[(9, 9, 4, 3), (11, 13, 3, 0), (8, 7, 4, -3)], rake=9),
    dict(hem=[(118, 27, 1), (140, 29, -2), (176, 23, 1), (196, 18, 0)], pleats=[(8, 40, 1, -10), (4, 28, 3, 0), (12, 38, 1, 10), (3, 8, 4, 0), (10, 34, 1, -12), (6, 26, 2, 6), (9, 24, 2, -8), (5, 16, 3, 0), (8, 20, 3, -8), (7, 12, 4, -6), (6, 8, 5, -4)], rake=7),
    dict(hem=[(26, 8, 2), (60, 7, -3), (96, 12, -4), (123, 26, 0)], pleats=[(4, 10, 4, 6), (5, 18, 3, 8), (7, 26, 2, 10), (14, 36, 0, 14), (3, 27, 2, -6), (11, 41, 0, -12), (6, 36, 1, 10), (2, 6, 4, 0), (16, 46, 0, 16), (5, 32, 2, -8), (9, 43, 0, -12), (4, 38, 1, 6), (8, 48, 0, 12), (3, 54, -1, 0)]),
    dict(hem=[(266, 26, 0), (284, 28, 1), (306, 22, 0)], pleats=[(7, 34, 1, -8), (3, 22, 3, 0), (10, 28, 1, -10), (6, 22, 2, 6), (8, 16, 3, -8), (6, 9, 4, -5)], rake=17),
    dict(hem=[(222, 10, 1), (246, 9, -3), (271, 26, 0)], pleats=[(4, 9, 4, 4), (6, 18, 2, 8), (12, 32, 0, 12), (3, 22, 2, 0), (10, 38, 0, -10), (2, 6, 4, 0), (9, 42, 0, 10), (3, 50, -1, 0)], rake=23),
    dict(hem=[(322, 9, 1), (344, 12, 0), (366, 8, 0)], pleats=[(5, 8, 4, 4), (8, 16, 2, 8), (10, 26, 1, 8), (3, 16, 3, 0), (9, 22, 1, -10), (9, 12, 3, -8)], rake=29),
]


def aurora():
    """The curtains standing over the pole, one beat of their swaying under the other, as steps of the curtain ramp and -1 where the stars show."""
    step = np.full((TALL * BEATS, WIDE), -1)
    for beat in range(BEATS):
        for hanging in CURTAINS:
            drape(step[beat * TALL:(beat + 1) * TALL], **hanging, beat=beat)
    return step


LIGHTS = [("ember", k) for k in range(5)] + [("daybreak", k) for k in range(6)] + [("air", k) for k in range(5)] + [("vapour", k) for k in range(4)]
E0, E1, E2, E3, E4, D0, D1, D2, D3, D4, D5, A0, A1, A2, A3, A4, V0, V1, V2, V3 = range(20)
SPAN, OVER, HUG, PAD, GROUND, WEST, SUN = 304, 16, 12, 8, 184, 184, 88
BLOCK = OVER + HUG + GROUND
FACE = (64, 48)
RADII = [384, 362, 330, 296, 294, 291]
NIGHT_AIR = [
    (A0, [(0, 3), (26, 4), (58, 3), (84, 4), (130, 5), (176, 4), (214, 3), (246, 4), (282, 3)]),
    (A1, [(0, 2), (30, 3), (54, 2), (90, 3), (170, 2), (250, 3), (276, 2)]),
    (A2, [(0, 2), (40, 1), (52, 2), (120, 1), (134, 2), (206, 1), (222, 2), (290, 1)]),
    (A3, [(0, 1)]),
]
NIGHT_HAZE = [(A0, [(0, 5), (24, 7), (70, 5), (96, 8), (150, 6), (190, 9), (230, 6), (270, 8)]), (A1, [(0, 2)])]
AIR = [
    [],
    [(E1, [(30, 1), (46, 2), (60, 3), (76, 4), (100, 3), (118, 2), (134, 1), (150, 0)]), (E2, [(44, 1), (58, 2), (72, 3), (104, 2), (120, 1), (138, 0)]),
     (E3, [(56, 1), (70, 2), (106, 1), (124, 0)]), (E4, [(66, 1), (80, 2), (96, 1), (112, 0)]), (D1, [(76, 1), (100, 0)])],
    [(E1, [(0, 3), (20, 4), (50, 5), (126, 4), (160, 3), (196, 2), (230, 1), (262, 0)]), (E2, [(0, 2), (26, 3), (56, 4), (120, 3), (150, 2), (184, 1), (220, 0)]),
     (E3, [(0, 1), (34, 2), (62, 3), (114, 2), (142, 1), (176, 0)]), (E4, [(22, 1), (48, 2), (70, 3), (106, 2), (130, 1), (158, 0)]),
     (D1, [(40, 1), (64, 2), (110, 1), (138, 0)]), (D2, [(58, 1), (76, 2), (100, 1), (120, 0)]), (D3, [(72, 1), (104, 0)])],
    [(A0, [(0, 5), (36, 6), (64, 7), (116, 6), (150, 5), (204, 4), (262, 3)]), (A1, [(0, 4), (42, 5), (68, 6), (112, 5), (144, 4), (196, 3), (254, 2)]),
     (A2, [(0, 3), (48, 4), (72, 5), (108, 4), (138, 3), (188, 2), (246, 1)]), (E4, [(0, 2), (30, 3), (60, 4), (118, 3), (150, 2), (210, 1), (276, 0)]),
     (D1, [(0, 2), (52, 3), (68, 6), (110, 3), (122, 2), (170, 1), (244, 0)]), (D2, [(0, 1), (34, 2), (60, 3), (70, 5), (108, 3), (116, 2), (146, 1), (206, 0)]),
     (D3, [(26, 1), (56, 2), (72, 4), (106, 2), (122, 1), (170, 0)]), (D4, [(48, 1), (70, 2), (78, 3), (100, 2), (108, 1), (134, 0)]), (D5, [(66, 1), (80, 2), (98, 1), (112, 0)])],
    [(A0, [(0, 6), (50, 7), (126, 6), (170, 5), (230, 4)]), (A1, [(0, 5), (56, 6), (120, 5), (162, 4), (222, 3), (280, 2)]),
     (A2, [(0, 4), (60, 5), (116, 4), (156, 3), (214, 2)]), (A3, [(0, 3), (64, 4), (112, 3), (150, 2), (206, 1)]),
     (D1, [(0, 2), (40, 3), (54, 6), (68, 8), (108, 6), (128, 3), (140, 2), (200, 1), (290, 0)]), (D2, [(0, 2), (50, 3), (56, 5), (70, 7), (106, 5), (124, 3), (150, 2), (180, 1), (262, 0)]),
     (D3, [(0, 1), (30, 2), (58, 4), (72, 6), (104, 4), (120, 2), (150, 1), (230, 0)]), (D4, [(16, 1), (52, 2), (64, 3), (74, 5), (102, 3), (114, 2), (126, 1), (190, 0)]),
     (D5, [(46, 1), (66, 2), (76, 4), (100, 2), (110, 1), (134, 0)])],
    [(A0, [(0, 7), (150, 6), (220, 5)]), (A1, [(0, 6), (144, 5), (212, 4)]), (A2, [(0, 5), (138, 4), (206, 3)]), (A3, [(0, 4), (132, 3), (200, 2)]),
     (D1, [(0, 4), (32, 5), (50, 7), (66, 10), (110, 7), (130, 5), (180, 4), (270, 3)]), (D2, [(0, 3), (36, 4), (54, 6), (68, 9), (108, 6), (126, 4), (170, 3), (260, 2)]),
     (D3, [(0, 2), (40, 3), (58, 5), (70, 8), (106, 5), (122, 3), (160, 2), (250, 1)]), (D4, [(14, 1), (46, 2), (62, 3), (72, 6), (104, 3), (118, 2), (140, 1), (210, 0)]),
     (D5, [(52, 1), (68, 2), (76, 4), (100, 2), (108, 1), (126, 0)])],
]
DECK = [
    [], [],
    [(E1, [(44, 0, 0), (60, 3, 1), (88, 5, -1), (112, 3, 1), (134, 0, 0)])],
    [(E1, [(22, 0, 0), (40, 4, 1), (62, 6, -1), (84, 10, 1), (106, 7, -1), (130, 6, 1), (154, 3, -1), (180, 0, 0)]), (E2, [(52, 0, 0), (70, 3, 1), (100, 3, -1), (128, 0, 0)])],
    [(E1, [(0, 0, 0), (0, 5, 0), (26, 8, 1), (52, 13, -1), (80, 14, 2), (104, 16, -1), (128, 11, 1), (160, 10, -1), (196, 6, 1), (226, 4, -1), (250, 0, 0)]),
     (E2, [(28, 0, 0), (44, 4, 1), (70, 6, -1), (92, 7, 1), (120, 4, -1), (150, 3, 1), (170, 0, 0)]), (E3, [(66, 0, 0), (78, 2, 1), (100, 2, 0), (112, 0, 0)])],
    [(E1, [(0, 0, 0), (0, 12, 0), (24, 17, 1), (48, 26, -1), (72, 25, 2), (96, 32, -1), (124, 24, 2), (150, 23, -1), (180, 17, 1), (212, 15, -1), (244, 9, 1), (276, 8, -1), (303, 4, 0), (303, 0, 0)]),
     (E2, [(0, 0, 0), (0, 8, 0), (24, 12, 1), (48, 19, -1), (72, 18, 2), (96, 23, -1), (124, 17, 2), (150, 15, -1), (180, 10, 1), (212, 8, -1), (244, 4, 1), (270, 0, 0)]),
     (E3, [(0, 0, 0), (0, 3, 0), (30, 6, 1), (56, 10, -1), (84, 9, 1), (108, 11, -1), (136, 6, 1), (176, 5, -1), (214, 2, 1), (240, 0, 0)]),
     (E4, [(50, 0, 0), (64, 3, 1), (86, 4, -1), (108, 3, 1), (130, 0, 0)])],
]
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
    ([(194, 33, 0), (199, 31, 1), (206, 33, 0)], 35),
    ([(214, 33, 0), (219, 29, 2), (228, 30, 1), (234, 32, -1), (240, 34, 0)], [(240, 35, 0), (228, 36, 0), (214, 35, 0)]),
    ([(254, 36, 0), (264, 33, 2), (278, 32, 2), (292, 36, 0)], 38),
    ([(42, 9, 0), (48, 7, 1), (56, 8, 0), (60, 9, 0)], 10),
    ([(22, 18, 0), (30, 16, 1), (42, 15, 2), (50, 18, 0)], 19),
    ([(100, 48, 0), (105, 42, 3), (114, 44, 1), (121, 48, 0), (134, 49, 0), (144, 50, 0)], [(144, 51, 0), (130, 52, -1), (116, 51, 0), (100, 51, 0)]),
    ([(170, 53, 0), (180, 51, 1), (196, 47, 2), (210, 48, 2), (220, 52, 0)], [(220, 55, 0), (206, 56, 1), (190, 54, 0), (170, 54, 0)]),
    ([(232, 60, 0), (246, 56, 2), (257, 60, -1), (267, 57, 2), (286, 62, 0)], [(286, 64, 0), (270, 65, 0), (260, 62, -2), (250, 65, 0), (232, 64, 0)]),
    ([(118, 68, 0), (134, 65, 2), (156, 66, 1), (172, 70, 0)], 72),
]
LIT = [[], [], [(44, D1), (74, D0), (104, E3)], [(30, D3), (60, D2), (100, D1), (140, E4), (180, E3)], [(36, D4), (76, D3), (120, D2), (170, D1), (220, E4)], [(44, D5), (90, D4), (140, D3), (190, D2), (250, D1)]]
SHADOWS = [0, 0, 0, 1.0, 1.5, 2.2]
PATHS = [
    [], [], [],
    [(-9, 0, 18, 1, D4), (-7, 2, 13, 1, D3), (-3, 5, 6, 1, D2)],
    [(-13, 0, 26, 2, D5), (-10, 2, 20, 2, D4), (-8, 6, 16, 1, D3), (-5, 10, 10, 1, D2), (-2, 15, 4, 1, D1)],
    [(-18, 0, 36, 3, D5), (-14, 3, 28, 2, D4), (-11, 7, 22, 2, D3), (-7, 12, 14, 1, D3), (-8, 17, 15, 2, D2), (-3, 24, 6, 1, D1)],
]
BANKS = [(30, 14, 2, 3), (68, 9, 1, 2), (118, 22, 3, 4), (158, 10, 1, 2), (202, 16, 2, 3), (242, 24, 3, 5), (280, 10, 1, 2)]
BARS = [[], [], [], [(SUN - 15, 5, 24), (SUN + 12, 3, 30)], [(SUN - 22, 4, 20), (SUN + 14, 6, 26)], [(SUN + 20, 5, 22)]]
FACES = [None, None, None, (9, 9), (10.5, 10.5), (12.5, 8.5)]


def sag(x, radius):
    return radius - np.sqrt(radius * radius - (x + .5 - WEST) ** 2)


def lie(x, deep, radius):
    """How far under the top of the limb a point of the ground stands: column x, `deep` pixels of ground from the horizon."""
    return sag(x, radius) * max(0, 1 - deep / 220) ** 2 + deep


def strips(t, layers, down=False):
    """Clean strips along the horizon: each tone as steps (from this column on, so many rows thick), the later over the earlier."""
    for tone, steps in layers:
        for (x, thick), (until, _) in zip(steps, steps[1:] + [(SPAN, 0)]):
            if thick:
                (t.step[OVER:OVER + thick, x:until] if down else t.step[OVER - thick:OVER, x:until])[:] = tone
    return t


def tone_at(stage, far):
    return next((tone for reach, tone in LIT[stage] if far < reach), None)


def limb(stage):
    """One hour of the horizon, drawn flat with the horizon between rows OVER - 1 and OVER: the air as thin strips, the
    light running along it from the sun's column, cloud breaking the line; and apart from it the weather the light
    reaches, each street rimmed on top with its shadow lying away from the sun, drawn already curved as it lies on the
    globe, its row PAD being the top of the limb. Returns both as steps of LIGHTS, -1 where nothing is painted, and
    which parts of the first give way to the sun or to the second."""
    radius = RADII[stage]
    t = strips(strips(Tones(SPAN, OVER + HUG), NIGHT_AIR), NIGHT_HAZE, True)
    strips(t, AIR[stage])
    behind = t.step >= 0
    g = Tones(SPAN, GROUND)
    at = lambda x, deep: (x, PAD + lie(x, deep, radius))
    for tone, low in DECK[stage]:
        g.mass(tone, [(x, PAD + lie(x, 0, radius) - 6, 0) for x in range(low[0][0], low[-1][0] + 1, 12)] + [(*at(x, deep), swell) for x, deep, swell in low[::-1]])
    lit = g.step >= 0
    foot = np.array(at(SUN, 0))
    shown = []
    for top, under in STREETS:
        a, b = top[0][0], top[-1][0]
        under = under if isinstance(under, list) else [(b, under, 0), (a, under, 0)]
        base = max(deep for _, deep, _ in under)
        far = np.hypot((a + b) / 2 - SUN, base * 2.2)
        rim = tone_at(stage, far)
        if rim is None:
            continue
        shown.append((top, under, base, far, rim))
        if SHADOWS[stage]:
            left, right = np.array(at(a + 1, base)), np.array(at(b - 1, base))
            away = (left + right) / 2 - foot
            away = away / np.hypot(*away) * (b - a) * SHADOWS[stage]
            g.fill(-1, [left, right, right + away, left + away * .8], lit)
    for top, under, base, far, rim in shown:
        a, b, thick = top[0][0], top[-1][0], base - min(deep for _, deep, _ in top)
        outline = [(*at(x, deep), swell) for x, deep, swell in top]
        body = E1 if stage < 3 else E2 if stage < 5 else E4 if far < 70 else E3
        whole = g.mass(body, outline + [(*at(x, deep), swell) for x, deep, swell in under])
        if stage > 2:
            g.cap(body - 1, [(*at(x, deep), 0) for x, deep, _ in under[::-1]] if len(under) > 2 else [(*at(x, base), 0) for x in (a, (a + b) / 2, b)], (0, -1), whole, [1] * max(3, len(under)))
        if thick > 2 and stage > 2:
            g.cap(max(E3, rim - 2) if rim > D0 else E3, outline, (0, 1), whole, [2] * len(top))
        g.cap(rim, outline, (0, 1), whole, [1] * len(top))
    for dx, deep, wide, tall, tone in PATHS[stage]:
        row = int(round(at(SUN, deep)[1]))
        g.step[row:row + tall, SUN + dx:SUN + dx + wide] = tone
    for x, wide, high, deep in BANKS:
        dark, crest = (V0, V1) if stage < 2 else (E0, E1)
        for k in range(wide):
            up = high - (1 if k < 2 or k >= wide - 2 else 0) - (1 if high > 2 and k >= wide - 5 else 0)
            t.step[OVER - max(0, up):OVER + deep - (1 if k < 3 or k >= wide - 3 else 0), x + k] = dark
            if up > 0:
                t.step[OVER - up, x + k] = crest
            rim = tone_at(stage, abs(x + k - SUN) * .8) if stage > 1 else None
            if up > 0 and rim is not None and (x + k < SUN) == (k >= wide // 2):
                t.step[OVER - up, x + k] = rim
            behind[OVER - max(0, up):OVER + deep, x + k] = False
    for x, high, wide in BARS[stage]:
        bar = t.mass(E2, [(x, OVER - high, 0), (x + wide * .4, OVER - high - 2, 1), (x + wide, OVER - high, 0), (x + wide * .5, OVER - high + 1, 0)])
        t.runs(D3, [(x + 3, OVER - high + 1, wide - 7)], [D4, D5, A2, A3, A4])
        behind[bar] = False
    return t.step, behind, g.step


def sun(stage):
    """The sun of one hour, upright: a plain disc, in the last hour paler at the heart than at the rim. It never clears the limb; its light lies along it, in the air's strips."""
    w, h = FACE
    t = Tones(w, h)
    if not FACES[stage]:
        return t.step
    yy, xx = np.mgrid[0:h, 0:w]
    far = np.hypot(xx - w // 2 + .5, yy - h // 2 - 3.5)
    for tone, r in zip((D4, D5), FACES[stage]):
        t.step[far < r] = tone
    return t.step


def horizon():
    """Every hour one under the other: its horizon, the weather under it, and its sun beside them."""
    step = np.full((BLOCK * len(RADII), SPAN + FACE[0]), -1)
    behind = np.zeros(step.shape, bool)
    for stage in range(len(RADII)):
        top = stage * BLOCK
        step[top:top + OVER + HUG, :SPAN], behind[top:top + OVER + HUG, :SPAN], step[top + OVER + HUG:top + BLOCK, :SPAN] = limb(stage)
        step[top:top + FACE[1], SPAN:] = sun(stage)
    return step, behind
