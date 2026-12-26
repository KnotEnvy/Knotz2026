"""Fleet gun houses, sixteen headings each, told apart by outline and barrel count: one void lance, two flak needles
between drum ears, three rifles in an angular house, three stubby muzzles splayed from a wedge casing, six tubes in a flat rack."""
import numpy as np

import forge
from forge import Model, SPINE, ngon, rect

from craft import monsoon, navy

KINDS = ["triple", "fan", "flak", "void", "broadside"]
KIND = "triple"
SIZE = (37, 37)
BARRELS = (-7.6, -4.6, -1.6, 1.6, 4.6, 7.6)
BASE = 2.5
CENTRE = (18.5, 18.5 + BASE * monsoon.SIN)


def _tube(m, x0, y0, x1, y1, z, w, h, part, base=3.9, layer="guns", weight=1.7):
    """A gun tube along any run in plan."""
    d = np.array([x1 - x0, y1 - y0], float)
    d /= np.linalg.norm(d)
    side = np.array([-d[1], d[0]])
    profile = np.array(SPINE, float)
    rings = [np.stack([x + profile[:, 0] * w * side[0], y + profile[:, 0] * w * side[1], z + profile[:, 1] * h], 1)
             for x, y in ((x0, y0), (x1, y1))]
    for i in range(len(profile)):
        j = (i + 1) % len(profile)
        m.face([rings[0][i], rings[0][j], rings[1][j], rings[1][i]], "gunmetal", part, base=base, gain=3.6, layer=layer, weight=weight)
    for ring in rings:
        m.face(ring, "gunmetal", part, base=1.4, gain=2, layer=layer, weight=weight)


def _base(m, r):
    m.slab(ngon(0, 0, r, 12, turn=15), 0, 1.8, "gunmetal", "base", base=1.7, gain=3, layer="hull")


def triple(m):
    _base(m, 7.8)
    house = [(-4.2, -7.2), (4.2, -7.2), (8, -2.4), (8, 4.6), (5, 8.2), (-5, 8.2), (-8, 4.6), (-8, -2.4)]
    m.slab(house, 1.8, 6.4, "gunmetal", "house", inset=.17, base=4.1, gain=3.6)
    for x in (-3.8, 0, 3.8):
        _tube(m, x, -6, x, -16.6, 4.2, 1.15, 1.5, "barrel", base=4.6)
        _tube(m, x, -15.2, x, -17.6, 4.2, 1.5, 1.7, "muzzle", base=2.2)
    m.paint(rect(-9, 3.4, 9, 5.8), "amber", "house", level=2)
    m.slab(rect(-4, -1.6, 4, 2.2), 6.4, 7.4, "gunmetal", "lid", inset=.14, base=4.4, gain=3)


def fan(m):
    _base(m, 7.6)
    nose = [(np.sin(a) * 9.6, -np.cos(a) * 9.6 + 2.4) for a in np.radians(np.linspace(-52, 52, 7))]
    house = nose + [(5, 6.6), (-5, 6.6)]
    for a in (-36, 0, 36):
        s, c = np.sin(np.radians(a)), -np.cos(np.radians(a))
        _tube(m, s * 8, c * 8 + 2.4, s * 15.4, c * 15.4 + 2.4, 3.6, 1.6, 1.8, f"stub{a}", base=4.6, weight=2.2)
        _tube(m, s * 14.4, c * 14.4 + 2.4, s * 16.4, c * 16.4 + 2.4, 3.6, 2.2, 2.0, f"tip{a}", base=1.8, weight=2.2)
    m.slab(house, 1.8, 5.6, "gunmetal", "house", inset=.14, base=4.0, gain=3.6)
    m.slab(ngon(0, 2.2, 3.6, 10), 5.6, 7.0, "gunmetal", "drum", inset=.24, base=4.3, gain=3.6)
    m.paint([(np.sin(a) * r, -np.cos(a) * r + 2.4) for r, run in ((8.2, np.radians(np.linspace(-50, 50, 7))), (6.2, np.radians(np.linspace(50, -50, 7)))) for a in run],
            "amber", "house", level=2)


def flak(m):
    _base(m, 8.2)
    ring = ngon(0, .5, 7.8, 14)
    inner = ngon(0, .5, 6.0, 14)
    for i in range(len(ring)):
        j = (i + 1) % len(ring)
        m.face([(*ring[i], 1.8), (*ring[j], 1.8), (*ring[j], 5), (*ring[i], 5)], "gunmetal", "wall", base=3.3, gain=3.6)
        m.face([(*ring[i], 5), (*ring[j], 5), (*inner[j], 5), (*inner[i], 5)], "gunmetal", "lip", base=4.6, gain=3)
    m.slab(ngon(0, .5, 6.0, 14), 1.8, 2.4, "gunmetal", "well", base=1.2, gain=2, layer="hull")
    for x in (-8.6, 8.6):
        m.slab(ngon(x, 1.6, 3.7, 10), 2.4, 6.4, "gunmetal", "drum", inset=.16, base=3.8, gain=3.8, side_ramp="gunmetal")
        m.paint(ngon(x, 1.6, 2.2, 10), "amber", "drum", level=2)
        m.paint(ngon(x, 1.6, .9, 8), "amber", "drum", level=0)
    m.slab([(-3.4, -3.6), (3.4, -3.6), (3.4, 4.6), (-3.4, 4.6)], 2.4, 6.6, "gunmetal", "cradle", inset=.2, base=3.9, gain=3.6)
    for x in (-1.8, 1.8):
        _tube(m, x, -2, x, -17.6, 6, .85, 1.2, "barrel", base=5.0, weight=2.6)
        _tube(m, x, -17, x, -18.6, 6, 1.25, 1.4, "muzzle", base=2.4)


def void(m):
    _base(m, 9.2)
    house = ngon(0, 1.2, 8.8, 8, turn=22.5)
    m.slab(house, 1.8, 6.2, "gunmetal", "house", inset=.22, base=3.0, gain=3.6)
    for s in (1, -1):
        m.slab([(s * 4.4, -5), (s * 9.4, -1), (s * 9.4, 6), (s * 6, 8)], 1.8, 5.4, "gunmetal", "cheek", inset=.1, base=3.8, gain=3.6)
    _tube(m, 0, -2, 0, -16, 5.4, 2.4, 2.6, "lance", base=4.2)
    for y in (-8, -11.6):
        _tube(m, 0, y, 0, y - 1.8, 5.4, 3.5, 3.0, "coil", base=3.0)
    _tube(m, 0, -14.8, 0, -17.6, 5.4, 3.1, 2.9, "bell", base=4.4)
    m.slab(ngon(0, 2.4, 4.2, 10), 6.2, 8.2, "gunmetal", "core", inset=.2, base=2.6, gain=3)


def broadside(m):
    _base(m, 8.4)
    m.slab([(-9.4, -5), (9.4, -5), (9.4, 5.6), (6.4, 8.4), (-6.4, 8.4), (-9.4, 5.6)], 1.8, 5.8, "gunmetal", "house", inset=.1, base=3.9, gain=3.6)
    for x in BARRELS:
        _tube(m, x, -3, x, -11.4, 3.9, .95, 1.5, f"tube{int(x * 10)}", base=4.6)
    for x in (-4.6, 0, 4.6):
        m.paint(rect(x - .7, -4.6, x + .7, 2.6), "gunmetal", "house", level=1, weight=1.8)
    m.paint(rect(-12, 3.0, 12, 5.2), "amber", "house", level=2)
    m.slab(rect(-3.4, 5.6, 3.4, 9.6), 5.8, 7.4, "gunmetal", "locker", inset=.12, base=4.4, gain=3.6)


def launch(m):
    m.slab(ngon(0, 0, 5.4, 10), 0, 1.4, "gunmetal", "base", base=1.6, gain=3, layer="hull")
    m.slab([(-3, -3.6), (3, -3.6), (5, -.6), (4, 3.6), (-4, 3.6), (-5, -.6)], 1.4, 5, "gunmetal", "house", inset=.2, base=4.5, gain=3.6)
    for x in (-1.8, 1.8):
        _tube(m, x, -3, x, -11.4, 3.6, .8, 1.1, "barrel", base=5.0, weight=2.6)
        _tube(m, x, -10.6, x, -12.2, 3.6, 1.1, 1.3, "muzzle", base=1.8)
    m.paint(rect(-6, 1, 6, 2.8), "amber", "house", level=2)


def model():
    m = Model()
    globals()[KIND](m)
    return m


def finish(r, k):
    turn = forge.spin(heading=k * 22.5)

    def on(x, y, z):
        return monsoon.project((x, y, z), turn, CENTRE)

    def rivet(x, y, z, key="6"):
        px, py = on(x, y, z)
        if navy.solid(r, px, py):
            monsoon.paint(r, px, py, key)
            if navy.solid(r, px + 1, py + 1):
                monsoon.shade(r, px + 1, py + 1, -2, 1)

    if KIND == "triple":
        x, y = on(2.6, -3.6, 6.6)
        monsoon.stamp(r, (x - 1, y - 1), ["00", "22"], only="solid")
        rivet(-4.8, -2.4, 6.4)
        rivet(0, .4, 7.6, "t")
    elif KIND == "fan":
        x, y = on(0, 1.6, 7.8)
        monsoon.stamp(r, (x - 1, y - 1), ["55.", "5tt", ".t1"], only="solid")
    elif KIND == "flak":
        x, y = on(0, 3.6, 6.8)
        monsoon.stamp(r, (x - 1, y - 1), ["00", "11"], only="solid")
    elif KIND == "void":
        x, y = on(0, 2.4, 8.4)
        monsoon.disc(r, (x, y), 2.6, lambda t, d: "0" if d > 1.8 else "v1" if t < .3 else "V", layer="glow")
        for s in (1, -1):
            x, y = on(s * 7.4, 2.8, 5.6)
            monsoon.paint(r, x, y, "v1", "glow")
        x, y = on(0, -17.2, 7.8)
        monsoon.paint(r, x, y, "v1", "glow")
    elif KIND == "broadside":
        r.level[(r.layer == "guns") & (r.level >= 4)] = 5
        for x0 in BARRELS:
            px, py = on(x0, -11.2, 4.6)
            monsoon.paint(r, px, py, "0", "guns")
        x, y = on(0, 7.6, 7.6)
        monsoon.stamp(r, (x - 1, y), ["ttt"], only="solid")


def frames():
    return navy.render_headings(model, SIZE, CENTRE, after=finish, relief=1.6)
