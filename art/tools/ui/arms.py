"""Gunnery diagrams for the hangar plates: how each aircraft's guns, signature and special reach across the chart."""
import math

import ase
from draw import Art
from kit import SYMBOLS, grid
from palette import ART
from tone import INK, INK_FAINT, INK_SOFT, RED, RED_DEEP, SWATCHES, c

W, H = 74, 58
SEA, SEA_LINE, WHITE = c("chart", 2), c("chart", 1), c("ivory", 5)


def sheet():
    a = Art(W, H, SEA)
    for x in range(12, W, 25):
        a.rect(x, 0, 1, H, SEA_LINE)
    for y in range(8, H, 21):
        a.rect(0, y, W, 1, SEA_LINE)
    return a


def framed(a):
    a.box(0, 0, W, H, INK)
    a.rect(1, 1, W - 2, 1, WHITE)
    a.rect(1, 1, 1, H - 2, WHITE)
    return a


def craft(a, name, x, y):
    s = grid(SYMBOLS[name], {"w": INK})
    h, w = s.shape[:2]
    a.disc(x + .5, y + .5, 8.5, SEA)
    a.blit(s, x - w // 2, y - h // 2)


def foe(a, x, y, hit=False):
    ink = RED_DEEP if hit else INK_SOFT
    a.rect(x - 4, y - 1, 9, 2, ink)
    a.rect(x - 1, y - 3, 3, 7, ink)
    a.rect(x - 2, y - 3, 5, 1, ink)
    a.px(x, y + 4, ink)


def round_shot(a, x, y, gone=False):
    a.ring(x + .5, y + .5, 2.5, 1, INK_SOFT)
    if gone:
        a.line(x - 3, y + 3, x + 3, y - 3, RED)


def burst(a, x, y):
    for dx, dy in ((0, -3), (0, 3), (-3, 0), (3, 0), (-2, -2), (2, 2), (-2, 2), (2, -2)):
        a.line(x, y, x + dx, y + dy, RED)
    a.px(x, y, WHITE)


def dashed(a, points, ink=INK_FAINT):
    a.path(points, ink, dash=(2, 2))


def kestrel_guns():
    a = sheet()
    for x in (26, 47):
        foe(a, x, 9, True)
    for y in (17, 26, 35):
        for off in range(-2, 3):
            lean = (off > 1) - (off < -1)
            a.rect(37 + off * 5 + lean * (38 - y) // 5, y - 2, 2, 5, RED)
    craft(a, "kestrel", 37, 47)
    return a


def kestrel_signature():
    a = sheet()
    cx, cy = 37, 29
    for x, y in ((14, 11), (60, 10), (12, 47), (62, 46)):
        round_shot(a, x, y, True)
    for angle, reach in ((.38, 23), (.86, 27), (math.pi - .5, 23), (math.pi - 1.05, 26)):
        for side in (-1, 1):
            x, y = cx + round(math.sin(angle) * reach) * side, cy - round(math.cos(angle) * reach)
            a.line(cx, cy, x, y, INK_SOFT, dash=(2, 1))
            burst(a, x, y)
    craft(a, "kestrel", cx, cy)
    return a


def special(name, spots):
    a = sheet()
    for x, y in spots:
        round_shot(a, x, y, True)
    return a, 37, 29


SPOTS = ((9, 10), (22, 7), (55, 8), (66, 15), (8, 34), (66, 36), (14, 50), (31, 52), (52, 51))


def kestrel_nova():
    a, cx, cy = special("kestrel", SPOTS)
    for k in range(16):
        t = k * math.pi / 8 + .2
        r0, r1 = (13, 17) if k % 2 else (12, 21)
        a.line(cx + round(math.sin(t) * r0), cy - round(math.cos(t) * r0), cx + round(math.sin(t) * r1), cy - round(math.cos(t) * r1), RED)
    a.ring(cx + .5, cy + .5, 24.7, 2, RED, 21.7)
    craft(a, "kestrel", cx, cy)
    return a


def crescent(a, x, y):
    a.rect(x - 2, y, 5, 1, RED)
    a.rect(x - 3, y + 1, 2, 1, RED)
    a.rect(x + 2, y + 1, 2, 1, RED)


def missile(a, x, y, dx, dy):
    a.line(x, y, x - dx, y - dy, INK, t=2)
    a.px(x, y, WHITE)
    a.rect(x - round(dx * 1.5), y - round(dy * 1.5), 2, 2, RED)


def manta_guns():
    a = sheet()
    foe(a, 12, 15, True)
    foe(a, 62, 10, True)
    for y in (14, 24, 34):
        for off in (-1, 0, 1):
            crescent(a, 37 + off * (6 + (38 - y) // 9), y)
    dashed(a, [(33, 44), (24, 42), (17, 35), (13, 23)], INK_SOFT)
    dashed(a, [(41, 44), (52, 41), (59, 32), (62, 18)], INK_SOFT)
    missile(a, 13, 24, -1, -4)
    missile(a, 61, 20, 1, -4)
    craft(a, "manta", 37, 47)
    return a


def manta_signature():
    a = sheet()
    for x in (28, 46):
        dashed(a, [(x, 44), (x, 3)], INK_SOFT)
        foe(a, x, 32, True)
        foe(a, x, 21, True)
        a.rect(x - 1, 6, 3, 8, INK)
        a.rect(x, 5, 1, 1, INK)
        a.rect(x, 7, 1, 5, WHITE)
        a.rect(x - 2, 13, 5, 1, INK)
        a.rect(x, 15, 1, 2, RED)
    craft(a, "manta", 37, 48)
    return a


def manta_barrier():
    a, cx, cy = special("manta", SPOTS)
    for r, t, ink in ((13, 1, INK_SOFT), (17, 1, INK_SOFT), (22, 2, RED)):
        points = [(cx + round(math.sin(k * math.pi / 3) * r), cy - round(math.cos(k * math.pi / 3) * r)) for k in range(7)]
        a.path(points, ink, t=t)
    craft(a, "manta", cx, cy)
    return a


def wraith_guns():
    a = sheet()
    for y in (12, 22, 32):
        foe(a, 37, y, True)
    a.rect(36, 2, 1, 38, RED)
    a.rect(38, 2, 1, 38, RED)
    a.rect(37, 2, 1, 38, WHITE)
    for y in (5, 17, 27):
        a.rect(35, y, 5, 1, RED)
    craft(a, "wraith", 37, 47)
    return a


def wraith_signature():
    a = sheet()
    cx, cy = 37, 32
    a.ring(cx + .5, cy + .5, 23, 1, INK_FAINT, 17)
    for t in (.5, .5 + math.tau / 3, .5 + math.tau * 2 / 3):
        x, y = cx + round(math.sin(t) * 22), cy - round(math.cos(t) * 16)
        for k in range(2):
            a.rect(x, y - 9 - k * 8, 1, 5, RED)
        a.disc(x + .5, y + .5, 3.5, INK)
        a.rect(x - 1, y - 1, 2, 2, WHITE)
    a.path([(cx - 21, 45), (cx - 23, 40), (cx - 18, 41)], INK_SOFT)
    craft(a, "wraith", cx, cy)
    return a


def wraith_storm():
    a = sheet()
    cx, cy = 37, 29
    for points in (((37, 22), (28, 19), (30, 14), (18, 10)), ((43, 25), (50, 21), (49, 15), (60, 11)), ((31, 34), (24, 34), (22, 41), (12, 44)),
                   ((43, 34), (51, 37), (52, 43), (62, 45)), ((37, 36), (34, 43), (39, 46), (37, 51))):
        a.path(points, RED, t=2)
        x, y = points[-1]
        for k in range(5):
            half = k if k < 3 else 4 - k
            a.rect(x - half - 1, y - 2 + k, half * 2 + 3, 1, c("brass", 2))
        a.rect(x - 1, y - 1, 3, 3, c("brass", 4))
    craft(a, "wraith", cx, cy)
    return a


def build():
    for name, figures in (("kestrel", (kestrel_guns, kestrel_signature, kestrel_nova)), ("manta", (manta_guns, manta_signature, manta_barrier)),
                          ("wraith", (wraith_guns, wraith_signature, wraith_storm))):
        frames = [framed(draw()).a for draw in figures]
        ase.write(ART / f"ui/arms_{name}.aseprite", (W, H), [("art", frames)], [100] * 3,
                  [("guns", 0, 0), ("signature", 1, 1), ("special", 2, 2)], [], SWATCHES)
