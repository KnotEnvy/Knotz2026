"""HUD kit for the field, the phone sill, and the instruments and chart page that furnish the side panels."""
import numpy as np

import ase
from draw import Art, nine, outline, rounded, shift
from faces import write
from kit import dropped, grid, panel, part, save, states
from palette import ART
from tone import INK, INK_FAINT, INK_SOFT, NIGHT, PAPER, PAPER_LO, RED, RED_DEEP, SWATCHES, c

DROP = c("slate", 0)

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
b.b.b
bbbbb
.iwi.
iwwwi
rrrrr
iwwti
ittgi
.ttg.
..g..
"""
ICONS = dict(power="""
.aaaaa.
ayyyyaA
aywwyaA
aywyyaA
aywaaaA
aAAAAAd
.ddddd.
""", escort="""
...w...
..iwi..
..iwi..
.biwib.
bbiwibb
bb.i.bb
.......
""", sidewinder="""
...w...
..iwi..
..iwi..
..iri..
..iwi..
.bitib.
.b.a.b.
""", signature="""
...y...
...y...
yyyyyyy
.yaaay.
.ya.ay.
ya...ay
.......
""", shield="""
CCCCCCC
CBBwBBC
CBBwBBC
CBwwwBC
.CBwBC.
..CBC..
...C...
""", reflector="""
...Z...
..ZwZ..
.ZwZzZ.
ZwZzzzZ
.ZzzzZ.
..ZzZ..
...Z...
""")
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
....wwwww....
..ww.....ww..
.w.........w.
.w..........w
w...........w
w.....w.....w
w....www....w
....wwwww....
...wwwwwww...
"""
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
    return [dropped(slanted(6, 6, [c("ivory", 5), c("ivory", 5), c("ivory", 3)])),
            dropped(slanted(6, 6, [c("slate", 1)])),
            dropped(slanted(6, 6, [c("oxblood", 5), c("oxblood", 4), c("oxblood", 3)]))]


def wake_vanes():
    return [dropped(slanted(3, 6, [c("slate", 1)])),
            dropped(slanted(3, 6, [c("glass", 3), c("glass", 2), c("glass", 2)])),
            dropped(slanted(3, 6, [c("ivory", 5), c("ivory", 5), c("glass", 3)]))]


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


def blob(points, w, h):
    y, x = np.mgrid[0:h, 0:w] + .5
    m = np.zeros((h, w), bool)
    for cx, cy, rx, ry in points:
        m |= ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
    return m


CHART_W, CHART_H = 178, 236
LAND = [[(30, 52, 22, 15), (46, 60, 16, 12), (22, 66, 12, 10)], [(138, 96, 16, 11), (150, 104, 12, 9)], [(48, 150, 24, 14), (30, 158, 14, 12), (62, 160, 12, 9)],
        [(142, 186, 11, 8)], [(120, 34, 9, 6)]]
LAGOON = [(34, 56, 11, 6), (46, 152, 12, 6)]
ROUTE = [(92, 222), (92, 204), (104, 184), (108, 160), (96, 136), (86, 112), (94, 88), (106, 66), (98, 44), (90, 26)]
NAMES = [("Lantern Cay", 12, 82), ("The Needles", 112, 116), ("Pearl Bank", 22, 178)]


def sector_chart():
    """Plate 01: the reef lanes as printed. Layers: print, then the pencilled route, then the inked run."""
    w, h = CHART_W, CHART_H
    a = Art(w, h)
    shoal, land = np.zeros((h, w), bool), np.zeros((h, w), bool)
    for group in LAND:
        land |= blob(group, w, h)
        shoal |= blob([(x, y, rx + 9, ry + 8) for x, y, rx, ry in group], w, h)
    shoal |= blob([(100, 128, 9, 20), (78, 60, 8, 14), (120, 200, 16, 7)], w, h)
    deep = blob([(x, y, rx + 17, ry + 15) for g in LAND for x, y, rx, ry in g], w, h)
    lagoon = blob(LAGOON, w, h)
    for x in range(10, w, 28):
        a.rect(x, 0, 1, h, c("chart", 2))
    for y in range(8, h, 28):
        a.rect(0, y, w, 1, c("chart", 2))
    a.mask(outline(deep) & ((np.mgrid[0:h, 0:w][1] + np.mgrid[0:h, 0:w][0]) % 3 > 0), c("chart", 1))
    a.mask(shoal, c("chart", 2))
    a.mask(outline(shoal), c("chart", 0))
    a.mask(land, c("sand", 4))
    a.mask(land & shift(~land, 1, 1), c("sand", 3))
    a.mask(lagoon, c("chart", 2))
    a.mask(outline(land & ~lagoon) | (outline(lagoon) & land), INK)
    yy, xx = np.mgrid[0:h, 0:w]
    for cx, cy in ((84, 150), (70, 134), (118, 74), (126, 60), (60, 100), (66, 30), (132, 150), (150, 140)):
        a.rect(cx - 1, cy, 3, 1, INK_FAINT)
        a.rect(cx, cy - 1, 1, 3, INK_FAINT)
    rose = (150, 32)
    for k, (dx, dy) in enumerate(((0, -1), (1, 0), (0, 1), (-1, 0))):
        a.line(rose[0], rose[1], rose[0] + dx * (13 if k == 0 else 9), rose[1] + dy * (13 if k == 0 else 9), INK)
    for dx, dy in ((1, -1), (1, 1), (-1, 1), (-1, -1)):
        a.line(rose[0], rose[1], rose[0] + dx * 5, rose[1] + dy * 5, INK_SOFT)
    a.ring(rose[0] + .5, rose[1] + .5, 7.5, 1, INK_SOFT)
    write(a, rose[0] - 2, rose[1] - 23, "N", "text", INK)
    for text, x, y in NAMES:
        write(a, x, y, text, "text", INK_SOFT)
    plan = Art(w, h)
    plan.path(ROUTE, INK_SOFT, dash=(3, 3))
    fx, fy = ROUTE[-1]
    plan.box(fx - 4, fy - 9, 9, 9, RED_DEEP)
    plan.line(fx - 2, fy - 7, fx + 2, fy - 3, RED_DEEP)
    plan.line(fx + 2, fy - 7, fx - 2, fy - 3, RED_DEEP)
    sx, sy = ROUTE[0]
    plan.ring(sx + .5, sy + 4.5, 4.5, 1, INK)
    return a, plan


def route_inked(progress):
    """The run so far, drawn over the pencilled route in solid red, an aircraft at its head."""
    a = Art(CHART_W, CHART_H)
    lengths = [np.hypot(x1 - x0, y1 - y0) for (x0, y0), (x1, y1) in zip(ROUTE, ROUTE[1:])]
    left = sum(lengths) * progress
    head = ROUTE[0]
    for ((x0, y0), (x1, y1)), length in zip(zip(ROUTE, ROUTE[1:]), lengths):
        if left <= 0:
            break
        t = min(1, left / length)
        head = (round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t))
        a.line(x0, y0, head[0], head[1], RED, t=2)
        left -= length
    return a, head


def field(art, x0, y0, s, w=270, h=450):
    """Everything inside the playfield, from the kit sources."""
    icons, life, bomb = part("hud_icons"), part("hud_life").frame(), part("hud_bomb").frame()
    write(art, x0 + 5, y0 + 4, f"{s['score']:08d}", "numeral", c("ivory", 5), DROP)
    x = write(art, x0 + 5, y0 + 16, f"×{s['chain']:.1f}", "numeral", c("amber", 3), DROP)
    write(art, x + 4, y0 + 16, "CHAIN", "label", c("ivory", 3), DROP)
    art.rect(x + 4, y0 + 24, 27, 2, DROP)
    art.rect(x + 3, y0 + 23, int(27 * s.get("chain_left", .6)), 2, c("amber", 3))
    for k in range(s["lives"]):
        art.blit(life, x0 + w - 17 - k * 13, y0 + 3)
    for k in range(s["bombs"]):
        art.blit(bomb, x0 + w - 11 - k * 8, y0 + 16)
    boss = s.get("boss")
    if boss:
        bar, cells = part("hud_boss"), boss_bar()[1]
        bx = x0 + (w - 122) // 2
        write(art, x0 + w // 2, y0 + 3, boss["name"], "label", c("ivory", 5), DROP, align="centre", track=1)
        art.blit(bar.frame(), bx, y0 + 11)
        for k, (cx, cy, cw, ch) in enumerate(cells):
            fill = cw if k > boss["phase"] else int(cw * boss["health"]) if k == boss["phase"] else 0
            art.rect(bx + cx, y0 + 11 + cy, fill, ch, c("oxblood", 4) if k == boss["phase"] else c("oxblood", 2))
            art.rect(bx + cx, y0 + 11 + cy, fill, 1, c("oxblood", 5) if k == boss["phase"] else c("oxblood", 3))
    else:
        rx, rw, ry = x0 + 96, 78, y0 + 8
        write(art, rx - 4, y0 + 5, f"{s['sector']:02d}", "label", c("ivory", 3), DROP, align="right")
        art.rect(rx + 1, ry + 1, rw, 1, DROP)
        art.rect(rx, ry, rw, 1, c("ivory", 3))
        for k in range(5):
            art.rect(rx + k * (rw - 1) // 4, ry - 1 + (1, 0)[0], 1, 3, c("ivory", 3))
        done = int(rw * s["progress"])
        art.rect(rx, ry, done, 1, c("ivory", 5))
        art.blit(dropped(part("hud_marker").tagged("flag")), rx + rw + 2, ry - 2)
        art.blit(dropped(part("hud_marker").tagged("craft")), rx + done - 2, ry - 2)
    lx = x0 + 84
    cells = [("power", s["power"])] + [(n, s[n]) for n in ("escort", "sidewinder", "signature", "shield")]
    for name, value in cells:
        art.blit(icons.tagged(name), lx, y0 + 17)
        lx = write(art, lx + 9, y0 + 18, str(value), "label", c("ivory", 5) if value else c("slate", 3), DROP) + 5
    art.blit(icons.tagged("reflector"), lx, y0 + 17)
    left = s.get("reflector", 0)
    art.rect(lx + 10, y0 + 20, 13, 3, DROP)
    art.rect(lx + 9, y0 + 19, 13, 3, c("slate", 1))
    art.rect(lx + 9, y0 + 19, int(13 * left), 3, c("glass", 3))
    by = y0 + h - 12
    px = write(art, x0 + 5, by, "HULL", "label", c("ivory", 3), DROP) + 4
    pips = part("hud_hull")
    for k in range(s["hull_max"]):
        art.blit(pips.tagged("full" if k < s["hull"] else "empty"), px + k * 8, by)
    vanes = part("hud_wake")
    count = 16
    vx = x0 + w - 6 - count * 5
    write(art, vx - 5, by, "WAKE", "label", c("ivory", 3), DROP, align="right")
    lit = round(s["wake"] * count)
    for k in range(count):
        state = ("charged" if s["wake"] >= .5 else "fill") if k < lit else "empty"
        art.blit(vanes.tagged(state), vx + k * 5 + (2 if k >= count // 2 else 0), by)
    art.rect(vx + count // 2 * 5, by - 2, 1, 9, c("brass", 4) if s["wake"] >= .5 else c("ivory", 3))


def warning(art, x0, y, w, name, line="FLAGSHIP SIGHTED"):
    """The banner that crosses the field before a flagship."""
    tile = part("hud_hazard").frame(0)
    art.rect(x0, y, w, 46, NIGHT)
    for x in range(0, w, 16):
        art.blit(tile[:, :min(16, w - x)], x0 + x, y)
        art.blit(tile[::-1, :min(16, w - x)], x0 + x, y + 38)
    art.rect(x0, y + 8, w, 30, c("oxblood", 4))
    art.rect(x0, y + 8, w, 1, c("oxblood", 5))
    art.rect(x0, y + 37, w, 1, c("oxblood", 2))
    write(art, x0 + w // 2, y + 12, "WARNING", "display", c("ivory", 5), c("oxblood", 1), align="centre", track=3, depth=2)
    write(art, x0 + w // 2, y + 29, f"{line}: {name}", "label", c("ivory", 5), c("oxblood", 2), align="centre", track=1)


def sill(art, x0, y0, w, h):
    """Phone only: the strip under the field that carries the thumbs."""
    art.blit(panel("panel_board", w + 3, h + 3)[:h, :w], x0, y0)
    art.rect(x0, y0, w, 1, c("brass", 2))
    touch = part("hud_touch")
    art.blit(touch.tagged("roll"), x0 + 6, y0 + (h - 28) // 2 + 1)
    write(art, x0 + 40, y0 + h // 2 - 3, "ROLL", "label", c("ivory", 3))
    art.blit(touch.tagged("bomb"), x0 + w - 36, y0 + (h - 28) // 2 + 1)
    write(art, x0 + w - 40, y0 + h // 2 - 3, "NOVA", "label", c("ivory", 3), align="right")
    art.blit(touch.tagged("pause"), x0 + w // 2 - 15, y0 + (h - 28) // 2 + 1)


def build(save_picture):
    save("hud_life", [dropped(grid(LIFE))])
    save("hud_bomb", [dropped(grid(BOMB))])
    save("hud_icons", [dropped(grid(t)) for t in ICONS.values()], states(list(ICONS)))
    save("hud_marker", [grid(MARKER), np.pad(grid(FLAG), ((0, 0), (1, 1), (0, 0)))], states(["craft", "flag"]))
    save("hud_hull", hull_pips(), states(["full", "empty", "hit"]))
    save("hud_wake", wake_vanes(), states(["empty", "fill", "charged"]))
    save("hud_boss", [boss_bar()[0]], slices=[(f"phase{k + 1}", [(0, *cell)], None, None) for k, cell in enumerate(boss_bar()[1])])
    save("hud_hazard", [hazard(k) for k in range(0, 16, 2)], [("scroll", 0, 7)], durations=[60] * 8)
    names = ["roll", "roll_down", "bomb", "bomb_down", "pause", "pause_down"]
    save("hud_touch", [touch_button(sym, k) for sym in (ROLL, BOMB, PAUSE) for k in (False, True)], states(names))
    face = dial_face()
    needles = [dial_needle(k / 32) for k in range(33)]
    ase.write(ART / "ui/panel_wake_dial.aseprite", (DIAL + 3, DIAL + 3), [("face", [face.a] * 33), ("needle", [n.a for n in needles])], [100] * 33,
              [("sweep", 0, 32)], [("hub", [(0, DIAL // 2, DIAL // 2, 1, 1)], None, None)], SWATCHES)
    save("panel_lamp", [lamp(False), lamp(True)], states(["off", "on"]))
    save("panel_drum", [drum(3)], slices=[(f"cell{k + 1}", [(0, 3 + k * 11, 2, 10, 13)], None, None) for k in range(3)])
    chart, plan = sector_chart()
    stops = [route_inked(k / 16)[0].a for k in range(17)]
    ase.write(ART / "ui/chart_sector1.aseprite", (CHART_W, CHART_H), [("print", [chart.a] * 17), ("route", [plan.a] * 17), ("inked", stops)], [100] * 17,
              [("progress", 0, 16)], [("start", [(0, *ROUTE[0], 1, 1)], None, None), ("flagship", [(0, *ROUTE[-1], 1, 1)], None, None)], SWATCHES)

    sheet = Art(560, 250, c("water", 2))
    sheet.rect(280, 0, 280, 250, c("table", 1))
    state = dict(score=148250, chain=3.2, lives=3, bombs=2, hull=3, hull_max=4, wake=.69, power=12, escort=2, sidewinder=3, signature=1, shield=2, reflector=.6,
                 sector=1, progress=.45)
    crop = Art(270, 450, c("water", 2))
    field(crop, 0, 0, state)
    sheet.blit(crop.a[:40], 5, 4)
    sheet.blit(crop.a[430:], 5, 48)
    crop = Art(270, 450, c("water", 1))
    field(crop, 0, 0, {**state, "wake": .31, "hull": 1, "boss": dict(name="VESPER", phase=1, health=.62), "reflector": 0, "shield": 0})
    sheet.blit(crop.a[:40], 5, 76)
    sheet.blit(crop.a[430:], 5, 120)
    warning(sheet, 5, 150, 270, "VESPER")
    sill(sheet, 5, 206, 270, 30)
    dial = part("panel_wake_dial")
    sheet.blit(dial.frame(0, ["face"]), 290, 6)
    sheet.blit(dial.frame(22, ["needle"]), 290, 6)
    sheet.blit(part("panel_drum").frame(), 390, 10)
    for k, ch in enumerate("×32"):
        write(sheet, 398 + k * 11, 12, ch, "numeral", c("ivory", 5), align="centre")
    sheet.blit(part("panel_lamp").tagged("on"), 390, 40)
    sheet.blit(part("panel_lamp").tagged("off"), 410, 40)
    save_picture(sheet, "hud-kit", (1, 3))
    page = Art(CHART_W + 30, CHART_H + 30, c("table", 1))
    page.blit(panel("panel_chart", CHART_W + 27, CHART_H + 27), 2, 2)
    src = part("chart_sector1")
    page.blit(src.frame(7), 14, 14)
    save_picture(page, "chart-sector1", (1, 3))
