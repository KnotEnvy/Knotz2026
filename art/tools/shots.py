"""Enemy fire by who fires it. A colour means the same thing in every sector; the form belongs to the fleet.
Sector 1 fires brass shells with a copper band, sector 2 hot rivets, sector 3 cut glass, sector 4 tracer in
links out of a dark case, sector 5 cinders that flake and sector 6 lights carried in machined steel.
Each flagship has one shot of her own."""
import numpy as np

import forge
import palette
from palette import rgb

for name in ("bullets", "fleet", "atlas", "meridian", "sector4", "sector6", "skyforge", "squadrons", "effects"):
    palette.RAMPS.update(palette.load(name))

RIM = ("steel", 0)
HOT = ("ivory", 5)
SCALE = 8
TURNS = 16


def frame(k, size):
    """Sub-pixel coordinates along the flight path and across it, and which flank faces the light."""
    yy, xx = (np.mgrid[0:size * SCALE, 0:size * SCALE] + 0.5) / SCALE - size / 2
    a = k * np.pi / 8
    lit = 1 if -np.cos(a) - np.sin(a) > 0 else -1
    return xx * np.sin(a) - yy * np.cos(a), (xx * np.cos(a) + yy * np.sin(a)) * lit


def settle(value, size, weights):
    """Each pixel takes the class covering most of it; a weight above one keeps a thin part alive."""
    blocks = value.reshape(size, SCALE, size, SCALE).transpose(0, 2, 1, 3).reshape(size, size, -1)
    counts = np.stack([(blocks == v).sum(-1) * (1.0 if v < 0 else weights[v]) for v in range(-1, len(weights))], -1)
    return counts.argmax(-1) - 1


def rimmed(shape, inks, bare=()):
    """Colour the classes and close the outline in near-black; bare classes are loose sparks and get none."""
    body = (shape >= 0) & ~np.isin(shape, bare)
    near = np.zeros_like(body)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        near |= np.roll(body, (dy, dx), (0, 1))
    out = np.zeros((*shape.shape, 4), np.uint8)
    out[near & (shape < 0)] = (*rgb(*RIM), 255)
    for value, ink in enumerate(inks):
        out[shape == value] = (*rgb(*ink), 255)
    return out


def ogive(u, v, base, shoulder, tip, half, power=2.0):
    """A shell: straight sides from the base to the shoulder, then a nose that closes to the tip."""
    t = np.clip((u - shoulder) / (tip - shoulder), 0, 1)
    return (u > base) & (u < tip) & (np.abs(v) < half * (1 - t ** power) ** (1 / power))


def disc(u, v, at, r, squash=1.0):
    return (u - at) ** 2 / squash ** 2 + v ** 2 < r ** 2


def ngon(u, v, at, r, n, turn=0.0):
    hit = np.ones(u.shape, bool)
    for i in range(n):
        a = turn + i * 2 * np.pi / n
        hit &= (u - at) * np.cos(a) + v * np.sin(a) < r * np.cos(np.pi / n)
    return hit


def poly(u, v, points, grow=1.0, turn=0.0):
    c, s = np.cos(turn), np.sin(turn)
    return forge.inside(np.array([(grow * (a * c - b * s), grow * (a * s + b * c)) for a, b in points]), u, v)


def stroke(u, v, points, wide):
    hit = np.zeros(u.shape, bool)
    for (a0, b0), (a1, b1) in zip(points, points[1:]):
        du, dv = a1 - a0, b1 - b0
        t = np.clip(((u - a0) * du + (v - b0) * dv) / (du * du + dv * dv), 0, 1)
        hit |= (u - a0 - t * du) ** 2 + (v - b0 - t * dv) ** 2 < wide ** 2
    return hit


def bar(u, v, back, front, half):
    return (u > back) & (u < front) & (np.abs(v) < half)


class Hand:
    """A shot drawn by hand an eighth and a quarter turn off upright, then turned and mirrored into the twelve slanted
    headings. Small letters lie on the port flank and capitals on the starboard, each lit or shaded by where its flank
    ends up; pulse letters change with the phase."""

    def __init__(self, eighth, quarter, flanks, pulse):
        self.drawn, self.flanks, self.pulse = (quarter, eighth), flanks, pulse

    def cells(self, f, k):
        a = k * np.pi / 8
        port_lit, mirror = not -np.cos(a) - np.sin(a) > 0, k % 4 == 3
        rows = np.array([list(row) for row in self.drawn[k % 2]])
        if mirror:
            rows = np.fliplr(rows)
        rows = np.rot90(rows, -((k + 1) // 4 % 4 if mirror else k // 4))

        def ink(ch):
            if ch == ".":
                return -1
            if ch.isdigit():
                return int(ch)
            if ch.lower() in self.pulse:
                then = self.pulse[ch.lower()][f]
                return ink(then.upper() if ch.isupper() else then)
            lit, shaded = self.flanks[ch.lower()]
            return lit if (ch.islower() != mirror) == port_lit else shaded

        return np.array([[ink(ch) for ch in row] for row in rows])


def plate(size, top, *rows):
    blank = "." * size
    return [blank] * top + [row.ljust(size, ".") for row in rows] + [blank] * (size - top - len(rows))


class Shot:
    """One kind of shot: `draw(value, u, v, f)` paints classes onto a blank field, hottest last."""

    def __init__(self, name, size, inks, draw, phases=2, weights=None, bare=(), ms=100, turns=TURNS, hand=None):
        self.name, self.size, self.inks, self.draw, self.phases, self.bare, self.ms = name, size, inks, draw, phases, bare, ms
        self.weights, self.turns, self.hand = weights or [1 + 0.09 * i for i in range(len(inks))], turns, hand

    def cells(self, f, k):
        if self.hand and k % 4:
            return self.hand.cells(f, k)
        u, v = frame(k, self.size)
        value = np.full(u.shape, -1)
        self.draw(value, u, v, f)
        return settle(value, self.size, self.weights)

    def frames(self):
        return [rimmed(self.cells(f, k), self.inks, self.bare) for f in range(self.phases) for k in range(self.turns)]


def ramp(name, *steps):
    return [(name, i) for i in steps]


def lit(value, body, v, shade, mid, light, low=-0.9, high=1.2):
    value[body] = mid
    value[body & (v < low)] = shade
    value[body & (v > high)] = light


def brass_amber(value, u, v, f):
    body = ogive(u, v, -4.6, 0.2, 5.0, 2.95)
    lit(value, body, v, 2, 3, 4, -1.2, 1.6)
    value[body & (u < -3.4)] = 4 if f else 2
    band = body & (u > -3.4) & (u < -2.2)
    value[band] = 0
    value[band & (v > 0.9)] = 1
    value[disc(u, v, 0.2, 1.65 if f else 1.25, 1.3)] = 5


def brass_red(value, u, v, f):
    reach = 10.6 if f else 9.2
    tail = (u < -4.6) & (u > -reach) & (np.abs(v) < 1.9 * (u + reach) / (reach - 4.6))
    value[tail] = 2
    value[tail & (u < -4.6 - (reach - 4.6) * 0.55)] = 1
    value[tail & (np.abs(v) < 0.75) & (u > -7.2)] = 4
    body = ogive(u, v, -4.6, 0.2, 4.8, 2.7)
    lit(value, body, v, 2, 3, 4, -0.9, 1.4)
    band = body & (u > -3.6) & (u < -2.4)
    value[band] = 0
    value[band & (v > 0.9)] = 6
    value[disc(u, v, 0.2, 1.65 if f else 1.25, 1.3)] = 5


def collared(value, u, v, f, r, core):
    """A round tracer with a copper collar shrunk on behind its middle."""
    ball = disc(u, v, 0, r)
    lit(value, ball, v, 2, 3, 4, -r * 0.45, r * 0.45)
    value[ball & (u < -r + 0.9)] = 2
    band = ball & (u > -r + 0.9) & (u < -r + 2.1)
    value[band] = 0
    value[band & (v > 0.6)] = 1
    value[disc(u, v, 0.3, core)] = 5


def brass_magenta(value, u, v, f):
    collared(value, u, v, f, 3.45, 1.65 if f else 1.25)


def brass_rose(value, u, v, f):
    collared(value, u, v, f % 2, 4.2, (1.25, 1.65, 2.1)[f])


def brass_cyan(value, u, v, f):
    t = np.clip((u + 1.5) / 9.2, 0, 1)
    body = (u > -5.8) & (u < 7.7) & (np.abs(v) < 1.75 * (1 - t ** 1.6))
    value[bar(u, v, -6.6, -5.0, 2.5)] = 1
    value[body] = 2
    value[body & (v > 0.5)] = 3
    value[body & (u > -4.6) & (u < -3.5)] = 0
    value[body & (np.abs(v) < 0.7) & (u > (-2.0 if f else -0.6)) & (u < 6.6)] = 4


SHELL = Hand(
    plate(15, 2,
          ".........3",
          ".......a33",
          "......a333A",
          "......a3g3A",
          ".....ag55gA",
          ".....a555A",
          "....a355gA",
          "...cc0g3A",
          "....ee00A",
          ".....eeeCC"),
    plate(15, 4,
          ".......aaa3",
          "......a3g3A",
          ".....ag55gA",
          "...ca35553A",
          "...ecg55gA",
          "...ee0g3A",
          "....ee0A",
          ".....eeC"),
    {"a": (4, 2), "c": (1, 0)}, {"g": "35", "e": "24"})
TRACER = Hand(
    plate(25, 8,
          "............a3A",
          "...........a3DA",
          "...........a3gA",
          "..........aj55A",
          "..........a555A",
          ".........ad55JA",
          ".........ccgDA",
          ".........a300C",
          ".........223DA",
          ".........242",
          ".........42",
          ".........4",
          ".........1",
          "........x"),
    plate(25, 9,
          "............aaa3",
          "...........adg3A",
          "..........aj55gA",
          ".........ad555DA",
          "........cdg55JA",
          "........dc3gDA",
          ".......2230DA",
          ".......242DC",
          ".......422",
          "......1",
          ".....x"),
    {"a": (4, 2), "d": (3, 2), "c": (6, 0)}, {"g": "35", "j": "d5", "x": ".1"})
NAVY = [
    Shot("amber", 15, [("copper", 2), ("copper", 4), *ramp("amber", 2, 3, 4), HOT], brass_amber, weights=[1.5, 1.5, 1, 1.05, 1.1, 1.3], hand=SHELL),
    Shot("red", 25, [("copper", 2), *ramp("scarlet", 1, 2, 3, 4), HOT, ("copper", 4)], brass_red, weights=[1.5, 1, 1.02, 1.05, 1.1, 1.3, 1.5],
         hand=TRACER),
    Shot("magenta", 15, [("copper", 2), ("copper", 4), *ramp("orchid", 1, 2, 3), HOT], brass_magenta, weights=[1.4, 1.4, 1, 1.05, 1.1, 1.3], ms=120),
    Shot("rose", 17, [("copper", 2), ("copper", 4), *ramp("danger", 1, 2, 3), HOT], brass_rose, phases=3, weights=[1.4, 1.4, 1, 1.05, 1.1, 1.3], ms=150),
    Shot("cyan", 21, [("copper", 2), *ramp("lime", 1, 2, 3), HOT], brass_cyan, weights=[1.7, 1.2, 1, 1.05, 1.4]),
]

def rivet_amber(value, u, v, f):
    shank = bar(u, v, -5.4, -2.4, 2.45)
    value[shank] = 0
    value[shank & (v > 0.6)] = 1
    head = disc(u, v, 0, 3.55)
    value[head] = 3
    value[head & ~disc(u, v, 0, 2.6) & (v < -0.6)] = 2
    value[head & ~disc(u, v, 0, 2.6) & (v > 0.9)] = 4
    value[disc(u, v, 0, 1.65 if f else 1.25)] = 5


def rivet_magenta(value, u, v, f):
    nut = ngon(u, v, 0, 4.25, 6)
    lit(value, nut, v, 2, 3, 4, -1.6, 2.0)
    value[disc(u, v, 0, 2.45)] = 2 if f else 1
    value[disc(u, v, 0, 1.45)] = 5


def rivet_rose(value, u, v, f):
    slug = (np.abs(u - 0.2) / 4.0) ** 4 + (np.abs(v) / 3.7) ** 4 < 1
    value[slug] = 2
    value[slug & (u < -2.4)] = 1
    value[(np.abs(u - 0.5) / 3.0) ** 4 + (np.abs(v - 0.3) / 2.8) ** 4 < 1] = 3
    core = (0.8, 1.3, 1.8)[f]
    value[bar(u, v, 0.8 - core - 0.6, 0.8 + core + 0.6, core + 0.6) & slug] = 4
    value[bar(u, v, 0.8 - core, 0.8 + core, core)] = 5


def rivet_red(value, u, v, f):
    head = bar(u, v, -7.0, -4.6, 2.7)
    value[head] = 1
    value[head & (v > 0.6)] = 2
    t = np.clip((u + 4.6) / 10.4, 0, 1)
    shank = (u > -4.8) & (u < 5.8) & (np.abs(v) < 2.0 * (1 - t ** 1.5) + 0.25)
    lit(value, shank, v, 2, 3, 4, -0.7, 0.9)
    value[shank & (np.abs(v) < 0.75) & (u > (-1.6 if f else -0.6)) & (u < 4.6)] = 5


def rivet_cyan(value, u, v, f):
    rod = bar(u, v, -9.2, 1.0, 1.05)
    value[rod] = 2
    value[rod & (u < -6.2)] = 1
    value[rod & (v > 0.2) & (u > -6.2)] = 3
    value[disc(u, v, 0, 2.3 if f else 2.0)] = 3
    value[disc(u, v, 0, 1.65 if f else 1.25)] = 4


HARBOUR = [
    Shot("amber", 19, [*ramp("amber", 0, 1, 2, 3, 4), HOT], rivet_amber, weights=[1.2, 1.2, 1, 1.05, 1.1, 1.3]),
    Shot("magenta", 19, [*ramp("orchid", 0, 1, 2, 3, 4), HOT], rivet_magenta, weights=[1, 1.2, 1, 1.05, 1.1, 1.3], ms=120),
    Shot("rose", 21, [*ramp("danger", 0, 1, 2, 3, 4), HOT], rivet_rose, phases=3, weights=[1, 1.1, 1, 1.05, 1.1, 1.3], ms=150),
    Shot("red", 25, [*ramp("scarlet", 0, 1, 2, 3, 4), HOT], rivet_red, weights=[1, 1.2, 1, 1.05, 1.1, 1.4]),
    Shot("cyan", 23, [*ramp("lime", 0, 1, 2, 3), HOT], rivet_cyan, weights=[1, 1.2, 1.1, 1.15, 1.4]),
]


def facets(value, u, v, body, dark, shade, mid, light, ridge=0.0):
    value[body & (v <= ridge) & (u <= 0)] = dark
    value[body & (v <= ridge) & (u > 0)] = shade
    value[body & (v > ridge) & (u <= 0)] = mid
    value[body & (v > ridge) & (u > 0)] = light


def glass_amber(value, u, v, f):
    gem = np.abs(u) / 5.6 + np.abs(v) / 3.7 < 1
    facets(value, u, v, gem, 0, 1, 2, 3)
    value[np.abs(u - 0.3) / 2.5 + np.abs(v - 0.2) / 1.6 < 1] = 4
    if f:
        value[gem & (v > 0) & (np.abs(u - 2.0 + v * 1.2) < 0.55)] = 4


def glass_magenta(value, u, v, f):
    gem = ngon(u, v, 0, 4.5, 8, np.pi / 8)
    facets(value, u, v, gem, 1, 2, 3, 4 if f else 3, -0.3)
    value[gem & (v > 1.9)] = 4
    value[ngon(u, v, 0, 3.0, 8, np.pi / 8)] = 0
    value[ngon(u, v, 0, 1.75, 8, np.pi / 8)] = 5


def glass_rose(value, u, v, f):
    gem = ngon(u, v, 0, 5.2, 6)
    wedge = np.floor((np.arctan2(v, u) + np.pi) / (np.pi / 3)).astype(int) % 6
    for n, ink in enumerate((1, 2, 1, 2, 3, 2)):
        value[gem & (wedge == n)] = ink
    value[ngon(u, v, 0, (2.2, 2.7, 3.2)[f], 6)] = 3 if f < 2 else 4
    value[ngon(u, v, 0, (1.2, 1.6, 2.0)[f], 6)] = 5


def glass_red(value, u, v, f):
    gem = poly(u, v, [(5.0, 0), (1.6, 2.8), (-9.2 - f, 0), (1.6, -2.8)])
    value[gem & (v <= 0)] = 1
    value[gem & (v > 0)] = 3
    value[gem & (u < -3.4)] = 0
    value[gem & (u < -3.4) & (v > 0)] = 1
    value[gem & (u > 1.6) & (v > 0)] = 4
    value[gem & (u > 1.6) & (v <= 0)] = 2
    value[np.abs(u - 1.3) / 2.4 + np.abs(v) / 1.25 < 1] = 5


def glass_cyan(value, u, v, f):
    gem = poly(u, v, [(7.8, 0), (0.8, 1.85), (-6.6, 0), (0.8, -1.85)])
    value[gem & (v <= 0)] = 1
    value[gem & (v > 0)] = 3
    value[gem & (u < -2.6)] = 0
    value[gem & (u < -2.6) & (v > 0)] = 1
    value[gem & (np.abs(v) < 0.6) & (u > (-1.8 if f else -0.4)) & (u < 6.4)] = 4


CROWN = [
    Shot("amber", 15, [*ramp("amber", 1, 2, 3, 4), HOT], glass_amber, weights=[1, 1, 1.05, 1.1, 1.3]),
    Shot("magenta", 15, [*ramp("orchid", 0, 1, 2, 3, 4), HOT], glass_magenta, weights=[1.2, 1, 1, 1.05, 1.1, 1.3], ms=120),
    Shot("rose", 17, [*ramp("danger", 0, 1, 2, 3, 4), HOT], glass_rose, phases=3, weights=[1, 1, 1, 1.05, 1.1, 1.3], ms=150),
    Shot("red", 27, [*ramp("scarlet", 0, 1, 2, 3, 4), HOT], glass_red, weights=[1, 1, 1, 1.05, 1.1, 1.3]),
    Shot("cyan", 21, [*ramp("lime", 0, 1, 2, 3), HOT], glass_cyan, weights=[1, 1, 1.05, 1.1, 1.5]),
]

CASE = [("gunmetal", 2), ("gunmetal", 4)]


def case(value, u, v, back, front, half):
    sleeve = bar(u, v, back, front, half)
    value[sleeve] = 0
    value[sleeve & (v > half - 1.1)] = 1


def links(value, u, v, f, spans, inks):
    for (back, long, half), ink in zip(spans, inks):
        at = back - (1.0 if f else 0)
        value[bar(u, v, at - long, at, half)] = ink


def tracer_red(value, u, v, f):
    links(value, u, v, f, ((-7.2, 2.0, 0.8), (-10.6, 1.6, 0.8)), (7, 8))
    case(value, u, v, -5.8, -2.0, 2.35)
    head = bar(u, v, -2.0, 1.4, 2.35) | disc(u, v, 1.4, 2.35)
    lit(value, head, v, 3, 4, 5, -0.9, 1.3)
    value[bar(u, v, -1.2, 1.4, 0.8) | disc(u, v, 0.2, 1.25 if f else 0.9)] = 6


def tracer_amber(value, u, v, f):
    links(value, u, v, f, ((-6.8, 1.8, 0.8),), (7,))
    case(value, u, v, -5.4, -2.0, 2.8)
    head = bar(u, v, -2.0, 0.5, 2.8) | disc(u, v, 0.5, 2.8)
    lit(value, head, v, 3, 4, 5, -1.1, 1.5)
    value[disc(u, v, 0.1, 1.65 if f else 1.25)] = 6


def tracer_magenta(value, u, v, f):
    links(value, u, v, f, ((-7.2, 1.8, 0.8),), (7,))
    case(value, u, v, -5.8, -2.2, 3.2)
    head = bar(u, v, -2.2, 0.4, 3.2) | disc(u, v, 0.4, 3.2)
    lit(value, head, v, 3, 4, 5, -1.3, 1.7)
    value[disc(u, v, 0.1, 2.1)] = 5 if f else 4
    value[disc(u, v, 0.1, 1.65 if f else 1.25)] = 6


def tracer_cyan(value, u, v, f):
    links(value, u, v, f, ((-7.8, 1.6, 0.6), (-10.6, 1.4, 0.6), (-13.0, 1.2, 0.6)), (7, 8, 8))
    case(value, u, v, -6.6, -3.4, 1.5)
    t = np.clip((u - 1.4) / 4.6, 0, 1)
    head = (u > -3.4) & (u < 6.0) & (np.abs(v) < 1.5 * (1 - t ** 1.5))
    value[head] = 4
    value[head & (v > 0.3)] = 5
    value[head & (np.abs(v) < 0.6) & (u > -2.4) & (u < 4.8)] = 6


def tracer_rose(value, u, v, f):
    links(value, u, v, f % 2, ((-8.2, 2.0, 0.8),), (7,))
    case(value, u, v, -6.8, -2.6, 3.6)
    head = bar(u, v, -2.6, 0.5, 3.6) | disc(u, v, 0.5, 3.6)
    value[head] = 3
    value[(bar(u, v, -2.6, 0.5, 2.7) | disc(u, v, 0.5, 2.7)) & (v > -1.6)] = 4
    value[disc(u, v, 0.1, (1.65, 2.1, 2.6)[f], 1.1)] = 5
    value[disc(u, v, 0.1, (1.25, 1.65, 2.0)[f], 1.1)] = 6


def tracer_void(value, u, v, f):
    links(value, u, v, f % 2, ((-5.8, 1.8, 0.8), (-8.8, 1.5, 0.8)), (6, 7))
    flame = 4.1 + 1.0 * np.clip(np.cos(4 * np.arctan2(v, u) + np.pi + f * np.pi / 2), 0, 1)
    value[u * u + v * v < flame ** 2] = 3
    value[disc(u, v, 0, 3.9)] = 4
    value[disc(u, v, 0, 3.2)] = 5
    value[disc(u, v, 0, 2.3)] = 2


STORM = [
    Shot("red", 27, [*CASE, *ramp("scarlet", 1, 2, 3, 4), HOT, ("scarlet", 3), ("scarlet", 2)], tracer_red, bare=(7, 8), weights=[1.25, 1.3, 1.1, 1.15, 1.2, 1.25, 1.4, 1.6, 1.6]),
    Shot("amber", 19, [*CASE, *ramp("amber", 1, 2, 3, 4), HOT, ("amber", 3)], tracer_amber, bare=(7,), weights=[1.25, 1.3, 1.1, 1.15, 1.2, 1.25, 1.4, 1.6]),
    Shot("magenta", 21, [*CASE, *ramp("orchid", 1, 2, 3, 4), HOT, ("orchid", 3)], tracer_magenta, bare=(7,), weights=[1.2, 1.3, 1.1, 1.15, 1.2, 1.25, 1.4, 1.6], ms=120),
    Shot("cyan", 31, [*CASE, *ramp("lime", 1, 1, 2, 3), HOT, ("lime", 3), ("lime", 2)], tracer_cyan, bare=(7, 8), weights=[1.25, 1.3, 1.2, 1.2, 1.2, 1.25, 1.5, 1.8, 1.8]),
    Shot("rose", 23, [*CASE, *ramp("danger", 1, 2, 3, 4), HOT, ("danger", 3)], tracer_rose, phases=3, bare=(7,), weights=[1.25, 1.3, 1.1, 1.15, 1.2, 1.25, 1.4, 1.5], ms=150),
    Shot("void", 23, [*CASE, RIM, *ramp("violet", 2, 3, 4), ("violet", 3), ("violet", 2)], tracer_void, phases=4, bare=(6, 7), weights=[1, 1, 1.2, 1.1, 1.15, 1.3, 1.6, 1.6], ms=130),
]

LUMP = [(3.6, 0.4), (1.5, 3.1), (-1.9, 2.9), (-3.7, 0.6), (-2.4, -2.6), (1.2, -3.2)]
SLAG = [(4.8, 0.3), (2.0, 2.5), (-2.4, 1.8), (-5.6, 0.5), (-3.0, -2.1), (1.4, -2.4)]
SPLINT = [(7.4, 0), (1.2, 1.7), (-1.0, 0.9), (-5.6, 1.7), (-3.2, -0.3), (-6.8, -1.3), (0.6, -1.7)]
CLINKER = [(4.6, 0.8), (2.6, 3.7), (-1.0, 4.3), (-4.2, 2.2), (-4.5, -1.2), (-1.6, -4.1), (2.8, -3.4)]
CRACK = [(2.6, 0.9), (0.6, -0.5), (-0.6, 0.9), (-2.4, -0.4)]


def flakes(value, u, v, f, at, inks, phases=3):
    across = (1.4, -1.2, 0.4, -0.6)[f]
    value[(np.abs(u + at + f * 1.1) < 0.5) & (np.abs(v - across) < 0.5)] = inks[0]
    if f % 2 == 0:
        value[(np.abs(u + at + 2.4 + f * 0.6) < 0.5) & (np.abs(v + across) < 0.5)] = inks[1]


def cinder_amber(value, u, v, f):
    flakes(value, u, v, f, 5.6, (6, 7))
    lump = poly(u, v, LUMP, 1.08, f * 0.5)
    value[lump] = 2
    value[lump & (v > 0.3)] = 3
    value[lump & (v < -1.3) & (u < 0.8)] = 0
    value[lump & (v > 1.6) & (u > -0.6)] = 4
    value[stroke(u, v, CRACK, 0.6)] = 5


def cinder_red(value, u, v, f):
    flakes(value, u, v, f, 9.0, (6, 7))
    reach = (10.2, 11.4, 9.4)[f]
    tail = (u < -3.4) & (u > -reach) & (np.abs(v) < 1.9 * (u + reach) / (reach - 3.4))
    value[tail] = 1
    value[tail & (np.abs(v) < 0.7) & (u > -7.4)] = 3
    lump = poly(u, v, SLAG)
    value[lump] = 2
    value[lump & (v > 0.2)] = 3
    value[lump & (v < -1.1) & (u < 0.4)] = 0
    value[poly(u, v, SLAG, 0.6)] = 4
    value[stroke(u, v, [(3.4, 0.4), (1.2, -0.3), (-0.4, 0.5)], 0.62)] = 5


def cinder_cyan(value, u, v, f):
    flakes(value, u, v, f, 8.2, (5, 6))
    lump = poly(u, v, SPLINT)
    value[lump] = 1
    value[lump & (v > 0.0)] = 2
    value[lump & (u > -1.8) & (np.abs(v) < 1.0)] = 3
    value[bar(u, v, -2.4 if f == 1 else -1.4, 5.0, 0.6)] = 4


def cinder_rose(value, u, v, f):
    flakes(value, u, v, f, 6.8, (6, 7))
    lump = poly(u, v, CLINKER, turn=f * 0.35)
    value[lump] = 1
    value[lump & (v > -0.6)] = 2
    value[lump & (v < -2.0) & (u < 1.0)] = 0
    value[poly(u, v, CLINKER, 0.66, f * 0.35) & (v > -1.8)] = 3
    crack = [(3.1, 1.3), (0.9, -0.6), (-0.7, 1.2), (-2.9, -0.5)]
    value[stroke(u, v, crack, (0.8, 1.05, 1.3)[f]) & lump] = 4
    value[stroke(u, v, crack[:3], 0.5)] = 5


def cinder_void(value, u, v, f):
    flakes(value, u, v, f, 6.6, (3, 2), 4)
    value[poly(u, v, CLINKER, 1.12, f * 0.4)] = 2
    value[poly(u, v, CLINKER, 0.93, f * 0.4)] = 3
    value[poly(u, v, CLINKER, 0.74, f * 0.4)] = 4
    value[poly(u, v, CLINKER, 0.5, f * 0.4)] = 0
    value[poly(u, v, CLINKER, 0.5, f * 0.4) & (v > 0.9)] = 1


FORGE = [
    Shot("amber", 19, [("soot", 2), *ramp("amber", 1, 2, 3, 4), HOT, ("amber", 3), ("amber", 2)], cinder_amber, phases=3, bare=(6, 7),
         weights=[1.2, 1, 1, 1.05, 1.1, 1.5, 1.2, 1.2]),
    Shot("red", 27, [("soot", 2), *ramp("scarlet", 1, 2, 3, 4), HOT, ("scarlet", 3), ("scarlet", 2)], cinder_red, phases=3, bare=(6, 7),
         weights=[1.2, 1, 1, 1.05, 1.1, 1.5, 1.2, 1.2]),
    Shot("cyan", 25, [("soot", 2), *ramp("lime", 1, 2, 3), HOT, ("lime", 3), ("lime", 2)], cinder_cyan, phases=3, bare=(5, 6), weights=[1, 1, 1.05, 1.1, 1.5, 1.2, 1.2]),
    Shot("rose", 23, [("soot", 2), *ramp("danger", 1, 2, 3, 4), HOT, ("danger", 3), ("danger", 2)], cinder_rose, phases=3, bare=(6, 7),
         weights=[1.2, 1, 1, 1.05, 1.1, 1.5, 1.2, 1.2], ms=150),
    Shot("void", 23, [RIM, ("soot", 3), ("violet", 2), ("violet", 3), ("violet", 4)], cinder_void, phases=4, bare=(), weights=[1.1, 1.1, 1, 1.1, 1.3], ms=130),
]

SHEATH = [("chrome", 1), ("chrome", 3)]


def needle(value, u, v, f, back, shoulder, tip, half, slot, glow, hot):
    t = np.clip((u - shoulder) / (tip - shoulder), 0, 1)
    body = (u > back) & (u < tip) & (np.abs(v) < half * (1 - t ** 1.3))
    value[body] = 0
    value[body & (v > half - 1.0)] = 1
    value[body & (np.abs(v) < slot) & (u > np.round(back + 0.7) + 0.5)] = glow
    value[body & (np.abs(v) < slot) & (np.abs(u) < 2.5 + f)] = hot
    value[body & (np.abs(v) < slot * 0.8) & (u > tip - 2.6)] = hot


def steel_mirror(value, u, v, f):
    needle(value, u, v, f, -7.4, 2.6, 7.8, 2.45, 1.0, 3, 4)


def steel_red(value, u, v, f):
    needle(value, u, v, f, -6.8, 2.2, 7.0, 2.4, 1.0, 3, 4)


def steel_cyan(value, u, v, f):
    needle(value, u, v, f, -8.4, 3.0, 8.8, 1.95, 0.75, 3, 4)


def steel_shard(value, u, v, f):
    rod = poly(u, v, [(6.8, 0), (4.0, 2.35), (-4.2, 2.35), (-6.6, 0), (-4.2, -2.35), (4.0, -2.35)])
    value[rod] = 3
    value[rod & (v > 0.8)] = 4
    value[rod & (v < -0.8)] = 2
    value[rod & (np.abs(v) < 0.8) & (u > (-0.6 if f else -3.0)) & (u < (3.4 if f else 1.0))] = 5
    for cap in (rod & (u < -4.0), rod & (u > 4.4)):
        value[cap] = 0
        value[cap & (v > 0.6)] = 1


def aperture(value, u, v, f, r, window, core, glow, bright, hot):
    plate = ngon(u, v, 0, r, 8, np.pi / 8)
    value[plate] = 0
    value[plate & (v > r - 2.2) & (u > -r + 1.4)] = 1
    value[disc(u, v, 0, window[f])] = glow
    value[disc(u, v, 0, window[f] - 0.9) & (v > -0.6)] = bright
    value[disc(u, v, 0, core[f])] = hot


def steel_amber(value, u, v, f):
    aperture(value, u, v, f, 4.9, (2.9, 3.4), (1.25, 1.65), 2, 3, 4)


def steel_rose(value, u, v, f):
    aperture(value, u, v, f, 5.7, (3.2, 3.7, 4.2), (1.25, 1.65, 2.1), 2, 3, 4)


def steel_void(value, u, v, f):
    plate = ngon(u, v, 0, 5.3, 8, np.pi / 8)
    value[plate] = 0
    value[plate & (v > 3.2)] = 1
    flame = 3.9 + 0.9 * np.clip(np.cos(4 * np.arctan2(v, u) + f * np.pi / 2), 0, 1)
    value[u * u + v * v < flame ** 2] = 3
    value[disc(u, v, 0, 3.4)] = 4
    value[disc(u, v, 0, 2.4)] = 2


NEEDLE = Hand(
    plate(23, 4,
          "..............4",
          ".............4",
          "............333",
          "...........a333A",
          "..........agggA",
          "..........a444A",
          ".........a444A",
          ".........a444A",
          ".........a444A",
          "........a444A",
          "........agggA",
          ".......a333A",
          ".......a033A",
          "........000"),
    plate(23, 6,
          "................4",
          "............a334",
          "...........ag333",
          "..........a44g33",
          ".........a4444gA",
          "........a44444A",
          ".......ag4444A",
          "......a33g44A",
          ".....a3333gA",
          ".....00333A",
          "......003A",
          ".......0A"),
    {"a": (1, 0)}, {"g": "34"})
MIRROR = [
    Shot("mirror", 23, [*SHEATH, ("chrome", 2), ("chrome", 4), HOT], steel_mirror, weights=[1.15, 1.2, 1, 1.25, 1.5], hand=NEEDLE),
    Shot("red", 21, [*SHEATH, ("scarlet", 1), ("scarlet", 2), ("scarlet", 4)], steel_red, weights=[1.15, 1.2, 1, 1.25, 1.5]),
    Shot("cyan", 25, [*SHEATH, ("lime", 1), ("lime", 3), HOT], steel_cyan, weights=[1.15, 1.2, 1, 1.3, 1.6]),
    Shot("shard", 19, [*SHEATH, *ramp("danger", 1, 2, 3), HOT], steel_shard, weights=[1.3, 1.3, 1, 1.05, 1.1, 1.4]),
    Shot("amber", 17, [*SHEATH, *ramp("amber", 3, 4), HOT], steel_amber, weights=[1, 1.2, 1.2, 1.25, 1.4]),
    Shot("rose", 19, [*SHEATH, *ramp("danger", 2, 3), HOT], steel_rose, phases=3, weights=[1, 1.2, 1.2, 1.25, 1.4], ms=150),
    Shot("void", 19, [*SHEATH, RIM, *ramp("violet", 3, 4)], steel_void, phases=4, weights=[1, 1.1, 1.2, 1.15, 1.3], ms=130),
]


def moon(value, u, v, f):
    """VESPER is the evening star: a crescent that keeps its face to the screen while a gleam runs round its back."""
    x, y = -v, -u
    hollow = (x - 6.6) ** 2 + (y + 0.5) ** 2
    body = ((x - 3.2) ** 2 + y ** 2 < 5.4 ** 2) & (hollow > 4.5 ** 2)
    value[body] = 3
    value[body & (y > 2.4)] = 2
    value[body & (x + y < -2.2)] = 4
    value[body & (hollow < 5.5 ** 2)] = 1
    value[body & (hollow < 5.5 ** 2) & (y > 1.0)] = 0
    a = np.radians(-62 + f * 41)
    value[body & ((x - 3.2 + 4.5 * np.cos(a)) ** 2 + (y - 4.5 * np.sin(a)) ** 2 < 1.15 ** 2)] = 5
    value[x ** 2 + y ** 2 < 1.65 ** 2] = 5


def ingot(value, u, v, f):
    """AURELIA pours her gold: white at the heart, a skin setting in plates at the trailing end and cracking as it tumbles."""
    long = (6.2, 4.9, 3.4, 4.9)[f]
    block = bar(u, v, -long, long, 3.9) & (np.abs(u) + np.abs(v) * 0.7 < long + 1.7)
    back, deep = u + long, long * 0.74
    value[block] = 3
    value[block & (v < -2.7)] = 2
    skin = block & (back < deep + 0.8 * np.sign(np.sin(v * 1.9 + f)))
    plates = skin & (np.abs(v - (0.4, -0.6, 0.2, 0.9)[f]) > 0.5) & (np.abs(back - deep * 0.5) > 0.5)
    value[plates] = 0
    value[plates & (v > 2.4)] = 1
    value[block & disc(u, v, 0.3, 2.3, 1.2)] = 4


def eye(value, u, v, f):
    """THE CROWN's eye: the lids come down to half and no further, and the pupil burns on the hit centre."""
    x, y, look, blink = -v, -u, (f % 3 - 1) * 1.2, f >= 3
    r = (5.6 ** 2 + 3.05 ** 2) / (2 * 3.05)
    white = (x ** 2 + (y - r + 3.05) ** 2 < r * r) & (x ** 2 + (y + r - 3.05) ** 2 < r * r)
    if blink:
        white &= np.abs(y) < 1.5
    value[white] = 4
    value[white & (y < (-0.5 if blink else -1.75))] = 3
    iris = white & ((x - look) ** 2 + y ** 2 < 2.85 ** 2)
    value[iris] = 0
    value[iris & (x - look + y > 1.4)] = 1
    value[white & ((x - look) ** 2 + y ** 2 < 1.8 ** 2)] = 5


def bolt(value, u, v, f):
    w = v * (1, -1, 1)[f] * 0.85
    zig = [(7.6, 0.3), (0.2, 2.9), (1.5, 0.7), (-7.6, -0.3), (-0.2, -2.9), (-1.5, -0.7)]
    spine = [(5.4, 0.6), (1.0, 1.5), (0.4, 0.2), (-0.4, -0.2), (-1.0, -1.5), (-5.0, -0.6)]
    body = poly(u, w, zig, 1.0 if f < 2 else 0.86) | stroke(u, w, spine, 1.15)
    value[body] = 1
    value[body & (w > -0.5 + u * 0.1)] = 2
    value[stroke(u, w, spine, 0.7) & body] = 3
    value[disc(u, v, 0, 1.4)] = 3


def feather(value, u, v, f):
    bend = (0.0, 0.7, 0.0, -0.7)[f] * ((u + 2) / 7) ** 2
    w = v - bend
    t = np.clip((u + 8.2) / 13.4, 0, 1)
    vane = (t > 0) & (t < 1) & (np.abs(w) < 3.0 * np.sin(np.pi * t ** 0.8) ** 0.7)
    value[vane] = 2
    value[vane & (w < 0)] = 1
    value[vane & (w < 0) & (np.abs(u + 3.1 + w * 0.8) < 0.5)] = -1
    value[vane & (w > 0) & (u > -1.0)] = 3
    value[vane & (u < -5.4)] = 0
    value[(u > -6.4) & (u < 7.6) & (np.abs(w) < 0.55)] = 3
    value[(u > -1.6) & (u < 7.8) & (np.abs(w) < 0.6)] = 4
    value[disc(u, w, 0.8, 1.15)] = 4


def pane(value, u, v, f):
    """THE SOVEREIGN's window in small: a leaded lancet, turning until it shows its edge."""
    x, y = -v, -u
    wide = (3.6, 2.4, 1.5, 2.4)[f]
    arch = (y < -0.6) & (y > -6.0) & (np.abs(x) < wide * (1 - np.clip((-0.6 - y) / 5.4, 0, 1) ** 1.7))
    glass = arch | ((y >= -0.6) & (y < 5.2) & (np.abs(x) < wide))
    value[glass] = 3
    value[glass & (x > wide - 1.2)] = 2
    value[glass & (y > 1.6)] = 2
    value[glass & (y > 1.6) & (x > wide - 1.2)] = 1
    value[glass & (y > 1.6) & (y < 2.6)] = 0
    value[glass & (y > 1.6) & (np.abs(x) < 0.5) & (wide > 3)] = 0
    value[glass & ((x + 0.5 * wide / 3.5) ** 2 + (y + 0.5) ** 2 < (1.65 * max(wide, 2.0) / 3.5 + 0.2) ** 2)] = 4
    if wide < 2:
        value[glass & (np.abs(x) < 0.5) & (y < 1.4)] = 4


EVENING = {"amber": ramp("amber", 2, 3, 4), "magenta": ramp("orchid", 2, 3, 4)}
GAZES = {"magenta": "orchid", "cyan": "lime"}
STORMS = {"cyan": [("lime", 0), *ramp("lime", 2, 3)], "magenta": [("orchid", 0), *ramp("orchid", 2, 3)]}
BOSSES = {
    1: [Shot(f"vesper_{kind}", 19, [("copper", 2), ("copper", 4), *inks, HOT], moon, phases=4, turns=1, weights=[1.2, 1.2, 1, 1.05, 1.1, 1.5], ms=110)
        for kind, inks in EVENING.items()],
    2: [Shot("aurelia_amber", 19, [("brass", 1), *ramp("amber", 2, 3, 4), HOT], ingot, phases=4, weights=[1.25, 1, 1.05, 1.1, 1.3], ms=90)],
    3: [Shot(f"crown_{kind}", 15, [*ramp(name, 0, 1, 2, 3, 4), HOT], eye, phases=6, turns=1, weights=[1.2, 1, 1, 1, 1, 1.6]) for kind, name in GAZES.items()],
    4: [Shot(f"leviathan_{kind}", 21, [*inks, HOT], bolt, phases=3, weights=[1, 1, 1.1, 1.5], ms=70) for kind, inks in STORMS.items()],
    5: [Shot("halcyon_amber", 25, [*ramp("amber", 1, 2, 3, 4), HOT], feather, phases=4, weights=[1, 1, 1.05, 1.2, 1.5], ms=120)],
    6: [Shot("sovereign_shard", 15, [RIM, *ramp("danger", 1, 2, 3), HOT], pane, phases=4, turns=1, weights=[1.6, 1, 1.05, 1.1, 1.4], ms=110)],
}

FLEETS = {1: NAVY, 2: HARBOUR, 3: CROWN, 4: STORM, 5: FORGE, 6: MIRROR}


def colours():
    names = ("danger", "scarlet", "amber", "orchid", "violet", "lime", "steel", "ivory", "copper", "aqua", "brass", "chrome", "gunmetal", "soot")
    return [(f"{r} {i}", c) for r in names for i, c in enumerate(palette.RAMPS[r])]


def jobs(plain):
    def save(sector, shot):
        tags = [("dir", 0, shot.turns - 1)] + [(f"dir{f}", f * shot.turns, (f + 1) * shot.turns - 1) for f in range(1, shot.phases)]
        frames = shot.frames()
        plain(f"fx/bullet{sector}_{shot.name}", frames, [shot.ms] * len(frames), tags, "glow", colours=colours())

    def build(sector):
        def run():
            for shot in FLEETS[sector] + BOSSES[sector]:
                save(sector, shot)
        return run

    return {f"shots{sector}": build(sector) for sector in FLEETS}
