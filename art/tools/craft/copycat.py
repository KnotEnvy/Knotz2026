"""THE COPYCAT: a stubby chrome scout, nose down, two big eyes under a bubble canopy that watch the pilot it copies; its trim is a mask the game tints to the colour of the pilot's own aircraft;
it banks as he banks, rolls, goes cross-eyed and wobbles under four little stars; and its pilot leaves in a small pod under a round helmet far too big for him, waving with both hands."""
import math

import numpy as np

import forge
from forge import Model, ngon

from craft import navy, squadron as sq
from craft import troupe

INK = sq.Livery(
    [("chrome", 0, "012345"), ("ivory", 0, "ghijkl"), ("glass", 0, "nNcC"), ("fire", 2, "RSTUV"), ("brass", 0, "uvwxyz"), ("steel", 0, "abcdef"), ("copper", 0, "mMoOqr")],
    {}, ("chrome", "glass", "brass", "steel"), {})

SIZE = (44, 44)
CENTRE = (22, 22)
EYES = [(-3.2, -6.4, 7.6), (3.2, -6.4, 7.6)]
ROUND = [(-1.0, 0.0), (-.92, .5), (-.6, .88), (0.0, 1.0), (.6, .88), (.92, .5), (1.0, 0.0)]


def model():
    m = Model()
    m.wing([(3.4, -2.2, 7.6, 1.6, 1.6), (10.0, 2.0, 8.8, 1.4, 1.0), (16.6, 6.0, 9.6, 1.2, .5)], "chrome", "wing", crest=.3, base=4.3, gain=3.4)
    m.paint([(3, 6.4), (11.6, 7.6), (11.6, 9.4), (3, 8.2)], "chrome", "wingR", "wingL", mirror=True, level=1)
    m.paint([(11.6, -2), (19, -2), (19, 12), (11.6, 12)], "ivory", "wingR", "wingL", mirror=True)
    m.loft([(-14.2, 0, 1.6, 1.4, 1.6), (-11.0, 0, 1.2, 4.6, 4.2), (-4.0, 0, 1.0, 6.2, 5.6), (4.0, 0, 1.0, 5.2, 4.6), (10.6, 0, 1.4, 3.0, 2.8)], "chrome", "body", profile=ROUND, base=4.3, gain=3.6)
    m.paint([(-7, -.6), (7, -.6), (7, 1.0), (-7, 1.0)], "chrome", "body", level=5)
    m.paint([(-7, 1.0), (7, 1.0), (7, 2.6), (-7, 2.6)], "chrome", "body", level=1)
    m.paint([(-7, 2.6), (7, 2.6), (7, 4.0), (-7, 4.0)], "chrome", "body", level=2)
    m.paint([(-7, -13.4), (7, -13.4), (7, -11.6), (-7, -11.6)], "ivory", "body")
    m.paint([(-7, 5.6), (7, 5.6), (7, 7.4), (-7, 7.4)], "ivory", "body")
    m.loft([(-11.4, 0, 3.6, 2.6, 2.0), (-8.0, 0, 4.0, 5.0, 3.6), (-3.6, 0, 4.0, 4.4, 3.0), (-1.0, 0, 3.6, 1.6, 1.2)], "glass", "canopy", profile=ROUND, base=1.6, gain=1.6, layer="canopy")
    m.fin(5.0, 10.6, 4.2, 3.0, 5.0, "ivory", "fin", cant=.45, sweep=2.4, base=4.2, gain=3.0)
    m.slab(ngon(0, 11.0, 2.2, 6), 1.6, 3.8, "steel", "nozzle", base=1.0, gain=2.4)
    return m


def eye(look):
    rows = [list("llll") for _ in range(4)]
    for dy in (0, 1):
        for dx in (0, 1):
            rows[look[1] + dy][look[0] + dx] = "0"
    return ["".join(row) for row in rows]


def frame(heading=180.0, bank=0.0, looks=((1, 2), (1, 2))):
    r = forge.render(model(), SIZE, forge.spin(heading=heading, bank=bank), centre=CENTRE)
    navy.tidy(r)
    INK.edge(r)
    navy.trim(r, keep=("ivory",))
    if math.cos(math.radians(bank)) > .3:
        for point, look in zip(EYES, looks[::-1]):
            x, y = navy.project(point, heading, CENTRE, bank=bank)
            INK.stamp(r, (x - 2, y - 2), eye(look), layer="eyes")
    return r


def trimmed(r):
    """The frame all in chrome, and its trim alone: the part the game tints."""
    plain, trim = troupe.blank(SIZE), troupe.blank(SIZE)
    for y, x in zip(*np.nonzero(r.ramp != "")):
        accent = r.ramp[y, x] == "ivory" and r.layer[y, x] != "eyes"
        for out in (plain, trim) if accent else (plain,):
            out.ramp[y, x], out.level[y, x], out.layer[y, x] = ("chrome" if accent else r.ramp[y, x]), (max(4, r.level[y, x]) if accent else r.level[y, x]), r.layer[y, x]
    return plain, trim


CROSS = [((2, 1), (0, 1)), ((2, 0), (0, 2)), ((2, 1), (0, 1)), ((2, 2), (0, 0))]


def poses():
    bank = [frame(180 + b * 6, b * 12, ((1 - (b > 0) + (b < 0), 2),) * 2) for b in (-2, -1, 0, 1, 2)]
    roll = [frame(180, a) for a in (60, 120, 180, 240, 300, 360)]
    dizzy = [frame(180 + turn, lean, looks) for (turn, lean), looks in zip(((-13, 9), (0, 0), (13, -9), (0, 0)), CROSS)]
    return [("bank", bank, 100), ("roll", roll, 70), ("dizzy", dizzy, 150)]


STAR = [".y.", "yzy", ".y."]
FAR = ["x"]


def stars(i):
    r = troupe.blank((38, 20))
    for k in range(4):
        a = i * math.pi / 8 + k * math.pi / 2
        x, y = round(18.5 + 15 * math.cos(a)), round(9.5 + 5.5 * math.sin(a))
        if math.sin(a) > -.2:
            INK.stamp(r, (x - 1, y - 1), STAR)
        else:
            INK.stamp(r, (x, y), FAR)
    return r


MAN = ["....jkkj....",
       "...jkkkkj...",
       "...jkkkkj..."]
POD = [".4555555554.",
       "344444444432",
       "3444RRRR4432",
       ".3444444432.",
       ".2333333322.",
       "..23333322..",
       "...222222..."]
ARMS = [[(9, 20), (7, 19), (5, 18), (4, 16)], [(9, 20), (7, 20), (5, 20), (3, 19)]]
HANDS = [(3, 12), (1, 16)]
FACES = [["lll..lll", "l0l..l0l", "lll..lll", "........", "...00...", "...00..."], ["lll..lll", "lll..lll", "l0l..l0l", "........", "..0000..", "........"]]


def pilot(beat):
    r = troupe.blank((26, 34))
    cx, cy = 12.5, 11.5
    INK.disc(r, (cx, cy), 7.6, lambda lit, d: ("5" if lit > .5 else "4" if lit > -.2 else "3") if d > 6.4 else "c" if d > 5.4 and lit > .6 else "N" if d > 5.4 else "r" if lit > .5 else "q")
    INK.stamp(r, (9, 9), FACES[beat])
    INK.stamp(r, (7, 19), MAN)
    for flip in (False, True):
        for x, y in ARMS[beat]:
            INK.stamp(r, (24 - x if flip else x, y), ["kk", "kj"])
        x, y = HANDS[beat]
        INK.stamp(r, (23 - x if flip else x, y), ["l.l", "lll", ".l."])
    INK.stamp(r, (7, 22), POD)
    INK.stamp(r, (11, 24), ["STTS"] if not beat else ["RRRR"], "hull" if beat else "glow")
    INK.stamp(r, (12, 29), ["43", "32"])
    troupe.outline(INK, r, "0")
    return r


def jobs():
    def scout():
        groups = poses()
        split = [[trimmed(r) for r in part] for _, part, _ in groups]
        for name, pick in (("copycat", 0), ("copycat_trim", 1)):
            troupe.save(name, SIZE, [(tag, [pair[pick] for pair in pairs], ms) for (tag, _, ms), pairs in zip(groups, split)], INK)

    def halo():
        troupe.save("copycat_stars", (38, 20), [("spin", [stars(i) for i in range(4)], 80)], INK)

    def flyer():
        sheets = [pilot(0), pilot(1)]
        troupe.save("copycat_pilot", (26, 34), [("wave", sheets, 320)], INK, None, {"glow": [np.where((r.layer == "glow")[..., None], r.image(), 0).astype(np.uint8) for r in sheets]})
    return {"copycat": scout, "copycat_stars": halo, "copycat_pilot": flyer}
