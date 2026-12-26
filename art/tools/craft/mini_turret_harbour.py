"""The gunship's storm turret: a round armoured drum, two long braked cannons and a sodium searchlight. Sixteen headings."""
from forge import Model, SPINE, ngon, rect

from craft import navy, squadron as sq

SIZE = (43, 43)
CENTRE = (21.5, 22)
INK = sq.HARBOUR
PIVOT = (0, 0, 2)
GUNS = {"gun_l": (-3.3, -19.0, 4.2), "gun_r": (3.3, -19.0, 4.2)}
ANCHORS = {**GUNS, "pivot": PIVOT}


def model():
    m = Model()
    m.slab(ngon(0, 0, 9.2, 12, turn=15), 0, 1.8, "steel", "base", inset=.06, base=1.8, gain=3.4)
    m.slab(ngon(0, .8, 8.4, 10, turn=18), 1.8, 7.0, "gunmetal", "house", inset=.28, base=3.8, gain=4.6)
    for x in (-3.3, 3.3):
        m.loft([(-16.4, x, 4.2, 1.6, 1.9), (-7.0, x, 4.0, 2.0, 2.3)], "steel", "barrel", profile=SPINE, base=3.4, gain=3.8, layer="guns", weight=1.4)
        m.loft([(-19.2, x, 4.2, 2.3, 2.5), (-15.8, x, 4.2, 2.3, 2.5)], "steel", "brake", profile=SPINE, base=2.6, gain=3.6, layer="guns")
    m.slab(rect(-5.8, -9.6, 5.8, -5.8), 2.2, 6.2, "gunmetal", "mantlet", inset=.14, base=3.2, gain=4)
    m.slab(rect(-4.4, 6.8, 4.4, 10.6), 2.2, 5.8, "gunmetal", "locker", inset=.12, base=3.0, gain=3.8)
    m.paint([(-9, 2.6), (9, 2.6), (9, 5.0), (-9, 5.0)], "ochre", "house", shift=-.4)
    m.paint([(-2, -5.6), (2, -5.6), (2, 1.0), (-2, 1.0)], "oxblood", "house", shift=.2)
    m.paint(rect(-10, -4, 10, 12), "ochre", "house", shift=-1)
    return m


def finish(r, k):
    heading = k * 22.5
    navy.trim(r)
    x, y = sq.project((3.6, -.4, 7.2), heading, CENTRE)
    INK.centred(r, (x, y), [".55.", "5IJ3", "4HH3", ".33."], only="solid")
    INK.paint(r, x, y, "K", "glow")
    INK.paint(r, x - 1, y, "I", "glow")
    x, y = sq.project((-3.4, 1.0, 7.2), heading, CENTRE)
    INK.centred(r, (x, y), ["dc", "cb"], only="solid")
    x, y = sq.project((0, 9.0, 6.0), heading, CENTRE)
    INK.paint(r, x, y, "P", "glow")


def frames():
    return sq.headings(INK, model, SIZE, CENTRE, after=finish)
