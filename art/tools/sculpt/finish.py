import numpy as np

from .render import BANDS, LIGHT


def shift(a, dx, dy, fill):
    out = np.full_like(a, fill)
    h, w = a.shape[:2]
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    out[yd, xd] = a[ys, xs]
    return out


def light(f, light_dir=LIGHT, bands=BANDS):
    """Quantise the fixed light into ramp steps: 0 deep shade, 3 level surface, 4 lit plane, 5 glint."""
    m = f.model
    normal = f.normal
    if f.pose.swing != 1.0 and f.pose.roll:
        a = np.radians(-f.pose.roll * (1 - f.pose.swing))
        c, s = np.cos(a), np.sin(a)
        normal = normal @ np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]).T
    lam = normal @ light_dir
    tone = np.digitize(lam, bands).astype(np.int8)
    half = light_dir + np.array([0, 0, 1.0])
    half /= np.linalg.norm(half)
    spec = normal @ half
    for i, name in enumerate(f.names):
        opt = m.mat(name)
        here = f.alpha & (f.mat == i)
        if not here.any():
            continue
        if 'bias' in opt:
            tone[here] = np.digitize(lam[here] + opt['bias'], bands)
        if 'gloss' in opt:
            tone[here & (spec > opt['gloss'])] = 5
        if 'flat' in opt:
            tone[here] = opt['flat']
        tone[here] = np.clip(tone[here], max(opt.get('lo', 0) - f.pose.deep, 0), opt.get('hi', 5))
    f.tone = np.where(f.alpha, tone, 0).astype(np.int8)
    return f


def cast(f, reach=7, drop=1, bias=0.7, floor=1):
    """Short shadows thrown down and right by anything taller that stands up-left."""
    slope = LIGHT[2] / np.hypot(LIGHT[0], LIGHT[1])
    shade = np.zeros(f.alpha.shape, bool)
    for t in range(1, reach + 1):
        for dx, dy, dist in ((t, t, t * 1.414), (t, t - 1, np.hypot(t, t - 1)), (t - 1, t, np.hypot(t, t - 1))):
            zq = shift(f.z, dx, dy, -1e9)
            shade |= zq - f.z > dist * slope + bias
    shade &= f.alpha & ~f.glow
    f.tone[shade] = np.maximum(np.minimum(f.tone[shade], floor), f.tone[shade] - drop - 1)
    for i, name in enumerate(f.names):
        low = f.model.mat(name).get('lo')
        if low:
            here = shade & (f.mat == i)
            f.tone[here] = np.maximum(f.tone[here], low - f.pose.deep)
    f.shadow = shade
    return f


def edges(f, rim=True, selout=True, step=1.6):
    """Lit edges catch a highlight, shaded edges close the silhouette with the ramp's own dark."""
    a, z, part = f.alpha, f.z, f.part
    lit = np.zeros(a.shape, bool)
    dark = np.zeros(a.shape, bool)
    for dx, dy in ((1, 0), (0, 1)):
        za, pa, aa = shift(z, dx, dy, -1e9), shift(part, dx, dy, -1), shift(a, dx, dy, False)
        lit |= a & ((~aa) | ((pa != part) & (z - za > step)))
        zb, ab = shift(z, -dx, -dy, -1e9), shift(a, -dx, -dy, False)
        dark |= a & ~ab
    free = ~f.glow & ~getattr(f, 'shadow', np.zeros(a.shape, bool))
    if rim:
        up = lit & free & (f.tone >= 3) & (f.tone < 5)
        f.tone[up] += 1
        f.rim = up
    if selout:
        down = dark & ~f.glow
        for i, name in enumerate(f.names):
            if f.model.mat(name).get('keep'):
                down &= f.mat != i
        f.tone[down] = np.where(f.tone[down] >= 4, 2, np.where(f.tone[down] >= 2, 1, 0))
    return f


def _bresenham(x0, y0, x1, y1):
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    err = dx + dy
    while True:
        yield x0, y0
        if x0 == x1 and y0 == y1:
            return
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy


def decals(f):
    """Panel lines and point details follow the pose, drawn as single pixels on the part they belong to."""
    m = f.model
    index = {p.name: i for i, p in enumerate(m.parts)}
    belly_up = np.cos(np.radians(f.pose.roll)) < 0
    for ln in m.lines:
        if ln['under'] != belly_up:
            continue
        part = m.part(ln['on'])
        pts = np.array(ln['pts'], float)
        z = m.height_at(part, pts[:, 0], pts[:, 1], ln['under'])
        if part.cant:
            pts[:, 0] += z * part.cant
        scr = f.project(np.column_stack([pts, z]))
        px = np.floor(scr[:, :2] + [f.w / 2, f.h / 2]).astype(int)
        seen = set()
        for (x0, y0), (x1, y1) in zip(px[:-1], px[1:]):
            for x, y in _bresenham(x0, y0, x1, y1):
                if (x, y) in seen or not (0 <= x < f.w and 0 <= y < f.h):
                    continue
                seen.add((x, y))
                if f.part[y, x] != index[ln['on']] or f.locked[y, x]:
                    continue
                if ln['mat']:
                    f.mat[y, x] = f.names.index(ln['mat'])
                    f.tone[y, x] = ln['tone'] if ln['tone'] >= 0 else max(f.tone[y, x] + ln['tone'], 0)
                else:
                    f.tone[y, x] = max(f.tone[y, x] + ln['tone'], min(1, f.tone[y, x])) if ln['tone'] < 0 else min(f.tone[y, x] + ln['tone'], 5)
                f.locked[y, x] = True
                f.marked[y, x] = True
    for d in m.dots:
        if d['under'] != belly_up:
            continue
        part = m.part(d['on'])
        z = float(m.height_at(part, d['x'], d['y'], d['under']))
        x, y = f.pixel((d['x'] + z * part.cant, d['y'], z))
        if 0 <= x < f.w and 0 <= y < f.h and f.part[y, x] == index[d['on']]:
            f.mat[y, x] = f.names.index(d['mat'])
            f.tone[y, x] = d['tone']
            f.locked[y, x] = True
            f.marked[y, x] = True
            f.glow[y, x] |= d['glow']
    return f


def despeckle(f, passes=2):
    """Merge lone pixels into their neighbours so clusters stay deliberate."""
    for _ in range(passes):
        code = np.where(f.alpha, f.mat.astype(np.int32) * 8 + f.tone, -1)
        same = np.zeros(f.alpha.shape, np.int8)
        votes = {}
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            nb = shift(code, dx, dy, -1)
            same += nb == code
            votes[(dx, dy)] = nb
        lone = f.alpha & (same == 0) & ~f.locked
        ys, xs = np.nonzero(lone)
        for y, x in zip(ys, xs):
            near = [votes[k][y, x] for k in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            near = [c for c in near if c >= 0]
            if not near:
                continue
            c = max(set(near), key=near.count)
            f.mat[y, x], f.tone[y, x] = c // 8, c % 8
    return f


def trim_alpha(f, min_neighbours=1):
    """Drop silhouette pixels that hang on by a corner."""
    a = f.alpha
    n = sum(shift(a, dx, dy, False).astype(np.int8) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    f.alpha = a & (n >= min_neighbours)
    f.part[~f.alpha] = -1
    f.z[~f.alpha] = -1e9
    return f


def develop(f, shadow=True, rim=True, selout=True, reach=7, drop=1):
    trim_alpha(f)
    light(f)
    f.base_tone = f.tone.copy()
    if shadow:
        cast(f, reach=reach, drop=drop)
    edges(f, rim=rim, selout=selout)
    decals(f)
    despeckle(f)
    return f


def retouch(f, pal, patches, legend):
    """Hand-placed pixels over a developed frame: (x, y, rows) patches, '.' leaves a pixel alone, 'x' cuts it away."""
    for x0, y0, rows in patches:
        for dy, row in enumerate(rows.split()):
            for dx, ch in enumerate(row):
                x, y = x0 + dx, y0 + dy
                if ch == '.' or not (0 <= x < f.w and 0 <= y < f.h):
                    continue
                if ch == 'x':
                    f.alpha[y, x] = False
                    f.part[y, x] = -1
                    f.glow[y, x] = False
                    f.touch.pop((x, y), None)
                else:
                    f.touch[(x, y)] = pal[legend[ch]]
    return f


def colour(f, pal, base=False):
    out = np.zeros((f.h, f.w, 4), np.uint8)
    m = f.model
    for i, name in enumerate(f.names):
        ramp = pal.ramp(m.mat(name)['ramp'])
        here = f.alpha & (f.mat == i)
        out[here, :3] = ramp[np.clip(f.tone[here], 0, len(ramp) - 1)]
        out[here, 3] = 255
    for (x, y), rgb in f.touch.items():
        if 0 <= x < f.w and 0 <= y < f.h:
            out[y, x] = (*rgb, 255) if rgb else (0, 0, 0, 0)
    return out


def layers(f, pal, order):
    """Split the finished frame into named layers: each part's own layer, then markings, finish and glow."""
    m = f.model
    final = colour(f, pal)
    out = {name: np.zeros_like(final) for name in order}
    part_layer = np.array([order.index(p.layer) for p in m.parts] + [0])
    base_mat = np.array([f.names.index(p.mat) for p in m.parts] + [0])
    lay = part_layer[f.part]
    under = np.zeros_like(final)
    for i, name in enumerate(f.names):
        ramp = pal.ramp(m.mat(name)['ramp'])
        here = f.alpha & (base_mat[f.part] == i)
        under[here, :3] = ramp[np.clip(f.tone[here], 0, len(ramp) - 1)]
        under[here, 3] = 255
    painted = f.alpha & ((base_mat[f.part] != f.mat) | f.marked) & ~f.glow
    touched = np.zeros(f.alpha.shape, bool)
    for (x, y) in f.touch:
        if 0 <= x < f.w and 0 <= y < f.h:
            touched[y, x] = True
    for i, name in enumerate(order):
        if name in ('markings', 'finish', 'glow'):
            continue
        here = f.alpha & (lay == i) & ~f.glow
        plain = here & ~painted
        out[name][plain] = final[plain]
        out[name][here & painted] = under[here & painted]
    if 'markings' in out:
        out['markings'][painted & ~touched] = final[painted & ~touched]
    if 'finish' in out:
        out['finish'][touched] = final[touched]
    if 'glow' in out:
        out['glow'][f.glow] = final[f.glow]
    return out
