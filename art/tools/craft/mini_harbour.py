"""DROPFORGE, sector 2's mid-boss, jaws down the screen: a flying pair of foundry tongs. A hinge block with a lift pod on each shoulder, two
girder legs gripping a hot billet, and a drop hammer on a ram between them that rises, then strikes the billet into a shower of slag."""
import numpy as np

from forge import Model, SPINE, rect

from craft import navy, squadron as sq

SIZE = (93, 109)
CENTRE = (46.5, 55)
INK = sq.HARBOUR
POSES = 6
ARMOUR = [(-1, 0), (-.9, .7), (-.55, 1), (.55, 1), (.9, .7), (1, 0), (.7, -.4), (-.7, -.4)]
RAM = (0, -4, -8, 31, 20, 9)
HEAT = (0, 1, 2, 2, 1, 0)
POD_X = 31.5


def model(pose=0):
    m = Model()
    for side in (-1, 1):
        leg = [(side * 4, -30), (side * 20, -30), (side * 42.5, 41), (side * 26.5, 41)]
        m.slab(leg, 1, 6.4, "ochre", "leg", inset=.1, base=2.4, gain=3.4)
        rib = [(side * 10, -24), (side * 14.5, -24), (side * 35.5, 37), (side * 31, 37)]
        m.slab(rib, 6.4, 8, "ochre", "rib", inset=.1, base=2.9, gain=3.2)
        m.slab([(side * 19.5, 27), (side * 29, 27), (side * 33, 47), (side * 19.5, 47)], 1, 9.6, "steel", "pad", inset=.1, base=3.2, gain=4.2)
        x = side * POD_X
        m.slab([(side * 21, -45), (side * 28, -45), (side * 28, -32), (side * 21, -32)], 1, 5, "steel", "strut", inset=.08, base=2.6, gain=3.4)
        m.loft([(-51, x, 2, 3.6, 4.2), (-47, x, 2, 6, 6.4), (-31, x, 2, 6, 6.4), (-26, x, 2.4, 4, 4.6)], "gunmetal", "pod", profile=ARMOUR, base=3.4, gain=4.4)
        m.loft([(-53.6, x, 2.6, 3.8, 4), (-50.6, x, 2.6, 4.2, 4.4)], "steel", "nozzle", profile=ARMOUR, base=2.6, gain=3)
        for gx in (x - 2.3, x + 2.3):
            m.loft([(-27, gx, 4.6, 1.5, 1.9), (-17, gx, 4.6, 1.3, 1.7)], "steel", "barrel", profile=SPINE, base=3.4, gain=3.6, layer="guns", weight=1.5)
            m.loft([(-17.4, gx, 4.4, 1.9, 2.2), (-15, gx, 4.4, 1.9, 2.2)], "steel", "brake", profile=SPINE, base=2.6, gain=3.4, layer="guns", weight=1.3)
    m.slab(rect(-20, 30, 20, 44), 2, 8.4, "smoke", "billet", inset=.05, base=3, gain=3)
    dy = RAM[pose]
    m.loft([(-26, 0, 4, 2.6, 3), (-16 + dy, 0, 4, 2.6, 3)], "steel", "rod", profile=SPINE, base=3.6, gain=3.6)
    m.slab([(-9, -17 + dy), (9, -17 + dy), (10, -8 + dy), (8, -2 + dy), (-8, -2 + dy), (-10, -8 + dy)], 2.5, 10, "gunmetal", "ram", inset=.14, base=2.2, gain=3.4)
    m.slab(rect(-8.4, -2.4 + dy, 8.4, .6 + dy), 2.5, 8.6, "steel", "face", inset=.04, base=3, gain=3.6)
    head = [(-17, -49), (17, -49), (24, -42), (24, -29), (15, -21), (-15, -21), (-24, -29), (-24, -42)]
    m.slab(head, 0, 9.6, "gunmetal", "head", inset=.12, base=3.4, gain=4.4)
    m.slab(rect(-12, -45, 12, -31), 9.6, 11, "steel", "plate", inset=.08, base=3.1, gain=3.4)
    m.slab([(-8, -29.5), (8, -29.5), (6.5, -22.5), (-6.5, -22.5)], 9.6, 13, "gunmetal", "cab", inset=.2, base=3.8, gain=4.4)
    for side in (-1, 1):
        for k in range(3):
            y = 14 + k * 7.5
            x = (10 + (y + 24) * 21 / 61) * side
            m.paint([(x - 1.2 * side, y), (x + 5.8 * side, y), (x + 4.4 * side, y + 3.8), (x - 2.6 * side, y + 3.8)], "gunmetal", "rib", level=1)
        m.paint(rect(side * POD_X - 8, -45.6, side * POD_X + 8, -42.6), "ochre", "pod", shift=-.3)
    for k in range(4):
        m.paint([(-11 + k * 5.5, -17 + dy), (-8 + k * 5.5, -17 + dy), (-11 + k * 5.5, -11 + dy), (-14 + k * 5.5, -11 + dy)], "ochre", "ram", shift=-.2)
    m.paint(rect(-25, -50, 25, -45.4), "ochre", "head", shift=-.4)
    return m


def at(x, y, z=0.0):
    return navy.project((x, y, z), 0, CENTRE)


BILLETS = [("O", "M", "P", "M"), ("P", "O", "Q", "O"), ("R", "Q", "R", "Q")]
SCALE = [(-17, 31, 7, 3), (-4, 33, 9, 2), (9, 31, 6, 4), (-12, 38, 8, 3), (3, 39, 11, 3), (-19, 36, 3, 4)]


def billet(r, heat):
    """The billet is its own light: a red bar under plates of scale at rest, yellow as the hammer lifts, near white under the blow."""
    top, front, core, crust = BILLETS[heat]
    for y, x in zip(*np.nonzero(r.part == "billet")):
        INK.paint(r, x, y, front if r.height[y, x] < 7.6 else top, "glow")
    if heat < 2:
        for sx, sy, w, h in SCALE[:(6, 3)[heat]]:
            x0, y0 = at(sx, sy, 8.4)
            for y in range(y0, y0 + h):
                for x in range(x0, x0 + w):
                    if r.part[y, x] == "billet" and r.height[y, x] >= 7.6:
                        INK.paint(r, x, y, crust, "glow")
    x0, y0 = at(-16, 37, 8.4)
    for x in range(x0, x0 + 33):
        if heat and r.part[y0, x] == "billet":
            INK.paint(r, x, y0, core, "glow")
            if heat == 2:
                INK.paint(r, x, y0 - 1, core, "glow")


def details(r, pose):
    dy = RAM[pose]
    # cab glass, hinge pin, plate vents
    cx, cy = at(-5, -24.5, 13)
    INK.stamp(r, (cx, cy), ["vVvvNNnn.."[:10], "NNNNnnnn"], layer="canopy", only="solid")
    px, py = at(-12, -45, 11)
    INK.stamp(r, (px + 3, py + 2), ["2222.2222.2222.222", "0000.0000.0000.000", "..................", "2222.2222.2222.222", "0000.0000.0000.000"], only="solid")
    hx, hy = at(0, -35, 11)
    INK.stamp(r, (hx - 3, hy + 2), ["a5555b", "5cccc2", "5c11c2", "5c11c2", "5cccc2", "b2222a"], only="solid")
    # leg rivets, a ram on each leg from the hinge block
    for side in (-1, 1):
        for k in range(5):
            y = -16 + k * 12
            x = (7.5 + (y + 30) * 22.5 / 71) * side
            qx, qy = at(x, y, 6.4)
            INK.paint(r, qx, qy, "5" if side < 0 else "4")
            INK.paint(r, qx, qy + 1, "1")
        ax, ay = at(side * 22, -27, 5)
        bx, by = at(side * 24.5, -8, 7)
        for n, (qx, qy) in enumerate(navy.line((ax, ay), (bx, by))):
            INK.paint(r, qx, qy, "e" if n % 5 < 3 else "c")
            INK.paint(r, qx + 1, qy, "b")
        INK.stamp(r, (bx - 1, by), ["d5d", "c3b", ".1."], only="solid")
        # pad teeth against the billet, pod exhaust, marker lamps
        tx, ty = at(side * 21.5, 32, 9.4)
        for k in range(0, 11, 2):
            INK.paint(r, tx - (0 if side > 0 else 0), ty + k, "0")
        nx, ny = at(side * POD_X, -53.6, 4.6)
        INK.stamp(r, (nx - 1, ny - 2), [".PP.", "PRRP"], layer="glow")
        lx, ly = at(side * 39, 40, 6.4)
        INK.paint(r, lx, ly, "J", "glow")
    # hammer face: a dark striking edge, and the piston's collar
    fx, fy = at(-8.4, .6 + dy, 2.5)
    INK.stamp(r, (fx, fy - 1), ["0" * 17], only="solid")
    kx, ky = at(0, -17 + dy, 10)
    INK.stamp(r, (kx - 3, ky - 1), ["d5555c", "c2222b"], only="solid")
    billet(r, HEAT[pose])


FIRES = {"fire_1": (-22, -38, 5), "fire_2": (27, 6, 8), "fire_3": (-6, -38, 11), "fire_4": (26, 12, 7)}
SLICES = {"gun_l": (-POD_X, -15, 4.6), "gun_r": (POD_X, -15, 4.6), "heavy": (0, 37, 8), "nozzle_l": (-POD_X, -53, 4), "nozzle_r": (POD_X, -53, 4), **FIRES}
PIECES = {
    "pod_l": [(0, 0), (23, 0), (23, 48), (0, 48)],
    "pod_r": [(70, 0), (93, 0), (93, 48), (70, 48)],
    "head": [(23, 0), (70, 0), (70, 31), (66, 28), (60, 33), (54, 29), (48, 34), (42, 29), (36, 33), (30, 28), (23, 31)],
    "leg_l": [(0, 48), (23, 48), (23, 31), (30, 28), (36, 33), (38, 60), (30, 74), (27, 109), (0, 109)],
    "thigh_r": [(93, 48), (70, 48), (70, 31), (66, 28), (60, 33), (57, 60), (62, 70), (93, 70)],
    "shin_r": [(62, 70), (93, 70), (93, 109), (66, 109), (66, 78), (63, 74)],
    "ram": [(36, 33), (42, 29), (48, 34), (54, 29), (60, 33), (57, 60), (38, 60)],
    "billet": [(27, 78), (66, 78), (66, 109), (27, 109)],
}


def char(r, x, y, n):
    INK.paint(r, x, y, "S" if n % 3 else "s", "damage")
    if n % 7 == 2:
        INK.paint(r, x, y, "Q" if n % 2 else "O", "glow")


def scars(r, state, shed=True):
    """Hurt: the port pod is torn off at its strut, the starboard leg holed, the vents smashed. Crippled: that leg ends at the knee,
    the cab is gone and the billet hangs from one jaw."""
    if not state:
        return
    for point, radius in (((24, 4, 8), 10), ((-8, -40, 11), 8), ((-32, 20, 8), 7), ((14, -30, 9.6), 6), ((-20, -36, 6), 7)):
        navy.scorch(r, at(*point), radius)
    sq.breach(INK, r, at(23, 0, 8))
    sq.breach(INK, r, at(-9, -42, 11), sq.GASH)
    sq.breach(INK, r, at(-33, 18, 8), sq.SPLIT)
    if state > 1:
        for point, radius in (((8, -38, 11), 9), ((-26, -2, 8), 9), ((-36, 34, 8), 7), ((30, -40, 6), 7), ((0, -26, 12), 6)):
            navy.scorch(r, at(*point), radius)
        sq.breach(INK, r, at(27, 12, 8), sq.GASH)
        sq.breach(INK, r, at(12, -30, 9.6), sq.SPLIT)
        sq.breach(INK, r, at(-27, -6, 8))
        sq.breach(INK, r, at(6, -40, 11), sq.GASH)
        sq.breach(INK, r, at(-38, 32, 8), sq.SPLIT)
        cx, cy = at(-5, -24.5, 13)
        INK.stamp(r, (cx, cy), ["s.Ns..s.", ".s..s.s."], layer="canopy", only="solid")
    if shed:
        navy.sever(r, PIECES["pod_l"], char)
        if state > 1:
            navy.sever(r, PIECES["shin_r"], char)


def pivot(r):
    ys, xs = np.nonzero(r.ramp != "")
    return int(round(xs.mean())), int(round(ys.mean()))


def render(pose=0, state=0, shed=True):
    r = sq.render(INK, model(pose), SIZE, CENTRE)
    details(r, pose)
    scars(r, state, shed)
    return r


def frames():
    whole = [render(pose, state) for state in range(3) for pose in range(POSES)]
    wreck = render(0, 2, shed=False)
    return whole + [sq.piece(INK, wreck, outline, n) for n, outline in enumerate(PIECES.values())]
