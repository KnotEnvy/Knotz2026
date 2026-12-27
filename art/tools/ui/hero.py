"""The three aircraft in three-quarter view from behind and above, built to the plans of the in-game sprites."""
from dataclasses import replace

import numpy as np

import forge
from forge import Model, SPINE, rect
from hand import Hand

LEAN, RELIEF = np.radians(52), 1.35
BOX = [(-1, 0), (-.8, .8), (-.3, 1), (.3, 1), (.8, .8), (1, 0), (.6, -.4), (-.6, -.4)]
DOME = [(-1, 0), (-.6, .8), (0, 1), (.6, .8), (1, 0)]


def scaled(m, k):
    return Model([replace(f, points=f.points * k) for f in m.faces], [replace(d, polygon=d.polygon * k) for d in m.decals])


def kestrel():
    """The balanced striker: a cranked wing with guns at the wrists, twin engines under twin fins."""
    m = Model()
    m.wing([(6, -6.5, 11, 2.4, 1.7), (10.5, -8.9, 11, 2.5, 1.5), (13.5, -10.5, 7.3, 2.5, 1.3), (16.5, -10.5, 6.3, 2.4, 1.1), (23.5, 3.5, 10, 2.0, .4)],
           "ivory", "wing", crest=.36, base=4.5, gain=4.2)
    m.wing([(3, 15.5, 23.6, 2.4, 1.0), (12.6, 21, 25.4, 2.2, .4)], "ivory", "tail", crest=.4, base=4.3, gain=4.2)
    for s in (1, -1):
        m.loft([(-10.5, 5.7 * s, 2.2, 2.6, 2.4), (-4, 5.8 * s, 2.2, 2.7, 3.0), (6, 5.7 * s, 2.2, 2.6, 2.8), (12, 5.2 * s, 2.2, 2.0, 2.2)],
               "ivory", "intake", profile=BOX, base=4.2, gain=4)
        m.loft([(-10.9, 5.7 * s, 2.5, 2.1, 1.8), (-10.4, 5.7 * s, 2.5, 2.1, 1.8)], "steel", "duct", profile=BOX, base=.6, gain=1.5)
        m.loft([(7, 4.6 * s, 3.2, 1.0, 1.8), (11, 4.6 * s, 3.0, 2.2, 3.6), (15, 4.6 * s, 3.0, 2.7, 4.4), (17.6, 4.6 * s, 3.0, 2.7, 4.4)], "ivory", "engine", profile=SPINE, base=4.3, gain=4)
        m.loft([(17.6, 4.6 * s, 3.0, 2.7, 4.4), (21.6, 4.6 * s, 3.0, 2.6, 4.2)], "steel", "band", profile=SPINE, base=3.6, gain=4, caps=False)
        m.loft([(21.4, 4.6 * s, 3.2, 2.4, 3.7), (24.6, 4.6 * s, 3.5, 2.0, 2.9)], "steel", "nozzle", profile=SPINE, base=2.8, gain=4)
        m.loft([(-12.5, 15.5 * s, 2.9, 1.0, 1.3), (-11, 15.5 * s, 2.9, 1.9, 1.9), (-8, 15.5 * s, 2.9, 1.9, 2.0)], "ivory", "gun", base=4.1, gain=4, weight=1.3)
        m.loft([(-17, 15.5 * s, 3.2, .7, .9), (-12.2, 15.5 * s, 3.1, 1.0, 1.2)], "steel", "barrel", base=2.4, gain=3.4, weight=1.5)
    m.loft([(-27.5, 0, 2.6, .4, .8), (-26, 0, 2.4, 1.1, 1.8), (-22, 0, 2.4, 2.0, 3.4), (-15, 0, 2.4, 2.9, 5.2), (-7, 0, 2.4, 3.3, 6.4), (2, 0, 2.4, 3.3, 6.4),
            (12, 0, 2.4, 2.9, 5.4), (19, 0, 2.4, 2.2, 3.6), (21.5, 0, 2.4, 1.6, 2.4)], "ivory", "body", profile=SPINE, base=4.6, gain=4)
    m.loft([(-20.1, 0, 5.4, .7, .7), (-17.5, 0, 6.2, 2.0, 2.4), (-13, 0, 7.2, 2.3, 2.9), (-9, 0, 8.0, 1.5, 1.2)],
           "amber", "canopy", profile=DOME, base=2.6, gain=2.6, layer="canopy", shadow=False, weight=1.6)
    m.fin(11, 24, 6.6, 4.6, 6.0, "ivory", "fin", cant=.42, sweep=3.6, thick=.6, base=4.0, gain=4)

    m.paint(rect(-4, -28, 4, -23.6), "slate", "body", shift=-.6)
    m.paint(rect(-4, -7.4, 4, -5.8), "oxblood", "body", level=4)
    m.paint(rect(4, 13, 14, 21.4), "slate", "finR", shift=-1.4)
    m.paint(rect(-14, 13, -4, 21.4), "slate", "finL", shift=-1.4)
    m.paint(rect(4, 21.4, 14, 30), "oxblood", "finR", level=4)
    m.paint(rect(-14, 21.4, -4, 30), "oxblood", "finL", level=4)
    m.paint([(17.6, -12), (26, -12), (26, 13), (15.6, 7)], "slate", "wingR", "wingL", shift=-1.2, mirror=True)
    m.paint([(16.0, -12), (17.6, -12), (15.6, 7), (14.0, 6.2)], "oxblood", "wingR", "wingL", level=4, mirror=True)
    m.paint(rect(10.4, 14, 14, 26), "slate", "tailR", "tailL", shift=-1.2, mirror=True)
    return m


def manta():
    """The armoured missile hunter: a broad plank of a wing, a wide hull, and a rack of missile tubes over each shoulder."""
    m = Model()
    m.wing([(5, -11, 17, 2.4, 2.4), (10.5, -10.3, 17, 2.5, 2.2), (15.5, -9.7, 11.5, 2.5, 1.9), (17, -9.5, 12.2, 2.5, 1.7), (22, -5, 14.5, 2.3, 1.1),
            (26.4, -1, 9.5, 2.0, .5)], "ivory", "wing", crest=.38, base=4.4, gain=4.2)
    m.wing([(4, 16, 23, 2.4, 1.1), (15, 20.5, 24, 2.2, .4)], "ivory", "tail", crest=.4, base=4.2, gain=4.2)
    m.loft([(-21.5, 0, 2.4, .9, 1.4), (-19, 0, 2.2, 2.3, 2.8), (-14, 0, 2.2, 5.2, 4.4), (-6, 0, 2.2, 6.8, 5.2), (6, 0, 2.2, 6.8, 5.2), (12, 0, 2.2, 6.8, 4.8),
            (21, 0, 2.4, 6.0, 3.2)], "ivory", "body", profile=BOX, base=4.5, gain=4)
    m.loft([(-19, 0, 4.6, .8, 1.0), (-14, 0, 5.8, 2.2, 2.2), (-6, 0, 6.6, 2.6, 2.6), (6, 0, 6.6, 2.6, 2.4), (16, 0, 5.8, 2.0, 1.6)], "ivory", "spine", profile=SPINE, base=4.7, gain=4)
    m.loft([(-15.2, 0, 6.0, .9, .8), (-13, 0, 6.8, 2.4, 2.2), (-10, 0, 7.6, 2.5, 2.4), (-7.8, 0, 8.2, 1.6, 1.0)],
           "amber", "canopy", profile=DOME, base=3.4, gain=2.6, layer="canopy", shadow=False, weight=1.6)
    for s in (1, -1):
        m.loft([(-15.5, 12.2 * s, 3.4, 3.8, 3.4), (1, 12.2 * s, 3.4, 3.8, 3.4), (3.4, 11.4 * s, 3.4, 3.0, 2.6)], "slate", "rack", profile=BOX, base=2.4, gain=3.2)
        m.loft([(-16, 12.2 * s, 3.8, 3.2, 2.5), (-15.4, 12.2 * s, 3.8, 3.2, 2.5)], "steel", "tubes", profile=BOX, base=.4, gain=1.4)
        m.loft([(16, 3.4 * s, 3.0, 2.2, 3.0), (20.5, 3.4 * s, 3.0, 2.3, 3.2)], "steel", "band", profile=BOX, base=3.4, gain=4, caps=False)
        m.loft([(20.3, 3.4 * s, 3.2, 2.1, 2.8), (22.8, 3.4 * s, 3.4, 1.8, 2.3)], "steel", "nozzle", profile=BOX, base=2.8, gain=4)
    m.fin(10, 22.4, 7.9, 4.4, 5.0, "ivory", "fin", cant=.4, sweep=3.2, thick=.6, base=4.0, gain=4)

    m.paint(rect(-6, -23, 6, -17.4), "slate", "body", "spine", shift=-.6)
    m.paint(rect(-3, -5.6, 3, -3.8), "amber", "spine", level=2)
    m.paint(rect(7.6, -10.4, 17, -8.8), "amber", "rack", level=2, mirror=True)
    m.paint(rect(5, 12, 15, 19.6), "slate", "finR", shift=-1.4)
    m.paint(rect(-15, 12, -5, 19.6), "slate", "finL", shift=-1.4)
    m.paint(rect(5, 19.6, 15, 28), "amber", "finR", level=2)
    m.paint(rect(-15, 19.6, -5, 28), "amber", "finL", level=2)
    m.paint([(21.6, -8), (28, -8), (28, 16), (20, 16)], "slate", "wingR", "wingL", shift=-1.2, mirror=True)
    m.paint([(19.6, -8), (21.6, -8), (20, 16), (18, 16)], "amber", "wingR", "wingL", level=2, mirror=True)
    m.paint(rect(12.4, 18, 16, 26), "slate", "tailR", "tailL", shift=-1.2, mirror=True)
    return m


def wraith():
    """The precision rail wing: two long rails for a nose, blades swept forward, one fin."""
    m = Model()
    m.wing([(2, 1.5, 13.5, 2.4, 1.3), (9.4, -4.1, 12.5, 2.4, 1.1), (10, -4.5, 7, 2.4, 1.1), (20.6, -12.5, -3.8, 2.3, .6), (23.4, -11.5, -6.7, 2.2, .3)],
           "ivory", "wing", crest=.4, base=4.4, gain=4.2)
    m.wing([(1.5, 17.5, 26.4, 2.4, .9), (11.6, 24.6, 28.2, 2.2, .3)], "ivory", "tail", crest=.4, base=4.2, gain=4.2)
    for s in (1, -1):
        m.loft([(-30.5, 1.6 * s, 2.6, .8, 1.2), (-22, 1.6 * s, 2.6, 1.0, 1.8), (-14, 1.6 * s, 2.6, 1.1, 2.4)], "slate", "rail", profile=BOX, base=2.4, gain=3.4, weight=1.3)
    m.loft([(-18, 0, 2.4, 1.5, 2.2), (-15, 0, 2.4, 2.7, 3.8), (-9, 0, 2.4, 3.0, 5.6), (0, 0, 2.4, 3.1, 6.2), (12, 0, 2.4, 2.9, 5.4), (22, 0, 2.4, 2.4, 3.8),
            (27.5, 0, 2.6, 1.9, 2.4)], "ivory", "body", profile=SPINE, base=4.6, gain=4)
    m.loft([(-11.6, 0, 5.4, .7, .7), (-9, 0, 6.6, 1.8, 2.0), (-5, 0, 7.6, 2.0, 2.4), (-1.6, 0, 8.2, 1.3, 1.0)],
           "amber", "canopy", profile=DOME, base=3.4, gain=2.6, layer="canopy", shadow=False, weight=1.6)
    m.loft([(27.2, 0, 2.8, 1.8, 2.6), (30, 0, 3.0, 1.4, 2.0)], "steel", "nozzle", profile=SPINE, base=2.8, gain=4)
    m.fin(13, 26, 0, 6.6, 6.4, "ivory", "fin", cant=0, sweep=3.8, thick=.6, base=4.0, gain=4, mirror=False)

    m.paint(rect(-4, -19, 4, -15.4), "slate", "body", shift=-.6)
    m.paint(rect(-4, 1, 4, 2.6), "jade", "body", level=2)
    m.paint(rect(-3, 15, 3, 23), "slate", "finR", shift=-1.4)
    m.paint(rect(-3, 23, 3, 32), "jade", "finR", level=2)
    m.paint([(17.4, -16), (26, -16), (26, 0), (13.2, 9)], "slate", "wingR", "wingL", shift=-1.2, mirror=True)
    m.paint([(15.2, -16), (17.4, -16), (13.2, 9), (11, 9)], "jade", "wingR", "wingL", level=2, mirror=True)
    m.paint(rect(9.4, 20, 13, 30), "slate", "tailR", "tailL", shift=-1.2, mirror=True)
    return m


def settled(model, turn):
    """One tone to a plane: faces of a part that lie nearly the same way share the step their whole run would take,
    so a body is a few long planes and not a row of tiles."""
    eye = np.array([0, np.sin(LEAN), np.cos(LEAN)])
    found = []
    for f in model.faces:
        p = f.points @ turn.T
        n = sum(np.cross(p[k] - p[0], p[k + 1] - p[0]) for k in range(1, len(p) - 1))
        area = np.linalg.norm(n)
        n = n / area if area > 1e-9 else np.array([0, 0, 1.0])
        n = n if n @ eye >= 0 else -n
        lit = n * [RELIEF, RELIEF, 1]
        lit /= np.linalg.norm(lit)
        found.append((n, area, f.base + forge.SWING * np.tanh((lit @ forge.LIGHT - forge.LIGHT[2]) * f.gain / forge.SWING)))
    groups = []
    for index, (f, (n, area, level)) in enumerate(zip(model.faces, found)):
        key = (f.part, f.ramp, f.layer)
        for g in groups:
            if g[0] == key and g[1] @ n / np.linalg.norm(g[1]) > np.cos(np.radians(24)):
                g[1] += n * area
                g[2].append(index)
                break
        else:
            groups.append([key, n * area, [index]])
    faces = list(model.faces)
    for _, _, members in groups:
        total = sum(found[i][1] for i in members)
        tone = np.floor(sum(found[i][1] * found[i][2] for i in members) / max(total, 1e-9) + .5)
        for i in members:
            faces[i] = replace(faces[i], base=tone, gain=0)
    return Model(faces, model.decals)


def view(model, k, size, centre, heading, bank):
    turn = forge.spin(heading=heading, bank=bank)
    return forge.render(settled(scaled(model, k), turn), size, turn, lean=LEAN, centre=centre, relief=RELIEF, cast=0)


def point(p, k, centre, heading, bank):
    """Where a model point lands on the canvas."""
    w = forge.spin(heading=heading, bank=bank) @ (np.array(p, float) * k)
    return centre[0] + w[0], centre[1] + w[1] * np.cos(LEAN) - w[2] * np.sin(LEAN)


HELMET = {"H": ("ivory", 5), "h": ("ivory", 3), "R": ("oxblood", 4), "s": ("steel", 1), "v": ("slate", 1), "d": ("amber", 0)}
PILOT = ["..HH..", ".HRHh.", ".HHRh.", "dvhhvd", ".vvvv."]
PILOT_SMALL = ["HH", "hv"]
GLASS = [("amber", 3), ("amber", 1), ("amber", 2), ("amber", 1), ("amber", 1), ("amber", 0)]


def cockpit(h, head, glint):
    """Glass with someone under it: the helmet seen from behind, a glint on the lit shoulder of the canopy."""
    h.glaze(GLASS, ("amber", 0), ("amber", 4))
    h.stamp(PILOT if h.big else PILOT_SMALL, head, HELMET, parts=("canopy",))
    h.stamp(["ww.", ".wy"] if h.big else ["w"], glint, {"w": ("fire", 6), "y": ("amber", 4)}, parts=("canopy",))


MARK = (
    (2.2, [".......d.......", ".......d.......", "......ddd......", ".....ddcdd.....", "..dddccccddd...", "dddddcccccddddd", "..dddccccddd...", ".....ddcdd.....", "......ddd......",
           ".......d.......", ".......d......."]),
    (1.4, ["....d....", "....d....", "..ddcdd..", "dddcccddd", "..ddcdd..", "....d....", "....d...."]),
    (0, ["..d..", "ddcdd", "..d.."]),
)


def emblem(h, x, y, part, colour, lit=0):
    """The wing's own mark: the star of the chart's compass rose in slate, its heart in the aircraft's colour, with no ring and no field.
    Set down by hand for each size, flattened as the wing lies."""
    rows = next(rows for least, rows in MARK if h.k >= least)
    h.stamp(rows, (x, y), {"d": ("slate", 2 + lit), "c": colour}, space="plan", parts=(part,))


def chipped(h, points, parts, to=("ivory", 3)):
    """Paint worn off a leading edge: a few bare specks, never evenly spaced."""
    h.seam(points, to=to, parts=parts, only=("slate", "oxblood", "amber", "jade"), dash=(1, 6), start=2)
    h.seam(points, to=to, parts=parts, only=("slate", "oxblood", "amber", "jade"), dash=(2, 9), start=5)


def exhaust(h, x, y0, y1, half):
    """A nozzle: a bright lip where the light catches the ring, a burnt band where it joins the engine."""
    h.seam([(x - half, y1), (x + half, y1)], to=("steel", 4), parts=("nozzle",), dash=(3, 1))
    h.seam([(x - half, y0), (x + half, y0)], to=("oxblood", 2), parts=("band", "nozzle"))
    h.seam([(x - half, (y0 + y1) / 2), (x + half, (y0 + y1) / 2)], by=1, parts=("nozzle",), dash=(2, 2))


def kestrel_finish(h):
    ivory = dict(only=("ivory",))
    h.patch([(7.4, -6), (10.4, -7.2), (10.4, 9.6), (7.4, 10.8)], by=-1, parts=("wingR",), **ivory)
    h.patch([(8.2, 16.5), (11.6, 20.5), (11.6, 24.6), (8.2, 23.4)], by=-1, parts=("tailR",), **ivory)
    h.patch([(-5.2, 17.4), (-3.3, 17), (-3.3, 23.4), (-5.2, 23.6)], by=-1, parts=("tailL",), **ivory)
    for s in (1, -1):
        wing, tail = (f"wing{'R' if s > 0 else 'L'}",), (f"tail{'R' if s > 0 else 'L'}",)
        h.seam([(7.4 * s, 8.4), (11.2 * s, 8.4), (16.4 * s, 5.2)], parts=wing, dash=(8, 2), main=True, **ivory)
        h.seam([(11.2 * s, 8.4), (11.2 * s, 10.8)], parts=wing, **ivory)
        h.seam([(8 * s, -1.6), (14.8 * s, -4.6)], parts=wing, dash=(5, 3), start=3, **ivory)
        h.seam([(17.8 * s, 3), (22.6 * s, 8.6)], parts=wing, dash=(4, 2), only=("slate",))
        h.seam([(4.6 * s, 21.4), (11.2 * s, 23.4)], parts=tail, dash=(5, 2), **ivory)
        h.seam([(15.5 * s, -8), (15.5 * s, -3.4)], parts=wing, dash=(3, 1), **ivory)
        h.seam([(16.3 * s, -7.4), (16.3 * s, -5.4)], parts=wing, **ivory)
        h.seam([(3.6 * s, 1), (8 * s, 1)], parts=("intake",), **ivory)
        h.seam([(3.6 * s, -6), (8 * s, -6)], parts=("intake",), dash=(3, 2), **ivory)
        h.seam([(4.4 * s - .6, -9.6), (4.4 * s - .6, 9)], by=1, parts=("intake",), dash=(11, 2), only=("ivory",))
        chipped(h, [(17.4 * s, -10.2), (23.2 * s, 2.6)], wing)
        exhaust(h, 4.6 * s, 18, 24.2, 2.6)
        if h.big:
            h.seam([(12.6 * s, -2), (12.6 * s, 1.6), (9.6 * s, 2.4), (9.6 * s, -1)], parts=wing, dash=(6, 2), **ivory)
            h.seam([(9 * s, 9), (9 * s, 10.6)], parts=wing, **ivory)
            h.seam([(14 * s, 7), (14.6 * s, 8.4)], parts=wing, **ivory)
    for y, dash in ((-20.6, None), (1, (4, 1)), (9.6, (3, 2)), (16, None)):
        h.seam([(-3.4, y), (3.4, y)], parts=("body",), dash=dash, main=dash is None, **ivory)
    h.seam([(-1.9, -19.6), (-1.9, -8.6)], by=1, parts=("body",), **ivory)
    h.seam([(-1.9, -4.6), (-1.9, 12)], by=1, parts=("body",), dash=(9, 2), **ivory)
    emblem(h, -11.4, 2, "wingL", ("oxblood", 4), lit=1)
    emblem(h, 11.4, 2, "wingR", ("oxblood", 4))
    cockpit(h, (-.3, -14.2, 8.6), (-1.5, -17, 8.2))


def manta_finish(h):
    ivory = dict(only=("ivory",))
    h.patch([(16.2, -9.4), (18.2, -8.8), (18.2, 5), (16.2, 4)], by=-1, parts=("wingR",), **ivory)
    h.patch([(8.6, 3.6), (16.2, 3.6), (18.2, 5.6), (10, 5.6)], by=-1, parts=("wingR",), **ivory)
    h.patch([(-16, 3.6), (-8.4, 3.6), (-7.4, 5), (-15, 5)], by=-1, parts=("wingL",), **ivory)
    h.patch([(9.4, 16.6), (12.8, 20.4), (12.8, 23.6), (9.4, 22.6)], by=-1, parts=("tailR",), **ivory)
    h.patch([(2.7, -13), (4.6, -12), (4.6, 14), (2.7, 15)], by=-1, parts=("body",), **ivory)
    for s in (1, -1):
        wing, tail = (f"wing{'R' if s > 0 else 'L'}",), (f"tail{'R' if s > 0 else 'L'}",)
        h.seam([(7.4 * s, 11.4), (17.2 * s, 11.4), (21.4 * s, 13.4)], parts=wing, dash=(9, 2), main=True, **ivory)
        h.seam([(12.4 * s, 11.4), (12.4 * s, 16.6)], parts=wing, **ivory)
        h.seam([(17.2 * s, 11.4), (17.6 * s, 12.2)], parts=wing, **ivory)
        h.seam([(22.4 * s, 4), (25.8 * s, 8)], parts=wing, dash=(4, 2), only=("slate",))
        h.seam([(5.6 * s, 21.6), (13.6 * s, 22.6)], parts=tail, dash=(5, 2), **ivory)
        h.seam([(12.2 * s, -14.6), (12.2 * s, 2.4)], parts=("rack",), dash=(7, 2), only=("slate",))
        h.seam([(8.6 * s, -4), (15.8 * s, -4)], parts=("rack",), only=("slate",))
        if s < 0:
            h.seam([(-8.7, -15), (-8.7, 1.6)], by=1, parts=("rack",), dash=(12, 3), only=("slate",))
        h.seam([(9.6 * s, 6.4), (9.6 * s, 9.6)], parts=wing, dash=(2, 1), **ivory)
        chipped(h, [(22 * s, -5), (26.4 * s, -1)], wing)
        chipped(h, [(8.6 * s, -15.3), (15.8 * s, -15.3)], ("rack",), ("slate", 4))
        exhaust(h, 3.4 * s, 16.4, 22.6, 2.3)
        emblem(h, 16.2 * s, 7.6, wing[0], ("amber", 2), lit=1 if s < 0 else 0)
    for y, dash in ((-13, (5, 2)), (6, (6, 1)), (13.4, None)):
        h.seam([(-6.8, y), (6.8, y)], parts=("body",), dash=dash, main=dash is None, **ivory)
    h.seam([(-5.4, -11), (-5.4, 18)], by=1, parts=("body",), dash=(14, 3), **ivory)
    h.seam([(-1.4, -6), (-1.4, 14)], by=1, parts=("spine",), dash=(10, 2), **ivory)
    h.seam([(-2.6, 2), (2.6, 2)], parts=("spine",), **ivory)
    h.seam([(-2.6, 10), (2.6, 10)], parts=("spine",), dash=(3, 1), **ivory)
    cockpit(h, (-.3, -11, 9), (-1.5, -13.4, 8.6))


def wraith_finish(h):
    ivory = dict(only=("ivory",))
    h.patch([(3.2, 2.4), (5.4, .8), (5.4, 12.4), (3.2, 13)], by=-1, parts=("wingR",), **ivory)
    h.patch([(1, 18), (4.4, 20.4), (4.4, 25.6), (1, 26)], by=-1, parts=("tailR",), **ivory)
    for s in (1, -1):
        wing, tail = (f"wing{'R' if s > 0 else 'L'}",), (f"tail{'R' if s > 0 else 'L'}",)
        h.seam([(4 * s, 3.4), (16.6 * s, -6.4)], parts=wing, dash=(6, 3), main=True, **ivory)
        h.seam([(3 * s, 11.4), (9.2 * s, 10.6)], parts=wing, dash=(6, 2), **ivory)
        h.seam([(10.6 * s, 5), (16.4 * s, -.4)], parts=wing, dash=(5, 2), **ivory)
        h.seam([(6.2 * s, 10.9), (6.2 * s, 12.8)], parts=wing, **ivory)
        h.seam([(17.6 * s, -9), (21.6 * s, -6.2)], parts=wing, dash=(3, 2), only=("slate",))
        h.seam([(3 * s, 24.4), (10.6 * s, 26.8)], parts=tail, dash=(5, 2), **ivory)
        if s < 0:
            h.seam([(-1.6, -29), (-1.6, -15)], by=1, parts=("rail",), dash=(9, 3), only=("slate",))
        chipped(h, [(15.6 * s, -8.8), (23 * s, -11.8)], wing)
        emblem(h, 6.9 * s, 6.6, wing[0], ("jade", 2), lit=1 if s < 0 else 0)
    for y, dash in ((-13.4, None), (5.4, (4, 1)), (12, (3, 2)), (20.4, None)):
        h.seam([(-3.2, y), (3.2, y)], parts=("body",), dash=dash, main=dash is None, **ivory)
    h.seam([(-1.7, -10.4), (-1.7, -2)], by=1, parts=("body",), **ivory)
    h.seam([(-1.7, 4), (-1.7, 22)], by=1, parts=("body",), dash=(10, 2), **ivory)
    exhaust(h, 0, 27.4, 29.8, 2)
    cockpit(h, (-.2, -6.4, 9), (-1.3, -9.2, 8.6))


FINISH = dict(kestrel=kestrel_finish, manta=manta_finish, wraith=wraith_finish)


def finish(name, r, k, centre, heading, bank):
    """The hand's pass over a rendered airframe."""
    h = Hand(r, k, centre, heading, bank, LEAN)
    FINISH[name](h)
    h.edge()
    return r
