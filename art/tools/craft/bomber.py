"""PELICAN bomber, nose down the screen: a deep barrel hull with a glazed nose and dorsal gun, two great nacelles in a thick wing, twin tail."""
import forge
from forge import Model, SPINE, ngon, rect

from craft import navy

SIZE = (53, 53)
CENTRE = (26.5, 27)
HEADING = 180
BARREL = [(-1, 0), (-.82, .62), (-.34, 1), (.34, 1), (.82, .62), (1, 0), (.62, -.45), (-.62, -.45)]
NACELLE_X = 11.6
SLICES = {"gun_dorsal": (26, 30), "gun_nose": (26, 51), "nozzle_l": (14, 15), "nozzle_r": (38, 15),
          "lamp_l": (3, 23), "lamp_r": (49, 23), "seat_top": (25, 35), "seat_bow": (25, 45)}

GLAZING = ["554443321",
           "3cC2cN2n1",
           ".2cc2Nn1.",
           ".3322211.",
           "..c2Nn1..",
           "...221..."]
COCKPIT = [".44332.",
           "3cC2Nn1",
           "2cc2Nn1",
           "2cN1nn1",
           ".22111."]
TURRET = ["..55554..",
          ".5444443.",
          "544444432",
          "444444321",
          "43cC11321",
          "443333321",
          ".3222211.",
          "..11111.."]
INTAKE = [".455543.",
          "54000131",
          "41005311",
          ".4333221"]
INTAKE_SHADE = [".344432.",
                "43000121",
                "31004211",
                ".3222111"]


def model():
    m = Model()
    m.wing([(4, -10.4, 7.6, 2.6, 2.8), (NACELLE_X, -9.6, 6.6, 2.8, 2.4), (24.2, -6.0, 2.8, 3.9, .8)],
           "oxblood", "wing", crest=.32, base=3.5, gain=4.0)
    m.wing([(0, 13.8, 21.4, 3.2, 1.3), (13.4, 14.8, 20.8, 3.6, .9)], "oxblood", "stab", crest=.4, base=3.5, gain=3.8)
    m.loft([(-20.4, 0, 1.6, 3.2, 3.4), (-17, 0, 1.2, 5.0, 5.4), (-11, 0, 1.0, 5.7, 6.4), (-1, 0, 1.0, 5.6, 6.6), (8, 0, 1.6, 4.8, 5.4),
            (16, 0, 2.4, 3.6, 4.0), (21.6, 0, 3.0, 2.2, 2.4)], "oxblood", "body", profile=BARREL, base=3.5, gain=4.2)
    for s in (1, -1):
        x = NACELLE_X * s
        m.loft([(-13.6, x, 2.4, 3.6, 4.2), (-10.5, x, 2.2, 4.0, 5.0), (-2, x, 2.4, 3.8, 4.8), (4, x, 2.8, 2.8, 3.6), (9.4, x, 3.2, 1.7, 2.2)],
               "oxblood", "nacelle", profile=BARREL, base=3.3, gain=4.2)
        m.loft([(-15.6, x, 2.6, 3.4, 3.7), (-13.2, x, 2.4, 3.9, 4.5)], "steel", "cowl", profile=BARREL, base=3.6, gain=3.4)
        f = 13.6 * s
        m.loft([(11.6, f, 2.4, 1.1, 1.6), (13.6, f, 2.4, 2.4, 5.6), (19.4, f, 2.4, 2.6, 6.4), (22.6, f, 2.4, 1.9, 4.4), (24.0, f, 2.4, .7, 1.4)],
               "oxblood", "rudder", profile=BARREL, base=3.3, gain=4.0)
    m.loft([(-24.0, 0, 1.6, 1.4, 1.6), (-22.4, 0, 1.6, 3.0, 3.2), (-19.2, 0, 1.8, 3.8, 4.4)], "glass", "nose", profile=BARREL,
           base=2.0, gain=2.4, layer="canopy")
    m.loft([(-15.6, 0, 6.8, 1.8, 1.0), (-13.4, 0, 7.0, 2.8, 2.2), (-10.6, 0, 7.0, 2.2, 1.0)], "glass", "cabin", profile=SPINE,
           base=1.6, gain=2.6, layer="canopy", shadow=False, weight=1.4)
    m.slab(ngon(0, -1.2, 3.9, 10), 6.8, 10.2, "steel", "dorsal", inset=.34, base=3.6, gain=4)

    m.paint([(17.4, -13), (20.2, -13), (20.2, 9), (17.4, 9)], "ivory", "wingR", "wingL", shift=-.4, mirror=True)
    m.paint(rect(-8, -19.2, 8, -17.8), "ivory", "body", shift=-.3)
    m.paint(rect(-8, 8.4, 8, 10.8), "ivory", "body", shift=-.4)
    m.paint(rect(8, -11.6, 16, -10.0), "ivory", "nacelle", shift=-.4, mirror=True)
    m.paint(rect(9, 19.6, 18, 25), "ivory", "rudder", shift=-.4, mirror=True)
    m.paint(rect(8, -7.6, 16, -2.4), "steel", "nacelle", shift=-.4, mirror=True)
    m.paint([(14, 2.6), (23.4, -.2), (23.4, .8), (14, 3.8)], "oxblood", "wingR", "wingL", shift=-1.2, layer="hull", weight=1.6, mirror=True)
    return navy.deepen(m, .55)


def render():
    r = forge.render(model(), SIZE, forge.spin(heading=HEADING), centre=CENTRE)
    navy.tidy(r)
    navy.lift_edges(r)
    return r


def details(r):
    navy.stamp(r, (22, 43), GLAZING, layer="canopy")
    navy.stamp(r, (23, 34), COCKPIT, layer="canopy")
    navy.stamp(r, (22, 19), TURRET)
    navy.stamp(r, (30, 24), ["k", "k"], only="solid")
    navy.stamp(r, (24, 27), ["kkkkkk"], only="solid")
    for x, k in ((24, "4"), (28, "3")):
        navy.stamp(r, (x, 27), [k, k, k, k, "1"])
    navy.stamp(r, (11, 38), INTAKE)
    navy.stamp(r, (34, 38), INTAKE_SHADE)
    for x, glow in ((13, ".fH."), (36, ".Hf.")):
        navy.stamp(r, (x, 17), ["2332", "1111"], only="solid")
        navy.stamp(r, (x, 16), [glow], layer="glow")
        navy.stamp(r, (x + 1, 15), ["ee"], layer="glow")
    # exhaust soot on the wing, aileron cuts, nacelle seams
    navy.stamp(r, (14, 20), ["j", "j", "j"], only="solid")
    navy.stamp(r, (37, 20), ["k", "k", "k"], only="solid")
    for x in (11, 34):
        navy.stamp(r, (x, 31), ["jjjjjjjj"], only="solid")
    navy.stamp(r, (5, 24), ["mmmm"], only="solid")
    navy.stamp(r, (43, 24), ["jjjj"], only="solid")
    navy.stamp(r, (26, 49), ["4", "4", "2"], layer="guns")
    navy.paint(r, 3, 23, "Y", "glow")
    navy.paint(r, 49, 23, "f", "glow")
    for x, y, k in ((24, 13, "c"), (28, 13, "n"), (25, 9, "j"), (26, 9, "j"), (27, 9, "j")):
        navy.paint(r, x, y, k)


HOLE = ["..XxX.X.",
        ".Xx00xxX",
        "Xx0020x0X",
        "x0002000x",
        "Xx0200x0X",
        ".Xx0x0xX.",
        "..XxXxX.."]
SCORCH = ["X.XXX.",
          "XxxxXX",
          "xx0xxX",
          "XxxX.X",
          ".X.X.."]
CRACK = ["....n", "..Cn.", ".n..."]


def damage(r, k):
    navy.breach(r, (39, 22), HOLE)
    navy.breach(r, (12, 34), SCORCH)
    for x, y in ((11, 3), (12, 3), (11, 4), (12, 4), (11, 5), (13, 3), (11, 6), (44, 31), (45, 31), (46, 31), (45, 30), (47, 31), (46, 32), (45, 32)):
        navy.paint(r, x, y, "-")
    navy.breach(r, (11, 5), [".xx", "x0.", "x.."])
    navy.breach(r, (27, 14), ["XX.", "x0X", "Xx.", ".X."])
    navy.stamp(r, (24, 44), CRACK, layer="canopy", only="solid")
    navy.stamp(r, (41, 19), navy.FLAMES[k], layer="glow")
    navy.stamp(r, (13, 31), navy.LICKS[(k + 1) % 3], layer="glow")
    navy.stamp(r, (26, 12), navy.LICKS[(k + 2) % 3], layer="glow")


def frames():
    level = render()
    details(level)
    out = [level]
    for k in range(3):
        r = navy.clone(level)
        damage(r, k)
        out.append(r)
    return out
