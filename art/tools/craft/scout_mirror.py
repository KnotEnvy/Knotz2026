"""What the great mirror remembers of THE CROWN's SHARD: the same two hooked blades, in polished steel with a white edge. Sixteen headings, level and banked."""
from dataclasses import replace

from forge import Model

from craft import scout_crown, squadron as sq
from craft.scout_crown import ANCHORS, CENTRE, SIZE

INK = sq.Livery(
    [("chrome", 0, "012345"), ("violet", 0, "VWXY")],
    {"chrome": (5, 2, 3)},
    ("chrome", "violet"),
    {"chrome": (1, 2, 3, 4, 5, 5)})


def model():
    m = scout_crown.model()
    return Model([replace(f, ramp="chrome", base=f.base + .5) for f in m.faces],
                 [replace(d, ramp="violet" if "body" in d.parts else "chrome", shift=1.6) for d in m.decals])


def frames():
    return sq.headings(INK, model, SIZE, CENTRE, after=lambda r, k: scout_crown.finish(r, k, INK))
