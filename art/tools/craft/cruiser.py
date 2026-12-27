"""Heavy cruiser, bow up: a broad fortress hull, a stepped pagoda bridge between two pairs of guns, tandem funnels
flanked by searchlights and a floatplane crouched on its catapult over the stern."""
import numpy as np

import forge
from forge import Model, rect

from craft import monsoon, navy, ship
from craft.monsoon import COS, SIN

SIZE = (75, 199)
DECK = 7.0
CENTRE = (37.5, 99.5 + DECK * SIN)
MID = (37, 99)
MOUNTS = [(-15, -64), (15, -64), (-16, -20), (16, -20), (0, 23), (0, 62)]
SEATS = [9, 9, 9, 9, 8, 8]
DECKLINE = [(0, -94), (2.2, -90), (5.6, -84), (10, -76), (14.6, -68), (19.4, -59), (23.6, -49), (26.2, -38), (27.3, -20), (27.3, 14), (26.4, 36), (24, 54), (20.6, 70), (17.4, 80), (14.4, 87)]


def Y(dy, z=DECK):
    return (dy + (z - DECK) * SIN) / COS


def plan(points):
    return [(x, Y(y)) for x, y in points]


def model():
    m = Model()
    ship.hull(m, DECKLINE, Y, DECK, flare=1.15, bow_back=7, stern_back=2, knuckle=True, plate=2.1)
    ship.forecastle(m, DECKLINE, Y, DECK, DECK + 3, -41, plate=2.3)
    for s in (1, -1):
        ship.sponson(m, 15 * s, Y(-64, DECK + 3), 10.8, 2.5, DECK + 3, 2.3)
        # armour belt blisters amidships
        m.slab(plan([(s * 24, -28), (s * 29.6, -22), (s * 29.6, 34), (s * 24, 40)]), 1, 4.4, "gunmetal", "blister",
               inset=.04, base=2.8, gain=3.4, layer="hull")
        x0, x1 = sorted((s * 17, s * 27.6))
        m.paint(plan(rect(x0, 74, x1, 77)), "amber", "deck", level=2)
    # boat deck amidships, a low plate the superstructure stands on
    m.slab(plan([(-13, -34), (13, -34), (16, -8), (16, 30), (11, 50), (-11, 50), (-16, 30), (-16, -8)]), DECK, DECK + 2, "gunmetal", "boatdeck",
           inset=.02, base=2.8, gain=3, layer="deck")
    return m


FLOATPLANE = [
    ".........OO.........",
    "........OOoo........",
    "........wwtg........",
    "........wcNg........",
    "...wwwwwwNNggggguu..",
    "..wwwwwwwwtggggggguu",
    "..ttwwwttwtggttggguu",
    "..2.....wwtg.....1..",
    ".452....wtgg....341.",
    ".452....wtgg....341.",
    ".452....ttgu....341.",
    ".452.....tg.....341.",
    ".452.....tg.....341.",
    "..2...wwwwggggg..1..",
    "......ttOOOOoog.....",
    ".........oo.........",
]


def bridge(r, at):
    """The pagoda: a gun platform, the bridge with its windows, the conning tower on top and a rangefinder behind it."""
    x, y = at(0, -54)
    ship.tier(r, x, y, 18, 17, 4, level=2, chamfer=6)
    for s in (-1, 1):
        monsoon.disc(r, (x + 14 * s, y + 14), 3.4, lambda t, d: "5" if d > 2.2 and t > .2 else "1" if d > 2.2 else "3", layer="super")
        monsoon.line(r, (x + 14 * s, y + 14), (x + 18 * s, y + 10), "6", layer="super", only=None)
    for s in (-1, 1):
        ship.tier(r, x + 15 * s, y + 5, 5, 4, 2, level=4, chamfer=0, cast=False)
    ship.tier(r, x, y + 1, 12, 13, 3, level=3, chamfer=5)
    ship.screen(r, x, y + 3, 10)
    monsoon.line(r, (x - 9, y + 4), (x + 9, y + 4), "4", layer="super")
    ship.tier(r, x, y + 5, 7, 7, 3, level=5, chamfer=3)
    ship.screen(r, x, y + 7, 5, (1, 3, 5))
    ry = y + 17
    for dx in range(-16, 17):
        monsoon.paint(r, x + dx, ry, "6" if dx % 4 else "4", "super")
        monsoon.paint(r, x + dx, ry + 1, "3", "super")
        monsoon.shade(r, x + dx + 1, ry + 2, -2, 1)
    for s in (-1, 1):
        monsoon.stamp(r, (x + 15 * s - 1, ry - 1), ["565", "4c2", "321"], layer="super")
    monsoon.stamp(r, (x - 3, y + 12), [".66665.", "6555543", "5o0o0o2", "4333321", ".22221."], layer="super")


def details(r, turn, k, state):
    at = lambda dx, dy: (MID[0] + dx, MID[1] + dy)

    def on(x, dy, z=DECK):
        return monsoon.project((x, Y(dy), z), turn, CENTRE)

    ship.dress(r, MID, planked=[(-93, -42), (46, 86)],
               plates=[(-26, -38, -14, -24, 1), (14, -36, 26, -22, 0), (-26, -10, -17, 6, 0), (17, 4, 26, 20, 1), (-26, 24, -17, 40, 1), (17, 28, 26, 42, 0), (-12, -41, 12, -35, 1)],
               glints=[(-20, -44), (-23, 12), (-18, 48), (10, 66), (-6, -82), (-24, -20)])
    # bow: hawse pipes, chains, pennant number, breakwater
    for s in (1, -1):
        x, y = on(8.4 * s, -73.5, 10)
        monsoon.stamp(r, (x - 1, y), ["00", "01"], only="solid")
        monsoon.line(r, (x, y), (x - 2 * s, y - 3), "62")
    monsoon.stamp(r, (MID[0] - 3, on(0, -80, 10)[1] - 2), ["tt...t.", "..t.tt.", "tt...t.", "..t..t.", "tt..ttt"], layer="markings", only="solid")
    for s in (1, -1):
        a, b = on(0, -73.5, 10), on(9 * s, -69, 10)
        monsoon.line(r, a, b, "5", layer="deck")
        monsoon.line(r, (a[0], a[1] + 1), (b[0], b[1] + 1), "1", layer="deck")
    # capstans and winches between the forward guns
    for dy in (-70, -55):
        monsoon.disc(r, on(0, dy, 10), 2.6, lambda t, d: "5" if t > .4 else "3" if t > -.4 else "1", layer="deck")

    for (dx, dy), radius in zip(MOUNTS, SEATS):
        monsoon.mount(r, at(dx, dy), radius)

    bridge(r, at)

    # foremast between the middle guns: a tripod with a yard and signal lamp
    for s in (-1, 1):
        monsoon.line(r, at(s * 5, -14), at(0, -27), "43", layer="super", only=None)
    monsoon.line(r, at(0, -31), at(0, -19), "65", layer="super", only=None)
    monsoon.line(r, at(-6, -24), at(6, -24), "5", layer="super", only=None)
    monsoon.line(r, at(-5, -23), at(7, -23), "1", layer="super", only="solid")
    monsoon.paint(r, *at(0, -32), "R" if k % 6 < 3 else "r", "glow")

    # funnels and the uptakes beneath them
    x, y = at(0, -13)
    ship.tier(r, x, y, 9, 22, 3, level=3, chamfer=3)
    for dy in (-7, 6):
        ship.stack(r, at(0, dy), wide=15, long=8, body=5)
    for s in (-1, 1):
        monsoon.line(r, at(8 * s, -10), at(8 * s, 12), "5" if s < 0 else "2", layer="super")

    # searchlight platforms
    for s in (-1, 1):
        x, y = at(20 * s, -2)
        ship.tier(r, x, y - 4, 5, 8, 2, level=4, chamfer=2)
        ship.lens(r, (x, y))
        monsoon.line(r, at(12 * s, -1), at(15 * s, -1), "4", layer="super")

    # boats under canvas either side of the after guns
    for s in (-1, 1):
        monsoon.centred(r, at(19 * s + (1 if s < 0 else -1), 17), ["..5..", ".5zz.", "5zzz2", "4XXX2", "5zzz2", "5zzz2", "4XXX2", "5zzz2", "5zzz2",
                                                               "4XXX2", "5zzz2", "43331", ".111."], layer="super")
        for dy in (13, 21):
            monsoon.line(r, at(22 * s, dy), at(17 * s, dy), "1", layer="super")

    # after superstructure with the air-search radar
    x, y = at(0, 33)
    ship.tier(r, x, y, 13, 14, 4, level=3, chamfer=2)
    ship.tier(r, x, y + 2, 7, 9, 3, level=4, chamfer=3)
    for s in (-1, 1):
        monsoon.stamp(r, at(10 * s - 1, 36), ["44", "11", "44", "11"], only="solid")
        monsoon.disc(r, at(19 * s, 40), 3.6, lambda t, d: "5" if d > 2.4 and t > .2 else "1" if d > 2.4 else "2", layer="super")
        monsoon.line(r, at(19 * s, 40), at(22 * s, 44), "6", layer="super", only=None)
        monsoon.line(r, at(20 * s, 40), at(23 * s, 44), "4", layer="super", only=None)
    if state == "wreck":
        ship.radar(r, at(9, 50), 60, 8)
    else:
        ship.radar(r, at(0, 38), 96 + 15 * k, 11)
    # rafts beside the stern gun
    for s in (-1, 1):
        for dy in (55, 63):
            monsoon.stamp(r, at(18 * s - 2, dy), ["PPOo", "Oook", "kkkk", "2222"], layer="deck", only="solid")

    # catapult and floatplane
    for off, key in ((-2, "6"), (-1, "2"), (1, "6"), (2, "1")):
        monsoon.line(r, at(-14, 83 + off), at(13, 73 + off), key, layer="deck")
    for n in range(-12, 13, 4):
        y = 83 - (n + 14) * 10 / 27
        monsoon.stamp(r, at(n, int(y) - 1), ["4", "3", "1"], layer="deck", only="solid")
    if state != "wreck":
        for dy, row in enumerate(FLOATPLANE):
            for dx, ch in enumerate(row):
                if ch != ".":
                    x, y = at(dx - 10, 71 + dy)
                    monsoon.shade(r, x + 2, y + 2, -2, 0)
        monsoon.stamp(r, at(-10, 71), FLOATPLANE, layer="super")

    ship.weather(r, on, DECKLINE, DECK, [-60, -46, -32, -10, 4, 30, 44, 60, 76], rust=[-78, -36, 12, 52, 81])


WOUNDS = [(-9, -40), (17, 3), (-18, 31), (7, 46), (-6, 76), (12, -76)]


def scars(r, at):
    for n, (dx, dy) in enumerate(WOUNDS):
        monsoon.burst(r, at(dx, dy), 7 if n < 4 else 5, 41 + n)


def frame(k, state):
    a = k * np.pi / 6
    turn = forge.spin(bank=2.1 * np.sin(a), pitch=.35 * np.cos(a)) if state == "whole" else forge.spin(bank=-3, pitch=-.2)
    r = forge.render(model(), SIZE, turn, centre=CENTRE, clean=False)
    navy.tidy(r, 1)
    details(r, turn, k, state)
    return r


PIECES = [
    [(0, 0), (75, 0), (75, 62), (62, 66), (55, 61), (47, 69), (39, 62), (31, 68), (22, 61), (14, 67), (0, 63)],
    [(0, 63), (14, 67), (22, 61), (31, 68), (39, 62), (47, 69), (55, 61), (62, 66), (75, 62), (75, 139), (63, 144), (54, 138), (46, 146), (37, 140), (29, 147), (20, 139), (11, 145), (0, 141)],
    [(0, 141), (11, 145), (20, 139), (29, 147), (37, 140), (46, 146), (54, 138), (63, 144), (75, 139), (75, 199), (0, 199)],
]


def frames():
    out = [frame(k, "whole") for k in range(12)]
    at = lambda dx, dy: (MID[0] + dx, MID[1] + dy)
    for k in range(3):
        r = frame(0, "damaged")
        scars(r, at)
        for n, (dx, dy) in enumerate(WOUNDS):
            monsoon.fire(r, at(dx, dy + 1), k + n, small=n > 3)
        out.append(r)
    battered = frame(0, "wreck")
    scars(battered, at)
    for n, (dx, dy) in enumerate([(0, -34), (-10, 40), (12, -6), (6, 70)]):
        monsoon.burst(battered, at(dx, dy), 10, 60 + n)
    return out + [monsoon.piece(battered, p, 15 + n) for n, p in enumerate(PIECES)]
