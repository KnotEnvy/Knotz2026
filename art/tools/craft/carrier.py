"""SEAHEN drone tender, nose down the screen: a fat flying wing whose bow splits into two horns round an open hangar well."""
import forge
from forge import Model, rect

from craft import navy

SIZE = (65, 55)
CENTRE = (32.5, 27)
HEADING = 180
HORN = [(-1, 0), (-.8, .66), (-.3, 1), (.3, 1), (.8, .66), (1, 0), (.62, -.45), (-.62, -.45)]


def model():
    m = Model()
    m.wing([(7, -15.5, 17.6, 2.4, 3.6), (15, -12.0, 10.4, 2.6, 3.0), (22.6, -6.8, 15.4, 3.1, 2.0), (29.6, -1.6, 10.4, 3.6, .9)],
           "oxblood", "wing", crest=.4, base=3.5, gain=4.0)
    m.loft([(-4, 0, 1.6, 9.0, 5.6), (8, 0, 1.8, 8.6, 5.4), (16, 0, 2.2, 6.6, 4.2), (22.4, 0, 2.6, 3.0, 2.2)],
           "oxblood", "spine", profile=HORN, base=3.5, gain=3.8)
    for s in (1, -1):
        m.loft([(-27.6, 9.4 * s, 2.4, 1.0, 1.4), (-24.6, 9.4 * s, 2.3, 2.7, 3.2), (-20, 9.4 * s, 2.0, 3.6, 4.8), (-10, 9.6 * s, 2.0, 4.0, 5.6), (2, 9.6 * s, 2.0, 3.6, 5.4)],
               "oxblood", "horn", profile=HORN, base=3.5, gain=4.2)
        m.loft([(8.5, 14.2 * s, 3.4, 2.6, 2.6), (15.6, 14.2 * s, 3.4, 2.3, 2.4)], "steel", "engine", profile=HORN, base=3.4, gain=3.2)
        m.fin(1.0, 9.8, 28.6 * s, 3.4, 5.0, "oxblood", "fin", sweep=2.6, thick=1.3, mirror=False, base=3.2, gain=3.4)

    m.paint(rect(-16, -20.4, 16, -18.4), "ivory", "hornR", "hornL", shift=-.3)
    m.paint([(21.2, -20), (24.2, -20), (24.2, 20), (21.2, 20)], "ivory", "wingR", "wingL", shift=-.4, mirror=True)
    m.paint([(7.4, -6.6), (20, -.6), (20, 1.8), (7.4, -4.2)], "steel", "wingR", "wingL", shift=-.6, mirror=True)
    m.paint([(16, 5.4), (28.6, 4.6), (28.6, 5.6), (16, 6.6)], "oxblood", "wingR", "wingL", shift=-1.2, layer="hull", weight=1.6, mirror=True)
    return navy.deepen(m, .55)


def render():
    r = forge.render(model(), SIZE, forge.spin(heading=HEADING), centre=CENTRE)
    navy.tidy(r)
    navy.lift_edges(r)
    return r


DRONE = [".w.....g.",
         ".oo.4.mm.",
         "poo343mmm",
         "ooo343mmm",
         ".oo454mm.",
         "..r343j..",
         "...232...",
         "....1...."]
BRIDGE = [".4444443.",
          "45555544 ",
          "4cc4N4n32",
          "333333322",
          ".2222221."]
CRADLE = ["..1111111..",
          ".100000001.",
          "10000000002",
          "10000000002",
          "10000000002",
          "10000000002",
          "10000000002",
          "10000000002",
          ".100000002.",
          "..2222222.."]
EXHAUST = ["2332", "1001"]
SLICES = {"gun_l": (22, 54), "gun_r": (42, 54), "nozzle_l": (20, 9), "nozzle_r": (44, 9),
          "well_l": (24, 21), "well_r": (40, 21), "lamp_l": (30, 3), "lamp_r": (34, 3)}


def well(r):
    """The open hangar: a lit lip, a sunken deck with guide rails, two drones waiting in it."""
    for y in range(18, 43):
        depth = y - 18
        for x in range(25, 40):
            k = "0" if depth < 3 or x == 39 else "1"
            navy.paint(r, x, y, k)
        navy.paint(r, 24, y, "4" if y < 29 else "3")
        navy.paint(r, 40, y, "2")
    for x in range(25, 40):
        navy.paint(r, x, 17, "4")
        navy.paint(r, x, 43, "3" if x < 33 else "2")
    for y in range(21, 43):
        for x in (27, 37):
            navy.paint(r, x, y, "3" if y % 6 else "4")
    for y in (30, 41):
        for x in range(28, 37):
            navy.paint(r, x, y, "2")
    for x in (29, 30, 34, 35):
        navy.paint(r, x, 41, "a" if x in (30, 34) else "A")
    for y in (21, 26, 31, 36, 41):
        for x in (24, 40):
            navy.paint(r, x, y, "y", "glow")
    for y in (20, 31):
        navy.stamp(r, (29, y + 1), ["..000..", ".00000.", "..000.."], only="solid")
        navy.stamp(r, (28, y), DRONE)
        navy.paint(r, 32, y + 4, "e", "glow")


def details(r):
    navy.stamp(r, (28, 7), BRIDGE)
    well(r)
    for x in (9, 45):
        navy.stamp(r, (x, 20), CRADLE, only="solid")
        navy.stamp(r, (x + 1, 21), DRONE)
        navy.paint(r, x + 5, 25, "e", "glow")
        for y in (23, 27):
            navy.stamp(r, (x - 1, y), ["44"], only="solid")
            navy.stamp(r, (x + 10, y), ["33"], only="solid")
    for x in (18, 43):
        navy.stamp(r, (x, 9), EXHAUST)
        navy.stamp(r, (x, 8), [".eH."], layer="glow")
    for x in (29, 33):
        navy.stamp(r, (x, 4), ["111"], only="solid")
        navy.stamp(r, (x, 3), [".e."], layer="glow")
    # panel cuts and hatches
    for x in (25, 36):
        navy.stamp(r, (x, 14), ["jjjj"], only="solid")
    navy.stamp(r, (27, 12), ["j", "j"], only="solid")
    navy.stamp(r, (37, 12), ["k", "k"], only="solid")
    navy.stamp(r, (21, 34), ["j", "j", "j", "j"], only="solid")
    navy.stamp(r, (43, 34), ["k", "k", "k", "k"], only="solid")
    for x in (22, 41):
        navy.stamp(r, (x, 52), ["43", "32", "11"], layer="guns")
    navy.paint(r, 4, 16, "Y", "glow")
    navy.paint(r, 60, 16, "f", "glow")


WRECKED = ["..1111111..",
           ".10x0X00x1.",
           "100X002000x",
           "0x00Xx00x02",
           "00X0200X002",
           "x002x00x002",
           "0X00X02000x",
           "10x0x00x0X2",
           ".10000X002.",
           "..222x222.."]
TORN = ["..XxXX..",
        ".Xx00xX.",
        "Xx0200xX",
        "x000200x",
        "Xx00x0xX",
        ".Xx0xXx.",
        "..XxX..."]
NOTCH = ["...----", "..-----", ".x-----", "x0-----", ".x0----", "..xx---"]


def damage(r, k):
    navy.stamp(r, (45, 20), WRECKED, layer="damage", only="solid")
    navy.breach(r, (13, 31), TORN)
    navy.breach(r, (33, 9), [".XX.", "Xx0X", "x02x", ".xX."])
    navy.stamp(r, (56, 15), NOTCH, layer="damage", only="solid")
    navy.breach(r, (29, 22), [".X0X...", "X000xX.", "x0200x0", ".x00X..", "..x...."])
    for y in (26, 36):
        navy.paint(r, 40, y, "0")
    navy.paint(r, 24, 21, "0")
    navy.paint(r, 59, 14, "-")
    navy.stamp(r, (48, 19), navy.FLAMES[k], layer="glow")
    navy.stamp(r, (15, 29), navy.FLAMES[(k + 1) % 3], layer="glow")
    navy.stamp(r, (30, 20), navy.LICKS[(k + 2) % 3], layer="glow")
    navy.stamp(r, (34, 6), navy.LICKS[k], layer="glow")


def frames():
    level = render()
    details(level)
    out = [level]
    for k in range(3):
        r = navy.clone(level)
        damage(r, k)
        out.append(r)
    return out
