"""THE HUNTERS: black aircraft the storm sends, long as a wasp, with sickle wings swept forward past the head and barbs behind.
The outline burns: bright where it cuts the air, dim where it trails. Two pale eyes. Sixteen headings level and banked both ways,
then three sizes of flare for the eyes."""
import numpy as np

import forge
import palette
from forge import Model, SPINE

from craft import navy, skyforge as sky

SIZE = (65, 65)
CENTRE = (32.5, 32.5)
SICKLE = [(2.4, -1.0, 14.0, 1.8, 1.8), (7.5, -3.0, 12.0, 1.8, 1.5), (12.5, -7.5, 6.5, 1.9, 1.2), (17.5, -14.5, -3.0, 2.0, .8), (21.6, -22.4, -15.6, 2.1, .4),
          (22.6, -25.4, -22.6, 2.1, .2)]
FANG = [(2.6, -15.5, -10.5, 1.7, .9), (6.6, -22.6, -19.2, 1.7, .2)]
BARB = [(1.8, 12.0, 20.0, 2.0, 1.1), (6.5, 16.5, 23.5, 2.2, .6), (11.0, 24.6, 26.6, 2.4, .2)]
EYES = {"eye_l": (-2.3, -16.2, 4.8), "eye_r": (2.3, -16.2, 4.8)}
SEATS = {"arc_l0": (-20.0, -17.4, 2.4), "arc_l1": (-14.6, -5.6, 2.6), "arc_l2": (-8.0, 3.0, 3.0),
         "arc_r0": (20.0, -17.4, 2.4), "arc_r1": (14.6, -5.6, 2.6), "arc_r2": (8.0, 3.0, 3.0), "nose": (0, -24.0, 2.0)}
ANCHORS = {**EYES, **SEATS}
FLARES = (["..2..", ".232.", "23432", ".232.", "..2.."],
          ["...2...", "...3...", "..343..", "2344432", "..343..", "...3...", "...2..."],
          ["....2....", "....3....", "..2.3.2..", "...343...", "233444332", "...343...", "..2.3.2..", "....3....", "....2...."])
COLOURS = [(f"{ramp} {i}", c) for ramp in ("chrome", "azure") for i, c in enumerate(palette.RAMPS[ramp])]
TURNS = [(k * 22.5, b) for b in navy.BANKS for k in range(16)]
TAGS = [("dir", 0, 15), ("left", 16, 31), ("right", 32, 47), ("flare", 48, 47 + len(FLARES))]


def model():
    m = Model()
    dark = dict(base=1.0, gain=1.9)
    m.wing(SICKLE, "chrome", "sickle", crest=.4, **dark)
    m.wing(FANG, "chrome", "fang", crest=.4, **dark)
    m.wing(BARB, "chrome", "barb", crest=.45, **dark)
    m.loft([(-25.6, 0, 1.6, .7, .7), (-21.0, 0, 1.6, 2.0, 2.0), (-16.4, 0, 1.6, 4.1, 3.2), (-13.0, 0, 1.6, 3.7, 3.0), (-9.6, 0, 1.6, 2.4, 2.4),
            (-2.0, 0, 1.6, 3.6, 3.6), (8.0, 0, 1.6, 3.5, 3.8), (16.0, 0, 1.7, 2.5, 2.8), (24.4, 0, 1.8, .8, 1.0)], "chrome", "body",
           profile=SPINE, **dark)
    return m


def point(p, heading, bank):
    return navy.project(forge.spin(heading=heading, bank=bank) @ np.array(p, float), 0, CENTRE)


def rim(r, heading):
    """The burning outline: every pixel on the edge takes its colour from how it faces the way the craft flies."""
    solid = np.pad(r.ramp != "", 1)
    a = np.radians(heading)
    ahead = np.array((np.sin(a), -np.cos(a)))
    marks = []
    for y, x in zip(*np.nonzero(r.ramp != "")):
        if all(solid[y + 1 + dy, x + 1 + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            continue
        gaps = [(dx, dy) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if not solid[y + 1 + dy, x + 1 + dx]]
        out = np.sum(gaps, 0) / max(1e-6, np.hypot(*np.sum(gaps, 0)))
        face = float(out @ ahead)
        marks.append((x, y, 3 if len(gaps) >= 6 else 2 if face > .3 else 0 if face < -.35 else 1))
    for x, y, level in marks:
        r.ramp[y, x], r.level[y, x], r.layer[y, x] = "azure", level, "glow"


def draw(heading, bank=0):
    r = forge.render(model(), SIZE, forge.spin(heading=heading, bank=bank), centre=CENTRE)
    navy.tidy(r)
    r.level[r.ramp == "chrome"] = np.clip(r.level[r.ramp == "chrome"] - 1, 0, 1)
    rim(r, heading)
    a = np.radians(heading)
    for p in EYES.values():
        x, y = point(p, heading, bank)
        bx, by = int(np.round(x - np.sin(a) * 1.2)), int(np.round(y + np.cos(a) * 1.2))
        for px, py, level in ((bx, by, 3), (x, y, 4)):
            r.ramp[py, px], r.level[py, px], r.layer[py, px] = "azure", level, "glow"
    return r


def flare(rows):
    r = sky.blank(*SIZE)
    x0, y0 = int(CENTRE[0]) - len(rows[0]) // 2, int(CENTRE[1]) - len(rows) // 2
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            if ch != ".":
                r.ramp[y0 + dy, x0 + dx], r.level[y0 + dy, x0 + dx], r.layer[y0 + dy, x0 + dx] = "azure", int(ch), "glow"
    return r


def frames():
    return [draw(h, b) for h, b in TURNS] + [flare(rows) for rows in FLARES]


def jobs(craft):
    slices = [(n, [(k, *point(p, *t)) for k, t in enumerate(TURNS)]) for n, p in ANCHORS.items()]
    return {"hunter": lambda: craft("hunter", "enemies", [80] * 48 + [60] * len(FLARES), TAGS, ["hull", "glow"], pivots=slices, colours=COLOURS)}
