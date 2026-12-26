"""The box bomber's ball turret: an ivory drum in a sooted ring, twin black guns and an orange sight;
sixteen headings, then its torn stump."""
from forge import Model, SPINE, ngon, rect

from craft import navy, sky_ace, skyforge as sky

SIZE = (21, 21)
CENTRE = (10.5, 10.5)
SKIN = "tail_gunner"


def model():
    m = Model()
    m.slab(ngon(0, 0, 6.3, 12, turn=15), 0, 1.2, "smoke", "base", inset=.04, base=1.1, gain=2.4)
    m.slab(ngon(0, .3, 4.3, 8, turn=22.5), 1.2, 4.8, "enamel", "house", inset=.3, base=3.8, gain=4.6)
    for x in (-1.9, 1.9):
        m.loft([(-10.4, x, 3.4, 1.0, 1.0), (-3.4, x, 3.4, 1.0, 1.1)], "smoke", "gun", profile=SPINE, base=2.0, gain=2.4, layer="guns", weight=2.8)
    m.slab(rect(-3.0, -4.4, 3.0, -2.4), 3.0, 5.2, "smoke", "mantlet", inset=.1, base=2.2, gain=3, weight=1.3)
    m.slab(rect(-1.6, 1.4, 1.6, 3.4), 4.8, 5.8, "smoke", "lid", inset=.1, base=2.4, gain=3)
    return m


def draw(k):
    heading = k * 22.5
    r = sky.render(model(), SIZE, CENTRE, heading=heading)
    navy.trim(r, keep=("steel",))
    x, y = sky.project((0, -1.0, 5.4), heading, CENTRE)
    sky.paint(r, x, y, "P", "glow")
    for side in (-1.8, 1.8):
        x, y = sky.project((side, -10.4, 3.6), heading, CENTRE)
        if navy.solid(r, x, y):
            sky.paint(r, x, y, "k", "guns")
    return r


STUMP = [".....34....",
         "..4cbaab2..",
         ".43baaaac..",
         ".3baaPaabc.",
         "cbaaNQNaab2",
         "cbaPNaaaab3",
         ".baaaaPab2.",
         ".hgbaaabc..",
         "hg..cbbc..."]


def stump():
    r = draw(0)
    r.ramp[:] = ""
    r.layer[:] = ""
    sky.stamp(r, (5, 6), STUMP)
    for x, y, k in ((9, 9, "P"), (10, 10, "Q"), (8, 11, "O")):
        sky.paint(r, x, y, k, "glow")
    return r


def frames():
    out = [draw(k) for k in range(16)] + [stump()]
    return [sky_ace.mirrored(r) for r in out] if SKIN.startswith("mirror") else out
