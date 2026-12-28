"""THE SLEEPERS: bats of black iron with bone faces, hanging head down from an iron line in their folded wings.
Asleep and breathing, the yawn that opens one lamp eye and then both, the tumble out wings first, the daze after a bump, the glare,
and sixteen headings of the hunt with the wings up and down. One of them blows a bubble as it snores."""
import numpy as np

import forge
from forge import Model, SPINE

from craft import navy, squadron as sq
from craft import troupe

INK = sq.CROWN
SIZE = (34, 30)
CENTRE = (17, 15)

FEET = ["..d..d..",
        ".dd..dd.",
        ".d3..3d.",
        "..3223.."]
CLOAK = [["...432221...",
          "..44322211..",
          ".4433222110.",
          ".4332e22110.",
          "443322221110",
          "433322d21110",
          "43332d221100",
          "4333d2221100",
          "433d22221100",
          "43d322221100",
          "4d3322211100",
          ".43322211100",
          ".4332221110.",
          "..43222110.."],
         ["...432221...",
          "..44322211..",
          ".4433222110.",
          "44332e221110",
          "4433222211100",
          "4333322d211100",
          "433332d2211100",
          "43333d22211100",
          "4333d222211100",
          "433d3222211100",
          "43d33222111100",
          "4d3322221110.",
          ".4332221110.",
          "..43222110.."]]
EARS = ["e4eeeeeed44d",
        "e44e....d44d",
        "e4e......d4d",
        ".e........d."]
HEADS = {
    "asleep": ["..eeeeeeee..",
               ".effffffffd.",
               ".efff00fffd.",
               "effffbbffffd",
               "ef00ffff00fd",
               "efffffffffed",
               "eeffffffeedd"],
    "stir": ["..eeeeeeee..",
             ".effffffffd.",
             ".eff0000ffd.",
             "effffbbffffd",
             "e0f0ffff0f0d",
             "ef0ffffff0ed",
             "eeffffffeedd"],
    "peep": ["..eeeeeeee..",
             ".eff0000ffd.",
             ".eff0000ffd.",
             "effffbbffffd",
             "eXYfffff00fd",
             "eWXfffffffed",
             "eeffffffeedd"],
    "yawn": ["..eeeeeeee..",
             ".ef0f00f0fd.",
             ".ef000000fd.",
             "eff000000ffd",
             "eXYffbbfXYfd",
             "eWXfffffWXed",
             "eeffffffeedd"],
}


def hanging(head, breath=0, elbows=0, dx=0):
    """Feet on the line, the wings wrapped round like a cloak, the head lowest with its ears pointing at the sea."""
    r = troupe.blank(SIZE)
    INK.stamp(r, (13 + dx, 1), FEET)
    rows = CLOAK[breath]
    INK.stamp(r, (11 + dx, 5), rows)
    for side in range(elbows):
        INK.stamp(r, (8 + dx - side, 8 + side), ["44", "43", ".4"])
        INK.stamp(r, (23 + dx + side, 8 + side), ["21", "11", "0."])
    rows = HEADS[head] + EARS
    INK.stamp(r, (11 + dx, 18 + breath), rows)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in "VWXY":
                INK.paint(r, 11 + dx + x, 18 + breath + y, ch, "glow")
    return r


WING = {"up": ["4.........",
               "44........",
               "434.......",
               "4334......",
               "43334.....",
               "433334....",
               "4333334...",
               "43333334.4",
               "433.333344",
               "43...3333.",
               "4.....33..",
               "......3..."],
        "out": ["..........",
                "..........",
                "...44.....",
                "..43344...",
                ".433333444",
                "4333333334",
                "433333333.",
                "43.33333..",
                "4...333...",
                ".....3....",
                "..........",
                ".........."],
        "down": ["..........",
                 "..........",
                 "..........",
                 ".......444",
                 ".....4433.",
                 "...443333.",
                 "..4333333.",
                 ".43333333.",
                 ".4333.333.",
                 "433....33.",
                 "43......3.",
                 "4........."]}
SHADED = str.maketrans("432", "321")
BUST = ["e..........e",
        "e4........4d",
        "e44eeeeee44d",
        "eeffffffffed",
        ".effffffffd.",
        ".effffffffd.",
        ".effffffffd.",
        ".effffffffd.",
        "..eeeeeeed..",
        "...322221...",
        "..43222211..",
        "..43222211..",
        "...3222110..",
        "....d..d...."]
LOOKS = {
    "wide": ["XYffffXY", "WXffffWX", "fffbbfff", "ff0000ff"],
    "drowsy": ["00ffff00", "WXffffWX", "fffbbfff", "fff00fff"],
    "dizzy": [["0Yffff0Y", "W0ffffW0", "fffbbfff", "f0f00f0f"], ["Y0ffffY0", "0WffffoW"[:6] + "0W", "fffbbfff", "ff0ff0ff"], ["0YffffY0", "W0ffff0W", "fffbbfff", "f0f00f0f"]],
    "glare": ["0ffffff0", "P0ffff0P", "QPfbbfPQ", "f0f00f0f"],
}
STARS = [[(-9, -3), (2, -7), (10, -2)], [(-6, -6), (7, -6), (11, 1)], [(-10, 0), (-2, -7), (9, -5)]]


def awake(wings, look, dx=0, dy=0, stars=None):
    """Right way up at last: ears, bone face, a small iron body and both wings out."""
    r = troupe.blank(SIZE)
    x, y = 11 + dx, 6 + dy
    rows = WING[wings]
    INK.stamp(r, (x - 8, y + 2), rows)
    INK.stamp(r, (x + 10, y + 2), [row[::-1].translate(SHADED) for row in rows])
    INK.stamp(r, (x, y), BUST)
    face = look if isinstance(look, list) else LOOKS[look]
    INK.stamp(r, (x + 2, y + 4), face)
    for j, row in enumerate(face):
        for i, ch in enumerate(row):
            if ch in "VWXYPQR":
                INK.paint(r, x + 2 + i, y + 4 + j, ch, "glow")
    for sx, sy in stars or ():
        INK.stamp(r, (17 + dx + sx - 1, 5 + dy + sy), [".Q.", "QRQ", ".Q."], layer="glow")
    return r


def turned(r, quarter):
    """A frame on its side or its head, for the fall."""
    out = troupe.blank(SIZE)
    h, w = r.ramp.shape
    for y, x in zip(*np.nonzero(r.ramp != "")):
        dx, dy = x - CENTRE[0], y - CENTRE[1]
        for _ in range(quarter):
            dx, dy = -dy, dx
        nx, ny = CENTRE[0] + dx, CENTRE[1] + dy
        if 0 <= nx < w and 0 <= ny < h:
            out.ramp[ny, nx], out.level[ny, nx], out.layer[ny, nx] = r.ramp[y, x], r.level[y, x], r.layer[y, x]
    return out


def model(flap=1):
    """The hunt from above: wings up (1) or down (-1)."""
    m = Model()
    reach, lift = (13.0, 3.4) if flap > 0 else (14.6, -1.2)
    m.wing([(1.6, -4.4, 4.6, 1.6, 1.2), (reach * .55, -6.4, 3.4, 1.6 + lift * .6, .8), (reach, -2.6, .8, 1.6 + lift, .4)], "iron", "wing", crest=.3, base=2.8, gain=4.4)
    for x in (reach * .3, reach * .62):
        m.cut([(x - 1.9, 6), (x, 2.2 - x * .16), (x + 1.9, 6)], "wingR")
        m.cut([(-x - 1.9, 6), (-x, 2.2 - x * .16), (-x + 1.9, 6)], "wingL")
    m.paint([(1.4, -4.4), (reach * .55, -6.6), (reach, -2.8), (reach, -1.8), (reach * .55, -5.2), (1.4, -3)], "ashlar", "wingR", "wingL", shift=1.6, mirror=True)
    m.loft([(-5.0, 0, 1.0, 2.2, 2.6), (0, 0, 1.0, 3.0, 3.2), (5.6, 0, 1.2, 1.6, 2.0), (8.0, 0, 1.4, .6, .8)], "iron", "body", profile=SPINE, base=2.6, gain=4.2)
    m.loft([(-10.4, 0, 1.4, 1.4, 1.8), (-8.0, 0, 1.2, 3.3, 3.2), (-4.6, 0, 1.2, 2.9, 3.0)], "ashlar", "head", profile=SPINE, base=3.2, gain=4.2)
    for s in (1, -1):
        m.face([(1.2 * s, -9.4, 3.4), (3.4 * s, -13.4, 5.4), (3.8 * s, -8.0, 3.2)], "ashlar", "ear", base=3.4, gain=3.4)
    return m


EYE = ["Q"]


def finish(r, k):
    navy.trim(r, keep=("ashlar",))
    for s in (1, -1):
        x, y = sq.project((1.6 * s, -9.0, 4.0), k * 22.5, CENTRE)
        INK.stamp(r, (x, y), EYE, layer="glow")


def hunt(flap):
    return sq.headings(INK, lambda: model(flap), SIZE, CENTRE, after=finish, banks=(0,))


def frames():
    return [("asleep", [hanging("asleep"), hanging("asleep", 1)], 900),
            ("yawn", [hanging("stir", dx=-1), hanging("peep", 0, 1), hanging("yawn", 0, 2)], 320),
            ("tumble", [turned(awake("up", "wide"), 2), turned(awake("out", "wide"), 3), awake("up", "drowsy"), awake("down", "drowsy", dy=1)], 262),
            ("daze", [awake("out", LOOKS["dizzy"][k], dx=k % 2 * 2 - 1, stars=STARS[k]) for k in range(3)], 150),
            ("glare", [awake("up", "glare")], 300),
            ("dir", hunt(1), 80), ("dir1", hunt(-1), 80)]


BUBBLE = [[".....", ".ff..", ".fe..", ".....", "....."],
          [".fff.", "ffeef", "feeee"[:1] + ".eee", ".eee.", "....."],
          [".ffff.", "ff..ee", "f.f..e", "f....e", "e...ee", ".eeee."],
          ["f..f..f", ".......", "..f.f..", "f.....f", "..e.e..", ".......", "e..e..e"]]


def snore():
    out = []
    for rows in BUBBLE:
        r = troupe.blank((10, 10))
        INK.stamp(r, (5 - len(rows[0]) // 2, 5 - len(rows) // 2), rows)
        out.append(r)
    return out


def knot():
    r = troupe.blank((4, 4))
    INK.stamp(r, (1, 1), ["43", "21"])
    return r


def jobs():
    def bat():
        groups = frames()
        glow = [np.where((r.layer == "glow")[..., None], r.image(), 0).astype(np.uint8) for _, sheets, _ in groups for r in sheets]
        troupe.save("sleeper", SIZE, groups, INK, CENTRE, {"glow": glow})

    def bubble():
        troupe.save("sleeper_snore", (10, 10), [("puff", snore(), [450, 450, 520, 130])], INK)

    def line():
        troupe.save("line_crown", (4, 4), [("knot", [knot()], 100)], INK)
    return {"sleeper": bat, "sleeper_snore": bubble, "line_crown": line}
