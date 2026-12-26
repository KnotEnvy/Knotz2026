"""The keep's gun: a dark hexagonal drum with a violet eye and two bladed barrels. Sixteen headings."""
import numpy as np

import forge
from forge import Model, SPINE, ngon

from craft import navy, squadron as sq

SIZE = (43, 43)
CENTRE = (21.5, 22)
INK = sq.CROWN
PIVOT = (0, 0, 2)
GUNS = {"gun_l": (-3.3, -19, 4.2), "gun_r": (3.3, -19, 4.2)}
ANCHORS = {**GUNS, "pivot": PIVOT}


def model():
    m = Model()
    m.slab(ngon(0, .6, 8.2, 6, turn=30), 0, 1.8, "iron", "base", base=1.0, gain=2.6)
    m.slab(ngon(0, 1.0, 7.4, 6, turn=30), 1.8, 7.6, "iron", "house", inset=.26, base=2.6, gain=4.4)
    for x in (-3.3, 3.3):
        m.loft([(-18.0, x, 4.0, .9, 1.4), (-5, x, 3.8, 1.3, 2.0)], "iron", "gun", profile=SPINE, base=3.0, gain=3.2, weight=2.6, layer="guns")
    for s in (1, -1):
        m.slab([(3.6 * s, -16.0), (6.6 * s, -11.0), (4.0 * s, -8.0)], 3.0, 4.6, "ashlar", "blade", base=2.8, gain=3, weight=2.2, layer="guns")
        m.paint([(2.0 * s, -5.4), (7.6 * s, 1.0), (6.0 * s, 1.4), (1.4 * s, -3.8)], "ashlar", "house", shift=2.4, weight=1.6)
    m.paint([(-4.4, 4.8), (0, 7.8), (4.4, 4.8), (4.4, 6.4), (0, 9.4), (-4.4, 6.4)], "ashlar", "house", shift=2.0, weight=1.6)
    return m


def frames():
    out = []
    for k in range(16):
        r = forge.render(model(), SIZE, forge.spin(heading=k * 22.5), centre=CENTRE)
        navy.tidy(r)
        INK.edge(r)
        # the drum stays in shadow against the keep's bone platform
        drum = np.isin(r.part, ("house", "base")) & (r.ramp == "iron")
        r.level[drum] = np.maximum(r.level[drum] - 2, 0)
        x, y = sq.project((0, 0, 7.6), k * 22.5, CENTRE)
        INK.stamp(r, (x - 2, y - 2), [".00.", "0YX0", "0XW0", ".00."], layer="glow", only="solid")
        for name in GUNS:
            x, y = sq.project((GUNS[name][0], -18.4, 4.6), k * 22.5, CENTRE)
            INK.paint(r, x, y, "e", "guns")
        out.append(r)
    return out
