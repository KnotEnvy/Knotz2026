"""What can be shot off ALBATROSS and who sails in her: six engines and their propellers, the gunners' blisters, her crew, her pennant."""
import numpy as np

from craft.albatross import Plate, sheet
from craft.giant import NACELLE, Z

POD = 15, 33, 7, 8
HIT = """
.deeddc.
effaddcba
wWwaatgui
wWwwaagui
effedacba
efaeddcba
deaaaccba
cdda0bbaa
aba00aaba
544013221
544103221
443102221
443310221
.4431022.
.4430122.
.4431021.
.4430121.
.4431021.
..43011..
..43101..
..4301...
..4311...
...311...
...31....
...11....
"""
DEAD = """
..c...d..
.cXaVabX.
cXVaVXaaXb
uwXaaVXgXb
.tXVaXVXu
cXaVbaVaXb
XaVVaaVaX
bVXaVVXaVa
.aVVaVaVa.
.XVXVVXVX
.XYXVXVXV
.XYXXVXVV
.YXXVXXVV
..YXXXVV.
..YXXVVV.
..XXXVVV.
..YXXVV..
..XXVVV..
...XXVV..
...XVVV..
...XXV...
...XVV...
....XV...
....XV...
....V....
"""
TORN = """
..........
..........
..........
..........
..........
..........
.b.....c..
bab.b.aab.
.aVbaVaaV.
.XVaVVaVX
.XYaVaVVV
.XYXaVXVV
.YXXVXXVV
..YXXXVV.
..YXXVVV.
..XXXVVV.
..YXXVV..
..XXVVV..
...XXVV..
...XVVV..
...XXV...
...XVV...
....XV...
....XV...
....V....
"""
FLAMES = (
    ("..P..", ".OQP.", ".PRQO", "OQRQP", ".PQPO", ".OPO.", "..ON.", "..N..", ".N...", ".M..."),
    (".....", "..PO.", ".PQP.", "OQRQ.", "PRRQO", ".PQPO", ".OPN.", ".NO..", "..N..", "..M.."),
    (".P...", ".QO..", "OQPO.", ".PRQP", "OQRQO", ".OQP.", ".NPO.", "..NN.", "...N.", "...M."),
)
BLADES = 3
DOME = """
...lllll...
..lmmlllk..
.lmmmllkkk.
llmmlllkkkj
llmllllkkkj
lllllkkkkkj
llllkkkkkjj
lkkkkkkkkjj
.kkkkkkkjj.
..kkkkjjj..
...jjjjj...
"""
SHARDS = """
....00.....
..000000k..
.0000000kk.
000000000kj
00000000kkj
0000000lkkj
000000lkkjj
l0000lkkkjj
.lkllkkkjj.
..kkkkjjj..
...jjjjj...
"""
WAYS = 16


def pod(rows, *extra):
    p = Plate(*POD)
    p.stamp(-4, -6, rows, Z["pod"])
    for x, y, more, glow in extra:
        p.stamp(x, y, more, glow=glow)
    return p


def engines():
    """Whole, hit and leaking, burning with her plates peeled back, burnt black, and the stump when it has torn away."""
    burning = [pod(DEAD, (-2, -3, list(rows), True)) for rows in FLAMES]
    return [pod(NACELLE), pod(HIT), *burning, pod(DEAD), pod(TORN)], [100, 100, 80, 80, 80, 100, 100], \
        [("whole", 0, 0), ("hit", 1, 1), ("burning", 2, 4), ("black", 5, 5), ("torn", 6, 6)]


def disc(beat):
    """A turning propeller seen from above: a pale blur three rows deep whose glints run out along it."""
    p = Plate(19, 13, 9, 10)
    for x in range(-8, 9):
        far = abs(x)
        if far < 2:
            continue
        turn = (far + beat * 2) % 8
        if turn != 5:
            p.stamp(x, -8, "W" if turn < 2 else "e" if far == 8 else "f")
        if turn in (1, 2, 3, 4) and far < 8:
            p.stamp(x, -9, "f" if turn == 2 else "e")
        if turn in (6, 7, 0) and far < 7:
            p.stamp(x, -7, "d" if turn == 7 else "e")
    p.stamp(-1, -9, ".w. wWt .g.")
    return p


def blades(turn):
    """The same propeller slow enough to count: three blades, the near ones a row up and the far ones a row down."""
    p = Plate(19, 13, 9, 10)
    for k in range(BLADES):
        angle = turn + k * 2 * np.pi / BLADES
        reach, near = int(round(8 * np.cos(angle))), np.sin(angle)
        row = -9 if near > .35 else -7 if near < -.35 else -8
        for x in range(min(0, reach), max(0, reach) + 1):
            if abs(x) > 1:
                p.stamp(x, row, "f" if row == -9 else "e")
                p.stamp(x, row + 1, "d" if abs(x) == abs(reach) else "c" if row == -7 else "d")
    p.stamp(-1, -9, ".w. wWt .g.")
    return p


def propellers():
    spin = [disc(k) for k in range(4)]
    slow = [blades(k * 2 * np.pi / BLADES / 6) for k in range(6)]
    bare = Plate(19, 13, 9, 10).stamp(-1, -8, "bab .a.")
    return [*spin, *slow, bare], [34, 34, 34, 34, 50, 50, 90, 50, 130, 60, 100], [("spin", 0, 3), ("slow", 4, 9), ("bare", 10, 10)]


def loose():
    """A propeller that has come off, face on and turning as it flies."""
    out = []
    for k in range(4):
        p = Plate(21, 21, 10, 10)
        for b in range(BLADES):
            angle = k * np.pi / 6 + b * 2 * np.pi / BLADES
            for r in range(2, 10):
                x, y = int(round(r * np.cos(angle))), int(round(r * np.sin(angle)))
                p.stamp(x, y, "f" if r > 6 and b == 0 else "e" if b < 2 else "d")
                p.stamp(x + 1, y, "d" if b < 2 else "c")
        p.stamp(-1, -1, "ded eWd ccb")
        out.append(p)
    return out, [50] * 4, [("turn", 0, 3)]


def aim(k):
    angle = k * 2 * np.pi / WAYS - np.pi / 2
    return np.cos(angle), np.sin(angle)


def blister(k, crouched=False):
    """A gunner under glass: his barrels follow the pilot and so does his head."""
    p = Plate(25, 25, 12, 12)
    p.stamp(-5, -5, DOME, Z["dome"])
    dx, dy = aim(k)
    for r in range(2, 5):
        p.stamp(int(round(dx * r)), int(round(dy * r)), "j")
    hx, hy = int(round(-dx * 1.6)), int(round(-dy * 1.6))
    if crouched:
        p.stamp(hx, hy, "o")
    else:
        p.stamp(hx - 1, hy - 1, "rq qp")
        p.stamp(int(round(hx + dx * .9)) - (dx < -.4), int(round(hy + dy * .9)) - (dy < -.4), "W")
    side = (-dy, dx) if (-dy - dx) < 0 else (dy, -dx)
    for r in range(4, 11):
        x, y = dx * r, dy * r
        p.stamp(int(round(x)), int(round(y)), "c" if r < 6 else "b")
        p.stamp(int(round(x + side[0])), int(round(y + side[1])), "f" if r > 8 else "e")
    return p, (int(round(dx * 10)), int(round(dy * 10)))


def gone(slumped):
    """The glass burst: a gunner slumped over the ring of it, or the seat left empty with its hatch thrown back."""
    p = Plate(25, 25, 12, 12)
    p.stamp(-5, -5, SHARDS, Z["deck"])
    if slumped:
        p.stamp(-4, -3, "h... .rq. .qpt ...u")
        p.stamp(1, 1, "c. .c .b")
    else:
        p.stamp(-6, -5, "ed. dcb .ba")
        p.stamp(-1, 0, "b. ab")
    return p


def guns():
    live, ducked = [blister(k) for k in range(WAYS)], [blister(k, True) for k in range(WAYS)]
    plates = [p for p, _ in live + ducked] + [gone(True), gone(False)]
    muzzles = [(f, *at) for f, (_, at) in enumerate(live + ducked)] + [(2 * WAYS, 0, 0)]
    return plates, [100] * len(plates), [("dir", 0, WAYS - 1), ("duck", WAYS, 2 * WAYS - 1), ("slumped", 2 * WAYS, 2 * WAYS), ("empty", 2 * WAYS + 1, 2 * WAYS + 1)], muzzles


MEN = {
    "east": ((".qh. .ttf nt.. .n.n", ".qh. .ttf .tn. n..."), 110),
    "west": ((".hq. ftt. ..tn n.n.", ".hq. ftt. .nt. ...n"), 110),
    "throw": (("fqh. .tt. .tt. .nn.", ".qhf .tt. .tt. .nn."), 140),
    "shrug": (("tqht .tt. .tt. .nn.", ".qh. ttt. .tt. .nn.", ".qh. .ttt .tt. .nn."), 260),
    "wave": (("W... tqh. .tt. .nn.", ".W.. tqh. .tt. .nn.", "..W. .qht .tt. .nn."), 150),
    "pilot": ((".h. qp. ...", ".q. hp. ...", ".q. pp. h..", ".q. pp. ..h"), 100),
    "fall": ((".qh. tttt .nn.", "t.q. .tth .nt.", ".nn. tttt .hq.", ".tn. htt. .q.t"), 90),
    "cap": (("ig. gt.", ".ig .gt"), 400),
}
RAFT = """
..ggttttttg..
.gtwwqwwwwtg.
gtwwwpwqhwwtg
.gtwqwwppwtg.
..ggttttttg..
"""
FIST = ("...W....", "..W.....", "...W....", "..WW....")


def crew():
    """Small people: running the walkway with a bucket, giving up, at the wheel, in the air and in the rafts."""
    plates, times, tags = [], [], []
    for name, (frames, ms) in MEN.items():
        tags.append((name, len(plates), len(plates) + len(frames) - 1))
        for rows in frames:
            rows = rows.split()
            plates.append(Plate(15, 13, 7, 6).stamp(-(len(rows[0]) // 2), -(len(rows) // 2), rows))
            times.append(ms)
    tags.append(("raft", len(plates), len(plates) + len(FIST) - 1))
    for k, shirt in enumerate(FIST):
        p = Plate(15, 13, 7, 6).stamp(-6, -2, RAFT)
        p.stamp(-1 + (k & 1), -6, shirt)
        plates.append(p)
        times.append(170)
    return plates, times, tags


PENNANT = ("w. w. tw .w .t", "w. tw .w .w t.", ".w .w tw w. t.", ".w tw w. w. .t")


def pennant():
    return [Plate(7, 9, 3, 1).stamp(-1, 0, list(rows.split())) for rows in PENNANT], [120] * len(PENNANT), [("fly", 0, len(PENNANT) - 1)]


def build():
    plates, times, tags = engines()
    sheet("giant_engine", plates, times, tags)
    plates, times, tags = propellers()
    sheet("giant_propeller", plates, times, tags)
    plates, times, tags = loose()
    sheet("giant_propeller_loose", plates, times, tags)
    plates, times, tags, muzzles = guns()
    sheet("giant_gun", plates, times, tags, [("gun", muzzles)])
    plates, times, tags = crew()
    sheet("giant_crew", plates, times, tags)
    plates, times, tags = pennant()
    sheet("giant_pennant", plates, times, tags)
