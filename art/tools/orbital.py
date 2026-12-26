"""What is left in orbit: dead satellites, torn wings, tanks, and a station picked down to its ribs. One hard light, black where it does not reach."""
import numpy as np

from cloud import fleece
from forge import Model, ngon, rect, spin
from harbour import beam

ROUND = [(np.cos(a), np.sin(a)) for a in np.arange(12) * np.pi / 6]


def slab(m, plan, z0, z1, part, ramp="chrome", base=2.8, gain=5.5, **kw):
    m.slab(plan, z0, z1, ramp, part, base=base, gain=gain, **kw)


def bar(m, a, b, wide, z, tall, part="bar", base=2.0, ramp="chrome"):
    beam(m, a, b, wide, z, tall, ramp, part, base=base, gain=5)


def drum(m, x, y0, y1, z, r, part, ramp="chrome", base=3.0, caps=.7):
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
    m.paint(rect(-6, -2, 6, 0), "chrome", "body", level=1, layer="hull")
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


def rib(kind="whole", seed=1):
    """One frame of the station's hull reaching in from the edge of the sky, with the longeron it springs from. Tiles every 62."""
    m = Model()
    rng = np.random.default_rng(seed)
    slab(m, rect(-46, -31, -36, 31), -12, -2, "longeron", base=2.5)
    m.paint(rect(-46, -9, -36, -7), "chrome", "longeron", shift=-1, layer="hull")
    m.paint(rect(-46, 17, -36, 19), "chrome", "longeron", shift=-1, layer="hull")
    reach = {"whole": 1.0, "short": .58, "plated": .92}[kind]
    turns = np.linspace(0, reach, 9)
    at = lambda t: (-42 + 92 * np.sin(t * 1.35), 5 * np.sin(t * 2.2), -6 + 44 * (1 - np.cos(t * 1.7)))
    for a, b in zip(turns, turns[1:]):
        (x0, y0, z0), (x1, y1, z1) = at(a), at(b)
        wide = 9.5 - 5 * a
        top = [(x0, y0 - wide, z0 + 6), (x1, y1 - wide * .96, z1 + 6), (x1, y1 + wide * .96, z1 + 6), (x0, y0 + wide, z0 + 6)]
        m.face(top, "chrome", "crest", base=3.1, gain=5)
        m.face([(x0, y0 + wide, z0), (x1, y1 + wide * .96, z1), top[2], top[3]], "chrome", "web", base=1.4, gain=4)
        m.face([(x0, y0 - wide, z0), (x1, y1 - wide * .96, z1), top[1], top[0]], "chrome", "web", base=2.6, gain=4)
        if a > .1:
            m.paint(ngon((x0 + x1) / 2, (y0 + y1) / 2, wide * .42, 6), "chrome", "crest", level=1, layer="hull")
    x, y, z = at(reach)
    for k in range(3):
        bar(m, (x - 1, y - 3 + k * 3), (x + rng.uniform(3, 8), y - 4 + k * 3.6), 1.6, z + 2, 2, "stub", 2.4)
    if kind == "plated":
        for t0, t1, y0, y1 in ((0, .42, 2, 33), (0, .26, -32, -2), (.42, .62, 4, 24)):
            (x0, _, z0), (x1, _, z1) = at(t0), at(t1)
            m.face([(x0, y0, z0 + 2), (x1, y0 + 1, z1 + 2), (x1 - 3, y1 - 4, z1 + 2), (x0, y1, z0 + 2)], "chrome", f"plate{t0}{y0}", base=2.5, gain=5)
            m.paint(rect(x0, (y0 + y1) / 2, x1, (y0 + y1) / 2 + 1), "chrome", f"plate{t0}{y0}", shift=-1, layer="hull")
    if kind == "short":
        slab(m, [(-38, 4), (-12, 6), (-16, 27), (-38, 31)], -2, 2, "loose", base=2.5)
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
        slab(m, mid, 7, 10 if i % 3 else 14, f"hatch{i}", base=3.3 if i % 3 else 2.7, ramp="chrome" if i % 7 else "mylar", gain=4)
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
            m.paint(rect(-22, y, 22, y + 1.2), "chrome", f"drum{k}", shift=-1.2, layer="hull")
        m.paint(rect(-9, y0 + 6, -2, y0 + 15), "mylar", f"drum{k}", level=1 + k % 2, layer="hull")
        m.slab(ngon(0, (y0 + y1) / 2, r * .3, 8), r * .8, r + 3, "chrome", f"port{k}", base=1.6, gain=5)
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
