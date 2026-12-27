"""The Atlas, modelled: the globe in its stopped rings. One hard light, black where it does not reach."""
import numpy as np

from cloud import fleece
from forge import Model, spin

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
            m.face([at(a, c, r), at(a, d, r), at(b, d, r), at(b, c, r)], "mylar" if land else "vitreous", "land" if land else "glass", base=(.9 if land else 1.1) - (.7 if hole < .5 else 0), gain=1.5 if land else 4)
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
