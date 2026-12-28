"""THE GIANT, stand-in: flat shapes at the final size and mounts, enough to judge how she plays. python -c "from craft import giant; giant.build()\""""
import numpy as np
from PIL import Image, ImageDraw

import aseio
import palette
from palette import ART, rgb

SIZE, CENTRE, DROOP = (208, 156), (104, 78), .09
INKS = [(f"{r} {i}", c) for r in ("oxblood", "scarlet", "ivory", "steel", "fire") for i, c in enumerate(palette.RAMPS[r])]
DARK, RED, LIT, BONE, IRON, GLASS = ("oxblood", 0), ("scarlet", 1), ("scarlet", 2), ("ivory", 3), ("steel", 1), ("steel", 4)
ENGINES = (-60, -29), (-41, -31), (-22, -33), (22, -33), (41, -31), (60, -29)
WING = (-100, -20), (-60, -30), (0, -36), (60, -30), (100, -20), (100, -8), (60, -6), (0, -8), (-60, -6), (-100, -8)
HULL = (0, -75), (8, -68), (12, -50), (13, 10), (9, 45), (5, 74), (-5, 74), (-9, 45), (-13, 10), (-12, -50), (-8, -68)
TAIL = (-33, 56), (0, 52), (33, 56), (33, 66), (0, 70), (-33, 66)


def canvas(size=SIZE):
    img = Image.new("RGBA", size)
    return img, ImageDraw.Draw(img)


def shape(d, points, lean, fill, grow=0, at=CENTRE):
    d.polygon([(at[0] + x + np.sign(x) * grow, at[1] + y + x * DROOP * lean + np.sign(y) * grow) for x, y in points], fill=(*rgb(*fill), 255))


def body(lean):
    img, d = canvas()
    for part in (WING, TAIL, HULL):
        shape(d, part, lean, DARK, 1)
    shape(d, WING, lean, RED)
    shape(d, [(x, y if y < -15 else y - 9) for x, y in WING], lean, LIT)
    shape(d, TAIL, lean, RED)
    for x, y in ENGINES:
        shape(d, [(x - 4, y - 4), (x + 4, y - 4), (x + 3, y + 18), (x - 3, y + 18)], lean, IRON)
    for x in (-80, 80):
        shape(d, [(x - 3, -28), (x + 3, -28), (x + 3, 2), (x - 3, 2)], lean, BONE)
    shape(d, HULL, 0, RED)
    shape(d, [(x * .55 - 2, y) for x, y in HULL], 0, LIT)
    shape(d, [(-6, -58), (6, -58), (7, -48), (-7, -48)], 0, GLASS)
    return np.array(img)


def torn(img, top, bottom, left=0):
    out = img.copy()
    ys, xs = np.mgrid[:SIZE[1], :SIZE[0]]
    jag = (xs // 3 % 3) * 3
    out[(ys + jag < CENTRE[1] + top) | (ys + jag >= CENTRE[1] + bottom) | (xs < left)] = 0
    return out


def engine(state, beat=0):
    img, d = canvas((24, 24))
    ink = {"stopped": IRON, "burning": DARK}.get(state, BONE)
    d.ellipse((6, 6, 17, 17), fill=(*rgb(*DARK), 255))
    d.ellipse((8, 8, 15, 15), fill=(*rgb(*(LIT if state == "hit" else ink)), 255))
    if state in ("whole", "hit"):
        d.arc((1, 1, 22, 22), 20 + 90 * beat, 80 + 90 * beat, fill=(*rgb(*GLASS), 255))
        d.arc((1, 1, 22, 22), 200 + 90 * beat, 260 + 90 * beat, fill=(*rgb(*GLASS), 255))
    else:
        d.line((3, 17, 20, 6), fill=(*rgb(*IRON), 255), width=2)
    if state == "burning":
        d.ellipse((7 + beat, 9, 14 + beat, 19), fill=(*rgb("fire", 4), 255))
        d.ellipse((9 + beat, 10, 12 + beat, 15), fill=(*rgb("fire", 6), 255))
    return np.array(img)


def blister(dead):
    img, d = canvas((24, 24))
    d.ellipse((5, 5, 18, 18), fill=(*rgb(*DARK), 255))
    d.ellipse((7, 7, 16, 16), fill=(*rgb(*(IRON if dead else GLASS)), 255))
    if dead:
        d.line((8, 8, 15, 15), fill=(*rgb(*DARK), 255), width=2)
    else:
        d.ellipse((9, 8, 12, 11), fill=(*rgb(*BONE), 255))
    return np.array(img)


def save(name, frames, tags, pivot):
    aseio.write(ART / f"enemies/{name}.aseprite", frames[0].shape[1::-1], [("stand-in", frames)], [90] * len(frames), tags, [("pivot", [(0, *pivot)])], INKS)


def build():
    level = body(0)
    save("giant", [body(-1), level, body(1)], [("bank", 0, 2)], CENTRE)
    save("giant_part", [engine("whole"), engine("whole", 1), engine("hit"), engine("hit", 1), engine("stopped"), engine("burning"), engine("burning", 1), blister(False), blister(True)],
         [("whole", 0, 1), ("hit", 2, 3), ("stopped", 4, 4), ("burning", 5, 6), ("gun", 7, 7), ("gone", 8, 8)], (12, 12))
    save("giant_wreck", [torn(level, -90, 14), torn(level, 14, 90), torn(level, 40, 90)], [("fore", 0, 0), ("aft", 1, 1), ("tail", 2, 2)], CENTRE)
