"""GRAPNEL, sector 1's mid-boss, bow down the screen: an anchor that flies. A long shank with a carrier's striped deck, a stock across the
stern carrying two funnels and the engines, and two great arms sweeping back from the bow to gun flukes. Deck doors part over the mortar."""
import numpy as np

import forge
from scipy import ndimage
from forge import Model, SPINE, ngon, rect

from craft import navy

SIZE = (109, 107)
CENTRE = (54.5, 53)
POSES = 3
ARMOUR = [(-1, 0), (-.9, .7), (-.55, 1), (.55, 1), (.9, .7), (1, 0), (.7, -.4), (-.7, -.4)]
ARM = [(6, 42, 28, 2.0, 5.4), (17, 40, 24, 2.0, 5.8), (27, 35, 16, 2.0, 6.0), (35, 29, 6, 2.0, 5.8), (41, 22, -6, 2.0, 5.0), (46, 12, -19, 2.0, 4.0), (50, -4, -29, 2.0, 2.6), (52.5, -17, -31, 2.0, 1.2)]
POD_X = 39.5


def model():
    m = Model()
    m.wing(ARM, "oxblood", "arm", crest=.42, base=3.2, gain=7.5)
    m.loft([(-41, 0, 0, 8.5, 6.5), (-33, 0, 0, 12, 8), (12, 0, 0, 12, 8), (34, 0, 0, 8.5, 7), (45, 0, 0, 3, 4.5), (48, 0, 0, 1, 2)], "oxblood", "shank",
           profile=ARMOUR, base=3.4, gain=4.4)
    m.slab([(-7.5, -30), (7.5, -30), (7.5, 12), (5.5, 21), (-5.5, 21), (-7.5, 12)], 8, 9.2, "steel", "deck", inset=.04, base=2.7, gain=3)
    m.slab([(-6.5, 22), (6.5, 22), (5, 36), (-5, 36)], 7, 10.6, "oxblood", "house", inset=.22, base=3.6, gain=4.4)
    m.slab(rect(-27, -46, 27, -36.5), 1.5, 6.5, "oxblood", "stock", inset=.1, base=3.3, gain=4.4)
    for x in (-6.5, 6.5):
        m.slab(ngon(x, -40.5, 5.0, 8, ry=5.4, turn=22.5), 6.5, 14, "steel", "funnel", inset=.14, base=3.3, gain=4.2)
    for x in (-25.5, 25.5):
        m.loft([(-51, x, 2.2, 3.2, 3.6), (-47, x, 2, 5, 5.6), (-37, x, 2, 5.2, 5.8), (-31, x, 2, 3.2, 4)], "oxblood", "engine", profile=ARMOUR, base=3.4, gain=4.2)
        m.loft([(-53.4, x, 2.6, 3.4, 3.6), (-50.6, x, 2.6, 3.8, 4)], "steel", "nozzle", profile=ARMOUR, base=2.6, gain=3)
    for side in (-1, 1):
        x = POD_X * side
        m.loft([(-1, x, 3.6, 3.4, 4), (4, x, 3.4, 5.6, 6.2), (17, x, 3.4, 5.6, 6.2), (22, x, 3.6, 4, 4.6)], "oxblood", "pod", profile=ARMOUR, base=3.5, gain=4.4)
        for gx in (x - 2.4, x + 2.4):
            m.loft([(20, gx, 5.2, 1.5, 1.9), (31.5, gx, 5.2, 1.3, 1.7)], "steel", "barrel", profile=SPINE, base=3.4, gain=3.6, layer="guns", weight=1.5)
            m.loft([(31, gx, 5.0, 1.9, 2.2), (33.6, gx, 5.0, 1.9, 2.2)], "steel", "brake", profile=SPINE, base=2.6, gain=3.4, layer="guns", weight=1.3)
    m.paint(rect(-60, 3.2, 60, 6.0), "ivory", "pod", shift=-.3)
    m.paint(rect(-12.5, -27.5, 12.5, -24.5), "ivory", "shank", shift=-.3)
    m.paint([(-13, 24), (0, 31), (13, 24), (13, 27), (0, 34), (-13, 27)], "ivory", "shank", "house", shift=-.3)
    for side in (-1, 1):
        m.paint([(side * 44, -9), (side * 53, -15), (side * 53, -11), (side * 44, -5)], "ivory", "armR" if side > 0 else "armL", shift=-.2)
    m.paint(rect(-60, -40, 0, 60), "oxblood", "armL", shift=.7)
    m.paint(rect(0, -40, 60, 60), "oxblood", "armR", shift=-.7)
    m.paint(rect(-13, -22, 13, 18), "oxblood", "shank", shift=-.25)
    return navy.deepen(m, .4)


def at(x, y, z=0.0):
    return navy.project((x, y, z), 0, CENTRE)


DECK_Z = 9.2
BAY = (-23, 26)
TUBE = ["232", "2d1", "111"]
LIT = ["aAa", "AYA", "aAa"]
OPENING = (0, 2, 5)


def leaf(rows):
    out = ["4444444"]
    for n in range(1, rows - 1):
        out.append("4322232" if n % 8 == 7 else "43a3a32" if n % 8 == 2 else "433a332" if n % 8 == 3 else "4333332")
    return out + ["3222221"]


def doors(r, pose):
    """The mortar bay runs half the deck under two sliding leaves; pose 0 shut, 1 ajar, 2 open with every tube lit."""
    x, y = at(-7, BAY[0], DECK_Z)
    rows, gap = BAY[1], OPENING[pose]
    if gap:
        navy.stamp(r, (x, y), ["1" * 14] + ["0" * 14] * (rows - 1), only="solid")
        for k in range(6):
            for col in (3, 8):
                navy.stamp(r, (x + col, y + 2 + k * 4), TUBE, only="solid")
                if pose == 2:
                    navy.stamp(r, (x + col, y + 2 + k * 4), LIT, layer="glow", only="solid")
        for col in range(x + 7 - gap, x + 7 + gap):
            navy.paint(r, col, y + rows - 1, "5")
            if pose == 2:
                navy.paint(r, col, y, "d", "glow")
    navy.stamp(r, (x - gap, y), leaf(rows), only="solid")
    navy.stamp(r, (x + 7 + gap, y), leaf(rows), only="solid")
    for row in range(1, rows - 1, 2):
        navy.paint(r, x + 6 - gap, y + row, "a")
        navy.paint(r, x + 7 + gap, y + row, "a")
    if gap == 2:
        for row in range(1, rows - 1):
            navy.paint(r, x + 7 - gap, y + row, "0")


def plate(r, part, body, lit, shade):
    """Give a flat part a floor, a lit lip on its upper-left edge and a dark one on its lower-right."""
    on = r.part == part
    for y, x in zip(*np.nonzero(on)):
        up = not on[y - 1, x] or not on[y, x - 1]
        down = not on[y + 1, x] or not on[y, x + 1]
        navy.paint(r, x, y, lit if up and not down else shade if down and not up else body)


def ribs(r):
    """Plate seams across each arm and a spar seam along it."""
    for side in (-1, 1):
        name = "armR" if side > 0 else "armL"
        for x, low, high, z, t in ARM[1:6]:
            for px, py in navy.line(at(side * x, low, z + 1), at(side * x, high, z + 1)):
                if r.part[py, px] == name and navy.solid(r, px, py - 1) and navy.solid(r, px, py + 1):
                    r.level[py, px] = max(0, r.level[py, px] - 1)
        for (xa, la, ha, za, ta), (xb, lb, hb, zb, tb) in zip(ARM, ARM[1:]):
            a, b = at(side * xa, la + (ha - la) * .74, za + ta * .5), at(side * xb, lb + (hb - lb) * .74, zb + tb * .5)
            for px, py in navy.line(a, b):
                if r.part[py, px] == name and (px + py) % 6:
                    r.level[py, px] = max(0, r.level[py, px] - 1)


def details(r):
    plate(r, "deck", "2", "4", "1")
    ribs(r)
    x, y = at(-7.5, -30, DECK_Z)
    # flight deck: a bone threshold bar, the centre line, tie-downs
    navy.stamp(r, (x + 2, y + 2), ["ttttttttttt", "ggggggggggg"], only="solid")
    navy.stamp(r, (x + 7, y + 6), ["w", "w", "w", ".", ".", "w", "w", "w", ".", ".", "w", "w"], only="solid")
    for dx in (3, 11):
        for dy in (7, 12):
            navy.stamp(r, (x + dx, y + dy), ["3", "1"], only="solid")
    fx, fy = at(-7.5, 6, DECK_Z)
    navy.stamp(r, (fx + 1, fy), [".............", ".............", "...t.....t...", "....t...t....", ".....t.t.....", "......t......", ".............", "....34443....", "....32221...."], only="solid")
    for side in (-1, 1):
        for k in range(4):
            px, py = at(side * 11.6, -20 + k * 9, 3.6)
            navy.paint(r, px, py, "y", "glow")
            navy.paint(r, px, py + 1, "j")
    # funnels: soot mouths and a bone band
    for fxm in (-6.5, 6.5):
        cx, cy = at(fxm, -40.5, 12.5)
        navy.stamp(r, (cx - 3, cy - 3), ["..111..", ".10001.", "1000001", "1000001", "1000001", ".10001.", "..111.."], only="solid")
        bx, by = at(fxm, -35.6, 9)
        navy.stamp(r, (bx - 4, by), ["tttttttt"], only="solid")
    # bridge glass
    hx, hy = at(-4, 30, 10.6)
    navy.stamp(r, (hx, hy), ["cCccNNnn", "NNNNnnnn"], layer="canopy", only="solid")
    # shoulder seams down the shank, hatch hinges, stock rivets
    for side in (-1, 1):
        sx, sy = at(side * 9.5, -30, 6)
        for row in range(0, 50, 1):
            if row % 9 != 4:
                navy.paint(r, sx, sy + row, "j" if side > 0 else "m") if navy.solid(r, sx, sy + row) and r.ramp[sy + row, sx] == "oxblood" else None
        for px in (14, 20):
            qx, qy = at(side * px, -41, 6.5)
            navy.paint(r, qx, qy, "p" if side < 0 else "r")
            navy.paint(r, qx + 1, qy + 1, "j")
    # engine fire at the stern, running lamps on the flukes
    for xm in (-25.5, 25.5):
        nx, ny = at(xm, -53.4, 4.4)
        navy.stamp(r, (nx - 1, ny - 2), [".ee.", "eHHe"], layer="glow")
    for side in (-1, 1):
        lx, ly = at(side * 51, -27, 3.4)
        navy.paint(r, lx, ly, "Y", "glow")


BLOWN = ["..XxXX...", ".Xx00xXX.", "Xx0200x0X", "x000x2000", "x02000x0x", "Xx00200xX", ".Xx0x0xX.", "..XXxxX.."]
GASH = [".XX.X.", "Xx0xX.", "x0200x", "x00x0X", "Xx200x", ".x00xX", "..XxX."]
SPLIT = ["XX....", "x0X...", ".x0X..", "..x0XX", "...x0x", "....xX"]
SCORCH = [".xX.x..", "xXxXXx.", "XxXxXXx", ".XXxXx.", "..xX..."]
FIRES = {"fire_1": (-11, 36, 5), "fire_2": (6.5, -40.5, 14), "fire_3": (11, 36, 5), "fire_4": (-3, 14, 9.2), "fire_5": (-20, -41, 6.5)}
STUMP = ["-----....", "-XxXX-...", "Xx00xXX..", "x0200x0X.", "x000x200x", "Xx02000xX", ".Xx0x0xX.", "..XXxxX.."]


def char(r, x, y, n):
    navy.paint(r, x, y, "x" if n % 3 else "0", "damage")
    if n % 7 == 2:
        navy.paint(r, x, y, "f" if n % 2 else "E", "glow")


def scars(r, state, shed=True):
    """Hurt: the port arm is gone at its root, a funnel with it, the deck opened. Crippled: the other arm too, both funnels,
    a bite out of the stock; only the shank and its bay are left."""
    if not state:
        return
    for point, radius in (((27, 20, 6), 9), ((-23, -42, 6.5), 7), ((-8, 2, 5), 8), ((8, 32, 5), 6), ((-34, 28, 6), 7), ((40, -4, 5), 6)):
        navy.scorch(r, at(*point), radius)
    cx, cy = at(6.5, -40.5, 14)
    navy.stamp(r, (cx - 4, cy - 4), STUMP, layer="damage")
    navy.breach(r, at(27, 20, 6), BLOWN)
    navy.breach(r, at(-12, -2, 5), SPLIT)
    navy.breach(r, at(-6, 9, DECK_Z), GASH)
    navy.breach(r, at(8, 30, 5), SPLIT)
    navy.breach(r, at(-33, 27, 6), SCORCH)
    if state > 1:
        for point, radius in (((0, -12, 5), 10), ((-6, -40, 8), 8), ((22, -42, 6.5), 7), ((0, 30, 8), 8), ((-9, 20, 5), 7)):
            navy.scorch(r, at(*point), radius)
        cx, cy = at(-6.5, -40.5, 14)
        navy.stamp(r, (cx - 4, cy - 4), [row[::-1] for row in STUMP], layer="damage")
        navy.breach(r, at(-23, -44, 6.5), GASH)
        navy.breach(r, at(3, -27, DECK_Z), SCORCH)
        navy.breach(r, at(9, -14, 5), GASH)
        navy.breach(r, at(-4, 27, 9), BLOWN)
        navy.breach(r, at(16, -43, 6.5), SPLIT)
    if shed:
        navy.sever(r, PIECES["arm_l"], char)
        if state > 1:
            navy.sever(r, PIECES["arm_r"], char)
            navy.sever(r, BITE, char)


def cut(whole, outline):
    """One piece of the battered ship: charred where it parted, a few embers still alight."""
    r = navy.clone(whole)
    h, w = r.ramp.shape
    yy, xx = np.mgrid[0:h, 0:w] + .5
    keep = forge.inside(np.array(outline, float), xx, yy)
    was = r.ramp != ""
    r.ramp[~keep] = ""
    r.layer[~keep] = ""
    lost = was & ~keep
    edge = [(x, y) for y, x in zip(*np.nonzero(r.ramp != ""))
            if any(0 <= x + dx < w and 0 <= y + dy < h and lost[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for n, (x, y) in enumerate(sorted(edge, key=lambda p: (p[1], p[0]))):
        navy.paint(r, x, y, "x" if n % 3 else "0", "damage")
        if n % 7 == 2:
            navy.paint(r, x, y, "f" if n % 2 else "E", "glow")
    navy.trim(r)
    label, count = ndimage.label(r.ramp != "", structure=np.ones((3, 3)))
    for n in range(1, count + 1):
        if (label == n).sum() < 10:
            r.ramp[label == n] = r.layer[label == n] = ""
    return r


def pivot(r):
    ys, xs = np.nonzero(r.ramp != "")
    return int(round(xs.mean())), int(round(ys.mean()))


PIECES = {
    "arm_l": [(0, 12), (12, 12), (22, 30), (26, 50), (30, 62), (36, 70), (42, 78), (46, 90), (40, 100), (0, 100)],
    "arm_r": [(109, 12), (97, 12), (87, 30), (84, 50), (79, 62), (73, 70), (68, 78), (63, 90), (68, 100), (109, 100)],
    "stock": [(14, 0), (95, 0), (95, 22), (70, 22), (66, 26), (60, 22), (54, 27), (48, 22), (42, 25), (38, 22), (14, 22)],
    "aft": [(38, 22), (42, 25), (48, 22), (54, 27), (60, 22), (66, 26), (70, 22), (72, 50), (66, 54), (60, 49), (54, 55), (48, 50), (42, 54), (36, 50)],
    "bow": [(36, 50), (42, 54), (48, 50), (54, 55), (60, 49), (66, 54), (72, 50), (79, 62), (73, 70), (68, 78), (63, 90), (58, 107), (50, 107), (46, 90), (42, 78), (36, 70), (30, 62)],
}
BITE = [(8, 0), (30, 0), (27, 9), (31, 15), (25, 24), (8, 24)]
SLICES = {"gun_l": (-39.5, 34, 5), "gun_r": (39.5, 34, 5), "heavy": (0, -4, DECK_Z),
          "smoke_l": (-6.5, -40.5, 14), "smoke_r": (6.5, -40.5, 14), "radar": (0, -26, 10), "beacon_l": (-51, -26, 5), "beacon_r": (51, -26, 5), **FIRES}


def render():
    r = forge.render(model(), SIZE, centre=CENTRE)
    navy.tidy(r)
    navy.lift_edges(r)
    return r


def frames():
    base = render()
    details(base)
    out = []
    for state in range(3):
        for pose in range(POSES):
            r = navy.clone(base)
            doors(r, pose)
            scars(r, state)
            out.append(r)
    wreck = navy.clone(base)
    doors(wreck, 0)
    scars(wreck, 2, shed=False)
    return out + [cut(wreck, outline) for outline in PIECES.values()]
