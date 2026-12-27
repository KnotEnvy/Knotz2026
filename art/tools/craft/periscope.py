"""THE PERISCOPE of IRON MONSOON: a wet gunmetal submarine with hazard fins and tower and eyes painted on her bow, bow up the screen; the glass on its
mast, and the V of foam it draws while she runs beneath."""
import numpy as np

import forge
from forge import Model

from craft import navy, squadron as sq

INK = sq.Livery(
    [("gunmetal", 0, "0123456"), ("amber", 0, "kKoOP"), ("ivory", 0, "ghijkl"), ("oxblood", 0, "abcdef"), ("spume", 0, "uvwx"), ("fire", 1, "MSQRT"),
     ("smoke", 0, "zyYZ"), ("scarlet", 0, "qrstu")],
    {"gunmetal": (6, 2, 3), "amber": (4, 1, 2), "oxblood": (4, 1, 2)},
    ("gunmetal", "amber", "spume"),
    {"gunmetal": (1, 2, 3, 4, 5, 5, 6), "amber": (1, 2, 3, 3, 4), "oxblood": (1, 2, 3, 4, 5, 5)})
SIZE = (37, 91)
CENTRE = (18.5, 47.5)
ROUND = [(np.cos(a), np.sin(a)) for a in np.arange(12) * np.pi / 6 + np.pi / 12]
HULL = [(-37, .8, .8), (-35.4, 3.1, 2.8), (-31.5, 5.4, 4.4), (-25, 7.0, 5.5), (-12, 7.7, 6), (8, 7.4, 5.8), (19, 5.9, 5), (28, 3.6, 3.6), (35, 1.3, 1.6)]
TOWER = [(0, -13), (2.6, -11), (3.9, -5), (3.4, 2), (0, 8), (-3.4, 2), (-3.9, -5), (-2.6, -11)]
WATER = -1.0


def model():
    m = Model()
    m.loft([(y, 0, 0, w, h) for y, w, h in HULL], "gunmetal", "hull", profile=ROUND, base=2.7, gain=4.4)
    m.slab([(0, -31), (1.8, -28), (2.7, -18), (2.7, 14), (1.6, 25), (-1.6, 25), (-2.7, 14), (-2.7, -18), (-1.8, -28)], 3, 6.6, "gunmetal", "deck", base=3.8, gain=2.6)
    m.slab(TOWER, 5, 15, "amber", "tower", inset=.1, base=2.2, gain=3.4)
    m.wing([(5.4, -26.5, -18.5, .6, 1.1), (15.6, -21, -16, .2, .5)], "amber", "vane", base=2.4, gain=3)
    m.wing([(2.2, 25, 33, .2, 1.1), (13, 30, 35.6, 0, .5)], "amber", "tail", base=2.4, gain=3)
    m.fin(26, 34, 0, 2, 6.5, "amber", "rudder", sweep=3, thick=.9, mirror=False, base=2, gain=3)
    return m


def spot(point, turn, depth=0.0, lean=forge.LEAN):
    x, y, z = turn @ np.array(point, float)
    return int(np.floor(CENTRE[0] + x)), int(np.floor(CENTRE[1] + y * np.cos(lean) - (z - depth) * np.sin(lean))), z - depth


EYE = {-1: ["lll", "l00", "k00"], 1: ["lll", "00l", "00j"]}
SCREW = [["PP...oo", ".POPoo.", "...o...", ".PO.oo.", "PO...oK"], ["...P...", "...O...", "PPPOooK", "...o...", "...K..."]]


def pose(pitch=0.0, bank=0.0, depth=0.0, lean=forge.LEAN, screw=None, burnt=False):
    """She as she lies in the water, bow raised by -pitch and sunk by depth, cut at the water with foam along the cut."""
    turn = forge.spin(0, bank, pitch)
    r = forge.render(model(), SIZE, turn, lean=lean, centre=(CENTRE[0], CENTRE[1] + depth * np.sin(lean)))
    navy.tidy(r, 1)
    INK.edge(r)

    def on(x, y, z):
        return spot((x, y, z), turn, depth, lean)
    x, y, _ = on(0, -3, 15)
    INK.stamp(r, (x - 2, y - 6), [".000.", "01320", "01210", "PPPPO"], only="solid")
    INK.stamp(r, (x - 1, y + 1), ["000", ".o0", ".0.", ".0."], only="solid")
    for s in (-1, 1):
        x, y, _ = on(s * 4.0, -29.4, 3.4)
        INK.stamp(r, (x - 1, y - 1), EYE[s], only="solid")
        x, y, _ = on(s * 14.4, -18.6, .5)
        INK.stamp(r, (x - 1, y - 1), ["ll", "kk", "jj"], only="solid")
    x, y, _ = on(0, 15, 6.6)
    INK.stamp(r, (x - 6, y - 1), ["oOOOOoooKKKKK", "oOOOoooooKKKK", "00000000000000"[:13]], only="solid")
    x, y, _ = on(0, -21, 6.6)
    INK.stamp(r, (x - 1, y - 1), ["665", "531", "511", "222"], only="solid")
    for dx, dy in ((-5.6, -8), (-5.8, 3), (-5, 9)):
        x, y, _ = on(dx, dy, 2.4)
        INK.stamp(r, (x, y), ["12", "12"], only="solid")
    if screw is not None:
        x, y, _ = on(0, 36, 0)
        INK.stamp(r, (x - 3, y - 2), SCREW[screw % 2])
    if burnt:
        for px, py, pz, rows in BURNS:
            x, y, _ = on(px, py, pz)
            INK.stamp(r, (x - len(rows[0]) // 2, y - len(rows) // 2), rows, layer="damage", only="solid")
    drown(r, depth)
    return r


LUMPS = (2, 1, 3, 2, 1, 1, 3, 2, 0, 1, 2)
BURNS = [(-3, 9, 5, [".zy.", "zzMz", "zMSz", ".zzy", "..z."]), (3, -20, 5, ["zy.", "zMz", "zSzy", ".zz."])]


def drown(r, depth):
    """Take away what is under water and draw the foam where it goes in."""
    solid = r.ramp != ""
    under = solid & (r.height < depth + WATER)
    r.ramp[under] = r.layer[under] = ""
    if not depth:
        return
    h, w = solid.shape
    kept = r.ramp != ""
    rim = [(x, y) for y in range(1, h - 1) for x in range(1, w - 1) if under[y, x] and kept[y - 1:y + 2, x - 1:x + 2].any()]
    for x, y in rim:
        lump = LUMPS[(x * 3 + y * 5) % len(LUMPS)]
        if lump:
            INK.paint(r, x, y, "x" if lump > 1 else "w", "glow")
        for n, (dx, dy) in enumerate(((0, 1), (-1, 1), (1, 1), (-1, 0), (1, 0), (0, 2))):
            if n < lump * 2 - 1 and 0 <= y + dy < h and 0 <= x + dx < w and under[y + dy, x + dx] and not r.ramp[y + dy, x + dx]:
                INK.paint(r, x + dx, y + dy, "w" if n < 2 else "v", "glow")


def afloat():
    return [pose(1.1 * np.cos(a), 3.0 * np.sin(a)) for a in np.arange(6) * np.pi / 3]


def rising():
    return [pose(-17, 3, 13), pose(-17, 3, 8), pose(-13, 2, 4), pose(-6, 0, 1), pose(2, -1)]


LAMP = [[".q.", "qrq", ".q."], [".sts.", "stuts", "tuuut", "stuts", ".sts."]]


def alarm():
    """The lamp on her bridge, dark and flashing, before she goes under."""
    out = []
    for rows in LAMP:
        r = pose(3, 0, 0, screw=0)
        x, y, _ = spot((0, -7, 15), forge.spin(0, 0, 3))
        INK.centred(r, (x, y), rows, layer="glow")
        out.append(r)
    return out


def lifted(r):
    """Standing on end she turns her deck from the light; keep her clear of the dark water."""
    on = np.isin(r.ramp, ("gunmetal", "amber")) & (r.layer == "hull") & (r.level > 0)
    r.level[on] = np.minimum(r.level[on] + 1, np.where(r.ramp[on] == "amber", 4, 6))
    return r


def steep(k):
    """Her ends are seen more from the side the higher they stand."""
    return forge.LEAN + np.radians(24) * k


def diving():
    """Her bow goes under, the screw comes up turning, and her tail stands clear like a whale's before it follows."""
    over = [pose(5, 0, 1, steep(0), 0), pose(15, 1, 5, steep(.3), 1), pose(31, 2, 8, steep(.8), 0), pose(50, 3, 9, steep(1.3), 1)]
    return over + [lifted(pose(pitch, 5, d, steep(1.7))) for pitch, d in ((66, 4), (75, 4), (79, 13), (81, 23))]


def ending():
    """Her stern floods: she stands on end, hangs there, and slides under."""
    up = [pose(-8, 4, 1, steep(.1), burnt=True), pose(-20, 6, 3, steep(.3), burnt=True), pose(-36, 7, 5, steep(.6), burnt=True), pose(-52, 8, 6, steep(.85), burnt=True),
          pose(-66, 8, 6, steep(1), burnt=True), pose(-74, 7, 6, steep(1), burnt=True)]
    return [lifted(r) for r in up + [pose(-76, 6, d, steep(1), burnt=True) for d in (8, 14, 21, 28, 34)]]


MAST = (15, 27)
GLASS = [[".POOo..", "POOOok.", "O0l0Ook", "O000ook", ".OookK.", "..53..."],
         [".POOo..", "POOOok.", "PO0l0ok", "OO000kK", ".OookK.", "..53..."],
         [".POOo..", "POOOok.", "POO0l0k", "OOo000K", ".OookK.", "..53..."]]
POLE = [".53.", ".53.", ".53.", ".lj.", ".lj.", ".53.", ".42.", ".42."]
FOOT = [["..xx.xx..", "xxwwxxwx.", ".vww.wwvx"], [".xx..xxx.", "xwwxxwwwx", "vw.www.v."]]


def blank(size):
    w, h = size
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.zeros((h, w)), np.full((h, w), "", object))


def mast(look, tall=8, foam=0):
    """The glass on its pole, tall pixels of it out of the water, with a curl of foam where it cuts through."""
    r = blank(MAST)
    cx, cy = MAST[0] // 2, 22
    INK.stamp(r, (cx - 1, cy - tall), POLE[:tall])
    INK.stamp(r, (cx - 3, cy - tall - 6), GLASS[look])
    for y in range(cy, MAST[1]):
        r.ramp[y, :] = ""
    INK.stamp(r, (cx - 4, cy - 1), FOOT[foam])
    return r


def masts():
    return [mast(n, foam=f) for n in range(3) for f in range(2)] + [mast(1, 4, 0), mast(1, 0, 1)]


WAKE = (71, 61)
ROOT = (35, 6)
SPREAD, REACH, RUN = np.radians(27), 56, 11.0
WEIGHTS = (1.0, .4, .75, .55)


def wake(phase, reach=1.0):
    """The V: two torn crests that widen and go to pieces as they run back from the glass, each with wisps of foam left hanging behind it."""
    r = blank(WAKE)
    count = len(WEIGHTS)
    for side in (-1, 1):
        ax, ay = side * np.sin(SPREAD), np.cos(SPREAD)
        for k in range(-count, int(REACH * reach / RUN) + 1):
            weight, s = WEIGHTS[k % count], (k + .1 + phase * count) * RUN
            if not 3 < s < REACH * reach:
                continue
            long = int((3 + 12 * weight) * min(1, .3 + s / REACH))
            for d in range(long):
                x, y = ROOT[0] + s * ax - side * (1.5 + d * .22), ROOT[1] + s * ay + d
                key = "w" if d < long * .35 else "v" if d < long * .7 else "u"
                INK.paint(r, int(x), int(y), key)
                if d < long * .75:
                    INK.paint(r, int(x) - side, int(y), "v" if key == "w" else "u")
        for y in range(WAKE[1]):
            for x in range(WAKE[0]):
                qx, qy = x - ROOT[0], y - ROOT[1]
                s, out = qx * ax + qy * ay, (qx * ay - qy * ax) * side
                at = (s + out * .8) / RUN - phase * count
                t, f, weight = s / REACH, at % 1, WEIGHTS[int(np.floor(at)) % count]
                if not 0 <= t <= reach:
                    continue
                grown = min(1, .35 + t)
                curl = weight * f ** 1.5 * (1 if f < .84 else (1 - f) / .16)
                over, inner = .7 + (.4 + 4.0 * curl) * grown, .9 + 1.7 * grown * np.sin(np.pi * min(1, f + .15)) ** .5
                if not -inner <= out <= over or f < (t - .35) * .75 * (1.3 - weight):
                    continue
                depth, worn = over - out, t > .72
                INK.paint(r, x, y, ("w" if worn else "x") if depth < 1.3 + 1.6 * curl else ("v" if worn else "w") if depth < 3 + 1.5 * curl else "v")
    navy.trim(r)
    return r


def wakes():
    return [wake(k / 8) for k in range(8)] + [wake(.1, .3), wake(.35, .65)]


def waterline(r):
    """The lower-right lip of the hull, where the water lies against it."""
    solid = r.ramp != ""
    away = np.pad(solid, 1)
    return solid & ~(away[1:-1, 2:] & away[2:, 1:-1])


def jobs():
    import aseio
    from palette import ART

    def write(name, size, renders, times, tags, pivots, wet=False):
        masks = [("waterline", [np.where(waterline(r)[..., None], np.array((*forge.palette.rgb("spume", 2), 255), np.uint8), 0).astype(np.uint8) for r in renders])] if wet else []
        kinds = [k for k in ("hull", "damage", "glow") if any((r.layer == k).any() for r in renders)]
        aseio.write(ART / f"enemies/{name}.aseprite", size, masks + [(k, [r.image(k) for r in renders]) for k in kinds], times, tags, pivots, INK.colours)

    def hull():
        renders = afloat() + rising() + diving() + ending() + alarm()
        write("periscope", SIZE, renders, [220] * 6 + [90, 90, 90, 110, 160] + [80, 80, 80, 80, 90, 120, 90, 90] + [160, 170, 170, 160, 200, 620, 160, 150, 150, 150, 160] + [90, 90],
              [("level", 0, 5), ("rise", 6, 10), ("dive", 11, 18), ("end", 19, 29), ("alarm", 30, 31)],
              [("pivot", [(0, 18, 47)]), ("tower", [(0, *spot((0, -4, 12), np.eye(3))[:2])]), ("gun", [(0, *spot((0, 34, 0), np.eye(3))[:2])])], True)
    return {
        "periscope": hull,
        "periscope_mast": lambda: write("periscope_mast", MAST, masts(), [110] * 6 + [90] * 2, [("look", 0, 5), ("low", 6, 7)], [("pivot", [(0, MAST[0] // 2, 22)])]),
        "periscope_wake": lambda: write("periscope_wake", WAKE, wakes(), [70] * 8 + [90] * 2, [("run", 0, 7), ("grow", 8, 9)], [("pivot", [(0, *ROOT)])])}
