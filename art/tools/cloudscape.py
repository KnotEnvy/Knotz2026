"""Sector 5's sky as one picture 7,680 rows long: a sea of flat cloud cut by open wells, and standing in it ramparts, turrets, thunderheads and the smooth lenses of the high evening. One low sun, upper left; one height map, so every shadow falls the same way."""
import numpy as np
from scipy import ndimage

import brush
from brush import Mass, Sheet, curve, ragged

WIDE, TALL, STRIPS, FOOT = 304, 7680, 8, 32
MARGIN, REACH = 80, 256
SHEET = Sheet(WIDE + 2 * MARGIN, TALL, -17 - MARGIN)
SLANT = .5
LAST = 26
RAMPS = ("gilt", "rosy", "plum", "soot", "high", "kiln")

WELLS = [
    [(70, -60), (236, -60), (262, 60), (238, 190), (268, 330), (226, 470), (150, 540), (76, 480), (48, 330), (72, 190), (44, 70)],
    [(98, 660), (190, 640), (252, 730), (262, 900), (244, 1090), (176, 1190), (92, 1180), (28, 1060), (14, 890), (34, 740)],
    [(150, 1270), (186, 1330), (176, 1430), (142, 1520), (150, 1620), (196, 1700), (186, 1800), (132, 1900), (92, 1870), (112, 1760), (96, 1650), (76, 1540), (98, 1420), (120, 1330)],
    [(-20, 2090), (40, 2070), (66, 2140), (40, 2230), (-20, 2250)],
    [(140, 2730), (226, 2790), (262, 2920), (232, 3070), (150, 3140), (60, 3090), (18, 2950), (54, 2800)],
    [(206, 3280), (292, 3260), (292, 3350), (238, 3372)], [(20, 3490), (84, 3470), (104, 3540), (60, 3600), (6, 3570)],
    [(150, 3700), (220, 3690), (236, 3770), (180, 3820), (136, 3780)], [(56, 3930), (130, 3900), (150, 3990), (98, 4060), (44, 4020)], [(180, 4130), (292, 4110), (292, 4230), (214, 4240)],
    [(84, 4450), (160, 4420), (184, 4520), (150, 4640), (112, 4600)], [(-20, 4860), (44, 4840), (70, 4940), (20, 5010), (-20, 4990)], [(150, 5120), (292, 5100), (292, 5200), (190, 5210)],
    [(-40, 5360), (320, 5380), (320, 5560), (216, 5610), (196, 5760), (214, 5900), (196, 6060), (186, 6190), (206, 6320), (214, 6460), (188, 6590), (130, 6640), (84, 6560), (74, 6420), (60, 6290), (70, 6130), (84, 5980), (96, 5840), (72, 5700), (50, 5610), (-40, 5560)],
    [(76, 6730), (168, 6700), (214, 6800), (220, 6940), (190, 7060), (196, 7180), (206, 7300), (184, 7400), (196, 7500), (320, 7540), (320, 7740), (-40, 7740), (-40, 7540), (56, 7490), (78, 7370), (66, 7230), (84, 7090), (58, 6960), (50, 6820)],
]
FORGES = [(40, 4640, 120), (232, 4900, 120), (222, 4400, 46), (246, 4690, 46), (24, 5060, 46), (135, 5240, 70)]


class Sky(Mass):
    """Heights, and for every cell where the form it belongs to stands: colour changes from form to form, never across one."""

    def __init__(self, seed, around=None):
        whole_ = around is None
        super().__init__(SHEET if whole_ else Sheet(SHEET.w, 2 * REACH, SHEET.left), seed)
        self.base = FOOT if whole_ else REACH - round(around)
        self.home, self.owner = self.sheet.blank(0.0), None
        self.dim, self.sunk = self.sheet.blank(0, int), 0

    def turret(self, x, y, r, tall, buds=6, seed=None):
        """A tower of cumulus: one great head, a skirt of uneven smaller ones, and two more heaped on it towards the light."""
        rng = self.rng if seed is None else np.random.default_rng(seed)
        self.owner, mine = self.owner or y, self.owner
        for k, a in enumerate(np.linspace(0, 2 * np.pi, buds, endpoint=False) + rng.uniform(0, 1)):
            s = r * (.58, .3, .46, .36, .52, .26, .4)[k % 7] * rng.uniform(.9, 1.1)
            out = r * 1.12 - s * .8
            self.dome(x + np.cos(a) * out, y + np.sin(a) * out * .84, s, tall * rng.uniform(.42, .74), .92, 1.6, 3)
        self.dome(x, y, r * .86, tall, .9, 2.4, 3.4)
        for a, out, s in ((2.4, .34, .52), (3.9, .5, .3)):
            a += rng.uniform(-.3, .3)
            self.dome(x + np.cos(a) * r * out, y + np.sin(a) * r * out * .84, r * s, tall * rng.uniform(1.04, 1.14), .9, 1.6, 3)
        self.owner = mine

    def bud(self, x, y, r):
        """A knuckle swelling out of whatever cloud is already there."""
        at, dx, dy = self.sheet.window(x, y + self.base, r, r)
        d = (dx / r) ** 2 + (dy / (r * .9)) ** 2
        self.high[at] += np.where((d < 1) & (self.high[at] > 4), r * .4 * np.clip(1 - d, 0, 1) ** .5, 0)

    def massif(self, x, y, r, turn=1):
        """A cumulus mountain: a summit, shoulders stepping down toward the light, and small heads crowding at its foot. turn: -1 mirrors it."""
        self.owner = y
        for k, (u, v, s, h) in enumerate(((.34, .5, .52, .5), (-.46, .46, .5, .46), (.74, .06, .44, .36), (.04, .02, .74, .86), (-.6, -.12, .56, .56), (.44, -.44, .5, .44), (-.14, -.56, .58, .5), (-.7, -.7, .34, .26), (.2, -.94, .36, .26), (.84, -.54, .28, .2))):
            self.dome(x + turn * u * r, y + v * r * .84, s * r, h * r * .74, .86, 2.4, 2.6)
        rng = np.random.default_rng(300 + round(y))
        for size, count in ((.42, 6), (.27, 8), (.18, 3)):
            for _ in range(count):
                a, out = rng.uniform(.4, 5.2), rng.uniform(.1, 1) ** .6
                self.bud(x + np.cos(a) * out * r * .95, y + np.sin(a) * out * r * .95, r * size * rng.uniform(.75, 1.25))
        self.owner = None

    def rampart(self, points, r, tall, gap=1.15):
        """A cliff of cloud along a line, its heads no two alike."""
        line, at, k = curve(points, 1), 0, 0
        while at < len(line):
            s = r * (1.3, .7, 1, .5, .86, 1.15, .6)[k % 7]
            h = s * tall
            x, y = line[at] + self.rng.uniform(-.25, .25, 2) * r
            self.turret(x, y, s, h)
            at, k = at + max(4, int(s * gap)), k + 1

    def roll(self, points, widths, tall):
        """A long smooth tube of shelf cloud."""
        self.owner = np.mean([y for _, y in points])
        self.plume(points, widths, tall, 1.5)
        self.owner = None

    def billows(self, x, y, half, rows, gap=15):
        """Bars of cloud lying side by side across the wind, longest in the middle."""
        for k in range(rows):
            u = 2 * k / (rows - 1) - 1
            reach, cx = half * (1 - .55 * u * u), x + 9 * u
            self.roll([(cx + reach * v, y + k * gap + 5 * (1 - v * v) + reach * v * .12) for v in np.linspace(-1, 1, 5)], (1, 5, 6.5, 5, 1), 17)

    def dome(self, x, j, *rest, **more):
        at, *_ = self.sheet.window(x, j + self.base, rest[0], rest[0])
        old = self.high[at]
        super().dome(x, j + self.base, *rest, **more)
        won = self.high[at] > old + .3
        self.home[at], self.dim[at] = np.where(won, self.owner or j, self.home[at]), np.where(won, self.sunk, self.dim[at])


    def heap(self, x, y, r, base):
        """Billows crowding up out of the sheet: a bowed front towards the light, lower heads behind it, no two of a size."""
        self.owner, rng = y, self.rng
        lean = rng.uniform(1.9, 2.8)
        for k in range(rng.integers(5, 9)):
            a, front = lean + rng.uniform(-1.5, 1.5), rng.random() < .6
            out, s = r * (rng.uniform(.5, .8) if front else rng.uniform(0, .5)), r * rng.choice((.34, .5, .66, .84), p=(.22, .3, .28, .2))
            self.dome(x + np.cos(a) * out * 1.25, y + np.sin(a) * out * .8, s, base + s * (.5 if front else .34), .74, 2, 3)
        self.owner = None

    def smoke(self, x, y, far, wide):
        """What a stack gives off, torn into uneven heads and carried down wind."""
        self.owner = y
        self.street([(x + far * u, y - far * (.34 * u + .1 * np.sin(u * 5))) for u in np.linspace(0, 1, 5)], (wide * .4, wide * .8, wide * 1.2, wide * .9, wide * .3), .42, 1.3, 4, .34)
        self.owner = None


def floor(m):
    """Flat cloud lying in overlapping plates, wide in the quiet hours, small and broken over the works; no plate begins inside a well."""
    s = m.sheet
    inside = s.blank(False, bool)
    for n, well in enumerate(WELLS):
        inside |= s.fill([(x, y + FOOT) for x, y in ragged(well, 300 + n, .12, 3)])
    rng, swell, thick = np.random.default_rng(9), s.drift(77, 2, 38, 1), np.clip(s.drift(78, 3, 46, 1) * 3 - .9, 0, 1.6)
    plates = []
    for y in np.arange(-60, 7600, 21):
        for x in np.arange(-30, 310, 44):
            px, py = x + rng.uniform(-15, 15) + (y // 21 % 2) * 22, y + rng.uniform(-8, 8)
            r = rng.uniform(21, 40) * np.interp(py, (0, 1200, 4200, 4500, 5300, 5700), (1.1, 1, 1, 1.05, 1.05, 1))
            cell = s.cell(np.array([np.clip(px, -16, 286)]), np.array([py + FOOT]))
            r *= np.interp(swell[cell][0], (.3, .5, .7), (.84, .98, 1.22)) * rng.choice((.8, 1, 1, 1.5))
            if not inside[cell][0]:
                plates.append((py, px, r, rng.uniform(7, 15)))
    for py, px, r, h in sorted(plates, key=lambda p: p[3]):
        m.sunk = int(h < 9.6)
        m.dome(px, py, r, h * rng.choice((1, 1.15, 1.3)), .62, 1.2, rng.choice((2.6, 3.4, 5)))
    m.sunk = 0
    over = ndimage.distance_transform_edt(~inside)
    for y in np.arange(-40, 7560, 15):
        for x in np.arange(-24, 300, 26):
            px, py = x + rng.uniform(-11, 11), y + rng.uniform(-7, 7)
            cell = s.cell(np.array([np.clip(px, -16, 286)]), np.array([py + FOOT]))
            brink, side = over[cell][0], np.clip((abs(px - 135) - 66) / 44, 0, 1)
            if brink > 7 and rng.random() < .26 * side * thick[cell][0] + (.15 if brink < 26 else 0):
                m.heap(px, py, rng.uniform(15, 33), 7 + 5 * rng.random())
    for x, y, r in ((146, 6680, 22), (98, 6672, 26), (200, 6664, 24), (40, 2130, 30), (220, 3530, 26), (30, 3400, 30)):
        m.heap(x, y, r, 9)
    open_ = m.high < .8
    slit = open_ & ~brush.whole(open_, 700)
    m.high[slit], m.home[slit] = 1.5, m.home[tuple(ndimage.distance_transform_edt(open_, return_distances=False, return_indices=True)[:, slit])]


CROWNS = [
    (172, 2400, 100, 78, ((1, .09, -.6), (2, .06, 1.2), (3, .06, .3), (5, .03, 2)), 31), (34, 2612, 44, 46, ((1, .1, 1), (3, .07, 2)), 32),
    (140, 4800, 62, 58, ((1, .11, 2.4), (2, .06, 0), (3, .07, 1)), 51), (262, 1560, 40, 40, ((1, .1, 2), (3, .08, 1)), 53),
]
HEARTS = [(round(x - r * .16), round(y + r * .1 + (lift + 12) * SLANT), round(r * .56)) for x, y, r, lift, *_ in CROWNS]
LENSES = [(262, 5930, 58, 32, 3), (16, 6240, 62, 34, 3), (262, 6410, 52, 26, 2), (12, 6790, 56, 30, 3), (258, 7230, 60, 34, 3), (22, 7110, 44, 24, 2)]


def crown(x, y, r, lobes, seed):
    """A thunderhead from above: a level sheet drawn out in feathers down wind, still boiling at its heart, rings running out from it."""
    m, boil, rng = Sky(seed, y), Sky(seed, y), np.random.default_rng(seed)
    for a in np.linspace(0, 2 * np.pi, 30, endpoint=False):
        out = r * (.62 + sum(g * np.sin(k * a + t) for k, g, t in lobes))
        m.dome(x + np.cos(a) * out, y + np.sin(a) * out * .8, r * .4, 14, .82, 4, 6)
    m.dome(x, y, r * .8, 14, .82, 4, 8)
    for a in np.linspace(.6, -1.6, 11):
        far, wide = rng.uniform(1.05, 1.4) * (1.1 - .2 * abs(a + .5)), r * .22
        m.plume([(x + np.cos(a + .1 * u) * r * u, y + np.sin(a + .1 * u) * r * u * .8) for u in np.linspace(.5, far, 5)], (wide, wide, wide * .9, wide * .7, wide * .4), 13.6, 2.5)
    dx, dy = m.sheet.across() - x + r * .18, (m.sheet.climb() - m.base - y - r * .1) / .82
    d, a = np.hypot(dx, dy), np.arctan2(dy, dx)
    near = (m.high > 5) & (d < r * 1.6)
    rays = np.sin(a * 19 + 2.4 * np.sin(a * 5)) * np.clip((d / r - .75) / .2, 0, 1) * np.clip(1 - np.abs(a + .5) / 1.5, 0, 1)
    m.high[near] += rays[near] * 1.1 - np.clip(d[near] - r * .3, 0, 90) * .04
    for reach, start, end in ((.5, -2.6, .7), (.67, -1.7, 1.4), (.84, -1.2, .1)):
        wave = np.clip(1 - np.abs(d - r * reach) / 4.5, 0, 1) * np.clip((a - start) * 2.5, 0, 1) * np.clip((end - a) * 2.5, 0, 1)
        m.high[near] += wave[near] * 3
    for px, py, s in ((0, 0, .27), (.2, .12, .19), (-.22, .02, .2), (.08, -.17, .18), (-.05, .2, .17), (.3, -.04, .13), (-.32, .16, .12), (-.2, -.16, .1), (.36, .14, .08)):
        boil.turret(x - r * .16 + px * r, y + r * .1 + py * r, r * s, r * s * 1.1, 5)
    return m.high, boil.high


def lens(x, y, half, stack, seed):
    """A lenticular: smooth plates piled a little off each other over one spot, the wind running straight through them."""
    out = []
    for k in range(stack):
        m, s = Sky(seed + k, y), half * (1 - .23 * k)
        cx, cy = x - 3 * k, y + 5 * k
        for u in np.linspace(-1, 1, 25):
            r = max(1.4, s * .4 * (1 - u * u) ** .62)
            m.dome(cx + u * s, cy + u * s * .16 + (1 - u * u) * s * .06, r, 9, .7, 2, 5)
        out.append(m.high)
    return out


def standing():
    """The cloud that grows out of the floor."""
    m = Sky(17)
    floor(m)
    m.rampart([(-12, -20), (12, 90), (-2, 190), (20, 300), (2, 420), (26, 520)], 27, 1.2)
    m.turret(236, 330, 42, 62, 6, 3); m.turret(280, 286, 28, 36, 6, 4); m.turret(196, 296, 14, 17, 6, 5); m.turret(268, 392, 20, 24, 6, 6); m.turret(188, 330, 8, 9, 6, 8)
    m.turret(262, 14, 22, 26, 6, 7)
    m.rampart([(294, 560), (274, 640), (288, 760), (280, 900), (290, 1040), (268, 1170), (238, 1240)], 26, 1.2)
    m.rampart([(14, 640), (-12, 740), (-16, 900), (-10, 1060), (22, 1190), (60, 1262)], 25, 1.2)
    m.rampart([(236, 1290), (228, 1380), (202, 1480), (214, 1590), (252, 1680), (246, 1790), (204, 1910), (168, 1990)], 32, 1.35)
    m.rampart([(76, 1300), (46, 1420), (24, 1540), (44, 1660), (58, 1760), (38, 1870), (48, 1980)], 29, 1.3)
    m.turret(2, 1790, 44, 66, 6, 22)
    m.rampart([(-6, 2290), (26, 2350), (40, 2430), (66, 2500)], 24, 1.2, 1.0)
    for turn, wide in ((0, 15), (2.1, 13), (4.2, 14)):
        path = []
        for u in np.linspace(0, 1, 16):
            a, out = turn - u * 2.5, 1.3 - .3 * u
            path.append((140 + np.cos(a) * 118 * out, 2935 + np.sin(a) * 200 * out))
        m.roll(path, (wide * 1.5, wide * 1.7, wide * 1.3, wide * .8, .8), wide * 1.3)
    m.turret(272, 2716, 34, 44, 6, 41); m.turret(0, 3170, 38, 50, 6, 42)
    for x0, y0, x1, y1, wide in ((-30, 3270, 310, 3420, 19), (-30, 3318, 250, 3440, 11), (-30, 3610, 310, 3700, 17), (60, 3666, 310, 3736, 9), (-30, 4060, 310, 4110, 21), (-30, 4116, 220, 4150, 11)):
        mid = lambda u, sag: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + sag)
        m.roll([mid(0, 0), mid(.25, 9), mid(.5, 4), mid(.75, -8), mid(1, 0)], (wide * .6, wide, wide * 1.15, wide * .85, wide * .4), wide * 1.1)
    m.turret(254, 3490, 34, 44, 6, 43); m.turret(280, 3910, 30, 36, 6, 44); m.turret(8, 3850, 38, 50, 6, 45); m.turret(266, 4010, 21, 24, 6, 46); m.turret(34, 4236, 28, 34, 6, 47)
    m.rampart([(290, 4330), (272, 4460), (294, 4580)], 24, 1.2); m.rampart([(-12, 4380), (8, 4470), (-8, 4540)], 22, 1.2)
    m.turret(92, 4712, 24, 30, 6, 92); m.turret(108, 4728, 15, 17, 5, 93); m.turret(206, 4838, 24, 30, 6, 53); m.turret(104, 5060, 28, 36, 6, 94); m.turret(130, 5048, 18, 22, 5, 95); m.turret(66, 5110, 19, 22, 6, 55)
    m.rampart([(292, 5010), (266, 5080), (290, 5130)], 22, 1.2); m.rampart([(-8, 5180), (22, 5262), (2, 5330)], 23, 1.2); m.turret(264, 5290, 28, 34, 6, 56)
    for x, y, far, wide in ((34, 5152, 190, 17), (56, 4700, 120, 13), (-30, 4580, 170, 15), (60, 4950, 150, 14), (150, 4500, 120, 13), (150, 5320, 120, 12)):
        m.smoke(x, y, far, wide)
    for x, y, r, turn in ((26, 5712, 60, 1), (250, 5690, 48, -1), (236, 6124, 70, -1), (14, 5970, 50, 1), (34, 6536, 68, 1), (258, 6540, 46, -1), (234, 6850, 70, -1), (14, 6960, 54, 1), (256, 7090, 42, -1), (32, 7336, 66, 1), (262, 7400, 44, -1)):
        m.massif(x, y, r, turn)
    for y, wide, sag in ((6262, 12, 5), (6300, 8, 9)):
        m.roll([(-30, y + 22), (50, y + 8 + sag), (135, y), (220, y - 6 + sag), (310, y - 26)], (wide * .8, wide, wide * 1.1, wide, wide * .8), wide * 1.6)
    for x, y, half, rows in ((40, 5830, 40, 5), (46, 6120, 38, 5), (226, 6330, 36, 5), (54, 6700, 36, 4), (232, 7160, 36, 4)):
        m.billows(x, y, half, rows)
    return m


def slanted(high, tone, ramp):
    """See the heights from the south: every point moves up the sheet by half its height, nearer cloud in front."""
    h, w = high.shape
    lift = np.where(high > 0, np.floor(high * SLANT), -1).astype(int)
    out, dye, top = np.full((h, w), -1), np.zeros((h, w), int), np.zeros((h, w))
    cols = np.arange(w)
    for row in range(h):
        here, front = lift[row], np.maximum(0, lift[(row + 1) % h])
        on = here >= 0
        span = np.clip(here - front, 0, 90)
        for s in range(int(span[on].max(initial=0)) + 1):
            ok = on & (span >= s)
            at = (row - here[ok] + s) % h
            out[at, cols[ok]], dye[at, cols[ok]], top[at, cols[ok]] = tone[row, ok], ramp[row, ok], high[row, ok] - s / SLANT
    return out, dye, top


def warmth(tone, body, home):
    """Which ramp each cell takes: the evening moves up the sheet form by form, and sunward cloud keeps its colour longest."""
    late = home + (np.modf(np.sin(home * 12.9898) * 4375.85)[0]) * 60
    sunward = np.clip(body, 0, 90) * 1.5 + (tone - 3) * 45
    ramp = np.digitize(late - sunward, (1150, 2550)) + np.digitize(home, (4175, 5450))
    return np.where((ramp == 4) & (tone >= 5 - (body > LAST + 14)) & (body > LAST), 1, ramp)


def kilns(tone, ramp, body, x, y):
    """Forge light, on what faces a forge and is near it."""
    slope_x, slope_y = (brush.shifted(body, 1, 0) - brush.shifted(body, -1, 0)) / 2, (brush.shifted(body, 0, 1) - brush.shifted(body, 0, -1)) / 2
    lit = np.zeros_like(body)
    for fx, fy, reach in FORGES:
        dx, dy = fx - x, fy - y
        d = np.hypot(dx, dy) + 1
        lit = np.maximum(lit, np.clip(1 - d / reach, 0, 1) * np.clip(d / 30, 0, 1) * (.2 + np.clip((slope_x * dx + slope_y * dy) / d, -.4, 1.4)))
    glow = np.digitize(lit, (.18, .36, .58, .86))
    return np.where(glow > 0, glow - 1, tone), np.where(glow > 0, 5, ramp)


def lighted(high, shade, solid, cuts=(-1.2, -.4, .14, .5, 1.1), up=1):
    """Tone of every cell under the one sun."""
    body = np.where(solid, high, 0.0)
    face = brush.leaning(body, .8)
    tone = np.digitize(face, cuts) + up
    tone = np.where(shade, np.maximum(0, np.minimum(tone - 2, 2)), tone)
    return np.clip(brush.tidy(tone, solid, 9), 0, 7), body


def whole(out, dye, top):
    """Close the slits the slant leaves."""
    seen = out >= 0
    gap = ndimage.binary_closing(seen, np.ones((3, 1))) & ~seen
    _, (a, b) = ndimage.distance_transform_edt(~seen, return_indices=True)
    out[gap], dye[gap], top[gap] = out[a, b][gap], dye[a, b][gap], top[a, b][gap]
    seen |= gap
    return np.where(seen, brush.tidy(out, seen, 6), -1), dye, top


def fray(out, dye, top):
    """Where a sheet ends over the drop it thins into threads, drawn out along the wind."""
    s = SHEET
    gap, (a, b) = ndimage.distance_transform_edt(out < 0, return_indices=True)
    strand, where, holes = s.drift(91, 9, 960, -26), s.drift(92, 5, 120, 2), s.drift(93, 34, 1900, -50)
    reach = np.clip(where * 2.4 - .85, 0, 1) * np.clip(strand * 2.6 - .9, 0, 1) * 22
    on = brush.whole((out < 0) & (gap < reach) & (holes > .24 + gap * .012), 7)
    edge = on & (brush.shifted(on | (out >= 0), 0, -1) == 0)
    out[on], dye[on], top[on] = np.where(edge, 1, np.where(gap < 6, 2, 1))[on], dye[a, b][on], 0


def picture():
    """Tone, ramp, height, and the tones of the boiling hearts alone. Ramps: 0 gilt, 1 rose, 2 plum, 3 soot, 4 high evening, 5 forge light."""
    raised = []
    for x, y, r, lift, lobes, seed in CROWNS:
        sheet, boil = crown(x, y, r, lobes, seed)
        raised.append((y, [(sheet, lift, 1), (boil, lift + 12, 1)]))
    for n, (x, y, half, lift, stack) in enumerate(LENSES):
        raised.append((y, [(plate, lift * (.45 + .3 * k), 2) for k, plate in enumerate(lens(x, y, half, stack, 60 + n * 5))]))

    def rows(y):
        top = TALL - FOOT - y - REACH
        a, b = max(0, top), min(TALL, top + 2 * REACH)
        return slice(a, b), slice(a - top, b - top)

    m = standing()
    solid = brush.whole(m.high > .8, 40)
    shade = brush.shaded(np.where(solid, m.high, -30.0), .8, 56) > 4
    for y, plates in raised:
        for plate, lift, _ in plates:
            on, of = rows(y)
            far = np.maximum(0, lift * .85 - np.maximum(m.high[on], 0) * .75).astype(int)
            row, col = np.mgrid[of, 0:SHEET.w]
            shade[on] |= brush.whole(plate > .8, 20)[np.maximum(0, row - far), np.maximum(0, col - far)]
    x, climb = m.sheet.across(), m.sheet.climb() - FOOT
    tone, body = lighted(m.high, shade, solid)
    half = ~shade & (brush.shaded(np.where(solid, m.high, -30.0), .8, 30) > 1.1)
    tone = np.where(solid, np.maximum(tone - np.maximum(half, m.dim), 1 - shade), tone)
    tone, ramp = kilns(tone, warmth(tone, body, m.home), body, x, climb)
    out, dye, top = whole(*slanted(np.where(solid, m.high, -1), tone, ramp))
    boiling = np.zeros_like(out)
    for y, plates in raised:
        for n, (plate, lift, up) in enumerate(plates):
            on = brush.whole(plate > .8, 20)
            dim = brush.shaded(np.where(on, plate, -1.0), .8, 30) > 1.5
            for above, higher, _ in plates[n + 1:]:
                far = max(2, int((higher - lift) * .6))
                dim |= brush.shifted(above > .8, far, -far) & on
            tone, body = lighted(plate, dim, on, (-.7, -.2, .1, .36, .9), up)
            tone, ramp = kilns(tone, warmth(tone, body + lift, np.full_like(body, y)), body, x, REACH - .5 - np.arange(2 * REACH)[:, None] + y)
            a, b, c = (brush.shifted(v, 0, int(lift * SLANT)) for v in whole(*slanted(np.where(on, plate, -1), tone, ramp)))
            at, of = rows(y)
            put = a[of] >= 0
            boiling[at][put] = int(up == 1 and n == 1)
            out[at][put], dye[at][put], top[at][put] = a[of][put], b[of][put], c[of][put] + lift
    fray(out, dye, top)
    keep = slice(MARGIN, MARGIN + WIDE)
    return out[:, keep], dye[:, keep], np.where(out >= 0, np.clip(.22 + .78 * (np.clip(top, 0, 110) / 110) ** .7, .22, 1), 0)[:, keep], np.where(boiling, out, -1)[:, keep]


def strips():
    """The picture cut into lengths and laid side by side, the first length leftmost; and the hearts of the thunderheads lit from inside."""
    tone, ramp, height, boiling = picture()
    cut = lambda v: np.concatenate(np.split(v, STRIPS)[::-1], 1)
    return [cut(v) for v in (tone, ramp, height)], [kindled(boiling, *heart) for heart in HEARTS]


def kindled(boiling, x, y, r, half=48):
    """Lightning behind the cloud: first deep in the folds of the core, then through every fold there is."""
    row, col = TALL - FOOT - y, x + 17
    near = np.full((2 * half + 1, 2 * half + 1), -1)
    left, right = max(0, col - half), min(WIDE, col + half + 1)
    near[:, left - col + half:right - col + half] = boiling[row - half:row + half + 1, left:right]
    v, u = np.mgrid[-half:half + 1, -half:half + 1]
    d = np.hypot(u - r * .08, v - r * .12) / r
    fold = near >= 0
    core = np.where(fold & (near <= 2) & (d < .58), 3 - near - (d > .34), -1)
    full = np.where(fold & (near <= 3) & (d < 1.05), 3 - near - (d > .72), -1)
    return np.clip(core, -1, 3), np.clip(full, -1, 2)


def wisp(kind, frame, frames=6, size=(125, 39)):
    """Cloud torn off and carried: a bent heap of puffs coming apart into a few fingers down wind, loose scraps ahead of them. A lit back and an under side, no more."""
    w, h = size
    puffs, fingers, scraps = (
        (((16, 13, 3), (23, 17, 5), (32, 18, 7.5), (43, 22, 9), (55, 21, 8), (65, 22, 6.5), (74, 20, 4.5), (40, 14, 5), (52, 28, 5)),
         ([(60, 24), (80, 28), (98, 34)], [(66, 20), (84, 18), (97, 20)], [(48, 14), (62, 9), (72, 8)]), ((105, 22, 2.4), (111, 23, 1.6), (82, 9, 2))),
        (((20, 22, 3), (26, 23, 5), (33, 20, 6.5), (42, 21, 7.5), (52, 19, 9), (62, 21, 8), (71, 20, 6), (79, 22, 4), (46, 14, 5), (57, 28, 5)),
         ([(66, 24), (84, 30), (104, 31)], [(72, 18), (88, 15), (100, 17)], [(38, 26), (50, 33), (64, 35)]), ((108, 20, 2.2), (92, 23, 1.8), (114, 21, 1.4))),
    )[kind]
    rng, turn, blow = np.random.default_rng(kind + 40), 2 * np.pi * frame / frames, lambda x: (x / w) ** 2
    m = Mass(Sheet(w, h, 0), kind)
    for k, finger in enumerate(fingers):
        m.plume([(x, y + 3 * blow(x) * np.sin(turn + k * 1.9)) for x, y in finger], (4.4, 3, .5), 5, 1.2)
    for k, (x, y, r) in enumerate(puffs + scraps):
        m.dome(x + 1.6 * blow(x) * np.cos(turn + k), y + 1.8 * blow(x) * np.sin(turn + k), r * (1 + .06 * np.sin(turn + k * 2)), r * 1.05, .78, 2.2, 3)
    solid = brush.whole(m.high > .9, 4)
    face = brush.leaning(np.where(solid, m.high, 0.0), .8)
    return np.where(solid, np.where(brush.tidy((face > .32).astype(int), solid, 7) > 0, 4, 3), -1)


def steam(seed, frame, frames=10, size=(37, 37)):
    """One breath from a stack: a tight knot that swells, turns over, opens in the middle and is gone."""
    w, h = size
    u, rng = (frame + .5) / frames, np.random.default_rng(seed)
    m = Mass(Sheet(w, h, -(w // 2)), seed)
    for k in range(7):
        a, r = rng.uniform(0, 2 * np.pi), (3 + 7 * u ** .7) * rng.uniform(.5, 1) * (1 if u < .55 else 1 - (u - .55) * 1.7)
        out = 9 * u ** .6 * rng.uniform(.4, 1.1)
        if r > .8:
            m.dome(np.cos(a + u) * out, h / 2 + np.sin(a + u) * out * .8, r, r * 1.1, .92, 1.4, 3)
    solid = m.high > .7
    tone, _ = lighted(m.high, solid & False, solid)
    hole = u > .5
    if hole:
        v, x = np.mgrid[-(h // 2):h // 2 + 1, -(w // 2):w // 2 + 1]
        solid &= np.hypot(x - 1, v - 1) > (u - .5) * 15 + 2 * np.sin(np.arctan2(v, x) * 3 + seed)
    return np.where(solid, np.clip(tone + 1, 2, 7), -1)


def beneath():
    """The storm underneath, a long way down: broad dark plates with the sea showing between them. Tone and height."""
    m = Mass(Sheet(320, 960), 4)
    s, rng = m.sheet, np.random.default_rng(4)
    where, plates = s.drift(14, 3, 8), []
    for y in np.arange(0, 960, 24):
        for x in np.arange(0, 320, 40):
            px, py = x + rng.uniform(-14, 14) + y // 24 % 2 * 20, y + rng.uniform(-8, 8)
            if where[s.cell(np.array([px]), np.array([py]))][0] > .44:
                plates.append((rng.uniform(5, 13), px, py, rng.uniform(17, 34)))
    for h, px, py, r in sorted(plates):
        m.dome(px, py, r, h, .62, 1.2, 7)
    solid = brush.whole(m.high > .8, 40)
    tone, _ = lighted(m.high, brush.shaded(np.where(solid, m.high, -9.0), .8, 24) > 3, solid)
    tone, _, top = whole(*slanted(np.where(solid, m.high, -1), tone, tone * 0))
    return np.where(tone < 0, -1, np.clip(tone - 1, 0, 4)), np.where(tone < 0, 0, .3 + .5 * np.clip(top / 14, 0, 1))


def abyss():
    """The sea from the height of the storm: ranks of swell, short bright strokes on the backs of the nearest."""
    s, rng = Sheet(320, 640), np.random.default_rng(6)
    tone, calm = np.where(s.drift(3, 3, 5, 1) > .56, 0, 1), s.drift(8, 4, 7, 1)
    for y in range(0, 640, 8):
        x = rng.uniform(0, 20)
        while x < 320:
            long_ = rng.uniform(7, 26)
            line = curve([(x, y + .22 * x), (x + long_ * .5, y + .22 * x + long_ * .11 + 1.6), (x + long_, y + .22 * (x + long_))], 1)
            bright = calm[s.cell(np.array([x]), np.array([y + .22 * x]))][0]
            tone[s.stroke(line, 1)] = 3 if bright > .66 and long_ > 15 else 2
            x += long_ + rng.uniform(5, 22) * (1.6 - bright)
    return tone


def collar(size, foot, wide, seed):
    """Cloud heaped round the foot of something that stands in the deck, seen in front of it."""
    w, h = size
    m, rng = Mass(Sheet(w, h, -foot[0]), seed), np.random.default_rng(seed)
    base = h - foot[1]
    for x, y, r in ((-.95, .05, .34), (.98, .1, .3), (-.72, -.42, .44), (.74, -.36, .5), (-.18, -.62, .58), (.36, -.78, .36), (-.5, -.86, .28)):
        x, y, r = (v * wide * rng.uniform(.92, 1.08) for v in (x, y, r))
        m.dome(x, base + y - 2, r, r * 1.1, .9, 1.6, 4)
        m.dome(x - r * .3, base + y + r * .2, r * .56, r * 1.32, .9, 1.6, 4)
    solid = m.high > .8
    tone, _ = lighted(m.high, brush.shaded(np.where(solid, m.high, -9.0), .8, 24) > 3, solid)
    return whole(*slanted(np.where(solid, m.high, -1), tone, tone * 0))[0]
