"""The shield and the reflector, worn on the aircraft: the shield lights the edges that meet the weather, the reflector
the flanks, each with places for a glint to run. Struck, the plating throws a knot of light and a few shards."""
import numpy as np

from craft import kestrel, manta, wraith
from craft.airframe import frames
from palette import rgb
from sculpt import Palette, Sheet
from sculpt.finish import shift
from spray import EIGHT, Plate

PAL = Palette("fleet", "effects")
SOURCES = {"kestrel": kestrel, "manta": manta, "wraith": wraith}
SHIELD = [("aqua", n) for n in range(5)]
MIRROR = [("violet", n) for n in range(5)]
STEPS = 6
SWEEP = 8


def paint(img, mask, ink):
    img[mask] = (*rgb(*ink), 255)


def spans(mask, least):
    """Only the runs of a row of edge pixels that are long enough to carry a second line."""
    out = np.zeros_like(mask)
    for y in range(mask.shape[0]):
        xs = np.nonzero(mask[y])[0]
        for run in np.split(xs, np.nonzero(np.diff(xs) > 1)[0] + 1):
            if len(run) >= least:
                out[y, run] = True
    return out


def bow(a):
    """Edges of the forward part that face up the screen, and the plating under them."""
    rows = np.nonzero(a.any(1))[0]
    fore = np.arange(a.shape[0])[:, None] < rows[0] + (rows[-1] - rows[0]) * .7
    edge = a & ~shift(a, 0, 1, False) & fore
    return edge, shift(edge, 0, 1, False) & a & ~edge


def broken(mask, seed):
    """The same line with pieces missing, for a guard that is nearly spent."""
    rng = np.random.default_rng(seed)
    ys, xs = np.nonzero(mask)
    keep = np.zeros_like(mask)
    order = np.argsort(xs * 97 + ys)
    at = 0
    while at < len(order):
        n = int(rng.integers(2, 5))
        keep[ys[order[at:at + n]], xs[order[at:at + n]]] = True
        at += n + int(rng.integers(2, 4))
    return keep


def guard(a, seed):
    """The shield at rest, nearly spent and struck."""
    edge, inner = bow(a)
    lit = edge & ~shift(a, 1, 0, False)
    rest, worn, flash = (np.zeros((*a.shape, 4), np.uint8) for _ in range(3))
    paint(rest, spans(inner, 3), SHIELD[1])
    paint(rest, edge, SHIELD[2])
    paint(rest, spans(edge, 2), SHIELD[3])
    paint(rest, lit, SHIELD[4])
    keep = broken(edge, seed)
    paint(worn, edge & keep, SHIELD[2])
    paint(worn, lit & keep, SHIELD[3])
    paint(flash, shift(inner, 0, 1, False) & a & ~inner & ~edge, SHIELD[2])
    paint(flash, inner, SHIELD[3])
    paint(flash, edge, SHIELD[4])
    return [rest, worn, flash], edge


def sheen(a):
    """The reflector: a bright band crossing the plating from the light's side, a thin one after it, and the whole skin lit at once."""
    inside = a & shift(a, 0, 1, False) & shift(a, 0, -1, False) & shift(a, 1, 0, False) & shift(a, -1, 0, False)
    ys, xs = np.nonzero(a)
    y, x = np.mgrid[:a.shape[0], :a.shape[1]]
    d = x + y
    low, high = (xs + ys).min(), (xs + ys).max()
    out = []
    for k in range(SWEEP):
        at = low + (high - low) * (k + .5) / SWEEP
        img = np.zeros((*a.shape, 4), np.uint8)
        paint(img, inside & (np.abs(d - at + 7) < 1), MIRROR[2])
        paint(img, inside & (np.abs(d - at) < 2.5), MIRROR[3])
        paint(img, inside & (np.abs(d - at) < 1), MIRROR[4])
        paint(img, a & ~inside & (np.abs(d - at) < 2.5), MIRROR[4])
        out.append(img)
    flash = np.zeros((*a.shape, 4), np.uint8)
    rim = inside & ~(shift(inside, 0, 1, False) & shift(inside, 0, -1, False) & shift(inside, 1, 0, False) & shift(inside, -1, 0, False))
    paint(flash, inside & (np.abs(d - (low + high) / 2) < 2.5), MIRROR[3])
    paint(flash, rim, MIRROR[3])
    paint(flash, a & ~inside, MIRROR[4])
    return out + [flash], a & ~inside & (~shift(a, 1, 0, False) | ~shift(a, -1, 0, False))


def stations(edge, side=0):
    """Six places along a line of edge for the glint to stand in turn: across the bow, or down one flank and the other."""
    ys, xs = np.nonzero(edge)
    if not len(xs):
        return [(0, 0)] * STEPS
    if side:
        middle = (xs.min() + xs.max()) / 2
        out = []
        for half, outer in ((xs < middle, np.min), (xs >= middle, np.max)):
            rows = np.unique(ys[half])
            for k in range(STEPS // 2):
                y = rows[int((k + .5) * len(rows) / (STEPS // 2))]
                out.append((int(outer(xs[half & (ys == y)])), int(y)))
        return out
    cols = np.unique(xs)
    out = []
    for k in range(STEPS):
        x = cols[int((k + .5) * len(cols) / STEPS)]
        out.append((int(x), int(ys[xs == x].min())))
    return out


def worn(ship, kind):
    m = SOURCES[ship].sculpt()
    sheet = Sheet("aircraft", f"{ship}_{kind}", m.w, m.h, PAL)
    for n, f in enumerate(frames(m, rolls=())):
        images, edge = guard(f.alpha, 5 + n) if kind == "shield" else sheen(f.alpha)
        places = stations(edge, kind != "shield")
        for image in images:
            index = sheet.frame({"glow": image}, 60)
            for k, (x, y) in enumerate(places):
                sheet.point(f"g{k}", x, y, frame=index)
    return sheet


def glint():
    rows = {"shield": SHIELD, "mirror": MIRROR}
    sheet = Sheet("fx", "ward_glint", 7, 7, PAL)
    for inks in rows.values():
        for size in (0, 1, 2):
            img = np.zeros((7, 7, 4), np.uint8)
            reach = (1, 3, 2)[size]
            for d in range(1, reach + 1):
                for x, y in ((3 - d, 3), (3 + d, 3), (3, 3 - d), (3, 3 + d)):
                    img[y, x] = (*rgb(*inks[4 if d == 1 and size == 1 else 3 if d < reach else 2]), 255)
            if size == 1:
                for x, y in ((2, 2), (4, 4), (2, 4), (4, 2)):
                    img[y, x] = (*rgb(*inks[2]), 255)
            img[3, 3] = (*rgb(*inks[4]), 255)
            sheet.frame({"glow": img}, 70)
    sheet.tag("shield", 0, 2)
    sheet.tag("mirror", 3, 5)
    return sheet


def struck(inks, plates, size=61, radius=16.5):
    """Eight headings of five frames: a knot where the shot met the plating, a piece of the guard lit round it, spikes, then shards going out."""
    out = []
    for k in range(8):
        a = k * np.pi / 4
        ux, uy = np.sin(a), -np.cos(a)
        rng = np.random.default_rng(31 + k)
        turn = lambda t: (ux * np.cos(t) - uy * np.sin(t), uy * np.cos(t) + ux * np.sin(t))
        spikes = [(0, 1), (rng.uniform(.5, .8), .68), (-rng.uniform(.5, .8), .62)]
        bits = [(rng.uniform(-.95, .95), rng.uniform(.8, 1.3)) for _ in range(5)]
        for f in range(5):
            p = Plate(size, size)
            r, t = np.hypot(p.x, p.y), np.arctan2(p.y, p.x)
            off = (t - np.arctan2(uy, ux) + np.pi) % (2 * np.pi) - np.pi
            ring = radius - 1.5 + f * 1.3
            if f < 3:
                wide = (.62, .95, 1.15)[f]
                if plates:
                    cell = np.round(off / .5) * .5
                    flat = r * np.cos(off - cell)
                    guard = (np.abs(flat - ring) < 1.5 - f * .3) & (np.abs(cell) < wide) & (np.abs(off - cell) < .2)
                else:
                    guard = (np.abs(r - ring) < 1.6 - f * .35) & (np.abs(off) < wide)
                if f:
                    guard &= np.sin(off * 9 + k) > -.55 + f * .25
                p.paint(guard, inks[2 if f == 2 else 3])
                if f < 2:
                    p.paint(guard & (np.abs((flat if plates else r) - ring) < .7), inks[4])
            for lean, share in spikes:
                dx, dy = turn(lean)
                reach = (8, 12, 14, 15, 15)[f] * share
                start = (0, 1.5, 6, 10, 13)[f] * share
                if reach - start > 1 and f < 4:
                    p.line((dx * (radius + start), dy * (radius + start)), (dx * (radius + reach), dy * (radius + reach)), (1.3, 1.0, .8, .6)[f], inks[(4, 4, 3, 2)[f]], .3)
            if f < 2:
                p.dot(ux * radius, uy * radius, 4.6 - f * 1.3, inks[3])
                p.dot(ux * radius, uy * radius, 3.2 - f * 1.2, inks[4])
            if f >= 2:
                for lean, speed in bits:
                    dx, dy = turn(lean)
                    away = radius + (f - 1) * 3.4 * speed
                    p.dot(dx * away, dy * away, (1.25, .95, .7)[f - 2], inks[(3, 2, 1)[f - 2]])
            out.append(p.image())
    return out


def build():
    sheets = [worn(ship, kind) for ship in SOURCES for kind in ("shield", "mirror")] + [glint()]
    for name, inks, plates in (("shield", SHIELD, False), ("reflector", MIRROR, True)):
        sheet = Sheet("fx", f"{name}_hit", 61, 61, PAL)
        for image in struck(inks, plates):
            sheet.frame({"glow": image}, [33, 40, 50, 60, 70][len(sheet.frames) % 5])
        for k, tag in enumerate(EIGHT):
            sheet.tag(tag, k * 5, k * 5 + 4)
        sheets.append(sheet)
    return sheets
