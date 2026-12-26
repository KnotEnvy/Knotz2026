"""Between the acts, one picture: out through the broken gate of the caldera, and under the typhoon the real fleet
in line ahead. The Crown was only the gate."""
import numpy as np

import ase
import cloud
import hero
import title
from draw import Art, inside, shift
from palette import ART
from tone import SWATCHES, c

W, H, HORIZON = 880, 600, 268
YY, XX = np.mgrid[0:H, 0:W]
XS = np.arange(W)
EYE = 500
STRIKE = (316, 150)
RHYTHM = [(64, 3, 0), (38, 5, 2), (96, 3, -1), (22, 4, 3), (70, 6, -2), (130, 3, 0), (34, 5, 2), (58, 2, -3), (90, 5, 1), (46, 3, 2), (120, 4, -2)]
SEA = [c("abyss", 0), c("abyss", 1), c("abyss", 2), c("abyss", 3), c("basalt", 3), c("cloud", 4), c("dawn", 3), c("dawn", 4)]


def edge(start, scale):
    """A long hanging edge read from the one rhythm, begun at a different place and at its own size."""
    out, level, n = [], 0, start
    while sum(len(piece) for piece in out) < W:
        length, sag, step = RHYTHM[n % len(RHYTHM)]
        level += step
        t = (np.arange(round(length * scale)) + .5) / round(length * scale) * 2 - 1
        out.append((level + sag * (1 - t * t) ** .6) * scale)
        n += 1
    return np.concatenate(out)[:W]


BANDS = [(226, 5, 0, .5, 3), (213, 10, 4, .6, 2), (197, 17, 7, .8, 2), (175, 26, 2, 1.0, 1), (146, 38, 9, 1.3, 1), (108, 54, 5, 1.7, 0), (60, 74, 1, 2.2, 0)]


def band_edge(n):
    base, fall, start, scale, _ = BANDS[n]
    return base + fall * ((XS - EYE) / 440) ** 2 + edge(start, scale)


def vault(flash=None):
    """The typhoon from underneath: band on band of it coming over, each hanging lower toward the sides, the last of
    the day let in through the slot under the far one. Returns palette steps of the cloud ramp, -1 where the slot is."""
    step = np.full((H, W), -1)
    for n in range(len(BANDS)):
        low = band_edge(n)[None, :]
        tone = BANDS[n][4]
        inside_band = YY <= low
        step[inside_band] = tone
        thick = 1.2 + 1.3 * BANDS[n][3]
        near = np.exp(-((XS - EYE) / (150 + 60 * n)) ** 2)[None, :]
        step[inside_band & (YY > low - thick * near * 2.2) & (near > .25)] = tone + 1
        step[inside_band & (YY > low - thick * near) & (near > .55) & (n < 5)] = tone + 2
        if flash:
            by = np.exp(-(((XX - flash[0]) / (150 - 12 * n)) ** 2 + ((low - flash[1]) / 70) ** 2))
            lit = inside_band & (YY > low - (5 + 4 * BANDS[n][3]) * by * 2.4)
            step[lit & (by > .2)] = np.maximum(step[lit & (by > .2)], 3)
            step[lit & (YY > low - (5 + 4 * BANDS[n][3]) * by) & (by > .45)] = 5
            step[lit & (YY > low - 2.2 * by) & (by > .7)] = 7
    return step


VEILS = [(60, 150, 2), (150, 196, 3), (196, 236, 2), (236, 252, 3), (640, 668, 3), (668, 730, 2), (730, 790, 1), (790, 900, 2), (-40, 60, 1)]


def sky(flash=None):
    a = Art(W, H)
    rise = HORIZON - YY
    glow = np.exp(-((XX - EYE - 40) / 210) ** 2)
    for top, colour in ((60, c("cloud", 3)), (46, c("dawn", 2)), (34 * 1, c("dawn", 3)), (20, c("dawn", 4)), (9, c("dawn", 5))):
        a.mask((rise > 0) & (rise < top * (.25 + .75 * glow) + np.round(1.5 * np.sin(XX / 47))), colour)
    a.mask((rise > 0) & (a.a[..., 3] == 0), c("cloud", 3))
    low = band_edge(0)
    lean = (XX + (YY - 226) * .38).astype(int)
    for x0, x1, tone in VEILS:
        fall = (YY > low[np.clip(lean, 0, W - 1)]) & (YY < HORIZON) & (lean >= x0) & (lean < x1)
        a.mask(fall, c("cloud", tone))
    step = vault(flash)
    for k in range(8):
        a.mask(step == k, c("cloud", k))
    a.a[HORIZON:] = 0
    return a, step


LINE = [(628, 274, 150, 2), (458, 271, 112, 3), (372, 270, 70, 1), (306, 269, 50, 1), (256, 269, 36, 1), (216, 268, 27, 0), (186, 268, 20, 0), (163, 268, 15, 0),
        (146, 268, 11, 0), (133, 268, 8, 0), (123, 268, 6, 0)]
PICKETS = [(560, 270, 30), (424, 269, 20), (590, 268, 14), (350, 268, 12), (284, 268, 9), (700, 269, 22)]


def warship(a, lamps, x, y, length, kind):
    """A capital ship broadside on, bow to the right: hull, turrets stepping up to the bridge, funnels, mainmast."""
    u = length / 100
    dark, rim = c("iron", 0), c("iron", 2)
    deck = max(2, round(6 * u))

    def block(at, wide, tall, up=0):
        bx, bw, bh = x + round(at * u), max(1, round(wide * u)), max(1, round(tall * u))
        a.rect(bx, y - deck - round(up * u) - bh, bw, bh, dark)
        return bx, y - deck - round(up * u) - bh, bw

    for k in range(deck):
        a.rect(x + (k < deck // 2) * round(3 * u), y - deck + k + 1, length - round(4 * u * (deck - k) / deck) - (k < deck // 2) * round(3 * u), 1, dark)
    a.rect(x + round(4 * u), y - deck, length - round(10 * u), 1, rim)
    if length < 14:
        block(40, 18, 8)
        block(48, 4, 14)
        return
    for at, up in ((70, 0), (77, 4)) + (((86, 0),) if kind >= 2 else ()):
        bx, by, bw = block(at, 7, 4, up)
        a.rect(bx + bw, by + 1, max(2, round(9 * u)), 1, dark)
    for at, up in ((18, 0), (10, 0)) + (((26, 4),) if kind >= 2 else ()):
        bx, by, bw = block(at, 7, 4, up)
        a.rect(bx - max(2, round(9 * u)), by + 1, max(2, round(9 * u)), 1, dark)
    tiers = [(55, 14, 5), (56, 11, 4), (57, 8, 4), (58, 6, 3)] + ([(59, 5, 3), (59, 3, 3)] if kind == 3 else [])
    up = 0
    for at, wide, tall in tiers:
        bx, by, bw = block(at, wide, tall, up)
        a.rect(bx, by, bw, 1, rim)
        if length > 60 and tall > 5:
            lamps.px(bx + bw - 1, by + 2, c("fire", 4))
        up += tall
    a.rect(x + round(61 * u), y - deck - round(up * u) - round(7 * u), 1, round(7 * u), dark)
    a.rect(x + round(59 * u), y - deck - round(up * u) - round(4 * u), max(3, round(5 * u)), 1, dark)
    lamps.px(x + round(61 * u), y - deck - round(up * u) - round(7 * u), c("fire", 3))
    for at in (46, 39) + ((32,) if kind == 3 else ()):
        bx, by, bw = block(at, 5, 10 if kind > 1 else 8)
        a.rect(bx, by, bw, 1, rim)
        smoke(a, bx + bw // 2, by, u)
    bx, by, bw = block(27 if kind < 3 else 21, 1.4, 17)
    a.rect(bx - 1, by + max(1, round(4 * u)), 3, 1, dark)
    if kind == 3:
        block(24, 9, 5)
        bx, by, bw = block(25, 6, 4, 5)
        a.rect(bx, by, bw, 1, rim)
        lamps.px(bx + 1, by + 2, c("fire", 4))
    for at in range(12, 90, 9):
        if length > 44 and at % 2:
            lamps.px(x + round(at * u), y - deck + 2, c("fire", 3))
    a.rect(x + length - round(4 * u), y, round(7 * u) + 1, 1, c("cloud", 4))
    a.rect(x + length - round(1 * u), y + 1, round(9 * u) + 1, 1, c("basalt", 3))
    a.rect(x - round(14 * u), y, round(16 * u), 1, c("basalt", 3))


def smoke(a, x, y, u):
    """Funnel smoke laid over by the wind: it leaves upright and is flat within a ship's length."""
    reach = round(90 * u)
    for k in range(reach):
        t = k / max(1, reach)
        py = y - round(7 * u * (1 - (1 - min(1, t * 4)) ** 2)) - round(3 * u * t) - 1
        tall = max(1, round((1.2 + 3.4 * np.sin(np.pi * min(1, t * 1.3)) ** .7) * u))
        if t > .55 and (k * 7) % 11 < 3:
            continue
        a.rect(x - k, py - tall + 1, 1, tall, c("cloud", 0) if t < .35 else c("cloud", 1))


def fleet():
    a, lamps = Art(W, H), Art(W, H)
    for x, y, length in PICKETS:
        u = length / 100
        a.rect(x, y - max(1, round(4 * u)), length, max(1, round(4 * u)) + 1, c("iron", 0))
        a.rect(x + round(48 * u), y - round(13 * u) - 1, max(1, round(10 * u)), round(9 * u) + 1, c("iron", 0))
        a.rect(x + round(52 * u), y - round(22 * u) - 1, 1, round(10 * u) + 1, c("iron", 0))
        a.rect(x + round(34 * u), y - round(10 * u) - 1, max(1, round(5 * u)), round(6 * u) + 1, c("iron", 0))
        lamps.px(x + round(52 * u), y - round(22 * u) - 1, c("fire", 3))
    for x, y, length, kind in reversed(LINE):
        warship(a, lamps, x, y, length, kind)
    return a, lamps


def swell_rows():
    rows, y = [], HORIZON + 2.0
    while y < H + 12:
        rows.append(y)
        y += 1.6 + 23 * ((y - HORIZON) / 182) ** 1.15
    return rows


SWELLS = swell_rows()
HEAVE = [(1, 0, 1), (1.15, -.5, .8), (1, 0, .5), (.85, .5, .75)]


def sea(frame):
    """Black water with a sea running: what light there is comes in under the cloud and lies on the backs of the swells."""
    a = Art(W, H)
    rng = np.random.RandomState(23)
    depth = np.clip((YY - HORIZON) / 182, 0, 2.2)
    spread = lambda x, d: np.exp(-((x - EYE - 40) / (120 + 150 * d)) ** 2)
    value = 3.6 - 2.6 * np.minimum(depth, 1.2) ** .6 + 1.4 * spread(XX, depth) * (1 - .5 * np.minimum(depth, 1.3))
    step = np.clip(np.round(value), 1, 5).astype(int)
    shape = np.zeros((H, W), int)
    flake = np.zeros((H, W), int)
    for j, y in enumerate(SWELLS):
        d = (y - HORIZON) / 182
        tall = min(17, .5 + 11 * d)
        thick = 1 + (d > .35) + (d > .9)
        period = 12 + 190 * d
        x = -period * rng.rand()
        n = 0
        while x < W + period:
            state = (n + j + frame) % 4
            grow, lift, shine = HEAVE[state]
            half = period * (.22 + .2 * rng.rand())
            cx = x + (.35 * half * (1 - abs(state - 2) / 2) if d < .15 else 0)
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
                core = (dy > down * .3) & (dy <= down * .3 + down * .42 * np.sqrt(np.clip(1 - ((dx - .16) / .66) ** 2, 0, 1))) & (d > .5)
                block = shape[y0:y1, x0:x1]
                block[face] = -1
                block[core] = -2
                block[crest] = 1
                sun = spread(cx, d)
                if sun > .35 and (d < .8 or n % 3 != j % 3):
                    lit = (np.abs(dx + .1) < .8 * shine * min(1, sun * 1.2)) & (dy > -(thick + (d > .3)) * np.sqrt(arch)) & (dy <= 0)
                    flake[y0:y1, x0:x1][lit] = 2 if sun > .7 and d < .5 else 1
            x += period * (.8 + .7 * rng.rand())
            n += 1
    tone = np.clip(step + shape, 0, 5)
    for k in range(6):
        a.mask(tone == k, SEA[k])
    a.mask(flake == 1, SEA[5])
    a.mask(flake == 2, SEA[6])
    a.mask((YY == HORIZON) & (np.abs(XX - EYE - 40) < 190), SEA[7])
    a.a[:HORIZON] = 0
    return a


WIDTHS = [12, 9, 14, 8, 11, 10, 13, 9]
DROPS = [4, 14, -3, 22, 6, 30, -5, 18, 10, 26, 2, 16]
CRACKS = [(9, 40), (13, 30), (17, 26), (22, 34), (25, 22)]


def shoulder(side, start, top, phase):
    """One shoulder of the rim as its columns (x0, x1, top), coming down in steps to the breach and on into the water."""
    cols, x, y = [], start, top
    for n in range(31):
        wide = WIDTHS[(n + phase) % 8]
        y += DROPS[(n * 5 + phase) % 12] * (1 if n < 19 else 1.8)
        cols.append((x, x + wide, round(y)) if side > 0 else (x - wide, x, round(y)))
        x += wide * side
    return cols


def wall(side, start, top, phase):
    """Columnar basalt, black against the weather. Each column stands a step lower than the one behind it, and only
    the face it turns to the breach takes any light. Lava still works in the joints near the water."""
    a, lamps = Art(W, H), Art(W, H)
    cols = shoulder(side, start, top, phase)
    for n, (x0, x1, y) in enumerate(cols):
        below = cols[n + 1][2] if n + 1 < len(cols) else H
        a.rect(x0, y, x1 - x0, H - y, c("abyss", 1) if n % 3 == 1 else c("abyss", 0))
        outer = x0 if side > 0 else x1 - 1
        for k in range(y + 6, H, 3):
            if (k + n * 7) % 29 > 5:
                a.px(outer, k, c("basalt", 0))
        for k, at in enumerate(range(y + 18 + n * 13 % 31, H, 47 + n * 5 % 23)):
            a.rect(x0 + 1 + (k + n) % 3, at, x1 - x0 - 3, 1, c("basalt", 0))
        face = x1 - 2 if side > 0 else x0
        for k in range(y, min(H, below)):
            tone = c("cloud", 5) if 234 < k < 274 and k % 9 > 2 else c("basalt", 4) if 200 < k < 300 else c("basalt", 3) if k > 150 else c("basalt", 2)
            a.rect(face, k, 2, 1, c("basalt", 2))
            a.px(face + (1 if side > 0 else 0), k, tone)
        a.rect(x0, y, x1 - x0, 1, c("basalt", 1))
        if y > HORIZON:
            a.rect(x0, y, x1 - x0, 2, c("basalt", 2))
            a.rect(x0 + (2 if side > 0 else 0), y, x1 - x0 - 2, 1, c("basalt", 4))
    for n, length in CRACKS:
        x0, x1, y = cols[n]
        x = x0 if side > 0 else x1 - 1
        for k in range(length):
            at = max(y, 286) + 8 + k
            if k % 13 > 9 or at >= H:
                continue
            a.px(x, at, c("fire", 1))
            lamps.px(x, at, c("fire", 3) if k % 7 < 4 else c("fire", 2))
            if k > length - 7:
                lamps.px(x + side, at, c("fire", 4))
    return a, lamps


PIERS = [(204, 296, 30, 72, 1), (654, 330, 34, 54, -1)]


def piers():
    """What is left of the gate itself: dressed stone on each side of the breach, and the boom chain hanging from one of them."""
    a, lamps = Art(W, H), Art(W, H)
    for x, foot, wide, tall, side in PIERS:
        for row in range(tall // 6 + 1):
            y = foot - 6 * (row + 1)
            gone = max(0, row - tall // 6 + 3) * 7
            x0, x1 = (x, x + wide - gone) if side > 0 else (x + gone, x + wide)
            if x1 <= x0:
                continue
            a.rect(x0, y, x1 - x0, 6, c("ashlar", 0))
            a.rect(x0, y, x1 - x0, 1, c("abyss", 0))
            for bx in range(x0 + 4 + (row % 2) * 6, x1 - 2, 12):
                a.rect(bx, y + 1, 1, 5, c("abyss", 0))
            lit = x1 - 2 if side > 0 else x0
            a.rect(lit, y + 1, 2, 5, c("ashlar", 1))
            a.rect(lit + (1 if side > 0 else 0), y + 1, 1, 5, c("ashlar", 3) if 1 < row < 8 else c("ashlar", 2))
        a.rect(x - 2, foot - 2, wide + 4, 3, c("abyss", 0))
    x, y = 233, 246
    for k in range(70):
        t = k / 70
        a.rect(x + k, y + round(70 * t ** 1.7), 1, 2, c("iron", 1) if k % 4 < 2 else c("iron", 3))
    a.rect(x - 3, y - 4, 5, 5, c("iron", 2))
    a.rect(x - 2, y - 3, 3, 3, c("abyss", 0))
    return a, lamps


WRECK = (424, 414)
SMOKE = {2: c("smoke", 0), 3: c("smoke", 0), 4: c("smoke", 1), 5: c("smoke", 2), 6: c("smoke", 3)}


def wreck(state):
    """The Crown, or what floats of it, burning down to the water."""
    a, lamps = Art(W, H), Art(W, H)
    x, y = WRECK
    hull = inside([(x - 46, y + 3), (x - 40, y - 6), (x - 8, y - 13), (x + 30, y - 20), (x + 44, y - 26), (x + 50, y - 22), (x + 40, y - 6), (x + 22, y + 3)], W, H)
    a.mask(hull, c("iron", 0))
    a.mask(hull & ~shift(hull, 0, 1), c("iron", 2))
    a.mask(hull & ~shift(hull, 0, 1) & (XX > x + 10), c("ashlar", 3))
    for dx, tall, lean in ((-22, 22, -3), (-6, 30, -4), (10, 26, -5)):
        for k in range(tall):
            a.rect(x + dx + round(lean * k / tall), y - 10 - (dx + 30) // 5 - k, 3 if k < tall - 5 else 2 if k < tall - 2 else 1, 1, c("iron", 0))
            if k % 6 == 2:
                a.px(x + dx + round(lean * k / tall) + 2, y - 10 - (dx + 30) // 5 - k, c("oxblood", 3))
    a.rect(x - 30, y - 18, 34, 3, c("iron", 0))
    a.rect(x - 30, y - 18, 34, 1, c("brass", 2))
    for fx, fy, size in ((x - 14, y - 14, 9), (x + 16, y - 20, 12), (x + 34, y - 24, 6)):
        lick = size + (state % 2) * 2 - (state == 2) * 2
        for tone, k in ((2, 1.0), (3, .72), (4, .46), (6, .2)):
            lamps.poly([(fx - size * k * .55, fy), (fx - size * k * .2, fy - lick * k * .7), (fx + (state - 1) * k, fy - lick * k * 1.5), (fx + size * k * .3, fy - lick * k * .6),
                        (fx + size * k * .55, fy)], c("fire", tone))
    lobes = []
    for k in range(13):
        t = k / 12
        px, py, r = x + 16 + 86 * t ** 1.7, y - 40 - 176 * t ** .85, 7 + 21 * t ** .8
        turn, size = title.ORDER[k % 11]
        lobes.append((px + turn * .3, py, r, r * .8, 10 + k, 6, 3))
        lobes += cloud.turret(px + r * .7, py + r * .2 + turn * .2, r * (.45 + size * .3), 14 + k, 6, 3, title.ORDER, 1, 340, 100, .8)
        lobes.append((px - r * .6, py - r * .1, r * .55, r * .5, 8 + k, 5, 3))
    step, _ = cloud.planes((H, W), lobes, (.8, .45, .4), soft=4, cuts=(.2, .45, .66, .84))
    for tone, colour in SMOKE.items():
        a.mask(step == tone, colour)
    lamps.mask((step >= 2) & (YY > y - 62) & (step <= 4) & (shift(step, 0, -3) < 0), c("fire", 1))
    for k, (dx, wide) in enumerate(((-30, 26), (-8, 40), (-34, 18), (4, 30), (-20, 22), (10, 14))):
        lamps.rect(x + dx + (state == k % 3) * 2, y + 6 + k * 3, wide, 1, c("fire", 3 if k < 2 else 2 if k < 4 else 1))
    return a, lamps


PILOT = (506, 344)


def kestrel():
    """KESTREL in the breach, going out to them."""
    k = 1.25
    hull, lamps = title.rendered("kestrel", k, (W, H), PILOT, 8, 4)
    back = np.array([-np.sin(np.radians(8)), np.cos(np.radians(8)) * np.cos(hero.LEAN)])
    back /= np.linalg.norm(back)
    side = np.array([-back[1], back[0]])
    flames = []
    for length, width in ((1.0, 1.0), (1.25, .9), (.8, 1.1), (1.1, 1.0)):
        g = Art(W, H)
        for p in title.NOZZLES["kestrel"]:
            x, y = hero.point(p, k, PILOT, 8, 4)
            for reach, half, colour in ((11 * k * length, 2.2 * k * width, c("fire", 2)), (8 * k * length, 1.6 * k * width, c("fire", 4)), (4 * k * length, .9 * k * width, c("fire", 6))):
                g.poly([tuple(np.array([x, y]) + side * half), tuple(np.array([x, y]) + back * reach), tuple(np.array([x, y]) - side * half),
                        tuple(np.array([x, y]) - back * half * .6)], colour)
        g.a[hull[..., 3] > 0] = 0
        g.blit(lamps)
        flames.append(g.a)
    return hull, flames


def bolt():
    a = Art(W, H)
    main = [(318, 222), (312, 232), (320, 241), (309, 252), (314, 260), (307, 267)]
    a.path(main, c("dawn", 6), t=3)
    a.path([(309, 252), (299, 257), (296, 266)], c("dawn", 6), t=2)
    a.path(main, c("fire", 6))
    low = band_edge(0)
    a.a[YY <= low[None, :]] = 0
    return a


def build(save_picture):
    quiet, base = sky()
    lit, flashed = sky(STRIKE)
    changed = (flashed != base) & (flashed >= 0)
    ships, lamps = fleet()
    gate, seams = Art(W, H), Art(W, H)
    for art, glow in (wall(1, 0, 34, 0), wall(-1, W, 6, 3), piers()):
        gate.blit(art)
        seams.blit(glow)
    hull, flames = kestrel()
    frames = 6
    glows, hulks = [], []
    for k in range(frames):
        g = Art(W, H)
        if k == 4:
            g.a[changed] = lit.a[changed]
            g.blit(bolt())
        if k == 5:
            faint = changed & (flashed - base >= 3)
            for tone in range(8):
                g.mask(faint & (flashed - 2 == tone), c("cloud", tone))
        g.a[ships.a[..., 3] > 0] = 0
        g.blit(lamps)
        hulk, fire = wreck(k % 4 if k < 4 else 1)
        g.a[(gate.a[..., 3] > 0) | (hulk.a[..., 3] > 0)] = 0
        g.blit(seams)
        g.blit(fire)
        g.blit(flames[k % 4])
        glows.append(g.a)
        hulks.append(hulk.a)
    layers = [("sky", [quiet.a] * frames), ("fleet", [ships.a] * frames), ("sea", [sea(k % 4).a for k in range(frames)]), ("wreck", hulks), ("flight", [hull] * frames),
              ("gate", [gate.a] * frames), ("glow", glows)]
    ase.write(ART / "title/interlude.aseprite", (W, H), layers, [220, 220, 220, 220, 60, 110], [("sea", 0, 3), ("strike", 4, 5)],
              [("horizon", [(0, 0, HORIZON, W, 1)], None, None), ("wide_view", [(0, 40, 0, 800, 450)], None, None), ("phone_view", [(0, 330, 0, 270, 480)], None, None)],
              SWATCHES)
    import stills
    for name, frame in (("interlude", 0), ("interlude-strike", 4)):
        save_picture(stills.interlude(800, 450, frame), f"{name}-desktop", (1, 3))
        save_picture(stills.interlude(270, 480, frame), f"{name}-phone", (1, 3))
