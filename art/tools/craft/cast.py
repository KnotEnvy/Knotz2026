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


def mail(mood, beat):
    s = Sheet((60, 46))
    s.poly([(-20, -3), (-25, -9), (-22, 9), (-20, 3)], BLUE).box(2, 0, 11, 40, CREAM).box(2, 0, 11, 14, BLUE)
    s.poly([(-24, -3), (-12, -8), (12, -8), (20, -4), (20, 4), (12, 8), (-12, 8), (-24, 3)], CREAM).box(17, 0, 5, 9, BLUE)
    s.line([(22, -9 if beat else -4), (22, 9 if beat else 4)], GLASS, 2)
    look = {"round": (1, 0), "aghast": (-5, 3), "hurry": (4, 0), "away": (-1, -2)}[mood]
    s.disc(*look, 4, SKIN)
    if mood == "round":
        s.box(8, 1, 4, 7, BONE)
    if mood == "aghast":
        s.disc(look[0] - 1, 4, 1, DARK).line([(1, -7), (5, -11)], SKIN, 2)
    if mood == "away":
        s.line([(1, -5), (4, -12 - 2 * beat)], SKIN, 2).disc(4, -13 - 2 * beat, 2, SKIN)
    return s


def postman():
    save("postman", [(m, [mail(m, 0), mail(m, 1)]) for m in ("round", "aghast", "hurry", "away")])
    save("postman_sack", [("hung", [Sheet((14, 14)).disc(0, 1, 5, WOOD).box(0, -4, 4, 3, SHADE)]), ("torn", [Sheet((14, 14)).poly([(-5, -4), (0, -1), (5, -5), (4, 4), (-4, 5)], WOOD)])])
    save("postman_letter", [("fall", [Sheet((12, 12)).box(0, 0, 8, 6, BONE).line([(-3, -2), (0, 1), (3, -2)], BLUE), Sheet((12, 12)).poly([(-4, -1), (3, -4), (4, 1), (-3, 4)], BONE),
                                      Sheet((12, 12)).box(0, 0, 8, 3, SHADE), Sheet((12, 12)).poly([(-3, -4), (4, -1), (3, 4), (-4, 1)], BONE)])])


def cab(mood, beat=0):
    s = Sheet((40, 40)).box(0, 0, 30, 30, BRASS).box(0, 0, 18, 18, IRON)
    hands = {"doze": (4, 5), "heave": (-7, 5), "work": (-7, 5 - 3 * beat), "up": (-8, -9 - 2 * beat)}[mood]
    s.disc(0, 1, 5, SKIN).box(0, -3, 9, 3, BLUE)
    for side in (-1, 1):
        s.line([(side * 4, 3), (side * abs(hands[0]), hands[1])], SKIN, 2)
    return s.line([(-2, 3), (2, 3)], DARK) if mood == "doze" else s.disc(0, 4, 1 + (mood == "up"), DARK)


def jib(k):
    turn = k / 8 * math.pi / 2
    s = Sheet((232, 232))
    ex, ey = -104 * math.cos(turn), -104 * .72 * math.sin(turn)
    n = math.hypot(ex, ey)
    px, py = -ey / n * 4, ex / n * 4
    s.poly([(px * 1.6, py * 1.6), (ex + px * .6, ey + py * .6), (ex - px * .6, ey - py * .6), (-px * 1.6, -py * 1.6)], BRASS)
    for i in range(1, 10):
        x, y = ex * i / 10, ey * i / 10
        s.line([(x + px, y + py), (x - px, y - py)], DARK)
    return s.disc(ex, ey, 4, IRON)


def crate(hurt):
    s = Sheet((48, 36)).box(0, 0, 40, 28, GREEN)
    for x in range(-15, 18, 5):
        s.line([(x, -12), (x, 12)], ("jade", 1))
    s.box(0, 0, 14, 9, BONE)
    return s.poly([(-14, 2), (-6, -5), (0, 4), (8, -2), (12, 8), (-8, 10)], IRON) if hurt else s


def crane():
    save("crane_cab", [("doze", [cab("doze")]), ("heave", [cab("heave")]), ("work", [cab("work"), cab("work", 1)]), ("up", [cab("up"), cab("up", 1)])])
    save("crane_jib", [("turn", [jib(k) for k in range(9)])])
    save("crane_chain", [("knot", [Sheet((4, 4)).disc(0, 0, 1, GREY, rim=None)])])
    save("crane_crate", [("whole", [crate(0)]), ("hurt", [crate(1)])])


def bat(mood, beat=0, turn=0):
    s = Sheet((34, 30), turn)
    if mood in ("asleep", "yawn"):
        s.poly([(-6, -10), (6, -10), (8, -2), (4, 11 + beat), (0, 8), (-4, 11 + beat), (-8, -2)], ("steel", 3), DARK).line([(0, -8), (0, 8)], IRON).disc(0, 4, 4, BONE)
        if mood == "asleep":
            return s.line([(-3, 4), (-1, 4)], DARK).line([(1, 4), (3, 4)], DARK)
        for x in (-2, 2):
            s.disc(x, 3, 1 + (beat > 0), RED, rim=None)
        return s.disc(0, 7, 1 + beat, DARK, rim=None)
    lift = -7 if beat else 4
    s.poly([(0, -5), (-9, -8 + lift // 2), (-15, lift), (-10, 3), (-5, 1), (-3, 7), (3, 7), (5, 1), (10, 3), (15, lift), (9, -8 + lift // 2)], ("steel", 3), DARK).disc(0, 2, 5, BONE)
    for x in (-2, 2):
        s.disc(x, 3, {"glare": 2, "hunt": 1}.get(mood, 1), {"glare": LIT, "hunt": RED}.get(mood, DARK), rim=None)
    if mood == "daze":
        for i in range(3):
            a = beat * .9 + i * 2.1
            s.disc(9 * math.cos(a), -9 + 3 * math.sin(a), 1, GOLD, rim=None)
    return s


def sleepers():
    save("sleeper", [("asleep", [bat("asleep"), bat("asleep", 1)]), ("yawn", [bat("yawn"), bat("yawn", 1), bat("yawn", 2)]), ("tumble", [bat("tumble", i % 2, i * math.pi / 2) for i in range(4)]), ("daze", [bat("daze", i) for i in range(3)]),
                     ("glare", [bat("glare", 1)]), ("dir", [bat("hunt", 0, math.pi + i * math.pi / 8) for i in range(16)]), ("dir1", [bat("hunt", 1, math.pi + i * math.pi / 8) for i in range(16)])])
    save("sleeper_snore", [("puff", [Sheet((10, 10)).disc(0, 0, r, SHADE, rim=None) for r in (1, 2, 3, 2)])])
    save("line_crown", [("knot", [Sheet((4, 4)).disc(0, 0, 1, WOOD, rim=None)])])


def boat(turn, mood="tow"):
    s = Sheet((44, 44), turn)
    s.poly([(0, -19), (7, -13), (9, 0), (8, 15), (-8, 15), (-9, 0), (-7, -13)], RED).poly([(0, -14), (5, -9), (6, 12), (-6, 12), (-5, -9)], WOOD).box(0, -2, 9, 9, BONE).disc(0, 7, 3, IRON)
    return s if mood == "empty" else s.disc(0, -3, 3, SKIN).box(0, -5, 5, 2, BLUE)


def tug():
    ring = [i * math.pi / 8 for i in range(16)]
    save("tug", [("dir", [boat(a) for a in ring]), ("empty", [boat(a, "empty") for a in ring])])
    save("tug_captain", [("jump", [Sheet((18, 18), i * 1.57).disc(0, -3, 3, SKIN).line([(-6, -6), (0, 1), (6, -6)], BLUE, 2).line([(-4, 7), (0, 1), (4, 7)], BLUE, 2) for i in range(4)]), ("whistle", [Sheet((18, 18)).disc(0, -6 + i, 2 + i, BONE, rim=None) for i in range(3)])])
    def duck(mood, beat):
        s = Sheet((22, 22)).disc(0, beat, 7, ("brass", 4) if mood != "lit" else FIRE).disc(0, beat, 3, IRON)
        for a in range(6):
            s.disc(8 * math.cos(a * 1.047), beat + 8 * math.sin(a * 1.047), 1, IRON)
        return s if mood == "follow" else s.disc(-2, beat - 1, 1, BONE, rim=None).disc(3, beat - 1, 1, BONE, rim=None)
    save("duckling", [(m, [duck(m, 0), duck(m, 1)]) for m in ("follow", "lost", "lit")])
    save("line_monsoon", [("knot", [Sheet((4, 4)).disc(0, 0, 1, SHADE, rim=None)])])


STOCK = "sandbag", "sandbag", "scope", "stove", "chair", "trousers"


def balloon(thrown, mood="watch", beat=0):
    s = Sheet((52, 72))
    s.disc(0, -14, 20, BONE, 19)
    for x, w in ((-11, 4), (0, 5), (11, 4)):
        s.disc(x, -14, w // 2 + 1, RED, 17 if x == 0 else 14, rim=None)
    s.line([(-13, 0), (-7, 17)], WOOD).line([(13, 0), (7, 17)], WOOD).box(0, 23, 16, 12, WOOD)
    if thrown < 1: s.disc(-10, 25, 3, SHADE)
    if thrown < 2: s.disc(10, 25, 3, SHADE)
    if thrown < 4: s.box(5, 14, 5, 6, IRON)
    if thrown < 5: s.box(-7, 14, 3, 7, ("timber", 3))
    s.disc(0, 14, 4, SKIN)
    if thrown >= 6: s.disc(0, 19, 3, LIT, 2)
    if mood == "watch" and thrown < 3: s.line([(1, 14), (9 if beat else 7, 20)], BRASS, 2)
    if mood == "point": s.line([(3, 16), (12, 22)], SKIN, 2).box(-7, 7 - beat * 3, 5, 4, LIT)
    if mood == "toss": s.line([(-3, 12), (-9, 5 - beat)], SKIN, 2).line([(3, 12), (9, 5 - beat)], SKIN, 2)
    if mood == "bare": s.line([(-3, 16), (-6, 10)], SKIN, 2).line([(3, 16), (6, 10)], SKIN, 2)
    return s


def junk(item, i):
    s = Sheet((26, 26), i * math.pi / 2)
    if item == "sandbag": s.disc(0, 0, 7, GOLD, 6).box(0, -6, 5, 3, WOOD)
    if item == "scope": s.box(0, 0, 4, 16, BRASS).box(0, 7, 6, 4, GOLD)
    if item == "stove": s.box(0, 0, 14, 16, IRON, FIRE).box(0, 3, 8, 6, FIRE)
    if item == "chair": s.box(0, 3, 12, 4, GOLD).box(-5, -4, 3, 12, GOLD).box(5, 7, 3, 6, GOLD)
    if item == "trousers": s.poly([(-6, -8), (6, -8), (8 - i % 2 * 2, 8), (3, 8), (0, -1), (-3, 8), (-8 + i % 2 * 2, 8)], BONE, FIRE).line([(-6, -7), (6, -7)], RED, 2)
    return s


def balloonist():
    moods = [("watch%d" % n, [balloon(n), balloon(n, "watch", 1)]) for n in range(6)] + [("point%d" % n, [balloon(n, "point"), balloon(n, "point", 1)]) for n in range(3)] + [("toss%d" % n, [balloon(n, "toss"), balloon(n, "toss", 1)]) for n in range(1, 7)]
    save("balloonist", moods + [("bare", [balloon(6, "bare")])])
    save("balloonist_junk", [(item, [junk(item, i) for i in range(4)]) for item in STOCK[1:]])
    save("balloonist_brolly", [("sink", [Sheet((26, 32)).poly([(-11, -6), (-6, -13), (6, -13), (11, -6)], IRON).line([(0, -6), (0, 3)], WOOD).disc(b, 5, 3, SKIN).box(b, 11, 5, 5, LIT).line([(b - 2, 14), (b - 3, 15)], SKIN) for b in (-1, 1)])])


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
    for make in (postman, crane, sleepers, tug, balloonist, copycat):
        make()
