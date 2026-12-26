"""THE LADLE, a flying works barge: a squat ivory hull round one crucible, two stacks, a jib crane, two ducted lift rotors
on outriggers and three launch bays along the bow. Bow down the screen."""
from forge import Model, ngon, rect

from craft import foundry_bay, foundry_kit as kit, navy, skyforge as sky

SIZE = (121, 81)
CENTRE = (60.5, 40.5)
PIVOT = (60, 40)
DECK = 8.0
BAYS = [(-37, 3), (0, 16), (37, 3)]
ROTORS = [(-39, -18), (39, -18)]
CRUCIBLE = (0, -8)
STACKS = [(-14, -21, 23), (14, -21, 23)]
SNAPPED = 1


def down(s, z=DECK):
    return kit.down(s, z)


def plan(points, z=DECK):
    return kit.plan(points, z)


def model(damaged=False):
    m = Model()
    m.slab(plan([(-22, -24), (22, -24), (30, -12), (30, 15), (18, 26), (-18, 26), (-30, 15), (-30, -12)]), 0, DECK,
           "enamel", "deck", inset=.05, base=3.6, gain=4.8)
    m.slab(plan([(-17, 23), (17, 23), (9, 28), (0, 30), (-9, 28)]), 0, DECK - .5, "enamel", "prow", inset=.07, base=3.5, gain=4.8)
    for outline in kit.mirrored([(24, -9), (47, -9), (55, 1), (52, 11), (42, 17), (24, 20)]):
        m.slab(plan(outline), 0, DECK - 1.0, "enamel", "flank", inset=.08, base=3.6, gain=4.8)
    for outline in kit.mirrored([(24, -17), (36, -22), (40, -13), (27, -8)]):
        m.slab(plan(outline), 1, DECK - 1.5, "enamel", "outrigger", inset=.08, base=3.2, gain=4.4)
    for x, s in ROTORS:
        kit.tube(m, (x, down(s, DECK + 3)), 12.4, 9.6, 2, DECK + 3.5, "enamel", "duct", base=3.6, gain=5)
    for x, s in BAYS:
        m.slab(plan(rect(x - 13.4, s - 11.4, x + 13.4, s + 11.4)), DECK - 2, DECK + 1.2, "smoke", "bayframe", inset=.07, base=2.4, gain=3.6)
    m.slab(plan([(-9, -28), (9, -28), (11, -17), (-11, -17)], 12), DECK, 12, "enamel", "stern", inset=.12, base=3.9, gain=4.6)

    cx, cs = CRUCIBLE
    kit.tube(m, (cx, down(cs, 13)), 11.8, 8.4, DECK, 13, "smoke", "crucible", n=20, base=2.6, gain=3.8)
    m.slab(ngon(cx, down(cs, 9), 8.6, 20), DECK - 1, DECK + 1, "smoke", "bed", base=1.0, gain=2)

    for k, (x, s, top) in enumerate(STACKS):
        if damaged and k == SNAPPED:
            top = 15
        kit.stack(m, (x, down(s, DECK)), 5.0, DECK + 2, top, f"stack{k}")

    m.slab(ngon(-21, down(0, 12), 4.4, 10), DECK, 14, "smoke", "post", inset=.2, base=2.6, gain=3.6)
    m.slab(plan([(-22.6, -1.8), (-19.6, 2.6), (2.4, -7.6), (.4, -12.0)], 16), 14, 16.4, "steel", "jib", base=3.4, gain=3.8, weight=1.6)

    m.paint(plan([(-11, 25.5), (11, 25.5), (8, 28), (-8, 28)]), "smoke", "prow", shift=-1.0)
    m.paint(plan(rect(-22, 22.5, 22, 24.4)), "smoke", "deck", shift=-1.6)
    m.paint(plan(rect(48, -10, 51, 20)), "smoke", "flank", shift=-1.2)
    m.paint(plan(rect(-51, -10, -48, 20)), "smoke", "flank", shift=-1.2)
    for s in (1, -1):
        m.paint(plan(rect(28 * s - 1.4, -22, 28 * s + 1.4, -8)), "smoke", "outrigger", shift=-1.2)
    for x in (-15, -7):
        m.paint(plan(rect(x, -10, x + 3, 2), 16), "fire", "jib", level=2, weight=1.8)
    return m


def at(x, s):
    return PIVOT[0] + int(x), PIVOT[1] + int(s)


def on(x, y, z):
    return sky.project((x, y, z), 0, CENTRE)


def decks(r):
    for x0, y0, x1, y1 in ((-22, 9, -16, 19), (16, 9, 22, 19)):
        kit.plate(r, *at(x0, y0), *at(x1, y1))
    for s in (1, -1):
        sky.run(r, at(22 * s, -22), at(28 * s, -12), "2")
        sky.run(r, at(26 * s, -6), at(26 * s, 4), "2")
        sky.rivets(r, at(28 * s - 1, 17), at(46 * s - 1, 15), pitch=4)
        kit.rail(r, at(53 * s, 7), at(43 * s, 15))
    for x in (16, -23):
        kit.grille(r, at(x, -6), 8, 3, glow=True)
    sky.centred(r, at(20, 5), [".555.", "5aab4", "4abb3", "3bbc2", ".221."], only="solid")


def mounts(r):
    for x, s in BAYS:
        kit.well(r, *at(x - 12, s - 10))


def furnace(r, phase, spill=False):
    cx, cs = CRUCIBLE
    x, y = on(cx, down(cs, 13), 10)
    kit.melt(r, (x, y), 7.8, 7.4, phase, spill)


def crane(r, on_light):
    """The jib's hoist, hanging over the melt, and the warning lamp on its post."""
    x, y = on(1, down(-9, 16.4), 16.4)
    sky.stamp(r, (x - 3, y - 3), ["kkkkkj", "jwbwbh", "jbwbwh", "ihhhhg", ".a..a."])
    sky.run(r, (x - 1, y + 2), (x - 1, y + 3), "b", only=None)
    kit.lamp(r, *on(-22, down(0, 14), 14), on_light)


def chimneys(r, damaged=False):
    for k, (x, s, top) in enumerate(STACKS):
        if damaged and k == SNAPPED:
            px, py = on(x, down(s), 15)
            sky.centred(r, (px, py), ["..b.c..", ".baab..", "baPQab.", "bPQRPab", ".aPPab.", "..bab.."])
            sky.fire(r, (px - 2, py - 6), sky.FLAMES[0])
            continue
        kit.mouth(r, on(x, down(s), top), 3.5, heat=2)


def fittings(r):
    x, y = on(0, down(26, 8), 8)
    sky.centred(r, (x, y - 1), [".aaaaa.", "aNOPONa", "aOQRQOa", "aNOPONa", ".aaaaa."], layer="glow")
    kit.windows(r, PIVOT[1] + 27, [PIVOT[0] - 12, PIVOT[0] - 7, PIVOT[0] + 6, PIVOT[0] + 11])
    kit.windows(r, PIVOT[1] + 17, [PIVOT[0] - 43, PIVOT[0] - 36, PIVOT[0] - 29, PIVOT[0] + 28, PIVOT[0] + 35, PIVOT[0] + 42])


def stains(r):
    for x, s, rows in ((-28, -24, ["..lll.", ".lmml.", "..lml.", "..ll.."]), (20, -26, ["..lll.", ".lmml.", "..lml.", "..ll.."]),
                       (-27, 14, ["ll.", "lml", ".ll"])):
        kit.soot(r, at(x, s), rows)


def wheels(r, k, stopped=None):
    for n, (x, s) in enumerate(ROTORS):
        px, py = on(x, down(s, DECK + 3), DECK)
        dead = n == stopped
        kit.rotor(r, (px, py), 9.8, 38 if dead else k * 22.5 + n * 45, stopped=dead)


def frame(k, damaged=False):
    r = sky.render(model(damaged), SIZE, CENTRE, cast=.9)
    decks(r)
    stains(r)
    mounts(r)
    fittings(r)
    furnace(r, k, damaged)
    chimneys(r, damaged)
    crane(r, k % 4 < 2)
    wheels(r, k, stopped=1 if damaged else None)
    navy.trim(r)
    return r


BREACHES = [(-30, -14, sky.TEAR), (13, 11, sky.TEAR), (-40, 12, sky.GASH), (40, -5, sky.SPLIT), (6, -25, sky.SPLIT), (-17, 6, sky.GASH)]
FIRES = [(-22, -11, True), (21, 15, True), (-36, 14, False), (40, -4, False), (-8, 2, False)]
SCORCH = [(-22, -12, 9), (20, 14, 8), (-37, 13, 5), (8, -24, 6), (30, -8, 5)]


def scars(r):
    for x, s, radius in SCORCH:
        sky.scorch(r, *at(x, s), radius)
    for x, s, rows in BREACHES:
        sky.breach(r, at(x, s), rows)


def fires(r, k):
    for n, (x, s, big) in enumerate(FIRES):
        rows = (sky.FLAMES if big else sky.LICKS)[(k + n) % 3]
        px, py = at(x, s)
        sky.fire(r, (px - len(rows[0]) // 2 + 2, py - len(rows) // 2), rows)


PIECES = {
    "starboard_rotor": [(72, 0), (121, 0), (121, 34), (100, 31), (92, 36), (84, 30), (78, 33), (75, 18)],
    "port_rotor": [(0, 0), (49, 0), (46, 18), (43, 33), (37, 30), (29, 36), (21, 31), (0, 34)],
    "crucible": [(49, 0), (72, 0), (75, 18), (78, 33), (74, 45), (66, 42), (60, 49), (53, 43), (45, 46), (43, 33), (46, 18)],
    "starboard_bow": [(78, 33), (84, 30), (92, 36), (100, 31), (121, 34), (121, 81), (61, 81), (64, 68), (59, 60), (66, 52), (60, 49),
                      (66, 42), (74, 45)],
    "port_bow": [(0, 34), (21, 31), (29, 36), (37, 30), (43, 33), (45, 46), (53, 43), (60, 49), (66, 52), (59, 60), (64, 68), (61, 81),
                 (0, 81)],
}


def frames():
    level = [frame(k) for k in range(kit.LEVELS)]
    hurt = []
    for k in range(kit.LEVELS):
        r = frame(k, damaged=True)
        scars(r)
        fires(r, k)
        hurt.append(r)
    battered = frame(1, damaged=True)
    scars(battered)
    for x, s in BAYS:
        kit.lay(battered, foundry_bay.destroyed(), *at(x, s))
    return level + hurt + [sky.piece(battered, outline, n) for n, outline in enumerate(PIECES.values())]
