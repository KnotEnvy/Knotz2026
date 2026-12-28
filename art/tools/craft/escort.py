"""Escort wingmen, one small craft per aircraft family: the parent's planform cut down to a single clear shape. Each is kept whole, chipped and
burning through the same banks, rolls once for joy, and has a sheet of its own for the way it goes down."""
import numpy as np
from scipy import ndimage

from craft.airframe import KEY, ORDER, ROLLS, family, spine
from sculpt import FLEET, Model, Palette, Pose, Sheet, develop, layers, rasterise, retouch
from sculpt.canvas import blank, put, stamp

BANKS = (-44, -22, 0, 22, 44)
TOUCH = {
    "escort": {
        0: [(5, 16, "1"), (6, 17, "1")],
        1: [(9, 1, "x")],
        2: [(2, 5, "OO4..gf1..2OO"), (2, 6, "OO444gf2223OO"), (1, 7, "tOO444432223ORw"), (1, 8, "teO334432233Oew"), (0, 9, "teeO334432233Oeew"),
            (0, 10, "teeO333432233Reew"), (0, 11, "eeew333432331wwww"), (0, 12, "e...133432331...q"), (5, 15, "5543221"), (4, 16, "55443222w"),
            (4, 17, "111ccc11q")],
        3: [(8, 4, "g"), (9, 16, "2")],
    },
    "escort_manta": {
        1: [(3, 13, "x"), (11, 14, "2"), (11, 15, "22")],
        2: [(8, 1, "trw"), (12, 6, "3333"), (15, 7, "3dw"), (0, 8, "teed"), (15, 8, "deew"), (14, 12, "1dew"), (5, 15, "1"), (4, 16, "11")],
        3: [(3, 12, "d"), (15, 13, "x")],
    },
    "escort_wraith": {
        1: [(7, 6, "4g1"), (4, 19, "111ccc11q")],
        2: [(4, 8, "3"), (12, 8, "2k"), (4, 9, "33"), (7, 9, "4s1"), (11, 9, "22"), (7, 10, "432"), (10, 10, "223kw"), (10, 11, "223"), (10, 13, "2")],
        3: [(5, 18, "134322"), (4, 19, "111ccc111")],
    },
}


def drone(size, wing, tail, body, eye, tip, band, accent, ramp, rail=None):
    m = Model(*size, density=24, axis_z=2.4)
    family(m)
    X, Y = m.X, m.Y
    m.material("accent", ramp, lo=1, hi=2, bias=-.25)
    m.material("charge", "jade", flat=3)
    blade = m.poly(wing, mirror=True)
    m.add("wing", blade, 2.2 + m.airfoil(blade, .7, .3), 1.9, layer="airframe")
    if tail:
        fan = m.poly(tail, mirror=True)
        m.add("tail", fan, 2.2 + m.airfoil(fan, .5, .4), 1.9, layer="airframe")
        m.paint(np.abs(X) > tip[1], "slate", on=["tail"])
    if rail:
        tines = m.rect(.5, rail[0], 1.5, rail[1], mirror=True)
        m.add("rails", tines, 3.0, 2.0, mat="slate", layer="airframe")
        m.add("slot", m.rect(-.5, rail[0] + .6, .5, rail[1]), 3.2, 2.2, mat="charge", layer="glow", glow=True, weight=3)
    ys, hw, ht = body
    spine(m, "fuselage", ys, hw, ht, mat="hull", layer="airframe", relief=.7, base=2.2)
    m.paint(Y < ys[0] + 1.3, "slate", on=["fuselage"])
    m.paint(Y > ys[-1] - 1.2, "nozzle", on=["fuselage"])
    cx, cy, rx, ry = eye
    dome = np.sqrt(np.clip(1 - (X / rx) ** 2 - ((Y - cy) / ry) ** 2, 0, 1))
    m.add("canopy", m.ellipse(cx, cy, rx, ry), ht[len(ht) // 2] + .6 * dome, 3.0, mat="canopy", layer="canopy", weight=1.5)
    m.paint(m.poly(tip[0], mirror=True), "slate", on=["wing"])
    m.paint(m.poly(band, mirror=True), "accent", on=["wing"])
    if accent:
        m.paint((Y > accent[0]) & (Y < accent[1]), "accent", on=["fuselage"])
    return m


def models():
    kestrel = drone((17, 19), [(1.2, -2.4), (4.6, -4.2), (5.8, -4.2), (8.2, .8), (8.2, 3.4), (5.2, 1.8), (3.6, 4.2), (1.2, 4.2)],
                    [(1, 5), (4.6, 7.2), (4.6, 8.8), (1, 8.2)], ([-9, -7.6, -4, 2, 8.6], [.3, 1.0, 1.6, 1.7, 1.2], [2.6, 3.8, 5.0, 5.0, 3.8]),
                    (0, -3.4, 1.05, 1.9), ([(6.2, -6), (9, -6), (9, 5), (5.4, 5)], 3.4), [(5.2, -6), (6.2, -6), (5.4, 5), (4.4, 5)], None, "fire")
    manta = drone((19, 17), [(1.4, -4), (6, -3.4), (9.2, -.4), (9.2, 3.4), (7.4, 5.2), (5, 4), (3.4, 6), (1.4, 6)],
                  [(1.2, 5.6), (5, 7.2), (5, 8.2), (1.2, 8)], ([-8, -6.6, -3, 2, 8], [.5, 1.6, 2.3, 2.4, 1.8], [2.8, 4.0, 5.2, 5.2, 3.8]),
                  (0, -3.6, 1.3, 1.6), ([(7.4, -6), (10, -6), (10, 7), (6.8, 7)], 3.8), [(6.2, -6), (7.4, -6), (6.8, 7), (5.6, 7)], None, "amber")
    wraith = drone((17, 21), [(1, .6), (7.2, -4.4), (8.3, -3.8), (8.2, -1.6), (3.6, 2.6), (3.4, 4.6), (1, 5)],
                   [(.8, 6), (4.2, 8.4), (4.2, 9.8), (.8, 9.2)], ([-6, -4.6, -2, 3, 9.6], [.6, 1.3, 1.5, 1.5, 1.1], [2.8, 4.0, 5.0, 5.0, 3.8]),
                   (0, -1.8, 1.0, 1.9), ([(6.2, -7), (9, -7), (9, 0), (4.8, 3.4)], 3.2), [(5.2, -7), (6.2, -7), (4.8, 3.4), (3.8, 3.4)], None, "jade",
                   rail=(-10.5, -5))
    return {"escort": kestrel, "escort_manta": manta, "escort_wraith": wraith}


WOUNDS = {
    "escort": dict(chip=[(5.9, -6), (9, -6), (9, 6), (7.2, 6), (6.6, 1.6), (7.2, -.4), (6, -1.8)], soot=[(4.4, -6), (9, -6), (9, 5), (5.6, 3), (5, -.4)],
                   tear=[(-9, .4), (-6.6, 1), (-6.9, -1), (-5.2, -.4), (-4.2, 1.8), (-3.4, 6), (-9, 6)], char=[(-7.4, -2.4), (-4.4, -2), (-1.8, .4), (-1.8, 5), (-9, 5)],
                   ember=(-3.4, .8), stub=[(1.6, 6.4), (6, 5), (6, 10), (2.6, 10)]),
    "escort_manta": dict(chip=[(7, -6), (11, -6), (11, 2.4), (8.6, 2.8), (8.9, .4), (7.4, -.6)], soot=[(5.6, -6), (11, -6), (11, 5), (6.8, 3.4), (6.2, 0)],
                         tear=[(-11, 1.4), (-7.6, 1.8), (-7.4, -.4), (-5.4, .6), (-5, 3), (-3.4, 7), (-11, 7)], char=[(-9, -2), (-5, -1.6), (-2.2, .4), (-2.2, 6), (-11, 6)],
                         ember=(-4, 1.2), stub=[(2.4, 6.4), (7, 5), (7, 10), (3, 10)]),
    "escort_wraith": dict(chip=[(6.2, -7), (10, -7), (10, 0), (5.8, 0), (6.6, -2.2)], soot=[(4.6, -7), (10, -7), (10, 1), (3.8, 2.6)],
                          tear=[(-10, -7), (-7.2, -6), (-6.8, -3), (-5.6, -3.6), (-4.6, -1), (-4, 3), (-10, 3)], char=[(-7.4, -5), (-3.4, -2.6), (-1.4, .4), (-1.4, 5), (-8, 3)],
                          ember=(-2.8, .8), stub=[(1.4, 7.2), (5, 6), (5, 11), (2.2, 11)]),
}
FALL = 27
PEEL = [(8, -6, 0), (34, -14, 6), (72, -24, 14), (118, -36, 22), (164, -50, 28), (204, -66, 34), (246, -82, 38), (288, -98, 42), (326, -112, 44), (366, -124, 46), (404, -134, 48),
        (440, -142, 50)]
HURT = {"chip": 1, "burn": 2}


def wound(m, name, depth):
    """Take the bites out of the airframe itself, so the damage banks and rolls with it: a wing tip gone, then the other wing torn and alight."""
    w = WOUNDS[name]
    m.material("soot", "steel", hi=3, lo=1, bias=-.1)
    m.material("char", "steel", hi=2, bias=-.35)
    m.material("coal", "fire", flat=3)
    parts = {p.name: p for p in m.parts}
    m.paint(m.poly(w["soot"]), "soot", on=["wing"])
    parts["wing"].mask &= ~m.poly(w["chip"])
    if depth > 1:
        m.paint(m.poly(w["char"]), "char", on=["wing"])
        m.paint((m.Y > .4) & (m.X < .7), "soot", on=["fuselage"])
        parts["wing"].mask &= ~m.poly(w["tear"])
        parts["tail"].mask &= ~m.poly(w["stub"])
        x, y = w["ember"]
        m.add("coal", m.ellipse(x, y, 1.3, 1.0), 3.6, 2.4, mat="coal", layer="glow", glow=True, weight=2)
    return m


def keeled(m):
    """A dark belly for the frames that show it."""
    for part, mat in (("wing", "underwing"), ("tail", "underwing"), ("fuselage", "belly")):
        next(p for p in m.parts if p.name == part).under = mat
    return m


def posed(m, poses, size=None):
    cloud = m.cloud()
    return [develop(rasterise(m, pose, size=size, cloud=cloud)) for pose in poses]


def tidy(f):
    """No crumbs of wing left hanging beside a craft seen end on."""
    lumps, n = ndimage.label(f.alpha, np.ones((3, 3)))
    for k in range(1, n + 1):
        if (lumps == k).sum() < 6:
            f.alpha[lumps == k] = f.glow[lumps == k] = False
            f.part[lumps == k] = -1
    return f


def craft(name, pal):
    whole = models()[name]
    s = Sheet("aircraft", name, whole.w, whole.h, pal)
    level = [Pose(roll=b, swing=.6) for b in BANKS]
    sets = [("bank", posed(whole, level)), *((tag, posed(wound(models()[name], name, depth), level)) for tag, depth in HURT.items()),
            ("roll", posed(keeled(models()[name]), [Pose(roll=r, deep=True) for r in ROLLS]))]
    for tag, frames in sets:
        first = len(s.frames)
        for k, f in enumerate(frames):
            retouch(f, pal, TOUCH[name].get(k, ()) if tag == "bank" else TOUCH[name].get((tag, k), ()), KEY)
            i = s.frame(layers(f, pal, ORDER), 80)
            s.point("nozzle", *f.pixel((0, whole.h / 2 - 1.5, 2.4)), frame=i)
            s.point("wound", *f.pixel((*WOUNDS[name]["ember"], 3)), frame=i)
        s.tag(tag, first, len(s.frames) - 1)
    return s


def fall(name, pal):
    m = keeled(wound(models()[name], name, 2))
    s = Sheet("aircraft", f"{name}_fall", FALL, FALL, pal)
    peels = {side: [Pose(roll=way * r, yaw=way * y, pitch=p, deep=True) for r, y, p in PEEL] for side, way in (("left", 1), ("right", -1))}
    peels["tumble"] = [Pose(roll=k * 45, yaw=k * 22.5, pitch=24 * np.sin(k * np.pi / 4), deep=True) for k in range(16)]
    for tag, poses in peels.items():
        first = len(s.frames)
        for f in posed(m, poses, (FALL, FALL)):
            i = s.frame(layers(tidy(f), pal, ORDER), 80)
            s.point("wound", *f.pixel((*WOUNDS[name]["ember"], 3)), frame=i)
        s.tag(tag, first, len(s.frames) - 1)
    return s


FLAME = ["""
.4..
454.
3543
.342
.33.
..2.
..1.
""", """
454.
4543
.354
.243
..3.
.2..
.1..
""", """
.45.
3454
.543
.33.
.32.
..2.
""", """
454.
.453
.354
..43
.23.
.2..
..1.
"""]
KIT = {**{str(i): f"ivory{i}" for i in range(6)}, "O": "fire2", "R": "fire1", "Y": "fire3", "t": "slate2", "w": "slate1", "q": "slate0", "g": "amber4", "s": "steel2", "v": "steel1"}
PACK = ["""
.4.
45.
.3O
..w
""", """
..OO..
.O553.
55O4O3
.44O32
..3R2.
...w..
...q..
"""]
CANOPY = """
....4OO54....
..55YOO544O..
.5555OO54OOO.
.O555YO5YOOO3
OOO555O4OOO33
YOOOO5554OR33
55555O4444333
4544OO4O43332
44OOO3O3ORR32
.OOO34O33RRR.
.OO334O332RR.
..R333RR322..
....33RR2....
"""
HANGING = [(-2, "gO.\n.wq"), (0, "gO\nwq"), (2, "Og.\nqw."), (0, "gO\nqw")]
SPENT = ["""
...4OO5......
.55YOO55OO...
5555O5OOO33..
OOO5554OR332.
.54OO4O4332..
...OO33RR2...
.....33......
""", """
....33.......
.22RR332R....
..22R33RR22..
....2RR22....
""", """
.....2R......
..11R..221...
....11.......
"""]
RAFT = ["""
..YYO..
.YgOtO.
YOqwqOR
.OOORR.
..RRR..
""", """
....t..
..YOgO.
.YOttO.
YOqwqOR
.OOORR.
..RRR..
"""]


def parachute(pal):
    """The pilot comes down: the pack streams, fills, sways, and is left on the water beside a dinghy with somebody in it."""
    s = Sheet("fx", "parachute", 17, 21, pal)

    def frame(ms, *stamps):
        out = blank(17, 21)
        for rows, x, y in stamps:
            art = stamp(rows, KIT, pal)
            put(out, art, x - art.shape[1] // 2, y - art.shape[0] // 2)
        return s.frame({"art": out}, ms)

    tags = {"open": [(90, (PACK[0], 8, 9)), (110, (PACK[1], 8, 9))],
            "sway": [(260, (rows, 8 + dx, 16), (CANOPY, 8 - dx // 2, 8)) for dx, rows in HANGING],
            "spent": [(ms, (rows, 8, 10)) for ms, rows in zip((280, 420, 520), SPENT)],
            "raft": [(620, (rows, 8, 10)) for rows in RAFT]}
    for tag, frames in tags.items():
        first = len(s.frames)
        for made in frames:
            frame(*made)
        s.tag(tag, first, len(s.frames) - 1)
    s.point("pivot", 8, 10)
    return s


def flame(pal):
    s = Sheet("fx", "escort_fire", 5, 8, pal)
    for rows in FLAME:
        s.frame({"glow": put(blank(5, 8), stamp(rows, {str(i): f"fire{i}" for i in range(7)}, pal), 0, 0)}, 60)
    s.tag("burn", 0, len(FLAME) - 1)
    s.point("pivot", 1, 1)
    return s


def build():
    pal = Palette(*FLEET)
    return [make(name, pal) for name in WOUNDS for make in (craft, fall)] + [parachute(pal), flame(pal)]
