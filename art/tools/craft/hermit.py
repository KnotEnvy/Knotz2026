"""THE HERMIT: a coral lodger of the orbit's wreckage with a soft pink tail he would rather nobody saw, and the three pieces of wreck he lives in:
a white fuel tank, a cream dish on its motor house and a folded gold foil panel, each with a dark way in at its foot, whole and holed."""
import numpy as np

import forge

from craft import squadron as sq

INK = sq.Livery(
    [("chrome", 0, "012345"), ("oxblood", 0, "abcdef"), ("ivory", 0, "ghijkl"), ("amber", 0, "MNOPQ"), ("flush", 0, "tuvwx")],
    {"chrome": (4, 2, 3)},
    ("chrome", "aurora", "nebula", "flush"),
    {"chrome": (1, 2, 3, 4, 5, 5)})

BODY = (25, 21)
SHELL = (33, 33)

BACK = ["......0000000......",
        "....00effffed00....",
        "...0efffffeeedc0...",
        "...0efffeeeeedc0...",
        "...0eeeeeeeeddc0...",
        "...0deeeeeedddc0...",
        "...0deeeeedddcc0..."]
EYES = ["...0llllddllllc0...",
        "...0ll0lddl0llc0...",
        "...0ll0lddl0ll0....",
        "....0kk0000kk0.....",
        ".....00....00......"]
TAIL = [["..00000..", ".0lkkxx0.", "0lkxxxww0", "0kxwwxxw0", "0xxxxwwv0", ".0wxwwv0.", "..0wvv0.."],
        [".00000...", "0lkkxx0..", "0kxxxwx0.", "0xxwwxww0", "0wxxxxwv0", ".0wwxwv0.", "..0wvv0.."],
        ["...00000.", "..0lkkxx0", ".0lkxxxw0", "0lxwwxxw0", "0kxxxwwv0", ".0wxwwv0.", "..0wvv0.."]]
CLAW = [".000..",
        "0eed0.",
        "0ffed0",
        "0feed0",
        "0l00k0",
        "0k00j0",
        ".0..0."]
SHADED = str.maketrans("fedlkj", "edckji")
STRIDE = [[[(5, 6), (4, 5), (3, 4), (2, 4)], [(5, 8), (4, 8), (3, 7), (2, 7)], [(5, 10), (4, 10), (3, 11)]],
          [[(5, 6), (4, 5), (3, 5), (2, 6)], [(5, 8), (4, 8), (3, 8), (2, 9)], [(5, 10), (4, 11), (3, 12)]],
          [[(5, 6), (4, 6), (3, 7), (2, 8)], [(5, 8), (4, 7), (3, 6), (2, 6)], [(5, 10), (4, 9), (3, 9)]]]


def blank(size):
    w, h = size
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.zeros((h, w)), np.full((h, w), "", object))


def claws(r, y, up=False, out=0):
    rows = CLAW[::-1] if up else CLAW
    INK.stamp(r, (2 - out, y), rows)
    INK.stamp(r, (17 + out, y), [row[::-1].translate(SHADED) for row in rows])


def bare(left, right, tail, lift=0):
    r = blank(BODY)
    for x, y in sum(STRIDE[left], []):
        INK.paint(r, x, y + 1 + lift, "d")
    for x, y in sum(STRIDE[right], []):
        INK.paint(r, 24 - x, y + 1 + lift, "c")
    INK.stamp(r, (7, lift), TAIL[tail])
    INK.stamp(r, (3, 5 + lift), BACK)
    INK.stamp(r, (3, 12 + lift), EYES)
    return r


def running(left, right, tail, lift):
    r = bare(left, right, tail, lift)
    claws(r, 12 + lift)
    return r


def startled(tail, legs):
    r = bare(legs, legs, tail, 4)
    claws(r, 2, up=True, out=1)
    return r


BALL = ["...00000...",
        ".00eeffd00.",
        ".0efffeed0.",
        "0eeffeeedd0",
        "0efeeeeddc0",
        "0eeeeedddc0",
        "0deeedddcc0",
        "0ddddddccb0",
        ".0dddcccb0.",
        ".00cccbb00.",
        "...00000..."]
TUCK = [((2, 1), ["0kkx0", "0kxxw0", ".0xw0"]), ((5, 2), ["0kx0", "0kxw0", "0xxw0", ".0w0"]), ((3, 6), [".0kx0.", "0kxxw0", ".0xw0"]), ((1, 3), ["0kx0", "0xxw0", "0xww0", ".0w0"])]
NIP = [((7, 6), ["0ll", "0kj"]), ((2, 6), ["ll0", "kj0"]), ((2, 2), ["ll0", "kj0"]), ((7, 2), ["0ll", "0kj"])]
def curled(k):
    r = blank(BODY)
    INK.stamp(r, (7, 5), BALL)
    for (x, y), rows in (TUCK[k], NIP[k]):
        INK.stamp(r, (7 + x, 5 + y), rows)
    return r


def lodger():
    """Four strides, two starts with the claws thrown up, four turns of the curled tumble."""
    return ([running(0, 2, 0, 0), running(1, 1, 1, 1), running(2, 0, 0, 0), running(1, 1, 2, 1)] + [startled(1, 0), startled(2, 2)] + [curled(k) for k in range(4)])


DEN = [["kkk...kkk", "k0k...k0k"], [".........", "hih...hih"]]
SILL = ["ed0..........0dc",
        "l0k.llll.llll.k0j",
        "k0j.ll0l.l0ll.j0i"]
LINTEL = ["....0cccccccbb0....", "...0ddddddddccc0..."]


def lodging():
    """What shows of him at the way in: eyes in the dark and a blink, eyes and claws at the sill, then leaning right out, looking at you, left and right."""
    out = []
    for at, rows in [((8, 9), DEN[0]), ((8, 9), DEN[1]), ((4, 9), SILL)]:
        r = blank(BODY)
        INK.stamp(r, at, rows)
        out.append(r)
    for look in (None, "l0ll", "ll0l"):
        r = blank(BODY)
        INK.stamp(r, (3, 8), LINTEL + BACK[-1:] + EYES)
        for x in (7, 13) if look else ():
            INK.stamp(r, (x, 12), [look, look])
        claws(r, 10, out=1)
        out.append(r)
    return out


TANK = ["......00000......",
        ".....0PPOON0.....",
        "....000000000....",
        "..00kllkkkjjh00..",
        ".0kkllkkkjjjiih0.",
        "0kklllkkkjjjiihh0",
        "0kllllkkkjjjjiih0",
        "0QQPPPPOOOOONNNM0",
        "0PPPOOOOOONNNNMM0",
        "0kllllkkkjjjjiih0",
        "0kllllkkkjjjjiih0",
        "0kllllkkkjjjjiih0",
        "0kllllkkkjjjjiih0",
        "0kklllkkkjjjjiih0",
        "0kklllkkkjjjiiih0",
        "0kklllkkjjjjiiih0",
        "0kkllkkkjjjjiihh0",
        "0PPPOOOOOONNNNMM0",
        "0kkkkkkkjjjjiihh0",
        "0jllkkkkkkjjjjih0",
        "0kj00000000000ih0",
        "0jj00000000000ih0",
        "0jj00000000000hh0",
        ".0jj000000000hh0.",
        "..0000.....0000.."]
HOUSE = ["0lkkkkkjjjjjjih0",
         "0kjjjjjjjjiiihh0",
         "0kj0000000000hh0",
         "0jj0000000000hh0",
         "0jj0000000000hh0",
         "0ii0000000000hh0",
         ".000........000."]
HOLE = [".00..", "000g.", "00000", ".g000", "..00."]
SHEEN = ["QQPPPPPPOOOOOOPPPPOOOOOOONNNN", "QPPPPPPOOOOOOPPPPOOOOOOONNNNN", "PPPPPPOOOOOOPPPPOOOOOOONNNNNN", "PPPPPOOOOOOPPPPOOOOOOONNNNNNN", "PPPPOOOOOOPPPPOOOOOOONNNNNNNN"]
FOLD = str.maketrans("QPONM", "PONMM")
FEED = ["..l..", ".lkj.", "lklji", ".kji.", "..i.."]


def tank():
    r = blank(SHELL)
    INK.stamp(r, (8, 3), TANK)
    return r


def dish():
    r = blank(SHELL)
    INK.stamp(r, (8, 23), HOUSE)
    c = (16, 13)
    INK.disc(r, c, 12.4, lambda t, d: "0")
    INK.disc(r, c, 11.4, lambda t, d: "l" if t > .4 else "k" if t > -.2 else "j" if t > -.75 else "i")
    INK.disc(r, c, 8.6, lambda t, d: "N" if t > .45 else "O" if t > -.45 else "P")
    INK.disc(r, (17, 14), 6.0, lambda t, d: "N" if t > .1 else "O" if t > -.7 else "P")
    INK.disc(r, (16.5, 13.5), 3.4, lambda t, d: "M" if t > -.3 else "N")
    for a, b, key in (((8, 7), (14, 11), "k"), ((24, 7), (18, 11), "j"), ((16, 22), (16, 16), "k")):
        INK.run(r, a, b, key)
    INK.stamp(r, (14, 11), FEED)
    return r


def panel():
    r = blank(SHELL)
    INK.stamp(r, (1, 6), ["0" * 31] + ["0" + "k" * 29 + "0"] * 13 + ["0" * 31])
    INK.stamp(r, (2, 7), ["l" * 29])
    INK.stamp(r, (2, 8), SHEEN)
    INK.stamp(r, (2, 13), ["l" * 12 + "k" * 17])
    INK.stamp(r, (2, 14), [row.translate(FOLD) for row in SHEEN])
    for x in (9, 16, 23):
        for y in range(8, 19):
            if y != 13:
                INK.paint(r, x, y, "M" if y > 13 else "N")
    INK.stamp(r, (2, 19), ["j" * 14 + "i" * 15])
    INK.stamp(r, (3, 21), ["0hg" + "0" * 21 + "gh0", "0h" + "0" * 23 + "h0", ".0" + "0" * 23 + "0.", "..0000" + "0" * 15 + "0000.."])
    return r


KINDS = {"tank": tank, "dish": dish, "panel": panel}
HOLES = {"tank": [(11, 12, ["-0..", "000.", ".000", "0Q00", "00h0", ".0.0"]), (17, 6, ["0..", ".0.", ".00", "..0"]), (9, 21, ["0.", ".0"])],
         "dish": [(7, 3, ["---0", "--0h", "-00.", "0h.."]), (20, 15, ["00..", "0Q0.", ".000", "..00"])],
         "panel": [(11, 8, HOLE), (24, 14, HOLE), (28, 6, ["----", ".0--", "..0-", "...0"])]}


def wreck():
    """Each piece whole, then holed."""
    out = []
    for kind, draw in KINDS.items():
        out.append(draw())
        r = draw()
        for x, y, rows in HOLES[kind]:
            INK.stamp(r, (x, y), rows)
        out.append(r)
    return out


def jobs():
    import aseio
    from palette import ART

    def body():
        frames = lodger() + lodging()
        aseio.write(ART / "enemies/mirror_hermit.aseprite", BODY, [("hull", [r.image() for r in frames])], [90] * 4 + [110] * 2 + [70] * 4 + [1400, 120] + [60, 400, 400, 400],
                    [("run", 0, 3), ("start", 4, 5), ("curl", 6, 9), ("den", 10, 11), ("sill", 12, 12), ("look", 13, 15)], [("pivot", [(0, 12, 10)])], INK.colours)

    def shells():
        aseio.write(ART / "enemies/mirror_husk.aseprite", SHELL, [("hull", [r.image() for r in wreck()])], [200] * 6,
                    [(kind, 2 * k, 2 * k + 1) for k, kind in enumerate(KINDS)], [("pivot", [(0, 16, 16)])], INK.colours)
    return {"mirror_hermit": body, "mirror_husk": shells}
