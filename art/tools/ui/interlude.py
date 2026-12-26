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
DUSK = (488, HORIZON)
STRIKE = (706, 132)
SEA = [c("abyss", 0), c("abyss", 1), c("abyss", 2), c("abyss", 3), c("basalt", 3), c("cloud", 4), c("dawn", 3), c("dawn", 4)]


def line(points):
    xs, ys = zip(*points)
    return np.interp(XS, xs, ys)


def hang(pieces, start=0):
    """A cloud edge as it hangs: (length, sag, step) pieces from left to right. Returns the drop at every x and how
    far into its own belly each x is."""
    drop, belly, level = [], [], 0
    for length, sag, step in pieces:
        level += step
        t = (np.arange(length) + .5) / length * 2 - 1
        drop.append(level + sag * (1 - t * t) ** .6)
        belly.append((1 - t * t) ** .6)
    drop, belly = np.concatenate(drop), np.concatenate(belly)
    drop, belly = np.pad(drop, (0, W + abs(start)), mode="edge"), np.pad(belly, (0, W + abs(start)))
    return drop[-start:W - start], belly[-start:W - start]


def toward(x, reach):
    return np.exp(-((XS - x) / reach) ** 2)


NEAR_DROP, NEAR_BELLY = hang([(130, 10, 0), (22, 3, 4), (14, 2, -2), (120, 22, 6), (18, 4, -5), (30, 5, -3), (76, 8, -6), (16, 3, 6), (150, 26, 4), (26, 5, -7), (12, 2, 3),
                              (64, 7, -6), (20, 3, 4), (150, 16, 3), (34, 6, -8), (18, 3, 4), (200, 18, -2)], -60)
MID_DROP, MID_BELLY = hang([(452, 0, 0), (34, 3, 0), (12, 2, 3), (70, 9, 4), (16, 3, -5), (46, 4, -3), (22, 4, 6), (124, 16, 3), (18, 3, -6), (28, 5, 2), (88, 8, -3), (14, 2, 5),
                            (160, 12, 0)])
FAR_DROP, FAR_BELLY = hang([(96, 3, 0), (140, 5, 2), (70, 2, -2), (118, 4, 0), (60, 3, -3), (84, 3, 2), (130, 5, 1), (190, 4, -1)], -8)
NEAR_EDGE = line([(0, 150), (300, 102), (374, 92), (600, 70), (880, 44)]) + NEAR_DROP
MID_EDGE = np.where(XS < 452, -40, line([(452, 112), (474, 148), (506, 162), (560, 168), (700, 172), (880, 150)]) + MID_DROP)
FAR_EDGE = line([(0, 242), (396, 242), (436, 236), (462, 227), (524, 225), (566, 233), (620, 240), (880, 243)]) + FAR_DROP
SHELVES = [(FAR_EDGE, FAR_BELLY, 2, DUSK[0] + 4, 150, ((3, 8), (4, 4), (5, 1.6))), (MID_EDGE, MID_BELLY, 1, 540, 210, ((2, 11), (3, 5), (4, 1.8))),
           (NEAR_EDGE, NEAR_BELLY, 0, 520, 280, ((1, 9), (2, 3)))]
RAIN = [(392, 3), (404, 2), (420, 3), (432, 4), (438, -1), (612, 2), (630, 1), (668, 2), (690, 1), (730, 2), (752, 1), (768, 2), (780, -1)]


def sky(flash=None):
    """The typhoon from under it. Three shelves, each a whole mass with a heavy edge: the near one overhead, one
    coming in from the right with rain under it, and the wall far off. Under the wall, in the mouth of the gate,
    the one place where the dusk gets in; everything that looks down at it takes a little of its light."""
    a = Art(W, H)
    rise = HORIZON - YY
    away = np.hypot((XX - DUSK[0]) / 3.0, rise) + 1.5 * np.sin(XX / 23.0)
    a.mask(rise > 0, c("cloud", 3))
    for reach, colour in ((52, c("dawn", 2)), (30, c("dawn", 3)), (18, c("dawn", 4)), (9, c("dawn", 5)), (4, c("dawn", 6))):
        a.mask((rise > 0) & (away < reach), colour)
    a.mask((rise > 0) & (rise < 9 + 2 * np.sin(XX / 31.0)) & (XX > 540), c("dawn", 2))
    a.mask((rise > 0) & (rise < 3) & (XX > 540) & (XX < 800), c("dawn", 3))
    step = np.full((H, W), -1)
    for edge, belly, tone, x, reach, planes in SHELVES:
        body = YY <= edge[None, :]
        step[body] = tone
        near = toward(x, reach)
        for lit, thick in planes:
            deep = thick * near * (.45 + .55 * belly)
            step[body & (YY > (edge - deep)[None, :]) & (deep[None, :] > 1.5)] = lit
        if flash:
            by = np.exp(-(((XS - flash[0]) / 150) ** 2 + ((edge - flash[1]) / 60) ** 2))
            for lit, thick in ((3, 20), (5, 9), (7, 3)):
                deep = thick * by * (.4 + .6 * belly)
                step[body & (YY > (edge - deep)[None, :]) & (deep[None, :] > 1.2)] = lit
    for k in range(8):
        a.mask(step == k, c("cloud", k))
    lean = (XX + (YY - 170) * .36).astype(int)
    for n, (at, tone) in enumerate(RAIN[:-1]):
        roof = np.where(at < 500, FAR_EDGE, MID_EDGE)[np.clip(lean, 0, W - 1)]
        rim = np.minimum(lean - at, RAIN[n + 1][0] - 1 - lean)
        veil = (rim >= 6) | ((rim >= 3) & (lean % 2 == 0)) | (lean % 4 == 1)
        fall = (YY > roof + np.clip(6 - rim, 0, 6) * (3 + lean % 5)) & (YY < HORIZON) & (rim >= 0) & veil
        if tone >= 0:
            a.mask(fall, c("cloud", tone))
            a.mask(fall & (lean == at) & ((YY + at) % 23 > 6) & (YY > roof + 4), c("cloud", tone + 1))
    a.a[HORIZON:] = 0
    return a, step


LINE = [(442, 271, 86, 3), (396, 270, 40, 1), (590, 270, 58, 2), (648, 269, 42, 1), (716, 269, 30, 1), (766, 268, 22, 0), (806, 268, 16, 0), (838, 268, 11, 0)]
PICKETS = [(540, 269, 16), (700, 268, 10), (430, 268, 8)]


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
    """Outside the ring a sea is running and what light there is lies on the backs of the swells. Inside it the
    water is black and slow, and the dusk comes in through the gate as one lane across it."""
    a = Art(W, H)
    rng = np.random.RandomState(23)
    depth = np.clip((YY - HORIZON) / 182, 0, 2.2)
    lane = np.exp(-((XX - DUSK[0] + 46 * depth) / (34 + 44 * depth)) ** 2)
    value = np.maximum(1.4, 3.4 - 9 * depth) + 2.5 * lane * (1 - .45 * np.minimum(depth, 1.4))
    step = np.clip(np.round(value), 1, 5).astype(int)
    shape = np.zeros((H, W), int)
    flake = np.zeros((H, W), int)
    for j, y in enumerate(SWELLS):
        d = (y - HORIZON) / 182
        calm = y > 300
        tall = min(11, .5 + (5 if calm else 11) * d)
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
                block = shape[y0:y1, x0:x1]
                block[face] = -1
                block[crest] = 1
                sun = np.exp(-((cx - DUSK[0] + 46 * d) / (34 + 44 * d)) ** 2)
                if sun > .4 and (d < .8 or n % 3 != j % 3):
                    lit = (np.abs(dx + .1) < .8 * shine * min(1, sun * 1.2)) & (dy > -(thick + (d > .3)) * np.sqrt(arch)) & (dy <= 0)
                    flake[y0:y1, x0:x1][lit] = 2 if sun > .75 and d < .6 else 1
            x += period * (.8 + .7 * rng.rand())
            n += 1
    tone = np.clip(step + shape, 0, 5)
    for k in range(6):
        a.mask(tone == k, SEA[k])
    a.mask(flake == 1, SEA[5])
    a.mask(flake == 2, SEA[6])
    a.mask((YY == HORIZON) & (np.abs(XX - DUSK[0]) < 60), SEA[7])
    a.mask((YY == HORIZON) & (XX > 548), SEA[5])
    a.a[:HORIZON] = 0
    return a


ROCK = [c("abyss", 0), c("abyss", 1), c("basalt", 1), c("abyss", 3), c("basalt", 2), c("basalt", 3), c("basalt", 4), c("basalt", 5)]
SHORE = 404 + (372 - XS) * .24
FIRE = (326, 418)


def columns(text):
    """Columns from left to right as width:top, a sheared head as top>top, + turned to the light, - turned from it,
    then any cross joints as fractions of the height."""
    out = []
    for token in text.split():
        body, *joints = token.split(",")
        turn = (body[-1] == "+") - (body[-1] == "-")
        wide, top = body.rstrip("+-").split(":")
        left, _, right = top.partition(">")
        out.append((int(wide), int(left), int(right or left), turn, [float(j) for j in joints]))
    return out


def mass(a, x0, water, text, tones, light):
    """Basalt standing together. Inside the mass the faces stay close in tone; the light only finds a column where it
    stands clear of its neighbour, and the heads below the eye show their tops."""
    shade, face, turned, lit, bright, cap = tones
    cols = columns(text)
    heads = [min(col[1], col[2]) for col in cols]
    x = x0
    for k, (wide, t0, t1, turn, joints) in enumerate(cols):
        foot = int(water[min(W - 1, x + wide // 2)] if hasattr(water, "__len__") else water) + (k * 5) % 4
        top = min(t0, t1)
        seen = top > HORIZON - 4
        lip = min(5, max(2, wide // 5)) if seen else 0
        tone = (shade, face, turned)[turn + 1]
        for dx in range(wide):
            y = t0 if seen else round(t0 + (t1 - t0) * dx / max(1, wide - 1))
            a.rect(x + dx, y + lip // 2, 1, foot - y - lip // 2, ROCK[tone])
        low = max(t0, t1) + lip
        if tone != shade:
            drop = low + int((foot - low) * (.38 + (k * 37 % 30) / 100))
            a.rect(x, drop, wide, foot - drop, ROCK[shade])
        if wide >= 12:
            facet = wide // 4
            a.rect(x if light > 0 else x + wide - facet, low, facet, foot - low, ROCK[shade if turn >= 0 else face])
        if wide >= 9:
            a.rect(x + wide * (3 + k % 3) // 8, low + (k * 11) % 17, 1, (foot - low) * (5 + k % 4) // 9, ROCK[shade if tone != shade else face])
        for at in joints:
            y = int(top + lip + at * (foot - top))
            a.rect(x, y, wide, 1, ROCK[shade])
            if tone != shade:
                a.rect(x + (wide // 2 if light > 0 else 0), y + 1, wide // 2, 1, ROCK[turned])
        edge = top if seen else (t1 if light > 0 else t0)
        beside = heads[k + light] if 0 <= k + light < len(cols) else H
        if beside > edge + 1:
            strip = max(2, wide // 4)
            sx = x + wide - strip if light > 0 else x
            end = min(beside + (lip and 2), foot)
            a.rect(sx, edge + lip, strip, end - edge - lip, ROCK[lit])
            a.rect(sx + (strip - 1 if light > 0 else 0), edge + lip, 1, min(end - edge - lip, 3 + (k * 7) % 9), ROCK[bright])
            if not seen:
                for dx in range(wide // 2 + 1):
                    px = x + wide - 1 - dx if light > 0 else x + dx
                    a.px(px, round(t0 + (t1 - t0) * (px - x) / max(1, wide - 1)), ROCK[lit])
        other = heads[k - light] if 0 <= k - light < len(cols) else top
        if other > top + 1:
            a.rect(x if light > 0 else x + wide - 1, top + lip, 1, min(other, foot) - top - lip, ROCK[shade])
        if seen:
            for row in range(lip):
                inset = abs(row - lip // 2)
                a.rect(x + inset, top + row, wide - 2 * inset, 1, ROCK[cap])
            half = (wide - lip) // 2
            a.rect(x + lip // 2 + (half if light > 0 else 0), top, half, 1, ROCK[min(7, cap + 1)])
            a.rect(x + 1, top + lip, wide - 2, 1, ROCK[shade])
        x += wide


def fallen(a, foot, head, wide, tones, light):
    """One column that has gone over and lies against the rest."""
    shade, face, turned, lit, bright, cap = tones
    (x0, y0), (x1, y1) = foot, head
    for y in range(y1, y0 + 1):
        x = round(x0 + (x1 - x0) * (y0 - y) / (y0 - y1))
        a.rect(x, y, wide, 1, ROCK[face])
        a.rect(x + wide - 2 if light > 0 else x, y, 2, 1, ROCK[lit if (y - y1) < (y0 - y1) * .6 else turned])
        a.px(x if light > 0 else x + wide - 1, y, ROCK[shade])
    a.rect(x1 + 1, y1 - 2, wide - 2, 2, ROCK[cap])
    a.rect(x1 + 2, y1 - 3, wide - 4, 1, ROCK[min(7, cap + 1)])


BACK = "24:-10 20:-10 14:14 18:6+ 12:22 16:10>14+,.5 10:30 14:18,.3 20:36- 12:28 9:48>52 15:40+,.6 11:58 17:34,.45 13:26+ 16:44- 10:62>66 12:54,.5 14:70 9:60+ 12:78 8:88 14:72-"
SHOULDER = "28:150,.5 22:138+ 30:172-,.3 18:160 26:196>202,.6 20:184+ 32:210,.4 16:226- 24:202+,.7 22:236 28:250>256+,.35 18:228- 20:258,.5"
CAUSEWAY = "34:300 26:318+ 30:292,.4 22:336- 28:324 24:352+ 30:340,.5 20:368 26:360- 18:384+ 22:376 16:396 20:388+ 14:404"
REEFS = [  # start x, waterline, tones, light from, columns
    (566, 340, (1, 2, 4, 5, 6, 5), -1, "9:236 11:196>192,.5 8:214+ 13:158>152,.3,.7 10:150 9:172- 12:190,.6 8:216+ 9:244"),
    (574, 347, (0, 1, 2, 5, 6, 6), -1, "12:296 10:284+ 14:308 11:322- 9:300 13:330+ 10:318 8:336"),
    (688, 327, (1, 2, 4, 5, 6, 5), -1, "7:262 9:222>218,.5 8:204+ 11:212,.4 7:236- 8:270 7:296"),
    (776, 316, (2, 4, 5, 5, 6, 5), -1, "6:270 8:240 7:228+,.5 9:236 6:256- 7:284"),
    (840, 308, (2, 4, 5, 5, 6, 5), -1, "6:276 7:262 8:254+ 6:268 7:258- 6:280"),
]
RUBBLE = [(664, 347, 9, 4, 1), (750, 328, 7, 3, 0), (826, 313, 6, 3, 1), (233, 449, 15, 6, 1)]
SURF = [(570, 349, 34), (612, 351, 26), (646, 349, 20), (686, 329, 22), (716, 330, 30), (774, 318, 18), (798, 318, 22), (838, 310, 26), (868, 310, 12)]


def reefs(a):
    """Beyond the gate the ring is down to stacks standing in the sea, smaller and paler as they go, the fleet
    passing behind them."""
    for start, water, tones, light, text in REEFS:
        mass(a, start, water, text, tones, light)
    fallen(a, (660, 346), (650, 304), 7, (1, 2, 4, 5, 6, 5), -1)
    for x, y, long, thick, end in RUBBLE[:3]:
        block(a, x, y, long, thick, end, 2)
    for x, y, length in SURF:
        for k in range(length):
            if (k * 5 + x) % 9 > 2:
                a.px(x + k, y + (k * 3 + x) % 2, c("cloud", 5) if (k + x) % 4 else c("basalt", 6))


def block(a, x, y, long, thick, end, tone):
    a.rect(x, y - thick, long, thick, ROCK[tone])
    a.rect(x, y - thick, long, 1, ROCK[6])
    a.rect(x, y - thick + 1, long, 1, ROCK[4])
    if end:
        a.rect(x + long - thick + 1, y - thick, thick - 1, thick, ROCK[5])
        a.rect(x + long - thick + 2, y - thick + 1, max(1, thick - 3), max(1, thick - 2), ROCK[6])
    a.rect(x - 1, y, long + 2, 1, ROCK[0])


ASHLAR = [c("abyss", 1), c("ashlar", 0), c("ashlar", 1), c("ashlar", 2), c("ashlar", 3), c("ashlar", 4)]
WARM = [c("oxblood", 0), c("rust", 0), c("rust", 1), c("rust", 2)]
BOND = [0, 4, 2, 6, 3, 5, 1]
PIERS = dict(
    near=dict(front=(318, 356), reveal=(356, 375), into=1, head=62, foot=((300, 420), (318, 416), (356, 407), (375, 399), (390, 396)), impost=150, courses=28,
              blocks=(26, 34, 22, 38), sink=.0024, crown=((318, 0), (328, 1), (341, 3), (350, 2)), plinth=24, holes=((324, 196, 9, 6), (343, 286, 7, 5), (330, 122, 6, 4)),
              arch=(70, 16, 58), teeth=(8, 13, 9, 19, 16, 25, 22, 31, 30, 36), bars=(((386, 86), (394, 80), (403, 82), (407, 91)), ((389, 93), (398, 93), (402, 100), (399, 109)),
                                                                                    ((391, 99), (395, 105), (393, 114))),
              pintles=((302, 8, 5),), grille=(373, 122, 7, 8, (30, 36, 33, 27, 30, 22, 17, 19, 10), (9, 4, 12, 6, 3)),
              hawse=(224, 14, 14), chain=(162, 8, 15)),
    far=dict(front=(545, 568), reveal=(535, 545), into=-1, head=160, foot=((525, 337), (535, 338), (545, 342), (568, 340), (580, 340)), impost=205, courses=28,
             blocks=(13, 17, 11, 19), sink=.0045, crown=((545, 2), (551, 3), (557, 1), (563, 0)), plinth=12, holes=((552, 232, 5, 3), (560, 296, 4, 3)),
             arch=(34, 8, 55), teeth=(4, 7, 5, 10, 8, 13, 12, 16), bars=(((529, 176), (523, 173), (519, 177)), ((531, 182), (526, 185), (526, 191))),
             pintles=((262, 4, 3),), grille=(537, 190, -4, 4, (14, 17, 12, 13, 8, 5), (5, 2, 6)), hawse=(250, 6, 7), chain=(80, 3, -7)),
)


def pier(a, p, heat):
    """A gate pier: dressed stone in long courses, a face to us in shadow and the reveal of the gateway in the last of
    the light, an impost where the arch sprang, a plinth in the water, and what the guns took out of it."""
    (f0, f1), (r0, r1), into, head, n = p["front"], p["reveal"], p["into"], p["head"], p["courses"]
    foot, arris = line(p["foot"]), f1 if into > 0 else f0 - 1
    course = (foot[arris] - head) / n
    lost = np.zeros(W, int)
    for x, steps in p["crown"]:
        lost[x:] = steps
    scale = course / 12
    for x in range(min(f0, r0) - round(3 * scale), max(f1, r1) + round(2 * scale)):
        reveal = (r0 <= x < r1) or (x >= r1 if into > 0 else x < r0)
        depth = abs(x - arris) if reveal else 0
        ref = head + (HORIZON - head) * depth * p["sink"]
        top = p["impost"] + (HORIZON - p["impost"]) * depth * p["sink"] if reveal else head + lost[min(max(x, f0), f1 - 1)] * course
        base = foot[x]
        skirt = base - p["plinth"]
        body = min(f0, r0) <= x < max(f1, r1)
        for y in range(int(top) if body else int(skirt), int(base) + 1):
            f = (y - ref) / (base - ref)
            row = int(f * n)
            bed = row != int((y - 1 - ref) / (base - ref) * n)
            length = p["blocks"][(row * 3 + row // 4) % 4]
            along = (depth * 2.2 if reveal else x - f0) + BOND[row % 7] * length // 7
            joint = int(along) % length == 0
            which = int(along) // length
            glow = 1 - abs(y - (HORIZON - 20)) / 150
            if reveal:
                tone = 2 + (glow > .2) + (glow > .66 and (which + row) % 3 > 0) - (bed or joint)
            else:
                tone = 1 + ((row * 5 + which * 3) % 11 == 0) - (bed or joint)
            band = y - (p["impost"] + (HORIZON - p["impost"]) * depth * p["sink"])
            if 0 <= band < 5 * scale:
                tone = (4 if reveal else 2) if band < 1 else (3 if reveal else 1)
            elif 5 * scale <= band < 5 * scale + 2:
                tone = 1 if reveal else 0
            if y >= skirt:
                tone = (3 if reveal else 1) if y < skirt + 1 else (1 if reveal else 0) if (y - skirt) % round(8 * scale) else 0
            elif not body:
                continue
            colour = ASHLAR[min(5, max(0, tone))]
            if heat and not reveal:
                bx = x - int(along) % length + length // 2
                by = ref + (row + .5) / n * (base - ref)
                far = np.hypot(bx - FIRE[0], (by - FIRE[1]) * .8)
                warm = 3 - (far > 34) - (far > 62) - (far > 96) - (far > 126)
                if warm >= 0 and tone >= 1:
                    colour = WARM[warm]
                elif warm >= 1:
                    colour = WARM[0]
            a.px(x, y, colour)
    for y in range(int(p["impost"]), int(foot[arris])):
        glow = 1 - abs(y - (HORIZON - 20)) / 150
        if glow > 0 and (y * 5) % 23 < 4 + 15 * glow:
            a.px(arris if into > 0 else arris + 1, y, ASHLAR[5 if glow > .7 else 4])
    for x, y, w, h in p["holes"]:
        a.rect(x, y, w, h, ASHLAR[0])
        a.rect(x + 1, y + h, w - 2, 1, ASHLAR[0])
        a.rect(x + 1, y - 1, w - 3, 1, ASHLAR[0])
    return foot, course, lost


def arch(a, p, course, lost):
    """The first stones of the arch still stand out from the pier, the wall above them toothed where it tore."""
    (f0, f1), into, head = p["front"], p["into"], p["head"]
    radius, thick, sweep = p["arch"]
    arris = f1 if into > 0 else f0 - 1
    cx, cy = arris + into * radius, p["impost"]
    wide = abs(p["reveal"][1] - p["reveal"][0])
    over = np.full(W, H)
    jag = [0, 3, 1, 5, 2, 6, 3, 1, 4]
    for step in range(int(sweep * 6)):
        deg = step / 6
        t = np.radians(deg)
        for d in np.arange(0, wide + .5, .5):
            if deg > sweep - 8 + jag[int(d) // 3 % 9]:
                continue
            x, y = cx - into * radius * np.cos(t), cy - radius * np.sin(t)
            x, y = x + into * d, y + (HORIZON - y) * d * p["sink"]
            joint = (deg * radius / 57.3) % (course * 1.1) < .5
            a.px(int(x), int(y), ASHLAR[2 if joint else 4 if d < 1 else 3])
        for r in np.arange(radius, radius + thick + .5, .5):
            if deg > sweep - 7 + jag[int(r - radius) // 2 % 9]:
                continue
            x, y = int(cx - into * r * np.cos(t)), int(cy - r * np.sin(t))
            joint = (deg * radius / 57.3) % (course * 1.1) < .5
            a.px(x, y, ASHLAR[0 if joint or r > radius + thick - 1 else 2 if r < radius + 1 else 1])
            over[x] = min(over[x], y)
    for k, reach in enumerate(p["teeth"]):
        for dx in range(reach):
            x = arris + into * (dx + (into < 0))
            y0 = head + (lost[f1 - 1 if into > 0 else f0] + k) * course
            for y in range(int(y0), int(y0 + course) + 1):
                if y < over[x] and not a.a[y, x, 3]:
                    length = p["blocks"][(k * 3) % 4]
                    a.px(x, y, ASHLAR[0 if y == int(y0) or (dx + k * 5) % length == 0 else 1])
    for bar in p["bars"]:
        a.path(bar, c("iron", 2))
        a.px(*bar[1], c("iron", 4))


def iron(a, p, foot):
    """What the gate hung on and what held the boom: pintles in the reveal, a strap of the leaf still on one, and the
    hawse with its chain going straight down into the water and then away under it towards the other pier."""
    into = p["into"]
    edge = p["reveal"][1] if into > 0 else p["reveal"][0]
    for y, w, h in p["pintles"]:
        x = edge if into > 0 else edge - w
        a.rect(x, y, w, h, c("iron", 1))
        a.rect(x, y, w, 1, c("iron", 3))
        a.rect(x + (w - 2 if into > 0 else 0), y - h // 2, 2, h + h // 2, c("iron", 1))
        a.px(x + (w - 2 if into > 0 else 0), y - h // 2, c("iron", 4))
    gx, gy, pitch, rung, reach, teeth = p["grille"]
    for k, long in enumerate(reach):
        a.rect(gx if into > 0 else gx - long, gy + k * rung, long, 1, c("iron", 1))
        last = min(long, reach[k + 1]) if k + 1 < len(reach) else 0
        for n in range(1, long // abs(pitch) + 1):
            x = gx + n * pitch
            if n * abs(pitch) <= last:
                a.rect(x, gy + k * rung, 1, rung, c("iron", 1))
            elif n - 1 < len(teeth):
                a.rect(x, gy + k * rung, 1, min(rung - 1, teeth[n - 1]), c("iron", 1))
            a.px(x, gy + k * rung, c("iron", 3))
    y, w, h = p["hawse"]
    x = edge if into > 0 else edge - w
    a.rect(x, y, w, h, c("iron", 1))
    a.rect(x, y, w, 1, c("iron", 3))
    a.rect(x + (w - 1 if into > 0 else 0), y, 1, h, c("iron", 2))
    a.rect(x + 2, y + h - 1, w - 4, 2, c("abyss", 0))
    a.rect(x - 1, y + h // 3, w + 2, 1, c("iron", 0))
    long, size, pull = p["chain"]
    cx, cy, k = x + w // 2, y + h + 1, 0
    water = cy + long
    while cy < water:
        at = cx + round(pull * ((cy - y - h) / long) ** 2.6)
        if k % 2 == 0:
            tall = size + size // 2
            a.rect(at - size // 2, cy, size, tall, c("iron", 1))
            if size > 4:
                a.rect(at - size // 2 + 2, cy + 2, size - 4, tall - 4, c("abyss", 0))
                for px, py in ((at - size // 2, cy), (at - size // 2 + size - 1, cy), (at - size // 2, cy + tall - 1), (at - size // 2 + size - 1, cy + tall - 1)):
                    a.a[py, px] = 0
            a.rect(at - size // 2 + (size - 1 if into > 0 else 0), cy + 1, 1, tall - 2, c("iron", 3))
            a.px(at - size // 2 + 1, cy, c("iron", 4))
            cy += tall - (2 if size > 4 else 1)
        else:
            tall = size + 1
            thick = 2 if size > 4 else 1
            a.rect(at - thick // 2, cy, thick, tall, c("iron", 2))
            a.px(at - thick // 2, cy, c("iron", 4))
            cy += tall - (2 if size > 4 else 1)
        k += 1
    at = cx + pull
    for dx, wide in ((-5, 4), (2, 6), (-9, 3)) if size > 4 else ((-3, 2), (1, 3)):
        a.rect(at + dx, water + (dx % 2), wide, 1, c("cloud", 5))


def gate():
    """Everything that stands in the gap, far to near."""
    a = Art(W, H)
    reefs(a)
    for name, heat in (("far", False), ("near", True)):
        p = PIERS[name]
        if name == "near":
            mass(a, 0, 430, BACK, (1, 2, 4, 4, 5, 5), 1)
            mass(a, 0, 440, SHOULDER, (0, 1, 2, 4, 6, 5), 1)
        foot, course, lost = pier(a, p, heat)
        arch(a, p, course, lost)
        iron(a, p, foot)
    mass(a, 0, SHORE + 24, CAUSEWAY, (0, 1, 2, 5, 6, 6), 1)
    fallen(a, (236, 446), (262, 388), 13, (0, 1, 2, 5, 6, 6), 1)
    block(a, *RUBBLE[3], 0)
    return a


HULL = [(262, 440), (268, 432), (300, 428), (352, 421), (392, 411), (410, 404), (415, 408), (405, 425), (394, 440)]
FLAMES = [(322, 425, 17), (341, 421, 11), (301, 429, 8), (371, 410, 5)]
PLUME = [  # each strand of the smoke from where it starts: x, y, rx, ry, how much of the fire still reaches it
    [(323, 414, 9, 9, 3), (335, 408, 8, 8, 3), (318, 402, 11, 10, 3), (329, 393, 12, 11, 3), (316, 384, 13, 12, 2), (325, 372, 14, 13, 2), (311, 362, 15, 13, 2),
     (318, 348, 16, 14, 2), (304, 338, 17, 14, 1), (308, 322, 17, 14, 1), (292, 314, 18, 14, 1),
     (290, 298, 18, 13, 1), (272, 292, 18, 12, 1), (254, 282, 17, 12, 0), (236, 284, 15, 9, 0), (218, 275, 15, 9, 0), (200, 278, 12, 6, 0), (184, 269, 10, 5, 0), (169, 272, 6, 3, 0),
     (148, 265, 8, 3, 0), (137, 264, 4, 2, 0), (118, 260, 5, 2, 0)],
    [(276, 318, 12, 8, 1), (261, 318, 10, 6, 0), (247, 316, 8, 4, 0), (236, 314, 5, 2, 0), (220, 311, 4, 2, 0)],
    [(303, 281, 13, 11, 0), (289, 268, 11, 9, 0), (274, 260, 9, 6, 0), (260, 256, 6, 3, 0), (247, 254, 3, 2, 0)],
]
REEK = [(c("smoke", 0), c("smoke", 1), c("smoke", 2), c("smoke", 2)), (c("smoke", 0), c("smoke", 1), c("oxblood", 1), c("oxblood", 2)),
        (c("smoke", 0), c("smoke", 1), c("oxblood", 2), c("oxblood", 3)), (c("smoke", 0), c("oxblood", 1), c("oxblood", 3), c("fire", 2))]


TURNS = (2, 4, 6, 8, 10, 12, 14)


def plume(state=0):
    """Smoke that begins in the fire, is red underneath for as long as the fire can reach it, and is pulled apart
    downwind. One mass under one light: dark along the back it turns to us, lit along its underside by the fire
    and, once clear of it, by what dusk comes through the gate, with a few billows turning over inside it. Four
    states carry every billow on to the place of the next."""
    t = state / 4
    mass, heat, girth = np.zeros((H, W), bool), np.zeros((H, W), int), np.zeros((H, W))
    turns = np.zeros((H, W), bool)
    for strand in PLUME:
        first, last, before = strand[0], strand[-1], strand[-2]
        seed = (first[0], first[1] + 2, first[2] * .6, first[3] * .6, first[4])
        gone = (2 * last[0] - before[0], 2 * last[1] - before[1], last[2] * .4, last[3] * .4, last[4])
        run = [seed] + strand + [gone]
        for n, (here, there) in enumerate(zip(run, run[1:])):
            x, y, rx, ry = (here[k] + (there[k] - here[k]) * t for k in range(4))
            ball = lambda dx, dy: ((XX + .5 - x - dx) / rx) ** 2 + ((YY + .5 - y - dy) / ry) ** 2 <= 1
            body = ball(0, 0)
            mass |= body
            heat[body] = (here if t < .5 else there)[4]
            girth[body] = min(rx, ry)
            turns &= ~body
            if strand is PLUME[0] and n in TURNS:
                turns |= body & ~ball(-.45 * ry * .26, -.9 * ry * .26) & (XX > x + rx * .1)
    a = Art(W, H)
    for level, (top, flat, low, hot) in enumerate(REEK):
        lx, ly = (.45, .9) if level else (.95, .3)
        here = mass & (heat == level)
        a.mask(here, flat)
        a.mask(here & turns, low)
        for thick, back, under, rim in (((girth >= 9), 5, 7, 2 if level else 0), ((girth < 9) & (girth >= 4), 2, 2, 0)):
            a.mask(here & thick & ~shift(mass, -round(lx * back), -round(ly * back)), top)
            a.mask(here & thick & ~shift(mass, round(lx * under), round(ly * under)), low)
            if rim:
                a.mask(here & thick & ~shift(mass, round(lx * rim), round(ly * rim)), hot)
    return a


def wreck(state):
    """One of the gate's own pickets, on the stones where the chain put her, burning down to the water."""
    a, lamps = plume(state), Art(W, H)
    hull = inside(HULL, W, H)
    a.mask(hull, c("iron", 0))
    a.mask(hull & ~shift(hull, 0, 1), c("iron", 2))
    a.mask(hull & ~shift(hull, 0, 1) & (XX > 290) & (XX < 356), c("oxblood", 3))
    a.mask(hull & shift(hull, 0, 5) & ~shift(hull, 0, 6) & (XX % 13 < 10), c("iron", 1))
    for points in ([(305, 429), (303, 409), (325, 405), (329, 426)], [(338, 424), (331, 399), (341, 396), (350, 422)], [(362, 418), (364, 410), (378, 407), (381, 415)]):
        part = inside(points, W, H)
        a.mask(part, c("iron", 0))
        a.mask(part & ~shift(part, 0, 1), c("iron", 2))
        a.mask(part & ~shift(part, 1, 0), c("oxblood", 2))
    a.path([(378, 409), (388, 404), (398, 398)], c("iron", 1), t=2)
    a.path([(378, 408), (388, 403), (398, 397)], c("iron", 3))
    a.path([(321, 407), (317, 392), (312, 377)], c("iron", 0), t=2)
    a.path([(308, 386), (322, 383)], c("iron", 0))
    a.path([(404, 406), (400, 398), (392, 401)], c("iron", 1))
    for x, y, w in ((309, 412, 4), (317, 411, 5), (336, 404, 3)):
        lamps.rect(x, y, w, 2, c("fire", 3))
        lamps.rect(x, y, w, 1, c("fire", 4))
    lamps.rect(314, 432, 13, 3, c("fire", 1))
    lamps.rect(316, 432, 8, 2, c("fire", 3))
    for k, (fx, fy, size) in enumerate(FLAMES):
        lick = size + ((state + k) % 2) * 2 - ((state + k) % 4 == 2) * 2
        lean = -size * .5 - ((state + k) % 3)
        for tone, part in ((2, 1.0), (3, .72), (4, .46), (6, .2)):
            lamps.poly([(fx - size * part * .5, fy), (fx - size * part * .34, fy - lick * part * .6), (fx + lean * part, fy - lick * part * 1.45), (fx + size * part * .2, fy - lick * part * .55),
                        (fx + size * part * .5, fy)], c("fire", tone))
    for k, (dx, wide, tone) in enumerate(((290, 34, 3), (312, 22, 4), (276, 18, 2), (330, 40, 2), (300, 12, 3), (352, 16, 1), (318, 9, 2))):
        lamps.rect(dx + (state == k % 4) * 2, 442 + k * 2 + k // 3, wide, 1, c("fire", tone))
    for x, y in ((420, 434), (427, 437), (436, 433)):
        lamps.rect(x + state % 2, y, 2, 1, c("fire", 3))
        lamps.px(x + 1, y - 1 - (state + x) % 2, c("fire", 4))
    return a, lamps


PILOT = (432, 208)
DUSKED = [("ivory", 5, "ivory", 4), ("ivory", 4, "ivory", 3), ("ivory", 3, "ivory", 2), ("ivory", 2, "ivory", 1), ("slate", 4, "slate", 3), ("slate", 3, "slate", 2),
          ("oxblood", 5, "oxblood", 4), ("oxblood", 4, "oxblood", 3)]


def pilot():
    """KESTREL going out through the gate to them, as she is seen on the title."""
    k = 1.0
    heading, bank = title.FLEET["kestrel"][4:6]
    day, lamps = title.rendered("kestrel", k, (W, H), PILOT)
    hull = day.copy()
    pale = np.zeros((H, W), bool)
    for ramp, tone, to, step in DUSKED:
        here = (day == c(ramp, tone)).all(-1)
        hull[here] = c(to, step)
        pale |= here & (ramp == "ivory")
    solid = hull[..., 3] > 0
    hull[solid & ~shift(solid, -1, -1) & pale] = c("dawn", 5)
    back = np.array([-np.sin(np.radians(heading)), np.cos(np.radians(heading)) * np.cos(hero.LEAN)])
    back /= np.linalg.norm(back)
    side = np.array([-back[1], back[0]])
    flames = []
    for length, width in ((1.0, 1.0), (1.25, .9), (.8, 1.1), (1.1, 1.0)):
        g = Art(W, H)
        for p in title.NOZZLES["kestrel"]:
            x, y = hero.point(p, k, PILOT, heading, bank)
            for reach, half, colour in ((11 * k * length, 2.2 * k * width, c("fire", 2)), (8 * k * length, 1.6 * k * width, c("fire", 4)), (4 * k * length, .9 * k * width, c("fire", 6))):
                g.poly([tuple(np.array([x, y]) + side * half), tuple(np.array([x, y]) + back * reach), tuple(np.array([x, y]) - side * half),
                        tuple(np.array([x, y]) - back * half * .6)], colour)
        g.a[hull[..., 3] > 0] = 0
        g.blit(lamps)
        flames.append(g.a)
    return hull, flames


def bolt():
    a = Art(W, H)
    main = [(676, 168), (671, 190), (679, 207), (669, 228), (674, 246), (670, 268)]
    a.path(main, c("dawn", 6), t=3)
    a.path([(669, 228), (661, 238), (659, 250)], c("dawn", 6), t=2)
    a.path(main, c("fire", 6))
    a.a[YY <= MID_EDGE[None, :]] = 0
    return a


def build():
    quiet, base = sky()
    lit, flashed = sky(STRIKE)
    changed = (flashed != base) & (flashed >= 0)
    ships, lamps = fleet()
    stone = gate()
    hull, flames = pilot()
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
        g.a[(stone.a[..., 3] > 0) | (hulk.a[..., 3] > 0)] = 0
        g.blit(fire)
        g.blit(flames[k % 4])
        glows.append(g.a)
        hulks.append(hulk.a)
    stone.a[hulks[0][..., 3] > 0] = 0
    layers = [("sky", [quiet.a] * frames), ("fleet", [ships.a] * frames), ("sea", [sea(k % 4).a for k in range(frames)]), ("wreck", hulks), ("flight", [hull] * frames),
              ("gate", [stone.a] * frames), ("glow", glows)]
    ase.write(ART / "title/interlude.aseprite", (W, H), layers, [220, 220, 220, 220, 60, 110], [("sea", 0, 3), ("strike", 4, 5)],
              [("horizon", [(0, 0, HORIZON, W, 1)], None, None), ("wide_view", [(0, 40, 0, 800, 450)], None, None), ("phone_view", [(0, 330, 0, 270, 480)], None, None)],
              SWATCHES)
