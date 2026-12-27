"""Beams drawn in lengths that tile: a thread that swells and charges, the snap, the burning beam with an edge that
moves, and the pieces it breaks into. HALCYON's are quills of light with barbs; the void ones have a black heart; the
mirror's are hard and cold with a fringe of split light, and come in every slope the satellite sweeps through."""
import numpy as np

import aseio
import palette
from palette import ART, rgb

LONG, CHUNK, SLOPES = 48, 8, 24
BACKING = ("chrome", 0)
STATES = (("thread", 2), ("swell", 2), ("charge", 2), ("snap", 1), ("full", 3), ("break", 3))
ROSE = dict(hot=("danger", 4), warm=("danger", 3), body=("danger", 2), deep=("danger", 1), dark=("danger", 0), fleck=("fire", 5), tip=("fire", 4),
            heart=None, barbs=True)
VOID = dict(hot=("violet", 4), warm=("violet", 3), body=("violet", 2), deep=("violet", 1), dark=("violet", 0), fleck=("violet", 4), tip=("cobalt", 3),
            heart=("chrome", 0), barbs=True)
MIRROR = dict(hot=("danger", 4), warm=("danger", 3), body=("danger", 2), deep=("danger", 1), dark=("danger", 0), fleck=("aqua", 4), tip=("aqua", 3),
              heart=None, barbs=False)
INKS = [(f"{r} {i}", c) for r in ("danger", "fire", "violet", "cobalt", "aqua", "chrome") for i, c in enumerate(palette.RAMPS[r])]


def runs(rng, length, on, off):
    """Irregular stretches along a beam: True for lengths drawn from `on`, False for gaps drawn from `off`."""
    out = np.zeros(length, bool)
    at = int(rng.integers(0, off[1]))
    while at < length:
        n = int(rng.integers(on[0], on[1] + 1))
        out[at:at + n] = True
        at += n + int(rng.integers(off[0], off[1] + 1))
    return out


class Strip:
    """A length of beam as rows of (offset from the centre line, colour). `wide` is the number of deadly pixels across."""

    def __init__(self, style, wide, length, seed):
        self.style, self.wide, self.length = style, wide, length
        self.lo, self.hi = -(wide // 2), wide - wide // 2 - 1
        self.rng = np.random.default_rng(seed)
        self.rows = [dict() for _ in range(length)]

    def put(self, row, dx, ink):
        if ink and 0 <= row < self.length:
            self.rows[row][dx] = self.style[ink] if isinstance(ink, str) else ink

    def band(self, lo, hi, ink, keep=None):
        for r in range(self.length):
            if keep is None or keep[r]:
                for dx in range(lo, hi + 1):
                    self.put(r, dx, ink)

    def marks(self, ink, on, off, inset=0):
        """Motes on the two edges of the deadly band, so its width is known before it burns."""
        for dx in (self.lo + inset, self.hi - inset):
            self.band(dx, dx, ink, runs(self.rng, self.length, on, off))

    def thread(self, state, frame):
        """The warning stays a thin line in colour to its last tick, where it trembles and its motes close in: white is the beam's."""
        centre, reach = (self.lo + self.hi) // 2, 3 if state == "charge" else 1
        for dx in (centre - reach, centre + reach):
            self.band(dx, dx, BACKING)
        if state == "thread":
            self.band(centre, centre, "body")
            self.band(centre, centre, "warm", runs(self.rng, self.length, (2, 4), (4, 9)))
            self.marks("body", (1, 2), (5, 9))
        elif state == "swell":
            self.band(centre, centre, "warm")
            self.band(centre, centre, "body", runs(self.rng, self.length, (1, 2), (5, 9)))
            self.marks("warm", (1, 3), (4, 7))
        else:
            shaken = runs(self.rng, self.length, (2, 5), (2, 5))
            for r in range(self.length):
                at = centre + ((1 if frame else -1) if shaken[r] else 0)
                for dx, ink in ((-1, "body"), (1, "body"), (0, "warm")):
                    self.put(r, at + dx, ink)
            self.marks("warm", (2, 4), (2, 4), frame)

    def burn(self, snap=False):
        s, lo, hi = self.style, self.lo, self.hi
        if snap:
            self.band(lo - 1, hi + 1, "warm")
            self.band(lo, hi, "hot")
            for dx in (lo - 2, hi + 2):
                self.band(dx, dx, "body", runs(self.rng, self.length, (2, 6), (1, 4)))
            return
        self.band(lo, hi, "body")
        self.band(lo + 1, hi - 1, "warm")
        self.band(lo + 2, hi - 2, "hot")
        if s["heart"]:
            self.band(0, 0, s["heart"], runs(self.rng, self.length, (5, 14), (1, 3)))
        else:
            for dx in (lo + 2, hi - 2):
                self.band(dx, dx, "fleck", runs(self.rng, self.length, (2, 5), (7, 16)))
        for side, edge in ((-1, lo - 1), (1, hi + 1)):
            lit = runs(self.rng, self.length, (2, 6), (3, 9))
            self.band(edge, edge, "deep" if s["barbs"] else "tip", lit)
            if s["barbs"]:
                for r in np.nonzero(lit & ~np.roll(lit, 1))[0]:
                    if self.rng.random() < .7:
                        self.put(r, edge, "body")
                        self.put(r - 1, edge + side, "body")
                        if self.rng.random() < .5:
                            self.put(r - 2, edge + 2 * side, "tip")
            else:
                for r in np.nonzero(lit & ~np.roll(lit, 1))[0][::3]:
                    for k in (-1, 0, 1):
                        self.put(r + k, edge, "fleck")
                    self.put(r, edge + side, "fleck")

    def shatter(self, frame):
        lo, hi = self.lo, self.hi
        if frame == 0:
            for dx in (lo, lo + 1, hi - 1, hi):
                self.band(dx, dx, "body", runs(self.rng, self.length, (3, 8), (1, 4)))
            for dx in (lo + 1, hi - 1):
                self.band(dx, dx, "warm", runs(self.rng, self.length, (1, 4), (3, 8)))
            self.band((lo + hi) // 2, (lo + hi) // 2, "deep", runs(self.rng, self.length, (2, 5), (4, 9)))
        else:
            for dx in range(lo - 1, hi + 2, 2):
                self.band(dx, dx, "deep" if frame == 1 else "dark", runs(self.rng, self.length, (1, 3) if frame == 1 else (1, 2), (6, 14) if frame == 1 else (10, 22)))
            if frame == 1:
                for dx in (lo, hi):
                    self.band(dx, dx, "body", runs(self.rng, self.length, (1, 2), (9, 18)))

    def draw(self, state, frame):
        if state == "snap":
            self.burn(True)
        elif state == "full":
            self.burn()
        elif state == "break":
            self.shatter(frame)
        else:
            self.thread(state, frame)
        return self


def upright(strip, shear=0, stretch=1.0):
    """The strip as an image running down the page; each chunk of rows leans `shear` pixels and starts again."""
    margin = 4
    spread = int(np.ceil((strip.hi + 3) * stretch)) + abs(shear) + margin
    img = np.zeros((strip.length, 2 * spread + 1, 4), np.uint8)
    for r, row in enumerate(strip.rows):
        lean = int(round((r % CHUNK) * shear / CHUNK))
        for dx, ink in row.items():
            a, b = (dx - .5) * stretch, (dx + .5) * stretch
            for x in range(int(np.floor(a + .5)), max(int(np.floor(a + .5)) + 1, int(np.floor(b + .5)))):
                img[r, spread + lean + x] = (*rgb(*ink), 255)
    return img, spread


def across(img):
    """The same strip lying down, burning towards its right end."""
    return np.ascontiguousarray(img.transpose(1, 0, 2))


def cap(style, wide, frame, seed):
    """The end of a level beam: the body closes round a hot nose and throws a few sparks back along its sides."""
    strip = Strip(style, wide, 24, seed).draw("full", frame)
    img, mid = upright(strip)
    lo, hi = strip.lo, strip.hi
    for r, cut in ((0, 2), (1, 1)):
        for dx in list(range(lo - 3, lo + cut)) + list(range(hi - cut + 1, hi + 4)):
            img[r, mid + dx] = 0
    for dx in range(lo + 2, hi - 1):
        img[0, mid + dx] = (*rgb(*style["warm"]), 255)
        img[1, mid + dx] = (*rgb(*style["hot"]), 255)
    rng = np.random.default_rng(seed + 7)
    for side in (-1, 1):
        for k in range(2):
            r, out = int(rng.integers(2, 9)), int(rng.integers(2, 5))
            x = mid + (lo - out if side < 0 else hi + out)
            img[r, x] = (*rgb(*style["tip"]), 255)
            img[r + 1, x - side] = (*rgb(*style["body"]), 255)
    return across(img[::-1])


def flare(style, frame, seed, size=25):
    """Where a beam leaves its maker: a white knot with uneven arms."""
    from spray import Plate
    rng = np.random.default_rng(seed)
    p = Plate(size, size)
    arms = [(a + rng.uniform(-.25, .25), rng.uniform(5, 10.5) * (1.15 if frame == 1 else 1)) for a in np.arange(5) * np.pi * 2 / 5 + frame * .5]
    for ink, grow in ((style["deep"], 1.6), (style["body"], .9)):
        for a, reach in arms:
            p.line((0, 0), (np.cos(a) * reach, np.sin(a) * reach), 1.4 + grow, ink, .4)
        p.dot(0, 0, 4.4 + grow, ink)
    for a, reach in arms:
        p.line((0, 0), (np.cos(a) * reach * .7, np.sin(a) * reach * .7), 1.3, style["warm"], .3)
    p.dot(0, 0, 4.0, style["warm"])
    p.dot(0, 0, 2.9 + (frame == 1) * .6, style["hot"])
    return p.image()


MOTES = (((2, 2, "body"), (1, 1, "deep"), (2, 3, "deep")),
         ((2, 2, "warm"), (1, 1, "body"), (1, 2, "deep"), (3, 2, "body"), (2, 3, "body"), (3, 4, "deep")),
         ((2, 2, "body"), (1, 1, "deep"), (3, 3, "deep")),
         ((1, 2, "deep"), (2, 2, "body")),
         ((0, 2, "deep"), (1, 2, "body"), (2, 2, "warm"), (3, 2, "hot"), (1, 3, "deep")),
         ((2, 1, "body"), (2, 2, "hot"), (2, 3, "warm"), (3, 2, "deep"), (2, 4, "deep")))


def mote(style, frame):
    """A glint at a beam's source (three frames), then a spark that crosses the sweep: born, running, landed."""
    img = np.zeros((5, 5, 4), np.uint8)
    for x, y, ink in MOTES[frame]:
        img[y, x] = (*rgb(*style[ink]), 255)
    return img


def pad(images):
    h, w = max(i.shape[0] for i in images), max(i.shape[1] for i in images)
    out = []
    for i in images:
        canvas = np.zeros((h, w, 4), np.uint8)
        y, x = (h - i.shape[0]) // 2, (w - i.shape[1]) // 2
        canvas[y:y + i.shape[0], x:x + i.shape[1]] = i
        out.append(canvas)
    return out


def save(path, frames, tags, ms, pivot):
    aseio.write(ART / f"{path}.aseprite", frames[0].shape[1::-1], [("art", frames)], ms, tags, [("pivot", [(0, *pivot)])], INKS)


def held(rng, length, values, hold):
    """A value kept for a stretch, then another: the slow unevenness of a flame along its length."""
    out, at = np.zeros(length, int), 0
    while at < length:
        n = int(rng.integers(hold[0], hold[1] + 1))
        out[at:at + n] = rng.choice(values)
        at += n
    return out


class Breath:
    """HALCYON's beam is breathed, not fired: a plume whose core swells and narrows as it streams away from her, whose
    edge peels off in tongues, and which is never narrower than what it kills. `wide` is the deadly width."""
    FLOW, REACH = LONG // 4, 8

    def __init__(self, style, wide, seed):
        self.style, self.half = style, wide // 2
        rng = self.rng = np.random.default_rng(seed)
        self.edge = {side: self.half + held(rng, LONG, (0, 0, 1), (4, 9)) for side in (-1, 1)}
        self.core = {side: held(rng, LONG, (1, 1, 2), (4, 10)) for side in (-1, 1)}
        self.warm = {side: held(rng, LONG, (1, 1, 2), (3, 8)) for side in (-1, 1)}
        self.heart = runs(rng, LONG, (6, 14), (1, 3))
        self.sparks = [(int(rng.integers(0, LONG)), int(rng.choice((-1, 1)))) for _ in range(3)]
        self.wander = held(rng, LONG, (-1, 0, 0, 1), (5, 10))
        self.order = rng.permutation(LONG)

    def blank(self, length=LONG):
        return np.zeros((length, 2 * self.REACH + 1, 4), np.uint8)

    def put(self, img, row, dx, ink):
        if abs(dx) <= self.REACH:
            img[row % img.shape[0], self.REACH + dx] = (*rgb(*(self.style[ink] if isinstance(ink, str) else ink)), 255)

    def row(self, img, at, source, swell=0, to=None):
        """One row across the plume, taken `source` rows along its pattern."""
        s, r = self.style, source % LONG
        for side in (-1, 1):
            core = min(self.core[side][r] + swell, self.half - 1)
            warm = min(core + self.warm[side][r], self.half)
            for a in range(0 if side > 0 else 1, self.edge[side][r] + 1):
                ink = "hot" if a < core else "warm" if a < warm else "body"
                if s["heart"] and a < core - 1:
                    ink = s["heart"]
                self.put(img, at if to is None else to, side * a, ink)

    def burn(self, frame, snap=False):
        img, shift = self.blank(), -frame * self.FLOW
        for r in range(LONG):
            self.row(img, r, r + shift, 2 if snap else frame == 2)
        for side in (-1, 1):
            edge = np.roll(self.edge[side], -shift)
            for r in range(LONG):
                if snap:
                    if self.heart[r]:
                        self.put(img, r, side * (edge[r] + 1), "warm")
                    continue
                if edge[r] > self.half and edge[(r + 1) % LONG] == self.half:
                    for k, (out, ink) in enumerate(((1, "body"), (1, "deep"), (2, "deep"), (3, "tip"))):
                        self.put(img, r + 1 + k, side * (self.half + out), ink)
        if not snap:
            for r, side in self.sparks:
                self.put(img, r - shift, side * (self.core[side][r % LONG] + 1), "fleck")
        return img

    def warn(self, state, frame):
        """Before it burns: a thread down the middle, and sparks that start exactly on the deadly edge and are drawn in."""
        img = self.blank()
        level = ("thread", "swell", "charge").index(state)
        for r in range(LONG):
            mid = self.wander[r] if level < 2 else self.wander[(r + frame * 7) % LONG]
            if level == 0:
                self.put(img, r, mid, "body" if self.heart[(r + frame * 3) % LONG] else "deep")
            elif level == 1:
                self.put(img, r, mid, "warm" if self.heart[(r + frame * 3) % LONG] else "body")
                if self.core[1][r] > 1:
                    self.put(img, r, mid + (1 if self.wander[r] <= 0 else -1), "body")
            else:
                for dx, ink in ((-1, "body"), (1, "body"), (0, "warm")):
                    self.put(img, r, mid + dx, ink)
            lit = np.nonzero(img[r, :, 3])[0]
            for x in (lit[0] - 1, lit[-1] + 1):
                img[r, x] = (*rgb(*BACKING), 255)
        gap = (12, 8, 6)[level]
        for n, r in enumerate(range(0, LONG, gap)):
            for side in (-1, 1):
                at = r + (gap // 2 if side > 0 else 0) + int(self.order[n] % 2)
                step = (frame + (0, 2, 1, 3)[n % 4] + (side > 0)) % 4
                edge = side * self.half
                if step == 0:
                    self.put(img, at, edge, ("body", "warm", "warm")[level])
                    if level:
                        self.put(img, at - 1, edge, "body")
                elif step == 1:
                    self.put(img, at + 1, edge - side, ("body", "warm", "warm")[level])
                    self.put(img, at, edge, "deep")
                elif step == 2:
                    self.put(img, at + 2, edge - side * 2, ("deep", "body", "warm")[level])
                    if level == 2:
                        self.put(img, at + 1, edge - side, "deep")
                elif level:
                    self.put(img, at + 3, edge - side * 3, "deep")
        return img

    def part(self, frame):
        """It ends as breath does: the stream comes apart into lengths, the lengths into wisps."""
        whole, img = self.burn(0), self.blank()
        keep = runs(self.rng, LONG, ((8, 15), (3, 7), (1, 3))[frame], ((2, 4), (5, 9), (9, 16))[frame])
        lower = {tuple(rgb(*self.style[a])): self.style[b] for a, b in (("hot", "warm"), ("warm", "body"), ("body", "deep"), ("deep", "dark"))}
        for r in np.nonzero(keep)[0]:
            lean = (1, 2, 3)[frame] * (1 if (r // 9) % 2 else -1)
            ends = min(k for k in range(1, 4) if not keep[(r - k) % LONG] or not keep[(r + k) % LONG] or k == 3)
            for x in range(whole.shape[1]):
                if not whole[r, x, 3] or abs(x - self.REACH) > min((2, 1, 0)[frame], ends - 1):
                    continue
                ink = tuple(whole[r, x, :3])
                for _ in range(frame + 1):
                    ink = tuple(rgb(*lower.get(ink, self.style["dark"])))
                if 0 <= x + lean < whole.shape[1]:
                    img[r, x + lean] = (*ink, 255)
        return img

    def throat(self, frame):
        """Where it leaves her it is widest and whitest, and flame stands off its shoulders."""
        img = self.blank(20)
        for r in range(20):
            self.row(img, 0, r - frame * self.FLOW, 2 if r < 9 else 1, to=r)
            wide = self.half + (1 if r < 2 else 3 if r < 7 else 2 if r < 11 else 1 if r < 16 else 0) + (1 < r < 9 and (r + frame) % 4 == 0)
            for side in (-1, 1):
                for a in range(self.half, wide + 1):
                    self.put(img, r, side * a, "body" if a == wide else "warm" if a >= wide - 1 else "hot")
        for k, side in enumerate((-1, 1, -1)):
            r = (2 + k * 5 + frame * 2) % 14
            self.put(img, r, side * (self.half + 4), "deep")
            self.put(img, r + 1, side * (self.half + 5), "tip")
        return img

    def nose(self, frame):
        """The far end of a level beam: the stream closes to a point that licks forward and back."""
        long = 24
        img = self.blank(long)
        reach = (0, 2, 1, 3)[frame]
        for r in range(long):
            left = long - 1 - reach - r
            if left < 0:
                continue
            full = self.blank(1)
            self.row(full, 0, r - frame * self.FLOW)
            limit = self.half + 1 if left > 9 else max(0, int(round(np.sqrt(left / 9) * (self.half + 1))))
            for x in range(full.shape[1]):
                if full[0, x, 3] and abs(x - self.REACH) <= limit:
                    img[r, x] = full[0, x]
            if left <= 9:
                for side in (-1, 1):
                    self.put(img, r, side * limit, "body")
        for k, side in enumerate((-1, 1)):
            self.put(img, long - 2 - reach - k * 3, side * (2 + k), "tip")
        self.put(img, long - 1 - reach + 1 if reach < 3 else long - 1, 0, "warm")
        return img


BREATH = (("thread", 4), ("swell", 4), ("charge", 4), ("snap", 1), ("full", 4), ("break", 3))


def lattice(name, style, wide=9, seed=11):
    """HALCYON's bars: lengths that run down the screen with a throat where they leave her, and lengths that run across it with a nose for the open end."""
    for way in ("down", "level"):
        breath = Breath(style, wide, seed)
        turn = (lambda i: i) if way == "down" else across
        frames, tags, ms = [], [], []
        for state, count in BREATH:
            first = len(frames)
            for f in range(count):
                frames.append(turn(breath.burn(f, state == "snap") if state in ("snap", "full") else breath.part(f) if state == "break" else breath.warn(state, f)))
                ms.append(50 if state in ("snap", "break") else 70)
            tags.append((state, first, len(frames) - 1))
        for f in range(4):
            end = breath.throat(f) if way == "down" else breath.nose(f)
            canvas = breath.blank()
            if way == "down":
                canvas[:end.shape[0]] = end
            else:
                canvas[LONG - end.shape[0]:] = end
            frames.append(turn(canvas))
            ms.append(70)
        tags.append(("throat" if way == "down" else "cap", len(frames) - 4, len(frames) - 1))
        save(f"bosses/{name}_{way}", frames, tags, ms, (Breath.REACH, 0) if way == "down" else (LONG, Breath.REACH))


def lights(path, style, seed):
    frames = pad([flare(style, f, seed + f) for f in range(3)] + [mote(style, f) for f in range(6)])
    side = frames[0].shape[0]
    save(path, frames, [("flare", 0, 2), ("mote", 3, 5), ("spark", 6, 8)], [60] * 9, (side // 2, side // 2))


def mirror(seed=23):
    """The echoes' rail, and the satellite's beam at every lean from upright to nearly level."""
    frames, tags, ms, mid = [], [], [], 0
    for state, count in STATES:
        first = len(frames)
        for f in range(count):
            img, mid = upright(Strip(MIRROR, 6, LONG, seed + len(frames)).draw(state, f))
            frames.append(img)
            ms.append(50 if state in ("snap", "break") else 70)
        tags.append((state, first, len(frames) - 1))
    save("enemies/mirror_rail", frames, tags, ms, (mid, 0))
    frames, tags, ms = [], [], []
    widest = SLOPES + int(np.ceil(7 * np.hypot(1, SLOPES / CHUNK))) + 5
    for state, count in STATES:
        first = len(frames)
        for f in range(count):
            for lean in range(SLOPES + 1):
                img, mid = upright(Strip(MIRROR, 8, 3 * CHUNK, seed + 100 + len(frames)).draw(state, f), lean, np.hypot(1, lean / CHUNK))
                canvas = np.zeros((3 * CHUNK, 2 * widest + 1, 4), np.uint8)
                canvas[:, widest - mid:widest - mid + img.shape[1]] = img
                frames.append(canvas)
                ms.append(60)
        tags.append((state, first, len(frames) - 1))
    save("enemies/mirror_sweep", frames, tags, ms, (widest, 0))
    lights("enemies/mirror_light", MIRROR, seed)


STRIKES = (("short", 22, 0), ("mid", 40, 0), ("long", 62, 1))
RING = 72


def strike(rng, long, barbs):
    """One torn length of HALCYON's static, as knots in (along the ring, inward) with the place it strikes at the origin: a tail flung
    outward behind it and a thorn driven in toward the middle. `reach` and `forks` are what the pulse adds."""
    tail, at = [], -float(long)
    while at < -3:
        flung = 3 * (at / long) ** 2
        tail.append((at, rng.uniform(-1.6, 1.6) - flung))
        at += rng.uniform(4.5, 9)
    lean, deep = rng.uniform(2, 4.5), rng.uniform(11, 14) + long * .07
    thorn = [(0, 0), (lean * .35 + rng.uniform(.6, 1.4), deep * .45), (lean * .7 - rng.uniform(.4, 1), deep * .72), (lean, deep)]
    spurs = []
    for k in range(barbs):
        s, v = tail[int(rng.integers(len(tail) // 3, len(tail) // 2 + 1)) - k]
        spurs.append([(s, v), (s + rng.uniform(1, 2), v + rng.uniform(3, 4.5)), (s + rng.uniform(2.5, 4), v + rng.uniform(6, 10))])
    forks = [[thorn[1], (thorn[1][0] + rng.uniform(4, 5.5), thorn[1][1] + rng.uniform(4, 6))]]
    return dict(tail=tail, thorn=thorn, spurs=spurs, forks=forks, reach=rng.uniform(4, 6))


def struck(shape, turn, pulse, size=121):
    """The same strike at one of sixteen places round the ring, drawn pixel by pixel there, never turned as a picture."""
    a = turn * np.pi / 8
    out, tan = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)])
    mid = size // 2
    ys, xs = np.mgrid[0:size, 0:size]
    body, core = np.zeros((size, size), int), np.zeros((size, size), int)

    def place(s, v):
        bend = s / RING
        return mid + tan * RING * np.sin(bend) - out * (v + RING * (1 - np.cos(bend)))

    def stroke(knots, wide, heat):
        """wide and heat run from the first knot to the last: half a pixel is a hairline, the core is its hot middle."""
        spots = [place(*k) for k in knots]
        steps = [max(1, int(np.ceil(np.abs(q - p).max() * 2))) for p, q in zip(spots, spots[1:])]
        total, done = sum(steps), 0
        for p, q, n in zip(spots, spots[1:], steps):
            for i in range(n + 1):
                k = (done + i) / total
                at, reach, level = p + (q - p) * i / n, wide[0] + (wide[1] - wide[0]) * k, int(round(heat[0] + (heat[1] - heat[0]) * k))
                x, y = np.rint(at).astype(int)
                core[y, x] = max(core[y, x], level)
                if reach > .75:
                    near = np.hypot(xs - at[0], ys - at[1]) < reach
                    body[near] = np.maximum(body[near], max(2, level - 1))
            done += n

    thorn = list(shape["thorn"])
    if pulse:
        thorn[-1] = (thorn[-1][0] + 1, thorn[-1][1] + shape["reach"])
    stroke(shape["tail"] + [(0, 0)], (.9, 2.1 if pulse else 1.7), (2, 4))
    stroke(thorn, (2.6 if pulse else 2.2, .6), (4, 4))
    for spur in shape["spurs"]:
        stroke(spur, (1.5 if pulse else 1.2, .5), (4, 3))
    if pulse:
        for fork in shape["forks"]:
            stroke(fork, (1.0, .5), (4, 3))
    lit = (body > 0) | (core > 0)
    grown = lit.copy()
    grown[1:] |= lit[:-1]
    grown[:-1] |= lit[1:]
    grown[:, 1:] |= lit[:, :-1]
    grown[:, :-1] |= lit[:, 1:]
    img = np.zeros((size, size, 4), np.uint8)
    img[grown] = (*rgb("violet", 0), 255)
    for level in range(1, 5):
        img[(body == level) & (core == 0)] = (*rgb("violet", level), 255)
    for level in range(1, 5):
        img[core == level] = (*rgb("violet", level), 255)
    return img


def arcs(seed=57):
    """HALCYON's static closing on the player: torn lengths of lightning, long and short, each with a tail behind it and a point
    driven inward. Two looks of each length to flicker between, alive and as the pulse goes off, at sixteen places round the ring."""
    rng = np.random.default_rng(seed)
    frames, tags = [], []
    for pulse in (False, True):
        for name, long, barbs in STRIKES:
            tags.append((f"{'pulse' if pulse else 'live'}_{name}", len(frames), len(frames) + 31))
            looks = [strike(np.random.default_rng(seed + long * 7 + look), long, barbs) for look in range(2)]
            frames += [struck(looks[look], turn, pulse) for turn in range(16) for look in range(2)]
    save("bosses/halcyon_emp", frames, tags, [80] * len(frames), (60, 60))


def underglow():
    """Fire under cloud: the undersides of the billows catch it, nearest first and hottest, then the light draws back and is gone."""
    from spray import Plate
    for name, (w, h), count, seed in (("small", (97, 65), 9, 5), ("large", (193, 121), 22, 9)):
        rng = np.random.default_rng(seed)
        lobes = sorted(((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(7, 15)) for _ in range(count * 3)), key=lambda l: np.hypot(l[0], l[1]))
        lobes = [l for l in lobes if np.hypot(l[0], l[1]) < 1][:count]
        frames = []
        for reach, power in ((.4, .6), (.7, .85), (1, 1), (1, .9), (1, .7), (.9, .5), (.75, .32), (.55, .18)):
            p = Plate(w, h)
            for ux, uy, size in lobes:
                far = np.hypot(ux, uy)
                if far > reach:
                    continue
                cx, cy = ux * (w / 2 - 15), uy * (h / 2 - 15)
                heat = power * (1 - far / (reach + .25))
                inside = np.hypot(p.x - cx, p.y - cy) < size
                cap = inside & (p.y - cy > size * (1 - .9 * heat - .12))
                p.paint(cap, ("fire", 1))
                p.paint(cap & (np.hypot(p.x - cx, p.y - cy) > size - 1.6 - heat * 2), ("fire", 2))
                if heat > .45:
                    p.paint(cap & (np.hypot(p.x - cx, p.y - cy) > size - 1.2) & (np.abs(p.x - cx) < size * .7), ("fire", 4 if heat > .7 else 3))
            frames.append(p.image())
        save(f"bosses/halcyon_glow_{name}", frames, [("burn", 0, 7)], [60, 60, 80, 90, 110, 130, 150, 170], (w // 2, h // 2))


JOBS = {"beams/halcyon": lambda: lattice("halcyon_beam", ROSE), "beams/void": lambda: lattice("halcyon_void", VOID, seed=31), "beams/mirror": mirror, "beams/emp": arcs, "beams/underglow": underglow}
