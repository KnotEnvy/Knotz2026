"""The platform's three guns, aimed: a drum studded with nozzles for the ring burst, a forked claw for the shard
spread, and one heavy lance for the void shot. A wrecked mount leaves a torn socket."""
import numpy as np

import forge
from forge import Model, ngon, rect

from craft import navy, zero

SIZE = (27, 27)
RISE = 5.0
CENTRE = (13.5, 13.5 + RISE * zero.SIN)
MID = (13, 13)
GUN = "mix"


def radial(angle, inner, outer, width, z0, z1, m, part, **kw):
    a = np.radians(angle - 90)
    out, side = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)]) * width / 2
    near, far = out * inner, out * outer
    m.slab([tuple(near - side), tuple(far - side), tuple(far + side), tuple(near + side)], z0, z1, "chrome", part, inset=.12, **kw)


def dome(m, y, radius, z):
    m.slab(ngon(0, y, radius, 8, turn=22.5), z, z + 2.2, "chrome", "dome", inset=.48, base=3.7, gain=4.6)


def mix(m):
    m.slab(ngon(0, 0, 7.4, 12), 0, 5, "chrome", "drum", inset=.24, base=3.0, gain=4.4)
    dome(m, 0, 5.2, 5)
    for angle in (45, 90, 135, 180, 225, 270, 315):
        radial(angle, 5.5, 10, 3.0, 2, 4.5, m, "nozzle", base=2.9, gain=3.6)
    radial(0, 3, 11.5, 4.4, 4, 7, m, "nozzle", base=3.4, gain=3.6)


def shard(m):
    m.slab([(-7.5, 5), (-8.5, -1), (-4, -4), (4, -4), (8.5, -1), (7.5, 5), (3, 8), (-3, 8)],
           0, 5, "chrome", "drum", inset=.18, base=2.9, gain=4.4)
    dome(m, 2.5, 5.2, 5)
    for x, tip in ((-6, -10), (0, -12), (6, -10)):
        m.slab([(x - 1.7, -2), (x - .8, tip), (x + .8, tip), (x + 1.7, -2)], 3, 6, "chrome", "prong", inset=.1, base=3.6, gain=3.4)


def void(m):
    m.slab(ngon(0, 1.5, 7.2, 8, turn=22.5), 0, 4.5, "chrome", "drum", inset=.2, base=2.8, gain=4.4)
    for side in (-1, 1):
        m.slab(rect(*sorted((side * 2.2, side * 4.6))[:1], -11.5, sorted((side * 2.2, side * 4.6))[1], 3), 3, 6.5,
               "chrome", "rail", inset=.14, base=3.5, gain=3.6)
    m.slab(rect(-4.6, 2, 4.6, 8), 4, 8, "chrome", "breech", inset=.4, base=3.6, gain=4.6)


def model(*_):
    m = Model()
    {"mix": mix, "shard": shard, "void": void}[GUN](m)
    return m


def markings(r, heading):
    a = np.radians(heading)
    forward, right = np.array([np.sin(a), -np.cos(a) * zero.COS]), np.array([np.cos(a), np.sin(a) * zero.COS])

    def spot(along, across=0):
        p = np.array(MID) + forward * along + right * across
        return int(round(p[0])), int(round(p[1]))

    if GUN == "mix":
        zero.centred(r, MID, [".000.", "0mVm0", "0vWv0", "0mvm0", ".000."], layer="glow")
        zero.paint(r, *spot(9.5), "V", "glow")
        for angle in (90, 180, 270):
            b = np.radians(angle + heading)
            zero.paint(r, round(MID[0] + np.sin(b) * 5), round(MID[1] - np.cos(b) * 5 * zero.COS), "v", "glow")
    elif GUN == "shard":
        zero.line(r, spot(1, -4), spot(1, 4), "0", only="solid")
        for across in (-6, 0, 6):
            zero.paint(r, *spot(9 if across else 11, across), "G", "glow")
            zero.paint(r, *spot(7 if across else 9, across), "b", "glow")
        zero.centred(r, spot(-3), ["0a0", "aGa", "0a0"], layer="glow")
    else:
        zero.line(r, spot(-1), spot(11), "0")
        zero.centred(r, spot(1), [".0V0.", "0vWv0", ".0m0."], layer="glow")
        zero.paint(r, *spot(7), "v", "glow")
        zero.paint(r, *spot(10), "V", "glow")
        for across in (-2, 2):
            zero.paint(r, *spot(-5, across), "v", "glow")


def shade_below(r):
    """No air to soften it: each gun throws a hard black shadow down and to the right, which lifts it off the hull."""
    solid = r.ramp != ""
    cast = np.zeros_like(solid)
    cast[1:] |= solid[:-1]
    cast[:, 1:] |= solid[:, :-1]
    cast[2:, 2:] |= solid[:-2, :-2]
    for y, x in zip(*np.nonzero(cast & ~solid)):
        zero.paint(r, x, y, "0")


def heading_frame(k):
    heading = k * 22.5
    r = forge.render(model(), SIZE, forge.spin(heading), centre=CENTRE, clean=False)
    navy.tidy(r, 1)
    zero.rim(r)
    shade_below(r)
    markings(r, heading)
    return r


def stump():
    m = Model()
    m.slab(ngon(0, 0, 7.4, 12), 0, 2.5, "chrome", "drum", inset=.2, base=2.4, gain=3.6)
    r = forge.render(m, SIZE, centre=CENTRE, clean=False)
    navy.tidy(r, 1)
    zero.centred(r, MID, ["..0000...", ".000000..", "0000ko00.", "000000000", ".0000000.", "..00000..", "...00...."],
                 layer="damage", only="solid")
    for a, b in (((-3, -3), (-7, -6)), ((3, -2), (7, -3)), ((1, 4), (3, 7))):
        zero.line(r, (MID[0] + a[0], MID[1] + a[1]), (MID[0] + b[0], MID[1] + b[1]), "0", "damage", "solid")
    for x, y, key in ((-5, 1, "4"), (-4, -3, "5"), (-3, -4, "4"), (5, 2, "1"), (4, -4, "3")):
        zero.paint(r, MID[0] + x, MID[1] + y, key, "damage")
    zero.arc(r, (MID[0] - 2, MID[1] - 2), 3, 4)
    return r


def frames():
    return [stump()] if GUN == "stump" else [heading_frame(k) for k in range(16)]
