"""The faces: Atlas Text, Atlas Numerals, Atlas Display and Atlas Titling. Drawn here, written to art/ui/font_*.aseprite, read back for layout."""
import json
from functools import lru_cache

import numpy as np

import ase
import glyphs
import titling
from draw import ROUND, rounded
from palette import ART
from tone import SWATCHES, c

KEY_L, KEY_R = "\ue000", "\ue001"
PAD = dict(a="\ue100", b="\ue101", x="\ue102", y="\ue103", dpad="\ue104", stick="\ue105", menu="\ue107")


def keycap(label):
    """The string that draws a key: KEY_L, one private-use glyph per character, KEY_R."""
    return KEY_L + "".join(chr(0xE000 + ord(ch)) for ch in label) + KEY_R


def text_face():
    cell = 11
    out = {}
    for line in glyphs.TEXT.strip().splitlines():
        name, top, body = line.split(" ", 2)
        m = glyphs.rows(body)
        g = np.zeros((cell, m.shape[1]), bool)
        g[int(top):int(top) + m.shape[0]] = m
        out[glyphs.key(name)] = (g, m.shape[1] + 1)
    tiny = {line[0]: glyphs.rows(line[2:]) for line in glyphs.TINY.strip().splitlines()}
    edge = np.zeros((cell, 2), bool)
    edge[1:9, 0] = edge[0:10, 1] = True
    out[KEY_L] = (edge, 2)
    out[KEY_R] = (edge[:, :1], 2)
    for ch, m in tiny.items():
        g = np.zeros((cell, m.shape[1] + 1), bool)
        g[0:10] = True
        g[3:8, :m.shape[1]] &= ~m
        out[chr(0xE000 + ord(ch))] = (g, g.shape[1])
    disc = np.zeros((cell, 9), bool)
    disc[1:10] = rounded(9, 9, 3)
    for ch, code in zip("ABXY", (PAD["a"], PAD["b"], PAD["x"], PAD["y"])):
        g = disc.copy()
        g[3:8, 3:6] &= ~tiny[ch]
        out[code] = (g, 10)
    cross = np.zeros((cell, 9), bool)
    cross[1:10, 3:6] = cross[4:7, 0:9] = True
    cross[5, 4] = False
    out[PAD["dpad"]] = (cross, 10)
    stick = disc.copy()
    stick[3:8, 2:7] &= ~rounded(5, 5, 1)
    stick[4:7, 3:6] = True
    out[PAD["stick"]] = (stick, 10)
    menu = np.zeros((cell, 9), bool)
    menu[2:9] = rounded(9, 7, 2)
    menu[4, 2:7] = menu[6, 2:7] = False
    out[PAD["menu"]] = (menu, 10)
    return dict(name="text", cell=cell, cap_top=2, cap=6, x_height=5, baseline=8, line=11, space=3, glyphs=out, kern={})


def numeral_face():
    out = {}
    for line in glyphs.NUMERAL.strip().splitlines():
        name, body = line.split(" ", 1)
        m = glyphs.rows(body)
        out[glyphs.key(name)] = (m, m.shape[1] + 1)
    return dict(name="numeral", cell=9, cap_top=0, cap=9, x_height=9, baseline=9, line=11, space=4, glyphs=out, kern={})


H, T, S = 14, 4, 2


def plate(w):
    return np.zeros((H, w), bool)


def bar(m, x0, y0, x1, y1):
    m[y0:y1, x0:x1] = True


def diag(m, xa, xb, y0, y1, w):
    for y in range(y0, y1):
        x = int(round(xa + (xb - xa) * (y - y0) / max(1, y1 - 1 - y0)))
        m[y, max(0, x):x + w] = True


def bowl(m, x0, y0, x1, y1, left, top, right, bottom, corners="abcd", r=3):
    outer = rounded(x1 - x0, y1 - y0, r, corners)
    inner = np.zeros_like(outer)
    iw, ih = x1 - x0 - left - right, y1 - y0 - top - bottom
    inner[top:top + ih, left:left + iw] = rounded(iw, ih, max(0, r - 2), corners)
    m[y0:y1, x0:x1] |= outer & ~inner


def display_face():
    g = {}

    def new(ch, w):
        g[ch] = plate(w)
        return g[ch]

    m = new("A", 11); diag(m, 4, 0, 0, H, S); diag(m, 4, 7, 0, H, T); bar(m, 2, 9, 9, 11)
    m = new("B", 10); bar(m, 0, 0, T, H); bowl(m, 0, 0, 9, 7, 0, S, S, 0, "bc", 2); bowl(m, 0, 6, 10, H, 0, S, S, S, "bc", 3)
    m = new("C", 10); bowl(m, 0, 0, 10, H, T, S, S, S); m[5:10, 6:] = False
    m = new("D", 10); bar(m, 0, 0, T, H); bowl(m, 0, 0, 10, H, 0, S, S, S, "bc", 4)
    m = new("E", 9); bar(m, 0, 0, T, H); bar(m, 0, 0, 9, S); bar(m, 7, 0, 9, 4); bar(m, T, 6, 7, 8); bar(m, 0, 12, 9, H); bar(m, 7, 10, 9, H)
    m = new("F", 9); bar(m, 0, 0, T, H); bar(m, 0, 0, 9, S); bar(m, 7, 0, 9, 4); bar(m, T, 6, 7, 8)
    m = new("G", 10); bowl(m, 0, 0, 10, H, T, S, S, S); m[5:8, 6:] = False; bar(m, 6, 7, 10, 9)
    m = new("H", 10); bar(m, 0, 0, T, H); bar(m, T, 6, 8, 8); bar(m, 8, 0, 10, H)
    m = new("I", 4); bar(m, 0, 0, T, H)
    m = new("J", 9); bar(m, 5, 0, 9, H); m[H - 1, 8] = False; bar(m, 1, 12, 6, H); bar(m, 0, 9, 2, 13)
    m = new("K", 11); bar(m, 0, 0, T, H); diag(m, 9, 4, 0, 8, S); diag(m, 5, 8, 6, H, 3)
    m = new("L", 9); bar(m, 0, 0, T, H); bar(m, 0, 12, 9, H); bar(m, 7, 10, 9, H)
    m = new("M", 15); bar(m, 0, 0, T, H); diag(m, 4, 7, 0, 10, 3); diag(m, 11, 8, 0, 10, S); bar(m, 13, 0, 15, H)
    m = new("N", 11); bar(m, 0, 0, S, H); diag(m, 2, 6, 0, H, T); bar(m, 9, 0, 11, H)
    m = new("O", 11); bowl(m, 0, 0, 11, H, T, S, S, S, r=4)
    m = new("P", 10); bar(m, 0, 0, T, H); bowl(m, 0, 0, 10, 9, 0, S, S, S, "bc", 3)
    m = new("Q", 11); bowl(m, 0, 0, 11, H, T, S, S, S, r=4); diag(m, 5, 8, 10, H, 3)
    m = new("R", 11); bar(m, 0, 0, T, H); bowl(m, 0, 0, 10, 8, 0, S, S, S, "bc", 3); diag(m, 5, 8, 8, H, 3)
    g["S"] = glyphs.rows(glyphs.DIGITS["S"])
    m = new("T", 10); bar(m, 0, 0, 10, S); bar(m, 0, 0, 2, 4); bar(m, 8, 0, 10, 4); bar(m, 3, 0, 7, H)
    m = new("U", 10); bowl(m, 0, 0, 10, H, T, 0, S, S, "cd", 3)
    m = new("V", 11); diag(m, 0, 4, 0, H, T); diag(m, 9, 6, 0, H, S)
    m = new("W", 16); diag(m, 0, 3, 0, H, T); diag(m, 7, 5, 0, H, S); diag(m, 7, 10, 0, H, T); diag(m, 14, 12, 0, H, S)
    m = new("X", 11); diag(m, 0, 7, 0, H, T); diag(m, 9, 0, 0, H, S)
    m = new("Y", 11); diag(m, 0, 3, 0, 8, T); diag(m, 9, 6, 0, 8, S); bar(m, 3, 7, 7, H)
    m = new("Z", 10); bar(m, 0, 0, 10, S); bar(m, 0, 0, 2, 4); diag(m, 6, 0, 2, 12, T); bar(m, 0, 12, 10, H); bar(m, 8, 10, 10, H)
    m = new("0", 9); bowl(m, 0, 0, 9, H, T, S, S, S)
    m = new("1", 8); bar(m, 2, 0, 6, H); bar(m, 0, 2, 2, 4); m[1, 1] = True; bar(m, 0, 12, 8, H)
    m = new("4", 10); bar(m, 5, 0, 9, H); diag(m, 4, 0, 0, 9, S); bar(m, 0, 9, 10, 11)
    for ch in "235678" "9":
        g[ch] = glyphs.rows(glyphs.DIGITS[ch])
    m = new(".", 3); bar(m, 0, 11, 3, H)
    m = new(",", 3); bar(m, 0, 11, 3, H); m[H - 1, 0] = False
    m = new(":", 3); bar(m, 0, 4, 3, 7); bar(m, 0, 11, 3, H)
    m = new("!", 4); bar(m, 0, 0, 4, 7); bar(m, 1, 7, 3, 10); bar(m, 0, 11, 4, H)
    m = new("-", 6); bar(m, 0, 6, 6, 8)
    m = new("/", 8); diag(m, 6, 0, 0, H, S)
    m = new("'", 3); bar(m, 0, 0, 3, 3); bar(m, 1, 3, 3, 5)
    m = new("?", 9); bowl(m, 0, 0, 9, 8, 0, S, T, S, "ab", 3); m[4:8, :2] = False; m[6:8, 2:5] = False; bar(m, 3, 7, 6, 10); bar(m, 3, 11, 6, H); m[2:4, 0:2] = True
    kern = {"AT": -2, "TA": -2, "AV": -2, "VA": -2, "LT": -2, "AY": -2, "YA": -2, "LA": 0, "TO": -1, "OT": -1, "PA": -1, "RT": -1, "AW": -1, "WA": -1,
            "LV": -2, "LY": -2, "FA": -1, "T.": -2, "Y.": -2, "V.": -2, "KE": 0, "ST": -1, "TR": -1}
    return dict(name="display", cell=H, cap_top=0, cap=H, x_height=H, baseline=H, line=18, space=6, glyphs={k: (v, v.shape[1] + 2) for k, v in g.items()}, kern=kern)


def label_face():
    """Atlas Text caps struck twice, one pixel apart: the weight for readouts over a moving sea."""
    f = text_face()
    out = {}
    for ch, (m, advance) in f["glyphs"].items():
        if ord(ch) < 0x2000 and not ch.islower():
            wide = np.pad(m, ((0, 0), (0, 1)))
            out[ch] = (wide | np.roll(wide, 1, 1), advance + 1)
    return {**f, "name": "label", "glyphs": out, "space": 4}


FACES = (text_face, label_face, numeral_face, display_face, titling.titling_face)


def build():
    """Each glyph is a frame tagged u<code point>; slice 'advance' gives its set width and the line cell."""
    summary = {}
    ink = c("ivory", 5)
    for make in FACES:
        f = make()
        order = sorted(f["glyphs"])
        width = max(f["glyphs"][k][0].shape[1] for k in order)
        frames, tags, keys = [], [], []
        for n, ch in enumerate(order):
            m, advance = f["glyphs"][ch]
            image = np.zeros((f["cell"], width, 4), np.uint8)
            image[:, :m.shape[1]][m] = ink
            frames.append(image)
            tags.append((f"u{ord(ch):04x}", n, n))
            keys.append((n, 0, 0, advance, f["cell"]))
        ase.write(ART / f"ui/font_{f['name']}.aseprite", (width, f["cell"]), [("ink", frames)], [100] * len(frames), tags,
                  [("advance", keys, None, None)], SWATCHES)
        summary[f["name"]] = dict(cell=[width, f["cell"]], cap_top=f["cap_top"], cap_height=f["cap"], x_height=f["x_height"], baseline=f["baseline"],
                                  line_height=f["line"], space=f["space"], kerning=f["kern"],
                                  advance={f"u{ord(ch):04x}": f["glyphs"][ch][1] for ch in order})
    (ART / "ui/fonts.json").write_text(json.dumps(summary, indent=1) + "\n")


class Face:
    def __init__(self, name):
        src = ase.Source(ART / f"ui/font_{name}.aseprite")
        self.info = json.loads((ART / "ui/fonts.json").read_text())[name]
        self.glyphs = {}
        for tag, (first, _) in src.tags.items():
            x, y, w, h = src.box("advance", first)
            image = src.frame(first)[..., 3] > 0
            self.glyphs[chr(int(tag[1:], 16))] = (image, w)
        self.cell = self.info["cell"][1]
        self.cap_top, self.cap = self.info["cap_top"], self.info["cap_height"]

    def mask(self, text, track=0):
        """Boolean lettering one cell high."""
        x, spans = 0, []
        for n, ch in enumerate(text):
            if ch == " ":
                x += self.info["space"] + track
                continue
            image, advance = self.glyphs[ch]
            x += self.info["kerning"].get(text[n - 1:n + 1], 0) if n else 0
            cols = np.nonzero(image.any(0))[0]
            if len(cols):
                spans.append((x, image[:, :cols.max() + 1]))
            x += advance + track
        width = max([sx + im.shape[1] for sx, im in spans], default=0)
        out = np.zeros((self.cell, max(1, width)), bool)
        for sx, im in spans:
            out[:, sx:sx + im.shape[1]] |= im
        return out

    def width(self, text, track=0):
        return self.mask(text, track).shape[1]

    def wrap(self, text, width):
        lines, line = [], ""
        for word in text.split(" "):
            trial = f"{line} {word}".strip()
            if line and self.width(trial) > width:
                lines.append(line)
                line = word
            else:
                line = trial
        return lines + [line]


@lru_cache(None)
def face(name):
    return Face(name)


def write(art, x, y, text, font="text", ink=None, drop=None, align="left", track=0, depth=1):
    """y is the cap line. drop is a hard shadow colour to the lower right. Returns the right edge."""
    f = face(font)
    m = f.mask(text, track)
    w = m.shape[1]
    x = x - w if align == "right" else x - w // 2 if align == "centre" else x
    top = y - f.cap_top
    if drop:
        for k in range(1, depth + 1):
            for dx, dy in ((k, k), (k, k - 1), (k - 1, k)):
                art.mask(m, drop, x + dx, top + dy)
    art.mask(m, ink or c("ivory", 5), x, top)
    return x + w


def paragraph(art, x, y, text, width, font="text", ink=None, drop=None, align="left", line=None):
    f = face(font)
    for n, row in enumerate(f.wrap(text, width)):
        ax = x + width if align == "right" else x + width // 2 if align == "centre" else x
        write(art, ax, y + n * (line or f.info["line_height"]), row, font, ink, drop, align)
    return y + (n + 1) * (line or f.info["line_height"])
