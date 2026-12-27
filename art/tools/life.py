"""What moves in the lagoon when nobody is shooting: gulls, fish, a ray, and boats that rock at their moorings."""
import numpy as np

import forge
import palette
import structures
from forge import Model, SPINE


def gull(lift):
    """lift: wing angle, up positive. Black tips, grey mantle, white head."""
    m = Model()
    s, c = np.sin(lift), np.cos(lift)
    tip = 3.4 * c + 3.6 * np.cos(lift * .3)
    for side in (1, -1):
        for (x0, z0), (x1, z1), ramp, base in (((.4, 3), (3.4 * c, 3 + 3.4 * s), "ivory", 3.6), ((3.4 * c, 3 + 3.4 * s), (tip * .82, 3 + 3.4 * s - 1.2 * s), "ivory", 3.1),
                                               ((tip * .82, 3 + 2.2 * s), (tip, 3 + 2 * s), "slate", .6)):
            m.face([(x0 * side, -1.5, z0), (x1 * side, -1.9 + (x1 > 4) * .9, z1), (x1 * side, .3 + (x1 > 4) * 1.3, z1), (x0 * side, 1.1, z0)], ramp, "wing", base=base, gain=2.6)
    m.loft([(-3.4, 0, 2.8, .4, .5), (-2.2, 0, 2.7, .8, 1), (1, 0, 2.7, .8, 1), (3.4, 0, 2.8, .9, .3)], "ivory", "body", profile=SPINE, base=4.4, gain=2, weight=1.5)
    return m


def gull_frames(bird=gull, headings=(("ne", 40), ("se", 140), ("sw", 220), ("nw", 320))):
    beat = [.75, .35, -.1, -.45, -.15, .4]
    tags, frames = [], []
    for name, heading in headings:
        tags.append((name, len(frames), len(frames) + len(beat) - 1))
        frames += [forge.render(bird(b), (17, 17), forge.spin(heading), cast=0, clean=False).image() for b in beat]
    return frames, tags


def ray(beat):
    """Seen through three metres of water, so it keeps to the reef's own dark ramps."""
    m = Model()
    for side in (1, -1):
        nose, elbow, tip, tail = (0, -6, 2), (4.6 * side, -2.4, 2 + beat * .8), (10 * side, .8, 2 + beat * 2.6), (0, 6, 2)
        m.face([nose, elbow, (0, 0, 3.4)], "fan", "disc", base=1.6, gain=2.4)
        m.face([elbow, tip, (3.6 * side, 3, 2 + beat * .3), (0, 0, 3.4)], "fan", "disc", base=1.3, gain=2.4)
        m.face([(0, 0, 3.4), (3.6 * side, 3, 2), tail], "fan", "disc", base=1.1, gain=2)
        m.face([(1.2 * side, -5.6, 2), (2.4 * side, -7.6, 2), (2.6 * side, -5, 2)], "fan", "horn", base=1.4, gain=0)
    m.slab([(-.45, 5), (.45, 5), (.3, 13), (-.1, 13)], 1.6, 2, "fan", "whip", base=.6, gain=0, weight=1.7)
    return m


def ray_frames():
    return [forge.render(ray(np.sin(k * np.pi / 4)), (29, 29), forge.spin(205), cast=.6).image() for k in range(8)]


EGRET = ("""
..w...
.aw...
..w...
..www.
..wwws
...ws.
...k..
...k..""", """
......
..w...
.aw...
..www.
..wwws
...ws.
..k.k.
..k...""", """
......
......
..www.
.wwwws
.w.ws.
.a.k..
...k..
......""")
PIPER = ("""
......
......
......
.kb...
..bbb.
..wwb.
...k..
......""", """
......
......
......
......
.kbb..
..bbb.
..wwb.
..k.k.""")


def waders():
    """Egrets stalking the pools, sandpipers running the tide line."""
    ink = dict(w=("ivory", 5), s=("ivory", 3), a=("amber", 3), k=("slate", 0), b=("timber", 1))
    def cut(text):
        image = np.zeros((9, 7, 4), np.uint8)
        for r, line in enumerate(text.strip("\n").splitlines()):
            for q, mark in enumerate(line):
                if mark in ink:
                    image[r, q] = (*palette.rgb(*ink[mark]), 255)
        return image
    egret, piper = [cut(t) for t in EGRET], [cut(t) for t in PIPER]
    order = [egret[0], egret[0], egret[1], egret[0], egret[2], egret[1]], [piper[0], piper[1], piper[0], piper[1], piper[0], piper[0]]
    return [*order[0], *order[1]], [1400, 900, 500, 1100, 700, 600, 160, 140, 160, 140, 900, 700], [("egret", 0, 5), ("piper", 6, 11)]


def shoal_frames(size=(37, 29), count=15, seed=4, frames=8):
    """Small fish holding station and shuffling: each is two or three dark pixels with a flank that flashes on the turn."""
    rng = np.random.default_rng(seed)
    fish = [(rng.normal(size[0] / 2, size[0] / 6), rng.normal(size[1] / 2, size[1] / 6), rng.uniform(0, 6.28), rng.choice([2, 3, 3, 4])) for _ in range(count)]
    out = []
    for k in range(frames):
        t = k * 2 * np.pi / frames
        image = np.zeros((size[1], size[0], 4), np.uint8)
        for i, (x, y, phase, length) in enumerate(fish):
            px, py = x + 1.6 * np.cos(t + phase), y + 1.1 * np.sin(t + phase)
            for step in range(length):
                xx, yy = int(px + step * .95), int(py - step * .45)
                if 0 <= xx < size[0] and 0 <= yy < size[1]:
                    lit = step == length - 1 and (k + i) % frames < 2
                    image[yy, xx] = (*palette.rgb("fan", 3 if lit else 0), 255)
        out.append(image)
    return out


def afloat(make, size, heading, foot=None, sway=5, wet=("keel",), frames=6):
    """Rock a hull about its keel. Returns colour layers and the waterline mask per frame."""
    renders = []
    for k in range(frames):
        t = k * 2 * np.pi / frames
        renders.append(forge.render(make(), size, forge.spin(heading, sway * np.sin(t), sway * .35 * np.cos(t)), centre=foot, relief=1.4))
    masks = []
    for r in renders:
        mask = np.zeros((*r.ramp.shape, 4), np.uint8)
        mask[np.isin(r.part, wet) & (r.height < .9)] = (*palette.rgb("foam", 1), 255)
        masks.append(mask)
    return renders, masks


BOATS = {
    "skiff": dict(make=structures.skiff, size=(21, 31), heading=0, sway=7),
    "skiff_moored": dict(make=structures.skiff, size=(31, 25), heading=68, sway=7),
    "fisher": dict(make=structures.fisher, size=(33, 41), heading=206, sway=5),
    "seaplane": dict(make=structures.seaplane, size=(49, 49), heading=250, sway=3, wet=("float",)),
}
