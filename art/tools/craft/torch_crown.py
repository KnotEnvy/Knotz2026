"""THE TORCH-BEARER: the fortress's runner, a bone needle on two short iron fins with a fire basket on a boom behind it, the dark
beacon it runs for, the fire it trails, and the brand that falls from it."""
import numpy as np

import forge
from forge import Model, SPINE

from craft import navy, squadron as sq

SIZE = (35, 35)
CENTRE = (17.5, 18)
INK = sq.CROWN
ANCHORS = {"nose": (0, -14.0, 1.6), "torch": (0, 14.0, 2.0)}


def model():
    m = Model()
    m.wing([(1.8, .2, 8.6, 1.2, 1.5), (7.0, 4.8, 10.6, 1.2, 1.1), (10.8, 8.8, 12.0, 1.2, .7)], "iron", "fin", crest=.36, base=2.3, gain=4.2)
    m.loft([(-15.0, 0, 1.5, .5, .8), (-9.0, 0, 1.2, 2.0, 2.4), (-1.0, 0, 1.0, 2.9, 3.2), (6.0, 0, 1.3, 2.1, 2.6), (10.0, 0, 1.7, 1.0, 1.3)],
           "ashlar", "body", profile=SPINE, base=2.8, gain=4.2)
    m.loft([(9.0, 0, 1.6, .5, .7), (14.6, 0, 1.9, .5, .7)], "iron", "boom", profile=SPINE, base=2.0, gain=3.4)
    m.slab(forge.ngon(0, 14.0, 2.2, 6), .8, 2.6, "iron", "basket", inset=.2, base=2.2, gain=4)
    m.paint([(1.6, -.2), (7.2, 4.4), (11.0, 8.6), (10.6, 9.8), (6.6, 6.4), (1.6, 2.4)], "ashlar", "finR", "finL", shift=2.4, mirror=True)
    m.paint([(-1.3, -3.0), (1.3, -3.0), (1.0, 3.6), (-1.0, 3.6)], "iron", "body", shift=-1.5)
    return m


LAMP = ["VW", "WY"]


def finish(r, k):
    heading = k * 22.5
    navy.trim(r, keep=("iron",))
    x, y = sq.project((0, -2.0, 4.2), heading, CENTRE)
    INK.stamp(r, (x - 1, y - 1), LAMP, layer="glow", only="solid")


def frames():
    return sq.headings(INK, model, SIZE, CENTRE, after=finish)


PYRE = (25, 25)
DARK = ["........0000000........",
        "......00ddeeedd00......",
        ".....0dee22222dec0.....",
        "....0de2211111122dc0...",
        "....0e211000000112c0...",
        "....0e210010001012c0...",
        "....0d211000100112b0...",
        "....0cd2211111122cb0...",
        "....0bcdd22222ccbba0...",
        "....0bbccdddddccbaa0...",
        "....0abbbcccccbbaaa0...",
        "...00aabbbbbbbbbaaa00..",
        "..0cb0aaabbbbbaaaa0ab0.",
        "..0baa00aaaaaaaa00aaa0.",
        "...0aaaa00000000aaaa0..",
        "....00aaaaaaaaaaaa00...",
        "......000000000000....."]
COALS = ["..MMMMM..", ".MOPPPOM.", "MOPQRQPOM", "MOQRRRQOM", ".MOPQPOM.", "..MMMMM.."]
WET = [(2, 12), (2, 13), (3, 14), (4, 15), (5, 15), (6, 16), (17, 16), (18, 15), (19, 15), (20, 14), (21, 13), (21, 12)] + [(x, 16) for x in range(6, 18)]
BRAND = [["...R.", "..QRQ", ".OQPO", "..3M.", ".3...", "3...."], ["O....", "PQO..", "RQP..", ".M3..", "...3.", "....3"],
         ["....3", "...3.", ".M3..", "OPQO.", "QRQ..", ".R..."], ["3....", ".3...", "..3M.", "..PQR", "..OQP", "....O"]]


TRAIL = [["..OOOO..", ".OPQQPO.", "OPQRRQPO", "OQRRRRQO", "OPQRRQPO", ".OPQQPO.", "..OOOO.."],
         [".OOOO.", "OPQQPO", "OQRRQO", "OPQQPO", ".OOOO."],
         [".OOO.", "OPQPO", "OQRQO", ".OPO."],
         [".OO.", "OPQO", "OPPO", ".OO."],
         ["MO.", "OPM", ".M."],
         ["M.", "OM"],
         ["M"]]


def blank(size):
    w, h = size
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.zeros((h, w)), np.full((h, w), "", object))


def pyre():
    """The beacon: cold coals in an iron dish on a stone drum in the moat, and the same with the coals caught."""
    out = []
    for lit in (0, 1):
        r = blank(PYRE)
        INK.stamp(r, (1, 4), DARK)
        if lit:
            INK.stamp(r, (8, 6), COALS, layer="glow")
        out.append(r)
    return out


def waterline(r):
    wet = np.zeros(r.ramp.shape, bool)
    for x, y in WET:
        wet[y + 4, x + 1] = True
    return wet


def brand():
    out = []
    for rows in BRAND:
        r = blank((7, 8))
        INK.stamp(r, (1, 1), rows, layer="glow")
        out.append(r)
    return out


def flame():
    out = []
    for rows in TRAIL:
        r = blank((11, 9))
        INK.stamp(r, (5 - len(rows[0]) // 2, 4 - len(rows) // 2), rows, layer="glow")
        out.append(r)
    return out


def jobs(craft):
    import aseio
    from palette import ART
    from craft import act1
    inked = lambda *a, **kw: craft(*a, colours=INK.colours, **kw)

    def beacon():
        renders = pyre()
        masks = [np.where(waterline(r)[..., None], np.array((*forge.palette.rgb("foam", 1), 255), np.uint8), 0).astype(np.uint8) for r in renders]
        aseio.write(ART / "enemies/beacon_crown.aseprite", PYRE, [("waterline", masks), ("hull", [r.image("hull") for r in renders]), ("glow", [r.image("glow") for r in renders])],
                    [200, 200], [("dark", 0, 0), ("lit", 1, 1)], [("pivot", [(0, 12, 12)])], INK.colours)

    def fallen():
        renders = brand()
        aseio.write(ART / "enemies/brand_crown.aseprite", (7, 8), [("glow", [r.image() for r in renders])], [70] * 4, [("tumble", 0, 3)], [("pivot", [(0, 3, 4)])], INK.colours)

    def trail():
        aseio.write(ART / "enemies/flame_crown.aseprite", (11, 9), [("glow", [r.image() for r in flame()])], [60] * 7, [("trail", 0, 6)], [("pivot", [(0, 5, 4)])], INK.colours)
    return {"torch_crown": lambda: act1.turning(inked, "torch_crown", "torch_crown"), "beacon_crown": beacon, "brand_crown": fallen, "flame_crown": trail}
