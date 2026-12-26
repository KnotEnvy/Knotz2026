"""The six places, at the start and at the end of a sector. The names, each arriving over its own field: a tide, a harbour wall, a gate, a hull plate, a pour and a meridian."""
import numpy as np

import ase
from draw import Art, outline, shift
from faces import face
from palette import ART
from kit import worn
from tone import INK, INK_FAINT, INK_SOFT, RED_DEEP, SWATCHES, c

W, H, MID = 270, 104, 135
FACE, FACE_D = face("titling"), face("display")
NIGHT = c("table", 0)


def words(*lines):
    """The name as one mask per letter, laid out centred: [(mask on the full canvas, centre x)]."""
    out = []
    for text, y in lines:
        x = MID - FACE.mask(text, 0).shape[1] // 2
        for n, letter in enumerate(text):
            if letter == " ":
                continue
            ahead = FACE.mask(text[:n + 1], 0).shape[1] - FACE.mask(letter, 0).shape[1]
            m, full = FACE.mask(letter, 0), np.zeros((H, W), bool)
            full[y:y + m.shape[0], x + ahead:x + ahead + m.shape[1]] = m
            out.append((full, x + ahead + m.shape[1] // 2))
    return out


def joined(letters):
    return np.any([m for m, _ in letters], axis=0)


def banded(a, m, bands):
    """Fill by height: bands = [(from row, colour)]."""
    rows = np.arange(H)[:, None]
    for top, colour in bands:
        a.a[m & (rows >= top)] = colour


def solid(a, m, depth, colour):
    for k in range(depth, 0, -1):
        for dx, dy in ((k, k), (k, k - 1), (k - 1, k)):
            a.a[shift(m, dx, dy)] = colour


def halo(a, colour=NIGHT, grow=1):
    """A hard dark edge round everything drawn, so it stands off any sea."""
    m = a.solid()
    for _ in range(grow):
        edge = outline(m, True) & ~m
        a.a[edge] = colour
        m |= edge
    return a


def shallows():
    """The tide lifts the name out of the water, islands standing behind it."""
    name = joined(words(("THE", 4), ("SHALLOWS", 38)))
    level = 78

    def sea(a, phase, wide):
        for row, (gap, ink) in enumerate(((0, c("foam", 2)), (5, c("water", 7)), (10, c("water", 6)), (15, c("water", 5)))):
            half = max(0, wide - row * 16)
            for x in range(MID - half, MID + half):
                swing = (x + phase * (3 if row % 2 else -3) + row * 7) % 18
                y = level + gap + (0 if swing < 5 else 1 if swing < 8 else 2 if swing < 14 else 1)
                if row == 0 or swing < 12:
                    a.rect(x, y, 1, 2 if row == 0 else 1, ink)

    def palm(a, x, y, lean):
        for k in range(17):
            a.rect(x + lean * k * k // 60, y - k, 2, 1, c("timber", 2 if k % 4 else 3))
        tx, ty = x + lean * 17 * 17 // 60, y - 17
        for dx, drop in ((-10, 5), (-9, 0), (-4, -4), (5, -4), (10, 0), (11, 5)):
            for k in range(1, 9):
                px, py = tx + dx * k // 8, ty + drop * k // 8 + k * k // 26
                a.rect(px, py, 2, 2, c("jungle", 3 if dx > 0 else 2))
                a.rect(px, py, 1, 1, c("jungle", 5 if dx > 0 else 4))

    def frame(rise, phase, wide):
        a, under = Art(W, H), Art(W, H)
        for cx, r, tall, trees in ((50, 46, 36, ((34, -1), (62, 1))), (224, 42, 30, ((206, -1), (232, 1)))):
            up = round((1 - rise) * 62)
            for x in range(cx - r, cx + r):
                top = level - round(tall * (1 - ((x - cx) / r) ** 2) ** .5) + up
                under.rect(x, top, 1, H, c("sand", 3))
                under.rect(x, top, 1, 2, c("sand", 4))
                if abs(x - cx) < r - 9:
                    under.rect(x, top + 1, 1, 13 + (x * 5) % 7, c("jungle", 2 if (x * 3) % 11 < 4 else 3 if x > cx else 1))
                    under.rect(x, top, 1, 1 + (x % 5 < 2), c("jungle", 5 if x > cx else 4))
            for x, lean in trees:
                palm(under, x, level - tall + up + 5, lean)
        m = shift(name, 0, round((1 - rise) * 66))
        solid(under, m, 2, c("water", 1))
        banded(under, m, ((0, c("foam", 2)), (50, c("foam", 1)), (59, c("foam", 0)), (66, c("water", 7))))
        under.a[level + 1:] = 0
        a.blit(under)
        halo(a)
        sea(a, phase, wide)
        ripples = Art(W, H)
        ripples.a[level + 1:] = a.a[level + 1:]
        return halo(a)

    arrive = [frame(r, k, w) for k, (r, w) in enumerate(((.0, 50), (.3, 96), (.68, 124), (1.06, 130), (1, 130)))]
    hold = [frame(1, k + 5, 130) for k in range(6)]
    leave = [frame(r, k + 11, w) for k, (r, w) in enumerate(((.8, 130), (.4, 100), (0, 56)))]
    return arrive, hold, leave


def wall():
    """Two halves of a sea wall run together and meet; lightning stands in the joint."""
    letters = words(("STORM", 30), ("WALL", 30))
    text = FACE.mask("STORM WALL", 0)
    left_w = FACE.mask("STORM", 0).shape[1]
    x0 = MID - text.shape[1] // 2
    name = np.zeros((H, W), bool)
    name[34:34 + text.shape[0], x0:x0 + text.shape[1]] = text
    split = x0 + left_w + 5

    def masonry(lit):
        a = Art(W, H)
        top, foot = 28, 72
        for x in range(0, W):
            crest = top - 6 if (x // 9) % 2 == 0 else top
            a.rect(x, crest, 1, foot - crest, c("concrete", 1))
            a.rect(x, crest, 1, 1, c("concrete", 5 if lit else 4))
            a.rect(x, crest + 1, 1, 1, c("concrete", 3))
        for row, y in enumerate(range(top + 5, foot, 9)):
            a.rect(0, y, W, 1, c("concrete", 0))
            a.rect(0, y + 1, W, 1, c("concrete", 2))
            for x in range(-9 * (row % 2), W, 27):
                a.rect(x, y + 1, 1, 8, c("concrete", 0))
        a.rect(0, foot, W, 2, c("concrete", 0))
        for x in range(6, W, 27):
            a.rect(x, foot - 7, 10, 7, c("concrete", 0))
            a.rect(x + 1, foot - 6, 8, 6, c("silt", 0))
        solid(a, name, 2, c("concrete", 0))
        banded(a, name, ((0, c("ivory", 5)), (50, c("ivory", 4)), (60, c("concrete", 5)))) if not lit else a.mask(name, c("foam", 2))
        return a.a

    calm, flash = masonry(False), masonry(True)

    def bolt(a, side):
        points = [(split + side * dx - 1, y) for dx, y in ((13, 0), (4, 15), (9, 18), (-3, 40), (3, 43), (-5, 66), (1, 69), (-9, 100))]
        fork = [points[5], (points[5][0] - side * 9, 80), (points[5][0] - side * 6, 83), (points[5][0] - side * 17, 97)]
        for path in (fork, points):
            a.path(path, c("sodium", 2), t=3)
            a.path([(x + 1, y) for x, y in path], c("sodium", 4))

    def frame(gap, jolt=0, strike=None, dust=0):
        a = Art(W, H)
        image = flash if strike is not None else calm
        a.blit(shift(image[:, :split], -gap, 0) if gap else image[:, :split], 0, jolt)
        right = np.zeros((H, W, 4), np.uint8)
        if split + gap < W:
            right[:, split + gap:] = image[:, split:W - gap]
        a.blit(right, 0, jolt)
        if strike is not None:
            bolt(a, strike)
        for k in range(dust):
            for dx, dy in ((-9 - k * 7, 78), (8 + k * 7, 77), (-4 - k * 9, 83), (4 + k * 8, 82)):
                a.rect(split + dx, dy + k * 3, 3 - k, 3 - k, c("concrete", 4))
        halo(a)
        return a

    arrive = [frame(140), frame(76), frame(22), frame(0, 3, -1, 1), frame(0, 1, None, 2), frame(0, 0, 1, 3)]
    hold = [frame(0), frame(0), frame(0), frame(0), frame(0), frame(0)]
    leave = [frame(12), frame(64), frame(130)]
    return arrive, hold, leave


def crown():
    """Basalt columns stand up one after another into a crater wall; the name burns across them."""
    name = joined(words(("THE CROWN", 48),))
    pillars, x = [], 7
    widths = (11, 9, 13, 10, 12, 9, 11)
    k = 0
    while x < W - 7:
        w = widths[k % 7]
        w = min(w, W - 7 - x)
        d = abs(x + w / 2 - MID) / MID
        tall = 58 + round(28 * abs(np.sin(k * 2.4))) * (d < .93) - round(10 * d) - (34 if abs(x + w / 2 - MID) < 11 else 0)
        pillars.append((x, w, max(46, tall)))
        x += w
        k += 1

    def frame(front, glow, fall=0, sink=0):
        a = Art(W, H)
        base = 98
        for x, w, tall in pillars:
            d = abs(x + w / 2 - MID) / MID
            up = min(1, max(0, front - d * 1.6)) if front < 3 else 1
            h = round(tall * up) - sink
            if h <= 2:
                continue
            top = base - h
            a.rect(x, top, w, h, c("basalt", 2))
            a.rect(x, top, 2, h, c("basalt", 4))
            a.rect(x + w - 3, top, 3, h, c("basalt", 1))
            a.rect(x + 1, top, w - 2, 1, c("basalt", 5))
            a.rect(x, top + 1, w, 2, c("basalt", 3))
            for y in range(top + 11, base, 14):
                a.rect(x, y, w, 1, c("basalt", 1))
        stood = a.solid()
        cut = name & stood
        if glow:
            ring = outline(name, True) & stood
            a.a[ring] = c("scorch", 3 if glow > 1 else 1)
            ramp = {1: (("magma", 1), ("magma", 0), ("scorch", 1)), 2: (("magma", 4), ("magma", 3), ("magma", 2)), 3: (("magma", 5), ("magma", 4), ("magma", 3)),
                    4: (("fire", 6), ("magma", 5), ("magma", 5))}[glow]
            solid(a, cut, 1, c("basalt", 0))
            banded(a, cut, tuple((y, c(*ink)) for y, ink in zip((0, 60, 69), ramp)))
        else:
            a.a[cut] = c("basalt", 0)
        for sx, sy in ((40, 92), (88, 96), (129, 94), (171, 95), (222, 91)):
            if front < 3 and 0 < front - abs(sx - MID) / MID * 1.6 < .8:
                for dx, dy in ((-5, 0), (0, -3), (5, 1)):
                    a.rect(sx + dx, sy + dy, 4, 3, c("basalt", 5))
        return halo(a)

    arrive = [frame(.4, 0), frame(.9, 0), frame(1.6, 0), frame(2.7, 1), frame(3, 4)]
    hold = [frame(3, g) for g in (3, 3, 2, 3, 3, 2)]
    leave = [frame(3, 1, sink=8), frame(3, 0, sink=40), frame(3, 0, sink=72)]
    return arrive, hold, leave


def monsoon():
    """A plate from the fleet's own side slams in through the rain and is riveted home."""
    name = joined(words(("IRON", 7), ("MONSOON", 42)))
    x0, y0, x1, y1 = 22, 0, 248, 82

    def plate(rivets, wet):
        a = Art(W, H)
        a.rect(x0, y0 + 2, x1 - x0, y1 - y0, c("iron", 3))
        a.rect(x0, y0 + 2, x1 - x0, 2, c("iron", 5))
        a.rect(x0, y0 + 2, 2, y1 - y0, c("iron", 4))
        a.rect(x0, y1 - 1, x1 - x0, 3, c("iron", 1))
        a.rect(x1 - 2, y0 + 2, 2, y1 - y0, c("iron", 1))
        a.rect(x0 + 2, 41, x1 - x0 - 4, 1, c("iron", 1))
        a.rect(x0 + 2, 42, x1 - x0 - 4, 1, c("iron", 4))
        for x, y, n in ((30, 12, 24), (34, 11, 15), (230, 43, 26), (236, 44, 15), (72, 43, 9), (196, 5, 30), (201, 4, 14)):
            a.rect(x, y, 2, n, c("rust", 2))
            a.rect(x, y, 1, n // 2, c("rust", 3))
        for y in (7, 36, 47, 76):
            for x in range(x0 + 7, x1 - 4, 14):
                if x < x0 + (x1 - x0) * rivets:
                    a.rect(x, y, 3, 3, c("iron", 1))
                    a.rect(x, y, 2, 2, c("iron", 5))
        solid(a, name, 1, c("iron", 1))
        banded(a, name, ((0, c("ivory", 4)), (33, c("ivory", 3)), (42, c("ivory", 4)), (69, c("ivory", 3))))
        for stencil in (17, 57):
            for x in range(x0, x1, 7):
                if (x * 13 + stencil) % 5 < 2:
                    a.rect(x, stencil + (x * 7) % 9, 2, 1, c("iron", 3))
        for k in range(26):
            x, y = (k * 61 + wet * 9) % (x1 - x0 - 6) + x0 + 3, (k * 37 + wet * 13) % 72 + 4
            a.rect(x, y, 1, 3, c("iron", 5))
        return a

    def rain(a, phase, count):
        for k in range(count):
            x, y = (k * 53 + phase * 17) % (W + 30), (k * 29 + phase * 31) % (H - 8)
            for n in range(11):
                a.px(x - n // 3, y + n, c("vapour", 5 if n > 5 else 4))

    def frame(dx, dy=0, rivets=1., phase=0, drops=14, sparks=()):
        a, p = Art(W, H), plate(rivets, phase)
        back = Art(W, H)
        rain(back, phase, drops)
        a.a[...] = back.a
        moved = np.zeros_like(p.a)
        if abs(dx) < W:
            moved[max(0, dy):, max(0, dx):W + min(0, dx)] = p.a[:H - max(0, dy), max(0, -dx):W - max(0, dx)]
        body = Art(W, H)
        body.a[...] = moved
        halo(body)
        a.blit(body)
        for x, y in sparks:
            for ex, ey in ((0, 0), (-3, -2), (3, -3), (4, 2), (-4, 3)):
                a.rect(x + ex, y + ey, 2, 2, c("fire", 5 if not ex else 4))
        return a

    arrive = [frame(-250, drops=22), frame(-120, phase=1, drops=20), frame(10, phase=2, rivets=0), frame(-3, 2, 0, 3), frame(0, 0, .35, 4, sparks=((60, 9), (88, 78))),
              frame(0, 0, .7, 5, sparks=((144, 9), (172, 78))), frame(0, 0, 1, 6, sparks=((228, 9), (242, 78)))]
    hold = [frame(0, 0, 1, 7 + k) for k in range(5)]
    leave = [frame(-6, phase=12), frame(90, phase=13, drops=18), frame(210, phase=14, drops=20)]
    return arrive, hold, leave


def forge():
    """The name is poured: white iron runs down through the letters, then skins over above the cloud."""
    name = joined(words(("SKYFORGE", 36),))
    rows = np.arange(H)[:, None]
    stacks = ((18, 34, 13), (36, 24, 11), (238, 26, 12), (256, 38, 11))

    def cloud(a, drift, up):
        for tone, y, step, r in ((("vapour", 2), 82, 23, 15), (("vapour", 3), 87, 29, 13), (("vapour", 5), 91, 25, 10)):
            for k, x in enumerate(range(-20, W + 30, step)):
                bump = (k * 5) % 7
                a.disc(x + (drift * (1 if step == 29 else -1)) % step, y + bump + up, r, c(*tone), r * .62)

    def frame(poured, cool, drift, up=0, flare=0):
        a = Art(W, H)
        for x, top, w in stacks:
            y = top + up
            a.rect(x - w // 2, y, w, 88 - top, c("forged", 2))
            a.rect(x - w // 2, y, 2, 88 - top, c("forged", 4))
            a.rect(x + w // 2 - 2, y, 2, 88 - top, c("forged", 1))
            a.rect(x - w // 2 - 1, y, w + 2, 3, c("forged", 5))
            for band in range(y + 12, min(H, 86 + up), 13):
                a.rect(x - w // 2, band, w, 2, c("scorch", 3))
            tall = 11 + (flare + x) % 3 * 5
            for k in range(tall):
                half = max(1, round((w / 2 - 1) * (1 - k / tall)))
                a.rect(x - half + ((k + flare) % 5) // 3, y - 1 - k, half * 2, 1, c("fire", 5 if k < tall * .3 else 4 if k < tall * .65 else 3))
        cloud(a, drift, up)
        halo(a)
        m = name & (rows < 36 + poured * 32)
        solid(a, name if poured >= 1 else m, 2, c("scorch", 0))
        ring = outline(m, True) & ~name
        a.a[ring] = c("scorch", (3, 2, 1, 0)[min(3, cool)] if cool < 4 else 0)
        ramps = ((("fire", 6), ("fire", 5), ("fire", 5), ("fire", 4)), (("fire", 5), ("fire", 5), ("fire", 4), ("fire", 3)),
                 (("mylar", 3), ("fire", 5), ("fire", 4), ("fire", 3)), (("ivory", 5), ("mylar", 3), ("fire", 4), ("fire", 3)))
        banded(a, m, tuple((y, c(*ink)) for y, ink in zip((0, 46, 54, 61), ramps[min(3, cool)])))
        if poured < 1:
            edge = 36 + round(poured * 32)
            tip = name & (rows >= edge) & (rows < edge + 6) & ((np.arange(W)[None] * 7) % 11 < 4)
            a.a[tip] = c("fire", 6)
        return halo(a)

    arrive = [frame(0, 0, 0, 34), frame(.12, 0, 1, 10, 1), frame(.42, 0, 2, 0, 2), frame(.75, 0, 3, 0, 3), frame(1, 0, 4, 0, 4), frame(1, 1, 5, 0, 5)]
    hold = [frame(1, 2, 6, 0, 6), *[frame(1, 3, 7 + k, 0, 7 + k) for k in range(5)]]
    leave = [frame(1, 3, 12, 8, 12), frame(.6, 3, 13, 30, 13), frame(.2, 3, 14, 58, 14)]
    return arrive, hold, leave


def meridian():
    """One bright line is ruled down the field, and the letters step out from it to either side."""
    lines = words(("ZERO", 6)), words(("MERIDIAN", 52))

    def frame(line, spread, shine=0, out=0):
        a = Art(W, H)
        arc = round(132 * min(1, line))
        for x in range(MID - arc, MID + arc):
            y = 46 + round(((x - MID) / 60) ** 2)
            a.rect(x, y - 3, 1, 1, c("cobalt", 1))
            a.rect(x, y - 2, 1, 1, c("cobalt", 2))
            a.rect(x, y - 1, 1, 2, c("cobalt", 3))
            if (x - MID) % 22 == 0:
                a.rect(x, y - 6, 1, 4, c("cobalt", 3))
        rule = round(H / 2 * min(1, line * 1.4))
        body = Art(W, H)
        if spread is not None:
            for letters in lines:
                for m, cx in letters:
                    shut = round((MID - cx) * (1 - spread))
                    moved = shift(m, shut, 0) if shut else m
                    solid(body, moved, 2, c("chrome", 1))
                for m, cx in letters:
                    shut = round((MID - cx) * (1 - spread))
                    moved = shift(m, shut, 0) if shut else m
                    top = np.argmax(moved.any(1))
                    banded(body, moved, ((0, c("chrome", 5)), (top + 14, c("alloy", 5)), (top + 21, c("chrome", 4)), (top + 27, c("chrome", 3))))
        a.rect(MID - 1, 52 - rule, 2, rule * 2, c("cobalt", 4))
        a.rect(MID - 2, 52 - rule, 1, rule * 2, c("cobalt", 2))
        a.rect(MID + 1, 52 - rule, 1, rule * 2, c("cobalt", 2))
        a.blit(body)
        if shine is not None and line >= 1:
            glint = MID + shine
            y = 46 + round((shine / 60) ** 2)
            for k in range(1, 9):
                for dx, dy in ((k, 0), (-k, 0), (0, k), (0, -k)):
                    a.px(glint + dx, y + dy, c("cobalt", 4 if k < 5 else 3))
            a.rect(glint - 2, y - 2, 5, 5, c("dawn", 6))
            a.rect(glint - 1, y - 3, 3, 7, c("dawn", 7))
            a.rect(glint - 3, y - 1, 7, 3, c("dawn", 7))
        return halo(a)

    arrive = [frame(.2, None, None), frame(.6, None, None), frame(1, .0), frame(1, .45), frame(1, .82), frame(1, 1.04)]
    hold = [frame(1, 1, s) for s in (8, 24, 42, 62, 84, 106)]
    leave = [frame(1, .7, None), frame(.7, .2, None), frame(.25, None, None)]
    return arrive, hold, leave


PLACES = (shallows, wall, crown, monsoon, forge, meridian)
BEATS = ((70, 100, 70), (70, 100, 70), (80, 100, 70), (60, 100, 70), (70, 100, 70), (60, 90, 70))


HEAD_W, HEAD_H = 177, 30


def sea_lines(a, y, rows, seed=0):
    for row in range(rows):
        x = (seed + row * 11) % 9
        while x < a.w:
            run = 5 + (x * 7 + row * 5) % 9
            a.rect(x, y + row * 2, min(run, a.w - x), 1, INK_SOFT if row < 1 else INK_FAINT)
            x += run + 3 + (x + row) % 4


def ridge(a, points, foot, ink=INK, hatch=3, side=1):
    """A drawn skyline: its line, and the shaded flank ruled below it."""
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        for x in range(x0, x1):
            y = round(y0 + (y1 - y0) * (x - x0) / (x1 - x0))
            falling = (y1 - y0) * side > 0
            if falling and x % hatch == 0:
                a.rect(x, y, 1, foot - y, INK_SOFT)
            elif not falling and x % (hatch * 3) == 0:
                a.rect(x, y + 3, 1, max(0, (foot - y) // 3), INK_FAINT)
    a.path(points, ink)


def head_shallows(a):
    a.ring(92, 23, 12, 1, INK_SOFT)
    a.rect(78, 23, 30, 13, (0, 0, 0, 0))
    for k in range(-4, 5):
        x = 92 + k * 6
        a.line(x if k else 92, 8 - abs(k) // 3, 92 + round(k * 7.4), 3 + abs(k), INK_FAINT)
    ridge(a, [(8, 23), (18, 17), (31, 11), (44, 13), (54, 19), (66, 23)], 23)
    ridge(a, [(118, 23), (131, 17), (143, 15), (155, 19), (166, 23)], 23)
    for x, y, lean in ((26, 13, -1), (38, 12, 1), (142, 15, 1)):
        top = y - 9
        a.line(x, y, x + lean * 3, top, INK)
        for dx, dy in ((-6, 3), (-5, -1), (5, -1), (6, 3), (0, -3)):
            a.line(x + lean * 3, top, x + lean * 3 + dx, top + dy, INK)
    a.rect(0, 23, a.w, 1, INK)
    sea_lines(a, 25, 3)


def head_wall(a):
    for x in range(0, a.w):
        if (x // 6) % 2 == 0:
            a.rect(x, 12, 1, 2, INK)
    a.rect(0, 14, a.w, 1, INK)
    for row, y in enumerate((18, 22)):
        a.rect(0, y, a.w, 1, INK_FAINT)
        for x in range(row * 5 + 3, a.w, 11):
            a.rect(x, y - 3, 1, 3, INK_FAINT)
    for x in (30, 33, 142, 145):
        a.line(x, 11, x, 2 if x < 100 else 4, INK)
    a.path([(20, 3), (31, 0), (60, 4), (20, 4)], INK)
    a.line(56, 4, 56, 9, INK_SOFT)
    a.path([(116, 6), (143, 2), (155, 6), (116, 6)], INK)
    a.line(119, 6, 119, 10, INK_SOFT)
    a.path([(95, 0), (88, 5), (93, 6), (85, 13)], RED_DEEP, t=2)
    a.rect(0, 24, a.w, 1, INK)
    sea_lines(a, 26, 2, 4)


def head_crown(a):
    ridge(a, [(0, 24), (14, 17), (24, 13), (30, 5), (36, 8), (43, 1), (52, 7), (60, 4), (69, 9), (76, 11), (79, 24)], 24)
    ridge(a, [(98, 24), (101, 11), (109, 8), (117, 2), (125, 8), (134, 4), (141, 10), (150, 9), (160, 17), (176, 24)], 24, side=-1)
    a.box(83, 12, 12, 13, INK)
    for x in (86, 89, 92):
        a.rect(x, 13, 1, 11, INK_SOFT)
    a.rect(82, 9, 2, 3, INK)
    a.rect(94, 9, 2, 3, INK)
    a.rect(88, 4, 2, 2, RED_DEEP)
    a.rect(0, 24, a.w, 1, INK)
    sea_lines(a, 26, 2, 2)


def head_monsoon(a):
    def ship(x, y, k):
        hull = [(x - 22 * k // 2, y - 3), (x + 24 * k // 2, y - 4), (x + 19 * k // 2, y), (x - 19 * k // 2, y)]
        a.poly([(px, py) for px, py in hull], INK)
        a.rect(x - 6 * k // 2, y - 7, 11 * k // 2, 4, INK)
        a.rect(x - 2 * k // 2, y - 5 - 4 * k, 3, 4 * k, INK)
        a.rect(x - 5, y - 6 - 3 * k, 9, 1, INK)
        for gun, turn in ((-13 * k // 2, -1), (11 * k // 2, 1)):
            a.rect(x + gun, y - 5, 4, 2, INK)
            a.line(x + gun + (3 if turn > 0 else 0), y - 5, x + gun + turn * 7, y - 7, INK)
    for x in range(-30, a.w + 20, 7):
        n = (x * 13) % 5
        a.line(x + 12, n, x + 4, 14 + n, INK_FAINT, dash=(5, 3))
    ship(88, 23, 3)
    ship(22, 22, 1)
    ship(154, 22, 1)
    a.rect(0, 23, a.w, 1, INK)
    sea_lines(a, 25, 3, 6)


def head_forge(a):
    for x, top, w in ((38, 5, 6), (48, 1, 7), (60, 8, 5), (112, 7, 5), (121, 2, 7), (133, 5, 6)):
        a.rect(x, top, w, 22 - top, INK)
        a.rect(x + 1, top + 1, 1, 21 - top, c("ivory", 4))
        for y in range(top + 5, 22, 5):
            a.rect(x + 2, y, w - 2, 1, RED_DEEP)
    a.poly([(70, 22), (74, 11), (82, 11), (86, 5), (90, 5), (94, 11), (102, 11), (106, 22)], INK)
    a.rect(83, 15, 10, 6, RED_DEEP)
    for x in range(77, 101, 4):
        if not 81 < x < 93:
            a.rect(x, 14, 2, 3, c("ivory", 4))
    for tone, y, step, r in ((INK, 27, 15, 9), (INK_SOFT, 30, 19, 9)):
        for k, x in enumerate(range(-3, a.w + 12, step)):
            up = (k * 5) % 4
            a.disc(x, y - up, r, c("ivory", 4), r * .7)
            a.ring(x, y - up, r, 1, tone, r * .7)
            a.disc(x, y - up + 3, r - 1, c("ivory", 4), r * .7)


def head_meridian(a):
    for x in range(a.w):
        y = 19 + round(((x - 88) / 27) ** 2)
        a.rect(x, y, 1, 1, INK)
        if x % 2:
            a.rect(x, y - 2, 1, 1, INK_FAINT)
        if x % 3 == 0:
            a.rect(x, y + 2, 1, max(0, 30 - y), INK_FAINT)
    a.line(88, 0, 88, 29, RED_DEEP)
    a.rect(85, 7, 7, 4, INK)
    for x in (68, 97):
        a.box(x, 6, 12, 6, INK)
        for k in (3, 6, 9):
            a.rect(x + k, 6, 1, 6, INK_SOFT)
        a.rect(80 if x < 88 else 92, 8, 5, 1, INK)
    for k in range(17):
        x, y = (k * 47 + 9) % a.w, (k * 13) % 15
        if abs(x - 88) > 24:
            a.px(x, y, INK)
            if k % 4 == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a.px(x + dx, y + dy, INK_SOFT)


SEAL_W, SEAL_H = 116, 50


def seal(k):
    """CLEARED, struck with each harbour master's own die."""
    a, r = Art(SEAL_W, SEAL_H), RED_DEEP
    cx, cy = SEAL_W // 2, SEAL_H // 2
    word, tall = FACE_D.mask("CLEARED", 0), 14
    at = 18
    y, x = np.mgrid[0:SEAL_H, 0:SEAL_W] + .5
    if k == 0:
        turn = np.arctan2((y - cy) / 24, (x - cx) / 57)
        d = np.hypot((x - cx) / 57, (y - cy) / 24) - .04 * np.cos(turn * 22)
        a.mask((d < .96) & (d > .88), r)
        for n, wide in ((0, 15), (1, 9)):
            for w in range(-wide, wide):
                a.rect(cx + w * 2, 36 + n * 4 + (w % 4 > 1), 2, 1, r)
        a.poly([(cx - 15, 14), (cx - 7, 9), (cx + 1, 11), (cx + 8, 8), (cx + 15, 14)], r)
    elif k == 1:
        a.box(2, 8, 112, 35, r, 2)
        for px in range(2, 113, 12):
            a.rect(px, 3, 7, 5, r)
        a.rect(6, 37, 104, 1, r)
        a.path([(cx + 3, 10), (cx - 3, 14), (cx + 2, 14), (cx - 4, 18)], r, t=2)
        at = 20
    elif k == 2:
        points = [(3, 47), (3, 15), (14, 20), (22, 8), (35, 15), (46, 4), (58, 12), (70, 4), (81, 15), (94, 8), (102, 20), (113, 15), (113, 47)]
        for t in (0, 1):
            a.path([(px, py + t) for px, py in points], r)
        a.rect(3, 45, 111, 2, r)
        a.rect(3, 15, 2, 32, r)
        a.rect(112, 15, 2, 32, r)
        a.rect(7, 42, 103, 1, r)
        at = 23
    elif k == 3:
        a.mask(np.pad(np.ones((40, 110), bool), ((5, 5), (3, 3))), r)
        for px in range(8, 110, 11):
            for py in (8, 40):
                a.rect(px, py, 2, 2, (0, 0, 0, 0))
        a.rect(3, 5, 3, 3, (0, 0, 0, 0))
        a.rect(110, 5, 3, 3, (0, 0, 0, 0))
        a.rect(3, 42, 3, 3, (0, 0, 0, 0))
        a.rect(110, 42, 3, 3, (0, 0, 0, 0))
        a.box(8, 13, 100, 24, (0, 0, 0, 0))
    elif k == 4:
        a.poly([(12, 9), (104, 9), (114, 25), (104, 42), (12, 42), (2, 25)], r)
        a.poly([(14, 11), (102, 11), (111, 25), (102, 40), (14, 40), (5, 25)], (0, 0, 0, 0))
        for px, up in ((cx - 9, 8), (cx, 11), (cx + 9, 8)):
            for n in range(up):
                half = max(1, round(3.4 * (1 - n / up)))
                a.rect(px - half + (n % 4) // 2, 10 - n if up < 11 else 11 - n, half * 2, 1, r)
        a.rect(20, 37, 76, 1, r)
        at = 19
    else:
        for rx, ry, t in ((57, 24, 2), (52, 20, 1)):
            a.ring(cx, cy, rx, t, r, ry)
        for px in range(cx - 40, cx + 41, 10):
            a.rect(px, 13, 1, 3 if px != cx else 5, r)
            a.rect(px, 34, 1, 3, r)
        a.rect(cx - 41, 15, 82, 1, r)
        a.rect(cx - 41, 34, 82, 1, r)
        a.rect(cx, 0, 1, 14, r)
        a.rect(cx, 36, 1, 14, r)
    a.mask(word, (0, 0, 0, 0) if k == 3 else r, cx - word.shape[1] // 2, at)
    image, out = worn(a.a), np.zeros((SEAL_H + 5, SEAL_W, 4), np.uint8)
    for px in range(SEAL_W):
        drop = 4 - px // 29 if k % 2 else px // 29
        out[drop:drop + SEAL_H, px] = image[:, px]
    return out


def build():
    heads = []
    for draw in (head_shallows, head_wall, head_crown, head_monsoon, head_forge, head_meridian):
        a = Art(HEAD_W, HEAD_H)
        draw(a)
        heads.append(a.a)
    plain = [(f"sector{k + 1}", k, k) for k in range(6)]
    ase.write(ART / "ui/letterhead.aseprite", (HEAD_W, HEAD_H), [("art", heads)], [100] * 6, plain, [], SWATCHES)
    ase.write(ART / "ui/stamp_cleared.aseprite", (SEAL_W, SEAL_H + 5), [("art", [seal(k) for k in range(6)])], [100] * 6, plain, [], SWATCHES)
    for k, (place, beat) in enumerate(zip(PLACES, BEATS)):
        parts = place()
        frames = [f.a for part in parts for f in part]
        times = [ms for part, ms in zip(parts, beat) for _ in part]
        a, h = len(parts[0]), len(parts[1])
        tags = [("arrive", 0, a - 1), ("hold", a, a + h - 1), ("leave", a + h, len(frames) - 1)]
        ase.write(ART / f"ui/place_sector{k + 1}.aseprite", (W, H), [("art", frames)], times, tags, [], SWATCHES)
