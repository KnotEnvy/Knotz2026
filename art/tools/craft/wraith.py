"""WRAITH, the precision rail wing: forward-swept blades set around a long twin-rail spine."""
import numpy as np

from craft.airframe import family, sheet, spine
from sculpt import Model

W, H = 49, 63
MARKS = {"nozzle_l": (-1.5, 28.6, 3.2), "nozzle_r": (1.5, 28.6, 3.2), "gun_l": (0, -30.5, 4), "gun_r": (0, -30.5, 4)}
TOUCH = {}


def sculpt():
    m = Model(W, H, axis_z=3.2)
    family(m)
    X, Y = m.X, m.Y
    m.material("green", "jade", lo=1, hi=3, bias=-.2)
    m.material("charge", "jade", flat=3)
    m.material("port", "fire", flat=3)
    m.material("starboard", "jade", flat=4)

    blade = m.poly([(2, 1.5), (20.6, -12.5), (23.4, -11.5), (23.2, -6.5), (10, 7), (9.4, 12.5), (2, 13.5)], mirror=True)
    m.add("wing", blade, 2.6 + m.airfoil(blade, 1.0, .3), 2.2, layer="airframe", under="underwing")
    stab = m.poly([(1.5, 17.5), (11.6, 24.6), (11.6, 28.2), (1.5, 26.4)], mirror=True)
    m.add("tail", stab, 2.6 + m.airfoil(stab, .7, .4), 2.3, layer="airframe", under="underwing")

    rails = m.poly([(.6, -30.5), (1.6, -30.5), (2.6, -28.5), (2.6, -14), (.6, -14)], mirror=True)
    m.add("rails", rails, 3.0 + m.bevel(rails, 1.6, .9), 2.0, mat="slate", layer="airframe", under="belly", weight=1.4)
    m.paint(rails & (Y < -28.6), "metal", on=["rails"])
    m.paint(rails & (Y > -22.4) & (Y < -21), "hull", on=["rails"])
    slot = m.rect(-.6, -29.5, .6, -14)
    m.add("slot", slot, 3.4, 2.4, mat="charge", layer="glow", glow=True, weight=3)

    spine(m, "fuselage", [-18, -15, -9, 0, 12, 22, 27.5], [1.4, 2.6, 2.9, 3.0, 2.8, 2.3, 1.8], [4.2, 6.4, 8.2, 8.8, 8.0, 6.4, 5.0],
          mat="hull", layer="airframe", under="belly", relief=.8)
    m.paint((Y > 23.2) & (Y <= 25.6), "metal", on=["fuselage"])
    m.paint(Y > 25.6, "nozzle", on=["fuselage"])
    m.paint(Y > 25.6, "nozzle", on=["fuselage"], under=True)

    glass = m.ellipse(0, -6.5, 1.9, 5.2)
    dome = np.sqrt(np.clip(1 - (X / 1.9) ** 2 - ((Y + 6.5) / 5.2) ** 2, 0, 1))
    m.add("canopy", glass, 8.0 + 2.0 * dome, 5.0, mat="canopy", layer="canopy")

    fin = m.rect(-.55, 13, .55, 26)
    rise = np.interp(Y, [13, 20, 24.6, 26], [.2, 5.6, 5.6, 3.8])
    m.add("fin", fin, np.interp(Y, [13, 26], [7.6, 5.2]) + rise, 4.0, layer="airframe", weight=2.2)
    m.paint(fin & (Y > 23), "green", on=["fin"])
    m.paint(fin & (Y > 15) & (Y <= 23), "slate", on=["fin"])

    tip = m.poly([(17.4, -16), (26, -16), (26, 0), (13.2, 9)], mirror=True)
    band = m.poly([(15.2, -16), (17.4, -16), (13.2, 9), (11, 9)], mirror=True)
    for under in (False, True):
        m.paint(tip, "slate", on=["wing"], under=under)
        m.paint(band, "green", on=["wing"], under=under)
        m.paint(np.abs(X) > 9.2, "slate", on=["tail"], under=under)
    m.paint(Y < -15.4, "slate", on=["fuselage"])
    m.paint((Y > 1) & (Y < 2.6), "green", on=["fuselage"])
    m.paint((np.abs(X) < 1.3) & (Y > -12) & (Y < 8), "duct", on=["fuselage"], under=True)

    m.line([(3.2, 9.4), (8.8, 8.6)], on="wing", mirror=True)
    m.line([(6.4, -1.4), (6.4, 11.4)], on="wing", mirror=True)
    m.line([(-2.6, -12.4), (2.6, -12.4)], on="fuselage")
    m.line([(-2.8, 9), (2.8, 9)], on="fuselage")
    m.line([(-2.6, 18), (2.6, 18)], on="fuselage")
    m.line([(-1.4, -5.4), (1.4, -5.4)], on="canopy", mat="canopy", tone=1)
    m.line([(3, 6), (20, -8)], on="wing", mirror=True, under=True)
    m.dot(-22.4, -9, "wing", "port", 3, glow=True)
    m.dot(22.4, -9, "wing", "starboard", 4, glow=True)
    return m


def build():
    return [sheet("wraith", sculpt(), MARKS, TOUCH)]
