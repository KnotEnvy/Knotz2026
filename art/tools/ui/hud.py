"""HUD kit for the field, the phone sill, and the instruments that furnish the side panels."""
import numpy as np

import ase
from draw import Art, rounded
from faces import write
from kit import dropped, grid, save, states
from palette import ART
from tone import NIGHT, SWATCHES, c


LIFE = """
.....w.....
.....w.....
....iwi....
....iai....
....iwi....
.b.iiwii.b.
bbriiwiirbb
bbbiiwiibbb
.b..iwi..b.
...bi.ib...
...bb.bb...
"""
BOMB = """
b..b..b
bbbibbb
..iwi..
.iwwwi.
.rrrrr.
.iwwti.
.iwtti.
..ttg..
...g...
"""
SHIELD = """
ZZZZZZZ
ZzzwzzZ
ZzwwzzZ
ZzwzzzZ
ZzzzzzZ
.ZzzzZ.
..ZzZ..
...Z...
"""
MARKER = """
..w..
.www.
wwiww
w.i.w
"""
FLAG = """
.r.
rrr
rrr
.r.
"""
ROLL = """
.....aaaaa.......
...aa.....aa.....
..a.........a....
.a.......w...a...
........ww.y.a.y.
.ww.....w...yay..
..wwww.ww....y...
....wwwwww.......
......wrwwww.....
......ttttwwww...
..........tttww..
.............tt..
"""
NOVA = """
.......y.......
..y....y....y..
...y...h...y...
....h.HHH.h....
.....HwwwH.....
....HwwwwwH....
yyhHHwwwwwHHhyy
....HwwwwwH....
.....HwwwH.....
....h.HHH.h....
...y...h...y...
..y....y....y..
.......y.......
"""
BARRIER = """
....ZZZZZZZ....
..ZZ.......ZZ..
.Z...zzzzz...Z.
Z..zz.....zz..Z
Z.z.........z.Z
Z.z....w....z.Z
Z.z...iwi...z.Z
..z...iwi...z..
.....biwib.....
....bbiwibb....
....bb.a.bb....
"""
STORM = """
.....JJJJ......
...JJ....J..w..
..J.......ww...
.J.......ww....
.J......wwwww..
J..........ww.J
J.........ww..J
.........ww..J.
........w...J..
.......w..JJ...
.....JJJJJ.....
"""
SPECIALS = dict(nova=NOVA, barrier=BARRIER, storm=STORM)
PAUSE = """
ww.ww
ww.ww
ww.ww
ww.ww
ww.ww
ww.ww
"""


def slanted(w, rows, colours):
    """A vane: each pair of rows sits one pixel left of the pair above."""
    a = Art(w + 2, rows)
    for row in range(rows):
        a.rect((rows - 1 - row) // 2, row, w, 1, colours[min(len(colours) - 1, row * len(colours) // rows)])
    return a.a


def hull_pips():
    return [dropped(slanted(6, 8, [c("ivory", 5), c("ivory", 5), c("ivory", 5), c("ivory", 3)])),
            dropped(slanted(6, 8, [c("slate", 1)])),
            dropped(slanted(6, 8, [c("oxblood", 5), c("oxblood", 4), c("oxblood", 4), c("oxblood", 3)]))]


def wake_vanes():
    return [dropped(slanted(3, 6, [c("slate", 1)])),
            dropped(slanted(3, 6, [c("glass", 3), c("glass", 2), c("glass", 2)])),
            dropped(slanted(3, 6, [c("ivory", 5), c("ivory", 5), c("glass", 3)]))]


def wake_sheets():
    """The same vane struck large for a phone's lower board."""
    return [slanted(9, 12, [c("slate", 1)]),
            slanted(9, 12, [c("glass", 3), c("glass", 2), c("glass", 2), c("glass", 1)]),
            slanted(9, 12, [c("ivory", 5), c("ivory", 5), c("ivory", 5), c("glass", 3)])]


def boss_bar(width=122):
    """Three phases end to end, brass stops between them. Returns frame, phase rectangles."""
    a = Art(width, 7)
    a.mask(rounded(width, 7, 1), NIGHT)
    a.rect(1, 1, width - 2, 5, c("table", 2))
    a.rect(1, 1, width - 2, 1, c("table", 1))
    third = (width - 2 - 4) // 3
    cells = []
    for k in range(3):
        x = 1 + k * (third + 2)
        cells.append((x, 1, third, 5))
        if k:
            a.rect(x - 2, 0, 2, 7, c("brass", 3))
            a.rect(x - 2, 0, 2, 1, c("brass", 5))
    return a, cells


def hazard(offset=0):
    """Warning chevrons: vermilion on night, cut at forty-five degrees."""
    a = Art(16, 8, NIGHT)
    for y in range(8):
        for x in range(16):
            if (x + y + offset) % 16 < 8:
                a.px(x, y, c("oxblood", 4) if y else c("oxblood", 5))
    return a


def touch_button(symbol, pressed=False):
    a = Art(30, 28)
    a.mask(rounded(28, 24, 6), NIGHT, 1, 3)
    top = 3 if pressed else 0
    a.mask(rounded(28, 24, 6), c("brass", 1), 0, 2)
    a.mask(rounded(28, 22, 6), c("brass", 3), 0, top if pressed else 0)
    a.mask(rounded(24, 18, 4), c("steel", 0) if pressed else c("steel", 1), 2, 2 + top)
    a.rect(6, 2 + top, 16, 1, c("steel", 2) if not pressed else c("steel", 0))
    icon = grid(symbol)
    a.blit(icon, 14 - icon.shape[1] // 2, 11 + top - icon.shape[0] // 2)
    return a


DIAL, SWEEP0, SWEEP = 86, 225.0, 270.0


def dial_face():
    """Wake gauge: brass bezel lit from the upper left, black face, a red index at half where the roll charges."""
    a = Art(DIAL + 3, DIAL + 3)
    r = DIAL / 2
    y, x = np.mgrid[0:DIAL + 3, 0:DIAL + 3] + .5
    d = np.hypot(x - r, y - r)
    a.disc(r + 3, r + 3, r, NIGHT)
    a.mask(d <= r, c("brass", 2))
    rim = (d <= r) & (d > r - 5)
    a.mask(rim & (x + y < DIAL * .8), c("brass", 4))
    a.mask(rim & (x + y < DIAL * .55), c("brass", 5))
    a.mask(rim & (x + y > DIAL * 1.25), c("brass", 1))
    a.mask((d <= r - 4) & (d > r - 6), c("brass", 0))
    a.mask(d <= r - 6, NIGHT)
    for k in range(21):
        t = k / 20
        ang = np.radians(SWEEP0 - SWEEP * t)
        long = k % 5 == 0
        r0, r1 = r - 9, r - (17 if long else 13)
        colour = c("ivory", 4) if t < .5 else c("glass", 3)
        if k == 10:
            colour, r1 = c("oxblood", 4), r - 20
        for step in np.linspace(r1, r0, 14):
            px, py = r + np.cos(ang) * step, r - np.sin(ang) * step
            a.rect(int(px) - (1 if long else 0), int(py), 2 if long else 1, 2 if long else 1, colour)
    band = (d <= r - 21) & (d > r - 24)
    turn = (SWEEP0 - np.degrees(np.arctan2(-(y - r), x - r))) % 360
    a.mask(band & (turn <= SWEEP / 2), c("table", 3))
    a.mask(band & (turn > SWEEP / 2) & (turn <= SWEEP), c("glass", 2))
    write(a, int(r), int(r) + 14, "WAKE", "label", c("ivory", 4), align="centre")
    return a


def dial_needle(t):
    a = Art(DIAL + 3, DIAL + 3)
    r = DIAL / 2
    ang = np.radians(SWEEP0 - SWEEP * t)
    ux, uy = np.cos(ang), -np.sin(ang)
    for k, colour in ((1, c("table", 0)), (0, c("ivory", 5))):
        tip = (r + ux * (r - 12) + k, r + uy * (r - 12) + k)
        base = [(r - uy * 2.2 + k, r + ux * 2.2 + k), (r + uy * 2.2 + k, r - ux * 2.2 + k)]
        tail = (r - ux * 9 + k, r - uy * 9 + k)
        a.poly([tip, base[0], tail, base[1]], colour)
    a.poly([(r + ux * (r - 12), r + uy * (r - 12)), (r + ux * (r - 26) - uy * 1.6, r + uy * (r - 26) + ux * 1.6),
            (r + ux * (r - 26) + uy * 1.6, r + uy * (r - 26) - ux * 1.6)], c("oxblood", 4))
    a.disc(r, r, 4.5, c("brass", 1))
    a.disc(r - .5, r - .5, 3.5, c("brass", 3))
    a.disc(r - 1.5, r - 1.5, 1.2, c("brass", 5))
    return a


def lamp(on):
    a = Art(15, 15)
    a.disc(8.5, 8.5, 6.5, NIGHT)
    a.disc(7, 7, 7, c("brass", 2))
    a.disc(7, 7, 5, c("oxblood", 4) if on else c("oxblood", 1))
    if on:
        a.disc(6, 6, 3, c("oxblood", 5))
        a.disc(5.5, 5.5, 1.2, c("fire", 6))
    else:
        a.disc(5.5, 5.5, 1.2, c("oxblood", 2))
    return a


def drum(cells=3):
    """Counter window: black drums behind a brass frame."""
    w = cells * 11 + 5
    a = Art(w + 2, 19)
    a.mask(rounded(w, 17, 2), NIGHT, 2, 2)
    a.mask(rounded(w, 17, 2), c("brass", 2))
    a.rect(2, 0, w - 4, 1, c("brass", 4))
    a.rect(2, 16, w - 4, 1, c("brass", 1))
    for k in range(cells):
        a.rect(3 + k * 11, 2, 10, 13, NIGHT)
        a.rect(3 + k * 11, 2, 10, 1, c("table", 2))
        a.rect(3 + k * 11, 14, 10, 1, c("table", 1))
    return a


def roll_mark():
    """The roll key's sign cut from amber, for the moment the roll is charged; ivory on the flash."""
    amber = dict(a=c("amber", 4), y=c("amber", 4), w=c("amber", 3), r=c("amber", 3), t=c("amber", 2))
    return [dropped(grid(ROLL, key)) for key in (amber, dict.fromkeys(amber, c("ivory", 5)))]


def build():
    save("hud_life", [dropped(grid(LIFE))])
    save("hud_bomb", [dropped(grid(BOMB))])
    save("hud_shield", [dropped(grid(SHIELD))])
    save("hud_roll", roll_mark(), states(["mark", "flash"]))
    save("hud_marker", [grid(MARKER), np.pad(grid(FLAG), ((0, 0), (1, 1), (0, 0)))], states(["craft", "flag"]))
    save("hud_hull", hull_pips(), states(["full", "empty", "hit"]))
    save("hud_wake", wake_vanes(), states(["empty", "fill", "charged"]))
    save("hud_wake_wide", [dropped(v) for v in wake_sheets()], states(["empty", "fill", "charged"]))
    save("hud_boss", [boss_bar()[0]], slices=[(f"phase{k + 1}", [(0, *cell)], None, None) for k, cell in enumerate(boss_bar()[1])])
    save("hud_hazard", [hazard(k) for k in range(0, 16, 2)], [("scroll", 0, 7)], durations=[60] * 8)
    symbols = dict(roll=ROLL, bomb=NOVA, pause=PAUSE, **SPECIALS)
    save("hud_touch", [touch_button(sym, k) for sym in symbols.values() for k in (False, True)], states([f"{name}{end}" for name in symbols for end in ("", "_down")]))
    face = dial_face()
    needles = [dial_needle(k / 32) for k in range(33)]
    ase.write(ART / "ui/panel_wake_dial.aseprite", (DIAL + 3, DIAL + 3), [("face", [face.a] * 33), ("needle", [n.a for n in needles])], [100] * 33,
              [("sweep", 0, 32)], [("hub", [(0, DIAL // 2, DIAL // 2, 1, 1)], None, None)], SWATCHES)
    save("panel_lamp", [lamp(False), lamp(True)], states(["off", "on"]))
    save("panel_drum", [drum(3)], slices=[(f"cell{k + 1}", [(0, 3 + k * 11, 2, 10, 13)], None, None) for k in range(3)])
