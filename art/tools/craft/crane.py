"""THE CRANE-MAN: a round harbour-yellow cab on a steel plinth with the man in his red cap at the window, asleep, heaving, working his two levers and hailing his crate with a glove flung clear of the cab, both hands in the air;
a long thin lattice jib, worn and rusty, in thirty-three steps from straight left to straight up; a steel link of its chain; and his container, number 07, whole, battered, and broken adrift."""
import math

import numpy as np

from craft import navy, squadron as sq
from craft import troupe

INK = sq.Livery(
    [("steel", 0, "012345"), ("brass", 0, "uvwxyz"), ("oxblood", 0, "ABCDEF"), ("copper", 0, "mnopqr"), ("ivory", 0, "ghijkl"), ("slate", 0, "abcde"), ("scarlet", 0, "RSTUV"),
     ("spume", 0, "WXYZ")],
    {}, ("steel", "brass", "oxblood", "spume"), {})

CAB = (40, 40)
MID = 19.5
WINDOW = (12, 14)
RUST = [(8, 12), (10, 9), (30, 12), (29, 27), (30, 25), (11, 30), (14, 31), (21, 6), (24, 31)]

BODY = ["...cdddjjdddc...",
        "..cdddjkkjdddc..",
        "..cdddjkkjdddc..",
        "..ccddddddddcc..",
        "..cccddddddccc.."]
DOZE = ["................",
        "................",
        "....STTTTS......",
        "...STTTTTTS.....",
        "..RSSSSSSSSR....",
        "...RRRRRRRR.....",
        "...pqqrrqqp.....",
        "....pq11qp......",
        ".....pqqp.......",
        "...cdddjjdddc...",
        "..cdqqqqqqqqdc..",
        "..cdpqqqqqqpdc..",
        "..ccddddddddcc..",
        "..cccddddddccc.."]
HEAD = {"left": [".....STTTTS.....",
                 "....STTTTTTS....",
                 "...RSSSSSSSS....",
                 "....qrrrrrrq....",
                 "....0lrr0lrq....",
                 "....qrrrrrrq....",
                 ".....qr11rq.....",
                 "......qqqq......"],
        "wide": [".....STTTTS.....",
                 "....STTTTTTS....",
                 "....SSSSSSSS....",
                 "....lllrrlll....",
                 "....l0lrrl0l....",
                 "....qrrrrrrq....",
                 ".....q0000q.....",
                 "......q00q......"],
        "grit": [".....STTTTS.....",
                 "....STTTTTTS....",
                 "...RSSSSSSSS....",
                 "....q00rr00q....",
                 "....0lrr0lrq....",
                 "....qrrrrrrq....",
                 ".....ql0l0q.....",
                 "......qqqq......"]}
LEVER = ["T", "4", "4", "4", "4", "4"]
MITT = [".ll.", "llll", "lllk", ".kj."]


def turret():
    r = troupe.blank(CAB)
    for y in range(3, 37):
        for x in range(3, 37):
            rim = x in (3, 36) or y in (3, 36)
            INK.paint(r, x, y, ("3" if x == 3 or y == 3 else "0") if rim else "1")
    for x, y in ((5, 5), (34, 5), (5, 34), (34, 34)):
        INK.stamp(r, (x, y), ["3"])
    for y in range(40):
        for x in range(40):
            dx, dy = x - MID, y - MID
            far = max(abs(dx), abs(dy), (abs(dx) + abs(dy)) * .7)
            if far > 15:
                continue
            lit = -(dx + dy) / (abs(dx) + abs(dy) + .01)
            INK.paint(r, x, y, "0" if far > 14 else ("x" if lit > .55 else "v") if far > 12.6 else "v" if lit < -.5 and far > 9 else "w")
    INK.stamp(r, (26, 8), ["232", "323", "232"], only="solid")
    for x, y in ((8, 19), (31, 20), (19, 32)):
        INK.stamp(r, (x, y), ["v"], only="solid")
    for x, y in RUST:
        INK.stamp(r, (x, y), ["on", "no"], only="solid")
    x0, y0 = WINDOW
    for y in range(16):
        for x in range(16):
            if (x in (0, 15)) + (y in (0, 15)) < 2:
                INK.paint(r, x0 + x, y0 + y, "4" if (x == 0 or y == 0) else "2" if x in (0, 15) or y in (0, 15) else "0")
    return r


def man(r, rows, dy=0):
    INK.stamp(r, (WINDOW[0], WINDOW[1] + 1 + dy), rows)


def hand(r, x, y, rows=("lk", "kj")):
    INK.stamp(r, (WINDOW[0] + x, WINDOW[1] + y), list(rows))


def arm(r, a, b, key="q"):
    for x, y in navy.line((WINDOW[0] + a[0], WINDOW[1] + a[1]), (WINDOW[0] + b[0], WINDOW[1] + b[1])):
        INK.stamp(r, (x, y), [key + key])


def cab(mood, beat=0):
    r = turret()
    if mood == "doze":
        man(r, DOZE if not beat else DOZE[:1] + DOZE[:-1])
        return r
    lean = -1 if mood == "heave" else 0
    face = {"heave": "grit", "work": "left", "up": "wide"}[mood]
    INK.stamp(r, (WINDOW[0] + lean, WINDOW[1] + 2 - (mood == "up")), HEAD[face])
    INK.stamp(r, (WINDOW[0], WINDOW[1] + 10), BODY)
    if mood == "heave":
        INK.stamp(r, (WINDOW[0] + 2, WINDOW[1] + 5), LEVER)
        arm(r, (5, 11), (2, 8))
        arm(r, (9, 12), (3, 9))
        hand(r, 1, 6)
        hand(r, 2, 8)
    elif mood == "work":
        hails = beat == 2
        for x, up in ((2, beat % 2), (13, 1 - beat % 2)):
            INK.stamp(r, (WINDOW[0] + x, WINDOW[1] + 7 + 2 * up), LEVER[:4 + 2 * (1 - up)])
            if hails and x < 8:
                continue
            arm(r, (4 if x < 8 else 10, 11), (x - (x > 8), 9 + 2 * up))
            hand(r, x - (x > 8), 7 + 2 * up)
        if hails:
            for dy, key in enumerate("edc"):
                arm(r, (4, 10 + dy), (-9, 5 + dy), key)
            INK.stamp(r, (0, WINDOW[1] + 4), MITT)
    else:
        for side in (-1, 1):
            x, top = (1 if side < 0 else 13), -4 + (beat if side < 0 else 1 - beat)
            arm(r, (x - side, 11), (x, 4), "d")
            arm(r, (x, 4), (x, top + 3), "d")
            INK.stamp(r, (WINDOW[0] + x - 1, WINDOW[1] + top), ["l.ll", "llll", ".lk."] if side > 0 else ["ll.l", "llll", ".kl."])
    return r


STEPS = 33
REACH = (104.0, 104.0 * .72)
FOOT = 14.0


def tip(k):
    a = k / (STEPS - 1) * math.pi / 2
    return 116 - REACH[0] * math.cos(a), 116 - REACH[1] * math.sin(a), a


def jib(k):
    r = troupe.blank((232, 232))
    tx, ty, a = tip(k)
    fx, fy = 116 - FOOT * math.cos(a), 116 - FOOT * .72 * math.sin(a)
    length = math.hypot(tx - fx, ty - fy)
    ux, uy = (tx - fx) / length, (ty - fy) / length
    nx, ny = -uy, ux
    if nx + ny > 0:
        nx, ny = -nx, -ny
    def at(s, side):
        half = 3.6 - 2.2 * s
        return round(fx + ux * length * s + nx * half * side), round(fy + uy * length * s + ny * half * side)
    bays = max(6, round(length / 7))
    for i in range(bays):
        s0, s1 = i / bays, (i + 1) / bays
        worn = "o" if (i * 7 + k) % 5 == 3 else "v"
        INK.run(r, at(s0, 1 if i % 2 else -1), at(s1, -1 if i % 2 else 1), worn, only=None)
    for side, key in ((-1, "v"), (1, "w")):
        for i in range(bays):
            s0, s1 = i / bays, (i + 1) / bays
            worn = "o" if (i * 3 + k + side) % 13 == 5 else "x" if side > 0 and (i + k // 3) % 3 == 0 else key
            INK.run(r, at(s0, side), at(s1, side), worn, only=None)
    INK.run(r, at(0, -1), at(0, 1), "v", only=None)
    for side in (-1, 1):
        INK.paint(r, *at(0, side), "3")
    cx, cy = round(tx), round(ty)
    INK.stamp(r, (cx - 2, cy - 2), [".343.", "34543", "35053", "23432", ".232."])
    return r


DIGITS = [[".kk.", "k..k", "k..k", "k..k", "k..k", ".kk."], ["kkkk", "...k", "..k.", "..k.", ".k..", ".k.."]]
BOX = (4, 4, 40, 28)
ROOF = 21


def crate(hurt=False):
    r = troupe.blank((48, 36))
    x0, y0, w, h = BOX
    for y in range(h):
        for x in range(w):
            if y < ROOF:
                key = "E" if y == 0 or x == 0 else "C" if x == w - 1 or y == ROOF - 1 else "C" if x % 5 == 2 else "D"
            else:
                key = "A" if y == h - 1 or x in (0, w - 1) else "B" if x % 5 == 2 else "C" if y == ROOF else "B"
            INK.paint(r, x0 + x, y0 + y, key)
    for x, y in ((0, 0), (w - 3, 0), (0, ROOF - 3), (w - 3, ROOF - 3)):
        INK.stamp(r, (x0 + x, y0 + y), ["443", "432", "322"])
    for x in (17, 22):
        INK.stamp(r, (x0 + x, y0 + ROOF + 1), ["3", "2", "2", "2", "2"])
    for i, rows in enumerate(DIGITS):
        INK.stamp(r, (x0 + 6 + i * 6, y0 + 8), rows)
    INK.stamp(r, (x0 + 27, y0 + 6), ["..BB....", ".BAABE..", "BAAAABE.", ".BAAABE.", "..BBBE..", "...EE..."])
    INK.stamp(r, (x0 + 7, y0 + 1), ["x" * 26, "w" * 26])
    INK.stamp(r, (x0 + 17, y0 - 2), ["345543", "234432", ".3443."])
    if hurt:
        INK.stamp(r, (x0 + 3, y0 + 12), ["..BBB.....", ".BAAABBE..", "BAAAAAABE.", ".BAAAABE..", "..BBAABE..", "...BBBE...", "....EE...."])
        INK.stamp(r, (x0 + 17, y0 + 4), ["1.11..", ".1111.", "111011", ".1111.", "..11.."])
        INK.stamp(r, (x0 + 33, y0 + 15), ["..11.", ".1101", "11111", ".111."])
        INK.stamp(r, (x0 + w - 4, y0), ["----", ".---", "..--", "...-"])
        INK.stamp(r, (x0 + 6, y0 + 8), ["....", "...-", "....", "-...", "....", "...."])
        INK.stamp(r, (x0 + 6, y0 + 8), ["....", "...D", "....", "D...", "....", "...."])
        INK.stamp(r, (x0 + 24, y0 + 1), ["x" * 5 + "....", "w" * 3 + "vxxxxx", "....wwwww"])
    return r


def adrift(bob=0):
    whole, r = crate(True), troupe.blank((48, 36))
    x0, y0, w, h = BOX
    for y in range(ROOF):
        lean = (y * 3) // ROOF - 1
        for x in range(w):
            sunk = x * .8 + y * 1.1 - 36 - bob * 2 + ((x * 7 + y * 3) % 5) * .6
            sx, sy = x0 + x + lean, y0 + 5 + y + (x * 3) // w
            if whole.ramp[y0 + y, x0 + x] == "" or sunk > 2 or (y < 2 and x > 6):
                continue
            if sunk > -1:
                INK.paint(r, sx, sy, "X" if (x + y) % 3 else "W")
            else:
                r.ramp[sy, sx], r.level[sy, sx], r.layer[sy, sx] = whole.ramp[y0 + y, x0 + x], max(0, whole.level[y0 + y, x0 + x] - (sunk > -5)), "hull"
    INK.stamp(r, (x0 + 1, y0 + 8), ["000", "0100", "0110", "000"])
    troupe.outline(INK, r, "W", only=lambda x, y: (x * 3 + y * 5) % 4 == 0)
    return r


def jobs():
    def house():
        troupe.save("crane_cab", CAB, [("doze", [cab("doze"), cab("doze", 1)], 1100), ("heave", [cab("heave")], 550), ("work", [cab("work"), cab("work", 1), cab("work"), cab("work", 2)], 260),
                                       ("up", [cab("up"), cab("up", 1)], 140)], INK)

    def boom():
        troupe.save("crane_jib", (232, 232), [("turn", [jib(k) for k in range(STEPS)], 100)], INK)

    def link():
        r = troupe.blank((4, 4))
        INK.stamp(r, (1, 1), ["54", "43"])
        troupe.save("crane_chain", (4, 4), [("knot", [r], 100)], INK)

    def box():
        troupe.save("crane_crate", (48, 36), [("whole", [crate()], 100), ("hurt", [crate(True)], 100), ("adrift", [adrift(), adrift(1)], 620)], INK)
    return {"crane_cab": house, "crane_jib": boom, "crane_chain": link, "crane_crate": box}
