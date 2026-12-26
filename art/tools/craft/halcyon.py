"""HALCYON: an ivory bird seen from behind and above, gliding away over the cloud. Enamel plates over an iron truss,
and inside the truss the metal it casts its squadrons from, running in channels from the spine to every feather."""
import numpy as np
from scipy import ndimage

import forge
from forge import Model

from craft import navy, skyforge as sky

SIZE = (244, 140)
PIVOT = (122, 72)
W, H = SIZE
YY, XX = np.mgrid[0:H, 0:W]
REST = (XX + .5 - PIVOT[0], YY + .5 - PIVOT[1])
RX, RY = REST
POSE = None
POSES = (-1, 0, 1)
WRIST, REACH, SWEEP, SQUEEZE = 70.0, 50.0, 4.5, .05
CACHE = {}
STATES = ("intact", "hurt", "ruin")
LAYERS = ["hull", "damage", "canopy", "guns", "markings", "glow"]

FEATHER, FIRST, LAST, ROOTS = 7, 16, 72, -3
BAY_FROM = 51
BAYS = {"west": (-61.5, 4), "mid": (0, 21), "east": (61.5, 4)}
FINGERS = [((90, -27), (120, 10), 5.0), ((86, -20), (116, 24), 4.4), ((82, -15), (108, 34), 4.2), ((77, -11), (99, 38), 4.0), ((72, -8), (89, 35), 3.8)]
TAIL = [((-9, 34), (-20, 51), 4.6), ((-5, 35), (-10, 59), 4.4), ((0, 36), (0, 64), 4.4), ((5, 35), (10, 59), 4.4), ((9, 34), (20, 51), 4.6)]
LEAD = [(9, -31), (22, -32), (44, -38), (64, -41), (84, -37), (94, -31)]
SPAR = [(12, -22), (44, -27), (64, -29), (84, -26)]
TRAIL = [(14, 24), (24, 14), (40, 9), (60, 12), (78, 22)]
FOLD = [(14, -6), (44, -11), (72, -4)]
HUB = (82, -21)
TONE = {"hand": {-1: 5, 1: 3}, "arm": {-1: 4, 1: 5}, "rear": {-1: 3, 1: 4}, "band": {-1: 5, 1: 4}}

HOLES = {
    "hurt": [
        [(-51, 40), (-51, -7), (-46, -13), (-41, -9), (-35, -21), (-29, -15), (-22, -19), (-16, -9), (-16, 40)],
        [(65, -33), (72, -38), (84, -38), (97, -30), (95, -12), (77, -1), (66, -9), (63, -22)],
        [(-11, -22), (-4, -28), (2, -22), (5, -12), (12, -9), (13, -2), (11, 6), (3, 9), (-4, 6), (-10, 8), (-13, -6)],
    ],
    "ruin": [
        [(-51, 40), (-51, -14), (-45, -22), (-38, -19), (-30, -24), (-22, -20), (-16, -22), (-16, 40)],
        [(-112, 40), (-72, 40), (-72, -8), (-66, -20), (-70, -27), (-80, -24), (-88, -29), (-95, -22), (-100, -12)],
        [(-42, -40), (-28, -36), (-26, -29), (-33, -27), (-40, -30)],
        [(-70, -42), (-58, -42), (-57, -33), (-64, -30), (-69, -32)],
        [(30, 40), (30, -8), (34, -18), (30, -25), (38, -24), (47, -27), (51, -20), (51, 40)],
        [(72, 40), (72, -6), (66, -14), (64, -27), (70, -30), (80, -35), (90, -33), (96, -27), (124, 10), (124, 40)],
        [(24, -34), (30, -36), (46, -40), (58, -41), (56, -31), (40, -28), (26, -26)],
        [(17, 40), (17, 0), (21, -5), (25, -1), (30, -6), (30, 40)],
        [(-13, -22), (-6, -26), (2, -22), (12, -27), (15, -10), (15, 9), (4, 11), (-6, 9), (-12, 10), (-10, -6)],
    ],
}
SNAPPED = {
    "hurt": {("east", 1): .34, ("east", 2): .2, ("east", 3): 0, ("east", 4): 0, ("tail", 3): .45, ("tail", 4): 0},
    "ruin": {("east", 0): .62, ("east", 1): .2, ("east", 2): .5, ("east", 3): 0, ("east", 4): 0, ("west", 1): .4, ("west", 2): .45, ("west", 3): 0,
             ("west", 4): .25, ("tail", 0): .3, ("tail", 3): .2, ("tail", 4): 0},
}


def model():
    return Model()


def pose(forward=None, back=None, key=None):
    """Draw everything after this in another attitude: forward takes a point of the resting bird to where it now is,
    back takes the whole pixel grid to where it came from."""
    global RX, RY, POSE
    POSE = (forward, key) if forward else None
    RX, RY = back(*REST) if back else REST


def flex(k):
    """The hands of a gliding bird are never still: k = -1 carries the primaries forward, 1 sweeps them back and in."""
    scale = 1 - SQUEEZE * max(k, 0)

    def forward(x, y):
        ax = abs(x)
        if ax <= WRIST or not k:
            return x, y
        return np.sign(x) * (WRIST + (ax - WRIST) * scale), y + k * SWEEP * ((ax - WRIST) / REACH) ** 1.5

    def back(x, y):
        ax = np.abs(x)
        rest = WRIST + (ax - WRIST) / scale
        out = ax > WRIST
        return np.where(out, np.sign(x) * rest, x), np.where(out, y - k * SWEEP * (np.clip(rest - WRIST, 0, None) / REACH) ** 1.5, y)
    pose(forward, back, ("flex", k)) if k else pose()


def turn(side, degrees, narrow, pitch=1.0):
    """A wing torn off and falling: swung back about its root and seen more and more edge on."""
    a = np.radians(degrees) * side
    c, sn = np.cos(a), np.sin(a)
    rx, ry = 14 * side, -10

    def forward(x, y):
        dx, dy = (x - rx) * narrow, (y - ry) * pitch
        return rx + dx * c - dy * sn, ry + dx * sn + dy * c

    def back(x, y):
        dx, dy = x - rx, y - ry
        return rx + (dx * c + dy * sn) / narrow, ry + (-dx * sn + dy * c) / pitch
    pose(forward, back, ("turn", side, degrees, narrow, pitch))


def mask(points):
    return forge.inside(np.array(points, float), RX, RY)


def flip(points, side):
    return [(x * side, y) for x, y in points]


def at(x, y):
    if POSE:
        x, y = POSE[0](x, y)
    return int(np.floor(PIVOT[0] + x)), int(np.floor(PIVOT[1] + y))


def along(points, x):
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        if x0 <= x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return points[0][1] if x < points[0][0] else points[-1][1]


def noise(x, y, seed=0):
    v = np.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453
    return v - np.floor(v)


def quill(base, tip, half, side=1, taper=.62, point=5.0, cut=1.0):
    """A feather plate: wide at the root, a short bevel to its point; cut < 1 snaps it off square."""
    (bx, by), (tx, ty) = base, tip
    d = np.array([tx - bx, ty - by], float)
    n = np.linalg.norm(d)
    d /= n
    across = np.array([-d[1], d[0]])
    root = np.array([bx, by])
    if cut < 1:
        end = root + d * n * cut
        out = [root - across * half, end - across * half * .9 - d * 2, end + across * half * .2, end + across * half * .95 - d * 3, root + across * half]
    else:
        neck = np.array([tx, ty]) - d * point
        out = [root - across * half, neck - across * half * taper, np.array([tx, ty]), neck + across * half * taper, root + across * half]
    return [(float(x) * side, float(y)) for x, y in out]


def body():
    right = [(0, -68), (1.5, -62), (5, -56), (5, -53), (3, -50), (3.5, -43), (5.5, -37), (9, -31), (13, -24), (14, -8), (15.5, 10), (15.5, 27), (13, 36)]
    return right + [(-x, y) for x, y in reversed(right)]


def arm(side):
    return flip(LEAD + [(92, -14), (74, -3), (78, 26), (14, 26), (14, -8), (13, -24)], side)


def feather_end(x):
    """Where the secondary over this column stops: each plate slants to its outer corner, so the trailing edge is a saw."""
    edge = FIRST + (x - FIRST) // FEATHER * FEATHER
    return along(TRAIL, edge + FEATHER / 2) + (x - edge) * .45


def plan():
    """Every plate of the skin as (name, mask, tone): painted in order, so later plates lie over earlier ones."""
    out = []
    for side, name in ((-1, "west"), (1, "east")):
        whole = mask(arm(side))
        x = RX * side
        feathers = whole & (x >= FIRST) & (x < LAST)
        ends = np.vectorize(feather_end)(np.clip(x, FIRST, LAST - .01))
        whole &= ~(feathers & (RY > ends + .5)) & ~((x >= LAST) & (RY > -3 + (x - LAST) * 0)) | mask(flip([(64, -41), (84, -37), (94, -31), (92, -14), (74, -3), (66, -10), (64, -29)], side))
        whole &= ~((x < FIRST) & (RY > 22))
        fold = np.vectorize(lambda v: along(FOLD, v))(np.clip(x, 14, 72))
        spar = np.vectorize(lambda v: along(SPAR, v))(np.clip(x, 12, 84))
        out.append((name + " arm", whole & (RY <= fold), TONE["arm"][side]))
        out.append((name + " rear", whole & (RY > fold), TONE["rear"][side]))
        out.append((name + " band", whole & (RY < spar), TONE["band"][side]))
        for n, (base, tip, half) in reversed(list(enumerate(FINGERS))):
            out.append((f"{name} finger {n}", (base, tip, half, side), TONE["hand"][side]))
        out.append((name + " palm", mask(flip([(64, -41), (84, -37), (94, -31), (92, -14), (74, -3), (66, -10), (64, -29)], side)), TONE["hand"][side]))
    for n, (base, tip, half) in enumerate(TAIL):
        out.append((f"tail {n}", (base, tip, half, 1), (5, 4, 4, 3, 3)[n]))
    spine = mask(body())
    out.append(("flank west", spine & (RX < 0), 5))
    out.append(("flank east", spine & (RX >= 0), 3))
    return out


def edged(lv, plate, tone, lit=None, shade=None):
    """Lay one plate with its own rim: the side toward the light a step up, the side away two down."""
    lv[plate] = tone
    up = plate & ~(np.roll(plate, 1, 1) & np.roll(plate, 1, 0))
    down = plate & ~(np.roll(plate, -1, 1) & np.roll(plate, -1, 0))
    lv[up & ~down] = min(5, tone + 1) if lit is None else lit
    lv[down] = max(2, tone - 2) if shade is None else shade


def well(name):
    """Where a bay's shutters ride: three feathers of a wing, three plates of the back."""
    x, y = BAYS[name]
    if name == "mid":
        return mask([(-10.5, y - 9), (10.5, y - 9), (10.5, y + 10), (-10.5, y + 10)])
    side = 1 if x > 0 else -1
    return mask(flip([(BAY_FROM, y - 10), (BAY_FROM + 21, y - 10), (BAY_FROM + 21, 40), (BAY_FROM, 40)], side))


def skin(state="intact"):
    """The enamel still on the frame: big quiet planes, each folded a different way to the light, seams only where plates end."""
    key = ("skin", state, POSE and POSE[1])
    if key not in CACHE:
        CACHE[key] = paint_skin(state)
    return CACHE[key].copy()


def paint_skin(state):
    lv = np.full((H, W), -1)
    snapped = SNAPPED.get(state, {})
    for name, plate, tone in plan():
        if isinstance(plate, tuple):
            base, tip, half, side = plate
            group, n = name.split(" finger ") if "finger" in name else name.split(" ")
            cut = snapped.get((group, int(n)), 1.0)
            if cut <= 0:
                continue
            edged(lv, mask(quill(base, tip, half, side, cut=cut)), tone)
        elif "palm" in name:
            edged(lv, plate, tone, shade=tone)
        else:
            lv[plate] = tone
    for side in (-1, 1):
        x = RX * side
        rear = TONE["rear"][side]
        inside = (lv >= 0) & (x >= FIRST) & (x < LAST) & mask(arm(side))
        k = (x - FIRST) // FEATHER
        edge = FIRST + k * FEATHER
        scale = np.abs((x - FIRST) % (FEATHER * 2) - FEATHER)
        lip = ROOTS - 6 + scale * .6
        ends = np.vectorize(feather_end)(np.clip(x, FIRST, LAST - .01))
        lv[inside & (RY >= lip) & (RY < lip + 1)] = rear - 1
        seam = (x - edge >= FEATHER - 1) if side > 0 else (x - edge < 1)
        lv[inside & seam & (RY > ROOTS + 1)] = rear - 1
        lv[inside & seam & (RY > ends - 8)] = max(2, rear - 2)
        lv[inside & ~seam & (RY > ends - 1.5)] = max(2, rear - 1)
        spar = np.vectorize(lambda v: along(SPAR, v))(np.clip(x, 12, 84))
        ridge = (lv >= 0) & mask(arm(side)) & (x < 66) & (RY >= spar) & (RY < spar + 1)
        lv[ridge] = 5 if side < 0 else 3
        shadow = (lv >= 0) & mask(arm(side)) & (x < 19 + (RY + 24) * .12) & (RY > -24) if side > 0 else np.zeros((H, W), bool)
        lv[shadow & (lv > 3)] -= 1
    for side in (-1, 1):
        edged(lv, mask(flip([(11, -27), (27, -30), (22, -13), (13, -9)], side)), 5 if side < 0 else 4, shade=3)
    spine = mask(body())
    for y0 in (-22, -12, -2):
        chevron = spine & (RY >= y0 + np.abs(RX) * .6) & (RY < y0 + np.abs(RX) * .6 + 1) & (np.abs(RX) > 1)
        lv[chevron & (RX < 0)] = 4
        lv[chevron & (RX >= 0)] = 2
    lv[spine & (np.abs(RX) < 1) & (RY > -36) & (RY < 34) & (RX < 0)] = 5
    lv[spine & (RX >= 0) & (RX < 1) & (RY > -36) & (RY < 34)] = 4
    lv[spine & (RY < -62)] = 3
    lv[spine & (RY < -65)] = 2
    mid = well("mid")
    for edge in (-3.5, 3.5):
        lv[mid & (np.abs(RX - edge) < .5)] = 4 if edge < 0 else 2
    lv[mid & (RY > BAYS["mid"][1] + 9)] = np.maximum(2, lv[mid & (RY > BAYS["mid"][1] + 9)] - 1)
    for name in BAYS:
        top = well(name) & ~np.roll(well(name), 1, 0) & (lv >= 0)
        lv[top] = np.maximum(2, lv[top] - 1)
    return lv


def rims(lv):
    """The upper-left edge of whatever enamel is left catches the light; its lower-right edge is in its own shade."""
    solid = lv >= 0
    up = solid & ~(np.roll(solid, 1, 1) & np.roll(solid, 1, 0))
    down = solid & ~(np.roll(solid, -1, 1) & np.roll(solid, -1, 0))
    lv[up & ~down & (lv < 5)] += 1
    lv[down & ~up] = np.minimum(lv[down & ~up], 2)


def put(iron, a, b, key, only=None):
    for x, y in navy.line(at(*a), at(*b)):
        if 0 <= x < W and 0 <= y < H and (only is None or only[y, x]):
            iron[y, x] = key


def truss():
    """What the enamel hides: ribs and spars in soot iron, and the channels the metal runs in. Returns the iron and,
    for every channel pixel, how far the metal has come from the spine."""
    key = ("truss", POSE and POSE[1])
    if key not in CACHE:
        CACHE[key] = build_truss()
    return CACHE[key][0].copy(), CACHE[key][1].copy()


def build_truss():
    iron = np.full((H, W), "", object)
    run = np.full((H, W), -1.0)
    whole = skin() != -1
    inner = ndimage.binary_erosion(whole)
    spine = mask(body())
    for side in (-1, 1):
        wing = mask(arm(side)) & inner
        x = RX * side
        cell = np.floor((x - 19) / 6) * 3 + (RY > np.vectorize(lambda v: along(FOLD, v))(np.clip(x, 14, 72))) + (RY > np.vectorize(lambda v: along(SPAR, v))(np.clip(x, 12, 84)))
        open_cell = noise(cell, side * 7.0, 11) > .58
        iron[wing & ~open_cell] = "a"
        iron[wing & ~open_cell & (noise(cell, 3.0, 2) > .5)] = "b"
        for n, (base, tip, half) in enumerate(FINGERS):
            d = np.array([tip[0] - base[0], tip[1] - base[1]], float)
            d /= np.linalg.norm(d)
            u = (x - base[0]) * d[0] + (RY - base[1]) * d[1]
            burnt = (.96, .7, .86, .52, .74)[n] if side > 0 else (.9, .8, .58, .95, .66)[n]
            blade = mask(quill(base, tip, half - 1.7, side, cut=burnt)) & inner
            iron[blade] = "a"
            iron[blade & ~ndimage.binary_erosion(blade) & (u > 8)] = "b"

        def p(x, y):
            return (x * side - (.5 if side < 0 else 0), y)
        for k, x in enumerate(range(19, 92, 6)):
            top = along(LEAD, x) + 2
            mid = along(SPAR, min(x, 84)) + 3
            fold = along(FOLD, min(x, 72))
            end = feather_end(x) - 2 if x < LAST else -4 - (x - LAST) * .5
            put(iron, p(x, top), p(x, end), "i", wing)
            if x < 66:
                a, b = (mid, fold) if k % 2 else (fold, mid)
                put(iron, p(x, a), p(x + 6, b), "h", wing)
        for x in range(FIRST, LAST, FEATHER):
            put(iron, p(x + 4.5, along(FOLD, x + 3.5)), p(x + 4.5, feather_end(x + 3.5) - 1), "h", inner)
            for px, py in navy.line(at(*p(x + 3.5, along(FOLD, x + 3.5) + 2)), at(*p(x + 3.5, feather_end(x + 3.5) - 2))):
                if inner[py, px]:
                    iron[py, px] = "run"
                    run[py, px] = x + (py - PIVOT[1] + 30)
        for (x0, y0), (x1, y1) in zip(FOLD, FOLD[1:]):
            put(iron, p(x0, y0), p(x1, y1), "i", wing)
            put(iron, p(x0, y0 + 1), p(x1, y1 + 1), "g", wing)
        feed = [(4, -19), (12, -21), (44, -25), (64, -27), HUB]
        for (x0, y0), (x1, y1) in zip(feed, feed[1:]):
            put(iron, p(x0, y0 - 1), p(x1, y1 - 1), "j", inner)
            put(iron, p(x0, y0 + 2), p(x1, y1 + 2), "g", inner)
            for dy in (0, 1):
                for x, y in navy.line(at(*p(x0, y0 + dy)), at(*p(x1, y1 + dy))):
                    if inner[y, x]:
                        iron[y, x] = "run"
                        run[y, x] = abs(x - PIVOT[0])
        bx = BAYS["east"][0]
        for dx, key in ((-2, "i"), (1.2, "g")):
            put(iron, p(bx + dx, -25), p(bx + dx, -7), key, inner)
        for x, y in navy.line(at(*p(bx - .5, -25)), at(*p(bx - .5, -7))):
            iron[y, x] = "run"
            run[y, x] = bx + (y - PIVOT[1] + 27)
        for n, (base, tip, half) in enumerate(FINGERS):
            end = (HUB[0] + (tip[0] - HUB[0]) * .93, HUB[1] + (tip[1] - HUB[1]) * .93)
            put(iron, p(HUB[0], HUB[1] + 1), p(end[0], end[1] + 1), "h", inner)
            for x, y in navy.line(at(*p(*HUB)), at(*p(*end))):
                if inner[y, x]:
                    iron[y, x] = "run"
                    run[y, x] = HUB[0] + np.hypot(x - PIVOT[0] - HUB[0] * side, y - PIVOT[1] - HUB[1])
    floor = spine & inner & (RY > -34)
    iron[floor] = "a"
    iron[floor & (np.floor(RY) % 4 == 0)] = "b"
    iron[floor & (np.abs(RX) > 2.5) & (np.abs(RX) < 3.5)] = "i"
    for n, (base, tip, half) in enumerate(TAIL):
        d = np.array([tip[0] - base[0], tip[1] - base[1]], float)
        d /= np.linalg.norm(d)
        u = (RX - base[0]) * d[0] + (RY - base[1]) * d[1]
        blade = mask(quill(base, tip, half - 1.7, cut=(.8, .55, .9, .62, .75)[n])) & inner
        iron[blade] = "a"
        iron[blade & ~ndimage.binary_erosion(blade)] = "b"
        put(iron, (0, 33), (tip[0], tip[1] - 2), "i", inner)
    trough = floor & (np.abs(RX) < 2.5) & (RY > -30) & (RY < 33)
    iron[trough] = "run"
    run[trough] = (RY[trough] + 30) * .8
    tie = trough & (np.floor(RY) % 6 == 1)
    iron[tie] = "i"
    run[tie] = -1
    return iron, run


def dressed():
    """The whole bird as it leaves the yard, bay shutters and all."""
    lv = skin()
    rims(lv)
    return lv


def exposed(state):
    """The skin left in this state and the part of the frame that shows where it is gone."""
    lv = skin(state)
    whole = skin() != -1
    for hole in HOLES.get(state, []) + (HOLES["hurt"] if state == "ruin" else []):
        gone = mask(hole) & (lv >= 0)
        lv[gone] = -1
    bare = whole & (lv == -1)
    near = ndimage.binary_dilation(bare, iterations=3) & (lv >= 0)
    grain = (np.floor(RX), np.floor(RY))
    lv[near & (noise(*grain, 3) > .6) & (lv > 3)] -= 1
    near = ndimage.binary_dilation(bare, iterations=1) & (lv >= 0)
    lv[near & (noise(*grain, 5) > .5)] = 2
    rims(lv)
    for name in BAYS:
        lv[well(name) & whole] = -2
    return lv, bare


def lit(state):
    """One state in the present pose."""
    iron, run = truss()
    r = sky.blank(W, H)
    lv, bare = exposed(state)
    for y, x in zip(*np.nonzero(lv >= 0)):
        sky.paint(r, x, y, str(int(lv[y, x])))
    for y, x in zip(*np.nonzero(bare & (iron != ""))):
        if iron[y, x] == "run":
            mid = abs(RX[y, x])
            sky.paint(r, x, y, "P" if mid > 2.5 else "O" if mid > 1.5 else "Q" if (y // 2) % 3 else "P", "glow")
        else:
            sky.paint(r, x, y, iron[y, x], "damage")
    fittings(r, lv)
    return r


def frames():
    out = []
    for state in STATES:
        for k in POSES:
            flex(k)
            out.append(lit(state))
    pose()
    return out


def fittings(r, lv):
    """Where the crew are: the bridge in the back of the head, and the gun in the root of the tail."""
    for x, key in ((-4, "P"), (-3, "Q"), (1, "P"), (2, "O")):
        sky.paint(r, *at(x, -55), key, "glow")
    for x in (-2, -1, 0, 3):
        if x != 3:
            sky.paint(r, *at(x, -55), "h" if x else "1")
    for (x, y), key in {(-2, 36): "j", (-1, 36): "k", (0, 36): "j", (1, 36): "i", (-2, 37): "i", (-1, 37): "j", (0, 37): "i", (1, 37): "h",
                        (-1, 38): "g", (0, 38): "g", (-1, 39): "h", (0, 39): "g"}.items():
        sky.paint(r, *at(x, y), key, "guns")


def jobs(craft):
    import importlib
    parts = importlib.import_module("craft.halcyon_parts")

    def hull():
        craft("halcyon", "bosses", [100] * 9, [(n, k * 3, k * 3 + 2) for k, n in enumerate(STATES)], LAYERS, pivots=[("pivot", [(0, *PIVOT)])], colours=sky.COLOURS)

    out = {"halcyon": hull}
    for name, (size, pivot, durations, tags) in parts.SHEETS.items():
        def job(name=name, size=size, pivot=pivot, durations=durations, tags=tags):
            parts.PART, parts.SIZE = name, size
            craft("halcyon_parts", "bosses", durations, tags, LAYERS, name="halcyon_" + name, pivots=[("pivot", [(0, *pivot)])], colours=sky.COLOURS)
        out["halcyon_" + name] = job
    return out
