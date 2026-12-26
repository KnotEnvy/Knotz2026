"""Beams drawn in lengths that tile: a thread that swells and charges, the snap, the burning beam with an edge that
moves, and the pieces it breaks into. HALCYON's are quills of light with barbs; the void ones have a black heart; the
mirror's are hard and cold with a fringe of split light, and come in every slope the satellite sweeps through."""
import numpy as np

import aseio
import palette
from palette import ART, rgb

LONG, CHUNK, SLOPES = 48, 8, 24
STATES = (("far", 1), ("thread", 2), ("swell", 2), ("charge", 2), ("snap", 1), ("full", 3), ("break", 3))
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
        centre = (self.lo + self.hi) // 2
        if state == "far":
            self.band(centre, centre, "deep")
            self.band(centre, centre, "body", runs(self.rng, self.length, (2, 5), (4, 9)))
        elif state == "thread":
            self.band(centre, centre, "warm")
            self.band(centre, centre, "hot", runs(self.rng, self.length, (2, 4), (4, 9)))
            self.marks("body", (1, 2), (5, 9))
        elif state == "swell":
            self.band(centre - 1, centre + 1, "body")
            self.band(centre, centre, "hot")
            self.band(centre, centre, "warm", runs(self.rng, self.length, (1, 2), (5, 9)))
            self.marks("warm", (1, 3), (4, 7))
        else:
            self.band(centre - 2, centre + 2, "body")
            self.band(centre - 1, centre + 1, "warm" if frame else "hot")
            self.band(centre, centre, "hot")
            self.marks("hot" if frame else "warm", (3, 6), (2, 3))

    def burn(self, frame, snap=False):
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
            self.burn(frame, True)
        elif state == "full":
            self.burn(frame)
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


def mote(style, frame):
    img = np.zeros((5, 5, 4), np.uint8)
    for (x, y), ink in {0: {(2, 2): "warm", (1, 2): "deep", (3, 2): "deep", (2, 1): "deep", (2, 3): "deep"},
                        1: {(2, 2): "hot", (2, 1): "body", (2, 3): "body", (1, 2): "body", (3, 2): "body", (2, 0): "deep", (2, 4): "deep"},
                        2: {(2, 2): "body", (1, 1): "deep", (3, 3): "deep"}}[frame].items():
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


def lattice(name, style, wide=9, seed=11):
    """HALCYON's bars: lengths that run down the screen and lengths that run across it, with a cap for the open end."""
    for way in ("down", "level"):
        frames, tags, ms, mid = [], [], [], 0
        for state, count in STATES[1:]:
            first = len(frames)
            for f in range(count):
                img, mid = upright(Strip(style, wide, LONG, seed + len(frames)).draw(state, f))
                frames.append(img if way == "down" else across(img))
                ms.append(50 if state in ("snap", "break") else 70)
            tags.append((state, first, len(frames) - 1))
        if way == "level":
            caps = [cap(style, wide, f, seed + 40 + f) for f in range(3)]
            tall = frames[0].shape[0]
            for c in caps:
                canvas = np.zeros((tall, LONG, 4), np.uint8)
                canvas[:, LONG - c.shape[1]:] = c[:tall]
                frames.append(canvas)
                ms.append(70)
            tags.append(("cap", len(frames) - 3, len(frames) - 1))
        save(f"bosses/{name}_{way}", frames, tags, ms, (mid, 0) if way == "down" else (LONG, mid))
    lights(f"bosses/{name}_light", style, seed)


def lights(path, style, seed):
    frames = pad([flare(style, f, seed + f) for f in range(3)] + [mote(style, f) for f in range(3)])
    side = frames[0].shape[0]
    save(path, frames, [("flare", 0, 2), ("mote", 3, 5)], [60] * 6, (side // 2, side // 2))


def mirror(seed=23):
    """The echoes' rail, and the satellite's beam at every lean from upright to nearly level."""
    frames, tags, ms, mid = [], [], [], 0
    for state, count in STATES[1:]:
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


def arcs(seed=57):
    """HALCYON's static: short lengths of lightning for every heading a ring can take, thin while it gathers, live when it is near, thick as it goes off."""
    from spray import Plate
    rng = np.random.default_rng(seed)
    frames = []
    for state in range(3):
        for turn in range(8):
            a = turn * np.pi / 8
            ux, uy = np.cos(a), np.sin(a)
            for look in range(2):
                p = Plate(17, 17)
                ends = np.linspace(-6.5, 6.5, 5 + state)
                points = [(ux * s - uy * off, uy * s + ux * off) for s, off in zip(ends, rng.uniform(-1.7 - state * .3, 1.7 + state * .3, len(ends)))]
                for wide, ink in (((.75, ("cobalt", 3)),), ((1.25, ("cobalt", 3)), (.55, ("aqua", 4))), ((2.1, ("cobalt", 3)), (1.3, ("aqua", 3)), (.6, ("aqua", 4))))[state]:
                    for start, end in zip(points, points[1:]):
                        p.line(start, end, wide, ink, wide * .8)
                if state == 2:
                    for start in points[1:-1:2]:
                        off = rng.choice((-1, 1)) * rng.uniform(3, 5)
                        p.line(start, (start[0] - uy * off + ux * 1.5, start[1] + ux * off + uy * 1.5), .7, ("aqua", 3), .3)
                frames.append(p.image())
    save("bosses/halcyon_emp", frames, [("gather", 0, 15), ("live", 16, 31), ("pulse", 32, 47)], [80] * 48, (8, 8))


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
