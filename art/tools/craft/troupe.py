"""The drawing kit of the second six small characters: an empty frame, hand rows turned over, an outline that is darkest away from the light, and the writer of their files."""
import numpy as np

import aseio
import forge
from palette import ART


def blank(size):
    w, h = size
    return forge.Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), np.zeros((h, w)), np.full((h, w), "", object))


def solid(r):
    return r.ramp != ""


def over(r, top, dx=0, dy=0):
    """Lay one frame on another, moved by whole pixels."""
    h, w = r.ramp.shape
    for y, x in zip(*np.nonzero(solid(top))):
        if 0 <= x + dx < w and 0 <= y + dy < h:
            for a, b in ((r.ramp, top.ramp), (r.level, top.level), (r.layer, top.layer)):
                a[y + dy, x + dx] = b[y, x]
    return r


def outline(ink, r, dark, lit=None, only=None):
    """One pixel round the shape: dark where it faces away from the light (below and right), lit or nothing where it faces it."""
    on, (h, w) = solid(r), r.ramp.shape
    pad = np.pad(on, 1)
    shade = pad[:-2, 1:-1] | pad[1:-1, :-2]
    light = pad[2:, 1:-1] | pad[1:-1, 2:]
    for y, x in zip(*np.nonzero(~on & (shade | light))):
        if only is not None and not only(x, y):
            continue
        key = dark if shade[y, x] else lit
        if key:
            ink.paint(r, x, y, key)
    return r


def flipped(rows):
    return [row[::-1] for row in rows]


def save(name, size, groups, ink, pivot=None, layers=None):
    """groups: [(tag, [frames], ms or [ms per frame])]. layers: {name: [frames]} drawn over the first, such as glow."""
    frames, times, tags = [], [], []
    for tag, sheets, ms in groups:
        tags.append((tag, len(frames), len(frames) + len(sheets) - 1))
        frames += [s.image() if hasattr(s, "image") else s for s in sheets]
        times += list(ms) if isinstance(ms, (list, tuple)) else [ms] * len(sheets)
    stack = [("art", frames)] + [(n, [s.image() if hasattr(s, "image") else s for s in f]) for n, f in (layers or {}).items()]
    aseio.write(ART / f"enemies/{name}.aseprite", size, stack, times, tags, [("pivot", [(0, *(pivot or (size[0] // 2, size[1] // 2)))])], ink.colours)
