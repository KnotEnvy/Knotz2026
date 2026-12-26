"""The sea of sector 1: one surface, drawn.

All of the water carries one pattern of leaves, light on the windward side and shade under it, lying across the wind on a
slanted lattice that closes over a tile; the game lays it down the whole sea and lets it drift. Depth is a soft field of tone
under that pattern: channels and shoals set down by hand along the sector, in half steps of the water ramp, their edges broken
by the leaves themselves. On it stand a few sets of heavy swells, each a long soft shape a tone lighter above its crest and a
tone darker below. The shelf keeps its flat steps, pools of sand, a net of light and beds of weed and coral; the dawn lights
the leaves that face it; and foam is a threshold map of round clumps that the game thins out as it drains.
"""

import numpy as np
from scipy import ndimage

import aseio
from palette import ART

CUTS = (20, 90, 150, 186, 204, 228, 244)
DEEP = 2
STEPS = 20     # of the water ramp: step 2t + 1 is tone t, the steps between are half tones, step 0 lies under the darkest
CODES = {".": 0, "x": 1, "o": 2, "O": 3, "*": 4, "w": 5, "W": 6, "X": 7}
INK = np.array([(k * 30, 0, 0, 255 * (k > 0)) for k in range(8)], np.uint8)


def drawing(rows):
    return np.array([[CODES[c] for c in row] for row in rows])


def strip(*frames):
    wide = max(len(r) for f in frames for r in f)
    return [drawing([r.ljust(wide, ".") for r in f]) for f in frames]


WIND = (.35, .94)       # down the wind, one for the sector: crests lie across it, rising to the right


def wake(long, count=16):
    """Foam carried off down the wind from the foot of a rock: two strands that part as they go, scraps between them,
    sixteen frames to run four places on."""
    (ax, ay), pitch = WIND, long / 8
    frames = []
    for f in range(count):
        image = np.zeros((int(long * ay) + 12, int(long * ax) + 16), int)
        for k in range(8):
            for side in (-1, 0, 1):
                s = ((k + (.25, 0, .55)[side + 1]) * pitch + f * pitch / 4) % long
                if side == 0 and k % 2:
                    continue
                off = side * (1.5 + s * .17) + (0, .6, -.5, .3)[k % 4]
                x, y = int(round(7 + s * ax - off * ay)), int(round(4 + s * ay + off * ax))
                size = (4 if s < long * .25 else 3 if s < long * .5 else 2 if s < long * .8 else 1) + (k % 3 == 0)
                ink = 6 if s < long * .3 else 5 if s < long * .62 else 4
                image[y, x:x + size - (side == 0)] = ink if side else max(4, ink - 1)
                if ink == 6 and side:
                    image[y + 1, x + 1:x + size] = 5
        frames.append(image)
    return frames


# how a swell lives: (share of its length, of its light, of its shade, pixels down the wind, lip)
SWELL_LIFE = ((.55, .4, .5, 0, 0), (.82, .75, .8, 0, 0), (1, 1, 1, 0, 0), (1, 1, 1, 1, 1), (1, 1, 1, 2, 1), (1, .7, .9, 3, 2), (.9, 0, .7, 3, 0), (.7, 0, .35, 4, 0))


def swell(half, light, dark, lips):
    """A heavy swell: a long soft shape lying across the wind, its crest slanted and bowed, a tone lighter for `light`
    rows above the crest and a tone darker for `dark` rows below, a lip of light breaking along `lips`. Eight frames: it
    gathers, stands, rolls a few pixels down the wind, loses its light and sinks."""
    frames = []
    w, h = half * 2 + 10, int(half * .68) + light + dark + 14
    y, x = np.mgrid[0:h, 0:w].astype(float)
    for long, lit, shade, travel, lip in SWELL_LIFE:
        u = x - (half + 3 + round(travel * WIND[0]))
        reach = half * long
        crest = (int(half * .34) + light + 5 + travel) - u * .34 + (u / half) ** 2 * 3.4 + np.sin(u / 6.5 + half) * 1.1
        full = np.clip(1 - (np.abs(u) / reach) ** 2.6, 0, 1)
        v, on = y - np.round(crest), full > .05
        up, down = np.round(light * lit * full ** .7), np.round(dark * shade * full ** .5)
        image = np.zeros((h, w), int)
        image[on & (v >= 0) & (v < down)] = 7
        image[on & (v >= 0) & (v < np.round(down * .6))] = 1
        image[on & (v >= -up) & (v < 0)] = 2
        if lip:
            for k, (a, b) in enumerate(lips):
                if lip == 2:
                    a, b = a + 1 + k, b - 2
                image[on & (u >= a) & (u < b) & (v == -up) & (up > 0)] = 3
        frames.append(image)
    return frames


HEAVY_MS = [300, 300, 640, 640, 640, 420, 360, 300]
SWELL_MS = [240, 240, 520, 520, 520, 340, 280, 240]
BREAK_MS = [200, 170, 150, 170, 220, 300, 340, 300]

MARKS = {
    # the heavy swells and the lesser ones that stand with them
    "h0": (swell(36, 5, 7, ((-20, -5), (3, 17))), HEAVY_MS),
    "h1": (swell(30, 5, 6, ((-13, 2), (9, 19))), HEAVY_MS),
    "h2": (swell(26, 4, 6, ((-8, 8),)), HEAVY_MS),
    "m0": (swell(20, 4, 5, ((-6, 6),)), SWELL_MS),
    "m1": (swell(16, 3, 4, ()), SWELL_MS),
    "m2": (swell(13, 3, 4, ()), SWELL_MS),
    # breakers on the weather face of a reef: the swell gathers, bursts into round clumps of white and drains in pieces
    "b0": (strip(
        ["", "...oooooooo.....", "..xxxxxxxxxx...."],
        ["", "..ooooOOOOoo....", ".xxxxxxxxxxxx...", "...xxxxxxxx....."],
        ["....*ww*........", "..o*wWWw*woo....", ".xxxwwwwwwxxx...", "...xxxxxxxx....."],
        ["...*www*..*w*...", "..wWWWWWw*wWWw..", ".*WWWWWWWWWWWW*.", "..wWWWWWwwWWWw..", "...*ww*x.*ww*...", ".....xxxxxx....."],
        ["...*ww*....w*...", "..wWWWw*..wWWw..", ".*WWWw*.*wWWWW*.", "..wWWw*..*wWWw..", "...*w*.....w*..."],
        ["...ww......*....", "..wWWw*..*wWw...", "..*WW*.ww.*W*...", "...**.wWWw......", "......*ww*......"],
        ["", "...ww.....*w....", "..*Ww*..w..*....", "......*Ww*......"],
        ["", "...*.......*....", ".......w*......."]), BREAK_MS),
    "b1": (strip(
        ["", "..oooo...", ".xxxxxx.."],
        ["", ".ooOOoo..", "xxxxxxxx.", "..xxxx..."],
        ["...ww....", ".*wWWw*..", "xxwwwwxx.", "..xxxx..."],
        ["..*ww*...", ".wWWWWw..", "*WWWWWW*.", ".wWWWWw*.", "..*ww*x..", "...xx...."],
        ["..*ww*...", ".wWWWw*..", "*WWWWw*..", ".wWWw*.w.", "..*w*...."],
        ["..ww.....", ".wWWw.*w.", ".*ww*.wW*", "...*..*w.", "..ww....."],
        ["", "..ww...*.", ".*Ww..ww.", "..*......"],
        ["", "..*....*.", "...w....."]), BREAK_MS),
    "b2": (strip(
        ["", "....oooooooooooooo........", "..xxxxxxxxxxxxxxxxxx......"],
        ["", "...ooooooOOOOOOOoooo......", ".xxxxxxxxxxxxxxxxxxxxx....", "....xxxxxxxxxxxxxx........"],
        ["....*ww*.....*ww*.........", "..oo*WWw*www*wWWw*oo......", ".xxxxwwwwwwwwwwwwxxxxx....", "....xxxxxxxxxxxxxx........"],
        ["...*www*...*www*..*w*.....", "..wWWWWWw*wWWWWWw*WWw*....", ".*WWWWWWWWWWWWWWWWWWWW*...", "..wWWWWWWwWWWWWWwwWWWw....", "...*www*x.*www*xx*ww*.....",
         ".....xxxxxxxxxxxxxx......."],
        ["...*ww*.....*ww*...w*.....", "..wWWWw*..*wWWWw*.wWWw....", ".*WWWw*..*wWWWWw*.wWW*....", "..wWWw*.w..wWWw*..*w*.....", "...*w*......*w*..........."],
        ["...ww........ww....*......", "..wWWw*.....wWWw*.wWw.....", "..*WW*.*ww*.*WW*..*W*.....", "...**..wWWw..**...........", ".......*ww*..............."],
        ["", "...ww........*w...........", "..*Ww*..ww...wW*...w......", ".......*Ww*..............."],
        ["", "...*..........*...........", "........w*................"]), BREAK_MS),
    # foam carried off from the foot of a stack
    "w0": (wake(34), [125] * 16),
    "w1": (wake(20), [125] * 16),
}
KINDS = list(MARKS)
PERIOD = {"h": 4.4, "m": 4.4, "b": 2.5, "w": 2.0}
SIZE = (88, 50)


def boxed(image):
    out = np.zeros(SIZE[::-1], image.dtype)
    out[:image.shape[0], :image.shape[1]] = image
    return out


def footprint(kind):
    """Everything a mark ever inks, in the sprite's own box."""
    return np.any([boxed(f) > 0 for f in MARKS[kind][0]], 0)


FOOT = {k: footprint(k) for k in KINDS}


def write_marks():
    frames, durations, tags = [], [], []
    for kind in KINDS:
        drawn, ms = MARKS[kind]
        tags.append((kind, len(frames), len(frames) + len(drawn) - 1))
        frames += [INK[boxed(f)] for f in drawn]
        durations += ms
    aseio.write(ART / "world/sea_marks.aseprite", SIZE, [("marks", frames)], durations, tags, [("pivot", [(0, 0, 0)])])


def disc(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r + r * .5


def cells(size, centres, frame, count, sway=(1.5, 1.1)):
    """Rounded cells round hand-placed centres, each centre on a small round of its own: who owns a pixel, who is next,
    how far it is from the wall between them, and how far from its own centre."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w] + .5
    d = []
    for cx, cy, turn in centres:
        a = (frame + turn) / count * 2 * np.pi
        px, py = cx + sway[0] * np.cos(a), cy + sway[1] * np.sin(a)
        d.append(np.hypot((x - px + w / 2) % w - w / 2, ((y - py + h / 2) % h - h / 2) * 1.35))
    d = np.array(d)
    order = np.argsort(d, 0)
    near, far = np.take_along_axis(d, order[:1], 0)[0], np.take_along_axis(d, order[1:2], 0)[0]
    return order[0], order[1], far - near, near


# the net of light on the sand
NET = 64
NET_INK = np.array([(0, 0, 0, 0), (0, 128, 0, 255), (0, 255, 0, 255)], np.uint8)
NET_CELLS = [(5, 4, 0), (21, 7, 3), (38, 3, 5), (54, 9, 1), (12, 17, 6), (30, 19, 2), (46, 21, 7), (61, 24, 4), (3, 30, 5), (20, 32, 1), (37, 35, 0), (53, 37, 3),
             (10, 45, 2), (27, 48, 6), (44, 50, 4), (59, 52, 7), (4, 58, 3), (19, 60, 0), (35, 62, 5), (50, 61, 2)]


def net_frames(count=8):
    """The light runs in the gaps between the cells, thick where three meet; two walls in three are left out."""
    frames = []
    for f in range(count):
        who, next_, gap, _ = cells((NET, NET), NET_CELLS, f, count)
        joined = (who + next_) % 9 < 6
        wall = (gap < 1.5) & ~joined
        inside = np.zeros((NET, NET), bool)
        for k in range(len(NET_CELLS)):
            inside |= ndimage.binary_opening(np.tile((who == k) & ~wall, (3, 3)), disc(2))[NET:2 * NET, NET:2 * NET]
        line = ~inside & ~(joined & (gap < 1.5))
        thin = line & (ndimage.convolve(line.astype(int), np.ones((3, 3), int), mode="wrap") <= 6)
        frames.append(np.where(line, 1 + ~thin, 0))
    return frames


def write_net():
    aseio.write(ART / "world/sea_net.aseprite", (NET, NET), [("net", [NET_INK[f] for f in net_frames()])], [125] * 8, [("net", 0, 7)], [("pivot", [(0, 0, 0)])])


# foam: round clumps. Each pixel says how thick the foam must lie before it shows there: thin foam is a few dots at the
# hearts of the clumps, thicker foam rounds them out, and only a sheet of it closes the seams between them
LACE = 64
LACE_CELLS = [(4 + 8 * i + (j * 5 + i * 3) % 7 - 3, 4.5 + 9.14 * j + (i * 7 + j * 2) % 5 - 2, (i * 3 + j * 5) % 8) for j in range(7) for i in range(8)
              if (i * 3 + j * 5 + i * j % 3) % 5 not in (0, 3)]
LACE_LEVELS = (31, 77, 128, 168, 209)


def lace_frames(count=8):
    frames = []
    for f in range(count):
        who, _, gap, near = cells((LACE, LACE), LACE_CELLS, f, count, (.9, .7))
        near = near / (2.3 + (who * 5 % 4) * .55)
        level = np.where(near < .45, 0, np.where(near < .8, 1, np.where((near < 1.15) & (gap >= .8), 2, np.where(gap >= 1.2, 3, 4))))
        value = np.array(LACE_LEVELS)[level]
        frames.append(np.dstack([value, value * 0, value * 0, value * 0 + 255]).astype(np.uint8))
    return frames


def write_lace():
    aseio.write(ART / "world/sea_lace.aseprite", (LACE, LACE), [("lace", lace_frames())], [125] * 8, [("lace", 0, 7)], [("pivot", [(0, 0, 0)])])


# the leaves: every crest of the pattern as runs of pixels, each run a row higher than the last (a row lower where the
# run is negative), with how thick its light and its shade lie: the left end steep, the top flat, like an arch seen
# from the windward side
LEAF = (128, 96)
ROW, NEXT = (16, -6), (8, 5)            # along a row of crests; to the next row down the wind
LEAVES = (
    ((1, 2, 3, 4, 5), 2, 3), ((2, 3, 4, 4), 2, 2), ((1, 2, 2, 4, 5, -2), 3, 2), ((2, 3, 5), 2, 2), ((1, 1, 2, 3, 5, 6), 3, 3), ((2, 4, 6), 2, 3),
    ((1, 2, 3, 4, -1), 2, 2), ((1, 2, 3, 3, 5, -2), 2, 3), ((3, 4, 5), 1, 2), ((1, 3, 4, 6), 2, 2), ((2, 2, 3), 1, 1), ((1, 2, 4), 2, 1),
    ((1, 2, 2, 3, 4, 6, -2), 3, 3), ((1, 2, 3, 4, 5, 6, 5, -3), 3, 3), ((2, 3, 4, 5, 5, 6), 2, 3),
)
FLECKS = (((2, 3), 1, 0), ((3,), 1, 0), ((2, 2), 0, 1), ((1, 2), 1, 0), ((3, 2), 0, 1), ((2,), 1, 0))
NUDGE_X = (0, 3, -2, 1, -3, 0, 2, -1, 3, -3, 1)
NUDGE_Y = (0, 2, -1, 0, 1, -2, 1)
CALM = ((30, 20, 14, 7), (94, 62, 16, 8), (60, 86, 11, 6))      # open water: x, y, half width, half height
# how a leaf lives: (light added, pixels slid down the wind, parted, shade added)
LEAF_LIFE = ((-1, 0, False, 1), (0, 0, False, 0), (0, 1, False, -1), (-1, 1, True, 0))
LEAF_MS = 90


def leaf_points():
    """Where the leaves lie on the tile: (x, y, a number of its own). The lattice closes over the tile; the rows are
    drawn closer here and wider there, and a few patches are left open."""
    w, h = LEAF
    found = {}
    for i in range(-12, 24):
        for j in range(-12, 30):
            x, y = i * ROW[0] + j * NEXT[0], i * ROW[1] + j * NEXT[1]
            if 0 <= x < w and 0 <= y < h:
                found[(x, y)] = (x * 7 + y * 13 + (x * y) % 11) % 97
    out = []
    for (x, y), k in sorted(found.items()):
        px = x + NUDGE_X[k % len(NUDGE_X)] + int(round(3 * np.sin(2 * np.pi * y / h + 2.1)))
        py = y + NUDGE_Y[k % len(NUDGE_Y)] + int(round(2.2 * np.sin(2 * np.pi * x / w + 1.3) + 2.8 * np.sin(4 * np.pi * y / h + .4)))
        away = lambda cx, cy, rx, ry: (((px - cx + w / 2) % w - w / 2) / rx) ** 2 + (((py - cy + h / 2) % h - h / 2) / ry) ** 2
        if k % 11 != 5 and all(away(*calm) >= 1 for calm in CALM):
            out.append((px % w, py % h, k))
    return [(x + MENDED[x, y][0], y + MENDED[x, y][1], k) if (x, y) in MENDED else (x, y, k) for x, y, k in out if MENDED.get((x, y), 0) is not None]


def leaf(runs, light, shade, slide=0, part=False):
    """Pixels of one leaf round its heart: (dx, dy, value), value 1 light, -1 shade."""
    cols, level = [], 0
    for k, run in enumerate(runs):
        level += (k > 0) * (-1 if run > 0 else 1)
        cols += [level] * abs(run)
    n = len(cols)
    cx, cy = n // 2, cols[n // 2]
    out = {}
    for c, at in enumerate(cols):
        full = np.sin(np.pi * (c + .5) / n) ** .8
        tl = 0 if light <= 0 else max(1, int(round(light * full)))
        td = 0 if shade <= 0 else int(round(shade * full + .2))
        if part and n // 2 - 1 <= c <= n // 2:
            tl = 0
        for k in range(td):
            out.setdefault((c + 2 - cx, at + 1 + k - cy), -1)
        for k in range(tl):
            out[(c + slide - cx, at - k - cy + (slide > 0) * (c > n // 2))] = 1
    return [(dx, dy, v) for (dx, dy), v in out.items()]


CREEP = (1, 2)      # how far the whole pattern goes down the wind in one turn of its loop
# corrections by hand, after looking at the tile at seven times its size: the leaf standing at (x, y) is taken out, or moved
MENDED = {(84, 21): None, (72, 24): (0, 2), (25, 78): (-2, 1)}


def crept(x, y, k, f, flecks=False):
    """Where a leaf stands in a frame, and how it lives there. It goes down the wind as an inchworm does: the light slides
    ahead, the body follows, half of the way at each of two beats. The beat depends on where the leaf lies down the
    wind, so the steps pass over the water in bands, a quarter of the leaves at a time, and the sea never steps all at once."""
    beat = int((x * WIND[0] + y * WIND[1]) / 4.5 + k % (5 if flecks else 3))
    first, second = -beat % 16, (8 - beat) % 16
    return x + (f >= first), y + (f >= first) + (f >= second), ((f + beat) // 4) % 4


def leaf_frames(count=16):
    """The pattern through its loop, as -1, 0, 1, and for every pixel the way to the heart of the leaf it lies with and
    that leaf's rank, 1 to 6."""
    w, h = LEAF
    yy, xx = np.mgrid[0:h, 0:w]
    ux, uy = np.array(ROW) / np.hypot(*ROW)
    frames, points = [], leaf_points()
    for f in range(count):
        image = np.zeros((h, w), int)
        best, off, rank = np.full((h, w), 1e9), np.zeros((h, w, 2), int), np.zeros((h, w), int)
        for x, y, k in points:
            runs, light, shade = LEAVES[k % len(LEAVES)]
            px, py, life = crept(x, y, k, f)
            grow, slide, part, deep = LEAF_LIFE[life]
            for dx, dy, v in leaf(runs, max(1, light + grow), max(0, shade + deep), slide, part):
                image[(py + dy) % h, (px + dx) % w] = v
            dx, dy = (px - xx + w // 2) % w - w // 2, (py - yy + h // 2) % h - h // 2
            d = np.hypot((dx * ux + dy * uy) / 8, (-dx * uy + dy * ux) / 3.7)
            closer = d < best
            best = np.where(closer, d, best)
            off[closer] = np.stack([dx, dy], -1)[closer]
            rank[closer] = 1 + k % 6
        for x, y, k in points:
            runs, light, shade = FLECKS[k % len(FLECKS)]
            px, py, life = crept(x, y, k, f, True)
            if life == 3 or k % 5 == 0:
                continue
            ax, ay = px + 8 + NUDGE_X[(k + 3) % len(NUDGE_X)], py - 4 + NUDGE_Y[(k + 2) % len(NUDGE_Y)] + (life == 2)
            spots = [((ay + dy) % h, (ax + dx) % w, v) for dx, dy, v in leaf(runs, light, shade)]
            if not any(image[(r + a) % h, (q + b) % w] for r, q, _ in spots for a in (-1, 0, 1) for b in (-1, 0, 1)):
                for r, q, v in spots:
                    image[r, q] = v
        frames.append((image, np.clip(off, (-16, -8), (15, 7)), rank))
    return frames


def leaf_inks(count=16):
    """The tile as the game reads it. Red: what the pixel is (0 shade, 1 water, 2 light, 3 the middle of the top of a light, where
    the sun catches) times 64, and its leaf's rank times 8. Green and blue: the way to the leaf's heart."""
    out = []
    for f, off, rank in leaf_frames(count):
        kind = f + 1 + ((f == 1) & (np.roll(f, 1, 0) != 1) & (np.abs(off[..., 0]) < 5))
        out.append(np.dstack([kind * 64 + rank * 8 + 4, (off[..., 0] + 16) * 8 + 4, (off[..., 1] + 8) * 16 + 8, np.full(f.shape, 255)]).astype(np.uint8))
    return out


def write_leaf():
    aseio.write(ART / "world/sea_leaf.aseprite", LEAF, [("leaf", leaf_inks())], [LEAF_MS] * 16, [("leaf", 0, 15)], [("pivot", [(0, 0, 0)])])


def stamps(*drawings, inks):
    return [np.array([[inks.index(c) for c in line.ljust(max(map(len, rows)), ".")] for line in rows]) for rows in drawings]


GRASS = stamps(
    ["......ggggggg",
     "...gggggggggggggg",
     ".ggggggggggggggggggg",
     "ggggggggggggggggggggg",
     ".ggggggggggggggggggddd",
     "...gggggggggggggddddd",
     ".....dggggggdddddd",
     "........dddddd"],
    ["....gggggg",
     "..gggggggggg",
     "ggggggggggggdd",
     ".gggggggggddd",
     "...ddddddd"],
    [".......ggggggggg",
     "....ggggggggggggggg........gggg",
     "..ggggggggggggggggggg...ggggggggg",
     ".ggggggggggggggggggggggggggggggggd",
     "gggggggggggggggggggggggggggggggddd",
     ".gggggggggggggggggggggggggggddddd",
     "...ggggggggggggggggdddddggdddd",
     ".....dgggggggggddddd",
     ".........dddddd"],
    ["..ggggg",
     "ggggggggd",
     ".ggggddd",
     "...ddd"],
    ["...ggggggggg",
     ".ggggggggggggggg",
     "gggggggggggggggggd",
     "ggggggggggggggggddd",
     "..ggggggggggdddddd",
     ".....dddddddd"],
    inks=".dg")

# coral heads: lit towards the sun, dark on the far side, a shadow thrown on the sand
HEADS = stamps(
    ["..lll",
     ".lllmm",
     "llmmmmd",
     "lmmmmdd",
     ".mmdddss",
     "..dddsss",
     "....sss"],
    [".ll",
     "llmm",
     "lmmds",
     ".ddss",
     "..ss"],
    ["...llll",
     ".lllllmm",
     "llllmmmmm",
     "lllmmmmmmd",
     "llmmmmmmddd",
     ".mmmmmdddds",
     "..mmddddsss",
     "...dddsssss",
     ".....ssss"],
    ["ll",
     "lmd",
     ".ds"],
    ["..lll....ll",
     ".lllmm.lllmm",
     "llmmmmllmmmmd",
     "lmmmmdmmmmddd",
     ".mmdddmmdddss",
     "..ddssddddsss",
     "...ss..sssss"],
    [".lll",
     "llmmm",
     "lmmmdd",
     ".mdddss",
     "..dsss"],
    inks=".sdml")


def beds(c, where, drawings, pitch, skip, spare=.8):
    """Set drawings down over an area in rows that are never quite regular: (row, column, drawing) for each that fits."""
    seams = (c.top - c.loop[0], c.top - c.loop[1])
    k, at = 0, 8
    while at < c.h - 16:
        at += pitch[0][k % len(pitch[0])]
        for col in range(4 + (at * 5) % 19, c.w - 12, pitch[1][k % len(pitch[1])]):
            k += 1
            patch = drawings[(k * 3) % len(drawings)]
            h, w = patch.shape
            r, q = at + (k * 7) % 6, col + (k * 11) % 13
            if k % skip == 0 or r + h > c.h or q + w > c.w or any(r <= seam < r + h for seam in seams) or where[r:r + h, q:q + w][patch > 0].mean() < spare:
                continue
            yield r, q, patch


def meadows(c, where):
    """Sea grass as beds with an edge: lit side up and left, the far side a step darker."""
    light, dark = np.zeros(c.shape, bool), np.zeros(c.shape, bool)
    for r, q, patch in beds(c, where, GRASS, ((9, 16, 11, 21, 8, 14, 18), (25, 31, 22)), 4):
        h, w = patch.shape
        light[r:r + h, q:q + w] |= patch == 2
        dark[r:r + h, q:q + w] |= patch == 1
    c.bed.lay(light, "reef", 1)
    c.bed.lay(dark & ~light, "reef", 0)


def heads(c, where):
    """Coral heads in the lee of the reef. Returns where their shadows fall."""
    shadow = np.zeros(c.shape, bool)
    for n, (r, q, patch) in enumerate(beds(c, where, HEADS, ((9, 14, 11, 17, 8, 13), (19, 26, 16, 23)), 4, 1)):
        h, w = patch.shape
        ramp = ("coral", "reef", "coral", "fan", "reef")[n % 5]
        for ink, step in ((2, 0), (3, 1), (4, 3 if ramp == "coral" else 2)):
            mask = np.zeros(c.shape, bool)
            mask[r:r + h, q:q + w] = patch == ink
            c.bed.lay(mask, ramp, step)
        shadow[r:r + h, q:q + w] |= patch == 1
    return shadow & ~c.bed.on


def tidy(m, r, least=300):
    m = ndimage.binary_closing(ndimage.binary_opening(m, disc(r)), disc(r))
    for flip in (False, True):
        lab, _ = ndimage.label(m ^ flip)
        m ^= np.isin(lab, np.nonzero(np.bincount(lab.ravel()) < least)[0]) & (lab > 0)
    return m


TONGUES = ((9, 2), (14, 3), (6, 2), (11, 2), (17, 3), (7, 2), (12, 3), (8, 2))


def tongue(m, at, col, long, thick, out):
    """A lens of one water reaching into the other from an edge that runs down the screen."""
    side = 1 if out else -1
    for k in range(thick):
        short = (0, 3, 5)[abs(k - thick // 2) + (thick == 2 and k == 1)]
        a, b = sorted((col - side * 2, col + side * (long - short)))
        m[at + k, max(a, 0):b] = not out


def tongued(m, pitch, turn=0, scale=1.0):
    """Soften an edge the way a brush does: lenses of each water lying in the other, wherever the edge runs down the screen."""
    h, w = m.shape
    for at in range(6, h - 6, pitch):
        edge = np.nonzero(m[at, 1:] != m[at, :-1])[0] + 1
        for col in edge:
            if 12 < col < w - 12 and abs(int(m[at - 2, col - 3:col + 3].sum()) - int(m[at + 3, col - 3:col + 3].sum())) <= 3:
                long, thick = TONGUES[turn % len(TONGUES)]
                tongue(m, at, col, max(4, int(long * scale)), thick, bool(m[at, col]) ^ (turn % 3 == 0))
                turn += 1
    return m


# the deep, set down by hand along the sector in stage coordinates. A channel is a wandering valley, (x, y, half width)
# from point to point; a shoal is a rise, (x, y, half width, half height, turn, tones). They follow the diagonal of the
# coast they pass, and no stretch has the shape of another
CHANNELS = (
    [(44, -30, 34), (104, 62, 40), (158, 154, 28), (202, 246, 38), (240, 338, 28), (296, 430, 34)],
    [(284, 452, 26), (236, 500, 30), (184, 566, 36), (152, 660, 30), (150, 760, 30), (160, 880, 26), (140, 1000, 24), (150, 1120, 26), (160, 1240, 22),
     (150, 1380, 26), (164, 1500, 30), (202, 1600, 34), (230, 1720, 40), (200, 1840, 30), (150, 1960, 34), (128, 2080, 30), (116, 2200, 36), (88, 2300, 34),
     (128, 2400, 26), (164, 2500, 24), (170, 2620, 22), (160, 2740, 24), (176, 2860, 22), (190, 2980, 26), (210, 3080, 26), (200, 3180, 22), (170, 3280, 18),
     (160, 3400, 18), (176, 3520, 22), (200, 3640, 26), (180, 3760, 28), (140, 3860, 34), (130, 3960, 36), (160, 4060, 30), (170, 4140, 32)],
    # VESPER's water: a basin that swings from reef to reef, and closes on itself
    [(170, 4140, 32), (140, 4300, 30), (176, 4480, 38), (200, 4640, 30), (160, 4800, 40), (124, 4960, 30), (150, 5120, 36), (186, 5300, 30), (164, 5480, 40),
     (130, 5660, 30), (156, 5840, 36), (170, 6060, 32)],
    [(60, 1560, 20), (96, 1640, 26), (150, 1700, 22)],
    [(30, 2190, 22), (70, 2250, 26), (88, 2300, 30)],
    [(250, 3900, 20), (214, 3960, 26), (160, 4060, 26)],
)
SHOALS = (
    (236, 46, 80, 44, -.4, 1.1), (150, 330, 30, 22, -.5, .7), (150, 420, 40, 30, -.4, .5), (232, 640, 46, 60, .3, 1.0), (104, 700, 50, 30, -.3, .7),
    (186, 950, 16, 50, .1, .8), (122, 1300, 18, 46, -.1, .7), (112, 1640, 56, 34, -.4, .9), (182, 2120, 40, 30, -.5, .8), (250, 1560, 40, 50, .3, .8),
    (56, 2390, 50, 34, -.3, .9), (192, 2450, 18, 40, .2, .6), (150, 2680, 20, 44, -.2, .6), (196, 2880, 16, 40, .2, .5), (172, 3100, 20, 40, -.3, .6),
    (150, 3560, 18, 40, .3, .6), (96, 3900, 44, 40, -.4, .9), (214, 4080, 30, 44, .3, .7),
    (108, 4420, 40, 52, .3, .9), (216, 4860, 30, 60, -.2, .8), (104, 5230, 36, 54, .2, 1.0), (206, 5560, 34, 50, -.3, .9), (110, 5900, 30, 44, .3, .7),
)
# the wander of every edge: (turns over the loop, wavelength across, phase, weight)
WANDER = ((9, 140, 0, .2), (14, -90, 1.7, .16), (23, 60, .6, .1), (31, -200, 2.9, .09))

# pools of sand on the shelf, each a few flat ovals: (dx, dy, half width, half height)
POOLS = (
    ((0, 0, 19, 6), (13, 4, 13, 4), (-10, -4, 11, 3), (4, 8, 9, 2)),
    ((0, 0, 12, 4), (9, -3, 9, 3)),
    ((0, 0, 25, 7), (-14, 6, 13, 4), (17, -6, 12, 4), (5, 9, 11, 3)),
    ((0, 0, 9, 3),),
    ((0, 0, 16, 5), (12, 4, 12, 4), (25, 7, 7, 2)),
    ((0, 0, 14, 6), (-9, 6, 9, 3)),
)
# ribs in the sand: short runs a step darker, in a few rows
RIBS = stamps(
    ["..xxxxx....xxxx",
     "",
     "xxxx...xxxxxx",
     "",
     "...xxxxxx...xxx",
     "",
     ".xxxx....xxxx"],
    ["xxxxx..xxx",
     "",
     "..xxxx...xxxx",
     "",
     "xxx...xxxxx"],
    [".xxxxxx",
     "",
     "xxxx..xxx",
     "",
     "..xxxxx"],
    inks=".x")


def oval(shape, row, col, wide, tall):
    y, x = np.ogrid[0:shape[0], 0:shape[1]]
    return ((x - col) / (wide + .5)) ** 2 + ((y - row) / (tall + .5)) ** 2 <= 1


def zones(c):
    """The shelf as flat steps: the slope, the shelf, the shallows and the water on the sand, their soft edges drawn with
    lenses. Below them 0 is the deep and 1 its drowned plateaus, which the field of the deep takes up."""
    filled = np.where(c.land, 255.0, c.depth)
    near, far = ndimage.gaussian_filter(filled, 3), ndimage.gaussian_filter(filled, 6)
    out = np.zeros(c.shape, int)
    for k, cut in enumerate(CUTS):
        m = tidy((far if k < 2 else near) > cut, (7, 5, 4, 3, 3, 2, 2)[k], (300, 200, 120, 60, 40, 30, 12)[k])
        if 0 < k < 3:
            tongued(m, (7, 9, 13)[k], k * 3, (1, .8, .6)[k])
        out += m & (out == k)
    return np.where(c.creek, np.minimum(out, 3), out)


def deep(c, zone):
    """Depth of the open water as a soft field of tone, in half steps: the chart's own plateaus, the channels, the shoals
    and a slow wander that closes over the loop."""
    lo, hi = c.loop
    y, x = np.mgrid[0:c.h, 0:c.w].astype(float)
    f = 2 + ndimage.gaussian_filter((zone >= 1).astype(float), 7) * 1.1

    def laps(ys):
        """A thing by the loop's ends is laid again a lap away, so the water joins where the journey does."""
        return [0] + ([c.span] if min(ys) < lo + 260 and max(ys) > lo - 260 else []) + ([-c.span] if max(ys) > hi - 260 else [])

    valley = np.zeros(c.shape)
    for line in CHANNELS:
        for (ax, ay, aw), (bx, by, bw) in zip(line, line[1:]):
            for lap in laps((ay, by)):
                (pa, ra), (pb, rb) = c.at(ax, ay + lap), c.at(bx, by + lap)
                top, low = max(0, int(min(ra, rb) - 110)), min(c.h, int(max(ra, rb) + 110))
                if top >= low:
                    continue
                box = slice(top, low)
                t = np.clip(((x[box] - pa) * (pb - pa) + (y[box] - ra) * (rb - ra)) / ((pb - pa) ** 2 + (rb - ra) ** 2), 0, 1)
                d = np.hypot(x[box] - (pa + t * (pb - pa)), y[box] - (ra + t * (rb - ra)))
                valley[box] = np.maximum(valley[box], np.exp(-(d / (aw + t * (bw - aw))) ** 2))
    f -= 1.6 * valley * (.72 + .28 * np.sin(2 * np.pi * y / 192 + 1.3))
    for sx, sy, rx, ry, turn, rise in SHOALS:
        for lap in laps((sy,)):
            col, row = c.at(sx, sy + lap)
            top, low = max(0, int(row - 3 * max(rx, ry))), min(c.h, int(row + 3 * max(rx, ry)))
            if top >= low:
                continue
            box = slice(top, low)
            u, v = (x[box] - col) * np.cos(turn) + (y[box] - row) * np.sin(turn), -(x[box] - col) * np.sin(turn) + (y[box] - row) * np.cos(turn)
            f[box] += rise * np.exp(-((u / rx) ** 2 + (v / ry) ** 2))
    for turns, across, phase, weight in WANDER:
        f += weight * np.sin(2 * np.pi * (turns * y / c.span + x / across) + phase)
    return np.clip(np.floor(f * 2 + .5) / 2, 0, 3.5)


def pools(c, zone, tone):
    """Sand lying in pools on the shelf, ribbed by the tide."""
    shelf = (zone == 3) & ~c.land & ~c.bed.on
    room = ndimage.distance_transform_edt(shelf)
    sand = np.zeros(c.shape, bool)
    k = 0
    for at in range(30, c.h - 30, 31):
        for col in range(14 + (at * 7) % 43, c.w - 14, 61):
            k += 1
            r, q = at + (k * 5) % 11, col + (k * 13) % 17
            if k % 5 > 2 or not (0 <= r < c.h and 0 <= q < c.w) or room[r, q] < 5:
                continue
            for dx, dy, wide, tall in POOLS[k % len(POOLS)]:
                sand |= oval(c.shape, r + dy, q + dx, wide, tall)
    sand &= ndimage.binary_dilation(shelf, disc(3)) & (zone >= 2) & (zone <= 3) & ~c.land & ~c.bed.on
    tone = np.where(sand, np.maximum(tone, DEEP + 4), tone)
    ribs = np.zeros(c.shape, bool)
    flat = ((tone >= DEEP + 4) & ~c.land & ~c.bed.on)
    for r, q, patch in beds(c, flat, RIBS, ((9, 13, 8, 11), (19, 25, 17)), 4, 1):
        ribs[r:r + patch.shape[0], q:q + patch.shape[1]] |= patch > 0
    return np.where(ribs & flat, tone - 1, tone)


def moved(mask, dx, dy):
    out = np.zeros_like(mask)
    h, w = mask.shape
    out[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = mask[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return out


def relief(c, tone):
    """Where the floor drops two steps at once it has an edge: a lit lip in broken runs where it faces the sun, and its
    shadow in the deeper water on the far side."""
    wet = ~c.land
    drop = lambda dx, dy: wet & moved(wet, dx, dy) & (tone - moved(tone, dx, dy) >= 2)
    rise = lambda dx, dy: wet & moved(wet, dx, dy) & (moved(tone, dx, dy) - tone >= 2)
    y, x = np.indices(c.shape)
    run = ((x + y * 3) // 5 + (y // 9) * 2) % 4 != 0
    lip = (drop(0, 1) | (drop(1, 0) & (y % 5 < 3))) & run
    shade = rise(1, 0) | rise(0, 1) | rise(1, 1) | rise(2, 1)
    return np.where(lip, tone + 1, np.where(shade, tone - 1, tone))


# a set of swells: (kind, right, down) from where the leader stands
SETS = (
    (("h0", 0, 0), ("m0", 46, 30), ("m1", -34, 26), ("m2", 30, 58)),
    (("h1", 0, 0), ("m1", 54, 22), ("m0", -22, 36)),
    (("h2", 0, 0), ("m0", -38, 20), ("m2", 38, 30), ("m1", 4, 52)),
    (("h0", 0, 0), ("h2", 32, 38), ("m2", -30, 22), ("m1", 72, 64)),
    (("h1", 0, 0), ("m2", 42, 28)),
)


def set_down(c, tone):
    """Every mark of the sector: (kind, x, y, phase)."""
    rng = np.random.default_rng(c.seed)
    taken = c.land | c.bed.on | (ndimage.distance_transform_edt(~c.land) < 3)
    busy = np.zeros(c.shape, bool)
    out = []
    lo, hi = c.loop

    def place(kind, x, y, phase, waters=None, free=False):
        """x, y: stage position of the sprite's top left corner. `waters`: the tones it may lie on, lowest and highest."""
        at, col = c.top - y, x + 8
        wide = min(SIZE[0], c.w - col)
        if at < 2 or col < 2 or wide < 4 or at + SIZE[1] + 2 > c.h or (not free and FOOT[kind][:, max(wide - 3, 0):].any()) or y - SIZE[1] < 4 or y >= hi or (y >= lo > y - SIZE[1] - 2):
            return False
        foot = ndimage.binary_dilation(FOOT[kind], np.ones((3, 5), bool))[:, :wide]
        spots = [(at, col)] + ([(at - c.span, col)] if lo <= y < lo + 130 else [])
        for r, k in spots:
            box = (slice(r, r + SIZE[1]), slice(k, k + wide))
            if ((busy if free else taken)[box] & foot).any() or (waters and ((tone[box][foot] < waters[0]) | (tone[box][foot] > waters[1])).any()):
                return False
        for r, k in spots:
            box = (slice(r, r + SIZE[1]), slice(k, k + wide))
            taken[box] |= foot
            busy[box] |= foot
        out.append((kind, x, y, phase % 1))
        return True

    # every stack drags a wake from its lee foot
    for x, y, r, *_ in c.stacks:
        place("w0" if r > 14 else "w1", int(x + r * .1), int(y - r * .25), rng.random(), free=True)
    # breakers stand where the swell strikes living reef
    surf = ndimage.gaussian_filter(c.surf, 2)
    for y in range(10, hi - 4, 9):
        for col in np.nonzero(surf[c.top - y] > .34)[0][(y // 9) % 3::11]:
            place("b" + str((col + y) % 3), int(col) - 8 - (12 if (col + y) % 3 == 2 else 7), y + 2, (col * WIND[0] - y * WIND[1]) / 70 + rng.random() * .3, free=True)
    # the sets stand wherever open water of middling depth has room for one, a clear stretch of calm from the next. A set
    # rolls through down the wind, and no two sets keep time
    stood, turn = [], 0
    for y in range(30, hi, 29):
        for x in range((y * 7) % 37 - 30, 230, 37):
            ax, ay = x + int(rng.integers(-8, 9)), y + int(rng.integers(-6, 7))
            if any(np.hypot((ax - bx) / 150, (ay - by) / 104) < 1 for bx, by in stood[-30:]):
                continue
            start, (leader, *others) = rng.random() * 8.8, SETS[turn % len(SETS)]
            if not place(leader[0], ax, ay, start / PERIOD["h"], (1.5, 3.5)):
                continue
            stood.append((ax, ay))
            turn += 1
            for kind, dx, dy in others:
                place(kind, ax + dx, ay - dy, (start - (dx * WIND[0] + dy * WIND[1]) / 40) / PERIOD[kind[0]], (1.5, 3.5))
    return sorted(out, key=lambda m: m[2])


def compose(c):
    """Tone of every pixel of water as a step of the ramp, the marks on it, and where the net of light may lie."""
    zone = zones(c)
    shadow = heads(c, ndimage.maximum_filter(c.lee, 11) & (zone >= 3) & (zone <= 4) & ~c.land & ~c.bed.on)
    tone = pools(c, zone, np.where(zone <= 1, deep(c, zone), zone + DEEP).astype(float))
    tone = relief(c, np.where(shadow, tone - 1, tone))
    marks = set_down(c, tone)
    head, foot = c.top - c.loop[1], c.top - c.loop[0]
    tone[:head] = tone[foot - head:foot]
    net = ((tone >= DEEP + 4) | ((tone == DEEP + 3) & (ndimage.distance_transform_edt(tone >= DEEP + 3) > 5))) & ~c.land & ~c.bed.on
    return np.clip(np.round(tone * 2).astype(int) + 1, 0, STEPS - 1), marks, net


def plan(marks):
    """The waves as the layout carries them: x, y of the sprite's corner, kind, phase in 256ths."""
    return [v for kind, x, y, phase in marks for v in (int(x), int(y), KINDS.index(kind), int(phase * 256) % 256)]


def write():
    write_marks()
    write_net()
    write_lace()
    write_leaf()


JOBS = {"world/sea": write}
