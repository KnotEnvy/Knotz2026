"""THE POSTMAN: a fat old cream and blue mail plane on its round, three sacks slung along its near side like panniers, and the old man in the open cockpit:
reading his letter, appalled with his cap in the air, bolt upright at the wheel, then shaking his fist from a plane as light as a feather."""
import numpy as np

from craft import squadron as sq
from craft import troupe

INK = sq.Livery(
    [("ivory", 0, "ghijkl"), ("slate", 0, "ABCDE"), ("copper", 0, "mnopqr"), ("scarlet", 0, "RSTUV"), ("brass", 0, "uvwxyz"), ("timber", 0, "abcde"), ("steel", 0, "012345")],
    {}, ("scarlet", "brass", "timber"), {})

SIZE = (60, 46)
MID = 22
GIRTH = [(5, 1.4), (9, 3), (14, 4.8), (20, 6.6), (28, 7.8), (38, 8.3), (46, 7.8), (50, 7), (52, 5.4)]
RACKS = [(-13, 10), (13, 10), (0, 13)]


def girth(x):
    xs, ws = zip(*GIRTH)
    return float(np.interp(x, xs, ws)) if xs[0] <= x <= xs[-1] else 0


def plank(r, x0, x1, top, low, tips):
    """A wing or tailplane from above: the edge nearest the light bright, the far edge a step down, the tips in the post's blue."""
    for y in range(top, low + 1):
        end = min(y - top, low - y)
        cut = 2 if end == 0 else 1 if end == 1 else 0
        tone = "DCB" if end < tips else "lkj"
        for x in range(x0 + cut, x1 - cut + 1):
            INK.paint(r, x, y, tone[0] if x == x0 + cut else tone[2] if x >= x1 - cut - 1 else tone[1])
        if end == tips:
            for x in range(x0, x1 + 1):
                INK.paint(r, x, y, "i")


HORN = [".CCCCC.", "CCyyyCC", "CyCCCyC", "CyCyyCC", "CCyyCCC", ".CCCCC."]
PATCH = ["ijji", "jjjj", "ijji"]
COCKPIT = ["...ooooooo...",
           ".oohhhhhhhoo.",
           "oohggggggghoD",
           "ohggggggggghE",
           "ohggggggggghE",
           "ohggggggggghE",
           "ohggggggggghD",
           "ohggggggggghD",
           "nhggggggggghC",
           "nnhggggggghnC",
           ".nnhhhhhhhnn.",
           "...nnnnnnn..."]
BLADES = [list(range(11, 34)), list(range(14, 19)) + list(range(26, 31)), list(range(12, 17)) + list(range(28, 33))]


def airframe(prop=0, straps=None):
    """prop: the blades long, short or a blur at full throttle. straps: where the empty slings swing, when the sacks are gone."""
    r = troupe.blank(SIZE)
    plank(r, 25, 37, 2, 43, 5)
    plank(r, 6, 12, 12, 32, 3)
    for x in range(26, 37):
        INK.paint(r, x, 11, "j")
    INK.stamp(r, (28, 5), HORN)
    for x in range(5, 53):
        w = girth(x)
        top, low = int(round(MID - w)), int(round(MID + w))
        cowl = x >= 46
        for y in range(top, low + 1):
            t = (y - top) / max(1, low - top)
            INK.paint(r, x, y, ("E" if t < .12 else "D" if t < .5 else "C") if cowl else "l" if t < .1 else "k" if t < .62 else "j")
        for d, key in ((1, "S"), (2, "C"), (3, "B")):
            if 8 + d * 2 < x < 53 - d:
                INK.paint(r, x, low + d, "B" if cowl else key)
    for y in range(MID - 8, MID + 9):
        for x in (44, 45):
            if r.ramp[y, x] != "":
                INK.paint(r, x, y, "i" if y > MID + 3 else "j")
    INK.stamp(r, (13, MID - 3), PATCH)
    INK.stamp(r, (39, MID + 3), ["jj", "ij"])
    INK.stamp(r, (18, MID + 2), ["yx", "xw"])
    INK.stamp(r, (3, MID - 1), ["CDDDDEEEEE", "BCCCCDDDDD"])
    INK.stamp(r, (52, MID - 5), ["A.", "AA", "B1", "B2", "A3", "By", "B3", "B2", "A1", "AA", "A."])
    for y in BLADES[prop]:
        INK.paint(r, 55, y, "2" if prop == 0 and y in (11, 12, 32, 33) else "3" if prop == 0 else "4")
    troupe.outline(INK, r, "g")
    for (dx, dy), swing in zip(RACKS, straps or ()):
        x, y = 30 + dx, 23 + dy - 5
        for i in range(5):
            INK.paint(r, x + (swing * i) // 2, y + i, "c" if i < 4 else "g")
    INK.stamp(r, (23, MID - 7), COCKPIT)
    return r


CAP = [".BBBBB.", "BCCDCCB", "BBCyCBB", "gAAAAAg"]
BALD = [".qrrrq.", "lrrrrrl"]
FACES = {
    "read": (0, ["qrrrrrq", "rrgrrgq", "rrrqqrq", "qlllllq", ".qrrrq."]),
    "blink": (0, ["qrrrrrq", "rqqrqqq", "rrrqqrq", "qlllllq", ".qrrrq."]),
    "aghast": (0, ["qllrllq", "qlgrglq", "rrrqrrr", "qlllllq", ".qgggq.", "..qrq.."]),
    "back": (-1, [".llrllrq", ".glrglqq", "rqrrrrrq", "llllllqq", "..gggqq."]),
    "grim": (0, ["qrrrrrr", "qqrgrrg", "qrrrrqr", "lllllll", ".qrrrq."]),
    "shout": (0, ["grrrrrg", "rgrrrgq", "rrqqrrq", "lllllll", "qgggggq", ".qrrrq."]),
}


def man(r, face, x=27, y=MID - 5, cap=0, tilt=0):
    """His bust in the cockpit. cap: how far the cap has jumped off his head."""
    INK.stamp(r, (x - 1, y + 9), [".CDDDDDC.", "CCDyDDCCB"])
    dx, rows = FACES[face]
    INK.stamp(r, (x + dx, y + 4), rows)
    if cap:
        INK.stamp(r, (x, y + 2), BALD)
    INK.stamp(r, (x + tilt, y - cap), CAP)


def scarf(r, x, y, beat, long=5):
    for i in range(long):
        INK.paint(r, x - i, y + ((0, 1, 1, 0, -1, -1, 0, 1)[(i + beat * 2) % 8] if i > 1 else 0), "T" if i % 3 else "S")


LETTER = ["lllll.", "lCClll", "llllll", "lCCCll", "llllll", ".lCCll"]
SHEETS = [[".ll..", "llCll", ".lllC", "..ll."], ["..l", ".lC", "ll."], ["l..", "Cl.", ".ll"]]
ARM = ["rr", "rq", "DC", "DC", "CB"]


def reading(beat):
    r = airframe(beat % 2)
    man(r, "blink" if beat == 3 else "read", y=MID - 5 + (beat == 3))
    scarf(r, 26, MID + 3, beat)
    INK.stamp(r, (35, MID - 1 - (beat == 2)), LETTER)
    INK.stamp(r, (34, MID + 3), ["rr", "qr"])
    return r


def appalled(beat):
    """The jolt with both arms thrown up and the cap in the air, then the long look back along the tail."""
    r = airframe(beat % 2)
    if beat == 0:
        man(r, "aghast", cap=5)
        INK.stamp(r, (24, MID - 8), ARM)
        INK.stamp(r, (34, MID - 8), troupe.flipped(ARM))
    else:
        man(r, "back", cap=3 - beat, tilt=-1)
        INK.stamp(r, (23, MID - 1), ["rr.", "qrC", ".CC"])
    INK.stamp(r, (39 + beat * 2, MID - 9 - beat * 2), SHEETS[beat])
    scarf(r, 26, MID + 3, beat)
    return r


def hurrying(beat):
    r = airframe(2 - beat, straps=(0, 0, beat * 2 - 1))
    man(r, "grim", y=MID - 8 + beat)
    INK.stamp(r, (26, MID + 3 + beat), ["CDDDDDDCB"])
    scarf(r, 26, MID + beat, beat, 9)
    INK.stamp(r, (34, MID - 1 + beat), ["DDrr", "CCqr"])
    INK.stamp(r, (38, MID - 2 + beat), ["o", "n", "n", "n"])
    return r


def leaving(beat):
    r = airframe(beat % 2, straps=(1 - beat * 2, beat * 2 - 1, 1 - beat * 2))
    man(r, "shout", y=MID - 5)
    scarf(r, 26, MID + 3, beat, 6)
    INK.stamp(r, (35 + beat, MID - 12 + beat), [".rr.", "rrrr", "qrrq", ".DC.", ".DC.", ".DC.", ".CB."][: 7 - beat])
    return r


def frames():
    return [("round", [reading(k) for k in range(4)]), ("aghast", [appalled(k) for k in range(3)]), ("hurry", [hurrying(k) for k in range(2)]), ("away", [leaving(k) for k in range(2)])]


HUNG = ["....gggggg....",
        "...gleeedcg...",
        "....gdecbg....",
        "....gACCAg....",
        "...gdeeddcg...",
        "..gdeeeedccg..",
        ".gdeellleddcg.",
        ".gdeelCCledcg.",
        ".gdeelllTddcg.",
        ".gddeeeddccbg.",
        ".gcdddddccbbg.",
        "..gccdccbbbg..",
        "...gbbbbbag...",
        "....gggggg...."]
TORN = [["....gggg......",
         "..ggdeedg.....",
         ".gdeeeddcg.l..",
         ".gdeelledcg...",
         ".gdelCCeddg.ll",
         ".gddlllTdcg.lC",
         "..gcdddccbg...",
         "..gbgccgbg..l.",
         "...g.gg.g.....",
         "......l......."],
        ["..............",
         "....ggggg..l..",
         "..ggddeecg....",
         ".gbcddeeedg...",
         "gggccdelledg..",
         ".l.gcdlCCedg..",
         "...gbcllTdg.ll",
         ".ll.gbcddcg.Cl",
         ".lC..gggbg....",
         "........g....."],
        ["..l...........",
         ".....l..g.g...",
         "..ll..gbgccg..",
         "..Cl.gbccdddg.",
         "....gcdTlledg.",
         "....gddCClleg.",
         ".l..gcdelleeg.",
         ".....gcdeeddg.",
         "......gdeegg..",
         ".......ggg...."]]
LETTERS = [["...........",
            ".xyyyyyyyx.",
            ".ylkkllkly.",
            ".yllkTTkly.",
            ".ylllTTlly.",
            ".yllllllCy.",
            ".xyyyyyyyx.",
            "..........."],
           ["......xx...",
            "....xylly..",
            "..xylllkly.",
            ".yllTTlky..",
            ".ylklTTly..",
            "..yllllCx..",
            "...ylyyx...",
            "....xx....."],
           ["...........",
            "...........",
            "...xyyyyx..",
            ".xyllllly..",
            "..yllllyx..",
            "..xyyyx....",
            "...........",
            "..........."],
           ["...xx......",
            "..yllyx....",
            ".ylCCllyx..",
            "..ylllCCly.",
            "..yllCCClly",
            "..xyllllyx.",
            "....xylyx..",
            "......xx..."]]


def sheet(size, rows, dx=0, dy=0):
    r = troupe.blank(size)
    INK.stamp(r, (dx, dy), rows)
    return r


def posed():
    """For looking at only: every pose with the sacks it still carries."""
    out = []
    for tag, sheets in frames():
        for r in sheets:
            for dx, dy in RACKS[: {"round": 3, "aghast": 2, "hurry": 1}.get(tag, 0)]:
                troupe.over(r, sheet((14, 14), HUNG), 30 + dx - 7, 23 + dy - 7)
            out.append(r)
    return out


def jobs():
    def plane():
        round_, aghast, hurry, away = (sheets for _, sheets in frames())
        troupe.save("postman", SIZE, [("round", round_, [260, 260, 260, 180]), ("aghast", aghast, [200, 250, 250]), ("hurry", hurry, 90), ("away", away, 110)], INK)

    def sack():
        troupe.save("postman_sack", (14, 14), [("hung", [sheet((14, 14), HUNG), sheet((14, 14), HUNG[:5] + [row[1:] + "." for row in HUNG[5:13]] + HUNG[13:])], 320), ("torn", [sheet((14, 14), rows, 0, 2) for rows in TORN], 110)], INK)

    def letter():
        troupe.save("postman_letter", (12, 12), [("fall", [sheet((12, 12), rows, 0, 2) for rows in LETTERS], 120)], INK)
    return {"postman": plane, "postman_sack": sack, "postman_letter": letter}
