"""The galley's gun: a dark hexagonal drum against the bone deck, a violet eye and twin barrels set with bone blades. Sixteen headings."""
import numpy as np

import forge
from forge import Model, SPINE, ngon

from craft import navy, squadron as sq

SIZE = (41, 41)
CENTRE = (20.5, 22)
INK = sq.CROWN


def model():
    m = Model()
    m.slab(ngon(0, .6, 6.8, 6, turn=30), 0, 1.6, "iron", "base", base=1.0, gain=2.6)
    m.slab(ngon(0, 1.0, 6.2, 6, turn=30), 1.6, 6.8, "iron", "house", inset=.26, base=2.8, gain=4.4)
    for x in (-2.6, 2.6):
        m.loft([(-15.6, x, 3.4, .8, 1.4), (-4, x, 3.2, 1.1, 1.8)], "iron", "gun", profile=SPINE, base=3.2, gain=3.2, weight=2.6, layer="guns")
    for s in (1, -1):
        m.slab([(2.8 * s, -14.0), (5.4 * s, -9.6), (3.2 * s, -7.0)], 2.6, 4.0, "ashlar", "blade", base=2.8, gain=3, weight=2.2, layer="guns")
        m.paint([(1.6 * s, -4.6), (6.2 * s, .8), (4.8 * s, 1.2), (1.0 * s, -3.0)], "ashlar", "house", shift=2.4, weight=1.6)
    m.paint([(-3.6, 3.8), (0, 6.4), (3.6, 3.8), (3.6, 5.4), (0, 8.0), (-3.6, 5.4)], "ashlar", "house", shift=2.0, weight=1.6)
    return m


def frames():
    out = []
    for k in range(16):
        r = forge.render(model(), SIZE, forge.spin(heading=k * 22.5), centre=CENTRE)
        navy.tidy(r)
        INK.edge(r)
        # the drum stays in shadow: it sits on the galley's bone deck and has to stand off it
        drum = np.isin(r.part, ("house", "base")) & (r.ramp == "iron")
        r.level[drum] = np.maximum(r.level[drum] - 2, 0)
        x, y = sq.project((0, 0, 6.8), k * 22.5, CENTRE)
        INK.stamp(r, (x - 1, y - 1), ["YX", "XW"], layer="glow", only="solid")
        for x0 in (-2.6, 2.6):
            x, y = sq.project((x0, -15.4, 4.4), k * 22.5, CENTRE)
            INK.paint(r, x, y, "e", "guns")
        out.append(r)
    return out
