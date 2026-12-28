"""The small people and animals who live under the fight, a sheet for each sector. Every kind is a few poses cut from letters,
as the waders are; the caret under a pose marks the column of its feet. Capital letters are lights and go to the glow layer."""
import numpy as np

import aseio
import palette
from palette import ART

W, H, FOOT = 13, 12, (6, 11)
REACH = {1: 4}
SKIN, ARM = ("pearl", 3), ("pearl", 5)

STAND = """
.hhh.
..f..
.jjj.
ajjja
.jjj.
.t.t.
.t.t.
..^.."""
LOOK = """
.hhh.
..fa.
.jjja
ajjj.
.jjj.
.t.t.
.t.t.
..^.."""
STEP = """
.hhh.
..f..
.jjj.
ajjja
.jjj.
.t.t.
.t...
..^.."""
WAVE = ("""
.....a.
.hhh.a.
..f.a..
.jjj...
ajjj...
.jjj...
.t.t...
.t.t...
..^....""", """
.hhh..a
..f.aa.
.jjj...
ajjj...
.jjj...
.t.t...
.t.t...
..^....""")
CHEER = ("""
a.....a
a.hhh.a
.a.f.a.
..jjj..
..jjj..
..jjj..
..t.t..
..t.t..
...^...""", """
a.hhh.a
.a.f.a.
..jjj..
..jjj..
..jjj..
..t.t..
.t...t.
.......
...^...""")
ALARM = ("""
..hhh..
...f...
aajjjaa
..jjj..
..jjj..
..t.t..
..t.t..
...^...""", CHEER[0])
DUCK = """
.ahhha.
.ajjja.
..t.t..
...^..."""
RUN = ("""
..hhh..
...f...
.ajjj..
..jjja.
..jjj..
..t.t..
.t...t.
...^...""", """
..hhh..
...f...
..jjja.
.ajjj..
..jjj..
..ttt..
...t...
...^...""")
PRONE = """
.hh....
ahfjjjt
..ajjjt
...^..."""

ROD = ("""
r........
.r...hhh.
..r...f..
...r.jjj.
....ajjja
.....jjj.
.....t.t.
.....t.t.
......^..""", """
.r.......
.r...hhh.
..r...f..
...r.jjj.
....ajjja
.....jjj.
.....t.t.
.....t.t.
......^..""")

LAMP = ("""
.hhh...
..f....
.jjj...
ajjja..
.jjj..L
.t.t..L
.t.t...
..^....""", """
.hhh...
..f....
.jjj...
ajjja..
.jjj..L
.t.t..L
.t.....
..^....""")
SWING = ("""
.......L
.hhh..aL
..f..a..
.jjj....
ajjj....
.jjj....
.t.t....
.t.t....
..^.....""", """
....L...
....L...
.hhha...
..f.a...
.jjj....
ajjj....
.jjj....
.t.t....
.t.t....
..^.....""")
DROP = ("""
a.....a..
a.hhh.a..
.a.f.a...
..jjj..L.
..jjj..L.
..jjj....
..t.t....
..t.t....
...^.....""", """
.ahhha...
.ajjja...
..t.t..LL
...^.....""", """
.ahhha...
.ajjja...
..t.t..Ll
...^.....""", """
..hhh....
...f.....
..jjj....
.ajjj....
..jjja...
..t.t.a..
..t.t..LL
...^.....""")

BELL = ("""
kkkk..hhh..
k.B....f...
kBBB..jjj..
kBBB.ajjja.
k.....jjj..
k.....t.t..
k.....t.t..
......^....""", """
kkkk..hhh..
k..B.a.f...
k.BBBajjj..
k.BGB.jjja.
k.....jjj..
k.....t.t..
k.....t.t..
......^....""", """
kkkk..hhh..
kB.....f...
BBB...jjj..
BGB..ajjja.
k.....jjj..
k.....t.t..
k.....t.t..
......^....""", """
kkkk.......
k.B........
kBBB.......
kBBB.ahhha.
k....ajjja.
k.....t.t..
k..........
......^....""")

FLAGS = ("""
...hhh...
....f....
...jjj...
..ajjja..
RR.jjj.WW
RR.t.t.WW
...t.t...
....^....""", """
RR.......
RR.......
.a.hhh...
..a.f....
...jjjaa.
...jjj.WW
...jjj.WW
...t.t...
...t.t...
....^....""", """
RR.....WW
RR.....WW
.a.hhh.a.
..a.f.a..
...jjj...
...jjj...
...jjj...
...t.t...
...t.t...
....^....""", """
.......WW
.......WW
...hhh.a.
....f.a..
.aajjj...
RR.jjj...
RR.jjj...
...t.t...
...t.t...
....^....""")

KID = dict(
    stand="""
..h..
..f..
.jjj.
.jjj.
.t.t.
..^..""",
    up="""
a.h.a
a.f.a
.jjj.
.jjj.
.t.t.
..^..""",
    out="""
..h..
..f..
ajjja
.jjj.
.t.t.
..^..""",
    jump="""
a.h.a
a.f.a
.jjj.
.jjj.
t...t
.....
..^..""",
    duck="""
..h..
ajjja
.t.t.
..^..""",
    run=("""
..h..
..f..
ajjj.
.jjja
t...t
..^..""", """
..h..
..f..
.jjja
ajjj.
.t.t.
..^.."""),
)
BOY = dict(
    stand="""
.hhh.
..f..
.jjj.
.jjj.
.t.t.
..^..""",
    hail="""
.......hhh
...n..a...
...f.a....
..jjja....
..jjj.....
.t.t......
..^.......""",
    sweep="""
...n......
...f......
..jjjaahhh
..jjj.....
.t.t......
..^.......""",
)
SIT = ("""
..h..
..f..
.jjj.
.jjtt
..^..""", """
..h..
.af..
.jjj.
.jjtt
..^..""")
HAIL = ("""
a.h.a
a.f.a
.jjj.
.jjtt
..^..""", """
..h..
aafaa
.jjj.
.jjtt
..^..""")

FAMILY = dict(
    idle="""
.h...m.
.f.c.f.
jjjfqqq
...^...""",
    wave=("""
a.....a
.h.a.m.
.f.c.f.
jjjfqqq
...^...""", """
ah...ma
.f.c.f.
jjjfqqq
...^..."""),
    duck="""
.h...m.
jjj.qqq
...^...""",
    joy="""
a..c..a
.h.f.m.
.f.j.f.
jjjjqqq
...^...""",
)

DOG = dict(
    stand="""
e....e.
.d..ddn
.ddddd.
.ddddd.
.d...d.
...^...""",
    wag="""
.....e.
ed..ddn
.ddddd.
.ddddd.
.d...d.
...^...""",
    bark="""
e...edn
.d..dd.
.ddddd.
.ddddd.
d.....d
.......
...^...""",
)
CAT = dict(
    sit="""
g.g.g
ggg.g
wgggg
.ggg.
..^..""",
    flick="""
g.g...
ggg...
wggggg
.ggg..
..^...""",
    arch="""
.....g
g.g..g
gggggg
gggggg
g.g.gg
..^...""",
    run=("""
g.g....
ggggggg
g.....g
...^...""", """
g.g....
ggggggg
.g...g.
...^..."""),
)
SEAL = dict(
    lie="""
ssssssn
.sbbb..
...^...""",
    up="""
.....sn
.....s.
ssssss.
.sbbb..
...^...""",
    slide=("""
ssssssn
s.bb...
...^...""", """
ssssssn
.sb.b..
...^..."""),
)
GOAT = dict(
    up="""
k.....
ww....
.wwwww
.wwwww
.w...w
...^..""",
    graze="""
k.wwww
wwwwww
ww...w
...^..""",
    leap=("""
k......
ww.....
.wwwww.
.wwwww.
w.....w
.......
...^...""", """
k.....
ww....
.wwwww
.wwwww
..w.w.
...^.."""),
)

SUIT = dict(
    float=("""
..www..
..wVw..
.wwwww.
w.wsw.w
..www..
..w.w..
.w...w.
...^...""", """
..www..
..wVw..
wwwwwww
..wsw..
..www..
..w.w..
..w.w..
...^..."""),
    wave=("""
......w
..www.w
..wVww.
.wwww..
w.wsw..
..www..
..w.w..
.w...w.
...^...""", """
..www..
..wVwww
.wwww..
w.wsw..
..www..
..w.w..
.w...w.
...^..."""),
    curl="""
.www.
wwVww
wwsww
.www.
..^..""",
    joy="""
w.....w
w.www.w
.wwVww.
..wsw..
..www..
..w.w..
.w...w.
...^...""",
)
ROBOT = dict(
    left="""
..mmm..
..Emm..
.mmmmm.
.mkmkm.
.m...m.
...^...""",
    right="""
..mmm..
..mmE..
.mmmmm.
.mkmkm.
.m...m.
...^...""",
    wave=("""
......m
..mmm.m
..mEm.m
.mmmmm.
.mkmkm.
.m...m.
...^...""", """
..mmm..
..mEm.m
.mmmmmm
.mkmkm.
.m...m.
...^..."""),
    fold="""
.mmmmm.
.mkmkm.
...^...""",
)
WINDOW = dict(
    dim="""
kkkkk
kkkkk
kkkkk
..^..""",
    lit="""
YYYYY
YYkYY
YkkkY
..^..""",
    wave="""
YYYkY
YYkkY
YkkkY
..^..""",
    lamp="""
YYYYY
YYYYY
YYYYY
..^..""",
)


def cut(text, ink, reach=0):
    """reach: columns added on each side, for a sheet whose people lean out further than the others."""
    lines = text.strip("\n").splitlines()
    anchor, top = lines.pop().index("^"), H - len(lines) + 1
    art, glow = np.zeros((H, W + reach * 2, 4), np.uint8), np.zeros((H, W + reach * 2, 4), np.uint8)
    for r, line in enumerate(lines):
        for q, mark in enumerate(line):
            if mark != ".":
                (glow if mark.isupper() else art)[top + r - 1, FOOT[0] + reach - anchor + q] = (*palette.rgb(*ink[mark]), 255)
    return art, glow


def person(**change):
    return dict(idle=[(STAND, 2600), (LOOK, 800)], near=[(WAVE[0], 170), (WAVE[1], 170)], boom=[(DUCK, 400)], joy=[(CHEER[0], 150), (CHEER[1], 150)],
                run=[(RUN[0], 100), (RUN[1], 100)], walk=[(STAND, 240), (STEP, 240)]) | change


def child(**change):
    return dict(idle=[(KID["stand"], 2200), (KID["out"], 300), (KID["stand"], 900)], near=[(KID["up"], 160), (KID["out"], 160)], boom=[(KID["duck"], 400)],
                joy=[(KID["jump"], 150), (KID["stand"], 150)], run=[(KID["run"][0], 100), (KID["run"][1], 100)]) | change


def clothes(hat, jacket, arms=None, legs=("slate", 1), **more):
    return dict(h=hat, f=SKIN, j=jacket, a=arms or ARM, t=legs) | more


LIGHT = dict(L=("sodium", 3), l=("sodium", 1))
BARKS = dict(idle=[(DOG["stand"], 3000), (DOG["wag"], 200), (DOG["stand"], 200), (DOG["wag"], 200)], near=[(DOG["stand"], 110), (DOG["wag"], 110)],
             boom=[(DOG["bark"], 130), (DOG["stand"], 130)], joy=[(DOG["bark"], 130), (DOG["wag"], 130)])
GUARD = person(idle=[(LAMP[0], 1000)], walk=[(LAMP[0], 260), (LAMP[1], 260)], boom=[(DROP[0], 180), (DROP[1], 600), (DROP[2], 500), (DROP[3], 500)],
               warn=[(SWING[0], 220), (SWING[1], 220)], near=[(SWING[1], 600)])

SHEETS = {
    1: {
        "fisher": (clothes(("ochre", 4), ("cobalt", 2), r=("ochre", 3)), person(idle=[(ROD[0], 2800), (ROD[1], 500)])),
        "keeper": (clothes(("ivory", 5), ("slate", 2), ("slate", 3)), person(warn=[(a, 200) for a in ALARM])),
        "boy": (clothes(("ivory", 5), ("scarlet", 2), legs=("slate", 2), n=("timber", 1)),
                child(idle=[(BOY["stand"], 1300), (BOY["hail"], 130), (BOY["sweep"], 130), (BOY["hail"], 130), (BOY["sweep"], 130)],
                      near=[(BOY["hail"], 110), (BOY["sweep"], 110)])),
        "dog": (dict(d=("steel", 1), e=("timber", 3), n=("steel", 0)), BARKS),
    },
    2: {
        "docker": (clothes(("amber", 4), ("amber", 2), ("amber", 3), ("slate", 2)), person()),
        "guard": (clothes(("slate", 1), ("slate", 3), ("slate", 4), **LIGHT), GUARD),
        "cat": (dict(g=("ivory", 5), w=("sodium", 2)),
                dict(idle=[(CAT["sit"], 2600), (CAT["flick"], 300), (CAT["sit"], 300), (CAT["flick"], 300)], boom=[(CAT["arch"], 400)],
                     run=[(CAT["run"][0], 90), (CAT["run"][1], 90)])),
        "dog": (dict(d=("ivory", 5), e=("timber", 2), n=("steel", 0)), BARKS),
    },
    3: {
        "guard": (clothes(("steel", 4), ("violet", 2), ("violet", 3), ("gloaming", 1), **LIGHT), GUARD),
        "ringer": (clothes(("ember", 2), ("ember", 4), ("ember", 5), ("steel", 3), k=("steel", 3), B=("brass", 3), G=("brass", 5)),
                   dict(idle=[(BELL[0], 1000)], warn=[(BELL[1], 190), (BELL[2], 190)], boom=[(BELL[3], 400)])),
        "seal": (dict(s=("steel", 1), b=("steel", 3), n=("steel", 5)),
                 dict(idle=[(SEAL["lie"], 3200), (SEAL["up"], 1200)], near=[(SEAL["up"], 400)], run=[(SEAL["slide"][0], 120), (SEAL["slide"][1], 120)])),
        "goat": (dict(w=("mercury", 6), k=("steel", 1)),
                 dict(idle=[(GOAT["graze"], 3400), (GOAT["up"], 1100)], near=[(GOAT["up"], 400)], run=[(GOAT["leap"][0], 110), (GOAT["leap"][1], 110)])),
    },
    4: {
        "sailor": (clothes(("ivory", 5), ("ivory", 4), ("ivory", 3), ("slate", 2)), person()),
        "castaway": (clothes(("timber", 1), ("amber", 2), legs=("slate", 2)),
                     dict(idle=[(SIT[0], 2400), (SIT[1], 700)], near=[(HAIL[0], 130), (HAIL[1], 130)], joy=[(HAIL[0], 150), (HAIL[1], 150)])),
        "keeper": (clothes(("amber", 4), ("amber", 3), ("amber", 2), **LIGHT),
                   person(idle=[(LAMP[0], 1000)], warn=[(SWING[0], 220), (SWING[1], 220)], near=[(SWING[1], 600)])),
        "hand": (clothes(("ivory", 5), ("amber", 2), ("amber", 3)), person()),
    },
    5: {
        "family": (dict(h=("steel", 1), m=("scarlet", 2), c=("ochre", 4), f=SKIN, a=ARM, j=("cobalt", 2), q=("ivory", 4)),
                   dict(idle=[(FAMILY["idle"], 1000)], near=[(FAMILY["wave"][0], 170), (FAMILY["wave"][1], 170)], boom=[(FAMILY["duck"], 400)],
                        joy=[(FAMILY["joy"], 160), (FAMILY["wave"][1], 160)])),
        "signalman": (clothes(("slate", 1), ("ivory", 4), ("ivory", 4), ("slate", 2), R=("scarlet", 2), W=("ivory", 5)),
                      dict(idle=[(FLAGS[0], 1000)], warn=[(FLAGS[1], 300), (FLAGS[2], 300), (FLAGS[3], 300), (FLAGS[2], 300)],
                           near=[(FLAGS[2], 200), (FLAGS[0], 200)], boom=[(DUCK, 400)], joy=[(FLAGS[2], 160), (FLAGS[0], 160)])),
        "kid": (clothes(("timber", 1), ("scarlet", 2), legs=SKIN), child()),
        "lass": (clothes(("ochre", 3), ("amber", 3), legs=SKIN), child()),
        "rigger": (clothes(("amber", 4), ("ivory", 4), ("ivory", 3), ("slate", 2)), person(boom=[(PRONE, 400)])),
    },
    6: {
        "astronaut": (dict(w=("alloy", 6), s=("alloy", 4), V=("amber", 3)),
                      dict(idle=[(SUIT["float"][0], 1600), (SUIT["float"][1], 1600)], near=[(SUIT["wave"][0], 200), (SUIT["wave"][1], 200)],
                           boom=[(SUIT["curl"], 400)], joy=[(SUIT["joy"], 200), (SUIT["float"][1], 200)])),
        "robot": (dict(m=("alloy", 4), k=("alloy", 2), E=("aqua", 2)),
                  dict(idle=[(ROBOT["left"], 1500), (ROBOT["right"], 1500)], near=[(ROBOT["wave"][0], 200), (ROBOT["wave"][1], 200)],
                       boom=[(ROBOT["fold"], 400)])),
        "window": (dict(k=("alloy", 1), Y=("sodium", 3)),
                   dict(idle=[(WINDOW["dim"], 1000)], near=[(WINDOW["lit"], 300), (WINDOW["wave"], 200), (WINDOW["lit"], 200), (WINDOW["wave"], 200)],
                        warn=[(WINDOW["lamp"], 150), (WINDOW["dim"], 150), (WINDOW["lamp"], 150), (WINDOW["dim"], 450)], joy=[(WINDOW["lit"], 400)])),
    },
}


def sheet(number):
    frames, lights, durations, tags, colours, reach = [], [], [], [], {}, REACH.get(number, 0)
    for kind, (ink, modes) in SHEETS[number].items():
        colours |= {f"{ramp} {step}": palette.rgb(ramp, step) for ramp, step in ink.values()}
        for mode, poses in modes.items():
            tags.append((f"{kind}.{mode}", len(frames), len(frames) + len(poses) - 1))
            for pose, ms in poses:
                art, glow = cut(pose, ink, reach)
                frames.append(art)
                lights.append(glow)
                durations.append(ms)
    aseio.write(ART / f"world/folk{number}.aseprite", (W + reach * 2, H), [("art", frames), ("glow", lights)], durations, tags, [("pivot", [(0, FOOT[0] + reach, FOOT[1])])],
                list(colours.items()))


JOBS = {f"world/folk{n}": (lambda n=n: sheet(n)) for n in SHEETS}
