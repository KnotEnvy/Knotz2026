import numpy as np
from PIL import Image

from .canvas import text_width, draw_text


def over(dst, src, x, y):
    """Paste RGBA src onto RGB/RGBA dst at whole pixels, clipping at the edges."""
    h, w = src.shape[:2]
    H, W = dst.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x0 >= x1 or y0 >= y1:
        return dst
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]
    on = s[..., 3] > 0
    region = dst[y0:y1, x0:x1]
    region[on, :3] = s[on, :3]
    if dst.shape[2] == 4:
        region[on, 3] = 255
    return dst


def scale(img, k):
    return np.repeat(np.repeat(img, k, 0), k, 1)


def contact(rows, grounds, pad=4, label_rgb=(246, 236, 208), gap=3):
    """rows: list of (label, [RGBA frames]). Each row is shown once per ground colour."""
    widths = [sum(f.shape[1] + gap for f in frames) for _, frames in rows]
    W = max(max(widths) + pad * 2, 64)
    blocks = []
    for label, frames in rows:
        fh = max(f.shape[0] for f in frames)
        block = np.zeros((10 + (fh + pad) * len(grounds), W, 3), np.uint8)
        block[:] = (24, 20, 40)
        draw_text(block, label.upper(), pad, 2, label_rgb)
        y = 10
        for g in grounds:
            block[y:y + fh + pad - 1, :] = g
            x = pad
            for f in frames:
                over(block, f, x, y + (fh - f.shape[0]) // 2 + pad // 2 - 1)
                x += f.shape[1] + gap
            y += fh + pad
        blocks.append(block)
    return np.concatenate(blocks, 0)


def save(img, path, k=1):
    Image.fromarray(scale(img, k) if k > 1 else img).save(path)
