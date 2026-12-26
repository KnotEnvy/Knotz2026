"""Finishing an airframe by hand: seams, lights, marks and wear set down pixel by pixel on the planes of a rendered model.
Places are given on the aircraft's own plan (x to starboard, y aft, z up), so one set of decisions serves every size."""
import numpy as np

import forge
import palette
from draw import inside

GLASS = ("canopy", "glow")


class Hand:
    def __init__(self, r, k, centre, heading, bank, lean):
        self.r, self.k, self.centre, self.lean = r, k, centre, lean
        self.turn = forge.spin(heading=heading, bank=bank)
        self.h, self.w = r.ramp.shape
        self.big = k >= 2.2

    def at(self, p):
        """Where a point of the model lands."""
        w = self.turn @ (np.array(p, float) * self.k)
        return self.centre[0] + w[0], self.centre[1] + w[1] * np.cos(self.lean) - w[2] * np.sin(self.lean)

    def on(self, x, y, z=3.0):
        """Where the point of the plan lands once it is let down onto the skin."""
        for _ in range(8):
            w = self.turn @ (np.array([x, y, z]) * self.k)
            px = self.centre[0] + w[0]
            py = self.centre[1] + w[1] * np.cos(self.lean) - w[2] * np.sin(self.lean)
            i, j = int(px), int(py)
            if not (0 <= i < self.w and 0 <= j < self.h) or self.r.height[j, i] < -90:
                break
            z += .7 * (self.r.height[j, i] - w[2]) / self.k
        return px, py

    def run(self, points, space="plan"):
        """Pixels of a line through the points, one after another with no doubled corners."""
        fine = []
        for a, b in zip(points, points[1:]):
            a, b = np.array(a, float), np.array(b, float)
            steps = max(2, int(np.linalg.norm(b - a) * self.k * 3))
            fine += [a + (b - a) * t / steps for t in range(steps + 1)]
        spots = [self.on(*p) if space == "plan" else self.at(p) if space == "model" else p for p in fine]
        cells = []
        for x, y in spots:
            cell = (int(np.floor(x)), int(np.floor(y)))
            if not cells:
                cells.append(cell)
            elif cell != cells[-1]:
                (x0, y0), (x1, y1) = cells[-1], cell
                n = max(abs(x1 - x0), abs(y1 - y0))
                for t in range(1, n + 1):
                    cells.append((x0 + round((x1 - x0) * t / n), y0 + round((y1 - y0) * t / n)))
        out = []
        for cell in cells:
            if len(out) >= 2 and abs(cell[0] - out[-2][0]) <= 1 and abs(cell[1] - out[-2][1]) <= 1:
                out[-1] = cell
            else:
                out.append(cell)
        return out

    def free(self, x, y, parts, glass=False):
        r = self.r
        if not (0 <= x < self.w and 0 <= y < self.h) or r.ramp[y, x] == "":
            return False
        if not glass and r.layer[y, x] in GLASS:
            return False
        return parts is None or any(r.part[y, x].startswith(p) for p in parts)

    def put(self, x, y, by=0, to=None, parts=None, glass=False, only=None):
        if not self.free(x, y, parts, glass):
            return
        r = self.r
        if only and r.ramp[y, x] not in only:
            return
        if to:
            r.ramp[y, x], r.level[y, x] = to
        else:
            r.level[y, x] = int(np.clip(r.level[y, x] + by, 0, len(palette.RAMPS[r.ramp[y, x]]) - 1))

    def seam(self, points, by=-1, to=None, parts=None, dash=None, space="plan", only=None, start=0, main=False):
        """A line on the skin, a step darker unless told otherwise. dash=(on, off) breaks it. A small airframe keeps
        only its main seams, so its planes stay calm."""
        if by < 0 and to is None and not (self.big or main):
            return
        for n, (x, y) in enumerate(self.run(points, space)):
            if dash and (n + start) % sum(dash) >= dash[0]:
                continue
            self.put(x, y, by, to, parts, only=only)

    def hoop(self, y, cx, z, half, height, profile, span=(0, None), **kw):
        """A seam round a body at one station, over the top from port to starboard."""
        ring = [(cx + px * half, y, z + pz * height) for px, pz in profile][span[0]:span[1]]
        self.seam(ring, space="model", **kw)

    def patch(self, polygon, by=0, to=None, parts=None, only=None):
        """A filled shape lying on the skin."""
        spots = [self.on(*p) for p in polygon]
        m = inside(spots, self.w, self.h)
        for y, x in zip(*np.nonzero(m)):
            self.put(x, y, by, to, parts, only=only)

    def disc(self, x, y, radius, sides=20, **kw):
        a = np.arange(sides) * 2 * np.pi / sides
        self.patch([(x + np.cos(t) * radius, y + np.sin(t) * radius) for t in a], **kw)

    def stamp(self, rows, p, key, space="model", anchor=(.5, .5), glass=True, parts=None):
        """Pixels placed as drawn: rows of characters looked up in key as (ramp, step), or a number to step the tone."""
        x, y = self.at(p) if space == "model" else self.on(*p)
        x0, y0 = int(round(x - len(rows[0]) * anchor[0])), int(round(y - len(rows) * anchor[1]))
        for dy, row in enumerate(rows):
            for dx, ch in enumerate(row):
                if ch in ". ":
                    continue
                value = key[ch]
                if isinstance(value, int):
                    self.put(x0 + dx, y0 + dy, by=value, parts=parts, glass=glass)
                else:
                    self.put(x0 + dx, y0 + dy, to=value, parts=parts, glass=glass)

    def glaze(self, tones, dark, frame):
        """Glass painted as glass: bands across the light from the lit shoulder to the dark one, a bright lip where
        the frame meets the light and a dark one where it turns away."""
        r = self.r
        glass = r.layer == "canopy"
        if not glass.any():
            return
        ys, xs = np.nonzero(glass)
        across = xs * .8 + ys
        t = (across - across.min()) / max(1, across.max() - across.min())
        for y, x, v in zip(ys, xs, t):
            r.ramp[y, x], r.level[y, x] = tones[min(len(tones) - 1, int(v * len(tones)))]
        pad = np.pad(glass, 1)
        away = glass & (~pad[2:, 1:-1] | ~pad[1:-1, 2:])
        lit = glass & (~pad[:-2, 1:-1] | ~pad[1:-1, :-2]) & ~away
        for y, x in zip(*np.nonzero(away)):
            r.ramp[y, x], r.level[y, x] = dark
        for y, x in zip(*np.nonzero(lit)):
            r.ramp[y, x], r.level[y, x] = frame

    def edge(self, depth=2.4):
        """Selective outline: the sides that turn from the light are closed with a dark line, and a nearer part is
        parted from the one behind it. The lit sides are left open."""
        r = self.r
        solid = r.ramp != ""
        pad = np.pad(solid, 1)
        z = np.pad(r.height, 1, constant_values=-99)
        mid = z[1:-1, 1:-1]
        below = ~pad[2:, 1:-1] | ~pad[1:-1, 2:]
        step = ((mid - z[2:, 1:-1] > depth * self.k) & pad[2:, 1:-1]) | ((mid - z[1:-1, 2:] > depth * self.k) & pad[1:-1, 2:])
        for y, x in zip(*np.nonzero(solid & (below | step))):
            if r.layer[y, x] == "glow":
                continue
            ramp = r.ramp[y, x]
            floor = 1 if ramp in ("ivory", "steel") and below[y, x] else 0
            r.level[y, x] = min(r.level[y, x], max(floor, r.level[y, x] - 2))
