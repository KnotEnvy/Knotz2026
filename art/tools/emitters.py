"""What HALCYON's beams leave and where they stop: a dark lantern with a brass band whose two prongs stand exactly
outside the deadly width, and a cup with the same prongs that catches a level beam at the edge of its gap."""
import numpy as np

import aseio
import palette
from palette import ART, rgb

CELL, MID = 25, 12
INKS = [(f"{r} {i}", c) for r in ("ivory", "brass", "danger", "violet") for i, c in enumerate(palette.RAMPS[r])]
KEY = {"o": ("ivory", 0), "d": ("ivory", 1), "m": ("ivory", 2), "l": ("ivory", 3), "w": ("ivory", 4), "B": ("brass", 2), "G": ("brass", 4)}
LANTERN = ["......ooooooo......",
           "....oowwwwllmoo....",
           "...owwllllllmmdo...",
           "..oGGGGGGGGGGBBBo..",
           ".oollllllllmmmmdoo.",
           ".owloooooooooomddo.",
           ".owlo#########omdo.",
           ".owlo#########omdo."]
PRONG = [".owlo.........omdo.", ".owlo.........omdo.", ".oGGo.........oBBo.", ".oGGo.........oBBo.", "..oo...........oo.."]
STOWED = ["..oo...........oo.."]
HALF = [".oGGo.........oBBo.", "..oo...........oo.."]
CUP = ["..oo...........oo..",
       ".oGGo.........oBBo.",
       ".oGGo.........oBBo.",
       ".owlo.........omdo.",
       ".owlo.........omdo.",
       ".owlooooooooooomdo.",
       ".owwllllllllmmmmdo.",
       "..oGGGGGGGGGGBBBo..",
       "...ooooooooooooo..."]
LENS = {"off": "ooooooooo", "thread": "oo12321oo", "swell": "o1233321o", "charge": "123343321", "beat": "233444332", "fire": "334444433", "burn": "344444443"}
RAMPS = {"rose": "danger", "void": "violet"}


def stamp(rows, ramp=None, lens=None, top=0):
    """Rows of the lantern set on the cell so that the last row of the housing sits one row above the beam's first."""
    img = np.zeros((CELL, CELL, 4), np.uint8)
    x0 = MID - len(rows[0]) // 2
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c == "#":
                step = lens[x - row.index("#")]
                img[top + y, x0 + x] = (*rgb(*(KEY["o"] if step == "o" else (ramp, int(step)))), 255)
            elif c in KEY:
                img[top + y, x0 + x] = (*rgb(*KEY[c]), 255)
    return img


def lantern(ramp, lens, prong):
    return stamp(LANTERN + prong, ramp, LENS[lens], MID - len(LANTERN))


def across(img):
    return np.ascontiguousarray(img.transpose(1, 0, 2))


def emitter():
    frames, tags = [], []
    states = (("off", STOWED), ("off", HALF), ("thread", PRONG), ("swell", PRONG), ("charge", PRONG), ("beat", PRONG), ("fire", PRONG), ("burn", PRONG))
    for kind, ramp in RAMPS.items():
        for way, turn in (("down", lambda i: i), ("level", across)):
            tags.append((f"{kind}_{way}", len(frames), len(frames) + len(states) - 1))
            frames += [turn(lantern(ramp, lens, prong)) for lens, prong in states]
    tags.append(("catch", len(frames), len(frames) + 1))
    frames += [across(stamp(CUP[k:], top=MID - len(CUP) + 1 + k)) for k in (3, 0)]
    aseio.write(ART / "bosses/halcyon_emitter.aseprite", (CELL, CELL), [("art", frames)], [70] * len(frames), tags, [("pivot", [(0, MID, MID)])], INKS)


JOBS = {"beams/emitter": emitter}
