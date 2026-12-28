"""MANTA, the armoured missile hunter: a broad slab wing carrying launcher boxes on its shoulders."""
import numpy as np

from craft import rig
from craft.airframe import family, sheet, spine
from sculpt import Model

W, H = 55, 49
MARKS = {"nozzle_l": (-3.4, 22.6, 3.2), "nozzle_r": (3.4, 22.6, 3.2), "gun_l": (-4.9, -19.4, 3.6), "gun_r": (4.9, -19.4, 3.6),
         "tip_l": (-26, 9.6, 2.4), "tip_r": (26, 9.6, 2.4), "case_l": (-6.6, -13, 3.4), "case_r": (6.6, -13, 3.4), "wound": (20, 4, 2.6)}
TOUCH = {
    1: [(16, 31, "3"), (17, 32, "3"), (17, 33, "3"), (40, 21, "b"), (37, 22, "b"), (37, 23, "w"), (37, 26, "w")],
    5: [(14, 21, "nnbb"), (17, 22, "b"), (17, 23, "w"), (17, 24, "w"), (17, 25, "w"), (17, 26, "w"), (20, 26, "w"), (17, 27, "3"), (32, 34, "2"),
        (31, 35, "22"), (35, 35, "2"), (34, 36, "22")],
    2: [(21, 21, '4442544233322'), (21, 22, '4442544233322'), (21, 23, '4442544233322'), (21, 24, '4442544233322'), (21, 25, '4442544233322'), (21, 27, '4442544233322'), (21, 28, '4442544233322'), (21, 29, '4442544233322'), (21, 30, '4442544233322'), (21, 31, '4442544233322'), (21, 32, '4442544233322'), (21, 33, '4442544233322'), (21, 37, '344254423332'), (21, 38, '344254423332'), (21, 39, '344254423332'), (21, 40, '344254423332')],
    3: [(21, 21, '44442544233322'), (21, 22, '44442544233322'), (21, 23, '44442544233322'), (21, 24, '44442544233322'), (21, 25, '44442544233322'), (21, 27, '44442544233322'), (21, 28, '44442544233322'), (21, 29, '44442544233322'), (21, 30, '44442544233322'), (21, 31, '44442544233322'), (21, 32, '44442544233322'), (21, 33, '44442544233322'), (21, 37, '2444254423332'), (21, 38, '2444254423332'), (21, 39, '2444254423332'), (21, 40, '2444254423332')],
    4: [(21, 21, '44442444322322'), (21, 22, '44442444322322'), (21, 23, '44442444322322'), (21, 24, '44442444322322'), (21, 25, '44442444322322'), (21, 27, '44442444322322'), (21, 28, '44442444322322'), (21, 29, '44442444322322'), (21, 30, '44442444322322'), (21, 31, '44442444322322'), (21, 32, '44442444322322'), (21, 33, '44442444322322')],
}


def sculpt(ail=(0, 0), elev=0, rudder=0, brake=False, recoil=(), rounds=(0, 0), hurt=0):
    """ail and elev: 1 up, -1 down, port then starboard. rudder: how far the fins' trailing edges swing to starboard. rounds: how far back the
    missiles sit on their rails, port then starboard, None when they have gone. hurt: hull points lost."""
    m = Model(W, H, axis_z=3.4)
    family(m)
    X, Y = m.X, m.Y
    back = lambda name: 1.4 if name in recoil else 0
    m.material("ochre", "amber", lo=1, hi=2, bias=-.25)
    m.material("armour", "slate", bias=-.1, lo=1)
    m.material("port", "fire", flat=3)
    m.material("starboard", "jade", flat=3)

    wing = m.poly([(5, -11), (17, -9.5), (26.4, -1), (26.4, 9.5), (22, 14.5), (15.5, 11.5), (10.5, 17), (5, 17)], mirror=True)
    m.add("wing", wing, 2.4 + m.airfoil(wing, 1.5, .3), 1.8, layer="airframe", under="underwing")
    stab = m.poly([(4, 16), (15, 20.5), (15, 24), (4, 23)], mirror=True)
    m.add("tail", stab, 2.6 + m.airfoil(stab, .8, .4), 2.2, layer="airframe", under="underwing")
    rig.surfaces(m)
    m.material("board", "amber", flat=2, keep=True)
    for side, way in zip((-1, 1), ail):
        if way:
            a, b = ((-26.4, 6.4), (-16, 8.6)) if side < 0 else ((16, 8.6), (26.4, 6.4))
            rig.hinge(m, "wing", X * side > 15.5, a, b, way, ("lifted", "dropped"))
    if elev:
        rig.hinge(m, "tail", X > 0, (4, 19), (15, 20.8), elev, ("raised", "lowered"))
        rig.hinge(m, "tail", X < 0, (-15, 20.8), (-4, 19), elev, ("raised", "lowered"))
    if brake:
        rig.hinge(m, "wing", (X > 8.6) & (X < 15.5), (8.6, 12.8), (15.5, 9.6), 1, ("board", "board"), angle=50)
        rig.hinge(m, "wing", (X < -8.6) & (X > -15.5), (-15.5, 9.6), (-8.6, 12.8), 1, ("board", "board"), angle=50)

    hull = m.poly([(2.2, -19), (5.2, -14), (6.8, -6), (6.8, 12), (6, 21), (0, 21)], mirror=True)
    m.add("hull", hull, 2.8 + m.bevel(hull, 3.4, 2.2), 1.0, mat="hull", layer="airframe", under="belly")
    spine(m, "back", [-21.5, -19, -14, -6, 6, 16], [.8, 1.8, 2.6, 2.8, 2.6, 1.2], [4.0, 6.0, 7.8, 8.6, 8.2, 6.4], mat="hull",
          layer="airframe", under="belly", relief=.8)

    block = m.rect(1.2, 16, 5.6, 22.8, mirror=True)
    m.add("engines", block, 3.2 + m.bevel(block, 2.6, 1.3), 1.4, mat="metal", layer="airframe", under="belly")
    m.paint(Y > 20.6, "nozzle", on=["engines"])
    m.paint(Y > 20.6, "nozzle", on=["engines"], under=True)

    glass = m.ellipse(0, -11.5, 2.6, 3.8)
    dome = np.sqrt(np.clip(1 - (X / 2.6) ** 2 - ((Y + 11.5) / 3.8) ** 2, 0, 1))
    m.add("canopy", glass, 7.6 + 1.8 * dome, 5.0, mat="canopy", layer="canopy")

    rack = m.poly([(8.4, -12), (16, -12), (16, 1), (14, 3.4), (8.4, 3.4)], mirror=True)
    m.add("racks", rack, 2.9 + m.bevel(rack, .6, .8), 1.2, mat="duct", layer="airframe", under="belly", weight=1.3)
    m.material("round", "steel", lo=3, hi=5, bias=.2)
    m.material("warhead", "fire", lo=1, hi=2, bias=-.1)
    for side, back_by in zip((-1, 1), rounds):
        here = X * side > 0
        if back_by != 0:
            m.paint(rack & here, "armour", on=["wing"])
        if back_by is None:
            continue
        for name, x in (("round_a", 10.3), ("round_b", 14.1)):
            name += "lr"[side > 0]
            ys, rs, hs = [-16.6 + back_by, -15 + back_by, -13.4 + back_by, 1.4, 2.4], [.3, 1.2, 1.55, 1.55, 1.0], [.6, 1.4, 1.7, 1.7, 1.2]
            r, h = np.interp(Y, ys, rs), np.interp(Y, ys, hs)
            inside = (np.abs(X - side * x) < r) & (Y > ys[0]) & (Y < ys[-1])
            arc = np.sqrt(np.clip(1 - ((X - side * x) / np.maximum(r, .01)) ** 2, 0, 1))
            m.add(name, inside, np.where(inside, 3.3 + h * arc, 0), np.where(inside, 3.3 - .8 * arc, 3.3), mat="round", layer="airframe", under="belly", weight=1.6)
            m.paint(Y < -13.2 + back_by, "warhead", on=[name])
            m.paint((Y > -1.2), "slate", on=[name])
    kick = np.where(X > 0, back("gun_r"), back("gun_l"))
    chin = m.rect(4.1, -19.4, 5.7, -13, mirror=True) & (Y > -19.4 + kick)
    m.add("chin", chin, 3.0 + .9 * np.sqrt(np.clip(1 - ((np.abs(X) - 4.9) / .8) ** 2, 0, 1)), 2.0, mat="slate", layer="airframe", under="belly", weight=1.6)
    m.paint(Y < -17.2 + kick, "metal", on=["chin"])

    for side in (-1, 1):
        fin = m.poly([(side * 7.4, 10), (side * 8.5, 10), (side * 8.5, 17), (side * 8.5 + rudder, 22.4), (side * 7.4 + rudder, 22.4), (side * 7.4, 17)])
        rise = np.interp(Y, [10, 16.5, 21, 22.4], [.2, 5.0, 5.0, 3.4])
        m.add(f"fin{side}", fin, 4.2 + rise, 3.4, layer="airframe", weight=2.2)
        m.paint(fin & (Y > 19.4), "ochre", on=[f"fin{side}"])
        m.paint(fin & (Y > 12) & (Y <= 19.4), "slate", on=[f"fin{side}"])

    tip = m.poly([(21.6, -8), (28, -8), (28, 16), (20, 16)], mirror=True)
    band = m.poly([(19.6, -8), (21.6, -8), (20, 16), (18, 16)], mirror=True)
    for under in (False, True):
        m.paint(tip, "slate", on=["wing"], under=under)
        m.paint(band, "ochre", on=["wing"], under=under)
        m.paint(np.abs(X) > 12.4, "slate", on=["tail"], under=under)
    m.paint(Y < -17.4, "slate", on=["hull", "back"])
    m.paint((Y > -5.6) & (Y < -3.8), "ochre", on=["back"])
    m.paint((np.abs(X) < 2) & (Y > -14) & (Y < 2), "duct", on=["hull"], under=True)

    m.line([(2.8, 2), (6.4, 2)], on="hull", mirror=True)
    m.line([(-2.6, 2), (2.6, 2)], on="back")
    m.line([(3, 12), (6.4, 12)], on="hull", mirror=True)
    m.line([(-1.8, -11), (1.8, -11)], on="canopy", mat="canopy", tone=1)
    m.line([(7, 2), (25, 8)], on="wing", mirror=True, under=True)
    m.dot(-25.6, 8, "wing", "port", 3, glow=True)
    m.dot(25.6, 8, "wing", "starboard", 3, glow=True)
    if hurt:
        wounds(m, hurt)
    return m


def wounds(m, lost):
    """One hull point gone: soot over the port launcher. Two: a panel off the starboard wing. Three: the port tip chewed and the nose burnt."""
    Y = m.Y
    rig.scars(m)
    m.paint(m.poly([(-17.4, -8), (-9, -9.6), (-8.4, 2), (-12, 5.6), (-18, 3)]), "soot", on=["wing", "racks", "hull"])
    m.paint(m.poly([(-13, 5.6), (-10.6, 4.4), (-9.6, 8.6), (-12.2, 9)]), "soot", on=["wing"])
    if lost < 2:
        return
    panel = m.poly([(17.6, .4), (22, 1.6), (22.4, 7.4), (18.2, 6.2)])
    m.paint(m.poly([(16.4, -1.4), (23.4, 0), (24, 9), (17, 7.8)]), "grime", on=["wing"])
    m.paint(panel, "hole", on=["wing"])
    m.paint(panel & (Y > 3.4) & (Y < 4.5), "rib", on=["wing"])
    m.paint(m.poly([(1.6, 16.4), (5.2, 16.4), (5.2, 19.8), (1.6, 19.8)]), "soot", on=["engines"])
    if lost < 3:
        return
    m.paint(m.poly([(-26.4, 2), (-21, 0), (-19.6, 8), (-25, 12)]), "grime", on=["wing"])
    m.paint(m.poly([(-24.8, 5), (-22, 4.2), (-21.6, 8), (-24, 9.4)]), "hole", on=["wing"])
    m.paint(m.poly([(-2.4, -19), (2.4, -19), (2.8, -15.6), (-2.6, -14.6)]), "soot", on=["hull", "back"])
    m.paint(m.poly([(-5.2, 17), (-2.2, 17), (-2.2, 20.4), (-5.2, 20.4)]), "hole", on=["engines"])


def blast(side):
    """A launcher as its missiles leave: fire in its mouth."""
    return lambda f, i, pal: rig.stamp(f, pal, (side * 12.2 - 1, -11.6, 3.4), ["WW", "FF"], glow=True)


def bay(f, i, pal):
    """The torpedo doors in the back stand open: the lids on edge along the hull's shoulders, the dark of the bay and a yellow warhead in it."""
    box = lambda x0, x1, y0, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    for side in (-1, 1):
        for outline, key in ((box(side * 3.0, side * 5.0, 2.8, 11.4), "q"), (box(side * 3.0, side * 5.0, 6.2, 8.2), "d"), (box(side * 5.0, side * 7.0, 2.4, 11.8), "5")):
            ys, xs = np.nonzero(rig.region(f, "hull", outline))
            for x, y in zip(xs, ys):
                rig.ink(f, pal, x, y, key)


STATES = [
    ("hurt.1", dict(hurt=1), None), ("hurt.2", dict(hurt=2), None), ("hurt.3", dict(hurt=3), None),
    ("ail_l.up", dict(ail=(1, 0)), None), ("ail_l.dn", dict(ail=(-1, 0)), None),
    ("ail_r.up", dict(ail=(0, 1)), None), ("ail_r.dn", dict(ail=(0, -1)), None),
    ("elev.up", dict(elev=1), None), ("elev.dn", dict(elev=-1), None),
    ("fins.l", dict(rudder=-1.3), None), ("fins.r", dict(rudder=1.3), None),
    ("flaps.brake", dict(brake=True), None),
    ("gun_l.back", dict(recoil=("gun_l",)), None), ("gun_r.back", dict(recoil=("gun_r",)), None),
    ("rack_l.fire", dict(rounds=(None, 0)), blast(-1)), ("rack_l.empty", dict(rounds=(None, 0)), None), ("rack_l.load", dict(rounds=(6, 0)), None),
    ("rack_r.fire", dict(rounds=(0, None)), blast(1)), ("rack_r.empty", dict(rounds=(0, None)), None), ("rack_r.load", dict(rounds=(0, 6)), None),
    ("doors.open", None, bay),
    ("pipes.burn", None, rig.hot(MARKS, "engines")),
    *rig.pilot((-1.0, -13.0, 9.2)),
    *rig.sparks((19.4, 3, 2.6)),
]


def build():
    return [sheet("manta", sculpt(), MARKS, TOUCH), rig.sheet("manta", sculpt, TOUCH, STATES)]
