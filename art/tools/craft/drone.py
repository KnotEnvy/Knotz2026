"""Sentry drone: a three-bladed iron whirl round a furnace eye. A third of a turn loops, so four frames spin it."""
import numpy as np

from forge import Model, ngon

from craft import navy, skyforge as sky

SIZE = (19, 19)
CENTRE = (9.5, 9.5)
BLADE = [(2.8, -56), (6.6, -44), (8.8, -10), (9.0, 24), (7.0, 24), (5.4, 12), (3.2, 38)]
SHADE = [(3.0, -4), (6.2, -2), (7.4, 14), (8.8, 28), (5.6, 30), (3.0, 40)]
SPINS = 4


def blade(turn, outline=BLADE):
    return [(r * np.cos(np.radians(a + turn)), r * np.sin(np.radians(a + turn))) for r, a in outline]


def model(turn=0):
    m = Model()
    for k in range(3):
        m.slab(blade(turn + k * 120), .6, 2.0, "enamel", f"blade{k}", inset=.1, base=3.8, gain=4.6)
        m.paint(blade(turn + k * 120, SHADE), "enamel", f"blade{k}", shift=-1.6, layer="hull", weight=1.4)
    m.slab(ngon(0, 0, 4.2, 12, turn=turn), 0, 3.4, "smoke", "hub", inset=.3, base=2.6, gain=4)
    return m


def eye(r):
    cx, cy = int(CENTRE[0]), int(CENTRE[1]) - 1
    sky.disc(r, (cx, cy), 2.6, sky.lit("b", "a", "a", "a"), only="solid")
    sky.stamp(r, (cx - 1, cy - 1), ["PQP", "PRP", "OPO"], layer="glow")


def frames():
    out = []
    for n in range(SPINS):
        r = sky.render(model(n * 120 / SPINS), SIZE, CENTRE)
        navy.trim(r)
        eye(r)
        out.append(r)
    return out
