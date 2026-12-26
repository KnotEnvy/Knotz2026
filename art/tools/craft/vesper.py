"""VESPER, strike carrier of the dawn lagoon: a twin-hulled flying boat with an arrow wing, nose toward the player."""
import numpy as np

from craft import cracks
from sculpt import FLEET, Model, Palette, Pose, Sheet, colour, develop, layers, rasterise, retouch
from sculpt.canvas import blank

W, H = 159, 123
ORDER = ("hull", "markings", "finish", "glow")
GUNS = {"gun_a": (0, 24), "gun_b": (0, 15), "gun_l": (-29, 13), "gun_r": (29, 13)}
CORE = (0, -5)
NOZZLES = {"nozzle_1": (-6, -52), "nozzle_2": (0, -52), "nozzle_3": (6, -52), "nozzle_4": (-31, -47), "nozzle_5": (31, -47),
           "nozzle_6": (-50, -41), "nozzle_7": (50, -41)}
RACKS = {"rack_1": (-46, 8), "rack_2": (46, 8), "rack_3": (-60, -5), "rack_4": (60, -5)}
KEY = {**{str(i): f"copper{i}" for i in range(6)}, **{c: f"umber{i}" for i, c in enumerate("qwerty")}, **{c: f"steel{i}" for i, c in enumerate("zcvbnm")},
       **{c: f"teal{i}" for i, c in enumerate("jkl")}, **{c: f"fire{i}" for i, c in enumerate("_ROYWP")}, "o": "ivory1", "p": "ivory2", "i": "ivory3", "I": "ivory4",
       **{c: f"oxblood{i}" for i, c in enumerate("ABCDE")}}
TOUCH = {0: [], 1: [], 2: []}
DECK = [
    (23, 51, """
     .pppp..pppipp
     ppippp.pppppi
     pp..pp.....pp
     pp..pi....pp.
     ip..pp....p..
     pp...p...pp..
     p...pp...pp..
     pppppp..ip...
     .pppi...pp...
     """),
    (41, 50, """
     qqqqqqqqqqqq
     qeeeeeweeeer
     qeeeeeweeeer
     qeeeeeweeeer
     qeeeeeweeeer
     qeeeeeweeeer
     qeeeeeweeeer
     qeeeeeweeeer
     qeeeeeweeeer
     qeeeeeweeeer
     qeeeeeweeeer
     qrrrrrrrrrrr
     """),
    (39, 48, "ii..........ii i............i"),
    (39, 62, "i............i ii..........ii"),
    (105, 50, """
     ...wtrtw...
     ..wrtrtrw..
     .wtrrtrrtq.
     .wrtrrrtrq.
     .wrrtrtrrq.
     .wtrrtrrtq.
     .wrtrrrtrq.
     .wrrtrtrrq.
     .wtrrtrrtq.
     ..wrtBtrq..
     ...wCDBq...
     ....qCq....
     .....q.....
     """),
    (104, 51, "3...........3"),
    (104, 60, "3...........3"),
    (36, 36, "tttt4ttt qqqq3qqq"),
    (115, 36, "ttt4tttt qqq3qqqq"),
    (37, 40, ".ttt. t...q t...q t...q .qqq."),
    (118, 38, "t.. tq. tq. tq. trq trq qqq"),
    (58, 102, """
     5rrrrrrrrrewq
     5rrtrrrrrrwq.
     .5rrtrrrrew3.
     .5orrtrrrew3.
     .5porrrrrww3.
     ..5orrrrew3..
     ..5prrrrew3..
     ..54orrew33..
     ...54prw33...
     ....5oe33....
     .....543.....
     ......5......
     """),
    (88, 102, """
     5rrrrrrrrrewq
     5rrrrrrtrrwq.
     .5rrrrtrrew3.
     .5rrrtrprew3.
     .5rrrrrorww3.
     ..5rrrrpew3..
     ..5orrroew3..
     ..54rrrew33..
     ...54orw33...
     ....5pe33....
     .....543.....
     ......5......
     """),
    (8, 28, "q q q q"),
    (48, 44, "3"), (110, 44, "3"), (129, 47, "3"), (27, 46, "3...3"), (48, 29, "2"), (110, 29, "2"), (129, 33, "2"),
    (25, 22, "b b b b b . . b b b . . b b b . . b b b b b"),
    (27, 40, "p.p.p p.p.p p.p.p"),
]
TRIM = [(7, 52), (151, 52)]
RAILS = ((63, 65, 76), (93, 95, 57))
SOOT = [(x + d, 31, top) for x in (23, 42, 103, 124) for d, top in ((0, 38), (1, 46))]
WOUNDS = {
    1: dict(
        gone=["top21"],
        torn=[("pod21", [(45, -44), (55, -44), (55, -29), (53, -27.5), (51, -29.5), (49, -26.5), (46.5, -28.5), (45, -27)]),
              ("wing tip1", [(65.5, -34), (76, -34), (76, -23.5), (72.5, -22.5), (70, -26.5), (67.5, -24.5)]),
              ("wing", [(-64, 0.5), (-58.5, -6), (-55, -5), (-56.5, -1.5), (-53, 0.5), (-56.5, 5), (-60.5, 3)])],
        holes=[("wing", [(55, -26), (59, -28.5), (63, -25), (67.5, -23.5), (70.5, -20), (69, -16), (71.5, -12), (67, -8.5), (62, -10.5), (59, -6.5),
                         (55.5, -9.5), (56.5, -15), (54.5, -20)], 2.4),
               ("citadel", [(5, 1), (8, -7), (13, -6), (13, 2), (8.5, 7), (4.5, 5.5)], 1.6)],
        burnt=[("pod21", [(44, -30), (56, -30), (56, -16), (44, -16)]), ("wing", [(52, -30), (74, -30), (74, -4), (52, -4)]),
               ("wing", [(-66, -9), (-50, -9), (-50, 7), (-66, 7)])],
        ribs=[[(56, -22), (61, -20.5), (66, -22.5), (70, -19)], [(56.5, -13), (62, -15.5), (66.5, -12), (70.5, -13.5)], [(61, -27), (60, -19), (62.5, -9)],
              [(66, -24), (66.5, -16.5), (65, -10)], [(6, 3), (11, -3.5)]],
        wires=[[(57, -17.5), (59.5, -16), (59, -13), (61.5, -11.5)], [(68, -18), (66.5, -15), (68, -13)]],
        fires=[(63, -17, 6.5), (59, -11, 3)]),
    2: dict(
        gone=["top1-1"],
        torn=[("boat", [(-24, 54), (-24, 36.5), (-20.5, 39.5), (-18, 35.5), (-15, 40.5), (-12.5, 37), (-10, 42), (-7, 39.5), (-7, 54)])],
        holes=[("bridge", [(-7.5, -35), (-2, -36.5), (4, -34.5), (8, -36), (8.5, -29), (6, -25.5), (8, -22), (2.5, -20.5), (-3, -22.5), (-8, -21),
                           (-6.5, -27), (-8.5, -31)], 3.4),
               ("shoulder wing", [(-41, -9), (-35.5, -12.5), (-29, -10), (-24.5, -5), (-27, 2), (-33, 5.5), (-38, 3), (-42.5, -2)], 2.6),
               ("boat", [(-21, 2), (-16, -1.5), (-11, 1), (-9, 7), (-12, 13), (-18, 15.5), (-21.5, 10)], 3.2),
               ("boat", [(9.5, 31), (14, 29), (19.5, 31.5), (20.5, 37), (16, 41), (11, 38.5)], 2.2)],
        burnt=[("pod1-1", [(-37, -50), (-25, -50), (-25, -14), (-37, -14)]), ("stack0 block", [(-4, -53), (4, -53), (4, -30), (-4, -30)]),
               ("boat", [(-23, 24), (-7, 24), (-7, 42), (-23, 42)]), ("shoulder wing", [(-46, -16), (-22, -16), (-22, 9), (-46, 9)]),
               ("bridge", [(-9, -38), (9, -38), (9, -18), (-9, -18)])],
        ribs=[[(-8, -32.5), (-2, -31), (3, -32.5), (8, -31)], [(-7, -25.5), (-1, -27), (5, -24)], [(-2.5, -36), (-3.5, -29), (-1.5, -22)],
              [(4, -34), (3, -27), (4.5, -21)], [(-40, -6), (-34, -4.5), (-27, -6.5)], [(-39, 0), (-33, 1.5), (-27.5, -1)], [(-35, -12), (-33.5, -4), (-35, 5)],
              [(-21, 6), (-15, 4.5), (-9.5, 6.5)], [(-20.5, 11.5), (-15, 10), (-11, 11)], [(-15.5, -1), (-14.5, 7), (-16, 15)], [(10, 34.5), (15, 33), (20, 35)]],
        wires=[[(-6, -29), (-4.5, -26.5), (-5.5, -24)], [(6.5, -30), (5, -28), (6, -26)], [(-31, -9), (-30, -5), (-31.5, -2)], [(-19, 8), (-17.5, 9.5), (-18.5, 12.5)]],
        fires=[(0.5, -28, 6.5), (-34, -3.5, 5.5), (-15, 7, 4.5), (15, 35, 3)]),
}
BROKEN = {1: ("nozzle_7",), 2: ("nozzle_7", "nozzle_2", "nozzle_4")}
SMOKE = {1: {"smoke_1": (50, -30), "smoke_2": (63, -17)}, 2: {"smoke_3": (0, -28), "smoke_4": (-34, -4), "smoke_5": (-15, 38), "smoke_6": (-31, -34), "smoke_7": (0, -45)}}


def materials(m):
    m.material("plate", "umber", bias=.1, hi=5, gloss=.952)
    m.material("hull", "umber", bias=.3, hi=5, gloss=.948)
    m.material("trim", "copper", bias=.15, lo=4, keep=True)
    m.material("crown", "copper", bias=-.05, lo=2)
    m.material("deck", "umber", bias=-.7, hi=2)
    m.material("iron", "umber", bias=.14, hi=5, gloss=.96)
    m.material("collar", "copper", bias=-.2, lo=2, hi=3)
    m.material("patch", "steel", bias=-.55, lo=1, hi=2)
    m.material("gun", "steel", bias=-.15, hi=4)
    m.material("void", "umber", flat=0)
    m.material("soot", "umber", flat=1)
    m.material("bone", "ivory", flat=2)
    m.material("lamp", "teal", flat=2)
    m.material("gut", "umber", bias=-.6, hi=1)
    m.material("scorch", "umber", bias=-.55, hi=2)
    m.material("rib", "umber", flat=3)
    m.material("wire", "copper", flat=3)
    m.material("ember", "fire", flat=3)


def tube(m, name, x, y0, y1, r, z, h, mat="iron", nose=3.0, tail=2.0, **kw):
    """A round nacelle lying along y: intake at y1 toward the player, nozzle at y0."""
    X, Y = m.X, m.Y
    taper = r * np.clip(np.minimum((Y - y0) / tail + .72, (y1 - Y) / nose + .55), 0, 1)
    inside = (np.abs(X - x) < taper) & (Y > y0) & (Y < y1)
    arc = np.sqrt(np.clip(1 - ((X - x) / np.maximum(taper, .01)) ** 2, 0, 1))
    return m.add(name, inside, z + h * arc, z - 1, mat=mat, layer="hull", **kw)


def engine(m, name, x, y0, y1, r, z, h, collars=(.42, .6), **kw):
    """A nacelle dressed as an engine: copper intake lip around a dark mouth, cooling collars, a burnt nozzle."""
    Y = m.Y
    part = tube(m, name, x, y0, y1, r, z, h, **kw)
    m.paint(Y > y1 - 2.0, "void", on=[name])
    m.paint((Y > y1 - 3.4) & (Y <= y1 - 2.0), "trim", on=[name])
    for k in collars:
        y = y0 + (y1 - y0) * k
        band = (Y > y - .6) & (Y < y + .6)
        part.top[band & part.mask] += .7
        m.paint(band, "collar", on=[name])
        m.paint((Y >= y + .6) & (Y < y + 1.6), "soot", on=[name])
    m.paint((Y > y0 + 1.6) & (Y < y0 + 5.2), "scorch", on=[name])
    m.paint(Y <= y0 + 1.6, "void", on=[name])
    return part


def disc(m, x, y, r):
    return (m.X - x) ** 2 + (m.Y - y) ** 2 < r * r


def sculpt(phase=0):
    m = Model(W, H, density=8, solid=False)
    materials(m)
    X, Y = m.X, m.Y

    wing = m.poly([(21, 23), (40, 18), (74, -13), (74, -30), (64, -25), (56, -31), (47, -25), (40, -31), (21, -30)], mirror=True)
    ridge = (Y + 6) + (np.abs(X) - 22) * .32
    m.add("wing", wing, 3.0 + m.bevel(wing, 2.4, 3.0) - np.abs(ridge) * .11, 1.0, mat="plate", layer="hull")
    m.paint(wing & ~np.roll(wing, -int(1.7 * m.d), 0), "trim", on=["wing"])
    shoulder = m.poly([(21, 20), (38, 15.5), (43, 10), (43, -22), (21, -22)], mirror=True)
    m.add("shoulder", shoulder, 5.0 + m.bevel(shoulder, 1.8, 1.8), 2.0, mat="plate", layer="hull")

    boom = m.poly([(11, -34), (19, -34), (17.6, -51.5), (12.4, -51.5)], mirror=True)
    m.add("boom", boom, 5.0 + m.bevel(boom, 2.0, 2.0), 3.0, mat="hull", layer="hull")
    boat = m.poly([(8, 28), (8.5, 40), (11, 48), (15, 52.5), (19, 48), (21.5, 40), (22, 26), (22, -36), (8, -36)], mirror=True)
    step = np.where(Y > 27, 5.4, np.where(Y > -10, 8.0, 10.2))
    m.add("boat", boat, step - 2.4 * np.clip(1 - m.inside(boat) / 2.4, 0, 1), 0, mat="hull", layer="hull")
    m.paint(boat & ~np.roll(boat, -int(1.5 * m.d), 0) & (Y > 38), "trim", on=["boat"])
    walk = m.rect(12.6, -32, 17.4, 23, mirror=True)
    m.paint(walk & ((Y < -12) | (Y > -7)), "deck", on=["boat"])
    bridge = m.rect(-8.5, -38, 8.5, 33)
    m.add("bridge", bridge, 6.6, 0, mat="deck", layer="hull")
    m.paint(bridge & (Y > 30.2), "void", on=["bridge"])

    block = m.rect(-10, -50, 10, -35)
    m.add("block", block, 6.0 + m.bevel(block, 2.0, 1.5), 0, mat="iron", layer="hull")
    for x in (-6, 6):
        engine(m, f"stack{x}", x, -52.5, -34, 3.1, 8, 3.4, collars=(.5,))
    engine(m, "stack0", 0, -52.5, -32, 3.1, 8, 4.2, collars=(.5,))
    strap = m.rect(-9.4, -45.6, 9.4, -44.2)
    m.paint(strap, "trim", on=["stack-6", "stack6", "stack0"])
    for side in (-1, 1):
        engine(m, f"pod1{side}", side * 31, -47.5, -16, 4.3, 4.6, 5.0)
        if side > 0:
            engine(m, f"pod2{side}", side * 50, -41.5, -13, 4.0, 4.4, 4.6)
            engine(m, f"top2{side}", side * 50, -43.5, -27, 2.8, 8.8, 3.4, collars=(.5,))
        else:
            crate = m.rect(-54.4, -41.5, -45.6, -13)
            lid = 8.2 + m.bevel(crate, 1.2, 1.2)
            old = m.add("pod2-1", crate, lid, 3.4, mat="patch", layer="hull")
            m.paint(Y > -15.2, "void", on=["pod2-1"])
            m.paint((Y > -17) & (Y <= -15.2), "trim", on=["pod2-1"])
            m.paint(Y < -39.6, "void", on=["pod2-1"])
            for y in (-34, -29, -24):
                m.paint((Y > y) & (Y < y + 1.2) & (np.abs(X + 50) < 3), "void", on=["pod2-1"])
        engine(m, f"top1{side}", side * 31, -49.5, -31, 3.0, 9.4, 3.6, collars=(.5,))

    citadel = m.poly([(-6, -18), (6, -18), (13, -12), (13, 2), (6, 8.5), (-6, 8.5), (-13, 2), (-13, -12)])
    m.add("citadel", citadel, 9.6 + m.bevel(citadel, 2.2, 2.2), 0, mat="crown", layer="hull")
    m.paint(disc(m, *CORE, 8.2), "trim", on=["citadel"])
    m.paint(disc(m, *CORE, 7.0), "void", on=["citadel"])
    for x, y in ((6, -18), (13, -12), (13, 2), (6, 8.5)):
        k = 8.8 / np.hypot(x - CORE[0], y - CORE[1])
        m.line([(CORE[0] + (x - CORE[0]) * k, CORE[1] + (y - CORE[1]) * k), (x, y)], on="citadel", tone=-1, mirror=True)
        m.dot(x * .86, CORE[1] + (y - CORE[1]) * .86 + .6, "citadel", "trim", 5, mirror=True)

    for name, (x, y), r, z in (("mount_a", GUNS["gun_a"], 6.6, 7.4), ("mount_b", GUNS["gun_b"], 6.6, 8.8), ("mount_l", GUNS["gun_l"], 6.2, 6.4),
                                ("mount_r", GUNS["gun_r"], 6.2, 6.4)):
        ring = disc(m, x, y, r)
        m.add(name, ring, z + m.bevel(ring, .8, 1.0), 0, mat="iron", layer="hull")
        m.paint(disc(m, x, y, r - 2.2), "void", on=[name])

    for side in (-1, 1):
        tip = (np.abs(X - side * 72.1) < .7) & (Y > -33) & (Y < -9)
        m.add(f"tip{side}", tip, 5.4 + np.interp(Y, [-33, -30, -14, -9], [5, 7, 7, 1]), 4.0, mat="plate", layer="hull", weight=2)
        fin = (np.abs(X - side * 15) < .7) & (Y > -51.5) & (Y < -36)
        m.add(f"fin{side}", fin, 7.0 + np.interp(Y, [-51.5, -49, -42, -36], [4, 8, 8, 1]), 6.0, mat="hull", layer="hull", weight=2)
        m.paint(tip & (Y > -13), "trim", on=[f"tip{side}"])
        m.paint(fin & (Y > -39), "trim", on=[f"fin{side}"])

    m.line([(57, -30), (57, 1.5)], on="wing", tone=-1, mirror=True)
    m.line([(8.6, 40), (21.4, 40)], on="boat", tone=-1, mirror=True)
    m.line([(8.6, 10), (21.6, 10)], on="boat", tone=-1, mirror=True)
    m.line([(13.6, -23), (21.6, -23)], on="boat", tone=-1, mirror=True)
    for level in range(1, phase + 1):
        wreck(m, level)
    return m


def wreck(m, level):
    """One phase of damage: parts shot away, armour opened down to the frames, plating burnt around it."""
    w = WOUNDS[level]
    for names, shape in w["burnt"]:
        m.paint(m.poly(shape), "scorch", on=names.split())
    for name in w["gone"]:
        m.part(name).mask[:] = False
    for names, shape in w["torn"]:
        gone = m.poly(shape)
        for name in names.split():
            m.part(name).mask &= ~gone
    for names, shape, depth in w["holes"]:
        hole = m.poly(shape)
        for name in names.split():
            part = m.part(name)
            here = hole & part.mask
            part.top[here] = np.maximum(part.top[here] - depth, part.bot[here] + .2)
            part.paints.append((hole, "gut"))
            for line in w["ribs"]:
                m.line([(x + 1, y + 1) for x, y in line], on=name, mat="void", tone=0)
            for line in w["ribs"]:
                m.line(line, on=name, mat="rib", tone=3)
            for line in w["wires"]:
                m.line(line, on=name, mat="wire", tone=3)


def inside_wounds(m, upto):
    mask = np.zeros(m.X.shape, bool)
    for level in range(1, upto + 1):
        for _, shape, _ in WOUNDS[level]["holes"]:
            mask |= m.poly(shape)
    return mask.reshape(m.h, m.d, m.w, m.d).mean((1, 3)) > .5


def deck(f, pal, phase):
    """The carrier's working deck, placed by hand: hull number, lift, a lashed-down spare, fuel lines, catapult rails down both hulls."""
    whole = f.alpha & ~inside_wounds(f.model, phase)
    marks = list(DECK)
    for a, b, shuttle in RAILS:
        for y in list(range(31, 47)) + list(range(53, 84)):
            marks.append((a, y, "b" + ("i" if y % 4 == 0 else "c" if y % 2 else ".") + "b"))
        marks += [(a, shuttle, "454 323"), (a - 1, 30, "rtttr")]
    for x in range(11, 40):
        if (x - 11) % 5 < 3:
            y = int(round(45.4 + .91 * (x - 5.5)))
            marks += [(x, y, "p"), (W - 1 - x, y, "p")]
    for x0, y0, rows in marks:
        for dy, row in enumerate(rows.split()):
            for dx, ch in enumerate(row):
                if ch != "." and whole[y0 + dy, x0 + dx]:
                    f.touch[(x0 + dx, y0 + dy)] = pal[KEY[ch]]
    stain = pal.ramp("umber")
    for x, y0, y1 in SOOT:
        for y in range(y0, y1):
            if whole[y, x] and f.names[f.mat[y, x]] == "plate" and (x, y) not in f.touch:
                f.touch[(x, y)] = tuple(stain[max(0, min(f.tone[y, x], 3) - 1)])
    retouch(f, pal, [(x, y, "x") for x, y in TRIM], KEY)


def frames(only=None):
    pal = Palette(*FLEET)
    out = []
    for phase in (0, 1, 2) if only is None else (only,):
        m = sculpt(phase)
        f = develop(rasterise(m, Pose()), reach=12)
        deck(f, pal, phase)
        retouch(f, pal, TOUCH[phase], KEY)
        out.append(f)
    return pal, out


def pixel(x, y):
    return int(np.floor(x + W / 2)), int(np.floor(y + H / 2))


LAMPS = {
    "idle": [((-72.1, -31.6), "amber", 0), ((72.1, -31.6), "amber", 0), ((-15, -50.4), "amber", 0), ((15, -50.4), "amber", 0), ((-15, 50.6), "teal", 0),
             ((15, 50.6), "teal", 0)] + [((s * 6.5, y), "teal", 1) for s in (-1, 1) for y in (-31, -27, -23)] +
            [((x, y), "teal", 1) for x, y in ((-39, -12), (-26, -12), (-39, 1), (-26, 1))],
    "warn_main": [((x, 7.2), "danger", 0) for x in (-4, -2, 0, 2, 4)] + [((s * 7.6, y), "danger", 0) for s in (-1, 1) for y in (15, 16, 24, 25)],
    "warn_side": [((s * 29 + dx, 13 + dy), "danger", 0) for s in (-1, 1) for dx, dy in ((-7.6, 0), (-7.6, 1), (7.6, 0), (7.6, 1), (0, -7.6), (1, -7.6))],
}
PIECES = {"wing_l": lambda x, y, z: x < -27 - z(y), "wing_r": lambda x, y, z: x > 27 + z(y),
          "prow_r": lambda x, y, z: (x >= 0) & (x <= 27 + z(y)) & (y > 28 + z(x)),
          "stern": lambda x, y, z: (np.abs(x) <= 27 + z(y)) & (y < -21 + z(x))}
SHED = {"pod": (0, ("top21", "pod21"), lambda x, y: (x > 43) & (x < 58) & (y < -26)), "bow": (1, ("boat",), lambda x, y: (x < -6) & (y > 35))}


def lights(pal, lit):
    """Unlit lamps over the hull: running lights, and the two warnings that flash before a gun group fires. One set per phase."""
    s = Sheet("bosses", "vesper_lights", W, H, pal)
    for phase, f in enumerate(lit):
        for tag, lamps in LAMPS.items():
            first = len(s.frames)
            for bright in (True, False):
                img = blank(W, H)
                for at, ramp, steady in lamps:
                    x, y = pixel(*at)
                    if f.alpha[y, x]:
                        r = pal.ramp(ramp)
                        on = bright or steady
                        img[y, x] = (*r[(2 - steady if on else 0) if ramp == "teal" else (len(r) - 2 if on else 1)], 255)
                s.frame({"glow": img}, 500 if tag == "idle" else 120)
            s.tag(f"{tag}_{phase + 1}", first, first + 1)
    return s


def burn(pal, lit):
    """Fire inside the wounds: light seen through the frames, four frames a phase, drawn unlit over the hull."""
    s = Sheet("bosses", "vesper_burn", W, H, pal)
    fire = pal.ramp("fire")
    yy, xx = np.mgrid[0:H, 0:W]
    for phase in (1, 2):
        f = lit[phase]
        gut = f.alpha & (f.mat == f.names.index("gut")) & ~f.marked
        first = len(s.frames)
        for k in range(4):
            img = blank(W, H)
            for level in range(1, phase + 1):
                for n, (x, y, r) in enumerate(WOUNDS[level]["fires"]):
                    cx, cy = x + W / 2 - .5, y + H / 2 - .5
                    angle = np.arctan2(yy - cy, xx - cx)
                    reach = r * (1 + .2 * np.sin(3 * angle + k * 1.6 + n) + .12 * np.sin(5 * angle - k * 2.3 + n * 2))
                    d = np.hypot(xx - cx, yy - cy) / reach
                    for limit, step in ((1.05, 1), (.82, 2), (.55, 3), (.28, 4)):
                        img[gut & (d < limit)] = (*fire[step], 255)
            s.frame({"glow": img}, 90)
        s.tag(f"burn_{phase + 1}", first, first + 3)
    return s


def rim(alpha, reach=1):
    edge = np.zeros(alpha.shape, bool)
    for dx in range(-reach, reach + 1):
        for dy in range(-reach, reach + 1):
            edge |= ~np.roll(alpha, (dy, dx), (0, 1))
    return alpha & edge


def piece(pal, name, f, cut):
    final = colour(f, pal)
    s = Sheet("bosses", name, W, H, pal)
    body, glow, line = final * (cut & ~f.glow)[..., None], final * (cut & f.glow)[..., None], blank(W, H)
    line[rim(cut)] = (*pal["umber1"], 255)
    s.frame({"waterline": line, "hull": body, "glow": glow}, 100)
    ys, xs = np.nonzero(cut)
    s.point("mass", int(xs.mean()), int(ys.mean()))
    return s


def breakup(pal, lit):
    """What comes off: an engine at the first phase change, a bow at the second, and at the end four pieces and the keel."""
    x, y = np.meshgrid(np.arange(W) - W // 2, np.arange(H) - H // 2)
    zig = lambda v: np.abs((v % 8) - 4) - 2
    out = []
    for name, (phase, parts, box) in SHED.items():
        f, after = lit[phase], lit[phase + 1]
        index = [i for i, p in enumerate(f.model.parts) if p.name in parts]
        out.append(piece(pal, f"vesper_piece_{name}", f, f.alpha & ~after.alpha & np.isin(f.part, index) & box(x, y) | f.alpha & np.isin(f.part, index[:1]) & box(x, y) & (name == "pod")))
    f = lit[2]
    taken = np.zeros(f.alpha.shape, bool)
    cuts = {name: f.alpha & cut(x, y, zig) for name, cut in PIECES.items()}
    for cut in cuts.values():
        taken |= cut
    cuts["wreck"] = f.alpha & ~taken
    for name, cut in cuts.items():
        out.append(piece(pal, "vesper_wreck" if name == "wreck" else f"vesper_piece_{name}", f, cut))
    return out


def build():
    pal, lit = frames()
    s = Sheet("bosses", "vesper", W, H, pal)
    for f in lit:
        s.frame(layers(f, pal, ORDER), 100)
    for name, at in {**GUNS, "core": CORE, **NOZZLES, **RACKS}.items():
        s.point(name, *pixel(*at))
    for phase, vents in SMOKE.items():
        for name, at in vents.items():
            s.point(name, *pixel(*at))
    for i, name in enumerate(("phase1", "phase2", "phase3")):
        s.tag(name, i, i)
    return [s, lights(pal, lit), burn(pal, lit), *breakup(pal, lit), cracks.sheet(pal, "vesper_cracks", lit, pixel, cracks.VESPER)]
