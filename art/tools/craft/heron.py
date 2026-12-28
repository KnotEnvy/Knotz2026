"""THE HERONS: the paymasters' flight, the fleet's own fighters in jade with broad bands of bone, a dark crest over the nose and an eye behind it."""
import importlib
from dataclasses import replace

from forge import Model, rect

from craft import navy, squadron as sq

INK = sq.Livery(
    [("heron", 0, "012345"), ("ivory", 0, "iugtwW"), ("steel", 0, "abcdef"), ("fire", 1, "MOPQR")],
    {"heron": (5, 1, 3), "ivory": (5, 2, 4), "steel": (4, 2, 3)},
    ("heron",),
    {"heron": (1, 2, 3, 4, 5, 5), "ivory": (1, 2, 3, 4, 5, 5), "steel": (1, 2, 3, 4, 4, 5)})
BONE, CREST = "ivory", "heron"
SPAR = -30, 30


def band(x0, x1, *parts, tone=.7):
    return dict(polygon=rect(x0, SPAR[0], x1, SPAR[1]), ramp=BONE, parts=parts, mirror=True, shift=tone)


def ring(y0, y1, *parts, tone=.7):
    return dict(polygon=rect(-30, y0, 30, y1), ramp=BONE, parts=parts, shift=tone)


def crest(y0, y1, *parts):
    return dict(polygon=rect(-1.3, y0, 1.3, y1), ramp=CREST, parts=parts, shift=-2.4)


WINGS = "wingR", "wingL"
FLIGHTS = {
    "heron": dict(module="wing", lift=-.6, paint=[band(6.4, 8.4, *WINGS), band(12.6, 17, *WINGS), ring(-14, -11.6, "cowl", "body"),
                                               ring(9, 20, "tailR", "tailL", tone=-.2), crest(-10.6, -5.0, "body")], eyes=(2.5, -9.6, 5.4), nozzles=1),
    "heron_harbour": dict(module="wing_harbour", lift=-.5, paint=[band(4.6, 6.4, *WINGS), band(12.4, 17, *WINGS), ring(-14, -10.4, "cowl", "body"),
                                                                 ring(-12, -7.4, "float"), ring(4.0, 6.4, "float"), crest(-9.6, -4.4, "body")], eyes=(2.4, -8.8, 5.0), nozzles=1),
    "heron_crown": dict(module="wing_crown", lift=.7, paint=[band(4.0, 6.4, "bladeR", "bladeL"), band(11.0, 13.2, "bladeR", "bladeL"), ring(-15, -9.8, "body"),
                                                              ring(9.8, 16, "prong"), crest(-9.2, -4.6, "body")], eyes=(1.6, -7.4, 4.6), nozzles=1),
    "heron_monsoon": dict(module="interceptor", lift=-1.1, paint=[band(5.6, 7.6, *WINGS), band(12, 16, *WINGS), ring(-11.4, -8.0, "body"),
                                                                 ring(12.6, 18, "fin1", "fin-1"), crest(-7.6, -6.4, "body")], eyes=(1.3, -7.2, 3.0), nozzles=2),
    "heron_mirror": dict(module="scout_crown", lift=.6, paint=[band(4.6, 7.0, "bladeR", "bladeL"), ring(-20, -9.0, "tip"), ring(-3.0, .4, "hook"), ring(-11, -6.8, "body"),
                                                                ring(8.6, 14, "barb"), crest(-6.0, -2.4, "body")], eyes=(1.2, -5.0, 3.4), nozzles=1),
}
FLIGHTS["heron_forge"] = {**FLIGHTS["heron_monsoon"], "lift": -.9}
KEPT = "steel", "glass"
SIZE = CENTRE = None
ANCHORS = {}


def wear(name):
    """Put one sector's machine on: its size, its middle and its guns."""
    global SIZE, CENTRE, ANCHORS, worn, base
    worn = FLIGHTS[name]
    base = importlib.import_module(f"craft.{worn['module']}")
    SIZE, CENTRE, ANCHORS = base.SIZE, base.CENTRE, base.ANCHORS


def model():
    plain = base.model()
    m = Model([f if f.ramp in KEPT else replace(f, ramp="heron", base=f.base + worn["lift"]) for f in plain.faces],
              [d for d in plain.decals if d.layer == "canopy" or d.ramp == ""])
    for mark in worn["paint"]:
        polygon, ramp, parts, mirror = (mark.get(k) for k in ("polygon", "ramp", "parts", "mirror"))
        m.paint(polygon, ramp, *parts, mirror=bool(mirror), shift=mark["shift"])
    return m


def finish(r, k):
    heading = k * 22.5
    navy.trim(r, keep=("heron", "ivory"))
    sq.glint(r)
    x, y, z = worn["eyes"]
    for side in (1, -1):
        at = sq.project((x * side, y, z), heading, CENTRE)
        if navy.solid(r, *at) and r.layer[at[1], at[0]] != "canopy":
            INK.paint(r, *at, "0")
    for name in [n for n in ANCHORS if n.startswith("gun")]:
        gx, gy, gz = ANCHORS[name]
        INK.barrel(r, sq.project((gx, gy + 3.4, gz), heading, CENTRE), sq.project((gx, gy - 1.0, gz), heading, CENTRE), "d", "b")
    for name in [n for n in ANCHORS if n.startswith("nozzle")]:
        at = sq.project(ANCHORS[name], heading, CENTRE)
        if 4 < k < 12:
            if navy.solid(r, *at):
                INK.paint(r, *at, "P", "glow")
        else:
            INK.paint(r, *at, "R", "glow")


def frames():
    return sq.headings(INK, model, SIZE, CENTRE, after=finish)
