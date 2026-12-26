"""Armour giving way: the breach at each seam of a boss's plating and the cracks that run out from it, drawn over the hull in each of its phases. Cracks stay in the plate: whatever stands higher than the seam is left whole."""
import numpy as np

from sculpt import Sheet, colour
from sculpt.canvas import blank

VESPER = [
    dict(at=(-46, -8), hole=[(-49, -10), (-46, -12), (-43, -10), (-42, -7), (-44, -5), (-47, -4), (-50, -7)],
         first=[[(-48, -10), (-51, -12), (-54, -11), (-57, -14), (-61, -13), (-64, -17)],
                [(-47, -5), (-49, -2), (-47, 1), (-49, 4), (-47, 7)],
                [(-43, -9), (-40, -11), (-37, -9), (-34, -12), (-31, -11)]],
         later=[[(-64, -17), (-68, -16), (-71, -20)], [(-57, -14), (-58, -19), (-56, -23)], [(-49, -2), (-54, -1), (-57, 2), (-61, 1)],
                [(-31, -11), (-28, -14), (-25, -13)], [(-37, -9), (-36, -4), (-38, 0), (-36, 4)], [(-40, -11), (-41, -16), (-39, -20)]],
         chip=[(-50, -11), (-54, -11), (-57, -14), (-58, -8), (-53, -5), (-50, -7)],
         lost=[[(-54, -13), (-51, -15), (-49, -12), (-52, -10)], [(-49, 1), (-46, 0), (-46, 4), (-49, 5)], [(-36, -11), (-33, -13), (-32, -10), (-35, -8)]]),
    dict(at=(42, 4), hole=[(39, 2), (42, 0), (45, 2), (46, 5), (44, 8), (41, 8), (38, 5)],
         first=[[(41, 1), (39, -3), (41, -7), (38, -11), (40, -15)],
                [(39, 5), (36, 4), (33, 7), (30, 6)],
                [(44, 7), (43, 11), (45, 14)]],
         later=[[(40, -15), (37, -19), (38, -24)], [(41, -7), (45, -9), (47, -13), (51, -14)], [(38, -11), (34, -12), (31, -16)],
                [(30, 6), (27, 4), (24, 6)], [(36, 4), (35, 0), (32, -3)], [(43, 11), (39, 13), (37, 17)]],
         chip=[(38, 4), (36, 4), (33, 7), (35, 11), (40, 10), (41, 8)],
         lost=[[(39, -4), (42, -6), (43, -2), (40, 0)], [(34, 4), (36, 6), (33, 9), (31, 7)], [(38, -12), (41, -14), (41, -10), (38, -9)]]),
]

CROWN = [
    dict(at=(-38, -22), rise=40, bold=True, hole=[(-41, -24), (-38, -26), (-35, -24), (-34, -21), (-36, -19), (-40, -18), (-42, -21)],
         first=[[(-41, -24), (-44, -27), (-45, -32), (-42, -36), (-44, -41), (-41, -46)],
                [(-42, -21), (-46, -20), (-50, -23), (-54, -20), (-58, -22)],
                [(-39, -18), (-41, -14), (-38, -10), (-41, -6), (-43, -2)]],
         later=[[(-41, -46), (-37, -50), (-38, -55)], [(-45, -32), (-50, -33), (-53, -29)], [(-42, -36), (-37, -38), (-33, -42)],
                [(-58, -22), (-62, -19), (-65, -22)], [(-50, -23), (-51, -28), (-55, -30)],
                [(-43, -2), (-46, 1), (-45, 5)], [(-38, -10), (-34, -8), (-31, -10)]],
         chip=[(-44, -27), (-45, -32), (-50, -33), (-52, -27), (-47, -23)],
         lost=[[(-45, -33), (-41, -36), (-40, -41), (-44, -43), (-47, -38)], [(-50, -24), (-46, -21), (-48, -17), (-53, -19)], [(-41, -14), (-38, -10), (-41, -6), (-44, -10)],
               [(-40, -47), (-36, -50), (-35, -46), (-38, -44)]]),
    dict(at=(36, 20), rise=40, bold=True, hole=[(33, 18), (36, 16), (39, 18), (40, 21), (38, 24), (35, 24), (32, 21)],
         first=[[(39, 18), (42, 17), (45, 20), (48, 16), (52, 17), (55, 13)],
                [(35, 24), (34, 27), (37, 30), (33, 33), (34, 37), (30, 40)],
                [(33, 20), (29, 22), (25, 26), (21, 23), (20, 18), (22, 13), (20, 8)]],
         later=[[(55, 13), (59, 14), (62, 10)], [(45, 20), (47, 25), (45, 29)], [(48, 16), (47, 11), (50, 7)],
                [(30, 40), (26, 41), (23, 45)], [(37, 30), (42, 31), (45, 35)],
                [(20, 8), (23, 4), (21, 0), (23, -4)], [(21, 23), (17, 25), (15, 29), (11, 30)]],
         chip=[(42, 17), (45, 20), (47, 25), (42, 26), (39, 22)],
         lost=[[(42, 16), (46, 15), (48, 19), (45, 22), (42, 21)], [(34, 27), (37, 30), (34, 34), (31, 31)], [(48, 15), (52, 12), (55, 13), (53, 17)],
               [(25, 25), (22, 22), (20, 25), (23, 28)]]),
]


RISE = 1.6


def stroke(points):
    out = []
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0))
        out += [(round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)) for k in range(n + 1)]
    return list(dict.fromkeys(out))


def inside(points, w, h):
    yy, xx = np.mgrid[0:h, 0:w]
    hit = np.zeros((h, w), bool)
    for (x0, y0), (x1, y1) in zip(points, points[1:] + points[:1]):
        if y0 == y1:
            continue
        cross = ((yy >= min(y0, y1)) & (yy < max(y0, y1))) & (xx < x0 + (yy - y0) * (x1 - x0) / (y1 - y0))
        hit ^= cross
    return hit


def sheet(pal, name, lit, pixel, seams):
    """Three frames a phase: the first seam open with one plate shed, the second the same, then both open with the cracks spread, more plates gone and one lifting."""
    h, w = lit[0].alpha.shape
    s = Sheet("bosses", name, w, h, pal)
    step = {tuple(c): (ramp, i) for ramp, cols in reversed(pal.ramps.items()) for i, c in enumerate(cols)}
    fire = pal.ramp("fire")

    def tone(rgb, by):
        ramp, i = step.get(tuple(int(v) for v in rgb[:3]), ("steel", 2))
        cols = pal.ramps[ramp]
        if by < 0:
            return cols[max(0, i + by)]
        return cols[min(len(cols) - 1, i + by + (i < 2) * 2)]

    def place(points):
        return [pixel(x, y) for x, y in points]

    for phase, f in enumerate(lit):
        base = colour(f, pal)
        for label, open_, spread in (("a", (0,), False), ("b", (1,), False), ("both", (0, 1), True)):
            img, hot = blank(w, h), blank(w, h)
            dark = np.zeros((h, w), bool)
            for n in open_:
                seam = seams[n]
                cx, cy = pixel(*seam["at"])
                near = (slice(cy - 2, cy + 3), slice(cx - 2, cx + 3))
                plate = f.alpha & ~f.glow & (f.z < np.median(lit[0].z[near][lit[0].alpha[near]]) + seam.get("rise", RISE))
                if spread:
                    lifted = inside(place(seam["chip"]), w, h) & plate
                    for y, x in zip(*np.nonzero(lifted)):
                        img[y, x] = (*tone(base[y, x], -1), 255)
                for k, line in enumerate(seam["first"] + (seam["later"] if spread else [])):
                    run = stroke(place(line))
                    for j, (x, y) in enumerate(run):
                        wide = k < len(seam["first"]) and j < len(run) * (.45 if spread else .3 if seam.get("bold") else 0)
                        for px, py in ((x, y), (x + 1, y)) if wide else ((x, y),):
                            if 0 <= px < w and 0 <= py < h and plate[py, px]:
                                dark[py, px] = True
                                if spread and np.hypot(px - cx, py - cy) < 9 and (px + py) % 3:
                                    hot[py, px] = (*fire[2 if np.hypot(px - cx, py - cy) > 5 else 3], 255)
                gap = inside(place(seam["hole"]), w, h) & f.alpha
                dark |= gap
                for shed in seam["lost"][:len(seam["lost"]) if spread else 1]:
                    dark |= inside(place(shed), w, h) & plate
                for y, x in zip(*np.nonzero(gap)):
                    d = np.hypot(x - cx, y - cy)
                    if d < 1.6:
                        hot[y, x] = (*fire[5], 255)
                    elif d < 2.8 and (x * 3 + y) % 2:
                        hot[y, x] = (*fire[3], 255)
            for y, x in zip(*np.nonzero(dark)):
                img[y, x] = (*tone(base[y, x], -3), 255)
            for y, x in zip(*np.nonzero(dark)):
                px, py = (x, y + 1) if x + 1 < w and dark[y, x + 1] else (x + 1, y)
                if px < w and py < h and f.alpha[py, px] and not dark[py, px]:
                    img[py, px] = (*tone(base[py, px], 1), 255)
            first = s.frame({"cracks": img, "glow": hot}, 100)
            s.tag(f"phase{phase + 1}_{label}", first, first)
    return s
