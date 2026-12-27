"""The two marks of a machine that is alive and can kill: a warm lens in a dark socket that turns to look at the
player and breathes, and one unbroken rim of pale steel round the whole silhouette, the same in every sector, so it
holds on dark ground. Scenery and wrecks carry neither."""
import numpy as np
from scipy import ndimage

import aseio
import palette
from palette import ART, rgb

INKS = [(f"{r} {i}", c) for r in ("fire", "oxblood", "sodium") for i, c in enumerate(palette.RAMPS[r])]
SOCKET = ("oxblood", 0)
RIM = ("slate", 4)
GAZES = [(0, 0), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]
CELL, MID = 9, 4
SMALL = [(1, 2, 3), (1, 2, 4), (2, 3, 5)]
LARGE = [(0, 1, 2, 3), (1, 2, 3, 4), (1, 2, 4, 5)]


def cell():
    return np.zeros((CELL, CELL, 4), np.uint8)


def dot(img, x, y, colour):
    img[MID + y, MID + x] = (*rgb(*colour), 255)


def socket(img, reach):
    for y in range(-reach, reach + 1):
        for x in range(-reach, reach + 1):
            if max(abs(x), abs(y)) == reach and abs(x) + abs(y) < 2 * reach - (reach > 2):
                dot(img, x, y, SOCKET)


def small(gaze, breath):
    """Three pixels across: the glass, its glow leaning the way it looks, one hot point."""
    img, (gx, gy), (glass, lit, hot) = cell(), GAZES[gaze], SMALL[breath]
    socket(img, 2)
    for y in (-1, 0, 1):
        for x in (-1, 0, 1):
            near = abs(x - gx) + abs(y - gy)
            dot(img, x, y, ("fire", hot if near == 0 else lit if near == 1 else glass))
    return img


def large(gaze, breath):
    """Five pixels across: a dark glass, an iris that slides toward what it watches, a hot pupil."""
    img, (gx, gy), (rim, glass, iris, hot) = cell(), GAZES[gaze], LARGE[breath]
    socket(img, 3)
    for y in range(-2, 3):
        for x in range(-2, 3):
            if abs(x) + abs(y) == 4:
                dot(img, x, y, SOCKET)
                continue
            dx, dy = x - gx, y - gy
            inside = max(abs(dx), abs(dy)) <= 1
            edge = max(abs(x), abs(y)) == 2
            dot(img, x, y, ("fire", hot if (dx, dy) == (0, 0) else iris if inside and not (edge and abs(dx) + abs(dy) == 2) else rim if edge and x + y > 0 else glass))
    if breath == 2:
        dot(img, gx - 1, gy - 1, ("fire", 4))
    return img


def flare(reach, beat):
    """The instant before it fires the whole glass goes white-hot."""
    img = cell()
    socket(img, reach + 1)
    for y in range(-reach, reach + 1):
        for x in range(-reach, reach + 1):
            if reach == 2 and abs(x) + abs(y) == 4:
                dot(img, x, y, SOCKET)
                continue
            d = abs(x) + abs(y)
            dot(img, x, y, ("fire", 6 if d == 0 else 5 if d <= 1 + beat * (reach - 1) else 4 if d <= reach else 3))
    return img


def watch():
    frames, tags = [], []
    for name, draw, reach in (("small", small, 1), ("large", large, 2)):
        tags.append((name, len(frames), len(frames) + 26))
        frames += [draw(g, b) for g in range(9) for b in range(3)]
        tags.append((f"{name}_flare", len(frames), len(frames) + 1))
        frames += [flare(reach, b) for b in range(2)]
    aseio.write(ART / "fx/watch.aseprite", (CELL, CELL), [("art", frames)], [120] * len(frames), tags, [("pivot", [(0, MID, MID)])], INKS)


def contour(r, layer="hull"):
    """Draw the rim outside the form, so no lit edge is lost; where the form meets the edge of its canvas it turns inward."""
    ramp, level = RIM
    solid = r.ramp != ""
    ring = ndimage.binary_dilation(solid, structure=ndimage.generate_binary_structure(2, 1)) & ~solid
    border = np.zeros_like(solid)
    border[0], border[-1], border[:, 0], border[:, -1] = True, True, True, True
    ring |= solid & border
    r.ramp[ring], r.level[ring], r.layer[ring] = ramp, level, layer
    if hasattr(r, "part"):
        r.part[ring] = "contour"
    return r


def mount(radius=13, steps=16, reach=1.3):
    """Round a heavy gun's danger ring two runs of amber chase each other for as long as the gun lives."""
    size = 2 * radius + 5
    mid, frames, count = size // 2, [], radius * 7
    for f in range(steps):
        img = np.zeros((size, size, 4), np.uint8)
        for k in range(count):
            a = k / count * 2 * np.pi
            behind = (f * np.pi / steps - a) % np.pi
            if behind > reach:
                continue
            x, y = int(round(mid + np.cos(a) * radius)), int(round(mid + np.sin(a) * radius))
            img[y, x] = (*rgb("sodium", 3 if behind < .16 else 2 if behind < .75 else 1), 255)
            if behind < .3:
                img[int(round(mid + np.sin(a) * (radius - 1))), int(round(mid + np.cos(a) * (radius - 1)))] = (*rgb("sodium", 2), 255)
        frames.append(img)
    aseio.write(ART / "fx/watch_arc.aseprite", (size, size), [("art", frames)], [50] * steps, [("turn", 0, steps - 1)], [("pivot", [(0, mid, mid)])], INKS)


JOBS = {"fx/watch": watch, "fx/watch_arc": mount}
