"""Composed stills of every screen, put together from the .aseprite sources at desktop and phone sizes."""
from functools import lru_cache

import numpy as np

import ase
from draw import Art, nine
from palette import ART
from title import PAD as BLEED


@lru_cache(None)
def scene(frame=0):
    return ase.Source(ART / "title/scene.aseprite", frames=(frame, frame))


@lru_cache(None)
def craft(name):
    return ase.Source(ART / f"title/{name}.aseprite")


def view_x(w):
    """Left edge of the view in the painting: phones look at the wall of the storm, wide screens take in the dawn too."""
    return BLEED + round(330 - min(1, max(0, (w - 270) / 530)) * 290)


def flight(w, h):
    """Pivot of each aircraft: an echelon climbing to the right. Wide screens spread it; a single column keeps it above the keys."""
    if w >= 700:
        return dict(hero_kestrel=(round(.40 * w) + 12, 330), slot_manta=(round(.62 * w) + 16, 262), slot_wraith=(round(.80 * w) + 10, 222))
    x, y = w // 2 - 15, h - 174
    return dict(hero_kestrel=(x, y), slot_manta=(x + 63, y - 62), slot_wraith=(x + 106, y - 102))


def backdrop(w, h, strike=False, flame=0, flight_out=True):
    a = Art(w, h)
    ox = view_x(w)
    quiet = scene(0)
    for layer in ("sky", "storm", "rain", "fleet", "sea"):
        a.blit(quiet.frame(0, [layer])[:h, ox:ox + w])
    if strike:
        a.blit(scene(5).frame(5, ["glow"])[:h, ox:ox + w])
    else:
        a.blit(quiet.frame(0, ["glow"])[:h, ox:ox + w])
    drift = ox + round((w - 270) / 530 * 24)
    a.blit(quiet.frame(0, ["scud"])[:h, drift:drift + w])
    for name, (x, y) in sorted(flight(w, h).items(), key=lambda kv: kv[1][1]) if flight_out else ():
        src = craft(name)
        px, py, _, _ = src.box("pivot")
        for layer in ("trail", "hull"):
            a.blit(src.frame(0, [layer]), x - px, y - py)
        a.blit(src.frame(flame, ["glow"]), x - px, y - py)
    return a


import hud
import keyframe
import kit
from faces import PAD, face, keycap, paragraph, write
from kit import draw_button, panel, part
from tone import GRAPHITE, INK, INK_FAINT, INK_SOFT, NIGHT, PAPER, PAPER_LO, RED, RED_DEEP, TABLE, c

DROP = c("table", 0)
IVORY, DIM, FAINT, BRASS = c("ivory", 5), c("ivory", 3), c("slate", 3), c("brass", 4)
SECTORS = ["THE SHALLOWS", "STORM WALL", "THE CROWN", "IRON MONSOON", "SKYFORGE", "ZERO MERIDIAN"]
LINES = ["Reef lanes at first light.", "Into the teeth of the storm.", "Where the sea folds into fire.", "The real fleet rides the typhoon.",
         "Above the storm, the factories fly.", "Where the long meridian ends."]
ACTS = ["ACT I   OPERATION LONG MERIDIAN", "ACT II   IRON MONSOON"]
FLAGSHIPS = [("vesper", "VESPER"), ("aurelia", "AURELIA"), ("crown", "THE CROWN"), ("leviathan", "LEVIATHAN"), ("halcyon", "HALCYON"), ("sovereign", "THE SOVEREIGN")]
SHIPS = dict(kestrel=("KESTREL", "BALANCED STRIKER", "Spread cannons and a nova that clears the sky. Good at everything.", (4, 4, 3), "NOVA", "hero_kestrel"),
             manta=("MANTA", "ARMOURED MISSILE HUNTER", "Homing missiles behind layered shields. Slow, and hard to stop.", (2, 5, 5), "BARRIER", "slot_manta"),
             wraith=("WRAITH", "PRECISION RAIL WING", "A rail that pierces and ghosts that orbit. Fast, thin-skinned, exact.", (5, 3, 2), "STORM", "slot_wraith"))
STATE = dict(score=148250, chain=3.2, lives=3, bombs=2, hull=3, hull_max=4, wake=.69, power=12, escort=2, sidewinder=3, signature=1, shield=2, reflector=.6,
             sector=1, progress=.45, best=1482500)


def wide(w):
    return w >= 700


def logo():
    return ase.Source(ART / "ui/logo.aseprite").frame()


def compact(tag="dark"):
    return ase.Source(ART / "ui/logo_compact.aseprite").tagged(tag)


def table(w, h):
    """The chart table: night blue, a faint graticule, a cross at each meeting."""
    a = Art(w, h, TABLE)
    for x in range(24, w, 48):
        a.rect(x, 0, 1, h, c("table", 2))
    for y in range(18, h, 48):
        a.rect(0, y, w, 1, c("table", 2))
    for x in range(24, w, 48):
        for y in range(18, h, 48):
            a.rect(x - 2, y, 5, 1, c("table", 3))
            a.rect(x, y - 2, 1, 5, c("table", 3))
    return a


def rule(a, x, y, width, kind):
    tile = part("divider").tagged(kind)
    for k in range(0, width, 16):
        a.blit(tile[:, :min(16, width - k)], x + k, y)


def hints(a, x, y, pairs, ink=DIM, drop=DROP, align="left"):
    text = "   ".join(f"{keys} {label}" for keys, label in pairs)
    write(a, x, y, text, "text", ink, drop, align)


def comma(n):
    return f"{n:,}"


def title(w, h):
    a = backdrop(w, h)
    if wide(w):
        a.blit(logo(), 34, 16)
        write(a, 40, 128, "EVERY STORM HAS A SHORE", "label", c("ivory", 4), DROP, track=1)
        y = 296
        a.blit(part("cursor").frame(0), 38, y + 3)
        right = write(a, 52, y, "START SORTIE", "display", IVORY, DROP, depth=2)
        rule(a, 52, y + 18, right - 52, "route")
        for k, item in enumerate(("OPTIONS", "MANUAL")):
            write(a, 52, y + 30 + k * 22, item, "display", DIM, DROP)
        hints(a, 40, h - 22, [(keycap("ENTER"), "start"), (keycap("^") + keycap("v"), "choose"), (PAD["a"], "start")])
        write(a, w - 36, h - 30, "ACT I", "label", BRASS, DROP, "right")
        write(a, w - 36, h - 20, "OPERATION LONG MERIDIAN", "label", DIM, DROP, "right")
    else:
        full, a, w = a, Art(270, h), 270
        a.blit(logo(), 10, 20)
        draw_button(a, 45, h - 96, 180, 34, "START SORTIE", "focus", "display")
        draw_button(a, 45, h - 56, 86, 24, "OPTIONS")
        draw_button(a, 139, h - 56, 86, 24, "MANUAL")
        write(a, w // 2, h - 20, "EVERY STORM HAS A SHORE", "label", c("ivory", 4), DROP, "centre", track=1)
        full.blit(a, (full.w - 270) // 2, 0)
        a = full
    return a


def ratings(a, x, y, values, pitch=13, gap=44):
    for k, (label, v) in enumerate(zip(("SPEED", "FIRE", "HULL"), values)):
        write(a, x, y + k * pitch, label, "label", INK_SOFT)
        for n in range(5):
            a.blit(part("pip").tagged("full" if n < v else "empty"), x + gap + n * 8, y + k * pitch)


def plate(a, x, y, w, h, ship, number, radius):
    name, role, text, values, special, source = SHIPS[ship]
    a.blit(panel("panel_chart", w + 3, h + 3), x, y)
    ix, iw = x + 18, w - 36
    write(a, ix, y + 18, f"PLATE {number:02d}", "label", INK_SOFT)
    write(a, ix, y + 29, name, "display", RED_DEEP)
    write(a, x + w - 18, y + 18, role, "label", INK, align="right")
    cx, cy = x + w // 2, y + 52 + radius
    a.disc(cx, cy, radius, c("chart", 2))
    a.ring(cx, cy, radius, 1, INK_FAINT)
    a.rect(cx - radius + 6, cy, radius * 2 - 12, 1, c("chart", 1))
    a.rect(cx, cy - radius + 6, 1, radius * 2 - 12, c("chart", 1))
    src = craft(f"plate_{ship}")
    cut = 0 if radius > 60 else 1
    px, py, _, _ = src.box("pivot", cut)
    for layer in ("shadow", "hull"):
        a.blit(src.frame(cut, [layer]), cx - px, cy - py)
    ty = cy + radius + 10
    ty = paragraph(a, ix, ty, text, iw, "text", INK)
    rule(a, ix, ty + 1, iw, "pencil")
    ratings(a, ix, ty + 10, values)
    write(a, x + w - 18, ty + 10, "SPECIAL", "label", INK_SOFT, align="right")
    write(a, x + w - 18, ty + 23, special, "label", RED_DEEP, align="right")
    return ty + 50


def drills(a, x, y, step, met=3, names=True, focus=None):
    for k, (key, name) in enumerate(FLAGSHIPS):
        col, row = (k % 3, k // 3) if names else (k, 0)
        bx, by = x + col * step, y + row * 50
        a.blit(part(f"badge_{key}").tagged("met" if k < met else "locked"), bx, by)
        if k == focus:
            a.blit(part("badge_focus").frame(0), bx - 3, by - 3)
        if names:
            ink = IVORY if k == focus else c("ivory", 4) if k < met else FAINT
            write(a, bx + 12, by + 30, name if k < met else "NOT MET", "label", ink, DROP if k == focus else None, align="centre")


def hangar(w, h, ship="kestrel"):
    a = table(w, h)
    order = list(SHIPS)
    if wide(w):
        a.blit(compact(), 16, 10)
        write(a, 18, 42, "FLIGHT LINE", "display", IVORY, DROP, depth=2)
        write(a, 18, 62, "Three aircraft. Pick the one that suits the storm.", "text", DIM)
        for k, key in enumerate(order):
            chosen = key == ship
            x, y = (30 if chosen else 16), 86 + k * 76
            a.blit(panel("panel_paper", 219, 67), x, y)
            if chosen:
                a.rect(x, y, 3, 64, RED)
                a.blit(part("cursor").frame(0), x - 12, y + 27)
            a.blit(part(f"badge_{key}").frame(), x + 10, y + 17)
            write(a, x + 48, y + 14, SHIPS[key][0], "display", INK if chosen else INK_SOFT)
            write(a, x + 48, y + 34, SHIPS[key][1], "label", RED_DEEP if chosen else INK_SOFT)
            write(a, x + 48, y + 46, f"Special: {SHIPS[key][4].title()}", "text", INK_SOFT)
        plate(a, 270, 26, 292, 312, ship, order.index(ship) + 1, 72)
        a.blit(panel("panel_tag", 295, 19), 270, 352)
        write(a, 288, 358, f"BEST {comma(STATE['best'])}", "text", INK)
        write(a, 552, 358, "GRADE A   ALL SIX SECTORS", "text", INK_SOFT, align="right")
        write(a, 582, 30, "FLAGSHIP DRILLS", "label", IVORY, DROP)
        write(a, 582, 42, "Meet a flagship to practise against it.", "text", DIM)
        drills(a, 600, 64, 66, focus=1)
        draw_button(a, 580, h - 122, 204, 36, "LAUNCH", "focus", "display")
        draw_button(a, 580, h - 80, 98, 24, "BACK")
        draw_button(a, 686, h - 80, 98, 24, "OPTIONS")
        hints(a, 18, h - 22, [(keycap("^") + keycap("v"), "aircraft"), (keycap("ENTER"), "launch"), (keycap("ESC"), "back")])
    else:
        full, a, w = a, Art(270, h), 270
        a.blit(compact(), (w - 150) // 2, 6)
        end = plate(a, 6, 30, 258, 250, ship, order.index(ship) + 1, 50)
        y = 290
        draw_button(a, 8, y, 30, 30, "◀", font="text")
        draw_button(a, w - 38, y, 30, 30, "▶", font="text")
        for k, key in enumerate(order):
            bx = 76 + k * 46
            a.blit(part(f"badge_{key}").frame(), bx, y + (0 if key == ship else 3))
            if key == ship:
                a.rect(bx + 6, y + 32, 15, 2, RED)
        write(a, 8, y + 44, "FLAGSHIP DRILLS", "label", IVORY, DROP)
        write(a, w - 8, y + 44, FLAGSHIPS[1][1], "label", c("ivory", 4), DROP, align="right")
        drills(a, 10, y + 56, 43, names=False, focus=1)
        a.blit(panel("panel_tag", 258, 19), 6, y + 90)
        write(a, 24, y + 96, f"BEST {comma(STATE['best'])}   GRADE A", "text", INK)
        draw_button(a, 8, h - 46, 54, 34, "BACK")
        draw_button(a, 70, h - 46, 192, 36, "LAUNCH", "focus", "display")
        full.blit(a, (full.w - 270) // 2, 0)
        a = full
    return a


@lru_cache(None)
def sea_frame():
    keyframe.hud = lambda scene, **kw: None
    image = keyframe.compose()
    return np.dstack([image, np.full(image.shape[:2], 255, np.uint8)])


def playfield(state, banner=None, dim=False):
    a = Art(270, 450)
    a.blit(sea_frame())
    hud.field(a, 0, 0, state)
    if banner:
        hud.warning(a, 0, 150, 270, banner)
    if dim:
        y, x = np.mgrid[0:450, 0:270]
        a.a[(x + y) % 2 == 0] = NIGHT
    return a


def stores(a, x, y, state):
    a.blit(panel("panel_board", 232, 115), x, y)
    cells = [("POWER", state["power"]), ("ESCORTS", state["escort"]), ("SIDEWINDER", state["sidewinder"]), ("SIGNATURE", state["signature"]),
             ("SHIELD", state["shield"])]
    for k, (label, value) in enumerate(cells):
        cx, cy = x + 12 + (k % 2) * 108, y + 12 + (k // 2) * 31
        a.blit(panel("panel_placard", 66, 13), cx, cy + 3)
        write(a, cx + 33, cy + 6, label, "label", c("ivory", 4), align="centre")
        drum = part("panel_drum").frame()
        a.blit(drum[:, :16], cx + 70, cy)
        a.blit(drum[:, 26:], cx + 86, cy)
        for n, ch in enumerate(f"{value:2d}"):
            if ch != " ":
                write(a, cx + 78 + n * 11, cy + 4, ch, "numeral", IVORY if value else FAINT, align="centre")
    cx, cy = x + 120, y + 74
    a.blit(panel("panel_placard", 66, 13), cx, cy + 3)
    write(a, cx + 33, cy + 6, "REFLECTOR", "label", c("ivory", 4), align="centre")
    a.rect(cx + 70, cy + 4, 30, 11, NIGHT)
    a.rect(cx + 72, cy + 6, int(26 * state.get("reflector", 0)), 7, c("glass", 3))
    a.rect(cx + 72, cy + 6, int(26 * state.get("reflector", 0)), 1, IVORY)


def furniture(a, fx, state, flagship=None):
    """Side panels on wide screens: the plate of this sector to the left, the instruments and the key card to the right."""
    h = a.h
    a.rect(fx - 3, 0, 276, h, NIGHT)
    a.rect(fx - 2, 0, 1, h, c("brass", 2))
    a.rect(fx + 271, 0, 1, h, c("brass", 2))
    x = 16
    a.blit(panel("panel_paper", 208, 266), x + 6, 18)
    a.blit(panel("panel_chart", 208, 266), x, 12)
    chart = part(f"chart_sector{state['sector']}")
    stop = round(state["progress"] * 16)
    for layer in ("print", "route", "inked"):
        a.blit(chart.frame(stop, [layer]), x + 14, 26)
    a.rect(x + 18, 30, 104, 15, PAPER)
    a.box(x + 18, 30, 104, 15, INK)
    write(a, x + 23, 35, f"{state['sector']:02d} {SECTORS[state['sector'] - 1]}", "label", INK)
    if flagship:
        a.blit(kit.stamp("FLAGSHIP"), x + 30, 52)
    stores(a, x, 290, state)
    a.blit(compact(), x + 2, h - 30)
    x = fx + 270 + 16
    a.blit(panel("panel_board", 232, 115), x, 12)
    dial = part("panel_wake_dial")
    a.blit(dial.frame(0, ["face"]), x + 10, 22)
    a.blit(dial.frame(round(state["wake"] * 32), ["needle"]), x + 10, 22)
    ready = state["wake"] >= .5
    a.blit(part("panel_lamp").tagged("on" if ready else "off"), x + 112, 26)
    write(a, x + 132, 31, "ROLL READY" if ready else "ROLL", "label", IVORY if ready else FAINT)
    a.blit(part("panel_drum").frame(), x + 112, 56)
    for n, ch in enumerate(f"×{state['chain']:.1f}".replace(".", "")):
        write(a, x + 120 + n * 11, 60, ch, "numeral", c("amber", 3), align="centre")
    a.rect(x + 135, 67, 2, 2, IVORY)
    a.blit(panel("panel_placard", 54, 13), x + 158, 59)
    write(a, x + 185, 62, "CHAIN", "label", c("ivory", 4), align="centre")
    a.blit(panel("panel_tag", 232, 19), x, 136)
    write(a, x + 18, 142, f"BEST {comma(state['best'])}", "text", INK)
    a.blit(panel("panel_paper", 232, 192), x, 166)
    write(a, x + 12, 176, "CONTROLS", "label", INK)
    rule(a, x + 12, 186, 205, "double")
    rows = [("".join(keycap(k) + " " for k in "WASD").strip(), "MOVE"), (keycap("SPACE"), "FIRE"), (keycap("SHIFT"), "FOCUS"), (keycap("C"), "ROLL"),
            (keycap("X"), "NOVA"), (keycap("ESC"), "PAUSE")]
    for k, (keys, label) in enumerate(rows):
        write(a, x + 12, 198 + k * 17, keys, "text", INK)
        write(a, x + 217, 199 + k * 17, label, "label", INK_SOFT, align="right")
    rule(a, x + 12, 302, 205, "pencil")
    write(a, x + 12, 310, f"{PAD['stick']} move  {PAD['a']} fire  {PAD['x']} roll  {PAD['b']} nova", "text", INK_SOFT)
    paragraph(a, x + 12, 324, "Graze shots to fill WAKE. Past the red mark, the roll is charged.", 205, "text", INK)
    draw_button(a, x, h - 38, 232, 26, "PAUSE")


def play(w, h, state=STATE, banner=None, dim=False, flagship=None):
    if wide(w):
        a = table(w, h)
        fx = (w - 270) // 2
        furniture(a, fx, state, flagship)
        a.blit(playfield(state, banner, dim), fx, 0)
    else:
        a = table(w, h)
        fx = (w - 270) // 2
        a.rect(fx - 2, 0, 274, h, NIGHT)
        a.blit(playfield(state, banner, dim), fx, 0)
        if h > 450:
            hud.sill(a, fx, 450, 270, h - 450)
    return a, fx


def route(a, x, y, step, current, ink=INK, soft=INK_FAINT, names=None):
    for k in range(6):
        cx = x + k * step
        if k < 5:
            for dx in range(9, step - 8, 5):
                a.rect(cx + dx, y, 3, 1, RED if k < current else soft)
        if k < current:
            a.disc(cx + .5, y + .5, 5.5, RED)
            a.line(cx - 2, y, cx - 1, y + 2, PAPER)
            a.line(cx - 1, y + 2, cx + 3, y - 2, PAPER)
        elif k == current:
            a.ring(cx + .5, y + .5, 6.5, 2, RED)
            a.disc(cx + .5, y + .5, 1.6, RED)
        else:
            a.ring(cx + .5, y + .5, 5.5, 1, soft)
        write(a, cx + 1, y + 10, f"{k + 1:02d}", "label", ink if k <= current else soft, align="centre")


def pause(w, h):
    a, fx = play(w, h, dim=True)
    x, y = fx + 28, 58
    a.blit(panel("panel_paper", 217, 311), x, y)
    a.blit(part("clip").frame(), x + 85, y - 10)
    a.blit(kit.stamp("PAUSED"), x + 12, y + 14)
    write(a, x + 202, y + 16, "SECTOR 01", "label", INK_SOFT, align="right")
    write(a, x + 202, y + 27, "THE SHALLOWS", "label", INK, align="right")
    for k, (label, state) in enumerate((("RESUME", "focus"), ("RESTART SECTOR", "rest"), ("CHANGE AIRCRAFT", "rest"), ("OPTIONS", "rest"))):
        draw_button(a, x + 12, y + 46 + k * 28, 190, 24, label, state)
    a.blit(part("cursor").frame(0), x + 2, y + 53)
    rule(a, x + 12, y + 162, 190, "pencil")
    write(a, x + 12, y + 174, "SOUND", "label", INK)
    track = part("slider_track")
    a.blit(nine(track.frame(), track.centre("body"), 110, 7), x + 62, y + 174)
    for k in range(0, 72, 16):
        a.blit(part("slider_fill").frame()[:, :min(16, 72 - k)], x + 64 + k, y + 174)
    a.blit(part("slider_knob").tagged("rest"), x + 131, y + 170)
    write(a, x + 202, y + 174, "70", "label", INK_SOFT, align="right")
    write(a, x + 12, y + 196, "MUSIC", "label", INK)
    a.blit(part("toggle").tagged("on"), x + 62, y + 192)
    write(a, x + 122, y + 196, "SHAKE", "label", INK)
    a.blit(part("toggle").tagged("off"), x + 176, y + 192)
    rule(a, x + 12, y + 216, 190, "double")
    write(a, x + 12, y + 228, "ROUTE", "label", INK)
    write(a, x + 202, y + 228, "ACT I", "label", INK_SOFT, align="right")
    route(a, x + 24, y + 250, 34, 0)
    paragraph(a, x + 12, y + 274, "Reef lanes at first light. Flagship: VESPER.", 190, "text", INK_SOFT)
    return a


def warning(w, h):
    state = {**STATE, "progress": 1.0, "wake": .44, "chain": 5.4, "score": 392700}
    return play(w, h, state, banner="VESPER", flagship=True)[0]


def headline(a, x, y, text, width, ink=IVORY, align="left"):
    """A name in the titling face, broken over lines where the screen is narrow. Returns the y below it."""
    for row in face("titling").wrap(text, width):
        write(a, x, y, row, "titling", ink, DROP, align, depth=2)
        y += 32
    return y


def sector_card(w, h, sector=1):
    a = table(w, h)
    name, line, flagship, act = SECTORS[sector - 1], LINES[sector - 1], FLAGSHIPS[sector - 1][1], ACTS[sector > 3]
    if wide(w):
        ox = (w - 800) // 2
        sheet = part("chart_route")
        for layer in ("sheet", "lit", "route", "inked"):
            a.blit(sheet.frame(sector - 1, [layer]), ox, 0)
        a.blit(compact(), 16, 10)
        write(a, ox + 24, 42, act, "label", BRASS, DROP)
        headline(a, ox + 24, 58, name, 500)
        write(a, ox + 776, 42, f"SECTOR {sector:02d}", "display", c("oxblood", 4), DROP, "right", depth=2)
        write(a, ox + 776, 62, line, "text", c("ivory", 4), DROP, "right")
        a.blit(panel("panel_tag", 150, 19), ox + 628, 76)
        write(a, ox + 646, 82, f"Flagship: {flagship}", "text", INK)
        hints(a, w - 36, h - 24, [(keycap("ENTER"), "launch")], align="right")
    else:
        full, a = a, Art(270, h)
        write(a, 135, 8, act, "label", BRASS, DROP, "centre")
        write(a, 135, 21, f"SECTOR {sector:02d}", "display", c("oxblood", 4), DROP, "centre", depth=2)
        y = headline(a, 135, 42, name, 262, align="centre") + 2
        sheet = part("chart_route_phone")
        for layer in ("sheet", "lit", "route", "inked"):
            a.blit(sheet.frame(sector - 1, [layer]), 0, y)
        y += 288
        write(a, 135, y, line, "text", c("ivory", 4), DROP, "centre")
        a.blit(panel("panel_tag", 150, 19), 60, y + 12)
        write(a, 78, y + 18, f"Flagship: {flagship}", "text", INK)
        draw_button(a, 39, h - 44, 192, 34, "LAUNCH", "focus", "display")
        full.blit(a, (full.w - 270) // 2, 0)
        a = full
    return a


def ending(w, h, state="landfall"):
    """The last scene: the painting, the flight going home across it, and the words. The second state is the hint."""
    a = Art(w, h)
    src = ase.Source(ART / "title/ending.aseprite")
    frame = 0 if state == "landfall" else 4
    ox = 40 if wide(w) else 440
    for layer in ("sky", "cirrus", "storm", "cloud", "coast", "sea", "shore", "glow"):
        a.blit(src.frame(frame, [layer])[:h, ox:ox + w])
    mid = w // 2 if not wide(w) else 250
    if state == "landfall":
        ships = ase.Source(ART / "title/ending_flight.aseprite")
        px, py, _, _ = ships.box("pivot")
        x, y = (300, 338) if wide(w) else (100, 376)
        for layer in ("hull", "glow"):
            a.blit(ships.frame(0, [layer]), x - px, y - py)
        write(a, mid, 30 if wide(w) else 22, "OPERATION LONG MERIDIAN", "label", c("slate", 1), None, "centre", track=1)
        end = 46 if wide(w) else 38
        for row in ("EVERY STORM", "HAS A SHORE") if wide(w) else ("EVERY", "STORM HAS", "A SHORE"):
            end = headline(a, mid, end, row, 400, c("ivory", 5), "centre")
        write(a, mid, end + 2, "Six sectors charted. The meridian is open.", "text", c("slate", 1), None, "centre")
    else:
        write(a, mid, 40 if wide(w) else 30, "ACT III", "titling", c("brass", 4), DROP, "centre", depth=2, track=3)
        write(a, mid, 78 if wide(w) else 68, "Beyond the meridian, the signal carries.", "text", c("ivory", 4), DROP, "centre")
    return a


def interlude(w, h, frame=0):
    """Between sector 3 and 4: the one picture, and the card over it."""
    a = Art(w, h)
    src = ase.Source(ART / "title/interlude.aseprite")
    ox = 40 if wide(w) else 330
    for layer in ("sky", "fleet", "sea", "wreck", "flight", "gate", "glow"):
        a.blit(src.frame(frame, [layer])[:h, ox:ox + w])
    mid = w // 2
    write(a, mid, 26 if wide(w) else 18, "ACT II", "label", BRASS, DROP, "centre", track=2)
    end = headline(a, mid, 40 if wide(w) else 32, "IRON MONSOON", 400 if wide(w) else 262, IVORY, "centre")
    write(a, mid, end + 2, "The Crown was only the gate.", "text", c("ivory", 4), DROP, "centre")
    return a


def record(w, h, won):
    a = backdrop(w, h, strike=not won, flight_out=won)
    data = dict(score=1482500, grazes=127, rolls=12, lives=2, grade="A", sector=6) if won else dict(score=86120, grazes=41, rolls=4, lives=0, grade="C", sector=1)
    medals = [("gold", "FLEET BREAKER", "Six flagships down"), ("teal", "GRAZE MASTER", "127 grazes"), ("paper", "SHARPSHOOTER", "81% accuracy")] if won else \
        [("hot", "DEEP STRIKE", "Reached Storm Wall"), ("teal", "WAKE RIDER", "11 charged rolls")]
    head = "THE STORM BREAKS" if won else "SORTIE LOST"
    sub = "Six sectors charted. The meridian is open." if won else "Down over STORM WALL. The page stays open."
    sh = 150 + 16 * len(medals) + 56
    if wide(w):
        sw = 340
        x, y = (w - sw - 40, 40) if won else (40, 40)
        hx, align = (36, "left") if won else (w - 36, "right")
        end = headline(a, hx, 26 if won else 296, head, 380, align=align)
        write(a, hx, end + 2, sub, "text", c("ivory", 4), DROP, align)
        sh += 40
    else:
        end = headline(a, w // 2, 8, head, 262, align="centre")
        write(a, w // 2, end + 2, sub, "text", c("ivory", 4), DROP, "centre")
        x, y, sw = (w - 270) // 2 + 6, end + 16, 255
    a.blit(panel("panel_paper", sw + 3, sh + 3), x, y)
    ix, iw = x + 14, sw - 28
    write(a, ix, y + 12, "FLIGHT RECORD", "label", INK)
    write(a, ix + iw, y + 12, "KESTREL   ACT II" if won else "KESTREL   ACT I", "label", INK_SOFT, align="right")
    rule(a, ix, y + 22, iw, "double")
    a.blit(part("stamp").tagged("cleared" if won else "lost"), ix, y + 36)
    a.blit(part("stamp_grade").tagged(f"grade_{data['grade'].lower()}"), ix + iw - 68, y + 34)
    write(a, ix + iw - 34, y + 106, "GRADE", "label", RED_DEEP, align="centre")
    ry = y + 68
    for k, (label, value) in enumerate((("SCORE", comma(data["score"])), ("GRAZES", str(data["grazes"])), ("ROLLS", str(data["rolls"])), ("LIVES KEPT", str(data["lives"])))):
        write(a, ix, ry + k * 14 + 2, label, "label", INK_SOFT)
        write(a, ix + 78, ry + k * 14, value, "numeral", INK)
    ry += 62
    rule(a, ix, ry, iw, "pencil")
    write(a, ix, ry + 9, "COMMENDATIONS", "label", INK)
    for k, (tone_name, name, note) in enumerate(medals):
        a.blit(part("ribbon").tagged(tone_name), ix, ry + 22 + k * 16)
        write(a, ix + 30, ry + 23 + k * 16, name, "label", INK)
        write(a, ix + iw, ry + 23 + k * 16, note, "text", INK_SOFT, align="right")
    ry += 26 + 16 * len(medals)
    rule(a, ix, ry, iw, "pencil")
    write(a, ix, ry + 12, "ROUTE", "label", INK)
    route(a, ix + 60, ry + 14, (iw - 70) // 5, data["sector"])
    if wide(w):
        by, bx, bw = y + sh - 38, ix, iw
    else:
        by, bx, bw = h - 44, (w - 270) // 2 + 8, 254
    half = (bw - 8) // 2
    draw_button(a, bx, by, half + 20, 28, "FLY AGAIN", "focus")
    draw_button(a, bx + half + 28, by, half - 20, 28, "HANGAR")
    return a


def build(save_picture):
    kit._parts.clear()
    shots = dict(title=title, hangar=hangar, play=lambda w, h: play(w, h)[0], pause=pause, warning=warning, sector=sector_card,
                 victory=lambda w, h: record(w, h, True), defeat=lambda w, h: record(w, h, False))
    shots["sector4"] = lambda w, h: sector_card(w, h, 4)
    for name, make in shots.items():
        save_picture(make(800, 450), f"{name}-desktop", (1, 3))
        save_picture(make(270, 480), f"{name}-phone", (1, 3))
        if name in ("title", "play", "hangar"):
            save_picture(make(520, 450), f"{name}-mid", (1,))
