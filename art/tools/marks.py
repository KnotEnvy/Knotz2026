"""The small signs of the playfield, drawn: darts that point where craft will come from, shells that hang with their
fuses burning before a flak band goes off, the glint on a gun about to fire, the sparks a heavy gun throws sideways,
short lengths of lightning for tethers and stunned wingmen."""
import numpy as np

import aseio
import palette
from palette import ART, rgb

INKS = [(f"{r} {i}", c) for r in ("danger", "fire", "violet", "amber", "scarlet", "oxblood", "azure", "ivory", "heron") for i, c in enumerate(palette.RAMPS[r])]


def save(path, frames, tags, ms, pivot, layer="art"):
    aseio.write(ART / f"{path}.aseprite", frames[0].shape[1::-1], [(layer, frames)], [ms] * len(frames), tags, [("pivot", [(0, *pivot)])], INKS)


def stamp(rows, key):
    img = np.zeros((len(rows), max(len(r) for r in rows), 4), np.uint8)
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c in key:
                img[y, x] = (*rgb(*key[c]), 255)
    return img


DART = ("oo.......", "ollo.....", ".olllo...", "..obbblo.", "...obbbhw", "..obbddo.", ".obddo...", "oddo.....", "oo.......")
DARTS = (
    dict(o=("oxblood", 0), l=("scarlet", 2), b=("scarlet", 1), d=("scarlet", 0), h=("scarlet", 2), w=("scarlet", 2)),
    dict(o=("oxblood", 0), l=("scarlet", 3), b=("scarlet", 2), d=("scarlet", 1), h=("scarlet", 3), w=("scarlet", 3)),
    dict(o=("oxblood", 0), l=("scarlet", 4), b=("scarlet", 3), d=("scarlet", 2), h=("scarlet", 4), w=("fire", 6)),
)


def tell():
    side = [stamp(DART, key) for key in DARTS]
    down = [np.ascontiguousarray(i.transpose(1, 0, 2)) for i in side]
    save("fx/tell", side + down + [i[::-1].copy() for i in down], [("side", 0, 2), ("down", 3, 5), ("up", 6, 8)], 90, (4, 4))


WING = ("ooo......", "obbbo....", ".obbbo...", ".oggbbo..", "..ogggbo.", "..oggggo.", "...oggbbw")
GULL = WING + WING[-2::-1]
GULLS = (
    dict(o=("heron", 0), g=("heron", 2), b=("heron", 3), w=("heron", 3)),
    dict(o=("heron", 0), g=("heron", 4), b=("heron", 5), w=("heron", 5)),
    dict(o=("heron", 0), g=("heron", 5), b=("ivory", 5), w=("ivory", 5)),
)


def herald():
    """The herons' own sign at the edge: one bird, asleep, waking and awake, for the side, for below and for above."""
    side = [stamp(GULL, key) for key in GULLS]
    down = [np.ascontiguousarray(i.transpose(1, 0, 2)) for i in side]
    save("fx/tell_heron", side + down + [i[::-1].copy() for i in down], [("side", 0, 2), ("down", 3, 5), ("up", 6, 8)], 90, (4, 6))


EMBERS = (
    ((".b.",), (".c.",)),
    ((".b.", ".c."), (".b.", ".b.", ".c.")),
    ((".cb",), (".c.", ".cb")),
    ((".b.", ".c.", ".c."), (".b.", ".c.", ".d.")),
)
FLAMES = (
    ((".b.", ".c.", ".d."), (".b.", ".cb", ".e.")),
    (("..b..", "..c..", "..c..", ".cd..", ".ded.", ".ded.", "..d.."), ("...b.", "..c..", "..dc.", ".ded.", ".cec.", "..d..")),
    (("..b..", "..c..", ".cd..", ".de..", "..d.."), ("..b..", "..dc.", "..ed.", "..d..")),
    ((".b.", ".c.", ".d.", ".d.", "ce.", ".c."), ("..b", ".c.", ".d.", ".e.", ".dc", ".c.")),
)
BURSTS = (
    (("..d..", ".cwc.", "..d..", "..b.."), ("..c..", ".dwd.", "..d..", "..c..")),
    (("..c..", "..c..", "..d..", ".ded.", ".dwd.", ".cdc.", "..d..", "..c..", "..b.."), ("..d..", "..d..", ".ded.", ".ewe.", ".dwe.", ".ded.", "..d..", "..d..", "..c..")),
    (("..c..", "..d..", ".dwd.", ".cdc.", "..d..", "..b.."), ("..d..", ".ded.", ".ewd.", ".ded.", "..d..", "..c..")),
    (("..d..", ".cwd.", ".cdc.", "..d..", "..b.."), ("..c..", "..d..", ".dwd.", "..d..", "..c..")),
)
SEAT, HEART = 8, ((1, 1), (4, 4), (2, 2), (1, 2))


def shell(kind, stage, flick):
    """One flak shell's fuse, alight where it will burst: a flame standing on that spot, no two the same size or height.
    At the last it flares on the spot itself."""
    look = (EMBERS, FLAMES, BURSTS)[stage][kind][flick]
    top = SEAT - HEART[kind][flick] if stage == 2 else SEAT - len(look) + 1
    rows = ["....."] * top + [row.ljust(5, ".") if len(row) == 5 else f".{row}." for row in look]
    return rows + ["....."] * (13 - len(rows))


def fuse():
    key = dict(a=("amber", 0), b=("amber", 1), c=("amber", 2), d=("amber", 3), e=("amber", 4), w=("fire", 6))
    frames = [stamp(shell(kind, stage, flick), key) for stage in range(3) for kind in range(4) for flick in range(2)]
    save("fx/flak_fuse", frames, [("far", 0, 7), ("near", 8, 15), ("last", 16, 23)], 90, (2, SEAT))


SPARKS = (("..3.", "w4..", "...."), ("....", "w43.", "...2"), ("..43.", "ww4..", "....2"), ("...3.", "w44..", "..3.2"))


def spark():
    """What a heavy gun throws sideways from its muzzle as it fires, for the right-hand side."""
    key = {"w": ("ivory", 5), "4": ("azure", 4), "3": ("azure", 3), "2": ("azure", 2)}
    frames = []
    for rows in SPARKS:
        img = np.zeros((3, 5, 4), np.uint8)
        img[:, :len(rows[0])] = stamp(rows, key)
        frames.append(img)
    save("fx/muzzle_spark", frames, [("two", 0, 1), ("three", 2, 3)], 33, (0, 1), "glow")


GLINTS = (
    (".......", "..bcb.."),
    (".......", ".bcdcb."),
    ("..cdc..", "bcdddcb"),
)


def glint():
    key = dict(b=("danger", 2), c=("danger", 3), d=("danger", 4))
    save("fx/gun_glint", [stamp(rows, key) for rows in GLINTS], [("warm", 0, 2)], 90, (3, 1))


def bolt(p, points, strokes):
    for wide, ink in strokes:
        for a, b in zip(points, points[1:]):
            p.line(a, b, wide, ink, wide * .8)


def arcs(path, looks, seed):
    """Short lengths of lightning for every heading: each look is a list of strokes, widest first."""
    from spray import Plate
    rng = np.random.default_rng(seed)
    frames = []
    for strokes in looks:
        for turn in range(8):
            a = turn * np.pi / 8
            ux, uy = np.cos(a), np.sin(a)
            for _ in range(2):
                p = Plate(17, 17)
                ends = np.linspace(-6.5, 6.5, 5)
                offs = rng.uniform(-1.8, 1.8, len(ends))
                offs[0] = offs[-1] = 0
                bolt(p, [(ux * s - uy * off, uy * s + ux * off) for s, off in zip(ends, offs)], strokes)
                frames.append(p.image())
    save(path, frames, [(name, k * 16, k * 16 + 15) for k, name in enumerate(("thin", "live")[:len(looks)])], 80, (8, 8))


STUNS = (((0, 4), (3, 2), (5, 5), (8, 3), (10, 6), (12, 4)), ((0, 3), (2, 5), (5, 2), (7, 6), (10, 3), (12, 5)),
         ((0, 5), (4, 3), (6, 6), (9, 2), (12, 4)), ((0, 4), (2, 2), (4, 5), (7, 3), (9, 6), (12, 3)))


def stun():
    """Lightning across a stunned wingman: one bright wire with its dark side under it, so it holds on a pale airframe."""
    frames = []
    for f, path in enumerate(STUNS):
        img = np.zeros((9, 13, 4), np.uint8)
        wire = set()
        for (x0, y0), (x1, y1) in zip(path, path[1:]):
            for k in range(x1 - x0 + 1):
                wire.add((x0 + k, round(y0 + (y1 - y0) * k / (x1 - x0))))
        if f % 2:
            x, y = path[2]
            wire |= {(x + 1, y - 1), (x + 2, y - 2)} if y > 4 else {(x + 1, y + 1), (x + 2, y + 2)}
        for x, y in wire:
            if (x, y + 1) not in wire and y + 1 < 9:
                img[y + 1, x] = (*rgb("violet", 1), 255)
        for x, y in wire:
            img[y, x] = (*rgb("violet", 4 if (x + f) % 5 else 3), 255)
        frames.append(img)
    save("fx/stun_arc", frames, [("arc", 0, 3)], 70, (6, 4))


TETHER = (((1.5, ("violet", 1)), (1.0, ("violet", 2)), (.5, ("violet", 4))),)
FEED = (((1.2, ("violet", 1)), (.6, ("violet", 3))), ((1.5, ("violet", 2)), (.6, ("danger", 4))))
JOBS = {"marks/tell": tell, "marks/herald": herald, "marks/fuse": fuse, "marks/glint": glint, "marks/stun": stun, "marks/spark": spark,
        "marks/tether": lambda: arcs("enemies/mirror_arc", TETHER, 83), "marks/feed": lambda: arcs("bosses/crown_arc", FEED, 91)}
