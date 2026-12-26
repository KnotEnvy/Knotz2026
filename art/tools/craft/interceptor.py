"""Fleet interceptor: a cold steel dart with a long orange-banded nose, clipped wings set well forward and two fins
canted wide off the tail, clear of the wings so it never reads as a star."""
from forge import Model, SPINE, rect

from craft import monsoon, navy

SIZE = (33, 33)
CENTRE = (16.5, 17.5)


def model():
    m = Model()
    # long nose and a narrow spine
    m.loft([(-16.5, 0, 0, .5, .8), (-11, 0, 0, 1.8, 2.4), (-5, 0, 0, 2.4, 3.2), (3, 0, 0, 2.6, 3.6), (10, 0, 0, 2.4, 2.8)],
           "gunmetal", "body", profile=SPINE, base=4.0, gain=4.4)
    # intake shoulders and the engine pair
    for s in (1, -1):
        m.loft([(-3, 2.6 * s, -.4, 1.0, 1.8), (2, 3.0 * s, -.4, 1.7, 2.6), (12, 2.4 * s, -.2, 1.6, 2.2)], "gunmetal", f"pod{s}",
               profile=SPINE, base=3.5, gain=4.2)
        m.loft([(11.6, 2.3 * s, .2, 1.5, 1.8), (14.6, 2.3 * s, .2, 1.2, 1.4)], "gunmetal", f"nozzle{s}", profile=SPINE, base=1.6, gain=3)
    # tapered wings, squared tips
    m.wing([(2.4, -3.6, 8.0, .6, 1.4), (14.0, -.6, 3.6, .2, .5)], "gunmetal", "wing", base=4.2, gain=4.6)
    # fins canted wide off the tail, each with a bright leading edge
    for s in (1, -1):
        low = [(s * 2.2, 9.0, 2.4), (s * 2.4, 13.4, 1.8)]
        high = [(s * 8.4, 11.4, 7.0), (s * 8.4, 15.4, 6.6)]
        m.face([low[0], low[1], high[1], high[0]], "gunmetal", f"fin{s}", base=2.8, gain=3.4)
        m.paint([(s * 2.2, 8.8), (s * 8.4, 11.2), (s * 8.4, 13.0), (s * 2.2, 10.6)], "gunmetal", f"fin{s}", level=5)
    m.paint(rect(-4, -11.4, 4, -8.0), "amber", "body", level=2)
    m.paint(rect(-.9, -17, .9, -13.4), "gunmetal", "body", level=1)
    m.paint([(-1.2, -6.6), (1.2, -6.6), (1.7, -3.4), (1.0, -1.4), (-1.0, -1.4), (-1.7, -3.4)], "glass", "body", level=2, layer="canopy")
    for s in (1, -1):
        wing = f"wing{'R' if s > 0 else 'L'}"
        m.paint([(s * 11.8, -2.6), (s * 14.6, -2.6), (s * 14.6, 8.4), (s * 11.8, 8.4)], "ivory", wing, level=3)
    return m


def finish(r, k):
    heading = k * 22.5
    navy.trim(r)
    navy.glint(r)
    for s in (1, -1):
        x, y = navy.project((2.3 * s, 13.8, .8), heading, CENTRE)
        if navy.solid(r, x, y):
            monsoon.paint(r, x, y, "O", "glow")


def frames():
    return navy.render_headings(model, SIZE, CENTRE, after=finish)
