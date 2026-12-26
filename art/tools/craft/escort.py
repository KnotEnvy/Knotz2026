"""Escort wingmen, one small drone per aircraft family: the parent's planform cut down to a single clear shape."""
import numpy as np

from craft.airframe import family, sheet, spine
from sculpt import Model

BANKS = (-44, -22, 0, 22, 44)
TOUCH = {"escort": {}, "escort_manta": {}, "escort_wraith": {}}


def drone(size, wing, tail, body, eye, tip, band, accent, ramp, rail=None):
    m = Model(*size, density=24, axis_z=2.4)
    family(m)
    X, Y = m.X, m.Y
    m.material("accent", ramp, lo=1, hi=2, bias=-.25)
    m.material("charge", "jade", flat=3)
    blade = m.poly(wing, mirror=True)
    m.add("wing", blade, 2.2 + m.airfoil(blade, .7, .3), 1.9, layer="airframe")
    if tail:
        fan = m.poly(tail, mirror=True)
        m.add("tail", fan, 2.2 + m.airfoil(fan, .5, .4), 1.9, layer="airframe")
        m.paint(np.abs(X) > tip[1], "slate", on=["tail"])
    if rail:
        tines = m.rect(.5, rail[0], 1.5, rail[1], mirror=True)
        m.add("rails", tines, 3.0, 2.0, mat="slate", layer="airframe")
        m.add("slot", m.rect(-.5, rail[0] + .6, .5, rail[1]), 3.2, 2.2, mat="charge", layer="glow", glow=True, weight=3)
    ys, hw, ht = body
    spine(m, "fuselage", ys, hw, ht, mat="hull", layer="airframe", relief=.7, base=2.2)
    m.paint(Y < ys[0] + 1.3, "slate", on=["fuselage"])
    m.paint(Y > ys[-1] - 1.2, "nozzle", on=["fuselage"])
    cx, cy, rx, ry = eye
    dome = np.sqrt(np.clip(1 - (X / rx) ** 2 - ((Y - cy) / ry) ** 2, 0, 1))
    m.add("canopy", m.ellipse(cx, cy, rx, ry), ht[len(ht) // 2] + .6 * dome, 3.0, mat="canopy", layer="canopy", weight=1.5)
    m.paint(m.poly(tip[0], mirror=True), "slate", on=["wing"])
    m.paint(m.poly(band, mirror=True), "accent", on=["wing"])
    if accent:
        m.paint((Y > accent[0]) & (Y < accent[1]), "accent", on=["fuselage"])
    return m


def models():
    kestrel = drone((17, 19), [(1.2, -2.4), (4.6, -4.2), (5.8, -4.2), (8.2, .8), (8.2, 3.4), (5.2, 1.8), (3.6, 4.2), (1.2, 4.2)],
                    [(1, 5), (4.6, 7.2), (4.6, 8.8), (1, 8.2)], ([-9, -7.6, -4, 2, 8.6], [.3, 1.0, 1.6, 1.7, 1.2], [2.6, 3.8, 5.0, 5.0, 3.8]),
                    (0, -3.4, 1.05, 1.9), ([(6.2, -6), (9, -6), (9, 5), (5.4, 5)], 3.4), [(5.2, -6), (6.2, -6), (5.4, 5), (4.4, 5)], None, "fire")
    manta = drone((19, 17), [(1.4, -4), (6, -3.4), (9.2, -.4), (9.2, 3.4), (7.4, 5.2), (5, 4), (3.4, 6), (1.4, 6)],
                  [(1.2, 5.6), (5, 7.2), (5, 8.2), (1.2, 8)], ([-8, -6.6, -3, 2, 8], [.5, 1.6, 2.3, 2.4, 1.8], [2.8, 4.0, 5.2, 5.2, 3.8]),
                  (0, -3.6, 1.3, 1.6), ([(7.4, -6), (10, -6), (10, 7), (6.8, 7)], 3.8), [(6.2, -6), (7.4, -6), (6.8, 7), (5.6, 7)], None, "amber")
    wraith = drone((17, 21), [(1, .6), (7.2, -4.4), (8.3, -3.8), (8.2, -1.6), (3.6, 2.6), (3.4, 4.6), (1, 5)],
                   [(.8, 6), (4.2, 8.4), (4.2, 9.8), (.8, 9.2)], ([-6, -4.6, -2, 3, 9.6], [.6, 1.3, 1.5, 1.5, 1.1], [2.8, 4.0, 5.0, 5.0, 3.8]),
                   (0, -1.8, 1.0, 1.9), ([(6.2, -7), (9, -7), (9, 0), (4.8, 3.4)], 3.2), [(5.2, -7), (6.2, -7), (4.8, 3.4), (3.8, 3.4)], None, "jade",
                   rail=(-10.5, -5))
    return {"escort": kestrel, "escort_manta": manta, "escort_wraith": wraith}


def build():
    return [sheet(name, m, {"nozzle": (0, m.h / 2 - 1.5, 2.4)}, TOUCH[name], BANKS, ()) for name, m in models().items()]
