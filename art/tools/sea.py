"""The sea of sector 1: one surface, drawn.

All of the water carries one pattern of leaves, light on the windward side and shade under it, lying across the wind on a
slanted lattice that closes over a tile; the game lays it down the whole sea and lets it drift. Depth is a soft field of tone
under that pattern: channels and shoals set down by hand along the sector, in half steps of the water ramp, their edges broken
by the leaves themselves. On it stand a few sets of heavy swells, each a long soft shape a tone lighter above its crest and a
tone darker below. The shelf keeps its flat steps, pools of sand, a net of light and beds of weed and coral; the dawn lights
the leaves that face it; and foam is a threshold map of round clumps that the game thins out as it drains. Under VESPER lies
the water her engines press flat.
"""

import numpy as np
from scipy import ndimage

import aseio
from palette import ART

CUTS = (20, 90, 150, 186, 204, 228, 244)
DEEP = 2
STEPS = 20     # of the water ramp: step 2t + 1 is tone t, the steps between are half tones, step 0 lies under the darkest
# what a mark tells the game of a pixel: 1 a tone darker, 7 half a tone darker, 2 lighter, 3 a lip of light, 4 to 6 foam,
# 8 pressed flat and a tone darker, 9 half a tone darker under finer leaves, 10 two tones darker
INK = np.array([(k * 25, 0, 0, 255 * (k > 0)) for k in range(11)], np.uint8)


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

MARKS = {
    # the heavy swells and the lesser ones that stand with them
    "h0": (swell(36, 5, 7, ((-20, -5), (3, 17))), HEAVY_MS),
    "h1": (swell(30, 5, 6, ((-13, 2), (9, 19))), HEAVY_MS),
    "h2": (swell(26, 4, 6, ((-8, 8),)), HEAVY_MS),
    "m0": (swell(20, 4, 5, ((-6, 6),)), SWELL_MS),
    "m1": (swell(16, 3, 4, ()), SWELL_MS),
    "m2": (swell(13, 3, 4, ()), SWELL_MS),
    # foam carried off from the foot of a stack
    "w0": (wake(34), [125] * 16),
    "w1": (wake(20), [125] * 16),
}
KINDS = list(MARKS)
PERIOD = {"h": 4.4, "m": 4.4, "w": 2.0}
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
NUDGE_X = (0, 3, -2, 1, -3, 0, 2, -1, 3, -3, 1)
NUDGE_Y = (0, 2, -1, 0, 1, -2, 1)
# how a leaf lives: (light added, pixels slid down the wind, parted, shade added)
LEAF_LIFE = ((-1, 0, False, 1), (0, 0, False, 0), (0, 1, False, -1), (-1, 1, True, 0))


class Leafage:
    """One water's pattern: the tile, the lattice that closes over it (along a row of crests; to the next row down the
    wind), its leaves and the flecks between them, the patches left open (x, y, half width, half height), corrections by
    hand (the leaf standing at x, y is taken out, or moved), how far the rows wander, how wide a leaf's own water is,
    how far the whole pattern goes down the wind in one turn of its loop, and the time of a frame."""

    def __init__(self, size, row, next, leaves, flecks, calm, mended, wander, reach, creep, ms, miss):
        self.size, self.row, self.next, self.leaves, self.flecks, self.calm, self.mended = size, row, next, leaves, flecks, calm, mended
        self.wander, self.reach, self.creep, self.ms, self.miss = wander, reach, creep, ms, miss

    def points(self):
        """Where the leaves lie on the tile: (x, y, a number of its own). The rows are drawn closer here and wider there."""
        (w, h), (ax, ay), (bx, by), (sway, lift, dip) = self.size, self.row, self.next, self.wander
        found = {}
        for i in range(-24, 40):
            for j in range(-24, 48):
                x, y = i * ax + j * bx, i * ay + j * by
                if 0 <= x < w and 0 <= y < h:
                    found[(x, y)] = (x * 7 + y * 13 + (x * y) % 11) % 97
        out = []
        for (x, y), k in sorted(found.items()):
            px = x + NUDGE_X[k % len(NUDGE_X)] + int(round(sway * np.sin(2 * np.pi * y / h + 2.1)))
            py = y + NUDGE_Y[k % len(NUDGE_Y)] + int(round(lift * np.sin(2 * np.pi * x / w + 1.3) + dip * np.sin(4 * np.pi * y / h + .4)))
            away = lambda cx, cy, rx, ry: (((px - cx + w / 2) % w - w / 2) / rx) ** 2 + (((py - cy + h / 2) % h - h / 2) / ry) ** 2
            if k % self.miss != 5 and all(away(*calm) >= 1 for calm in self.calm):
                out.append((px % w, py % h, k))
        mended = self.mended
        return [(x + mended[x, y][0], y + mended[x, y][1], k) if (x, y) in mended else (x, y, k) for x, y, k in out if mended.get((x, y), 0) is not None]

    def crept(self, x, y, k, f, flecks=False):
        """Where a leaf stands in a frame, and how it lives there. It goes down the wind as an inchworm does: the light
        slides ahead, the body follows, half of the way at each of two beats. The beat depends on where the leaf lies
        down the wind, so the steps pass over the water in bands, a quarter of the leaves at a time, and the sea never
        steps all at once."""
        beat = int((x * WIND[0] + y * WIND[1]) / 4.5 + k % (5 if flecks else 3))
        first, second = -beat % 16, (8 - beat) % 16
        return x + (f >= first) * self.creep[0], y + (f >= first) + (f >= second) * (self.creep[1] - 1), ((f + beat) // 4) % 4

    def frames(self, count=16):
        """The pattern through its loop, as -1, 0, 1, and for every pixel the way to the heart of the leaf it lies
        with and that leaf's rank, 1 to 6."""
        w, h = self.size
        yy, xx = np.mgrid[0:h, 0:w]
        ux, uy = np.array(self.row) / np.hypot(*self.row)
        frames, points = [], self.points()
        for f in range(count):
            image = np.zeros((h, w), int)
            best, off, rank = np.full((h, w), 1e9), np.zeros((h, w, 2), int), np.zeros((h, w), int)
            for x, y, k in points:
                runs, light, shade = self.leaves[k % len(self.leaves)]
                px, py, life = self.crept(x, y, k, f)
                grow, slide, part, deep = LEAF_LIFE[life]
                for dx, dy, v in leaf(runs, max(1, light + grow), max(0, shade + deep), slide, part):
                    image[(py + dy) % h, (px + dx) % w] = v
                dx, dy = (px - xx + w // 2) % w - w // 2, (py - yy + h // 2) % h - h // 2
                d = np.hypot((dx * ux + dy * uy) / self.reach[0], (-dx * uy + dy * ux) / self.reach[1])
                closer = d < best
                best = np.where(closer, d, best)
                off[closer] = np.stack([dx, dy], -1)[closer]
                rank[closer] = 1 + k % 6
            for x, y, k in points:
                runs, light, shade = self.flecks[k % len(self.flecks)]
                px, py, life = self.crept(x, y, k, f, True)
                if life == 3 or k % 5 == 0:
                    continue
                ax, ay = px + self.row[0] // 2 + NUDGE_X[(k + 3) % len(NUDGE_X)], py - 4 + NUDGE_Y[(k + 2) % len(NUDGE_Y)] + (life == 2)
                spots = [((ay + dy) % h, (ax + dx) % w, v) for dx, dy, v in leaf(runs, light, shade)]
                if not any(image[(r + a) % h, (q + b) % w] for r, q, _ in spots for a in (-1, 0, 1) for b in (-1, 0, 1)):
                    for r, q, v in spots:
                        image[r, q] = v
            frames.append((image, np.clip(off, (-16, -8), (15, 7)), rank))
        return frames

    def inks(self):
        """The tile as the game reads it. Red: what the pixel is (0 shade, 1 water, 2 light, 3 the middle of the top of
        a light, where the sun catches) times 64, and its leaf's rank times 8. Green and blue: the way to the leaf's
        heart."""
        out = []
        for f, off, rank in self.frames():
            kind = f + 1 + ((f == 1) & (np.roll(f, 1, 0) != 1) & (np.abs(off[..., 0]) < 5))
            out.append(np.dstack([kind * 64 + rank * 8 + 4, (off[..., 0] + 16) * 8 + 4, (off[..., 1] + 8) * 16 + 8, np.full(f.shape, 255)]).astype(np.uint8))
        return out

    def write(self, name):
        aseio.write(ART / f"world/{name}.aseprite", self.size, [("leaf", self.inks())], [self.ms] * 16, [("leaf", 0, 15)], [("pivot", [(0, 0, 0)])])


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


# the open sea of sector 1: long leaves, three calm patches, three leaves mended after looking at the tile at seven times
# its size
SWELLS = Leafage(
    size=(128, 96), row=(16, -6), next=(8, 5),
    leaves=(
        ((1, 2, 3, 4, 5), 2, 3), ((2, 3, 4, 4), 2, 2), ((1, 2, 2, 4, 5, -2), 3, 2), ((2, 3, 5), 2, 2), ((1, 1, 2, 3, 5, 6), 3, 3), ((2, 4, 6), 2, 3),
        ((1, 2, 3, 4, -1), 2, 2), ((1, 2, 3, 3, 5, -2), 2, 3), ((3, 4, 5), 1, 2), ((1, 3, 4, 6), 2, 2), ((2, 2, 3), 1, 1), ((1, 2, 4), 2, 1),
        ((1, 2, 2, 3, 4, 6, -2), 3, 3), ((1, 2, 3, 4, 5, 6, 5, -3), 3, 3), ((2, 3, 4, 5, 5, 6), 2, 3),
    ),
    flecks=(((2, 3), 1, 0), ((3,), 1, 0), ((2, 2), 0, 1), ((1, 2), 1, 0), ((3, 2), 0, 1), ((2,), 1, 0)),
    calm=((30, 20, 14, 7), (94, 62, 16, 8), (60, 86, 11, 6)),
    mended={(84, 21): None, (72, 24): (0, 2), (25, 78): (-2, 1)},
    wander=(3, 2.2, 2.8), reach=(8, 3.7), creep=(1, 2), ms=90, miss=11,
)
# the harbour of sector 2 in the rain: a short steep chop, close set, that never rests
CHOP = Leafage(
    size=(192, 128), row=(10, -4), next=(6, 4),
    leaves=(
        ((1, 2, 3), 1, 2), ((2, 3), 1, 1), ((1, 2, 2), 2, 1), ((2, 2, 3), 1, 2), ((1, 3), 1, 1), ((2, 4), 2, 2), ((1, 1, 2, 3), 2, 2),
        ((3, 3), 1, 1), ((1, 2, -1), 1, 1), ((1, 2, 3, -2), 2, 2), ((2, 2), 1, 2), ((1, 2, 4), 1, 1), ((1, 1, 3), 2, 1),
    ),
    flecks=(((2,), 1, 0), ((1, 2), 1, 0), ((2,), 0, 1), ((1, 1), 1, 0), ((3,), 0, 1), ((2, 1), 1, 0)),
    calm=((22, 14, 9, 4), (70, 44, 11, 5), (150, 30, 8, 5), (120, 96, 13, 5), (40, 100, 7, 4), (176, 80, 6, 3)),
    mended={},
    wander=(3, 2.4, 2), reach=(5, 2.6), creep=(1, 2), ms=70, miss=13,
)


# the water under VESPER: pressed flat and a tone darker, torn at its rim along the leaves, with streaks of standing water
# that run out from the middle, foam only on the rim behind her and in two trails that stream from the engines
WASH = (208, 236)
WASH_AT = (104, 150)
WASH_MS = 150


def wash_frames(count=6):
    (w, h), (cx, cy) = WASH, WASH_AT
    y, x = np.mgrid[0:h, 0:w].astype(float)
    dx, dy = x - cx, y - cy - 6
    turn = np.arctan2(dy, dx)
    r = np.hypot(dx / 94, dy / np.where(dy > 0, 74, 62))
    piece = np.floor(turn * 14 / np.pi).astype(int)
    frames = []
    for f in range(count):
        rim = 1 + .05 * np.sin(turn * 5 + 1.3) + .035 * np.sin(turn * 11 + f * 2 * np.pi / count) + .03 * np.sin(turn * 17 - 2.1)
        image = np.where(r < rim, 8, 0)
        for k in range(30):
            a, far = k * 2.39996 + .5, .26 + .66 * ((k * 7) % 13) / 13
            out = (f + k * 5) % count
            px, py = cx + np.cos(a) * (94 * far + out * 1.6), cy + 6 + np.sin(a) * (66 * far + out * 1.1)
            long, thick = 9 + (k * 3) % 9, (2.3 + (k % 3) * .8) * np.sin(np.pi * (out + .5) / count)
            u, v = (x - px) * .936 - (y - py) * .351, (x - px) * .351 + (y - py) * .936
            image[((u / long) ** 2 + (v / thick) ** 2 < 1) & (image == 8)] = 7
        lie = np.floor((x * .351 + y * .936) / 2).astype(int)
        behind = (dy < -4) & (r > rim - .04) & (r < rim + .07)
        image[behind & ((piece * 5 + (f // 2) * 3) % 7 < 3) & ((lie * 7 + piece) % 3 == 0)] = 4
        for side in (-1, 1):
            t = np.clip((cy - 58 - y) / 92, 0, 1)
            off = x - (cx + side * (26 + t * 10)) - np.sin(y / 9 + f * 2 * np.pi / count) * 1.5
            lane = np.floor(off / 2).astype(int)
            torn = (y + 2 * f + (lane * lane * 5 + lane * 3) % 12) % 12
            band = (y < cy - 58) & (y > cy - 150) & (np.abs(off) < 4 + 6 * t)
            image[band & (torn < 2 + (lane * 7 + 1) % 5 - 3 * t) & ((lane + (y + 2 * f) // 12) % 3 > 0)] = 4
            image[band & (torn < 2) & (t < .3) & (np.abs(off) < 3)] = 5
        frames.append(image)
    return frames


def write_wash():
    aseio.write(ART / "world/sea_wash.aseprite", WASH, [("wash", [INK[f] for f in wash_frames()])], [WASH_MS] * 6, [("wash", 0, 5)], [("pivot", [(0, *WASH_AT)])])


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
    net = np.zeros(c.shape, bool)
    return np.clip(np.round(tone * 2).astype(int) + 1, 0, STEPS - 1), marks, net


# the harbour in a storm. On the chop stand short steep seas, each a dark back and a lit crest that breaks, and the game
# carries them down the wind in groups; where one meets a quay its end turns along the wall. Cat's-paws drive past them,
# torn streaks of finer, darker water. Walls that face the weather throw the seas back: a slap, a burst at a corner, and
# lace that runs off again. And every drop of rain leaves a ring, told in the green of a mark by how bright it stands
SQUALL = (128, 96)
RING_INK = np.array([(0, 0, 0, 0), (0, 0, 0, 0), (0, 128, 0, 255), (0, 190, 0, 255), (0, 255, 0, 255)], np.uint8)
# how a sea lives: (share of its length, of its light, of its back, lip, foam)
SEA_LIFE = ((.5, 0, .5, 0, 0), (.8, .6, .8, 0, 0), (1, 1, 1, 1, 0), (1, 1, 1, 1, 1), (1, 1, 1, 2, 2), (.95, .6, 1, 2, 3), (.8, 0, .7, 0, 1), (.55, 0, .4, 0, 0))
SEA_MS = [240, 240, 380, 380, 380, 340, 300, 260]
SEA_AT = (60, 30)


def steep(half, back, lit, white=0, hook=0, seed=0):
    """A short steep sea: its crest lies across the wind as the leaves do, a tone darker for `back` rows on the side the
    wind comes from, `lit` rows of light on the crest with a lip in broken runs, and on the heavy ones foam that spills
    down the face over `white` of its length. A hook turns one end down along a wall. Eight frames: it gathers, stands
    up, breaks and sinks."""
    w, h = SQUALL
    y, x = np.mgrid[0:h, 0:w].astype(float)
    u = x - SEA_AT[0]
    turn = np.clip(u * hook - half * .2, 0, None) ** 2 / (half * .55)
    crest = np.round(SEA_AT[1] - u * .4 + (u / half) ** 2 * 2.2 + np.sin(u / 5.3 + seed) * 1.2 + turn)
    run = ((u + seed * 7) // 3 + (u // 11)) % 4 != 0
    frames = []
    for long, light, shade, lip, foam in SEA_LIFE:
        full = np.clip(1 - (np.abs(u) / (half * long)) ** 2.4, 0, 1)
        v, on = y - crest, full > .06
        up, top = np.round(back * shade * full ** .6), np.round(lit * light * full ** .8)
        image = np.zeros((h, w), int)
        image[on & (v >= -top - up) & (v < -top)] = 7
        image[on & (v >= -top - np.round(up * .7)) & (v < -top)] = 1
        image[on & (v >= -top - np.round(up * .4)) & (v < -top) & (up > 2)] = 10
        image[on & (v >= -top) & (v < 0)] = 2
        image[on & (v == 0) & (shade == 1) & (full > .5)] = 7
        if lip:
            image[on & (v == -1) & (top > 0) & run & (full > (.3 if lip == 1 else .55))] = 3
        if foam and white:
            spill = (np.abs(u - half * .1 * np.sin(seed)) < half * white) & ((u + seed * 5) // 2 % 5 != 1)
            image[on & spill & (v >= 0) & (v < foam - 1 + (u // 3 + seed) % 2) & ((u + v * 2) % 3 != 0)] = 4
            if foam == 2:
                image[on & spill & (v == -1) & (top > 0) & ((u // 2 + seed) % 4 == 0)] = 5
        frames.append(image)
    return frames


PAW_LIFE = (.3, .6, .85, 1, 1, .85, .6, .3)


def paw(long, wide, count, seed):
    """A cat's-paw: one patch of ruffled water lying along the wind, a few broad tongues run together, ragged at both ends.
    It grows at its head and dies at its tail, and the game drives it on."""
    w, h = SQUALL
    y, x = np.mgrid[0:h, 0:w].astype(float)
    s, t = (x - w / 2) * WIND[0] + (y - h / 2) * WIND[1], -(x - w / 2) * WIND[1] + (y - h / 2) * WIND[0]
    frames = []
    for f, full in enumerate(PAW_LIFE):
        body = np.zeros((h, w), bool)
        for k in range(count):
            n = (k * 7 + seed * 3) % 11
            off = (k - (count - 1) / 2) * wide / count + (n % 3 - 1) * .8
            reach = long * (.45 + .55 * ((k * 5 + seed) % 7) / 6)
            head = (n / 11 - .5) * long * .5 + reach / 2 + (f - 4) * 1.4
            tail = head - reach * full
            thick = wide / count * (.62 + ((k + seed) % 3) * .1) * np.clip(np.minimum(s - tail, head - s) / (reach * .34) + .12, 0, 1) ** .5
            gap = (((s + k * 5 + seed) // 5 + k) % 7 == 0) & (np.abs(t - off) > thick * .5)
            body |= (s > tail) & (s < head) & (np.abs(t - off) < thick) & ~gap
        frames.append(np.where(ndimage.binary_erosion(body), 9, body * 7))
    return frames


def ring(reach):
    """A drop: the strike, the splash, then a ring that widens and breaks as it goes."""
    w, h = SQUALL
    frames = []
    for life in range(reach + 2):
        image = np.zeros((h, w), int)
        r = life - 1
        for dy in range(-4, 5):
            for dx in range(-6, 7):
                d = np.hypot(dx / 1.55, dy)
                on = (dx, dy) == (0, 0) if life == 0 else d <= 1 if life == 1 else (r - .3 < d <= r + .55) and (life < reach + 1 or (dx + dy * 2) % 3 > 0)
                if on:
                    image[4 + dy, 6 + dx] = 4 if life < 2 else 3 if life == 2 else 2
        frames.append(image)
    return frames


WALL = (60, 44)     # where the wall begins in a slap: the land lies under this row, or right of this column, or both
SLAP_MS = [220, 120, 120, 160, 220, 260, 300, 300]


def slap(long, tall, seed, side=False):
    """A sea against a wall that faces it: the water heaps up dark, strikes in tufts of foam, falls back as lace and
    drains off up the wind in strands. With `side` the wall stands to the right and the blow runs down along it."""
    w, h = SQUALL
    frames = []
    for f in range(11 if side else 8):
        image = np.zeros((h, w), int)
        for c in range(-long // 2, long // 2 + 1):
            n = (c * 7 + seed * 13 + (c * c) % 5) % 9
            lag = (c + long // 2) * 3 // long if side else 0
            g = f - lag if side else f
            if g < 0 or g > 7:
                continue
            tuft = int(round(tall * (1 - (abs(c) / (long / 2 + .5)) ** 2) * (.4 + .6 * (n % 4) / 3)))
            col = {}
            if g == 0:
                col = {1: 1, 2: 7 if tuft > 1 else 0}
            elif g == 1:
                col = {1: 5 if n % 3 else 4, 2: 1}
            elif g == 2:
                col = {k: 6 if k <= max(1, tuft // 2) else 5 for k in range(1, max(2, tuft * 2 // 3 + 1))}
            elif g == 3:
                col = {k: 5 for k in range(1, tuft + 1)}
                col[tuft + 1] = 4 if n % 2 else 0
                if n % 2:
                    col[1] = 6
            elif g == 4:
                col = {k: 4 if (k + n) % 3 else 0 for k in range(1, tuft + 3)}
                col[1] = 5 if n % 3 else 4
            elif g == 5:
                col = {k: 4 if n % 3 == 0 and (k + g) % 4 else 0 for k in range(1, tuft + 5)}
                col[1] = 4 if n % 2 else 7
            elif g == 6:
                col = {k: 4 if n % 5 == 0 and (k + g) % 3 else 0 for k in range(2, tuft + 6)}
                col[1] = 7
            else:
                col = {1: 7 if n % 2 else 0}
            for k, ink in col.items():
                if ink:
                    if side:
                        image[WALL[1] + c, WALL[0] - k] = ink
                    else:
                        image[WALL[1] - k, WALL[0] + c] = ink
        frames.append(image)
    return frames


def burst(r, seed):
    """A sea on a corner that stands into the weather: it goes up in a torn plume, the brightest thing on the water for
    one frame, and comes down as lace that the wind carries round the corner."""
    w, h = SQUALL
    y, x = np.mgrid[0:h, 0:w].astype(float)
    dx, dy = x - WALL[0] + 1.5, y - WALL[1] + 1.5
    turn, far = np.arctan2(dy, dx), np.hypot(dx, dy)
    water = (x < WALL[0]) | (y < WALL[1])
    piece = np.floor(turn * 9 / np.pi).astype(int)
    torn = 1 + .3 * np.sin(turn * 5 + seed) + .2 * np.sin(turn * 11 + seed * 2) + .14 * ((piece * 5 + seed) % 4 - 1.5)
    out = ((piece * 5 + np.floor(far / 2).astype(int) + seed) % 7)
    frames = []
    for f in range(8):
        image = np.zeros((h, w), int)
        if f == 0:
            image[water & (far < r * .9 * torn) & (far > r * .45)] = 1
        elif f == 1:
            image[water & (far < r * .9 * torn)] = 7
            image[water & (far < r * .36 * torn)] = 6
        elif f == 2:
            image[water & (far < r * .78 * torn) & (out != 3)] = 5
            image[water & (far < r * .5 * torn)] = 6
        elif f == 3:
            image[water & (far < r * 1.05 * torn) & (out % 3 != 1)] = 5
            image[water & (far < r * .34 * torn)] = 6
        elif f == 4:
            image[water & (far < r * 1.25 * torn) & (out % 3 == 0)] = 4
            image[water & (far < r * .7 * torn) & (out % 2 == 0)] = 5
        elif f == 5:
            image[water & (far < r * 1.45 * torn) & (far > r * .3) & (piece % 3 == 0) & (out % 2 == 0)] = 4
        elif f == 6:
            image[water & (far < r * 1.6 * torn) & (far > r * .7) & (piece % 4 == 0) & (out % 3 == 0)] = 4
            image[water & (far < 2.2)] = 7
        else:
            image[water & (far < 2.2)] = 7
        if f > 3:
            image = np.where(image > 0, image, moved(image == 4, 1, 2) * 4 * (out % 5 == 0) * water)
        frames.append(image)
    return frames


def inked(frames, inks=None):
    return [(INK if inks is None else inks)[f] for f in frames]


# every mark of the harbour: (frames, their times, seconds from one to the next of its kind, pixels a second down the wind)
SMALL, BIG, TURNED = (3.8, 9), (4.8, 15), (4.2, 7)
SQUALLS = {
    "s0": (inked(steep(13, 3, 1, seed=1)), SEA_MS, *SMALL), "s1": (inked(steep(16, 3, 1, seed=3)), SEA_MS, *SMALL), "s2": (inked(steep(10, 2, 1, seed=6)), SEA_MS, *SMALL),
    "b0": (inked(steep(23, 7, 2, .5, seed=2)), SEA_MS, *BIG), "b1": (inked(steep(19, 6, 2, .4, seed=5)), SEA_MS, *BIG), "b2": (inked(steep(27, 8, 2, .6, seed=8)), SEA_MS, *BIG),
    "e0": (inked(steep(15, 4, 1, .3, 1, 4)), SEA_MS, *TURNED), "e1": (inked(steep(20, 6, 2, .4, 1, 7)), SEA_MS, *TURNED),
    "w0": (inked(steep(15, 4, 1, .3, -1, 9)), SEA_MS, *TURNED), "w1": (inked(steep(20, 6, 2, .4, -1, 11)), SEA_MS, *TURNED),
    "c0": (inked(paw(66, 30, 3, 1)), [400] * 8, 6.1, 24), "c1": (inked(paw(52, 20, 2, 4)), [360] * 8, 5.3, 28), "c2": (inked(paw(76, 36, 3, 7)), [440] * 8, 7.7, 22),
    "r0": (inked(ring(2), RING_INK), [90, 110, 150, 190], 1.1, 0), "r1": (inked(ring(3), RING_INK), [90, 110, 140, 170, 200], 1.5, 0), "r2": (inked(ring(2), RING_INK), [80, 100, 130, 160], .9, 0),
    "q0": (inked(slap(10, 3, 2)), SLAP_MS, 3.1, 0), "q1": (inked(slap(16, 5, 5)), SLAP_MS, 3.7, 0), "q2": (inked(slap(24, 7, 9)), SLAP_MS, 4.3, 0),
    "v0": (inked(slap(12, 3, 3, True)), SLAP_MS + [200] * 3, 3.4, 0), "v1": (inked(slap(20, 5, 8, True)), SLAP_MS + [200] * 3, 4.1, 0),
    "k0": (inked(burst(6, 1)), SLAP_MS, 3.3, 0), "k1": (inked(burst(9, 4)), SLAP_MS, 4.6, 0),
}


def torn_frames(count=8):
    """Foam of the harbour, as the wind leaves it: strands that lie across the wind, torn along it. Thin foam is the heart
    of a strand, thicker foam the whole of it, a sheet joins strand to strand along the row, and some water never closes."""
    size = LACE
    rows = []
    for j in range(9):
        for i in range(6):
            k = (i * 5 + j * 3 + (i * j) % 4) % 13
            if k % 6 != 4:
                rows.append((i * 11 + (j * 4) % 11 + k % 3 - 1, j * 7.1 + (i * 3 + j) % 4 - i * .9, k))
    frames = []
    for f in range(count):
        heart, body = np.zeros((size, size), bool), np.zeros((size, size), bool)
        for x, y, k in rows:
            a = (f + k) / count * 2 * np.pi
            px, py = int(round(x + .9 * np.cos(a))), int(round(y + .7 * np.sin(a)))
            runs = ((2, 3, 3), (1, 2, 4, 2), (3, 4), (2, 2, 3, -2), (1, 3, 3, 4), (4, 3))[k % 6]
            for dx, dy, v in leaf(runs, 1 + k % 2, 1 + (k % 3 == 0)):
                body[(py + dy) % size, (px + dx) % size] = True
                if v > 0:
                    heart[(py + dy) % size, (px + dx) % size] = True
        tiled = np.tile(body, (3, 3))
        along = ndimage.binary_dilation(tiled, np.array([[0, 0, 0, 0, 1], [0, 1, 1, 1, 0], [1, 0, 0, 0, 0]], bool), iterations=2)[size:2 * size, size:2 * size]
        yy, xx = np.mgrid[0:size, 0:size]
        hole = ((xx * 3 + yy * 7 + (xx * yy) % 5) % 11 < 2) | ((xx // 3 + yy // 2 * 3) % 7 == 0)
        level = np.where(heart, 0, np.where(body, 1, np.where(along & ~hole, 3, np.where(along | ~hole & ((xx + yy * 2 + f) % 5 == 0), 4, 5))))
        level = np.where(body & ~heart & ((xx + yy) % 3 == 0), 2, level)
        value = np.array(LACE_LEVELS + (255,))[level]
        frames.append(np.dstack([value, value * 0, value * 0, value * 0 + 255]).astype(np.uint8))
    return frames


def write_harbour():
    frames, durations, tags = [], [], []
    for kind, (drawn, ms, *_) in SQUALLS.items():
        tags.append((kind, len(frames), len(frames) + len(drawn) - 1))
        frames += drawn
        durations += ms
    aseio.write(ART / "world/harbour_marks.aseprite", SQUALL, [("marks", frames)], durations, tags, [("pivot", [(0, 0, 0)])])
    aseio.write(ART / "world/harbour_lace.aseprite", (LACE, LACE), [("lace", torn_frames())], [125] * 8, [("lace", 0, 7)], [("pivot", [(0, 0, 0)])])
    CHOP.write("harbour_leaf")


# a group of seas: (right, down, seconds after the leader) for each that follows it
GROUPS = (((34, -9, .3), (-30, 15, .55), (10, 31, .9)), ((-36, -6, .25), (26, 18, .6)), ((40, 12, .35), (-22, 24, .7), (62, -4, .95), (16, 44, 1.2)), ((-28, 20, .45),))


def storm_at(y):
    """The weather along the harbour, each from 0 to 1: the open water outside the mole, the storm that comes on from
    the yards, and the shelter of AURELIA's basin."""
    return float(np.clip((1000 - y) / 250, 0, 1)), float(np.clip((y - 1300) / 1900, 0, 1)), float(np.clip((y - 3500) / 400, 0, 1))


def harbour(land, top, loop):
    """What the layout of sector 2 carries of its water. `land` is the stage as the quays stand on it, its first row at
    height `top`. The seas run in groups wherever they have room to run, heavy outside the mole and again where the storm
    breaks in; a sea that would strike a quay is one whose end turns along the wall; the walls that face the wind are
    struck in their own time, the corners hardest; cat's-paws cross it all; and the rain thickens with the storm."""
    rng = np.random.default_rng(22)
    lo, hi = loop
    kinds, out = list(SQUALLS), []
    h, w = land.shape
    foot = {k: np.any([f[..., 3] > 0 for f in SQUALLS[k][0]], 0) for k in kinds if k[0] in "sbew"}
    reach = {k: ndimage.binary_dilation(foot[k], np.ones((9, 17), bool)) for k in foot}
    fits = lambda y, tall: tall + 4 < y < hi and not y >= lo > y - tall - 2

    def put(kind, x, y, phase):
        out.append((int(x), int(y), kinds.index(kind), int(phase * 256) % 256))

    def clear(kind, x, y, near=False):
        """Has the sea room all the way it runs? With `near`: does it pass a wall close by as it goes?"""
        life, run = sum(SQUALLS[kind][1]) / 1000, SQUALLS[kind][3]
        met = False
        for part in (0, .5, 1):
            col, row = int(x + WIND[0] * run * life * part), int(top - y + WIND[1] * run * life * part)
            a, b = max(0, -col), min(SQUALL[0], w - col)
            if row < 0 or row + SQUALL[1] > h or b - a < 8:
                return False
            box = land[row:row + SQUALL[1], col + a:col + b]
            if (box & foot[kind][:, a:b]).any():
                return False
            met |= bool((box & reach[kind][:, a:b]).any())
        return met if near else True

    # the seas
    for row, y in enumerate(range(90, hi, 52)):
        outside, storm, basin = storm_at(y)
        big, many = max(outside, storm ** 1.5 * (1 - basin * .6)), max(outside, .25 + .75 * storm) * (1 - basin * .35)
        for x in range(-60 + (row * 47) % 83, 250, 83):
            if rng.random() > many:
                continue
            ax, ay, start = x + int(rng.integers(-10, 11)), y + int(rng.integers(-8, 9)), rng.random() * 9.6
            for n, (dx, dy, wait) in enumerate(((0, 0, 0), *GROUPS[int(rng.integers(0, len(GROUPS)))])):
                heavy = rng.random() < big
                px, py = ax + dx * (1.3 if heavy else 1) - SEA_AT[0], ay - dy * (1.3 if heavy else 1) + SEA_AT[1]
                for kind in [("b" if heavy else "s") + str((n + row) % 3), "e" + str(int(heavy)), "w" + str(int(heavy)), "s2"]:
                    if fits(py, SQUALL[1] + 50) and clear(kind, px, py, kind[0] in "ew"):
                        put(kind, px, py, (start - wait) / SQUALLS[kind][2])
                        break
    # cat's-paws
    for row, y in enumerate(range(80, hi, 64)):
        outside, storm, basin = storm_at(y)
        for x in range(-90 + (row * 61) % 103, 240, 103):
            if rng.random() < max(outside * .8, .3 + .7 * storm) * (1 - basin * .4) and fits(y, SQUALL[1] + 90):
                put("c" + str((row + x // 103) % 3), x + int(rng.integers(-14, 15)), y + int(rng.integers(-10, 11)), rng.random())
    # the walls. A wall is struck as hard as the water before it is open up the wind
    def fetch(r, c):
        for k in range(4, 80, 4):
            rr, cc = int(r - WIND[1] * k), int(c - WIND[0] * k)
            if rr < 0 or cc < 0 or land[rr, cc]:
                return k / 80
        return 1.

    def struck(r, c, share):
        outside, storm, basin = storm_at(top - r)
        blow = fetch(r, c) * max(outside, .3 + .7 * storm) * (1 - basin * .4) * share
        return blow if rng.random() < blow else 0

    water = ~land
    above, left = water & np.roll(land, -1, 0), water & np.roll(land, -1, 1)
    corner = water & np.roll(np.roll(land, -1, 0), -1, 1) & ~above & ~left
    for r in range(8, h - 2):
        y = top - (r + 1) + WALL[1]
        if not fits(y, SQUALL[1] + 2):
            continue
        for c in np.nonzero(corner[r])[0]:
            blow = struck(r, c, 1.2)
            if blow and water[r - 6:r, max(0, c - 6):c + 1].all() and above[r, c + 1:c + 9].all() and left[r + 1:r + 9, c].all():
                put("k1" if blow > .55 else "k0", c + 1 - WALL[0], y, rng.random())
        for c in range((r * 5) % 9, w - 1, 9):
            blow = struck(r, c, 1) if above[r, c] and above[r, max(0, c - 4):c + 5].all() and water[r - 7:r + 1, c].all() else 0
            if blow:
                put("q2" if blow > .7 else "q1" if blow > .4 else "q0", c - WALL[0], y, rng.random())
        for c in np.nonzero(left[r])[0]:
            blow = struck(r, c, .7) if (r * 7 + c * 3) % 12 == 0 and left[r - 5:r + 6, c].all() and water[r, max(0, c - 7):c + 1].all() else 0
            if blow:
                put("v1" if blow > .45 else "v0", c + 1 - WALL[0], top - r + WALL[1], rng.random())
    # the rain
    for y in range(12, hi, 4):
        for _ in range(rng.poisson(1.3 + 2.4 * min(1, max(0, (y - 200) / 3300)))):
            if fits(y, 9):
                put("r" + str(int(rng.integers(0, 3))), int(rng.integers(-6, 262)), y + int(rng.integers(0, 4)), rng.random())
    out.sort(key=lambda m: m[1])
    run = lambda k: [round(float(v) * SQUALLS[k][3], 2) for v in WIND]
    return dict(kinds=[[k, SQUALLS[k][2], *run(k)] for k in kinds], marks=[v for m in out for v in m], creep=list(CHOP.creep), beat=CHOP.ms / 1000, run=100)


# the typhoon of sector 4. The game sets the great rollers down itself and lifts the pattern by their height, so the leaves
# here only have to be long and to lie along a crest: a lit line over a dark lens, their rows a third as steep as they
# are long. With them goes one sheet of foam in three channels. Red is old foam, the net a broken sea leaves on the back
# of a roller, round holes drawn out down the wind: how thick the foam must lie to show. Green is the avalanche on a
# breaking crest, a heap of foam tearing as it falls, lit from the upper left, by how bright it stands; blue is the number of each
# rag of it, by which the game lets them thin out down the face
ROLL = Leafage(
    size=(144, 128), row=(18, -6), next=(9, 5),
    leaves=(
        ((2, 3, 4, 5, 5), 2, 3), ((1, 2, 3, 4, 6, 6), 2, 3), ((3, 4, 5), 1, 2), ((2, 3, 3), 1, 2), ((1, 2, 4, 5, 6, 7, -3), 2, 4), ((2, 4, 5, 6), 2, 3),
        ((1, 3, 4, 4, -2), 1, 2), ((2, 3, 5, 6, 6, -2), 2, 3), ((3, 5, 6), 1, 3), ((1, 2, 3, 5), 1, 2), ((2, 2, 4, 5, 7), 2, 3), ((2, 4, 4), 1, 2),
        ((1, 2, 3, 4, 5, 6, 5, -3), 3, 4), ((3, 4, 6, 6), 2, 3),
    ),
    flecks=(((2, 3), 1, 0), ((3,), 1, 0), ((2, 2), 0, 1), ((1, 2), 1, 0), ((4,), 0, 1), ((2,), 1, 0)),
    calm=((30, 24, 12, 5), (104, 80, 14, 6)),
    mended={},
    wander=(3, 2.2, 2.4), reach=(10, 4.2), creep=(1, 2), ms=80, miss=11,
)
GALE = (.46, 1.)       # down the wind
LIE = (.949, -.316)    # along the crests, as the foam lies on the back of a roller


def gale_frames(count=8):
    """Red: how much foam a pixel needs before it shows, a net of long meshes lying along the crest that tears into islands at its knots.
    Green and blue: a heap of foam as it tears, light and shade lying in strokes along the crest, and the number by which each rag leaves the heap."""
    size = LACE
    rng = np.random.default_rng(41)
    y, x = np.mgrid[0:size, 0:size].astype(float)
    wrapped = lambda v: (v + size / 2) % size - size / 2
    homes = []
    while len(homes) < 11:
        hx, hy = rng.uniform(0, size, 2)
        if all(min(np.hypot((hx - ox + i) * LIE[0] + (hy - oy + j) * LIE[1], ((hy - oy + j) * LIE[0] - (hx - ox + i) * LIE[1]) * 2.1) for i in (-size, 0, size) for j in (-size, 0, size)) > 13 for ox, oy, *_ in homes):
            homes.append((hx, hy, rng.uniform(-2.2, 2.6), rng.uniform(0, 2 * np.pi)))
    torn = ndimage.gaussian_filter(rng.standard_normal((size, size)), (1.5, 3.4), mode="wrap")
    torn = np.clip(torn / torn.std(), -1.2, 2.2)
    sway = 1.6 * np.sin(2 * np.pi * (y / 32 + x / 64)), 1.2 * np.sin(2 * np.pi * (x / 32 - y / 64))
    along, across = lambda dx, dy: dx * LIE[0] + dy * LIE[1], lambda dx, dy: dy * LIE[0] - dx * LIE[1]
    rags = []       # the pieces a heap tears into: long rags and short ones, lying along the crest, no two alike
    while len(rags) < 46:
        rx, ry, big = *rng.uniform(0, size, 2), float(rng.choice((0, 2.5, 5.5), p=(.45, .35, .2)))
        if all(np.hypot(along(wrapped(rx - ox), wrapped(ry - oy)) / 2.4, across(wrapped(rx - ox), wrapped(ry - oy))) > 3.4 for ox, oy, *_ in rags):
            rags.append((rx, ry, big, int(rng.integers(8, 256)), rng.uniform(0, 2 * np.pi)))
    fray = [ndimage.gaussian_filter(rng.standard_normal((size, size)), 2.2, mode="wrap") for _ in range(2)]
    fray = [f / f.std() for f in fray]
    swells = [(*rng.uniform(0, size, 2), rng.uniform(6, 11), rng.uniform(2.2, 3.4), rng.choice((-1, 1)) * rng.uniform(.5, 1), rng.uniform(0, 2 * np.pi)) for _ in range(54)]
    frames = []
    for f in range(count):
        a = f / count * 2 * np.pi
        d = []
        for hx, hy, big, own in homes:
            px, py = x + sway[0] - hx - 1.2 * np.cos(a + own), y + sway[1] - hy - 1.1 * np.sin(a + own)
            d.append(np.min([np.hypot((px + ox) * LIE[0] + (py + oy) * LIE[1], ((py + oy) * LIE[0] - (px + ox) * LIE[1]) * 2.1) for ox in (-size, 0, size) for oy in (-size, 0, size)], 0) - big)
        d = np.sort(np.array(d), 0)
        strand, knot = d[1] - d[0] + torn, d[2] - d[0] + torn * 1.1
        worth = np.maximum(strand, (knot - 2.2) * .5)
        if not f:       # near the crest only the hearts of the meshes are open; far off only the knots are left
            steps = np.quantile(worth, (.3, .56, .76, .9))
        need = np.array(LACE_LEVELS + (255,))[np.where(knot < 4.6, 0, 1 + np.searchsorted(steps, worth))]
        px, py = x + .5 + 3.4 * fray[0], y + .5 + 2.8 * fray[1]
        near = np.array([np.hypot(along(wrapped(px - rx - .7 * np.cos(a + own)), wrapped(py - ry - .5 * np.sin(a + own))) / 2.4, across(wrapped(px - rx - .7 * np.cos(a + own)), wrapped(py - ry - .5 * np.sin(a + own)))) - big for rx, ry, big, _, own in rags])
        number = np.array([r[3] for r in rags])[near.argmin(0)]
        number = ndimage.median_filter(number, 5, mode="wrap")     # no scraps between the rags
        relief = np.zeros((size, size))
        for sx, sy, long, wide, tall, own in swells:
            dx, dy = wrapped(x + .5 - sx - .9 * np.cos(a + own)), wrapped(y + .5 - sy - .6 * np.sin(a + own))
            relief += tall * np.exp(-(along(dx, dy) / long) ** 2 - (across(dx, dy) / wide) ** 2)
        lit = .4 * (np.roll(relief, -1, 1) - np.roll(relief, 1, 1)) + .9 * (np.roll(relief, -1, 0) - np.roll(relief, 1, 0))
        if not f:
            dim, bright = np.quantile(lit, (.1, .66))
        shade = np.where(lit > bright, 4, np.where(lit < dim, 2, 3))
        for level in (4, 2):        # no crumbs of light or shade: a patch is a stroke or it is nothing
            patch, count = ndimage.label(shade == level, np.ones((3, 3)))
            shade[np.isin(patch, 1 + np.nonzero(ndimage.sum(shade == level, patch, range(1, count + 1)) < 9)[0])] = 3
        below = np.roll(number, -1, 0)
        shade[(number - below > 70) | ((np.roll(number, -2, 0) != number) & (number - np.roll(number, -2, 0) > 120) & (below == number))] = 2     # a rag lying on a thinner one has an edge
        frames.append(np.dstack([need, shade * 60, number, np.full((size, size), 255)]).astype(np.uint8))
    return frames


# the small seas that run on the backs of the great ones, one in three of them just gone over
CAPS = {
    "a0": (inked(steep(11, 3, 1, seed=2)), SEA_MS, 4.4, 12), "a1": (inked(steep(8, 2, 1, seed=5)), SEA_MS, 3.6, 12), "a2": (inked(steep(13, 3, 1, .5, seed=9)), SEA_MS, 5.2, 12),
    "a3": (inked(steep(9, 2, 1, .6, seed=12)), SEA_MS, 4.0, 12),
}
FIELD = 620     # the typhoon is wider than the screen: LEVIATHAN's water goes round


def write_typhoon():
    frames, durations, tags = [], [], []
    for kind, (drawn, ms, *_) in CAPS.items():
        tags.append((kind, len(frames), len(frames) + len(drawn) - 1))
        frames += drawn
        durations += ms
    aseio.write(ART / "world/typhoon_marks.aseprite", SQUALL, [("marks", frames)], durations, tags, [("pivot", [(0, 0, 0)])])
    aseio.write(ART / "world/typhoon_lace.aseprite", (LACE, LACE), [("lace", gale_frames())], [125] * 8, [("lace", 0, 7)], [("pivot", [(0, 0, 0)])])
    ROLL.write("typhoon_leaf")


def typhoon(land, top, loop):
    """What the layout of sector 4 carries of its water: the small seas, in no rows, over the whole width of the field."""
    rng = np.random.default_rng(44)
    lo, hi = loop
    kinds, out = list(CAPS), []
    for row, y in enumerate(range(120, hi, 47)):
        for x in range(-170 + (row * 37) % 71, FIELD - 170, 71):
            if rng.random() < .55 and not y + 8 >= lo > y - SQUALL[1] - 60:
                out.append((x + int(rng.integers(-22, 23)) - SEA_AT[0], y + int(rng.integers(-16, 17)), int(rng.integers(0, len(kinds))), int(rng.integers(0, 256))))
    out.sort(key=lambda m: m[1])
    run = lambda k: [round(float(v) * CAPS[k][3], 2) for v in GALE]
    return dict(kinds=[[k, CAPS[k][2], *run(k)] for k in kinds], marks=[int(v) for m in out for v in m], creep=list(ROLL.creep), beat=ROLL.ms / 1000, run=70, wide=FIELD)


def plan(marks):
    """The waves as the layout carries them: x, y of the sprite's corner, kind, phase in 256ths."""
    return [v for kind, x, y, phase in marks for v in (int(x), int(y), KINDS.index(kind), int(phase * 256) % 256)]


def write():
    write_marks()
    write_net()
    write_lace()
    SWELLS.write("sea_leaf")
    write_wash()
    write_harbour()
    write_typhoon()


JOBS = {"world/sea": write}
