"""What the player throws and what the player wins: bolts in four weights and wing stars in four colours no enemy ever fires."""
import numpy as np

import palette
from palette import rgb

BOLT = [("cobalt", 1), ("cobalt", 2), ("cobalt", 3), ("ivory", 5)]
FAINT = [("cobalt", 1), ("cobalt", 1), ("cobalt", 2), ("cobalt", 2)]
WEIGHTS = {"kestrel": [(3, 11), (5, 13), (7, 15), (9, 17)], "manta": [(5, 9), (5, 11), (7, 12), (9, 13)], "wraith": [(3, 21), (5, 23), (5, 27), (7, 31)]}


def bolt(w, h, inks, long):
    """A lance of light: blunt and white in front, thinning to a blue tail."""
    out = np.zeros((h + 2, w, 4), np.uint8)
    mid, h = w // 2, h + (2 if long else 0)
    for y in range(h):
        t = y / (h - 1)
        half = mid * min(1, (y + 1) / (mid + 1)) if y < mid + 1 else mid * (1 - max(0, t - .45) / .75)
        for x in range(w):
            d = abs(x - mid)
            if d > half + .3:
                continue
            depth = half - d + (.4 if t < .5 else 0)
            step = 3 if d < max(.6, half * .5) and t < .62 else 2 if depth > .9 or t < .5 else 1
            out[y, x] = (*rgb(*inks[step if t < .86 else min(step, 1)]), 255)
    return out


METALS = {"steel": ("steel", 2, 3, 4, 5), "ivory": ("ivory", 2, 3, 4, 5), "azure": ("cobalt", 1, 2, 3, 4), "aqua": ("aqua", 1, 2, 3, 4)}
FACES = ["""
.....k.....
....kdk....
....kdk....
.kkkcdbkkk.
kddccWcbbak
.kkcWWWbkk.
...kcWbk...
..kccbbak..
..kckkkbk..
..kk...kk..
...........
""", """
.....k.....
....kdk....
....kdk....
..kkcdbkk..
.kdccWbbak.
..kcWWWbk..
...kcWbk...
...kcbak...
...kckbk...
....k.k....
...........
""", """
.....k.....
....kdk....
....kdk....
....kdk....
....kWk....
....kWk....
....kWk....
....kbk....
....kbk....
.....k.....
...........
""", """
.....k.....
....kbk....
....kbk....
..kkbbckk..
.kabbWccdk.
..kbWWWck..
...kbWck...
...kabck...
...kbkck...
....k.k....
...........
"""]


def medal(metal, face):
    ramp, *steps = METALS[metal]
    keys = {"k": ("steel", 0), "W": ("ivory", 5), **{c: (ramp, s) for c, s in zip("abcd", steps)}}
    rows = face.strip("\n").splitlines()
    out = np.zeros((len(rows), len(rows[0]), 4), np.uint8)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in keys:
                out[y, x] = (*rgb(*keys[ch]), 255)
    return out


def jobs(plain):
    colours = [(f"{r} {i}", c) for r in ("cobalt", "ivory", "amber", "steel", "fire") for i, c in enumerate(palette.RAMPS[r])]

    def bolts():
        for ship, weights in WEIGHTS.items():
            wide, tall = weights[-1]
            frames, tags = [], []
            for name, inks in (("bolt", BOLT), ("faint", FAINT)):
                for heft, (w, h) in enumerate(weights):
                    tags.append((f"{name}{heft}", len(frames), len(frames) + 1))
                    for long in (False, True):
                        image = bolt(w, h, inks, long)
                        canvas = np.zeros((tall + 4, wide, 4), np.uint8)
                        x, y = (wide - w) // 2, 1
                        canvas[y:y + image.shape[0], x:x + w] = image
                        frames.append(canvas)
            plain(f"fx/bolt_{ship}", frames, [50] * len(frames), tags, "glow", [("pivot", [(0, wide // 2, 5)])], colours=colours)

    def medals():
        frames = [medal(metal, face) for metal in METALS for face in FACES]
        plain("fx/medal", frames, [60] * len(frames), [(metal, k * 4, k * 4 + 3) for k, metal in enumerate(METALS)], "glow", colours=colours)

    return {"arms/bolts": bolts, "arms/medals": medals}
