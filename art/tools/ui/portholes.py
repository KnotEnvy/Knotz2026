"""Boss warning portholes: each flagship's emblem struck large, with one part of her that moves."""
import numpy as np

from draw import Art, inside, outline, shift
from kit import grid, save
from hud import LIFE
from tone import NIGHT, c

SIZE, RIM, VIEW = 56, 4, 48
HI, LIT, MID, LOW = c("ivory", 5), c("ivory", 4), c("ivory", 3), c("ivory", 2)


def both(points):
    return points + [(VIEW - x, y) for x, y in reversed(points)]


def solid(a, points, light=HI, dark=MID, edge=NIGHT):
    """A symmetric plate: lit on its left half, shaded on its right, dropped on the enamel."""
    m = inside(both(points), VIEW, VIEW)
    x = np.mgrid[0:VIEW, 0:VIEW][1]
    a.mask(shift(m, 1, 2), edge)
    a.mask(m, light)
    a.mask(m & (x >= VIEW // 2) & (shift(m, -2, 0) == 0), dark)
    a.mask(m & ~shift(m, 0, -1), dark)
    return m


def vesper(k):
    a = Art(VIEW, VIEW)
    solid(a, [(24, 3), (27, 4), (28, 11), (34, 12), (46, 20), (46, 24), (38, 27), (31, 29), (30, 43), (27, 45), (26, 34), (24, 34)])
    for x in (12, 35):
        a.rect(x, 15, 1, 9, MID)
    for x in (18, 29):
        a.rect(x, 31, 1, 11, LOW)
    a.rect(20, 6, 1, 5, LOW)
    a.rect(27, 6, 1, 5, LOW)
    a.disc(24, 20, 10.5, NIGHT)
    a.disc(24, 20, 9.5, c("copper", 4))
    a.disc(24.5, 20.5, 9, c("copper", 2))
    a.disc(24, 20, 8, c("copper", 0))
    for blade in range(4):
        t = np.radians(blade * 90 + k * 15)
        at = lambda r, turn: (24 + np.cos(t + turn) * r, 20 + np.sin(t + turn) * r)
        a.poly([at(2, -.6), at(5, -.35), at(8, -.1), at(8, .5), at(5, .35), at(2, .6)], c("copper", 4))
        a.poly([at(2, -.6), at(5, -.35), at(8, -.1), at(8, .12), at(5, -.05), at(2, 0)], c("copper", 5))
    a.disc(24, 20, 2.6, c("glass", 1))
    a.disc(23.7, 19.7, 1.6, c("glass", 3))
    return a


FLAMES = ("45654", "56665", "35653", "46564", "55654", "34655", "46653", "56546")


def aurelia(k):
    a = Art(VIEW, VIEW)
    solid(a, [(24, 10), (37, 10), (37, 8), (44, 8), (45, 11), (45, 35), (41, 42), (37, 35), (37, 16), (24, 16)])
    solid(a, [(24, 6), (30, 6), (34, 11), (34, 34), (30, 38), (28, 38), (27, 45), (24, 45)])
    for x in (4, 38):
        for y in (14, 19, 24):
            a.rect(x + 1, y, 5, 2, c("brass", 2))
            a.rect(x + 1, y, 5, 1, c("brass", 4))
        a.disc(x + 3.5, 32, 3, c("brass", 0))
        a.disc(x + 3.5, 32, 2, c("fire", 4 if k % 4 < 2 else 3))
    a.rect(16, 11, 16, 23, NIGHT)
    a.rect(17, 12, 14, 21, c("fire", 1))
    for column in range(7):
        level = int(FLAMES[k][column % 5]) + (1 if column in (2, 3, 4) else -1)
        top = 32 - level * 2 - (column * 3 + k * 2) % 4
        for tone, lift in ((2, 0), (3, 3), (4, 6), (5, 10)):
            y = top + lift
            if y < 33:
                a.rect(17 + column * 2, max(12, y), 2, 33 - max(12, y), c("fire", tone))
    for y in (17, 23, 29):
        a.rect(17, y, 14, 1, c("brass", 0))
    a.rect(16, 10, 16, 1, c("brass", 4))
    a.rect(16, 34, 16, 1, c("brass", 1))
    return a


LOOKS = ((0, 6), (0, 6), (-4, 6), (-4, 6), (0, 2), (0, 6), (4, 6), (4, 6), (0, 1), (0, 5))


def crown(k):
    look, lid = LOOKS[k]
    a = Art(VIEW, VIEW)
    solid(a, [(24, 3), (28, 13), (32, 15), (37, 8), (38, 17), (45, 11), (41, 36), (24, 36)])
    solid(a, [(24, 38), (40, 38), (39, 44), (24, 44)])
    for x in (12, 18, 24, 30, 36):
        a.rect(x - 1, 40, 2, 2, c("nebula", 1))
    for x, y in ((24, 6), (10, 12), (37, 12)):
        a.rect(x - 1, y, 2, 2, c("nebula", 2))
    y, x = np.mgrid[0:VIEW, 0:VIEW] + .5
    socket = ((x - 24) ** 2 + (y - 32) ** 2 <= 13.5 ** 2) & ((x - 24) ** 2 + (y - 18) ** 2 <= 13.5 ** 2)
    a.mask(outline(socket, True), c("nebula", 1))
    a.mask(socket, c("nebula", 0))
    a.mask(socket & (y < 22), c("nebula", 1))
    ball = socket & (y >= 22) & (y - 25 <= lid) & (25 - y <= lid)
    a.mask(ball, c("nebula", 3))
    iris = ball & ((x - 24 - look) ** 2 + (y - 25) ** 2 <= 5.6 ** 2)
    a.mask(iris, c("nebula", 2))
    a.mask(iris & ((x - 24 - look) ** 2 + (y - 25) ** 2 <= 4.2 ** 2), c("nebula", 1))
    a.mask(iris & (abs(x - 24 - look) <= 1.2) & (y < 30), NIGHT)
    if lid > 3:
        a.rect(21 + look, 23, 2, 2, HI)
    return a


def leviathan(k):
    a = Art(VIEW, VIEW)
    foam, thin = c("spray", 2), c("spray", 1)
    wide = (1, 2, 2, 3, 3, 3, 2, 2, 1, 0)
    for side in (-1, 1):
        for n in range(42):
            arm, inner = wide[(n - k) % 10], wide[(n - k + 4) % 10] - 1
            if n < 8:
                arm = 2
            x = 24 + side * (4 + n * .47)
            a.rect(int(x) - (arm if side < 0 else 0), 6 + n, arm, 1, foam)
            if n > 16 and inner > 0:
                x = 24 + side * (1 + n * .33)
                a.rect(int(x) - (inner if side < 0 else 0), 6 + n, inner, 1, thin)
    a.rect(20, 38, 8, 10, c("spray", 0))
    for x, y in ((20, 0), (24, 3), (21, 5), (25, 8)):
        y = 38 + (y + k) % 10
        a.rect(x, y, 3, 2, foam)
        a.rect(x + 1, y + 2, 2, 1, thin)
    solid(a, [(24, 2), (27, 8), (30, 17), (30, 36), (28, 39), (24, 39)])
    a.rect(23, 8, 2, 4, MID)
    for y, turn in ((13, -1), (19, -1), (32, 1)):
        a.disc(24, y + .5, 3.2, c("crag", 1))
        a.disc(24, y, 2.6, c("crag", 5))
        for x in (22, 25):
            a.rect(x, y - 5 if turn < 0 else y + 1, 1, 5, c("crag", 1))
    a.rect(20, 23, 8, 6, c("crag", 1))
    a.rect(20, 23, 7, 5, c("crag", 5))
    a.rect(22, 24, 3, 3, c("oxblood", 4))
    a.rect(22, 24, 3, 1, c("oxblood", 5))
    return a


PLUME = """
...w.
..wwt
.wwwt
.wwtt
wwrtt
wwrt.
wrtt.
.rt..
.r...
r....
"""
SWAY = ((30, 25), (31, 28), (30, 31), (27, 33), (22, 35), (17, 36), (15, 38), (17, 41), (20, 44), (24, 48))


def halcyon(k):
    a = Art(VIEW, VIEW)
    beat = (0, 0, 1, 1, 1, 0, 0, -1, -1, 0)[k]
    solid(a, [(24, 11), (32, 8 - beat), (39, 9 - beat), (44, 14), (47, 22 + beat), (43, 19 + beat), (44, 26 + beat), (40, 21), (40, 28), (36, 22), (35, 28), (32, 22), (24, 21)])
    solid(a, [(24, 2), (26, 5), (28, 13), (28, 23), (26, 27), (30, 33), (26, 32), (24, 36)])
    for x in (12, 16, 31, 35):
        a.line(x, 11, x + (-2 if x < 24 else 2), 19, MID)
    a.px(24, 1, c("amber", 3))
    a.rect(23, 1, 2, 2, c("amber", 3))
    a.px(23, 5, NIGHT)
    a.px(25, 5, NIGHT)
    plume = grid(PLUME)
    if 3 <= k <= 6:
        plume = plume[:, ::-1]
    x, y = SWAY[k]
    on = plume[..., 3] > 0
    a.mask(on, c("gilt", 1), x + 1, y + 2)
    a.blit(plume, x, y)
    return a


def sovereign(k):
    a = Art(VIEW, VIEW)
    for x in (6, 37):
        m = np.zeros((VIEW, VIEW), bool)
        m[15:41, x:x + 5] = True
        m |= inside([(x - .5, 15), (x + 2.5, 7), (x + 5.5, 15)], VIEW, VIEW)
        a.mask(shift(m, 1, 2), NIGHT)
        a.mask(m, HI)
        a.rect(x + 4, 15, 1, 26, MID)
        for y in (19, 25, 31):
            a.rect(x + 1, y, 2, 3, c("chrome", 2))
    solid(a, [(24, 1), (29, 6), (33, 12), (35, 19), (35, 42), (24, 42)])
    pane = inside(both([(24, 5), (28, 10), (31, 15), (32, 20), (32, 38), (24, 38)]), VIEW, VIEW)
    y, x = np.mgrid[0:VIEW, 0:VIEW]
    a.mask(pane, c("chrome", 2))
    a.mask(pane & (y > 19), c("chrome", 3))
    a.mask(pane & (y > 33), c("chrome", 2))
    craft = grid(LIFE)[::-1]
    a.mask(craft[..., 3] > 0, c("chrome", 4), 19, 21)
    a.mask((craft == np.array(HI, np.uint8)).all(-1), c("chrome", 5), 19, 21)
    band = x + y // 2 - (k * 9 - 6)
    a.mask(pane & (band >= 16) & (band < 21), c("chrome", 5))
    a.mask(pane & (band >= 23) & (band < 25), c("chrome", 4))
    a.mask(outline(pane) & (x + y < 46), c("chrome", 1))
    a.rect(12, 42, 24, 2, LIT)
    a.rect(12, 44, 25, 1, NIGHT)
    return a


FIELD = dict(vesper=(("glass", 1), ("teal", 2)), aurelia=(("scorch", 1), ("scorch", 2)), crown=(("murk", 2), ("murk", 4)),
             leviathan=(("gale", 2), ("gale", 4)), halcyon=(("gilt", 2), ("gilt", 3)), sovereign=(("chrome", 1), ("vapour", 1)))
PARTS = dict(vesper=(vesper, [50] * 6), aurelia=(aurelia, [90] * 8), crown=(crown, [260, 120, 180, 180, 60, 120, 180, 180, 60, 100]),
             leviathan=(leviathan, [60] * 10), halcyon=(halcyon, [110] * 10), sovereign=(sovereign, [80] * 8))


def porthole(name, k):
    a = Art(SIZE + 2, SIZE + 2)
    r = SIZE / 2
    y, x = np.mgrid[0:SIZE + 2, 0:SIZE + 2] + .5
    d = np.hypot(x - r, y - r)
    a.disc(r + 2, r + 2, r, NIGHT)
    a.disc(r, r, r, c("brass", 2))
    rim = d <= r
    a.mask(rim & (x + y < SIZE * .82), c("brass", 4))
    a.mask(rim & (x + y < SIZE * .55), c("brass", 5))
    a.mask(rim & (x + y > SIZE * 1.3), c("brass", 1))
    a.mask(d <= r - 3, c("brass", 0))
    for turn in range(8):
        t = np.radians(turn * 45 + 22.5)
        a.rect(int(r + np.cos(t) * 26.4), int(r + np.sin(t) * 26.4), 1, 1, c("brass", 0))
    low, high = FIELD[name]
    glass = d <= r - RIM
    a.mask(glass, c(*low))
    a.mask(glass & (y < r * .95 - (x - r) * .35), c(*high))
    part = PARTS[name][0](k).a.copy()
    part[~glass[RIM:RIM + VIEW, RIM:RIM + VIEW]] = 0
    a.blit(part, RIM, RIM)
    return a


def build():
    for name, (_, times) in PARTS.items():
        save("warning_" + name, [porthole(name, k) for k in range(len(times))], [("loop", 0, len(times) - 1)], durations=times)


if __name__ == "__main__":
    build()
