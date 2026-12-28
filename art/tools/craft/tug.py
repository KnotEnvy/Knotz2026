"""THE TUG AND HER DUCKLINGS: a stubby red-lead tug with a cream wheelhouse, two lamps for eyes and a tall black funnel, her captain in yellow oilskins on the after deck;
the steam of her whistle and his leap over the side; and five yellow mines with bills and worried eyes that bob after her on a hemp line."""
import numpy as np

import forge
import palette
from forge import Model, ngon, rect

from craft import navy, squadron as sq
from craft import troupe

INK = sq.Livery(
    [("gunmetal", 0, "0123456"), ("oxblood", 0, "ABCDEF"), ("ivory", 0, "ghijkl"), ("amber", 0, "MNOPQ"), ("timber", 0, "abcde"), ("copper", 3, "rst"), ("brass", 0, "uvwxyz"),
     ("fire", 2, "RSTUV"), ("glass", 0, "nNcC"), ("spume", 0, "WXYZ")],
    {}, ("gunmetal", "timber", "brass", "spume"), {})

SIZE = (44, 44)
CENTRE = (22, 23)
HULL = [(0, -16.0), (4.2, -13.0), (7.0, -8.4), (8.0, -2), (8.0, 6), (7.2, 11.6), (4.6, 15.0)]
CAPTAIN = (3.6, 10.4, 4.2)
LAMPS = [(-2.4, -10.0, 10.4), (2.4, -10.0, 10.4)]


def ring(scale=1.0, bow=0.0, stern=0.0):
    side = [(x * scale, y) for x, y in HULL]
    side[0] = (0, HULL[0][1] + bow)
    side[-1] = (side[-1][0], HULL[-1][1] - stern)
    return np.array(side + [(-x, y) for x, y in side[:0:-1]])


def model():
    m = Model()
    low, mid, top, deck = ring(.94), ring(), ring(.98, .3, .2), ring(.8, 2.4, 1.6)
    n = len(low)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*low[i], -2.5), (*low[j], -2.5), (*mid[j], .7), (*mid[i], .7)], "oxblood", "keel", base=1.4, gain=2)
        m.face([(*mid[i], .7), (*mid[j], .7), (*top[j], 4.2), (*top[i], 4.2)], "oxblood", "side", base=3.2, gain=3.2)
        m.face([(*top[i], 4.2), (*top[j], 4.2), (*deck[j], 3.4), (*deck[i], 3.4)], "ivory", "rail", base=3.4, gain=2.6, layer="deck")
    m.face(np.c_[deck, np.full(len(deck), 3.4)], "timber", "deck", base=1.7, gain=2.2, layer="deck")
    for y in (-5.5, 1.5, 8.5):
        for s in (1, -1):
            m.slab(ngon(8.5 * s, y, 2.1, 6), 1.2, 3.4, "gunmetal", "fender", base=2.2, gain=3)
    m.slab([(-4.6, -11.4), (4.6, -11.4), (5.4, -4.4), (-5.4, -4.4)], 3.4, 9.2, "ivory", "house", inset=.06, base=3.6, gain=3.6, layer="super")
    m.slab([(-5.0, -12.0), (5.0, -12.0), (5.8, -4.0), (-5.8, -4.0)], 9.2, 10.2, "oxblood", "roof", inset=.08, base=2.8, gain=3, layer="super")
    for x0, x1 in ((-3.4, -.6), (.6, 3.4)):
        m.face([(x0, -4.4, 5.6), (x1, -4.4, 5.6), (x1, -4.4, 8.2), (x0, -4.4, 8.2)], "glass", "windows", base=1.4, gain=0, layer="super", weight=1.4)
    m.slab(ngon(0, .6, 3.0, 8, turn=22.5), 3.4, 9.4, "gunmetal", "funnel", base=2.4, gain=3.6, layer="super")
    m.slab(ngon(0, .6, 3.0, 8, turn=22.5), 9.4, 12.6, "amber", "band", base=2.4, gain=2.6, layer="super")
    m.slab(ngon(0, .6, 3.2, 8, turn=22.5), 12.6, 15.4, "amber", "cap", base=1.6, gain=2.2, layer="super")
    m.paint(ngon(0, .6, 1.7, 8), "gunmetal", "cap", level=0, layer="super")
    m.slab(rect(-2.6, 5.6, 2.6, 8.4), 3.4, 5.6, "gunmetal", "winch", inset=.12, base=3.2, gain=3.4, layer="deck")
    m.slab(ngon(0, 11.6, 1.2, 6), 3.4, 5.4, "gunmetal", "bitt", base=3.6, gain=3, layer="deck")
    return m


MAN = [".PP.",
       "PPPP",
       ".st.",
       "PPPO",
       "PPPO",
       ".1.1"]
FRANTIC = ["P.PP.P",
           "PPPPPP",
           "..st..",
           ".PPPO.",
           ".PPPO.",
           "..1.1."]
LAMP = ["Ql", "PQ"]
STARE = ["QlQ", "l0l", "QlQ"]


def finish(r, k, crew, wide):
    heading = k * 22.5
    navy.trim(r)
    for point in LAMPS:
        x, y = sq.project(point, heading, CENTRE)
        INK.stamp(r, (x - 1, y - 1), STARE if wide else LAMP, layer="glow")
    if crew:
        x, y = sq.project(CAPTAIN, heading, CENTRE)
        INK.stamp(r, (x - len(crew[0]) // 2, y - 5), crew, layer="crew")
    wet = (r.part == "keel") | ((r.part == "side") & (r.height < 1.0))
    r.part[wet] = "keel"


def turns(crew, wide=False):
    return sq.headings(INK, model, SIZE, CENTRE, after=lambda r, k: finish(r, k, crew, wide), banks=(0,))


def frames():
    return [("dir", turns(MAN), 100), ("alarm", turns(FRANTIC, True), 100), ("empty", turns(None, True), 100)]


STEAM = [["...Z....", "...Z....", "...Y...."],
         ["..ZZZ...", ".ZZZZY..", "..ZZY...", "...Z....", "...Y...."],
         ["ZZZ.....", "ZZZY.ZZ.", ".ZY.ZZZY", "....ZZY.", "...Z....", "...Y...."]]
SPREAD = ["...PPPP...",
          "P.PPPPPP.P",
          "PP.sstt.PP",
          ".PPPPPPPO.",
          "...PPPOO..",
          "...PPPOO..",
          "..PP..OO..",
          ".11....11."]
TUCK = ["...PPPP...",
        "..PPPPPP..",
        "...sstt...",
        "PPPPPPPPOO",
        "...PPPOO..",
        "...PPOO...",
        "...1..1...",
        "...1..1..."]
LEAP = [SPREAD, TUCK, SPREAD[::-1], TUCK[::-1]]


def small(size, rows, dy=0, layer="hull"):
    r = troupe.blank(size)
    INK.stamp(r, (size[0] // 2 - len(rows[0]) // 2, size[1] // 2 - len(rows) // 2 + dy), rows, layer)
    return r


def leap(rows):
    r = small((18, 18), rows)
    troupe.outline(INK, r, "0")
    return r


SEA_ROW = 15
EYES = {"up": ["l0.0l", "ll.ll"], "left": ["ll.ll", "0l.0l"], "right": ["ll.ll", "l0.l0"], "wide": ["lll.lll", "l0l.l0l", "lll.lll"]}
BILL = {"shut": ["OPPO", ".NN."], "open": ["OPPO", "N00N", ".NN."]}
HORNS = [(-5, -5), (0, -7), (5, -5), (-7, 0), (7, 0)]


def duckling(eyes, bill, lift=0, hot=0):
    """A yellow mine awash to a third, horned, with a bill and two eyes. hot: the fuse has caught, and it glows through."""
    r = troupe.blank((22, 22))
    cx, cy = 11, 10 + lift
    tones = "zyxwv" if not hot else "VVUTS"
    for y in range(cy - 7, cy + 8):
        for x in range(cx - 7, cx + 8):
            u, v = (x - cx) / 6.6, (y - cy) / 6.6
            if u * u + v * v > 1.02:
                continue
            dot = float(np.dot((u, v, np.sqrt(max(0, 1 - u * u - v * v))), forge.LIGHT))
            INK.paint(r, x, y, tones[0 if dot > .9 else 1 if dot > .62 else 2 if dot > .2 else 3 if dot > -.25 else 4], "glow" if hot else "hull")
    for dx, dy in HORNS:
        lit = dx + dy < 0
        INK.stamp(r, (cx + dx - (dx > 0), cy + dy - (dy > 0) - (dy == 0)), ["43", "32"] if lit else ["32", "21"])
        INK.paint(r, cx + dx + (dx > 0) - (dx < 0), cy + dy - (dy < 0), "k" if lit else "i")
    rows = EYES[eyes]
    INK.stamp(r, (cx - len(rows[0]) // 2, cy - 3 - (len(rows) > 2)), rows)
    INK.stamp(r, (cx - 2, cy), BILL[bill])
    INK.stamp(r, (cx - 1, cy - 8), ["R" if hot else "2", "S" if hot else "3"], "glow" if hot else "hull")
    troupe.outline(INK, r, "0", only=lambda x, y: y < SEA_ROW + 2)
    r.ramp[SEA_ROW + 3:] = ""
    r.layer[SEA_ROW + 3:] = ""
    r.part[r.ramp != ""] = "ball"
    r.part[(np.arange(22)[:, None] >= SEA_ROW) & (r.ramp != "")] = "keel"
    return r


def brood():
    return [("follow", [duckling("up", "shut"), duckling("up", "shut", -1)], 300),
            ("lost", [duckling("left", "open"), duckling("right", "open", -1)], 380),
            ("lit", [duckling("wide", "open"), duckling("wide", "open", -1, 1)], 80)]


def waterline(sheets):
    foam = np.array((*palette.rgb("foam", 1), 255), np.uint8)
    return [np.where((r.part == "keel")[..., None], foam, 0).astype(np.uint8) for r in sheets]


def glow(sheets):
    return [np.where((r.layer == "glow")[..., None], r.image(), 0).astype(np.uint8) for r in sheets]


def jobs():
    def boat():
        groups = frames()
        sheets = [r for _, part, _ in groups for r in part]
        troupe.save("tug", SIZE, groups, INK, CENTRE, {"waterline": waterline(sheets), "glow": glow(sheets)})

    def captain():
        troupe.save("tug_captain", (18, 18), [("whistle", [small((18, 18), rows, -2) for rows in STEAM], [120, 160, 220]), ("jump", [leap(rows) for rows in LEAP], 200)], INK)

    def young():
        groups = brood()
        sheets = [r for _, part, _ in groups for r in part]
        troupe.save("duckling", (22, 22), groups, INK, None, {"waterline": waterline(sheets), "glow": glow(sheets)})

    def hawser():
        troupe.save("line_monsoon", (4, 4), [("knot", [small((4, 4), ["kj", "ji"])], 100)], INK)
    return {"tug": boat, "tug_captain": captain, "duckling": young, "line_monsoon": hawser}
