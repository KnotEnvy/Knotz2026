"""An orbital gun platform: one long truss through a docking ring, radiators spread above it, tanks slung below.
It is large and calm on purpose so that its turrets, and whatever they fire, stay the brightest things on it."""
import numpy as np

import forge
from forge import Model, ngon, rect

from craft import navy, zero

SIZE = (185, 91)
DECK = 8.0
CENTRE = (92.5, 45.5 + DECK * zero.SIN)
MID = (92, 45)
RING = (0, 6)
MOUNTS = {"mix": [(-70, 2), (70, 2)], "shard": [(-36, 18), (36, 18)], "void": [(0, -14), (0, 26)]}
PIECES = [[(0, 0), (66, 0), (72, 24), (64, 38), (73, 55), (61, 70), (67, 91), (0, 91)],
          [(66, 0), (116, 0), (110, 20), (121, 37), (111, 52), (122, 68), (115, 91), (67, 91), (61, 70), (73, 55), (64, 38), (72, 24)],
          [(116, 0), (185, 0), (185, 91), (115, 91), (122, 68), (111, 52), (121, 37), (110, 20)]]


def deep(y):
    return y / zero.COS


def box(m, x0, y0, x1, y1, z0, z1, part, **kw):
    kw.setdefault("inset", .18)
    m.slab(rect(x0, deep(y0), x1, deep(y1)), z0, z1, "chrome", part, **kw)


def pad(m, x, y, radius, part, z=DECK, **kw):
    kw.setdefault("base", 2.7)
    kw.setdefault("gain", 3.4)
    m.slab(ngon(x, deep(y), radius, 8, turn=22.5), 2, z, "chrome", part, inset=.16, **kw)


def capsule(m, x, y0, y1, r, part):
    sections = [(deep(y), x, 4, w, h) for y, w, h in
                ((y0, r * .45, r * .4), (y0 + r * .55, r, r), (y1 - r * .55, r, r), (y1, r * .45, r * .4))]
    profile = [(np.cos(a), np.sin(a)) for a in np.linspace(0, 2 * np.pi, 10, endpoint=False)]
    m.loft(sections, "chrome", part, profile=profile, base=2.5, gain=3.6)


def ring(m, cx, cy, outer, inner, segments=24):
    steps = [(outer, 1.5), (outer - 2.6, 7), (inner + 2.4, 7), (inner, 2)]
    for n in range(segments):
        a0, a1 = 2 * np.pi * n / segments, 2 * np.pi * (n + 1) / segments
        for (r0, z0), (r1, z1) in zip(steps, steps[1:]):
            m.face([(cx + np.cos(a) * r, deep(cy) + np.sin(a) * r, z) for a, r, z in
                    ((a0, r0, z0), (a1, r0, z0), (a1, r1, z1), (a0, r1, z1))], "chrome", "ring", base=2.8, gain=3.8)


def model(*_):
    m = Model()
    for side in (-1, 1):
        x0, x1 = sorted((side * 33, side * 62))
        box(m, x0, -35, x1, -9, 0, 1, "radiator", inset=.02, base=1.9, gain=1.6)
        for x in (side * 40, side * 55):
            box(m, x - 1, -10, x + 1, -2, 1, 2.5, "strut", base=2.4)
        capsule(m, side * 53, 8, 32, 5.2, "tank")
        capsule(m, side * 64.5, 12, 32, 4.6, "tank")
        box(m, *sorted((side * 48, side * 69))[:1], 18, sorted((side * 48, side * 69))[1], 21, 6, 8.5, "strap", base=2.2)
        x0, x1 = sorted((side * 76, side * 87))
        box(m, x0, -3, x1, 7, 1, 6, "cap", base=2.4)
    for y in (-3.5, 7.5):
        box(m, -80, y - 1.4, 80, y + 1.4, 1, 4, "rail", base=2.6)
    ring(m, *RING, 24.5, 14.5)
    for x, y in ((-11.5, -5.5), (11.5, -5.5), (-11.5, 17.5), (11.5, 17.5)):
        a = np.arctan2(y - RING[1], x - RING[0])
        side = np.array([-np.sin(a), np.cos(a)]) * 1.7
        out = np.array([np.cos(a), np.sin(a)])
        ends = [np.array(RING) + out * d for d in (6, 16)]
        m.slab([(p[0], deep(p[1])) for p in (ends[0] - side, ends[1] - side, ends[1] + side, ends[0] + side)],
               2, 4.5, "chrome", "spoke", inset=.1, base=2.5, gain=3)
    pad(m, *RING, 8.5, "hub", z=DECK + 2, base=3.0)
    for x, y in MOUNTS["mix"]:
        pad(m, x, y, 11.5, "pod")
    for x, y in MOUNTS["shard"]:
        box(m, x - 3, 8, x + 3, y, 1, 5, "pylon", base=2.3)
        pad(m, x, y, 10.5, "pod")
    for x, y in MOUNTS["void"]:
        pad(m, x, y, 9.5, "pod", z=DECK + 1)
    # one dish to port, a sensor block to starboard
    box(m, -24.5, -24, -22.5, -6, 2, 4, "strut", base=2.4)
    m.slab(ngon(-23.5, deep(-28), 8, 12, ry=6.4), 3, 6, "chrome", "dish", inset=.12, base=3.0, gain=3.6)
    m.paint(ngon(-23, deep(-27.4), 5.4, 12, ry=4.2), "chrome", "dish", level=2)
    box(m, 22, -24, 24, -6, 2, 4, "strut", base=2.4)
    box(m, 17, -32, 29, -23, 2, 7, "sensor", base=2.6)
    box(m, 29, -29, 32, -26, 2, 5, "sensor", base=2.2)
    return m


def at(dx, dy):
    return MID[0] + dx, MID[1] + dy


def plating(r):
    """Ribs on the radiators, braces through the truss and a few seams: two quiet values, never speckle."""
    for side in (-1, 1):
        x0, x1 = sorted((side * 33, side * 62))
        for dy in range(-31, -10, 4):
            zero.line(r, at(x0 + 2, dy), at(x1 - 2, dy), "1", only="solid")
            zero.line(r, at(x0 + 2, dy + 1), at(x1 - 2, dy + 1), "3", only="solid")
        for dx in (x0 + 1, (x0 + x1) // 2, x1 - 1):
            zero.line(r, at(dx, -34), at(dx, -10), "3", only="solid")
        zero.line(r, at(x0 + 1, -34), at(x1 - 2, -34), "4", only="solid")
        for x in range(25, 76, 10):
            a, b = sorted((side * x, side * (x + 10)))
            if not (side * x > 0 and 55 <= x < 66):
                zero.line(r, at(a, -2), at(b, 6), "3")
                zero.line(r, at(a, 6), at(b, -2), "2")
        for tank, y0, y1 in ((53, 13, 28), (64, 17, 28)):
            for dy in (y0, y1):
                zero.line(r, at(side * tank - 4, dy), at(side * tank + 4, dy), "1", only="solid")
    for n in range(8):
        a = 2 * np.pi * (n + .5) / 8
        p = [at(round(RING[0] + np.cos(a) * d), round(RING[1] + np.sin(a) * d)) for d in (16, 22)]
        zero.line(r, *p, "1", only="solid")
    zero.line(r, at(-23, -28), at(-18, -33), "4")
    zero.paint(r, *at(-18, -34), "5")
    zero.disc(r, at(*RING), 4.4, "0", inner=-1)
    zero.disc(r, at(*RING), 5.6, lambda t, d: "4" if t > .2 else "2", inner=4.4)
    for dx, dy in MOUNTS["mix"] + MOUNTS["shard"] + MOUNTS["void"]:
        zero.disc(r, at(dx, dy), 6.6, lambda t, d: "1" if t > -.3 else "3", inner=5.4)


def lights(r, k, dead=()):
    ring_lights = [(round(np.cos(a) * 20.5), round(6 + np.sin(a) * 20.5)) for a in np.radians([-55, -15, 25, 55, 125, 155, 195, 235])]
    for n, (dx, dy) in enumerate(ring_lights):
        on = (n - k * 2) % 8 < 2
        zero.paint(r, *at(dx, dy), ("G" if on else "a") if n not in dead else "0", "glow")
    core = ["aba", "bgb", "aba"] if k % 2 == 0 else ["bgb", "gGg", "bgb"]
    zero.centred(r, at(*RING), core, layer="glow")
    for side in (-1, 1):
        zero.paint(r, *at(side * 87, 2), "V" if (k + (side > 0) * 2) % 4 == 0 else "n", "glow")
        for n in range(3):
            zero.paint(r, *at(side * (79 + n * 3), -1), "v" if n == k % 3 else "n", "glow")
    zero.line(r, at(29, -28), at(32, -36), "3")
    zero.paint(r, *at(32, -37), "V" if k < 2 else "m", "glow")
    for dx in (19, 23, 27):
        zero.paint(r, *at(dx, -27), "g" if (dx // 4 + k) % 3 == 0 else "a", "glow")


def breach(r, centre, radius, seed):
    """A hole punched in the plate: black inside, a lit torn lip on the far edge, scorch dragged outwards."""
    rng = np.random.default_rng(seed)
    cx, cy = centre
    wobble = rng.uniform(.65, 1.35, 9)
    h, w = r.ramp.shape
    for y in range(max(0, cy - radius * 2), min(h, cy + radius * 2 + 1)):
        for x in range(max(0, cx - radius * 2), min(w, cx + radius * 2 + 1)):
            if not navy.solid(r, x, y):
                continue
            a = np.arctan2(y - cy, x - cx)
            edge = radius * wobble[int((a + np.pi) / (2 * np.pi) * 9) % 9]
            d = np.hypot(x - cx, y - cy)
            if d <= edge:
                zero.paint(r, x, y, "0" if d < edge - 1 or x + y < cx + cy else "4", "damage")
            elif d <= edge + 1.6:
                zero.shade(r, x, y, -2)
    for _ in range(4):
        a = rng.uniform(0, 2 * np.pi)
        zero.line(r, (round(cx + np.cos(a) * radius), round(cy + np.sin(a) * radius)),
                  (round(cx + np.cos(a) * radius * 2.4), round(cy + np.sin(a) * radius * 2.4)), "1", "damage", "solid")


def vent(r, x, y, dx, dy, k, length=11):
    """Gas bleeding from a ruptured tank: a straight thinning jet, because nothing out here bends it."""
    for n in range(length):
        if (n - k * 2) % 6 < 3 or n < 3:
            px, py = x + dx * n, y + dy * n
            zero.paint(r, round(px), round(py), "5" if n < 4 else "4" if n < 7 else "3", "glow")
            if 2 < n < 7:
                zero.paint(r, round(px + dy), round(py - dx), "3", "glow")


def frame(state, k):
    m = model()
    r = forge.render(m, SIZE, centre=CENTRE, clean=False)
    navy.tidy(r, 2)
    zero.reflect(r, 0 if state != "level" else k * 3, parts=("radiator", "ring", "tank", "pod", "hub", "dish"))
    zero.rim(r)
    plating(r)
    if state == "level":
        lights(r, k)
        return r
    lights(r, k, dead=(1, 2, 5))
    for n, (dx, dy, size) in enumerate(((-47, -22, 6), (-55, -30, 3), (55, 18, 5), (13, -6, 4), (-13, 22, 3), (48, -16, 4), (-72, 14, 3), (30, 3, 3))):
        breach(r, at(dx, dy), size, 30 + n)
    for n, (dx, dy) in enumerate(((-44, -20), (15, -4), (54, 20), (32, 4))):
        if (n + k) % 3 != 0 or state == "wreck":
            zero.arc(r, at(dx, dy), 7 * k + n, 6)
    if state == "damaged":
        vent(r, *at(58, 16), 1, .45, k)
        vent(r, *at(-60, 28), -.5, 1, k + 1, 9)
    return r


def frames():
    out = [frame("level", k) for k in range(4)] + [frame("damaged", k) for k in range(3)]
    broken = frame("wreck", 1)
    for y, x in zip(*np.nonzero(broken.layer == "glow")):
        if broken.ramp[y, x] in ("aurora", "nebula"):
            zero.paint(broken, x, y, "1")
    for n, dx in enumerate((-30, -22, 25, 31)):
        zero.arc(broken, at(dx, 2 + n % 2 * 4), 60 + n, 7)
    return out + [zero.torn(broken, p, 41 + n) for n, p in enumerate(PIECES)]
