"""Enemy bullets: white-hot heart, saturated ring, near-black rim. Each kind keeps its own outline as well as its colour:
red is a small round shot (aimed), rose a square block (heavy), amber a diamond (fans), magenta a cross (bursts),
void a barbed hollow ring (cannot be swept away), cyan a lime needle (fast), shard a notched splinter (can be shot down)
and mirror a split capsule (the copy's own fire)."""
import numpy as np

import palette
from palette import rgb

palette.RAMPS.update(palette.load("bullets"))
RIM = ("steel", 0)
HOT = ("ivory", 5)

ROUND = ("danger", ["""
..kkk..
.k222k.
k23W32k
k2WWW2k
k23W32k
.k222k.
..kkk..
""", """
..kkk..
.k222k.
k2WWW2k
k2WWW2k
k2WWW2k
.k222k.
..kkk..
"""])

BLOCK = ("scarlet", ["""
.kkkkkkk.
k2222222k
k2333332k
k23WWW32k
k23WWW32k
k23WWW32k
k2333332k
k2222222k
.kkkkkkk.
""", """
.kkkkkkk.
k3333333k
k3222223k
k32WWW23k
k32WWW23k
k32WWW23k
k3222223k
k3333333k
.kkkkkkk.
"""])

DIAMOND = ("amber", ["""
....k....
...k3k...
..k333k..
.k33W33k.
k33WWW33k
.k33W33k.
..k333k..
...k3k...
....k....
""", """
....k....
...k3k...
..k3W3k..
.k3WWW3k.
k3WWWWW3k
.k3WWW3k.
..k3W3k..
...k3k...
....k....
"""])

CROSS = ("orchid", ["""
..kkkkk..
..k222k..
kkk2W2kkk
k222W222k
k2WWWWW2k
k222W222k
kkk2W2kkk
..k222k..
..kkkkk..
""", """
..kkkkk..
..k333k..
kkk3W3kkk
k33WWW33k
k3WWWWW3k
k33WWW33k
kkk3W3kkk
..k333k..
..kkkkk..
"""])

BARBED = ("violet", ["""
kk.kkk.kk
k3k222k3k
.k32k23k.
k22kkk22k
k2kkWkk2k
k22kkk22k
.k32k23k.
k3k222k3k
kk.kkk.kk
""", """
kk.kkk.kk
k4k333k4k
.k43k34k.
k33kkk33k
k3kkWkk3k
k33kkk33k
.k43k34k.
k4k333k4k
kk.kkk.kk
""", """
kk.kkk.kk
k4k222k4k
.k42k24k.
k22kkk22k
k2kkkkk2k
k22kkk22k
.k42k24k.
k4k222k4k
kk.kkk.kk
"""])

ORBS = {"red": (ROUND, 90), "rose": (BLOCK, 100), "amber": (DIAMOND, 90), "magenta": (CROSS, 90), "void": (BARBED, 100)}


def orb(ramp, rows):
    keys = {"k": RIM, "W": HOT, **{str(i): (ramp, i) for i in range(5)}}
    rows = rows.strip("\n").splitlines()
    out = np.zeros((len(rows), len(rows[0]), 4), np.uint8)
    for y, row in enumerate(rows):
        assert len(row) == len(rows[0]), row
        for x, ch in enumerate(row):
            if ch in keys:
                out[y, x] = (*rgb(*keys[ch]), 255)
    return out


def votes(classify, size, scale=8):
    """Sixteen headings of a shape, each pixel taking the class that covers most of it. classify(along, across) returns
    class numbers: -1 empty, 0 rim, 1 ring, 2 light, 3 white."""
    yy, xx = (np.mgrid[0:size * scale, 0:size * scale] + .5) / scale - size / 2
    weight = np.array([1, 1.05, 1.1, 1.2, 1.35])
    for k in range(16):
        a = k * np.pi / 8
        along, across = xx * np.sin(a) - yy * np.cos(a), xx * np.cos(a) + yy * np.sin(a)
        value = classify(along, np.abs(across))
        blocks = value.reshape(size, scale, size, scale).transpose(0, 2, 1, 3).reshape(size, size, -1)
        counts = np.stack([(blocks == v).sum(-1) for v in (-1, 0, 1, 2, 3)], -1) * weight
        yield counts.argmax(-1) - 1


def rimmed(shape, ramp, inks):
    """Colour the classes and close the rim: every empty pixel beside the body becomes near-black."""
    body = shape > 0
    near = np.zeros_like(body)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        near |= np.roll(body, (dy, dx), (0, 1))
    out = np.zeros((*shape.shape, 4), np.uint8)
    out[near & ~body] = (*rgb(*RIM), 255)
    for value, level in inks.items():
        out[shape == value] = (*rgb(*(HOT if level is None else (ramp, level))), 255)
    return out


def needle(along, across):
    t = (along + 4.7) / 9.4
    width = np.where(t > .7, (1 - t) / .3 * 2.4, .9 + 1.5 * np.clip(t, 0, 1) / .7)
    out = np.full(along.shape, -1)
    out[(t > 0) & (t < 1) & (across < width)] = 1
    out[(t > .28) & (t < .84) & (across < width - 1.0)] = 3
    return out


def splinter(along, across):
    t = (along + 4) / 8.5
    width = (1 - t) * 3.9 + .35
    out = np.full(along.shape, -1)
    body = (t > 0) & (t < 1) & (across < width) & ~((t < .3) & (across < (.3 - t) * 6))
    out[body] = 1
    out[body & (across < width - 1.1) & (t > .32)] = 2
    out[body & (across < width - 1.9) & (t > .34) & (t < .7)] = 3
    return out


def capsule(along, across):
    d = np.hypot(np.maximum(np.abs(along) - 1.6, 0), across * 1.02)
    out = np.full(along.shape, -1)
    out[d < 3.1] = 1
    out[(np.abs(along) < 2.9) & (across > .55) & (across < 2.0)] = 3
    out[(np.abs(along) < 3.4) & (across <= .55)] = 0
    return out


DARTS = {"cyan": (needle, "lime", 13), "shard": (splinter, "danger", 13), "mirror": (capsule, "mint", 13)}


def dart(shape, ramp, size):
    frames = []
    for light in (False, True):
        inks = {0: 0, 1: 3 if light else 2, 2: 4 if light else 3, 3: None}
        for field in votes(shape, size):
            frame = rimmed(field, ramp, inks)
            frame[field == 0] = (*rgb(*RIM), 255)
            frames.append(frame)
    return frames


def jobs(plain):
    colours = [(f"{r} {i}", c) for r in ("danger", "scarlet", "amber", "orchid", "violet", "lime", "mint", "steel", "ivory")
               for i, c in enumerate(palette.RAMPS[r])]

    def build():
        for kind, ((ramp, grids), ms) in ORBS.items():
            frames = [orb(ramp, g) for g in grids]
            plain(f"fx/bullet_{kind}", frames, [ms] * len(frames), [("fly", 0, len(frames) - 1)], "glow", colours=colours)
        for kind, (shape, ramp, size) in DARTS.items():
            plain(f"fx/bullet_{kind}", dart(shape, ramp, size), [100] * 32, [("dir", 0, 15), ("pulse", 16, 31)], "glow", colours=colours)

    return {"bullets": build}
