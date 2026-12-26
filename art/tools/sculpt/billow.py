import numpy as np

from .render import LIGHT

FIRE_STEPS = (0.12, 0.26, 0.44, 0.64, 0.86)


def billow(w, h, puffs, holes=(), light_gain=0.08):
    """Fire and smoke as overlapping lit lobes. Returns (index image, kind image).

    puffs: (x, y, r, heat) with the origin at the canvas centre; heat 1 is white hot, 0 or less is smoke.
    kind 0 empty, 1 smoke, 2 fire. index is the ramp step in the smoke or fire ramp.
    """
    ys, xs = np.mgrid[0:h, 0:w]
    X, Y = xs + 0.5 - w / 2, ys + 0.5 - h / 2
    top = np.full((h, w), -1.0)
    lam = np.zeros((h, w))
    temp = np.full((h, w), -9.0)
    for x, y, r, heat in puffs:
        if r <= 0.4:
            continue
        d2 = ((X - x) ** 2 + (Y - y) ** 2) / (r * r)
        inside = d2 < 1
        nz = np.sqrt(np.clip(1 - d2, 0, 1))
        hgt = np.where(inside, r * nz, -1)
        l = ((X - x) / r) * LIGHT[0] + ((Y - y) / r) * LIGHT[1] + nz * LIGHT[2]
        win = hgt > top
        top = np.where(win, hgt, top)
        lam = np.where(win, l, lam)
        temp = np.where(inside, np.maximum(temp, heat * (0.35 + 0.65 * np.clip(1 - d2, 0, 1) ** 0.7)), temp)
    mask = top > 0
    for x, y, r in holes:
        if r > 0.4:
            mask &= ((X - x) ** 2 + (Y - y) ** 2) > r * r
    band = np.digitize(lam, (0.1, 0.55, 0.9))
    t = temp + light_gain * (np.minimum(band, 2) - 1)
    fire = np.digitize(t, FIRE_STEPS)
    kind = np.where(mask, np.where(fire > 0, 2, 1), 0)
    index = np.where(kind == 2, fire, np.array([1, 2, 3, 4])[band])
    return index, kind


def tidy(index, kind, passes=2):
    """Remove single stray pixels and fill single-pixel pinholes."""
    for _ in range(passes):
        code = np.where(kind > 0, kind * 8 + index, 0)
        pad = np.pad(code, 1)
        nb = [pad[1 + dy:pad.shape[0] - 1 + dy, 1 + dx:pad.shape[1] - 1 + dx]
              for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        same = sum((n == code).astype(int) for n in nb)
        lone = same == 0
        stack = np.stack(nb)
        for y, x in zip(*np.nonzero(lone)):
            vals = list(stack[:, y, x])
            c = max(set(vals), key=vals.count)
            if vals.count(c) >= 2 or code[y, x] != 0:
                kind[y, x], index[y, x] = c // 8, c % 8
    return index, kind


def paint(index, kind, pal, fire='fire', smoke='smoke'):
    h, w = index.shape
    fire_img = np.zeros((h, w, 4), np.uint8)
    smoke_img = np.zeros((h, w, 4), np.uint8)
    fr, sr = pal.ramp(fire), pal.ramp(smoke)
    f = kind == 2
    s = kind == 1
    fire_img[f, :3] = fr[np.clip(index[f], 0, len(fr) - 1)]
    fire_img[f, 3] = 255
    smoke_img[s, :3] = sr[np.clip(index[s], 0, len(sr) - 1)]
    smoke_img[s, 3] = 255
    return smoke_img, fire_img
