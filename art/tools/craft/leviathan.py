"""LEVIATHAN, bow north: a walled harbour that steams, too long for the screen. From the stern: a quarterdeck of gun
towers under the funnels, an aft basin of open sea between two armoured walls, the gun bridge that spans it from blister
to blister, the forward basin, the cradle where something is kept on four chains, the harbour front and the blade bow."""
import numpy as np

import aseio
import forge
import palette
from forge import Model
from palette import ART

from craft import monsoon, navy, ship
from craft.monsoon import COS, SIN

LENGTH = 1060
WIDE, MID = 300, 150
TOP, FOOT = 6, 14
TALL = LENGTH + TOP + FOOT
DECK = 22.0
KEEL = -14.0
WALL, BEAM, BLISTER = 70.0, 100.0, 140.0
QUAY_AFT, BRIDGE, BRIDGE_END = 205.0, 500.0, 530.0
CRADLE, CRADLE_AT, QUAY = 58.5, 748.0, 802.0
HEART = (0, 778)
TOWERS = {"triple": (-88, 71), "fan": (-42, 44), "flak": (42, 44), "broadside": (84, 71)}
BATTERY = (0, 29)
FUNNELS = ((-30, 142), (-30, 167))
PIERS = (-48, 48)
EARTHS = ((-48, 794), (48, 794), (-51, 765), (51, 765))
STERN = [(0, 50), (5, 64), (14, 74), (26, 80), (118, 80), (130, BEAM)]
BOW = [(880, BEAM), (930, 96), (975, 84), (1012, 64), (1038, 42), (1052, 22), (LENGTH, 5)]
SECTIONS = {"stern": (-FOOT, 232), "aft": (232, 490), "cross": (490, 562), "fore": (562, 736), "bow": (736, LENGTH + TOP)}
BREAK = 778
ROOF = .8
SLOPE = 7
BASINS = ((QUAY_AFT, BRIDGE), (BRIDGE_END, CRADLE_AT - 6))
HOUSES = [(-98, 262, -80, 292, 8), (-96, 334, -78, 352, 10), (-99, 444, -85, 478, 5), (80, 226, 98, 250, 7), (83, 448, 99, 482, 7),
          (-98, 572, -80, 598, 9), (-99, 656, -85, 686, 5), (81, 566, 98, 590, 7), (80, 668, 96, 686, 10)]
TANKS = [(87, 318, 6), (87, 331, 6), (-88, 620, 5), (88, 612, 5)]


def at(x, s, z=DECK):
    """Model point that is seen x east of the keel and s forward of the stern when it stands z above the water."""
    return (x, (-s + z * SIN) / COS, z)


def foot(x, s, z, seen=DECK):
    """The point z above the water that stands plumb under (or over) a point seen at (x, s) at height seen."""
    return (x, (-s + seen * SIN) / COS, z)


def P(x, s):
    """Whole-ship canvas pixel of a point seen at (x, s)."""
    return MID + int(np.floor(x)), TOP + LENGTH - int(np.floor(s))


def clip(poly, lo):
    """The part of a seen polygon forward of station lo."""
    if lo is None:
        return list(poly)
    out = []
    for (ax, sa), (bx, sb) in zip(poly, poly[1:] + poly[:1]):
        if sa >= lo:
            out.append((ax, sa))
        if (sa >= lo) != (sb >= lo):
            t = (lo - sa) / (sb - sa)
            out.append((ax + (bx - ax) * t, lo))
    return out


class Yard:
    """Builds faces from outlines given as they are seen, keeping only what lies forward of a cut."""

    def __init__(self, lo=None):
        self.m = Model()
        self.lo = lo

    def flat(self, poly, z=DECK, part="deck", base=2.0, gain=2.4, layer="deck", ramp="gunmetal"):
        poly = clip(poly, self.lo)
        if len(poly) >= 3:
            self.m.face([at(x, s, z) for x, s in poly], ramp, part, base=base, gain=gain, layer=layer)

    def side(self, line, top=DECK, low=0.0, part="side", base=2.5, gain=3.6, batter=0.0, ramp="gunmetal", layer="hull", seen=DECK):
        """A wall under a run of edge seen at height seen; the run goes clockwise, so its outside lies to the left."""
        for a, b in zip(line, line[1:]):
            seg = clip_run(a, b, self.lo)
            if not seg:
                continue
            (ax, sa), (bx, sb) = seg
            n = np.array([-(sb - sa), bx - ax], float)
            n = n / (np.linalg.norm(n) or 1) * batter
            self.m.face([foot(ax + n[0], sa + n[1], low, seen), foot(bx + n[0], sb + n[1], low, seen), foot(bx, sb, top, seen), foot(ax, sa, top, seen)],
                        ramp, part, base=base, gain=gain, layer=layer)

    def block(self, poly, z0, z1, part, base=3.0, gain=2.4, layer="deck", wall=2.7, inset=0.0):
        """A storey whose roof outline is given as it is seen; its walls drop straight to z0."""
        poly = clip(poly, self.lo)
        if len(poly) < 3:
            return
        top = [at(x, s, z1)[:2] for x, s in poly]
        centre = np.mean(top, 0)
        foot = [tuple(centre + (np.array(p) - centre) * (1 + inset)) for p in top]
        self.m.face([(*p, z1) for p in top], "gunmetal", part, base=base + ROOF, gain=gain, layer=layer)
        for i in range(len(top)):
            j = (i + 1) % len(top)
            self.m.face([(*foot[i], z0), (*foot[j], z0), (*top[j], z1), (*top[i], z1)], "gunmetal", part + "_wall", base=wall, gain=3.6, layer=layer)


def clip_run(a, b, lo):
    if lo is None:
        return a, b
    (ax, sa), (bx, sb) = a, b
    if sa < lo and sb < lo:
        return None
    if sa < lo:
        t = (lo - sa) / (sb - sa)
        a = (ax + (bx - ax) * t, lo)
    if sb < lo:
        t = (lo - sb) / (sa - sb)
        b = (bx + (ax - bx) * t, lo)
    return a, b


def box(x0, s0, x1, s1):
    return [(x0, s0), (x1, s0), (x1, s1), (x0, s1)]


def octagon(cx, cs, r, rs=None):
    rs = rs or r
    k = .414
    return [(cx - r * k, cs - rs), (cx + r * k, cs - rs), (cx + r, cs - rs * k), (cx + r, cs + rs * k),
            (cx + r * k, cs + rs), (cx - r * k, cs + rs), (cx - r, cs + rs * k), (cx - r, cs - rs * k)]


def outline():
    """The deck edge as seen, clockwise from the stern post up the port side, round the stem and back."""
    port = [(-w, s) for s, w in STERN] + [(-BEAM, BRIDGE - 2), (-BLISTER, BRIDGE + 2), (-BLISTER, 540), (-BEAM, 554)] + [(-w, s) for s, w in BOW]
    return [(0, 0)] + port + [(0, LENGTH)] + [(-x, s) for x, s in port[::-1]] + [(0, 0)]


def hull(y):
    deck = dict(base=3.0, gain=2.4)
    stern = [(-w, s) for s, w in STERN[:4]]
    rim = [(0, 0)] + stern + [(x, s) for x, s in [(-x, s) for x, s in stern[::-1]]] + [(0, 0)]
    for a, b in zip(rim, rim[1:]):
        y.flat([(0, 26), a, b], **deck)
    y.flat(box(-80, 26, 80, 118), **deck)
    y.flat([(-80, 118), (80, 118), (BEAM, 130), (-BEAM, 130)], **deck)
    y.flat(box(-BEAM, 130, BEAM, QUAY_AFT), **deck)
    for side in (-1, 1):
        y.flat(box(side * WALL, QUAY_AFT, side * BEAM, CRADLE_AT - 6), **deck)
        y.flat([(side * BEAM, BRIDGE - 2), (side * BLISTER, BRIDGE + 2), (side * BLISTER, 540), (side * BEAM, 554)], **deck)
        y.flat([(side * BEAM, QUAY), (side * BEAM, CRADLE_AT - 6), (side * WALL, CRADLE_AT - 6), (side * CRADLE, CRADLE_AT), (side * CRADLE, QUAY - 8), (side * (CRADLE - 8), QUAY)], **deck)
    y.flat(box(-BEAM, QUAY, BEAM, 880), **deck)
    bow = [(-w, s) for s, w in BOW] + [(0, LENGTH)] + [(w, s) for s, w in BOW[::-1]]
    for a, b in zip(bow, bow[1:]):
        y.flat([(0, 880), a, b], **deck)
    line = outline()
    y.side(line, batter=2.0)
    line = [(x + (2 if x > 0 else -2 if x < 0 else 0), s) for x, s in line]
    y.side(line, top=0.0, low=-3.0, part="keel", base=1.0, gain=2.0)
    under = [(x * .6, min(LENGTH - 46, max(26, s))) for x, s in line]
    for a, b, c, d in zip(line, line[1:], under, under[1:]):
        seg, low = clip_run(a, b, y.lo), clip_run(c, d, y.lo)
        if not (seg and low):
            continue
        y.m.face([foot(*seg[0], -3.0), foot(*seg[1], -3.0), foot(*low[1], KEEL), foot(*low[0], KEEL)], "oxblood", "bilge", base=1.9, gain=1.5, layer="hull")
        y.m.face([foot(*low[0], KEEL), foot(*low[1], KEEL), foot(0, low[1][1], KEEL), foot(0, low[0][1], KEEL)], "oxblood", "belly", base=2.0, gain=1.7, layer="hull")
    bottom(y, line, under)
    for side in (-1, 1):
        y.side([(side * (CRADLE - 8), QUAY), (side * CRADLE, QUAY - 8)][::side], part="quay", batter=0)
    y.side([(CRADLE - 8, QUAY), (-CRADLE + 8, QUAY)], part="quay", batter=0)


def bottom(y, line, under):
    """Her underwater body: strakes that run with the hull, butts, a bar keel and bilge keels, weed under the boot topping, barnacles, rust."""
    def strip(a, b, wide):
        n = np.array([-(b[1] - a[1]), b[0] - a[0]], float)
        n = n / (np.linalg.norm(n) or 1) * wide
        return [foot(*a, 0)[:2], foot(*b, 0)[:2], foot(b[0] + n[0], b[1] + n[1], 0)[:2], foot(a[0] + n[0], a[1] + n[1], 0)[:2]]

    def between(p, q, k):
        return (p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k)

    def ragged(q):
        return ((int(q[1] + q[0] * 3) * 2654435761 >> 9) % 16) / 16

    for a, b, c, d in zip(line, line[1:], under, under[1:]):
        if max(a[1], b[1]) < (y.lo or 0) - 40:
            continue
        for f in (.36, .7, 1.0):
            y.m.paint(strip((c[0] * f, c[1]), (d[0] * f, d[1]), 1.1), "oxblood", "belly", "bilge", shift=-1)
        y.m.paint(strip(between(c, a, .5), between(d, b, .5), 1.1), "oxblood", "bilge", shift=-1)
        span = max(1, int(np.hypot(b[0] - a[0], b[1] - a[1]) // 6))
        for n in range(span):
            k0, k1 = n / span, (n + .7) / span
            a0, a1, c0, c1 = between(a, b, k0), between(a, b, k1), between(c, d, k0), between(c, d, k1)
            spot = int(a0[1] * 3 + a0[0])
            a1, c1 = between(a, b, (n + 1) / span), between(c, d, (n + 1) / span)
            if (int(a0[1] + a0[0] * 3) // 22 * 2654435761 >> 7) % 5 < 3:
                y.m.paint([foot(*between(c0, a0, .93 - ragged(a0) * .2), 0)[:2], foot(*between(c1, a1, .93 - ragged(a1) * .2), 0)[:2], foot(*a1, 0)[:2], foot(*a0, 0)[:2]], "weed", "bilge",
                          level=0 if spot % 3 else 1)
            if spot % 11 == 0:
                q = between(c0, a0, .3 + (spot % 4) * .1)
                y.m.paint([foot(q[0], q[1], 0)[:2], foot(q[0] + 1.3, q[1], 0)[:2], foot(q[0] + 1.3, q[1] + 1.3, 0)[:2], foot(q[0], q[1] + 1.3, 0)[:2]], "ivory", "bilge", "belly", level=2)
            if spot % 17 == 0:
                q = between(c0, a0, .5)
                y.m.paint(strip(q, between(c0, a0, .15), 1.2), "rust", "bilge", level=1 + spot % 2)
    for n, s in enumerate(range(60, LENGTH - 50, 38)):
        for lane, (f0, f1) in enumerate(((0, .36), (.36, .7), (.7, 1.0))):
            if (n + lane) % 3:
                continue
            for side in (-1, 1):
                half = (BEAM + 2) * .6 if s < 880 else np.interp(s, [b[0] for b in BOW], [b[1] + 2 for b in BOW]) * .6
                y.m.paint([foot(side * half * f0, s, 0)[:2], foot(side * half * f1, s, 0)[:2], foot(side * half * f1, s + 1.1, 0)[:2], foot(side * half * f0, s + 1.1, 0)[:2]], "oxblood", "belly",
                          shift=-1)
            if n % 4 == 1:
                y.m.paint([foot(half * f0 + 3, s - 6, 0)[:2], foot(half * f0 + 4.3, s - 6, 0)[:2], foot(half * f0 + 4.3, s, 0)[:2], foot(half * f0 + 3, s, 0)[:2]], "rust", "belly", level=1)
    y.m.paint([foot(-2, 30, 0)[:2], foot(2, 30, 0)[:2], foot(2, LENGTH - 46, 0)[:2], foot(-2, LENGTH - 46, 0)[:2]], "gunmetal", "belly", level=1)
    y.m.paint([foot(-2, 30, 0)[:2], foot(-.8, 30, 0)[:2], foot(-.8, LENGTH - 46, 0)[:2], foot(-2, LENGTH - 46, 0)[:2]], "gunmetal", "belly", level=3)
    for side in (-1, 1):
        y.m.paint([foot(side * 79, 800, 0)[:2], foot(side * 82, 800, 0)[:2], foot(side * 82, 930, 0)[:2], foot(side * 79, 930, 0)[:2]], "gunmetal", "bilge", level=1)


def works(y):
    """Everything that stands on the deck as a solid."""
    for name, (tx, ts) in TOWERS.items():
        if abs(tx) > 60:
            y.block(octagon(tx, ts - 2, 15), 0.0, DECK + 3, "bastion", base=2.7, wall=2.4)
        y.block(octagon(tx, ts, 10.5), DECK + (3 if abs(tx) > 60 else 0), DECK + (8 if abs(tx) > 60 else 5), "drum", base=3.3, wall=2.6)
    y.block([(-19, 22), (19, 22), (19, 36), (13, 40), (-13, 40), (-19, 36)], DECK, DECK + 5, "battery", base=3.0, wall=2.2)
    y.block(box(-BEAM + 4, 124, BEAM - 4, QUAY_AFT - 6), DECK, DECK + 7, "shelter", base=2.5, wall=2.2)
    y.block(box(-46, 132, -14, 182), DECK + 7, DECK + 13, "casing", base=2.7, wall=2.3)
    y.block(box(14, 150, 62, 196), DECK + 7, DECK + 12, "hangar", base=2.9, wall=2.4)
    y.block(box(-WALL, BRIDGE, WALL, BRIDGE_END), 0.0, 30.0, "bridge", base=2.6, wall=2.2)
    y.block([(-15, BRIDGE - 3), (15, BRIDGE - 3), (15, BRIDGE_END - 4), (9, BRIDGE_END), (-9, BRIDGE_END), (-15, BRIDGE_END - 4)], 0.0, 37.0, "gatehouse", base=3.1, wall=2.3)
    for side in (-1, 1):
        y.block(octagon(side * 86, 515, 17), 0.0, 35.0, "keep", base=2.9, wall=2.4)
        y.block(octagon(side * 86, 515, 10), 35.0, 40.0, "keep_top", base=3.3, wall=2.6)
        y.block(box(side * 104 - 2, BRIDGE + 5, side * 136 + 2, 536), DECK, DECK + 4, "casemate", base=2.6, wall=2.2)
        y.block(box(side * 51 - 3.5, 760, side * 51 + 7.5, 770), 0.0, DECK + 2, "horn", base=3.2, wall=2.4)
        y.block(octagon(side * 97, 300 if side > 0 else 380, 10), 0.0, DECK + 2, "buttress", base=2.6, wall=2.3)
        y.block(octagon(side * 97, 690 if side > 0 else 640, 10), 0.0, DECK + 2, "buttress", base=2.6, wall=2.3)
    y.block(box(-76, 808, -8, 838), DECK, DECK + 6, "front", base=2.6, wall=2.2)
    y.block(box(16, 806, 66, 846), DECK, DECK + 7, "tower0", base=2.8, wall=2.2)
    y.block(box(21, 812, 61, 848), DECK + 7, DECK + 14, "tower1", base=3.1, wall=2.3)
    y.block(box(26, 818, 56, 850), DECK + 14, DECK + 21, "tower2", base=3.4, wall=2.4)
    y.block(box(31, 826, 51, 852), DECK + 21, DECK + 27, "tower3", base=3.8, wall=2.5)
    y.block(box(-58, 852, -30, 874), DECK, DECK + 5, "locker", base=2.8, wall=2.3)
    for side in (-1, 1):
        y.block([(side * 72, 900), (0, 930), (0, 936), (side * 72, 906)], DECK, DECK + 4, "breakwater", base=3.4, wall=2.6)
        y.block(octagon(side * 34, 962, 9), DECK, DECK + 4, "capstan", base=3.2, wall=2.5)
    y.block([(-w, s) for s, w in BOW[3:]] + [(0, LENGTH)] + [(w, s) for s, w in BOW[:2:-1]], DECK, DECK + 3, "fcsl", base=2.9, wall=2.6, inset=.02)


def altars(y):
    """The basin sides fall to the water on a batter: lit along the east wall, in shade along the west."""
    for side in (-1, 1):
        for s0, s1 in BASINS:
            seg = clip_run((side * WALL, s0), (side * WALL, s1), y.lo)
            if seg:
                (_, a), (_, b) = seg
                y.m.face([at(side * WALL, a), at(side * WALL, b), foot(side * (WALL - SLOPE), b, 0.0), foot(side * (WALL - SLOPE), a, 0.0)], "gunmetal", "altar", base=2.9,
                         gain=2.0, layer="hull")
    for x0, s0, x1, s1, tall in HOUSES:
        y.block(box(x0, s0, x1, s1), DECK, DECK + tall, "house", base=2.9, wall=2.3)
    for x, s, radius in TANKS:
        y.block(octagon(x, s, radius), DECK, DECK + 6, "tank", base=3.2, wall=2.5)


def model(lo=None):
    y = Yard(lo)
    hull(y)
    works(y)
    altars(y)
    return y.m


def near(m, s0, s1, reach=70):
    """The faces that can be seen in, or throw a shadow into, a band of stations."""
    y0, y1 = -(s1 + reach) / COS, -(s0 - reach) / COS
    return Model([f for f in m.faces if f.points[:, 1].max() >= y0 and f.points[:, 1].min() <= y1], [])


def blank(size):
    w, h = size
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.full((h, w), -99.0), np.full((h, w), "", object))


def stitched(m, turn=None):
    """The whole ship lit in bands and joined, so no band holds more faces than it must."""
    out = blank((WIDE, TALL))
    step, lap = 180, 8
    for row in range(0, TALL, step):
        y0, y1 = max(0, row - lap), min(TALL, row + step + lap)
        s1, s0 = TOP + LENGTH - y0, TOP + LENGTH - y1
        r = forge.render(near(m, s0, s1), (WIDE, y1 - y0), turn, centre=(MID + .5, TOP + LENGTH - y0 + .5), clean=False)
        keep = slice(row - y0, min(TALL, row + step) - y0)
        for name in ("ramp", "level", "layer", "height", "part"):
            getattr(out, name)[row:row + step] = getattr(r, name)[keep]
    return out


_bare = {}


def bare():
    if "hull" not in _bare:
        r = stitched(model())
        navy.tidy(r, 1)
        _bare["hull"] = r
    return navy.clone(_bare["hull"])


def crop(r, name):
    s0, s1 = SECTIONS[name]
    y0, y1 = TOP + LENGTH - s1, TOP + LENGTH - s0
    return forge.Render(r.ramp[y0:y1].copy(), r.level[y0:y1].copy(), r.layer[y0:y1].copy(), r.height[y0:y1].copy(), r.part[y0:y1].copy())


monsoon.KEY.update({"a": ("jade", 0), "b": ("jade", 1), "d": ("jade", 2), "e": ("jade", 3), "f": ("jade", 4), "p": ("amber", 4)})


def put(r, x, s, key, layer="deck"):
    monsoon.paint(r, *P(x, s), key, layer)


def rows(r, x, s, lines, layer="deck", only=None):
    monsoon.stamp(r, P(x, s), lines, layer, only)


def run(r, a, b, keys, layer="deck", only="solid"):
    monsoon.line(r, P(*a), P(*b), keys, layer, only)


def cast(r, x, s, w, h, reach=2):
    """Shadow thrown down and right by something w by h whose north-west corner is seen at (x, s)."""
    px, py = P(x, s)
    for dy in range(1, h + reach):
        for dx in range(1, w + reach):
            if not (dx < w and dy < h):
                qx, qy = px + dx, py + dy
                if navy.solid(r, qx, qy) and r.layer[qy, qx] != "glow":
                    monsoon.shade(r, qx, qy, -1, 1)


def boat(r, x, s):
    """A whaler in its chocks, bow north."""
    cast(r, x, s, 5, 12)
    rows(r, x, s, [".555.", "5zzz3", "5XXX2", "5zzz2", "5zzz2", "5XXX2", "5zzz2", "5zzz2", "5XXX2", "4zzz2", "4zz32", ".111."], "super")


def launch(r, x, s, k=0):
    """A harbour launch lying alongside inside the basin."""
    rows(r, x, s, [".55.", "5uu3", "5gg2", "5tt2", "4NN2", "4tt2", "4gg2", "4uu2", "3ii1", ".11."] if not k else [".55.", "5zz3", "5XX2", "5zz2", "4OO2", "4zz2", "4XX2", "3zz1", ".11."], "super")


def tub(r, x, s, barrels=True):
    """An anti-aircraft tub: a lipped ring with twin tubes laid over it."""
    monsoon.disc(r, (P(x, s)[0] + 1, P(x, s)[1] + 1), 3.6, "1", layer="deck", inner=2.2)
    monsoon.disc(r, P(x, s), 3.4, lambda t, d: "5" if d > 2.2 and t > .2 else "2" if d > 2.2 else "1", layer="super")
    if barrels:
        run(r, (x, s), (x + 2, s - 4), "64", "super", None)
        run(r, (x - 1, s), (x + 1, s - 4), "42", "super", None)


def hatch(r, x, s, w=5, h=4):
    for dy in range(h):
        for dx in range(w):
            put(r, x + dx, s - dy, "5" if dy == 0 or dx == 0 else "2" if dy == h - 1 or dx == w - 1 else "4")
    cast(r, x, s, w, h, 2)


def cowl(r, x, s):
    rows(r, x, s, [".55.", "5002", "4001", ".21."], "super")
    cast(r, x, s, 4, 4, 2)


def bitts(r, x, s):
    rows(r, x, s, ["54", "21"], "deck", "solid")


def lamp(r, x, s, key="W"):
    """A deck lamp and its smear on the wet plate below."""
    put(r, x, s, key, "glow")
    for ds, by in ((1, 2), (2, 1)):
        px, py = P(x, s - ds)
        if navy.solid(r, px, py) and r.layer[py, px] == "deck" and r.part[py, px] == "deck":
            monsoon.shade(r, px, py, by, 1)


def face(r, part, x):
    """The rows of one column that belong to a south wall, top first."""
    px = MID + x
    return [y for y in range(TALL) if r.part[y, px] == part]


def seam(r, s, x0, x1, by=-1):
    for x in range(x0, x1 + 1):
        px, py = P(x, s)
        if navy.solid(r, px, py) and r.part[py, px] == "deck" and r.layer[py, px] == "deck":
            monsoon.shade(r, px, py, by, 1)


def seats(r):
    for tx, ts in TOWERS.values():
        monsoon.mount(r, P(tx, ts), 9)


FLOATPLANE = ["....2222....2222....", "...452......452.....", "..OO4522wwww4522OO..", "..Oo.wwwwwwwwww.oO..", "....wwtwwNcwwtww....", "....ttttwNNwtttt....",
              "....gggggttggggg....", ".....uugggggguu.....", "........gttg........", "........gttg........", ".......wgttgw.......", ".......tOOOOt.......", "........uoou........"]


def shelter(r, lit):
    """The shelter deck under the funnels: bridge windows over the quarterdeck, searchlights, the hangar and the boats."""
    for x in range(-94, 95):
        col = face(r, "shelter_wall", x)
        if len(col) >= 2 and col[0] > P(0, 126)[1]:
            monsoon.paint(r, MID + x, col[0], "0" if abs(x) < 88 else "2", "super")
            if abs(x) < 88 and lit and (x + 94) % 5 < 3 and (x + 94) % 11 != 1:
                monsoon.paint(r, MID + x, col[0], "O" if (x * 7) % 4 else "o", "glow")
    for fx, fs in FUNNELS:
        ship.stack(r, P(fx, fs + 16), wide=19, long=11, body=7)
    run(r, (-46, 132), (-14, 132), "5", "super")
    for s in (150, 176):
        rows(r, -11, s, ["55", "42", "42", "31"], "super")
    for x, s in ((-74, 127), (78, 127)):
        ship.lens(r, P(x, s))
    x, y = P(38, 196)
    ship.tier(r, x, y + 6, 20, 30, 0, level=3, chamfer=2, cast=False)
    for dx in range(-18, 19, 6):
        for dy in (10, 28):
            monsoon.paint(r, x + dx, y + dy, "O", "markings")
            monsoon.paint(r, x + dx + 1, y + dy, "0", "markings")
    monsoon.disc(r, P(38, 172), 3.2, lambda t, d: "5" if t > .3 else "3" if t > -.5 else "1", layer="super")
    hatch(r, -8, 198, 6, 4)
    for x in (4, 10):
        cowl(r, x, 144)
    for x in range(-92, 96, 23):
        bitts(r, x, 202)
    if lit:
        for x in range(-84, 90, 21):
            lamp(r, x, 201, "O")
        for x, s in ((-88, 124), (-40, 124), (40, 124), (88, 124), (0, 128)):
            lamp(r, x, s, "w")


def gallery(r, part, x0, x1):
    """A south face full of shuttered ports: buttress, five columns of lid, buttress."""
    for x in range(x0, x1 + 1):
        col = face(r, part, x)
        if len(col) < 4:
            continue
        k = (x + 220) % 11
        for n, y in enumerate(col):
            low = len(col) - 1 - n
            monsoon.paint(r, MID + x, y, "0" if n == 0 else "k" if low == 0 else "1" if low == 1 else "2", "hull")
        if k < 2:
            for y in col[:-1]:
                monsoon.paint(r, MID + x, y, ("4" if y > col[0] else "3") if k == 0 else "1", "hull")
        elif 4 <= k <= 8:
            monsoon.paint(r, MID + x, col[2], "y" if k < 8 else "m", "hull")
            monsoon.paint(r, MID + x, col[3], "s" if k == 4 else "m", "hull")
            if len(col) > 5:
                monsoon.paint(r, MID + x, col[4], "0", "hull")


def is_port(x):
    return 4 <= (x + 220) % 11 <= 8


def arches(r):
    """The basin runs on under the bridge through three low arches; torpedo tubes lie in the two piers."""
    for cx, half in ((-31, 8), (31, 8)):
        for x in range(cx - half, cx + half + 1):
            col = face(r, "bridge_wall", x)
            if len(col) < 6:
                continue
            rise = 3 if abs(x - cx) < half - 1 else 2 if abs(x - cx) < half else 1
            for y in col[-rise:]:
                r.ramp[y, MID + x] = r.layer[y, MID + x] = r.part[y, MID + x] = ""
            monsoon.paint(r, MID + x, col[-rise - 1], "0", "hull")
    for cx in PIERS:
        col = face(r, "bridge_wall", cx)
        if len(col) > 5:
            for dx in (-1, 0, 1):
                monsoon.paint(r, MID + cx + dx, col[-3], "0", "hull")
                monsoon.paint(r, MID + cx + dx, col[-2], "0", "hull")
            monsoon.paint(r, MID + cx - 2, col[-3], "5", "hull")
            monsoon.paint(r, MID + cx + 2, col[-2], "2", "hull")


def crossing(r, lit, hot=False):
    """The gun bridge: a roadway from keep to keep over the gallery, the gatehouse and its lens, casemates on the blisters."""
    gallery(r, "bridge_wall", -69, 69)
    gallery(r, "side", -139, -101)
    gallery(r, "side", 101, 139)
    arches(r)
    for x in range(-14, 15):
        col = face(r, "gatehouse_wall", x)
        if len(col) < 6:
            continue
        for n, y in enumerate(col):
            low = len(col) - 1 - n
            edge = abs(x) >= 13
            key = "5" if n == 0 else "k" if low == 0 else ("O" if (n + (x > 0)) % 2 else "0") if edge else "0" if low < 3 and abs(x) < 8 else "3" if x < -4 else "2"
            monsoon.paint(r, MID + x, y, key, "markings" if key in "Ok" else "hull")
    col = face(r, "gatehouse_wall", 0)
    if col:
        monsoon.disc(r, (MID, col[3] + 1), 3.4, lambda t, d: "5" if d > 2.3 and t > .1 else "2" if d > 2.3 else ("V" if hot else "v") if d > 1.1 else ("U" if hot else "V"), layer="super")
        if hot or lit:
            monsoon.disc(r, (MID, col[3] + 1), 2.2, lambda t, d: ("V" if d > 1.1 else "U") if hot else "v", layer="glow")
    for s, keys in ((510, "2"), (511, "5"), (520, "2"), (521, "5")):
        for x in range(-68, 69):
            if abs(x) > 16 and (x + 70) % 6:
                put(r, x, s, keys)
    for x in (-58, -36, 26, 50):
        hatch(r, x, 527, 6, 4)
    rows(r, -5, 524, ["55555", "4n.N2", "4.N.2", "32221"], "super")
    for side in (-1, 1):
        cx = side * 86
        monsoon.disc(r, P(cx, 515), 6.2, lambda t, d: "5" if d > 4.6 and t > .1 else "2" if d > 4.6 else "1", layer="super")
        if side < 0:
            for off, key in ((0, "6"), (1, "2")):
                run(r, (cx - 9, 516 - off), (cx + 9, 516 - off), key, "super", None)
            rows(r, cx - 10, 518, ["54", "42", "21"], "super")
            rows(r, cx + 9, 518, ["54", "42", "21"], "super")
            monsoon.disc(r, P(cx, 515), 2.2, lambda t, d: "5" if t > .3 else "3", layer="super")
        else:
            ship.lens(r, P(cx, 515))
            run(r, (cx + 6, 522), (cx + 6, 534), "65", "super", None)
            run(r, (cx + 3, 530), (cx + 9, 530), "5", "super", None)
            put(r, cx + 6, 535, "R", "glow")
        for x in range(-6, 7):
            col = face(r, "keep_wall", cx + x)
            col = [y for y in col if y > P(0, 506)[1]]
            if len(col) > 6 and abs(x) < 6:
                monsoon.paint(r, MID + cx + x, col[3], "0", "hull")
                if lit and x % 3 == 0:
                    monsoon.paint(r, MID + cx + x, col[3], "O", "glow")
        tub(r, side * 114, 546)
    if lit:
        for x in range(-60, 61, 24):
            lamp(r, x, 529, "O")
        for side in (-1, 1):
            lamp(r, side * 104, 538, "w")
            lamp(r, side * 136, 538, "w")


def chains(r):
    """Four anchor chains run from the hawse pipes of the cradle down into the water."""
    tx, ts = HEART
    for ex, es in EARTHS:
        n = np.hypot(tx - ex, ts - es)
        if es > ts:
            rows(r, ex - 1, es + 2, ["444", "000", "000"], "chain")
        else:
            rows(r, ex - 1, es + 1, ["000", "010", "000"], "chain")
        for i in range(2, 17):
            x, s = int(round(ex + (tx - ex) * i / n)), int(round(es + (ts - es) * i / n))
            link, deep = i % 3, i > 11
            monsoon.paint(r, *P(x, s), ("6" if link == 0 else "4" if link == 1 else "1") if not deep else ("3" if link == 0 else "2"), "chain")
            monsoon.paint(r, *P(x, s - 1), ("2" if link < 2 else "0") if not deep else "1", "chain")


def harbour_front(r, lit):
    """The quay behind the cradle: an arcade of windows over a walkway at the water."""
    for x in range(-50, 51):
        col = face(r, "quay", x)
        col = [y for y in col if y >= P(0, QUAY)[1]]
        if len(col) < 5:
            continue
        top, low = col[0], col[-1]
        monsoon.paint(r, MID + x, top, "0", "hull")
        k, bay = (x + 50) % 6, (x + 50) // 6
        for y in range(top + 1, low - 1):
            monsoon.paint(r, MID + x, y, "2" if k == 5 else "1", "hull")
        if k in (1, 2, 3) and lit and bay % 5 != 3 and bay != 8:
            for y in (top + 1, top + 2):
                monsoon.paint(r, MID + x, y, "O" if (bay * 7 + y) % 5 else "P", "glow")
            monsoon.paint(r, MID + x, top + 3, "k", "hull")
        elif k in (1, 2, 3):
            for y in (top + 1, top + 2):
                monsoon.paint(r, MID + x, y, "0", "hull")
        monsoon.paint(r, MID + x, low - 1, "4" if k else "5", "hull")
        monsoon.paint(r, MID + x, low, "1", "hull")


def windows(r, part, x0, x1, lit, pattern=(1, 3, 4), row=0):
    for x in range(x0, x1 + 1):
        col = face(r, part, x)
        if len(col) > row:
            monsoon.paint(r, MID + x, col[row], "0", "super")
            n = x - x0
            if lit and n % pattern[1] < 2 and n % pattern[2] != 1:
                monsoon.paint(r, MID + x, col[row], "o" if n % pattern[1] == 0 else "O", "glow")


def cradle(r, lit):
    for side in (-1, 1):
        for s in range(752, 792):
            if abs(s - 765) > 7:
                put(r, side * 60 if side < 0 else 59, s, "O" if (s // 3) % 2 else "0", "markings")
        monsoon.disc(r, P(side * 72, 765), 4.4, lambda t, d: "5" if d > 3 and t > .1 else "2" if d > 3 else "3" if t > 0 else "1", layer="super")
        run(r, (side * 72, 765), (side * 58, 765), "41", "chain", None)
        monsoon.disc(r, P(side * 66, 792), 3.2, lambda t, d: "5" if t > .3 else "3" if t > -.5 else "1", layer="super")
        hatch(r, side * 86 - 3, 782, 7, 5)
        tub(r, side * 88, 752)
        if lit:
            lamp(r, side * 62, 798, "w")
            lamp(r, side * 62, 750, "w")
            lamp(r, side * 96, 770, "w")
    for x in range(-56, 57):
        col = face(r, "horn_wall", x)
        for n, y in enumerate(col[1:-1]):
            monsoon.paint(r, MID + x, y, "O" if (x + n) % 4 < 2 else "0", "markings")


def foreship(r, lit, state="intact"):
    """Forward of the cradle: the harbour offices, the command tower stepping back from the water, then the working foredeck."""
    windows(r, "front_wall", -74, -10, lit, (1, 3, 5))
    for x in (-66, -52, -38, -24):
        rows(r, x, 832, ["5555", "4nN2", "4Nn2", "3222"], "super")
    for x in (-16, -12):
        cowl(r, x, 818)
    for n, (part, x0, x1, pattern) in enumerate((("tower0_wall", 18, 64, (1, 3, 4)), ("tower1_wall", 23, 59, (1, 3, 5)), ("tower2_wall", 28, 54, (1, 2, 5)), ("tower3_wall", 33, 49, (1, 2, 3)))):
        windows(r, part, x0, x1, lit, pattern)
        if n < 3:
            windows(r, part, x0 + 2, x1 - 2, False, pattern, 1)
    x, y = P(41, 852)
    for dx in range(-13, 14):
        monsoon.paint(r, x + dx, y - 1, "6" if dx % 5 else "4", "super")
        monsoon.paint(r, x + dx, y, "2", "super")
    for s in (-1, 1):
        monsoon.stamp(r, (x + 12 * s - 1, y - 2), ["565", "4c2", "321"], layer="super")
    monsoon.line(r, (x, y - 3), (x, y - 12), "65", layer="super", only=None)
    monsoon.line(r, (x - 3, y - 9), (x + 3, y - 9), "5", layer="super", only=None)
    monsoon.paint(r, x, y - 13, "R", "glow")
    for dx, key in ((-3, "5"), (0, "4"), (3, "5")):
        rows(r, 41 + dx - 1, 836, ["5" + key, "21"], "super")
    boat(r, -94, 836)
    boat(r, -86, 836)
    for xx, ss in ((82, 816), (86, 864), (-88, 884), (-18, 868)):
        tub(r, xx, ss)
    rows(r, -52, 870, ["5555555555555555", "4zXzXzXzXzXzXzX2", "4XzXzXzXzXzXzXz2", "3222222222222221"], "super")
    for x, s, w, h in ((-14, 898, 28, 18),):
        for dy in range(h):
            for dx in range(w):
                edge = dy == 0 or dx == 0
                far = dy == h - 1 or dx == w - 1
                put(r, x + dx, s - dy, "5" if edge else "1" if far else ("O" if (dx + dy) % 6 < 3 else "0") if dy in (1, h - 2) or dx in (1, w - 2) else "3", "markings" if not edge and not far and (dy in (1, h - 2) or dx in (1, w - 2)) else "deck")
        cast(r, x, s, w, h, 2)
    for side in (-1, 1):
        cx = side * 34
        monsoon.disc(r, P(cx, 962), 3.4, lambda t, d: "6" if t > .4 else "4" if t > -.3 else "2", layer="super")
        for i in range(0, 58):
            x, s = cx + int(round((side * 20 - cx) * i / 58)), 966 + i
            put(r, x, s, ("6", "3", "1")[i % 3], "chain")
            px, py = P(x + 1, s)
            if navy.solid(r, px, py):
                monsoon.shade(r, px, py, -1, 0)
        rows(r, side * 20 - 1, 1026, ["000", "010", "000"], "chain")
        hatch(r, side * 58 - 3, 940, 6, 5)
        bitts(r, side * 70, 990)
        bitts(r, side * 50, 1016)
    rows(r, -7, 958, ["55555555555555", "4zzXzzXzzXzzX2", "4zzXzzXzzXzzX2", "32222222222221"], "super")
    cast(r, -7, 958, 14, 4)
    run(r, (0, 1040), (0, 1054), "65", "super", None)
    put(r, 0, 1056, "W", "glow")
    put(r, 0, 1055, "5", "super")
    if lit:
        for x in range(-90, 96, 30):
            lamp(r, x, 806, "w")
        for x, s in ((-80, 850), (76, 880), (-40, 910), (44, 930), (0, 1000), (-60, 960), (62, 968)):
            lamp(r, x, s, "w")


def chevrons(r):
    """Hazard paint on the skirts that stand in the sea."""
    for py in range(TALL):
        for px in range(WIDE):
            if r.part[py, px] in ("bastion_wall", "buttress_wall", "keep_wall") and r.layer[py, px] != "glow":
                above = sum(1 for d in range(1, 4) if r.part[py - d, px] == r.part[py, px])
                below = sum(1 for d in range(1, 6) if py + d < TALL and r.part[py + d, px] == r.part[py, px])
                if above >= 1 and below in (1, 2) and r.part[py, px] != "keep_wall":
                    monsoon.paint(r, px, py, "O" if (px + py) % 6 < 3 else "0", "markings")


def weather(r):
    for x in range(-76, 77, 13):
        px, py = P(x, 0)
        col = [y for y in range(py, min(TALL, py + 12)) if r.part[y, px] == "side"]
        if len(col) > 3:
            monsoon.streak(r, (px, col[0] + 1), (px, col[-1] - 1), -1)
    for x in (-60, -18, 34, 66):
        px, py = P(x, 0)
        col = [y for y in range(py, min(TALL, py + 12)) if r.part[y, px] == "side"]
        if len(col) > 4:
            monsoon.line(r, (px, col[2]), (px, col[-1]), "k")


def waterline(r):
    """Mark what stands in the sea, for the foam and the cut into the swell: the belt at the water and every edge of plate that meets it."""
    solid = r.ramp != ""
    for y, x in zip(*np.nonzero(solid)):
        if r.layer[y, x] in ("super", "glow", "chain", "markings"):
            continue
        open_side = any(not (0 <= y + dy < TALL and 0 <= x + dx < WIDE) or not solid[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        if open_side and r.part[y, x] in ("deck", "side", "keel", "quay", "altar", "bastion_wall", "buttress_wall", "keep_wall", "bridge_wall", "horn_wall"):
            r.part[y, x] = "keel"


def afloat(r):
    """Take away what the sea hides."""
    under = (r.part == "belly") | (r.part == "bilge") | ((r.ramp != "") & (r.height < -3.2))
    r.ramp[under] = r.layer[under] = r.part[under] = ""
    return r


def details(r, lit=True, hot=False, hurt=False):
    from craft import leviathan_decks as decks
    afloat(r)
    decks.planks(r, 3, 122)
    decks.planks(r, 880, 1040, 98)
    seats(r)
    decks.turret(r, hot)
    decks.fantail(r)
    decks.quarterdeck(r, hurt)
    shelter(r, lit)
    decks.boatdeck(r, lit)
    decks.walkway(r)
    decks.numbers(r)
    decks.conduit(r, lit)
    decks.houses(r, lit)
    decks.gear(r, lit)
    decks.pipes(r)
    decks.altars(r)
    crossing(r, lit, hot)
    decks.rangefinder(r)
    cradle(r, lit)
    decks.engine(r, lit)
    harbour_front(r, lit)
    chains(r)
    foreship(r, lit)
    chevrons(r)
    weather(r)
    decks.rust(r)
    decks.railing(r)
    waterline(r)
    return r


_lit = {}


def whole(state="intact"):
    if state not in _lit:
        _lit[state] = details(bare(), hurt=state == "hurt")
    return _lit[state]


def unlit(r):
    """The hull with every lamp and window out; the lights are frames of their own."""
    out = navy.clone(r)
    for y, x in zip(*np.nonzero(out.layer == "glow")):
        white = out.ramp[y, x] == "ivory"
        out.ramp[y, x], out.level[y, x], out.layer[y, x] = "gunmetal", 5 if white else 0, "super"
    return out


def only_glow(r, keep=lambda x, y, ramp: True):
    out = navy.clone(r)
    for y, x in zip(*np.nonzero(out.ramp != "")):
        if out.layer[y, x] != "glow" or not keep(x, y, out.ramp[y, x]):
            out.ramp[y, x] = out.layer[y, x] = out.part[y, x] = ""
    return out


def few(x, y, ramp):
    return ramp == "scarlet" or ((x // 7) * 31 + (y // 5) * 17) % 6 == 0


RAMPS = ("gunmetal", "amber", "ivory", "glass", "smoke", "scarlet", "violet", "jade", "foam", "fire", "timber", "rust", "redlead", "copper", "weed", "oxblood")
COLOURS = [(f"{ramp} {i}", c) for ramp in RAMPS if ramp in palette.RAMPS for i, c in enumerate(palette.RAMPS[ramp])]


def save(name, frames, durations, tags, pivot):
    """Write lit frames as a sheet: what stands in the sea, the plate, and what shines."""
    h, w = frames[0].ramp.shape
    layers = {"waterline": [], "hull": [], "glow": []}
    for r in frames:
        whole = r.image()
        glow = np.where((r.layer == "glow")[..., None], whole, 0).astype(np.uint8)
        mask = np.zeros_like(whole)
        mask[(r.part == "keel") & (r.ramp != "")] = (*palette.rgb("foam", 1), 255)
        layers["waterline"].append(mask)
        layers["hull"].append(np.where((r.layer == "glow")[..., None], 0, whole).astype(np.uint8))
        layers["glow"].append(glow)
    aseio.write(ART / "bosses" / f"{name}.aseprite", (w, h), list(layers.items()), durations, tags, [("pivot", [(0, *pivot)])], COLOURS)


def anchor(name):
    s0, s1 = SECTIONS[name]
    return (MID, int(s1 - (0 if name == "stern" else s0 + 1)))


def wrecked(whole):
    """The gun bridge after the broadsides were answered: the span down west of the gatehouse, the gatehouse gutted, the gallery burnt out."""
    r = navy.clone(whole)
    rng = np.random.default_rng(41)
    top, low = P(0, BRIDGE_END + 6)[1], P(0, BRIDGE - 14)[1]
    west, east = -54, -27
    for y in range(top, low + 1):
        a, b = west + int(rng.integers(-2, 3)), east + int(rng.integers(-2, 3))
        for x in range(a, b + 1):
            r.ramp[y, MID + x] = r.layer[y, MID + x] = r.part[y, MID + x] = ""
        for x, key in ((a - 1, "5"), (a - 2, "0"), (b + 1, "0"), (b + 2, "1")):
            if navy.solid(r, MID + x, y):
                monsoon.paint(r, MID + x, y, key, "damage")
    for x, st, lines in ((-47, 506, ["2221", "1110", ".00."]), (-36, 517, ["322", "110"]), (-43, 496, ["21", "10"])):
        px, py = P(x, st)
        for dy, line in enumerate(lines):
            for dx, key in enumerate(line):
                if key != ".":
                    monsoon.paint(r, px + dx, py + dy, key, "hull")
                    r.part[py + dy, px + dx] = "keel"
    for x, st, size, seed in ((0, 527, 8, 3), (-66, 526, 4, 5), (-18, 524, 4, 6), (38, 526, 5, 7), (62, 520, 3, 8), (-120, 528, 4, 9), (122, 522, 5, 10), (86, 524, 4, 11)):
        monsoon.burst(r, P(x, st), size, seed)
    for y, x in zip(*np.nonzero((r.part == "bridge_wall") | (r.part == "gatehouse_wall"))):
        if (x * 7 + y * 3) % 5 < 3:
            monsoon.shade(r, x, y, -1, 0)
    return r


def sheared(whole):
    """The aft half's forward end once her back has broken: both walls torn through, plate bent out, the decks inside open and burning."""
    r = navy.clone(whole)
    rng = np.random.default_rng(57)
    top, depth, last = P(0, SECTIONS["fore"][1])[1], 6, 0
    for x in range(WIDE):
        if not any(navy.solid(r, x, top + n) for n in range(16)):
            last = 99
            continue
        depth = int(rng.integers(9, 15)) if rng.random() < .09 else int(np.clip(depth + rng.integers(-2, 3), 2, 12))
        for y in range(top, top + depth):
            r.ramp[y, x] = r.layer[y, x] = r.part[y, x] = ""
        for n, key in enumerate(("5" if depth < last else "0") + "00" + "0101120"[x % 3:x % 3 + 3 + x % 2]):
            if navy.solid(r, x, top + depth + n):
                monsoon.paint(r, x, top + depth + n, key, "damage")
        ember = top + depth + 1 + x % 3
        if rng.random() < .14 and navy.solid(r, x, ember):
            r.ramp[ember, x], r.level[ember, x], r.layer[ember, x] = "fire", int(rng.integers(1, 4)), "damage"
        last = depth
    return r


def section(name):
    from craft import leviathan_decks as decks
    lit = whole()
    dark = unlit(lit)
    frames = [crop(dark, name), crop(only_glow(lit), name), crop(only_glow(lit, few), name)]
    tags = [("intact", 0, 0), ("lights", 1, 1), ("dim", 2, 2)]
    if name == "cross":
        frames.append(crop(wrecked(dark), name))
        tags.append(("wreck", 3, 3))
        for side, tag in ((-1, "west"), (1, "east")):
            tags.append((tag, len(frames), len(frames) + 3))
            frames += [crop(decks.gunports(dark, side, step), name) for step in (1, 2, 3, 4)]
    if name == "fore":
        frames.append(crop(sheared(dark), name))
        tags.append(("torn", 3, 3))
    if name == "stern":
        frames.append(crop(unlit(whole("hurt")), name))
        tags.append(("hurt", 3, 3))
    save(f"leviathan_{name}", frames, [100] * len(frames), tags, anchor(name))


SINK_SIZE, SINK_PIVOT, SINK_AT = (300, 320), (150, 200), 880
KEYS = [(3, 3, -2), (7, 9, -4), (12, 18, -7), (18, 32, -10), (24, 50, -12), (30, 72, -12), (36, 98, -12), (42, 122, -14), (48, 142, -20), (54, 155, -30), (60, 162, -44),
        (66, 166, -66), (70, 168, -108), (72, 170, -150)]
ROLLS, EACH = 4, 16


def stance(i):
    at = (i / (ROLLS * EACH - 1)) ** 1.15 * (len(KEYS) - 1)
    k = min(len(KEYS) - 2, int(at))
    return tuple(a + (b - a) * (at - k) for a, b in zip(KEYS[k], KEYS[k + 1]))


def torn(y):
    """The end where her back broke: both walls sheared through, deck over deck showing, plate bent out into the sea."""
    for side in (-1, 1):
        for z0, z1, base in ((KEEL, -3.0, .2), (-3.0, 8.0, .7), (8.0, 15.0, 0), (15.0, DECK, .9)):
            a, b = sorted((side * CRADLE, side * (BEAM + 2)))
            inner = .6 if z0 < -3 else 1
            y.m.face([foot(a * inner, BREAK, z0), foot(b * inner if z0 < -3 else b, BREAK, z0), foot(b, BREAK, z1), foot(a, BREAK, z1)], "gunmetal", "tear", base=base, gain=1.0, layer="hull")
        for n, (x, reach, z) in enumerate(((64, 9, 20), (78, 5, 12), (92, 11, 18), (70, 7, -6), (88, 6, -10), (98, 8, 4))):
            y.m.face([foot(side * x, BREAK, z), foot(side * (x + 7), BREAK, z - 2), foot(side * (x + 3), BREAK - reach, z - 5)], "gunmetal", "tear", base=1.2 if n % 2 else .4, gain=1.4, layer="hull")
    for n, (x, reach) in enumerate(((-52, 6), (-30, 10), (-8, 5), (14, 9), (36, 6), (54, 8))):
        y.m.face([foot(x, BREAK, KEEL), foot(x + 12, BREAK, KEEL), foot(x + 5, BREAK - reach, KEEL - 2)], "oxblood", "tear", base=.6, gain=1.2, layer="hull")


def pose(k):
    """The bow half heeled to starboard and standing on her broken end."""
    pitch, bank, sink = stance(k)
    y = Yard(BREAK)
    hull(y)
    works(y)
    torn(y)
    turn = forge.spin(bank=bank, pitch=-pitch)
    centre = np.array(foot(0, SINK_AT, 0))
    m = y.m.moved(*(turn.T @ np.array([0, 0, sink]) - centre))
    r = forge.render(m, SINK_SIZE, turn, centre=(SINK_PIVOT[0] + .5, SINK_PIVOT[1] + .5), clean=False)
    navy.tidy(r, 1)
    dress(r, turn, turn.T @ np.array([0, 0, sink]) - centre)
    r.level[(r.part == "deck") & (r.ramp == "gunmetal") & (r.level < 1)] = 1
    solid = r.ramp != ""
    under = solid & (r.height < 0)
    r.ramp[under] = r.layer[under] = r.part[under] = ""
    wet = ("oxblood", "weed", "rust")
    for py, px in zip(*np.nonzero(solid & ~under)):
        z = r.height[py, px]
        if z < 1.6:
            r.part[py, px] = "keel"
            if r.ramp[py, px] not in wet:
                r.ramp[py, px], r.level[py, px], r.layer[py, px] = "gunmetal", 0, "hull"
            else:
                r.level[py, px] = max(0, r.level[py, px] - 1)
        elif z < 5 and r.ramp[py, px] not in wet:
            r.level[py, px] = max(0, r.level[py, px] - 1)
        elif r.part[py, px] == "keel":
            r.part[py, px] = "side"
        if r.part[py, px] == "tear" and (px * 7 + py * 13) % 23 == 0:
            r.ramp[py, px], r.level[py, px], r.layer[py, px] = "fire", 2 + (px + py) % 2, "glow"
    r.level[(r.ramp == "oxblood") & (r.level > 3)] = 3
    r.level[(r.ramp == "oxblood") & (r.part == "belly") & (r.level > 2)] = 2
    streams(r, k, turn, turn.T @ np.array([0, 0, sink]) - centre)
    return r


def streams(r, k, turn, offset):
    """Sea pouring back off the bottom as it comes up: thin runs down the frames from the keel to the water, each led by a bead of foam."""
    ys, xs = np.nonzero(((r.part == "bilge") | (r.part == "belly")) & ((r.ramp == "oxblood") | (r.ramp == "weed")) & (r.height > 3))
    z = r.height[ys, xs]
    p = np.stack([xs - SINK_PIVOT[0], (ys - SINK_PIVOT[1] + z * SIN) / COS, z], 1) @ turn - offset
    frame = np.floor((DECK * SIN - p[:, 1] * COS) / 1.3).astype(int)
    for py, px, f, h in zip(ys, xs, frame, z):
        if (f * f * 7 + f * 13) % 29 > 1:
            continue
        beat = (h * 1.1 + k * 1.6 + f * 5) % 15
        if beat < 1.2:
            r.ramp[py, px], r.level[py, px] = "foam", 0
        elif beat < 6:
            r.level[py, px] = min(len(palette.RAMPS[r.ramp[py, px]]) - 1, r.level[py, px] + 1)


_drawn = {}


def dress(r, turn, offset):
    """Carry the drawn decks over to a hull that has left the level."""
    if not _drawn:
        _drawn["decks"], _drawn["plain"] = unlit(whole()), bare()
    drawn, plain = _drawn["decks"], _drawn["plain"]
    ys, xs = np.nonzero(r.ramp != "")
    z = r.height[ys, xs]
    p = np.stack([xs - SINK_PIVOT[0], (ys - SINK_PIVOT[1] + z * SIN) / COS, z], 1) @ turn - offset
    fx, fy = np.floor(p[:, 0] + MID + .5).astype(int), np.floor(p[:, 1] * COS - p[:, 2] * SIN + TOP + LENGTH + .5).astype(int)
    for py, px, qx, qy, pz in zip(ys, xs, fx, fy, p[:, 2]):
        if not (0 <= qx < WIDE and 0 <= qy < TALL) or plain.part[qy, qx] != r.part[py, px] or abs(plain.height[qy, qx] - pz) > 2.5 or drawn.ramp[qy, qx] == "":
            continue
        ramp = drawn.ramp[qy, qx]
        turned = max(-2, min(1, r.level[py, px] - plain.level[qy, qx]))
        r.ramp[py, px], r.layer[py, px] = ramp, drawn.layer[qy, qx]
        r.level[py, px] = min(len(palette.RAMPS[ramp]) - 1, max(0, drawn.level[qy, qx] + turned))


def sink(n):
    frames = [pose(k) for k in range(n * EACH, (n + 1) * EACH)]
    save(f"leviathan_sink_{n}", frames, [80] * EACH, [("roll", 0, EACH - 1)], SINK_PIVOT)


LAYERS = ["hull", "deck", "super", "chain", "damage", "markings", "glow"]


def jobs(craft):
    import importlib
    parts = importlib.import_module("craft.leviathan_parts")
    out = {f"leviathan_{name}": (lambda name=name: section(name)) for name in SECTIONS}
    out.update({f"leviathan_sink_{n}": (lambda n=n: sink(n)) for n in range(ROLLS)})
    for name, (size, pivot, durations, tags) in parts.SHEETS.items():
        def job(name=name, size=size, pivot=pivot, durations=durations, tags=tags):
            parts.PART, parts.SIZE = name, size
            craft("leviathan_parts", "bosses", durations, tags, LAYERS, name="leviathan_" + name, pivots=[("pivot", [(0, *pivot)])])
        out["leviathan_" + name] = job
    return out
