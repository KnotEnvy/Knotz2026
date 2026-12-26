"""Cloud from very high: the last anvil in the dusk, streets of fair weather, one great wheel, and long bars of ice cloud over the pole. Each form is placed by hand and lit from the upper left."""
import numpy as np

import brush
from brush import curve, melt
from earth import SHEET

STORMS = [(92, 246, 30), (30, 190, 26), (226, 430, 60), (160, 400, 40), (120, 1300, 40)]


class Mass:
    """Heights built up from domes, with the creases between them filled."""

    def __init__(self, seed):
        self.high, self.rng = SHEET.blank(-9.0), np.random.default_rng(seed)

    def dome(self, x, j, r, top, tall=1.0, k=1.5, flat=2.0):
        at, dx, dj = SHEET.window(x, j, r, r * tall)
        d = np.clip((dx / r) ** 2 + (dj / (r * tall)) ** 2, 0, None)
        lens = np.where(d < 1, top * np.clip(1 - d ** (flat / 2), 0, 1) ** .5, -9)
        self.high[at] = np.where(d < 1, melt(self.high[at], lens, k), self.high[at])

    def puff(self, x, j, r, top, buds=6, k=1.2):
        """A head of cumulus: one dome and a few smaller ones on its rim, most of them towards the light."""
        self.dome(x, j, r, top, .9, k)
        for a in self.rng.uniform(0, 2 * np.pi, buds):
            s = r * self.rng.uniform(.34, .58)
            self.dome(x + np.cos(a) * r * .8, j + np.sin(a) * r * .72, s, top * self.rng.uniform(.55, .95), .9, k * .6)

    def street(self, points, sizes, gap=.95, top=1.1, buds=5, loose=.3):
        """Heads in file, swelling and dying as the sizes say."""
        line = curve(points, .5)
        at = 0
        while at < len(line):
            r = np.interp(at / len(line), np.linspace(0, 1, len(sizes)), sizes) * self.rng.uniform(1 - loose, 1 + loose)
            if r > .9:
                x, j = line[at] + self.rng.uniform(-loose, loose, 2) * r
                self.puff(x, j, r, r * top, buds if r > 3 else 2)
            at += max(3, int(r * gap * 2 * self.rng.uniform(.8, 1.2 + loose * .6)))

    def plume(self, points, widths, top, k=2.0):
        """A long smooth ribbon of ice cloud."""
        line = curve(points, 1)
        for t, (x, j) in zip(np.linspace(0, 1, len(line)), line):
            r = np.interp(t, np.linspace(0, 1, len(widths)), widths)
            if r > .6:
                self.dome(x, j, r, np.interp(t, (0, .2, .8, 1), (top * .5, top, top, top * .4)), 1, k, 3)


def pancake(m, x, j, r, top, lobes, tall=.8):
    """A thunderhead's crown from above: level, round, spreading a little further where the wind lets it."""
    for a in np.linspace(0, 2 * np.pi, 26, endpoint=False):
        out = r * (.62 + sum(g * np.sin(k * a + t) for k, g, t in lobes))
        m.dome(x + np.cos(a) * out, j + np.sin(a) * out * tall, r * .4, top, tall, 3, 8)
    m.dome(x, j, r * .8, top, tall, 3, 10)


def anvil():
    """The last thunderheads of the crossing: three crowns at three heights, the greatest still boiling at its heart with rings running out from it."""
    great, less, boil = Mass(3), Mass(5), Mass(6)
    x, j = 96, 250
    pancake(great, x, j, 62, 26, ((1, .1, -.6), (2, .07, 1.2), (3, .06, .3), (5, .03, 2)))
    for a, far_, wide in ((.5, .98, 17), (.24, 1.12, 18), (-.02, 1.2, 19), (-.3, 1.36, 20), (-.58, 1.3, 18), (-.86, 1.2, 18), (-1.14, 1.08, 17), (-1.45, .98, 16)):
        near = .5
        t = np.linspace(near, far_, 5)
        great.plume([(x + np.cos(a + .1 * u) * 62 * u, j + np.sin(a + .1 * u) * 62 * u * .8) for u in t], (wide, wide, wide * .9, wide * .72, wide * .5), 25, 3)
    dx, dj = SHEET.across() - x + 12, (SHEET.climb() - j - 8) / .8
    d, a = np.hypot(dx, dj), np.arctan2(dj, dx)
    for reach, start, end in ((29, -2.6, .7), (40, -1.7, 1.5), (51, -1.2, -.1)):
        wave = np.clip(1 - np.abs(d - reach) / 3.5, 0, 1) * np.clip((a - start) * 2.5, 0, 1) * np.clip((end - a) * 2.5, 0, 1)
        great.high += np.where(great.high > 0, wave * 2.6, 0)
    rays = np.sin(a * 17 + 2.4 * np.sin(a * 5)) * np.clip((d - 34) / 14, 0, 1) * np.clip(1 - np.abs(a + .5) / 1.5, 0, 1)
    great.high += np.where(great.high > 0, rays * 1.3 - np.clip(d - 20, 0, 60) * .05, 0)
    pancake(less, 12, 184, 36, 15, ((1, .1, 2), (3, .08, 1), (5, .05, 0)))
    pancake(less, 178, 170, 21, 11, ((2, .1, 1), (3, .08, 2)))
    for px, pj, r in ((44, 204, 12), (60, 192, 9), (32, 214, 9), (74, 184, 6), (88, 178, 4), (152, 182, 7), (142, 190, 5), (-22, 158, 10), (-38, 148, 7), (196, 158, 6), (206, 150, 4)):
        less.puff(px, pj, r, r * 1.1, 7)
    for px, pj, r in ((80, 258, 14), (96, 264, 11), (68, 252, 11), (90, 246, 10), (107, 256, 7), (78, 272, 8), (60, 262, 6), (58, 246, 4), (114, 266, 3), (8, 188, 8), (17, 184, 6), (2, 182, 5)):
        boil.puff(px, pj, r, r * .8, 7)
    return great.high, less.high, boil.high


WHEEL = (226, 430)


def spiral(turn, start, end, reach, wind=2.05, n=16, heart=WHEEL):
    """A line running out of the wheel's heart: from one share of its reach to another, starting at an angle."""
    cx, cj = heart
    r = np.geomspace(reach * start, reach * end, n)
    a = turn - np.log(r / 10) * wind
    return [(cx + np.cos(t) * q, cj + np.sin(t) * q * .92) for t, q in zip(a, r)]


def wheel():
    """The great storm: a smooth shield torn into long feathers, two arms of heaped cloud, and an eye with a lit far wall."""
    shield, arms = Mass(11), Mass(12)
    cx, cj = WHEEL
    shield.dome(cx, cj, 58, 20, .92, 4, 6)
    for turn, start, end, widths in (
        (0.2, .25, 1.0, (18, 21, 17, 9, 1)), (3.3, .25, 1.12, (18, 24, 20, 12, 1)), (1.7, .28, .74, (15, 14, 8, 1)), (4.9, .28, .82, (15, 16, 10, 1)),
        (0.75, .4, .92, (7, 8, 5, 1)), (3.95, .4, 1.0, (8, 9, 5, 1)), (2.7, .4, .95, (7, 8, 5, 1)), (5.7, .4, .86, (7, 8, 4, 1))):
        shield.plume(spiral(turn, start, end, 150), widths, 17, 2.5)
    for turn, start, end, sizes in ((0.42, .5, 1.3, (3, 8, 11, 8, 6, 3, 1.5)), (3.55, .5, 1.4, (3, 8, 12, 10, 7, 4, 1.5)), (5.2, .62, 1.12, (2, 5, 6, 3, 1)), (2.0, .66, 1.1, (2, 4, 5, 3, 1))):
        arms.street(spiral(turn, start, end, 150), sizes, .8, 1.2, 6, .42)
        arms.street(spiral(turn + .09, start * 1.06, end * .93, 150), [q * .6 for q in sizes], 1.1, 1.3, 4, .8)
    r = np.hypot(SHEET.across() - cx, (SHEET.climb() - cj) * 1.08)
    ring = np.exp(-((r - 19) / 9) ** 2) * 9
    high = shield.high + np.where(shield.high > 0, ring, 0)
    high = np.where(r < 9.5, -9, np.where(r < 14, np.minimum(high, 8 + (r - 9.5) * 4), high))
    return high, arms.high, r


FLOCK = [(286, 716, 13), (262, 734, 8), (300, 744, 10), (238, 722, 5), (222, 738, 3.5), (274, 758, 6), (250, 758, 4), (282, 690, 6), (258, 700, 4), (236, 700, 2.5), (300, 672, 5), (208, 752, 2.5), (232, 772, 3), (296, 776, 5), (268, 786, 3), (98, 690, 3), (106, 682, 2), (-20, 560, 6), (-6, 572, 4), (-40, 574, 8), (10, 578, 2.5), (22, 566, 2)]


def fair():
    """Streets of small cloud over the warm sea and the plains."""
    m = Mass(21)
    for points, sizes in (
        ([(-60, 96), (-10, 82), (40, 60), (86, 48), (130, 22)], (5, 9, 13, 10, 5, 1)), ([(-60, 52), (-16, 40), (30, 20), (70, 6)], (9, 14, 12, 7, 1)), ([(-50, 14), (-10, 2), (24, -16)], (8, 11, 8, 2)),
        ([(150, 60), (190, 40), (236, 34), (290, 8)], (1, 4, 7, 5, 1)), ([(196, 88), (234, 74), (280, 66)], (1, 4, 5, 2)), ([(236, 128), (272, 116), (310, 112)], (1, 5, 8, 5)),
        ([(-60, 742), (-30, 752), (4, 750), (30, 762), (52, 780)], (6, 9, 7, 4, 1)), ([(-60, 786), (-24, 796), (6, 796)], (6, 7, 1))):
        m.street(points, sizes, 1.35, 1.1, 6, .75)
    for x, j, r in FLOCK:
        m.puff(x, j, r, r * 1.05, 7 if r > 5 else 4)
        for k in range(int(r * .7)):
            a, out = m.rng.uniform(-.9, .5), r * m.rng.uniform(1.2, 2.1)
            m.puff(x + np.cos(a) * out, j + np.sin(a) * out * .7, r * m.rng.uniform(.22, .5), r * .5, 3)
    return m.high


STREAMS = [
    ([(-70, 846), (-20, 866), (30, 872), (76, 862)], (4, 6, 5, .8)), ([(-70, 832), (-30, 848), (10, 852)], (3, 4, .8)), ([(120, 850), (170, 872), (224, 876), (290, 858)], (.8, 6, 8, 3)), ([(150, 844), (196, 858), (244, 856)], (.8, 4, .8)),
    ([(-60, 1052), (-10, 1072), (50, 1070), (104, 1044)], (5, 8, 7, .8)), ([(-40, 1040), (6, 1054), (56, 1048)], (.8, 5, .8)), ([(196, 1140), (240, 1160), (290, 1160), (330, 1144)], (.8, 8, 9, 5)), ([(226, 1130), (270, 1144), (316, 1138)], (.8, 4, 3)),
    ([(-60, 1236), (10, 1262), (90, 1262), (160, 1232)], (5, 9, 9, .8)), ([(150, 1300), (220, 1326), (300, 1316)], (.8, 9, 6)), ([(-60, 1376), (20, 1400), (110, 1390)], (6, 10, .8)), ([(120, 1450), (200, 1474), (300, 1460)], (.8, 10, 7)),
]
LOW = (132, 1128)


def polar():
    """Long streams of ice cloud over the snow, and a small hook of a storm born on the pack."""
    m = Mass(31)
    for points, widths in STREAMS:
        m.plume(points, widths, 7, 1.5)
    for turn, start, end, widths in ((.4, .12, 1.1, (6, 11, 9, 5, .8)), (3.5, .12, .95, (6, 10, 7, .8)), (1.9, .3, .8, (4, 5, .8)), (5.0, .3, .85, (4, 5, .8))):
        m.plume(spiral(turn, start, end, 62, 1.7, 16, LOW), widths, 9, 1.8)
    return m.high


def lay(sheet, high, base, cuts, soft, least=8, shade=(1.5, 1), fall=.75, reach=26):
    """Light one form and lay it over what is already there."""
    tone, height, top = sheet
    solid = brush.whole(high > .6, least)
    body = np.where(solid, high, -1.0)
    face = brush.leaning(np.maximum(body, 0), soft)
    level = np.digitize(face, cuts)
    under = brush.shaded(body, fall, reach)
    level = np.where(under > shade[0], np.minimum(level, shade[1]), level)
    level = brush.tidy(level, solid, least)
    tone[solid], height[solid], top[solid] = level[solid], np.clip(base + high[solid] * .006, base, base + .12), high[solid]
    shadow = ~solid & (brush.shaded(np.where(solid, high, -1.0), fall, reach) > 1.5) & (tone >= 0)
    tone[shadow] = np.minimum(tone[shadow], 1)


def weather():
    """Tone, ramp and height of the cloud. Ramps: 0 night, 1 last light, 2 aurora."""
    s = SHEET
    tone, height, top = s.blank(-1, int), s.blank(.1), s.blank(0.0)
    sheet = tone, height, top
    j = np.broadcast_to(s.climb(), tone.shape)
    lay(sheet, fair(), .62, (-.55, -.12, .3, .75), .7)
    lay(sheet, polar(), .74, (-.6, -.12, .2, .7), .7, 6)
    crown, less, boil = anvil()
    lay(sheet, less, .78, (-.6, -.15, .28, .7), .7)
    lay(sheet, crown, .86, (-.7, -.12, .22, .9), 1.0, fall=.5, reach=40)
    lay(sheet, boil, .92, (-.6, -.2, .15, .6), .7)
    shield, arms, r = wheel()
    lay(sheet, shield, .84, (-.6, -.12, .12, .55), 1.0, fall=.6)
    lay(sheet, arms, .88, (-.6, -.15, .28, .7), .7)
    ramp = s.blank(0, int)
    x = s.across()
    late = j + (s.drift(41, 5, 22) - .5) * 90 + (x - 135) * .22 - np.clip(top, 0, 30) * 1.2
    warm = np.interp(late, (0, 150, 290, 400, 520), (0, 1, 2, 3, 9))
    ramp[brush.whole((tone >= warm) & (j < 640), 10)] = 1
    ramp[(tone >= np.interp(j, (770, 830, 900), (9, 3, 2))) & (j > 700)] = 2
    return ramp, tone, height
