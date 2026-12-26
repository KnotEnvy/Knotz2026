"""What is left in orbit: dead satellites, torn wings, tanks, and a station picked down to its ribs. One hard light, black where it does not reach."""
import numpy as np

from cloud import fleece
from forge import Model, ngon, rect, spin
from harbour import beam

ROUND = [(np.cos(a), np.sin(a)) for a in np.arange(12) * np.pi / 6]


def slab(m, plan, z0, z1, part, ramp="alloy", base=2.8, gain=5.5, **kw):
    m.slab(plan, z0, z1, ramp, part, base=base, gain=gain, **kw)


def bar(m, a, b, wide, z, tall, part="bar", base=2.0, ramp="alloy"):
    beam(m, a, b, wide, z, tall, ramp, part, base=base, gain=5)


def drum(m, x, y0, y1, z, r, part, ramp="alloy", base=3.0, caps=.7):
    """A tank lying fore and aft."""
    m.loft([(y0, x, z, r * caps, r * caps), (y0 + r * .3, x, z, r, r), (y1 - r * .3, x, z, r, r), (y1, x, z, r * caps, r * caps)], ramp, part, profile=ROUND, base=base, gain=5)


def sail(m, x0, x1, y0, y1, z, part, torn=0, seed=1):
    """A wing of solar cells: dark glass in a bright frame, some of it gone."""
    rng = np.random.default_rng(seed)
    cols, rows = max(1, round((x1 - x0) / 7)), max(1, round((y1 - y0) / 7))
    for i in range(cols):
        for j in range(rows):
            if rng.random() < torn:
                continue
            ax, ay = x0 + (x1 - x0) * i / cols, y0 + (y1 - y0) * j / rows
            bx, by = x0 + (x1 - x0) * (i + 1) / cols, y0 + (y1 - y0) * (j + 1) / rows
            m.face([(ax + .5, ay + .5, z), (bx - .5, ay + .5, z), (bx - .5, by - .5, z), (ax + .5, by - .5, z)], "vapour", f"{part}{i}.{j}", base=1.9 + .6 * ((i + j) % 2), gain=5)
    bar(m, (x0, (y0 + y1) / 2), (x1, (y0 + y1) / 2), 1.8, z, 1.2, part + "mast", 3)
    for y in (y0, y1):
        bar(m, (x0, y), (x1 - (x1 - x0) * torn * .8, y), 1.3, z, 1, part + "frame", 3)


def satellite(torn=.12):
    """Gold body, two long wings, one blind dish."""
    m = Model()
    slab(m, rect(-6, -8, 6, 8), -6, 6, "body", "mylar", 2.1, 2.6)
    m.paint(rect(-6, -2, 6, 0), "alloy", "body", level=1, layer="hull")
    sail(m, -29, -9, -6, 6, 0, "west", torn, 3)
    sail(m, 9, 29, -6, 6, 0, "east", torn * 2, 8)
    bar(m, (-9, 0), (9, 0), 2.2, -1, 2, "yoke", 2.6)
    slab(m, ngon(0, -13, 6.4, 10), 1, 3, "dish", base=2.8, inset=-.12)
    slab(m, ngon(0, -13, 2, 6), 3, 6, "horn", base=3)
    bar(m, (0, 8), (0, 17), 1.6, 0, 1.4, "boom", 3)
    return m


def scrap(kind, k=1.0):
    m = Model()
    if kind == "wing":
        sail(m, -17 * k, 15 * k, -7 * k, 7 * k, 0, "wing", .3, 5)
    if kind == "tank":
        drum(m, 0, -15 * k, 13 * k, 0, 6.4 * k, "tank")
        m.paint(rect(-9 * k, -4 * k, 9 * k, -1 * k), "mylar", "tank", level=1, layer="hull")
        slab(m, ngon(0, 0, 3.4 * k, 8), -4 * k, 9 * k, "valve", base=2.4)
    if kind == "truss":
        for x in (-5, 5):
            bar(m, (x * k, -17 * k), (x * k * .9, 16 * k), 2.4 * k, 0, 2.4 * k, "rail", 3.4)
        for y in (-14, -5, 4, 13):
            bar(m, (-5 * k, y * k), (5 * k, (y + 2) * k), 2 * k, 0, 2 * k, "tie", 3)
        slab(m, [(-9 * k, -8 * k), (4 * k, -10 * k), (7 * k, 2 * k), (-6 * k, 5 * k)], 2 * k, 3.4 * k, "plate", base=3.2)
    return m


def ferry():
    """The last ferry, nose to the north: blunt nose, wide delta, hold open to the sky. Her back is broken behind the hold and the starboard wing has gone."""
    m = Model()
    body = [(-1, 0), (-.86, .62), (-.5, 1), (.5, 1), (.86, .62), (1, 0), (.8, -.4), (-.8, -.4)]
    m.loft([(-104, 0, 0, 2, 2), (-99, 0, 0, 8, 7), (-90, 0, 0, 13, 12), (-76, 0, 0, 17, 17), (-62, 0, 0, 18, 20)], "alloy", "nose", profile=body, base=3.6, gain=5)
    m.paint(rect(-20, -106, 20, -96), "alloy", "nose", level=1, layer="hull")
    m.paint([(-10, -78), (-6, -83), (6, -83), (10, -78), (8, -74), (-8, -74)], "alloy", "nose", level=4, layer="hull")
    for x in (-7.6, -3.8, .6, 4.4):
        m.paint([(x, -77.5), (x + 3, -77.5), (x + 2.8, -81.5), (x + .4, -81.5)], "alloy", "nose", level=0, layer="hull")
    m.paint(rect(-3, -72, 3, -66), "alloy", "nose", level=1, layer="hull")
    slab(m, rect(-17, -62, 17, 34), -4, 2, "floor", base=1.1, gain=2)
    for side in (-1, 1):
        wall = [(side * 17, -62), (side * 20, -62), (side * 20, 34), (side * 17, 34)]
        slab(m, wall, 0, 17, f"wall{side}", base=3)
        for k, (y0, y1) in enumerate(((-60, -30), (-28, 2), (4, 32))):
            if (side, k) == (1, 2):
                continue
            x0, x1, x2 = side * 20, side * 30, side * 37
            tilt = 3 if (side, k) == (-1, 1) else 0
            m.face([(x0, y0, 17), (x1, y0 + tilt, 21), (x1, y1 + tilt, 21), (x0, y1, 17)], "alloy", f"door{side}{k}", base=3.4, gain=5)
            m.face([(x1, y0 + tilt, 21), (x2, y0 + tilt, 16), (x2, y1 + tilt, 16), (x1, y1 + tilt, 21)], "alloy", f"door{side}{k}", base=2.7, gain=5)
            m.paint(rect(min(x0, x2), (y0 + y1) / 2, max(x0, x2), (y0 + y1) / 2 + 1), "alloy", f"door{side}{k}", shift=-1, layer="hull")
    for y in range(-54, 34, 12):
        bar(m, (-17, y), (17, y), 2, 2, 3, f"frame{y}", 2.2)
    drum(m, -2, -44, -14, 2, 9, "cargo", "mylar", 1.6)
    m.paint(rect(-12, -31, 8, -28), "alloy", "cargo", level=1, layer="hull")
    slab(m, [(-11, -4), (6, -6), (9, 10), (-9, 13)], 2, 9, "crate", base=2.2)
    for k, (dx, y) in enumerate(((-13, 35), (-6, 38), (3, 36), (11, 40), (16, 35))):
        bar(m, (dx, 32), (dx + (-1) ** k * 1.5, y + 3), 1.8, 4, 2, f"torn{k}", 2.4)
    m.wing([(18, -40, 34, 0, 5), (26, -14, 34, 0, 5), (62, 26, 40, 0, 3), (68, 36, 44, 0, 2)], "alloy", "wing", crest=.3, mirror=False, base=3.1, gain=5)
    m.faces = [f if f.part != "wingR" else type(f)(f.points * [-1, 1, 1], f.ramp, "wingL", **{k: getattr(f, k) for k in ("base", "gain", "layer", "weight")}) for f in m.faces]
    m.paint([(-18, -42), (-27, -16), (-63, 25), (-69, 36), (-65, 37), (-60, 29), (-26, -8), (-18, -30)], "alloy", "wingL", level=1, layer="hull")
    m.paint([(-24, 24), (-64, 34), (-64, 35.4), (-24, 25.6)], "alloy", "wingL", shift=-1.4, layer="hull")
    m.paint(rect(-44, 24, -43, 42), "alloy", "wingL", shift=-1.4, layer="hull")
    m.wing([(18, -40, 20, 0, 5), (26, -14, 12, 0, 5), (33, -5, 4, 0, 4)], "alloy", "stump", crest=.3, mirror=False, base=2.8, gain=5)
    for y, long_ in ((-8, 8), (0, 12), (8, 7)):
        bar(m, (28, y), (30 + long_, y + 3), 1.6, 1, 2, f"spar{y}", 2.2)
    tail = Model()
    tail.loft([(48, 0, 0, 19, 19), (60, 0, 0, 20, 20), (78, 0, 0, 19, 20), (84, 0, 0, 16, 15)], "alloy", "aft", profile=body, base=3.3, gain=5)
    for side in (-1, 1):
        tail.loft([(50, side * 15, 10, 3, 4), (58, side * 16, 10, 7, 9), (76, side * 16, 10, 7, 9), (82, side * 16, 10, 5, 6)], "alloy", f"pod{side}", profile=body, base=3.7, gain=5)
    for x, z in ((-9, 2), (9, 2), (0, 14)):
        tail.loft([(82, x, z, 4, 4), (90, x, z, 7, 7), (94, x, z, 7.6, 7.6)], "alloy", f"bell{x}", profile=ROUND, base=2, gain=6)
    tail.fin(54, 84, 0, 19, 26, "alloy", "fin", sweep=12, thick=1.6, mirror=False, base=4, gain=3)
    for k, x in enumerate((-15, -8, 1, 9, 15)):
        bar(tail, (x, 50), (x + (k % 2) * 2 - 1, 43 - k % 3 * 2), 1.8, 6, 2, f"end{k}", 2.4)
    turn = spin(-9)[:2, :2]
    for f in tail.faces:
        p = f.points.copy()
        p[:, :2] = (p[:, :2] - [0, 60]) @ turn.T + [7, 71]
        f.points = p
    m.faces += tail.faces
    return m


def quay():
    """The berth she never left: a long lattice pier, its rails, a control house, three clamps of which one still holds."""
    m = Model()
    for x in (0, 22):
        bar(m, (x, -160), (x + (3 if x else 0), 150), 5, 0, 6, f"chord{x}", 3)
    y, k = -156, 0
    for long_ in (26, 26, 18, 30, 26, 22, 34, 26, 26, 30, 24):
        if k not in (4, 9):
            bar(m, (1, y), (22, y + (long_ if k % 2 else 0)), 2.6, 1, 3, f"lace{k}", 2.2)
        if k not in (4, 7):
            bar(m, (1, y + long_), (22, y + (0 if k % 2 else long_)), 2.6, 1, 3, f"brace{k}", 2.2)
        y, k = y + long_, k + 1
    slab(m, [(-6, -76), (30, -76), (30, -34), (20, -28), (-6, -28)], 4, 17, "house", base=3.2, inset=.06)
    slab(m, rect(0, -68, 18, -46), 17, 22, "roof", base=3.5)
    m.paint(rect(-7, -40, 24, -36), "alloy", "house", level=0, layer="hull")
    m.paint(rect(21, -72, 26, -40), "mylar", "house", level=1, layer="hull")
    slab(m, ngon(9, -57, 6, 10), 22, 27, "dish", base=3.6, inset=-.15)
    for name, y0, reach, drop, wide in (("a", -118, 40, -8, 8), ("b", 6, 62, 6, 9), ("c", 92, 30, 24, 8)):
        slab(m, rect(-4, y0 - 9, 26, y0 + 9), 5, 12, "root" + name, base=2.8)
        elbow = (-reach * .55, y0 + drop)
        bar(m, (0, y0), elbow, wide, 8, 7, "arm" + name, 3.2)
        slab(m, ngon(*elbow, wide * .8, 8), 8, 18, "joint" + name, base=2.4)
        bar(m, elbow, (-reach, y0 + drop * .3 - 3), wide * .75, 9, 6, "fore" + name, 3.4)
        tip = (-reach, y0 + drop * .3 - 3)
        slab(m, [(tip[0] - 9, tip[1] - 12), (tip[0] - 4, tip[1] - 13), (tip[0] + 2, tip[1] - 3), (tip[0] + 2, tip[1] + 4), (tip[0] - 4, tip[1] + 13), (tip[0] - 9, tip[1] + 11), (tip[0] - 3, tip[1])], 9, 15, "jaw" + name, base=2.9)
    slab(m, [(-3, 142), (26, 146), (24, 158), (12, 154), (4, 164), (-2, 156)], 0, 5, "torn", base=2.2)
    drum(m, 34, -20, 24, 2, 8, "tank", "alloy", 2.6)
    drum(m, 35, 30, 66, 2, 7, "tank2", "mylar", 1.2)
    return m


def skeleton():
    """A ship begun and never finished, lying in her slip: keel, frames fined to a bow, plates hung on one side only."""
    m = Model()
    bar(m, (0, -128), (0, 118), 7, -8, 7, "keel", 3)
    beamy = lambda y: 47 * np.clip(1 - ((y - 20) / 152) ** 2, 0, 1) ** .72 if y < 20 else 47 - (y - 20) * .06
    ys = [-116, -102, -87, -71, -54, -37, -19, 0, 18, 37, 55, 74, 92, 110]
    for n, y in enumerate(ys):
        w = float(beamy(y))
        for side in (-1, 1):
            if (n, side) in ((5, 1), (6, 1), (11, -1)):
                continue
            gone = .5 if (n, side) in ((4, 1), (7, 1), (12, -1)) else 1
            ts = np.linspace(0, gone, 7)
            at = lambda t: (side * w * np.sin(t * 1.5), y - 4 * t, -6 + 30 * (1 - np.cos(t * 1.4)))
            for t0, t1 in zip(ts, ts[1:]):
                (x0, y0, z0), (x1, y1, z1) = at(t0), at(t1)
                m.face([(x0, y0 - 2.1, z0 + 2), (x1, y1 - 2.1, z1 + 2), (x1, y1 + 2.1, z1 + 2), (x0, y0 + 2.1, z0 + 2)], "alloy", f"rib{n}", base=3.2, gain=5)
                m.face([(x0, y0 + 2.1, z0 - 2), (x1, y1 + 2.1, z1 - 2), (x1, y1 + 2.1, z1 + 2), (x0, y0 + 2.1, z0 + 2)], "alloy", f"rib{n}", base=1.4, gain=3)
    rim = lambda y, side: (side * float(beamy(y)) * .998, y - 4, 19)
    for side in (-1, 1):
        for a, b in zip(range(-124, 112, 12), range(-112, 124, 12)):
            if side == 1 and -52 < a < 6 or side == -1 and 60 < a < 86:
                continue
            p, q = rim(a, side), rim(b, side)
            m.face([(p[0] - 1.8, p[1], p[2]), (q[0] - 1.8, q[1], q[2]), (q[0] + 1.8, q[1], q[2]), (p[0] + 1.8, p[1], p[2])], "alloy", f"rail{side}", base=3.7, gain=4)
    for n, (y0, y1, t0, t1) in enumerate(((-116, -88, .3, 1), (-87, -55, .52, 1), (-87, -72, .2, .5), (-54, -20, .66, 1), (-18, 17, .4, .72), (38, 54, .6, 1))):
        side = -1
        at = lambda t, y: (side * float(beamy(y)) * np.sin(t * 1.5), y - 4 * t, -4 + 30 * (1 - np.cos(t * 1.4)))
        m.face([at(t0, y0), at(t1, y0), at(t1, y1), at(t0, y1)], "alloy", f"plate{n}", base=2.7, gain=5)
    for y, x in ((-116, 1), (-102, 1)):
        at = lambda t, y: (float(beamy(y)) * np.sin(t * 1.5), y - 4 * t, -4 + 30 * (1 - np.cos(t * 1.4)))
        m.face([at(.2, y), at(1, y), at(1, y + 14), at(.2, y + 14)], "alloy", f"bow{y}", base=2.4, gain=5)
    slab(m, [(-6, -136), (0, -142), (6, -136), (9, -118), (-9, -118)], -6, 20, "stem", base=3.4)
    slab(m, rect(-15, 62, 15, 100), -4, 10, "engine", base=2.2)
    for x in (-7, 7):
        drum(m, x, 66, 122, 6, 7, f"shaft{x}", "alloy", 2.8)
    m.paint(rect(-16, 78, 16, 82), "mylar", "engine", level=1, layer="hull")
    return m


def gate(radius=126):
    """The docking ring, thirty yards thick, a third of it shot away."""
    m = Model()
    n, gone = 28, {3, 4, 5, 6, 17, 18, 19}
    for i in range(n):
        if i in gone:
            continue
        a, b = 2 * np.pi * i / n, 2 * np.pi * (i + 1) / n
        point = lambda t, r: (np.cos(t) * r, np.sin(t) * r)
        ragged = i + 1 in gone or i - 1 in gone
        outer, inner = radius, radius - (15 if ragged else 21)
        plan = [point(a, inner), point(b, inner), point(b, outer), point(a, outer)]
        slab(m, plan, -9, 7, f"seg{i}", base=2.8 if i % 2 else 3.2)
        mid = [point(a + .03, inner + 6), point(b - .03, inner + 6), point(b - .03, outer - 5), point(a + .03, outer - 5)]
        slab(m, mid, 7, 10 if i % 3 else 14, f"hatch{i}", base=3.3 if i % 3 else 2.7, ramp="alloy" if i % 7 else "mylar", gain=4)
        if i % 4 == 1:
            slab(m, [point(a + .02, outer), point(b - .02, outer), point(b - .05, outer + 9), point(a + .05, outer + 9)], -5, 4, f"dock{i}", base=2.6)
    for t, far in ((.35 + np.pi, .86), (.35 + np.pi / 2, .3), (.35 - np.pi / 2, .5)):
        c, s = np.cos(t), np.sin(t)
        bar(m, (c * (radius - 20), s * (radius - 20)), (c * radius * (1 - far), s * radius * (1 - far)), 7, -4, 6, f"spoke{t:.1f}", 2.8)
    return m


def hub():
    """The living quarters: four drums end to end, wings folded broken over them."""
    m = Model()
    for k, (y0, y1, r) in enumerate(((-84, -44, 16), (-42, -2, 20), (2, 36, 20), (40, 72, 14))):
        drum(m, 0, y0, y1, 0, r, f"drum{k}", base=2.4)
        for y in np.arange(y0 + 9, y1 - 4, 10):
            m.paint(rect(-22, y, 22, y + 1.2), "alloy", f"drum{k}", shift=-1.2, layer="hull")
        m.paint(rect(-9, y0 + 6, -2, y0 + 15), "mylar", f"drum{k}", level=1 + k % 2, layer="hull")
        m.slab(ngon(0, (y0 + y1) / 2, r * .3, 8), r * .8, r + 3, "alloy", f"port{k}", base=1.6, gain=5)
    slab(m, ngon(0, 0, 8, 10), -12, 12, "neck", base=1.6)
    sail(m, 20, 74, -38, -10, 6, "wing_a", .2, 4)
    sail(m, 20, 62, 8, 36, 4, "wing_b", .42, 9)
    sail(m, -66, -20, 0, 28, 6, "wing_c", .34, 12)
    drum(m, -30, -60, -30, 2, 9, "pod", "mylar", 1.4)
    bar(m, (-24, -46), (-12, -46), 4, 0, 4, "arm", 2)
    slab(m, [(-14, 70), (4, 74), (12, 82), (-6, 88)], 0, 3, "tear", base=2)
    return m


def hoop(m, r, wide, thick, turn, ramp, part, gone=(), n=48, base=2.4, tick=4):
    """One graduated ring of the instrument, turned to its own plane."""
    turn = np.asarray(turn)
    point = lambda k, reach, z: turn @ np.array([np.cos(2 * np.pi * k / n) * reach, np.sin(2 * np.pi * k / n) * reach, z])
    for k in range(n):
        if k in gone:
            continue
        a, b, inner, z = k, k + 1, r - wide, thick / 2
        for low in (z, -z):
            m.face([point(a, inner, low), point(b, inner, low), point(b, r, low), point(a, r, low)], ramp, part, base=base, gain=5)
        for reach in (inner, r):
            m.face([point(a, reach, -z), point(b, reach, -z), point(b, reach, z), point(a, reach, z)], ramp, part, base=base - .3, gain=5)
        if k % tick == 0:
            for low in (z + .3, -z - .3):
                m.face([point(a + .3, inner + 1, low), point(a + .7, inner + 1, low), point(a + .7, r - 1, low), point(a + .3, r - 1, low)], "chrome", part + "tick", base=3.6, gain=3, weight=1.4)


def atlas(r=62):
    """The Atlas: the globe every storm was drawn on, brass lands on dark glass, hung in rings that have stopped. One side is stove in; the zero meridian is still lit."""
    m = Model()
    tilt = spin(-24, 16, 58)
    at = lambda lat, lon, reach: tilt @ np.array([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)]) * reach
    seen = tilt.T @ np.array([0, np.sin(.314), np.cos(.314)])
    face = np.arctan2(seen[1], seen[0])
    rows, cols = 48, 96
    lats, lons = np.linspace(-np.pi / 2, np.pi / 2, rows + 1), np.linspace(0, 2 * np.pi, cols + 1)
    high = lambda u, v: fleece(np.array([u * 5]), np.array([v * 4]), 17, 5, 5)[0] * .62 + fleece(np.array([u * 13]), np.array([v * 9]), 18, 13, 10)[0] * .38
    for i in range(rows):
        for j in range(cols):
            a, b, c, d = lats[i], lats[i + 1], lons[j], lons[j + 1]
            mid = at((a + b) / 2, (c + d) / 2, 1)
            hole = np.arccos(np.clip(mid @ np.array([.62, .42, .66]), -1, 1)) + .16 * np.sin(j * 2.1 + i * 1.3)
            if hole < .42:
                continue
            land = high(j / cols, i / rows) > .53
            m.face([at(a, c, r), at(a, d, r), at(b, d, r), at(b, c, r)], "mylar" if land else "vapour", "land" if land else "glass", base=(.9 if land else 1.1) - (.7 if hole < .5 else 0), gain=1.5 if land else 4)
    m.faces += [f for f in ball(r * .8)]
    line = lambda pts, wide, ramp_, part, **kw: [m.face([at(p[0] - wide[0], p[1] - wide[1], r + .7), at(q[0] - wide[0], q[1] - wide[1], r + .7), at(q[0] + wide[0], q[1] + wide[1], r + .7), at(p[0] + wide[0], p[1] + wide[1], r + .7)], ramp_, part, **kw) for p, q in zip(pts, pts[1:])]
    for lat in (-.9, -.45, 0, .45, .9):
        line([(lat, t) for t in face + np.linspace(-1.5, 1.5, 30)], (.013, 0), "chrome", "graticule", base=2.4, gain=2, weight=.9)
    for lon in face + np.array([-1.3, -.85, .05, .5, .95]):
        line([(t, lon) for t in np.linspace(-1.3, 1.3, 24)], (0, .013), "chrome", "graticule", base=2.4, gain=2, weight=.9)
    line([(t, face - .4) for t in np.linspace(-1.5, 1.5, 30)], (0, .016), "chrome", "zero", base=6, gain=0, layer="glow", weight=3)
    for end in (-1, 1):
        a, b = at(end * np.pi / 2, 0, r), at(end * np.pi / 2, 0, r + 34)
        side = np.array([2.6, 0, 0])
        m.face([a - side, a + side, b + side, b - side], "mylar", "axis", base=1.6, gain=3)
    hoop(m, r + 17, 9, 5, tilt @ spin(np.degrees(face) + 62) @ spin(0, 90, 0), "mylar", "meridian", base=1.1, tick=2)
    hoop(m, r + 32, 10, 5, tilt, "chrome", "equator", {5, 6, 7, 8, 9}, base=2.6)
    hoop(m, r + 50, 11, 6, tilt @ spin(20, 24, 0), "mylar", "zodiac", {25, 26, 27, 28, 29, 30, 31, 39}, n=56, base=1, tick=2)
    return m


def ball(r, n=14):
    m = Model()
    p = lambda i, j: (r * np.cos(np.pi * i / n - np.pi / 2) * np.cos(2 * np.pi * j / n), r * np.cos(np.pi * i / n - np.pi / 2) * np.sin(2 * np.pi * j / n), r * np.sin(np.pi * i / n - np.pi / 2))
    for i in range(n):
        for j in range(n):
            m.face([p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], "chrome", "core", base=.6, gain=1.4)
    return m.faces
