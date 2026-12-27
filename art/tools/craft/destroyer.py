"""Fleet destroyer, bow up: a lean raked knife of a hull, low bridge under a turning radar, quad tubes across the waist
and depth charges racked over a square stern. Three empty turret seats sit where the simulation mounts its guns."""
import numpy as np

import forge
from forge import Model, SPINE, ngon, rect

from craft import monsoon, navy, ship
from craft.monsoon import COS, SIN

SIZE = (59, 149)
DECK = 6.0
CENTRE = (29.5, 74.5 + DECK * SIN)
MID = (29, 74)
MOUNTS = [(0, -40), (0, -3), (0, 36)]
SEAT = 8.0
DECKLINE = [(0, -71), (2.4, -64), (5.6, -55), (9.4, -45), (13.2, -34), (16.4, -22), (18.6, -9), (19.4, 6), (19.2, 22), (17.8, 38), (15.2, 52), (11.8, 66)]


def Y(dy, z=DECK):
    """Model y of the point that lands dy pixels below the ship's middle at height z."""
    return (dy + (z - DECK) * SIN) / COS


def plan(points):
    return [(x, Y(y)) for x, y in points]


def model():
    m = Model()
    ship.hull(m, DECKLINE, Y, DECK, flare=1.2, bow_back=5, stern_back=2, knuckle=True, plate=2.1)
    ship.forecastle(m, DECKLINE, Y, DECK, DECK + 3, -27, plate=2.3)

    # bridge: deckhouse, a tall bridge with wings, the director on its roof
    m.slab(plan([(-8, -29), (8, -29), (12.5, -24), (12.5, -13), (-12.5, -13), (-12.5, -24)]), DECK, DECK + 5, "gunmetal", "bridge",
           inset=.08, base=3.6, gain=2, layer="super")
    m.slab(plan([(-6, -28), (6, -28), (9.5, -24), (9.5, -18), (-9.5, -18), (-9.5, -24)]), DECK + 5, DECK + 12, "gunmetal", "top",
           inset=.1, base=4.3, gain=3, layer="super")
    for s in (1, -1):
        m.slab(plan([(9 * s, -23), (17 * s, -22), (17 * s, -18.5), (9 * s, -18)]), DECK + 7, DECK + 8.6, "gunmetal", "wing",
               base=3.8, gain=3.4, layer="super")

    # funnel: raked, an orange band under a black cap
    ship.funnel(m, 0, Y(10.5), 5.4, 4.0, DECK, DECK + 12, rake=2.4)

    # quad torpedo tubes slewed across the waist
    tubes = Model()
    tubes.slab(ngon(0, 0, 5.4, 8, turn=22.5), DECK, DECK + 1.6, "gunmetal", "tubebase", base=2.2, gain=3, layer="deck")
    for x in (-3.9, -1.3, 1.3, 3.9):
        tubes.loft([(-11.5, x, DECK + 1.6, 1.15, 2), (11.5, x, DECK + 1.6, 1.15, 2)], "gunmetal", "tubes", profile=SPINE, base=4.0, gain=4, layer="super")
    ship.turned(tubes, 90)
    m.faces += tubes.moved(0, Y(22.5)).faces
    m.paint(plan(rect(8.2, 17, 10, 30)), "amber", "tubes", level=1)
    m.paint(plan(rect(-10, 17, -8.2, 30)), "gunmetal", "tubes", level=1)

    for y in (2.5, 8.5):
        m.slab(plan(rect(13.4, y, 17, y + 4.6)), DECK, DECK + 2.6, "amber", "raft", inset=.22, base=1.7, gain=3, layer="deck")

    # aft deckhouse and after funnel stub behind the tubes
    m.slab(plan(rect(-10, 46.5, 10, 52)), DECK, DECK + 4.5, "gunmetal", "house", inset=.1, base=3.5, gain=4, layer="super")

    for x in (-1, 1):
        m.paint(plan([(x * 12.4, 61), (x * 8.8, 61), (x * 4.4, 66.5), (x * 8, 66.5)]), "amber", "deck", level=2)
        m.paint(plan([(x * 6.4, 61), (x * 2.8, 61), (x * -1.6, 66.5), (x * 2, 66.5)]), "amber", "deck", level=2)
    return m


def details(r, turn, k, state):
    at = lambda dx, dy: (MID[0] + dx, MID[1] + dy)

    def on(x, dy, z=DECK):
        return monsoon.project((x, Y(dy), z), turn, CENTRE)

    ship.dress(r, MID, planked=[(-70, -28), (30, 66)], plates=[(-19, -12, -6, 1, 1), (7, -10, 19, 2, 0), (-19, 14, -8, 30, 0), (8, 18, 19, 32, 1), (-8, 1, 8, 13, 1)],
               glints=[(-13, -30), (-16, -6), (-15, 36), (5, 44), (-5, -61)])
    # forecastle: hawse pipes, chains, pennant number and the breakwater
    for s in (1, -1):
        x, y = on(2.4 * s, -62, 9)
        monsoon.paint(r, x, y, "0")
        monsoon.line(r, (x, y - 1), (x - s, y - 5), "52")
    monsoon.stamp(r, (MID[0] - 3, on(0, -56, 9)[1] - 1), ["..t.ttt", ".tt...t", "..t..t.", "..t..t.", ".ttt.t."], layer="markings", only="solid")
    for s in (1, -1):
        a, b = on(0, -52, 9), on(8 * s, -46, 9)
        monsoon.line(r, a, b, "5", layer="deck")
        monsoon.line(r, (a[0], a[1] + 1), (b[0], b[1] + 1), "1", layer="deck")

    for (dx, dy) in MOUNTS:
        monsoon.mount(r, at(dx, dy), SEAT)

    x, y = on(0, -20.5, 14)
    monsoon.stamp(r, (x - 12, y - 5), BRIDGE, layer="super")
    monsoon.stamp(r, (x - 8, y - 3), ["oO.oO.oO.oO.oO.oO"], layer="glow")

    x, y = on(0, -20.5, DECK)
    if state == "wreck":
        ship.radar(r, (x + 7, y + 9), 55, 6)
    else:
        ship.radar(r, (x, y), 6 + 15 * k, 8)
        monsoon.paint(r, x, y - 1, "R" if k % 6 < 3 else "r", "glow")

    # funnel
    x, y = on(0, 10.5, 14)
    ship.stack(r, (x, y), wide=13, long=7, body=4)

    # waist: hatch gratings, raft straps, a davit for the boat
    for y in (2.5, 8.5):
        x, yy = on(15.2, y + 2.3, 8.6)
        monsoon.stamp(r, (x - 2, yy), ["11111"], only="solid")
    x, y = on(-15.4, 10.5, 9)
    monsoon.centred(r, (x, y), ["..5..", ".521.", "52221", "54431", "52221", "52221", "54431", "52221", "52221", "54431", "43321", ".111."], layer="super")
    for dy in (5, 15):
        a, b = on(-18.8, dy), on(-16.5, dy, 9)
        monsoon.line(r, a, b, "1")
        monsoon.paint(r, *a, "4")

    # aft deckhouse: door, vents, a range lamp
    x, y = on(0, 49.5, 10.5)
    monsoon.stamp(r, (x - 7, y - 1), ["55.......55", "22.......22", "11.......11"], only="solid")
    monsoon.stamp(r, (x - 2, y - 1), ["04440", "04440"], only="solid")

    # depth charge racks over the stern
    for s in (1, -1):
        x = MID[0] + 9 * s
        for dy in (53, 56, 59):
            monsoon.stamp(r, (x - 2, MID[1] + dy - 1), ["5432.", "43211", ".111."], only="solid")
        monsoon.line(r, (x - 3 * s, MID[1] + 52), (x - 3 * s, MID[1] + 62), "4")
        monsoon.line(r, (x + 3 * s, MID[1] + 52), (x + 3 * s, MID[1] + 62), "2")
    monsoon.stamp(r, at(-3, 54), ["..t.ttt", ".tt...t", "..t..t.", "..t..t.", ".ttt.t."], layer="markings", only="solid")

    ship.weather(r, on, DECKLINE, DECK, [-44, -30, -6, 18, 34, 52], rust=[-55, 2, 41])


WOUNDS = [(-7, 24), (10, -17), (-11, 47), (9, 12)]


def scars(r, at):
    for n, (dx, dy) in enumerate(WOUNDS):
        monsoon.burst(r, at(dx, dy), 7 if n < 3 else 5, 11 + n)


def frame(k, state):
    a = k * np.pi / 6
    turn = forge.spin(bank=2.6 * np.sin(a), pitch=.5 * np.cos(a)) if state == "whole" else forge.spin(bank=-3.4, pitch=-.3)
    r = forge.render(model(), SIZE, turn, centre=CENTRE, clean=False)
    navy.tidy(r, 1)
    details(r, turn, k, state)
    return r


BRIDGE = [
    "......5555555555555......",
    "....50000000000000003....",
    "...5000000000000000003...",
    "...5544444444444444433...",
    "5555444444444444444443333",
    "5444444444444444444443332",
    "2221344444444444444431111",
    ".....44444444444443......",
    ".....44444444444443......",
    ".....22222222222221......",
    ".....11111111111110......",
]
PIECES = [
    [(0, 0), (59, 0), (59, 53), (46, 56), (40, 52), (35, 58), (29, 54), (23, 60), (17, 55), (11, 59), (0, 56)],
    [(0, 56), (11, 59), (17, 55), (23, 60), (29, 54), (35, 58), (40, 52), (46, 56), (59, 53), (59, 91), (48, 95), (41, 91), (34, 97), (27, 92), (20, 96), (13, 90), (0, 94)],
    [(0, 94), (13, 90), (20, 96), (27, 92), (34, 97), (41, 91), (48, 95), (59, 91), (59, 149), (0, 149)],
]


def frames():
    out = [frame(k, "whole") for k in range(12)]
    at = lambda dx, dy: (MID[0] + dx, MID[1] + dy)
    for k in range(3):
        r = frame(0, "damaged")
        scars(r, at)
        for n, (dx, dy) in enumerate(WOUNDS):
            monsoon.fire(r, at(dx, dy + 1), k + n, small=n > 1)
        out.append(r)
    battered = frame(0, "wreck")
    scars(battered, at)
    for n, (dx, dy) in enumerate([(0, -17), (-5, 20), (8, 48)]):
        monsoon.burst(battered, at(dx, dy), 8, 30 + n)
    return out + [monsoon.piece(battered, p, 5 + n) for n, p in enumerate(PIECES)]
