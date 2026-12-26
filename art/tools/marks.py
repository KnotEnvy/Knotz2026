"""The small signs of the playfield, drawn: darts that point where craft will come from, shells that hang with their
fuses burning before a flak band goes off, the glint on a gun about to fire, short lengths of lightning for tethers and
stunned wingmen, and the two edges of THE CROWN's lance as strings of prisms."""
import numpy as np

import aseio
import palette
from beams import runs
from palette import ART, rgb

LONG = 32
INKS = [(f"{r} {i}", c) for r in ("danger", "fire", "violet", "amber", "scarlet", "oxblood") for i, c in enumerate(palette.RAMPS[r])]


def save(path, frames, tags, ms, pivot):
    aseio.write(ART / f"{path}.aseprite", frames[0].shape[1::-1], [("art", frames)], [ms] * len(frames), tags, [("pivot", [(0, *pivot)])], INKS)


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


FUSES = (
    (".....", ".....", ".....", ".ba..", ".cb..", ".....", ".....", ".....", "....."),
    (".....", ".....", ".....", ".bc..", ".ab..", ".....", ".....", ".....", "....."),
    (".....", ".....", "..b..", "..d..", ".cdb.", "..c..", "..a..", ".....", "....."),
    (".....", ".....", "..c..", ".cdb.", "..eb.", "..c..", "..b..", ".....", "....."),
    ("..c..", "..c..", "..d..", ".ded.", ".dwd.", ".cdc.", "..d..", "..c..", "..b.."),
    ("..d..", "..d..", ".ded.", ".ewe.", ".dwe.", ".ded.", "..d..", "..d..", "..c.."),
)


def fuse():
    key = dict(a=("amber", 0), b=("amber", 1), c=("amber", 2), d=("amber", 3), e=("amber", 4), w=("fire", 6))
    save("fx/flak_fuse", [stamp(rows, key) for rows in FUSES], [("far", 0, 1), ("near", 2, 3), ("last", 4, 5)], 90, (2, 4))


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


EDGES = {"aim": (("violet", 1), ("violet", 2), ("violet", 3), ("violet", 4)),
         "lock": (("danger", 1), ("danger", 2), ("danger", 3), ("danger", 4)),
         "late": (("danger", 2), ("danger", 3), ("danger", 4), ("danger", 4))}


def prisms(state, frame, seed=5):
    """One edge of the lance, the deadly side to the right: a string that carries prisms down it, each catching the light."""
    rng = np.random.default_rng(seed)
    img = np.zeros((LONG, 7, 4), np.uint8)
    line, lit, glass, hot = EDGES[state]
    shift = frame * (LONG // 4) if state != "late" else 0

    def put(r, x, ink):
        img[(r + shift) % LONG, x] = (*rgb(*ink), 255)

    whole = runs(rng, LONG, (5, 11), (1, 3) if state == "aim" else (1, 1))
    for r in range(LONG):
        if state == "late":
            put(r, 0, hot if frame == 0 else lit)
            put(r, 1, lit if frame == 0 else line)
        elif whole[r]:
            put(r, 0, lit if state == "lock" else line)
            if state == "lock":
                put(r, 1, line)
    at = int(rng.integers(0, 4))
    while at < LONG - 5:
        size = 2 + (state != "aim") + int(rng.integers(0, 2))
        for k in range(size):
            for x in range(1, size - k + 1):
                put(at + k, x, hot if k == 0 and x == 1 else glass if x <= 2 and k < 2 else lit)
        at += size + int(rng.integers(*((6, 12) if state == "aim" else (3, 7))))
    return img


def lance():
    frames, tags = [], []
    for state, count in (("aim", 4), ("lock", 4), ("late", 2)):
        tags.append((state, len(frames), len(frames) + count - 1))
        frames += [prisms(state, f) for f in range(count)]
    save("bosses/crown_lance", frames, tags, 70, (0, 0))


TETHER = (((1.5, ("violet", 1)), (1.0, ("violet", 2)), (.5, ("violet", 4))),)
FEED = (((1.2, ("violet", 1)), (.6, ("violet", 3))), ((1.5, ("violet", 2)), (.6, ("danger", 4))))
JOBS = {"marks/tell": tell, "marks/fuse": fuse, "marks/glint": glint, "marks/stun": stun, "marks/lance": lance,
        "marks/tether": lambda: arcs("enemies/mirror_arc", TETHER, 83), "marks/feed": lambda: arcs("bosses/crown_arc", FEED, 91)}
