"""A launch hatch: two iron leaves in an ivory coaming that part on the furnace light and a drone in its cradle."""
import numpy as np

from forge import Model

from craft import skyforge as sky

SIZE = (24, 20)
TRAVEL = (0, 3, 6, 9, 10)
FRAMES = {"closed": (0, 0), "opening": (1, 3), "open": (4, 4), "destroyed": (5, 5)}

COAMING = ["..55555555555555555555..",
           ".54444444444444444444432",
           "5411111111111111111111 2",
           "541..................1 2",
           "541..................1 2"]

DRONE = ["...aaa.....",
         "....aaa....",
         ".....aa....",
         "...bbbbb...",
         "..abaQabaa.",
         "aaabQSQbaaa",
         "aa.baQab.aa",
         "a...bbb...a"]


def model():
    return Model()


def coaming(r):
    w, h = SIZE
    for y in range(h):
        for x in range(w):
            edge = min(x, y, w - 1 - x, h - 1 - y)
            corner = min(x, w - 1 - x) + min(y, h - 1 - y)
            if corner < 2 or edge > 1:
                continue
            if edge == 0:
                sky.paint(r, x, y, "5" if (y == 0 or x == 0) and x < w - 2 else "1")
            else:
                sky.paint(r, x, y, "4" if y == 1 or x == 1 else "2" if y == h - 2 or x == w - 2 else "3")
    for x, y in ((3, 1), (w - 4, 1), (3, h - 2), (w - 4, h - 2)):
        sky.paint(r, x, y, "c")


def hearth(r, glow):
    """The furnace room below: dark under the sill, hottest at the middle of the floor."""
    w, h = SIZE
    for y in range(2, h - 2):
        for x in range(2, w - 2):
            d = np.hypot((x - 11.5) / 10.5, (y - 11.5) / 8.0)
            k = "Q" if d < .34 else "P" if d < .62 else "O" if d < .9 else "N"
            if y < 4:
                k = "M" if y == 2 else "N"
            if glow < 2:
                k = {"Q": "P", "P": "O", "O": "N", "N": "M", "M": "M"}[k]
            sky.paint(r, x, y, k, "glow")
    for x in (5, 18):
        for y in range(4, h - 2):
            sky.paint(r, x, y, "M" if y % 3 else "N", "glow")
    sky.stamp(r, (6, 7), DRONE, layer="glow")


def leaf(r, x0, x1, inner):
    """One sliding door, its meeting edge striped in furnace orange."""
    w, h = SIZE
    for x in range(x0, x1):
        for y in range(2, h - 2):
            k = "e" if y == 2 else "b" if y == h - 3 else "c"
            if (y - 2) % 4 == 3:
                k = "b"
            elif (y - 3) % 4 == 0:
                k = "d"
            sky.paint(r, x, y, k)
    lip = x1 - 1 if inner > 0 else x0
    for y in range(2, h - 2):
        sky.paint(r, lip, y, "a")
        sky.paint(r, lip - inner, y, "O" if (y + 1) % 4 < 2 else "a", "hull")
        sky.paint(r, lip - inner * 2, y, "N" if (y + 2) % 4 < 2 else "b", "hull")


def hatch(travel):
    r = sky.blank(*SIZE)
    if travel:
        hearth(r, 1 if travel < 4 else 2)
    w = SIZE[0]
    for x0, x1, inner in ((2, 12 - travel, 1), (12 + travel, w - 2, -1)):
        if x1 - x0 > 1:
            leaf(r, x0, x1, inner)
        else:
            for y in range(2, SIZE[1] - 2):
                sky.paint(r, x0 if inner > 0 else x1 - 1, y, "O" if y % 4 < 2 else "a")
    coaming(r)
    for x in range(3, w - 3):
        drop = int(abs(x - 11.5)) // 2
        side = x - travel if x < 12 else x + travel
        if 2 <= side < w - 2 and r.layer[13 - drop, side] == "hull":
            sky.paint(r, side, 13 - drop, "O")
            sky.paint(r, side, 14 - drop, "N")
    if travel:
        sky.paint(r, 11, 1, "R", "glow")
        sky.paint(r, 12, 1, "P", "glow")
    else:
        sky.paint(r, 11, 1, "M")
        sky.paint(r, 12, 1, "M")
    return r


WRECK = ["..55544.....55c...445...",
         ".544443b...c4433bb44332.",
         "54abaaabbaabaab1abaaaa32",
         "4abaaaaaaaaaaaaaaaaab1.2",
         "4baaaaaacbbaaaaaaaaaaab2",
         ".baacbaacddcbaaaaabaaab2",
         "4aaaaaaaaaccbaaaabcbaaa1",
         "4baaaaaaaaaaaaaaaadcaaa2",
         "4abaaaaaaaaaaaaaaaacaab2",
         "bcaaaabaaaaaaaaaaaaaaab1",
         "4cdaabcbaaaaaaaaaaaaaaa2",
         ".bcddcbaaaaaaabaaaaaaab2",
         "4aaccaaaaaaaabcbaaaaaaa1",
         "4baaaaaaaaaaaacdcbaaaab2",
         "4abaaaaaaaaaaaabcdcbaaa2",
         "4baaaaabaaaaaaaaabbaaab1",
         "54aaaabcbaaaaaaaaaaaaa32",
         ".44abaaaabb443aaaab43322",
         "..344332.b.44332..c33221",
         "...222........221...11.."]
EMBERS = [(6, 7, "O"), (7, 7, "P"), (6, 8, "N"), (15, 11, "O"), (16, 11, "M"), (15, 10, "N"), (10, 15, "M"), (11, 15, "O"), (19, 4, "N")]


def destroyed():
    r = sky.blank(*SIZE)
    sky.stamp(r, (0, 0), WRECK)
    for x, y, k in EMBERS:
        sky.paint(r, x, y, k, "glow")
    return r


def frames():
    return [hatch(t) for t in TRAVEL] + [destroyed()]
