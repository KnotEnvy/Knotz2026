"""WRAITH, the precision rail wing: forward-swept blades set around a long twin-rail spine."""
import numpy as np

from craft import rig
from craft.airframe import family, sheet, spine
from sculpt import Model

W, H = 49, 63
MARKS = {"nozzle_l": (-1.5, 28.6, 3.2), "nozzle_r": (1.5, 28.6, 3.2), "gun_l": (0, -30.5, 4), "gun_r": (0, -30.5, 4),
         "tip_l": (-23.2, -8.6, 2.8), "tip_r": (23.2, -8.6, 2.8), "wound": (12.6, -1.4, 3.2)}
TOUCH = {3: [(34, 36, "3"), (14, 37, "3"), (14, 38, "3")]}


def sculpt(ail=(0, 0), elev=0, rudder=0, brake=False, recoil=(), hurt=0):
    """ail and elev: 1 up, -1 down, port then starboard. rudder: how far the fin's trailing edge swings to starboard. recoil: the rails that
    have slid back. hurt: hull points lost."""
    m = Model(W, H, axis_z=3.2)
    family(m)
    X, Y = m.X, m.Y
    kick = np.where(X > 0, 1.6 if "gun_r" in recoil else 0, 1.6 if "gun_l" in recoil else 0)
    m.material("green", "jade", lo=1, hi=3, bias=-.2)
    m.material("charge", "jade", flat=3)
    m.material("port", "fire", flat=3)
    m.material("starboard", "jade", flat=4)

    blade = m.poly([(2, 1.5), (20.6, -12.5), (23.4, -11.5), (23.2, -6.5), (10, 7), (9.4, 12.5), (2, 13.5)], mirror=True)
    m.add("wing", blade, 2.6 + m.airfoil(blade, 1.0, .3), 2.2, layer="airframe", under="underwing")
    stab = m.poly([(1.5, 16.5), (13.4, 24.4), (13.4, 28.6), (1.5, 26.6)], mirror=True)
    m.add("tail", stab, 2.6 + m.airfoil(stab, .7, .4), 2.3, layer="airframe", under="underwing")
    rig.surfaces(m)
    for side, way in zip((-1, 1), ail):
        if way:
            a, b = ((-23.4, -10.6), (-12.5, .5)) if side < 0 else ((12.5, .5), (23.4, -10.6))
            rig.hinge(m, "wing", X * side > 11.6, a, b, way, ("lifted", "dropped"))
    if elev:
        rig.hinge(m, "tail", X > 0, (1.5, 24.2), (13.4, 26.4), elev, ("raised", "lowered"))
        rig.hinge(m, "tail", X < 0, (-13.4, 26.4), (-1.5, 24.2), elev, ("raised", "lowered"))

    rails = m.poly([(.8, -30.5), (2.2, -30.5), (3.5, -28), (3.5, -14), (.8, -14)], mirror=True)
    if recoil:
        rails &= Y > -30.5 + kick
    m.add("rails", rails, 3.0 + m.bevel(rails, 2.0, 1.2), 2.0, mat="slate", layer="airframe", under="belly", weight=1.4)
    m.paint(rails & (Y < -28.6 + kick), "metal", on=["rails"])
    m.paint(rails & (Y > -23.4 + kick) & (Y < -21.6 + kick), "hull", on=["rails"])
    m.paint(rails & (Y > -17.4 + kick) & (Y < -16 + kick), "green", on=["rails"])
    slot = m.rect(-.8, -29.5, .8, -14)
    m.add("slot", slot, 3.4, 2.4, mat="charge", layer="glow", glow=True, weight=3)

    spine(m, "fuselage", [-18, -15, -9, 0, 12, 22, 27.5], [1.8, 3.3, 3.7, 3.7, 3.3, 2.7, 2.1], [4.2, 6.4, 8.2, 8.8, 8.0, 6.4, 5.0],
          mat="hull", layer="airframe", under="belly", relief=.8)
    m.paint((Y > 23.2) & (Y <= 25.6), "metal", on=["fuselage"])
    m.paint(Y > 25.6, "nozzle", on=["fuselage"])
    m.paint(Y > 25.6, "nozzle", on=["fuselage"], under=True)

    glass = m.ellipse(0, -6.5, 1.9, 5.2)
    dome = np.sqrt(np.clip(1 - (X / 1.9) ** 2 - ((Y + 6.5) / 5.2) ** 2, 0, 1))
    m.add("canopy", glass, 8.0 + 2.0 * dome, 5.0, mat="canopy", layer="canopy")

    fin = m.poly([(-.55, 13), (.55, 13), (.55, 20), (.55 + rudder, 26), (-.55 + rudder, 26), (-.55, 20)]) if rudder else m.rect(-.55, 13, .55, 26)
    rise = np.interp(Y, [13, 20, 24.6, 26], [.2, 5.6, 5.6, 3.8])
    m.add("fin", fin, np.interp(Y, [13, 26], [7.6, 5.2]) + rise, 4.0, layer="airframe", weight=2.2)
    m.paint(fin & (Y > 23), "green", on=["fin"])
    m.paint(fin & (Y > 15) & (Y <= 23), "slate", on=["fin"])

    tip = m.poly([(17.4, -16), (26, -16), (26, 0), (13.2, 9)], mirror=True)
    band = m.poly([(15.2, -16), (17.4, -16), (13.2, 9), (11, 9)], mirror=True)
    for under in (False, True):
        m.paint(tip, "slate", on=["wing"], under=under)
        m.paint(band, "green", on=["wing"], under=under)
        m.paint(np.abs(X) > 10.4, "slate", on=["tail"], under=under)
    m.paint(Y < -15.4, "slate", on=["fuselage"])
    m.paint((Y > 1) & (Y < 2.6), "green", on=["fuselage"])
    m.paint((np.abs(X) < 1.3) & (Y > -12) & (Y < 8), "duct", on=["fuselage"], under=True)

    m.line([(-3.2, -12.4), (3.2, -12.4)], on="fuselage")
    m.line([(-3.4, 9), (3.4, 9)], on="fuselage")
    m.line([(-3, 18), (3, 18)], on="fuselage")
    m.line([(-1.4, -5.4), (1.4, -5.4)], on="canopy", mat="canopy", tone=1)
    m.line([(3, 6), (20, -8)], on="wing", mirror=True, under=True)
    m.dot(-22.4, -9, "wing", "port", 3, glow=True)
    m.dot(22.4, -9, "wing", "starboard", 4, glow=True)
    if brake:
        petal = m.rect(3.0, 10, 5.8, 16.4, mirror=True)
        m.add("petals", petal, 5.4 + (np.abs(X) - 3.0) * 1.1, 5.0 + (np.abs(X) - 3.0) * 1.1, layer="airframe", weight=2.4)
        m.paint(Y > 14.6, "green", on=["petals"])
    if hurt:
        wounds(m, hurt)
    return m


def wounds(m, lost):
    """One hull point gone: soot at the root of the port blade. Two: a panel off the starboard blade. Three: the port tip chewed, the tail burnt."""
    Y = m.Y
    rig.scars(m)
    m.paint(m.poly([(-9.6, -3.4), (-4.4, -.4), (-3.6, 7.4), (-8.6, 9.6), (-11, 3)]), "soot", on=["wing", "fuselage"])
    if lost < 2:
        return
    panel = m.poly([(10.5, -3.4), (13.6, -5.6), (14.6, -.4), (11.4, 2.6)])
    m.paint(m.poly([(9, -3), (14.4, -7.2), (16, .2), (11, 4.6)]), "soot", on=["wing"])
    m.paint(panel, "hole", on=["wing"])
    m.paint(panel & (Y > -2) & (Y < -.9), "rib", on=["wing"])
    m.paint(m.poly([(-3, 19), (3, 19), (2.8, 22.6), (-2.8, 22.6)]), "soot", on=["fuselage"])
    if lost < 3:
        return
    m.paint(m.poly([(-23.4, -11.6), (-19.2, -11.4), (-17.6, -5), (-23, -5.6)]), "grime", on=["wing"])
    m.paint(m.poly([(-22.4, -9.6), (-20.2, -9.6), (-19.6, -6.6), (-22, -6.8)]), "hole", on=["wing"])
    m.paint(m.poly([(3, 21), (10.6, 22), (10.6, 27.4), (3, 26)]), "soot", on=["tail"])
    m.paint(m.poly([(5, 22.6), (8.4, 23.2), (8.4, 26), (5, 25.4)]), "hole", on=["tail"])


def coil(step):
    """The charge runs up the slot between the rails, breech to muzzle; None holds the whole slot lit, as it stands in a steady aim."""
    def paint(f, i, pal):
        ys, xs = np.nonzero(rig.of(f, "slot"))
        if not len(ys):
            return
        third = max(1, -(-(ys.max() - ys.min() + 1) // 3))
        for x, y in zip(xs, ys):
            at = (ys.max() - y) // third
            rig.ink(f, pal, x, y, "u" if step is None else "5" if at == step else "k", glow=True)
    return paint


def heat(rows, key, glow):
    """The muzzles of the rails after a long burst."""
    def paint(f, i, pal):
        ys, xs = np.nonzero(rig.of(f, "rails"))
        for x, y in zip(xs, ys):
            if y - ys.min() < rows:
                rig.ink(f, pal, x, y, key if y > ys.min() or rows == 1 else "Y", glow=glow)
    return paint


STATES = [
    ("hurt.1", dict(hurt=1), None), ("hurt.2", dict(hurt=2), None), ("hurt.3", dict(hurt=3), None),
    ("ail_l.up", dict(ail=(1, 0)), None), ("ail_l.dn", dict(ail=(-1, 0)), None),
    ("ail_r.up", dict(ail=(0, 1)), None), ("ail_r.dn", dict(ail=(0, -1)), None),
    ("elev.up", dict(elev=1), None), ("elev.dn", dict(elev=-1), None),
    ("fins.l", dict(rudder=-1.4), None), ("fins.r", dict(rudder=1.4), None),
    ("flaps.brake", dict(brake=True), None),
    ("guns.l", dict(recoil=("gun_l",)), None), ("guns.r", dict(recoil=("gun_r",)), None),
    ("coil.0", None, coil(0)), ("coil.1", None, coil(1)), ("coil.2", None, coil(2)), ("coil.hold", None, coil(None)),
    ("heat.hot", None, heat(3, "O", True)), ("heat.warm", None, heat(1, "R", False)),
    ("pipes.burn", None, rig.hot(MARKS, "fuselage")),
    *rig.pilot((-1.0, -8.0, 9.8)),
    *rig.sparks((11.8, -2.6, 3.2)),
]


def build():
    return [sheet("wraith", sculpt(), MARKS, TOUCH), rig.sheet("wraith", sculpt, TOUCH, STATES)]
