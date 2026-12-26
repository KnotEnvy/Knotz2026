"""Storm launch, bow up: built to take green water, so a whaleback bow, a shut wheelhouse with a windscreen slit,
two squat exhausts and a striped stern; one small twin mount on the foredeck."""
import numpy as np

import forge
from forge import Model, SPINE, rect

from craft import monsoon, navy, ship
from craft.monsoon import COS, SIN

SIZE = (35, 71)
DECK = 5.0
CENTRE = (17.5, 35.5 + DECK * SIN)
MID = (17, 35)
SEAT = (0, -10)
DECKLINE = [(0, -30), (4.4, -26), (7.8, -19), (10, -9), (10.8, 4), (10.8, 18), (9.4, 29)]


def Y(dy, z=DECK):
    return (dy + (z - DECK) * SIN) / COS


def plan(points):
    return [(x, Y(y)) for x, y in points]


def turns(k):
    a = k * np.pi / 3
    if k < 6:
        return forge.spin(bank=4 * np.sin(a), pitch=1.2 * np.cos(a))
    return forge.spin(bank=-6, pitch=-.6) if k < 9 else forge.spin(bank=-9, pitch=-1)


def seat(k):
    return monsoon.project((0, Y(SEAT[1]), DECK), turns(k), CENTRE)


def model():
    m = Model()
    ship.hull(m, DECKLINE, Y, DECK, flare=1.2, bow_back=3)
    # whaleback over the bow
    m.loft([(Y(-29), 0, DECK - .2, .6, .8), (Y(-23), 0, DECK - .2, 5.4, 2.8), (Y(-17), 0, DECK - .2, 8, 3.2)], "gunmetal", "whaleback",
           profile=SPINE, base=3.3, gain=3.8, layer="deck")
    # spray rails along the flanks
    for s in (1, -1):
        m.slab(plan([(s * 9.4, -14), (s * 11.8, -6), (s * 12, 20), (s * 10.2, 24), (s * 9, -12)]), DECK - 1, DECK + 1.4, "gunmetal", "rail",
               base=3.4, gain=3.6, layer="hull")
    # wheelhouse with a raked face and a raised conning cab
    m.slab(plan([(-5.4, -2), (5.4, -2), (8, 3), (8, 14), (-8, 14), (-8, 3)]), DECK, DECK + 7, "gunmetal", "house",
           inset=.16, base=4.1, gain=3.4, layer="super")
    for s in (1, -1):
        m.loft([(Y(15.5), 3.6 * s, DECK, 2.4, 4.4), (Y(22), 3.6 * s, DECK, 2.6, 5)], "gunmetal", "stack", profile=SPINE, base=4.4, gain=3.2, layer="super")
        x0, x1 = sorted((1.2 * s, 6 * s))
        m.paint(plan(rect(x0, 19.5, x1, 23)), "gunmetal", "stack", level=0, layer="super")
    for s in (1, -1):
        for x0 in (9.6, 4.8, .2):
            m.paint(plan([(s * x0, 25.6), (s * (x0 - 2.2), 25.6), (s * (x0 - 4.4), 29), (s * (x0 - 2.2), 29)]), "amber", "deck", level=2)
    return m


def details(r, k, state):
    turn = turns(k)

    def on(x, dy, z=DECK):
        return monsoon.project((x, Y(dy), z), turn, CENTRE)

    monsoon.mount(r, on(*SEAT), 5.6)
    # whaleback seam, hawse and a bone number
    a, b = on(0, -28, 8), on(0, -19, 8)
    monsoon.line(r, a, b, "5", layer="deck")
    for s in (1, -1):
        monsoon.paint(r, *on(3.4 * s, -23.5, 8), "0")
    # windscreen slit and a dim lamp inside
    x, y = on(0, 1.4, 12)
    ship.screen(r, x, y, 5, (1, 3, 4))
    monsoon.stamp(r, (x - 5, y - 1), ["55555555555"], layer="super", only="solid")
    # roof number and hatch
    x, y = on(0, 6, 12)
    monsoon.stamp(r, (x - 2, y), ["tttt.", "...t.", "..t..", ".t...", ".t..."], layer="markings", only="solid")
    x, y = on(-4.4, 9, 12)
    monsoon.stamp(r, (x - 1, y - 1), ["55", "41", "21"], only="solid")
    # aerial with a blinking tip
    x, y = on(3.6, 10, 12)
    monsoon.line(r, (x, y), (x + 3, y - 7), "4", layer="super", only=None)
    if state != "wreck":
        monsoon.paint(r, x + 3, y - 8, "R" if k % 3 == 0 else "r", "glow")
    for s in (1, -1):
        monsoon.stamp(r, (on(5.4 * s, 26)[0] - 1, on(0, 25)[1]), ["554", "432", ".11"], only="solid")
        x, y = on(9 * s, 8)
        monsoon.stamp(r, (x - (s > 0), y), ["PO", "Ok", "Ok", "kk"], layer="deck", only="solid")
    ship.weather(r, on, DECKLINE, DECK, [-16, -2, 12, 24], rust=[-20, 6])


WOUNDS = [(-4, -20), (5, 11), (-6, 24)]


def frame(k, state):
    r = forge.render(model(), SIZE, turns(k), centre=CENTRE, clean=False)
    navy.tidy(r, 1)
    details(r, k, state)
    return r


def scars(r):
    for n, (dx, dy) in enumerate(WOUNDS):
        monsoon.burst(r, (MID[0] + dx, MID[1] + dy), 4, 71 + n)


def frames():
    out = [frame(k, "whole") for k in range(6)]
    for k in range(3):
        r = frame(6 + k, "damaged")
        scars(r)
        for n, (dx, dy) in enumerate(WOUNDS):
            monsoon.fire(r, (MID[0] + dx, MID[1] + dy + 1), k + n, small=n > 0)
        out.append(r)
    r = frame(9, "wreck")
    scars(r)
    for n, (dx, dy) in enumerate([(0, -3), (4, 6), (-3, 17)]):
        monsoon.burst(r, (MID[0] + dx, MID[1] + dy), 6, 80 + n)
    return out + [r]
