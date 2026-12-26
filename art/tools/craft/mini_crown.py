"""ROD, sector 3's mid-boss, head down the screen: a sceptre of black iron and bone. A finial and a guard with two tusks, a banded shaft, and a
mace head whose four bone flanges swing open on the violet light inside it."""
import numpy as np

from forge import Model, rect

from craft import navy, squadron as sq

SIZE = (81, 121)
CENTRE = (40.5, 61)
INK = sq.CROWN
POSES = 3
ARMOUR = [(-1, 0), (-.9, .7), (-.55, 1), (.55, 1), (.9, .7), (1, 0), (.7, -.4), (-.7, -.4)]
SWING = (0, 16, 34)
GUARD_X = 15.5
UPPER = ((8.5, -3), [(0, 0), (9, 3), (14.5, 14), (13, 25), (5, 15)])
LOWER = ((11.5, 13), [(0, 0), (7, 4), (9.5, 13), (7, 23), (1, 13)])


def turned(root, shape, degrees, side):
    a = np.radians(degrees)
    c, s = np.cos(a), np.sin(a)
    return [(side * (root[0] + x * c + y * s), root[1] - x * s + y * c) for x, y in shape]


def model(pose=0):
    m = Model()
    m.loft([(-50, 0, 0, 4.2, 6), (-6, 0, 0, 5.2, 6.6), (0, 0, 0, 6.5, 7)], "iron", "shaft", profile=ARMOUR, base=2.3, gain=4.2)
    for y in (-32, -17):
        m.slab(rect(-6.6, y, 6.6, y + 3.4), 0, 7.6, "ashlar", "band", inset=.1, base=3.4, gain=4.2)
    m.loft([(-59, 0, 2, .8, 1.4), (-53, 0, 1, 4.2, 5.4), (-48, 0, 0, 5.8, 6.8)], "ashlar", "finial", profile=ARMOUR, base=3.5, gain=4.4)
    m.slab([(-18, -48), (18, -48), (16, -40.5), (-16, -40.5)], 1, 6.6, "iron", "guard", inset=.12, base=2.4, gain=4.2)
    for side in (-1, 1):
        x = side * GUARD_X
        m.loft([(-46.5, x, 2, 3.6, 4.4), (-40, x, 2, 4, 4.8), (-34, x, 2.2, 2.6, 3.2), (-29, x, 2.6, .9, 1.3)], "ashlar", "tusk", profile=ARMOUR, base=3.5, gain=4.4)
    m.slab([(-8, -4), (8, -4), (12.5, 12), (9.5, 31), (-9.5, 31), (-12.5, 12)], 0, 9.4, "iron", "core", inset=.16, base=2.3, gain=4.4)
    m.slab([(-3, -1), (3, -1), (4.5, 12), (3, 27), (-3, 27), (-4.5, 12)], 9.4, 11.4, "iron", "crest", inset=.2, base=2.8, gain=4.2)
    m.slab(rect(-10.5, 29, 10.5, 33.4), 0, 9.8, "ashlar", "collar", inset=.08, base=3.4, gain=4.2)
    m.loft([(32, 0, 1, 7.4, 7.4), (39, 0, 1, 5.4, 6.2), (51, 0, 1.5, 2.6, 3.2), (58.5, 0, 2, .6, 1)], "ashlar", "tip", profile=ARMOUR, base=3.5, gain=4.4)
    for side in (-1, 1):
        for name, (root, shape) in (("upper", UPPER), ("lower", LOWER)):
            m.slab(turned(root, shape, SWING[pose] * (1 if name == "upper" else .8), side), 2, 7.8, "ashlar", name + ("R" if side > 0 else "L"), inset=.2, base=3.6, gain=5.2)
    return m


def at(x, y, z=0.0):
    return navy.project((x, y, z), 0, CENTRE)


def details(r, pose):
    # the light inside: seams down the core that the flanges cover until they swing
    for side in (-1, 1):
        for k, y in enumerate(range(2, 28, 2)):
            x = (9.4 + min(y, 12) * .2 - max(0, y - 12) * .14) * side
            px, py = at(x, y, 5)
            if navy.solid(r, px, py) and r.part[py, px] == "core":
                INK.paint(r, px, py, "X" if pose else "W", "glow")
                if pose == 2:
                    INK.paint(r, px - side, py, "W", "glow")
    cx, cy = at(0, 13, 11.4)
    INK.stamp(r, (cx, cy - 9), ["W", "X", "X", "Y" if pose == 2 else "X", "Y" if pose else "X", "Y" if pose == 2 else "X", "X", "X", "W"], layer="glow")
    # finial lamp, guard studs, shaft seam, tusk bores
    fx, fy = at(0, -52, 6.4)
    INK.stamp(r, (fx, fy), ["X", "W"], layer="glow")
    for side in (-1, 1):
        gx, gy = at(side * 8, -44, 6.6)
        INK.paint(r, gx, gy, "4")
        INK.paint(r, gx, gy + 1, "1")
        tx, ty = at(side * GUARD_X, -29.4, 3.4)
        INK.paint(r, tx, ty, "W", "glow")
    for y in range(-28, -4, 3):
        sx, sy = at(0, y, 6.4)
        if y not in (-19, -16):
            INK.paint(r, sx, sy, "1")
    # collar notches and the tip's rings
    for x in (-7, -3, 1, 5):
        nx, ny = at(x, 31, 9.8)
        INK.paint(r, nx, ny, "b")
    for y, half in ((41, 4), (47, 3)):
        qx, qy = at(-half, y, 6)
        INK.stamp(r, (qx, qy), ["b" * (half * 2 + 1)], only="solid")


FIRES = {"fire_1": (-15, 14, 7), "fire_2": (4, -24, 7), "fire_3": (11, -44, 6.6), "fire_4": (-3, 36, 8)}
SLICES = {"gun_l": (-GUARD_X, -29, 3), "gun_r": (GUARD_X, -29, 3), "heavy": (0, 14, 9), "lamp": (0, -52, 6.4), **FIRES}
LEAK = [(2, -12), (3, -11), (3, -10), (2, -9), (1, -8), (1, -7), (2, -6), (-6, 20), (-5, 21), (-5, 22), (-6, 23), (-4, 24)]


def scars(r, pose):
    """Half health: the starboard upper flange broken off short, a tusk snapped, the shaft and core cracked so the light leaks."""
    h, w = r.ramp.shape
    for y in range(h):
        for x in range(w):
            if r.part[y, x] == "upperR":
                rx, ry = at(8.5, -3, 5)
                if np.hypot(x - rx, y - ry) > 8 + (x * 3 + y * 5) % 3:
                    INK.paint(r, x, y, "-")
                elif np.hypot(x - rx, y - ry) > 6:
                    INK.paint(r, x, y, "S" if (x + y) % 2 else "s", "damage")
            if r.part[y, x] == "tusk" and x < w // 2 and y > at(0, -37, 3)[1]:
                INK.paint(r, x, y, "-")
    tx, ty = at(-GUARD_X, -37.4, 3)
    INK.stamp(r, (tx - 2, ty), ["sSsSs"], layer="damage", only="solid")
    for x, y in LEAK:
        px, py = at(x, y, 7)
        if navy.solid(r, px, py):
            INK.paint(r, px, py, "X", "glow")
            if navy.solid(r, px + 1, py):
                INK.paint(r, px + 1, py, "0", "damage")
    for point, radius in (((-12, 12, 7), 8), ((0, -26, 7), 7), ((8, -45, 6.6), 6), ((-4, 36, 8), 7), ((14, 6, 6), 6)):
        navy.scorch(r, at(*point), radius)
    sq.breach(INK, r, at(-12, 10, 7), sq.GASH)
    sq.breach(INK, r, at(-1, -27, 7), sq.SPLIT)
    sq.breach(INK, r, at(6, -47, 6.6), sq.SPLIT)
    sq.breach(INK, r, at(-6, 34, 8), sq.GASH)


PIECES = {
    "guard": [(0, 0), (81, 0), (81, 30), (48, 30), (44, 27), (40, 31), (36, 27), (32, 30), (0, 30)],
    "shaft": [(32, 30), (36, 27), (40, 31), (44, 27), (48, 30), (49, 56), (45, 59), (40, 55), (36, 59), (31, 56)],
    "flanges_l": [(0, 44), (30, 44), (31, 56), (30, 70), (32, 92), (0, 92)],
    "flanges_r": [(81, 44), (51, 44), (49, 56), (50, 70), (48, 92), (81, 92)],
    "head": [(31, 56), (36, 59), (40, 55), (45, 59), (49, 56), (50, 70), (48, 92), (50, 121), (30, 121), (32, 92), (30, 70)],
}


def pivot(r):
    ys, xs = np.nonzero(r.ramp != "")
    return int(round(xs.mean())), int(round(ys.mean()))


def render(pose=0, hurt=False):
    r = sq.render(INK, model(pose), SIZE, CENTRE)
    details(r, pose)
    if hurt:
        scars(r, pose)
    return r


def frames():
    whole = [render(pose) for pose in range(POSES)]
    hurt = [render(pose, True) for pose in range(POSES)]
    return whole + hurt + [sq.piece(INK, hurt[0], outline, n) for n, outline in enumerate(PIECES.values())]
