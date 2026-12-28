"""THE BALLOONIST: an observer in a pith helmet under a small red and cream balloon, his basket furnished with a stove and a chair.
Telescope at his eye, a signal flag for the guns, both arms up after each thing he heaves over the side, and at the last only his helmet and eyes above the rim.
What he throws is drawn as shots are, and he comes down under a striped umbrella."""
import numpy as np

from craft import squadron as sq
from craft import troupe

INK = sq.Livery(
    [("ivory", 0, "ghijkl"), ("oxblood", 0, "ABCDEF"), ("copper", 0, "mnopqr"), ("jade", 0, "GHIJK"), ("amber", 0, "MNOPQ"), ("timber", 0, "abcde"), ("steel", 0, "012345"),
     ("fire", 2, "wxyzW"), ("danger", 0, "RSTUV"), ("brass", 1, "uvXY"), ("glass", 2, "#*")],
    {}, ("timber", "danger", "brass"), {})

SIZE = (52, 72)
MID, CROWN, EQUATOR, NECK, RIM, FLOOR = 26, 1, 18, 37, 54, 65
GORES = 7
STOCK = "sandbag", "sandbag", "scope", "stove", "chair", "trousers"


def girth(y):
    if y <= EQUATOR:
        return 18 * np.sqrt(max(0, 1 - ((EQUATOR - y) / 17.5) ** 2))
    t = (y - EQUATOR) / (NECK - EQUATOR)
    return 3.6 + 14.4 * (1 - t ** 1.9) ** .85


def envelope(r):
    """Seven gores, cream at the edges and red between, each stepping down its ramp as it turns from the light."""
    for y in range(CROWN, NECK + 1):
        w = int(round(girth(y)))
        v = (y - EQUATOR) / 19
        for x in range(-w, w + 1):
            u = x / (w + .5)
            gore = min(GORES - 1, int((np.arcsin(u) + np.pi / 2) / (np.pi / GORES)))
            s = -u * .62 - v * .5 + (.12 if abs(u) < .5 else 0)
            step = 0 if s > .62 else 1 if s > .12 else 2 if s > -.42 else 3
            INK.paint(r, MID + x, y, "FEDC"[step] if gore % 2 else "lkji"[step])
    INK.stamp(r, (MID - 2, CROWN - 1), [".CCC.", "CDDCB"])
    INK.stamp(r, (MID - 4, NECK - 1), ["BCDDDCCBA", ".bcddccb."])
    troupe.outline(INK, r, "A")


def ropes(r, sway=0):
    for (x0, y0), (x1, y1) in (((13, 32), (16, RIM)), ((22, NECK + 1), (19, RIM)), ((30, NECK + 1), (33, RIM)), ((39, 32), (36, RIM))):
        for y in range(y0, y1):
            k = (y - y0) / (y1 - y0)
            INK.paint(r, int(round(x0 + (x1 + sway - x0) * k)), y, "c" if x0 < MID else "b")


STOVE = ["5544.", ".43..", ".43..", ".43..", ".43..", ".43..", ".43..", "554432", "543332", "5yz332", "5Wy332", "543332", "443322"]
CHAIR = ["e...d", "eeeed", "e...d", "EEEDC"]
BAG = [".c.", ".c.", "kji", "lkjih"[:3] + "ih", "kkjih", "kjjih", "jjiih", ".iih."]


def basket(r, thrown, sway=0):
    """The wicker and what hangs on it. Drawn after the man, so he stands in it."""
    for y in range(RIM, FLOOR + 1):
        cut = max(0, y - FLOOR + 3)
        for x in range(15 + cut, 38 - cut):
            if y < RIM + 2:
                key = "e" if y == RIM and x < 30 else "d" if y == RIM or x < 28 else "c"
            elif y == FLOOR:
                key = "a"
            else:
                weave = (x // 2 + y) % 2 == 0
                key = ("e" if weave else "d") if x < 21 else ("d" if weave else "c") if x < 31 else ("c" if weave else "b")
            INK.paint(r, x + sway, y, key)
    for x in (15, 37):
        for y in range(RIM, FLOOR - 2):
            INK.paint(r, x + sway, y, "a" if x == 37 else "c")
    if thrown < 1:
        INK.stamp(r, (10 + sway, RIM + 1), BAG)
    if thrown < 2:
        INK.stamp(r, (38 + sway, RIM + 1), BAG)


def furniture(r, thrown, beat=0, sway=0):
    if thrown < 4:
        INK.stamp(r, (16 + sway, 41), STOVE)
        INK.stamp(r, (17 + sway + beat, 38 - beat), ["5", ".4"] if beat else [".5", "4."])
    if thrown < 5:
        INK.stamp(r, (32 + sway, 50), CHAIR)


HELMET = ["..lllll..", ".llllllk.", ".DDDDDDC.", "lllllkkjj"]
WHISKERS = "NOOOqOOON"
FACES = {
    "watch": ["qrrrrrq", "rqqrrrq", "rrrqrrq", ".qrrrq."],
    "peer": ["qrrrrrq", "rgrrrgq", "rrrqrrq", ".qrrrq."],
    "call": ["grrrrrg", "rgrrrgq", "rrrqrrq", ".qgggq."],
    "heave": ["qrrrrrq", "ggrrrgg", "rrrqrrq", ".qgggq."],
    "strain": ["grrrrrg", "qgrrrgq", "rrrqrrq", ".qgggq."],
}
SCOPE = [["YY.........", "XXYYY......", "vvXXXYYY...", "..vvvXXXYY#", ".....vvvXX*", "........vv."], ["YY........", "XXYY......", "vXXXYY....", ".vvXXXYY..", "...vvXXXY#", ".....vvXX*", ".......vv."]]
FLAG = ["yyyyDDDD", "yyyyDDDD", "yyyyDDDD", "DDDDyyyy", "DDDDyyyy", "DDDDyyyy"]
DRAWERS = ["lDlDlDl", "DlDlDlD", "lDl.lDl"]


def man(r, face, lift=0, sway=0, drawers=False):
    """Helmet, face, ginger whiskers and his green jacket down to the rim. lift: how far he has come up out of the basket."""
    x, y = MID - 4 + sway, 40 - lift
    INK.stamp(r, (x - 1, y + 9), [".HIIIIIIIH.", "HIIIIYIIIHG", "HIIIIIIIIHG", "HIIIIYIIIHG", "HIIIIIIIIHG"] + (["HIIIIYIIIHG"] * lift if not drawers else []))
    if drawers:
        INK.stamp(r, (x + 1, y + 14), DRAWERS[: lift])
    rows = FACES[face]
    INK.stamp(r, (x + 1, y + 4), rows[:3])
    INK.stamp(r, (x, y + 7), [WHISKERS])
    INK.stamp(r, (x + 1, y + 8), rows[3:])
    INK.stamp(r, (x, y), HELMET)


def arm(r, shoulder, hand):
    """A sleeve two pixels thick from the shoulder and a bare hand at its end."""
    (x0, y0), (x1, y1) = shoulder, hand
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(n + 1):
        x, y = int(round(x0 + (x1 - x0) * i / n)), int(round(y0 + (y1 - y0) * i / n))
        INK.paint(r, x, y, "I")
        INK.paint(r, x + 1, y, "H")
    INK.stamp(r, (x1, y1 - 2), ["rr", "rq"])


def frame(thrown, mood="watch", beat=0):
    r = troupe.blank(SIZE)
    sway = beat if mood == "watch" else 0
    envelope(r)
    ropes(r, sway)
    furniture(r, thrown, beat, sway)
    if mood == "watch" and thrown < 3:
        man(r, "watch", sway=sway)
        arm(r, (31 + sway, 51), (32 + sway, 49))
        INK.stamp(r, (28 + sway, 45), SCOPE[beat])
    elif mood == "watch":
        man(r, "peer", sway=sway)
        arm(r, (31 + sway, 50), (31 + sway, 46))
        INK.stamp(r, (26 + sway + beat, 44), ["rrrrr"])
    elif mood == "point":
        man(r, "call")
        if thrown < 3:
            INK.stamp(r, (31, 48), ["XY...", "vXYY.", ".vXXY", "..vvX#", "....v*"])
            arm(r, (31, 52), (31, 51))
        hand = 16 - beat * 2
        arm(r, (21, 50), (hand, 43))
        for y in range(34, 42):
            INK.paint(r, hand, y, "b")
        INK.stamp(r, (hand - 8 if beat == 0 else hand + 1, 34), FLAG if beat == 0 else troupe.flipped(FLAG))
    elif mood == "toss":
        bare = thrown >= 6
        man(r, "strain" if beat else "heave", lift=(3 if bare else 1) + beat * (not bare), drawers=bare)
        arm(r, (21, 49 - beat), (16 - beat, 42 - beat * 2))
        arm(r, (31, 49 - beat), (35 + beat, 42 - beat * 2))
    else:
        INK.stamp(r, (MID - 4, 49), HELMET)
        INK.stamp(r, (MID - 3, 53), ["rgrrrgq" if beat else "grrrgrq"])
    basket(r, thrown, sway)
    if mood == "bare":
        INK.stamp(r, (MID - 4, RIM), ["FrrrrrrrF"])
        INK.stamp(r, (18, RIM - 1), ["rr", "rq"])
        INK.stamp(r, (33, RIM - 1), ["rr", "qr"])
    return r


def frames():
    return ([("watch%d" % n, [frame(n, "watch", b) for b in (0, 1)]) for n in range(6)] + [("point%d" % n, [frame(n, "point", b) for b in (0, 1)]) for n in range(3)] +
            [("toss%d" % n, [frame(n, "toss", b) for b in (0, 1)]) for n in range(1, 7)] + [("bare", [frame(6, "bare", b) for b in (0, 1)])])


JUNK = {
    "sandbag": ["...00.....",
                "..0PP0....",
                "..0OO0....",
                ".0PPPP00..",
                "0PQQPPPP0.",
                "0PQWQPPPO0",
                "0PPQPPPOO0",
                "0PPPPPOOO0",
                ".0PPOOOO0.",
                "..000000.."],
    "scope": [".0000.",
              "0PQQP0",
              "0PWQP0",
              "0PQQO0",
              ".0PQ0.",
              ".0PQ0.",
              ".0QW0.",
              ".0PQ0.",
              ".0PQ0.",
              "0PQQP0",
              "0PWQO0",
              "0PQQO0",
              "0PQPO0",
              "0QWQO0",
              ".0000."],
    "stove": ["....0000.....",
              "...0QPO0.....",
              "....0P0......",
              "....0P0......",
              ".0000P00000..",
              "0QQQPPPPPOO0.",
              "0QPPPPPPPOO0.",
              "0QP00000POO0.",
              "0QP0WWQ0POO0.",
              "0PP0WQQ0POO0.",
              "0PP00000POO0.",
              "0PPPPPPPOOO0.",
              ".0O0000000O0.",
              ".00.......00."],
    "chair": ["000.....000.",
              "0P0000000O0.",
              "0PQQQQQQPO0.",
              "0PQ00000PO0.",
              "0PQQQQQQPO0.",
              "0PQ00000PO0.",
              "0PQQQQQQPO0.",
              "0QQWWWQQPPO0",
              "0PPPPPPPPOO0",
              "0PP000000OO0",
              "0PP0....0OO0",
              "0PP0....0OO0",
              "0000....0000"],
    "trousers": ["00000000000",
                 "0TUVUTUVUT0",
                 "0TUVUTUVUS0",
                 "0TUV000VUS0",
                 "0TUV0.0VUS0",
                 "0TUV0.0VUS0",
                 "0TUV0.0VUS0",
                 "0TUV0.0VUS0",
                 "0TUV0.0VUS0",
                 "0TUS0.0TUS0",
                 "00000.00000"],
}
FLAPS = {"trousers": [["00000000000",
                       "0TUVUTUVUT0",
                       "0TUVUTUVUS0",
                       "0TUV000VUS0",
                       "0TUV0.0VUS0",
                       "0TUV0.0VUS00",
                       ".0TUV0.0VUS0",
                       ".0TUV0.0VUS0",
                       "0TUV0...0VUS0",
                       "0TUS0...0TUS0",
                       "00000...00000"],
                      ["..00000000000",
                       ".0TUVUTUVUT0.",
                       ".0TUVUTUVUS0.",
                       "0TUV0000VUS0.",
                       "0TUV0..0VUS0.",
                       ".0TUV0.0VUS0.",
                       ".0TUV0..0VUS0",
                       "..0TUV0.0VUS0",
                       "..0TUV0..0VUS0",
                       "..0TUS0..0TUS0",
                       "..00000..00000"]]}


COOLED = {"W": "Q", "Q": "P", "P": "O", "O": "N"}


def thing(rows, turn=0, lead=True):
    """One thing overboard at a quarter turn. The half that falls first burns in a shot's pink and white, so nobody takes it for a find."""
    grid = np.array([list(row.ljust(max(len(q) for q in rows), ".")) for row in rows])
    grid = np.rot90(grid, -turn).copy()
    reach = max(4, len(grid) // 2)
    for column in grid.T if lead else ():
        body = [y for y, c in enumerate(column) if c in "OPQW"]
        for y in body:
            depth = body[-1] - y
            column[y] = "V" if depth == 0 else "U" if depth == 1 else "T" if depth < reach - 1 else "S" if depth == reach - 1 else COOLED[column[y]]
    r = troupe.blank((26, 26))
    h, w = grid.shape
    INK.stamp(r, (13 - w // 2, 13 - h // 2), ["".join("A" if c == "0" else c for c in row) for row in grid])
    return r


def junk(item):
    if item in FLAPS:
        a, b = FLAPS[item]
        return [thing(rows, lead=False) for rows in (JUNK[item], a, JUNK[item], b)]
    return [thing(JUNK[item], k) for k in range(4)]


BROLLY = ["........lll........",
          ".....lllDDDlll.....",
          "...lllkDDDDDkkkl...",
          "..llkkDDDDDCCkkjj..",
          ".lkkkDDDDDCCCkjjjj.",
          "lkkkjDDDCCCCCjjjiii",
          "lAAkjAACCCAACjAAiAh"]


def descent(beat):
    """Down he comes under his umbrella, in his drawers, holding his helmet on."""
    r = troupe.blank((26, 32))
    INK.stamp(r, (3, 1), BROLLY)
    lean = beat * 2 - 1
    for y in range(8, 17):
        INK.paint(r, 12 + (lean if y > 12 else 0), y, "b")
    x = 9 + lean
    INK.stamp(r, (x, 14), HELMET[1:])
    INK.stamp(r, (x + 1, 17), FACES["call" if beat else "peer"])
    INK.stamp(r, (x, 20), ["HIIvIIIH.", "HIIvIIIHG", ".lDlDlDl.", ".DlDlDlD.", ".lDl.lDl.", ".rr..rr.."] if beat == 0 else ["HIIvIIIH.", "HIIvIIIHG", ".lDlDlDl.", ".DlDlDlD.", "lDl...lDl", "rr....rr."])
    INK.stamp(r, (x + 4 + lean, 16), ["rr"])
    INK.stamp(r, (x + (8 if beat else -1), 19 if beat else 21), ["r", "I"] if beat else ["I", "r"])
    troupe.outline(INK, r, "g")
    return r


def jobs():
    def balloon():
        times = {"watch": 450, "point": 175, "toss": [140, 400], "bare": 520}
        troupe.save("balloonist", SIZE, [(tag, sheets, times[tag.rstrip("0123456")]) for tag, sheets in frames()], INK)

    def overboard():
        troupe.save("balloonist_junk", (26, 26), [(item, junk(item), 150 if item == "trousers" else 90) for item in STOCK[1:]], INK)

    def brolly():
        troupe.save("balloonist_brolly", (26, 32), [("sink", [descent(0), descent(1)], 600)], INK)
    return {"balloonist": balloon, "balloonist_junk": overboard, "balloonist_brolly": brolly}
