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


def model(pose=0, lost=(), blade="ashlar"):
    m = Model()
    black = 0 if blade == "ashlar" else 1
    trim = 3.5 - 1.9 * black
    m.loft([(-50, 0, 0, 4.2, 6), (-6, 0, 0, 5.2, 6.6), (0, 0, 0, 6.5, 7)], "iron", "shaft", profile=ARMOUR, base=2.3 - black, gain=4.2)
    for y in (-32, -17):
        m.slab(rect(-6.6, y, 6.6, y + 3.4), 0, 7.6, "ashlar", "band", inset=.1, base=3.4, gain=4.2)
    m.loft([(-59, 0, 2, .8, 1.4), (-53, 0, 1, 4.2, 5.4), (-48, 0, 0, 5.8, 6.8)], blade, "finial", profile=ARMOUR, base=trim, gain=4.4)
    m.slab([(-18, -48), (18, -48), (16, -40.5), (-16, -40.5)], 1, 6.6, "iron", "guard", inset=.12, base=2.4 - black, gain=4.2)
    for side in (-1, 1):
        x = side * GUARD_X
        m.loft([(-46.5, x, 2, 3.6, 4.4), (-40, x, 2, 4, 4.8), (-34, x, 2.2, 2.6, 3.2), (-29, x, 2.6, .9, 1.3)], blade, "tusk", profile=ARMOUR, base=trim, gain=4.4)
    m.slab([(-8, -4), (8, -4), (12.5, 12), (9.5, 31), (-9.5, 31), (-12.5, 12)], 0, 9.4, "iron", "core", inset=.16, base=2.3 - black, gain=4.4)
    m.slab([(-3, -1), (3, -1), (4.5, 12), (3, 27), (-3, 27), (-4.5, 12)], 9.4, 11.4, "iron", "crest", inset=.2, base=2.8 - black, gain=4.2)
    m.slab(rect(-10.5, 29, 10.5, 33.4), 0, 9.8, "ashlar", "collar", inset=.08, base=3.4, gain=4.2)
    m.loft([(32, 0, 1, 7.4, 7.4), (39, 0, 1, 5.4, 6.2), (51, 0, 1.5, 2.6, 3.2), (58.5, 0, 2, .6, 1)], blade, "tip", profile=ARMOUR, base=trim, gain=4.4)
    for side in (-1, 1):
        if side in lost:
            continue
        for name, (root, shape) in (("upper", UPPER), ("lower", LOWER)):
            m.slab(turned(root, shape, SWING[pose] * (1 if name == "upper" else .8), side), 2, 7.8, blade, name + ("R" if side > 0 else "L"), inset=.2,
                   base=3.6 - 2 * black, gain=5.2)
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
                for row in (py, py + 1) if pose else (py,):
                    if navy.solid(r, px, row) and r.part[row, px] == "core":
                        INK.paint(r, px, row, ("W", "X", "Y")[pose], "glow")
                        if pose == 2 and r.part[row, px - side] == "core":
                            INK.paint(r, px - side, row, "X", "glow")
    cx, cy = at(0, 13, 11.4)
    INK.stamp(r, (cx, cy - 9), ["W", "X", "X", "Y" if pose == 2 else "X", "Y" if pose else "X", "Y" if pose == 2 else "X", "X", "X", "W"], layer="glow")
    if pose == 2:
        INK.stamp(r, (cx - 1, cy - 7), ["W.W", "X.X", "X.X", "Y.Y", "X.X", "X.X", "W.W"], layer="glow", only="solid")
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


FIRES = {"fire_1": (-10, 12, 8), "fire_2": (4, -24, 7), "fire_3": (11, -44, 6.6), "fire_4": (-3, 36, 8), "fire_5": (10, 14, 8)}
SLICES = {"gun_l": (-GUARD_X, -29, 3), "gun_r": (GUARD_X, -29, 3), "heavy": (0, 14, 9),
          "radar": (0, -44.7, 0), "beacon_l": (-15, -30, 0), "beacon_r": (16, -30, 0), **FIRES}
STUB = ["sSs", "S0S", "sSO"]
RIFTS = [[(2, -2), (0, 3), (3, 8), (1, 13), (3, 18), (0, 23), (2, 27)], [(-1, -40), (1, -36), (-1, -31), (1, -27), (0, -22)]]
RIFTS_2 = [[(-4, 2), (-6, 8), (-3, 13), (-5, 19), (-3, 24)], [(3, -20), (1, -15), (3, -10), (1, -6)], [(-6, -44), (-2, -43), (2, -45), (7, -43)]]
SOOT = [((0, 43, 5), 7), ((-8, 31, 9), 6), ((2, -16, 7), 6), ((-11, -44, 6), 6), ((-7, 8, 9), 8)]
SOOT_2 = [((12, -44, 6), 6), ((8, 15, 9), 8), ((6, 32, 9), 6), ((-3, -30, 7), 6), ((0, -50, 5), 5), ((-2, 38, 5), 7)]


def char(r, x, y, n):
    INK.paint(r, x, y, "S" if n % 3 else "s", "damage")
    if n % 5 == 2:
        INK.paint(r, x, y, "Q" if n % 2 else "O", "glow")


def soot(r, centre, radius):
    """Burnt stone and iron: a blackened patch in three stepped bands, darkest at its heart."""
    cx, cy = centre
    for y in range(cy - radius, cy + radius + 1):
        for x in range(cx - radius - 2, cx + radius + 3):
            if not navy.solid(r, x, y) or r.layer[y, x] not in ("hull", "damage"):
                continue
            d = abs(x - cx) + abs(y - cy) * 1.3 + ((x * 2 + y) // 3 % 2) * 1.6
            if d < radius * 1.15:
                INK.paint(r, x, y, "s" if d < radius * .5 else "S" if d < radius * .85 else "t", "damage")


def rift(r, points, z):
    """A crack the inner light stands in: white at the middle, violet on its lit side, burnt on the other."""
    for a, b in zip(points, points[1:]):
        for x, y in navy.line(at(*a, z), at(*b, z)):
            if not navy.solid(r, x, y):
                continue
            if navy.solid(r, x - 1, y):
                INK.paint(r, x - 1, y, "s", "damage")
            INK.paint(r, x, y, "Y", "glow")
            if navy.solid(r, x + 1, y):
                INK.paint(r, x + 1, y, "W", "glow")


def scars(r, state):
    """Hurt: the port flanges are torn out at their hinges, the port tusk is snapped off the guard, shaft and head are split so the
    light stands in the cracks, and the bone is burnt black where it was hit. Crippled: the starboard pair gone too, the finial and
    the point of the head broken off, a bare iron core split twice over and burning."""
    if not state:
        return
    x, y = GUARD_X, -38
    navy.sever(r, [at(-x - 6, y - 1.5), at(-x + 6, y + 1.5), at(-x + 6, y + 12), at(-x - 6, y + 12)], char)
    if state > 1:
        navy.sever(r, [at(-9, 48), at(9, 44), at(9, 62), at(-9, 62)], char)
        navy.sever(r, [at(-7, -64), at(7, -64), at(7, -55), at(-7, -52)], char)
    for point, radius in SOOT + (SOOT_2 if state > 1 else []):
        soot(r, at(*point), radius)
    for line in RIFTS + (RIFTS_2 if state > 1 else []):
        rift(r, line, 9 if line[0][1] > -6 else 6.4)
    sq.breach(INK, r, at(-1, -27, 7), sq.SPLIT)
    sq.breach(INK, r, at(-6, 34, 8), sq.GASH)
    for side in (-1, 1)[:state]:
        for root in (UPPER[0], LOWER[0]):
            hx, hy = at(side * (root[0] + 1), root[1] + 2, 5)
            INK.stamp(r, (hx - 1, hy - 1), STUB if side < 0 else [row[::-1] for row in STUB], layer="damage", only="solid")
    if state > 1:
        sq.breach(INK, r, at(6, -47, 6.6), sq.SPLIT)
        sq.breach(INK, r, at(3, 6, 9.4), sq.GASH)
        sq.breach(INK, r, at(-7, 22, 9), sq.SPLIT)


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


def render(pose=0, state=0, shed=True, build=None):
    r = sq.render(INK, (build or model)(pose, (-1, 1)[:state] if shed else ()), SIZE, CENTRE)
    details(r, pose)
    scars(r, state)
    return r


def frames(build=None):
    whole = [render(pose, state, True, build) for state in range(3) for pose in range(POSES)]
    wreck = render(0, 2, False, build)
    return whole + [sq.piece(INK, wreck, outline, n) for n, outline in enumerate(PIECES.values())]
