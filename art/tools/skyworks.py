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


def ropes(m, points, top, z0, z1):
    for x, y in points:
        beam(m, (x, y), (top[0] + (x - top[0]) * .3, top[1] + (y - top[1]) * .3), 1.6, z0, z1 - z0, "iron", "rope", base=1.4)


def balloon():
    m = Model()
    bag(m, 0, 0, 46, 58, 17)
    for y in (-14, 14):
        m.slab(rect(-6, y - 1.2, 6, y + 1.2), 6, 32, "iron", "sling", base=1.6, gain=2)
    m.slab(rect(-8, -17, 8, 17), 0, 7, "iron", "car", inset=.08, base=2.2, gain=3)
    m.slab(rect(-3, 10, 3, 14), 7, 9, "sodium", "lamp", base=1.6, gain=0, layer="glow", weight=1.6)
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


def far_ship(k, frames=4, long_=14):
    """A destroyer six miles down: a sliver, two lit windows and the thread of its wake."""
    w, h = 11, 48
    image = np.zeros((h, w, 4), np.uint8)
    dot = lambda x, y, ramp, step: image.__setitem__((y, x), (*palette.rgb(ramp, step), 255))
    for y in range(3, h):
        t = (y - 3) / (h - 3)
        for x in (5 - round(1 + t * 3.4), 5 + round(1 + t * 3.4)):
            if t < .4 or (y - k * 2) % 7 < 3.6 - t * 2:
                dot(x, y, "deep", 4 if t < .55 else 3)
        if y > long_ and (y < long_ + 7 or (y - k * 3) % 6 < 3 - t * 2):
            dot(5, y, "spray", 0)
    for y in range(long_ + 1):
        wide = 0 if y < 3 else 1
        for x in range(5 - wide, 6 + wide):
            dot(x, y, "iron", 2 if x > 5 or y == long_ else 4 if x == 5 else 5)
    dot(5, 6, "sodium", 3)
    dot(5, 10, "sodium", 2)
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
