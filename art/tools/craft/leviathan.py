"""LEVIATHAN, bow east: a walled harbour that steams. Two armoured walls join a stern block of funnels to a blade bow
and hold a basin of open sea between them, where something is kept on four chains. Guns stand on bastions; the south
wall carries the sea gate and a gallery of shuttered ports."""
import numpy as np

import forge
from forge import Model

from craft import monsoon, navy, ship
from craft.monsoon import COS, SIN

SIZE = (304, 122)
PIVOT = (162, 74)
CENTRE = (PIVOT[0] + .5, PIVOT[1] + .5)
DECK = 22.0
KEEL = -11.5
NORTH, SOUTH = -50.5, 27.5
WEST = -163.0
BASIN = (-58.5, -34.5, 58.5, 4.5)
GATE = 13.5
TOWERS = {"triple": (-88, -11), "fan": (-42, 16), "flak": (42, 16), "broadside": (84, -11)}
HEART = (0, -11)
FUNNELS = (-124, -104)
BOW = [(56.5, 39), (78, 36), (96, 28), (108, 18.5), (116, 11), (122, 5.5), (131, 0)]


def at(sx, sy, z=DECK):
    """Model point that is seen at (sx, sy) from the pivot when it stands z above the water."""
    return (sx, (sy + z * SIN) / COS, z)


def plan(points, z=DECK):
    return [at(x, y, z)[:2] for x, y in points]


def pixel(sx, sy):
    return PIVOT[0] + int(np.floor(sx)), PIVOT[1] + int(np.floor(sy))


def octagon(cx, cy, r, ry=None):
    ry = ry or r
    k = .414
    return [(cx - r * k, cy - ry), (cx + r * k, cy - ry), (cx + r, cy - ry * k), (cx + r, cy + ry * k),
            (cx + r * k, cy + ry), (cx - r * k, cy + ry), (cx - r, cy + ry * k), (cx - r, cy - ry * k)]


def box(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def block(m, outline, z0, z1, part, base=3.0, gain=2.4, layer="deck", wall=2.7, inset=0.0):
    """A storey whose roof outline is given as it is seen; walls drop straight to z0."""
    top = plan(outline, z1)
    centre = np.mean(top, 0)
    foot = [tuple(centre + (np.array(p) - centre) * (1 + inset)) for p in top]
    m.face([(*p, z1) for p in top], "gunmetal", part, base=base, gain=gain, layer=layer)
    for i in range(len(top)):
        j = (i + 1) % len(top)
        m.face([(*foot[i], z0), (*foot[j], z0), (*top[j], z1), (*top[i], z1)], "gunmetal", part + "_wall", base=wall, gain=3.6, layer=layer)


def fan(m, hub, rim, z, part, **kw):
    for a, b in zip(rim, rim[1:]):
        m.face([at(*hub, z), at(*a, z), at(*b, z)], "gunmetal", part, **kw)


def bow_line(side):
    return [(x, KEEL + side * y) for x, y in BOW]


def skin(m, line, batter=2.0, part="side"):
    """The armoured side under a run of deck edge, leaning out to the waterline, and the keel under that."""
    top = [at(x, y) for x, y in line]
    out = []
    for i, (x, y) in enumerate(line):
        (ax, ay), (bx, by) = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        n = np.array([by - ay, -(bx - ax)])
        n = n / (np.linalg.norm(n) or 1)
        out.append((x + n[0] * batter, y + n[1] * batter))
    low = [(x, (y + DECK * SIN) / COS, 1.0) for x, y in out]
    under = [(x, (y + DECK * SIN) / COS + (0 if part == "side" else 0), -2.0) for x, y in out]
    for i in range(len(line) - 1):
        m.face([low[i], low[i + 1], top[i + 1], top[i]], "gunmetal", part, base=2.5, gain=3.6, layer="hull")
        m.face([under[i], under[i + 1], low[i + 1], low[i]], "gunmetal", "keel", base=1.0, gain=2, layer="hull")


def hull(m):
    x0, y0, x1, y1 = BASIN
    deck = dict(base=2.0, gain=2.4, layer="deck")
    c = 8
    for name, outline in (("stern", box(WEST, NORTH, x0, SOUTH)), ("north", box(x0, NORTH, x1, y0)), ("south_w", box(x0, y1, -GATE, SOUTH)),
                          ("south_e", box(GATE, y1, x1, SOUTH))):
        m.face([at(x, y) for x, y in outline], "gunmetal", "deck", **deck)
    for sx, sy in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
        dx, dy = (c if sx < 0 else -c), (c if sy < 0 else -c)
        m.face([at(sx, sy), at(sx + dx, sy), at(sx, sy + dy)], "gunmetal", "deck", **deck)
    fan(m, (56.5, KEEL), [(56.5, NORTH)] + bow_line(-1)[1:] + bow_line(1)[::-1][1:] + [(56.5, SOUTH)], DECK, "deck", **deck)
    m.face([at(x, y) for x, y in box(x1, NORTH, 56.5, SOUTH)], "gunmetal", "deck", **deck)
    skin(m, [(WEST, SOUTH), (-GATE - 6, SOUTH)])
    skin(m, [(GATE + 6, SOUTH), (56.5, SOUTH)] + bow_line(1)[1:])
    skin(m, bow_line(-1)[::-1][:-1] + [(56.5, NORTH), (WEST, NORTH)])
    skin(m, [(x0 + c, y0), (x1 - c, y0)], batter=0, part="quay")
    skin(m, [(x0, y0 + c), (x0 + c, y0)], batter=0, part="quay")
    skin(m, [(x1 - c, y0), (x1, y0 + c)], batter=0, part="quay")
    tip = BOW[-1][0]
    m.face([(tip - 6, (KEEL - 3 + DECK * SIN) / COS, -1.5), (tip + 9, (KEEL + DECK * SIN) / COS, -1.5), (tip - 6, (KEEL + 3 + DECK * SIN) / COS, -1.5)],
           "gunmetal", "keel", base=1.0, gain=2, layer="hull")


def bastion(m, name, wide=13.0, drum=10.5, high=8.0):
    """A gun tower: a skirt that stands in the sea where it overhangs the wall, and the drum the turret sits on."""
    tx, ty = TOWERS[name]
    base = [(x, y + high * SIN) for x, y in octagon(tx, ty, wide)]
    foot = 0.0 if ty > 0 else DECK
    block(m, base, foot, DECK + 3, "bastion", base=2.7, wall=2.4)
    block(m, octagon(tx, ty, drum), DECK + 3, DECK + high, "drum", base=3.3, wall=2.6)


def model():
    m = Model()
    hull(m)
    for name in TOWERS:
        bastion(m, name)
    for s in (-1, 1):
        block(m, box(s * 19.5 - 5, 6.5, s * 19.5 + 5, 30.5), 0.0, DECK + 5, "gatehouse", base=2.8, wall=2.0)
    block(m, [(100.5, KEEL - 21), (108, KEEL - 18.5), (116, KEEL - 11), (122, KEEL - 5.5), (129, KEEL), (122, KEEL + 5.5), (116, KEEL + 11), (108, KEEL + 18.5), (100.5, KEEL + 21)],
          DECK, DECK + 3, "fcsl", base=2.9, wall=2.6)
    block(m, box(-136.5, -47.5, -92.5, -24.5), DECK, DECK + 6, "casing", base=2.7, wall=2.3)
    return m


monsoon.KEY.update({"a": ("jade", 0), "b": ("jade", 1), "d": ("jade", 2), "e": ("jade", 3), "f": ("jade", 4), "p": ("amber", 4)})


def P(sx, sy):
    return PIVOT[0] + sx, PIVOT[1] + sy


def put(r, sx, sy, key, layer="deck"):
    monsoon.paint(r, *P(sx, sy), key, layer)


def rows(r, sx, sy, lines, layer="deck", only=None):
    monsoon.stamp(r, P(sx, sy), lines, layer, only)


def run(r, a, b, keys, layer="deck", only="solid"):
    monsoon.line(r, P(*a), P(*b), keys, layer, only)


def cast(r, sx, sy, w, h, reach=2):
    """Shadow thrown down and right by something w by h standing on the deck."""
    for y in range(sy + 1, sy + h + reach):
        for x in range(sx + 1, sx + w + reach):
            if not (x < sx + w and y < sy + h):
                px, py = P(x, y)
                if navy.solid(r, px, py) and r.layer[py, px] != "glow":
                    monsoon.shade(r, px, py, -1, 1)


def boat(r, sx, sy):
    cast(r, sx, sy, 12, 5)
    rows(r, sx, sy, [".5555555555.", "5zzXzzXzzXz3", "5zzXzzXzzXzz", "4zzXzzXzzX32", ".1111111111."], "super")


def tub(r, sx, sy, barrels=True):
    """An anti-aircraft tub: a lipped ring with twin tubes laid over it."""
    monsoon.disc(r, P(sx + 1, sy + 1), 3.6, "1", layer="deck", inner=2.2)
    monsoon.disc(r, P(sx, sy), 3.4, lambda t, d: "5" if d > 2.2 and t > .2 else "2" if d > 2.2 else "1", layer="super")
    if barrels:
        run(r, (sx, sy), (sx + 2, sy + 4), "64", "super", None)
        run(r, (sx - 1, sy), (sx + 1, sy + 4), "42", "super", None)


def hatch(r, sx, sy, w=5, h=4):
    for y in range(h):
        for x in range(w):
            put(r, sx + x, sy + y, "5" if y == 0 or x == 0 else "2" if y == h - 1 or x == w - 1 else "4")
    cast(r, sx, sy, w, h, 2)


def cowl(r, sx, sy):
    rows(r, sx, sy, [".55.", "5002", "4001", ".21."], "super")
    cast(r, sx, sy, 4, 4, 2)


def lamp(r, sx, sy, key="W"):
    """A deck lamp and its smear on the wet plate below."""
    put(r, sx, sy, key, "glow")
    for dy, by in ((1, 2), (2, 1)):
        px, py = P(sx, sy + dy)
        if navy.solid(r, px, py) and r.layer[py, px] == "deck" and r.part[py, px] == "deck":
            monsoon.shade(r, px, py, by, 1)


def is_port(sx, rows):
    """Whether this column of the south face belongs to a gun port: bays of eleven, clear of the gate and the bastions."""
    k = (sx + 165) % 11
    clear = abs(sx) >= 26 and sx <= 112 and all(abs(sx - t[0]) >= 15 for t in TOWERS.values() if t[1] > 0)
    return clear and 4 <= k <= 8 and rows >= 4


def gallery(r, state):
    """The south face: a shuttered port in every bay between buttresses, red lead at the waterline."""
    h, w = r.ramp.shape
    for sx in range(-162, 125):
        px = PIVOT[0] + sx
        face = [y for y in range(h) if r.part[y, px] == "side" and y > PIVOT[1] + 2]
        if len(face) < 3:
            continue
        top, low = face[0], face[-1]
        k = (sx + 165) % 11
        for y in face:
            monsoon.paint(r, px, y, "0" if y == top else "k" if y == low else "1" if y == low - 1 else "2", "hull")
        clear = abs(sx) >= 26 and sx <= 112 and all(abs(sx - t[0]) >= 15 for t in TOWERS.values() if t[1] > 0)
        if clear and k < 2 and len(face) >= 4:
            for y in face[:-1]:
                monsoon.paint(r, px, y, ("4" if y > top else "3") if k == 0 else "1", "hull")
        elif is_port(sx, len(face)):
            monsoon.paint(r, px, top + 2, "5" if k < 8 else "3", "hull")
            monsoon.paint(r, px, top + 3, "4" if k == 4 else "3", "hull")
            monsoon.paint(r, px, top + 4, "0", "hull")
            if k == 6 and (sx // 11) % 3 != 1:
                monsoon.paint(r, px, low - 1, "k", "hull")

def quay(r, lit):
    """The harbour front under the north wall: an arcade of windows over a walkway at the water."""
    h, w = r.ramp.shape
    for sx in range(-50, 51):
        px = PIVOT[0] + sx
        face = [y for y in range(h) if r.part[y, px] == "quay"]
        if len(face) < 5:
            continue
        top, low = face[0], face[-1]
        monsoon.paint(r, px, top, "0", "hull")
        k = (sx + 50) % 6
        bay = (sx + 50) // 6
        for y in range(top + 1, low - 1):
            monsoon.paint(r, px, y, "2" if k == 5 else "1", "hull")
        if k in (1, 2, 3) and lit(bay):
            for y in (top + 1, top + 2):
                monsoon.paint(r, px, y, "O" if (bay * 7 + y) % 5 else "P", "glow")
            monsoon.paint(r, px, top + 3, "k", "hull")
        elif k in (1, 2, 3):
            for y in (top + 1, top + 2):
                monsoon.paint(r, px, y, "0", "hull")
        monsoon.paint(r, px, low - 1, "4" if k else "5", "hull")
        monsoon.paint(r, px, low, "1", "hull")


def chains(r):
    """Four anchor chains run from hawse pipes in the basin corners down into the water."""
    for sx, sy in ((-48, -27), (48, -27), (-51, 2), (51, 2)):
        tx, ty = HEART
        n = np.hypot(tx - sx, ty - sy)
        rows(r, sx - 1, sy - 1, ["000", "010", "000"], "chain") if sy > 0 else rows(r, sx - 1, sy - 2, ["444", "000", "000"], "chain")
        for i in range(2, 17):
            x, y = int(round(sx + (tx - sx) * i / n)), int(round(sy + (ty - sy) * i / n))
            link = i % 3
            deep = i > 11
            monsoon.paint(r, *P(x, y), ("6" if link == 0 else "4" if link == 1 else "1") if not deep else ("3" if link == 0 else "2"), "chain")
            monsoon.paint(r, *P(x, y + 1), ("2" if link < 2 else "0") if not deep else "1", "chain")


def waterfront(r, lit, state):
    """The buildings on the north wall, their windows facing the harbour."""
    def band(x, y, half, pattern):
        if lit:
            ship.screen(r, x, y, half, pattern)
        else:
            for dx in range(-half, half + 1):
                monsoon.paint(r, x + dx, y, "0", "super")

    x, y = P(-38, -52)
    ship.tier(r, x, y, 17, 8, 5, level=3, chamfer=2)
    band(x, y + 9, 15, (1, 3, 4))
    band(x, y + 11, 15, (1, 4, 5))
    ship.tier(r, x - 5, y - 3, 8, 7, 3, level=4, chamfer=2)
    band(x - 5, y + 5, 6, (1, 3, 4))
    ship.tier(r, x - 7, y - 6, 4, 6, 2, level=5, chamfer=1, cast=False)
    monsoon.stamp(r, (x - 3, y - 1), ["553", "421", "211"], layer="super")
    for sx in (5, 9):
        cowl(r, -38 + sx, -51)
    x, y = P(4, -51)
    ship.tier(r, x, y, 18, 7, 4, level=3, chamfer=1)
    band(x, y + 8, 16, (1, 3, 5))
    band(x, y + 10, 16, (1, 5, 4))
    for sx in (-10, -1, 8):
        rows(r, sx, -50, ["5555", "4nN2", "4Nn2", "3222"], "super")


def pagoda(r, lit, state="intact"):
    """The command tower on the north wall: four storeys of bridge windows stepping back from the harbour."""
    x, y = P(40, -52)
    tiers = ((0, 13, 13, 5, 2, 3), (-4, 11, 11, 4, 3, 3), (-8, 8, 9, 4, 4, 2), (-11, 5, 6, 3, 5, 1))
    bands = ((15, 11, (1, 3, 4)), (8, 9, (1, 3, 5)), (2, 6, (1, 2, 5)), (-4, 3, (1, 2, 3)))
    keep = 4 if state == "intact" else 2
    for dy, half, depth, face, level, chamfer in tiers[:keep]:
        ship.tier(r, x, y + dy, half, depth, face, level=level, chamfer=chamfer, cast=dy > -11)
    for n, (row, half, pattern) in enumerate(bands[:keep]):
        if lit and (state == "intact" or n == 0):
            ship.screen(r, x, y + row, half, pattern)
        else:
            for dx in range(-half, half + 1):
                monsoon.paint(r, x + dx, y + row, "0", "super")
    if state != "intact":
        for dx in range(-9, 10):
            for dy in range(-3, 6):
                if abs(dx) + abs(dy) * 1.4 < 9 + (dx * 7 + dy * 3) % 3:
                    monsoon.paint(r, x + dx, y + dy, "0" if abs(dx) + abs(dy) < 6 else "x", "damage")
        for dx, dy, key in ((-9, -3, "5"), (-6, -4, "6"), (-2, -4, "4"), (4, -3, "5"), (8, -2, "4"), (-10, 2, "4"), (9, 3, "2")):
            monsoon.paint(r, x + dx, y + dy, key, "damage")
        monsoon.line(r, (x + 3, y + 2), (x + 22, y + 17), "542", layer="damage", only=None)
        monsoon.line(r, (x + 3, y + 3), (x + 22, y + 18), "1", layer="damage", only="solid")
        monsoon.line(r, (x + 14, y + 8), (x + 19, y + 5), "4", layer="damage", only=None)
        return
    for dx in range(-15, 16):
        monsoon.paint(r, x + dx, y - 8, "6" if dx % 5 else "4", "super")
        monsoon.paint(r, x + dx, y - 7, "2", "super")
    for s in (-1, 1):
        monsoon.stamp(r, (x + 14 * s - 1, y - 9), ["565", "4c2", "321"], layer="super")
    monsoon.line(r, (x, y - 11), (x, y - 18), "65", layer="super", only=None)
    monsoon.line(r, (x - 3, y - 15), (x + 3, y - 15), "5", layer="super", only=None)
    monsoon.paint(r, x, y - 19, "R", "glow")


FLOATPLANE = ["....2222....2222....", "...452......452.....", "..OO4522wwww4522OO..", "..Oo.wwwwwwwwww.oO..", "....wwtwwNcwwtww....", "....ttttwNNwtttt....",
              "....gggggttggggg....", ".....uugggggguu.....", "........gttg........", "........gttg........", ".......wgttgw.......", ".......tOOOOt.......", "........uoou........"]


def structures(r, state, lights):
    on = lights != "dark"
    for fx in FUNNELS:
        ship.stack(r, P(fx, -39), wide=17, long=11, body=8)
    run(r, (-136, -25), (-93, -25), "5", "super")
    for sx in range(-134, -94, 3):
        put(r, sx, -23, "O" if on and sx % 4 else "0", "glow" if on and sx % 4 else "super")
    for off, key in ((-1, "6"), (0, "2"), (1, "5"), (2, "1")):
        run(r, (-121 + off, -13), (-121 + off, 24), key)
    for sy in range(-12, 24, 4):
        rows(r, -123, sy, ["4..3"], "deck", "solid")
    if state == "intact":
        for dy, row in enumerate(FLOATPLANE):
            for dx, ch in enumerate(row):
                if ch != ".":
                    px, py = P(-131 + dx + 2, -6 + dy + 2)
                    monsoon.shade(r, px, py, -2, 0)
        rows(r, -131, -6, FLOATPLANE, "super")
    for sx in (-142, -108):
        tub(r, sx, 18)
    tub(r, -150, -30)
    hatch(r, -148, -6, 7, 5)
    boat(r, -160, -47)
    for sx in (-157, -146):
        cowl(r, sx, -16)
    waterfront(r, on, state)
    pagoda(r, on, state)
    for s in (-1, 1):
        ship.lens(r, P(s * 19, 11))
        rows(r, s * 19 - 2, 19, ["5554", "4OO2", "3221"], "super")
    x, y = P(74, -50)
    ship.tier(r, x, y, 8, 8, 3, level=4, chamfer=2)
    if on:
        ship.screen(r, x, y + 9, 6, (1, 3, 5))
    ship.lens(r, P(62, -42), big=False)
    tub(r, 66, 19)
    tub(r, 80, 15)
    hatch(r, 61, -22, 6, 5)
    monsoon.disc(r, P(-67, -43), 4.2, lambda t, d: "5" if t > .4 else "3" if t > -.4 else "1", layer="super")
    for off, key in ((0, "6"), (1, "3")):
        run(r, (-67, -43 + off), (-87, -36 + off), key, "super", None)
    run(r, (-85, -32), (-65, -39), "1", "deck")
    rows(r, -89, -38, ["565", "4o2", "321"], "super")
    boat(r, -88, -49)
    cowl(r, -62, -30)
    k = int(KEEL)
    for s in (-1, 1):
        for off, key in ((0, "6"), (1, "5"), (2, "1")):
            run(r, (112 + off, k), (103 + off, k + 14 * s), key, "super")
        monsoon.disc(r, P(109, k + 6 * s), 2.2, lambda t, d: "5" if t > .4 else "3" if t > -.4 else "1", layer="super")
        run(r, (111, k + 6 * s), (122, k + 2 * s), "41", "deck")
        rows(r, 122, k + 2 * s, ["00"], "deck", "solid")
    put(r, 128, k, "W", "glow")
    put(r, 127, k, "5", "super")
    for sx in (-30, 14):
        rows(r, sx, -27, [".444443.", "5zXzXz32", ".111111."], "chain")
    if on:
        for sx in range(-44, 50, 12):
            lamp(r, sx, -29)
        for sx in range(-156, 56, 22):
            if abs(sx) > 26 and all(abs(sx - t[0]) > 15 for t in TOWERS.values() if t[1] > 0):
                lamp(r, sx, 25, "w")
        for sx, sy in ((-142, -20), (-60, -22), (60, -27), (100, -22), (100, -2), (-60, 0), (60, 0), (-104, 8)):
            lamp(r, sx, sy, "w")


def seats(r):
    for name, (tx, ty) in TOWERS.items():
        monsoon.mount(r, P(tx, ty), 9)
        for a in (.8, 2.35, 3.95, 5.5):
            x, y = tx + np.cos(a) * 12.6, ty + 2 + np.sin(a) * 12.6
            if ty < 0:
                rows(r, int(round(x)) - 1, int(round(y)) - 1, ["54", "21"], "deck", "solid")


def chevrons(r):
    """Hazard paint on every wall that stands in the sea: the bastion skirts and the gatehouses."""
    h, w = r.ramp.shape
    for py in range(h):
        for px in range(w):
            if r.part[py, px] in ("bastion_wall", "gatehouse_wall") and py > PIVOT[1] + 26:
                above = sum(1 for d in range(1, 4) if r.part[py - d, px] == r.part[py, px])
                if above in (1, 2):
                    monsoon.paint(r, px, py, "O" if (px + py) % 6 < 3 else "0", "markings")


def plating(r):
    def deck(px, py):
        return navy.solid(r, px, py) and r.part[py, px] == "deck" and r.layer[py, px] == "deck"

    for sx in (-142, -70, -30, 30, 70, 92):
        for sy in range(-50, 28):
            if deck(*P(sx, sy)):
                monsoon.shade(r, *P(sx, sy), -1, 1)
    for sx, sy, n in ((-100, 12, 9), (-76, 21, 6), (-48, 8, 5), (30, 22, 7), (-10, -37, 8), (90, 8, 6), (68, -30, 7), (-158, 8, 6)):
        for i in range(n):
            if deck(*P(sx + i, sy)):
                monsoon.shade(r, *P(sx + i, sy), 1, 1)
    for sx in range(-163, 57):
        px, py = P(sx, 26)
        if deck(px, py) and deck(px, py + 1):
            gap = (sx + 165) % 11 < 2
            monsoon.paint(r, px, py, "3" if gap else "5", "deck")
            monsoon.paint(r, px, py + 1, "2" if gap else "4", "deck")
            if deck(px, py - 1):
                monsoon.shade(r, px, py - 1, -1, 1)


def weather(r):
    for sx in range(-158, 56, 13):
        px, py = P(sx, 28)
        monsoon.streak(r, (px, py), (px, py + 4), -1)
    for sx in (-140, -90, 36, 70, 98, 112):
        px, py = P(sx, 29)
        monsoon.line(r, (px, py + 2), (px, py + 5), "k")


def waterline(r):
    """Mark what stands in the sea, for the foam and the cut into the swell."""
    h, w = r.ramp.shape
    for x in range(w):
        col = [y for y in range(h) if r.ramp[y, x] != "" and r.layer[y, x] not in ("super", "glow", "chain")]
        for y in col:
            if y + 1 >= h or r.ramp[y + 1, x] == "" or (y + 2 < h and r.ramp[y + 2, x] == ""):
                r.part[y, x] = "keel"
            if r.ramp[y - 1, x] == "" and r.part[y, x] in ("deck", "keel", "side"):
                r.part[y, x] = "keel"


def bite(r, sx, sy, rx, ry, seed, through=True, soot=12):
    """A real wound: plate torn away in a ragged star, its lip charred, the windward points catching light, soot trailing aft."""
    rng = np.random.default_rng(seed)
    spokes = np.where(np.arange(13) % 2, rng.uniform(.62, .86, 13), rng.uniform(1.0, 1.3, 13))
    cx, cy = P(sx, sy)
    for dy in range(-ry - 1, ry + 2):
        for n in range(soot):
            x, y = cx - rx - n, cy + dy
            if navy.solid(r, x, y) and r.layer[y, x] != "glow" and abs(dy) < ry * (1 - n / soot) + rng.uniform(0, 1.5):
                monsoon.shade(r, x, y, -1, 0)
    for y in range(cy - ry * 2, cy + ry * 2 + 1):
        for x in range(cx - rx * 2, cx + rx * 2 + 1):
            if not navy.solid(r, x, y):
                continue
            dx, dy = (x - cx) / rx, (y - cy) / ry
            a = (np.arctan2(dy, dx) / (2 * np.pi)) % 1 * 13
            i = int(a) % 13
            d = np.hypot(dx, dy) / (spokes[i] * (1 - a % 1) + spokes[(i + 1) % 13] * (a % 1))
            tip = max(spokes[i], spokes[(i + 1) % 13]) > 1.12 and dx + dy < -.3
            if d <= .7:
                if through and not (dy < -.1 and d > .46):
                    r.ramp[y, x] = r.layer[y, x] = r.part[y, x] = ""
                else:
                    monsoon.paint(r, x, y, "1" if through and d > .62 else "0", "damage")
            elif d <= 1:
                monsoon.paint(r, x, y, ("6" if d > .92 else "4") if tip and d > .84 else "x" if d < .88 else "1" if dx + dy > 0 else "X", "damage")
    if not through:
        for n, key in ((-2, "1"), (1, "2")):
            monsoon.line(r, (cx - rx // 2, cy + n), (cx + rx // 2, cy + n - 1), key, layer="damage", only="solid")
        monsoon.paint(r, cx + 1, cy, "k", "damage")


WOUNDS = {
    "hurt": [(-124, -41, 8, 5, 3, False), (-72, 27, 12, 11, 5, True), (-121, 2, 8, 6, 7, False), (72, 13, 6, 4, 9, False)],
    "ruin": [(-124, -41, 8, 5, 3, False), (-72, 27, 12, 11, 5, True), (-121, 2, 8, 6, 7, False), (72, 13, 6, 4, 9, False),
             (-8, -43, 12, 12, 11, True), (120, -18, 10, 8, 13, True), (-104, -41, 8, 5, 15, False),
             (104, -6, 6, 5, 19, False), (-100, 16, 7, 5, 21, False), (90, 14, 9, 6, 23, False)],
}


def details(r, state, lights="on"):
    plating(r)
    gallery(r, state)
    quay(r, lambda bay: bay % 5 != 3 and bay != 8)
    chevrons(r)
    seats(r)
    structures(r, state, lights)
    chains(r)
    weather(r)
    for wound in WOUNDS.get(state, []):
        bite(r, *wound)
    waterline(r)


def frame(state="intact"):
    r = forge.render(model(), SIZE, None, centre=CENTRE, clean=False)
    navy.tidy(r, 1)
    details(r, state)
    return r


def unlit(r):
    """The hull with every lamp and window out; the lights are a sprite of their own."""
    out = navy.clone(r)
    for y, x in zip(*np.nonzero(out.layer == "glow")):
        white = out.ramp[y, x] == "ivory"
        out.ramp[y, x], out.level[y, x], out.layer[y, x] = "gunmetal", 5 if white else 0, "super"
    return out


def only_glow(r, keep=lambda x, y, ramp: True):
    out = navy.clone(r)
    for y, x in zip(*np.nonzero(out.ramp != "")):
        if out.layer[y, x] != "glow" or not keep(x, y, out.ramp[y, x]):
            out.ramp[y, x] = out.layer[y, x] = out.part[y, x] = ""
    return out


def few(x, y, ramp):
    return ramp == "scarlet" or ((x // 7) * 31 + (y // 5) * 17) % 6 == 0


PIECES = [
    [(0, 0), (98, 0), (104, 20), (97, 34), (106, 52), (99, 70), (105, 92), (100, 122), (0, 122)],
    [(98, 0), (228, 0), (222, 16), (229, 30), (224, 44), (218, 52), (104, 52), (97, 34), (104, 20)],
    [(106, 52), (150, 52), (156, 60), (162, 122), (100, 122), (105, 92), (99, 70)],
    [(162, 52), (218, 52), (226, 62), (220, 82), (227, 100), (222, 122), (162, 122), (156, 60)],
    [(228, 0), (304, 0), (304, 122), (222, 122), (227, 100), (220, 82), (226, 62), (218, 52), (224, 44), (229, 30), (222, 16)],
]
STATES = ("intact", "hurt", "ruin")
_cache = {}


def lit(state):
    if state not in _cache:
        _cache[state] = frame(state)
    return _cache[state]


SINKS = [((1, .12), 3, [(-124, -43), (-121, 0), (-146, 14), (-96, 12)]), ((.1, -1), 5, [(-36, -50), (-10, -52), (46, -52)]), ((.35, -1), 7, [(-52, 18)]),
         ((-.35, -1), 9, [(34, 18)]), ((1, -.05), 11, [(104, -8), (84, -26), (74, 12), (114, -14)])]
STAGES = 6


def alight(r, fires, k):
    """Fires on a broken deck and the plate they light: warm iron round each, a tongue of flame over it."""
    for n, (sx, sy) in enumerate(fires):
        cx, cy = P(sx, sy)
        if not navy.solid(r, cx, cy):
            continue
        for dy in range(-4, 6):
            for dx in range(-7, 8):
                x, y, d = cx + dx, cy + dy, np.hypot(dx * .7, dy)
                if d > 5 or not navy.solid(r, x, y) or r.layer[y, x] == "glow":
                    continue
                if d < 2.4 and (dx + dy) % 2 == 0:
                    monsoon.paint(r, x, y, "o" if d < 1.5 else "k", "damage")
                else:
                    monsoon.shade(r, x, y, 2 if d < 3 else 1, 0)
        monsoon.fire(r, (cx, cy), k + n, small=n % 2 == 1)


def sinking(r, way, stage, seed, rise=False):
    """A piece going down by one side: the sea climbs across it and the plate at the water's edge runs dark and wet."""
    out = navy.clone(r)
    if not stage:
        return out
    ys, xs = np.nonzero(out.ramp != "")
    ux, uy = np.array(way) / np.hypot(*way)
    along, across = xs * ux + ys * uy, ys * ux - xs * uy
    reach = along.min() + (along.max() - along.min()) * stage / STAGES
    edge = reach + 2.6 * np.sin(across * .31 + seed) + 1.4 * np.sin(across * .83 + seed * 1.7)
    for x, y, a, e in zip(xs, ys, along, edge):
        if a < e:
            out.ramp[y, x] = out.layer[y, x] = out.part[y, x] = ""
        elif a < e + 1.6:
            out.ramp[y, x], out.level[y, x], out.layer[y, x], out.part[y, x] = "gunmetal", 0, "hull", "keel"
        elif a < e + 4.5 and out.layer[y, x] != "glow":
            monsoon.shade(out, x, y, -2 if a < e + 3 else -1, 0)
            if out.part[y, x] == "keel":
                out.part[y, x] = "deck"
    if rise:
        lift = (0, 1, 2, 3, 4, 5)[stage]
        h, w = out.ramp.shape
        for x in range(w):
            col = [y for y in range(h) if out.ramp[y, x] != ""]
            if not col or x < PIVOT[0] + 60:
                continue
            low = col[-1]
            for n in range(1, min(lift, 4) + 1):
                if low + n < h:
                    out.ramp[low + n, x], out.level[low + n, x] = ("scarlet", 1 if n == 1 else 0) if n < min(lift, 4) else ("gunmetal", 0)
                    out.layer[low + n, x], out.part[low + n, x] = "hull", "keel" if n == min(lift, 4) else "side"
            out.part[low, x] = "side"
        for field in (out.ramp, out.level, out.layer, out.height, out.part):
            field[:-lift] = field[lift:].copy()
            field[-lift:] = "" if field.dtype == object else 0
    solid = out.ramp != ""
    if (out.part == "keel").sum() > solid.sum() * .5:
        out.part[(out.part == "keel") & (out.layer != "hull")] = "deck"
    return out


def frames():
    return [unlit(lit(state)) for state in STATES]


def wreck_frames():
    battered = unlit(lit("ruin"))
    for n, (sx, sy) in enumerate([(-110, -30), (-40, 16), (36, -44), (84, 8), (-20, -40), (100, -30)]):
        monsoon.burst(battered, P(sx, sy), 8, 80 + n)
    out = []
    for n, (polygon, (way, seed, fires)) in enumerate(zip(PIECES, SINKS)):
        whole = monsoon.piece(battered, polygon, 30 + n)
        for stage in range(STAGES):
            burning = navy.clone(whole)
            alight(burning, fires, stage)
            out.append(sinking(burning, way, stage, seed, rise=n == 4))
    return out


def light_frames():
    return [only_glow(lit("intact"), few), only_glow(lit("intact")), only_glow(lit("hurt")), only_glow(lit("ruin"), few)]


LAYERS = ["waterline", "hull", "deck", "super", "chain", "damage", "markings", "glow"]


def jobs(craft):
    import importlib
    parts = importlib.import_module("craft.leviathan_parts")

    def hull():
        craft("leviathan", "bosses", [100] * 3, [("intact", 0, 0), ("hurt", 1, 1), ("ruin", 2, 2)], LAYERS, pivots=[("pivot", [(0, PIVOT[0], PIVOT[1] + int(KEEL))])])

    out = {"leviathan": hull}
    for name, (size, pivot, durations, tags) in parts.SHEETS.items():
        def job(name=name, size=size, pivot=pivot, durations=durations, tags=tags):
            parts.PART, parts.SIZE = name, size
            craft("leviathan_parts", "bosses", durations, tags, LAYERS if name == "wreck" else LAYERS[1:], name="leviathan_" + name,
                  pivots=[("pivot", [(0, *pivot)])])
        out["leviathan_" + name] = job
    return out
