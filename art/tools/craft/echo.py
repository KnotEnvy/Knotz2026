"""The machine's copies: the player's own airframes, sculpted from the same models, skinned in mirrored steel with the
canopy sealed over and cold light leaking from the seams. Echoes turn through sixteen headings; the Sovereign's escorts
are smaller copies of the wingmen that face the player behind a curved deflector."""
import numpy as np

from craft import escort, kestrel, manta, wraith
from palette import rgb
from sculpt import Palette, Pose, Sheet, develop, layers, rasterise
from sculpt.finish import colour, shift

ORDER = ("airframe", "canopy", "markings", "finish", "glow")
ECHO_SIZE, ECHO_SCALE = 56, .82
MIRROR_SIZE, MIRROR_SCALE = 44, 1.7
PAL = Palette("sector6")
SOURCES = {"kestrel": kestrel, "manta": manta, "wraith": wraith}
DARK = {"metal", "duct", "nozzle", "belly"}
PAINT = {"slate", "red", "ochre", "armour", "fire", "amber", "accent", "jade", "port", "starboard"}
SEAMS = {
    "kestrel": [("fuselage", [(0, -6), (0, 11)]), ("wing", [(8, -5), (14, 8)]), ("wing", [(-8, -5), (-14, 8)])],
    "manta": [("back", [(0, -6), (0, 12)]), ("wing", [(11, -3), (11, 12)]), ("wing", [(-11, -3), (-11, 12)])],
    "wraith": [("fuselage", [(0, -2), (0, 14)]), ("wing", [(5, 1), (16, -7)]), ("wing", [(-5, 1), (-16, -7)])],
}


def reskin(m):
    """Every material becomes mirrored steel; the old livery survives only as darker plates."""
    names = m.material_names()
    m.materials = {n: dict(ramp="chrome", bias=-.45 if n in DARK else -.2 if n in PAINT else .05 if n == "canopy" else .24, lo=1)
                   for n in names}
    m.lines, m.dots = [], []
    for part in m.parts:
        part.glow = False
    return m


def posed(m, scale, heading, size):
    P, N, I, M, names = m.cloud()
    f = rasterise(m, Pose(yaw=heading), size=(size, size), cloud=(P * scale, N, I, M, names))
    return develop(f)


def reflections(f, sweep=0):
    """One broad band of sky over one band of void, fixed to the screen so they slide over the hull as it turns,
    with a single thread of aurora along the bright one."""
    ys, xs = np.nonzero(f.alpha & ~f.glow)
    for x, y in zip(xs, ys):
        d = (x - f.w / 2) + 1.4 * (y - f.h / 2) + sweep
        if f.tone[y, x] < 2:
            continue
        if -9 <= d < -3:
            f.tone[y, x] = min(5, f.tone[y, x] + 1)
        elif 1 <= d < 6:
            f.tone[y, x] = max(1, f.tone[y, x] - 2)
        if f.tone[y, x] >= 3 and -5.4 <= d < -3:
            f.touch[(x, y)] = rgb("aurora", 2) if d < -4.2 else rgb("nebula", 3)


def rim(f):
    """An indigo edge on the dark side keeps the black shadows from dissolving into the sky."""
    h, w = f.alpha.shape
    empty = lambda x, y: not (0 <= x < w and 0 <= y < h) or not f.alpha[y, x]
    for y, x in zip(*np.nonzero(f.alpha)):
        if (empty(x + 1, y) or empty(x, y + 1)) and not (empty(x - 1, y) or empty(x, y - 1)) and f.tone[y, x] <= 2:
            f.touch[(x, y)] = rgb("chrome", 2)


def line(f, a, b):
    n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1))
    return [(int(round(a[0] + (b[0] - a[0]) * t / n)), int(round(a[1] + (b[1] - a[1]) * t / n))) for t in range(n + 1)]


def seams(f, m, scale, runs, pulse=0):
    """Dark grooves with cold light welling up in places."""
    names = [p.name for p in m.parts]
    for part, (start, end) in runs:
        points = []
        for x, y in (start, end):
            z = float(m.height_at(m.part(part), x, y))
            points.append(f.pixel((x * scale, y * scale, z * scale)))
        for n, (x, y) in enumerate(line(f, *points)):
            if not (0 <= x < f.w and 0 <= y < f.h) or f.part[y, x] != names.index(part):
                continue
            lit = (n + pulse) % 7 < 3
            f.glow[y, x] = lit
            f.touch[(x, y)] = rgb("nebula", 3 if (n + pulse) % 7 == 1 else 2) if lit else rgb("chrome", 0)


def seal(f, m, part="canopy"):
    """No cockpit: a blank bright plate where the glass should be, sunk in a black groove, with one narrow cold eye."""
    index = [p.name for p in m.parts].index(part)
    here = f.part == index
    if not here.any():
        return
    ys, xs = np.nonzero(here)
    cx, cy = int(round(xs.mean())), int(round(ys.mean()))
    for x, y in zip(xs, ys):
        f.tone[y, x] = 5 if x <= cx and y <= cy else 4
        f.touch.pop((x, y), None)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            px, py = x + dx, y + dy
            if 0 <= px < f.w and 0 <= py < f.h and f.alpha[py, px] and not here[py, px]:
                f.glow[py, px] = False
                f.touch[(px, py)] = rgb("chrome", 0)
    for x, y in zip(xs, ys):
        if y == cy:
            f.glow[y, x] = True
            f.touch[(x, y)] = rgb("aurora", 3 if x == cx else 2)


def echo(ship):
    source = SOURCES[ship]
    m = reskin(source.sculpt())
    sheet = Sheet("enemies", f"echo_{ship}", ECHO_SIZE, ECHO_SIZE, PAL)
    for k in range(16):
        f = posed(m, ECHO_SCALE, k * 22.5, ECHO_SIZE)
        reflections(f)
        rim(f)
        seal(f, m)
        seams(f, m, ECHO_SCALE, SEAMS[ship])
        sheet.frame(layers(f, PAL, ORDER), 80)
    sheet.tag("dir", 0, 15)
    ghost = source.sculpt()
    ghost.lines, ghost.dots = [], []
    for near in (False, True):
        ghost.materials = {n: glass(n, near) for n in ghost.material_names()}
        for k in range(16):
            f = posed(ghost, ECHO_SCALE, k * 22.5, ECHO_SIZE)
            f.glow[:] = False
            image = colour(f, PAL)
            if near:
                image[f.alpha & (~shift(f.alpha, 1, 0, False) | ~shift(f.alpha, 0, 1, False)), :3] = PAL["nebula3"]
            sheet.frame({"airframe": image}, 80)
    sheet.tag("far", 16, 31)
    sheet.tag("near", 32, 47)
    return sheet


def glass(name, near):
    """An echo before it is steel: the same machine in dark violet glass, dim at first, then modelled and edged with light."""
    if name == "canopy" or name in DARK:
        return dict(ramp="nebula", flat=0)
    if name in PAINT:
        return dict(ramp="nebula", hi=1, lo=0, bias=-.3) if near else dict(ramp="nebula", flat=0)
    return dict(ramp="nebula", hi=2, lo=0, bias=-.7) if near else dict(ramp="nebula", hi=1, lo=0, bias=-.5)


def deflector(f, pulse):
    """A curved mirror plate held ahead of the nose, toward the player."""
    ys, xs = np.nonzero(f.alpha)
    cx, low, half = f.w // 2, ys.max() + 3, max(9, (xs.max() - xs.min()) // 2 - 1)
    for dx in range(-half, half + 1):
        bow = int(round(low + 2 - 5 * (dx / half) ** 2))
        thick = 3 if abs(dx) < half - 1 else 2
        for n in range(thick):
            x, y = cx + dx, bow - n
            if 0 <= x < f.w and 0 <= y < f.h:
                shine = (dx + pulse * 4) % 32 < 3
                step = (1, 3, 5)[n] if thick == 3 else (1, 4)[n]
                f.alpha[y, x] = True
                f.touch[(x, y)] = rgb("chrome", 5 if shine and n else step - (1 if dx > 3 else 0))
        if abs(dx) == half or dx == 0:
            x, y = cx + dx, bow - 1
            if 0 <= x < f.w and 0 <= y < f.h:
                f.glow[y, x] = f.alpha[y, x] = True
                f.touch[(x, y)] = rgb("aurora", 3 if pulse % 4 < 2 else 2)


def mirror(ship):
    name = "escort" if ship == "kestrel" else f"escort_{ship}"
    m = reskin(escort.models()[name])
    body = "fuselage"
    runs = [(body, [(0, -6), (0, 7)])]
    sheet = Sheet("enemies", f"mirror_{ship}", MIRROR_SIZE, MIRROR_SIZE, PAL)
    for k in range(8):
        f = posed(m, MIRROR_SCALE, 180, MIRROR_SIZE)
        reflections(f, 9 * np.sin(k * np.pi / 4))
        rim(f)
        seal(f, m)
        seams(f, m, MIRROR_SCALE, runs, pulse=k)
        deflector(f, k)
        sheet.frame(layers(f, PAL, ORDER), 110)
    sheet.tag("idle", 0, 7)
    return sheet
