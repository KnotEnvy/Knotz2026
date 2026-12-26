"""The sea of sector 1, drawn the way the title's sea is drawn: flat tones, and waves as a lit line over a dark lens.

Depth is a few flat steps of the water ramp with clean edges. Every wave is a small drawing with eight frames of life: it rises,
travels a few pixels down the wind, breaks and is gone, then rises again in the same place. The painter sets each one down by hand
rules on the chart, whole and clear of its neighbours, and lets its lens carry its own tone across a depth edge. The shallows keep
a net of light on the sand, and the weather faces of the reefs their breakers.
"""
import numpy as np
from scipy import ndimage

import aseio
import palette
from palette import ART

CUTS = (34, 160, 222)
STEPS = np.array([2, 3, 5, 6])
CODES = {".": 0, "x": 1, "o": 2, "O": 3, "*": 4, "w": 5, "W": 6}
LIFT = np.array([0, -1, 1, 2])
INK = np.array([(0, 0, 0, 0), (40, 52, 104, 255), (80, 168, 160, 255), (120, 204, 176, 255), (160, 222, 196, 255), (200, 238, 214, 255), (240, 250, 232, 255)], np.uint8)
NET_INK = np.array([(0, 0, 0, 0), (0, 128, 0, 255), (0, 255, 0, 255)], np.uint8)


def drawing(rows):
    return np.array([[CODES[c] for c in row] for row in rows])


def part(row, low, high):
    """The middle of a row, by share of its inked length."""
    on = np.nonzero(row)[0]
    out = np.zeros_like(row)
    if len(on):
        a, b = on[0] + int(round(len(on) * low)), on[0] + int(round(len(on) * high))
        out[a:b] = row[a:b]
    return out


def lens(rows, gaps, cap=False, reach=5):
    """Eight frames from one drawing: hollow first, then the lit line, the whole lens travelling, the crest parting at `gaps`, scraps."""
    full = drawing(rows)
    h, w = full.shape
    lit, belly = full[0], full[1:]
    blank = np.zeros(w, int)
    parted = lit.copy()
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
    top = np.where(lit == 3, 4, lit) if cap else lit
    stages = [
        ([blank, part(belly[0], .25, .75)], 0, 0),
        ([part(lit, .22, .78), belly[0]], 0, 0),
        ([lit, *belly], 0, 0),
        ([lit, *belly], 1, 0),
        ([top, *belly], 2, 0),
        ([parted, belly[0], *(part(b, .2, .8) for b in belly[1:2])], 3, 0),
        ([scraps, part(belly[0], .2, .8)], 4, 1),
        ([last, part(belly[0], .36, .64)], 5, 1),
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
    return [drawing(f) for f in frames]


SWELL_MS, CHOP_MS, RIPPLE_MS, BREAK_MS, GUST_MS = [200, 200, 380, 380, 380, 200, 200, 200], [110, 120, 260, 260, 220, 130, 120, 110], [100, 100, 220, 220, 200, 110, 100, 100], [140, 120, 110, 110, 130, 150, 160, 160], [130] * 8

MARKS = {
    # long soft swells of the deep
    "s0": (lens(["........oooooooooooooOOOOOOOOooooo............",
                 ".xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx..",
                 "....xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.......",
                 "..........xxxxxxxxxxxxxxxxxxxxxx.............."], [(17, 20), (29, 31)]), SWELL_MS),
    "s1": (lens(["......ooooooooOOOOOooo..........",
                 "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.",
                 "...xxxxxxxxxxxxxxxxxxxxxxxx.....",
                 ".......xxxxxxxxxxxxxx..........."], [(12, 14)]), SWELL_MS),
    "s2": (lens(["....oooooooOOOooo......",
                 "xxxxxxxxxxxxxxxxxxxxxx.",
                 "...xxxxxxxxxxxxxxx....."], [(10, 12)]), SWELL_MS),
    "s3": (lens([".........ooooooooooOOOOOOOOOOOooooooooo.............",
                 "..xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx...",
                 "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
                 ".....xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx........",
                 "..............xxxxxxxxxxxxxxxxxxxxxx................"], [(17, 19), (30, 33)]), SWELL_MS),
    "s4": (lens(["...ooooOOooo...",
                 "xxxxxxxxxxxxxx.",
                 "..xxxxxxxxx...."], [(6, 8)]), SWELL_MS),
    # the working chop of the lanes
    "c0": (lens(["..ooooOOoo..",
                 "xxxxxxxxxxxx",
                 "..xxxxxxx..."], [(5, 7)], cap=True), CHOP_MS),
    "c1": (lens(["...oooooOOOoooo...",
                 ".xxxxxxxxxxxxxxxx.",
                 "...xxxxxxxxxxx...."], [(7, 9), (13, 14)]), CHOP_MS),
    "c2": (lens([".oooOo.",
                 "xxxxxxx"], [(3, 4)]), CHOP_MS),
    "c3": (lens(["...ooooooOOOOooooo....",
                 "xxxxxxxxxxxxxxxxxxxxx.",
                 "..xxxxxxxxxxxxxxxx....",
                 "......xxxxxxxx........"], [(8, 10), (14, 16)], cap=True), CHOP_MS),
    "c4": (lens([".oooo",
                 "xxxx."], [(2, 3)]), CHOP_MS),
    "c5": (lens(["..oooOOooo.",
                 "xxxxxxxxxxx",
                 "...xxxxx..."], [(6, 8)]), CHOP_MS),
    "c6": (lens(["ooooo.",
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
    # breakers on the weather face of a reef
    "b0": (strip(
        ["................", "...oooooooo.....", "..xxxxxxxxxx....", "................", "................"],
        ["................", "..ooooOOOOoo....", ".xxxxxxxxxxxx...", "...xxxxxxxx.....", "................"],
        ["................", "..oo*wwww*oo....", ".xxxxxxxxxxxxx..", "...xxxxxxxxx....", "................"],
        ["................", "...*wWWWWWw*o...", "..xxwwwwwwxxxx..", "....xxxxxxxx....", "................"],
        ["................", "....wWWwWWWw*...", "...*wwWwwWww*...", "....x*w*ww*x....", "......xxxx......"],
        ["................", ".....*w.Ww*.....", "....w*ww.wWw*...", "...*.w*w*.w*....", ".....*..*.*....."],
        ["................", "................", ".....*.w*.w*....", "....*.*w.*.*....", "......*..*..*..."],
        ["................", "................", "................", ".....*..*.*.....", ".......*....*..."]), BREAK_MS),
    "b1": (strip(
        ["..........", "..ooooo...", ".xxxxxxx..", "..........", ".........."],
        ["..........", ".ooOOOoo..", "xxxxxxxxx.", "..xxxxx...", ".........."],
        ["..........", ".o*www*o..", "xxxxxxxxx.", "..xxxxxx..", ".........."],
        ["..........", "..wWWWWw*.", ".xwwwwwxx.", "...xxxxx..", ".........."],
        ["..........", "...WwWWw..", "..*wWwww*.", "...*w*w*..", "....xxx..."],
        ["..........", "....w.W*..", "...*ww.w*.", "..*.*w*.*.", "....*..*.."],
        ["..........", "..........", "....*w.*..", "...*.*.w*.", ".....*..*."],
        ["..........", "..........", "..........", "....*.*...", "......*..."]), BREAK_MS),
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
}
KINDS = list(MARKS)
PERIOD = {"s": 2.9, "c": 1.8, "r": 1.5, "k": 2.6, "b": 2.9, "g": 5.2}
SIZE = (58, 8)


def footprint(kind):
    """Everything a mark ever inks, in the sprite's own box."""
    out = np.zeros(SIZE[::-1], bool)
    for f in MARKS[kind][0]:
        h, w = f.shape
        out[:h, :w] |= f > 0
    return out


FOOT = {k: footprint(k) for k in KINDS}
BODY = {k: np.pad(MARKS[k][0][2] > 0, ((0, SIZE[1] - MARKS[k][0][2].shape[0]), (0, SIZE[0] - MARKS[k][0][2].shape[1]))) & (k[0] != "k") for k in KINDS}


def write_marks():
    frames, durations, tags = [], [], []
    for kind in KINDS:
        drawn, ms = MARKS[kind]
        tags.append((kind, len(frames), len(frames) + len(drawn) - 1))
        for f in drawn:
            image = np.zeros((SIZE[1], SIZE[0], 4), np.uint8)
            image[:f.shape[0], :f.shape[1]] = INK[f]
            frames.append(image)
        durations += ms
    aseio.write(ART / "world/sea_marks.aseprite", SIZE, [("marks", frames)], durations, tags, [("pivot", [(0, 0, 0)])])


# the net of light: cells round hand-placed centres, each on a small round of its own
NET = 64
CELLS = [(5, 4, 0), (21, 7, 3), (38, 3, 5), (54, 9, 1), (12, 17, 6), (30, 19, 2), (46, 21, 7), (61, 24, 4), (3, 30, 5), (20, 32, 1), (37, 35, 0), (53, 37, 3),
         (10, 45, 2), (27, 48, 6), (44, 50, 4), (59, 52, 7), (4, 58, 3), (19, 60, 0), (35, 62, 5), (50, 61, 2)]


def net_frames(count=8):
    """Rounded cells with the light running in the gaps between them, thick where three meet; some walls are left out."""
    y, x = np.mgrid[0:NET, 0:NET] + .5
    frames = []
    for f in range(count):
        d = []
        for cx, cy, turn in CELLS:
            a = (f + turn) / count * 2 * np.pi
            px, py = cx + 1.5 * np.cos(a), cy + 1.1 * np.sin(a)
            d.append(np.hypot((x - px + NET / 2) % NET - NET / 2, ((y - py + NET / 2) % NET - NET / 2) * 1.35))
        d = np.array(d)
        order = np.argsort(d, 0)
        who, next_ = order[0], order[1]
        near, far = np.take_along_axis(d, order[:1], 0)[0], np.take_along_axis(d, order[1:2], 0)[0]
        joined = (who + next_) % 4 == 0
        wall = (far - near < 1.5) & ~joined
        cells = np.zeros((NET, NET), bool)
        for k in range(len(CELLS)):
            cells |= ndimage.binary_opening(np.tile((who == k) & ~wall, (3, 3)), disc(2))[NET:2 * NET, NET:2 * NET]
        line = ~cells & ~(joined & (far - near < 1.5))
        thin = line & (ndimage.convolve(line.astype(int), np.ones((3, 3), int), mode="wrap") <= 6)
        frames.append(np.where(line, 1 + ~thin, 0))
    return frames


def write_net():
    aseio.write(ART / "world/sea_net.aseprite", (NET, NET), [("net", [NET_INK[f] for f in net_frames()])], [125] * 8, [("net", 0, 7)], [("pivot", [(0, 0, 0)])])


def disc(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r + r * .5


def tidy(m, r, least=300):
    m = ndimage.binary_closing(ndimage.binary_opening(m, disc(r)), disc(r))
    for flip in (False, True):
        lab, _ = ndimage.label(m ^ flip)
        m ^= np.isin(lab, np.nonzero(np.bincount(lab.ravel()) < least)[0]) & (lab > 0)
    return m


TONGUES = ((9, 2), (14, 3), (6, 2), (11, 2), (17, 3), (7, 2), (12, 3), (8, 2))


def tongue(m, row, col, long, thick, out):
    """A lens of one water reaching into the other from an edge that runs down the screen."""
    side = 1 if out else -1
    for k in range(thick):
        short = (0, 3, 5)[abs(k - thick // 2) + (thick == 2 and k == 1)]
        a, b = sorted((col - side * 2, col + side * (long - short)))
        m[row + k, max(a, 0):b] = not out


def zones(c):
    """Depth as four flat zones: the deep, its flanks, the shelf, the water on the sand. Soft edges are drawn with lenses."""
    filled = np.where(c.land, 255.0, c.depth)
    near, far = ndimage.gaussian_filter(filled, 4), ndimage.gaussian_filter(filled, 7)
    out = np.zeros(c.shape, int)
    for k, cut in enumerate(CUTS):
        m = tidy((far if k < 1 else near) > cut, (8, 5, 3)[k])
        if k == 0:
            turn = 0
            for row in range(6, c.h - 6, 5):
                edge = np.nonzero(m[row, 1:] != m[row, :-1])[0] + 1
                for col in edge:
                    if 12 < col < c.w - 12 and abs(int(m[row - 2, col - 3:col + 3].sum()) - int(m[row + 3, col - 3:col + 3].sum())) <= 3:
                        long, thick = TONGUES[turn % len(TONGUES)]
                        tongue(m, row, col, long, thick, bool(m[row, col]) ^ (turn % 3 == 0))
                        turn += 1
        out += m & (out == k)
    return np.where(c.creek, np.minimum(out, 2), out)


def moved(mask, dx, dy):
    out = np.zeros_like(mask)
    h, w = mask.shape
    out[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = mask[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return out


def relief(zone):
    """The shelf as a thing with an edge: a lit lip where it faces the sun, its shadow in the deep on the far side."""
    step = STEPS[zone]
    shelf, deep = zone >= 2, zone <= 1
    lip = shelf & (moved(deep, 1, 0) | moved(deep, 0, 1))
    shade = deep & (moved(shelf, 1, 0) | moved(shelf, 0, 1) | moved(shelf, 1, 1) | moved(shelf, 2, 1))
    return np.where(lip, 6, np.where(shade, step - 1, step))


ROWS = (("s", (3, 1, 0, 4, 2, 1, 3, 0, 2), 8, 6, (2,)), ("c", (1, 0, 2, 3, 4, 5, 0, 6, 1, 2), 5, 4, (2, 3)), ("r", (2, 0, 1, 3, 4, 0, 1), 5, 6, (5, 6)), ("k", (0,), 19, 34, (2, 3)))


def set_down(c, zone, tone):
    """Every wave of the sector: (kind, x, y, phase). Their lenses are laid into `tone`."""
    rng = np.random.default_rng(c.seed)
    taken = c.land | (c.bed.on & (zone >= 2)) | (ndimage.distance_transform_edt(~c.land) < 3)
    out = []
    lo, hi = c.loop

    def place(kind, x, y, phase):
        """x, y: stage position of the sprite's top left corner."""
        row, col = c.top - y, x + 8
        if row < 2 or col < 2 or row + SIZE[1] + 2 > c.h or col + SIZE[0] + 2 > c.w or y - SIZE[1] < 4 or y >= hi or (y >= lo > y - SIZE[1] - 2):
            return False
        foot = ndimage.binary_dilation(FOOT[kind], np.ones((3, 5), bool))
        spots = [(row, col)] + ([(row - c.span, col)] if lo <= y < lo + 130 else [])
        if any((taken[r:r + SIZE[1], k:k + SIZE[0]] & foot).any() for r, k in spots):
            return False
        for r, k in spots:
            taken[r:r + SIZE[1], k:k + SIZE[0]] |= foot
        out.append((kind, x, y, phase))
        return True

    def centre(kind, x, y):
        body = BODY[kind]
        ys, xs = np.nonzero(body if body.any() else FOOT[kind])
        return c.top - y + int(ys.mean()), x + 8 + int(xs.mean())

    # breakers stand where the swell strikes living reef
    surf = ndimage.gaussian_filter(c.surf, 2)
    for y in range(10, hi - 4, 7):
        row = c.top - y
        for col in np.nonzero(surf[row] > .34)[0][::9]:
            kind = "b" + str((col + y) % 2)
            place(kind, int(col) - 8 - 7, y + 2, ((col * .74 - y * .67) / 70 + rng.random() * .3) % 1)
    for letter, order, pitch, gap, steps in ROWS:
        k = 0
        for line, y in enumerate(range(12, hi, pitch)):
            x = (line * 37) % 29 - 24
            while x < 270:
                kind = letter + str(order[k % len(order)])
                k += 1
                wide = MARKS[kind][0][2].shape[1]
                yy = y + int(rng.integers(-1, 2))
                r, q = centre(kind, x, yy)
                if 0 <= r < c.h and 0 <= q < c.w and tone[r, q] in steps:
                    phase = ((x * .74 - yy * .67) / 110 + rng.random() * .7) % 1
                    if place(kind, x, yy, phase):
                        box = (slice(c.top - yy, c.top - yy + SIZE[1]), slice(x + 8, x + 8 + SIZE[0]))
                        tone[box] = np.where(BODY[kind], tone[r, q], tone[box])
                x += wide + gap + int(rng.integers(0, gap + 1))
    # a few patches of wind, set along lanes that run with it
    for y in range(40, hi, 61):
        for x in ((y * 7) % 90 + 20, (y * 7) % 90 + 150):
            r, q = c.top - y + 3, x + 8 + 15
            if 0 <= q < c.w and tone[r, q] in (2, 3):
                place("g0", x, y, ((x * .74 - y * .67) / 160) % 1)
    return sorted(out, key=lambda m: m[2])


def compose(c):
    """Tone of every pixel of water, the waves on it, and where the net of light may lie."""
    zone = zones(c)
    tone = relief(zone)
    marks = set_down(c, zone, tone)
    head, foot = c.top - c.loop[1], c.top - c.loop[0]
    tone[:head] = tone[foot - head:foot]
    net = (zone >= 3) & ~c.land
    return tone, marks, net


def plan(marks):
    """The waves as the layout carries them: x, y of the sprite's corner, kind, phase in 256ths."""
    return [v for kind, x, y, phase in marks for v in (int(x), int(y), KINDS.index(kind), int(phase * 256) % 256)]


# what the shader does with it, for looking at the sea without the game
WATER = np.array(palette.RAMPS["water"] + palette.RAMPS["foam"], np.uint8)
SURF = (9, 8, 6.5, 5, 3.5, 2.2, 1.2, .6, 1.6, 3, 4.6, 6.2)


def frame_of(kind, seconds):
    drawn, ms = MARKS[kind]
    t = seconds * 1000
    for f, d in zip(drawn, ms):
        if t < d:
            return f
        t -= d
    return None


def look(c, tone, marks, net, y0, time=0.0, high=450, nets=None):
    """One screen of the sea as the game shows it, stage rows y0 to y0 + high."""
    r0, r1 = c.top - y0 - high, c.top - y0
    code = np.zeros((high, c.w), int)
    for kind, x, y, phase in marks:
        if y0 - 10 < y < y0 + high + 10:
            f = frame_of(kind, (time + phase * PERIOD[kind[0]]) % PERIOD[kind[0]])
            if f is None:
                continue
            row, col = c.top - y - r0, x + 8
            h, w = f.shape
            a, b = max(row, 0), min(row + h, high)
            l, r = max(col, 0), min(col + w, c.w)
            if a < b and l < r:
                cut = f[a - row:b - row, l - col:r - col]
                code[a:b, l:r] = np.where(cut > 0, cut, code[a:b, l:r])
    t = tone[r0:r1]
    nets = nets or net_frames()
    rows, cols = np.mgrid[r0:r1, 0:c.w]
    light = nets[int(time * 8) % 8][(rows + c.top) % NET, cols % NET]
    light = np.where(net[r0:r1] & (code == 0), light, 0)
    step = np.clip(t + np.where(code < 4, LIFT[np.minimum(code, 3)], 0) + (light > 0), 0, 7)
    step = np.where(code >= 4, code + 4, step)
    out = WATER[step]
    bed = c.floor()[r0:r1]
    show = (bed[..., 3] > 0) & (code < 2) & (light == 0)
    out[show] = bed[show][:, :3]
    out[(bed[..., 3] > 0) & (light > 0)] = WATER[7]
    # surf
    shore = c.shore[r0:r1]
    beach = ndimage.maximum_filter(c.beach, 5)[r0:r1] & ~c.land[r0:r1]
    part_ = np.floor(((cols - 8) * .6 + (c.top - rows)) / 38).astype(int)
    s = (np.floor(time * 6).astype(int) + (part_ * 5) % 12) % 12
    front = np.array(SURF)[s]
    lace = ((cols * 3 + rows * 5) % 7 < 4) | ((cols + rows * 2) % 5 < 2)
    coming = s < 8
    crest = beach & (np.abs(shore - front) < .9)
    trail = beach & coming & (shore > front) & (shore < front + 2.6) & lace
    sheet = beach & coming & (shore < front) & (s > 4) & (shore > .5) & ~lace
    out[trail] = WATER[8]
    out[sheet] = WATER[8]
    out[crest & coming] = WATER[10]
    out[crest & ~coming & lace] = WATER[9]
    for layer in (c.ground.image()[r0:r1], c.over[r0:r1]):
        on = layer[..., 3] > 0
        out[on] = layer[on][:, :3]
    return out[:, 8:-8]


def write():
    write_marks()
    write_net()


JOBS = {"world/sea": write}
