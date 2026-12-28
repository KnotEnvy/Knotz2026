"""ALBATROSS, the red fleet's old lady: a six-engined flying boat from a grander age, patched, proud and far too big. Her hull and her wing."""
import numpy as np

from craft.albatross import Plate, ramp, sheet

SIZE, CENTRE, DROOP = (208, 156), (104, 78), .09
ENGINES = (-60, -29), (-41, -31), (-22, -33), (22, -33), (41, -31), (60, -29)
LEANS = -1, -.5, 0, .5, 1
CHINE = (-75, 2), (-73, 5.4), (-70, 8), (-64, 10.4), (-56, 12.2), (-47, 13), (10, 13), (13, 12.4), (14, 10.2), (30, 9.5), (44, 8), (58, 6), (70, 4.5), (74, 3)
DECK = (-74, 1), (-72, 3.6), (-69, 6), (-63, 8.4), (-55, 10.2), (-46, 11), (13, 11), (14, 10.2), (30, 9.5), (44, 8), (58, 6), (70, 4.5), (74, 3)
LEADING = (0, -35), (13, -35), (62, -32), (86, -29.5), (95, -27.5), (98, -25), (100, -22)
TRAILING = (0, -7), (13, -7), (40, -7.5), (62, -9), (86, -12), (95, -13.5), (98, -15), (100, -18)
TAIL_LEADING = (0, 53), (8, 53), (30, 56), (33, 58)
TAIL_TRAILING = (0, 69), (30, 68), (33, 66)
Z = dict(float=1, chine=2, deck=4, glass=5, tail=5, dome=7, wing=8, fin=9, pod=11)
SEATS = (0, -62), (0, 7), (0, 65)
BONE = 6

NACELLE = """
.deeddc.
effeddcba
wWwwttgui
wWwwttgui
effeddcba
effeddcba
deeddccba
cddccbbaa
abaabaaba
544333221
544333221
443333221
443333221
.4433322.
.4433322.
.4433221.
.4433221.
.4433221.
..43321..
..43321..
..43221..
..4321...
...321...
...32....
...21....
"""
COCKPIT = """
...bbbbbbbbbbb...
..bmmlbmllblllb..
.bmmllbmllbllkkb.
bmmllkbllkbllkkjb
bmllkkbllkbllkjjb
bllkkjblkkblkkjjb
.blkjjbkkjbkkjjb.
..bbbbbbbbbbbbb..
"""
TARP = """
.ggggg.
gtwwttg
gwwtttg
gtttttu
gttttgu
gttgguu
.guuuu.
"""
CREST = """
..ttwtt..
.twwwwwt.
tw3www3wt
t33w3w33t
tww333wwt
twww3wwwt
.twwwwwt.
..ttttt..
"""
NUMBER = """
.tt...t.
t..t.tt.
t..t..t.
t..t..t.
t..t..t.
.tt..ttt
"""
STAINS = ("-.. -=. -=. .=. .=- .-. .-. ..-", ".-. .=. -=. -=. .=. .=- .-.", "..- .=- .=. .=. -=. .=. .-. .-. -..", ".-. -=. -=. .=. .=. .-.", "-.. -=. .=. .=- .=. ..- ..-", ".-. .=. .=- .=. -=. -..")
PATCHES = ((-37, -27, 9, 7, "2"), (46, -23, 10, 7, "B"), (15, -31, 6, 5, "d"), (-94, -19, 5, 4, "B"), (-7, 34, 5, 8, "2"), (16, 58, 8, 6, "2"))
BITES = ((70, -27), (71, -27), (75, -22), (74, -21), (75, -21), (70, -15), (72, -11), (73, -11), (-75, -26), (-74, -26), (-70, -19), (-70, -18), (-71, -18), (-73, -12),
         (-74, -12), (-75, -13), (-9, 46), (-8, 46), (2, 48), (3, 48), (7, 47))


def blank():
    return Plate(*SIZE, *CENTRE)


def bone(p, mask):
    """Paint over the red: the same light, in the fleet's bone."""
    mask = mask & p.solid & (p.ink < BONE)
    p.ink[mask] += BONE


def seat(p, cx, cy, r=6.6):
    """The ring a blister sits in, with the dark of the well inside it."""
    far = np.hypot(p.X - cx, p.Y - cy)
    ring, well = (far <= r) & (far > r - 1.5), far <= r - 1.5
    p.fill(ring, "c", Z["dome"])
    p.fill(ring & (p.X - cx + p.Y - cy < -3), "e")
    p.fill(ring & (p.X - cx + p.Y - cy > 4), "b")
    p.fill(well, "a", Z["deck"])
    p.fill(well & (p.X - cx + p.Y - cy > 3), "b")


def plate(p, x, y, w, h, key, only):
    """A patch riveted on at some other time: its own red, a lit upper edge, a shut lower one."""
    here = (p.X >= x) & (p.X < x + w) & (p.Y >= y) & (p.Y < y + h) & only
    p.fill(here, key)
    p.tone(here & ((p.Y == y + h - 1) | (p.X == x + w - 1)), -1)
    if key in "0123":
        p.tone(here & (p.Y == y) & (p.X < x + w - 1), 1)
    for cx, cy in ((x + 1, y + 1), (x + w - 2, y + 1), (x + 1, y + h - 2), (x + w - 2, y + h - 2)):
        p.tone(here & (p.X == cx) & (p.Y == cy), -1)


def hull():
    p = blank()
    x, y = p.X, p.Y
    chine, deck = np.round(ramp(CHINE, y)), np.round(ramp(DECK, y))
    inside = (y >= -75) & (y <= 74)
    low, top = inside & (np.abs(x) <= chine), inside & (np.abs(x) <= deck)
    p.fill(low & (x < 0), "3", Z["chine"])
    p.fill(low & (x > 0), "1", Z["chine"])
    p.fill(top, "3", Z["deck"])
    p.fill(top & (x <= -deck + 3), "4")
    p.fill(top & (x >= deck - 4), "2")
    p.fill(top & (x == deck) & (deck < chine), "1")
    p.fill(low & (x == -chine) & (y < 14), "4")
    p.fill(low & (x == chine), "0")
    p.fill(top & (x == -1) & (y > 15) & (y < 57), "4")
    for px, py, w, h, key in PATCHES:
        plate(p, px, py, w, h, key, top & (y > 0))
    bone(p, low & (y <= -72))
    bone(p, top & (y >= 46) & (y <= 48))
    for side in (-1, 1):
        stub = (x * side >= 8) & (x * side <= 22) & (y >= 24) & (y <= 34) & ~((x * side > 20) & ((y < 26) | (y > 32)))
        p.fill(stub & ~top, "3" if side < 0 else "2", Z["deck"])
        p.fill(stub & ~top & (y == 24), "4" if side < 0 else "3")
        p.fill(stub & ~top & ((y == 34) | (x * side == 22)), "2" if side < 0 else "1")
        p.stamp(side * 17 - 3, 26, TARP)
    for k in range(6):
        for side in (-1, 1):
            p.stamp(side * 5 - 1, 17 + k * 5, "aa")
            p.stamp(side * 5 - 1, 17 + k * 5, "DE" if side < 0 else "DC", glow=True)
    p.stamp(-8, -56, COCKPIT, Z["glass"])
    p.stamp(-3, -46, "bbbbbbb bdccccb bccccbb bbbbbbb")
    p.stamp(-10, -43, "tw. w3t .tt")
    p.stamp(8, -43, "gt. t2g .gu")
    p.stamp(-1, -71, "cb bb")
    p.stamp(-4, 51, "bcccb bcddb bbbbb")
    for cx, cy in SEATS:
        seat(p, cx, cy)
    for bx, by in BITES:
        if abs(bx) < 20 and p.char(bx, by):
            p.stamp(bx, by, "3" if bx < 3 else "2")
    return p


def tailplane():
    p = blank()
    x, y = p.X, p.Y
    span = np.abs(x)
    lead, trail = np.round(ramp(TAIL_LEADING, span)), np.round(ramp(TAIL_TRAILING, span))
    plane = (span <= 33) & (y >= lead) & (y <= trail)
    p.fill(plane, "3", Z["tail"])
    p.fill(plane & (y <= lead + 1), "4")
    p.fill(plane & (y >= trail - 5), "2")
    p.fill(plane & (y == trail), "1")
    for px, py, w, h, key in PATCHES:
        plate(p, px, py, w, h, key, plane & (y > 50) & (span > 13))
    for side in (-1, 1):
        fin = (x * side >= 32) & (x * side <= 34) & (y >= 48) & (y <= 72)
        p.fill(fin, "3", Z["fin"])
        p.fill(fin & (x == side * 33 - 1), "4")
        p.fill(fin & (x == side * 33 + 1), "1")
        p.fill(fin & (y >= 63) & (x != side * 33 - 1), "2")
        bone(p, fin & (y <= 53))
        p.fill(plane & (y >= trail - 5) & (x * side == 11), "1")
    return p


def skin():
    """The bare wing, level: three calm planes from the leading edge back, her bands, her crest and her number."""
    p = blank()
    x, y = p.X, p.Y
    span = np.abs(x)
    lead, trail = np.round(ramp(LEADING, span)), np.round(ramp(TRAILING, span))
    wing = (span <= 100) & (y >= lead) & (y <= trail)
    hinge = trail - np.maximum(3, np.round((trail - lead) * .22))
    p.fill(wing, "3", Z["wing"])
    p.fill(wing & (y <= lead + 3), "4")
    p.fill(wing & (y >= hinge), "2")
    p.fill(wing & (y == trail), "1")
    p.fill(wing & (x >= 99), "1")
    p.fill(wing & (y > hinge) & np.isin(span, (13, 65, 96)), "1")
    for x0, x1 in ((-91, -86), (-53, -49), (-31, -28), (-12, -8)):
        p.fill(wing & (x >= x0) & (x <= x1) & (y == lead), "5")
    for px, py, w, h, key in PATCHES:
        plate(p, px, py, w, h, key, wing & (y < 0))
    bone(p, wing & (span >= 70) & (span <= 75))
    for bx, by in BITES:
        if abs(bx) > 20 and wing[by + p.cy, bx + p.cx]:
            p.ink[by + p.cy, bx + p.cx] -= BONE
    p.stamp(-91, -25, CREST)
    p.stamp(79, -24, NUMBER)
    walk = wing & (span > 13) & (span < 57) & (y >= -12) & (y <= -11)
    p.fill(walk, "c")
    p.fill(walk & (y == -11), "b")
    p.fill(wing & (span > 13) & (span < 57) & (y == -13) & (span % 5 == 0), "f")
    p.stamp(0, -31, "f")
    p.stamp(1, -30, "-")
    for cx in (-7, 5):
        p.stamp(cx, -26, "bcb cdc bcb")
    p.stamp(-5, -20, "-----------")
    p.stamp(-5, -19, "-.........- -.........- -.........- -.........- -.........- -.........-")
    p.stamp(-5, -13, "-----------")
    return p


def floats(p, lean):
    """Under each tip, a float: only its bow and its stern show past the wing."""
    for side in (-1, 1):
        dy = int(np.floor(side * 86 * DROOP * lean + .5))
        lead, trail = int(round(ramp(LEADING, 86))) + dy, int(round(ramp(TRAILING, 86))) + dy
        under = Plate(*SIZE, *CENTRE)
        under.stamp(side * 86 - 3, lead - 5, "..434.. .44321. 4433221 4433221 4433221 4433221", Z["float"])
        under.stamp(side * 86 - 3, trail - 1, "3322211 3322211 .32211. .32211. ..221.. ...1...", Z["float"])
        p.lay(under, under=True)


SPLIT = 50
AILERON = 64, 92


def ailerons(p, lean):
    """She steers into a bank: the aileron of the wing going down stands up into the light, the other hangs in its own shade."""
    span = np.abs(p.X)
    edge = np.round(ramp(TRAILING, span)) + np.floor(p.X * DROOP * lean + .5)
    for side in (-1, 1):
        up = side * lean
        flap = (p.z == Z["wing"]) & (p.X * side >= AILERON[0]) & (p.X * side <= AILERON[1]) & (p.Y > edge - 2 - 2 * abs(up)) & (p.Y <= edge)
        if up:
            p.tone(flap, 1 if up > 0 else -1)


def wing(lean=0, pods=False):
    """The whole wing in one bank: the nacelles throw their shadows on it and are then taken off again, since each is a part of its own."""
    bare = skin().shear(lean, DROOP)
    p = bare.copy()
    for slot, (mx, my) in enumerate(ENGINES):
        dy = int(np.floor(mx * DROOP * lean + .5))
        trail = int(round(ramp(TRAILING, abs(mx)))) + dy
        rows = STAINS[slot].split()
        p.stamp(mx - 1, trail - len(rows), rows, only=p.z == Z["wing"])
        bare.stamp(mx - 1, trail - len(rows), rows, only=bare.z == Z["wing"])
        p.stamp(mx - 4, my - 6 + dy, NACELLE, Z["pod"])
    shade = p.cast(only=p.z == Z["wing"])
    if not pods:
        bare.tone(shade, -1)
        p = bare
    ailerons(p, lean)
    floats(p, lean)
    p.cast(only=p.z == Z["float"], reach=7)
    for side, key in ((-1, "#"), (1, "H")):
        dy = int(np.floor(side * 99 * DROOP * lean + .5))
        p.stamp(side * 99, -21 + dy, key, glow=True)
    return p


def part(p, side):
    """The middle of the wing (side 0) or one of its outer panels."""
    keep = np.abs(p.X) <= SPLIT if not side else p.X * side > SPLIT
    out = p.copy()
    out.ink[~keep] = out.glow[~keep] = -1
    out.z[~keep] = 0
    return out


GASH = """
.....00......
...00000.....
..00100000...
.0edddd000...
.0001000000..
000010000000.
.00001000000.
0edddddddd00.
.00010000000.
.000010000000
.00001000000.
.0000100000..
0eddddddd00..
.0001000000..
.000010000...
..00010000...
.000001000...
.0edddddd0...
..0001000....
..00001000...
...000000....
..00edd00....
...00000.....
....000......
"""
HOLE = """
..00.....
.00000.0.
001000000
0edddd000
.0010000.
.0001000.
..0eddd0.
...0000..
"""
LIPS = ((-9, 18, "5"), (-10, 22, "5"), (-9, 27, "4"), (-10, 32, "5"), (-8, 14, "4"), (-4, 14, "5"), (2, 21, "1"), (3, 29, "1"), (2, 37, "0"), (1, -45, "5"), (4, -46, "4"), (10, -42, "1"),
        (-11, 24, "4"), (-11, 25, "3"))
EMBERS = (
    ((-7, 19, ".P. OQP PRQ .QO"), (-5, 30, "O.. QP. RQO"), (4, -42, ".O. PQO QRP")),
    ((-7, 19, "P.. QPO PRQ OQ."), (-5, 29, ".P. OQ. QRP .Q."), (4, -42, "O.. QP. RQO")),
    ((-7, 18, ".O. .PO OQP QRQ .P."), (-5, 30, ".O. PQO QRP"), (5, -43, "P. QO RQ QP")),
)

def opened(beat):
    """Her hull with the plates off: ribs, and fire going between them."""
    p = hull()
    for x, y, rows in ((-10, 15, GASH), (1, -45, HOLE)):
        p.stamp(x, y, rows, Z["chine"])
    dark = p.z == Z["chine"]
    p.glow[dark & (np.abs(p.X) < 11)] = -1
    for x, y, key in LIPS:
        p.stamp(x, y, key)
    for x, y, rows in EMBERS[beat]:
        p.stamp(x, y, rows, glow=True)
    return p


def body(p):
    return p.lay(tailplane(), under=True)


def whole(lean=0, gashed=False):
    p = body(opened(0) if gashed else hull())
    p.cast(only=p.z < Z["tail"])
    p.lay(wing(lean, True))
    p.cast(only=p.z < Z["wing"])
    return p


def shut():
    p = body(hull())
    p.cast(only=p.z < Z["tail"])
    return p


def hulls():
    """Shut, then open and burning inside. The wing's shadow lies on her back in every one."""
    out = []
    for p in (hull(), *(opened(k) for k in range(3))):
        body(p)
        p.cast(only=p.z < Z["tail"])
        over = p.copy().lay(wing(0, True))
        p.tone(over.cast(only=over.z < Z["wing"]), -1)
        out.append(p)
    return out


def build():
    sheet("giant", hulls(), [100, 110, 110, 110], [("shut", 0, 0), ("open", 1, 3)])
    wings = [wing(lean) for lean in LEANS]
    sheet("giant_wing", [part(p, 0) for p in wings], [100] * len(LEANS), [("bank", 0, len(LEANS) - 1)])
    sheet("giant_panel", [part(p, side) for side in (-1, 1) for p in wings], [100] * 2 * len(LEANS), [("left", 0, len(LEANS) - 1), ("right", len(LEANS), 2 * len(LEANS) - 1)])
