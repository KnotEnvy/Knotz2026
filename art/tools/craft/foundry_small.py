"""THE LADLE, a lopsided slag barge slung under one long ivory gas cell: a square slag bin hangs out past the cell's starboard end,
one fat stack and a thin one smoke beside it, a pusher screw turns at the port stern and three launch bays line the bow. Bow down
the screen."""
import numpy as np

from forge import Model, ngon, rect

from craft import foundry_bay, foundry_kit as kit, navy, skyforge as sky

SIZE = (121, 81)
CENTRE = (60.5, 40.5)
PIVOT = (60, 40)
DECK = 7.0
BAYS = [(-37, 3), (0, 16), (37, 3)]
STACKS = [(24, -18, 25), (51, 19, 17)]
SNAPPED = 0
BIN = (41, -18)
SCREW = (-48, -16)
ROUND = [(-1, 0), (-.93, .5), (-.64, .88), (-.24, 1), (.24, 1), (.64, .88), (.93, .5), (1, 0), (.6, -.5), (-.6, -.5)]
# the cell, as its centre on screen, its height off the deck and its cross-sections along its length
CELL_AT, CELL_Z = (-12, -18), 11.0
CELL = [(-37, 4.0, 4.0), (-32, 9.4, 9.0), (-23, 12.2, 12.4), (19, 12.2, 12.4), (29, 9.4, 9.0), (34, 4.0, 4.0)]
SEAMS = [-22, -5, 12]


def down(s, z=DECK):
    return kit.down(s, z)


def plan(points, z=DECK):
    return kit.plan(points, z)


def cell(m):
    """A cylinder lofted lengthwise, then turned to lie across the barge."""
    tube = Model()
    tube.loft([(a, 0, 0, w, h) for a, w, h in CELL], "enamel", "cell", profile=ROUND, base=3.7, gain=4.6)
    cx, cs = CELL_AT
    for f in tube.faces:
        f.points = np.c_[f.points[:, 1] + cx, down(cs, CELL_Z) - f.points[:, 0], f.points[:, 2] + CELL_Z]
    m.faces += tube.faces


def model(damaged=False):
    m = Model()
    hull = [(-52, -12), (30, -14), (55, -8), (55, 13), (41, 23), (14, 29), (-16, 29), (-44, 20), (-54, 8)]
    m.slab(plan(hull), 0, DECK, "enamel", "deck", inset=.04, side_ramp="smoke", base=2.7, gain=4.2)
    m.slab(plan([(-15, 27), (13, 27), (7, 30), (-9, 30)]), 0, DECK - .5, "smoke", "lip", inset=.07, base=2.6, gain=3.6)
    for x, s in BAYS:
        m.slab(plan(rect(x - 13.4, s - 11.4, x + 13.4, s + 11.4)), DECK - 2, DECK + 1.2, "smoke", "bayframe", inset=.07, base=2.4, gain=3.6)

    bx, bs = BIN
    m.slab(plan(rect(bx - 13, bs - 11, bx + 13, bs + 10), 13), DECK, 13, "smoke", "bin", inset=.08, base=2.8, gain=4.0)
    m.paint(plan(rect(bx - 10, bs - 8, bx + 10, bs + 7), 13), "smoke", "bin", level=0)
    for s in (1, -1):
        m.slab(plan(rect(bx + 13 * s - 1.6, bs - 12, bx + 13 * s + 1.6, bs + 11), 14.4), DECK, 14.4, "steel", "binpost", base=2.8, gain=3.8)

    cell(m)
    for x, z in ((CELL_AT[0] - 37.5, CELL_Z), (CELL_AT[0] + 34.5, CELL_Z)):
        m.slab(ngon(x, down(CELL_AT[1], z), 3.6, 8), z, z + 5.0, "smoke", "cap", inset=.3, base=2.6, gain=3.6)
    for a in SEAMS:
        m.paint(plan(rect(CELL_AT[0] + a - .8, -34, CELL_AT[0] + a + .8, -4), CELL_Z + 8), "smoke", "cell", shift=-.6)
    m.paint(plan(rect(-60, -22.6, 24, -19.4), CELL_Z + 12), "enamel", "cell", shift=1.0)

    for k, (x, s, top) in enumerate(STACKS):
        if damaged and k == SNAPPED:
            top = 15
        kit.stack(m, (x, down(s, DECK)), 6.4 if k == 0 else 3.4, DECK, top, f"stack{k}")

    # the screw's gearbox on the port stern, and the davit that holds the ladle off the bin's lip
    m.slab(plan(rect(SCREW[0] - 4, SCREW[1] - 6, SCREW[0] + 5, SCREW[1] + 6), 12), DECK, 12, "steel", "gearbox", inset=.14, base=2.8, gain=3.8)
    m.slab(plan(rect(16.0, -9.4, 33.0, -6.4), 17), 15, 17, "steel", "davit", base=3.4, gain=3.8, weight=1.8)
    m.slab(ngon(16, down(-8, 14), 3.4, 8), DECK, 15, "smoke", "post", inset=.2, base=2.6, gain=3.6)

    m.paint(plan(rect(-20, 28, 20, 31)), "smoke", "deck", shift=-1.2)
    m.paint(plan(rect(-24, -8, -15, 27)), "smoke", "deck", shift=-.5)
    for x0 in (31, 36, 41):
        m.paint(plan([(x0, 17.0), (x0 + 2.4, 17.0), (x0 - 1.6, 23.6), (x0 - 4.0, 23.6)]), "fire", "deck", level=2)
    return m


def at(x, s):
    return PIVOT[0] + int(x), PIVOT[1] + int(s)


def on(x, y, z):
    return sky.project((x, y, z), 0, CENTRE)


def decks(r):
    kit.grille(r, at(-22, 12), 7, 3, glow=True)
    sky.rivets(r, at(-48, 17), at(-26, 24), pitch=4)
    kit.rail(r, at(-52, 9), at(-43, 19))
    kit.rail(r, at(52, 14), at(42, 21))


def mounts(r):
    for x, s in BAYS:
        kit.well(r, *at(x - 12, s - 10))


def slag(r, phase, spill=False):
    bx, bs = BIN
    x, y = on(bx, down(bs, 13), 13)
    kit.melt(r, (x, y), 9.6, 7.2, phase, spill)
    # skins of crust drawn out across it, creeping a pixel
    for dx, dy, long in ((-8, -3, 7), (-2, 2, 9), (1, -5, 4), (-7, 4, 4)):
        sky.run(r, (x + dx + phase // 2, y + dy), (x + dx + long + phase // 2, y + dy + 1), "N", layer="glow")


def screw(r, k):
    """Three broad blades in a thin guard, seen nearly edge on."""
    x, y = on(SCREW[0], down(SCREW[1], 12), 12)
    sky.disc(r, (x, y), 7.4, sky.lit("c", "c", "b", "a"), inner=6.0)
    sky.disc(r, (x, y), 6.0, sky.lit("a", "a", "a", "a"))
    for n in range(3):
        angle = np.radians(k * 30 + n * 120)
        for step in np.linspace(1.5, 6.0, 9):
            for turn, key in ((0.0, "5"), (.22, "3"), (.42, "2")):
                sky.paint(r, int(round(x + np.cos(angle + turn) * step)), int(round(y + np.sin(angle + turn) * step)), key)
    sky.disc(r, (x, y), 2.2, sky.lit("5", "4", "2", "1"))
    sky.paint(r, x, y, "a")


def crane(r, on_light):
    """The ladle hanging from the davit, and the warning lamp on its post."""
    x, y = on(31, down(-8, 17), 17)
    sky.run(r, (x, y), (x, y + 3), "a", only=None)
    sky.stamp(r, (x - 3, y + 3), ["kkkkkj", "jPQQPh", ".ihhh.", "..hg.."])
    kit.lamp(r, *on(15, down(-8, 15), 15), on_light)


def chimneys(r, damaged=False):
    for k, (x, s, top) in enumerate(STACKS):
        if damaged and k == SNAPPED:
            px, py = on(x, down(s), 15)
            sky.centred(r, (px, py), ["..b.c..", ".baab..", "baPQab.", "bPQRPab", ".aPPab.", "..bab.."])
            sky.fire(r, (px - 2, py - 6), sky.FLAMES[0])
            continue
        kit.mouth(r, on(x, down(s), top), 4.6 if k == 0 else 2.6, heat=2 if k == 0 else 1)


def fittings(r):
    x, y = on(-2, down(28.5, DECK), DECK)
    sky.centred(r, (x, y - 1), [".aaaaa.", "aNOPONa", "aOQRQOa", ".aaaaa."], layer="glow")
    kit.windows(r, PIVOT[1] + 22, [PIVOT[0] - 40, PIVOT[0] - 33, PIVOT[0] + 24])
    kit.windows(r, PIVOT[1] - 10, [PIVOT[0] - 34, PIVOT[0] - 27, PIVOT[0] - 20])


def stains(r):
    """Slag smoke has blackened the cell's starboard end, where the stack stands."""
    kit.soot(r, at(8, -29), kit.STREAK)
    kit.soot(r, at(13, -23), ["..lll.", ".lmml.", "..lml.", "..ll.."])
    kit.soot(r, at(-45, -16), ["ll.", "lml", ".ll"])


def frame(k, damaged=False):
    r = sky.render(model(damaged), SIZE, CENTRE, cast=.9)
    decks(r)
    stains(r)
    mounts(r)
    fittings(r)
    slag(r, k, damaged)
    chimneys(r, damaged)
    crane(r, k % 4 < 2)
    screw(r, 0 if damaged else k)
    navy.trim(r)
    return r


BREACHES = [(-38, -20, sky.TEAR), (2, -18, sky.TEAR), (-20, -27, sky.GASH), (44, 17, sky.SPLIT), (-47, 14, sky.SPLIT), (15, 2, sky.GASH)]
FIRES = [(-36, -18, True), (4, -15, True), (41, 18, False), (-44, 12, False), (16, 0, False)]
SCORCH = [(-37, -19, 10), (3, -17, 9), (-19, -26, 5), (42, 16, 6), (16, 1, 5)]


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
    "cell_port": [(0, 0), (44, 0), (41, 12), (47, 20), (42, 29), (45, 37), (33, 33), (22, 40), (12, 35), (0, 39)],
    "cell_starboard": [(44, 0), (82, 0), (78, 13), (84, 21), (79, 30), (82, 38), (70, 34), (58, 41), (45, 37), (42, 29), (47, 20), (41, 12)],
    "slag_bin": [(82, 0), (121, 0), (121, 39), (108, 35), (97, 41), (82, 38), (79, 30), (84, 21), (78, 13)],
    "port_bow": [(0, 39), (12, 35), (22, 40), (33, 33), (45, 37), (58, 41), (53, 52), (61, 60), (55, 81), (0, 81)],
    "starboard_bow": [(58, 41), (70, 34), (82, 38), (97, 41), (108, 35), (121, 39), (121, 81), (55, 81), (61, 60), (53, 52)],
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
