"""MANTA, the armoured missile hunter: a broad slab wing carrying launcher boxes on its shoulders."""
import numpy as np

from craft.airframe import family, pod, sheet, spine
from sculpt import Model

W, H = 55, 49
MARKS = {"nozzle_l": (-3.4, 22.6, 3.2), "nozzle_r": (3.4, 22.6, 3.2), "gun_l": (-4.9, -19.4, 3.6), "gun_r": (4.9, -19.4, 3.6)}
TOUCH = {
    1: [(16, 31, "3"), (17, 32, "3"), (17, 33, "3"), (40, 21, "b"), (37, 22, "b"), (37, 23, "w"), (37, 26, "w")],
    5: [(14, 21, "nnbb"), (17, 22, "b"), (17, 23, "w"), (17, 24, "w"), (17, 25, "w"), (17, 26, "w"), (20, 26, "w"), (17, 27, "3"), (32, 34, "2"),
        (31, 35, "22"), (35, 35, "2"), (34, 36, "22")],
    2: [(21, 21, '4442544233322'), (21, 22, '4442544233322'), (21, 23, '4442544233322'), (21, 24, '4442544233322'), (21, 25, '4442544233322'), (21, 27, '4442544233322'), (21, 28, '4442544233322'), (21, 29, '4442544233322'), (21, 30, '4442544233322'), (21, 31, '4442544233322'), (21, 32, '4442544233322'), (21, 33, '4442544233322'), (21, 37, '344254423332'), (21, 38, '344254423332'), (21, 39, '344254423332'), (21, 40, '344254423332')],
    3: [(21, 21, '44442544233322'), (21, 22, '44442544233322'), (21, 23, '44442544233322'), (21, 24, '44442544233322'), (21, 25, '44442544233322'), (21, 27, '44442544233322'), (21, 28, '44442544233322'), (21, 29, '44442544233322'), (21, 30, '44442544233322'), (21, 31, '44442544233322'), (21, 32, '44442544233322'), (21, 33, '44442544233322'), (21, 37, '2444254423332'), (21, 38, '2444254423332'), (21, 39, '2444254423332'), (21, 40, '2444254423332')],
    4: [(21, 21, '44442444322322'), (21, 22, '44442444322322'), (21, 23, '44442444322322'), (21, 24, '44442444322322'), (21, 25, '44442444322322'), (21, 27, '44442444322322'), (21, 28, '44442444322322'), (21, 29, '44442444322322'), (21, 30, '44442444322322'), (21, 31, '44442444322322'), (21, 32, '44442444322322'), (21, 33, '44442444322322')],
}


def sculpt():
    m = Model(W, H, axis_z=3.4)
    family(m)
    X, Y = m.X, m.Y
    m.material("ochre", "amber", lo=1, hi=2, bias=-.25)
    m.material("armour", "slate", bias=-.1, lo=1)
    m.material("port", "fire", flat=3)
    m.material("starboard", "jade", flat=3)

    wing = m.poly([(5, -11), (17, -9.5), (26.4, -1), (26.4, 9.5), (22, 14.5), (15.5, 11.5), (10.5, 17), (5, 17)], mirror=True)
    m.add("wing", wing, 2.4 + m.airfoil(wing, 1.5, .3), 1.8, layer="airframe", under="underwing")
    stab = m.poly([(4, 16), (15, 20.5), (15, 24), (4, 23)], mirror=True)
    m.add("tail", stab, 2.6 + m.airfoil(stab, .8, .4), 2.2, layer="airframe", under="underwing")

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
    for name, x in (("round_a", 10.3), ("round_b", 14.1)):
        pod(m, name, x, [-16.6, -15, -13.4, 1.4, 2.4], [.3, 1.2, 1.55, 1.55, 1.0], [.6, 1.4, 1.7, 1.7, 1.2], z=3.3, depth=.8, mat="round", layer="airframe",
            under="belly", weight=1.6)
        m.paint(Y < -13.2, "warhead", on=[name])
        m.paint((Y > -1.2), "slate", on=[name])
    chin = m.rect(4.1, -19.4, 5.7, -13, mirror=True)
    m.add("chin", chin, 3.0 + .9 * np.sqrt(np.clip(1 - ((np.abs(X) - 4.9) / .8) ** 2, 0, 1)), 2.0, mat="slate", layer="airframe", under="belly", weight=1.6)
    m.paint(Y < -17.2, "metal", on=["chin"])

    for side in (-1, 1):
        fin = m.poly([(side * 7.4, 10), (side * 8.5, 10), (side * 8.5, 22.4), (side * 7.4, 22.4)])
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
    return m


def build():
    return [sheet("manta", sculpt(), MARKS, TOUCH)]
