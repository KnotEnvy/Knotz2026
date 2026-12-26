"""LEVIATHAN's working parts, each a sheet of its own: the lights that go out, the gun ports of the south gallery, the sea
gate, the Heart it keeps in the basin and the lightning that answers it, a gun tower's ruin, fires and the turning aerial."""
import numpy as np

import forge
from forge import Model

from craft import leviathan, monsoon, navy, ship, stump
from craft.leviathan import PIVOT, TOWERS

PART = "lights"
SIZE = leviathan.SIZE
HEART_SIZE, HEART_MID, RING = (47, 47), (23, 23), 16.4
STORM_SIZE, STORM_MID = (119, 82), (59, 23)
ARC_SIZE, ARC_MID = (129, 57), (64, 28)
GATE_SIZE, GATE_MID = (33, 44), (16, 2)
SHEETS = {
    "lights": (leviathan.SIZE, PIVOT, [100] * 4, [("dim", 0, 0), ("on", 1, 1), ("hurt", 2, 2), ("ruin", 3, 3)]),
    "ports": (leviathan.SIZE, PIVOT, [100] * 10, [("west", 0, 4), ("east", 5, 9)]),
    "wreck": (leviathan.SIZE, (PIVOT[0], PIVOT[1] + int(leviathan.KEEL)), [100] * 30, [("stern", 0, 5), ("north", 6, 11), ("west", 12, 17), ("east", 18, 23), ("bow", 24, 29)]),
    "gate": (GATE_SIZE, GATE_MID, [90] * 6, [("shut", 0, 0), ("hot", 1, 1), ("open", 2, 5)]),
    "heart": (HEART_SIZE, HEART_MID, [100] + [120] * 4 + [100] + [70] * 6, [("deep", 0, 0), ("rise", 1, 4), ("shut", 5, 5), ("open", 6, 11)]),
    "storm": (STORM_SIZE, STORM_MID, [100] * 3, [("glow", 0, 2)]),
    "arc": (ARC_SIZE, ARC_MID, [60] * 8, [("bolt", 0, 7)]),
    "ruin": ((31, 35), (15, 15), [100] * 2, [("ruin", 0, 1)]),
    "fire": ((9, 10), (4, 8), [90] * 6, [("big", 0, 2), ("small", 3, 5)]),
    "radar": ((19, 19), (9, 9), [160] * 8, [("turn", 0, 7)]),
}


def blank(size):
    w, h = size
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.zeros((h, w)), np.full((h, w), "", object))


def model():
    return Model()


def port_bays():
    """Each gun port of the gallery: its five columns, the row its lid hangs from and the row at the water."""
    r = leviathan.lit("intact")
    h, w = r.ramp.shape
    bays = {}
    for sx in range(-162, 113):
        px = PIVOT[0] + sx
        face = [y for y in range(h) if r.part[y, px] in ("side", "keel") and y > PIVOT[1] + 2 and r.layer[y, px] == "hull"]
        if leviathan.is_port(sx, len(face)):
            bays.setdefault((sx + 165) // 11, []).append((px, face[0], face[-1]))
    return [cols for cols in bays.values() if len(cols) == 5]


def gallery_edge(side):
    """Every column of the south face on one side of the gate, clear of the bastions: its top row and its row at the water."""
    r = leviathan.lit("intact")
    h, w = r.ramp.shape
    out = []
    for sx in range(-162, 113):
        px = PIVOT[0] + sx
        face = [y for y in range(h) if r.part[y, px] in ("side", "keel") and y > PIVOT[1] + 2 and r.layer[y, px] == "hull"]
        clear = abs(sx) >= 26 and all(abs(sx - t[0]) >= 15 for t in TOWERS.values() if t[1] > 0) and abs(sx + 72) >= 13
        if sx * side > 0 and clear and len(face) >= 4:
            out.append((px, face[0], face[-1]))
    return out


def ports():
    """The broadside: lids lift, the guns run out over the water, then the whole gallery heats before it speaks."""
    out = []
    for side in (-1, 1):
        for stage in range(5):
            r = blank(SIZE)
            if stage >= 3:
                for px, top, low in gallery_edge(side):
                    monsoon.paint(r, px, top, "o" if stage == 3 else "P" if px % 3 else "p", "glow")
                    monsoon.paint(r, px, top + 1, "k" if stage == 3 else "O", "glow")
                    if stage == 4:
                        monsoon.paint(r, px, low, "o", "glow")
            for cols in port_bays():
                if (cols[2][0] - PIVOT[0]) * side < 0 or abs(cols[2][0] - PIVOT[0] + 72) < 13:
                    continue
                low = cols[2][2]
                reach = (0, 1, 4, 4, 4)[stage]
                for n, (px, top, _) in enumerate(cols):
                    if stage < 3:
                        monsoon.paint(r, px, top + 1, "6" if n < 4 else "4", "hull")
                    for y in range(top + 2, low + (0 if stage == 0 else 1)):
                        monsoon.paint(r, px, y, "0", "hull")
                    if stage == 0:
                        monsoon.paint(r, px, top + 3, "3" if n < 4 else "2", "hull")
                    if stage >= 2 and n in (0, 4):
                        monsoon.paint(r, px, top + 2, "o" if stage == 2 else "P", "glow")
                    if stage and 1 <= n <= 3:
                        for y in range(top + 3, low + reach + 1):
                            end = y == low + reach
                            monsoon.paint(r, px, y, ("6", "4", "2")[n - 1] if end else ("5", "3", "1")[n - 1], "super")
                        if stage >= 3:
                            monsoon.paint(r, px, low + reach, ("p" if n == 2 else "P") if stage == 4 else "O", "glow")
                        if stage == 4:
                            monsoon.paint(r, px, low + reach + 1, "P" if n == 2 else "O", "glow")
                            if n == 2:
                                monsoon.paint(r, px, low + reach + 2, "O", "glow")
                                monsoon.paint(r, px, low + reach - 1, "P", "glow")
            out.append(r)
    return out


def gate():
    """Two caisson leaves that slide back under the gatehouses; the gate battery fires through their face."""
    out = []
    mx, my = GATE_MID
    for slide, hot in ((0, False), (0, True), (3, False), (7, False), (11, False), (13, False)):
        r = blank(SIZE)
        for side in (-1, 1):
            for n in range(1, 14):
                sx = side * (n + slide)
                if abs(sx) > 14:
                    continue
                x = mx + sx
                edge = n == 1
                for sy in range(19, 35):
                    y = my + sy
                    if sy == 19:
                        key = "5"
                    elif sy < 26:
                        key = ("O" if (sy % 2) else "0") if edge else "2" if sy == 22 else "4" if n == 13 and side < 0 else "3"
                    elif sy == 26:
                        key = "5" if n % 4 else "3"
                    elif sy == 27:
                        key = "0"
                    elif sy < 30:
                        key = "O" if (n + sy * side) % 4 < 2 else "0"
                    elif sy == 34:
                        key = "k"
                    else:
                        key = "0" if edge else "1"
                    monsoon.paint(r, x, y, key, "markings" if key in "Ok" else "hull")
                if n in (4, 5, 9, 10):
                    monsoon.paint(r, x, my + 30, "4", "hull")
                    for sy in (31, 32):
                        monsoon.paint(r, x, my + sy, ("P" if sy == 31 else "O") if hot else "0", "glow" if hot else "hull")
        out.append(r)
    return out


def ring(r, mid, wet=0):
    """The Heart's float: an armoured ring with four chain lugs and hazard quarters."""
    R = RING
    monsoon.disc(r, (mid[0] + 1, mid[1] + 2), R, "0", layer="hull", inner=R - 4.4)
    monsoon.disc(r, mid, R, lambda t, d: "6" if t > .78 and d > R - 1.4 else "5" if t > .45 else "4" if t > 0 else "3" if t > -.55 else "2", layer="hull", inner=R - 4.2)
    monsoon.disc(r, mid, R - 3, lambda t, d: "1" if t > 0 else "2", layer="hull", inner=R - 4.2)
    for k in range(4):
        a = np.pi / 4 + k * np.pi / 2
        x, y = mid[0] + np.cos(a) * (R - .2), mid[1] + np.sin(a) * (R - .2)
        monsoon.stamp(r, (int(round(x)) - 1, int(round(y)) - 1), ["54", "31"], layer="hull")
        for da in np.linspace(-.3, .3, 11):
            b = k * np.pi / 2 + da
            for d in (R - 2.1, R - 1.2):
                monsoon.paint(r, int(round(mid[0] + np.cos(b) * d)), int(round(mid[1] + np.sin(b) * d)), "O" if int((da + .3) * 14) % 2 else "0", "markings")
    for n in range(wet):
        a = n * 2.4
        monsoon.paint(r, int(round(mid[0] + np.cos(a) * (R - 1.4))), int(round(mid[1] + np.sin(a) * (R - 1.4))), "6", "hull")


def lid(r, mid, radius=RING - 4.2):
    monsoon.disc(r, mid, radius, lambda t, d: "5" if t > .55 and d > radius - 3 else "4" if t > .1 else "3" if t > -.5 else "2", layer="hull")
    for n in range(-int(radius), int(radius) + 1):
        if abs(n) > 1:
            monsoon.paint(r, mid[0] + n, mid[1], "1", "hull")
            monsoon.paint(r, mid[0], mid[1] + n, "1", "hull")
    monsoon.disc(r, mid, 2.3, lambda t, d: "6" if t > .3 else "4" if t > -.4 else "2", layer="hull")
    monsoon.paint(r, mid[0], mid[1], "d", "glow")


def core(r, mid, turn):
    """The lid folded back in four leaves and the storm in the well: forked arcs that walk round a white eye."""
    well = RING - 6
    for k in range(4):
        a = k * np.pi / 2
        for da in np.linspace(-.42, .42, 19):
            for d in np.arange(well + .2, RING - 3.8, .5):
                lit = np.cos(a + da) + np.sin(a + da) < 0
                monsoon.paint(r, int(round(mid[0] + np.cos(a + da) * d)), int(round(mid[1] + np.sin(a + da) * d)), ("6" if lit else "3") if d > well + 1.6 else ("4" if lit else "2"), "hull")
    monsoon.disc(r, mid, well + 1.6, lambda t, d: "d" if t > -.2 else "b", layer="glow", inner=well - .2)
    monsoon.disc(r, mid, well, lambda t, d: "d" if d > well - 1.6 else "e" if d > well - 4.2 else "f", layer="glow")
    rng = np.random.default_rng(int(turn * 100) + 3)
    for arm in range(3):
        a = turn + arm * 2 * np.pi / 3
        x, y = float(mid[0]), float(mid[1])
        for d in np.arange(1.5, well - .4, 1.0):
            a += rng.uniform(-.55, .55)
            nx, ny = mid[0] + np.cos(a) * d, mid[1] + np.sin(a) * d
            for qx, qy in navy.line((int(round(x)), int(round(y))), (int(round(nx)), int(round(ny)))):
                monsoon.paint(r, qx, qy, "W" if d < well - 2.5 else "d", "glow")
            x, y = nx, ny
    monsoon.disc(r, mid, 3.3, "W", layer="glow")


def heart():
    out = []
    mid = HEART_MID
    r = blank(SIZE)
    monsoon.disc(r, mid, RING, lambda t, d: "a" if d > 11 else "b", layer="hull")
    monsoon.disc(r, mid, 5.4, lambda t, d: "d" if d > 2.6 else "e", layer="hull")
    out.append(r)
    for step in range(4):
        r = blank(SIZE)
        if step == 0:
            lid(r, mid, 8.4)
        else:
            ring(r, mid, wet=step * 3)
            lid(r, mid)
        foam = [(a, d) for a in np.arange(0, 6.28, .19) for d in ((10.5, 13.5, RING + 1.6, RING + 2.6)[step],)]
        for n, (a, d) in enumerate(foam):
            if (n * 5 + step) % 3:
                monsoon.paint(r, int(round(mid[0] + np.cos(a) * d)), int(round(mid[1] + np.sin(a) * d * .92)), "W" if n % 2 else "w", "chain")
        out.append(r)
    r = blank(SIZE)
    ring(r, mid)
    lid(r, mid)
    out.append(r)
    for k in range(6):
        r = blank(SIZE)
        ring(r, mid)
        core(r, mid, k * np.pi / 9)
        out.append(r)
    return out


def storm():
    """The basin lit from below once the Heart is up, and the light it throws out through the open gate."""
    out = []
    mx, my = STORM_MID
    for k, gain in enumerate((.8, 1.0, 1.25)):
        r = blank(SIZE)
        for y in range(SIZE[1]):
            for x in range(SIZE[0]):
                dx, dy = x - mx, y - my
                d = np.hypot(dx / 58, dy / 22) / gain
                if dy > 12:
                    spill = (dy - 12) / 46
                    d = min(d, max(abs(dx) / (11 + spill * 16), spill) / gain * (1.0 if spill < 1 else 9))
                if d >= 1:
                    continue
                grid = (x + y + k) % 2
                key = "b" if d < .4 else ("b" if grid else "a") if d < .62 else "a" if d < .8 or (x * 3 + y * 5 + k) % 4 else None
                if key:
                    monsoon.paint(r, x, y, key, "hull")
        out.append(r)
    return out


def arc():
    """Lightning from the Heart to the four hawse pipes, two readings of each stroke."""
    out = []
    mx, my = ARC_MID
    for n, (tx, ty) in enumerate(((-48, -16), (48, -16), (-51, 13), (51, 13))):
        for variant in range(2):
            rng = np.random.default_rng(11 + n * 7 + variant * 3)
            r = blank(SIZE)
            length = np.hypot(tx, ty)
            ux, uy = tx / length, ty / length
            points = [(ux * 12, uy * 12)]
            for t in np.linspace(.32, .86, 5):
                off = rng.uniform(-6, 6)
                points.append((tx * t - uy * off, ty * t + ux * off * .6))
            points.append((tx, ty))
            for (ax, ay), (bx, by) in zip(points, points[1:]):
                for x, y in navy.line((int(round(mx + ax)), int(round(my + ay))), (int(round(mx + bx)), int(round(my + by)))):
                    for ox, oy in ((0, 1), (0, -1)):
                        if not r.ramp[y + oy, x + ox]:
                            monsoon.paint(r, x + ox, y + oy, "d", "glow")
                    monsoon.paint(r, x, y, "W", "glow")
            fx, fy = points[2 + variant]
            for x, y in navy.line((int(round(mx + fx)), int(round(my + fy))), (int(round(mx + fx + ux * 9 - uy * 7 * (1 if variant else -1))), int(round(my + fy + uy * 9 + 6 * (1 if n < 2 else -1))))):
                if 0 <= y < SIZE[1] and 0 <= x < SIZE[0]:
                    monsoon.paint(r, x, y, "f", "glow")
            monsoon.stamp(r, (mx + tx - 2, my + ty - 2), ["..f..", ".fWf.", "fWWWf", ".fWf.", "..f.."], layer="glow")
            out.append(r)
    return out


def ruin():
    """A gun tower with its house blown off: the stump of the ring, and the drum's south wall fallen in a fan of plate."""
    out = []
    for seed in (5, 9):
        r = blank(SIZE)
        s = stump.frame(9, seed)
        h, w = s.ramp.shape
        for y in range(h):
            for x in range(w):
                if s.ramp[y, x]:
                    r.ramp[y + 2, x + 2], r.level[y + 2, x + 2], r.layer[y + 2, x + 2] = s.ramp[y, x], s.level[y, x], s.layer[y, x]
        rng = np.random.default_rng(seed)
        cx, cy = 15, 15
        for dy in range(9, 17):
            half = 9 - abs(dy - 11) + int(rng.integers(0, 2))
            for dx in range(-half, half + 1):
                if rng.random() < .16 and dy > 11:
                    continue
                key = "x" if rng.random() < .45 else "1" if rng.random() < .5 else "2"
                if dy == 9 or (rng.random() < .13):
                    key = "4" if dx < 0 else "3"
                monsoon.paint(r, cx + dx, cy + dy, key, "damage")
        for dx, dy, key in ((-6, 12, "5"), (-2, 14, "4"), (4, 12, "5"), (7, 15, "3"), (-8, 15, "2"), (1, 17, "4")):
            monsoon.paint(r, cx + dx, cy + dy, key, "damage")
        navy.paint(r, cx - 3, cy + 12, "f", "glow")
        navy.paint(r, cx + 5, cy + 14, "F", "glow")
        out.append(r)
    return out


def fire():
    out = []
    for small in (False, True):
        for k in range(3):
            r = blank(SIZE)
            monsoon.fire(r, (4, 8), k, small=small)
            out.append(r)
    return out


def radar():
    out = []
    for k in range(8):
        r = blank(SIZE)
        ship.radar(r, (9, 9), k * 22.5, 6)
        out.append(r)
    return out


def frames():
    if PART == "lights":
        return leviathan.light_frames()
    return {"ports": ports, "wreck": leviathan.wreck_frames, "gate": gate, "heart": heart, "storm": storm, "arc": arc, "ruin": ruin, "fire": fire, "radar": radar}[PART]()
