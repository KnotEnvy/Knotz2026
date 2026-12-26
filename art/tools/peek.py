"""Look at sculpted sheets without saving them: python art/tools/peek.py out.png scale module [first-last] [--grid]"""
import importlib
import sys

import numpy as np
from PIL import Image

from sculpt.canvas import draw_text

BACK = (26, 104, 120), (66, 65, 82)


def cell(image, scale, back, grid):
    h, w = image.shape[:2]
    out = np.zeros((h, w, 3), np.uint8)
    out[:] = back
    on = image[..., 3] > 0
    out[on] = image[on, :3]
    out = np.repeat(np.repeat(out, scale, 0), scale, 1)
    if not grid:
        return np.pad(out, ((scale, scale), (scale, scale), (0, 0)), constant_values=0)
    m = 14
    framed = np.zeros((h * scale + m, w * scale + m, 3), np.uint8)
    framed[m:, m:] = out
    for k in range(0, max(w, h)):
        tick = (255, 240, 160) if k % 5 == 0 else (90, 90, 110)
        if k < w:
            framed[m - (5 if k % 5 == 0 else 2):m, m + k * scale] = tick
            if k % 5 == 0:
                draw_text(framed, str(k), m + k * scale + 1, 1, (255, 240, 160))
                framed[m:, m + k * scale][::2] = (framed[m:, m + k * scale][::2] * .7).astype(np.uint8)
        if k < h:
            framed[m + k * scale, m - (5 if k % 5 == 0 else 2):m] = tick
            if k % 5 == 0:
                draw_text(framed, str(k), 0, m + k * scale + 1, (255, 240, 160))
                framed[m + k * scale, m:][::2] = (framed[m + k * scale, m:][::2] * .7).astype(np.uint8)
    return framed


def text(image, key, pal):
    """A frame as rows of the retouch characters, for writing patches against."""
    back = {tuple(pal[name]): ch for ch, name in key.items()}
    print("    " + "".join(str(x // 10 % 10) if x % 10 == 0 else " " for x in range(image.shape[1])))
    print("    " + "".join(str(x % 10) for x in range(image.shape[1])))
    for y, row in enumerate(image):
        print(f"{y:3d} " + "".join(back.get(tuple(p[:3]), "?") if p[3] else "." for p in row))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    out, scale, name, *span = args
    grid, per = "--grid" in sys.argv, 8
    which = name.split(":")
    sheets = importlib.import_module(f"craft.{which[0]}").build()
    sheets = [sheets[int(which[1])]] if len(which) > 1 else sheets
    rows = []
    if "--text" in sys.argv:
        module = importlib.import_module(f"craft.{which[0]}")
        key = getattr(module, "KEY", None) or importlib.import_module("craft.airframe").KEY
        for i in range(*[(int(v), int(v) + 1) for v in span[0].split("-")[:1]][0]):
            text(sheets[0].lit(i), key, sheets[0].pal)
        sys.exit()
    for n, s in enumerate(sheets):
        first, last = (int(v) for v in span[0].split("-")) if span else (0, len(s.frames) - 1)
        cells = [cell(s.lit(i), int(scale), BACK[n % 2], grid) for i in range(first, last + 1)]
        for k in range(0, len(cells), per):
            rows.append(np.concatenate(cells[k:k + per], 1))
    width = max(r.shape[1] for r in rows)
    rows = [np.pad(r, ((0, 0), (0, width - r.shape[1]), (0, 0))) for r in rows]
    Image.fromarray(np.concatenate(rows, 0)).save(out)
