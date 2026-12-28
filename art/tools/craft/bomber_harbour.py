"""ALBATROSS garrison bomber, nose down the screen: a flying boat, its two engines on a high wing, a float under each tip and one tall tail."""
from forge import Model, SPINE, ngon, rect

from craft import navy, squadron as sq

SIZE = (53, 53)
CENTRE = (26.5, 27)
INK = sq.HARBOUR
HEADING = 180
BOAT = [(-1, 0), (-.82, .62), (-.34, 1), (.34, 1), (.82, .62), (1, 0), (.5, -.6), (-.5, -.6)]
ENGINE_X, FLOAT_X = 10.8, 20.6
SLICES = {"gun_dorsal": (26, 22), "gun_nose": (26, 50), "nozzle_l": (15, 16), "nozzle_r": (37, 16),
          "lamp_l": (2, 26), "lamp_r": (50, 26), "seat_top": (27, 38), "seat_bow": (26, 45)}


def model():
    m = Model()
    m.loft([(-24.4, 0, .6, .9, 1.6), (-20.4, 0, -.4, 4.4, 4.8), (-11, 0, -1.0, 6.4, 6.0), (0, 0, -.8, 6.0, 6.0), (6, 0, .2, 4.6, 5.0),
            (14, 0, 2.0, 3.8, 4.2), (22, 0, 3.0, 2.4, 2.6)], "gunmetal", "hull", profile=BOAT, base=3.4, gain=4.2)
    m.wing([(3.0, -11.0, 3.4, 5.6, 2.0), (ENGINE_X, -11.0, 3.0, 5.8, 1.8), (25.2, -8.4, -1.0, 6.2, .8)], "gunmetal", "wing",
           crest=.32, base=3.4, gain=4.2)
    for s in (1, -1):
        m.loft([(-13.6, ENGINE_X * s, 4.0, 3.4, 3.8), (-4, ENGINE_X * s, 4.2, 3.6, 4.2), (6.4, ENGINE_X * s, 4.8, 1.6, 2.0)],
               "gunmetal", "nacelle", profile=BOAT, base=3.3, gain=4.2)
        m.loft([(-16.0, ENGINE_X * s, 4.2, 3.1, 3.4), (-13.4, ENGINE_X * s, 4.0, 3.7, 4.2)], "steel", "cowl", profile=BOAT, base=3.6, gain=3.4)
        m.loft([(-16.4, FLOAT_X * s, -.6, .9, 1.0), (-13.0, FLOAT_X * s, -1.2, 2.5, 2.8), (3.0, FLOAT_X * s, -1.2, 2.4, 2.8), (7.0, FLOAT_X * s, -.4, .9, 1.0)],
               "gunmetal", "float", profile=BOAT, base=3.2, gain=4.0)
    m.wing([(0, 13.0, 23.0, 5.4, 1.2), (12.8, 15.4, 22.4, 5.6, .7)], "gunmetal", "stab", crest=.4, base=3.4, gain=4.0)
    for x in (-12.8, 12.8):
        m.loft([(15.4, x, 4.4, .8, 1.6), (18.0, x, 4.0, 1.6, 3.6), (22.6, x, 4.2, 1.0, 2.4)], "gunmetal", "endplate", profile=BOAT, base=3.2, gain=4)
    m.fin(13.0, 23.0, 0, 6.0, 6.4, "gunmetal", "fin", sweep=3.4, thick=1.2, mirror=False, base=3.0, gain=3.4)
    m.loft([(-22.6, 0, 3.0, 2.0, 1.6), (-19.6, 0, 3.6, 3.0, 2.4)], "glass", "nose", profile=SPINE, base=2.0, gain=2.4, layer="canopy")
    m.loft([(-16.0, 0, 5.2, 2.0, 1.0), (-13.4, 0, 5.6, 2.8, 2.2), (-10.8, 0, 5.4, 2.4, 1.0)], "glass", "cabin", profile=SPINE,
           base=1.6, gain=2.6, layer="canopy", shadow=False, weight=1.4)
    m.slab(ngon(0, -1.0, 3.8, 10), 6.0, 9.4, "steel", "dorsal", inset=.3, base=3.4, gain=4)

    m.paint([(17.6, -14), (20.6, -14), (20.6, 8), (17.6, 8)], "ochre", "wingR", "wingL", shift=-.5, mirror=True)
    m.paint([(3.6, -12), (6.6, -12), (6.6, 6), (3.6, 6)], "oxblood", "wingR", "wingL", shift=-.1, mirror=True)
    m.paint(rect(ENGINE_X - 4.6, -9.6, ENGINE_X + 4.6, -7.4), "ochre", "nacelle", shift=-.3, mirror=True)
    m.paint([(-8, -16.8), (8, -16.8), (8, -15.4), (-8, -15.4)], "oxblood", "hull", shift=.2)
    m.paint([(-3, 9.6), (3, 9.6), (3, 12.0), (-3, 12.0)], "oxblood", "hull", shift=.2)
    m.paint(rect(FLOAT_X - 3, -13.2, FLOAT_X + 3, -10.8), "ochre", "float", shift=-.3, mirror=True)
    m.paint(rect(8.4, 14.4, 11.0, 24), "ochre", "stab", shift=-.5, mirror=True)
    m.paint(rect(5.8, -13, 26, 6), "gunmetal", "wingR", "wingL", shift=2, mirror=True)
    m.paint([(17.6, -14), (20.6, -14), (20.6, 8), (17.6, 8)], "ochre", "wingR", "wingL", shift=-.5, mirror=True)
    m.paint(rect(-14, 12, 14, 24), "gunmetal", "stab", shift=2)
    return m


def render():
    return sq.render(INK, model(), SIZE, CENTRE, heading=HEADING)


TURRET = ["...ee...",
          ".eeddcc.",
          "eeddcccb",
          "eddaaccb",
          "dccaaccb",
          "dccccbbb",
          ".ccbbbb.",
          "...bb..."]
MOUTH = [".eeee.",
         "eaaaac",
         "eaedac",
         "caaaac",
         ".cccc."]


def details(r):
    INK.stamp(r, (22, 18), TURRET, only="solid")
    for x in (24, 28):
        INK.stamp(r, (x, 24), ["e", "d", "c", "a"], only="solid")
    INK.paint(r, 24, 20, "H", "glow")
    for x in (13, 34):
        INK.stamp(r, (x, 39), MOUTH)
        INK.stamp(r, (x + 1, 46), ["ffff"], layer="hull", only="solid")
    for x, glow in ((14, ".PR."), (35, ".RP.")):
        INK.stamp(r, (x, 16), [glow], layer="glow", only="solid")
    for x, key in ((2, "O"), (50, "U")):
        if navy.solid(r, x, 26):
            INK.paint(r, x, 26, key, "glow")
    for x, y, k in ((8, 25, "1"), (9, 25, "1"), (10, 25, "1"), (42, 25, "1"), (43, 25, "1"), (44, 25, "1")):
        if navy.solid(r, x, y):
            INK.paint(r, x, y, k)


def damage(r, k):
    sq.breach(INK, r, (37, 22))
    sq.breach(INK, r, (11, 30), sq.GASH)
    sq.breach(INK, r, (24, 8), sq.SPLIT)
    for x, y in ((4, 24), (4, 25), (5, 24), (46, 31), (47, 31), (47, 30), (48, 31)):
        INK.paint(r, x, y, "-")
    sq.fire(INK, r, (38, 20), sq.FLAMES[k])
    sq.fire(INK, r, (12, 27), sq.LICKS[(k + 1) % 3])
    sq.fire(INK, r, (24, 5), sq.LICKS[(k + 2) % 3])


def frames():
    level = render()
    details(level)
    sq.glint(level)
    out = [level]
    for k in range(3):
        r = sq.clone(level)
        damage(r, k)
        out.append(r)
    return out
