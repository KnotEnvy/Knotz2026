"""The drawing board ALBATROSS is painted on: plates of palette inks with a height under each, sheared, cut and stamped by hand."""
import numpy as np

import palette

KEYS = {"oxblood": "012345", "ivory": "iugtwW", "steel": "abcdef", "glass": "jklm", "fire": "LMNOPQR", "smoke": "VXYZS", "amber": "ABCDE",
        "umber": "nopqrh", "slate": "6789$", "scarlet": "!@#%^", "foam": "FGH", "water": "{|}[]"}
LEGEND = {ch: (ramp, step) for ramp, chars in KEYS.items() for step, ch in enumerate(chars)}
INKS = list(LEGEND.values())
NUMBER = {ch: n for n, ch in enumerate(LEGEND)}
RGB = np.array([palette.rgb(*ink) for ink in INKS], np.uint8)
FIRST = np.array([NUMBER[KEYS[ramp][0]] for ramp, _ in INKS], np.int16)
LAST = np.array([NUMBER[KEYS[ramp][-1]] for ramp, _ in INKS], np.int16)
SWATCHES = [(f"{ramp} {step}", palette.rgb(ramp, step)) for ramp, step in INKS]
LIGHT = RGB.astype(int) @ np.array([3, 6, 1])
SMOKE = [NUMBER[c] for c in KEYS["smoke"]]
SOOT = np.array([SMOKE[int(np.argmin([abs(LIGHT[s] - v * 0.55) for s in SMOKE]))] for v in LIGHT], np.int16)


def tip(wide):
    """Where a mark as wide as this begins when its middle sits on a pixel."""
    return -(wide // 2)


class Plate:
    """A sheet of inks around a pivot. x runs right and y down from it, z is how high a pixel stands above the lowest skin."""

    def __init__(self, w, h, cx, cy):
        self.w, self.h, self.cx, self.cy = w, h, cx, cy
        self.ink = np.full((h, w), -1, np.int16)
        self.glow = np.full((h, w), -1, np.int16)
        self.z = np.zeros((h, w), np.float32)
        self.X, self.Y = np.meshgrid(np.arange(w) - cx, np.arange(h) - cy)

    def copy(self):
        other = Plate(self.w, self.h, self.cx, self.cy)
        other.ink, other.glow, other.z = self.ink.copy(), self.glow.copy(), self.z.copy()
        return other

    @property
    def solid(self):
        return self.ink >= 0

    def fill(self, mask, key, z=None):
        self.ink[mask] = NUMBER[key]
        if z is not None:
            self.z[mask] = z
        return mask

    def tone(self, mask, steps):
        """Up or down each pixel's own ramp, never off its end."""
        mask = mask & self.solid
        ink = self.ink[mask]
        self.ink[mask] = np.clip(ink + steps, FIRST[ink], LAST[ink])

    def char(self, x, y):
        px, py = x + self.cx, y + self.cy
        return None if not (0 <= px < self.w and 0 <= py < self.h) or self.ink[py, px] < 0 else list(LEGEND)[self.ink[py, px]]

    def stamp(self, x, y, rows, z=None, glow=False, flip=False, only=None):
        """Hand-placed pixels, top left at x, y: '.' leaves a pixel alone, '~' cuts it away, '+' and '-' move it a step along its ramp."""
        rows = rows.split() if isinstance(rows, str) else rows
        for dy, row in enumerate(rows):
            for dx, ch in enumerate(row[::-1] if flip else row):
                px, py = x + dx + self.cx, y + dy + self.cy
                if ch == "." or not (0 <= px < self.w and 0 <= py < self.h) or (only is not None and not only[py, px]):
                    continue
                if ch == "~":
                    self.ink[py, px] = self.glow[py, px] = -1
                    self.z[py, px] = 0
                elif ch in "+-=":
                    if self.ink[py, px] >= 0:
                        ink = self.ink[py, px]
                        self.ink[py, px] = np.clip(ink + {"+": 1, "-": -1, "=": -2}[ch], FIRST[ink], LAST[ink])
                elif glow:
                    self.glow[py, px] = NUMBER[ch]
                else:
                    self.ink[py, px] = NUMBER[ch]
                    if z is not None:
                        self.z[py, px] = z
        return self

    def lay(self, other, dx=0, dy=0, under=False, only=None):
        """Another plate over this one (or under it), moved by whole pixels."""
        h, w = self.h, self.w
        ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
        xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
        on = other.ink[ys, xs] >= 0
        if only is not None:
            on &= only[ys, xs]
        if under:
            on &= self.ink[yd, xd] < 0
        for mine, theirs in ((self.ink, other.ink), (self.z, other.z)):
            mine[yd, xd][on] = theirs[ys, xs][on]
        lit = (other.glow[ys, xs] >= 0) & (on | (other.ink[ys, xs] < 0))
        self.glow[yd, xd][on] = -1
        self.glow[yd, xd][lit] = other.glow[ys, xs][lit]
        return self

    def cast(self, reach=5, slope=1.3, only=None):
        """Short shadows thrown down and to the right by whatever stands higher up and to the left."""
        shade = np.zeros(self.ink.shape, bool)
        for t in range(1, reach + 1):
            for dx, dy in ((t, t), (t, t - 1), (t - 1, t)):
                tall = np.full_like(self.z, -99)
                tall[dy:, dx:] = self.z[:self.h - dy, :self.w - dx]
                shade |= tall - self.z > np.hypot(dx, dy) * slope * 0.7 + 0.6
        if only is not None:
            shade &= only
        self.tone(shade, -1)
        return shade

    def rim(self, mask, lit="+", dark="-"):
        """The edge of a shape: its upper left catches the light, its lower right closes dark."""
        inside = np.pad(mask, 1)
        up, left, down, right = inside[:-2, 1:-1], inside[1:-1, :-2], inside[2:, 1:-1], inside[1:-1, 2:]
        if lit:
            self.tone(mask & ~(up & left) & down & right, {"+": 1}.get(lit, lit))
        if dark:
            self.tone(mask & ~(down & right), {"-": -1}.get(dark, dark))

    def shear(self, lean, droop):
        """Bank: every column slides along the body by its distance from the middle."""
        out = Plate(self.w, self.h, self.cx, self.cy)
        for px in range(self.w):
            dy = int(np.floor((px - self.cx) * droop * lean + 0.5))
            for mine, theirs, empty in ((out.ink, self.ink, -1), (out.glow, self.glow, -1), (out.z, self.z, 0)):
                col = np.full(self.h, empty, theirs.dtype)
                if dy >= 0:
                    col[dy:] = theirs[:self.h - dy, px]
                else:
                    col[:dy] = theirs[-dy:, px]
                mine[:, px] = col
        return out

    def slide(self, amount, rows):
        """One shear of a turn: whole rows (or columns) move by whole pixels, so no pixel is lost or blurred."""
        out = Plate(self.w, self.h, self.cx, self.cy)
        for mine, theirs, empty in ((out.ink, self.ink, -1), (out.glow, self.glow, -1), (out.z, self.z, 0)):
            lines = theirs if rows else theirs.T
            moved = np.full_like(lines, empty)
            middle, wide = (self.cy, self.w) if rows else (self.cx, self.h)
            for n, line in enumerate(lines):
                d = int(np.floor((n - middle) * amount + .5))
                if d >= 0:
                    moved[n, d:] = line[:wide - d]
                else:
                    moved[n, :d] = line[-d:]
            (mine if rows else mine.T)[...] = moved
        return out

    def turn(self, degrees):
        """A small turn about the pivot made of three shears."""
        if not degrees:
            return self.copy()
        a = np.radians(degrees)
        return self.slide(-np.tan(a / 2), True).slide(np.sin(a), False).slide(-np.tan(a / 2), True)

    def scorch(self, mask):
        """Burnt metal: every ink falls to the soot of about half its own light, and its lamps go out."""
        mask = mask & self.solid
        self.ink[mask] = SOOT[self.ink[mask]]
        self.glow[mask] = -1

    def image(self, glow=False):
        ink = self.glow if glow else self.ink
        out = np.zeros((self.h, self.w, 4), np.uint8)
        on = ink >= 0
        out[on, :3] = RGB[ink[on]]
        out[on, 3] = 255
        return out

    def crop(self, x0, y0, x1, y1):
        """A smaller plate cut out of this one, pivot kept."""
        out = Plate(x1 - x0, y1 - y0, self.cx - x0, self.cy - y0)
        out.ink, out.glow, out.z = self.ink[y0:y1, x0:x1].copy(), self.glow[y0:y1, x0:x1].copy(), self.z[y0:y1, x0:x1].copy()
        return out


def ramp(table, at):
    """Straight runs between (place, value) pairs, held flat past both ends."""
    places, values = zip(*table)
    return np.interp(at, places, values)


def sheet(name, plates, durations, tags, points=(), layers=("craft", "glow")):
    """One .aseprite: every plate a frame, its inks on the first layer and its lamps on the second."""
    import aseio
    first = plates[0]
    stack = [(layers[0], [p.image() for p in plates])]
    if any((p.glow >= 0).any() for p in plates):
        stack.append((layers[1], [p.image(True) for p in plates]))
    slices = [("pivot", [(0, first.cx, first.cy)])] + [(n, [(f, x + first.cx, y + first.cy) for f, x, y in keys]) for n, keys in points]
    aseio.write(palette.ART / f"enemies/{name}.aseprite", (first.w, first.h), stack, durations, tags, slices, SWATCHES)
