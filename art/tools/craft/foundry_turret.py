"""The foundry's void battery: an ivory crown on a sooted barbette with one long throat and two splayed ones,
sixteen headings, then its torn stump."""
import numpy as np

from forge import Model, SPINE, ngon, rect

from craft import navy, skyforge as sky

SIZE = (31, 31)
CENTRE = (15.5, 15.5)
SPLAY = 36
THROATS = [(0, 14.6), (-SPLAY, 13.0), (SPLAY, 13.0)]
HOUSE = [(-4.4, -5.6), (4.4, -5.6), (7.8, .2), (5.6, 6.6), (-5.6, 6.6), (-7.8, .2)]


def aim(angle, out, z):
    a = np.radians(angle)
    return np.sin(a) * out, -np.cos(a) * out, z


def model():
    m = Model()
    m.slab(ngon(0, 0, 8.8, 8, turn=22.5), 0, 1.8, "smoke", "base", inset=.05, base=2.2, gain=3.4)
    for angle, reach in THROATS:
        a = np.radians(angle)
        side = np.array([np.cos(a), np.sin(a)])
        fore = np.array([np.sin(a), -np.cos(a)])
        quad = lambda near, far, half: [tuple(fore * near - side * half), tuple(fore * far - side * half),
                                        tuple(fore * far + side * half), tuple(fore * near + side * half)]
        m.slab(quad(4, reach, .95), 3.0, 4.6, "steel", "throat", base=4.0, gain=3.8, layer="guns", weight=1.8)
        m.slab(quad(reach - .6, reach + 1.2, 1.45), 2.8, 5.0, "smoke", "muzzle", base=1.6, gain=2.6, layer="guns", weight=1.8)
    m.slab(HOUSE, 1.8, 7.0, "enamel", "crown", inset=.22, base=3.8, gain=4.8)
    m.slab(rect(-3.4, 5.6, 3.4, 9.0), 1.8, 4.6, "smoke", "locker", inset=.12, base=2.2, gain=3.4)
    m.paint(rect(-9, 2.8, 9, 4.6), "smoke", "crown", shift=-1.2)
    return m


def draw(k):
    heading = k * 22.5
    r = sky.render(model(), SIZE, CENTRE, heading=heading)
    navy.trim(r, keep=("smoke", "steel"))
    x, y = sky.project((0, -.6, 7.2), heading, CENTRE)
    sky.centred(r, (x, y + 1), [".aaa.", "abbba", ".aaa."], only="solid")
    sky.stamp(r, (x - 1, y + 1), ["OPO"], layer="glow")
    x, y = sky.project(aim(0, THROATS[0][1] + 1.0, 5.0), heading, CENTRE)
    if navy.solid(r, x, y):
        sky.paint(r, x, y, "O", "glow")
    return r


STUMP = ["....cccb.....",
         "..ccbaaabcc..",
         ".cbaaaaaaabc.",
         ".baaNaaabaac.",
         "cbaaaPQaaaab.",
         "cbaacQPaaaab.",
         "cbaaaaaaNaab.",
         ".baaabaaaaac.",
         ".cbaaaacaabc.",
         "..cbbaaabbc..",
         "....ccbbc...."]


def stump():
    r = sky.blank(*SIZE)
    cx, cy = int(CENTRE[0]), int(CENTRE[1])
    sky.centred(r, (cx, cy), STUMP)
    sky.stamp(r, (cx - 7, cy - 6), ["jk.", ".ji", "..i"])
    sky.stamp(r, (cx + 4, cy + 2), ["43.", ".32", "..2"])
    for x, y, k in ((cx - 1, cy, "P"), (cx, cy, "Q"), (cx, cy - 1, "O"), (cx + 2, cy + 1, "N"), (cx - 3, cy - 2, "N")):
        sky.paint(r, x, y, k, "glow")
    return r


def frames():
    return [draw(k) for k in range(16)] + [stump()]
