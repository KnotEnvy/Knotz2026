"""The sea of sector 1, drawn the way the title's sea is drawn: flat tones, and waves as a lit line over a dark lens.

Depth is flat steps of the water ramp with clean edges: the deep and its trenches, drowned plateaus, the slope, the shelf, and
the water over the sand. Every wave is a small drawing with eight frames of life: it rises, travels a few pixels down the wind,
breaks and is gone, then rises again in the same place. They stand in sets, a heavy swell with smaller ones gathered round it
and calm water between. The shallows keep pools of sand, a net of light and beds of weed and coral; the dawn lies across the
water as a road of warm strokes; and foam is a lace of drawn cells that the game thins out as it drains.
"""
import re

import numpy as np
from scipy import ndimage

import aseio
from chart import curve
from palette import ART

CUTS = (20, 90, 150, 186, 204, 228, 244)
DEEP = 2
CODES = {".": 0, "x": 1, "o": 2, "O": 3, "*": 4, "w": 5, "W": 6, "X": 7}
INK = np.array([(k * 30, 0, 0, 255 * (k > 0)) for k in range(8)], np.uint8)


def drawing(rows):
    return np.array([[CODES[c] for c in row] for row in rows])


def row(width, at, spec):
    """A line of a drawing from its runs: row(12, 2, "o3O4o2") is two blanks, three o, four O, two o, a blank."""
    out = ["."] * width
    for ink, count in re.findall(r"(\D)(\d+)", spec):
        out[at:at + int(count)] = ink * int(count)
        at += int(count)
    assert at <= width, spec
    return "".join(out)


def part(line, low, high):
    """The middle of a line, by share of its inked length."""
    on = np.nonzero(line)[0]
    out = np.zeros_like(line)
    if len(on):
        a, b = on[0] + int(round(len(on) * low)), on[0] + int(round(len(on) * high))
        out[a:b] = line[a:b]
    return out


def lens(rows, gaps, cap=False, reach=5, tops=1):
    """Eight frames from one drawing: the hollow first, then the lit line, the whole lens travelling, the crest parting at
    `gaps`, scraps. The first `tops` rows are lit: the crest line, and under it the shoulder of a heavy swell."""
    full = drawing(rows)
    h, w = full.shape
    lit, belly = list(full[:tops]), list(full[tops:])
    blank = np.zeros(w, int)
    crest = lit[0]
    parted = crest.copy()
    for a, b in gaps:
        parted[a:b] = 0
    pieces = np.where(parted == 3, 2, parted)
    scraps = blank.copy()
    lab, n = ndimage.label(pieces)
    for k in range(1, n + 1):
        on = np.nonzero(lab == k)[0]
        if len(on) > 3:
            scraps[on[1]:on[-1]] = 2
    last = part(scraps, .3, .62)
    top = np.where(crest == 3, 4, crest) if cap else crest
    under, none = lit[1:], [blank] * (tops - 1)
    stages = [
        ([blank, *none, part(belly[0], .25, .75)], 0, 0),
        ([part(crest, .22, .78), *(part(u, .2, .8) for u in under), belly[0], *(part(b, .15, .85) for b in belly[1:len(belly) // 2])], 0, 0),
        ([crest, *under, *belly], 0, 0),
        ([crest, *under, *belly], 1, 0),
        ([top, *under, *belly], 2, 0),
        ([parted, *(np.where(part(u, .1, .9) == 3, 2, part(u, .1, .9)) for u in under), belly[0], *(part(b, .2, .8) for b in belly[1:max(2, len(belly) - 1)])], 3, 0),
        ([scraps, *none, part(belly[0], .2, .8), *(part(b, .3, .7) for b in belly[1:len(belly) // 2])], 4, 1),
        ([last, *none, part(belly[0], .36, .64)], 5, 1),
    ]
    frames = []
    for lines, dx, dy in stages:
        f = np.zeros((h + 1, w + reach), int)
        for k, line in enumerate(lines):
            at = int(round(dx * reach / 5))
            f[k + dy, at:at + w] = line
        frames.append(f)
    return frames


def strip(*frames):
    wide = max(len(r) for f in frames for r in f)
    return [drawing([r.ljust(wide, ".") for r in f]) for f in frames]


def heavy(width, crest, shoulder, foot, *body, gaps):
    rows = [row(width, *crest), row(width, *shoulder), row(width, *foot), *(row(width, *b) for b in body)]
    return lens(rows, gaps, reach=7, tops=3), HEAVY_MS


def wake(long, count=16):
    """Foam carried off down the wind from the foot of a rock: two strands that part as they go, scraps between them,
    sixteen frames to run four places on."""
    ax, ay, pitch = .74, .67, long / 8
    frames = []
    for f in range(count):
        image = np.zeros((int(long * ay) + 12, int(long * ax) + 14), int)
        for k in range(8):
            for side in (-1, 0, 1):
                s = ((k + (.25, 0, .55)[side + 1]) * pitch + f * pitch / 4) % long
                if side == 0 and k % 2:
                    continue
                off = side * (1.5 + s * .17) + (0, .6, -.5, .3)[k % 4]
                x, y = int(round(5 + s * ax - off * ay)), int(round(4 + s * ay + off * ax))
                size = (4 if s < long * .25 else 3 if s < long * .5 else 2 if s < long * .8 else 1) + (k % 3 == 0)
                ink = 6 if s < long * .3 else 5 if s < long * .62 else 4
                image[y, x:x + size - (side == 0)] = ink if side else max(4, ink - 1)
                if ink == 6 and side:
                    image[y + 1, x + 1:x + size] = 5
        frames.append(image)
    return frames


HEAVY_MS = [280, 280, 640, 640, 640, 360, 300, 260]
SWELL_MS = [220, 220, 520, 520, 520, 260, 220, 220]
CHOP_MS = [110, 120, 260, 260, 220, 130, 120, 110]
RIPPLE_MS = [100, 100, 220, 220, 200, 110, 100, 100]
BREAK_MS = [200, 170, 150, 170, 220, 300, 340, 300]
GUST_MS = [130] * 8

MARKS = {
    # heavy swells of the deep: a lit shoulder two rows deep under the crest line, a body of several rows with a darker heart
    "h0": heavy(62, (18, "o12O14o9"), (8, "o11O28o11"), (3, "o20O16o20"), (1, "x8X44x8"), (0, "x10X42x10"), (2, "x14X32x13"), (6, "x12X24x14"), (12, "x38"), (21, "x22"), gaps=[(27, 31), (41, 44)]),
    "h1": heavy(50, (14, "o9O11o8"), (6, "o9O22o9"), (2, "o16O12o17"), (0, "x7X35x7"), (1, "x10X28x10"), (4, "x10X20x12"), (9, "x32"), (16, "x18"), gaps=[(22, 25)]),
    "h2": heavy(44, (20, "o6O10o5"), (10, "o10O18o5"), (4, "o14O14o10"), (2, "x8X28x6"), (0, "x10X26x8"), (3, "x10X18x10"), (9, "x26"), (15, "x14"), gaps=[(27, 30)]),
    "h3": heavy(56, (10, "o10O12o6"), (4, "o12O20o14"), (1, "o18O14o20"), (0, "x8X38x9"), (1, "x10X34x10"), (4, "x12X24x12"), (10, "x34"), (18, "x20"), gaps=[(18, 21), (30, 32)]),
    # the swells that follow them
    "s0": (lens(["......ooooooooOOOOOooo..........",
                 "...oooooooOOOOOOOOooooooo.......",
                 "xxxxxXXXXXXXXXXXXXXXXXXXXxxxxxx.",
                 "...xxxxxxXXXXXXXXXXxxxxxxxx.....",
                 ".......xxxxxxxxxxxxxx..........."], [(12, 14)], tops=2), SWELL_MS),
    "s1": (lens(["....oooooooOOOooo......",
                 "xxxxXXXXXXXXXXXXXXxxxx.",
                 "...xxxxxxxxxxxxxxx....."], [(10, 12)]), SWELL_MS),
    "s2": (lens(["...ooooooOOOOooooo....",
                 "xxxxXXXXXXXXXXXXXxxxx.",
                 "..xxxxxxxxxxxxxxxx....",
                 "......xxxxxxxx........"], [(8, 10), (14, 16)], cap=True), SWELL_MS),
    "s3": (lens(["...oooooOOOoooo...",
                 ".xxxxxxxxxxxxxxxx.",
                 "...xxxxxxxxxxx...."], [(7, 9), (13, 14)]), SWELL_MS),
    # the working chop
    "c0": (lens(["..ooooOOoo..",
                 "xxxxxxxxxxxx",
                 "..xxxxxxx..."], [(5, 7)], cap=True), CHOP_MS),
    "c1": (lens(["..oooOOooo.",
                 "xxxxxxxxxxx",
                 "...xxxxx..."], [(6, 8)]), CHOP_MS),
    "c2": (lens([".oooOo.",
                 "xxxxxxx"], [(3, 4)]), CHOP_MS),
    "c3": (lens([".oooo",
                 "xxxx."], [(2, 3)]), CHOP_MS),
    "c4": (lens(["ooooo.",
                 ".xxxxx"], [(2, 3)]), CHOP_MS),
    # ripples over the shelf
    "r0": (lens([".ooOo.",
                 "xxxxxx"], [(3, 4)], reach=3), RIPPLE_MS),
    "r1": (lens(["oooo",
                 ".xxx"], [(2, 3)], reach=3), RIPPLE_MS),
    "r2": (lens(["..oooOOoo.",
                 "xxxxxxxxxx",
                 "..xxxxx..."], [(4, 6)], reach=3), RIPPLE_MS),
    "r3": (lens(["oOo",
                 "xxx"], [], reach=3), RIPPLE_MS),
    "r4": (lens([".ooooo.",
                 "xxxxxxx"], [(3, 4)], reach=3), RIPPLE_MS),
    # the sun on a facet, for an instant
    "k0": (strip([".*."], [".*.", "*W*", ".*."], [".w."], [".*."]), [80, 100, 80, 80]),
    # breakers on the weather face of a reef: the swell gathers, bursts white, and drains away in broken patches
    "b0": (strip(
        ["", "...oooooooo.....", "..xxxxxxxxxx...."],
        ["", "..ooooOOOOoo....", ".xxxxxxxxxxxx...", "...xxxxxxxx....."],
        ["", "..oo*wwww*oo....", ".xxxxxxxxxxxxx..", "...xxxxxxxxx...."],
        ["", "...*wWWWWWw*o...", "..*wWWwWWWWw*...", "..xxwwwwwwxxxx..", "....xxxxxxxx...."],
        ["", "....wWWwWWWw*...", "...*wWWWwWWww*..", "...*ww*wWw*ww*..", "....x*w*ww*x....", "......xxxx......"],
        ["", ".....wWw*..*w*..", "....*wWww*.ww*..", "...*ww*.*wWw*...", ".....*ww*..*w*..", ".......*........"],
        ["", "......ww*...*...", "....*w*..*ww*...", ".....*..*w*.....", ".......*........"],
        ["", ".......*....*...", ".....*...*w*....", "........*......."]), BREAK_MS),
    "b1": (strip(
        ["", "..ooooo...", ".xxxxxxx.."],
        ["", ".ooOOOoo..", "xxxxxxxxx.", "..xxxxx..."],
        ["", ".o*www*o..", "xxxxxxxxx.", "..xxxxxx.."],
        ["", "..wWWWWw*.", ".*wWwWWw*.", ".xwwwwwxx.", "...xxxxx.."],
        ["", "...WwWWw..", "..*wWWwww.", "..*w*Ww*w*", "...*w*w*..", "....xxx..."],
        ["", "...wWw*...", "..*wWww*..", ".*ww*.*w*.", "...*w*...."],
        ["", "....ww*...", "..*w*..*..", "...*..*w*."],
        ["", ".....*....", "...*..*w.."]), BREAK_MS),
    "b2": (strip(
        ["", "....oooooooooooooo........", "..xxxxxxxxxxxxxxxxxx......"],
        ["", "...ooooooOOOOOOOoooo......", ".xxxxxxxxxxxxxxxxxxxxx....", "....xxxxxxxxxxxxxx........"],
        ["", "...ooo*wwwwww*wwww*oo.....", ".xxxxxxxxxxxxxxxxxxxxxx...", "....xxxxxxxxxxxxxxx......."],
        ["", "....*wWWWWWWwWWWWWw*o.....", "...*wWWwWWWWWWwWWWWw*.....", "..xxwwwwwwwwwwwwwwwxxxx...", ".....xxxxxxxxxxxxxxx......"],
        ["", ".....wWWwWWWWwwWWWWw*.....", "....*wWWWwWWwWWWwWWww*....", "....*ww*wwWww*wwWw*ww*....", ".....x*w*ww*w*ww*w*x......", ".......xxxxxxxxxxx........"],
        ["", "......wWw*...*wWWw*.......", ".....*wWWww*.wWw*.*ww*....", "....*ww*.*wWw*..*wWw*.....", "......*ww*..*ww*...*w*....", "........*.....*..........."],
        ["", ".......ww*....*ww*........", ".....*w*..*ww*...*w*......", "......*..*w*...*w*........", "........*......*.........."],
        ["", "........*......w*.........", "......*....*w*............", ".........*................"]), BREAK_MS),
    # wind on the water: a patch of small dark strokes that shiver
    "g0": (strip(
        ["..............................", "............xx................", "..............................", "..............................", "..............................", ".............................."],
        ["......xxx.....................", "............xxx.....xx........", "...xx.........................", "..........xxx.................", "..............................", ".............................."],
        ["......xxxx........xxx.........", "...........xxx......xxx.......", "..xxx...........oo......xx....", "..........xxxx......xx........", ".....xx.........xxx...........", ".............................."],
        [".......xxx.........xxx........", "..xx........xxx.o.....xxx.....", "...xxx...........oo......xxx..", "...........xxxx......xxx......", "......xxx........xxx......xx..", "............xx................"],
        ["........xxx.........xx........", "...xx........xxx.......xxx....", "....xxx..........oo.......xxx.", "............xxx.......xxx.....", ".......xxx........xxx......xx.", ".............xxx......xx......"],
        [".........xx...................", "....xx........xx........xxx...", ".....xx...................xxx.", ".............xxx.......xx.....", "........xxx........xx.........", "..............xxx......xxx...."],
        ["..............................", ".........................xx...", "......x....................xx.", "..............xx..............", ".........xx.........x.........", "...............xx.......xx...."],
        ["..............................", "..............................", "..............................", "..............................", "..............................", ".........................x...."]), GUST_MS),
    # foam carried off from the foot of a stack
    "w0": (wake(34), [125] * 16),
    "w1": (wake(20), [125] * 16),
}
MARKS["g1"] = ([np.hstack([f, np.zeros((6, 2), int), np.roll(f[::-1], 1, 1)[:, :22]]) for f in MARKS["g0"][0]], GUST_MS)
KINDS = list(MARKS)
PERIOD = {"h": 4.2, "s": 4.2, "c": 2.1, "r": 2.1, "k": 2.6, "b": 2.5, "g": 5.2, "w": 2.0}
SIZE = (72, 36)


def boxed(image):
    out = np.zeros(SIZE[::-1], image.dtype)
    out[:image.shape[0], :image.shape[1]] = image
    return out


def footprint(kind):
    """Everything a mark ever inks, in the sprite's own box."""
    return np.any([boxed(f) > 0 for f in MARKS[kind][0]], 0)


FOOT = {k: footprint(k) for k in KINDS}
BODY = {k: boxed(MARKS[k][0][2] > 0) & (k[0] in "hscr") for k in KINDS}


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
    """Rounded cells round hand-placed centres, each centre on a small round of its own: who owns a pixel, who is next, and
    how far it is from the wall between them."""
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
    return order[0], order[1], far - near


# the net of light on the sand
NET = 64
NET_INK = np.array([(0, 0, 0, 0), (0, 128, 0, 255), (0, 255, 0, 255)], np.uint8)
NET_CELLS = [(5, 4, 0), (21, 7, 3), (38, 3, 5), (54, 9, 1), (12, 17, 6), (30, 19, 2), (46, 21, 7), (61, 24, 4), (3, 30, 5), (20, 32, 1), (37, 35, 0), (53, 37, 3),
             (10, 45, 2), (27, 48, 6), (44, 50, 4), (59, 52, 7), (4, 58, 3), (19, 60, 0), (35, 62, 5), (50, 61, 2)]


def net_frames(count=8):
    """The light runs in the gaps between the cells, thick where three meet; some walls are left out."""
    frames = []
    for f in range(count):
        who, next_, gap = cells((NET, NET), NET_CELLS, f, count)
        joined = (who + next_) % 9 < 4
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


# foam: a lace of small cells. Each pixel says how thick the foam must lie before it shows there, so that a sheet of it
# opens into holes, then lace, then scraps as it drains
LACE = 64
LACE_CELLS = [(4 + 8 * i + (j * 5 + i * 3) % 7 - 3, 4.5 + 9.14 * j + (i * 7 + j * 2) % 5 - 2, (i * 3 + j * 5) % 8) for j in range(7) for i in range(8)
              if (i * 3 + j * 5 + i * j % 3) % 5 not in (0, 3)]
LACE_LEVELS = (31, 77, 128, 168, 209)


def lace_frames(count=8):
    frames = []
    for f in range(count):
        who, next_, gap = cells((LACE, LACE), LACE_CELLS, f, count, (.9, .7))
        level = 1 + (gap >= 1.1) + (gap >= 2.6) + (gap >= 4.2)
        scrap = (gap < 1.1) & ((who * 3 + next_) % 5 == 0)
        value = np.array(LACE_LEVELS)[np.where(scrap, 0, level)]
        frames.append(np.dstack([value, value * 0, value * 0, value * 0 + 255]).astype(np.uint8))
    return frames


def write_lace():
    aseio.write(ART / "world/sea_lace.aseprite", (LACE, LACE), [("lace", lace_frames())], [125] * 8, [("lace", 0, 7)], [("pivot", [(0, 0, 0)])])


# the sun's road: warm strokes on the facets that face it. Each stroke has a rank, and the road shows the high ranks only
# at its heart, so that it is dense there and thins outward, and fades from its edge as the sun climbs
SUN = (128, 96)
LONG = (4, 8, 3, 13, 5, 10, 3, 16, 6, 4, 11, 5)
RANK = (1, 4, 6, 2, 5, 6, 3, 5, 4, 6, 5, 3, 6, 4, 5, 6, 2, 5, 6, 4, 6, 5, 3, 6)
LIFE = ((.5, 0), (1, 0), (1, 0), (1, 1), (.7, 1), (.4, 2), (0, 0), (0, 0))


def sun_strokes():
    """(x, y, length, rank 1-6, weight 0-2, first frame): set down row by row, no two touching. The long ones are the
    brightest and belong to the heart of the road."""
    rng = np.random.default_rng(41)
    out, k = [], 0
    for y in range(1, SUN[1] - 2, 4):
        x = int(rng.integers(0, 14))
        while x < SUN[0] - 2:
            long, rank = LONG[k % len(LONG)], RANK[k % len(RANK)]
            weight = 2 if rank >= 4 and long >= 8 else 1 if rank >= 2 and long >= 5 else 0
            out.append((x, y + int(rng.integers(0, 2)), min(long, SUN[0] - x), rank, weight, int(rng.integers(0, 8))))
            x += long + 5 + int(rng.integers(0, 12))
            k += 1
    return out


def sun_frames(count=8):
    frames = [np.zeros((SUN[1], SUN[0], 4), np.uint8) for _ in range(count)]
    for x, y, long, rank, weight, first in sun_strokes():
        for f in range(count):
            share, slip = LIFE[(f + first) % count]
            size = int(round(long * share))
            if size:
                at = x + slip + (long - size) // 2
                tall = 2 if weight == 2 else 1
                frames[f][y:y + tall, at:min(at + size, SUN[0])] = (0, 0, rank * 36 + weight * 12, 255)
    return frames


def write_sun():
    aseio.write(ART / "world/sea_sun.aseprite", SUN, [("sun", sun_frames())], [125] * 8, [("sun", 0, 7)], [("pivot", [(0, 0, 0)])])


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


# what lies in the deep, set down by hand along the sector: (kind, width, points) in stage coordinates. A bank is a rise of
# the floor inside an outline, a step lighter, its width the margin round its heart; a reef is one of REEFS at a point; a
# trench runs along a line, a step darker with a darker heart; a bar is sand a few fathoms down, lighter still
FLOOR = (
    ("bank", 10, [(-10, 40), (40, 96), (104, 118), (168, 104), (196, 70), (150, 36), (80, 24), (20, 12)]),
    ("bank", 8, [(30, 650), (70, 690), (130, 700), (190, 684), (206, 652), (150, 636), (90, 630)]),
    ("bank", 8, [(170, 1700), (196, 1750), (240, 1776), (290, 1770), (290, 1720), (230, 1700)]),
    ("bank", 9, [(184, 2870), (200, 2950), (230, 3040), (262, 3060), (270, 2980), (236, 2900)]),
    ("bank", 8, [(140, 3320), (176, 3366), (226, 3376), (262, 3350), (230, 3322), (180, 3312)]),
    ("reef", 0, [(120, 236)]), ("reef", 3, [(246, 196)]), ("reef", 2, [(60, 408)]), ("reef", 1, [(212, 560)]), ("reef", 3, [(80, 596)]),
    ("reef", 0, [(214, 800)]), ("reef", 2, [(120, 1010)]), ("reef", 1, [(96, 1200)]), ("reef", 3, [(196, 1440)]), ("reef", 0, [(110, 1640)]),
    ("reef", 2, [(226, 1900)]), ("reef", 1, [(100, 2030)]), ("reef", 3, [(196, 2260)]), ("reef", 0, [(206, 2440)]), ("reef", 2, [(120, 2700)]),
    ("reef", 1, [(206, 2760)]), ("reef", 3, [(150, 3010)]), ("reef", 0, [(120, 3230)]), ("reef", 2, [(226, 3560)]), ("reef", 1, [(110, 3700)]),
    ("reef", 3, [(196, 3900)]), ("reef", 0, [(170, 4130)]), ("reef", 2, [(110, 4400)]), ("reef", 1, [(170, 4640)]), ("reef", 0, [(110, 4900)]),
    ("reef", 3, [(180, 5200)]), ("reef", 2, [(160, 5480)]), ("reef", 1, [(110, 5760)]),
    ("trench", 15, [(236, 40), (214, 120), (222, 210), (196, 300), (204, 372)]),
    ("bar", 10, [(150, 100), (172, 118), (196, 122), (212, 142)]),
    ("bar", 8, [(236, 276), (252, 296), (256, 322), (246, 344)]),
    ("trench", 13, [(188, 470), (160, 540), (150, 620), (120, 700), (96, 760)]),
    ("bar", 11, [(208, 628), (226, 650), (250, 656), (262, 680)]),
    ("bar", 8, [(40, 706), (58, 728), (84, 732), (96, 752)]),
    ("trench", 12, [(150, 880), (166, 960), (158, 1050), (170, 1140)]),
    ("trench", 12, [(150, 1300), (156, 1390), (140, 1470), (150, 1560)]),
    ("bar", 9, [(196, 1596), (214, 1622), (240, 1628), (250, 1652)]),
    ("trench", 14, [(190, 1700), (176, 1790), (150, 1860), (146, 1950)]),
    ("bar", 9, [(122, 2070), (140, 2092), (164, 2096), (172, 2122)]),
    ("trench", 11, [(140, 2230), (132, 2320), (150, 2400), (146, 2480)]),
    ("trench", 12, [(170, 2600), (186, 2690), (176, 2780), (200, 2860)]),
    ("bar", 10, [(222, 2908), (240, 2932), (262, 2940), (266, 2966)]),
    ("trench", 14, [(214, 3040), (226, 3120), (204, 3200)]),
    ("bar", 8, [(166, 3168), (180, 3186), (200, 3190), (206, 3212)]),
    ("trench", 12, [(170, 3460), (160, 3540), (176, 3620), (166, 3700)]),
    ("bar", 9, [(196, 3476), (212, 3498), (236, 3502), (244, 3524)]),
    ("trench", 13, [(140, 3800), (132, 3880), (150, 3960), (140, 4060)]),
    ("trench", 13, [(134, 4200), (150, 4300), (128, 4400), (140, 4500)]),
    ("bar", 9, [(108, 4566), (126, 4590), (150, 4596), (158, 4620)]),
    ("trench", 13, [(142, 4700), (126, 4800), (146, 4900), (134, 5000)]),
    ("bar", 9, [(146, 5086), (160, 5108), (184, 5112), (190, 5136)]),
    ("trench", 13, [(128, 5230), (146, 5330), (130, 5430), (140, 5520)]),
    ("trench", 13, [(140, 5640), (128, 5740), (146, 5840), (134, 5950)]),
)

# a sunken reef: knolls a step lighter than the water over them, lit on the sun's side, each with its shadow
REEFS = (
    ((0, 0, 24, 7), (20, 7, 15, 5), (-18, -5, 13, 4), (4, 13, 11, 3), (38, 12, 8, 3), (-32, 2, 6, 2), (-6, -12, 8, 2)),
    ((0, 0, 10, 4), (18, 5, 8, 3), (33, 8, 11, 4), (50, 14, 7, 3), (-13, -5, 6, 2)),
    ((0, 0, 16, 6), (12, 7, 11, 4), (-12, 5, 9, 3), (2, -8, 8, 2)),
    ((0, 0, 7, 3), (14, -4, 5, 2), (10, 7, 8, 3), (26, 3, 6, 2), (-10, 6, 5, 2), (22, 12, 4, 2)),
)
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
    """Depth as flat steps: the deep, drowned plateaus, the slope, the shelf, the shallows and the water on the sand. Soft
    edges are drawn with lenses."""
    filled = np.where(c.land, 255.0, c.depth)
    near, far = ndimage.gaussian_filter(filled, 3), ndimage.gaussian_filter(filled, 6)
    out = np.zeros(c.shape, int)
    for k, cut in enumerate(CUTS):
        m = tidy((far if k < 2 else near) > cut, (7, 5, 4, 3, 3, 2, 2)[k], (300, 200, 120, 60, 40, 30, 12)[k])
        if k < 3:
            tongued(m, (7, 9, 13)[k], k * 3, (1, .8, .6)[k])
        out += m & (out == k)
    return np.where(c.creek, np.minimum(out, 3), out)


SWELL = (1, .8, 1.25, .9, 1.1, .7, 1.3, .85, 1.15, .75)


def ribbon(c, points, wide, slim=1.0, blunt=.7):
    """A long shape built the way the waves are: flat lenses laid one under the other along a line, thin at both ends."""
    out = np.zeros(c.shape, bool)
    for p, low in c.echoes(points):
        line = curve(p, False, 24)
        along = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
        k = 0
        for at in np.arange(0, along[-1], 2.5):
            x, y = (np.interp(at, along, line[:, i]) for i in (0, 1))
            share = np.sin(np.pi * np.clip(at / along[-1], .04, .96)) ** blunt
            half = wide * share * slim
            if y >= low and half >= 1:
                col, at_row = c.at(x, y)
                out |= oval(c.shape, at_row, col, half * 1.5 * SWELL[k % len(SWELL)], max(1.5, half * .5))
            k += 1
    return out


def lensed(mask, turn=0, pitch=3):
    """An outline filled the way the waves are drawn: flat lenses one under the other, no two the same length."""
    out = np.zeros_like(mask)
    rows = np.nonzero(mask.any(1))[0]
    if not len(rows):
        return out
    for at in range(rows[0], rows[-1] + 1, pitch):
        edges = np.flatnonzero(np.diff(np.concatenate([[0], mask[at].astype(int), [0]])))
        for a, b in zip(edges[::2], edges[1::2]):
            if b - a > 5:
                out |= oval(mask.shape, at, (a + b) / 2 + (turn % 3 - 1) * 2, (b - a) / 2 * (.84 + .16 * SWELL[turn % len(SWELL)]), pitch * .8)
            turn += 1
    return ndimage.binary_opening(out, np.ones((2, 1), bool))


def seabed(c, zone):
    """The painter's own sea bed in open water: banks, sunken reefs, trenches and bars."""
    tone = zone + DEEP
    for n, (kind, wide, points) in enumerate(FLOOR):
        if kind == "bank":
            whole = c.mask(points)
            m, heart = lensed(whole, n), lensed(ndimage.binary_erosion(whole, disc(wide)), n + 3)
            tone = np.where(m & (zone == 0), np.where(heart, DEEP + 2, DEEP + 1), tone)
            continue
        if kind == "reef":
            m, heart = (np.zeros(c.shape, bool) for _ in "mh")
            for p, low in c.echoes(points):
                col, at = c.at(*p[0])
                if p[0][1] < low:
                    continue
                for dx, dy, half, tall in REEFS[wide]:
                    m |= oval(c.shape, at + dy, col + dx, half, tall)
                    if half >= 8:
                        heart |= oval(c.shape, at + dy - 1, col + dx - 2, half - 5, tall - 2)
            open_ = zone <= 1
            shade = moved(m, 2, 2) & ~m & open_ & (tone <= DEEP + 1)
            tone = np.where(m & open_, tone + 1 + heart, np.where(shade, tone - 1, tone))
            continue
        blunt = .7 if kind == "trench" else .3
        m, heart = ribbon(c, points, wide, 1, blunt), ribbon(c, points, wide, .45, blunt)
        if kind == "trench":
            tone = np.where(m & (zone <= 1), np.where(heart & (zone == 0), DEEP - 2, np.minimum(tone, DEEP - 1 + zone)), tone)
        else:
            tone = np.where(m & (zone <= 1), np.maximum(tone, np.where(heart, DEEP + 3, DEEP + 2)), tone)
    return tone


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


# a set of waves: (kind, right, down) from where the leader stands
SETS = {
    "deep": (
        (("h0", 0, 0), ("h2", 40, 14), ("h1", -30, 22), ("s0", -34, -12), ("s2", 76, -6), ("s1", 30, 34), ("s3", 98, 22), ("c0", 14, -14), ("c2", 108, 6), ("c1", -44, 10),
         ("c3", 4, 44), ("c4", 66, 38), ("c2", -18, 40)),
        (("h3", 0, 0), ("h1", -36, 16), ("s2", 70, 9), ("s0", 24, 30), ("s3", -30, -10), ("s1", 74, 26), ("c0", 30, -12), ("c2", 96, 2), ("c4", -50, 6), ("c1", 4, 42),
         ("c3", 60, 44)),
        (("h1", 0, 0), ("h2", 26, 15), ("s1", -32, 10), ("s0", 62, -10), ("s3", -14, 28), ("s2", 82, 20), ("c1", 12, -12), ("c2", -40, -4), ("c0", 44, 32), ("c3", 104, 8),
         ("c4", 20, 40)),
        (("h2", 0, 0), ("s0", -30, 13), ("s1", 50, 12), ("s3", 26, -11), ("c0", -12, -8), ("c2", 70, 0), ("c4", 14, 24), ("c3", 82, 22)),
        (("h0", 0, 0), ("h3", 24, 18), ("h2", -34, 34), ("s2", -30, 6), ("s0", 74, 4), ("s1", 92, 28), ("s3", 22, 46), ("c1", 16, -13), ("c0", 60, -14), ("c2", -46, 22),
         ("c3", 122, 14), ("c4", 60, 44), ("c2", -8, 52)),
    ),
    "plateau": (
        (("s1", 0, 0), ("s3", -22, 6), ("c1", 28, -6), ("c2", 16, 10), ("c3", 44, 6)),
        (("s2", 0, 0), ("s1", 26, -8), ("c0", -16, 7), ("c4", 10, 13), ("c2", 50, 2), ("c3", -6, -6)),
        (("c0", 0, 0), ("c2", 16, 5), ("c4", -9, 5), ("c3", 8, -5)),
    ),
    "slope": (
        (("s3", 0, 0), ("c0", 20, 7), ("c2", -9, 6), ("c3", 32, -3), ("c4", 8, -6)),
        (("c1", 0, 0), ("c2", 14, 6), ("c4", -8, 5), ("c3", 22, -4)),
        (("c0", 0, 0), ("c3", -7, -5), ("c2", 15, -5), ("c4", 6, 7)),
    ),
    "shelf": (
        (("r2", 0, 0), ("r0", 13, 5), ("r4", -9, 5), ("r1", 23, -3), ("r3", 4, -5)),
        (("r4", 0, 0), ("r1", 10, 5), ("r3", -6, 4), ("r0", 14, -4)),
        (("r0", 0, 0), ("r3", 9, -4), ("r1", -7, 5)),
        (("r2", 0, 0), ("r4", 14, 6), ("r3", -5, -4), ("r1", 24, 2), ("r0", 6, 11)),
    ),
}
# where the lesser sets stand: (waters by tone, step across, step up, lead in, one in so many left out)
GROUND = (("plateau", (0, 1, 2, 3), 104, 62, 8, 3), ("slope", (4,), 62, 38, 6, 5), ("shelf", (5, 6, 7, 8, 9), 50, 32, 4, 4))

def set_down(c, tone):
    """Every wave of the sector: (kind, x, y, phase). Their lenses are laid into `tone`."""
    rng = np.random.default_rng(c.seed)
    taken = c.land | c.bed.on | (ndimage.distance_transform_edt(~c.land) < 3)
    busy = np.zeros(c.shape, bool)
    out = []
    lo, hi = c.loop

    def place(kind, x, y, phase, waters=None, free=False):
        """x, y: stage position of the sprite's top left corner."""
        at, col = c.top - y, x + 8
        wide = min(SIZE[0], c.w - col)
        if at < 2 or col < 2 or wide < 4 or at + SIZE[1] + 2 > c.h or (not free and FOOT[kind][:, max(wide - 3, 0):].any()) or y - SIZE[1] < 4 or y >= hi or (y >= lo > y - SIZE[1] - 2):
            return False
        foot = ndimage.binary_dilation(FOOT[kind], np.ones((3, 5), bool))[:, :wide]
        spots = [(at, col)] + ([(at - c.span, col)] if lo <= y < lo + 130 else [])
        for r, k in spots:
            box = (slice(r, r + SIZE[1]), slice(k, k + wide))
            if ((busy if free else taken)[box] & foot).any() or (waters is not None and not np.isin(tone[box][foot], waters).all()):
                return False
        for r, k in spots:
            box = (slice(r, r + SIZE[1]), slice(k, k + wide))
            taken[box] |= foot
            busy[box] |= foot
            if BODY[kind].any():
                under = BODY[kind][:, :wide]
                tone[box] = np.where(under, np.bincount(tone[box][under]).argmax(), tone[box])
        out.append((kind, x, y, phase % 1))
        return True

    beat = lambda x, y, long: (x * .74 - y * .67) / long
    # a set rolls through down the wind: seconds by which a wave so far right and down comes after its leader
    roll = lambda dx, dy: (dx * .74 + dy * .67) / 60

    # every stack drags a wake from its lee foot
    for x, y, r, *_ in c.stacks:
        place("w0" if r > 14 else "w1", int(x + r * .5), int(y - r * .3), rng.random(), free=True)
    # breakers stand where the swell strikes living reef
    surf = ndimage.gaussian_filter(c.surf, 2)
    for y in range(10, hi - 4, 7):
        for col in np.nonzero(surf[c.top - y] > .34)[0][::9]:
            place("b" + str((col + y) % 3), int(col) - 8 - (12 if (col + y) % 3 == 2 else 7), y + 2, beat(col, y, 70) + rng.random() * .3, free=True)
    # the great sets stand wherever open water has room for one, a clear stretch of calm from the next; a set breathes
    # together, and no two sets keep time
    stood, turn = [], 0
    for y in range(24, hi, 23):
        for x in range((y * 7) % 31 - 24, 236, 31):
            ax, ay = x + int(rng.integers(-6, 7)), y + int(rng.integers(-5, 6))
            r, q = c.top - ay + 4, ax + 8 + 30
            if not (0 <= r < c.h and 0 <= q < c.w) or tone[r, q] > 3 or c.land[r, q] or any(np.hypot((ax - bx) / 132, (ay - by) / 86) < 1 for bx, by in stood[-30:]):
                continue
            start, (leader, *others) = rng.random() * 8.4, SETS["deep"][turn % len(SETS["deep"])]
            if not place(leader[0], ax, ay, start / PERIOD["h"], (0, 1, 2, 3, 4)):
                continue
            stood.append((ax, ay))
            turn += 1
            for kind, dx, dy in others:
                place(kind, ax + dx, ay - dy, (start - roll(dx, dy)) / PERIOD[kind[0]], (0, 1, 2, 3, 4))
    for name, waters, across, up, lead, rest in GROUND:
        allowed = [t for t in range(11) if min(waters) - 1 <= t <= max(waters) + 1]
        k = 0
        for line, y in enumerate(range(20, hi, up)):
            for x in range((line * 67) % across - across, 270, across):
                k += 1
                ax, ay = x + int(rng.integers(-14, 15)), y + int(rng.integers(-9, 10))
                r, q = c.top - ay + 4, ax + 8 + lead
                start = rng.random() * 8.4
                if (rest and k % rest == 0) or not (0 <= r < c.h and 0 <= q < c.w) or tone[r, q] not in waters or c.land[r, q]:
                    continue
                for kind, dx, dy in SETS[name][k % len(SETS[name])]:
                    place(kind, ax + dx, ay - dy, (start - roll(dx, dy)) / PERIOD[kind[0]], allowed)
    # wind on the calm water between them, and the sun on a facet here and there
    for n, y in enumerate(range(40, hi, 41)):
        for x in ((n * 53) % 110 + 6, (n * 53 + 31) % 110 + 136):
            place("g" + str(n % 2), x, y, beat(x, y, 160), (0, 1, 2, 3))
    for n, y in enumerate(range(16, hi, 23)):
        x = (n * 97) % 250 + 6
        place("k0", x, y, rng.random(), (0, 1, 2, 3, 4))
    return sorted(out, key=lambda m: m[2])


def compose(c):
    """Tone of every pixel of water, the waves on it, where the net of light may lie and where foam gathers at the rocks."""
    zone = zones(c)
    shadow = heads(c, ndimage.maximum_filter(c.lee, 11) & (zone >= 3) & (zone <= 4) & ~c.land & ~c.bed.on)
    tone = pools(c, zone, seabed(c, zone))
    tone = relief(c, np.where(shadow, tone - 1, tone))
    marks = set_down(c, tone)
    head, foot = c.top - c.loop[1], c.top - c.loop[0]
    tone[:head] = tone[foot - head:foot]
    net = ((tone >= DEEP + 4) | ((tone == DEEP + 3) & (ndimage.distance_transform_edt(tone >= DEEP + 3) > 5))) & ~c.land & ~c.bed.on
    return np.clip(tone, 0, 9), marks, net


def plan(marks):
    """The waves as the layout carries them: x, y of the sprite's corner, kind, phase in 256ths."""
    return [v for kind, x, y, phase in marks for v in (int(x), int(y), KINDS.index(kind), int(phase * 256) % 256)]


def write():
    write_marks()
    write_net()
    write_lace()
    write_sun()


JOBS = {"world/sea": write}
