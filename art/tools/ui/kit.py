"""Menu kit: chart paper, the instrument board, keys, sliders, switches, tabs, rules, stamps and enamel badges."""
import numpy as np

import ase
from draw import Art, nine, outline, rounded, shift
from faces import write
from palette import ART
from tone import CLEAR, GRAPHITE, INK, INK_FAINT, INK_SOFT, NIGHT, PAPER, PAPER_EDGE, PAPER_HI, PAPER_LO, RED, RED_DEEP, SWATCHES, TABLE, c

KEY = {"k": c("table", 0), "K": c("table", 1), "n": c("slate", 1), "b": c("slate", 2), "B": c("slate", 3), "C": c("slate", 4),
       "w": c("ivory", 5), "i": c("ivory", 4), "t": c("ivory", 3), "g": c("ivory", 2), "u": c("ivory", 1), "v": c("ivory", 0),
       "r": c("oxblood", 4), "R": c("oxblood", 3), "q": c("oxblood", 2), "o": c("oxblood", 5),
       "1": c("brass", 1), "2": c("brass", 2), "3": c("brass", 3), "4": c("brass", 4), "5": c("brass", 5), "0": c("brass", 0),
       "a": c("amber", 3), "A": c("amber", 2), "y": c("amber", 4), "d": c("amber", 1),
       "s": c("steel", 1), "S": c("steel", 2), "e": c("steel", 3), "E": c("steel", 4), "x": c("steel", 0),
       "z": c("glass", 2), "Z": c("glass", 3), "j": c("glass", 1),
       "m": c("cloud", 3), "M": c("cloud", 4), "h": c("fire", 3), "H": c("fire", 4), "f": c("fire", 2), "J": c("jade", 3), "G": c("jade", 2)}


def grid(text, key=KEY):
    rows = text.strip("\n").splitlines()
    out = np.zeros((len(rows), max(map(len, rows)), 4), np.uint8)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in key:
                out[y, x] = key[ch]
    return out


def dropped(image, colour=None, pad=1):
    """Hard shadow to the lower right, as the lettering has."""
    h, w = image.shape[:2]
    out = np.zeros((h + pad, w + pad, 4), np.uint8)
    solid = np.zeros((h + pad, w + pad), bool)
    solid[:h, :w] = image[..., 3] > 0
    for dx, dy in ((1, 1), (1, 0), (0, 1)):
        out[shift(solid, dx, dy)] = colour or c("slate", 0)
    out[:h, :w][solid[:h, :w]] = image[solid[:h, :w]]
    return out


def save(name, frames, tags=(), slices=(), layer="art", durations=None):
    frames = [f.a if isinstance(f, Art) else f for f in frames]
    h, w = frames[0].shape[:2]
    ase.write(ART / f"ui/{name}.aseprite", (w, h), [(layer, frames)], durations or [100] * len(frames), tags, slices, SWATCHES)


def states(names):
    return [(n, k, k) for k, n in enumerate(names)]


def paper_sheet(w=24, h=24, shadow=3):
    a = Art(w + shadow, h + shadow)
    a.rect(shadow, shadow, w, h, NIGHT)
    a.rect(0, 0, w, h, PAPER)
    a.rect(0, 0, w, 1, PAPER_HI)
    a.rect(0, 0, 1, h, PAPER_HI)
    a.rect(0, h - 1, w, 1, PAPER_LO)
    a.rect(w - 1, 0, 1, h, PAPER_LO)
    a.px(w - 1, 0, PAPER)
    a.px(0, h - 1, PAPER)
    return a


def chart_sheet():
    """Paper with a printed neatline: two rules and a scale of alternating blocks between them, period 8."""
    a = paper_sheet(40, 40)
    a.box(4, 4, 32, 32, INK)
    a.box(8, 8, 24, 24, INK)
    for k in range(4, 36, 8):
        for x, y, w, h in ((k, 5, 4, 3), (k + 4, 32, 4, 3), (5, k + 4, 3, 4), (32, k, 3, 4)):
            a.rect(x, y, w, h, INK)
    a.rect(5, 5, 3, 3, INK)
    a.rect(32, 32, 3, 3, INK)
    return a


def board():
    """Bakelite panel: bevelled, a screw in each corner."""
    a = Art(27, 27)
    a.rect(3, 3, 24, 24, NIGHT)
    a.mask(rounded(24, 24, 2), c("steel", 1))
    a.rect(2, 0, 20, 1, c("steel", 2))
    a.rect(0, 2, 1, 20, c("steel", 2))
    a.rect(2, 23, 20, 1, c("steel", 0))
    a.rect(23, 2, 1, 20, c("steel", 0))
    screw = grid("\n.32.\n3412\n2111\n.21.")
    slot = [(1, 2), (2, 1)]
    for x, y in ((3, 3), (17, 3), (3, 17), (17, 17)):
        a.blit(screw, x, y)
        for dx, dy in slot:
            a.px(x + dx, y + dy, c("brass", 0))
    return a


def placard():
    a = Art(11, 11)
    a.mask(rounded(11, 11, 1), c("brass", 2))
    a.rect(1, 1, 9, 9, NIGHT)
    a.rect(1, 0, 9, 1, c("brass", 4))
    a.rect(0, 1, 1, 9, c("brass", 3))
    return a


def tag_card():
    """Manila tag: clipped left corners, a brass eyelet."""
    a = Art(34, 19)
    body = rounded(31, 16, 0)
    body[0, :4] = body[1, :3] = body[2, :2] = body[3, :1] = False
    body[15, :4] = body[14, :3] = body[13, :2] = body[12, :1] = False
    a.mask(body, NIGHT, 3, 3)
    a.mask(body, c("sand", 4))
    a.mask(body & ~shift(body, 0, 1), c("ivory", 5))
    a.mask(body & ~shift(body, 0, -1), c("sand", 3))
    a.blit(grid("\n.32.\n3kk2\n2kk1\n.21."), 4, 6)
    return a


BUTTON = dict(rest=("ivory", 4, 5, 2, 1), focus=("oxblood", 4, 5, 2, 1), pressed=("oxblood", 3, 3, 1, 0), disabled=("ivory", 2, 2, 1, 0))
BUTTON_INK = dict(rest=INK, focus=c("ivory", 5), pressed=c("ivory", 4), disabled=c("ivory", 1))


def button(state):
    """A struck key: face, a lip below it, a dark seat. Pressed keys sit two pixels lower with no lip."""
    ramp, face_step, light, side, lift = BUTTON[state]
    a = Art(24, 22)
    seat = rounded(24, 20, 3)
    a.mask(seat, NIGHT, 0, 2)
    top = 0 if lift else 2
    lip = 3 if lift else 1
    if state == "disabled":
        top, lip = 2, 1
    body = rounded(22, 19 - top, 2)
    a.mask(body, c(ramp, side), 1, top + 1)
    face = rounded(22, 19 - top - lip, 2)
    a.mask(face, c(ramp, face_step), 1, top + 1)
    a.rect(3, top + 1, 18, 1, c(ramp, light))
    if state == "focus":
        a.mask(outline(np.pad(rounded(24, 22, 3), 1))[1:-1, 1:-1] | (rounded(24, 22, 3) & ~np.pad(rounded(22, 20, 2), 1)), c("brass", 4))
        a.mask(body, c(ramp, side), 1, top + 1)
        a.mask(face, c(ramp, face_step), 1, top + 1)
        a.rect(3, top + 1, 18, 1, c(ramp, light))
    return a


def draw_button(art, x, y, w, h, label, state="rest", font="label", icon=None):
    src = part("button")
    art.blit(nine(src.tagged(state), src.centre("body"), w, h), x, y)
    sink = 2 if state in ("pressed", "disabled") else 0
    face_h = h - 3 - (1 if sink else 3)
    cap = 6 if font in ("label", "text") else 14
    ty = y + 1 + sink + (face_h - cap) // 2 + (0 if sink else 0)
    write(art, x + w // 2, ty, label, font, BUTTON_INK[state], align="centre")


def slider_parts():
    track = Art(16, 7)
    track.mask(rounded(16, 7, 2), NIGHT)
    track.rect(2, 2, 12, 3, c("table", 2))
    track.rect(2, 2, 12, 1, c("table", 1))
    fill = Art(16, 7)
    fill.rect(0, 2, 16, 3, c("oxblood", 4))
    fill.rect(0, 2, 16, 1, c("oxblood", 5))
    knobs = []
    for focus in (False, True):
        k = Art(11, 15)
        k.mask(rounded(11, 15, 2), c("brass", 4) if focus else NIGHT)
        k.mask(rounded(9, 13, 1), c("ivory", 4), 1, 1)
        k.rect(2, 1, 7, 1, c("ivory", 5))
        k.rect(1, 11, 9, 3, c("ivory", 2))
        k.rect(5, 3, 1, 7, c("oxblood", 4))
        knobs.append(k)
    return track, fill, knobs


def toggle(on, focus=False):
    """Slide switch in a brass plate: the window shows red when on."""
    a = Art(26, 14)
    a.mask(rounded(26, 14, 3), c("brass", 4) if focus else NIGHT)
    a.mask(rounded(24, 12, 2), c("brass", 2), 1, 1)
    a.rect(3, 1, 20, 1, c("brass", 4))
    a.rect(3, 12, 20, 1, c("brass", 1))
    a.mask(rounded(20, 8, 2), NIGHT, 3, 3)
    a.rect(4, 4, 18, 6, c("oxblood", 3) if on else c("table", 2))
    a.rect(4, 4, 18, 1, c("oxblood", 2) if on else c("table", 1))
    x = 13 if on else 4
    a.mask(rounded(9, 8, 1), NIGHT, x, 3)
    a.rect(x + 1, 3, 7, 7, c("ivory", 4))
    a.rect(x + 1, 3, 7, 1, c("ivory", 5))
    a.rect(x + 1, 9, 7, 1, c("ivory", 2))
    for k in (3, 5):
        a.rect(x + k, 5, 1, 3, c("ivory", 2))
    return a


def tab(active):
    """Index tab on a sheet: the active one runs into the page below it."""
    a = Art(24, 16)
    body = rounded(24, 16, 3, "ab")
    y = 0 if active else 2
    a.mask(body[:16 - y], PAPER if active else PAPER_LO, 0, y)
    a.mask((body & ~shift(body, 0, 1))[:16 - y], PAPER_HI if active else PAPER, 0, y)
    a.mask((body & ~shift(body, -1, 0))[:16 - y], PAPER_LO if active else PAPER_EDGE, 0, y)
    if not active:
        a.rect(0, 15, 24, 1, PAPER_EDGE)
    return a


CURSOR = """
kk......
krkk....
krrrkk..
krorrrkk
kroorrrk
krrrrrkk
krrrkk..
krkk....
kk......
"""


def rules():
    """Four dividers, each a 16 pixel tile: pencil, printed double rule, scale bar, route dashes."""
    pencil = Art(16, 5)
    for x in range(16):
        if x not in (5, 11, 12):
            pencil.px(x, 2, GRAPHITE)
    pencil.px(3, 3, GRAPHITE)
    pencil.px(9, 1, GRAPHITE)
    double = Art(16, 5)
    double.rect(0, 0, 16, 2, INK)
    double.rect(0, 4, 16, 1, INK)
    scale = Art(16, 5)
    scale.rect(0, 0, 16, 1, INK)
    scale.rect(0, 4, 16, 1, INK)
    scale.rect(0, 1, 8, 3, INK)
    route = Art(16, 5)
    route.rect(0, 1, 5, 2, RED)
    route.rect(8, 1, 5, 2, RED)
    return [pencil, double, scale, route]


WEAR = [(3, 2), (4, 2), (4, 3), (17, 0), (18, 0), (27, 6), (27, 7), (28, 7), (9, 11), (10, 11), (21, 14), (2, 18), (2, 19), (3, 19),
        (14, 22), (15, 22), (15, 23), (29, 21), (7, 28), (8, 28), (22, 29), (23, 29), (23, 30)]


def worn(image):
    """Knock the same designed chips out of every stamp, as a rubber die would."""
    out = image.copy()
    h, w = out.shape[:2]
    for x, y in WEAR:
        for ox in range(0, w, 32):
            for oy in range(0, h, 32):
                if ox + x < w and oy + y < h:
                    out[oy + y, ox + x] = 0
    return out


def stamp(text, colour=None, font="display", pad=4, lean=True):
    """Boxed rubber stamp. Columns step down a pixel every so often, so it sits a few degrees off square."""
    colour = colour or RED_DEEP
    cap = 14 if font == "display" else 6
    probe = Art(400, 40)
    right = write(probe, 0, 2, text, font, colour)
    w, h = right + pad * 2 + 4, cap + pad * 2 + 4
    a = Art(w, h)
    a.box(0, 0, w, h, colour, 2)
    write(a, pad + 2, pad + 2, text, font, colour)
    image = worn(a.a)
    if not lean:
        return image
    step = max(16, w // 4)
    out = np.zeros((h + (w - 1) // step, w, 4), np.uint8)
    for x in range(w):
        out[x // step:x // step + h, x] = image[:, x]
    return out


def grade_stamp(letter, colour=None):
    import logo
    colour = colour or RED_DEEP
    a = Art(68, 68)
    a.ring(34, 34, 34, 3, colour)
    a.ring(34, 34, 29, 1, colour)
    m = logo.GRADES[letter]()
    a.mask(m, colour, 34 - m.shape[1] // 2, 14)
    return worn(a.a)


def pip(full):
    a = Art(8, 7)
    for row in range(6):
        off = (5 - row) // 2
        a.rect(off, row, 5, 1, (INK if row < 4 else c("slate", 0)) if full else PAPER_LO)
    return a


SYMBOLS = dict(kestrel="""
.....w.....
....www....
w...www...w
www.www.www
.wwwwwwwww.
..wwwwwww..
....www....
...wwwww...
..wwwwwww..
..w.w.w.w..
""", manta="""
.....ww.....
....wwww....
...wwwwww...
.wwwwwwwwww.
wwwwwwwwwwww
wwwwwwwwwwww
.wwwwwwwwww.
...wwwwww...
....wwww....
.....ww.....
.....w......
....w.......
""", wraith="""
.....ww.....
.....ww.....
....wwww....
....wwww....
...wwwwww...
w..wwwwww..w
ww.wwwwww.ww
wwwwwwwwwwww
.wwww..wwww.
..ww....ww..
..w......w..
""", vesper="""
.....w.....
.....w.....
....www....
....www....
wwwwwwwwwww
.wwwwwwwww.
...wwwww...
...ww.ww...
..ww...ww..
..w.....w..
""", aurelia="""
....www....
.w..www..w.
.ww.....ww.
...wwwww...
ww.wwwww.ww
ww.wwwww.ww
ww.wwwww.ww
...wwwww...
.ww.....ww.
.w..www..w.
....www....
""", crown="""
...........
w....w....w
ww..www..ww
ww..www..ww
www.www.www
wwwwwwwwwww
wwwwwwwwwww
...........
wwwwwwwwwww
wwwwwwwwwww
""", leviathan="""
.........ww
........www
.......www.
...ww..www.
..wwww.www.
.wwwwwwwww.
wwwwwwwww..
ww.wwwww...
w...www....
....w......
""", halcyon="""
.....w.....
....www....
...wwwww...
..wwwwwww..
.www.w.www.
www..w..www
ww.......ww
w.........w
""", sovereign="""
...wwwww...
.wwwwwwwww.
.ww.....ww.
ww.......ww
ww..www..ww
ww..www..ww
ww.......ww
.ww.....ww.
.wwwwwwwww.
...wwwww...
""")
ENAMEL = dict(kestrel=("slate", 2, 3), manta=("amber", 1, 2), wraith=("cloud", 2, 3), vesper=("glass", 1, 2), aurelia=("brass", 1, 2), crown=("cloud", 1, 3),
              leviathan=("steel", 1, 2), halcyon=("oxblood", 2, 3), sovereign=("slate", 1, 3))


def badge(name, size=27, locked=False):
    """Enamel pin: brass rim lit from the upper left, a flat field, the emblem in ivory."""
    a = Art(size + 2, size + 2)
    r = size / 2
    a.disc(r + 2, r + 2, r, NIGHT)
    a.disc(r, r, r, c("brass", 2))
    y, x = np.mgrid[0:size + 2, 0:size + 2] + .5
    ring = ((x - r) ** 2 + (y - r) ** 2 <= r * r) & ((x - r) ** 2 + (y - r) ** 2 > (r - 2) ** 2)
    a.mask(ring & (x + y < size * .82), c("brass", 4))
    a.mask(ring & (x + y > size * 1.3), c("brass", 1))
    ramp, low, high = ENAMEL[name] if not locked else ("table", 1, 2)
    a.disc(r, r, r - 2, c(ramp, low))
    field = ((x - r) ** 2 + (y - r) ** 2 <= (r - 2) ** 2)
    a.mask(field & (y < r * .9 - (x - r) * .35), c(ramp, high))
    emblem = grid(SYMBOLS[name])
    if locked:
        emblem = np.where(emblem[..., 3:] > 0, np.array(c("table", 3), np.uint8), 0).astype(np.uint8)
    eh, ew = emblem.shape[:2]
    ex, ey = int(r - ew / 2 + .5), int(r - eh / 2 + .5)
    if not locked:
        a.blit(np.where(emblem[..., 3:] > 0, np.array(c(ramp, 0) if ramp != "table" else NIGHT, np.uint8), 0).astype(np.uint8), ex + 1, ey + 1)
    a.blit(emblem, ex, ey)
    return a


def badge_focus(lit):
    """The ring that stands round whichever flagship badge has the focus: ivory at rest, amber on the beat."""
    a = Art(31, 31)
    y, x = np.mgrid[0:31, 0:31] + .5
    d = np.hypot(x - 14.5, y - 14.5)
    ring = (d <= 14.5) & (d > 13.2)
    a.mask(shift(ring, 1, 1), NIGHT)
    a.mask(ring, c("amber", 4) if lit else c("ivory", 5))
    for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)):
        tx, ty = 14 + dx * 15, 14 + dy * 15
        a.rect(tx - (dy != 0), ty - (dx != 0), 1 + 2 * (dy != 0), 1 + 2 * (dx != 0), c("brass", 5) if lit else c("brass", 4))
    return a


RIBBONS = dict(gold=("brass", 3, "brass", 5), teal=("glass", 2, "glass", 3), paper=("slate", 2, "ivory", 5), hot=("oxblood", 3, "amber", 3))


def ribbon(name):
    """Medal ribbon bar: enamel field, two stripes, a dark seat."""
    field, step, stripe, light = RIBBONS[name]
    a = Art(23, 10)
    a.rect(1, 1, 22, 9, NIGHT)
    a.rect(0, 0, 22, 9, c(field, step))
    a.rect(0, 0, 22, 1, c(field, step + 1))
    a.rect(0, 8, 22, 1, c(field, step - 1))
    for x in (5, 14):
        a.rect(x, 0, 3, 9, c(stripe, light))
        a.rect(x, 8, 3, 1, c(stripe, light - 1))
    return a


def clip():
    """Brass spring clip for the pause board."""
    a = Art(44, 16)
    a.mask(rounded(44, 12, 2), NIGHT, 0, 4)
    a.mask(rounded(42, 10, 1), c("brass", 2), 1, 5)
    a.rect(2, 5, 40, 1, c("brass", 4))
    a.rect(2, 13, 40, 2, c("brass", 1))
    a.mask(rounded(18, 8, 2), NIGHT, 13, 0)
    a.mask(rounded(16, 7, 1), c("brass", 3), 14, 1)
    a.rect(15, 1, 14, 1, c("brass", 5))
    a.rect(17, 4, 10, 3, NIGHT)
    return a


_parts = {}


def part(name):
    if name not in _parts:
        _parts[name] = ase.Source(ART / f"ui/{name}.aseprite")
    return _parts[name]


def panel(name, w, h):
    src = part(name)
    return nine(src.frame(), src.centre("body"), w, h)


def build(save_picture):
    save("panel_paper", [paper_sheet()], slices=[("body", [(0, 0, 0, 27, 27)], (4, 4, 16, 16), None)])
    save("panel_chart", [chart_sheet()], slices=[("body", [(0, 0, 0, 43, 43)], (12, 12, 16, 16), None)])
    save("panel_board", [board()], slices=[("body", [(0, 0, 0, 27, 27)], (8, 8, 8, 8), None)])
    save("panel_placard", [placard()], slices=[("body", [(0, 0, 0, 11, 11)], (3, 3, 5, 5), None)])
    save("panel_tag", [tag_card()], slices=[("body", [(0, 0, 0, 34, 19)], (12, 6, 14, 4), None)])
    names = list(BUTTON)
    save("button", [button(n) for n in names], states(names), [("body", [(0, 0, 0, 24, 22)], (6, 6, 12, 6), None)])
    track, fill, knobs = slider_parts()
    save("slider_track", [track], slices=[("body", [(0, 0, 0, 16, 7)], (4, 2, 8, 3), None)])
    save("slider_fill", [fill])
    save("slider_knob", knobs, states(["rest", "focus"]))
    save("toggle", [toggle(False), toggle(True), toggle(False, True), toggle(True, True)], states(["off", "on", "off_focus", "on_focus"]))
    save("tab", [tab(True), tab(False)], states(["active", "idle"]), [("body", [(0, 0, 0, 24, 16)], (6, 5, 12, 6), None)])
    arrow = grid(CURSOR)
    nudged = np.zeros_like(arrow)
    nudged[:, 1:] = arrow[:, :-1]
    save("cursor", [arrow, nudged], [("point", 0, 1)], durations=[420, 180])
    save("divider", rules(), states(["pencil", "double", "scale", "route"]))
    save("pip", [pip(True), pip(False)], states(["full", "empty"]))
    save("clip", [clip()])
    save("ribbon", [ribbon(n) for n in RIBBONS], states(list(RIBBONS)))
    for name in ("kestrel", "manta", "wraith"):
        save(f"badge_{name}", [badge(name, 27)])
    for name in ("vesper", "aurelia", "crown", "leviathan", "halcyon", "sovereign"):
        save(f"badge_{name}", [badge(name, 23), badge(name, 23, True)], states(["met", "locked"]))
    save("badge_focus", [badge_focus(False), badge_focus(True)], [("focus", 0, 1)], [("badge", [(0, 3, 3, 23, 23)], None, None)], durations=[420, 180])
    words = ["CLEARED", "LOST", "FLAGSHIP", "NEW RECORD", "PAUSED"]
    frames = [stamp(w) for w in words]
    cell = (max(f.shape[1] for f in frames), max(f.shape[0] for f in frames))
    padded = []
    for f in frames:
        a = Art(*cell)
        a.blit(f, 0, 0)
        padded.append(a)
    save("stamp", padded, states([w.lower().replace(" ", "_") for w in words]))
    save("stamp_grade", [grade_stamp(g) for g in "SABCD"], states([f"grade_{g.lower()}" for g in "SABCD"]))
    _parts.clear()

    sheet = Art(420, 250, TABLE)
    sheet.blit(panel("panel_paper", 120, 70), 6, 6)
    sheet.blit(panel("panel_chart", 130, 86), 134, 6)
    sheet.blit(panel("panel_board", 120, 70), 276, 6)
    sheet.blit(panel("panel_placard", 60, 13), 290, 20)
    write(sheet, 320, 23, "WAKE", "label", c("ivory", 4), align="centre")
    sheet.blit(panel("panel_tag", 100, 19), 286, 44)
    write(sheet, 304, 50, "BEST 1,482,500", "text", INK)
    write(sheet, 14, 14, "Flight record", "text", INK)
    for k, n in enumerate(("pencil", "double", "scale", "route")):
        tile = part("divider").tagged(n)
        for x in range(0, 96, 16):
            sheet.blit(tile, 14 + x, 26 + k * 9)
    for k, state in enumerate(BUTTON):
        draw_button(sheet, 6 + k * 84, 100, 78, 22, state.upper(), state)
    draw_button(sheet, 6, 128, 120, 30, "LAUNCH", "focus", "display")
    draw_button(sheet, 132, 128, 120, 30, "LAUNCH", "rest", "display")
    sheet.blit(part("cursor").frame(0), 258, 138)
    tr = part("slider_track")
    sheet.blit(nine(tr.frame(), tr.centre("body"), 100, 7), 280, 136)
    for x in range(282, 340, 16):
        sheet.blit(part("slider_fill").frame()[:, :min(16, 340 - x)], x, 136)
    sheet.blit(part("slider_knob").tagged("focus"), 335, 132)
    for k, n in enumerate(("off", "on", "off_focus", "on_focus")):
        sheet.blit(part("toggle").tagged(n), 280 + k * 30, 152)
    tb = part("tab")
    sheet.blit(panel("panel_paper", 200, 40), 6, 185)
    for k, (label, n) in enumerate((("SOUND", "active"), ("CONTROLS", "idle"), ("DISPLAY", "idle"))):
        sheet.blit(nine(tb.tagged(n), tb.centre("body"), 60, 16), 10 + k * 62, 170)
        write(sheet, 40 + k * 62, 175 + (0 if n == "active" else 2), label, "label", INK if n == "active" else INK_SOFT, align="centre")
    for k, n in enumerate(("kestrel", "manta", "wraith")):
        sheet.blit(part(f"badge_{n}").frame(), 214 + k * 32, 168)
    for k, n in enumerate(("vesper", "aurelia", "crown", "leviathan", "halcyon", "sovereign")):
        sheet.blit(part(f"badge_{n}").tagged("locked" if k > 3 else "met"), 214 + k * 27, 200)
    sheet.rect(0, 228, 420, 22, PAPER)
    for k in range(5):
        sheet.blit(part("pip").tagged("full" if k < 3 else "empty"), 316 + k * 7, 190)
    out = Art(420, 340, TABLE)
    out.blit(sheet, 0, 0)
    out.rect(0, 228, 420, 112, PAPER)
    x = 6
    for k in range(5):
        frame = part("stamp").frame(k)
        out.blit(frame, x, 232)
        x += int(np.nonzero(frame[..., 3].any(0))[0].max()) + 8
    for k in range(5):
        out.blit(part("stamp_grade").frame(k), 6 + k * 72, 266)
    out.blit(part("clip").frame(), 368, 290)
    save_picture(out, "menu-kit", (1, 3))
