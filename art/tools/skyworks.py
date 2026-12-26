"""The industry over the clouds: gasbags, mooring masts, flare stacks, slung platforms, pipelines, freight airships. Iron, rust and soot, nothing ivory: that is the enemy's."""
import numpy as np

import palette
from forge import Model, ngon, rect
from harbour import beam

ROUND = [(np.cos(a), np.sin(a)) for a in np.arange(12) * np.pi / 6]


def bag(m, x, y, z, length, r, ramp="rust", band="iron", base=2.0, patches=1):
    """A gasbag lying fore and aft: full in the middle, gored, girdled with iron."""
    h = length / 2
    cut = [(-1, .12), (-.93, .42), (-.78, .7), (-.5, .92), (-.15, 1), (.2, .98), (.55, .84), (.8, .58), (.95, .28), (1, .1)]
    m.loft([(y + t * h, x, z, r * k, r * k) for t, k in cut], ramp, f"bag{x:.0f}{y:.0f}", profile=ROUND, base=base, gain=3.4)
    name = f"bag{x:.0f}{y:.0f}"
    for t in (-.62, -.2, .22, .62):
        m.paint(rect(x - r * 1.1, y + t * h - .8, x + r * 1.1, y + t * h + .8), band, name, shift=-1, layer="hull", weight=1.2)
    if patches:
        m.paint(rect(x - r * .5, y - h * .14, x + r * .1, y + h * .16), "ochre", name, shift=-1, layer="hull")


def gondola(m, y0, y1, half, z, deep):
    """A boat of planks on an iron keel: pointed bow, open well with a coaming, two lit ports."""
    long_ = y1 - y0
    plan = [(-half * .5, y1), (-half * .92, y0 + long_ * .72), (-half, y0 + long_ * .34), (-half * .55, y0 + long_ * .1), (0, y0), (half * .55, y0 + long_ * .1), (half, y0 + long_ * .34), (half * .92, y0 + long_ * .72), (half * .5, y1)]
    m.slab([(x * .7, y0 + 1 + (y - y0) * .94) for x, y in plan], z - 2, z, "iron", "keel", base=1.4, gain=2)
    m.slab(plan, z, z + deep, "rust", "boat", inset=-.1, base=2.6, gain=3.6)
    m.slab([(x * 1.12, y) for x, y in plan], z + deep, z + deep + 1.4, "ochre", "rail", base=2.6, gain=2.6)
    m.slab([(x * .74, y0 + long_ * .12 + (y - y0) * .82) for x, y in plan], z + deep + 1.4, z + deep + 1.6, "rust", "well", base=1.6, gain=0)
    for y in np.arange(y0 + long_ * .3, y1 - 3, 4):
        m.paint(rect(-half, y, half, y + 1), "rust", "well", shift=-1, layer="hull")
    for x in (-half * .36, half * .1):
        m.face([(x, y1 + 1.4, z + deep * .8), (x + half * .28, y1 + 1.4, z + deep * .8), (x + half * .28, y1 + 1.4, z + deep * .3), (x, y1 + 1.4, z + deep * .3)], "sodium", "port", base=2, gain=0, layer="glow", weight=2)


def balloon():
    m = Model()
    bag(m, 0, 0, 46, 58, 17)
    gondola(m, -17, 22, 9.5, -2, 9)
    for x in (-6.5, 6.5):
        for y in (-6, 12):
            beam(m, (x, y), (x * 1.3, y * 1.1), 1.1, 8, 26, "ochre", "stay", base=1.8)
    m.slab(rect(-5, 3, 1, 8), 8, 11, "tin", "bale", base=2.4, gain=3)
    m.slab(ngon(3.4, 13, 2.2, 7), 8, 12, "redlead", "drum", base=2.4, gain=3)
    return m


def liner():
    """The last passenger airship still flying: pale envelope, a long lit promenade under it, four engine cars, a gallery of lamps at the tail."""
    m = Model()
    m.slab([(-9, -66), (0, -78), (9, -66), (11, -30), (11, 44), (7, 58), (-7, 58), (-11, 44), (-11, -30)], -6, 10, "rust", "promenade", inset=.06, base=2.4, gain=3.4)
    bag(m, 0, 0, 34, 206, 30, "tin", "iron", 2.5, 0)
    name = "bag00"
    m.paint(rect(-34, -84, 34, -74), "redlead", name, level=2, layer="hull")
    m.paint(rect(-34, 62, 34, 68), "redlead", name, level=2, layer="hull")
    m.paint(rect(-34, -44, 34, -43), "tin", name, shift=-1, layer="hull")
    m.paint(rect(-34, 22, 34, 23), "tin", name, shift=-1, layer="hull")
    m.paint([(-13, -20), (-4, -24), (-2, 6), (-14, 10)], "ochre", name, shift=-1, layer="hull")
    m.paint([(6, 34), (15, 32), (14, 48), (7, 50)], "smoke", name, level=1, layer="hull")
    for x in (-3.2, 2.2):
        m.paint(rect(x, -98, x + 1, 92), "tin", name, shift=1, layer="hull")
    for side in (-1, 1):
        m.face([(side * 8, 66, 34), (side * 44, 84, 34), (side * 46, 102, 34), (side * 34, 104, 34), (side * 6, 98, 34)], "redlead", "fin", base=2.4, gain=2)
        m.paint([(side * 12, 95), (side * 44, 95), (side * 44, 96.4), (side * 12, 96.4)], "redlead", "fin", shift=-1, layer="hull")
        for y in (-34, 28):
            m.slab(rect(side * 37 - 4, y - 9, side * 37 + 4, y + 9), 14, 24, "iron", f"engine{side}{y}", inset=.14, base=2.8, gain=3.4)
            m.slab(ngon(side * 37, y + 11, 6.4, 10), 17, 18.4, "smoke", "screw", base=1.2, gain=1)
            beam(m, (side * 22, y), (side * 36, y), 3.4, 17, 4, "iron", "strut", base=2)
        for y in range(-60, 56, 9):
            m.face([(side * 11.8, y, -1), (side * 11.8, y + 5, -1), (side * 12.4, y + 5, 5), (side * 12.4, y, 5)], "sodium", "windows", base=2, gain=0, layer="glow", weight=2)
    m.face([(-1.2, 64, 62), (1.2, 64, 62), (1.2, 104, 76), (-1.2, 104, 76)], "redlead", "rudder", base=3.2, gain=1, weight=1.4)
    for y in (-88, -28, 40):
        m.slab(ngon(0, y, 1.6, 6), 64, 67, "sodium", "lamp", base=2.4, gain=0, layer="glow", weight=2)
    for x in (-5, -1.5, 2):
        m.face([(x, 58.6, -2), (x + 2.4, 58.6, -2), (x + 2.4, 58.6, 6), (x, 58.6, 6)], "sodium", "stern", base=2, gain=0, layer="glow", weight=2)
    return m


def mast(height=150):
    """A mooring mast standing up out of the cloud: iron drum below, waisted trunk, a cup at the top for the noses of airships."""
    m = Model()
    m.slab(ngon(0, 0, 17, 10), -30, 14, "iron", "drum", inset=.2, base=2, gain=3.4)
    for z0, z1, r, inset, ramp in ((14, 60, 10, .2, "rust"), (60, 104, 8, .14, "iron"), (104, height, 6.8, .1, "rust")):
        m.slab(ngon(0, 0, r, 8), z0, z1, ramp, f"trunk{z0}", inset=inset, base=2, gain=3.4)
    for z, r in ((58, 15), (102, 12)):
        m.slab(ngon(0, 0, r, 10), z, z + 4, "iron", "stage", base=2.8, gain=3)
        m.slab(ngon(0, 0, r * .9, 10), z + 4, z + 6, "iron", "rail", base=1.4, gain=2)
    m.slab(ngon(0, 0, 11, 10), height, height + 5, "iron", "table", base=2.8, gain=3)
    m.slab(ngon(0, 0, 7, 8), height + 5, height + 15, "redlead", "cup", inset=-.3, base=2.2, gain=3)
    m.slab(ngon(0, 0, 7.4, 8), height + 15, height + 15.4, "smoke", "throat", base=.6, gain=0)
    beam(m, (0, 0), (27, 7), 4, 64, 5, "iron", "arm", base=2.4)
    for z in (62, 106):
        m.face([(-1.2, 9, z + 3), (1.2, 9, z + 3), (1.2, 9, z + 8), (-1.2, 9, z + 8)], "sodium", "pane", base=1.8, gain=0, layer="glow", weight=2)
    return m


def stack(height=128):
    """Two flare pipes in one collar, the taller one burning."""
    m = Model()
    m.slab(ngon(0, 0, 19, 8), -30, 16, "iron", "foot", inset=.16, base=1.8, gain=3.4)
    m.slab(rect(-13, -4, 13, 9), 16, 30, "rust", "house", inset=.06, base=2, gain=3)
    m.slab(ngon(-6, 0, 5.4, 10), 16, height, "rust", "pipe", inset=.16, base=2.2, gain=3.6)
    m.slab(ngon(7, 2, 4.6, 10), 16, height * .68, "iron", "pipe2", inset=.14, base=2, gain=3.6)
    for z in (52, 84):
        m.slab(rect(-12, -5, 12, 7), z, z + 4, "iron", "collar", base=2.6, gain=3)
    for z in (height - 12, height - 6):
        m.slab(ngon(-6, 0, 5.8, 10), z, z + 2, "smoke", "scorch", base=1, gain=2)
    m.slab(ngon(-6, 0, 4, 10), height, height + .4, "fire", "mouth", base=3, gain=0, layer="glow", weight=1.4)
    for x in (-9, -3, 3, 9):
        m.face([(x - 1.2, 9.1, 19), (x + 1.2, 9.1, 19), (x + 1.2, 9, 24), (x - 1.2, 9, 24)], "sodium", "pane", base=1.6, gain=0, layer="glow", weight=1.8)
    return m


def platform():
    """A works slung under four gasbags: furnace hall, tanks, a pouring lip over the edge, coal and slag."""
    m = Model()
    plan = [(-44, -30), (-32, -42), (32, -42), (46, -28), (46, 28), (34, 42), (-34, 42), (-44, 30)]
    m.slab(plan, -16, -4, "iron", "keel", inset=-.12, base=1.2, gain=3)
    m.slab(plan, -4, 4, "rust", "edge", base=2, gain=3)
    m.face([(x * .95, y * .95, 4.2) for x, y in plan], "iron", "deck", base=1.8, gain=2)
    for x in (-24, 0, 24):
        m.paint(rect(x, -42, x + 1, 42), "iron", "deck", shift=-1, layer="hull")
    for y in (-18, 8, 28):
        m.paint(rect(-46, y, 46, y + 1), "iron", "deck", shift=-1, layer="hull")
    m.slab(rect(-22, -26, 20, 0), 4, 25, "rust", "hall", inset=.04, base=2, gain=3)
    for x in np.arange(-20, 18, 9):
        m.face([(x, -26, 25), (x + 9, -26, 25), (x + 9, -26, 31), (x + 1, -26, 31)], "rust", "saw", base=3)
        m.face([(x, -26, 25), (x + 8, -26, 32), (x + 8, 0, 32), (x, 0, 25)], "iron", "saw", base=2.8, gain=3)
        m.face([(x + 8, -26, 32), (x + 9, -26, 25), (x + 9, 0, 25), (x + 8, 0, 32)], "fire", "glass", base=2, gain=0, layer="glow", weight=1.2)
    for x in np.arange(-18, 16, 8):
        m.face([(x, .2, 7), (x + 4.6, .2, 7), (x + 4.6, .2, 15), (x, .2, 15)], "fire", "door", base=3, gain=0, layer="glow", weight=1.6)
    for x, y, r, tall, ramp in ((31, -22, 8, 15, "redlead"), (32, 2, 8, 15, "iron"), (31, 24, 7, 12, "iron")):
        m.slab(ngon(x, y, r, 10), 4, 4 + tall, ramp, f"tank{y}", inset=.06, base=2, gain=3.6)
        m.slab(ngon(x, y, r * .5, 8), 4 + tall, 6 + tall, ramp, f"tank{y}", base=2.8, gain=3)
    for x in (-32, -26):
        m.slab(ngon(x, -20, 3.4, 8), 4, 58, "smoke", "chimney", inset=.2, base=1.6, gain=3)
        m.slab(ngon(x, -20, 3, 8), 58, 58.4, "fire", "bore", base=1.6, gain=0, layer="glow")
    m.slab(rect(-20, 14, 6, 34), 4, 8, "smoke", "heap", inset=.3, base=1.2, gain=3.6)
    m.slab(rect(-52, 6, -30, 16), 2, 6, "iron", "lip", base=2.4, gain=3)
    m.slab(rect(-52, 8.4, -30, 13.6), 6, 6.3, "fire", "channel", base=3, gain=0, layer="glow", weight=1.4)
    beam(m, (12, 26), (52, 48), 4, 26, 5, "ochre", "jib", base=1.8)
    m.slab(ngon(12, 26, 6, 8), 4, 32, "ochre", "crane", inset=.2, base=1.8, gain=3)
    return m


def slung():
    """The platform with its gasbags above it."""
    m = platform()
    for x, y in ((-50, -40), (50, -40), (-52, 46), (52, 44)):
        bag(m, x, y, 62, 56, 16, base=1.9, patches=y > 0)
        m.slab(rect(x * .84 - 1.4, y * .78 - 1.4, x * .84 + 1.4, y * .78 + 1.4), 2, 50, "iron", "strop", base=1.6, gain=2)
    return m


def pipeline(length=330):
    """Three pipes in cradles, hung from gasbags right across the sky."""
    m = Model()
    h = length / 2
    for x, r, ramp in ((-7, 3.8, "rust"), (1, 4.6, "iron"), (9, 3.4, "redlead")):
        m.loft([(-h, x, 0, r, r), (h, x, 0, r, r)], ramp, f"pipe{x}", profile=ROUND, base=2, gain=3.6)
        for y in np.arange(-h + 14, h, 34):
            m.paint(rect(x - 6, y, x + 6, y + 2), ramp, f"pipe{x}", shift=-1.4, layer="hull", weight=1.3)
    for y in np.arange(-h + 30, h, 68):
        m.slab(rect(-14, y - 3, 15, y + 3), -7, 6, "iron", "cradle", base=2.2, gain=3)
    for y in (-h * .56, h * .02, h * .6):
        bag(m, 0, y, 42, 62, 17, base=2)
        for x in (-11, 11):
            m.slab(rect(x - 1.2, y - 1.2, x + 1.2, y + 1.2), 4, 34, "iron", "strop", base=1.6, gain=2)
    return m


def airship():
    """A freighter of the works, patched and blackened, her car slung close under a long bag."""
    m = Model()
    m.slab(rect(-6, -22, 6, 18), -2, 8, "iron", "car", inset=.1, base=2, gain=3)
    bag(m, 0, 0, 22, 112, 16, "rust", "iron", 2.1, 0)
    m.paint([(-20, -52), (20, -52), (20, -40), (-20, -40)], "smoke", "bag00", level=1, layer="hull")
    m.paint(rect(-5, -30, 4, -16), "ochre", "bag00", shift=-1, layer="hull")
    m.paint(rect(-9, 8, -2, 20), "ochre", "bag00", shift=-1, layer="hull")
    for side in (-1, 1):
        m.face([(side * 4, 36, 22), (side * 23, 48, 22), (side * 23, 58, 22), (side * 3, 56, 22)], "redlead", "fin", base=2.2, gain=2)
        m.slab(rect(side * 21 - 3, -4, side * 21 + 3, 8), 8, 14, "iron", "engine", inset=.1, base=2.4, gain=3)
        beam(m, (side * 8, 2), (side * 20, 2), 2.6, 9, 3, "iron", "strut", base=1.8)
    m.face([(-.9, 36, 34), (.9, 36, 34), (.9, 58, 44), (-.9, 58, 44)], "redlead", "rudder", base=3, gain=1, weight=1.4)
    m.slab(ngon(0, -50, 1.4, 6), 27, 30, "sodium", "lamp", base=2, gain=0, layer="glow", weight=2)
    return m


SHIP = ("...a...", "..aba..", "..aba..", ".abbc..", ".abdbc.", ".abdbc.", ".abbbc.", "abgegbc", "abeeebc", "abgegbc", "abbebbc", "abgdgbc", "abbdbbc", "abbbbbc", ".abdbc.", ".abdbc.", ".abbbc.", ".abbbc.", "..bbc..")
PAINT = {"a": ("iron", 5), "b": ("iron", 4), "c": ("iron", 2), "d": ("iron", 1), "e": ("iron", 6), "g": ("iron", 3)}


def far_ship(k, size=(27, 66)):
    """A destroyer six miles down: bow, turrets, bridge and funnels, the thread of its wake and the wedge it opens."""
    w, h = size
    image, mid = np.zeros((h, w, 4), np.uint8), w // 2
    dot = lambda x, y, ramp, step: image.__setitem__((y, x), (*palette.rgb(ramp, step), 255))
    for y in range(5, h):
        t = (y - 5) / (h - 5)
        out = round(3 + t * 9)
        if (y - k) % 8 < 8 - t * 5:
            for x in (mid - out, mid + out):
                dot(x, y, "deep", 4 if t < .5 else 3)
        if y > 20 and (y - k * 2) % 8 < 7 - t * 4:
            for x in range(mid - (t < .55), mid + 1 + (t < .55)):
                dot(x, y, "deep", 4)
    for y, row in enumerate(SHIP):
        for x, mark in enumerate(row):
            if mark != ".":
                dot(mid - 3 + x, y + 3, *PAINT[mark])
    return image


def pour(k, frames=8, size=(17, 78)):
    """Slag going over the lip: a rope of it that breaks to drops and cools as it falls away beneath."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w] + .5
    t = k / frames
    down = y / h
    mid = w * .42 + down * 3 + np.sin(2 * np.pi * (down * 2 - t)) * .9
    half = 2.9 * (1 - down * .62)
    lumps = np.sin(2 * np.pi * (down * 6 - t * 2)) + .5 * np.sin(2 * np.pi * (down * 11 - t * 3))
    solid = (np.abs(x - mid) < half) & ((down < .3) | (lumps > -1.1 + down * 2.0))
    heat = 3.9 - down * 3.2 - np.abs(x - mid) / half * 1.1 + .4 * (lumps > .8)
    image = np.zeros((h, w, 4), np.uint8)
    for step in range(0, 5):
        image[solid & (np.clip(np.floor(heat), 0, 4) == step)] = (*palette.rgb("fire", step), 255)
    return image


def jet(k, frames=8, size=(37, 45)):
    """Gas burning off at a stack mouth, laid over by the wind."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w] + .5
    t, field = k / frames, np.zeros((h, w))
    for n, (reach, wide, off) in enumerate(((1, 5, 0), (.72, 4.4, .33), (.5, 3.6, .66))):
        long_ = 40 * reach * (.86 + .14 * np.sin(2 * np.pi * (t + off)))
        px, py = x - 7, h - 5 - y
        along = (px * .62 + py * .78) / long_
        side = px * .78 - py * .62 - np.sin(2 * np.pi * (along * 1.3 - t + off)) * 2.6 * np.clip(along, 0, 1) + along ** 2 * 7 * (n - 1)
        body = 1 - np.abs(side) / (wide * np.clip(np.sin(np.pi * np.clip(along * .86 + .1, 0, 1)), .02, 1))
        field = np.maximum(field, np.where((along > 0) & (along < 1), body * (1.05 - .55 * along), 0))
    image = np.zeros((h, w, 4), np.uint8)
    for low, step in ((.06, 1), (.22, 2), (.42, 3), (.66, 4)):
        image[field > low] = (*palette.rgb("fire", step), 255)
    return image
