"""Faceted sprite forge.

A craft is a handful of flat planes in pixel units (x right, y down the screen, z up). Each plane takes one step of
its material's ramp from its angle to the fixed light, so a sprite is made of clean clusters, and every bank or
direction frame is lit afresh. Nothing is blended: each output pixel is won by one palette colour.
"""
from dataclasses import dataclass, field, replace

import numpy as np

import palette

SS = 8
SWING = 2.1
LEAN = np.radians(18)
LIGHT = np.array([-0.56, -0.50, 0.66])
LIGHT = LIGHT / np.linalg.norm(LIGHT)


@dataclass
class Face:
    points: np.ndarray
    ramp: str
    part: str
    base: float = 3.0
    gain: float = 5.0
    weight: float = 1.0
    layer: str = "hull"
    shadow: bool = True


@dataclass
class Decal:
    polygon: np.ndarray
    ramp: str
    parts: tuple
    shift: float = 0.0
    level: float = None
    layer: str = "markings"
    weight: float = 1.0


@dataclass
class Model:
    faces: list = field(default_factory=list)
    decals: list = field(default_factory=list)

    def face(self, points, ramp, part, **kw):
        self.faces.append(Face(np.asarray(points, float), ramp, part, **kw))

    def loft(self, sections, ramp, part, profile=None, caps=True, **kw):
        """Skin between cross-sections (y, centre x, base z, half width, height)."""
        profile = np.array(profile or HULL_PROFILE, float)
        rings = [np.stack([cx + profile[:, 0] * w, np.full(len(profile), y), z + profile[:, 1] * h], 1)
                 for y, cx, z, w, h in sections]
        count = len(profile)
        for a, b in zip(rings, rings[1:]):
            for i in range(count):
                j = (i + 1) % count
                self.face([a[i], a[j], b[j], b[i]], ramp, part, **kw)
        if caps:
            self.face(rings[0], ramp, part, **kw)
            self.face(rings[-1], ramp, part, **kw)

    def wing(self, stations, ramp, part, crest=0.32, mirror=True, **kw):
        """Wing with a ridge line: stations (x, leading y, trailing y, z, thickness), root first."""
        for side in (1, -1) if mirror else (1,):
            for (xa, la, ta, za, ha), (xb, lb, tb, zb, hb) in zip(stations, stations[1:]):
                ca, cb = la + (ta - la) * crest, lb + (tb - lb) * crest
                xa_, xb_ = xa * side, xb * side
                front = [(xa_, la, za), (xb_, lb, zb), (xb_, cb, zb + hb), (xa_, ca, za + ha)]
                rear = [(xa_, ca, za + ha), (xb_, cb, zb + hb), (xb_, tb, zb), (xa_, ta, za)]
                under = [(xa_, la, za), (xb_, lb, zb), (xb_, tb, zb - .3), (xa_, ta, za - .3)]
                name = f"{part}{'R' if side > 0 else 'L'}"
                self.face(front, ramp, name, **kw)
                self.face(rear, ramp, name, **kw)
                self.face(under, ramp, name, **kw)

    def slab(self, outline, z0, z1, ramp, part, inset=0.0, side_ramp=None, **kw):
        """Extruded plan outline; inset slopes the walls inward toward the top."""
        outline = np.asarray(outline, float)
        centre = outline.mean(0)
        top = centre + (outline - centre) * (1 - inset)
        self.face(np.c_[top, np.full(len(top), z1)], ramp, part, **kw)
        for i in range(len(outline)):
            j = (i + 1) % len(outline)
            self.face([(*outline[i], z0), (*outline[j], z0), (*top[j], z1), (*top[i], z1)], side_ramp or ramp, part, **kw)

    def fin(self, y0, y1, x, z, height, ramp, part, cant=0.0, sweep=2.0, thick=0.5, mirror=True, **kw):
        for side in (1, -1) if mirror else (1,):
            lean = cant * height * side
            low = [(x * side - thick, y0), (x * side + thick, y0), (x * side + thick, y1), (x * side - thick, y1)]
            high = [(px + lean, py + (sweep if k < 2 else 0.4)) for k, (px, py) in enumerate(low)]
            name = f"{part}{'R' if side > 0 else 'L'}"
            self.face([(*p, z + height) for p in high], ramp, name, **kw)
            for i in range(4):
                j = (i + 1) % 4
                self.face([(*low[i], z), (*low[j], z), (*high[j], z + height), (*high[i], z + height)], ramp, name, **kw)

    def paint(self, polygon, ramp, *parts, mirror=False, **kw):
        polygon = np.asarray(polygon, float)
        self.decals.append(Decal(polygon, ramp, parts, **kw))
        if mirror:
            self.decals.append(Decal(polygon * [-1, 1], ramp, parts, **kw))

    def cut(self, polygon, *parts):
        """Tear a hole in the named parts."""
        self.decals.append(Decal(np.asarray(polygon, float), "", parts))

    def moved(self, dx=0, dy=0, dz=0):
        return Model([replace(f, points=f.points + [dx, dy, dz]) for f in self.faces],
                     [replace(d, polygon=d.polygon + [dx, dy]) for d in self.decals])


HULL_PROFILE = [(-1, 0), (-.78, .55), (-.32, 1), (.32, 1), (.78, .55), (1, 0), (.6, -.5), (-.6, -.5)]


SPINE = [(-1, 0), (-.55, 1), (.55, 1), (1, 0), (.5, -.5), (-.5, -.5)]


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def ngon(cx, cy, r, n, ry=None, turn=0.0):
    a = np.arange(n) * 2 * np.pi / n + np.radians(turn)
    return np.stack([cx + np.cos(a) * r, cy + np.sin(a) * (ry or r)], 1)


def spin(heading=0.0, bank=0.0, pitch=0.0):
    """Clockwise heading, then bank: positive bank drops the right wing."""
    h, b, p = np.radians([heading, bank, pitch])
    rb = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]])
    rp = np.array([[1, 0, 0], [0, np.cos(p), -np.sin(p)], [0, np.sin(p), np.cos(p)]])
    rh = np.array([[np.cos(h), -np.sin(h), 0], [np.sin(h), np.cos(h), 0], [0, 0, 1]])
    return rh @ rp @ rb


def inside(polygon, x, y):
    hit = np.zeros(x.shape, bool)
    for (x0, y0), (x1, y1) in zip(polygon, np.roll(polygon, -1, 0)):
        cross = (y0 > y) != (y1 > y)
        hit ^= cross & (x < (x1 - x0) * (y - y0) / (y1 - y0 if y1 != y0 else 1e-9) + x0)
    return hit


def _raster(tris, size, scale):
    """tris: Nx3x3 in (u, v, depth). Returns nearest triangle index and barycentrics per sample."""
    w, h = size
    near = np.full((h, w), -1e9)
    index = np.full((h, w), -1)
    bary = np.zeros((h, w, 3))
    for n, tri in enumerate(tris):
        (ax, ay, az), (bx, by, bz), (cx, cy, cz) = tri * [scale, scale, 1]
        area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(area) < 1e-6:
            continue
        x0, x1 = max(0, int(min(ax, bx, cx))), min(w, int(max(ax, bx, cx)) + 2)
        y0, y1 = max(0, int(min(ay, by, cy))), min(h, int(max(ay, by, cy)) + 2)
        if x0 >= x1 or y0 >= y1:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
        wb = ((gx - ax) * (cy - ay) - (cx - ax) * (gy - ay)) / area
        wc = ((bx - ax) * (gy - ay) - (gx - ax) * (by - ay)) / area
        wa = 1 - wb - wc
        depth = wa * az + wb * bz + wc * cz
        ok = (wa >= -1e-9) & (wb >= -1e-9) & (wc >= -1e-9) & (depth > near[y0:y1, x0:x1])
        near[y0:y1, x0:x1][ok] = depth[ok]
        index[y0:y1, x0:x1][ok] = n
        bary[y0:y1, x0:x1][ok] = np.stack([wa, wb, wc], -1)[ok]
    return near, index, bary


def _basis_view(lean):
    return np.array([[1, 0, 0], [0, np.cos(lean), -np.sin(lean)], [0, np.sin(lean), np.cos(lean)]])


def _basis_light():
    x = np.cross([0, 1, 0], LIGHT)
    x /= np.linalg.norm(x)
    return np.stack([x, np.cross(LIGHT, x), LIGHT])


@dataclass
class Render:
    """Per-pixel ramp, step, layer and height of one frame. ramp is "" where empty."""
    ramp: np.ndarray
    level: np.ndarray
    layer: np.ndarray
    height: np.ndarray
    part: np.ndarray

    def image(self, layer=None):
        h, w = self.ramp.shape
        out = np.zeros((h, w, 4), np.uint8)
        for y, x in zip(*np.nonzero(self.ramp != "")):
            if layer is None or self.layer[y, x] == layer:
                out[y, x] = (*palette.rgb(self.ramp[y, x], self.level[y, x]), 255)
        return out


def render(model, size, turn=None, lean=LEAN, centre=None, relief=1.5, rim=1.0, core=1.0, cast=1.4, clean=True):
    """Light a model and settle each pixel on one palette colour."""
    w, h = size
    cx, cy = centre or (w / 2, h / 2)
    turn = np.eye(3) if turn is None else turn
    faces = model.faces
    owner, source = [], []
    for n, f in enumerate(faces):
        for k in range(1, len(f.points) - 1):
            source.append(f.points[[0, k, k + 1]])
            owner.append(n)
    source = np.array(source)
    owner = np.array(owner)
    world = source @ turn.T
    view = world @ _basis_view(lean).T
    view[..., 0] += cx
    view[..., 1] += cy
    near, index, bary = _raster(view, (w * SS, h * SS), SS)
    hit = index >= 0

    normals = np.zeros((len(faces), 3))
    for n, f in enumerate(faces):
        p = f.points @ turn.T
        nrm = sum(np.cross(p[k] - p[0], p[k + 1] - p[0]) for k in range(1, len(p) - 1))
        length = np.linalg.norm(nrm)
        nrm = nrm / length if length > 1e-9 else np.array([0, 0, 1.0])
        view_dir = np.array([0, np.sin(lean), np.cos(lean)])
        normals[n] = nrm if nrm @ view_dir >= 0 else -nrm
    lit = normals * [relief, relief, 1]
    lit /= np.linalg.norm(lit, axis=1, keepdims=True)
    swing = (lit @ LIGHT - LIGHT[2]) * np.array([f.gain for f in faces])
    face_level = np.array([f.base for f in faces]) + SWING * np.tanh(swing / SWING)

    tri = index[hit]
    where = np.einsum("ni,nij->nj", bary[hit], world[tri])
    local = np.einsum("ni,nij->nj", bary[hit], source[tri])
    owners = owner[tri]
    level = face_level[owners].copy()
    ramps = np.array([f.ramp for f in faces], object)[owners]
    layers = np.array([f.layer for f in faces], object)[owners]
    parts = np.array([f.part for f in faces], object)[owners]
    weight = np.array([f.weight for f in faces])[owners]
    gets_shadow = np.array([f.shadow for f in faces])[owners]

    if cast:
        to_light = _basis_light()
        lw = world @ to_light.T
        origin = lw[..., :2].min((0, 1)) - 1
        extent = lw[..., :2].max((0, 1)) - origin + 1
        lw[..., :2] -= origin
        light_depth, _, _ = _raster(lw, tuple((extent * 6).astype(int) + 1), 6)
        q = where @ to_light.T
        u = np.clip(((q[:, 0] - origin[0]) * 6).astype(int), 0, light_depth.shape[1] - 1)
        v = np.clip(((q[:, 1] - origin[1]) * 6).astype(int), 0, light_depth.shape[0] - 1)
        shaded = (light_depth[v, u] > q[:, 2] + 0.9) & gets_shadow & (normals[owners] @ LIGHT > 0.05)
        level[shaded] = np.maximum(level[shaded] - cast, np.minimum(level[shaded], 1))

    kept = np.ones(len(tri), bool)
    for d in model.decals:
        on = np.isin(parts, d.parts) & inside(d.polygon, local[:, 0], local[:, 1])
        if not d.ramp:
            kept[on] = False
            continue
        if d.level is not None:
            level[on] = d.level
        level[on] += d.shift
        weight[on] = np.maximum(weight[on], d.weight)
        ramps[on] = d.ramp
        layers[on] = d.layer

    ys, xs = np.nonzero(hit)
    ys, xs, where, level, weight, ramps, layers, parts = (a[kept] for a in (ys, xs, where, level, weight, ramps, layers, parts))
    cell = (ys // SS) * w + xs // SS
    top = np.array([len(palette.RAMPS[r]) - 1 for r in ramps])
    step = np.clip(np.floor(level + .5), 0, top).astype(int)
    names, code = np.unique(np.array([f"{r}|{s}|{l}|{p}" for r, s, l, p in zip(ramps, step, layers, parts)]), return_inverse=True)
    votes = np.zeros((h * w, len(names)))
    np.add.at(votes, (cell, code), weight)
    solid = votes.sum(1) >= SS * SS * .5
    # colours are voted first, so slivers of the same step from two parts add up
    tint = np.array([n.rsplit("|", 2)[0] for n in names])
    tints, group = np.unique(tint, return_inverse=True)
    by_tint = np.zeros((h * w, len(tints)))
    np.add.at(by_tint.T, group, votes.T)
    won = by_tint.argmax(1)
    votes[group[None, :] != won[:, None]] = -1
    winner = votes.argmax(1)
    z = np.zeros(h * w)
    count = np.zeros(h * w)
    np.add.at(z, cell, where[:, 2])
    np.add.at(count, cell, 1)
    z = np.where(solid, z / np.maximum(count, 1), -99).reshape(h, w)

    out = Render(np.full((h, w), "", object), np.zeros((h, w), int), np.full((h, w), "", object), z, np.full((h, w), "", object))
    for c in np.nonzero(solid)[0]:
        ramp, s, layer, part = names[winner[c]].split("|")
        y, x = divmod(c, w)
        out.ramp[y, x], out.level[y, x], out.layer[y, x], out.part[y, x] = ramp, int(s), layer, part
    _edges(out, rim, core)
    if clean:
        despeckle(out)
    return out


def _edges(r, rim, core, drop=1.6):
    """Catch light on upper-left lips and turn lower-right lips away from it; never a full outline."""
    h, w = r.ramp.shape
    z = np.pad(r.height, 1, constant_values=-99)
    mid = z[1:-1, 1:-1]
    solid = r.ramp != ""
    west, north, east, south = mid - z[1:-1, :-2], mid - z[:-2, 1:-1], mid - z[1:-1, 2:], mid - z[2:, 1:-1]
    lip = solid & ((west > drop) | (north > drop))
    away = solid & ((east > drop) | (south > drop))
    glow = r.layer == "glow"
    r.level[lip & ~away & ~glow] += int(rim)
    r.level[away & ~lip & ~glow] -= int(core)
    for y, x in zip(*np.nonzero(solid)):
        r.level[y, x] = np.clip(r.level[y, x], 0, len(palette.RAMPS[r.ramp[y, x]]) - 1)


def despeckle(r):
    """Give every hull pixel that touches no pixel of its own colour to its commonest neighbour."""
    h, w = r.ramp.shape
    key = np.array([[f"{a}|{b}" if a else "" for a, b in zip(ra, rb)] for ra, rb in zip(r.ramp, r.level)], object)
    for y, x in zip(*np.nonzero(r.ramp != "")):
        if r.layer[y, x] in ("glow", "markings", "canopy"):
            continue
        near = [(j, i) for j in range(max(0, y - 1), min(h, y + 2)) for i in range(max(0, x - 1), min(w, x + 2)) if (j, i) != (y, x)]
        if any(key[p] == key[y, x] for p in near):
            continue
        cross = [p for p in near if (p[0] == y or p[1] == x) and key[p] and r.layer[p] == r.layer[y, x]]
        if cross:
            best = max(cross, key=lambda p: sum(key[q] == key[p] for q in cross))
            r.ramp[y, x], r.level[y, x] = r.ramp[best], r.level[best]


def touch(r, rows, at, key, layer=None):
    """Hand-placed pixels: rows of characters looked up in key as (ramp, step); '.' leaves, '-' erases."""
    x0, y0 = at
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            y, x = y0 + dy, x0 + dx
            if ch == "-":
                r.ramp[y, x] = ""
            elif ch not in ". ":
                r.ramp[y, x], r.level[y, x] = key[ch]
                if layer or not r.layer[y, x]:
                    r.layer[y, x] = layer or "hull"
