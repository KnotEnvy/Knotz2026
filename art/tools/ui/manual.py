"""The manual's plates: what of the aircraft can be hit, what a roll passes through, and what a near miss earns. Printed from the flying art itself."""
import numpy as np

import ase
from draw import Art
from faces import write
from palette import ART
from tone import INK, INK_FAINT, INK_SOFT, RED, RED_DEEP, SWATCHES, c

W, H = 233, 74
TONES = (c("slate", 1), c("slate", 2), c("slate", 3), c("chart", 0), c("chart", 1), c("ivory", 5))


def printed(image, pale=0):
    light = image[..., :3] @ np.array([.3, .59, .11])
    out = np.zeros_like(image)
    on = image[..., 3] > 0
    step = np.clip((light / 256 * 6).astype(int) + pale, 0, 5)
    out[on] = np.array(TONES, np.uint8)[step[on]]
    return out


def shot(a, x, y, ink=RED_DEEP):
    a.disc(x + .5, y + .5, 2.5, ink)
    a.px(x, y, c("ivory", 5))


LAYERS = ["airframe", "canopy", "markings", "finish"]


def framed(h):
    a = Art(W, h)
    a.box(0, 0, W, h, INK)
    for x in range(4, W - 1, 8):
        a.rect(x, 1, 1, 2 if x % 32 else 4, INK_FAINT)
        a.rect(x, h - (3 if x % 32 else 5), 1, 2 if x % 32 else 4, INK_FAINT)
    return a


def wake(craft):
    a = framed(62)
    a.blit(printed(craft.tagged("bank", 3, LAYERS), 1), 28, 6)
    for side, x in ((-1, 26), (1, 79)):
        for y in (6, 20, 34, 48):
            shot(a, x, y + 2)
            a.line(x, y - 3, x, y - 1, INK_FAINT)
        for y in (18, 27, 36):
            a.line(x - side * 5, y, x - side * 9, y + 2, RED)
    a.line(88, 31, 110, 31, INK_SOFT, dash=(3, 2))
    a.path([(107, 28), (111, 31), (107, 34)], INK_SOFT)
    left, y = 121, 27
    for k in range(16):
        x = left + k * 6 + (2 if k > 7 else 0)
        a.poly([(x + 2, y), (x + 5, y), (x + 3, y + 9), (x, y + 9)], c("brass", 2) if k < 10 else c("chart", 1))
    a.rect(left + 48, y - 5, 1, 19, RED)
    write(a, 121, 14, "Wake", "text", INK_SOFT)
    write(a, 173, 14, "Roll charged", "text", RED_DEEP)
    return a


def flying(craft):
    level, turns = craft.tagged("bank", 3, LAYERS), [craft.tagged("roll", k, LAYERS) for k in range(8)]
    a = framed(H)
    a.rect(88, 1, 1, H - 2, INK_FAINT)
    a.blit(printed(level, 1), 20, 8)
    for x, y in ((25, 14), (25, 24), (25, 34), (62, 11), (62, 21), (62, 31)):
        shot(a, x, y)
        a.line(x, y - 6, x, y - 4, INK_FAINT)
    a.ring(44.5, 36.5, 7, 1, RED)
    a.disc(44.5, 36.5, 2.4, RED)
    a.path([(50, 41), (58, 51), (64, 51)], RED)
    write(a, 66, 48, "Core", "text", RED_DEEP)
    for x, turn, pale in ((86, 1, 2), (112, 2, 2), (140, 5, 3)):
        a.blit(printed(turns[turn], pale), x, 8)
    a.blit(printed(level, 1), 177, 8)
    for y, lean in ((13, 1), (25, -1), (37, 1)):
        for x in (131, 146, 161, 176):
            shot(a, x + lean * 2, y + (x // 15) % 3)
    a.line(106, 64, 205, 64, INK_SOFT, dash=(3, 2))
    a.path([(201, 61), (205, 64), (201, 67)], INK_SOFT)
    write(a, 92, 61, "Roll", "text", INK_SOFT)
    return a


def build():
    craft = ase.Source(ART / "aircraft/kestrel.aseprite", (0, 14))
    for name, a in (("flying", flying(craft)), ("wake", wake(craft))):
        ase.write(ART / f"ui/figure_{name}.aseprite", (W, a.h), [("art", [a.a])], [100], [], [], SWATCHES)
