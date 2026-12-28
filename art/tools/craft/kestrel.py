"""KESTREL, the balanced striker: a falcon's cranked wing with guns at the wrists, twin engines, twin fins."""
import numpy as np

from craft import rig
from craft.airframe import family, pod, sheet, spine
from sculpt import Model

W, H = 49, 57
MARKS = {"nozzle_l": (-4.6, 25, 3.4), "nozzle_r": (4.6, 25, 3.4), "gun_l": (-4.3, -18, 4), "gun_r": (4.3, -18, 4),
         "wing_l": (-15.5, -17, 3.6), "wing_r": (15.5, -17, 3.6), "tip_l": (-23.2, 9.4, 2.8), "tip_r": (23.2, 9.4, 2.8),
         "case_l": (-6.2, -11, 3.4), "case_r": (6.2, -11, 3.4), "wound": (11.5, 2, 3.4)}
TOUCH = {
    0: [(20, 29, "32211"), (18, 39, "3222222221111")],
    1: [(22, 7, "32221"), (27, 13, "1"), (27, 14, "1"), (27, 15, "1"), (27, 16, "1"), (27, 17, "1"), (17, 29, "32213111132211"), (11, 34, "_R"),
        (22, 39, "3"), (29, 39, "111"), (18, 40, "43334"), (18, 41, "43334"), (31, 42, "q")],
    2: [(22, 7, "32221"), (10, 23, "3333"), (17, 26, "4"), (17, 27, "4"), (17, 36, "4"), (17, 37, "4"), (17, 38, "4"), (16, 29, "2222113111222211"),
        (32, 29, "333OO3OO"), (32, 30, "333OO3OO"), (9, 34, "_R"), (15, 39, "11222222322222211111"), (29, 40, "rwwq"), (29, 41, "rwwq"), (24, 47, "x")],
    3: [(22, 7, "32221"), (25, 9, "d"), (7, 20, "3333"), (32, 20, "c"), (20, 29, "1122111222211"), (10, 34, "2"), (11, 35, "2"),
        (14, 39, "112222222332222221111"), (16, 40, "22444423324443321"), (16, 41, "xtw44423324443rw"), (19, 42, "4443"), (19, 43, "4443"),
        (26, 45, "2"), (24, 47, "x"), (14, 53, "x"), (34, 53, "x")],
    4: [(22, 7, "32221"), (28, 29, "1"), (16, 39, "222111122222111111"), (24, 47, "x")],
    6: [(22, 29, "111222211"), (17, 39, "22222111222111")],
}


def sculpt(ail=(0, 0), elev=0, rudder=(0, 0), brake=False, recoil=(), burn=0, hurt=0):
    """ail and elev: 1 up, -1 down, port then starboard. rudder: how far each fin's trailing edge swings to starboard. hurt: hull points lost."""
    m = Model(W, H, axis_z=3.2)
    family(m)
    X, Y = m.X, m.Y
    back = lambda name, by: by if name in recoil else 0
    m.material("red", "fire", lo=1, hi=2, bias=-.3)
    m.material("port", "fire", flat=3)
    m.material("starboard", "jade", flat=3)

    wing = m.poly([(6, -6.5), (13.5, -10.5), (16.5, -10.5), (23.5, 3.5), (23.2, 10), (15, 5.5), (10.5, 11), (6, 11)], mirror=True)
    m.add("wing", wing, 2.6 + m.airfoil(wing, .9, .3), 2.2, layer="airframe", under="underwing")
    stab = m.poly([(3, 15.5), (12.6, 21), (12.6, 25.4), (3, 23.6)], mirror=True)
    m.add("tail", stab, 2.6 + m.airfoil(stab, .9, .4), 2.3, layer="airframe", relief=1.4, under="underwing")
    rig.surfaces(m)
    for side, way in zip((-1, 1), ail):
        if way:
            a, b = ((-23.8, 7.2), (-15.2, 2.6)) if side < 0 else ((15.2, 2.6), (23.8, 7.2))
            rig.hinge(m, "wing", X * side > 14.6, a, b, way, ("lifted", "dropped"))
    if elev:
        rig.hinge(m, "tail", X > 0, (3, 20.6), (12.6, 22.4), elev, ("raised", "lowered"))
        rig.hinge(m, "tail", X < 0, (-12.6, 22.4), (-3, 20.6), elev, ("raised", "lowered"))

    deck = m.poly([(3, -10.5), (8.4, -7.5), (8.4, 6), (7.4, 17.5), (0, 17.5)], mirror=True)
    m.add("deck", deck, 3.0 + m.bevel(deck, 2.6, 1.7), 1.4, mat="hull", layer="airframe", under="belly")
    m.paint(Y < -7.3 + (8.4 - np.abs(X)) * -.55 + 1.6, "duct", on=["deck"])
    pod(m, "engines", 4.6, [11, 15, 21.5, 24.6 + .7 * burn], [1.4, 2.7, 2.6, 2.0 + .8 * burn], [2.6, 3.6, 3.4, 2.8], layer="airframe", under="belly")
    m.paint((Y > 17.6) & (Y <= 21.6), "metal", on=["engines"])
    m.paint(Y > 21.6, "nozzle", on=["engines"])
    m.paint(Y > 21.6, "nozzle", on=["engines"], under=True)

    spine(m, "fuselage", [-27.5, -26, -22, -15, -7, 2, 12, 19], [.4, 1.1, 2.0, 2.7, 2.9, 2.6, 1.9, .8],
          [3.2, 4.2, 5.8, 7.8, 9.0, 8.8, 7.6, 6.0], mat="hull", layer="airframe", under="belly", relief=.8)

    glass = m.ellipse(0, -14.5, 2.3, 5.6)
    dome = np.sqrt(np.clip(1 - (X / 2.3) ** 2 - ((Y + 14.5) / 5.6) ** 2, 0, 1))
    m.add("canopy", glass, 7.4 + 2.2 * dome, 5.0, mat="canopy", layer="canopy")

    cheek = m.rect(3.2, -17.4 + back("gun_r", 1.4), 5.4, -8.6) | m.rect(-5.4, -17.4 + back("gun_l", 1.4), -3.2, -8.6)
    m.add("cheeks", cheek, 3.4 + 1.2 * np.sqrt(np.clip(1 - ((np.abs(X) - 4.3) / 1.1) ** 2, 0, 1)), 2.4, mat="slate", layer="airframe", under="belly", weight=1.6)
    m.paint(Y < -14.4 + np.where(X > 0, back("gun_r", 1.4), back("gun_l", 1.4)), "metal", on=["cheeks"])

    for side in (-1, 1):
        muzzle = -17 + back("wing_r" if side > 0 else "wing_l", 1.7)
        gun = m.poly([(side * 13.6, -8), (side * 13.6, -11), (side * 14.5, -12.5), (side * 14.5, muzzle), (side * 16.5, muzzle), (side * 16.5, -12.5),
                      (side * 17.4, -11), (side * 17.4, -8)])
        arc = np.sqrt(np.clip(1 - ((X - side * 15.5) / 1.9) ** 2, 0, 1))
        m.add(f"gun{side}", gun, 3.0 + 1.5 * arc, 2.0, layer="airframe", weight=1.4)
        m.paint(Y < -11.6, "metal", on=[f"gun{side}"])

        swing = rudder[side > 0]
        fin = m.poly([(side * 6.2, 11), (side * 7.3, 11), (side * 7.3, 19), (side * 7.3 + swing, 24), (side * 6.2 + swing, 24), (side * 6.2, 19)])
        rise = np.interp(Y, [11, 18.5, 22.6, 24], [.2, 5.8, 5.8, 4.0])
        m.add(f"fin{side}", fin, 4.0 + rise, 3.4, layer="airframe", weight=2.2)
        m.paint(fin & (Y > 21), "red", on=[f"fin{side}"])
        m.paint(fin & (Y > 13) & (Y <= 21), "slate", on=[f"fin{side}"])

    outer = m.poly([(17.6, -12), (25, -12), (25, 13), (15.6, 7)], mirror=True)
    band = m.poly([(16.0, -12), (17.6, -12), (15.6, 7), (14.0, 6.2)], mirror=True)
    for under in (False, True):
        m.paint(outer, "slate", on=["wing"], under=under)
        m.paint(band, "red", on=["wing"], under=under)
        m.paint(np.abs(X) > 10.4, "slate", on=["tail"], under=under)
    m.paint(Y < -23.6, "slate", on=["fuselage"])
    m.paint((Y > -7.4) & (Y < -5.8), "red", on=["fuselage"])
    m.paint((np.abs(X) < 1.6) & (Y > -20) & (Y < -4), "duct", on=["fuselage"], under=True)
    m.paint(m.rect(9, -3, 12.5, 8, mirror=True), "belly", on=["wing"], under=True)

    m.line([(-2.4, -20.6), (2.4, -20.6)], on="fuselage")
    m.line([(-2.8, 1), (2.8, 1)], on="fuselage")
    m.line([(3.4, 1), (8.2, 1)], on="deck", mirror=True)
    m.line([(3, 10.6), (7.8, 10.6)], on="deck", mirror=True)
    m.line([(-1.8, -13.4), (1.8, -13.4)], on="canopy", mat="canopy", tone=1)
    m.line([(7, 0), (22, 6)], on="wing", mirror=True, under=True)
    m.line([(-3, 6), (3, 6)], on="fuselage", under=True)
    for x, y in ((-13, 1), (-13, 2), (-13, 3), (-11.6, 1), (-11.6, 2), (-11.6, 3)):
        m.dot(x, y, "wing", "slate", 2)
    for x, y in ((12, 1), (13, 1), (12, 2), (13, 2)):
        m.dot(x, y, "wing", "red", 2)
    m.dot(-22.6, 8.4, "wing", "port", 3, glow=True)
    m.dot(22.6, 8.4, "wing", "starboard", 3, glow=True)
    if brake:
        board = m.rect(-2.6, 4.6, 2.6, 9.6)
        m.add("brake", board, 9.4 + (Y - 4.6) * .9, 9.0 + (Y - 4.6) * .9, layer="airframe", weight=2.4)
        m.paint(Y > 8.6, "red", on=["brake"])
    if hurt:
        wounds(m, hurt)
    return m


def wounds(m, lost):
    """One hull point gone: soot on the port wing root. Two: a panel off the starboard wing. Three: the port tip chewed and the nose burnt."""
    X, Y = m.X, m.Y
    rig.scars(m)
    m.paint(m.poly([(-12.4, -4.6), (-8.8, -6.2), (-7.6, -1), (-9.2, 3.4), (-8.4, 7.2), (-12.6, 8.4), (-13.8, 2)]), "soot", on=["wing", "deck"])
    m.paint(m.poly([(-10.4, 8.4), (-8.4, 7.2), (-7.8, 10.6), (-9.6, 10.8)]), "soot", on=["wing", "deck"])
    if lost < 2:
        return
    panel = m.poly([(9.2, -3.4), (13.8, -4.6), (14.6, 2.6), (10.2, 4.2)])
    m.paint(m.poly([(8.2, -4.6), (14.8, -6), (15.8, 4), (9.4, 6.4)]), "soot", on=["wing"])
    m.paint(panel, "hole", on=["wing"])
    m.paint(panel & (Y > -.6) & (Y < .5), "rib", on=["wing"])
    m.paint(m.poly([(3.6, 12), (6, 12), (6, 16.5), (3.6, 16.5)]), "soot", on=["engines", "deck"])
    if lost < 3:
        return
    m.paint(m.poly([(-23.6, 3), (-19.4, 1.6), (-17.6, 6.4), (-23.4, 10.2)]), "grime", on=["wing"])
    m.paint(m.poly([(-21.6, 5.4), (-19.6, 4.6), (-19.2, 7.4), (-21.4, 8.4)]), "hole", on=["wing"])
    m.paint(m.poly([(-2.6, -23), (2.6, -23), (2.2, -20.8), (-2.4, -19.6)]), "soot", on=["fuselage"])
    m.paint(m.poly([(-5.8, 17.4), (-3.4, 17.4), (-3.4, 20.6), (-5.8, 20.6)]), "hole", on=["engines"])


STATES = [
    ("hurt.1", dict(hurt=1), None), ("hurt.2", dict(hurt=2), None), ("hurt.3", dict(hurt=3), None),
    ("ail_l.up", dict(ail=(1, 0)), None), ("ail_l.dn", dict(ail=(-1, 0)), None),
    ("ail_r.up", dict(ail=(0, 1)), None), ("ail_r.dn", dict(ail=(0, -1)), None),
    ("elev.up", dict(elev=1), None), ("elev.dn", dict(elev=-1), None),
    ("fins.l", dict(rudder=(-1.3, -1.3)), None), ("fins.r", dict(rudder=(1.3, 1.3)), None), ("fins.brake", dict(brake=True, rudder=(1.3, -1.3)), None),
    ("gun_l.back", dict(recoil=("gun_l",)), None), ("gun_r.back", dict(recoil=("gun_r",)), None),
    ("wing_l.back", dict(recoil=("wing_l",)), None), ("wing_r.back", dict(recoil=("wing_r",)), None),
    ("pipes.burn", dict(burn=1), rig.hot(MARKS, "engines")),
    *rig.pilot((-1.0, -16.0, 9.4)),
    *rig.sparks((10.6, -1.4, 3.4)),
]


def build():
    return [sheet("kestrel", sculpt(), MARKS, TOUCH), rig.sheet("kestrel", sculpt, TOUCH, STATES)]
