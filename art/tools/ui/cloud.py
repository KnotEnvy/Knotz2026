"""Cloud as one form under one light. Lobes join into a single surface; the light splits it into a lit plane and a
shadow plane, and anything standing nearer the light shades what is behind it. No lobe is shaded on its own."""
import numpy as np
from scipy.ndimage import gaussian_filter

FAR = -1e6


def turret(x, y, r, z, hi, lo, order, depth=2, toward=225, spread=95, squash=.9):
    """A cauliflower head: a lobe carrying smaller lobes on the side it grows toward, and those carrying smaller
    ones again. `order` is a list of (turn, size) pairs read in sequence, so every head is placed by the same hand."""
    out = [(x, y, r, r * squash, z, hi, lo)]
    if depth == 0 or r < 9:
        return out
    for n in range(2 if r < 13 else 3 if r < 22 else 4):
        turn, size = order[(len(out) + n * 3 + depth * 5 + int(r)) % len(order)]
        angle = np.radians(toward + (n - 1.5) * spread / 2 + turn)
        small = r * size
        out += turret(x + (r - small * .35) * np.cos(angle), y + (r * squash - small * .35) * np.sin(angle), small, z + 3, hi, lo, order, depth - 1,
                      toward + (n - 1.5) * spread / 2 + turn, spread * .8, squash)
    return out


def relief(shape, lobes):
    """Front surface of the lobes (x, y, rx, ry, z): its height, its normal and which lobe owns each pixel."""
    h, w = shape
    height = np.full(shape, FAR)
    normal = np.zeros(shape + (3,))
    owner = np.full(shape, -1)
    for n, (x, y, rx, ry, z) in enumerate(lobe[:5] for lobe in lobes):
        x0, x1, y0, y1 = max(0, int(x - rx)), min(w, int(x + rx) + 2), max(0, int(y - ry)), min(h, int(y + ry) + 2)
        if x0 >= x1 or y0 >= y1:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1]
        ex, ey = (xx + .5 - x) / rx, (yy + .5 - y) / ry
        cap = np.sqrt(np.clip(1 - ex * ex - ey * ey, 0, 1))
        rz = min(rx, ry) * .9
        top = z + rz * cap
        win = (ex * ex + ey * ey <= 1) & (top > height[y0:y1, x0:x1])
        height[y0:y1, x0:x1][win] = top[win]
        owner[y0:y1, x0:x1][win] = n
        n3 = np.stack([ex / rx, ey / ry, cap / rz], -1)
        n3 /= np.maximum(np.linalg.norm(n3, axis=-1, keepdims=True), 1e-9)
        normal[y0:y1, x0:x1][win] = n3[win]
    return height, normal, owner


def moved(field, dx, dy):
    """The field as seen dx, dy away."""
    out = np.full(field.shape, FAR)
    h, w = field.shape
    ys, yd = (slice(dy, h), slice(0, h - dy)) if dy >= 0 else (slice(0, h + dy), slice(-dy, h))
    xs, xd = (slice(dx, w), slice(0, w - dx)) if dx >= 0 else (slice(0, w + dx), slice(-dx, w))
    out[yd, xd] = field[ys, xs]
    return out


def lit(height, normal, light, reach=110, bias=2.0):
    """How squarely each pixel faces the light, and whether something nearer the light stands in the way."""
    light = np.asarray(light, float)
    light = light / np.linalg.norm(light)
    flat = np.hypot(light[0], light[1])
    ux, uy, climb = light[0] / flat, light[1] / flat, light[2] / flat
    shaded = np.zeros(height.shape, bool)
    for t in range(2, reach):
        shaded |= moved(height, int(round(ux * t)), int(round(uy * t))) > height + climb * t + bias
    return normal @ light, shaded


def planes(shape, lobes, light, soft=7, detail=.45, cuts=(.1, .32, .52, .7, .86), reach=90, floor=None, quiet=30):
    """Palette step per pixel, -1 outside, and the plane each pixel fell in. The whole mass is modelled first: its
    smoothed form sets the light, and the lobes only scallop the borders between planes, cast shadows across each
    other and leave an accent where one tucks behind the next. Each lobe names its lightest and darkest step."""
    height, normal, owner = relief(shape, lobes)
    inside = owner >= 0
    light = np.asarray(light, float)
    light = light / np.linalg.norm(light)
    low = min(lobe[4] for lobe in lobes) - 8 if floor is None else floor
    smooth = gaussian_filter(np.where(inside, height, low), soft)
    gy, gx = np.gradient(smooth)
    broad = np.stack([-gx, -gy, np.ones(shape)], -1)
    broad /= np.linalg.norm(broad, axis=-1, keepdims=True)
    size = np.array([min(lobe[2], lobe[3]) for lobe in lobes] + [1.0])[owner]
    share = np.where(size >= quiet, .08, detail)
    value = (1 - share) * (broad @ light) + share * (normal @ light)
    top = len(cuts)
    zone = np.digitize(value, cuts)
    zone = np.where(size >= quiet, np.minimum(zone, top - 1), zone)
    _, cast = lit(height, normal, light, reach, bias=5.0)
    _, tuck = lit(height, normal, light, 7, bias=1.2)
    zone = np.where(cast, np.minimum(zone, 1), zone)
    zone = np.where(tuck & ~cast & (zone >= 2), zone - 1, zone)
    hi = np.array([lobe[5] for lobe in lobes] + [0])[owner]
    lo = np.array([lobe[6] for lobe in lobes] + [0])[owner]
    step = np.clip(np.round(lo - 1 + (hi - lo + 1) * zone / top), 0, 7).astype(int)
    step[~inside] = -1
    return step, zone


def billows(shape, heads, light=(-.92, -.4)):
    """Cloud painted the way it is drawn: heads laid one over another, back to front, each (x, y, radius, step, shade,
    squash). A head is one flat step with a crescent one step lower on the side away from the light, `shade` pixels
    at its thickest. Heads of one step run together into a mass; only their shaded sides part them."""
    step = np.full(shape, -1)
    lx, ly = np.asarray(light, float) / np.hypot(*light)
    for x, y, r, tone, shade, squash in heads:
        ry = r * squash
        x0, x1, y0, y1 = max(0, int(x - r) - 1), min(shape[1], int(x + r) + 2), max(0, int(y - ry) - 1), min(shape[0], int(y + ry) + 2)
        if x0 >= x1 or y0 >= y1:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1] + .5
        body = ((xx - x) / r) ** 2 + ((yy - y) / ry) ** 2 <= 1
        block = step[y0:y1, x0:x1]
        block[body] = tone
        if shade:
            toward = ((xx - x - lx * shade) / r) ** 2 + ((yy - y - ly * shade) / ry) ** 2 <= 1
            block[body & ~toward] = tone - 1
    return step


def heads(x, y, r, tone, order, depth=2, toward=215, spread=110, squash=.9, top=7, shade=.3):
    """One billow and the smaller ones it carries on its lit side, each a step lighter than the one it sits on, as
    rows for `billows`. `order` is a list of (turn, size) pairs read in sequence, so every billow is placed by the
    same hand."""
    out = [(x, y, r, tone, max(1, round(r * shade)) if r >= 4 else 0, squash)]
    if depth == 0 or r < 7:
        return out
    for n in range(2 if r < 12 else 3 if r < 24 else 4):
        turn, size = order[(n * 3 + depth * 5 + int(r) + int(x)) % len(order)]
        angle = np.radians(toward + (n - 1.5) * spread / 2 + turn)
        small = r * size
        out += heads(x + (r - small * .3) * np.cos(angle), y + (r * squash - small * .3) * np.sin(angle), small, min(top, tone + 1), order, depth - 1,
                     toward + (n - 1.5) * spread / 2 + turn, spread * .85, squash, top, shade)
    return out
