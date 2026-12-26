"""Salvage thief: a fat engine pod with one eye, a pinched neck and two thick jointed arms curving forward into
hooked pincers tipped hazard orange. Frames 0-15 reach open; 16-31 are clamped shut."""
import forge
from forge import Model, ngon

from craft import monsoon, navy
from craft.turrets import _tube

SIZE = (33, 33)
CENTRE = (16.5, 17.5)
CLAWS = {"open": [(7.6, -6.0), (10.4, -10.6), (6.4, -14.2)], "closed": [(6.6, -6.0), (5.8, -11.4), (1.0, -12.6)]}


def model(pose="open"):
    m = Model()
    # engine pod and its eye
    m.slab(ngon(0, 6.2, 6.2, 12, ry=5.6), 0, 3.6, "gunmetal", "pod", inset=.2, base=3.8, gain=4.2)
    m.slab(ngon(0, 6.6, 4.0, 10, ry=3.6), 3.6, 6.0, "gunmetal", "dome", inset=.34, base=4.4, gain=4.2)
    for s in (1, -1):
        m.slab([(s * 4.6, 7), (s * 8.6, 8.4), (s * 8.2, 12.4), (s * 4.0, 11)], .4, 3.2, "gunmetal", f"thruster{s}", inset=.14, base=3.0, gain=3.8)
    m.paint([(-6, 9), (6, 9), (6, 11.6), (-6, 11.6)], "amber", "pod", level=2)
    # neck and the hopper it drags prizes into
    _tube(m, 0, 2, 0, -3.4, 2.0, 2.1, 2.2, "neck", base=3.4, layer="hull", weight=1)
    m.slab(ngon(0, -2.2, 3.4, 8, turn=22.5), 1, 3.4, "gunmetal", "yoke", inset=.2, base=3.2, gain=3.6)

    wrist, knee, tip = CLAWS[pose]
    for s in (1, -1):
        _tube(m, s * 3.4, 3.4, s * 9.4, -.6, 1.6, 1.7, 1.8, f"upper{s}", base=3.7, layer="hull", weight=1.4)
        _tube(m, s * 9.4, -.6, s * wrist[0], wrist[1], 1.8, 1.5, 1.6, f"fore{s}", base=4.2, layer="hull", weight=1.4)
        m.slab(ngon(s * 9.4, -.6, 2.4, 8), 1, 4.0, "gunmetal", f"elbow{s}", inset=.3, base=4.0, gain=3.6)
        _tube(m, s * wrist[0], wrist[1], s * knee[0], knee[1], 2.0, 1.45, 1.4, f"jaw{s}", base=4.6, layer="hull", weight=1.8)
        _tube(m, s * knee[0], knee[1], s * tip[0], tip[1], 2.0, 1.15, 1.2, f"hook{s}", base=4.6, layer="hull", weight=2.2)
        m.paint([(s * 13, -9), (s * -.2, -9), (s * -.2, -17), (s * 13, -17)], "amber", f"hook{s}", level=2)
    return m


def finish(r, k):
    heading = k * 22.5
    navy.trim(r, keep=("amber",))
    x, y = navy.project((0, 5.4, 6.2), heading, CENTRE)
    monsoon.stamp(r, (x - 1, y - 1), ["000", "0R0", "000"], layer="hull")
    monsoon.paint(r, x, y, "S", "glow")
    for s in (1, -1):
        x, y = navy.project((s * 9.4, -.6, 4.2), heading, CENTRE)
        monsoon.paint(r, x, y, "0")
        x, y = navy.project((s * 6.4, 12.4, 1.6), heading, CENTRE)
        if navy.solid(r, x, y):
            monsoon.paint(r, x, y, "O", "glow")


def frames():
    out = []
    for pose in ("open", "closed"):
        for k in range(16):
            r = forge.render(model(pose), SIZE, forge.spin(heading=k * 22.5), centre=CENTRE, relief=1.6)
            navy.tidy(r, 1)
            finish(r, k)
            out.append(r)
    return out
