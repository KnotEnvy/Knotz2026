"""Exhaust, main shots and muzzle flashes for the three aircraft, a small flame for their escorts, the hit-core marker, and the smoke their
guns and wounds give off. All placed by hand.

KESTREL throws chevron darts, MANTA crescents, WRAITH collared rails; each has four weights and a faint copy for where enemy fire is thick.
"""
from sculpt import FLEET, Palette, Sheet
from sculpt.canvas import blank, put, stamp

HOT = {**{str(i): f"fire{i}" for i in range(7)}}
COLD = {**{str(i): f"azure{i}" for i in range(5)}, "I": "ivory5", "i": "ivory3", "o": "amber2", "O": "amber1", "n": "slate1", "N": "slate0",
        "R": "fire2", "Y": "fire4"}

FAINT = {"I": "azure2", "4": "azure2", "3": "azure1", "2": "azure1", "1": "azure0"}

FLAMES = {
    "kestrel": (5, 12, ["""
.565.
56665
45654
45554
.454.
.454.
.343.
.343.
..3..
..2..
..2..
""", """
.565.
56665
56665
45654
45554
.454.
.444.
.343.
.343.
..3..
..2..
..1..
""", """
.565.
46664
45654
.454.
.343.
.333.
..2..
..2..
"""]),
    "manta": (7, 11, ["""
.56665.
5666665
4566654
4556554
.45554.
.44544.
..444..
..343..
..3.3..
...2...
""", """
.56665.
5666665
5666665
4566654
4555554
.45554.
.44444.
..343..
..343..
..3.2..
...2...
""", """
.56665.
4666664
4565654
.45554.
.34443.
..343..
..3.3..
"""]),
    "wraith": (3, 16, ["""
565
666
565
565
454
454
.4.
.4.
.3.
.3.
.3.
.2.
.2.
""", """
565
666
666
565
565
454
454
.4.
.4.
.4.
.3.
.3.
.3.
.2.
.2.
.1.
""", """
565
666
565
454
.4.
.3.
.3.
.2.
"""]),
    "escort": (3, 7, ["""
454
343
343
.3.
.2.
""", """
454
444
343
.3.
.2.
.1.
""", """
444
343
.3.
.2.
"""]),
}

def flicker(rows):
    """The second frame of a bolt: its tail a pixel shorter and its trailing edge lit."""
    return "\n".join(rows.strip("\n").splitlines()[:-1]).replace("1", "2")


BOLTS = {
    "kestrel": (13, 26, ["""
...I...
..3I3..
..III..
.1III1.
.2III2.
.24I42.
12.I.21
12.4.21
1..4..1
1..3..1
0..3..0
...2...
...1...
...0...
""", """
...I...
..3I3..
..III..
.1III1.
.2III2.
.3III3.
.3III3.
124I421
12.I.21
12.4.21
11.4.11
1..3..1
0..3..0
...2...
...1...
...0...
""", """
....I....
....I....
...4I4...
...4I4...
..34I43..
..3III3..
.23III32.
.234I432.
23.4I4.32
22.343.22
12.343.21
.1.232.1.
...2.2...
....2....
....1....
""", """
......I......
......I......
.....4I4.....
.....4I4.....
....34I43....
....34I43....
...234I432...
...234I432...
..2234I4322..
..2234I4322..
.22234I43222.
.22.34I43.22.
222.34I43.222
221.34443.122
21..23432..12
11..23432..11
1...22322...1
.....232.....
.....232.....
.....2.2.....
.....2.2.....
......2......
......2......
......1......
......1......
"""]),
    "manta": (17, 13, ["""
...4I4...
.34III43.
3IIIIIII3
4II323II4
2I1...1I2
21.....12
1.......1
""", """
...4I4...
.34III43.
3IIIIIII3
4IIIIIII4
3II323II3
2I1...1I2
21.....12
1.......1
""", """
...34443...
.344III443.
34IIIIIII43
34432223443
332.....233
22.......22
21.......12
1.........1
""", """
.....3333333.....
...334IIIII433...
..3344IIIII4433..
.334443333344433.
.334332222233433.
334322.....223433
33322..4I4..22333
3322..34I43..2233
332...23432...233
221...22322...122
21.....232.....12
21......2......12
1.......1.......1
"""]),
    "wraith": (9, 38, ["""
..I..
..I..
.4I4.
.4I4.
34I43
34I43
24I42
.4I4.
.3I3.
.3I3.
23I32
.3I3.
.3I3.
.2I2.
.2I2.
..4..
.242.
..4..
..3..
..3..
..3..
..2..
..2..
..1..
""", """
..I..
..I..
.4I4.
.4I4.
4III4
4III4
34I43
.4I4.
.4I4.
.3I3.
34I43
.3I3.
.3I3.
.3I3.
.2I2.
23I32
.2I2.
..4..
..4..
.242.
..4..
..3..
..3..
..3..
..2..
..2..
..1..
""", """
..I..
..I..
.4I4.
.4I4.
34I43
34I43
23I32
23I32
.4I4.
.4I4.
34I43
.4I4.
.4I4.
.3I3.
.3I3.
23I32
.3I3.
.3I3.
.242.
..4..
.343.
..4..
..3..
.242.
..3..
..2..
..2..
..1..
""", """
....I....
....I....
...4I4...
...4I4...
..34I43..
..34I43..
.334I433.
.334I433.
2334I4332
2.34I43.2
..34I43..
..34I43..
..34I43..
.234I432.
.234I432.
2.34I43.2
..34443..
..34443..
..24442..
..24442..
.2344432.
2.24442.2
..23432..
...444...
...343...
..24442..
...343...
...343...
...242...
..23432..
...242...
...232...
....3....
....3....
....2....
....2....
....2....
....1....
"""]),
}

MUZZLES = {
    "kestrel": (11, 13, (5, 10), ["""
.....I.....
.....I.....
....3I3....
....4I4....
...3III3...
...4III4...
.1.4III4.1.
.23IIIII32.
1234III4321
..23III32..
...23I32...
....121....
""", """
...........
...........
.....4.....
.....4.....
....3I3....
....3I3....
....4I4....
...24I42...
..12III21..
...23I32...
....232....
.....1.....
"""]),
    "manta": (13, 11, (6, 8), ["""
.............
..3.......3..
.3I3.....3I3.
.4I4.....4I4.
14II4...4II41
24III444III42
.24IIIIIII42.
..234III432..
...1234321...
.....1.1.....
""", """
.............
.............
.............
...3.....3...
..3I3...3I3..
..24I434I42..
...24III42...
....23432....
.....121.....
"""]),
    "wraith": (7, 17, (3, 14), ["""
...I...
...I...
...I...
..3I3..
..4I4..
..4I4..
..4I4..
.3III3.
.4III4.
1.III.1
23III32
.24I42.
124I421
..343..
..232..
...1...
""", """
.......
.......
.......
.......
...4...
...4...
...I...
..3I3..
..3I3..
..4I4..
..4I4..
.23I32.
..343..
..232..
...1...
"""]),
}

HULLS = {"kestrel": (11, 21, (3, 1, 1)), "manta": (15, 23, (5, 3, 2, 1, 1)), "wraith": (9, 19, (3, 1, 1))}
PULSE = [("I", ".I.", "III", 140), ("4", ".3.", "3I3", 90), ("3", "...", ".I.", 90), ("4", ".3.", "3I3", 140)]


def hull(w, h, inset, ring, arm="...", bar="...", rim="N"):
    """The fuselage that shots must hit: a bright outline with a dark rim and a small cross while danger is near, a panel line otherwise."""
    art = [["."] * (w + 2) for _ in range(h + 2)]
    span = [inset[min(y, h - 1 - y)] if min(y, h - 1 - y) < len(inset) else 0 for y in range(h)]
    body = {(x, y) for y in range(h) for x in range(span[y], w - span[y])}
    edge = {(x, y) for x, y in body if any((x + i, y + j) not in body for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    for x, y in edge:
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                if (x + i, y + j) not in body:
                    art[y + j + 1][x + i + 1] = rim
    for x, y in edge:
        art[y + 1][x + 1] = ring
    for j, row in enumerate((arm, bar, arm)):
        for i, c in enumerate(row):
            if c != ".":
                art[h // 2 + j][w // 2 + i] = c
    return "\n".join("".join(row) for row in art)


GREY = {"S": "smoke4", "s": "smoke3", "d": "smoke2", "k": "smoke1"}
KIT = (7, 7, [("smoke", 70, ["""
.SS.
SSSs
.Ss.
""", """
.SSS.
SSSss
SSsss
.sss.
""", """
.SS...
SS.ss.
S..sss
.ssss.
..ss..
""", """
.S....
S...s.
....ss
.s..s.
..ss..
""", """
......
....s.
.s....
...s..
"""]), ("wisp", 80, ["""
kd.
.dk
""", """
d..
dk.
.dd
""", """
d..
.d.
..d
""", """
...
.d.
"""])])


def centred(rows, legend, pal, w, h):
    art = stamp(rows, legend, pal)
    return put(blank(w, h), art, (w - art.shape[1]) // 2, 0)


def glowing(group, name, w, h, frames, ms, tag, legend, pal, pivot=None):
    s = Sheet(group, name, w, h, pal)
    for rows, t in zip(frames, ms):
        s.frame({"glow": centred(rows, legend, pal, w, h)}, t)
    s.tag(tag, 0, len(frames) - 1)
    if pivot:
        s.point("pivot", *pivot)
    return s


def build():
    pal = Palette(*FLEET)
    out = []
    for craft, (w, h, frames) in FLAMES.items():
        out.append(glowing("fx", f"{craft}_flame", w, h, frames, [50] * 3, "burn", HOT, pal, (w // 2, 0)))
    for craft, (w, h, hefts) in BOLTS.items():
        s = Sheet("fx", f"bolt_{craft}", w, h, pal)
        for name, legend in (("bolt", COLD), ("faint", FAINT)):
            for grid in hefts:
                for rows in (grid, flicker(grid)):
                    s.frame({"glow": centred(rows if name == "bolt" else rows.replace("0", "."), legend, pal, w, h)}, 50)
            for heft in range(len(hefts)):
                first = (heft + (name == "faint") * len(hefts)) * 2
                s.tag(f"{name}{heft}", first, first + 1)
        s.point("pivot", w // 2, 3)
        out.append(s)
    for craft, (w, h, pivot, frames) in MUZZLES.items():
        out.append(glowing("fx", f"{craft}_muzzle", w, h, frames, [33, 33], "flash", COLD, pal, pivot))
    w, h = (max(size[k] for size in HULLS.values()) + 2 for k in (0, 1))
    core = Sheet("fx", "hit_core", w, h, pal)
    for n, (craft, size) in enumerate(HULLS.items()):
        for rows, t in [(hull(*size, *look), t) for *look, t in PULSE] + [(hull(*size, "n", rim="."), 100)]:
            art = stamp(rows, COLD, pal)
            core.frame({"art": put(blank(w, h), art, (w - art.shape[1]) // 2, (h - art.shape[0]) // 2)}, t)
        first = n * (len(PULSE) + 1)
        core.tag(craft, first, first + len(PULSE) - 1)
        core.tag(craft + "_calm", first + len(PULSE), first + len(PULSE))
    out.append(core)
    w, h, tags = KIT
    kit = Sheet("fx", "flight_kit", w, h, pal)
    for tag, ms, frames in tags:
        first = len(kit.frames)
        for rows in frames:
            kit.frame({"art": centred(rows, GREY, pal, w, h)}, ms)
        kit.tag(tag, first, len(kit.frames) - 1)
    out.append(kit)
    return out
