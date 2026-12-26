"""Running torpedo, drawn to be seen through the water: pale steel body, orange warhead, four tail fins and a screw."""
from forge import Model, SPINE, rect

from craft import monsoon, navy

SIZE = (25, 25)
CENTRE = (12.5, 12.8)


def model():
    m = Model()
    m.loft([(-11, 0, 0, .7, .9), (-9, 0, 0, 2.2, 2.4), (-6, 0, 0, 2.7, 3), (6, 0, 0, 2.7, 3), (9, 0, 0, 1.3, 1.6)],
           "gunmetal", "body", profile=SPINE, base=4.9, gain=3.6)
    for s in (1, -1):
        m.wing([(1.6, 5.4, 9.6, .6, .4), (4.6, 8, 10.4, .4, .2)], "gunmetal", f"fin{s}", base=3.6, gain=3, mirror=s > 0)
    m.slab(rect(-3, 10, 3, 11.2), 0, 1.4, "gunmetal", "screw", base=4.4, gain=3)
    m.paint(rect(-4, -12, 4, -6.4), "amber", "body", level=2)
    m.paint(rect(-4, -2, 4, -.6), "ivory", "body", level=3)
    return m


def finish(r, k):
    navy.trim(r, keep=("amber",))
    x, y = navy.project((0, -9.6, 3), k * 22.5, CENTRE)
    if navy.solid(r, x, y):
        monsoon.paint(r, x, y, "P")


def frames():
    return navy.render_headings(model, SIZE, CENTRE, after=finish)
