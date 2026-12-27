"""THE PUFFER: a brass gasbag cut loose from the balloon line, with a face at his foot. Five fillings from slack to bursting: content, worried, gritting his teeth,
then appalled with every rivet standing out like a spine; the sigh that empties him, and the rag he comes down as."""
import numpy as np

import forge

from craft import squadron as sq

INK = sq.Livery(
    [("ormolu", 0, "0abcde"), ("amber", 0, "MNOPQ"), ("oxblood", 0, "ABCDEF"), ("ivory", 0, "ghijkl"), ("fire", 4, "xyz")],
    {}, ("ormolu",), {})

SIZE = (61, 61)
MID = 30
SKINS = ["abbccd", "abbccdd", "abbccdd", "abbcccdde", "MNNOOOPP"]
BELLY = ["hijjkk", "hijjkk", "hijjkk", "ijjkkl", "OPPQQz"]
SEAMS = [("a", "a", "i"), ("a", "b", "i"), ("a", "b", "i"), ("a", "b", "i"), ("N", "Q", "O")]
FILL = [(9, 11, .12), (11, 13, .1), (14, 15, .06), (17, 17, .03), (21, 21, 0)]
BIB = .14
GORES = (-.80, -.31, .31, .80)
LIGHT = np.array([-.52, -.62, .59])


def blank():
    w, h = SIZE
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.zeros((h, w)), np.full((h, w), "", object))


def girth(v, a, taper):
    return a * max(0., 1 - abs(v) ** 2.3) ** (1 / 2.3) * (1 - taper * v) if abs(v) < 1 else 0


def bag(k, wide=0, tall=0):
    """The envelope: gores that belly between their seams, slack ones tapering to the foot."""
    r = blank()
    a, b, taper = FILL[k]
    a, b, skin, (dark, lit, pale) = a + wide, b + tall, SKINS[k], SEAMS[k]
    rows = [int(round(girth(y / (b + .5), a + .5, taper))) for y in range(-b, b + 1)]
    for i, w in enumerate(rows):
        y = i - b
        v = y / (b + .5)
        beyond = min(rows[i - 1] if i else -1, rows[i + 1] if i < 2 * b else -1)
        for x in range(-w, w + 1):
            if abs(x) == w or abs(x) > beyond:
                INK.paint(r, MID + x, MID + y, "0")
                continue
            u = x / (w + .5)
            lo = max([-1.0] + [g for g in GORES if g <= u])
            hi = min([1.0] + [g for g in GORES if g > u])
            belly = ((u - lo) / (hi - lo) - .5) * .5
            n = np.array([u * .92 + belly * .5, v * .9, 0])
            n[2] = np.sqrt(max(.02, 1 - n[0] ** 2 - n[1] ** 2))
            tones = BELLY[k] if v > BIB + .55 * u * u else skin
            INK.paint(r, MID + x, MID + y, tones[int(np.clip((float(n @ LIGHT) + .34) / 1.36 * len(tones), 0, len(tones) - 1))])
        for g in GORES if k else GORES[1:3]:
            x = int(round(g * (w + .5)))
            if abs(x) < min(w - 1, beyond) and abs(y) < b - 1:
                INK.paint(r, MID + x, MID + y, pale if v > BIB + .55 * g * g else lit if g + v < -.35 else dark)
    return r


CAP = [".00000.",
       "0DEDCB0",
       "0CDCBB0",
       ".0bba0."]
FINS = [["....00", "..0DD0", ".0DDC0", "0DPDC0", "0PDDB0", ".0PDB0", "..000."],
        [".00000", "0DDDC0", "0PPDDC", "0DDPDC", ".0PDDB", ".0DDB0", "..000."],
        ["00....", "0D000.", "0PDDC0", ".0PPDC", "0DDDPC", "0PPDDB", ".00DB0", "...00."],
        ["00....", "0P0...", "0DD00.", ".0PDC0", "0DDPDC", "0PDDDC", ".00DDB", "...000"],
        ["00.....", "0Q00...", "0EP00..", ".0EEP0.", "0QEEEP0", ".0EQEED", "0EEEEDD", ".00QEDC", "...0000"]]
SHADE = str.maketrans("EDCQP", "DCBPO")


def rig(r, k, wide=0, tall=0, lift=0):
    """Valve cap on the crown, a fin at each side: hanging, held out, then straining upward."""
    a, b, _ = FILL[k]
    INK.stamp(r, (MID - 3, MID - b - tall - 3), CAP)
    rows = FINS[k]
    y = MID + [2, 1, 1, 0, -1][k] + lift
    INK.stamp(r, (MID - a - wide - len(rows[0]) + 2, y), rows)
    INK.stamp(r, (MID + a + wide - 1, y), [row[::-1].translate(SHADE) for row in rows])


def spines(k, r, wide=0, tall=0, out=0):
    """Rivets along the outline, standing out as the skin tightens."""
    a, b, _ = FILL[k]
    a, b = a + wide, b + tall
    for i in range(12):
        t = (i + .5) * np.pi / 6
        c, s = np.cos(t), np.sin(t)
        at = lambda d, side=0: (int(round(MID + c * (a + d) - s * side)), int(round(MID + s * (b + d) + c * side)))
        if k == 3:
            INK.paint(r, *at(.6), "e")
            continue
        for side in (-1, 0, 1):
            INK.paint(r, *at(1, side), "0" if side else "Q")
        for d in range(2, 5 + out):
            INK.paint(r, *at(d), "Qyzz"[d - 2])


GLAD = [".000.", "00.00", "0...0"]


def eye(r, x, y, w, h, look, pupil, cut=1):
    """A round white eye with its pupil; look is where it points, -1, 0 or 1."""
    for j in range(h):
        for i in range(w):
            near = min(i, w - 1 - i) + min(j, h - 1 - j)
            if near < cut:
                continue
            rim = near == cut or i in (0, w - 1) or j in (0, h - 1)
            INK.paint(r, x + i, y + j, "0" if rim else "k" if j == h - 2 or i == w - 2 and w > 6 else "l")
    px = x + (w - pupil) // 2 + look * ((w - pupil) // 2 - 1)
    py = y + (h - pupil) // 2 + (1 if h > 6 and pupil > 1 else 0)
    for j in range(pupil):
        for i in range(pupil):
            INK.paint(r, px + i, py + j, "0")


def face(r, k, look=0, mood=None, dx=0, dy=0):
    x, y = MID + dx, MID + dy
    if mood == "blow":
        gap = [2, 4, 5, 7][k]
        for s in (-1, 1):
            cx = x + s * (gap + 2)
            INK.stamp(r, (cx - 2, y - 2), GLAD)
        INK.stamp(r, (x - 3, y + 3 + k), ["..000..", ".0lll0.", "0l000l0", "0l000k0", ".0kkk0.", "..000.."])
    elif mood == "wince":
        gap = [2, 3, 4, 6][k]
        INK.stamp(r, (x - gap - 5, y - 2), ["00...", "..00.", "...00", "..00.", "00..."])
        INK.stamp(r, (x + gap + 1, y - 2), ["...00", ".00..", "00...", ".00..", "...00"])
        INK.stamp(r, (x - 3, y + 5 + k), ["0.0.0.0", ".0.0.0."])
    elif k == 0:
        for e in (-7, 3):
            if mood == "peep":
                eye(r, x + e, y - 3, 5, 5, look, 1)
            else:
                INK.stamp(r, (x + (e if e < 0 else e + 1), y - 2), [".00.", "0000", "0..0"])
        INK.stamp(r, (x - 3, y + 3), ["0..0..0", ".00.00."])
    elif k == 1:
        for e in (-10, 4):
            eye(r, x + e, y - 3, 7, 6, look, 2)
        INK.stamp(r, (x - 2, y + 5), [".000.", "0AAA0", ".000."])
    elif k == 2:
        for e in (-12, 5):
            eye(r, x + e, y - 4, 8, 8, look, 2)
        INK.stamp(r, (x - 11, y - 7), ["....00", "..00..", "00...."])
        INK.stamp(r, (x + 6, y - 7), ["00....", "..00..", "....00"])
        INK.stamp(r, (x - 2, y + 7), [".000.", "0...0"])
    elif k == 3:
        for e in (-14, 5):
            eye(r, x + e, y - 5, 10, 10, look, 2, 2)
        INK.stamp(r, (x - 13, y - 9), ["....000", "..00...", "00....."])
        INK.stamp(r, (x + 7, y - 9), ["000....", "...00..", ".....00"])
        INK.stamp(r, (x - 4, y + 8), [".0000000.", "0ll0l0ll0", "0kk0k0kk0", ".0000000."])
    else:
        eye(r, x - 17, y - 9, 14, 14, look, 2, 3)
        eye(r, x + 4, y - 8, 13, 13, look, 2, 3)
        INK.stamp(r, (x - 4, y + 7), ["..00000..", ".0l0A0l0.", "0AAAAAAA0", "0AAAAAAA0", "0AABDBAA0", ".0BDEDB0.", "..00000.."])


def puffed(k, look=0, mood=None, wide=0, tall=0, lift=0, dx=0, dy=0, out=0):
    r = bag(k, wide, tall)
    if k > 2:
        spines(k, r, wide, tall, out)
    rig(r, k, wide, tall, lift)
    face(r, k, look, mood, dx, dy)
    return r


def swell():
    return ([puffed(0), puffed(0, lift=1, dy=1), puffed(0, mood="peep")] + [puffed(k, look) for k in (1, 2, 3) for look in (0, -1, 1)] +
            [puffed(4), puffed(4, dx=1, wide=1, tall=-1, lift=-1, out=1), puffed(4, dx=-1, dy=1, lift=1), puffed(4, dy=-1, wide=-1, tall=1, out=1)])


def moods():
    return [puffed(k, mood="wince", wide=1, tall=-1) for k in (1, 2, 3)] + [puffed(k, mood="blow", wide=-1, tall=1) for k in (3, 2, 1)]


def rag(k):
    """The empty skin on its way down, folding as it sways, one eye still open."""
    r = blank()
    sway = np.sin(k * np.pi / 2)
    for x in range(-14, 15):
        top = int(round(-3 + 2.2 * np.cos(x * .42 + k * 1.57) - 2 * (1 - (x / 14) ** 2) + sway * x * .16))
        low = int(round(5 + 1.8 * np.cos(x * .55 - k * 1.57) - 5 * (x / 14) ** 4 + sway * x * .16)) + (x % 5 == 0)
        fold = np.sin(x * .62 + k * 1.57)
        for y in range(top, max(low, top + 2) + 1):
            edge = y in (top, max(low, top + 2)) or abs(x) == 14
            belly = y - top > (low - top) * .62
            INK.paint(r, MID + x, MID + y, "0" if edge else "hijkk"[int((fold + 1) * 2.4)] if belly else "abccd"[int((fold + 1) * 2.4)])
    tilt = int(round(sway * 1.2))
    eye(r, MID - 9, MID - 3 - tilt, 8, 6, 0, 2)
    INK.stamp(r, (MID + 3, MID - 2 + tilt), ["0...0", ".0.0.", "..0..", ".0.0.", "0...0"])
    return r


SCRAPS = [["..00...", ".0dd00.", "0ddccb0", "0dccb0.", ".0bb0..", "..00..."],
          [".......", "000....", "0ddc000", ".00ccb0", "...000."],
          ["...00..", ".00kk0.", "0kkjji0", ".0jji0.", "..0ii0.", "...00.."],
          [".......", "....000", "000cdd0", "0bcc00.", ".000..."]]


def scraps():
    out = []
    for rows in SCRAPS:
        r = blank()
        INK.stamp(r, (MID - 3, MID - 3), rows)
        out.append(r)
    return out


def ends():
    return [rag(k) for k in range(4)] + scraps()


RING = 127
REACH = 60


def ring(k, hot=False):
    """How far the burst will carry: ten bars along the edge with a stud between them, turning; white in the last moments."""
    r = forge.Render(*(np.full((RING, RING), v, t) for v, t in (("", object), (0, int), ("", object), (0., float), ("", object))))
    c, inner, outer, stud = RING // 2, *("zyx" if hot else "QPO")
    for i in range(10):
        at = lambda d, t: (int(round(c + (REACH + d) * np.cos(np.radians(t)))), int(round(c + (REACH + d) * np.sin(np.radians(t)))))
        turn = i * 36 + k * 12
        for j in range(-20, 21):
            INK.paint(r, *at(1, turn + j * .5), outer)
        for j in range(-20, 21):
            INK.paint(r, *at(0, turn + j * .5), inner if abs(j) < 16 else outer)
        x, y = at(0, turn + 18)
        INK.stamp(r, (x - (x > c), y - (y > c)), [stud * 2] * 2)
    return r


def frames():
    return swell() + moods() + ends()


def jobs():
    import aseio
    from palette import ART

    def body():
        aseio.write(ART / "enemies/puffer.aseprite", SIZE, [("skin", [r.image() for r in frames()])], [420] * 2 + [300] * 10 + [50] * 4 + [100] * 6 + [130] * 4 + [70] * 4,
                    [("calm", 0, 1), ("peep", 2, 2), ("full1", 3, 5), ("full2", 6, 8), ("full3", 9, 11), ("strain", 12, 15), ("wince", 16, 18), ("sigh", 19, 21), ("rag", 22, 25), ("scrap", 26, 29)],
                    [("pivot", [(0, MID, MID)])], INK.colours)

    def reach():
        aseio.write(ART / "enemies/puffer_reach.aseprite", (RING, RING), [("ring", [ring(k, hot).image() for hot in (False, True) for k in range(3)])], [70] * 3 + [50] * 3, [("ring", 0, 2), ("hot", 3, 5)], [("pivot", [(0, RING // 2, RING // 2)])], INK.colours)
    return {"puffer": body, "puffer_reach": reach}
