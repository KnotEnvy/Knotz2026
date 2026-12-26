"""MANTA, the armoured missile hunter: a broad slab wing carrying launcher boxes on its shoulders."""
import numpy as np

from craft.airframe import family, sheet, spine
from sculpt import Model

W, H = 55, 49
MARKS = {"nozzle_l": (-3.4, 22.6, 3.2), "nozzle_r": (3.4, 22.6, 3.2), "gun_l": (-12.2, -15.5, 5), "gun_r": (12.2, -15.5, 5)}
TOUCH = {}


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

    rack = m.poly([(8.4, -15.5), (16, -15.5), (16, 1), (14, 3.4), (8.4, 3.4)], mirror=True)
    m.add("racks", rack, 3.2 + m.bevel(rack, 3.0, 1.3), 1.2, mat="armour", layer="airframe", under="belly", weight=1.3)
    m.paint(rack & (Y < -13.2), "duct", on=["racks"])
    m.paint(rack & (Y > -10.4) & (Y < -8.8), "ochre", on=["racks"])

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
    m.paint(m.rect(9.6, -13, 14.8, 1, mirror=True), "duct", on=["racks"], under=True)

    m.line([(17, -8.4), (17, 11.4)], on="wing", mirror=True)
    m.line([(6.9, 13.4), (11, 13.4), (15.6, 9)], on="wing", mirror=True)
    m.line([(2.8, 2), (6.4, 2)], on="hull", mirror=True)
    m.line([(-2.6, 2), (2.6, 2)], on="back")
    m.line([(3, 12), (6.4, 12)], on="hull", mirror=True)
    m.line([(9.4, -3.4), (15, -3.4)], on="racks", mirror=True)
    m.line([(12.2, -13), (12.2, -10.6)], on="racks", mirror=True)
    m.line([(-1.8, -11), (1.8, -11)], on="canopy", mat="canopy", tone=1)
    m.line([(7, 2), (25, 8)], on="wing", mirror=True, under=True)
    for x, y in ((10.3, -14.4), (14.1, -14.4)):
        m.dot(x, y, "racks", "ochre", 3, mirror=True)
    m.dot(-25.6, 8, "wing", "port", 3, glow=True)
    m.dot(25.6, 8, "wing", "starboard", 3, glow=True)
    return m


def build():
    return [sheet("manta", sculpt(), MARKS, TOUCH)]
