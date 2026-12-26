"""Exhaust, main shots and muzzle flashes for the three aircraft, and the hit-core marker. All placed by hand."""
from sculpt import FLEET, Palette, Sheet
from sculpt.canvas import blank, put, stamp

HOT = {**{str(i): f"fire{i}" for i in range(7)}}
COLD = {**{str(i): f"azure{i}" for i in range(5)}, "I": "ivory5", "i": "ivory3", "o": "amber2", "O": "amber1", "n": "slate1", "N": "slate0",
        "R": "fire2", "Y": "fire4"}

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

SHOTS = {
    "kestrel": (5, 13, [50, 50], ["""
..4..
.343.
.343.
23432
23432
23432
23432
.232.
.232.
.121.
.121.
..1..
..0..
""", """
..3..
.343.
.444.
24442
23432
23432
.232.
.232.
.121.
.121.
..1..
..0..
"""]),
    "manta": (5, 14, [60, 60], ["""
..I..
.III.
.IIi.
.oOO.
.IIi.
.IIi.
nIIin
nNiNn
..4..
.343.
.232.
..2..
..1..
""", """
..I..
.III.
.IIi.
.oOO.
.IIi.
.IIi.
nIIin
nNiNn
.343.
.242.
..3..
..2..
..1..
..0..
"""]),
    "wraith": (3, 24, [40, 40], ["""
.4.
.4.
343
343
343
343
242
343
343
242
242
242
242
232
232
232
.3.
.3.
.2.
.2.
.1.
.1.
.0.
""", """
.4.
343
343
343
242
343
343
343
242
242
242
232
242
232
232
.2.
.3.
.2.
.2.
.1.
.1.
.0.
"""]),
}

MUZZLES = {
    "kestrel": (9, 9, (4, 6), ["""
....3....
....3....
....4....
.2.343.2.
..23432..
.2344432.
334444433
..23432..
...232...
""", """
.........
.........
....3....
....3....
...343...
..23432..
.2344432.
...232...
"""]),
    "manta": (9, 9, (4, 6), ["""
.........
..2...2..
.2322232.
..34443..
.2344432.
.2444442.
234444432
.2233322.
...Y.Y...
""", """
.........
.........
...2.2...
..23332..
..34443..
.2344432.
..23432..
....Y....
"""]),
    "wraith": (7, 13, (3, 10), ["""
...3...
...3...
...3...
...4...
...4...
..343..
..343..
..444..
.23432.
.24442.
3444443
.23432.
..232..
""", """
.......
.......
...3...
...3...
...4...
...4...
..343..
..343..
..444..
.23432.
.23432.
..232..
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
    for craft, (w, h, ms, frames) in SHOTS.items():
        out.append(glowing("fx", f"{craft}_shot", w, h, frames, ms, "fly", COLD, pal))
    for craft, (w, h, pivot, frames) in MUZZLES.items():
        out.append(glowing("fx", f"{craft}_muzzle", w, h, frames, [33, 33], "flash", COLD, pal, pivot))
    w, h, ms, frames = CORE
    core = Sheet("fx", "hit_core", w, h, pal)
    for rows, t in zip(frames, ms):
        core.frame({"art": centred(rows, COLD, pal, w, h)}, t)
    core.tag("pulse", 0, len(frames) - 1)
    out.append(core)
    return out
