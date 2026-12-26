"""The last painting: landfall. The same sea as the title on the morning after, the storm small and going away,
the sun up, and the shore it promised: a light on its rock, a harbour town, the home cape. A second state is the
same shore that night, with one light far out that is not ours."""
import numpy as np

import ase
import hero
import title
from stroke import Tones
from draw import Art, inside, shift
from palette import ART
from tone import SWATCHES, c

W, H, HORIZON = 880, 600, 268
YY, XX = np.mgrid[0:H, 0:W]
XS = np.arange(W)
SUN = (470, 204)
AWAY = (-60, 262)
SIGNAL = SUN[0]
STATES = ("landfall", "signal")

DAY_SKY = [c("morning", k) for k in range(6)] + [c("dawn", 7)]
NIGHT_SKY = [c("cloud", 0), c("cloud", 1), c("dawn", 0), c("slate", 2), c("slate", 3)]
BEAM = [c("cloud", 1), c("dawn", 0), c("dawn", 1), c("dawn", 2), c("slate", 4)]
NIGHT = {}


def night(*pairs):
    for a, b in pairs:
        NIGHT[a] = b


night(*[(c("sand", k), c("cloud", (0, 0, 1, 1, 2)[k])) for k in range(5)], *[(c("rock", k), c("cloud", (0, 0, 0, 1, 1)[k])) for k in range(5)],
      *[(c("jungle", k), c("cloud", (0, 0, 0, 0, 1, 1, 2)[k])) for k in range(7)], *[(c("reef", k), c("cloud", (0, 1, 1, 1)[k])) for k in range(4)],
      *[(c("ivory", k), c("cloud", (0, 1, 1, 2, 2, 3)[k])) for k in range(6)], *[(c("rust", k), c("cloud", (0, 0, 1, 1, 2)[k])) for k in range(5)],
      *[(c("oxblood", k), c("cloud", (0, 0, 0, 1, 1, 2)[k])) for k in range(6)], *[(c("slate", k), c("cloud", (0, 0, 1, 1, 2)[k])) for k in range(5)],
      *[(c("timber", k), c("cloud", (0, 0, 1, 1, 2)[k])) for k in range(5)], *[(c("chart", k), c("cloud", (1, 1, 2, 2)[k])) for k in range(4)],
      *[(c("foam", k), c("dawn", (1, 2, 2)[k])) for k in range(3)],
      *[(c("glass", k), c("cloud", (0, 0, 1, 2)[k])) for k in range(4)])


SEA_NIGHT = {c("water", k): colour for k, colour in enumerate([c("cloud", 0), c("cloud", 0), c("cloud", 1), c("cloud", 1), c("dawn", 0), c("dawn", 0), c("dawn", 1),
                                                                 c("dawn", 1)])}


def by_night(a):
    out = Art(a.w, a.h)
    out.a[...] = a.a
    out.remap(NIGHT)
    return out


def line(points):
    """A profile through hand-set points: y for every x on the canvas, flat beyond the ends."""
    xs, ys = zip(*points)
    return np.interp(XS, xs, ys)


HAZE = [  # x, y, half length, thickness, band: thin haze lying along the sky where one band gives way to the next
    (120, 46, 96, 2, 1), (392, 38, 70, 2, 1), (690, 22, 84, 2, 1), (560, 30, 40, 1, 1), (250, 62, 52, 1, 0), (806, 50, 46, 1, 0),
    (60, 96, 70, 2, 2), (300, 88, 88, 2, 2), (520, 70, 62, 2, 2), (742, 80, 90, 2, 2), (180, 108, 44, 1, 1), (640, 100, 50, 1, 1), (430, 60, 30, 1, 2),
    (150, 150, 84, 2, 3), (360, 136, 60, 2, 3), (600, 122, 58, 2, 3), (806, 138, 76, 2, 3), (38, 160, 36, 1, 2), (260, 162, 48, 1, 2), (700, 152, 44, 1, 2),
    (90, 198, 72, 2, 4), (286, 190, 54, 2, 4), (640, 178, 50, 2, 4), (830, 192, 62, 2, 4), (190, 210, 40, 1, 3), (760, 206, 46, 1, 3),
    (130, 238, 66, 2, 5), (330, 232, 44, 1, 5), (700, 226, 56, 2, 5), (846, 236, 40, 1, 5), (52, 246, 30, 1, 4), (250, 248, 34, 1, 4), (610, 240, 30, 1, 4),
]
NIGHT_HAZE = [(36, 118, 30, 1, 0), (196, 126, 56, 2, 1), (392, 140, 40, 1, 0), (520, 150, 66, 2, 1), (706, 160, 36, 1, 0), (842, 170, 30, 1, 1), (112, 198, 34, 1, 1),
              (268, 200, 26, 1, 2), (452, 212, 38, 1, 1), (574, 216, 30, 1, 2), (742, 222, 40, 1, 1), (30, 232, 26, 1, 2), (182, 244, 34, 1, 3), (520, 246, 30, 1, 3),
              (110, 60, 90, 2, 1), (420, 74, 70, 2, 1), (700, 92, 96, 2, 1), (250, 96, 44, 1, 0), (560, 110, 50, 1, 0), (60, 150, 80, 2, 2), (300, 162, 70, 2, 2),
              (610, 176, 64, 2, 2), (820, 186, 60, 2, 2), (180, 180, 40, 1, 1), (470, 190, 44, 1, 1), (90, 214, 76, 2, 3), (330, 224, 60, 2, 3), (640, 232, 52, 1, 3),
              (220, 236, 40, 1, 2), (800, 240, 44, 1, 2), (120, 250, 60, 1, 4), (400, 254, 46, 1, 4)]


TORN = np.repeat(*zip(*[(0, 46), (2, 22), (1, 64), (-2, 18), (0, 52), (3, 30), (1, 16), (-1, 70), (2, 24), (0, 40), (-3, 14), (-1, 58), (1, 26), (3, 44), (0, 20), (-2, 66),
                           (1, 34), (3, 18), (0, 50), (-2, 28), (1, 60), (-1, 22), (2, 38), (0, 20)]))


def hazed(band, bars):
    """Lay the streaks of haze into the bands of sky."""
    for x, y, half, thick, tone in bars:
        lens = (np.abs(XX - x) < half) & (np.abs(YY - y) <= thick * np.sqrt(np.clip(1 - ((XX - x) / half) ** 2, 0, 1)) - .5)
        band[lens & (np.abs(band - tone) <= 1)] = tone
    return band


def sky(state):
    """Clear air after the storm: bands that lighten toward the horizon and lift toward the sun, the edge of each
    broken by a few long streaks of haze. By night the same, with the last of the light low in the west."""
    a = Art(W, H)
    rise = HORIZON - YY
    if state == "landfall":
        near = np.exp(-((XX - SUN[0]) / 300) ** 2)
        band = 5 - np.digitize(rise / (1 + .6 * near), (30, 64, 104, 150, 204))
        band = hazed(band, HAZE)
        low = rise < 11 * np.sqrt(np.clip(1 - ((XX - SUN[0]) / 340) ** 2, 0, 1))
        band = np.where(low | (np.hypot(XX - SUN[0], YY - SUN[1]) < 19), 6, band)
        for k, colour in enumerate(DAY_SKY):
            a.mask(band == k, colour)
        a.disc(SUN[0] + .5, SUN[1] + .5, 9.5, c("fire", 6))
    else:
        west = 1 + .75 * np.exp(-((XX + 90) / 470) ** 2)
        band = np.full((H, W), 4)
        for k, level in enumerate((11, 30, 64, 112)):
            band -= (np.maximum(rise, 1) + np.roll(TORN, 190 * k)[None, :]) / west >= level
        band = hazed(band, NIGHT_HAZE)
        for k, colour in enumerate(NIGHT_SKY):
            a.mask(band == k, colour)
        for x, y, big in STARS:
            a.px(x, y, c("ivory", 5 if big else 3))
            if big == 2:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a.px(x + dx, y + dy, c("ivory", 2))
    a.a[HORIZON:] = 0
    return a, band


STARS = [(92, 58, 1), (99, 52, 0), (104, 63, 0), (88, 70, 0), (516, 190, 0), (523, 183, 1), (531, 188, 0), (526, 196, 0), (792, 96, 0), (800, 102, 2), (809, 94, 0),
         (813, 106, 0), (150, 22, 0), (246, 130, 0), (412, 110, 1), (470, 40, 0), (676, 26, 0), (700, 170, 0), (846, 150, 0), (34, 196, 0)]

MARES = [  # head, length, thickness, hook, then each strand of the tail: where it ends up, from, to, width, where it is torn
    (792, 146, 215, 15, 6, ((-.1, .44, 1.0, 5, ((.7, .74), (.88, .93))), (-.8, .4, .86, 4, ((.62, .66),)), (-1.5, .42, .7, 3, ((.56, .6),)), (.5, .4, .64, 3, ()))),
    (456, 146, 190, 12, 5, ((-.1, .44, 1.0, 4, ((.72, .76), (.9, .95))), (-1.0, .4, .82, 3, ((.58, .62), (.72, .75))), (.5, .42, .62, 3, ()))),
    (872, 36, 175, 13, 6, ((-.1, .44, 1.0, 4, ((.7, .75),)), (-1.1, .42, .78, 3, ((.58, .62),)))),
    (690, 198, 92, 6, 2, ((-.2, .4, 1.0, 2, ((.74, .8),)), (-1.2, .4, .72, 2, ()))),
]
DAY_CIRRUS = ([1, 2, 3, 4, 5, 6, 6], [4, 4, 4, 5, 5, 6, 6], [6] * 7, [1, 2, 3, 4, 4, 5, 6])
NIGHT_CIRRUS = ([1, 2, 3, 4, 4], [1, 2, 3, 4, 4], [1, 2, 3, 4, 4], [2, 3, 3, 4, 4])


def cirrus(band, ramp, lifts):
    """What is left of the anvil, high up and combed out along the wind: each a small body of cloud with its hooked
    head to windward and its tail falling away behind in a few torn strands, all lying the way the storm went."""
    a = Art(W, H)
    top = len(ramp) - 1
    tail, flesh, crest, belly = lifts
    for hx, hy, length, thick, hook, strands in MARES:
        ux, uy = AWAY[0] - hx, AWAY[1] - hy
        ux, uy = ux / np.hypot(ux, uy), uy / np.hypot(ux, uy)
        along = (XX - hx) * ux + (YY - hy) * uy
        t = along / length
        up = (YY - hy) * ux - (XX - hx) * uy - hook * np.clip(1 - t / .16, 0, 1) ** 2 + 1.6 * np.sin(along / 37 + hx)
        swell = thick * np.where(t < .08, np.clip(t / .08, 0, 1) ** .5, np.where(t < .3, 1 - .9 * (t - .08), .8 * np.clip(1 - (t - .3) / .42, 0, 1) ** 1.4))
        heave = 1 + .3 * np.sin(along / 9 + hy) + .16 * np.sin(along / 4 + hx)
        body = (t >= 0) & (t < .72) & (up < swell * .62 * heave) & (up > -swell * .38 * (1 + .2 * np.sin(along / 13 + hx))) & (swell > .8)
        torn = np.zeros((H, W), bool)
        for end, start, stop, wide, gaps in strands:
            run = np.clip((t - start) / (stop - start), 0, 1)
            strand = (t > start) & (t < stop) & (np.abs(up - end * thick * run ** 1.4) < wide * (1 - run) ** .6 / 2 + .5)
            for g0, g1 in gaps:
                strand &= ~((t > g0) & (t < g1))
            torn |= strand
        lit = body & (up > swell * .12) & shift(body, 0, 1)
        under = body & (~shift(body, 0, -1) | ~shift(body, 0, -2)) & (swell > 5)
        for k in range(top + 1):
            sky = band == k
            a.mask(torn & sky, ramp[tail[k]])
            a.mask(body & sky, ramp[flesh[k]])
            a.mask(lit & sky, ramp[crest[k]])
            a.mask(under & sky, ramp[belly[k]])
    a.a[HORIZON:] = 0
    return a


FAR_CLOUD = [c("cloud", 4), c("cloud", 4), c("cloud", 4), c("cloud", 4), c("cloud", 5), c("cloud", 5), c("cloud", 6), c("cloud", 7)]


NIGHT_CLOUD = [c("cloud", 0), c("cloud", 0), c("cloud", 0), c("cloud", 0), c("cloud", 0), c("cloud", 1), c("cloud", 1), c("dawn", 0)]
SHELF = [(142, 255, 0), (146, 251, 1), (158, 248, 1), (168, 245, 1)]
DARK_SIDE = [(174, 240, 2), (169, 233, 2), (175, 226, 1), (179, 218, -1), (176, 212, -2)]
UNDERSIDE = [(168, 209, 0), (150, 207, 1), (130, 205, 0), (110, 204, 0), (96, 203, 0)]
CROWN = [(104, 201, 0), (128, 199, 1), (156, 196, 1), (182, 194, 2), (204, 191, 3), (224, 189, 3), (242, 191, 2), (256, 195, 1), (264, 200, 0)]
LIP = [(260, 204, -1), (254, 207, -1)]
LIT_SIDE = [(256, 212, 3), (262, 219, 3), (258, 227, 3), (264, 234, 3), (262, 242, 2), (266, 246, 1)]
TOE = [(274, 249, 1), (280, 253, 0), (278, 255, 0)]
CRESTS = [
    ([(236, 216, 2), (246, 211, 3), (256, 212, 0)], [3, 7, 0], [0, 2, 0]),
    ([(214, 232, 2), (226, 224, 3), (242, 222, 3), (256, 226, 2), (262, 232, 0)], [3, 8, 11, 8, 0], [0, 1, 2, 2, 0]),
    ([(186, 240, 2), (198, 233, 3), (212, 234, 0)], [2, 5, 0], [0, 1, 0]),
    ([(232, 246, 2), (244, 240, 3), (258, 241, 2), (266, 246, 0)], [2, 5, 6, 0], [0, 2, 1, 0]),
]
SHADED = [(178, 236, 2), (186, 230, 2), (194, 233, 0)]
STREAKS = [(62, 203, 22), (78, 201, 14), (70, 205, 9), (48, 204, 8)]
VEILS = [(160, 9, 6, 0), (170, 14, 13, 1), (176, 5, 13, 0), (190, 4, 8, 1), (202, 16, 13, 1), (208, 6, 13, 0), (226, 3, 10, 1), (238, 12, 13, 1), (244, 4, 13, 0), (258, 7, 7, 1)]


def remnant(state):
    """The storm of the title, a long way off and leaving: a broad tower with two shoulders standing on a low shelf, lit
    on the side the sun is, its anvil drawn out behind it downwind, rain hanging under it in veils. It keeps the warmth
    it had."""
    t = Tones(W, H)
    whole = t.mass(4, SHELF + DARK_SIDE + UNDERSIDE + CROWN + LIP + LIT_SIDE + TOE)
    t.cap(3, DARK_SIDE, (1, 0), whole, [16, 18, 15, 10, 7])
    t.cap(3, UNDERSIDE, (0, -1), whole, [5, 4, 3, 2, 0])
    t.cap(3, LIP + LIT_SIDE[:1], (0, -1), whole, [2, 3, 0])
    t.cap(4, SHADED, (0, 1), [3], [2, 4, 0])
    t.cap(6, CROWN, (0, 1), whole, [1, 2, 3, 4, 6, 8, 8, 6, 3])
    t.cap(6, LIT_SIDE, (-1, .15), whole, [4, 7, 5, 8, 5, 3])
    for crest, falls, heads in CRESTS:
        t.cap(6, crest, (-.2, 1), whole, falls)
        t.heads(7, [(*anchor, reach) for anchor, reach in zip(crest, heads)], (-.2, 1), whole)
    t.heads(7, [(*anchor, reach) for anchor, reach in zip(CROWN, [0, 0, 0, 1, 2, 3, 3, 2, 0])], (0, 1), whole)
    t.cap(6, SHELF[1:] + DARK_SIDE[:1], (0, 1), whole, [0, 1, 1, 0])
    t.runs(4, STREAKS)
    step = t.step
    step[(step >= 0) & (YY > 252)] = 3
    a = Art(W, H)
    day = state == "landfall"
    for k in range(8):
        a.mask(step == k, (FAR_CLOUD if day else NIGHT_CLOUD)[k])
    lean = (XX - (YY - 255) * .5).astype(int)
    for x, wide, long, dense in VEILS:
        tone = (c("morning", 2) if day else c("cloud", 0)) if dense else (c("morning", 3) if day else c("cloud", 1))
        a.mask((YY > 254) & (YY < min(HORIZON, 255 + long)) & (lean >= x) & (lean < x + wide), tone)
    return a


FAR_COAST = line([(286, 268), (310, 266), (334, 263), (352, 264), (380, 260), (398, 262), (430, 259), (452, 262), (486, 258), (520, 261), (560, 257), (600, 259), (640, 255)])
HILL_BACK = line([(430, 268), (468, 263), (500, 259), (530, 252), (552, 254), (580, 244), (604, 236), (622, 239), (650, 226), (676, 220), (700, 224), (730, 212), (780, 206)])
HILL = line([(540, 270), (566, 264), (584, 258), (600, 259), (618, 250), (640, 244), (656, 246), (676, 236), (700, 232), (720, 226), (760, 220)])
QUAY = line([(560, 272), (600, 273), (640, 274), (680, 276), (700, 278), (760, 282)])
FIELDS = [(606, 252, 16, 3, "jungle", 5), (632, 248, 20, 3, "sand", 3), (660, 242, 14, 3, "jungle", 5), (684, 239, 18, 4, "jungle", 5), (640, 256, 12, 2, "jungle", 5),
          (702, 236, 16, 3, "sand", 3)]
HOUSES = [(602, 0, 7, 5, 0), (611, 0, 6, 6, 1), (619, 0, 8, 5, 0), (629, 0, 6, 7, 1), (637, 0, 9, 5, 0), (648, 0, 7, 6, 1), (657, 0, 6, 5, 0), (665, 0, 8, 6, 1), (675, 0, 7, 5, 0),
          (606, 7, 7, 5, 1), (616, 8, 6, 5, 0), (634, 9, 8, 5, 1), (645, 8, 6, 6, 0), (654, 9, 7, 5, 1), (668, 9, 7, 5, 0), (680, 8, 6, 5, 1),
          (622, 15, 7, 5, 0), (640, 16, 6, 5, 1), (660, 17, 8, 5, 0), (676, 16, 6, 5, 1), (650, 23, 7, 5, 0), (668, 25, 6, 5, 1), (690, 20, 7, 5, 0)]
TREES = [(598, 262, 3), (614, 258, 3), (628, 256, 2), (648, 250, 3), (662, 249, 2), (684, 246, 3), (696, 250, 3), (674, 257, 2), (608, 266, 2), (688, 262, 3),
         (702, 258, 4), (710, 252, 3), (590, 266, 2), (632, 262, 2)]
BOATS = [(610, 280, 5, 1), (628, 284, 7, 0), (656, 281, 5, 1), (584, 278, 4, 0), (676, 287, 8, 1)]


def house(a, lamps, x, y, w, h, kind):
    a.rect(x, y - h, w, h, c("ivory", 3))
    a.rect(x, y - h, max(2, w * 2 // 5), h, c("ivory", 5))
    a.rect(x - 1, y - h - 2, w + 2, 2, c("rust", 3) if kind else c("oxblood", 4))
    a.rect(x + max(2, w * 2 // 5), y - h - 2, w + 1 - max(2, w * 2 // 5), 1, c("rust", 2) if kind else c("oxblood", 3))
    a.rect(x + max(2, w * 2 // 5), y - h, w - max(2, w * 2 // 5), 1, c("ivory", 2))
    a.px(x + w - 2, y - 3, c("slate", 2))
    lamps.px(x + w - 2, y - 3, c("fire", 4))
    if w > 6:
        a.px(x + w - 4, y - 3, c("slate", 2))
        if kind:
            lamps.px(x + w - 4, y - 3, c("amber", 3))


def tree(a, x, y, r):
    for dx, dy, rr, tone in ((0, 0, r, 2), (-1, -1, r - 1, 3)):
        a.disc(x + dx + .5, y + dy + .5, rr + .3, c("jungle", tone), ry=rr * .9 + .3)
    a.rect(x - r + 1, y - r, max(1, r - 1), 1, c("jungle", 5))
    a.px(x - r, y - r + 1, c("jungle", 4))


def palm(a, x, y, tall, lean=1):
    for k in range(tall):
        a.px(x + round(lean * (k / tall) ** 2 * 3), y - k, c("timber", 2 if k % 3 else 1))
    tx, ty = x + round(lean * 3), y - tall
    for dx, dy, tone in ((-1, 0, 4), (-2, 0, 4), (-3, 1, 5), (-4, 2, 4), (1, 0, 3), (2, 0, 3), (3, 1, 2), (4, 2, 2), (-1, -1, 5), (-2, -2, 5), (-3, -2, 4), (1, -1, 3), (2, -2, 3),
                         (0, -1, 4), (0, -2, 4), (-1, 1, 3), (1, 1, 2), (0, 1, 2)):
        a.px(tx + dx, ty + dy, c("jungle", tone))


def coast():
    """The far shore in its haze and the hills behind the town."""
    a = Art(W, H)
    a.mask((YY >= FAR_COAST[None, :]) & (XX > 286), c("slate", 3))
    a.mask((YY >= FAR_COAST[None, :]) & (YY < FAR_COAST[None, :] + 1) & (XX > 286) & (XX % 29 < 19), c("chart", 0))
    back = YY >= HILL_BACK[None, :]
    a.mask(back & (XX > 430), c("reef", 2))
    slope = np.gradient(HILL_BACK)
    a.mask(back & (YY < HILL_BACK[None, :] + 2 + (XX % 37 < 12)) & (slope[None, :] < .12) & (XX > 430), c("reef", 3))
    for x, drop, length in ((596, 4, 16), (640, 5, 14), (668, 3, 22), (716, 4, 18), (540, 3, 10)):
        for k in range(length):
            a.rect(x + k, int(HILL_BACK[x + k]) + drop + k // 2, 1, 1 + (k < length // 2), c("reef", 1))
    a.a[HORIZON + 1:] = 0
    return a


def town():
    """The harbour: quay, houses in three rows up the slope, the church, fields above, sails in the bay. Lamps go on their own layer."""
    a, lamps = Art(W, H), Art(W, H)
    hill = (YY >= HILL[None, :]) & (XX > 540) & (YY <= QUAY[None, :])
    a.mask(hill, c("jungle", 3))
    slope = np.gradient(HILL)
    a.mask(hill & (YY < HILL[None, :] + 3) & (slope[None, :] < .1), c("jungle", 4))
    a.mask(hill & (YY < HILL[None, :] + 1) & (slope[None, :] < -.1), c("jungle", 5))
    for x, drop, length in ((622, 4, 12), (660, 5, 10), (704, 5, 14), (580, 3, 8)):
        for k in range(length):
            a.rect(x + k, int(HILL[x + k]) + drop + k // 2, 1, 2, c("jungle", 2))
    for x, y, w, h, ramp, tone in FIELDS:
        for k in range(h):
            a.rect(x + k, y + k, w, 1, c(ramp, tone if k < h - 1 else tone - 1))
    for x, y, r in TREES:
        tree(a, x, y, r)
    for x, up, w, h, kind in sorted(HOUSES, key=lambda house: -house[1]):
        house(a, lamps, x, int(QUAY[x]) - 1 - up, w, h, kind)
    x, y = 626, int(QUAY[626]) - 16
    a.rect(x, y - 13, 4, 13, c("ivory", 3))
    a.rect(x, y - 13, 2, 13, c("ivory", 5))
    a.rect(x - 1, y - 15, 6, 2, c("oxblood", 4))
    a.rect(x + 1, y - 17, 2, 2, c("oxblood", 3))
    a.px(x + 1, y - 19, c("brass", 4))
    a.px(x + 1, y - 18, c("brass", 3))
    a.px(x + 2, y - 10, c("slate", 1))
    lamps.px(x + 2, y - 10, c("fire", 5))
    for x in range(560, 760):
        y = int(QUAY[x])
        a.rect(x, y - 1, 1, 1, c("rock", 4 if x % 23 else 3))
        a.rect(x, y, 1, 1, c("rock", 1))
    for x in (592, 618, 644, 672):
        lamps.px(x, int(QUAY[x]) - 2, c("fire", 4))
    a.rect(566, 272, 44, 1, c("rock", 3))
    a.rect(566, 273, 46, 1, c("rock", 1))
    a.rect(608, 269, 2, 3, c("ivory", 4))
    lamps.px(608, 268, c("jade", 3))
    for x, y, w, kind in BOATS:
        a.rect(x, y, w, 1, c("timber", 2))
        a.rect(x + 1, y + 1, w - 2, 1, c("timber", 0))
        mast = x + w // 2
        for k in range(w):
            wide = max(1, (w - k) * 2 // 3)
            a.rect(mast - wide if kind else mast + 1, y - 1 - k, wide, 1, c("ivory", 5))
            a.px(mast - 1 if kind else mast + wide, y - 1 - k, c("ivory", 3))
        a.rect(mast, y - w - 1, 1, w + 1, c("timber", 1))
        lamps.px(mast, y - w - 1, c("fire", 4))
    return a, lamps


LIGHT = (552, 272)


def lighthouse():
    """The light on its rock, seaward of the harbour mouth."""
    a, lamps = Art(W, H), Art(W, H)
    x, y = LIGHT
    rock = inside([(x - 20, y + 2), (x - 15, y - 2), (x - 9, y - 4), (x - 4, y - 7), (x + 5, y - 7), (x + 9, y - 4), (x + 15, y - 3), (x + 20, y + 2)], W, H)
    a.mask(rock, c("rock", 2))
    a.mask(rock & ~shift(rock, 1, 1) & (XX < x + 2), c("rock", 4))
    a.mask(rock & shift(rock, 2, 2) & ~shift(rock, 0, 2), c("rock", 1))
    a.rect(x + 6, y - 11, 8, 5, c("ivory", 3))
    a.rect(x + 6, y - 11, 3, 5, c("ivory", 5))
    a.rect(x + 5, y - 13, 10, 2, c("oxblood", 4))
    a.rect(x + 9, y - 13, 6, 1, c("oxblood", 3))
    a.px(x + 11, y - 9, c("slate", 1))
    lamps.px(x + 11, y - 9, c("fire", 4))
    for k in range(31):
        half = 3 if k < 12 else 2
        row = y - 7 - k
        a.rect(x - half, row, 2 * half + 1, 1, c("ivory", 3))
        a.rect(x - half, row, half + 2, 1, c("ivory", 5))
        a.px(x + half, row, c("ivory", 2))
        if 10 <= k < 18:
            a.rect(x - half, row, 2 * half + 1, 1, c("oxblood", 3))
            a.rect(x - half, row, half + 2, 1, c("oxblood", 4))
            a.px(x - half, row, c("oxblood", 5))
    a.px(x, y - 9, c("slate", 1))
    a.px(x, y - 10, c("slate", 1))
    a.px(x + 1, y - 26, c("slate", 1))
    top = y - 38
    a.rect(x - 4, top, 9, 1, c("slate", 1))
    a.rect(x - 4, top - 1, 9, 1, c("ivory", 4))
    a.rect(x - 2, top - 6, 5, 5, c("glass", 3))
    a.rect(x + 1, top - 6, 2, 5, c("glass", 2))
    a.rect(x - 2, top - 6, 1, 5, c("slate", 1))
    a.rect(x + 2, top - 6, 1, 5, c("slate", 1))
    a.rect(x - 3, top - 8, 7, 2, c("oxblood", 4))
    a.rect(x + 1, top - 8, 3, 1, c("oxblood", 3))
    a.rect(x - 1, top - 10, 3, 2, c("oxblood", 3))
    a.px(x, top - 12, c("slate", 1))
    a.px(x, top - 11, c("slate", 1))
    lamps.rect(x - 1, top - 6, 3, 5, c("fire", 5))
    lamps.rect(x, top - 5, 1, 3, c("fire", 6))
    return a, lamps


BROW = line([(694, 281), (700, 266), (706, 248), (712, 238), (722, 231), (744, 220), (770, 211), (800, 200), (830, 186), (860, 172), (880, 164)])
FOOT = line([(694, 285), (740, 294), (790, 308), (840, 326), (880, 344)])
ARRISES = [(700, 698, 0), (718, 713, 3), (727, 730, -2), (752, 745, 4), (764, 768, -2), (796, 786, 5), (812, 818, -3), (850, 838, 6), (866, 874, -3), (900, 900, 0)]
STRATA = [(.16, 0, 9), (.3, 17, 5), (.47, 5, 11), (.62, 23, 7), (.78, 11, 13), (.9, 2, 6)]
LEDGES = [(726, .44, 14), (770, .5, 22), (822, .4, 20), (846, .66, 26), (742, .7, 12), (800, .74, 16)]
CLUMPS = [(716, 4), (724, 3), (738, 5), (748, 4), (760, 3), (776, 6), (826, 7), (838, 5), (852, 8), (866, 6), (878, 9)]
PALMS = [(732, 9, -1), (768, 11, 1), (790, 8, 1), (844, 14, -1), (872, 12, 1)]


FLUTTER = [(0, 0, 1, 1, 2, 2, 3), (0, 0, 0, 1, 1, 2, 2), (0, 1, 1, 1, 2, 2, 2), (0, 0, 1, 2, 2, 3, 3)]


def cape(frame=0):
    """The home cape: chalk standing out of the sea in buttresses, each one a lit face and a face in shade, grass and
    trees along the brow, the field's shed and windsock up top. The sock streams the way the storm went, in four states."""
    a, lamps = Art(W, H), Art(W, H)
    tall = np.maximum(1, FOOT - BROW)[None, :]
    f = (YY - BROW[None, :]) / tall
    face = (f >= 0) & (YY <= FOOT[None, :]) & (XX >= 694)
    bulge = np.sin(np.clip(f, 0, 1) * np.pi)
    edges = [top + (bottom - top) * np.clip(f, 0, 1) + kink * bulge for top, bottom, kink in ARRISES]
    index = sum((XX >= e).astype(int) for e in edges)
    lit = face & (index % 2 == 1)
    shade = face & (index % 2 == 0)
    a.mask(lit, c("sand", 4))
    a.mask(shade, c("rock", 3))
    a.mask(shade & (f > .55), c("rock", 2))
    for n, edge in enumerate(edges[:-1]):
        if n % 2 == 0:
            a.mask(lit & (XX - edge < 2) & (XX >= edge), c("ivory", 5))
            a.mask(lit & (XX - edge >= 2) & (XX - edge < 3) & (YY % 9 < 5), c("ivory", 5))
        else:
            reach = 5 + n * 1.6
            a.mask(shade & (XX - edge < reach) & (f > .08 + (XX - edge) / reach * .3), c("rock", 2))
    for n in range(1, len(edges) - 1, 2):
        behind = edges[n + 1]
        cast = lit & (XX - behind >= 0) & (XX - behind < 4 + n * 1.5) & (f > .1 + (XX - behind) / (4 + n * 1.5) * .5)
        a.mask(cast, c("sand", 2))
    for level, shift_x, period in STRATA:
        seam = np.abs(f - level - .012 * ((index * 5) % 3 - 1)) < .5 / tall
        broken = (XX + shift_x + index * 7) % (period * 4) < period * 3
        a.mask(lit & seam & broken, c("sand", 3))
        a.mask(lit & shift(seam, 0, 1) & broken & ((XX + shift_x) % (period * 4) < period), c("sand", 3))
        a.mask(shade & seam & broken, c("rock", 1))
    a.mask(lit & (f < 3 / tall), c("sand", 2))
    a.mask(face & (f > 1 - 5 / tall), c("rock", 2))
    a.mask(face & (f > 1 - 2.5 / tall), c("rock", 1))
    for x, level, length in LEDGES:
        for k in range(length):
            px = x + k
            y = int(BROW[px] + (FOOT[px] - BROW[px]) * level)
            hang = 1 + (k * 5 % 3 == 0) + (k > 2 and k < length - 3)
            a.rect(px, y - 1, 1, 1, c("jungle", 5 if k < length * .6 else 4))
            a.rect(px, y, 1, hang, c("jungle", 3))
            a.rect(px, y + hang, 1, 2, c("rock", 2) if (index[y, px] % 2 == 0) else c("sand", 2))
    lip = 3 + (XS - 694) / 46
    turf = (YY >= (BROW - lip)[None, :]) & (YY < (BROW + 1 + (XS % 13 < 4) + (XS % 31 < 6))[None, :]) & (XX >= 700)
    a.mask(turf, c("jungle", 4))
    a.mask(turf & (YY >= BROW[None, :]), c("jungle", 3))
    a.mask(turf & (YY < (BROW - lip + 1.2)[None, :]), c("jungle", 6))
    a.mask(turf & (YY >= (BROW - lip + 1.2)[None, :]) & (YY < (BROW - lip + 2.4)[None, :]) & (XX % 7 < 4), c("jungle", 5))
    for edge in edges[1:-1:2]:
        gully = face & (np.abs(XX - edge) < 1.5) & (f < .22) & (f > 0)
        a.mask(gully, c("jungle", 3))
    hx, hy = 804, int(BROW[804] - lip[804]) + 1
    for k in range(11):
        half = round(np.sqrt(max(0, 1 - ((k - 10) / 11) ** 2)) * 13)
        a.rect(hx - half, hy - 10 + k, 2 * half + 1, 1, c("slate", 3))
        a.rect(hx - half, hy - 10 + k, max(1, half * 2 // 3), 1, c("slate", 4))
        a.rect(hx + half * 2 // 3, hy - 10 + k, half - half * 2 // 3 + 1, 1, c("slate", 2))
    a.rect(hx - 9, hy - 6, 19, 7, c("ivory", 3))
    a.rect(hx - 9, hy - 6, 5, 7, c("ivory", 5))
    a.rect(hx - 3, hy - 4, 9, 5, c("slate", 1))
    lamps.rect(hx - 2, hy - 3, 4, 2, c("amber", 2))
    lamps.rect(hx - 2, hy - 3, 2, 1, c("fire", 4))
    mx = 782
    my = int(BROW[mx] - lip[mx]) + 1
    a.rect(mx, my - 15, 1, 15, c("ivory", 3))
    for k, tone in enumerate((4, 4, 5, 5, 4, 4, 5)):
        a.rect(mx - 1 - k, my - 15 + FLUTTER[frame][k], 1, 3 - (k > 4), c("oxblood", tone) if k % 4 < 2 else c("ivory", 5))
    lamps.px(mx, my - 16, c("fire", 3))
    for x, r in CLUMPS:
        y = int(BROW[min(W - 1, x)] - lip[min(W - 1, x)]) - r // 2
        for dx, dy, rr, tone in ((0, 0, r, 2), (-1, -1, r - 1, 3), (-r // 2, -r // 3, max(1, r // 2), 4)):
            a.disc(x + dx + .5, y + dy + .5, rr + .3, c("jungle", tone), ry=rr * .8 + .3)
        a.rect(x - r + 2, y - r + 1 + (r > 5), max(1, r - 2), 1, c("jungle", 5))
        a.rect(x + r // 3, y + r // 2, max(1, r // 2), 1, c("jungle", 1))
    for x, tall_, lean in PALMS:
        palm(a, x, int(BROW[x] - lip[x]) + 1, tall_, lean)
    for x, y, w, h in ((696, 286, 7, 4), (708, 289, 5, 3), (724, 292, 9, 5), (748, 297, 6, 4), (770, 304, 11, 6), (802, 314, 8, 5), (826, 323, 13, 7), (858, 337, 10, 6)):
        boulder = ((XX - x - w / 2) / (w / 2)) ** 2 + ((YY - y) / h) ** 2 <= 1
        boulder &= YY <= y
        a.mask(boulder, c("rock", 2))
        a.mask(boulder & (XX < x + w * .4) & (YY < y - h * .3), c("rock", 4))
        a.mask(boulder & (XX > x + w * .7), c("rock", 1))
    return a, lamps


SHORE = line([(286, 269), (536, 269), (540, 274), (566, 274), (612, 275), (640, 275), (694, 280), (696, 287), (740, 296), (790, 310), (840, 328), (880, 346)])
FAIR = {3: c("slate", 3), 4: c("slate", 4), 5: c("morning", 4), 6: c("ivory", 4), 7: c("ivory", 5)}
DARK = {3: c("cloud", 0), 4: c("cloud", 0), 5: c("cloud", 1), 6: c("cloud", 2), 7: c("cloud", 2)}
CUMULUS = [  # over the top from the left end, back along the base; how far the pale and the cream reach in from each top anchor; the lit heads; the shade under it
    ([(708, 103, 0), (712, 98, 2), (717, 93, 3), (722, 86, 3), (728, 79, 4), (736, 72, 4), (746, 68, 4), (756, 70, 3), (762, 76, 2), (766, 82, -1), (774, 84, 3), (784, 82, 3),
      (794, 85, 3), (802, 90, 2), (811, 94, 3), (820, 98, 2), (830, 101, 1), (838, 104, 0)],
     [(826, 106, 0), (806, 105, 0), (790, 107, 0), (770, 106, 0), (748, 107, 0), (728, 105, 0), (716, 106, 0)],
     [0, 8, 14, 20, 24, 26, 24, 18, 10, 6, 10, 12, 10, 8, 6, 4, 2, 0], [0, 4, 8, 12, 15, 16, 14, 9, 4, 2, 5, 6, 5, 3, 2, 1, 0, 0],
     [0, 2, 3, 3, 3, 4, 3, 2, 0, 0, 2, 3, 2, 0, 0, 0, 0, 0], 2),
    ([(296, 190, 0), (302, 188, 1), (310, 186, 2), (318, 187, 1), (326, 184, 2), (336, 185, 1), (344, 183, 2), (352, 185, 2), (358, 187, 1), (366, 189, 0)],
     [(358, 191, 0), (344, 190, 0), (330, 192, 0), (316, 191, 0), (304, 192, 0)],
     [0, 2, 3, 3, 4, 4, 5, 4, 3, 0], [0, 0, 1, 1, 2, 2, 3, 2, 1, 0], [0, 0, 0, 0, 1.5, 0, 2, 1.5, 0, 0], 1),
    ([(34, 186, 0), (37, 182, 2), (42, 179, 3), (48, 178, 2), (53, 181, 2), (57, 185, 0)], [(50, 187, 0), (42, 186, 0)],
     [0, 2, 4, 5, 3, 0], [0, 1, 2, 3, 2, 0], [0, 0, 2, 2, 0, 0], 1),
    ([(54, 189, 0), (58, 184, 2), (63, 180, 3), (70, 176, 3), (78, 175, 3), (84, 178, 3), (89, 182, 2), (93, 186, 1), (96, 189, 0)], [(86, 191, 0), (72, 190, 0), (62, 191, 0)],
     [0, 2, 4, 7, 9, 8, 6, 3, 0], [0, 1, 2, 4, 6, 5, 4, 2, 0], [0, 0, 0, 2, 3, 2, 2, 0, 0], 1),
    ([(214, 123, 0), (219, 121, 1), (226, 120, 2), (232, 118, 1), (237, 113, 3), (244, 109, 3), (251, 111, 3), (256, 116, 2), (260, 121, 1), (263, 124, 0)],
     [(254, 126, 0), (240, 125, 0), (226, 126, 0)],
     [0, 1, 2, 3, 6, 9, 8, 5, 2, 0], [0, 0, 1, 2, 4, 6, 5, 3, 1, 0], [0, 0, 0, 0, 2, 3, 2, 2, 0, 0], 1),
    ([(280, 239, 0), (286, 237, 1), (294, 236, 1), (300, 234, 2), (306, 236, 1), (313, 238, 0)], [(304, 240, 0), (292, 239, 0)],
     [0, 1, 2, 3, 2, 0], [0, 0, 1, 2, 1, 0], [0, 0, 0, 0, 0, 0], 1),
    ([(410, 250, 0), (414, 247, 2), (420, 246, 1), (425, 244, 2), (431, 246, 2), (436, 249, 0)], [(428, 251, 0), (418, 250, 0)],
     [0, 1, 2, 3, 2, 0], [0, 0, 1, 2, 1, 0], [0, 0, 0, 1.5, 0, 0], 1),
]
SHREDS = [(284, 190, 9), (288, 188, 5), (369, 188, 8), (373, 190, 6), (317, 238, 6), (268, 238, 7), (842, 103, 9), (848, 101, 5), (200, 124, 8)]
BILLOWS = [([(728, 92, 2), (727, 86, 3), (732, 81, 0)], [1, 3, 0]), ([(744, 84, 2), (746, 78, 3), (752, 75, 0)], [1, 3, 0])]
FRONT = [(752, 97, 3), (760, 90, 4), (772, 88, 3), (782, 93, 0)]


def cumulus(state):
    """Fair-weather cloud, each its own shape: morning cream on the side the sun stands to it, cool in its shade and
    darker under its base."""
    t = Tones(W, H)
    for top, base, pale, cream, heads, under in CUMULUS:
        away = (.85 if top[0][0] > SUN[0] else -.85, .5)
        whole = t.mass(4, top + base)
        t.cap(5, top, away, whole, pale)
        t.cap(6, top, away, whole, cream)
        t.heads(7, [(*anchor, reach) for anchor, reach in zip(top, heads)], away, whole)
        t.cap(3, top[-1:] + base + top[:1], (0, -1), whole, [0] + [under] * len(base) + [0])
    t.runs(4, SHREDS)
    for crest, falls in BILLOWS:
        t.cap(5, crest, (-.85, -.5), [6, 7], falls)
    t.cap(5, FRONT, depths=[5, 9, 8, 0], on=[4])
    t.cap(6, FRONT, depths=[2, 5, 4, 0], on=[4, 5])
    a = Art(W, H)
    for k, colour in (FAIR if state == "landfall" else DARK).items():
        a.mask(t.step == k, colour)
    return a


def swell_rows():
    rows, y = [], HORIZON + 2.0
    while y < H + 12:
        rows.append(y)
        y += 1.6 + 21 * ((y - HORIZON) / 182) ** 1.15
    return rows


SWELLS = swell_rows()
COMB = HORIZON + 182 * ((np.arange(150) + .5) / 60) ** 1.6
HEAVE = [(1, 0, 1), (1.15, -.5, .8), (1, 0, .5), (.85, .5, .75)]


def sea(frame, state, mirror):
    """Calm water after the blow: long low swells, the sun's path whole at the horizon and in flakes toward us,
    pale shoals under the cape, and whatever stands on the shore lying broken in the water under it."""
    a, lamps = Art(W, H), Art(W, H)
    day = state == "landfall"
    rng = np.random.RandomState(11)
    depth = np.clip((YY - HORIZON) / 182, 0, 2.2)
    band = np.searchsorted(COMB, YY[:, 0])
    jitter = (((band * 37 + 11) % 17) / 16 - .5)[:, None]
    centre = SUN[0] if day else SIGNAL
    spread = lambda x, d: np.exp(-((x - centre) / ((20 if day else 9) + (74 if day else 30) * d)) ** 2)
    value = 5.2 - 2.6 * np.minimum(depth, 1.25) ** .7 + 1.2 * spread(XX + jitter * 30, depth) * (1 - .3 * np.minimum(depth, 1.3))
    reach = ((90 + (band * 29) % 80)[:, None] * (.5 + depth)).astype(int)
    value += .4 * jitter + np.where((XX + (band * 61 % 97)[:, None] * 3) % reach < reach * .45, .28, -.28) * np.clip(depth * 2, 0, 1)
    step = np.clip(np.round(value), 2, 6).astype(int)
    shape = np.zeros((H, W), int)
    flake = np.zeros((H, W), int)
    for j, y in enumerate(SWELLS):
        d = (y - HORIZON) / 182
        tall = min(9, .5 + 5 * d)
        thick = 1 + (d > .45) + (d > 1.0)
        period = 10 + 170 * d
        x = -period * rng.rand()
        n = 0
        while x < W + period:
            state_ = (n + j + frame) % 4
            grow, lift, shine = HEAVE[state_]
            half = period * (.2 + .2 * rng.rand())
            cx = x + (.35 * half * (1 - abs(state_ - 2) / 2) if d < .15 else 0)
            cy = y + (rng.rand() - .5) * tall * .5 + lift * (d > .4)
            down = tall * grow
            x0, x1 = max(0, int(cx - half * 1.2)), min(W, int(cx + half * 1.2) + 1)
            y0, y1 = max(0, int(cy - thick - 1)), min(H, int(cy + down + 2))
            if x1 > x0 and y1 > y0:
                dx = (XX[y0:y1, x0:x1] + .5 - cx) / half
                dy = YY[y0:y1, x0:x1] + .5 - cy
                arch = np.sqrt(np.clip(1 - dx * dx, 0, 1))
                skew = np.sqrt(np.clip(1 - ((dx - .1) / 1.1) ** 2, 0, 1))
                crest = (np.abs(dx) < 1) & (dy > -thick * np.sqrt(arch)) & (dy <= 0)
                face = (dy > 0) & (dy <= down * skew)
                block = shape[y0:y1, x0:x1]
                block[face] = -1
                block[crest] = 1
                sun = spread(cx, d) * np.clip((1.5 - d) / .4, 0, 1)
                if sun > .3 and (d < .8 or n % 3 != j % 3):
                    reach = (.95 if d < .3 else .8) * shine * min(1, sun * 1.3)
                    lit = (np.abs(dx + .1) < reach) & (dy > -(thick + (d > .3)) * np.sqrt(arch)) & (dy <= 0)
                    flake[y0:y1, x0:x1][lit] = 3 if sun > .8 and d < .5 else 2 if sun > .55 else 1
                elif sun > .12 and d < .8 and n % 2 == 0:
                    flake[y0:y1, x0:x1][crest & (np.abs(dx) < .45 * shine)] = 1
            x += period * (.8 + .7 * rng.rand())
            n += 1
    out = (YY - SHORE[None, :]) / (5 + np.clip(XS - 540, 0, 400) / 13)[None, :]
    shoal = (XX >= 540) & (out >= 0)
    lift = np.where(shoal & (out < 1.5), 1, 0) + np.where(shoal & (out < .7 + .12 * np.sin(XX / 9 + frame * 1.6)), 1, 0)
    bright, deepen = mirror
    tone = np.clip(step + shape + lift - deepen, 0, 7)
    for k in range(8):
        a.mask(tone == k, c("water", k))
    a.blit(bright)
    if day:
        path = spread(XX + jitter * 10, depth)
        a.mask((path > .55) & (depth < .26) & (shape >= 0), c("chart", 3))
        a.mask((path > .8) & (depth < .15) & (shape >= 0), c("dawn", 7))
        for k, colour in ((1, c("chart", 3)), (2, c("dawn", 7)), (3, c("fire", 6))):
            a.mask(flake == k, colour)
        a.mask((YY == HORIZON) & (XX < 290), c("chart", 2))
    else:
        a.remap(NIGHT)
        a.remap(SEA_NIGHT)
        for dy, dx, length in GLINT[:(PULSE[frame] + 5) // 6]:
            lamps.rect(SIGNAL + dx, HORIZON + dy, length, 1, c("violet", 2) if dy < 3 else c("violet", 1))
    surf = shoal & (out < .16 + .05 * np.sin(XX / 5 + frame * 1.6)) & ((XX + frame * 3) % 19 > 4)
    a.mask(surf, c("foam", 2) if day else c("dawn", 2))
    comb = shoal & (np.abs(out - .62 - .1 * np.sin(XX / 14 + frame * 1.6)) < .05) & ((XX * 3 + frame * 5) % 43 > 17) & (XX > 690)
    a.mask(comb, c("foam", 1) if day else c("dawn", 1))
    a.a[:HORIZON] = 0
    return a, lamps


BRIGHT = {c("ivory", 4), c("ivory", 5), c("sand", 3), c("sand", 4)}


def lying(land, reach=22):
    """What stands on the shore, upside down in the water under it and broken by the swell: light things keep their
    colour, dark ones only deepen the water. Returns the light pieces and where the water deepens."""
    solid = land.a[..., 3] > 0
    bright, deepen = Art(W, H), np.zeros((H, W), int)
    for x in range(286, W):
        col = np.nonzero(solid[:, x])[0]
        if not len(col):
            continue
        foot = col.max()
        for k in range(1, min(reach, foot - col.min()) + 1):
            y = foot + k + 1
            sx = min(W - 1, x + (y % 4 == 1) - (y % 4 == 3))
            if y >= H or y % 2 or (k > 9 and y % 4) or (k > 5 and (x + y) % 5 == 0):
                continue
            src = tuple(land.a[foot - k, sx])
            if src in BRIGHT:
                bright.px(x, y, src)
            elif src[3]:
                deepen[y, x] = 1
    return bright, deepen


def glints(lamps):
    """Each lamp again in the water, as two or three dashes under it."""
    out = Art(W, H)
    for y, x in zip(*np.nonzero(lamps.a[..., 3] > 0)):
        foot = int(SHORE[x]) + 1
        for k in (2, 4, 7):
            if foot + k < H and foot - 40 < y < foot:
                out.px(x + (k == 4), foot + k + min(8, (foot - y) // 3), tuple(lamps.a[y, x]) if k < 7 else c("amber", 1))
    return out


BEAMS = [(188, 300, 2.0), (140, 120, 5.5), (352, 230, 2.4), (20, 70, 1.6)]
PULSE = [44, 26, 0, 26]
GLINT = [(1, -2, 5), (2, -1, 3), (4, -3, 6), (6, -1, 4), (9, -3, 7), (12, -2, 4), (16, -4, 7), (21, -1, 5)]


def beacon(turn, band, land):
    """The light working: its beam in one of four places round the lamp, laid on the night sky a step lighter."""
    a = Art(W, H)
    x, y = LIGHT[0], LIGHT[1] - 41
    angle, length, half = BEAMS[turn]
    ux, uy = np.cos(np.radians(angle)), -np.sin(np.radians(angle))
    along = (XX - x) * ux + (YY - y) * uy
    across = np.abs((YY - y) * ux - (XX - x) * uy)
    wedge = (along > 3) & (along < length) & (across < 1 + along * np.tan(np.radians(half))) & (YY < HORIZON) & ~land
    for k in range(len(NIGHT_SKY)):
        a.mask(wedge & (band == k), BEAM[k])
    a.rect(x - 1, y - 3, 3, 5, c("fire", 5))
    a.rect(x, y - 2, 1, 3, c("fire", 6))
    if turn == 1:
        a.rect(x - 4, y - 1, 9, 1, c("fire", 5))
        a.rect(x, y - 6, 1, 11, c("fire", 5))
        a.rect(x - 2, y - 2, 5, 3, c("fire", 6))
    return a


def signal(turn):
    """Far out past where the storm stood, one cold light that is not ours, standing up from under the horizon. The
    water carries only as much of it as stands."""
    a = Art(W, H)
    tall = PULSE[turn]
    if not tall:
        a.rect(SIGNAL - 1, HORIZON - 1, 3, 1, c("violet", 1))
        return a
    for k in range(tall):
        t = k / tall
        if t > .8 and k % 2:
            continue
        if t < .3:
            a.rect(SIGNAL - 1, HORIZON - 2 - k, 3, 1, c("violet", 1))
        a.px(SIGNAL, HORIZON - 2 - k, c("violet", 3) if t < .3 else c("violet", 2) if t < .65 else c("violet", 1))
    a.rect(SIGNAL - (4 if tall > 30 else 2), HORIZON - 1, 9 if tall > 30 else 5, 1, c("violet", 2))
    a.rect(SIGNAL - 1, HORIZON - 1, 3, 1, c("violet", 3))
    a.px(SIGNAL, HORIZON - 1, c("violet", 4))
    return a


WING = dict(kestrel=(1.3, (112, 46)), manta=(1.05, (58, 80)), wraith=(.95, (160, 88)))
HEADING, BANK = 52, -5
INK = dict(k=("slate", 4), j=("slate", 3), h=("slate", 1), q=("oxblood", 5), p=("oxblood", 4), e=("ivory", 4), f=("ivory", 5), E=("amber", 4), Q=("fire", 6), d=("ivory", 3),
           C=("amber", 2), i=("slate", 2), g=("slate", 0))
TOUCHES = dict(kestrel=[(85, 37, "kkjjjjjjk"), (84, 38, "kkjhhhhhh"), (92, 39, "h"), (124, 28, "EQE"), (123, 29, "EEQ")],
               manta=[(64, 65, "EQE"), (62, 66, "EEQ")], wraith=[(162, 77, "EQ"), (161, 78, "EEQ")])
KEEL = [("ivory", 5, 2), ("ivory", 4, 2), ("ivory", 3, 1), ("ivory", 2, 1), ("slate", 4, 2), ("slate", 3, 1), ("slate", 2, 1), ("steel", 4, 1), ("steel", 3, 1), ("steel", 2, 0)]
CREST = [("ivory", 3, 5), ("ivory", 4, 5), ("ivory", 2, 4)]


def finish(image, name):
    """The last pass at final size, by hand: the holes closed, the glass given its glint, a keel of shadow along
    every under edge so the hull stands off the bright water, and the sun along the top of the pale parts."""
    out = image.copy()
    for x, y, row in TOUCHES[name]:
        for n, ink in enumerate(row):
            out[y, x + n] = c(*INK[ink])
    solid = out[..., 3] > 0
    under, over = solid & ~shift(solid, 0, -1), solid & ~shift(solid, 0, 1)
    done = out.copy()
    for ramp, tone, to in KEEL:
        done[under & (out == c(ramp, tone)).all(-1)] = c(ramp, to)
    for ramp, tone, to in CREST:
        done[over & ~under & (out == c(ramp, tone)).all(-1)] = c(ramp, to)
    return done


def flight():
    """The three of them going home in a loose vic, small against the shore. Returns the hulls and three states of flame and lamps."""
    hull = Art(220, 130)
    back = np.array([-np.sin(np.radians(HEADING)), np.cos(np.radians(HEADING)) * np.cos(hero.LEAN)])
    back /= np.linalg.norm(back)
    side = np.array([-back[1], back[0]])
    glow = [Art(220, 130) for _ in range(3)]
    for name in ("wraith", "manta", "kestrel"):
        k, centre = WING[name]
        image, lamps = title.rendered(name, k, (220, 130), centre, HEADING, BANK)
        image = finish(image, name)
        for state, (length, width) in enumerate(((1.0, 1.0), (1.25, .9), (.8, 1.1))):
            g = Art(220, 130)
            for p in title.NOZZLES[name]:
                x, y = hero.point(p, k, centre, HEADING, BANK)
                for reach, half, colour in ((9 * k * length, 2.0 * k * width, c("fire", 3)), (6 * k * length, 1.4 * k * width, c("fire", 4)),
                                            (3 * k * length, .8 * k * width, c("fire", 6))):
                    tip = np.array([x, y]) + back * reach
                    g.poly([tuple(np.array([x, y]) + side * half), tuple(tip), tuple(np.array([x, y]) - side * half), tuple(np.array([x, y]) - back * half * .6)], colour)
            g.a[image[..., 3] > 0] = 0
            g.blit(lamps)
            glow[state].a[image[..., 3] > 0] = 0
            glow[state].blit(g)
        hull.blit(image)
    return hull.a, [g.a for g in glow]


def layers(state):
    """Every layer of one state as four frames."""
    day = state == "landfall"
    heaven, band = sky(state)
    far = remnant(state)
    lands, lamps = [], Art(W, H)
    for k in range(4):
        shore = Art(W, H)
        for art, lit in (town(), lighthouse(), cape(k)):
            shore.blit(art)
            if k == 0:
                lamps.blit(lit)
        lands.append(shore)
    land = lands[0]
    hills = coast()
    solid = (land.a[..., 3] > 0) | (hills.a[..., 3] > 0)
    whole = Art(W, H)
    whole.blit(hills)
    whole.blit(land)
    seas, glows = [], []
    mirror = lying(whole)
    for k in range(4):
        water, cold = sea(k, state, mirror)
        g = Art(W, H)
        if day:
            g.rect(LIGHT[0] - 1, LIGHT[1] - 44, 3, 5, c("fire", 5))
        else:
            g.blit(beacon(k, band, solid))
            g.blit(lamps)
            g.blit(glints(lamps))
            g.blit(cold)
            g.blit(signal(k))
        seas.append(water.a)
        glows.append(g.a)
    still = lambda art: [(art if day else by_night(art)).a] * 4
    return [("sky", [heaven.a] * 4), ("cirrus", [cirrus(band, DAY_SKY, DAY_CIRRUS).a if day else cirrus(band, NIGHT_SKY, NIGHT_CIRRUS).a] * 4), ("storm", [far.a] * 4), ("cloud", [cumulus(state).a] * 4),
            ("coast", still(hills)), ("sea", seas), ("shore", [(shore if day else by_night(shore)).a for shore in lands]), ("glow", glows)]


def build():
    frames = [layers(state) for state in STATES]
    merged = [(name, a + b) for (name, a), (_, b) in zip(*frames)]
    ase.write(ART / "title/ending.aseprite", (W, H), merged, [220] * 4 + [600] * 4, [("landfall", 0, 3), ("signal", 4, 7)],
              [("horizon", [(0, 0, HORIZON, W, 1)], None, None), ("sun", [(0, *SUN, 1, 1)], None, None), ("light", [(0, LIGHT[0], LIGHT[1] - 41, 1, 1)], None, None),
               ("signal", [(4, SIGNAL, HORIZON - 1, 1, 1)], None, None), ("wide_view", [(0, 40, 0, 800, 450)], None, None),
               ("phone_view", [(0, 440, 0, 270, 480)], None, None)], SWATCHES)
    hull, glow = flight()
    ase.write(ART / "title/ending_flight.aseprite", (220, 130), [("hull", [hull] * 3), ("glow", glow)], [70, 70, 70], [("burn", 0, 2)],
              [("pivot", [(0, *WING["kestrel"][1], 1, 1)], None, None)], SWATCHES)
