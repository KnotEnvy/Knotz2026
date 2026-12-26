"""What only the sky could hold: a town carried on gasbags, the cranes that fly past it, and a works main torn in half and burning."""
import numpy as np

import forge
import palette
import skyworks as works
from forge import Model, ngon, rect
from harbour import beam

DECK = 9


def house(m, x, y, w, d, tall, roof="slate", wall="timber", along=True, name="", rng=None):
    """Walls, a pitched roof and a lamp or two behind the south windows. (x, y) is the middle of the plot."""
    part, z = f"house{name}", DECK
    x0, x1, y0, y1, top, ridge = x - w / 2, x + w / 2, y - d / 2, y + d / 2, z + tall, z + tall + min(w, d) * .62
    m.slab(rect(x0, y0, x1, y1), z, top, wall, part + "w", base=2, gain=2.4)
    a, b = .9, .9
    if along:
        m.face([(x0 - a, y0 - b, top), (x1 + a, y0 - b, top), (x1 + a, y, ridge), (x0 - a, y, ridge)], roof, part + "n", base=2.5, gain=2.6)
        m.face([(x0 - a, y1 + b, top), (x1 + a, y1 + b, top), (x1 + a, y, ridge), (x0 - a, y, ridge)], roof, part + "s", base=1.9, gain=2.6)
        for e in (x0, x1):
            m.face([(e, y0, top), (e, y1, top), (e, y, ridge)], wall, part + "w", base=2, gain=2.4)
    else:
        m.face([(x0 - a, y0 - b, top), (x0 - a, y1 + b, top), (x, y1 + b, ridge), (x, y0 - b, ridge)], roof, part + "n", base=2.7, gain=2.6)
        m.face([(x1 + a, y0 - b, top), (x1 + a, y1 + b, top), (x, y1 + b, ridge), (x, y0 - b, ridge)], roof, part + "s", base=1.5, gain=2.6)
        m.face([(x0, y1, top), (x1, y1, top), (x, y1, ridge)], wall, part + "w", base=2.4, gain=2.4)
    m.slab(rect(x - w * .28 - 1.1, y - 1.1, x - w * .28 + 1.1, y + 1.1), top, ridge + 3, "rust", part + "c", base=2.2, gain=2.4)
    for k, at in enumerate(np.arange(x0 + 2, x1 - 2.6, 4)):
        for floor in range(max(1, int(tall // 7))):
            on = rng is None or rng.random() < .42
            zed = z + 2.6 + floor * 6.4
            m.face([(at, y1 + .15, zed), (at + 2, y1 + .15, zed), (at + 2, y1 + .15, zed + 3.4), (at, y1 + .15, zed + 3.4)], "sodium" if on else "iron", "pane", base=1.6 if on else 0, gain=0, layer="glow" if on else "hull", weight=1.8)


def tree(m, x, y, r, n):
    m.slab(ngon(x, y, r, 7), DECK + 3, DECK + 3 + r * 1.1, "tarnish", f"tree{n}", inset=.2, base=1.7, gain=3)
    m.slab(ngon(x - .4, y - .4, r * .72, 7), DECK + 3 + r * 1.1, DECK + 3 + r * 1.9, "tarnish", f"tree{n}", inset=.4, base=2.4, gain=3)


def town():
    """High Meridian: a street, a square and a chapel on one long raft, slung between six bags of green canvas."""
    m, rng = Model(), np.random.default_rng(12)
    plan = np.array([(0, -138), (22, -128), (38, -104), (46, -70), (48, -10), (47, 60), (40, 96), (26, 118), (0, 126), (-26, 118), (-40, 96), (-47, 60), (-48, -10), (-46, -70), (-38, -104), (-22, -128)], float)
    m.slab(plan * [.86, .94], -26, -8, "iron", "keel", inset=-.12, base=1.1, gain=3)
    m.slab(plan, -8, 5, "timber", "edge", base=1.1, gain=3)
    m.slab(plan * [1.03, 1.012], 5, DECK - 1, "iron", "rail", base=2.4, gain=2)
    m.face([(x * .985, y * .99, DECK - .6) for x, y in plan], "timber", "deck", base=1.2, gain=1)
    for y in np.arange(-130, 124, 9):
        m.paint(rect(-60, y, 60, y + 1), "timber", "deck", shift=-1, layer="hull")
    street = [(-6, -120), (6, -120), (7, -44), (24, -36), (26, 8), (9, 18), (8, 112), (-8, 112), (-9, 18), (-26, 8), (-24, -36), (-7, -44)]
    m.paint(street, "steel", "deck", level=2, layer="hull")
    for y in np.arange(-118, 112, 5):
        m.paint(rect(-30, y, 30, y + .9), "steel", "deck", shift=-1, layer="hull") if -44 < y < 16 else None
    m.paint(ngon(0, -14, 13, 12), "steel", "deck", level=3, layer="hull")
    m.paint(ngon(0, -14, 9.6, 12), "steel", "deck", level=2, layer="hull")
    m.slab(ngon(0, -14, 5, 8), DECK - 1, DECK + 3, "tin", "fountain", base=2.6, gain=3)
    m.slab(ngon(0, -14, 3.6, 8), DECK + 3, DECK + 3.3, "tarnish", "basin", base=3, gain=0)
    roofs, walls = ("slate", "slate", "rust", "tarnish", "slate", "tin"), ("timber", "tin", "steel", "timber")
    count = 0
    for side in (-1, 1):
        for row, (inner, y0, y1) in enumerate(((17, -106, -48), (37, -62, 2), (18, 30, 78), (36, 12, 84))):
            y = y0
            while y < y1:
                d, w = rng.uniform(9, 14), rng.uniform(12, 17)
                if abs(side * inner) + w / 2 < 47 - max(0, (abs(y + 6) - 74) * .42):
                    house(m, side * inner + rng.uniform(-1, 1), y + d / 2, w, d, rng.choice([8, 8, 14, 15]), roofs[rng.integers(6)], walls[rng.integers(4)], rng.random() < .6, count, rng=rng)
                    count += 1
                y += d + rng.uniform(1.4, 4)
    m.slab(rect(-8, -92, 8, -62), DECK, DECK + 15, "tin", "nave", base=2.2, gain=2.6)
    for sign, base in ((-1, 2.8), (1, 1.4)):
        m.face([(sign * 9, -93, DECK + 15), (sign * 9, -61, DECK + 15), (0, -61, DECK + 26), (0, -93, DECK + 26)], "slate", f"nave{sign}", base=base, gain=2.6)
    m.face([(-8, -62, DECK + 15), (8, -62, DECK + 15), (0, -62, DECK + 26)], "tin", "nave", base=2.4)
    m.slab(rect(-5, -62, 5, -52), DECK, DECK + 38, "tin", "tower", inset=.06, base=2.4, gain=3)
    m.slab(rect(-5.6, -62.6, 5.6, -51.4), DECK + 38, DECK + 40, "tin", "belfry", base=3, gain=3)
    tip = (0, -57, DECK + 62)
    ring = rect(-5, -62, 5, -52)
    for i in range(4):
        m.face([(*ring[i], DECK + 40), (*ring[(i + 1) % 4], DECK + 40), tip], "tarnish", f"spire{i}", base=2, gain=3.6)
    m.face([(3 * np.cos(a), -51.7, DECK + 31 + 3 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 10)[:-1]], "sodium", "clock", base=2.6, gain=0, layer="glow", weight=1.4)
    for n, (x, y) in enumerate(((-7, 88), (5, 94), (-14, 97), (13, 88), (-3, 104), (12, 104), (-20, 90), (22, 95), (-8, -30), (10, -31), (-17, 3), (17, 2))):
        tree(m, x, y, rng.uniform(3.6, 5.4), n)
    m.slab(ngon(0, -124, 6, 8), DECK, DECK + 24, "ochre", "light", inset=.3, base=2, gain=3)
    m.slab(ngon(0, -124, 5, 8), DECK + 24, DECK + 26, "iron", "gallery", base=2.6, gain=3)
    m.slab(ngon(0, -124, 3, 8), DECK + 26, DECK + 31, "sodium", "lantern", base=3, gain=0, layer="glow", weight=1.8)
    m.slab(ngon(0, -124, 3.8, 8), DECK + 31, DECK + 34, "iron", "cap", inset=.5, base=2.4, gain=3)
    for side in (-1, 1):
        for y in (-86, -8, 70):
            reach = 62 - abs(y + 8) * .06
            works.bag(m, side * reach, y, 4, 78, 17.5, "tarnish", "iron", 1.9, side * y > 0)
            for t in (-20, 18):
                m.slab(rect(side * reach - 1.3 if side > 0 else side * reach - 1.3, y + t - 1, side * reach + 1.3, y + t + 1), 20, 26, "iron", "girth", base=2)
                beam(m, (side * 44, y + t), (side * (reach - 2), y + t), 1.8, 14, 4, "iron", "strut", base=2.2)
    return m


def crane(k, frames=6):
    """One white crane from above, neck out, legs trailing, wings partway through a beat."""
    beat = np.sin(2 * np.pi * k / frames)
    w, h = 21, 15
    image = np.zeros((h, w, 4), np.uint8)

    def dot(x, y, ramp, step):
        if 0 <= int(x) < w and 0 <= int(y) < h:
            image[int(y), int(x)] = (*palette.rgb(ramp, step), 255)

    reach = 9 if abs(beat) < .5 else 8 if beat > 0 else 7
    for side in (-1, 1):
        for d in range(1, reach + 1):
            y = 7 - (d * .34 if d < 5 else 1.7 - (d - 5) * (.2 + .5 * beat)) - beat * d * .16
            tone = 4 if side < 0 else 3
            for t in range(3 if d < 5 else 2 if d < 8 else 1):
                dot(10 + side * d, round(y) + t, "dusk" if d < reach - 1 else "murk", (8 if side < 0 else 7) - (t > 1) if d < reach - 1 else 3)
    for y, tone in ((1, 7), (2, 8), (3, 8), (4, 8), (5, 8), (6, 8), (7, 8), (8, 8), (9, 7), (10, 6)):
        dot(10, y, "dusk", tone)
    dot(11, 7, "dusk", 6); dot(11, 8, "dusk", 6)
    for y in (11, 12, 13):
        dot(10, y, "murk", 4)
    dot(10, 0, "murk", 4)
    return image


def severed(length=330):
    """The second main, parted in the middle: the west half hanging by one bag, the bag at the break burnt to its hoops."""
    m = Model()
    h, gap = length / 2, 17
    hinge = {-1: (0, -h), 1: (0, h)}
    for side in (-1, 1):
        half, lo, hi = Model(), *((-h, -gap) if side < 0 else (gap, h))
        for x, r, ramp, short in ((-7, 3.8, "rust", 0), (1, 4.6, "iron", 9), (9, 3.4, "redlead", 4)):
            a, b = (lo, hi - short) if side < 0 else (lo + short * .7, hi)
            half.loft([(a, x, 0, r, r), (b, x, 0, r, r)], ramp, f"pipe{side}{x}", profile=works.ROUND, base=2, gain=3.6)
            for y in np.arange(lo + 14, hi, 34):
                half.paint(rect(x - 6, y, x + 6, y + 2), ramp, f"pipe{side}{x}", shift=-1.4, layer="hull", weight=1.3)
            burnt = (b - 26, b + 1) if side < 0 else (a - 1, a + 26)
            half.paint(rect(x - 6, burnt[0], x + 6, burnt[1]), "smoke", f"pipe{side}{x}", level=1, layer="hull")
            end = b + .2 if side < 0 else a - .2
            half.face([(x + r * .8 * c, end, r * .8 * s) for c, s in works.ROUND], "fire", "mouth", base=2, gain=0, layer="glow", weight=1.6)
        for y in np.arange(lo + 22, hi - 8, 60):
            half.slab(rect(-14, y - 3, 15, y + 3), -7, 6, "iron", "cradle", base=2.2, gain=3)
        y = -h * .62 if side < 0 else h * .6
        works.bag(half, 0, y, 42, 62, 17, base=2)
        for x in (-11, 11):
            half.slab(rect(x - 1.2, y - 1.2, x + 1.2, y + 1.2), 4, 34, "iron", "strop", base=1.6, gain=2)
        swing, drop = (np.radians(-7), np.radians(13)) if side < 0 else (np.radians(4), np.radians(5))
        px, py = hinge[side]
        turn = forge.spin(np.degrees(swing) * -side, 0, np.degrees(drop) * -side)
        for f in half.faces:
            f.points = (f.points - [px, py, 0]) @ turn.T + [px, py, 0]
        names = {f.part for f in half.faces}
        m.faces += half.faces
        m.decals += [d for d in half.decals if set(d.parts) & names]
    for k, y in enumerate((-30, -14, 4, 20)):
        r = (11, 16, 16, 10)[k]
        arc = [(r * np.cos(a), y + 5 * np.sin(a * 2), 40 + r * np.sin(a)) for a in np.linspace(-.4, np.pi * (1.25, .8, 1.1, .6)[k], 9)]
        for p, q in zip(arc, arc[1:]):
            beam(m, p[:2], (q[0], q[1] + .01), 1.6, (p[2] + q[2]) / 2, 1.8, "smoke", "hoop", base=2)
    return m
