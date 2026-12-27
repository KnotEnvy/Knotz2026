"""THE HERMIT: a soft coral lodger of the orbit's wreckage, drawn bare, and the three pieces of wreck it moves into: a white fuel tank,
a cream dish and a length of gold foil panel, each whole and holed."""
import numpy as np

import forge

from craft import squadron as sq

INK = sq.Livery(
    [("chrome", 0, "012345"), ("oxblood", 0, "abcdef"), ("ivory", 0, "ghijkl"), ("amber", 0, "MNOPQ")],
    {"chrome": (4, 2, 3)},
    ("chrome", "aurora", "nebula"),
    {"chrome": (1, 2, 3, 4, 5, 5)})

BODY = (15, 13)
SHELL = (25, 25)

CARAPACE = ["..0000000..",
            ".0effffed0.",
            "0effffeeed0",
            "0efffeeeed0",
            "0eeeeeeedc0",
            "0deeeeeddc0",
            "0cdl0dl0dc0",
            ".0cdddddc0.",
            "..00ccc00..",
            "....000...."]
STARING = ["0el0eel0ec0", "0dl0ddl0dc0"]
SPREAD, MID, DRAWN = [(1, 4), (0, 3), (1, 8), (0, 9)], [(1, 5), (0, 4), (1, 7), (0, 8)], [(1, 5), (0, 6), (1, 7), (0, 6)]
LEGS = [(SPREAD, DRAWN), (MID, MID), (DRAWN, SPREAD), (MID, MID)]
CLAW = ["0k0", "kl0", "0k0"]
RAISED = ["l0l", "kl0", "0j0"]
BALL = [["..000..", ".0efl0.", "0efedc0", "0deddc0", "0cddcb0", ".0ccb0.", "..000.."],
        ["..000..", ".0cde0.", "0cdefl0", "0bdeed0", "0bcddc0", ".0bcc0.", "..000.."],
        ["..000..", ".0bcc0.", "0bcddc0", "0cddee0", "0cdefe0", ".0leed0", "..000.."],
        ["..000..", ".0ccb0.", "0cddcb0", "0deddb0", "lfeedc0", ".0edc0.", "..000.."]]


def blank(size):
    w, h = size
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.zeros((h, w)), np.full((h, w), "", object))


def bare(legs, claws=CLAW, lift=0, stare=False):
    r = blank(BODY)
    left, right = LEGS[legs]
    for x, y in left + [(14 - x, y) for x, y in right]:
        INK.paint(r, x, y, "d")
    INK.stamp(r, (2, 1 + lift), CARAPACE)
    if stare:
        INK.stamp(r, (2, 6 + lift), STARING)
    if claws is RAISED:
        INK.stamp(r, (0, 0), claws)
        INK.stamp(r, (12, 0), [row[::-1] for row in claws])
    else:
        INK.stamp(r, (1, 9 + lift), claws)
        INK.stamp(r, (11, 9 + lift), [row[::-1] for row in claws])
    return r


def curled(k):
    r = blank(BODY)
    INK.stamp(r, (4, 3), BALL[k])
    return r


def lodger():
    """Four strides, two starts with the claws thrown up, four turns of the curled tumble."""
    return [bare(0), bare(1, lift=1), bare(2), bare(3, lift=1), bare(0, RAISED, stare=True), bare(2, RAISED, 1, True)] + [curled(k) for k in range(4)]


TANK = ["....0000000....",
        "..00llllkkj00..",
        ".0kllllkkkjih0.",
        ".0llllkkkjjih0.",
        ".0llkkkkjjjih0.",
        ".0QPPOOOONNNM0.",
        ".0llkkkkjjjih0.",
        ".0lkkkkjjjiih0.",
        ".0lkkkjjjjiih0.",
        ".0kkkkjjjiiih0.",
        ".0kkkjjjjiihh0.",
        ".0PPOOOONNNMM0.",
        ".0kkjjjjiiihh0.",
        ".0kjjjjiiiihh0.",
        ".0jjjjiiiihhh0.",
        ".0jjih000hihh0.",
        ".0ji0000000hh0.",
        "..00.......00.."]
DISH = ["......0000000......",
        "....00kkkkkjj00....",
        "...0kllkjjjjjji0...",
        "..0klkjiiiiiijji0..",
        ".0klkjiihhhhiijki0.",
        ".0kljiihhhhhhiikj0.",
        "0kljiihhh0hhhiijkj0",
        "0kkjiihh0h0hhiijkk0",
        "0jkjiihhh0hhhijkkk0",
        "0jkjiihhhhhhhijklk0",
        "0jjjiiihhhhhijkklk0",
        ".0jjjiiihhhijkkll0.",
        ".0ijjjjiiiijkkllk0.",
        "..0ijjjjjjkklllk0..",
        "...0iijjkkllllk0...",
        "....00jjkkllk00....",
        "......0000000......"]
FEED = [(9, 7, "P"), (9, 6, "O"), (9, 8, "N"), (10, 7, "N"), (8, 7, "Q"), (6, 4, "j"), (7, 5, "j"), (8, 6, "k"), (12, 4, "i"), (11, 5, "i"), (10, 6, "j"),
        (9, 9, "i"), (9, 10, "i"), (9, 11, "j"), (9, 12, "j")]
CELLS = {"A": ["QPPOO", "PPOOO", "POOON", "OOONN"], "B": ["PPOOO", "POOON", "OOONN", "OONNN"], "C": ["OOONN", "OONNN", "ONNNM", "NNNMM"],
         "X": ["N00MM", "00M0M", "M000M", "MM0MM"]}
PANEL = ["AAB", "BCC"]
HOLES = {"tank": [(4, 3, "0"), (5, 4, "0"), (5, 5, "h"), (6, 6, "0"), (6, 7, "0"), (5, 8, "0"), (7, 8, "h"), (8, 9, "0"), (9, 9, "0"), (10, 10, "0"), (11, 12, "0"), (12, 13, "0"),
                  (3, 12, "0"), (4, 13, "0"), (5, 13, "h"), (2, 13, "-"), (1, 13, "-"), (1, 12, "-"), (2, 12, "0"), (6, 5, "Q")],
         "dish": [(3, 3, "-"), (4, 2, "-"), (5, 2, "-"), (4, 3, "0"), (5, 3, "0"), (3, 4, "0"), (6, 3, "0"), (6, 4, "0"), (7, 5, "0"), (7, 6, "h"), (5, 5, "0"),
                  (13, 10, "0"), (14, 11, "0"), (14, 12, "0"), (15, 13, "0"), (13, 11, "h"), (12, 12, "0"), (11, 13, "0"), (8, 4, "Q")],
         "panel": [(5, 2, "0"), (6, 3, "0"), (6, 4, "0"), (7, 5, "0"), (8, 6, "0"), (8, 7, "h"), (9, 8, "0"), (10, 9, "0"), (4, 8, "0"), (5, 9, "0"), (5, 10, "0"),
                   (19, 0, "-"), (20, 0, "-"), (20, 1, "-"), (19, 1, "0"), (18, 1, "0"), (20, 2, "0"), (19, 2, "h"), (7, 4, "Q")]}


def tank():
    r = blank(SHELL)
    INK.stamp(r, (5, 3), TANK)
    return r, (5, 3)


def dish():
    r = blank(SHELL)
    INK.stamp(r, (3, 2), DISH)
    for x, y, key in FEED:
        INK.paint(r, x + 3, y + 2, key)
    return r, (3, 2)


def panel():
    r = blank(SHELL)
    at = (2, 5)
    INK.stamp(r, at, ["0" * 21] + ["0" + "j" * 19 + "0"] * 11 + ["0" * 21])
    for row, line in enumerate(PANEL):
        for col, cell in enumerate(line):
            INK.stamp(r, (at[0] + 2 + col * 6, at[1] + 2 + row * 5), CELLS[cell])
    for y in range(1, 12):
        INK.paint(r, at[0] + 19, at[1] + y, "i")
    for x in range(1, 20):
        INK.paint(r, at[0] + x, at[1] + 11, "i")
        INK.paint(r, at[0] + x, at[1] + 1, "l")
    return r, at


KINDS = {"tank": tank, "dish": dish, "panel": panel}


def wreck():
    """Each piece whole, then holed."""
    out = []
    for kind, draw in KINDS.items():
        out.append(draw()[0])
        r, (x0, y0) = draw()
        for x, y, key in HOLES[kind]:
            INK.paint(r, x + x0, y + y0, key)
        if kind == "panel":
            INK.stamp(r, (x0 + 14, y0 + 7), CELLS["X"])
        out.append(r)
    return out


def jobs():
    import aseio
    from palette import ART

    def body():
        aseio.write(ART / "enemies/mirror_hermit.aseprite", BODY, [("hull", [r.image() for r in lodger()])], [90] * 4 + [110] * 2 + [70] * 4,
                    [("run", 0, 3), ("start", 4, 5), ("curl", 6, 9)], [("pivot", [(0, 7, 6)])], INK.colours)

    def shells():
        aseio.write(ART / "enemies/mirror_husk.aseprite", SHELL, [("hull", [r.image() for r in wreck()])], [200] * 6,
                    [(kind, 2 * k, 2 * k + 1) for k, kind in enumerate(KINDS)], [("pivot", [(0, 12, 12)])], INK.colours)
    return {"mirror_hermit": body, "mirror_husk": shells}
