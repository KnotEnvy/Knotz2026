"""The parts both flying foundries are built from: ducted lift rotors, the crucible and its melt, chimney mouths,
soot, rails, lamps and the gun mounts, in model geometry and hand pixels."""
import numpy as np

from forge import LEAN, ngon, rect

from craft import navy, skyforge as sky

LEVELS = 4


def down(s, z):
    """Model y that lands s pixels below the pivot at height z."""
    return (s + z * np.sin(LEAN)) / np.cos(LEAN)


def plan(points, z):
    """Outline drawn in screen offsets from the pivot, laid flat at height z."""
    return [(x, down(s, z)) for x, s in points]


def mirrored(points):
    return [points, [(-x, s) for x, s in points][::-1]]


def well(r, x0, y0):
    """The hoist well under a hatch, which is what a shot-out bay leaves behind."""
    for y in range(y0, y0 + 20):
        for x in range(x0, x0 + 24):
            sky.paint(r, x, y, "c" if x in (x0 + 5, x0 + 18) else "b" if (y - y0) % 6 == 2 else "a")


def lay(r, over, x, y):
    """Set another frame onto this one, its centre pivot at (x, y): the wrecked fittings a broken hull still carries."""
    h, w = over.ramp.shape
    x0, y0 = x - (w >> 1), y - (h >> 1)
    for j, i in zip(*np.nonzero(over.ramp != "")):
        r.ramp[y0 + j, x0 + i], r.level[y0 + j, x0 + i], r.layer[y0 + j, x0 + i] = over.ramp[j, i], over.level[j, i], over.layer[j, i]


def tube(m, centre, outer, inner, z0, z1, ramp, part, n=20, squash=1.0, **kw):
    """A round wall with a flat lip, open at the top."""
    cx, cy = centre
    ring = lambda r, z: [(cx + np.cos(a) * r, cy + np.sin(a) * r * squash, z) for a in np.arange(n) * 2 * np.pi / n]
    lo_out, hi_out, lo_in, hi_in = ring(outer, z0), ring(outer, z1), ring(inner, z0), ring(inner, z1)
    for i in range(n):
        j = (i + 1) % n
        m.face([lo_out[i], lo_out[j], hi_out[j], hi_out[i]], ramp, part, **kw)
        m.face([hi_out[i], hi_out[j], hi_in[j], hi_in[i]], ramp, part, **kw)
        m.face([lo_in[i], lo_in[j], hi_in[j], hi_in[i]], ramp, part, **kw)


def stack(m, centre, radius, z0, z1, part):
    """A chimney: enamel drum with an iron collar and a black lip."""
    cx, cy = centre
    m.slab(ngon(cx, cy, radius + 1.2, 12), z0, z0 + 2.6, "smoke", part + "foot", inset=.08, base=2.2, gain=3)
    m.slab(ngon(cx, cy, radius, 12), z0, z1 - 4.0, "enamel", part, inset=.04, base=3.4, gain=4.8)
    m.slab(ngon(cx, cy, radius + .7, 12), z1 - 4.0, z1 - 2.6, "smoke", part + "band", base=2.6, gain=3.4)
    tube(m, centre, radius, radius - 2.0, z1 - 2.6, z1, "smoke", part + "lip", n=16, base=2.2, gain=3.6)


def mouth(r, at, radius, heat=2):
    """The sooted throat of a chimney, with the fire far down it."""
    cx, cy = at
    sky.disc(r, at, radius, sky.lit("a", "a", "a", "a"))
    sky.disc(r, (cx, cy + 1), radius - 1.4, lambda dx, dy, d: "N" if dy > -.2 else "M", layer="glow")
    if heat > 1:
        for dx, dy, k in ((-1, 1, "O"), (0, 1, "P"), (1, 1, "O"), (0, 2, "O")):
            sky.paint(r, cx + dx, cy + dy, k, "glow")


def rotor(r, at, radius, phase, stopped=False):
    """Four broad ivory blades turning in a dark well, with a smear trailing each one."""
    cx, cy = at
    sky.disc(r, at, radius + .3, lambda dx, dy, d: "a" if sky.towards(dx, dy) > .2 and d > radius - 2.4 else "b")
    for y in range(int(cy - radius), int(cy + radius) + 1):
        for x in range(int(cx - radius), int(cx + radius) + 1):
            dx, dy = x - cx, y - cy
            d = float(np.hypot(dx, dy))
            if d > radius - .6 or d < 2.6:
                continue
            angle = np.degrees(np.arctan2(dy, dx))
            off = (angle - phase) % 90.0
            off = off - 90 if off > 45 else off
            half = 15 + 6 * min(1, d / radius)
            if abs(off) < half:
                facing = sky.towards(np.cos(np.radians(angle)), np.sin(np.radians(angle)))
                k = "4" if off < -half * .35 else "3" if off < half * .45 else "2"
                if stopped:
                    k = {"4": "e", "3": "d", "2": "c"}[k]
                elif facing > .5 and k == "4":
                    k = "5"
                elif facing < -.6:
                    k = {"4": "3", "3": "2", "2": "1"}[k]
                sky.paint(r, x, y, k)
            elif not stopped and half <= off < half + 17 and d > radius * .45:
                sky.paint(r, x, y, "c")
    sky.disc(r, at, 3.4, sky.lit("b", "b", "a", "a"))
    sky.disc(r, at, 2.4, sky.lit("5", "4", "2", "1"))
    sky.paint(r, cx, cy, "a")


def melt(r, at, rx, ry, phase, spill=False):
    """Molten metal: dark rafts of crust drifting on orange, brightest along the cracks."""
    cx, cy = at
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            dx, dy = x - cx, y - cy
            d = np.hypot(dx / rx, dy / ry)
            if d > 1:
                continue
            a = phase * np.pi / 2
            wave = (np.sin((dx * .72 + dy * .31) + np.cos(a) * 1.6) + np.sin((dy * .86 - dx * .27) + np.sin(a) * 1.6)
                    + .5 * np.sin((dx + dy) * .42 - a))
            if d > .86:
                k = "N"
            elif wave > 1.35:
                k = "N" if wave > 1.75 else "O"
            elif wave < -1.2:
                k = "R" if wave < -1.8 else "Q"
            else:
                k = "P"
            if spill:
                k = {"O": "P", "P": "Q", "N": "O"}.get(k, k)
            sky.paint(r, x, y, k, "glow")
    for x in range(int(cx - rx), int(cx + rx) + 1):
        for y in range(int(cy - ry) - 1, int(cy)):
            if r.layer[y, x] == "glow" and r.layer[y - 1, x] != "glow":
                sky.paint(r, x, y, "M", "glow")


def shade(r, at, rx, ry=None, by=2):
    """A hand-placed cast shadow: the planes under it drop two steps."""
    cx, cy = at
    ry = ry or rx
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if navy.solid(r, x, y) and r.layer[y, x] == "hull" and r.ramp[y, x] == "enamel" and np.hypot((x - cx) / rx, (y - cy) / ry) <= 1:
                r.level[y, x] = max(1, r.level[y, x] - by)


SOOT = {"l": 1, "m": 2}


def soot(r, at, rows):
    """Smoke staining on the ivory: l drops one step, m two."""
    x0, y0 = at
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            x, y = x0 + dx, y0 + dy
            if ch in SOOT and navy.solid(r, x, y) and r.layer[y, x] == "hull" and r.ramp[y, x] == "enamel":
                r.level[y, x] = max(1, r.level[y, x] - SOOT[ch])


STREAK = ["..lllll..",
          ".llmmmll.",
          ".lmmmmml.",
          "..lmmml..",
          "..llmml..",
          "...lml...",
          "...ll.l..",
          "....l....",
          "...l....."]


def plate(r, x0, y0, x1, y1, dark="2", light="5"):
    """A raised hatch or panel: lit on top and left, a shadow line under and right."""
    sky.run(r, (x0, y0), (x1, y0), light)
    sky.run(r, (x0, y0), (x0, y1), light)
    sky.run(r, (x0 + 1, y1), (x1, y1), dark)
    sky.run(r, (x1, y0 + 1), (x1, y1), dark)


def grille(r, at, w, slats, glow=False):
    """A sooted vent: black slots with an ivory sill, optionally lit from inside."""
    x, y = at
    for n in range(slats):
        sky.run(r, (x, y + n * 2), (x + w - 1, y + n * 2), "a")
        sky.run(r, (x, y + n * 2 + 1), (x + w - 1, y + n * 2 + 1), "c")
        if glow:
            for dx in range(1, w - 1):
                sky.paint(r, x + dx, y + n * 2, "O" if dx % 3 == 1 else "N", "glow")
    sky.run(r, (x, y + slats * 2), (x + w - 1, y + slats * 2), "4")


def windows(r, y, xs, lit="P", edge="O"):
    for x in xs:
        if navy.solid(r, x, y) and navy.solid(r, x + 1, y):
            sky.paint(r, x, y, lit, "glow")
            sky.paint(r, x + 1, y, edge, "glow")
            sky.paint(r, x, y - 1, "a")
            sky.paint(r, x + 1, y - 1, "a")


def lamp(r, x, y, on):
    sky.paint(r, x, y, "R" if on else "N", "glow")
    sky.paint(r, x + 1, y, "P" if on else "M", "glow")


def rail(r, a, b, pitch=3):
    """Walkway stanchions: a dot of shadow and a dot of light, never a solid line."""
    for x, y in navy.line(a, b)[::pitch]:
        if navy.solid(r, x, y):
            sky.paint(r, x, y, "5")
            if navy.solid(r, x, y + 1):
                sky.paint(r, x, y + 1, "1")


def seat(r, at, radius=9.5):
    """A gun mount: ivory collar, iron race, bolts and the pivot the turret drops onto."""
    cx, cy = at
    sky.disc(r, (cx + 1, cy + 1), radius, sky.lit("1", "1", "1", "1"), only="solid")
    sky.disc(r, at, radius, sky.lit("5", "4", "3", "2"))
    sky.disc(r, at, radius - 2.2, sky.lit("a", "b", "c", "d"))
    sky.disc(r, at, radius - 3.6, sky.lit("c", "c", "b", "b"))
    for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        sky.paint(r, cx + dx * int(radius - 3), cy + dy * int(radius - 3), "d")
    sky.disc(r, at, 2.4, sky.lit("e", "d", "c", "b"))
    sky.paint(r, cx, cy, "a")
