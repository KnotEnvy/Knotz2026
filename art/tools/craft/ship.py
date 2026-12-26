"""The big hulls' shared structure and wear: flared sides, raised forecastle, funnels, superstructure, deck plating and rain."""
import numpy as np

import forge
from craft import monsoon, navy


def _ring(deckline):
    side = list(deckline)
    return side + [(-x, y) for x, y in side[:0:-1]]


DECKS = ("deck", "fcsl")
OUTBOARD = ("", "side", "belt", "keel", "fcsl_wall")


def hull(m, deckline, Y, deck, flare, bow_back, stern_back=1.0, knuckle=False, plate=3.0):
    """A flared hull under a flat deck; deckline runs from the stem down the starboard side, in pixels from mid-ship."""
    top = [(x, Y(y)) for x, y in deckline]

    def water(scale):
        out = [(x * scale, y) for x, y in top]
        out[0] = (0, out[0][1] + bow_back)
        out[-1] = (out[-1][0], out[-1][1] - stern_back)
        return out

    rows = [[(*p, -2.0) for p in _ring(water(flare * .97))], [(*p, 1.0) for p in _ring(water(flare))], [(*p, deck) for p in _ring(top)]]
    skins = [("keel", 1.0, 2), ("side", 2.7, 3.6)]
    if knuckle:
        rows.insert(2, [(*p, deck * .62) for p in _ring(water(1 + (flare - 1) * .3))])
        skins = [("keel", 1.0, 2), ("belt", 1.9, 3.6), ("side", 3.3, 3.6)]
    n = len(rows[0])
    for i in range(n):
        j = (i + 1) % n
        for (part, base, gain), low, high in zip(skins, rows, rows[1:]):
            m.face([low[i], low[j], high[j], high[i]], "gunmetal", part, base=base, gain=gain, layer="hull")
    for (ax, ay), (bx, by) in zip(top, top[1:]):
        m.face([(ax, ay, deck), (bx, by, deck), (-bx, by, deck), (-ax, ay, deck)], "gunmetal", "deck", base=plate, gain=2.4, layer="deck")


def forecastle(m, deckline, Y, deck, high, aft, plate=3.2):
    """The deck stepped up from the stem to aft, so the break throws a shadow across the waist."""
    points = [p for p in deckline if p[1] < aft]
    (ax, ay), (bx, by) = points[-1], deckline[len(points)]
    points.append((ax + (bx - ax) * (aft - ay) / (by - ay), aft))
    top = [(x, Y(y)) for x, y in points]
    ring = top + [(-x, y) for x, y in top[:0:-1]]
    for i in range(len(ring)):
        a, b = ring[i], ring[(i + 1) % len(ring)]
        m.face([(*a, deck), (*b, deck), (*b, high), (*a, high)], "gunmetal", "fcsl_wall", base=2.6, gain=3.8, layer="hull")
    for (ax, ay), (bx, by) in zip(top, top[1:]):
        m.face([(ax, ay, high), (bx, by, high), (-bx, by, high), (-ax, ay, high)], "gunmetal", "fcsl", base=plate, gain=2.4, layer="deck")


def sponson(m, cx, y, radius, low, high, plate):
    """A round gun platform jutting out over a hull too fine to seat the gun."""
    ring = forge.ngon(cx, y, radius, 16)
    for i in range(len(ring)):
        a, b = ring[i], ring[(i + 1) % len(ring)]
        m.face([(*a, low), (*b, low), (*b, high), (*a, high)], "gunmetal", "belt", base=2.6, gain=3.8, layer="hull")
    m.face([(*p, high) for p in ring], "gunmetal", "fcsl", base=plate, gain=2.4, layer="deck")


def dress(r, mid, planked, plates, glints):
    """The weather deck: plate in quiet tones, planking between the rows in planked, a pale sheer edge and wet glints.
    All positions are pixels from mid-ship."""
    mx, my = mid
    bare = lambda x, y: navy.solid(r, x, y) and r.layer[y, x] == "deck" and r.part[y, x] in DECKS
    outboard = lambda x, y: not navy.solid(r, x, y) or r.part[y, x] in OUTBOARD
    for x0, y0, x1, y1, tone in plates:
        for y in range(my + y0, my + y1 + 1):
            for x in range(mx + x0, mx + x1 + 1):
                if bare(x, y):
                    monsoon.shade(r, x, y, -1 if y == my + y1 or x == mx + x1 else tone, 1)
    for y0, y1 in planked:
        for y in range(my + y0, my + y1 + 1):
            for x in range(r.ramp.shape[1]):
                if (x - mx) % 4 == 2 and (y + 5 * x) % 13 > 1 and bare(x, y):
                    monsoon.shade(r, x, y, -1, 1)
    edge = [(x, y) for y in range(r.ramp.shape[0]) for x in range(r.ramp.shape[1]) if bare(x, y)]
    for x, y in edge:
        if outboard(x - 1, y) or outboard(x, y - 1):
            r.level[y, x] = 5 if (y + x) % 17 else 6
        elif outboard(x + 1, y) or outboard(x, y + 1):
            r.level[y, x] = 3
    for x, y in glints:
        for n, level in enumerate((4, 5, 4)):
            if bare(mx + x + n, my + y - n):
                r.level[my + y - n, mx + x + n] = level


def _tube(m, cx, y0, y1, z0, z1, rx0, ry0, rx1, ry1, ramp, part, n=12, cap=True, **kw):
    """A leaning elliptical stack: ring at (y0, z0) to ring at (y1, z1)."""
    a = np.arange(n) * 2 * np.pi / n
    low = np.stack([cx + np.cos(a) * rx0, y0 + np.sin(a) * ry0, np.full(n, z0)], 1)
    top = np.stack([cx + np.cos(a) * rx1, y1 + np.sin(a) * ry1, np.full(n, z1)], 1)
    for i in range(n):
        j = (i + 1) % n
        m.face([low[i], low[j], top[j], top[i]], ramp, part, **kw)
    if cap:
        m.face(top, ramp, part, **kw)


def funnel(m, cx, y, rx, ry, z0, z1, rake=2.0, band=True):
    height = z1 - z0
    at = lambda t: (y + rake * t, z0 + height * t, rx * (1 - .1 * t), ry * (1 - .1 * t))
    spans = [(0, .5, "gunmetal", 3.6), (.5, .74, "amber", 1.9), (.74, 1, "gunmetal", 1.9)] if band else [(0, .7, "gunmetal", 3.6), (.7, 1, "gunmetal", 1.9)]
    for n, (a, b, ramp, base) in enumerate(spans):
        ya, za, xa, da = at(a)
        yb, zb, xb, db = at(b)
        _tube(m, cx, ya, yb, za, zb, xa, da, xb, db, ramp, f"funnel{n}", cap=b == 1, base=base, gain=3.4, layer="super")


def turned(model, degrees):
    a = np.radians(degrees)
    spin = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
    for f in model.faces:
        f.points = f.points @ spin.T


def weather(r, on, deckline, deck, streaks, rust):
    """Rain running down the flanks, rust weeping under the scuppers and short glints on the wet plate."""
    half = lambda dy: np.interp(dy, [p[1] for p in deckline], [p[0] for p in deckline])
    for dy in streaks:
        for s in (1, -1):
            x, y = on(s * (half(dy) + 1.2), dy + (3 if s < 0 else 0), deck - 1)
            monsoon.streak(r, (x, y), (x, y + 3), 1 if s < 0 else -1)
            x, y = on(s * (half(dy) - 3.2), dy - 5, deck)
            monsoon.streak(r, (x, y), (x - 1, y + 2), 1)
    for n, dy in enumerate(rust):
        s = 1 if n % 2 else -1
        x, y = on(s * (half(dy) + 1), dy, deck - 2)
        monsoon.line(r, (x, y), (x, y + 3), "ok.k")


def stack(r, at, wide=13, long=7, body=5):
    """A raked funnel drawn whole: iron lip, black throat, then its south face with the hazard band. at is the lip's centre."""
    x0, y0 = at
    rx, ry = (wide - 1) / 2, (long - 1) / 2
    for dy in range(body, -1, -1):
        for x in range(int(x0 - rx), int(x0 + rx) + 1):
            for y in range(int(y0 - ry) + dy, int(y0 + ry) + dy + 1):
                if np.hypot((x - x0) / (rx + .3), (y - y0 - dy) / (ry + .3)) <= 1:
                    t = (x - x0) / rx
                    if dy in (2, 3):
                        monsoon.paint(r, x, y, "O" if t < .35 else "o", "super")
                    else:
                        monsoon.paint(r, x, y, "4" if t < -.55 else "3" if t < .2 else "2" if t < .75 else "1", "super")
    for y in range(int(y0 - ry), int(y0 + ry) + 1):
        for x in range(int(x0 - rx), int(x0 + rx) + 1):
            d = np.hypot((x - x0) / (rx + .3), (y - y0) / (ry + .3))
            lit = (x - x0) / rx + (y - y0) / ry < 0
            if d <= .62:
                monsoon.paint(r, x, y, "0", "super")
            elif d <= .8:
                monsoon.paint(r, x, y, "0" if lit else "2", "super")
            elif d <= 1:
                monsoon.paint(r, x, y, "5" if lit else "2", "super")
    for x in range(int(x0 - rx * .5), int(x0 + rx * .5) + 1, 3):
        monsoon.paint(r, x, y0, "1", "super")


def radar(r, hub, degrees, half):
    """A turning lattice aerial seen from above: a slatted bar on a hub, throwing its shadow down and right."""
    x0, y0 = hub
    a = np.radians(degrees)
    dx, dy = np.cos(a), np.sin(a) * .85
    cells = {}
    for t in np.linspace(-half, half, int(half * 8)):
        for side in (-1, 0, 1):
            p = (int(round(x0 + dx * t - dy * side)), int(round(y0 + dy * t + dx * side)))
            cells[p] = min(cells.get(p, (9, 0)), (side, int(round(t))))
    for x, y in cells:
        if (x + 2, y + 2) not in cells and navy.solid(r, x + 2, y + 2):
            monsoon.paint(r, x + 2, y + 2, "1", "super")
    for (x, y), (side, n) in cells.items():
        upper = (x, y - 1) not in cells
        lower = (x, y + 1) not in cells
        key = "6" if upper else "4" if lower else ("2" if n % 3 == 0 else "5")
        monsoon.paint(r, x, y, key, "super")
    monsoon.stamp(r, (x0 - 1, y0 - 1), ["553", "421", "211"], layer="super")


def tier(r, cx, top, half, depth, face, level=4, chamfer=3, cast=True):
    """One storey of superstructure drawn crisp: lit front lip, shaded right edge, a south face and the shadow it throws.
    top is the row of its front edge; half is its half width; face is how many rows of its south wall show."""
    def width(y):
        return half - max(0, chamfer - (y - top))

    if cast:
        for y in range(top + 3, top + depth + face + 3):
            for x in range(cx - half, cx + half + 4):
                inside = y < top + depth + face and x <= cx + width(min(y, top + depth - 1))
                if not inside and x > cx - half + 2 and navy.solid(r, x, y) and r.layer[y, x] != "glow":
                    monsoon.shade(r, x, y, -2 if y < top + depth + face + 1 else -1, 1)
    for y in range(top, top + depth):
        w = width(y)
        for x in range(cx - w, cx + w + 1):
            edge = 1 if y == top or x == cx - w or width(y - 1) < abs(x - cx) else -1 if x == cx + w else 0
            monsoon.paint(r, x, y, str(level + edge), "super")
    w = width(top + depth - 1)
    for n in range(face):
        for x in range(cx - w, cx + w + 1):
            t = (x - cx) / max(w, 1)
            step = level - (1 if t < -.45 else 2) - (1 if n == face - 1 and face > 1 else 0) - (1 if t > .9 else 0)
            monsoon.paint(r, x, top + depth + n, str(max(0, step)), "super")


def screen(r, cx, y, half, lit=(1, 3, 4)):
    """A band of bridge windows: black glazing with a few dim lamps behind it."""
    for x in range(cx - half, cx + half + 1):
        monsoon.paint(r, x, y, "0", "super")
        if (x - cx + half) % lit[1] < 2 and (x - cx + half) % lit[2] != 1:
            monsoon.paint(r, x, y, "o" if (x - cx + half) % lit[1] == 0 else "O", "glow")


def lens(r, at, big=True):
    """A searchlight drum with a white-hot face."""
    x, y = at
    monsoon.disc(r, (x, y), 3.3 if big else 2.4, lambda t, d: "5" if t > .3 else "3" if t > -.5 else "1", layer="super")
    monsoon.disc(r, (x, y), 1.9 if big else 1.2, lambda t, d: "W" if t > -.2 else "w", layer="glow")
