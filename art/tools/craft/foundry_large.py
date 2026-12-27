"""THE CATHEDRAL, a foundry that flies: an ivory anvil of a hull carrying an open crucible under a gantry crane, three
stacks over the stern, two ducted lift rotors on its shoulders, four launch bays and two gun mounts. Bow down the screen."""

import live
from forge import Model, ngon, rect

from craft import foundry_bay, foundry_kit as kit, foundry_turret, navy, skyforge as sky

SIZE = (161, 103)
CENTRE = (80.5, 51.5)
PIVOT = (80, 51)
DECK = 8.0
BAYS = [(-52, 0), (-18, 18), (18, 18), (52, 0)]
TURRETS = [(-31, -23), (31, -23)]
ROTORS = [(-57, -24), (57, -24)]
CRUCIBLE = (0, -9)
STACKS = [(-13, -28, 23), (0, -32, 27), (13, -28, 23)]
SNAPPED = 2


def down(s, z=DECK):
    return kit.down(s, z)


def plan(points, z=DECK):
    return kit.plan(points, z)


def model(damaged=False):
    m = Model()
    m.slab(plan([(-27, -35), (27, -35), (45, -14), (45, 14), (31, 31), (-31, 31), (-45, 14), (-45, -14)]), 0, DECK,
           "enamel", "deck", inset=.04, base=3.6, gain=4.8)
    m.slab(plan([(-31, 29), (31, 29), (17, 36), (0, 40), (-17, 36)]), 0, DECK - .5, "enamel", "prow", inset=.05, base=3.5, gain=4.8)
    for outline in kit.mirrored([(40, -13), (68, -13), (75, -2), (74, 10), (62, 19), (40, 25)]):
        m.slab(plan(outline), 0, DECK - 1.0, "enamel", "flank", inset=.07, base=3.6, gain=4.8)
    for outline in kit.mirrored([(24, -29), (40, -29), (48, -37), (68, -30), (65, -10), (38, -10)]):
        m.slab(plan(outline), 1, DECK - 1.5, "enamel", "shoulder", inset=.06, base=3.2, gain=4.4)
    for x, s in ROTORS:
        kit.tube(m, (x, down(s, DECK + 3)), 14.6, 11.4, 2, DECK + 3.5, "enamel", "duct", base=3.6, gain=5)
    for x, s in BAYS:
        m.slab(plan(rect(x - 13.4, s - 11.4, x + 13.4, s + 11.4)), DECK - 2, DECK + 1.2, "smoke", "bayframe", inset=.07, base=2.4, gain=3.6)
    m.slab(plan([(-22, -39), (22, -39), (25, -24), (-25, -24)], 12), DECK, 12, "enamel", "stern", inset=.1, base=3.3, gain=4.6)
    m.slab(plan([(-9, 29), (9, 29), (3.5, 36), (-3.5, 36)], 11), DECK - .5, 11, "enamel", "ram", inset=.22, base=3.6, gain=4.8)
    for x in (-69.5, 69.5):
        m.slab(plan(rect(x - 3.5, -5, x + 3.5, 9)), DECK - 1, DECK + 2.5, "smoke", "pod", inset=.18, base=2.6, gain=3.6)

    cx, cs = CRUCIBLE
    kit.tube(m, (cx, down(cs, 13)), 15.6, 11.2, DECK, 13, "smoke", "crucible", n=24, base=2.6, gain=3.8)
    m.slab(ngon(cx, down(cs, 9), 11.4, 24), DECK - 1, DECK + 1, "smoke", "bed", base=1.0, gain=2)

    for k, (x, s, top) in enumerate(STACKS):
        if damaged and k == SNAPPED:
            top = 15
        kit.stack(m, (x, down(s, DECK)), 5.4, DECK + 2, top, f"stack{k}")

    for x in (-19.5, 19.5):
        m.slab(plan(rect(x - 1.8, -24, x + 1.8, 6), 16), 14, 16.4, "smoke", "gantry", inset=.05, base=2.8, gain=3.6, weight=1.3)
        for s in (-23, 5):
            m.slab(plan(rect(x - 2.6, s - 2, x + 2.6, s + 2), 14), DECK, 14, "smoke", "post", inset=.1, base=2.2, gain=3.4)
    m.slab(plan(rect(-23, -7, 23, -3), 18), 16.4, 18.6, "enamel", "bridge", inset=.04, base=3.0, gain=4, weight=1.3)

    m.paint(plan([(-18, 32), (18, 32), (15, 35), (-15, 35)]), "smoke", "prow", shift=-1.0)
    m.paint(plan(rect(-30, 26.5, -5, 28.6)), "smoke", "deck", shift=-1.6)
    m.paint(plan(rect(5, 26.5, 30, 28.6)), "smoke", "deck", shift=-1.6)
    m.paint(plan(rect(63, -13, 66, 26)), "smoke", "flank", shift=-1.2)
    m.paint(plan(rect(-66, -13, -63, 26)), "smoke", "flank", shift=-1.2)
    m.paint(plan(rect(36, -39, 40, -10)), "smoke", "shoulder", shift=-1.2)
    m.paint(plan(rect(-40, -39, -36, -10)), "smoke", "shoulder", shift=-1.2)
    for x in (-19.5, 19.5):
        m.paint(plan(rect(x - 1.8, -18, x + 1.8, -14), 16), "fire", "gantry", level=2, weight=1.5)
        m.paint(plan(rect(x - 1.8, -2, x + 1.8, 2), 16), "fire", "gantry", level=2, weight=1.5)
    return m


def at(x, s):
    """Pixel of a plan offset from the pivot."""
    return PIVOT[0] + int(x), PIVOT[1] + int(s)


def on(x, y, z):
    return sky.project((x, y, z), 0, CENTRE)


def decks(r):
    """Calm ivory with a handful of seams, hatches and rivet rows."""
    for x0, y0, x1, y1 in ((-37, -8, -29, 1), (29, -8, 37, 1), (-9, 14, -5, 27), (5, 14, 9, 27)):
        kit.plate(r, *at(x0, y0), *at(x1, y1))
    for s in (1, -1):
        sky.run(r, at(27 * s, -27), at(43 * s, -13), "2")
        sky.run(r, at(31 * s, 5), at(36 * s, 5), "2")
        sky.run(r, at(29 * s, 29), at(42 * s, 16), "2")
        sky.run(r, at(41 * s, -11), at(41 * s, 22), "2")
        sky.rivets(r, at(29 * s, 8), at(29 * s, 24), pitch=4)
        sky.rivets(r, at(44 * s - 2, 16), at(60 * s - 2, 16), pitch=4)
        kit.rail(r, at(72 * s, 10), at(61 * s, 18))
        kit.rail(r, at(44 * s, -37), at(64 * s, -31))
    for x in (-37, 30):
        kit.grille(r, at(x, 9), 8, 3, glow=True)
    sky.rivets(r, at(-24, -36), at(24, -36), pitch=4)
    for x in (-27, 23):
        sky.centred(r, at(x + 2, -6), [".555.", "5aab4", "4abb3", "3bbc2", ".221."], only="solid")


def mounts(r):
    for x, s in TURRETS:
        kit.seat(r, at(x, s), 10.0)
    for x, s in BAYS:
        kit.well(r, *at(x - 12, s - 10))


def furnace(r, phase, spill=False):
    cx, cs = CRUCIBLE
    x, y = on(cx, down(cs, 13), 10)
    kit.melt(r, (x, y), 10.4, 10.0, phase, spill)


def gantry(r):
    """The crane trolley and its hook, over the melt."""
    x, y = on(5, down(-5, 18.6), 18.6)
    sky.stamp(r, (x - 3, y - 3), ["kkkkkkj", "jwbwbwh", "jbwbwbh", "ihhhhhg", "a.....a"])
    sky.run(r, (x, y + 2), (x, y + 5), "c", only=None)
    sky.stamp(r, (x - 1, y + 6), ["d.b", "ddc", ".b."])
    for s in (1, -1):
        kit.lamp(r, *on(20 * s - 1, down(-5, 18.6), 18.6), phase_lamp[0])


phase_lamp = [True]


def chimneys(r, damaged=False):
    for k, (x, s, top) in enumerate(STACKS):
        if damaged and k == SNAPPED:
            px, py = on(x, down(s), 15)
            sky.centred(r, (px, py), ["..b.c..", ".baab..", "baPQab.", "bPQRPab", ".aPPab.", "..bab.."])
            sky.fire(r, (px - 2, py - 6), sky.FLAMES[0])
            continue
        px, py = on(x, down(s), top)
        kit.mouth(r, (px, py), 3.9, heat=2 if k == 1 else 1)


def fittings(r):
    """Lamps, pods, the ram's furnace eye and the bow windows."""
    for s in (1, -1):
        x, y = on(69.5 * s, down(1, 10.5), 10.5)
        for dy in (-3, 0, 3):
            sky.run(r, (x - 2, y + dy), (x + 2, y + dy), "a")
            for dx in (-1, 0, 1):
                sky.paint(r, x + dx, y + dy, "O", "glow")
        sky.run(r, (x - 2, y - 5), (x + 2, y - 5), "e")
    x, y = on(0, down(32.5, 11), 11)
    sky.centred(r, (x, y), [".aaaaa.", "aNOPONa", "aOQRQOa", "aNOPONa", ".aaaaa."], layer="glow")
    kit.windows(r, PIVOT[1] + 33, [PIVOT[0] - 27, PIVOT[0] - 21, PIVOT[0] - 15, PIVOT[0] + 14, PIVOT[0] + 20, PIVOT[0] + 26])
    kit.windows(r, PIVOT[1] + 21, [PIVOT[0] - 60, PIVOT[0] - 54, PIVOT[0] - 48, PIVOT[0] + 47, PIVOT[0] + 53, PIVOT[0] + 59])


def stains(r):
    for x, s, rows in ((-30, -36, kit.STREAK), (22, -37, kit.STREAK), (-47, 8, ["..lll", ".lml.", "lll.."]), (40, -5, ["ll.", "lml", ".ll"])):
        kit.soot(r, at(x, s), rows)


def wheels(r, k, stopped=None):
    for n, (x, s) in enumerate(ROTORS):
        px, py = on(x, down(s, DECK + 3), DECK)
        dead = n == stopped
        kit.rotor(r, (px, py), 11.6, 38 if dead else k * 22.5 + n * 45, stopped=dead)


def frame(k, damaged=False):
    r = sky.render(model(damaged), SIZE, CENTRE, cast=.9)
    decks(r)
    stains(r)
    mounts(r)
    fittings(r)
    furnace(r, k, damaged)
    for x in (-19.5, 19.5):
        kit.shade(r, on(x + 3, down(-7, 16), 10), 2, 9, by=1)
    gantry_over(r, k)
    chimneys(r, damaged)
    wheels(r, k, stopped=1 if damaged else None)
    navy.trim(r)
    return r


def gantry_over(r, k):
    phase_lamp[0] = k % 4 < 2
    gantry(r)


BREACHES = [(-37, -9, sky.TEAR), (26, 3, sky.TEAR), (-7, 10, sky.HOLE), (47, 12, sky.HOLE), (-61, 10, sky.GASH), (15, -39, sky.SPLIT),
            (-24, 29, sky.GASH), (32, -38, sky.GASH), (-40, 6, sky.SPLIT)]
FIRES = [(-33, -8, True), (32, 3, True), (-5, 8, False), (50, 12, False), (55, -26, True), (-20, -37, False), (-21, 29, False)]
SCORCH = [(-33, -5, 10), (32, 7, 10), (-4, 14, 7), (50, 15, 7), (-57, 13, 7), (14, -34, 7), (-28, -36, 5), (-18, 31, 6)]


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
    "starboard_rotor": [(97, 0), (161, 0), (161, 41), (131, 38), (119, 46), (110, 36), (103, 39), (99, 22)],
    "port_rotor": [(0, 0), (64, 0), (62, 22), (56, 39), (50, 35), (42, 46), (28, 38), (0, 41)],
    "stacks": [(64, 0), (97, 0), (99, 22), (95, 31), (88, 27), (80, 33), (72, 27), (66, 30), (62, 22)],
    "crucible": [(62, 22), (66, 30), (72, 27), (80, 33), (88, 27), (95, 31), (99, 22), (103, 39), (99, 49), (104, 59), (92, 61),
                 (85, 66), (80, 61), (73, 67), (66, 60), (56, 58), (60, 47), (56, 39)],
    "starboard_deck": [(103, 39), (110, 36), (119, 46), (131, 38), (161, 41), (161, 103), (81, 103), (85, 86), (80, 78), (85, 66), (92, 61),
                       (104, 59), (99, 49)],
    "port_deck": [(0, 41), (28, 38), (42, 46), (50, 35), (56, 39), (60, 47), (56, 58), (66, 60), (73, 67), (80, 61), (85, 66), (80, 78),
                  (85, 86), (81, 103), (0, 103)],
}


def frames():
    level = [live.contour(frame(k)) for k in range(kit.LEVELS)]
    hurt = []
    for k in range(kit.LEVELS):
        r = frame(k, damaged=True)
        scars(r)
        fires(r, k)
        hurt.append(live.contour(r))
    battered = frame(1, damaged=True)
    scars(battered)
    for x, s in BAYS:
        kit.lay(battered, foundry_bay.destroyed(), *at(x, s))
    for x, s in TURRETS:
        kit.lay(battered, foundry_turret.stump(), *at(x, s))
    return level + hurt + [sky.piece(battered, outline, n) for n, outline in enumerate(PIECES.values())]
