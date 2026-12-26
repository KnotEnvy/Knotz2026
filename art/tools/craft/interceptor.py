"""Fleet interceptor: a cold steel dart with a long orange-banded nose, clipped wings set well forward and two fins
canted wide off the tail, clear of the wings so it never reads as a star."""
from forge import Model, SPINE, rect

from craft import monsoon, navy, skyforge

SIZE = (33, 33)
CENTRE = (16.5, 17.5)
ANCHORS = {"nose": (0, -15.6, .4), "nozzle_l": (-2.3, 14.6, .6), "nozzle_r": (2.3, 14.6, .6)}
LIVERIES = {
    "interceptor": dict(hull="gunmetal", engine="gunmetal", lift=0, band=("amber", 2), probe=("gunmetal", 1), tip=("ivory", 3), edge=("gunmetal", 5),
                        nozzle=("amber", 2), canopy="glass"),
    "foundry_interceptor": dict(hull="enamel", engine="smoke", lift=-.5, band=("fire", 3), probe=("smoke", 0), tip=("smoke", 1), edge=("enamel", 5),
                                nozzle=("fire", 4), canopy="glass"),
    "mirror_interceptor": dict(hull="chrome", engine="chrome", lift=-.3, band=("violet", 2), probe=("chrome", 1), tip=("chrome", 5), edge=("chrome", 5),
                               nozzle=("chrome", 5), canopy="chrome"),
}
LIVERY = "interceptor"


def model():
    ink = LIVERIES[LIVERY]
    hull, engine, lift = ink["hull"], ink["engine"], ink["lift"]
    m = Model()
    m.loft([(-16.5, 0, 0, .5, .8), (-11, 0, 0, 1.8, 2.4), (-5, 0, 0, 2.4, 3.2), (3, 0, 0, 2.6, 3.6), (10, 0, 0, 2.4, 2.8)],
           hull, "body", profile=SPINE, base=4.0 + lift, gain=4.4)
    for s in (1, -1):
        m.loft([(-3, 2.6 * s, -.4, 1.0, 1.8), (2, 3.0 * s, -.4, 1.7, 2.6), (12, 2.4 * s, -.2, 1.6, 2.2)], engine, f"pod{s}",
               profile=SPINE, base=3.5 + lift, gain=4.2)
        m.loft([(11.6, 2.3 * s, .2, 1.5, 1.8), (14.6, 2.3 * s, .2, 1.2, 1.4)], engine, f"nozzle{s}", profile=SPINE, base=1.6, gain=3)
    m.wing([(2.4, -3.6, 8.0, .6, 1.4), (14.0, -.6, 3.6, .2, .5)], hull, "wing", base=4.2 + lift, gain=4.6)
    for s in (1, -1):
        low = [(s * 2.2, 9.0, 2.4), (s * 2.4, 13.4, 1.8)]
        high = [(s * 8.4, 11.4, 7.0), (s * 8.4, 15.4, 6.6)]
        m.face([low[0], low[1], high[1], high[0]], hull, f"fin{s}", base=2.8 + lift, gain=3.4)
        m.paint([(s * 2.2, 8.8), (s * 8.4, 11.2), (s * 8.4, 13.0), (s * 2.2, 10.6)], ink["edge"][0], f"fin{s}", level=ink["edge"][1])
    m.paint(rect(-4, -11.4, 4, -8.0), ink["band"][0], "body", level=ink["band"][1])
    m.paint(rect(-.9, -17, .9, -13.4), ink["probe"][0], "body", level=ink["probe"][1])
    m.paint([(-1.2, -6.6), (1.2, -6.6), (1.7, -3.4), (1.0, -1.4), (-1.0, -1.4), (-1.7, -3.4)], ink["canopy"], "body", level=2, layer="canopy")
    for s in (1, -1):
        wing = f"wing{'R' if s > 0 else 'L'}"
        m.paint([(s * 11.8, -2.6), (s * 14.6, -2.6), (s * 14.6, 8.4), (s * 11.8, 8.4)], ink["tip"][0], wing, level=ink["tip"][1])
    return m


def finish(r, k):
    heading = k * 22.5
    navy.trim(r)
    navy.glint(r)
    for s in (1, -1):
        x, y = navy.project((2.3 * s, 13.8, .8), heading, CENTRE)
        if navy.solid(r, x, y):
            r.ramp[y, x], r.level[y, x] = LIVERIES[LIVERY]["nozzle"]
            r.layer[y, x] = "glow"


def frames():
    out = navy.render_headings(model, SIZE, CENTRE, after=finish, banks=navy.BANKS)
    return navy.steady(out) if LIVERY == "interceptor" else out
