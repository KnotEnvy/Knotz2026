"""Six small characters, stand-ins: flat shapes at the final size and mounts, enough to judge how they play. python -c "from craft import cast; cast.build()\""""
import math

import numpy as np
from PIL import Image, ImageDraw

import aseio
import palette
from palette import ART, rgb

INKS = [(f"{r} {i}", c) for r in ("oxblood", "scarlet", "ivory", "steel", "fire", "azure", "timber", "chrome", "brass", "jade") for i, c in enumerate(palette.RAMPS[r])]
DARK, RED, LIT, BONE, IRON, GREY, GLASS = ("oxblood", 0), ("scarlet", 1), ("scarlet", 2), ("ivory", 4), ("steel", 0), ("steel", 2), ("steel", 5)
CREAM, SHADE, BLUE, SKIN, FIRE, GOLD, WOOD, GREEN = ("ivory", 3), ("ivory", 1), ("azure", 1), ("ivory", 5), ("fire", 5), ("fire", 6), ("timber", 2), ("jade", 2)
BRASS, SHINE, MID = ("brass", 3), ("chrome", 4), ("chrome", 2)


class Sheet:
    def __init__(self, size, turn=0):
        self.img, self.size, self.turn = Image.new("RGBA", size), size, turn
        self.d = ImageDraw.Draw(self.img)

    def at(self, points):
        c, s, (w, h) = math.cos(self.turn), math.sin(self.turn), self.size
        return [(w / 2 + x * c - y * s, h / 2 + x * s + y * c) for x, y in points]

    def poly(self, points, ink, rim=DARK):
        self.d.polygon(self.at(points), fill=(*rgb(*ink), 255), outline=(*rgb(*rim), 255) if rim else None)
        return self

    def disc(self, x, y, rx, ink, ry=None, rim=DARK):
        (cx, cy), ry = self.at([(x, y)])[0], ry or rx
        self.d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(*rgb(*ink), 255), outline=(*rgb(*rim), 255) if rim else None)
        return self

    def line(self, points, ink, width=1):
        self.d.line(self.at(points), fill=(*rgb(*ink), 255), width=width)
        return self

    def box(self, x, y, w, h, ink, rim=DARK):
        return self.poly([(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)], ink, rim)

    def done(self):
        return np.array(self.img)


def save(name, groups):
    frames, tags = [], []
    for tag, sheets in groups:
        tags.append((tag, len(frames), len(frames) + len(sheets) - 1))
        frames += [s.done() for s in sheets]
    size = frames[0].shape[1::-1]
    aseio.write(ART / f"enemies/{name}.aseprite", size, [("stand-in", frames)], [110] * len(frames), tags, [("pivot", [(0, size[0] // 2, size[1] // 2)])], INKS)


def chrome(turn=0, squash=1.0, mood="copy", beat=0):
    s = Sheet((44, 44), turn)
    s.poly([(0, 19), (5 * squash, 6), (19 * squash, -5), (18 * squash, -11), (5 * squash, -9), (7 * squash, -17), (-7 * squash, -17), (-5 * squash, -9), (-18 * squash, -11), (-19 * squash, -5), (-5 * squash, 6)], ("chrome", 5), DARK)
    s.poly([(18 * squash, -9), (6 * squash, -7), (5 * squash, 2)], MID, None).poly([(0, 16), (3 * squash, 4), (0, -12), (-3 * squash, 4)], ("steel", 5), None).disc(0, 3, 4, SHINE)
    if mood == "dizzy":
        s.line([(-2, 2), (0, 4)], DARK).line([(0, 2), (-2, 4)], DARK)
    else:
        s.disc(0, 4, 1, FIRE, rim=None)
    return s


def copycat():
    save("copycat", [("bank", [chrome(b * .16, 1 - abs(b) * .12) for b in (-2, -1, 0, 1, 2)]), ("roll", [chrome(0, k) for k in (.8, .3, -.4, -1, -.5, .4)]), ("dizzy", [chrome(a, 1, "dizzy") for a in (-.5, 0, .5, 0)])])
    save("copycat_stars", [("spin", [stars(i) for i in range(4)])])
    save("copycat_pilot", [("wave", [Sheet((26, 34)).poly([(-11, -5), (-7, -13), (0, -16), (7, -13), (11, -5)], SHINE).line([(-10, -5), (0, 5)], GREY).line([(10, -5), (0, 5)], GREY).disc(0, 7, 3, SKIN).line([(3, 9), (8, 5 - 4 * b)], SKIN, 2).box(0, 13, 5, 5, MID) for b in (0, 1)])])


def stars(i):
    s = Sheet((38, 20))
    for k in range(4):
        a = i * .4 + k * 1.571
        x, y = 15 * math.cos(a), 5 * math.sin(a)
        s.line([(x - 2, y), (x + 2, y)], GOLD).line([(x, y - 2), (x, y + 2)], GOLD)
    return s


def build():
    for make in (copycat,):
        make()
