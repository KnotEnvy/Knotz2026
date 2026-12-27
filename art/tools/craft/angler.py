"""THE ANGLER: a picket floatplane of the reef and the man who flies it. In the air she has sixteen headings and two banks, his straw hat
in the open cockpit; at her buoy he sits on the port float with a rod until something bites."""
import numpy as np

import aseio
import forge
from forge import Model, SPINE, rect
from palette import ART, FLEET as RAMPS

from craft import navy

FLEET = [(f"{r} {i}", c) for r, cols in RAMPS.items() for i, c in enumerate(cols)]

SIZE = (39, 39)
CENTRE = (19.5, 20)
ANCHORS = {"nose": (0, -14.6, 4.6), "seat": (0, -1.0, 7.4)}
KEY = {**navy.KEY,
       "q": ("pearl", 0), "Q": ("pearl", 1), "l": ("pearl", 2), "L": ("pearl", 3), "b": ("pearl", 4), "B": ("pearl", 5),
       "s": ("sand", 1), "S": ("sand", 3), "h": ("amber", 2), "y": ("amber", 3), "Y": ("amber", 4),
       "v": ("slate", 1), "V": ("slate", 2), "U": ("slate", 3), "T": ("timber", 1), "D": ("timber", 3),
       "_": ("foam", 0), "=": ("foam", 2), "R": ("scarlet", 2), "P": ("scarlet", 3)}
HAT = [".yY.", "hYYy", "hyyh", ".hh."]


def model():
    m = Model()
    for x in (-8.5, 8.5):
        m.loft([(-17, x, .5, .6, 1.1), (-13.4, x, 0, 2.2, 2.5), (-3, x, 0, 2.7, 2.8), (7, x, 0, 2.2, 2.4), (12.4, x, .7, .8, 1.2)],
               "pearl", "side", profile=SPINE, base=3.6, gain=3.4)
    m.wing([(1.6, -5.0, 1.8, 6.3, 1.5), (11.5, -5.0, 1.8, 6.5, 1.2), (16.8, -3.6, .8, 6.6, .5)], "oxblood", "wing", crest=.34, base=3.5, gain=3.8)
    m.wing([(.8, 10.6, 14.6, 5.2, .8), (6.8, 11.6, 14.4, 5.2, .4)], "oxblood", "tail", crest=.4, base=3.3, gain=3.6)
    m.loft([(-11.4, 0, 3.4, 2.5, 3.3), (-7, 0, 3.4, 2.7, 3.6), (0, 0, 3.6, 2.5, 3.6), (8, 0, 4.0, 1.7, 2.6), (15.2, 0, 4.4, .8, 1.5)],
           "oxblood", "body", profile=SPINE, base=3.6, gain=3.4)
    m.loft([(-14.2, 0, 3.3, 2.2, 2.8), (-11.2, 0, 3.3, 2.9, 3.6)], "steel", "cowl", profile=SPINE, base=4.0, gain=3)
    m.loft([(-15.2, 0, 4.1, .9, 1.3), (-14, 0, 4.0, 1.2, 1.6)], "ivory", "spinner", profile=SPINE, base=4.2, gain=2)
    m.loft([(-3.6, 0, 6.6, 1.5, .8), (-1.2, 0, 6.8, 1.9, 1.3), (2.6, 0, 6.4, 1.0, .7)], "glass", "canopy", profile=SPINE, base=1.4, gain=3,
           layer="canopy", shadow=False, weight=1.5)
    m.fin(10.4, 15.2, 0, 5.4, 3.6, "oxblood", "fin", sweep=2.2, thick=.7, base=3.1, gain=3, mirror=False)
    m.paint([(12.4, -8), (14.8, -8), (14.8, 6), (12.4, 6)], "ivory", "wingR", "wingL", shift=-.3, mirror=True)
    m.paint(rect(-3, 8.2, 3, 9.6), "ivory", "body", shift=-.5)
    m.paint([(-11.4, -14.6), (-5.6, -14.6), (-5.6, -12.4), (-11.4, -12.4)], "oxblood", "side", shift=-.4, mirror=True)
    return navy.deepen(m, .35)


def paint(r, x, y, key, layer="hull"):
    h, w = r.ramp.shape
    if not (0 <= x < w and 0 <= y < h):
        return
    if key == "-":
        r.ramp[y, x] = r.layer[y, x] = ""
        return
    r.ramp[y, x], r.level[y, x] = KEY[key]
    r.layer[y, x] = layer


def stamp(r, at, rows, layer="hull"):
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            if ch not in ". ":
                paint(r, at[0] + dx, at[1] + dy, ch, layer)


def hat(r, heading):
    """His straw hat in the open cockpit: the one bright warm thing on her."""
    x, y = navy.project(ANCHORS["seat"], heading, CENTRE)
    stamp(r, (x - 2, y - 2), HAT, "markings")


def finish(r, k):
    navy.trim(r)
    navy.lift_edges(r)
    hat(r, k * 22.5)


def frames():
    return navy.render_headings(model, SIZE, CENTRE, after=finish, banks=navy.BANKS)


BERTH = (53, 45)
AT = (14, 3)
SEAT = (17, 16)
PERCH = (9, 24)
LEGS = ["Uv", "Vv"]
BRIM = [".yYY.", "hYYYy", "hyYyy", "hhyyh", ".hhh."]
RODS = [[(7, 29), (6, 29), (5, 30), (4, 30), (3, 31), (2, 31), (1, 32), (0, 32), (-1, 33), (-2, 33), (-3, 34)],
        [(7, 29), (6, 29), (5, 30), (4, 31), (3, 31), (2, 32), (1, 33), (0, 33), (-1, 34), (-2, 35), (-3, 35)],
        [(7, 29), (6, 28), (5, 28), (4, 27), (3, 27), (2, 26), (1, 25), (0, 25), (-1, 24), (-2, 23), (-3, 23)]]
FLUNG = [(8, 22), (7, 21), (6, 20), (5, 19), (5, 18), (4, 17), (3, 16), (3, 15), (2, 14), (1, 13), (1, 12)]
BOBBER = ["P=", "RR"]
RING = [".__.", "_.._", "_.._", ".__."]
PROP = ["5W5W5W5W5", ".W5W5W5W."]


def south():
    r = forge.render(model(), SIZE, forge.spin(heading=180), centre=CENTRE)
    navy.tidy(r)
    navy.trim(r)
    navy.lift_edges(r)
    wide = forge.Render(np.full(BERTH[::-1], "", object), np.zeros(BERTH[::-1], int), np.full(BERTH[::-1], "", object),
                        np.full(BERTH[::-1], -99.0), np.full(BERTH[::-1], "", object))
    for name in ("ramp", "level", "layer", "height", "part"):
        getattr(wide, name)[AT[1]:AT[1] + SIZE[1], AT[0]:AT[0] + SIZE[0]] = getattr(r, name)
    return wide


def put(r, at, rows, layer="hull"):
    stamp(r, (at[0] + AT[0], at[1] + AT[1]), rows, layer)


def rod(r, points):
    for n, (x, y) in enumerate(points):
        put(r, (x, y), ["S" if n < 4 else "D" if n < 9 else "T"])
    for x, y in points[:3]:
        put(r, (x, y - 1), ["D"])


def fishing(k):
    """He sits on the forward float with his legs over the side; the float on his line dips and he gives it a twitch."""
    r = south()
    dip = (0, 1, 0, 0, 2)[k]
    points = RODS[dip]
    put(r, (PERCH[0] - 2, PERCH[1] + 2), LEGS)
    put(r, (PERCH[0] + 1, PERCH[1] + 5), ["UV"])
    put(r, PERCH, BRIM, "markings")
    rod(r, points)
    tip = points[-1]
    if dip == 2:
        for n, (x, y) in enumerate(navy.line((tip[0], tip[1] + 1), (-4, 37))):
            if n % 2 == 0:
                put(r, (x, y), ["_"])
    else:
        for y in range(tip[1] + 1, 38 + dip):
            put(r, (tip[0], y), ["="])
    put(r, (-4, 38 + (dip == 1)), BOBBER if dip != 1 else BOBBER[1:])
    if dip == 1:
        put(r, (-6, 38), ["_", "="])
        put(r, (-1, 38), ["_", "="])
    return r


def biting(k):
    """The rod goes over his shoulder, he is across the wing in two strides and the engine catches."""
    r = south()
    if k == 0:
        put(r, (PERCH[0], PERCH[1] - 2), BRIM, "markings")
        put(r, (PERCH[0] + 1, PERCH[1] + 3), ["UV", "vv"])
        rod(r, FLUNG)
        put(r, (-6, 37), RING)
    elif k == 1:
        put(r, (13, 19), BRIM, "markings")
        put(r, (14, 24), ["Uv"])
        put(r, (-5, 38), ["_==_"])
    else:
        put(r, SEAT, HAT, "markings")
        put(r, (15, 33), [PROP[k % 2]], "guns")
    return r


def turtle(k):
    """Sunk at her buoy she turns turtle: two pale keels and a dark wing awash between them."""
    r = south()
    solid = r.ramp != ""
    red = solid & (r.ramp == "oxblood")
    r.level[red] = np.maximum(r.level[red] - 2, 0)
    r.ramp[solid & ~np.isin(r.part, ("side", "wingL", "wingR", "body"))] = ""
    ys, xs = np.nonzero((r.ramp != "") & (r.part == "body"))
    for y, x in zip(ys, xs):
        if y - AT[1] < 9 or y - AT[1] > 27:
            r.ramp[y, x] = ""
    for y, x in zip(*np.nonzero((r.ramp != "") & np.isin(r.part, ("wingL", "wingR")))):
        if (x * 3 + y * 5 + k) % 7 == 0 or y - AT[1] in (16, 22):
            r.ramp[y, x] = ""
    for x0 in (8, 25):
        for y in range(8, 36):
            wide = 2 if y in (8, 9, 34, 35) else 4 if y < 12 or y > 31 else 6
            for n in range(wide):
                x = x0 + (6 - wide) // 2 + n
                edge = n == 0 or n == wide - 1
                put(r, (x, y), ["Q" if edge and n else "L" if edge else "B" if n == wide // 2 - 1 else "b" if n < wide // 2 else "l"])
    r.layer[r.ramp == ""] = ""
    r.part[(r.ramp != "") & (r.ramp == "pearl")] = "side"
    return r


def waterline(r):
    """The floats' rims are what the sea holds."""
    wet = np.zeros(r.ramp.shape, bool)
    floats = (r.part == "side") & (r.ramp != "")
    for y, x in zip(*np.nonzero(floats)):
        if any(not navy.solid(r, x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            wet[y, x] = True
    return wet


def berth():
    return [fishing(k) for k in range(5)] + [biting(k) for k in range(4)] + [turtle(k) for k in range(2)]


KIT = (17, 17)
BUOY = [[".0PP0.", "0PPRR0", "0wwtt0", "0RRRr0", ".0rr0."], [".0PP0.", "0PPRR0", "0wwtt0", "0RRRr0", ".0rr0.", "._.._."]]
ADRIFT = ["TDDDDDDT"]
RISING = [[".____.", "_=..=_", "_=..=_", ".____."], ["._==_.", "_yYY=_", "=hYYy=", "_hyyh_", ".=hh=."]]
WAVES = [(-6, -7), (-3, -8), (3, -8), (6, -7)]


def glyph(rows, at=(0, 0)):
    out = np.zeros((KIT[1], KIT[0], 4), np.uint8)
    x0, y0 = (KIT[0] - len(rows[0])) // 2 + at[0], (KIT[1] - len(rows)) // 2 + at[1]
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                out[y0 + y, x0 + x] = (*forge.palette.rgb(*KEY[ch]), 255)
    return out


def shaking(k):
    """Up he comes, hat and all, and shakes the rod at whoever did it."""
    out = glyph(BRIM, (0, 1))
    tip = WAVES[k]
    side = 1 if tip[0] > 0 else -1
    ink = lambda x, y, ch: out.__setitem__((y, x), (*forge.palette.rgb(*KEY[ch]), 255))
    for x, y in ((5, 7), (11, 7), (4, 10), (12, 10), (6, 12), (10, 12))[k % 2::2] + ((8, 12), (5, 11), (11, 11))[:1 + k % 2]:
        ink(x, y, "_")
    for x, y in ((6, 13), (9, 13), (4, 9), (12, 9))[(k + 1) % 2::2]:
        ink(x, y, "=")
    ink(8 - side * 3, 9 - k % 2, "s")
    ink(8 - side * 4, 8 - k % 2, "s")
    ink(8 + side * 3, 8, "s")
    for n, (x, y) in enumerate(navy.line((8 + side * 4, 7), (8 + tip[0], 8 + tip[1]))):
        ink(x, y, "S" if n < 5 else "D")
    return out


def blades(k, flick):
    """The airscrew as the eye has it: a bright bar across her nose."""
    out = np.zeros((KIT[1], KIT[0], 4), np.uint8)
    a = k * np.pi / 8
    reach = 4.4 if flick else 3.2
    for n, (x, y) in enumerate(navy.line((int(round(8 - np.cos(a) * reach)), int(round(8 - np.sin(a) * reach))),
                                         (int(round(8 + np.cos(a) * reach)), int(round(8 + np.sin(a) * reach))))):
        out[y, x] = (*forge.palette.rgb(*KEY["W" if (n + flick) % 2 else "5"]), 255)
    return out


def kit():
    return ([glyph(rows) for rows in BUOY] + [glyph(ADRIFT)] + [glyph(rows) for rows in RISING] + [shaking(k) for k in (0, 1, 2, 3, 2, 1)]
            + [blades(k, flick) for k in range(8) for flick in (0, 1)])


def jobs(craft, plain):
    from craft import act1

    def afloat():
        renders = berth()
        masks = [np.where(waterline(r)[..., None], np.array((*forge.palette.rgb("foam", 1), 255), np.uint8), 0).astype(np.uint8) for r in renders]
        aseio.write(ART / "enemies/angler_afloat.aseprite", BERTH, [("waterline", masks), ("hull", [r.image() for r in renders])],
                    [700, 160, 500, 900, 220, 130, 130, 60, 60, 600, 600], [("fish", 0, 4), ("bite", 5, 8), ("turtle", 9, 10)],
                    [("pivot", [(0, AT[0] + 19, AT[1] + 20)])], FLEET)
    return {"angler": lambda: act1.turning(craft, "angler", "angler"),
            "angler_afloat": afloat,
            "angler_kit": lambda: plain("enemies/angler_kit", kit(), [500, 500, 400, 110, 150] + [100] * 6 + [45] * 16,
                                        [("buoy", 0, 1), ("rod", 2, 2), ("up", 3, 4), ("man", 5, 10), ("prop", 11, 26)], pivots=[("pivot", [(0, 8, 8)])])}
