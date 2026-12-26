"""KESTREL, the balanced striker: a falcon's cranked wing with guns at the wrists, twin engines, twin fins."""
import numpy as np

from craft.airframe import family, pod, sheet, spine
from sculpt import Model

W, H = 49, 57
MARKS = {"nozzle_l": (-4.6, 25, 3.4), "nozzle_r": (4.6, 25, 3.4), "gun_l": (-4.3, -18, 4), "gun_r": (4.3, -18, 4),
         "wing_l": (-15.5, -17, 3.6), "wing_r": (15.5, -17, 3.6)}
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


def sculpt():
    m = Model(W, H, axis_z=3.2)
    family(m)
    X, Y = m.X, m.Y
    m.material("red", "fire", lo=1, hi=2, bias=-.3)
    m.material("port", "fire", flat=3)
    m.material("starboard", "jade", flat=3)

    wing = m.poly([(6, -6.5), (13.5, -10.5), (16.5, -10.5), (23.5, 3.5), (23.2, 10), (15, 5.5), (10.5, 11), (6, 11)], mirror=True)
    m.add("wing", wing, 2.6 + m.airfoil(wing, .9, .3), 2.2, layer="airframe", under="underwing")
    stab = m.poly([(3, 15.5), (12.6, 21), (12.6, 25.4), (3, 23.6)], mirror=True)
    m.add("tail", stab, 2.6 + m.airfoil(stab, .9, .4), 2.3, layer="airframe", relief=1.4, under="underwing")

    deck = m.poly([(3, -10.5), (8.4, -7.5), (8.4, 6), (7.4, 17.5), (0, 17.5)], mirror=True)
    m.add("deck", deck, 3.0 + m.bevel(deck, 2.6, 1.7), 1.4, mat="hull", layer="airframe", under="belly")
    m.paint(Y < -7.3 + (8.4 - np.abs(X)) * -.55 + 1.6, "duct", on=["deck"])
    pod(m, "engines", 4.6, [11, 15, 21.5, 24.6], [1.4, 2.7, 2.6, 2.0], [2.6, 3.6, 3.4, 2.8], layer="airframe", under="belly")
    m.paint((Y > 17.6) & (Y <= 21.6), "metal", on=["engines"])
    m.paint(Y > 21.6, "nozzle", on=["engines"])
    m.paint(Y > 21.6, "nozzle", on=["engines"], under=True)

    spine(m, "fuselage", [-27.5, -26, -22, -15, -7, 2, 12, 19], [.4, 1.1, 2.0, 2.7, 2.9, 2.6, 1.9, .8],
          [3.2, 4.2, 5.8, 7.8, 9.0, 8.8, 7.6, 6.0], mat="hull", layer="airframe", under="belly", relief=.8)

    glass = m.ellipse(0, -14.5, 2.3, 5.6)
    dome = np.sqrt(np.clip(1 - (X / 2.3) ** 2 - ((Y + 14.5) / 5.6) ** 2, 0, 1))
    m.add("canopy", glass, 7.4 + 2.2 * dome, 5.0, mat="canopy", layer="canopy")

    cheek = m.rect(3.2, -17.4, 5.4, -8.6, mirror=True)
    m.add("cheeks", cheek, 3.4 + 1.2 * np.sqrt(np.clip(1 - ((np.abs(X) - 4.3) / 1.1) ** 2, 0, 1)), 2.4, mat="slate", layer="airframe", under="belly", weight=1.6)
    m.paint(Y < -14.4, "metal", on=["cheeks"])

    for side in (-1, 1):
        gun = m.poly([(side * 13.6, -8), (side * 13.6, -11), (side * 14.5, -12.5), (side * 14.5, -17), (side * 16.5, -17), (side * 16.5, -12.5),
                      (side * 17.4, -11), (side * 17.4, -8)])
        arc = np.sqrt(np.clip(1 - ((X - side * 15.5) / 1.9) ** 2, 0, 1))
        m.add(f"gun{side}", gun, 3.0 + 1.5 * arc, 2.0, layer="airframe", weight=1.4)
        m.paint(Y < -11.6, "metal", on=[f"gun{side}"])

        fin = m.poly([(side * 6.2, 11), (side * 7.3, 11), (side * 7.3, 24), (side * 6.2, 24)])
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
    return m


def build():
    return [sheet("kestrel", sculpt(), MARKS, TOUCH)]
