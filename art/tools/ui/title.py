"""The title painting: first light under the anvil of a storm, its tower lit on the sunward side, rain and the fleet beneath, the flight heading in.
Layers are 1000 wide (100 of bleed each side of the 800 view, enough for a 960 one) and 600 tall (the sea runs on
below 450 for tall phones). Everything is placed in the coordinates of the first 880 painting, which begins PAD in."""
import numpy as np

import ase
import cloud
import forge
import hero
from draw import Art, outline, shift
from palette import ART
from tone import INK, INK_SOFT, PAPER_LO, SWATCHES, c

PAD = 60
W, H, HORIZON, SUN = 880 + 2 * PAD, 600, 268, 256
YY, XX = np.mgrid[0:H, 0:W]
XX = XX - PAD
FLASH_AT = (668, 150)
VANISH_L, VANISH_R, APEX = -490, 1500, 480
LIGHT = (-.84, -.06, .5)


def run(pieces):
    """A long edge from left to right as (length, sag, step): each piece hangs a little, some sit a step lower."""
    out, level = [], 0
    for length, sag, drop in pieces:
        level += drop
        t = (np.arange(length) + .5) / length * 2 - 1
        out.append(level + sag * (1 - t * t) ** .6)
    out = np.concatenate(out)
    out = np.concatenate([out[PAD:0:-1], out])
    return np.pad(out, (0, max(0, W - len(out))), mode="edge")[:W]


XS = np.arange(W) - PAD
SCALE = np.where(XS < APEX, (XS - VANISH_L) / 700, (VANISH_R - XS) / 900)
SUNWARD = np.clip((APEX - 8 - XS) / 40, 0, 1)
BY_SUN = np.exp(-((XS - SUN) / 250) ** 2) * SUNWARD
BY_TOWER = np.exp(-(np.clip(XS - APEX, 0, None) / 190) ** 2) * (XS >= APEX - 10)


def sun(lo, hi):
    return np.clip((BY_SUN - lo) / (hi - lo), 0, 1)


def tower(lo, hi):
    return np.clip((BY_TOWER - lo) / (hi - lo), 0, 1)


DECK = run([(64, 3, 0), (38, 5, 2), (96, 3, -1), (22, 4, 3), (70, 6, -2), (130, 3, 0), (34, 5, 2), (58, 2, -3), (90, 5, 1), (46, 3, 2), (120, 4, -2), (160, 5, 0)])
ROLL1 = run([(150, 4, 0), (70, 2, 2), (210, 5, -2), (90, 3, 1), (180, 5, -1), (240, 6, 1)])
ROLL2 = run([(230, 5, 0), (120, 3, 3), (280, 6, -2), (300, 7, 0)])
ROLL3 = run([(310, 6, 0), (190, 4, 2), (400, 8, -2)])
SHELF_A = run([(480, 0, 0), (26, 2, 0), (88, 4, 2), (54, 2, -3), (140, 5, 1), (40, 3, 2), (120, 4, -2)])
SHELF_B = run([(500, 0, 0), (170, 6, 0), (80, 3, 3), (200, 6, -2)])
SHELF_C = run([(520, 0, 0), (120, 4, 0), (240, 7, 2), (100, 3, -2)])
INNER_A = run([(90, 2, 0), (40, 4, 1), (150, 3, -2), (60, 5, 2), (110, 2, -1), (70, 4, 0), (200, 3, 1), (190, 4, -1)])
INNER_B = run([(140, 3, 0), (60, 2, -2), (100, 5, 2), (180, 3, 0), (90, 4, -2), (330, 4, 1)])
FULL = np.ones(W)

SHEETS = [
    dict(right=.055, start=470, run=SHELF_A, planes=[(1, 13, INNER_B, FULL), (2, 2.4, None, tower(.06, .39)), (3, 2.4, None, tower(.39, .77))]),
    dict(right=.092, start=470, run=SHELF_B, planes=[(1, 15, INNER_A, FULL), (2, 2.2, None, tower(.16, .65))]),
    dict(right=.135, start=470, run=SHELF_C, planes=[(1, 17, INNER_B, FULL), (2, 2.2, None, tower(.32, .84))]),
    dict(left=.192, right=.1826, run=DECK,
         planes=[(1, 16, INNER_A, FULL), (2, 40, None, SUNWARD), (3, 19, INNER_A, sun(.3, .5)), (4, 11, INNER_B, sun(.3, .55)), (5, 7, INNER_A, sun(.42, .8)),
                 (5, 2.6, None, sun(.3, .36)), (6, 2.6, None, sun(.4, .5)), (7, 2.6, None, sun(.66, .8))]),
    dict(left=.232, right=.2206, run=ROLL1, planes=[(1, 40, None, SUNWARD), (1, 16, INNER_B, FULL), (2, 15, INNER_B, sun(.33, .6)), (3, 2.4, None, sun(.45, .7))]),
    dict(left=.285, right=.271, run=ROLL2, planes=[(1, 18, INNER_A, FULL), (2, 2.2, None, sun(.5, .8))]),
    dict(left=.36, right=.342, run=ROLL3, planes=[(1, 20, INNER_B, FULL)]),
]


def sheet_edge(sheet):
    """Underside edge of one roll of the anvil: it runs out from above the tower to a vanishing point on either side."""
    left = HORIZON - sheet["left"] * (XS - VANISH_L) if "left" in sheet else np.full(W, -1e3)
    right = HORIZON - sheet["right"] * (VANISH_R - XS) if "right" in sheet else np.full(W, -1e3)
    y = 9 * np.log(np.exp(left / 9) + np.exp(right / 9)) + sheet["run"] * SCALE
    if "start" in sheet:
        y[XS < sheet["start"]] = -1e3
    return y


def anvil(flash=None):
    """The spreading top of the storm seen from underneath, as long rolls. Each is lit along its far edge and dark
    toward us; the lit planes thin out and stop as the roll leaves the light. A flash inside lights the rolls round it
    the same way, strongest in the roll that holds it."""
    step = np.full((H, W), -1)
    for n, sheet in enumerate(SHEETS):
        edge = sheet_edge(sheet)
        step[YY <= edge[None, :]] = 0
        planes = list(sheet["planes"])
        away = abs(n - 2)
        if flash and away < 4:
            near = np.exp(-((XS - flash[0] + 30 * (n - 2)) / (200 - 34 * away)) ** 2) * (XS > APEX - 10)
            lift = lambda lo, hi: np.clip((near - lo) / (hi - lo), 0, 1)
            planes += [(max(1, 2 - away), 34, INNER_A, lift(.04, .3)), (max(1, 3 - away), 22, INNER_B, lift(.2, .62)), (max(1, 4 - away), 12, INNER_A, lift(.45, .9)),
                       (max(2, 5 - away), 2.6, None, lift(.25, .5))]
        for tone, thick, wobble, weight in planes:
            top = edge - (thick * weight + (0 if wobble is None else wobble * np.minimum(weight * 3, 1))) * SCALE
            step[(YY <= edge[None, :]) & (YY > top[None, :]) & (weight > 0)[None, :]] = tone
    return step


ORDER = [(-14, .62), (9, .38), (22, .5), (-6, .3), (0, .56), (17, .44), (-20, .34), (5, .66), (-11, .42), (26, .28), (-3, .52)]


def tower_lobes():
    """The updraught as a leaning column, widest under the anvil. Big quiet masses first, plates of cloud wrapped
    round its dark side, and cauliflower heads only where the column turns into the light."""
    lobes = []

    def seat(x, y, out=0):
        axis = 468 + (216 - y) * .06
        girth = np.interp(y, [70, 110, 150, 190, 216], [104, 94, 82, 76, 72])
        return np.sqrt(max(0, 1 - ((x - axis) / girth) ** 2)) * girth * .8 + out

    def add(x, y, rx, ry, out, hi, lo):
        lobes.append((x, y, rx, ry, seat(x, y, out), hi, lo))

    def head(x, y, r, out, hi, lo, toward=215, depth=2, squash=.9):
        lobes.extend(cloud.turret(x, y, r, seat(x, y, out), hi, lo, ORDER, depth, toward, 100, squash))

    add(456, 80, 64, 24, -10, 5, 2)
    add(482, 122, 62, 44, 0, 7, 2)
    add(464, 164, 56, 40, -2, 6, 2)
    add(474, 200, 60, 20, 0, 6, 2)
    n = 0
    y = 84.0
    while y < 208:
        axis = 468 + (216 - y) * .06
        turn, size = ORDER[n % 11]
        edge = axis - np.interp(y, [70, 110, 150, 190, 216], [92, 88, 80, 70, 62]) + turn * .7
        r = 6 + 9 * size
        x = edge + r * .7
        while x < axis + 6:
            turn, size = ORDER[n % 11]
            n += 1
            lobes.append((x, y + turn * .3, r * (1.05 + size * .5), r * .86, seat(x, y, 2 + 8 * size - (x - edge) * .04), 7 if y < 170 else 6, 3 if x < axis - 30 else 2))
            x += r * (.75 + size * .6)
            r = min(30, r * (1.12 + size * .45))
        y += 8 + 9 * ORDER[(n * 5) % 11][1]
    head(408, 150, 23, 9, 7, 3, 205)
    head(424, 102, 27, 6, 7, 3, 225)
    head(416, 193, 19, 9, 6, 3, 195, 1)
    head(452, 132, 16, 12, 7, 3, 235, 1)
    return lobes


def flank_lobes():
    """Younger towers stepping away from the storm on its sunward side, each with the same flat base."""
    lobes = []
    lobes += cloud.turret(366, 199, 20, 30, 7, 3, ORDER, 2, 240, 110, .82)
    lobes += cloud.turret(384, 208, 11, 26, 7, 3, ORDER, 1, 300, 100, .8)
    lobes += cloud.turret(347, 209, 9, 22, 7, 3, ORDER, 1, 215, 100, .8)
    lobes += cloud.turret(318, 216, 7, 20, 6, 3, ORDER, 1, 250, 100, .7)
    lobes += cloud.turret(306, 219, 4, 18, 5, 3, ORDER, 0)
    return lobes


BASE = 216 + run([(366, 0, 0), (30, 2, 2), (44, 1, -1), (38, 3, 0), (60, 2, -2), (90, 2, 1), (300, 2, 0)])
UNDER = 4 + run([(380, 0, 0), (26, 1, 0), (40, 2, 1), (52, 1, -1), (70, 3, 1), (400, 2, 0)])
TORN = [(402, 0, 9), (418, 1, 14), (411, 2, 6), (440, 0, 12), (447, 1, 19), (452, 3, 7), (431, 3, 5), (466, 1, 10), (474, 2, 16), (483, 4, 6), (396, 1, 4),
        (372, 0, 7), (360, 1, 4), (379, 1, 5), (344, 0, 4), (318, 0, 3)]


def storm(flash=None):
    """The whole storm as palette steps. With a flash, the same cloud is lit once more from inside: the rolls round
    the stroke show their undersides and the dark side of the tower turns toward it."""
    step = anvil(flash)
    lobes = [(x + PAD, *rest) for x, *rest in tower_lobes()]
    front, zone = cloud.planes((H, W), lobes, LIGHT, soft=7, cuts=(.1, .3, .47, .62, .78))
    hidden = ((zone == 0) & (XX > 470)) | ((zone <= 1) & (XX > 512))
    if flash:
        back, turned = cloud.planes((H, W), [lobe[:5] + (5, 1) for lobe in lobes], (.86, .1, .42), soft=7, cuts=(.34, .52, .68, .82, .97))
        answer = (turned >= 2) & (XX > 452) & (back > np.where(hidden, 0, front))
        front[answer] = back[answer]
        hidden &= ~answer
    front[hidden] = -1
    young, _ = cloud.planes((H, W), [(x + PAD, *rest) for x, *rest in flank_lobes()], LIGHT, soft=4, cuts=(.2, .45, .7))
    floor = BASE + np.clip((400 - XS) * .05, 0, 6)
    young[YY > floor[None, :]] = -1
    front[YY > BASE[None, :]] = -1
    for body, base, tone in ((young, floor, 4), (front, BASE, 3)):
        under = (body >= 0) & (YY > (base - UNDER)[None, :])
        body[under] = np.where(XX[under] < 430, tone, np.where(XX[under] < 462, tone - 1, 1))
        step[body >= 0] = body[body >= 0]
    for x, row, length in TORN:
        y = int(BASE[x + PAD]) + 1 + row + (round((400 - x) * .05) if x < 400 else 0)
        step[y, x + PAD:x + PAD + length] = 4 if x < 400 else 3 if x < 430 else 2 if x < 462 else 1
    a = Art(W, H)
    for k in range(8):
        a.mask(step == k, c("cloud", k))
    a.a[HORIZON:] = 0
    return a, step


LEAN = .42
SHEETS_OF_RAIN = [(453, 3), (470, 2), (488, 1), (498, 2), (511, 1), (534, 0), (547, 1), (566, 2), (592, 1), (640, 2), (652, 1), (684, 0), (699, 1), (716, 2),
                  (744, 1), (806, 0), (822, 1), (840, 2), (858, 1), (884, 0), (900, 1), (921, 2), (934, 1), (962, 0), (979, 1)]
THREADS = [(398, 6, 26, 4), (408, 12, 40, 4), (415, 3, 52, 5), (421, 9, 30, 4), (427, 0, 52, 4), (432, 6, 52, 5), (436, 2, 52, 4), (440, 10, 52, 4), (444, 0, 52, 4),
           (447, 4, 52, 4), (450, 0, 52, 4)]


def rain():
    """Rain hangs from the base and leans with the wind. On the sunward side it is lit threads with the sky between
    them; they close into a curtain, and the curtain is sheets of heavier and lighter fall."""
    a = Art(W, H)
    lean = (XX + (YY - 216) * LEAN).astype(int)
    shelf = sheet_edge(SHEETS[0])
    roof = np.where(XS < 474, BASE + 1, shelf + 1)
    below = (YY > roof[np.clip(lean + PAD, 0, W - 1)]) & (YY < HORIZON)
    for n, (at, tone) in enumerate(SHEETS_OF_RAIN):
        until = SHEETS_OF_RAIN[n + 1][0] if n + 1 < len(SHEETS_OF_RAIN) else 2000
        a.mask(below & (lean >= at) & (lean < until), c("cloud", tone))
        if n:
            a.mask(below & (lean == at - 2) & ((YY + at) % 23 > 5), c("cloud", tone))
    for at, hang, fall, tone in THREADS:
        a.mask(below & (lean == at) & (YY > roof[np.clip(lean + PAD, 0, W - 1)] + hang) & (YY <= roof[np.clip(lean + PAD, 0, W - 1)] + hang + fall), c("cloud", tone))
    return a


def sky():
    a = Art(W, H, c("dawn", 0))
    glow = np.exp(-((XX - SUN) / 300) ** 2)
    rise = HORIZON - YY
    wave = np.round(2 * np.sin(XX / 53) + 1.5 * np.sin(XX / 17 + 1.3))
    bands = [(4, 7), (17, 6), (38, 5), (62, 4), (88, 3), (114, 2), (146, 1)]
    for top, step in reversed(bands):
        a.mask((rise < top * (.3 + .7 * glow) + wave * (top > 10)) & (rise > 0), c("dawn", step))
    a.disc(SUN + PAD + .5, HORIZON + 1, 9.5, c("dawn", 7))
    bars = [(96, 242, 62, 3), (262, 232, 48, 3), (40, 214, 76, 4), (330, 252, 46, 2), (172, 196, 58, 4), (120, 176, 52, 3), (238, 170, 36, 2), (16, 252, 30, 2),
            (210, 247, 30, 2), (70, 190, 30, 2), (300, 188, 26, 2), (-38, 229, 44, 3), (-22, 178, 34, 2), (-52, 258, 22, 2)]
    for x, y, half, thick in bars:
        lens = (np.abs(XX - x) < half) & (np.abs(YY - y) <= thick * np.sqrt(np.clip(1 - ((XX - x) / half) ** 2, 0, 1)) - .5)
        near = np.exp(-((x - SUN) / 300) ** 2)
        a.mask(lens, c("cloud", 4 if y > 215 else 3))
        a.mask(lens & ~shift(lens, 0, -1) & (np.abs(XX - x) < half * .8), c("dawn", 7 if near > .6 and y > 200 else 6 if near > .35 else 5))
    a.a[HORIZON:] = 0
    return a


SHIPS = [(566, 30, "carrier"), (628, 13, "picket"), (706, 22, "cruiser"), (760, 11, "picket"), (604, 9, "picket"), (858, 16, "cruiser"), (902, 9, "picket")]


def fleet():
    a = Art(W, H)
    glow = Art(W, H)
    for x, length, kind in SHIPS:
        x, y = x + PAD, HORIZON - 1
        a.rect(x, y - 1, length, 2, c("cloud", 0))
        a.rect(x + 1, y - 2, length - 3, 1, c("cloud", 0))
        if kind == "carrier":
            a.rect(x + 18, y - 5, 5, 3, c("cloud", 0))
            a.rect(x + 20, y - 7, 1, 2, c("cloud", 0))
            glow.px(x + 19, y - 4, c("fire", 4))
        elif kind == "cruiser":
            a.rect(x + 8, y - 4, 6, 2, c("cloud", 0))
            a.rect(x + 10, y - 6, 2, 2, c("cloud", 0))
            glow.px(x + 10, y - 3, c("fire", 4))
        else:
            a.rect(x + length // 2 - 1, y - 3, 3, 1, c("cloud", 0))
    return a, glow


def bolt():
    """The stroke shows only below the base; inside the cloud it is the cloud that lights up."""
    a = Art(W, H)
    main = [(x + PAD, y) for x, y in ((668, 214), (663, 226), (669, 236), (658, 247), (662, 256), (654, 267))]
    branch = [(x + PAD, y) for x, y in ((658, 247), (647, 252), (643, 262))]
    a.path(main, c("dawn", 6), t=3)
    a.path(branch, c("dawn", 6), t=2)
    a.path(main, c("fire", 6))
    a.path(branch, c("fire", 6))
    shelf = sheet_edge(SHEETS[0])
    a.a[YY <= shelf[None, :] + 1] = 0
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


def sea(frame=0):
    """Open water toward the sun. Far off it is fine broken lines; toward us it gathers into long swells with flat
    water between them: a crest line that takes the sky and, under it, the face in its own shadow. The sun's path is
    whole at the horizon and comes apart into separate flakes on the nearer crests. Four frames heave each swell in
    turn. The swells of the first painting keep their places; those in the margins are drawn after them."""
    a = Art(W, H)
    rng, margin = np.random.RandomState(5), np.random.RandomState(6)
    depth = np.clip((YY - HORIZON) / 182, 0, 2.2)
    band = np.searchsorted(COMB, YY[:, 0])
    jitter = (((band * 37 + 11) % 17) / 16 - .5)[:, None]
    lean = XX + 150 * depth + jitter * (50 + 120 * depth)
    side = np.clip(1.08 - (lean - 120) / 560, 0, 1)
    spread = lambda x, d: np.exp(-((x - SUN) / (22 + 78 * d)) ** 2)
    value = 1.5 + 3.0 * side * (1 - .4 * np.minimum(depth, 1.3)) + 1.3 * spread(XX + jitter * 30, depth) * (1 - .3 * np.minimum(depth, 1.3))
    step = np.clip(np.round(value), 1, 6).astype(int)
    shape = np.zeros((H, W), int)
    flake = np.zeros((H, W), int)
    warm = np.zeros((H, W), int)
    for j, y in enumerate(SWELLS):
        d = (y - HORIZON) / 182
        tall = min(13, .5 + 8 * d)
        line = 1 + (d > .35) + (d > .9)
        period = 10 + 170 * d
        x = first = -period * rng.rand()
        n, placed = 0, []
        while x < 880 + period:
            placed.append((x, n, rng.rand(), rng.rand()))
            x += period * (.8 + .7 * rng.rand())
            n += 1
        while x < 880 + PAD + period:
            placed.append((x, n, margin.rand(), margin.rand()))
            x += period * (.8 + .7 * margin.rand())
            n += 1
        x, n = first, 0
        while x > -PAD - period:
            x -= period * (.8 + .7 * margin.rand())
            n -= 1
            placed.append((x, n, margin.rand(), margin.rand()))
        for x, n, wide, high in placed:
            state = (n + j + frame) % 4
            grow, lift, shine = HEAVE[state]
            half = period * (.2 + .2 * wide)
            cx = x + (.35 * half * (1 - abs(state - 2) / 2) if d < .15 else 0)
            cy = y + (high - .5) * tall * .5 + lift * (d > .4)
            down = tall * grow
            x0, x1 = max(0, int(cx - half * 1.2) + PAD), min(W, int(cx + half * 1.2) + 1 + PAD)
            y0, y1 = max(0, int(cy - line - 1)), min(H, int(cy + down + 2))
            if x1 > x0 and y1 > y0:
                dx = (XX[y0:y1, x0:x1] + .5 - cx) / half
                dy = YY[y0:y1, x0:x1] + .5 - cy
                arch = np.sqrt(np.clip(1 - dx * dx, 0, 1))
                skew = np.sqrt(np.clip(1 - ((dx - .1) / 1.1) ** 2, 0, 1))
                crest = (np.abs(dx) < 1) & (dy > -line * np.sqrt(arch)) & (dy <= 0)
                face = (dy > 0) & (dy <= down * skew)
                core = (dy > down * .3) & (dy <= down * .3 + down * .42 * np.sqrt(np.clip(1 - ((dx - .16) / .66) ** 2, 0, 1))) & (d > .55)
                block = shape[y0:y1, x0:x1]
                block[face] = -1
                block[core] = -2
                block[crest] = 1
                sun = spread(cx, d)
                if sun > .3 and (d < .8 or n % 3 != j % 3):
                    reach = (.95 if d < .3 else .8) * shine * min(1, sun * 1.3)
                    lit = (np.abs(dx + .1) < reach) & (dy > -(line + (d > .3)) * np.sqrt(arch)) & (dy <= 0)
                    flake[y0:y1, x0:x1][lit] = 3 if sun > .8 and d < .45 else 2 if sun > .55 else 1
                    if d > .5:
                        flake[y0:y1, x0:x1][(np.abs(dx - .62) < .14 * shine) & (dy > -line - 2) & (dy <= -line)] = 1
                elif sun > .12 and d < .8 and n % 2 == 0:
                    flake[y0:y1, x0:x1][crest & (np.abs(dx) < .45 * shine)] = -1
                near = abs(cx - 428) / (26 + 60 * d)
                if near < 1 and d < .5 and n % 2 == j % 2:
                    warm[y0:y1, x0:x1][crest & (np.abs(dx) < .7)] = 2 if d < .12 and near < .5 else 1
    tone = np.clip(step + shape, 0, 7)
    for k in range(8):
        a.mask(tone == k, c("water", k))
    path = spread(XX + jitter * 10, depth)
    a.mask((path > .62) & (depth < .2) & (shape >= 0), c("dawn", 5))
    a.mask((path > .86) & (depth < .11) & (shape >= 0), c("dawn", 6))
    a.mask(warm == 1, c("cloud", 4))
    a.mask(warm == 2, c("cloud", 5))
    a.mask(flake == -1, c("dawn", 4))
    for k in (1, 2, 3):
        a.mask(flake == k, c("dawn", 4 + k))
    a.rect(0, HORIZON, 436 + PAD, 1, c("dawn", 6))
    a.mask((YY == HORIZON) & (np.abs(XX - SUN) < 120), c("dawn", 7))
    a.a[:HORIZON] = 0
    return a


def scud():
    """Small fair-weather cloud between us and the storm, flat underneath and lit from the sun's side and from
    below. It crosses faster than the storm."""
    a = Art(W, H)
    for at, base, r, toward in ((176, 226, 12, 285), (118, 204, 6, 290), (326, 238, 8, 245), (56, 236, 9, 300), (322, 168, 5, 230), (-30, 214, 8, 295)):
        cx = at + PAD
        lobes = cloud.turret(cx, base - r * .45, r, 20, 7, 5, ORDER, 2, toward, 150, .72)
        lobes += cloud.turret(cx + r * 1.35, base - r * .28, r * .6, 17, 7, 5, ORDER, 1, 300, 120, .7)
        lobes += cloud.turret(cx - r * 1.2, base - r * .22, r * .5, 16, 7, 5, ORDER, 1, 240, 120, .7)
        lobes.append((cx + r * 2.3, base - r * .1, r * .5, r * .28, 15, 7, 5))
        lobes.append((cx - r * 2.0, base - r * .08, r * .45, r * .22, 15, 7, 5))
        step, _ = cloud.planes((H, W), lobes, (SUN - at, HORIZON - base + 30, 70), soft=3, cuts=(.3, .55, .76))
        step[YY > base] = -1
        for k in range(8):
            a.mask(step == k, c("cloud", k))
    return a


FLEET = dict(kestrel=(hero.kestrel, 2.4, (190, 150), (95, 80), 30, 14), manta=(hero.manta, 1.5, (130, 100), (65, 52), 30, 10),
             wraith=(hero.wraith, 1.15, (110, 84), (55, 44), 30, 12))
NOZZLES = dict(kestrel=[(-4.6, 24.8, 4.9), (4.6, 24.8, 4.9)], manta=[(-3.4, 23, 4.6), (3.4, 23, 4.6)], wraith=[(0, 30.2, 4.2)])
TIPS = dict(kestrel=[(-23.5, 8, 2.2), (23.5, 8, 2.2)], manta=[(-26.4, 8, 2.2), (26.4, 8, 2.2)], wraith=[(-23.3, -8, 2.3), (23.3, -8, 2.3)])


CANOPY = dict(kestrel=(-.9, -15.5, 10.0), manta=(-1.0, -11.6, 10.6), wraith=(-.8, -6.4, 10.4))
LAMPS = dict(kestrel=[(-22.8, 8.4, 2.6), (22.8, 8.4, 2.6)], manta=[(-25.8, 8.6, 2.6), (25.8, 8.6, 2.6)], wraith=[(-22.8, -9.4, 2.6), (22.8, -9.4, 2.6)])
PLATE = dict(wide=(2.8, (250, 200), (125, 108)), phone=(1.8, (164, 132), (82, 72)))


def rendered(name, k, size, centre, heading=None, bank=None):
    """The airframe at one scale, with its finishing touches. Returns the picture and the lamps that stay unlit by the scene."""
    make = FLEET[name][0]
    heading, bank = FLEET[name][4] if heading is None else heading, FLEET[name][5] if bank is None else bank
    r = hero.view(make(), k, size, centre, heading, bank)
    gx, gy = hero.point(CANOPY[name], k, centre, heading, bank)
    forge.touch(r, ["YYw", ".Y."] if k > 2 else ["Yw"], (int(gx) - 1, int(gy)), {"Y": ("amber", 4), "w": ("fire", 6)}, layer="canopy")
    lamps = Art(*size)
    for (x, y, z), colour in zip(LAMPS[name], (c("fire", 3), c("jade", 3))):
        px, py = hero.point((x, y, z), k, centre, heading, bank)
        lamps.rect(int(px), int(py), 2 if k > 2 else 1, 1, colour)
    if name == "wraith":
        (x0, y0), (x1, y1) = hero.point((-1.1, -29.5, 3.3), k, centre, heading, bank), hero.point((-1.1, -14.5, 3.6), k, centre, heading, bank)
        lamps.line(round(x0), round(y0), round(x1), round(y1), c("jade", 3))
        lamps.line(round(x0 + (x1 - x0) * .55), round(y0 + (y1 - y0) * .55), round(x1), round(y1), c("jade", 4))
    return r.image(), lamps.a


def aircraft(name):
    """Returns the hull, three states of the glow layer (flame and lamps), and a short thread of vapour off each wingtip."""
    make, k, size, centre, heading, bank = FLEET[name]
    hull, lamps = rendered(name, k, size, centre)
    back = np.array([-np.sin(np.radians(heading)), np.cos(np.radians(heading)) * np.cos(hero.LEAN)])
    back /= np.linalg.norm(back)
    side = np.array([-back[1], back[0]])
    flames = []
    for state, (length, width) in enumerate(((1.0, 1.0), (1.25, .9), (.8, 1.1))):
        g = Art(*size)
        for p in NOZZLES[name]:
            x, y = hero.point(p, k, centre, heading, bank)
            for reach, half, colour in ((12 * k * length, 2.3 * k * width, c("fire", 2)), (9.5 * k * length, 1.8 * k * width, c("fire", 3)),
                                        (6.5 * k * length, 1.3 * k * width, c("fire", 4)), (3.4 * k * length, .8 * k * width, c("fire", 6))):
                tip = np.array([x, y]) + back * reach
                a0, a1 = np.array([x, y]) + side * half, np.array([x, y]) - side * half
                g.poly([tuple(a0), tuple(tip), tuple(a1), tuple(np.array([x, y]) - back * half * .6)], colour)
        g.a[hull[..., 3] > 0] = 0
        g.blit(lamps)
        flames.append(g.a)
    trail = Art(size[0] + 140, size[1] + 110)
    for p in TIPS[name]:
        x, y = hero.point(p, k, centre, heading, bank)
        length = int(11 * k)
        for n in range(length):
            q = np.array([x + 140, y]) + back * (2 + n) + side * (n / length) ** 2 * 2
            t = n / length
            if t > .72 and n % 4 > 1:
                continue
            colour = c("ivory", 5) if t < .22 else c("cloud", 7) if t < .55 else c("cloud", 6)
            trail.px(int(q[0]), int(q[1]), colour)
            if t < .3:
                trail.px(int(q[0]), int(q[1]) + 1, c("cloud", 7) if t < .15 else c("cloud", 6))
    return hull, flames, trail.a


def plate(name, cut="wide"):
    """The same aircraft as a printed plate: engines cold, an inked keyline round it and its shadow lying on the paper."""
    k, size, centre = PLATE[cut]
    hull, lamps = rendered(name, k, size, centre)
    solid = hull[..., 3] > 0
    key = outline(solid)
    under = key & (shift(solid, 1, 0) | shift(solid, 0, 1))
    a = Art(*size)
    a.blit(hull)
    a.blit(lamps)
    a.mask(key, INK_SOFT)
    a.mask(under, INK)
    shadow = Art(*size)
    shadow.mask(shift(solid | key, round(3.4 * k), round(4.6 * k)), PAPER_LO)
    return shadow.a, a.a


def build(save_picture):
    quiet, base = storm()
    lit, flashed = storm(FLASH_AT)
    strike = bolt()
    glow1 = Art(W, H)
    changed = (flashed != base) & (flashed >= 0)
    glow1.a[changed] = lit.a[changed]
    glow1.blit(strike)
    glow2 = Art(W, H)
    faint = changed & (flashed - base >= 2)
    for k in range(8):
        glow2.mask(faint & (flashed - 1 == k), c("cloud", k))
    ships, lamps = fleet()
    empty = np.zeros((H, W, 4), np.uint8)
    seas = [sea(k).a for k in range(4)]
    veil = rain()
    frames = 8
    layers = [("sky", [sky().a] * frames), ("storm", [quiet.a] * frames), ("rain", [veil.a] * frames), ("fleet", [ships.a] * frames),
              ("sea", [seas[k % 4] for k in range(frames)]), ("scud", [scud().a] * frames),
              ("glow", [lamps.a, lamps.a, lamps.a, lamps.a, lamps.a, glow1.a, glow2.a, lamps.a])]
    ase.write(ART / "title/scene.aseprite", (W, H), layers, [220, 220, 220, 220, 900, 60, 110, 1400],
              [("sea", 0, 3), ("strike", 5, 6)],
              [("horizon", [(0, 0, HORIZON, W, 1)], None, None), ("sun", [(0, SUN + PAD, HORIZON, 1, 1)], None, None),
               ("wide_view", [(0, 40 + PAD, 0, 800, 450)], None, None), ("phone_view", [(0, 330 + PAD, 0, 270, 480)], None, None)], SWATCHES)
    for name in FLEET:
        hull, flames, trail = aircraft(name)
        make, k, size, centre, heading, bank = FLEET[name]
        file = f"hero_{name}" if name == "kestrel" else f"slot_{name}"
        big = (size[0] + 140, size[1] + 110)
        lift = lambda im: np.pad(im, ((0, 110), (140, 0), (0, 0)))
        ase.write(ART / f"title/{file}.aseprite", big, [("trail", [trail] * 3), ("hull", [lift(hull)] * 3), ("glow", [lift(f) for f in flames])], [70, 70, 70],
                  [("burn", 0, 2)], [("pivot", [(0, 140 + centre[0], centre[1], 1, 1)], None, None)], SWATCHES)
        frames = [plate(name, cut) for cut in PLATE]
        box = PLATE["wide"][1]
        fit = lambda im: np.pad(im, ((0, box[1] - im.shape[0]), (0, box[0] - im.shape[1]), (0, 0)))
        ase.write(ART / f"title/plate_{name}.aseprite", box, [("shadow", [fit(f[0]) for f in frames]), ("hull", [fit(f[1]) for f in frames])], [100, 100],
                  [(cut, n, n) for n, cut in enumerate(PLATE)], [("pivot", [(n, *PLATE[cut][2], 1, 1) for n, cut in enumerate(PLATE)], None, None)], SWATCHES)
    sheet = Art(3 * 250, 150 + 200 + 132, c("water", 2))
    sheet.rect(0, 150, sheet.w, 332, c("ivory", 4))
    for n, name in enumerate(FLEET):
        hull, flames, trail = aircraft(name)
        size = FLEET[name][2]
        x, y = n * 250 + (250 - size[0]) // 2, (150 - size[1]) // 2
        sheet.blit(trail, x - 140, y)
        sheet.blit(hull, x, y)
        sheet.blit(flames[0], x, y)
        for cut, top in (("wide", 150), ("phone", 350)):
            shadow, hull = plate(name, cut)
            sheet.blit(shadow, n * 250 + (250 - shadow.shape[1]) // 2, top)
            sheet.blit(hull, n * 250 + (250 - hull.shape[1]) // 2, top)
    save_picture(sheet, "aircraft-sheet", (1, 3))
    import stills
    save_picture(stills.backdrop(800, 450), "title-scene-wide", (1,))
    save_picture(stills.backdrop(270, 480), "title-scene-phone", (1, 3))
