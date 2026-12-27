"""The feather craft that carry HALCYON's beams: a soot lamp behind a brass collar with two enamel vanes swept back from it.
It comes in folded like a quill, spreads its vanes to hold, and burns a lamp in its nose for as long as the beam lasts.
Nose down it hangs over a falling beam; nose level one lights a level beam at the screen's edge and a blind one stops it at the gap."""
import numpy as np

import aseio
import palette
from palette import ART, rgb

LONG, WIDE = 16, 19
INKS = [(f"{r} {i}", c) for r in ("enamel", "soot", "ormolu", "danger", "violet") for i, c in enumerate(palette.RAMPS[r])]
KEY = {**{k: ("enamel", i) for i, k in enumerate("012345")}, **{k: ("soot", i) for i, k in enumerate("abcdefgh")},
       **{k: ("ormolu", i) for i, k in enumerate("uvwxyz")}}
OPEN = ["................",
        "555.............",
        "4455555.........",
        ".344445555......",
        "..3344444451....",
        "...2233344zggf..",
        "...2222223yfffe.",
        "...ffffffgxeee##",
        "...eeeeeefxeee##",
        "...ddddddewddd##",
        "...ddddddewddd##",
        "...ccccccdwccc##",
        "...1111112wcccc.",
        "...1122233wbbb..",
        "..2334444431....",
        ".234443332......",
        "2343322.........",
        "221.............",
        "................"]
HALF = ["................",
        "................",
        "................",
        "455555..........",
        "34444555551.....",
        ".3333344zggf....",
        "..222223yfffe...",
        "...fffffgxeee##.",
        "...eeeeefxeee##.",
        "...dddddewddd##.",
        "...dddddewddd##.",
        "...cccccdwccc##.",
        "..1111112wcccc..",
        ".2222233wbbb....",
        "2344444431......",
        "233322..........",
        "................",
        "................",
        "................"]
FOLD = ["................",
        "................",
        "................",
        "................",
        "................",
        "..45555555zggf..",
        "..34444444yfffe.",
        "...ffffffgxeee##",
        "...eeeeeefxeee##",
        "...ddddddewddd##",
        "...ddddddewddd##",
        "...ccccccdwccc##",
        "..33333332wcccc.",
        "..22222221wbbb..",
        "................",
        "................",
        "................",
        "................",
        "................"]
LENS = {"off": "aaaaa", "thread": "01210", "swell": "12321", "charge": "23332", "beat": "12321", "fire": "34443", "burn": "44444"}
HEAT, PLUG, FACE = "23432", "gffeeddcc", "zyyxxxwwv"
RAMPS = {"rose": "danger", "void": "violet"}
STATES = (("off", FOLD), ("off", HALF), ("thread", OPEN), ("swell", OPEN), ("charge", OPEN), ("beat", OPEN), ("fire", OPEN), ("burn", OPEN))


def stamp(rows, ramp=None, lens=None, heat=None):
    """One craft, nose to the right with its tip on the last column: the lit drawing and what glows on it. Without a lens the nose
    is a blind plug as wide as the beam, faced with brass: the mark of where a level beam stops."""
    art, glow = np.zeros((WIDE, LONG, 4), np.uint8), np.zeros((WIDE, LONG, 4), np.uint8)
    shift = LONG - max(len(row.rstrip(".")) for row in rows)
    eye = [y for y, row in enumerate(rows) if "#" in row]
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c == ".":
                continue
            if c == "#":
                art[y, x + shift] = (*rgb(*KEY["a"]), 255)
                if lens and lens[y - eye[0]] != "a":
                    step = lens[y - eye[0]]
                    glow[y, x + shift] = (*rgb(ramp, int(step) + (row[x + 1:x + 2] != "#" and step != "4")), 255)
                continue
            art[y, x + shift] = (*rgb(*KEY[c]), 255)
    if lens is None:
        for n, (back, face) in enumerate(zip(PLUG, FACE)):
            art[eye[0] - 2 + n, LONG - 2:] = (*rgb(*KEY[back]), 255), (*rgb(*KEY[face]), 255)
        if heat:
            for n, step in enumerate(heat):
                glow[eye[0] + n, LONG - 5] = (*rgb(ramp, int(step)), 255)
    return art, glow


def down(image):
    return np.ascontiguousarray(image.transpose(1, 0, 2))


def padded(image, size):
    out = np.zeros((size, size, 4), np.uint8)
    out[:image.shape[0], :image.shape[1]] = image
    return out


def sheets():
    """Every frame in order, lit and glowing, with its tags: for the builder and for looking at them."""
    art, glow, tags = [], [], []

    def add(name, pairs, turn=lambda i: i):
        tags.append((name, len(art), len(art) + len(pairs) - 1))
        for lit, lamp in pairs:
            art.append(padded(turn(lit), WIDE))
            glow.append(padded(turn(lamp), WIDE))

    for kind, ramp in RAMPS.items():
        lamps = [stamp(rows, ramp, LENS[lens]) for lens, rows in STATES]
        add(f"{kind}_level", lamps)
        add(f"{kind}_down", lamps, down)
    add("catch", [stamp(FOLD), stamp(HALF), stamp(OPEN)] + [stamp(OPEN, ramp, heat=HEAT) for ramp in RAMPS.values()])
    return art, glow, tags


def emitter():
    art, glow, tags = sheets()
    level = [(first, LONG - 1, WIDE // 2) for name, first, _ in tags if not name.endswith("down")]
    fall = [(first, WIDE // 2, LONG - 1) for name, first, _ in tags if name.endswith("down")]
    aseio.write(ART / "bosses/halcyon_emitter.aseprite", (WIDE, WIDE), [("art", art), ("glow", glow)], [70] * len(art), tags,
                [("pivot", sorted(level + fall))], INKS)


JOBS = {"beams/emitter": emitter}
