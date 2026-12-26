"""STORM ATLAS: the mark, its one-line version and the icon. The O is the chart symbol for a cyclone."""
import numpy as np

import ase
from draw import Art, inside, outline, rounded, shift
from faces import face, write
from palette import ART
from tone import INK, NIGHT, PAPER, RED, SWATCHES, c

CAP, THICK, THIN = 40, 13, 4


def grid(w, h=CAP):
    y, x = np.mgrid[0:h, 0:w] + .5
    return x, y


def box(w, x0, y0, x1, y1, h=CAP):
    m = np.zeros((h, w), bool)
    m[y0:y1, x0:x1] = True
    return m


def slant(w, xa, xb, width, y0=0, y1=CAP):
    """A stroke from xa at the top to xb at the bottom, cut level at both ends."""
    x, y = grid(w)
    left = xa + (xb - xa) * (y - y0) / (y1 - y0)
    return (x >= left) & (x < left + width) & (y >= y0) & (y < y1)


def ellipse(w, cx, cy, rx, ry, h=CAP):
    x, y = grid(w, h)
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1


def letter_s():
    w = 34
    x, y = grid(w)
    upper = ellipse(w, 17, 11, 17, 11) & ~ellipse(w, 19.5, 9.5, 9.5, 5.5) & ~((x > 20) & (y > 13))
    lower = ellipse(w, 17, 29, 17, 11) & ~ellipse(w, 14.5, 30.5, 9.5, 5.5) & ~((x < 14) & (y < 27))
    return upper | lower | box(w, 29, 9, 34, 14) & (x > 29.5) | box(w, 0, 26, 5, 31) & (x < 4.5)


def letter_t():
    w = 34
    return box(w, 0, 0, w, THIN) | box(w, 0, 0, THIN, 11) | box(w, w - THIN, 0, w, 11) | box(w, 10, 0, 10 + THICK, CAP)


def cyclone(size=40, arms=True, lean=4.0, hole=(11, 15)):
    """Ring heavy on the left, with two trailing arms. Canvas is size + 16 wide so the arms have room."""
    w = size + 16
    r = size / 2
    cx, cy = w / 2, r
    x, y = grid(w, size)
    ring = ellipse(w, cx, cy, r, r, size) & ~ellipse(w, cx + lean * size / 40, cy, hole[0] * size / 40, hole[1] * size / 40, size)
    if not arms:
        return ring
    out = ring.copy()
    for sign in (1, -1):
        ox, oy = cx, cy + sign * r * .75
        d = np.hypot(x - ox, y - oy)
        turn = np.degrees(np.arctan2(sign * (x - ox), -sign * (y - oy)))
        half = (3.4 - 2.2 * np.clip(turn / 43, 0, 1)) * size / 40
        out |= (np.abs(d - r * 1.75 + half) < half) & (turn > -8) & (turn < 43)
    return out


def letter_r():
    w = 38
    x, y = grid(w)
    bowl = (box(w, 0, 0, 27, 23) | ellipse(w, 27, 11.5, 11, 11.5)) & ~(box(w, 0, THIN, 27, 23 - THIN) | ellipse(w, 27, 11.5, 11 - THIN, 11.5 - THIN))
    return box(w, 0, 0, THICK, CAP) | bowl | slant(w, 15, 26, 12, 21, CAP)


def letter_m():
    w = 50
    return box(w, 0, 0, THICK, CAP) | slant(w, 13, 26, 7, 0, 30) | slant(w, 39, 29, THIN, 0, 30) | box(w, w - 5, 0, w, CAP)


def letter_a():
    w = 42
    return slant(w, 15, 0, 5) | slant(w, 15, 29, THICK) | box(w, 6, 25, 34, 25 + THIN)


def letter_l():
    w = 30
    return box(w, 0, 0, THICK, CAP) | box(w, 0, CAP - THIN, w, CAP) | box(w, w - THIN, CAP - 11, w, CAP)


def letter_b():
    w = 36
    upper = (box(w, 0, 0, 22, 22) | ellipse(w, 22, 11, 10, 11)) & ~(box(w, 0, THIN, 22, 22 - THIN) | ellipse(w, 22, 11, 10 - THIN, 11 - THIN))
    lower = (box(w, 0, 18, 23, CAP) | ellipse(w, 23, 29, 13, 11)) & ~(box(w, 0, 18 + THIN, 23, CAP - THIN) | ellipse(w, 23, 29, 13 - THIN, 11 - THIN))
    return box(w, 0, 0, THICK, CAP) | upper | lower


def letter_c():
    w = 38
    x, y = grid(w)
    return ellipse(w, 20, 20, 20, 20) & ~ellipse(w, 24, 20, 11, 15) & ~((x > 26) & (np.abs(y - 20) < 7)) & (x < 37)


def letter_d():
    w = 38
    return box(w, 0, 0, THICK, CAP) | ((box(w, 0, 0, 18, CAP) | ellipse(w, 18, 20, 20, 20)) & ~(box(w, 0, THIN, 18, CAP - THIN) | ellipse(w, 18, 20, 20 - THIN - 1, 20 - THIN)))


GRADES = dict(S=letter_s, A=letter_a, B=letter_b, C=letter_c, D=letter_d)


def word(letters, gap=5):
    width = sum(m.shape[1] for m in letters) + gap * (len(letters) - 1)
    out = np.zeros((CAP, width), bool)
    x = 0
    for m in letters:
        out[:, x:x + m.shape[1]] |= m
        x += m.shape[1] + gap
    return out


def storm_word():
    o = cyclone()
    letters = [letter_s(), letter_t(), None, letter_r(), letter_m()]
    out = np.zeros((CAP, 34 + 5 + 34 + 5 + 40 + 7 + 38 + 5 + 50), bool)
    x = 0
    for m in letters:
        if m is None:
            out[:, x - 8:x + 48] |= o
            x += 47
        else:
            out[:, x:x + m.shape[1]] |= m
            x += m.shape[1] + 5
    return out


def atlas_word():
    return word([letter_a(), letter_t(), letter_l(), letter_a(), letter_s()], 4)


def engrave(mask, face_colour, line_colour, foot_colour, start=25):
    """Flat face; the lower part is ruled like the sea on an engraved chart, lines closing up toward the foot."""
    h, w = mask.shape
    out = np.zeros((h, w, 4), np.uint8)
    out[mask] = face_colour
    for row in (start, start + 4, start + 7, start + 10, start + 12):
        if row < h:
            out[row][mask[row]] = line_colour
    out[start + 13:][mask[start + 13:]] = foot_colour
    return out


def raised(image, shadow, depth=3, rim=None):
    """Hard shadow to the lower right, and an optional dark keyline so the letters hold on any ground."""
    h, w = image.shape[:2]
    pad = depth + 2
    out = np.zeros((h + pad * 2, w + pad * 2, 4), np.uint8)
    solid = np.zeros(out.shape[:2], bool)
    solid[pad:pad + h, pad:pad + w] = image[..., 3] > 0
    for k in range(depth, 0, -1):
        out[shift(solid, k, k)] = shadow
    if rim:
        out[outline(solid, True)] = rim
    out[pad:pad + h, pad:pad + w][image[..., 3] > 0] = image[image[..., 3] > 0]
    return out, pad


def scale_bar(width, a, b, rule):
    art = Art(width, 5)
    art.rect(0, 0, width, 1, rule)
    art.rect(0, 4, width, 1, rule)
    for k in range(0, width, 8):
        art.rect(k, 1, 8, 3, a if (k // 8) % 2 == 0 else b)
    art.rect(0, 0, 1, 5, rule)
    art.rect(width - 1, 0, 1, 5, rule)
    return art.a


def year_stamp(colour):
    """2026 in a date-stamp ring, pressed a little unevenly."""
    art = Art(31, 31)
    art.ring(15.5, 15.5, 15.5, 2, colour)
    art.ring(15.5, 15.5, 11.5, 1, colour)
    write(art, 16, 12, "2026", "label", colour, align="centre")
    for px, py in ((6, 2), (7, 2), (26, 23), (27, 22), (3, 22), (15, 29), (16, 29), (24, 4)):
        art.px(px, py, (0, 0, 0, 0))
    for k in range(5):
        art.px(8 + k * 3, 20 + (k % 2), colour)
    return art.a


def lockup(dark=True):
    """Layers of the stacked mark, bottom first, all on one canvas."""
    storm, atlas = storm_word(), atlas_word()
    if dark:
        top = engrave(storm, c("ivory", 5), c("ivory", 3), c("ivory", 4))
        low = engrave(atlas, c("oxblood", 4), c("oxblood", 2), c("oxblood", 3))
        shade, rim = c("table", 0), c("table", 0)
        bar = scale_bar(storm.shape[1] - 44, c("ivory", 4), c("table", 1), c("ivory", 4))
        stamp = year_stamp(c("brass", 4))
    else:
        top = engrave(storm, INK, c("slate", 3), c("slate", 2))
        low = engrave(atlas, RED, c("oxblood", 5), c("oxblood", 3))
        shade, rim = None, None
        bar = scale_bar(storm.shape[1] - 44, INK, PAPER, INK)
        stamp = year_stamp(c("oxblood", 3))
    w, h = 250, CAP * 2 + 28
    layers = {}
    for name, image, x, y in (("storm", top, 0, 0), ("atlas", low, 0, CAP + 13)):
        art = Art(w, h)
        if dark:
            lifted, pad = raised(image, shade, 3, rim)
            art.blit(lifted, x + 4 - pad, y + 4 - pad)
        else:
            art.blit(image, x + 4, y + 4)
        layers[name] = art.a
    art = Art(w, h)
    art.blit(bar, 4, CAP + 8)
    layers["scale"] = art.a
    art = Art(w, h)
    art.blit(stamp, 4 + atlas.shape[1] + 9, CAP + 13 + 7)
    layers["year"] = art.a
    return (w, h), [(n, [layers[n]]) for n in ("scale", "atlas", "storm", "year")]


def compact(dark=True):
    """One line for headers and the pause screen: display face, with the cyclone as its O."""
    f = face("display")
    art = Art(150, 20)
    a, b, shade = (c("ivory", 5), c("oxblood", 4), c("table", 0)) if dark else (INK, RED, None)
    x = write(art, 2, 2, "ST", "display", a, shade)
    body = cyclone(14, arms=False, lean=1.6, hole=(3.2, 5.2))
    cols = np.nonzero(body.any(0))[0]
    ring = np.pad(body[:, cols.min():cols.max() + 1], ((0, 0), (2, 2)))
    for px, py in ((14, 0), (15, 0), (16, 1), (17, 2), (17, 3)):
        ring[py, px] = ring[13 - py, 17 - px] = True
    if shade:
        for d in ((1, 1), (1, 0), (0, 1)):
            art.mask(ring, shade, x + d[0], 2 + d[1])
    art.mask(ring, a, x, 2)
    x = write(art, x + ring.shape[1] + 2, 2, "RM", "display", a, shade)
    write(art, x + 7, 2, "ATLAS", "display", b, shade)
    return art.a


ICON16 = """
.rrrrrrrrrrrrrr.
rrrrrrrrrrrrrrrr
rrrrrwwwwwwrwwrr
rrrwwwwwwwwwwrrr
rrwwwwwrrrwwwrrr
rrwwwwrrrrrwwwrr
rwwwwwrrrrrwwwrr
rwwwwwrrrrrwwwrr
rwwwwwrrrrrwwwrr
rrwwwwrrrrrwwwrr
rrwwwwwrrrwwwrrr
rrrwwwwwwwwwwrrr
rrwwrwwwwwwrrrrr
rrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrrr
.rrrrrrrrrrrrrr.
"""


def icon(size=64):
    """App icon: the cyclone in ivory on vermilion, isobars closing round it."""
    art = Art(size, size)
    art.mask(rounded(size, size, 6), c("oxblood", 4))
    for r in (27, 34, 42, 51):
        art.ring(size / 2 + 5, size / 2 - 3, r, 1, c("oxblood", 3))
    art.a[~rounded(size, size, 6)] = 0
    mark = cyclone(40)
    x0, y0 = (size - mark.shape[1]) // 2, (size - 40) // 2
    art.mask(shift(np.pad(mark, ((0, 4), (0, 4))), 2, 2), c("oxblood", 2), x0, y0)
    art.mask(mark, c("ivory", 5), x0, y0)
    low = mark.copy()
    low[:28] = False
    art.mask(low, c("ivory", 4), x0, y0)
    return art.a


def icon16():
    art = Art(16, 16)
    key = {"w": c("ivory", 5), "r": c("oxblood", 4)}
    for y, row in enumerate(ICON16.strip().splitlines()):
        for x, ch in enumerate(row):
            if ch in key:
                art.px(x, y, key[ch])
    return art.a


def build(save):
    for name, dark in (("logo", True), ("logo_print", False)):
        size, layers = lockup(dark)
        ase.write(ART / f"ui/{name}.aseprite", size, layers, [100], (), (), SWATCHES)
    frames = [compact(True), compact(False)]
    ase.write(ART / "ui/logo_compact.aseprite", (150, 20), [("mark", frames)], [100, 100], [("dark", 0, 0), ("print", 1, 1)], (), SWATCHES)
    ase.write(ART / "ui/icon.aseprite", (64, 64), [("mark", [icon()])], [100], (), (), SWATCHES)
    ase.write(ART / "ui/icon_small.aseprite", (16, 16), [("mark", [icon16()])], [100], (), (), SWATCHES)
    sheet = Art(560, 180, c("cloud", 1))
    sheet.rect(280, 0, 280, 180, PAPER)
    for x, name in ((8, "logo"), (288, "logo_print")):
        sheet.blit(ase.Source(ART / f"ui/{name}.aseprite").frame(), x, 6)
    src = ase.Source(ART / "ui/logo_compact.aseprite")
    sheet.blit(src.tagged("dark"), 8, 150)
    sheet.blit(src.tagged("print"), 288, 150)
    for x in (200, 480):
        sheet.blit(ase.Source(ART / "ui/icon.aseprite").frame(), x, 112)
        sheet.blit(ase.Source(ART / "ui/icon_small.aseprite").frame(), x - 22, 160)
    save(sheet, "logo-sheet", (1, 3))
