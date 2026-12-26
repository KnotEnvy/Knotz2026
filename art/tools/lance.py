"""THE CROWN's lance. Before it fires, prisms hang on the two deadly edges and are drawn up into the gate, faster and
faster, each with its flat face exactly on the edge. Then light: a white core that swells and narrows as it streams, a
violet body as wide as what it kills, a skin that boils off it, a mouth between the tines where it is born, and the
water it throws aside."""
import numpy as np

import aseio
import palette
from beams import held, runs
from palette import ART
from spray import Plate

LAMP, WHITE = palette.load("squadrons")["lamp"], palette.load("bullets")["orchid"][4]
DANGER = palette.RAMPS["danger"]
INKS = [(f"lamp {i}", c) for i, c in enumerate(LAMP)] + [("orchid 4", WHITE)] + [(f"danger {i}", c) for i, c in enumerate(DANGER)] \
    + [(f"{r} {i}", palette.SECTOR3[r][i]) for r, i in (("crag", 4), ("crag", 5), ("crag", 6), ("basalt", 6), ("biolum", 2), ("biolum", 3))]
LOOKS = {
    "aim": dict(h=WHITE, l=LAMP[3], g=LAMP[2], d=LAMP[1]),
    "lock": dict(h=DANGER[4], l=DANGER[3], g=DANGER[2], d=DANGER[1]),
    "late": dict(h=DANGER[4], l=DANGER[4], g=DANGER[3], d=DANGER[2]),
}
PRISMS = (
    (("h.", "lg", "lg", "lg", "ld", "d."), ("h.", "hl", "hlll", "hl", "hg", "l.")),
    (("h..", "lg.", "lhg", "lgg", "lgg", "lgd", "lgd", "lgd", "ld.", "d.."), ("h..", "hl.", "hll", "hllll", "hll", "hlg", "hgg", "hgg", "lg.", "l..")),
    (("h...", "lg..", "lhg.", "lhgg", "lggg", "lggd", "lggd", "lggd", "lggd", "lgdd", "lgdd", "lgd.", "ld..", "d..."),
     ("h...", "hl..", "hll.", "hlll", "hllllll", "hlll", "hllg", "hlgg", "hlgg", "hggg", "hgg.", "hg..", "lg..", "l...")),
)
TRAILS = (3, 7, 13, 22)
WIDE, LONG, HALF, MID, FRAMES = 40, 64, 12, 20, 8
HEAD, RISE, DROP, BAR, SCAR = 64, 10, 40, (-3, 4), 32


def save(path, frames, tags, ms, pivot, layer="art"):
    aseio.write(ART / f"{path}.aseprite", frames[0].shape[1::-1], [(layer, frames)], [ms] * len(frames), tags, [("pivot", [(0, *pivot)])], INKS)


def stamp(rows, key, size):
    img = np.zeros((size[1], size[0], 4), np.uint8)
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c in key:
                img[y, x] = (*key[c], 255)
    return img


def prisms():
    frames, tags = [], []
    for look, key in LOOKS.items():
        tags.append((look, len(frames), len(frames) + 5))
        frames += [stamp(rows, key, (7, 14)) for pair in PRISMS for rows in pair]
    save("bosses/crown_lance", frames, tags, 70, (0, 0))


def trails():
    frames, tags = [], []
    for look, key in LOOKS.items():
        tags.append((look, len(frames), len(frames) + len(TRAILS) - 1))
        for n in TRAILS:
            img = np.zeros((TRAILS[-1], 2, 4), np.uint8)
            for r in range(n):
                if n > 6 and r in (n - 3, n - 6 if n > 12 else -1):
                    continue
                img[r, 0] = (*(key["l"] if r < (n + 2) // 3 else key["g"] if r < n * 3 // 4 else key["d"]), 255)
            if n > 6:
                img[0:n // 6, 1] = (*key["g"], 255)
            frames.append(img)
    save("bosses/crown_trail", frames, tags, 70, (0, 0))


class Stream:
    """The beam along its length: every row is given by where it is in three patterns that run at different speeds, the
    light in the core fastest, the swell of the core and its sheath slower, the boiling skin slowest."""

    def __init__(self, seed=23):
        rng = self.rng = np.random.default_rng(seed)
        r = np.arange(LONG)
        lump = np.zeros(LONG)
        for head, length, high in ((21, 15, 2.4), (52, 11, 2.0), (37, 6, 1.2)):
            lump[(head + 1) % LONG] = max(lump[(head + 1) % LONG], high * .5)
            for j in range(length):
                lump[(head - j) % LONG] = max(lump[(head - j) % LONG], high * (1 - j / length))
        self.core = {s: np.round(4.6 + lump + held(rng, LONG, (0, 0, 0, .6), (3, 8))).astype(int) for s in (-1, 1)}
        self.sheath = {s: held(rng, LONG, (1, 2, 2, 2, 3), (4, 9)) for s in (-1, 1)}
        self.slits = [(int(rng.integers(0, LONG)), int(rng.integers(-3, 3)), int(rng.integers(5, 13))) for _ in range(3)]
        self.boils = {s: [(at + int(rng.integers(0, 3)), int(rng.integers(5, 10)), int(rng.integers(2, 5)), int(rng.integers(0, FRAMES)))
                          for at in (0, 11, 22)] for s in (-1, 1)}
        self.gaps = {k: runs(rng, LONG, (4, 12), (2, 6)) for k in range(3)}

    @staticmethod
    def put(img, row, side, a, ink, mid=MID):
        x = mid + a if side > 0 else mid - 1 - a
        if 0 <= row < img.shape[0] and 0 <= x < img.shape[1]:
            img[row, x] = (*ink, 255)

    def row(self, img, at, source, frame, swell=0, mid=MID, snap=False):
        for side in (-1, 1):
            core = min(HALF, self.core[side][(source - frame * 8) % LONG] + swell + (3 if snap else 0))
            sheath = min(HALF, core + self.sheath[side][(source - frame * 8) % LONG] + (2 if snap else 0))
            for a in range(HALF):
                self.put(img, at, side, a, WHITE if a < core else LAMP[3] if a < sheath else LAMP[2], mid)
        if not snap:
            for start, dx, length in self.slits:
                if (source - frame * 16 - start) % LONG < length and abs(dx) < min(self.core[-1][(source - frame * 8) % LONG], self.core[1][(source - frame * 8) % LONG]) + swell - 2:
                    img[at, mid + dx] = (*LAMP[3], 255)

    def skin(self, img, at, source, frame, mid=MID):
        """Blisters that swell on the edge, drift down it at half the speed of the body, lift off as a tongue and are gone."""
        for side in (-1, 1):
            for start, length, high, phase in self.boils[side]:
                j = (source - frame * 4 - start) % 32
                if j >= length:
                    continue
                age = (frame + phase) % FRAMES
                tall = round(high * (.4, .7, 1, 1, 1, 1, 1, 1)[age] * np.sin(np.pi * (j + .5) / length) + .2)
                if age < 5:
                    for a in range(tall):
                        self.put(img, at, side, HALF + a, LAMP[2] if a < tall - 1 else LAMP[1], mid)
                elif age == 5:
                    for a in range(tall - 1):
                        self.put(img, at, side, HALF + a, LAMP[1], mid)
                elif age == 6 and tall > 1:
                    self.put(img, at, side, HALF + tall, LAMP[1], mid)
                    if j == length - 1 or j == length - 2:
                        self.put(img, at, side, HALF + tall - 1, LAMP[1], mid)
                elif age == 7 and length // 3 <= j < length - length // 3:
                    self.put(img, at, side, HALF + tall + 2, LAMP[0], mid)

    def tile(self, frame, snap=False):
        img = np.zeros((LONG, WIDE, 4), np.uint8)
        for r in range(LONG):
            self.row(img, r, r, frame, snap=snap)
            self.skin(img, r, r, frame)
            if snap and self.gaps[0][(r + frame * 9) % LONG]:
                for side in (-1, 1):
                    self.put(img, r, side, HALF, LAMP[3])
                    self.put(img, r, side, HALF + 1, LAMP[1])
        return img

    def fade(self, step):
        """It does not switch off: the core goes first, the body breaks into lengths, the last of it hangs as threads."""
        img = np.zeros((LONG, WIDE, 4), np.uint8)
        for r in range(LONG):
            for side in (-1, 1):
                lean = self.sheath[side][r] - 2
                if step == 0:
                    for a in range(9 + lean):
                        self.put(img, r, side, a, WHITE if a < 2 else LAMP[3] if a < 4 + lean else LAMP[2] if a < 7 + lean else LAMP[1])
                elif step == 1:
                    self.put(img, r, side, 0, LAMP[3])
                    if self.gaps[1 if side > 0 else 2][r]:
                        for a in range(1, 3 + lean):
                            self.put(img, r, side, a, LAMP[2])
                        if self.gaps[0][(r + 9) % LONG]:
                            self.put(img, r, side, 3 + lean, LAMP[1])
                            self.put(img, r, side, 4 + lean, LAMP[1])
                elif step == 2 and self.gaps[1 if side > 0 else 2][r] and not self.gaps[0][(r + 7) % LONG]:
                    self.put(img, r, side, 1 + self.core[side][r] % 3, LAMP[1])
        return img

    def head(self, frame):
        """The mouth: the gap between the two tines is white from lip to lip, light licks up over it, and below them the
        beam swells out before it is drawn in to the width of the lane."""
        rng = np.random.default_rng(40 + frame)
        img, mid = np.zeros((RISE + DROP, HEAD, 4), np.uint8), HEAD // 2
        under = BAR[1] + 1
        for t in range(BAR[0], DROP):
            self.row(img, RISE + t, t - DROP, frame, 7 if t < under else round(7 * (1 - (t - under) / 26) ** 2) if t < under + 26 else 0, mid)
            if t >= under + 12:
                self.skin(img, RISE + t, t - DROP, frame, mid)
        for side in (-1, 1):
            for n, out in enumerate((4, 5, 5, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1)):
                out += (frame + n + (side > 0)) % 4 == 0 and n > 1
                for a in range(out):
                    self.put(img, RISE + under + n, side, HALF + a, LAMP[3] if a < out - 2 else LAMP[2] if a < out - 1 else LAMP[1], mid)
            for n in range(2):
                at, far = int(rng.integers(3, 12)), int(rng.integers(7, 14))
                self.put(img, RISE + under + at, side, HALF + far, LAMP[3], mid)
                self.put(img, RISE + under + at + 1, side, HALF + far + 1, LAMP[1], mid)
            for a in range(HALF):
                self.put(img, RISE + BAR[0] - 1, side, a, LAMP[3] if a < HALF - 2 else LAMP[2], mid)
            for t in range(BAR[0], under):
                hot = (3, 4, 4, 5, 4, 4, 3, 2)[t - BAR[0]] + ((frame + t + (side > 0)) % 3 == 0)
                for a in range(hot):
                    self.put(img, RISE + t, side, HALF + a, WHITE if a < hot - 3 else LAMP[3] if a < hot - 1 else LAMP[2], mid)
        for n, (dx, wide) in enumerate(((-9, 3), (-4, 2), (1, 4), (7, 2))):
            high = (1, 2, 4, 5, 3, 2, 1, 0)[(frame + n * 3) % 8]
            for k in range(high):
                for x in range(dx + (k > 1), dx + wide - (k > 1 and wide > 2) - (k > 3)):
                    img[RISE + BAR[0] - 2 - k, mid + x] = (*(LAMP[3] if k < high - 2 else LAMP[2] if k < high - 1 else LAMP[1]), 255)
        return img


def kindle(step):
    """While the lance is locked a seed of light grows in the gap between the tines until it fills it and begins to drip."""
    img, mid = np.zeros((RISE + DROP, HEAD, 4), np.uint8), HEAD // 2
    half, top, low = ((3, -1, 1), (6, -2, 2), (9, -3, 3), (12, -3, 4), (12, -3, 4))[step]
    drips = ((), ((-2, 2),), ((-5, 3), (3, 2), (0, 1)), ((-9, 3), (-4, 5), (1, 2), (6, 4), (10, 2)), ((-10, 2), (-6, 4), (-1, 7), (4, 3), (8, 5)))[step]
    for t in range(top, low + 1):
        wide = half if half == 12 else half - (2 if t in (top, low) else 0)
        for side in (-1, 1):
            for a in range(wide):
                edge = half < 12 and a >= wide - 1 or t == top or (t == low and half < 12)
                Stream.put(img, RISE + t, side, a, DANGER[3] if edge else DANGER[4], mid)
            if half < 12:
                Stream.put(img, RISE + t, side, wide, DANGER[2], mid)
    for dx, n in drips:
        for k in range(n):
            img[RISE + low + 1 + k, mid + dx] = (*(DANGER[4] if k < n - 2 else DANGER[3] if k < n - 1 else DANGER[2]), 255)
    return img


def scar():
    """What the lance leaves on the water: its two edges still alight, broken, drawing together as they go out."""
    rng = np.random.default_rng(77)
    edge = {s: 8 + held(rng, SCAR, (-2, -1, 0, 0, 1), (3, 8)) for s in (-1, 1)}
    lit = {s: runs(rng, SCAR, (4, 11), (2, 6)) for s in (-1, 1)}
    hot = {s: runs(rng, SCAR, (2, 4), (5, 12)) for s in (-1, 1)}
    late = {s: runs(rng, SCAR, (3, 7), (4, 9)) for s in (-1, 1)}
    frames = []
    for k in range(4):
        img = np.zeros((SCAR, 32, 4), np.uint8)
        for r in range(SCAR):
            for side in (-1, 1):
                half = edge[side][r] - k * 2
                if k == 0 and lit[side][r]:
                    Stream.put(img, r, side, half, WHITE if hot[side][r] else LAMP[3], 16)
                    Stream.put(img, r, side, half + 1, LAMP[2], 16)
                    if hot[side][r]:
                        Stream.put(img, r, side, half - 1, LAMP[3], 16)
                        Stream.put(img, r, side, half + 2, LAMP[1], 16)
                elif k == 1 and lit[side][r]:
                    Stream.put(img, r, side, half, LAMP[3] if hot[side][r] else LAMP[2], 16)
                    if not late[side][r]:
                        Stream.put(img, r, side, half + 1, LAMP[1], 16)
                elif k == 2 and lit[side][r] and not late[side][(r + 5) % SCAR]:
                    Stream.put(img, r, side, half, LAMP[2] if hot[side][r] else LAMP[1], 16)
                elif k == 3 and late[side][r] and lit[side][r] and r % 3:
                    Stream.put(img, r, side, half, LAMP[1] if hot[side][r] else LAMP[0], 16)
        frames.append(img)
    save("bosses/crown_scar", frames, [("close", 0, 3)], 200, (16, 0), "glow")


def beam():
    s = Stream()
    frames = [s.tile(f) for f in range(FRAMES)] + [s.tile(f, True) for f in range(2)] + [s.fade(k) for k in range(3)]
    save("bosses/crown_beam", frames, [("run", 0, 7), ("snap", 8, 9), ("fade", 10, 12)], 40, (MID, 0))
    frames = [s.head(f) for f in range(FRAMES)] + [kindle(k) for k in range(5)]
    save("bosses/crown_mouth", frames, [("burn", 0, 7), ("kindle", 8, 12)], 40, (HEAD // 2, RISE))


LOW = (("crag", 4), ("crag", 5), ("crag", 6), ("biolum", 2), ("biolum", 3))
HIGH = (("crag", 4), ("crag", 6), ("basalt", 6), ("biolum", 3), ("biolum", 3))


def heap(p, x, y, size, teal=False, inks=LOW):
    """One lump of broken water in the sea's own colours: shadow under it, grey or teal body, a light on its upper left."""
    if size < .55:
        return
    p.dot(x + .5, y + .5, size, inks[0])
    p.dot(x, y, size, inks[3] if teal else inks[1])
    if size > .9:
        p.dot(x - .35, y - .35, size * .45, inks[4] if teal else inks[2])


def foam(seed, look, frame):
    """A length of the low broken foam that boils against the right-hand edge of the beam: lumps that swell and sink out
    of step, stretches with none, now and then a drop thrown clear."""
    rng = np.random.default_rng(seed)
    p = Plate(11, 32, (0, 0))
    grown = dict(rise=(.55,), boil=(1, 1, 1, 1), fall=(.6, .35))[look][frame]
    at, lumps = float(rng.uniform(0, 3)), []
    while at < 32:
        if rng.random() < .3:
            at += float(rng.uniform(5, 10))
        lumps.append((at, float(rng.uniform(1.2, 2.7)), int(rng.integers(0, 4)), rng.random() < .3, float(rng.uniform(0, 1.6))))
        at += float(rng.uniform(1.7, 3.3))
    drops = [(float(rng.uniform(6, 9.5)), float(rng.uniform(0, 32)), int(rng.integers(0, 4))) for _ in range(2)]
    for n, (y, size, phase, teal, out) in enumerate(lumps):
        if look == "fall" and (n + frame) % (2 + frame):
            continue
        inks = HIGH if size > 2.2 else LOW
        size *= grown * ((1, .78, .5, .8)[(frame + phase) % 4] if look == "boil" else 1)
        for wrap in (-32, 0, 32):
            heap(p, size * .85 + out, y + wrap, size, teal, inks)
    for x, y, phase in drops:
        if look == "boil" and (frame + phase) % 4 == 0:
            p.dot(x, y, .62, LOW[1 + (phase & 1)])
    return p.image()


def surge(kind, frame):
    """One of the larger bursts thrown up beside the beam (right-hand edge): an uneven heap of lumps that climbs, breaks
    into beads and falls back, with a few drops flung clear of it."""
    rng = np.random.default_rng(90 + kind)
    reach, count, fat = ((6, 5, 2.0), (10, 7, 2.7), (15, 10, 3.3))[kind]
    lumps = []
    for n in range(count):
        far = (n + rng.uniform(.2, 1)) / count
        turn = rng.uniform(-1.25, .45)
        lumps.append((far, turn * far ** .5, fat * (1 - far * .6) * rng.uniform(.8, 1.15), rng.random() < .25))
    drops = [(rng.uniform(1.15, 1.6), rng.uniform(-1.3, .5)) for _ in range(1 + kind)]
    grown = (.45, .8, 1, .95, .7)[frame]
    p = Plate(24, 32, (0, 20))
    for far, turn, size, teal in sorted(lumps, reverse=True):
        x, y = np.cos(turn) * far * reach * grown + size * .7, np.sin(turn) * far * reach * grown
        if frame == 3:
            size *= .8 if far > .4 else .55
        if frame == 4:
            size, y = (size * .45 if far > .3 else 0), y + 2.5
        heap(p, x, y, size, teal, HIGH)
    for far, turn in drops:
        if 0 < frame < 4:
            lift = (0, .75, 1, 1.1)[frame]
            p.dot(np.cos(turn) * far * reach * lift, np.sin(turn) * far * reach * lift + (frame == 3) * 1.5, .62, HIGH[2 if frame < 3 else 1])
    return p.image()


def spray():
    frames, tags = [], []
    for name, seed in (("a", 61), ("b", 67), ("c", 73)):
        for look, count in (("rise", 1), ("boil", 4), ("fall", 2)):
            tags.append((f"{look}_{name}", len(frames), len(frames) + count - 1))
            frames += [foam(seed, look, f) for f in range(count)]
    save("bosses/crown_spray", frames, tags, 55, (0, 0))
    frames = [surge(kind, f) for kind in range(3) for f in range(5)]
    save("bosses/crown_surge", frames, [(name, k * 5, k * 5 + 4) for k, name in enumerate(("small", "mid", "large"))], 40, (0, 20))


JOBS = {"lance/prisms": prisms, "lance/trails": trails, "lance/beam": beam, "lance/spray": spray, "lance/scar": scar}
