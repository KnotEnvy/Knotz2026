"""Exhaust, main shots and muzzle flashes for the three aircraft, and the hit-core marker. All placed by hand.

KESTREL throws chevron darts, MANTA crescents, WRAITH collared rails; each has four weights and a faint copy for where enemy fire is thick.
"""
from sculpt import FLEET, Palette, Sheet
from sculpt.canvas import blank, put, stamp

HOT = {**{str(i): f"fire{i}" for i in range(7)}}
COLD = {**{str(i): f"azure{i}" for i in range(5)}, "I": "ivory5", "i": "ivory3", "o": "amber2", "O": "amber1", "n": "slate1", "N": "slate0",
        "R": "fire2", "Y": "fire4"}

FAINT = {"4": "azure2", "3": "azure1", "2": "azure1", "1": "azure0"}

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
}

def flicker(rows):
    """The second frame of a bolt: its tail a pixel shorter and its trailing edge lit."""
    return "\n".join(rows.strip("\n").splitlines()[:-1]).replace("1", "2")


BOLTS = {
    "kestrel": (11, 22, ["""
..4..
..4..
.343.
.343.
23432
2.3.2
1.2.1
..2..
..1..
""", """
..4..
.444.
.444.
.444.
24442
23432
22.22
2.3.2
1.3.1
..2..
..1..
""", """
...4...
..444..
..444..
.34443.
.34443.
2344432
224.422
22.4.22
1.343.1
.23432.
.22.22.
.1.2.1.
...1...
""", """
.....4.....
.....4.....
....444....
....444....
...44444...
...44444...
..3444443..
..3444443..
.234444432.
.234444432.
23344444332
22334443322
222.343.222
22..343..22
12.23432.21
1..23432..1
...22422...
...2.3.2...
...1.3.1...
.....2.....
.....2.....
.....1.....
"""]),
    "manta": (13, 13, ["""
..444..
.44444.
4432344
32...23
1.....1
""", """
...444...
.4444444.
444333444
3432.2343
32.....23
1.......1
""", """
...444...
.4444444.
444444444
443333344
343222343
32.....23
22.....22
1.......1
""", """
....44444....
..444444444..
.44444444444.
4444433344444
4443322233444
344322.223443
3432.444.2343
332.44444.233
22.4433344.22
21.432.234.12
1..32...23..1
1..2.....2..1
...1.....1...
"""]),
    "wraith": (9, 38, ["""
.4.
.4.
343
343
242
.4.
.4.
.4.
.3.
.4.
.3.
.3.
.2.
.3.
.2.
.2.
.1.
.2.
...
.1.
""", """
.4.
.4.
343
444
343
242
.4.
.4.
.4.
.4.
242
.4.
.3.
.4.
.3.
.3.
.3.
.2.
.3.
.2.
.2.
.1.
.2.
.1.
""", """
..4..
..4..
.444.
.444.
34443
34443
24442
24442
.444.
.444.
34443
.444.
.444.
.343.
.343.
24442
.343.
.343.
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
....4....
....4....
...444...
...444...
..34443..
..34443..
.3444443.
.3444443.
234444432
2.34443.2
..34443..
..34443..
..34443..
.2444442.
.2444442.
2.34443.2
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
    "kestrel": (9, 9, (4, 6), ["""
....4....
...444...
...444...
..34443..
.2344432.
.3444443.
.2344432.
..23432..
""", """
.........
....3....
...343...
...343...
..23432..
..23432..
...232...
"""]),
    "manta": (9, 9, (4, 6), ["""
.........
..3...3..
.343.343.
.3444443.
234444432
.3444443.
..23432..
...Y.Y...
""", """
.........
.........
..3...3..
..34.43..
.2344432.
..23432..
....Y....
"""]),
    "wraith": (7, 13, (3, 10), ["""
...4...
...4...
...4...
..343..
..444..
..444..
.34443.
.34443.
.24442.
..343..
..232..
""", """
.......
.......
...3...
...4...
...4...
..343..
..343..
..343..
..232..
...2...
"""]),
}

CORE = (9, 9, [140, 90, 90, 140], ["""
..NNNNN..
.NN333NN.
NN3NNN3NN
N3NNINN3N
N3NIIIN3N
N3NNINN3N
NN3NNN3NN
.NN333NN.
..NNNNN..
""", """
..NNNNN..
.NN333NN.
NN3NNN3NN
N3NN3NN3N
N3N3I3N3N
N3NN3NN3N
NN3NNN3NN
.NN333NN.
..NNNNN..
""", """
..NNNNN..
.NN333NN.
NN3NNN3NN
N3NNNNN3N
N3NNINN3N
N3NNNNN3N
NN3NNN3NN
.NN333NN.
..NNNNN..
""", """
..NNNNN..
.NN333NN.
NN3NNN3NN
N3NN3NN3N
N3N3I3N3N
N3NN3NN3N
NN3NNN3NN
.NN333NN.
..NNNNN..
"""])


def centred(rows, legend, pal, w, h, top=0):
    art = stamp(rows, legend, pal)
    return put(blank(w, h), art, (w - art.shape[1]) // 2, top)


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
    w, h, ms, frames = CORE
    core = Sheet("fx", "hit_core", w, h, pal)
    for rows, t in zip(frames, ms):
        core.frame({"art": centred(rows, COLD, pal, w, h)}, t)
    core.tag("pulse", 0, len(frames) - 1)
    out.append(core)
    return out
