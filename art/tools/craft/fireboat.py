"""THE FIREBOAT of STORM WALL: a scarlet harbour boat edged in cream with a round monitor platform for a stern, the brass twin monitor that
stands on it, the arch of water it throws, and the hose that thrashes loose when it is sunk."""
import numpy as np

import forge
from forge import Model, ngon, rect

from craft import gunboat, navy, squadron as sq

INK = sq.Livery(
    [("scarlet", 0, "01234"), ("ivory", 0, "ghijkl"), ("steel", 0, "abcdef"), ("ochre", 0, "qwxyz"), ("sodium", 0, "GHIJK"), ("fire", 1, "MOPQR"),
     ("smoke", 0, "sStu"), ("glass", 1, "UVW"), ("foam", 2, "X")],
    {"scarlet": (3, 1, 1), "ivory": (5, 2, 3), "steel": (5, 2, 3)},
    ("gunmetal", "ochre", "sodium", "foam", "scarlet"),
    {"ivory": (1, 2, 3, 4, 5, 5), "steel": (1, 3, 4, 5, 5, 5)})
SIZE = (31, 71)
CENTRE = (15.5, 36.5)
DECK = 4.0
SIDE = [(0, -30), (3.6, -26.4), (6.6, -20), (8.4, -11), (8.8, 0), (8.2, 9), (7.0, 13)]
STERN = 18.5
MONITOR = (0, STERN, DECK + 5)
turns = gunboat.turns


def ring(scale=1.0, bow=0.0):
    side = [(x * scale, y) for x, y in SIDE]
    side[0] = (0, SIDE[0][1] + bow)
    return np.array(side + [(-x, y) for x, y in side[:0:-1]])


def model():
    m = Model()
    low, high = ring(.94, 1.2), ring()
    n = len(low)
    for i in range(n):
        j = (i + 1) % n
        m.face([(*low[i], -2), (*low[j], -2), (*high[j], DECK), (*high[i], DECK)], "scarlet", "side", base=1.2, gain=3)
    m.slab(ngon(0, STERN, 10.6, 14), -2, DECK + .2, "scarlet", "side", inset=-.04, base=1.4, gain=3)
    half = n // 2 + 1
    for i in range(1, half):
        a, b = high[i - 1], high[i]
        m.face([(a[0], a[1], DECK), (b[0], b[1], DECK), (-b[0], b[1], DECK), (-a[0], a[1], DECK)], "scarlet", "deck", base=2.1, gain=2)
    m.slab(ngon(0, STERN, 8.6, 14), DECK, DECK + 1.6, "ivory", "round", base=3.6, gain=2.4, inset=.04)
    m.paint(ngon(0, STERN, 6.6, 14), "steel", "round", level=1)
    m.paint(ngon(0, STERN, 5.4, 12), "steel", "round", level=2)
    m.slab([(-4.4, -10), (4.4, -10), (6.0, -6), (6.0, 5), (-6.0, 5), (-6.0, -6)], DECK, DECK + 6, "ivory", "house", inset=.04, base=3.5, gain=3.2)
    m.slab([(-3.6, -10.4), (3.6, -10.4), (5.4, -7), (5.4, -.6), (-5.4, -.6), (-5.4, -7)], DECK + 6, DECK + 11, "ivory", "bridge", inset=.03, base=3.6, gain=3.2)
    m.slab([(-4.2, -11), (4.2, -11), (6.0, -7), (6.0, .4), (-6.0, .4), (-6.0, -7)], DECK + 11, DECK + 12.2, "ivory", "roof", inset=.04, base=4, gain=2.4)
    return m


COIL = ["..kllk..", ".kjiijk.", "ljhkkhjk", "kikghkih", "kijhgjih", "jhijjihg", ".jhiihg.", "..hhgg.."]
BARS = {-1: "232", 1: "121"}


def spot(x, y, z=DECK, turn=None):
    p = (np.eye(3) if turn is None else turn) @ np.array((x, y, z), float)
    return int(np.floor(CENTRE[0] + p[0])), int(np.floor(CENTRE[1] + p[1] * np.cos(forge.LEAN) - p[2] * np.sin(forge.LEAN)))


def gunwale(r):
    """The cream strake that draws her outline on dark water."""
    h, w = r.ramp.shape
    inner = lambda x, y: navy.solid(r, x, y) and r.part[y, x] == "deck"
    rail = [(x, y) for y in range(h) for x in range(w) if inner(x, y) and not all(inner(x + dx, y + dy) or (navy.solid(r, x + dx, y + dy) and r.part[y + dy, x + dx] not in ("side",))
                                                                                for dx, dy in ((1, 0), (-1, 0), (0, -1)))]
    for x, y in rail:
        INK.paint(r, x, y, "l" if x < CENTRE[0] - 1 else "j")


def finish(r, turn):
    navy.tidy(r, 1)
    navy.trim(r)
    INK.edge(r)
    gunwale(r)
    x, y = spot(0, -18.4, turn=turn)
    INK.stamp(r, (x - 3, y - 4), COIL, only="solid")
    x, y = spot(0, -4.6, DECK + 12.2, turn)
    INK.stamp(r, (x - 5, y + 2), ["33322222221"[:11], "22222221111"[:11]], only="solid")
    INK.stamp(r, (x - 1, y - 3), ["def", "cde", "bcd"], only="solid")
    x, y = spot(0, .6, DECK + 8.6, turn)
    INK.stamp(r, (x - 5, y), ["aJJaJKJaJJa", "aIIaIJIaIIa"], layer="glow", only="solid")
    for s in (-1, 1):
        x, y = spot(s * 6.6, 8.6, turn=turn)
        INK.stamp(r, (x - 1, y - 1), ["yz", "wx"], only="solid")
    x, y = spot(0, 8.0, turn=turn)
    INK.stamp(r, (x - 3, y), ["kljjjih"], only="solid")
    return r


def boats():
    return [finish(forge.render(model(), SIZE, turn, centre=CENTRE), turn) for turn in [forge.spin(0, 1.6 * a, .8 * b) for a, b in gunboat.ROCK]]


KIT = (27, 25)
SPLAY, SWING = 54, 17


def blank(size):
    w, h = size
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.zeros((h, w)), np.full((h, w), "", object))


def nozzle(side, lean):
    """Where a barrel ends, from the monitor's pivot: side -1 port or 1 starboard, lean -2 to 2 towards starboard."""
    a = np.radians(SPLAY + side * lean * SWING)
    return side * np.sin(a) * 8.5, np.cos(a) * 8.5 * .9


def monitor(lean, low=False):
    """Twin brass barrels on a drum, turned after you; low, they hang and drip."""
    r = blank(KIT)
    cx, cy = KIT[0] // 2, KIT[1] // 2
    INK.disc(r, (cx, cy + 1), 4.4, lambda t, d: "a")
    INK.disc(r, (cx, cy), 4.2, lambda t, d: "e" if t > .4 else "d" if t > -.3 else "b")
    for side in (-1, 1):
        nx, ny = (side * 4.4, 8.4) if low else nozzle(side, lean)
        x0, y0 = side * 1.6, 1
        for dx, dy, key in ((1, 1, "q"), (0, 1, "x"), (1, 0, "w"), (0, 0, "y")):
            for x, y in navy.line((round(cx + x0), cy + y0), (round(cx + nx), round(cy + ny))):
                INK.paint(r, x + dx, y + dy, key)
        x, y = round(cx + nx), round(cy + ny)
        INK.stamp(r, (x, y), ["zz", "zy"])
    INK.stamp(r, (cx - 2, cy - 3), [".zzy.", "zzyyx", "zyyxw", "yyxxw", ".xww."])
    INK.stamp(r, (cx, cy - 1), ["q"])
    return r


def monitors():
    return [monitor(k) for k in (-2, -1, 0, 1, 2)] + [monitor(0, True)]


REACH = (12, 29, 46, 63, 80)
DROP, BEND = 36, 2
JET = (91, 61)
ROOT = (4, 12)
LOBES, STRIDE = (1.0, .45, .8, .3), 11.0


def path(n, side):
    """A jet's middle line in pixels from the monitor's pivot, thickly sampled; the simulation keeps the same curve."""
    lean = (n - 2) * side
    nx, ny = nozzle(side, lean)
    x0, x1 = abs(nx), max(REACH[n], abs(nx) + 5)
    u = np.linspace(0, 1, 900)
    x, y = x0 + (x1 - x0) * u, ny + (DROP) * u ** BEND
    run = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]
    even = np.linspace(0, run[-1], 600)
    return np.interp(even, run, x), np.interp(even, run, y), even


def jet(n, side, phase=0.0, start=0.0, stop=1.0):
    """One side of the arch: a thick rope of water, lit along its upper edge, whose heavy lobes run out from the nozzle and hang from it.
    phase runs 0 to 1 while four lobes of unequal weight pass."""
    r = blank(JET)
    px, py, run = path(n, side)
    length = run[-1]
    dx, dy = np.gradient(px), np.gradient(py)
    long = np.hypot(dx, dy)
    dx, dy = dx / long, dy / long
    count = len(LOBES)
    for y in range(JET[1]):
        for x in range(JET[0]):
            qx, qy = x - ROOT[0], y - ROOT[1]
            near = (px - qx) ** 2 + (py - qy) ** 2
            k = int(near.argmin())
            s, t = run[k], run[k] / length
            if near[k] > 196 or (k in (0, len(px) - 1) and near[k] > 16) or not start <= t <= stop:
                continue
            across = (qx - px[k]) * -dy[k] + (qy - py[k]) * dx[k]
            swell = min(1.0, .4 + t * 1.2)
            at = s / STRIDE - phase * count - max(0, across) * .07
            weight = LOBES[int(np.floor(at)) % count]
            hang = weight * np.sin(np.pi * (at % 1)) ** .7
            over, under = 2.8 * swell + .5, (2.8 + 4.0 * hang) * swell + .9
            if not -over <= across <= under:
                continue
            if t > .82 and (at % 1) > 1.28 - (t - .82) * 2.6 - max(0, across) * .06:
                continue
            left = under - across
            key = "X" if across < -over + 1.6 + hang * .7 else "U" if left < 1.0 else "V" if left < 2.2 + 1.2 * hang * swell else "W"
            INK.paint(r, x, y, key)
    navy.trim(r)
    return r


def both(a, b):
    """Two stretches of one jet in a frame."""
    on = b.ramp != ""
    for name in ("ramp", "level", "layer"):
        getattr(a, name)[on] = getattr(b, name)[on]
    return a


def jets():
    """For each reach: eight of the running jet, two of it reaching out, four of the tank running dry in coughs."""
    out = []
    for n in range(5):
        out += [jet(n, 1, p / 8) for p in range(8)]
        out += [jet(n, 1, .2, stop=.34), jet(n, 1, .5, stop=.72)]
        out += [jet(n, 1, .2, start=.3), both(jet(n, 1, .4, start=.56), jet(n, 1, .1, stop=.16)), jet(n, 1, .6, start=.84), jet(n, 1, .3, stop=.11)]
    return out


FEET = [["......X....X.....", "..X..XW...XW..X..", ".XW.XXWX.XWWXXW..", ".XWXWWWWXWWVWWWX.", "XWWVWVVWWWVVWVWWX", ".VV.VVUVVVUVV.VV.", "..U...UU..U...U.."],
        [".....X....X......", ".X..XWX..XW....X.", ".WX.WWWXXWWX.XWX.", "XWWXWVWWWWVWXWWW.", ".VWVVUVWVVUVWVVWX", "..V.UU.VVU..V.VV.", "....U...U......U."],
        ["...X......X..X...", "..XW.X...XW..WX..", ".XWWXWX.XWWXXWW..", "XWVWWWWXWWVWWWVX.", ".VVWVVWWVVVWVVWWX", ".U.VV.UVVU.VV.V..", "...U....U...U...."],
        ["....X...X.....X..", "X..XW..XWX...XW..", "WXXWWX.WWWX.XWWX.", ".WVWWWXWVWWXWVWWX", "XVVVWVWWVUVVVVVW.", ".V.UVU.VV.U.V.V..", ".....U...U...U..."]]



STEAM = [["...XX..", "XX.XXX.", ".XXWWX.", "XXWWVW.", "..VWV.V"],
         ["....XXX...", ".XX.XXXX..", "XXXXXWWXX.", "XWWXWWWVW.", ".VWWWVVWWX", "..VWWWWWV.", "....VV.VV."],
         ["...XX...XX.", ".XXWWX.XWWX", "XXW..WXWVW.", "XWV...VWV..", ".VW.XX..V..", "..VXWWX..WX", "...VWWV.VWV", "....VV....."],
         ["..X......X.", ".XV.....XV.", "XV.......V.", "...........", "V....X.....", "....XWV...X", ".....V...V."]]


def stamped(sheets):
    out = []
    for rows in sheets:
        r = blank(KIT)
        INK.stamp(r, (KIT[0] // 2 - len(rows[0]) // 2, KIT[1] // 2 - len(rows) // 2), rows)
        out.append(r)
    return out


BURNT = [(-4, 3, ["..sS..", ".SsSS.", "SsOPSs", "sSMOSS", "SssSs.", ".SS.S."]), (2, -13, [".Ss.", "SsOS", "SMsS", ".SSs"]), (-9, -14, ["S.", "sS", "SS", ".s"]),
         (-5, 9, ["..sssss..", ".sSsssSs.", "sssaaasSs", "SsaaaaasS", "ssaaMaass", "sSaaaaass", ".ssaaaSs.", "..sSsss.."])]


def wreck():
    """The main has burst: the platform is a hole, the house is scorched and she lies over."""
    r = finish(forge.render(model(), SIZE, forge.spin(-6, -8, -2), centre=CENTRE), forge.spin(-6, -8, -2))
    for x, y, rows in BURNT:
        INK.stamp(r, (17 + x, 38 + y), rows, layer="damage", only="solid")
    for y, x in zip(*np.nonzero((r.layer == "glow") & (r.ramp == "sodium"))):
        INK.paint(r, x, y, "s", "damage")
    return r


HOSE = (57, 45)
WHIPS = 10


def hose(k):
    """The main thrashing loose from the hole it tore, water flying from its end."""
    r = blank(HOSE)
    a = k * 2 * np.pi / WHIPS
    x, y = HOSE[0] / 2, 9.0
    turn = np.pi / 2 + .75 * np.sin(a)
    run = []
    for n in range(31):
        way = turn + 1.35 * np.sin(n * .26 - a) * min(1, n / 8)
        x, y = x + np.cos(way) * .95, y + np.sin(way) * .8
        run.append((int(x), int(y)))
    ahead, wide = np.array([np.cos(way), np.sin(way) * .9]), np.array([-np.sin(way), np.cos(way) * .9])
    for reach in np.arange(1, 17, .5):
        half = 1.2 + reach * .19
        for w in np.arange(-half, half + .1, .5):
            if reach > 13 + 2 * np.cos(w * 1.6 + k):
                continue
            qx, qy = np.array([x, y]) + ahead * reach + wide * w + [0, reach * reach * .016]
            INK.paint(r, int(qx), int(qy), "X" if w < -half * .3 or reach < 3 else "W" if w < half * .45 else "V")
    for dx, dy, key in ((2, 2, "a"), (1, 2, "h"), (2, 1, "h"), (0, 2, "i"), (2, 0, "i"), (1, 1, "j"), (0, 1, "k"), (1, 0, "k"), (0, 0, "l")):
        for n, (hx, hy) in enumerate(run):
            INK.paint(r, hx - 1 + dx, hy - 1 + dy, key)
    hx, hy = run[-1]
    INK.stamp(r, (hx - 1, hy - 1), ["zzy", "zyx", "yxw"])
    return r


def hoses():
    return [hose(k) for k in range(WHIPS)]


def waterline(r):
    wet = np.zeros(r.ramp.shape, bool)
    for y, x in zip(*np.nonzero((r.ramp != "") & (r.part == "side"))):
        wet[y, x] = any(not navy.solid(r, x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    return wet


def jobs():
    import aseio
    from palette import ART

    def write(name, size, renders, times, tags, pivots, wet=False):
        masks = [("waterline", [np.where(waterline(r)[..., None], np.array((*forge.palette.rgb("foam", 1), 255), np.uint8), 0).astype(np.uint8) for r in renders])] if wet else []
        kinds = [k for k in ("hull", "damage", "glow") if any((r.layer == k).any() for r in renders)]
        aseio.write(ART / f"enemies/{name}.aseprite", size, masks + [(k, [r.image(k) for r in renders]) for k in kinds], times, tags, pivots, INK.colours)

    mount = spot(*MONITOR)
    lanes = [(f"{name}{n}", n * 14 + a, n * 14 + b) for n in range(5) for name, a, b in (("run", 0, 7), ("rise", 8, 9), ("dry", 10, 13))]
    return {
        "fireboat_harbour": lambda: write("fireboat_harbour", SIZE, boats() + [wreck()], [240] * 6 + [200], [("level", 0, 5), ("wreck", 6, 6)],
                                          [("pivot", [(0, 15, 36)]), ("monitor", [(0, *mount)]), ("gun", [(0, *spot(0, -7, DECK + 12))])], True),
        "monitor_harbour": lambda: write("monitor_harbour", KIT, monitors() + stamped(FEET) + stamped(STEAM), [100] * 6 + [70] * 4 + [60, 80, 90, 90],
                                         [("aim", 0, 4), ("low", 5, 5), ("foot", 6, 9), ("steam", 10, 13)],
                                         [("pivot", [(0, KIT[0] // 2, KIT[1] // 2)])]),
        "jet_harbour": lambda: write("jet_harbour", JET, jets(), ([45] * 8 + [90, 90] + [90, 110, 90, 130]) * 5, lanes,
                                     [("pivot", [(0, *ROOT)]), ("end", [(n * 14 + k, ROOT[0] + int(path(n, 1)[0][-1]), ROOT[1] + int(path(n, 1)[1][-1])) for n in range(5) for k in (0,)])]),
        "hose_harbour": lambda: write("hose_harbour", HOSE, hoses(), [50] * WHIPS, [("whip", 0, WHIPS - 1)], [("pivot", [(0, HOSE[0] // 2, 9)])])}
