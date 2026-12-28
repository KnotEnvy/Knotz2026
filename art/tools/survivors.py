"""Who gets out: a pilot under a parachute, sailors in the water with a lifebelt or a raft, the oil that burns where a heavy went in,
and above the air a capsule with a lamp, its pilot at the hatch with a torch."""
import numpy as np

import aseio
import palette
from palette import ART

from craft.navy import KEY

INKS = [(f"{r} {i}", c) for r, cols in palette.FLEET.items() for i, c in enumerate(cols)]

CANOPY = ["...twwt....",
          "..twWwrg...",
          ".twrwwtrg..",
          ".trmwttmgu.",
          ".grmtggmuu.",
          "..g.u.g.u.."]
HALF = ["....tw.....",
        "...twrg....",
        "...trmg....",
        "...grmu....",
        "....g.u...."]
STREAMER = ["....t.", "....w.", "...tr.", "...g..", "...u.."]
PILOT = {"hang": ["t.", "12", "1."], "wave_a": ["tw", "12", "1."], "wave_b": ["t.", "12w", "1."], "fist_a": ["wt", "12", "1."], "fist_b": [".t", "w12", ".1"]}
LINES = {-1: ["3.3.", ".3.3"], 0: [".3.3", ".3.3"], 1: ["..33", ".3.3"]}
SWINGS = (-1, 0, 1, 0)

WET = [["..tgtg...",
        ".twgwtgu.",
        ".gtwgtgu.",
        "..ugugu.."],
       [".tgtgu.",
        ".gwgtu.",
        "..ugu.."],
       [".gtu.",
        ".ugu."]]
SWIM = [["t.", "1w"], ["tw", "1."]]
HAIL = [[".w", "t.", "1."], ["w.", "t.", "1."]]
BELT = [".wr.",
        "r..w",
        "w..r",
        ".rw."]
FLOAT = [[".wr.",
          "rt.w",
          "w1.r",
          ".rw."],
         [".wr.",
          "rtww",
          "w1.r",
          ".rw."]]
RAFT = [[".aAAa..",
         "aAt.tA.",
         "AA1.1Ad",
         "aAAAAad",
         ".adddd."],
        [".aAAa..",
         "aAtwtA.",
         "AA1.1Ad",
         "aAAAAad",
         ".adddd."]]

POD = ["..343..",
       ".35543.",
       "35nN432",
       "34Nn422",
       "3443221",
       ".32211.",
       "..211.."]
TORCH = [["...W.", "..wa.", "..A..", "..a.."], [".W...", ".aw..", "..A..", "..a.."]]

OIL = [["......F...f......",
        "...F.Ff..FeF..F..",
        "..FfFfeF.fEeFFf..",
        ".FFefEefFeHEffeF.",
        "FFfeEHEefeEHefEFF",
        ".FFfeefFFfeefFF.."],
       [".....F.....F.....",
        "..F.FfF..Ffe.F...",
        ".FfFfef.FeEeFfF..",
        ".FfeEeeFfeHEfefF.",
        "FFeEHEefeEHEefeFF",
        ".FFfefFFffeefFF.."],
       ["....F....f.......",
        "...Ff.F.FeF...F..",
        "..FefF.FfEef.Ff..",
        ".FFeEeFfeEHeFfeF.",
        "FFfeHEefeHEEefEFF",
        "..FFfefFFfefFFF.."]]
OIL_SMALL = [["...F..f..",
              "..FeF.eF.",
              ".FfEeFEfF",
              "FFeHEeHeF",
              ".FFfefFF."],
             ["..F...F..",
              ".Ff.Ffe..",
              ".FeFeEeF.",
              "FFEHEHefF",
              ".FFffeFF."],
             ["....F....",
              "..F.eF.F.",
              ".FeFEeFeF",
              "FFHEeHEfF",
              ".FFeffFF."]]


def cell(size, parts):
    """Stamps of KEY characters laid on one canvas, each at its own corner."""
    w, h = size
    out = np.zeros((h, w, 4), np.uint8)
    for (x0, y0), rows in parts:
        for dy, row in enumerate(rows):
            for dx, ch in enumerate(row):
                if ch in KEY and 0 <= x0 + dx < w and 0 <= y0 + dy < h:
                    out[y0 + dy, x0 + dx] = (*palette.rgb(*KEY[ch]), 255)
    return out


def descent(pose, swing):
    return cell((11, 13), [((0, 0), CANOPY), ((3, 6), LINES[swing]), ((4 + swing, 8), PILOT[pose])])


def chute():
    frames = [cell((11, 13), [((4, 8), PILOT["hang"])]), cell((11, 13), [((2, 3), STREAMER), ((4, 8), PILOT["hang"])]),
              cell((11, 13), [((0, 1), HALF), ((3, 6), LINES[0]), ((4, 8), PILOT["hang"])])]
    frames += [descent("hang", s) for s in SWINGS]
    frames += [descent(p, 0) for p in ("wave_a", "wave_b", "fist_a", "fist_b")]
    tags = [("open", 0, 2), ("swing", 3, 6), ("wave", 7, 8), ("fist", 9, 10)]
    aseio.write(ART / "fx/chute.aseprite", (11, 13), [("art", frames)], [70, 70, 90, 210, 170, 210, 170, 240, 240, 110, 110], tags, [("pivot", [(0, 5, 9)])], INKS)


def adrift():
    size = (9, 7)
    sets = {"wet": [cell(size, [(((9 - len(rows[0])) // 2, 1), rows)]) for rows in WET], "swim": [cell(size, [((3, 2), rows)]) for rows in SWIM],
            "hail": [cell(size, [((3, 1), rows)]) for rows in HAIL], "belt": [cell(size, [((2, 1), BELT)])], "float": [cell(size, [((2, 1), rows)]) for rows in FLOAT],
            "raft": [cell(size, [((1, 1), rows)]) for rows in RAFT]}
    frames, tags = [], []
    for name, images in sets.items():
        tags.append((name, len(frames), len(frames) + len(images) - 1))
        frames += images
    aseio.write(ART / "fx/adrift.aseprite", size, [("art", frames)], [320] * len(frames), tags, [("pivot", [(0, 4, 3)])], INKS)


def oil():
    for name, sets in (("oil_fire", OIL), ("oil_fire_small", OIL_SMALL)):
        w, h = len(sets[0][0]), len(sets[0])
        frames = [cell((w, h), [((0, 0), rows)]) for rows in sets]
        aseio.write(ART / f"fx/{name}.aseprite", (w, h), [("glow", frames)], [110] * len(frames), [("burn", 0, len(frames) - 1)], [("pivot", [(0, w // 2, h - 1)])], INKS)


def capsule():
    size = (9, 11)
    frames = [cell(size, [((1, 4), POD), ((6, 4), [lamp])]) for lamp in "dY"] + [cell(size, [((1, 4), POD), ((2, 1), rows)]) for rows in TORCH]
    aseio.write(ART / "fx/capsule.aseprite", size, [("art", frames)], [700, 160, 240, 240], [("drift", 0, 1), ("wave", 2, 3)], [("pivot", [(0, 4, 7)])], INKS)


def build():
    chute()
    adrift()
    oil()
    capsule()


JOBS = {"fx/survivors": build}
