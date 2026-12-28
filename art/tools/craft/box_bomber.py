"""VULCAN box bomber: a fat glazed gondola slung between twin booms under a thick ivory wing with four soot-cowled
furnace engines, the booms bridged by a gun gallery. Built nose north (climbing) and nose south (diving); the mirrored one of orbit
also turns a little either way, for the dead hull that coasts with one engine venting."""
import numpy as np

from forge import Model, rect

from craft import navy, sky_ace, skyforge as sky

SIZE = (65, 55)
CENTRE = (32.5, 27.5)
INNER, OUTER = 11.0, 21.6
BARREL = [(-1, 0), (-.82, .62), (-.34, 1), (.34, 1), (.82, .62), (1, 0), (.62, -.45), (-.62, -.45)]
GALLERY_Y = 12
HEADING = 180
SKIN = "box_bomber"
ADRIFT = (-11, -22, -34, 11, 22, 34)


def model():
    m = Model()
    m.wing([(4, -6.8, 7.8, 3.0, 2.6), (21, -6.0, 6.4, 3.2, 2.0), (27.6, -5.0, 4.6, 3.4, 1.3), (31.0, -2.6, 1.8, 3.4, .5)],
           "enamel", "wing", crest=.34, base=3.8, gain=4.4)
    m.wing([(0, 18.6, 24.4, 4.0, 1.4), (13.6, 19.0, 24.0, 4.0, 1.1)], "enamel", "stab", crest=.45, base=3.5, gain=4.2)
    m.slab([(-12.4, 9.6), (12.4, 9.6), (12.4, 14.2), (-12.4, 14.2)], 2.2, 4.8, "enamel", "gallery", inset=.06, base=3.3, gain=4.2)
    for s in (1, -1):
        x = INNER * s
        m.loft([(-15.4, x, 2.6, 3.0, 4.0), (-11, x, 2.6, 3.4, 4.8), (-5, x, 2.6, 4.0, 5.4), (3, x, 3.0, 3.2, 4.2), (10, x, 3.2, 2.2, 3.0), (23.0, x, 3.4, 2.0, 2.6)],
               "enamel", "boom", profile=BARREL, base=3.5, gain=4.4)
        m.loft([(-19.6, x, 2.8, 3.0, 3.8), (-18.4, x, 2.7, 4.3, 5.2), (-15.0, x, 2.6, 4.0, 5.0)], "smoke", "cowl", profile=BARREL, base=2.0, gain=3.4)
        f = OUTER * s
        m.loft([(-13.0, f, 2.8, 2.5, 3.4), (-8, f, 2.8, 2.9, 4.0), (-3, f, 2.8, 3.2, 4.2), (6.4, f, 3.2, 1.8, 2.6)], "enamel", "outer", profile=BARREL, base=3.5, gain=4.4)
        m.loft([(-16.6, f, 3.0, 2.4, 3.2), (-15.4, f, 2.9, 3.6, 4.4), (-12.6, f, 2.8, 3.3, 4.2)], "smoke", "cowl", profile=BARREL, base=2.0, gain=3.4)
        m.fin(17.4, 25.0, x, 4.2, 5.0, "enamel", "fin", sweep=3.0, thick=1.8, mirror=False, base=3.4, gain=4)
    m.loft([(-21.6, 0, 2.0, 4.0, 4.4), (-15.6, 0, 1.8, 5.6, 6.8), (-9, 0, 1.6, 6.4, 8.0), (1, 0, 1.6, 6.0, 7.4), (8, 0, 2.4, 4.4, 5.2),
            (14.6, 0, 2.8, 2.8, 3.0)], "enamel", "gondola", profile=BARREL, base=3.6, gain=4.6)
    m.loft([(-27.0, 0, 2.0, 1.8, 2.0), (-25.0, 0, 2.0, 3.8, 4.0), (-21.2, 0, 2.2, 4.4, 4.8)], "smoke", "nose", profile=BARREL,
           base=1.6, gain=2.6, layer="canopy")

    m.paint(rect(23.8, -12, 26.8, 9), "smoke", "wingR", "wingL", shift=-1.4, mirror=True)
    m.paint(rect(-8, -16.4, 8, -14.6), "smoke", "gondola", shift=-1.0)
    m.paint(rect(8, 5.4, 14, 8.2), "smoke", "boom", shift=-1.2, mirror=True)
    m.paint(rect(8, 22.0, 14, 26), "smoke", "fin", shift=-1.0, mirror=True)
    m.paint([(13.6, 3.6), (23.4, 1.8), (23.4, 2.8), (13.6, 4.8)], "enamel", "wingR", "wingL", shift=-1.8, layer="hull", weight=1.7, mirror=True)
    return m


def spot(point, heading):
    return sky.project(point, heading, CENTRE)


def swung(x, y, turn):
    """A hand-placed pixel carried round the middle with the hull."""
    a, dx, dy = np.radians(turn), x + .5 - CENTRE[0], y + .5 - CENTRE[1]
    return int(np.floor(CENTRE[0] + dx * np.cos(a) - dy * np.sin(a))), int(np.floor(CENTRE[1] + dx * np.sin(a) + dy * np.cos(a)))


def seats(r, heading, turn=0):
    """Three ring mounts across the gallery: the lead carries the outer pair, wingmen the middle one."""
    sign = -1 if heading == 180 else 1
    cx, cy = int(CENTRE[0]), int(CENTRE[1])
    for x in (-7, 0, 7):
        at = swung(cx + x, cy + GALLERY_Y * sign, turn)
        sky.disc(r, at, 2.9, sky.lit("2", "2", "4", "5"), inner=1.7, only="solid")
        sky.disc(r, at, 1.7, sky.lit("1", "1", "b", "b"), only="solid")


GLAZING_UP = ["..4554...",
              ".5QQ4PO3.",
              "4PQP3OON2",
              "4PPO3ONN2",
              "333333322",
              ".4ON3Na2.",
              "..32221.."]
GLAZING_DOWN = [".4443332.",
                "4OO3NNaa1",
                "5PQP3ONa1",
                "333333221",
                ".PQ3ONa1.",
                "..O3Na1..",
                "...221..."]
BLISTER = [".5554.",
           "55ee43",
           "5eddc2",
           "4ddcb2",
           ".3221."]


def glazing(r, at, rows):
    """Ivory mullions over panes lit from inside."""
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            x, y = at[0] + dx, at[1] + dy
            if ch != "." and navy.solid(r, x, y):
                sky.paint(r, x, y, ch, "canopy" if ch.isdigit() else "glow")


def furnace(r, at):
    """Three slits of furnace light across a dark plate."""
    x, y = at
    sky.stamp(r, (x - 2, y - 2), ["1aaaa1", "aMOOMa", "1aaaa1", "aMOOMa", "1aaaa1"], only="solid")
    for dy in (-1, 1):
        for dx, k in ((-1, "O"), (0, "P"), (1, "O")):
            sky.paint(r, x + dx, y + dy, k, "glow")
        sky.paint(r, x - 2, y + dy, "a")
        sky.paint(r, x + 2, y + dy, "a")


def exhaust(r, at, heading):
    """A short tongue of furnace flame at the tail of a nacelle."""
    aft = 1 if heading == 0 else -1
    x, y = at
    for dx in (-1, 0, 1):
        sky.paint(r, x + dx, y, "a", "hull")
    sky.paint(r, x - 1, y + aft, "O", "glow")
    sky.paint(r, x, y + aft, "Q", "glow")
    sky.paint(r, x + 1, y + aft, "O", "glow")
    sky.paint(r, x, y + aft * 2, "O", "glow")


INTAKE = [".eddc.",
          "eaaaac",
          "daedac",
          "daddac",
          "caaaab",
          ".cbbb."]
INTAKE_SMALL = [".edd.",
                "eaaac",
                "daeac",
                "caaab",
                ".cbb."]


def details(r, heading, turn=0):
    cx, cy = int(CENTRE[0]), int(CENTRE[1])
    if heading == 0:
        x, y = swung(cx, cy - 23, turn)
        glazing(r, (x - 4, y - 3), GLAZING_UP)
    else:
        glazing(r, (cx - 4, cy + 18), GLAZING_DOWN)
        for s in (1, -1):
            x, y = spot((INNER * s, -19.6, 3.6), heading)
            sky.stamp(r, (x - 2, y - 3), INTAKE, only="solid")
            x, y = spot((OUTER * s, -16.6, 3.6), heading)
            sky.stamp(r, (x - 2, y - 2), INTAKE_SMALL, only="solid")
    for s in (1, -1):
        exhaust(r, spot((INNER * s, 4.6, 6.4), heading + turn), heading)
        exhaust(r, spot((OUTER * s, 6.0, 5.6), heading + turn), heading)
    furnace(r, spot((0, 5.2, 9.0), heading + turn))
    seats(r, heading, turn)


def panels(r, heading):
    """Aileron cuts, a hatch line and two rivet rows: the only busy places on the ivory."""
    for s in (1, -1):
        sky.run(r, spot((14.8 * s, 4.6, 5.0), heading), spot((23.0 * s, 3.2, 5.0), heading), "1")
        sky.run(r, spot((27.6 * s, -4.6, 4.8), heading), spot((27.6 * s, 2.6, 4.8), heading), "2")
        sky.rivets(r, spot((15.0 * s, -5.0, 5.4), heading), spot((18.8 * s, -4.8, 5.4), heading), pitch=2, light="5", dark="2")
    sky.run(r, spot((-3.6, -11.0, 9.0), heading), spot((3.6, -11.0, 9.0), heading), "2")
    hx, hy = spot((0, -4.0, 8.8), heading)
    sky.centred(r, (hx + 1, hy + 1), [".1111.", "111111", "111111", "111111", ".1111."], only="solid")
    sky.centred(r, (hx, hy), BLISTER, only="solid")
    for s in (1, -1):
        for x, y in ((INNER, -3.0), (OUTER, -1.0)):
            sky.run(r, spot(((x - 2.6) * s, y, 6.6), heading), spot(((x + 2.6) * s, y, 6.6), heading), "2")


def draw(heading, turn=0):
    r = sky.render(model(), SIZE, CENTRE, heading=heading + turn)
    panels(r, heading + turn)
    details(r, heading, turn)
    return r


def scars(r, heading, turn=0):
    sign = 1 if heading == 0 else -1
    cx, cy = int(CENTRE[0]), int(CENTRE[1])
    at = lambda x, y: swung(cx + x * sign, cy + y * sign, turn)
    for x, y, rows in ((18, -2, sky.HOLE), (-22, -6, sky.GASH), (-3, 4, sky.SPLIT), (9, 14, sky.SPLIT)):
        px, py = at(x, y)
        sky.breach(r, (px - 4, py - 3), rows)
    for x in range(-31, -26):
        for y in range(-5, 2):
            if x + y < -31:
                sky.paint(r, *at(x, y), "-")
    for x, y in ((31, -3), (30, -3), (31, -2), (10, 23), (11, 23), (12, 23)):
        sky.paint(r, *at(x, y), "-")


def fires(r, heading, k):
    sign = 1 if heading == 0 else -1
    cx, cy = int(CENTRE[0]), int(CENTRE[1])
    for n, (x, y, small) in enumerate(((19, -4, False), (-21, -8, True), (-2, 2, True))):
        px, py = cx + x * sign, cy + y * sign
        rows = (sky.LICKS if small else sky.FLAMES)[(k + n) % 3]
        sky.fire(r, (px - len(rows[0]) // 2, py - len(rows) // 2), rows)


def frames(heading=None):
    heading = HEADING if heading is None else heading
    level = draw(heading)
    out = [level]
    for k in range(3):
        r = sky.clone(level)
        scars(r, heading)
        fires(r, heading, k)
        out.append(r)
    if not SKIN.startswith("mirror"):
        return out
    for turn in ADRIFT:
        r = draw(heading, turn)
        scars(r, heading, turn)
        out.append(r)
    return [sky_ace.mirrored(r) for r in out]
