"""THE CROWN's end: the eye's glass goes out in thick wedges that break into lengths, the band's glass comes off in thick torn lengths,
and slivers of both to throw across the sea."""
import numpy as np

from sculpt import Sheet
from spray import Plate

SIZE = 231
GLASS = [("lamp", n) for n in range(4)] + [("orchid", 4)]
GOLD = [("amber", n) for n in range(5)]


def stroke(p, a, b, wide, tip):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = np.clip(((p.x - a[0]) * dx + (p.y - a[1]) * dy) / (dx * dx + dy * dy + 1e-6), 0, 1)
    return np.hypot(p.x - a[0] - t * dx, p.y - a[1] - t * dy) < wide + (tip - wide) * t


def chunk(p, radius, thick, at, half, f):
    """A length of the band's glass: thick in the middle, torn thin at the ends, gold on its outer edge while it is whole."""
    r, t = np.hypot(p.x, p.y), np.arctan2(p.y, p.x)
    off = (t - at + np.pi) % (2 * np.pi) - np.pi
    along = np.clip(np.abs(off) / half, 0, 1)
    wide = thick * (1 - along ** 2 * .75) / 2 * (1 + .25 * np.sin(off * 23 + at * 7))
    body = (along < 1) & (np.abs(r - radius) < wide)
    p.paint((along < 1) & (np.abs(r - radius) < wide + 1.1), GLASS[1])
    p.paint(body, GLASS[3] if f < 3 else GLASS[2])
    p.paint(body & (r > radius + wide * .2), GLASS[2] if f < 3 else GLASS[1])
    if f < 3:
        p.paint(body & (r > radius + wide * .55), GOLD[3 - f // 2])
        p.paint(body & (np.abs(r - radius + wide * .35) < .7) & (along < .7), GLASS[4])


def wedge(p, a, start, end, root, tip, f):
    """A spike of glass with a lit face and a shaded one."""
    ux, uy = np.cos(a), np.sin(a)
    a0, a1 = (ux * start, uy * start), (ux * end, uy * end)
    body = stroke(p, a0, a1, root, tip)
    if f < 3:
        p.paint(stroke(p, a0, a1, root + 1.2, tip + 1), GLASS[1])
    side = (p.x * -uy + p.y * ux) * (1 if -uy - ux > 0 else -1)
    p.paint(body, GLASS[2] if f < 4 else GLASS[1])
    p.paint(body & (side > 0), GLASS[3] if f < 3 else GLASS[2])
    if f < 2:
        p.paint(body & (np.abs(side) < root * .22), GLASS[4])


def burst():
    rng = np.random.default_rng(73)
    wedges = [(n / 5 * 2 * np.pi + .5 + rng.uniform(-.34, .34), rng.uniform(46, 92), rng.uniform(5, 8.5)) for n in range(5)]
    band = [(n / 4 * 2 * np.pi + 1.1 + rng.uniform(-.4, .4), rng.uniform(.3, .55), rng.uniform(40, 54), rng.uniform(7, 13)) for n in range(4)]
    cracks = [rng.uniform(0, 2 * np.pi) for _ in range(5)]
    out = []
    for f in range(6):
        p = Plate(SIZE, SIZE)
        for n, (at, half, radius, speed) in enumerate(band):
            if f < 5 and not (f == 4 and n % 2):
                chunk(p, radius + speed * f, (9, 8.5, 7, 5, 3.5)[f], at + .05 * f * (1 if n % 2 else -1), half * (1 - f * .15), f)
        for n, (a, reach, wide) in enumerate(wedges):
            lengths = ([(0, .42)], [(0, 1)], [(.22, .58), (.68, 1.04)], [(.55, .8), (.9, 1.12)], [(.95, 1.18)], [(1.12, 1.2)])[f]
            scale = (1.2, 1, .8, .6, .42, .3)[f]
            for a0, a1 in lengths:
                if f == 5 and n % 2:
                    continue
                wedge(p, a, reach * a0, reach * a1, wide * scale * (1 - a0 * .5), wide * scale * (.12 if f < 2 else .35) * (1 - a1 * .3), f)
        if f < 2:
            p.paint(np.hypot(p.x, p.y) < 17 - f * 5, GLASS[3])
            p.paint(np.hypot(p.x, p.y) < 14 - f * 5, GLASS[4])
            for a in cracks[:5 - f * 2]:
                gap = stroke(p, (np.cos(a) * 3, np.sin(a) * 3), (np.cos(a) * 19, np.sin(a) * 19), .5, 2.6)
                p.clear(gap & (np.hypot(p.x, p.y) < 18))
        if f in (2, 3):
            for a in cracks:
                far = 22 + f * 10 + 7 * np.sin(a * 5)
                p.dot(np.cos(a + .4) * far, np.sin(a + .4) * far, 2.3 - (f - 2) * .7, GOLD[4 - (f - 2)])
        out.append(p.image())
    return out


SLIVERS = [((-6, 1), (5, -2), (1, 3)), ((-5, -2), (6, 0), (-1, 2.5)), ((-4, 0), (0, -2.2), (4.5, .5), (0, 1.8)), ((-3, -1.5), (3.5, -.5), (-.5, 2)),
           ((-5, .5), (4, -1.2), (2, 1.6)), ((-3, -1), (3, -1), (2, 1), (-2, 1.4))]


def inside(p, pts):
    hit = np.ones(p.x.shape, bool)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        hit &= (x1 - x0) * (p.y - y0) - (y1 - y0) * (p.x - x0) >= 0
    return hit


def sliver(shape, turn, inks, flash):
    c, s = np.cos(turn), np.sin(turn)
    pts = [((x * c - y * s) * 1.25, (x * s + y * c) * 1.25) for x, y in shape]
    if sum((x1 - x0) * (y1 + y0) for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1])) > 0:
        pts = pts[::-1]
    p = Plate(15, 15)
    body = inside(p, pts)
    p.paint(body, inks[4] if flash else inks[2])
    if not flash:
        p.paint(body & (p.x + p.y < -.6), inks[3])
        p.paint(body & (p.x + p.y > 1.6), inks[1])
    return p.image()


def build(pal):
    sheet = Sheet("bosses", "crown_burst", SIZE, SIZE, pal)
    for image, ms in zip(burst(), (50, 70, 80, 90, 100, 110)):
        sheet.frame({"glow": image}, ms)
    sheet.tag("break", 0, 5)
    shards = Sheet("bosses", "crown_shard", 15, 15, pal)
    for n, shape in enumerate(SLIVERS):
        for k in range(4):
            shards.frame({"glow": sliver(shape, n * 1.1 + k * np.pi / 4 * (1 if n % 2 else -1), GOLD if n == 5 else GLASS, k == 2)}, 70)
        shards.tag("abcdef"[n], n * 4, n * 4 + 3)
    return [sheet, shards]
