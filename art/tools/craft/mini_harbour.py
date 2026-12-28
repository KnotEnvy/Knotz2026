"""DROPFORGE, sector 2's mid-boss, anvil down the screen: a flying drop hammer. Two upright guide columns with a lift pod on the head of
each, a crosshead between them, an anvil across their feet with a hot billet on it, and in the slot between the columns the weight: a
striped block hauled up under the crosshead and let fall on the billet in a shower of slag. It is blackened steel on columns of red
oxide; the only yellow on it is the stripes of the weight, the thing that comes down. Its sister is the older machine, in oxblood,
and forges a round ingot under a banded weight."""
import numpy as np

import live
from forge import Model, SPINE, rect

from craft import navy, squadron as sq

SIZE = (93, 109)
CENTRE = (46.5, 55)
INK = sq.HARBOUR
POSES = 6
ARMOUR = [(-1, 0), (-.9, .7), (-.55, 1), (.55, 1), (.9, .7), (1, 0), (.7, -.4), (-.7, -.4)]
RAM = (0, -6, -12, 16, 9, 3)
HEAT = (0, 1, 2, 2, 1, 0)
POD_X = 31.5
INGOT = (0, 38, 7.5)
OXIDE, HAZARD = "brick", "ochre"
BLACKENED = {"head": 2, "pod": 2, "anvil": 2, "cab": 1, "ram": 1}


def model(pose=0, paint=OXIDE):
    m = Model()
    old = paint != OXIDE
    for side in (-1, 1):
        a, b = side * 20, side * 34
        m.slab([(a, -30), (b, -30), (b, 44), (a, 44)], 1, 7, paint, "leg", inset=.08, base=2.4, gain=3.4)
        m.slab([(a, -24), (side * 23.4, -24), (side * 23.4, 28), (a, 28)], 7, 8.4, "steel", "rail", inset=.05, base=3, gain=3.4)
        m.slab([(side * 17, 38), (side * 38, 38), (side * 38, 48), (side * 17, 48)], 1, 5.4, "steel", "pad", inset=.1, base=3.2, gain=4.2)
        x = side * POD_X
        m.loft([(-51, x, 5, 3.6, 4.2), (-47, x, 5, 6, 6.4), (-31, x, 5, 6, 6.4), (-26, x, 5.4, 4, 4.6)], "gunmetal", "pod", profile=ARMOUR, base=3.4, gain=4.4)
        m.loft([(-53.6, x, 5.6, 3.8, 4), (-50.6, x, 5.6, 4.2, 4.4)], "steel", "nozzle", profile=ARMOUR, base=2.6, gain=3)
        for gx in (x - 2.3, x + 2.3):
            m.loft([(-27, gx, 7.6, 1.5, 1.9), (-17, gx, 7.6, 1.3, 1.7)], "steel", "barrel", profile=SPINE, base=3.4, gain=3.6, layer="guns", weight=1.5)
            m.loft([(-17.4, gx, 7.4, 1.9, 2.2), (-15, gx, 7.4, 1.9, 2.2)], "steel", "brake", profile=SPINE, base=2.6, gain=3.4, layer="guns", weight=1.3)
    m.slab(rect(-22, 27, 22, 47), 1, 6.4, "gunmetal", "anvil", inset=.08, base=2.6, gain=3.6)
    if old:
        cx, cy, radius = INGOT
        ring = [(cx + radius * np.cos(k * np.pi / 4 + np.pi / 8), cy + radius * np.sin(k * np.pi / 4 + np.pi / 8)) for k in range(8)]
        m.slab(ring, 6.4, 10, "smoke", "billet", inset=.1, base=3, gain=3)
    else:
        m.slab(rect(-17, 31, 17, 43), 6.4, 9.6, "smoke", "billet", inset=.05, base=3, gain=3)
    dy = RAM[pose]
    m.loft([(-26, 0, 6, 2.6, 3), (-9 + dy, 0, 6, 2.6, 3)], "steel", "rod", profile=SPINE, base=3.6, gain=3.6)
    block = [(-19, -10 + dy), (19, -10 + dy), (19, 7 + dy), (14, 10 + dy), (-14, 10 + dy), (-19, 7 + dy)]
    m.slab(block, 3, 12, "steel" if old else "gunmetal", "ram", inset=.1, base=2.8 if old else 2.4, gain=3.6)
    m.slab(rect(-12, 10 + dy, 12, 14 + dy), 3, 9, "steel", "face", inset=.04, base=3.2, gain=3.6)
    head = [(-20, -49), (20, -49), (20, -26), (15, -21), (-15, -21), (-20, -26)]
    m.slab(head, 0, 9.6, "gunmetal", "head", inset=.1, base=3.4, gain=4.4)
    m.slab(rect(-12, -45, 12, -31), 9.6, 11, "steel", "plate", inset=.08, base=3.1, gain=3.4)
    m.slab([(-8, -29.5), (8, -29.5), (6.5, -22.5), (-6.5, -22.5)], 9.6, 13, "gunmetal", "cab", inset=.2, base=3.8, gain=4.4)
    if old:
        m.paint(rect(-19, -4 + dy, 19, 3 + dy), paint, "ram", shift=-.2)
    else:
        for k in range(6):
            x = -22 + k * 7.5
            m.paint([(x + 5, -10 + dy), (x + 8.6, -10 + dy), (x + 2.6, 4 + dy), (x - 1, 4 + dy)], HAZARD, "ram", shift=2.4)
    for side in (-1, 1):
        m.paint(rect(side * POD_X - 8, -45.6, side * POD_X + 8, -42.6), paint, "pod", shift=-.3)
    m.paint(rect(-21, -50, 21, -45.4), paint, "head", shift=-.4)
    return m


def at(x, y, z=0.0):
    return navy.project((x, y, z), 0, CENTRE)


BILLETS = [("O", "M", "P", "M"), ("P", "O", "Q", "O"), ("R", "Q", "R", "Q")]
SCALE = [(-15, 32, 7, 3), (-3, 34, 9, 2), (8, 32, 6, 4), (-11, 39, 8, 3), (3, 39, 10, 3), (-16, 37, 3, 4)]


def billet(r, heat, old):
    """The billet is its own light: red under plates of scale at rest, yellow as the weight lifts, near white under the blow."""
    top, front, core, crust = BILLETS[heat]
    flat = 9.8 if old else 9.4
    for y, x in zip(*np.nonzero(r.part == "billet")):
        INK.paint(r, x, y, front if r.height[y, x] < flat else top, "glow")
    if old:
        cx, cy = at(INGOT[0], INGOT[1], 10)
        for y, x in zip(*np.nonzero(r.part == "billet")):
            d = np.hypot(x - cx, y - cy)
            if heat and d < (2.2, 3.4, 4.6)[heat]:
                INK.paint(r, x, y, core, "glow")
            elif heat < 2 and r.height[y, x] >= flat and (x * 3 + y * 5) % (7, 11)[heat] < 2 and d > 2:
                INK.paint(r, x, y, crust, "glow")
        return
    if heat < 2:
        for sx, sy, w, h in SCALE[:(6, 3)[heat]]:
            x0, y0 = at(sx, sy, 9.6)
            for y in range(y0, y0 + h):
                for x in range(x0, x0 + w):
                    if r.part[y, x] == "billet" and r.height[y, x] >= flat:
                        INK.paint(r, x, y, crust, "glow")
    x0, y0 = at(-14, 37, 9.6)
    for x in range(x0, x0 + 29):
        if heat and r.part[y0, x] == "billet":
            INK.paint(r, x, y0, core, "glow")
            if heat == 2:
                INK.paint(r, x, y0 - 1, core, "glow")


def details(r, pose, old=False):
    dy = RAM[pose]
    cx, cy = at(-5, -24.5, 13)
    INK.stamp(r, (cx, cy), ["vVvvNNnn.."[:10], "NNNNnnnn"], layer="canopy", only="solid")
    px, py = at(-12, -45, 11)
    INK.stamp(r, (px + 3, py + 2), ["2222.2222.2222.222", "0000.0000.0000.000", "..................", "2222.2222.2222.222", "0000.0000.0000.000"], only="solid")
    hx, hy = at(*SLICES["watch"])
    INK.centred(r, (hx, hy), [".5555555.", "5ccccccc2", "5c00000c2", "5c00000c2", "5c00000c2", "5c00000c2", "5c00000c2", "5c22222c2", ".2222222."], only="solid")
    for side in (-1, 1):
        for k in range(6):
            qx, qy = at(side * 30, -22 + k * 12, 7)
            INK.paint(r, qx, qy, "5" if side < 0 else "4")
            INK.paint(r, qx, qy + 1, "1")
        nx, ny = at(side * POD_X, -53.6, 7.6)
        INK.stamp(r, (nx - 1, ny - 2), [".PP.", "PRRP"], layer="glow")
        lx, ly = at(side * 35, 44, 5.4)
        INK.paint(r, lx, ly, "J", "glow")
        if old:
            for n, (x, y, rows) in enumerate(((27, -18, ["1", "1", "0", "1", ".", "0"]), (31, 6, ["0", "1", "1", ".", "1"]), (25, 24, ["1", "0", "1"]))):
                sx, sy = at(side * x, y + n * side, 7)
                INK.stamp(r, (sx, sy), rows, only="solid")
    for x in (-13, 13):
        ex, ey = at(x, -6 + dy, 12)
        INK.stamp(r, (ex - 1, ey), ["d5", "c1"], only="solid")
    fx, fy = at(-12, 14 + dy, 3)
    INK.stamp(r, (fx, fy - 1), ["0" * 25], only="solid")
    kx, ky = at(0, -10 + dy, 12)
    INK.stamp(r, (kx - 3, ky - 1), ["d5555c", "c2222b"], only="solid")
    ax, ay = at(-22, 27, 6.4)
    INK.stamp(r, (ax + 2, ay + 1), ["5" * 41], only="solid")
    if old:
        qx, qy = at(8, -43, 11)
        INK.stamp(r, (qx, qy), ["eeeee", "e5d5e", "edddc", "e5d5c", "ccccc"], only="solid")
    billet(r, HEAT[pose], old)


FIRES = {"fire_1": (-27, -26, 7), "fire_2": (27, 6, 8), "fire_3": (-6, -38, 11), "fire_4": (27, 9, 7)}
SLICES = {"gun_l": (-POD_X, -15, 7.6), "gun_r": (POD_X, -15, 7.6), "heavy": (0, 37, 9), "watch": (0, -29, 11),
          "radar": (0, -51, 0), "beacon_l": (-31, -54.2, 0), "beacon_r": (32, -54.2, 0), **FIRES}
TEETH = [(62, 29), (57, 33), (52, 29), (46, 34), (41, 29), (36, 33), (31, 29)]
PIECES = {
    "pod_l": [(0, 0), (26, 0), (26, 28), (0, 28)],
    "pod_r": [(67, 0), (93, 0), (93, 28), (67, 28)],
    "head": [(26, 0), (67, 0), (67, 28), (66, 28), (66, 32), *TEETH, (27, 32), (27, 28), (26, 28)],
    "leg_l": [(0, 28), (27, 28), (27, 109), (0, 109)],
    "thigh_r": [(66, 28), (93, 28), (93, 64), (86, 61), (80, 66), (74, 62), (66, 66)],
    "shin_r": [(66, 66), (74, 62), (80, 66), (86, 61), (93, 64), (93, 109), (66, 109)],
    "ram": [(27, 32), *TEETH[::-1], (66, 32), (66, 80), (27, 80)],
    "billet": [(27, 80), (66, 80), (66, 109), (27, 109)],
}


def char(r, x, y, n):
    INK.paint(r, x, y, "S" if n % 3 else "s", "damage")
    if n % 7 == 2:
        INK.paint(r, x, y, "Q" if n % 2 else "O", "glow")


def scars(r, state, shed=True):
    """Hurt: the port pod is torn off the head of its column, the starboard column holed, the vents smashed. Crippled: that column
    ends at the knee, the cab is gone and the weight hangs on one guide."""
    if not state:
        return
    for point, radius in (((27, 4, 7), 10), ((-8, -40, 11), 8), ((-27, 20, 7), 7), ((14, -30, 9.6), 6), ((-27, -26, 7), 7)):
        navy.scorch(r, at(*point), radius)
    sq.breach(INK, r, at(27, 0, 7))
    sq.breach(INK, r, at(-9, -42, 11), sq.GASH)
    sq.breach(INK, r, at(-27, 18, 7), sq.SPLIT)
    if state > 1:
        for point, radius in (((8, -38, 11), 9), ((-27, -2, 7), 9), ((-27, 34, 7), 7), ((30, -40, 9), 7), ((0, -26, 12), 6)):
            navy.scorch(r, at(*point), radius)
        sq.breach(INK, r, at(12, -30, 9.6), sq.SPLIT)
        sq.breach(INK, r, at(-27, -6, 7))
        sq.breach(INK, r, at(6, -40, 11), sq.GASH)
        sq.breach(INK, r, at(-28, 32, 7), sq.SPLIT)
        cx, cy = at(-5, -24.5, 13)
        INK.stamp(r, (cx, cy), ["s.Ns..s.", ".s..s.s."], layer="canopy", only="solid")
    if shed:
        navy.sever(r, PIECES["pod_l"], char)
        if state > 1:
            navy.sever(r, PIECES["shin_r"], char)


def pivot(r):
    ys, xs = np.nonzero(r.ramp != "")
    return int(round(xs.mean())), int(round(ys.mean()))


def blacken(r):
    """Forge black: the big steel planes drop toward soot and keep only their lit edges."""
    for part, steps in BLACKENED.items():
        on = (r.part == part) & (r.ramp == "gunmetal") & (r.layer == "hull")
        r.level[on] = np.maximum(1, r.level[on] - steps)


def render(pose=0, state=0, shed=True, build=None, paint=OXIDE):
    r = sq.render(INK, (build or model)(pose, paint), SIZE, CENTRE)
    if paint == OXIDE:
        blacken(r)
    details(r, pose, paint != OXIDE)
    scars(r, state, shed)
    return live.contour(r) if shed else r


def frames(build=None, paint=OXIDE):
    whole = [render(pose, state, True, build, paint) for state in range(3) for pose in range(POSES)]
    wreck = render(0, 2, False, build, paint)
    return whole + [sq.piece(INK, wreck, outline, n) for n, outline in enumerate(PIECES.values())]
