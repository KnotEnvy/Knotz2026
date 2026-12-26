"""What years at sea put on LEVIATHAN's decks: planking, paint, gear and the people who work it."""
import numpy as np

from craft import leviathan as L
from craft import monsoon, navy, ship

monsoon.KEY.update({
    "A": ("timber", 0), "B": ("timber", 1), "D": ("timber", 2), "E": ("timber", 3), "F": ("timber", 4),
    "h": ("rust", 1), "j": ("rust", 2), "l": ("rust", 3),
    "m": ("redlead", 1), "s": ("redlead", 2), "y": ("redlead", 3),
    "I": ("copper", 2), "J": ("copper", 3), "K": ("copper", 4),
    "G": ("weed", 1), "H": ("weed", 2),
})

KIT = {
    "boat": [".55.", "5tt3", "5gg2", "5tg2", "5gu2", "5tg2", "5gg2", "5tu2", "5gg2", "4gu2", "4uu2", "4ui2", ".21."],
    "whaler": [".55.", "5DD3", "5BB2", "5DD2", "5BB2", "5DD2", "5BB2", "4DD2", "4BB2", ".21."],
    "winch": ["555553", "4z6z62", "4z5z52", "433332", "21..21"],
    "reel": [".555.", "5zZz3", "4ZzZ2", "4zZz2", ".221."],
    "vent": [".55.", "5542", "4321", ".21."],
    "cowl": [".55.", "5002", "4001", ".21."],
    "lockers": ["54.54.54", "31.31.31"],
    "locker": ["554", "431", "211"],
    "rafts": [".tttt.", "tu00ut", "tu00ug", "gu00ug", ".gggg."],
    "skylight": ["5555553", "4nNnNn2", "4NnNnN2", "3222221"],
    "hatch": ["55553", "54442", "54o42", "54442", "32221"],
    "ring": [".S.", "S.R", ".r."],
    "hose": ["RS", "rR"],
    "torpedoes": ["S5.S5.S5", "64.64.64", "64.64.64", "64.64.64", "64.64.64", "64.64.64", "64.64.64", "64.64.64", "53.53.53", "42.42.42", "31.31.31", "2..2..2."],
    "insulators": ["e.e.e", "5.5.5", "4.4.4", "2.2.2"],
    "capstan": [".555.", "56443", "54332", "43322", ".221."],
    "ladder": ["5555555", "4.4.4.4", "4.4.4.4", "2222222"],
    "pontoon": ["EEEEE", "DBDBD", "DDDDD", "DBDBD", "DDDDD", "DBDBD", "DDDDD", "DBDBD", "BBBBB", "AAAAA"],
    "drums": ["54.54", "31.31", ".....", "54.54", "31.31"],
    "paravane": [".5.", "464", "453", "r4r", ".3.", ".2."],
    "launch": ["..55..", ".5tt3.", "5tggt2", "5twwt2", "5gNNg2", "5gnng2", "5twwt2", "5tggt2", "5DBDB2", "5BDBD2", "5DBDB2", "4BDBD2", "4tggt2", "4guug2", ".4uu2.", "..21.."],
    "cradle": ["3....3"],
    "siren": ["56", "4o"],
    "grille": ["55553", "40402", "40402", "32221"],
    "searchlight": [".555.", "5wWw2", "5WWw2", "4www2", ".221."],
    "capacitor": [".555.", "54d43", "5dbd2", "43d32", ".221."],
    "pylon": [".d.", "565", "343", "121"],
}
DIGITS = {"0": ["ttt", "t.t", "t.t", "t.t", "ttt"], "1": [".t.", "tt.", ".t.", ".t.", "ttt"], "2": ["ttt", "..t", "ttt", "t..", "ttt"], "3": ["ttt", "..t", ".tt", "..t", "ttt"],
          "4": ["t.t", "t.t", "ttt", "..t", "..t"], "5": ["ttt", "t..", "ttt", "..t", "ttt"], "6": ["ttt", "t..", "ttt", "t.t", "ttt"], "7": ["ttt", "..t", ".t.", ".t.", ".t."],
          "8": ["ttt", "t.t", "ttt", "t.t", "ttt"], "9": ["ttt", "t.t", "ttt", "..t", "ttt"]}
NUMBER = ["ttttt..t.....t", "..t....t.....t", "..t....t.....t", "..t.....t...t.", "..t.....t...t.", "..t.....t...t.", "..t......t.t..", "..t......t.t..", "ttttt.....t..."]
PLANE = L.FLOATPLANE
WRECK = ["....2..1....x.......", "...x52.....1x2......", "..xO4x2xzzx4x.2Ok...", "..ko.xzxxzzxzx.ox...", "....xztxzxxxztzx....", "....xtxxzoOxxttx....", "....gxgxxOkxgxgg....",
         ".....uxgxxxgxuu.....", "........xtxg........", "........gxtx........", ".......wgxxgx.......", ".......txOOxt.......", "........uxou........"]


def deck(r, px, py):
    return navy.solid(r, px, py) and r.part[py, px] == "deck" and r.layer[py, px] == "deck"


def thing(r, x, s, lines, lift=2, layer="super"):
    """A stamp whose middle is seen at (x, s), and the shadow it throws down and to the right."""
    if isinstance(lines, str):
        lines = KIT[lines]
    w, h = len(lines[0]), len(lines)
    px, py = L.P(x - w // 2, s + h // 2)
    body = {(px + dx, py + dy) for dy, row in enumerate(lines) for dx, ch in enumerate(row) if ch != "."}
    dark = set()
    for bx, by in body:
        for d in range(1, lift + 1):
            dark.add((bx + d, by + d))
    for qx, qy in dark - body:
        if navy.solid(r, qx, qy) and r.layer[qy, qx] not in ("glow", "markings"):
            monsoon.shade(r, qx, qy, -1, 0 if r.ramp[qy, qx] == "timber" else 1)
    monsoon.stamp(r, (px, py), lines, layer)


def painted(r, x, s, lines, worn=5):
    """Paint on the deck itself, rubbed away where boots and sea have been at it."""
    px, py = L.P(x, s)
    for dy, row in enumerate(lines):
        for dx, ch in enumerate(row):
            if ch != "." and deck(r, px + dx, py + dy) and (dx * 3 + dy * 7 + px) % worn:
                monsoon.paint(r, px + dx, py + dy, ch, "markings")


def crew(r, x, s, cap="W"):
    px, py = L.P(x, s)
    if navy.solid(r, px, py) and navy.solid(r, px, py + 1):
        if navy.solid(r, px + 1, py + 1) and r.layer[py + 1, px + 1] != "glow":
            monsoon.shade(r, px + 1, py + 1, -1, 0)
        monsoon.paint(r, px, py, cap, "super")
        monsoon.paint(r, px, py + 1, "2", "super")


def planks(r, s0, s1, reach=79):
    """Teak laid fore and aft inside a steel waterway."""
    y0, y1 = L.P(0, s1)[1], L.P(0, s0)[1]
    area = np.zeros(r.ramp.shape, bool)
    for py in range(y0, y1 + 1):
        for px in range(L.MID - reach, L.MID + reach + 1):
            area[py, px] = deck(r, px, py) and r.ramp[py, px] == "gunmetal"
    inner = area.copy()
    for dy, dx in ((0, 3), (0, -3), (3, 0), (-3, 0), (2, 2), (-2, -2), (2, -2), (-2, 2)):
        inner &= np.roll(area, (dy, dx), (0, 1))
    for py, px in zip(*np.nonzero(area)):
        x, s = px - L.MID, L.TOP + L.LENGTH - py
        lit = r.level[py, px] - 3
        if not inner[py, px]:
            r.level[py, px] = max(1, min(5, 3 + lit))
            continue
        board = x // 5
        step = 2
        if (x % 5 == 0 and (s + board * 5) % 6) or (s + board * 11) % 37 == 0:
            step = 1
        r.ramp[py, px], r.level[py, px] = "timber", max(0, min(4, step + max(-2, min(1, lit))))


def ring(r, x, s, radius, key="O", gap=4):
    """A danger circle painted round a mounting."""
    px, py = L.P(x, s)
    for k in range(int(radius * 7)):
        a = k / (radius * 7) * 2 * np.pi
        qx, qy = int(round(px + np.cos(a) * radius)), int(round(py + np.sin(a) * radius))
        if deck(r, qx, qy) and k % gap < gap - 1 and r.ramp[qy, qx] != "":
            monsoon.paint(r, qx, qy, key if (k // gap) % 2 else "k", "markings")


def turret(r, hot):
    """The stern battery: a barbette ring let into the planking, an armoured house with a red recognition band, three long tubes trained aft."""
    bx, bs = L.BATTERY
    px, py = L.P(bx, bs + 2)
    for qy in range(py - 26, py + 27):
        for qx in range(px - 26, px + 27):
            d = np.hypot(qx - px, (qy - py) * 1.15)
            if deck(r, qx, qy) and 21.5 < d <= 24.5:
                monsoon.paint(r, qx, qy, "4" if d > 23.6 and qx + qy < px + py else "2" if d > 23.6 else "3", "deck")
            elif deck(r, qx, qy) and d <= 21.5 and r.ramp[qy, qx] == "timber":
                r.ramp[qy, qx], r.level[qy, qx] = "gunmetal", 2 if (qx + qy) % 7 else 3
    for x in (-11, 0, 11):
        for s in range(bs - 8, bs - 25, -1):
            for off, key in ((-1, "6"), (0, "4"), (1, "2")):
                L.put(r, x + off, s, key, "super")
            qx, qy = L.P(x + 3, s - 2)
            if navy.solid(r, qx, qy) and r.layer[qy, qx] != "glow":
                monsoon.shade(r, qx, qy, -1, 0)
        L.rows(r, x - 2, bs - 21, ["ttttt", "5tgt2"], "super")
        L.rows(r, x - 2, bs - 24, ["56442", ".301."], "super")
        L.rows(r, x - 3, bs - 6, ["ZZZzzxx", ".Zzzxx."], "super")
    for x in range(-18, 19):
        col = L.face(r, "battery_wall", x)
        for n, y in enumerate(col):
            monsoon.paint(r, L.MID + x, y, "1" if n else "2", "super")
    for x in range(-17, 18):
        L.put(r, x, bs + 4, "R" if x % 9 else "r", "markings")
        L.put(r, x, bs + 3, "r", "markings")
    for side in (-1, 1):
        L.rows(r, side * 21 - 1, bs + 9, ["553", "4n2", "321"], "super")
    L.rows(r, -4, bs + 11, ["5555555", "4nNnNn2", "3222221"], "super")
    thing(r, -11, bs + 7, ["553", "402", "321"], 1)
    thing(r, 11, bs + 7, ["553", "402", "321"], 1)
    for x in (-12, -4, 4, 12):
        L.put(r, x, bs - 6, "P" if hot else "o", "glow")


def fantail(r):
    """Round the stern: mine rails loaded to the rollers, the ensign, capstans and fairleads."""
    for side in (-1, 1):
        for off, key in ((-1, "5"), (2, "2")):
            L.run(r, (side * 34 + off, 21), (side * 34 + off, 2), key)
        for n, s in enumerate(range(4, 21, 4)):
            L.rows(r, side * 34, s, ["54", "31"] if n % 2 else ["64", "s1"], "super")
        thing(r, side * 56, 15, "capstan", 2)
        L.bitts(r, side * 46, 6)
        L.bitts(r, side * 68, 24)
        L.bitts(r, side * 76, 62)
        L.bitts(r, side * 76, 108)
        thing(r, side * 72, 30, "ring", 0, "markings")
    L.run(r, (0, 9), (0, 1), "65", "super", None)
    L.rows(r, 1, -1, ["RRSRR", "RtwtR", "rRRRr", ".rr.r"], "super")
    L.put(r, 0, 0, "W", "glow")
    thing(r, -20, 12, "paravane", 1)
    thing(r, 20, 12, "paravane", 1)
    for x, s in ((-24, 20), (17, 18), (-52, 26)):
        crew(r, x, s)


def jib(r, a, b, hurt=False, post=5.2):
    """A crane: a kingpost and a yellow jib, with the shadow it lays across the deck."""
    hub = L.P(*a)
    monsoon.disc(r, (hub[0] + 2, hub[1] + 2), post + .2, lambda t, d: "x", layer="deck")
    monsoon.disc(r, hub, post, lambda t, d: "6" if t > .5 else "4" if t > -.3 else "2", layer="super")
    monsoon.disc(r, hub, post - 3, lambda t, d: "1", layer="super")
    for qx, qy in navy.line(L.P(a[0] + 3, a[1] - 4), L.P(b[0] + 3, b[1] - 4)):
        for d in (0, 1):
            if navy.solid(r, qx + d, qy) and r.layer[qy, qx + d] not in ("glow", "super"):
                monsoon.shade(r, qx + d, qy, -1, 0)
    for n, (qx, qy) in enumerate(navy.line(L.P(*a), L.P(*b))):
        if hurt and n in (9, 10, 22):
            continue
        monsoon.paint(r, qx, qy, "P" if n % 4 < 3 else "0", "super")
        monsoon.paint(r, qx + 1, qy, "O" if n % 4 < 3 else "0", "super")
        monsoon.paint(r, qx, qy + 1, "o" if n % 2 else "k", "super")
    L.rows(r, b[0] - 1, b[1] + 1, ["565", "4o2", "321"], "super")
    if not hurt:
        L.run(r, (b[0], b[1] - 2), (b[0], b[1] - 7), "4.", "super", None)


def crane(r, hurt):
    """The aircraft crane on the port quarter."""
    jib(r, (-62, 112), (-36, 88)) if not hurt else jib(r, (-58, 108), (-22, 104), True)
    thing(r, -76, 98, "winch", 2)
    thing(r, -74, 86, "reel", 2)


def aa(r, x, s, aim=0):
    """An anti-aircraft mounting in its tub: danger ring, splinter wall, twin barrels, ready-use boxes and a layer."""
    px, py = L.P(x, s)
    monsoon.disc(r, (px, py), 7.4, lambda t, d: "O" if int((t + 1) * 9) % 2 else "k", layer="markings", inner=6.5)
    monsoon.disc(r, (px + 1, py + 1), 5.6, "1", layer="deck", inner=3.4)
    monsoon.disc(r, (px, py), 5.2, lambda t, d: "6" if d > 4 and t > .3 else "4" if d > 4 and t > -.4 else "2" if d > 4 else "1", layer="super")
    L.rows(r, x - 1, s + 1, ["564", "543", "321"], "super")
    dx, dy = ((0, -1), (1, -1), (-1, -1), (1, 0))[aim % 4]
    for off in (-1, 1):
        ox, oy = (off, 0) if dx == 0 else (0, off) if dy == 0 else (off, off * dx * -dy)
        for n in range(2, 9):
            monsoon.paint(r, px + ox + dx * n, py + oy + dy * n, "6" if off < 0 else "4", "super")
    monsoon.paint(r, px - 3, py + 2, "W", "super")
    monsoon.paint(r, px + 3, py - 1, "o", "super")


def catapult(r, hurt):
    """The catapult down the middle of the quarterdeck, its turntable, and the floatplane ready on the cradle."""
    for s in range(52, 121):
        for off, key in ((-3, "5"), (-2, "3"), (2, "5"), (3, "2")):
            L.put(r, off, s, key, "super")
        if s % 3 == 0:
            for off in (-1, 0, 1):
                L.put(r, off, s, "3", "super")
        qx, qy = L.P(5, s - 1)
        if navy.solid(r, qx, qy):
            monsoon.shade(r, qx, qy, -1, 0)
    monsoon.disc(r, L.P(0, 84), 7.4, lambda t, d: "5" if d > 6.2 and t > .2 else "2" if d > 6.2 else "3" if (int(d) % 2) else "2", layer="super")
    for s, key in ((52, "O"), (53, "0"), (119, "O"), (120, "0")):
        for off in range(-3, 4):
            L.put(r, off, s, key if off % 2 else "k", "markings")
    plane = WRECK if hurt else PLANE
    for dy, row in enumerate(plane):
        for dx, ch in enumerate(row):
            if ch != ".":
                qx, qy = L.P(-10 + dx + 2, 108 - dy - 2)
                if r.layer[qy, qx] != "glow":
                    monsoon.shade(r, qx, qy, -1 if hurt else -2, 0)
    L.rows(r, -10, 108, plane, "super")
    if hurt:
        monsoon.burst(r, L.P(-2, 100), 7, 21)
        monsoon.burst(r, L.P(-48, 104), 5, 22)


def quarterdeck(r, hurt=False):
    """Between the gun towers: planking, the catapult and crane, boats under canvas, skylights, lockers and the men who work them."""
    for name, (tx, ts) in L.TOWERS.items():
        if abs(tx) < 60:
            ring(r, tx, ts, 13)
    painted(r, 22, 100, NUMBER, 6)
    for s in range(54, 119):
        for x in (-9, 9):
            if s % 6 < 4:
                painted(r, x, s, ["t"], 9)
    px, py = L.P(0, 84)
    for k in range(120):
        a = k / 120 * 2 * np.pi
        qx, qy = int(round(px + np.cos(a) * 17)), int(round(py + np.sin(a) * 17))
        if deck(r, qx, qy) and k % 5 < 4:
            monsoon.paint(r, qx, qy, "t" if (k // 5) % 3 else "g", "markings")
    catapult(r, hurt)
    for dy, row in enumerate(PLANE):
        for dx, ch in enumerate(row):
            if ch != ".":
                qx, qy = L.P(-50 + dx + 2, 84 - dy - 2)
                if r.layer[qy, qx] != "glow":
                    monsoon.shade(r, qx, qy, -1, 0)
    L.rows(r, -50, 84, WRECK if hurt else PLANE, "super")
    crane(r, hurt)
    for x in (54, 64):
        thing(r, x, 108, "launch" if not hurt or x == 64 else "whaler", 2)
    thing(r, 36, 76, "skylight", 1)
    thing(r, 36, 68, "skylight", 1)
    thing(r, 18, 64, "hatch", 2)
    thing(r, -22, 68, "hatch", 2)
    thing(r, -14, 56, "vent", 2)
    thing(r, 16, 56, "cowl", 2)
    for x in (-72, -66):
        thing(r, x, 54, "cowl", 2)
    thing(r, 72, 88, "rafts", 1)
    thing(r, 72, 80, "rafts", 1)
    thing(r, -72, 70, "rafts", 1)
    thing(r, -58, 62, "lockers", 1)
    thing(r, 62, 60, "lockers", 1)
    thing(r, -24, 30, "locker", 1)
    thing(r, 26, 30, "locker", 1)
    aa(r, -62, 32, 2)
    aa(r, 64, 32, 1)
    for x in (-77, 77):
        thing(r, x, 118, "hose", 0, "markings")
    for x, s in ((-52, 104), (-48, 100), (-44, 106), (10, 104), (13, 99), (-8, 96), (48, 112), (-34, 58), (36, 60), (60, 44), (-66, 44), (4, 60), (30, 82), (-20, 80)):
        if not hurt or (x + s) % 3:
            crew(r, x, s, "W" if (x + s) % 4 else "t")


def walkway(r):
    """A red-lead walkway down each wall, worn through to the plate where the traffic is."""
    for side in (-1, 1):
        for s in range(208, 744):
            if L.BRIDGE - 4 < s < 560:
                continue
            for x in range(76, 80):
                px, py = L.P(side * x - (1 if side > 0 else 0), s)
                if deck(r, px, py) and r.ramp[py, px] == "gunmetal":
                    worn = (s * 5 + x * 3 + side) % 23 == 0 or (s // 7 + side) % 11 == 0
                    lit = r.level[py, px] - 3
                    if not worn:
                        r.ramp[py, px], r.level[py, px] = "redlead", max(0, min(3, 1 + lit))


def boatdeck(r, lit):
    """The shelter deck: boats and their crane to port, the anti-aircraft battery to starboard, uptakes and sirens round the funnels, her number on the hangar roof."""
    for s in (150, 174):
        thing(r, -84, s, "launch", 2)
        thing(r, -75, s, "boat", 2)
    jib(r, (-64, 194), (-78, 166), post=4.2)
    for n, s in enumerate((140, 160, 180)):
        aa(r, 82, s, n + 1)
    for x, s in ((-52, 150), (-52, 172), (-8, 160)):
        thing(r, x, s, "grille", 1)
    thing(r, -10, 138, "siren", 1)
    thing(r, -10, 176, "siren", 1)
    for x in range(-45, -14, 6):
        L.put(r, x, 133, "o", "markings")
    thing(r, -30, 190, "searchlight", 2)
    thing(r, 2, 190, "rafts", 1)
    thing(r, 2, 198, "rafts", 1)
    px, py = L.P(38, 173)
    for k in range(96):
        a = k / 96 * 2 * np.pi
        qx, qy = int(round(px + np.cos(a) * 12)), int(round(py + np.sin(a) * 12))
        if r.layer[qy, qx] not in ("glow",) and navy.solid(r, qx, qy) and k % 6 < 5:
            monsoon.paint(r, qx, qy, "t" if qx + qy < px + py else "g", "markings")
    for x, s in ((-66, 138), (-70, 190), (60, 132), (70, 150), (72, 172), (20, 140), (-20, 196), (48, 200)):
        crew(r, x, s, "W" if (x + s) % 3 else "t")
    for x in range(-90, 92, 14):
        thing(r, x, 127, "locker" if x % 28 else "vent", 1)


def numbers(r):
    """Frame numbers on the wall tops, as a dockyard paints them."""
    for s in range(250, 740, 50):
        if L.BRIDGE - 20 < s < L.BRIDGE_END + 30:
            continue
        side = -1 if (s // 50) % 2 else 1
        text = f"{s // 10:02d}"
        for n, ch in enumerate(text):
            painted(r, side * 90 - 3 + n * 4, s, DIGITS[ch], 7)


def conduit(r, lit):
    """The power main along each wall's inboard edge, carrying the engine's current to the guns."""
    for side in (-1, 1):
        x = side * 73
        for s0, s1 in L.BASINS:
            for s in range(int(s0) + 3, int(s1) - 2):
                px, py = L.P(x, s)
                if not deck(r, px, py):
                    continue
                joint = s % 16 == 0
                monsoon.paint(r, px, py, "5" if joint else "4", "deck")
                monsoon.paint(r, px + 1, py, "3" if joint else "1", "deck")
                if s % 32 == (0 if side > 0 else 16):
                    monsoon.paint(r, px, py, "d", "deck")
                    if lit:
                        monsoon.paint(r, px, py, "e", "glow")


def altars(r):
    """Down the basin sides: two steps, weed and fenders at the water, ladders, rust from the scuppers."""
    for py, px in zip(*np.nonzero(r.part == "altar")):
        x, s = px - L.MID, L.TOP + L.LENGTH - py
        side = 1 if x > 0 else -1
        off = L.WALL - abs(x)
        key = None
        if off in (2, 5):
            key = "1" if side < 0 else "5"
        elif off in (3, 6) and side > 0:
            key = "3"
        elif off >= L.SLOPE - 1:
            key = ("G" if (s // 3) % 3 else "H") if (s * 5 + side) % 7 else "0"
        elif (s * 7 + side * 3) % 61 < 2 and off > 0:
            key = "j" if off < 4 else "h"
        elif side > 0 and off in (1, 4):
            key = "4"
        if key:
            monsoon.paint(r, px, py, key, "hull")
    for side in (-1, 1):
        for s0, s1 in L.BASINS:
            for n, s in enumerate(range(int(s0) + 30, int(s1) - 12, 64)):
                x0 = side * L.WALL - (7 if side > 0 else 0)
                L.rows(r, x0, s + (0 if side > 0 else 22), KIT["ladder"], "hull", "solid")
            for s in range(int(s0) + 8, int(s1) - 6, 9):
                if (s // 9 + (side > 0)) % 5 < 3:
                    px, py = L.P(side * (L.WALL - L.SLOPE + 1), s)
                    foot = py + 6
                    for dy, key in enumerate("310"):
                        if navy.solid(r, px, foot + dy):
                            monsoon.paint(r, px, foot + dy, key, "hull")


def houses(r, lit):
    """Deckhouses, stores and tanks along the walls: doors and lit windows to the south, vents, skylights and pipework on top."""
    for n, (x0, s0, x1, s1, tall) in enumerate(L.HOUSES):
        for x in range(x0 + 1, x1):
            col = L.face(r, "house_wall", x)
            col = [y for y in col if L.P(0, s0)[1] - 1 <= y <= L.P(0, s0)[1] + 6]
            if len(col) < 2:
                continue
            k = (x - x0) % 5
            if k in (1, 2) and (x - x0) < (x1 - x0) - 2:
                monsoon.paint(r, L.MID + x, col[1], "0", "super")
                if lit and ((x - x0) // 5 + n) % 3:
                    monsoon.paint(r, L.MID + x, col[1], "O" if (x + n) % 2 else "o", "glow")
        for s in range(int(s0) + 9, int(s1) - 2, 9):
            for x in range(x0 + 1, x1):
                px, py = L.P(x, s)
                if r.part[py, px] == "house":
                    monsoon.shade(r, px, py, -1, 1)
        mid, top = (x0 + x1) // 2, s1 - 3
        if tall >= 9:
            ship.lens(r, L.P(mid, (s0 + s1) // 2))
            L.rows(r, x0 + 2, s1 - 2, ["55", "31"], "super")
        elif tall <= 5:
            for s in range(int(s0) + 6, int(s1) - 3, 9):
                L.rows(r, mid - 3, s + 3, KIT["skylight"], "super")
        else:
            L.rows(r, x0 + 2, top, KIT["vent"], "super")
            L.rows(r, x1 - 6, s0 + 7, KIT["cowl"], "super")
            L.run(r, (x0 + 3, s0 + 5), (x1 - 3, s0 + 5), "3", "super")
    for x, s, radius in L.TANKS:
        px, py = L.P(x, s)
        monsoon.disc(r, (px, py), radius - 2.4, lambda t, d: "6" if t > .5 else "4", layer="super", inner=radius - 4.2)
        monsoon.paint(r, px, py, "s", "markings")
        monsoon.paint(r, px + 1, py, "m", "markings")


def pipes(r):
    for (ax, sa), (bx, sb) in (((87, 337), (87, 344)), ((87, 344), (76, 344)), ((80, 312), (80, 300)), ((-88, 626), (-88, 636)), ((-88, 636), (-76, 636)), ((88, 606), (88, 596)),
                                ((-78, 598), (-78, 610)), ((-78, 610), (-74, 610))):
        for n, (px, py) in enumerate(navy.line(L.P(ax, sa), L.P(bx, sb))):
            if navy.solid(r, px, py):
                monsoon.paint(r, px, py, "K" if n % 5 == 0 else "J", "super")
                if navy.solid(r, px + 1, py + 1) and r.layer[py + 1, px + 1] == "deck":
                    monsoon.shade(r, px + 1, py + 1, -1, 1)


def gear(r, lit):
    """What is different along each wall."""
    place = (
        ("winch", -86, 246), ("reel", -92, 254), ("lockers", -89, 298), ("torpedoes", -89, 384), ("torpedoes", -89, 366), ("lockers", -88, 410),
        ("locker", -80, 436), ("drums", -91, 492), ("capstan", 88, 214), ("lockers", 89, 264), ("lockers", 89, 270), ("lockers", 89, 276), ("lockers", 89, 282), ("hatch", 84, 292),
        ("rafts", 82, 352), ("rafts", 82, 362), ("winch", 80, 388), ("reel", 80, 414), ("skylight", 88, 424), ("locker", 80, 440), ("drums", 91, 492),
        ("insulators", -89, 602), ("insulators", -89, 566), ("drums", -90, 612), ("lockers", -84, 650), ("hatch", -90, 694), ("reel", -78, 722), ("winch", -80, 690),
        ("capstan", 88, 560), ("winch", 86, 598), ("hatch", 84, 626), ("rafts", 80, 652), ("lockers", 89, 696), ("locker", 80, 730),
        ("paravane", -80, 304), ("paravane", 80, 356), ("vent", -80, 420), ("vent", 79, 300), ("cowl", -79, 480), ("cowl", 80, 646), ("vent", -80, 690),
    )
    for name, x, s in place:
        thing(r, x, s, name, 2)
    for n, (x, s) in enumerate(((-85, 428), (85, 258), (-86, 632), (86, 716), (-86, 228), (-86, 322), (86, 300), (86, 640), (-86, 716))):
        aa(r, x, s, n)
    jib(r, (86, 404), (88, 372), post=4.4)
    jib(r, (-86, 706), (-84, 672), post=4.4)
    for s in (350, 364):
        thing(r, 96, s, "boat", 2)
    for s in (646, 660):
        thing(r, -96, s, "boat", 2)
    for side in (-1, 1):
        for s in range(244, 740, 22):
            if L.BRIDGE - 8 < s < 562:
                continue
            for x in range(71, 100):
                px, py = L.P(side * x, s + (9 if side > 0 else 0))
                if deck(r, px, py) and r.ramp[py, px] == "gunmetal":
                    monsoon.shade(r, px, py, -1, 1)
        for s in range(236, 742, 28):
            if L.BRIDGE - 12 < s < 566:
                continue
            L.bitts(r, side * 71 - (1 if side > 0 else 0), s)
        if lit:
            for s in range(250 if side < 0 else 278, 740, 56):
                if not (L.BRIDGE - 12 < s < 566):
                    L.lamp(r, side * 75, s, "w")
    for s0, s1, side in ((484, 498, -1), (484, 498, 1), (694, 742, -1), (700, 742, 1)):
        for s in range(s0, s1):
            for x in (70, 99):
                px, py = L.P(side * x, s)
                if deck(r, px, py):
                    monsoon.paint(r, px, py, "O" if s % 6 < 3 else "0", "markings")
    for x, s in ((-83, 250), (-90, 300), (-82, 316), (-84, 360), (-80, 392), (-92, 404), (-76, 440), (-88, 486), (84, 220), (78, 268), (92, 288), (82, 350), (90, 378), (78, 404),
                 (84, 432), (90, 440), (-86, 562), (-78, 606), (-90, 644), (-82, 694), (-88, 730), (84, 556), (90, 602), (80, 640), (86, 700), (92, 724), (-78, 520), (60, 512),
                 (-30, 526), (22, 510)):
        crew(r, x, s, "W" if (x * 3 + s) % 5 else "t")
    thing(r, -60, 244, "pontoon", 0, "super")
    L.launch(r, -64, 262)
    L.launch(r, 58, 610, 1)
    thing(r, 60, 596, "pontoon", 0, "super")


def railing(r):
    """Stanchions along every open deck edge."""
    solid = r.ramp != ""
    for py, px in zip(*np.nonzero(r.part == "deck")):
        if r.layer[py, px] != "deck" or (px + py) % 3:
            continue
        east = not solid[py, px + 1] if px + 1 < L.WIDE else True
        west = not solid[py, px - 1] if px > 0 else True
        if east or west:
            monsoon.paint(r, px, py, "5" if west else "4", "deck")


def rust(r):
    """Rust weeping down the plating from every scupper and port."""
    for py, px in zip(*np.nonzero(r.part == "side")):
        x, s = px - L.MID, L.TOP + L.LENGTH - py
        if r.ramp[py, px] == "gunmetal" and r.layer[py, px] == "hull" and (x * 13 + s * 7) % 37 == 0 and r.level[py, px] > 0:
            for d in range(1 + (x + s) % 3):
                if navy.solid(r, px, py + d) and r.part[py + d, px] == "side":
                    monsoon.paint(r, px, py + d, "j" if d == 0 else "h", "hull")


def engine(r, lit):
    """Round the cradle: a red-lead danger deck, capacitor banks and bus bars feeding the horns, earthing pylons, fans over the machinery spaces."""
    for side in (-1, 1):
        for s in range(744, 802):
            for x in range(61, 100):
                px, py = L.P(side * x - (1 if side > 0 else 0), s)
                if deck(r, px, py) and r.ramp[py, px] == "gunmetal" and (s * 7 + x * 13) % 41 and not (s % 14 == 0 and x % 3):
                    r.ramp[py, px], r.level[py, px] = "redlead", max(0, min(3, r.level[py, px] - 2))
        for x in (81, 89, 97):
            for s in (764, 772):
                thing(r, side * x - (1 if side > 0 else 0), s, "capacitor", 2)
                if lit:
                    L.put(r, side * x - (1 if side > 0 else 0), s, "e", "glow")
        for off in (0, 2):
            for n, (px, py) in enumerate(navy.line(L.P(side * (73 + off), 742), L.P(side * (73 + off), 760))):
                monsoon.paint(r, px, py, "K" if n % 6 == 0 else "J" if off == 0 else "I", "super")
        thing(r, side * 48, 795, "pylon", 2)
        if lit:
            L.put(r, side * 48, 796, "e", "glow")
    for x in (-62, -44, -26):
        px, py = L.P(x, 818)
        monsoon.disc(r, (px + 1, py + 1), 4.6, "1", layer="super", inner=3.6)
        monsoon.disc(r, (px, py), 4.4, lambda t, d: ("6" if t > .3 else "3") if d > 3.3 else "1" if int((t + 1) * 6) % 2 else "3", layer="super")
        monsoon.paint(r, px, py, "5", "super")
    for x, s in ((-90, 806), (-84, 846), (-14, 846), (4, 812), (8, 860), (70, 800), (74, 846), (90, 830), (-66, 790), (66, 752), (-94, 756), (0, 870), (-70, 866)):
        crew(r, x, s, "W" if (x + s) % 3 else "t")
    for x, s in ((-88, 860), (72, 860), (-6, 842)):
        thing(r, x, s, "lockers", 1)
    thing(r, 8, 826, "winch", 2)
    thing(r, 6, 838, "reel", 2)
    thing(r, 78, 812, "rafts", 1)
    thing(r, 78, 820, "rafts", 1)
    aa(r, 86, 868, 2)
    aa(r, -88, 884, 3)
    aa(r, 84, 838, 1)


def rangefinder(r):
    """The gatehouse carries the bridge's rangefinder: a long arm across the roadway with an eye at each end."""
    for x in range(-27, 28):
        for ds, key in ((0, "6"), (1, "4"), (2, "2")):
            L.put(r, x, 519 - ds, key, "super")
        px, py = L.P(x + 2, 514)
        if navy.solid(r, px, py) and r.layer[py, px] not in ("glow", "super"):
            monsoon.shade(r, px, py, -1, 1)
    for side in (-1, 1):
        L.rows(r, side * 28 - 2, 521, [".555.", "56n42", "54n32", ".221."], "super")
    for x in range(-66, 67, 4):
        if abs(x) > 30:
            L.put(r, x, 516, "O" if (x // 4) % 2 else "k", "markings")
    for s in (511, 522):
        for x in range(-68, 69):
            px, py = L.P(x, s)
            if abs(x) > 17 and r.part[py, px] == "bridge" and x % 3:
                monsoon.paint(r, px, py, "2", "deck")
    for x, s, shells in ((-52, 518, "S"), (44, 518, "S"), (-40, 512, "t"), (56, 524, "t")):
        thing(r, x, s, ["5553", "4" + shells * 2 + "2", "3221"], 1)
    for px in range(L.MID - 13, L.MID + 14):
        for py in range(L.P(0, 528)[1], L.P(0, 500)[1]):
            if r.part[py, px] == "gatehouse":
                v = (py - L.P(0, 528)[1]) - abs(px - L.MID)
                if v % 8 in (0, 1) and v >= -12:
                    monsoon.paint(r, px, py, "O" if v % 8 == 0 else "k", "markings")
    hub = L.P(0, 520)
    monsoon.disc(r, (hub[0] + 1, hub[1] + 2), 5.4, "1", layer="super")
    monsoon.disc(r, hub, 5.2, lambda t, d: "6" if t > .55 else "5" if t > .1 else "3" if t > -.5 else "2", layer="super")
    monsoon.disc(r, (hub[0] - 1, hub[1] - 1), 1.6, "6", layer="super")
    for side in (-1, 1):
        aa(r, side * 120, 524, 0 if side < 0 else 3)
        crew(r, side * 108, 512)
        crew(r, side * 132, 530)
    for x, s in ((-60, 524), (-22, 512), (34, 522), (62, 512), (20, 526)):
        crew(r, x, s, "W" if x % 4 else "t")


def gunports(whole, side, step):
    """One side's gallery with its lids up: 1 open, 2 guns coming, 3 run out, 4 firing."""
    r = L.blank((L.WIDE, L.TALL))
    for x in range(-137, 139, 11):
        if (x < 0) != (side < 0) and abs(x) > 15:
            continue
        if (x < 0) != (side < 0) or abs(x) < 16:
            continue
        col = L.face(whole, "bridge_wall" if abs(x) < 70 else "side", x)
        col = [y for y in col if L.P(0, L.BRIDGE_END + 12)[1] <= y <= L.P(0, L.BRIDGE - 16)[1]]
        if len(col) < 6 or col[4] - col[0] != 4:
            continue
        for dx in (-1, 0, 1):
            monsoon.paint(r, L.MID + x + dx, col[1], "5", "hull")
            for y in (col[2], col[3]):
                monsoon.paint(r, L.MID + x + dx, y, "0", "hull")
        reach = (0, 0, 3, 6, 6)[step]
        for n in range(reach):
            y = col[3] + n
            monsoon.paint(r, L.MID + x - 1, y, "6" if n < reach - 1 else "t", "super")
            monsoon.paint(r, L.MID + x, y, "3" if n < reach - 1 else "g", "super")
        if step == 4:
            y = col[3] + reach
            for dx, dy, key in ((-1, 0, "W"), (0, 0, "W"), (-2, 0, "P"), (1, 0, "P"), (-1, 1, "P"), (0, 1, "O"), (-1, 2, "O")):
                monsoon.paint(r, L.MID + x + dx, y + dy, key, "glow")
    return r
