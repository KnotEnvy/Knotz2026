"""ALBATROSS coming apart: her two halves afloat and turning, the wing panels that snap off, her tail standing up, an engine tumbling loose."""
import numpy as np

from craft import giant
from craft.albatross import Plate, sheet
from craft.giant import DROOP, ENGINES, SPLIT, Z
from craft.giant_parts import DEAD, TORN

TURNS = -8, -6, -4, -2, 0, 2, 4, 6, 8
JAG = 0, 1, 2, 1, -1, -2, 0, 2, 1, -1, 0, -2, -1, 1
BACK = 15
FOLDS = .22, .5
PITCHES = .78, .55
STANDS = .34
CHAR = ((-30, -22, 9), (33, -15, 8), (-6, 2, 9), (8, -52, 6), (-46, -28, 6), (44, -30, 7), (0, 26, 8), (-20, 60, 7), (24, 62, 5), (2, 50, 5))
SWINGS = 0, -1, 0, 1
LOOSE = """
.deeddc.
effeddcba
wWwwttgui
wWwwttgui
effeddcba
effeddcba
deeddccba
cddccbbaa
abaabaaba
.XVaVVaV.
..XYaVV..
...XV.V..
"""


def charred(p):
    """Soot where she burnt: a few heaped patches, none of them round."""
    for cx, cy, r in CHAR:
        lumpy = np.hypot((p.X - cx) * (1 + .3 * np.sin(p.Y * .9 + cx)), (p.Y - cy) * 1.25) + 1.6 * np.sin(p.X * 1.3 + p.Y * .7 + cy)
        p.scorch(lumpy < r)
    return p


def ragged(p, keep, edge):
    """Cut along a torn line and leave the lip of it dark, with a glint of bare metal here and there."""
    lip = keep & ~edge & p.solid
    p.ink[~keep] = p.glow[~keep] = -1
    p.z[~keep] = 0
    p.scorch(lip)
    return p


def downed():
    """Everything forward of the tail as it lies on the water: hull opened, the middle of the wing, four dead engines."""
    p = giant.body(giant.opened(1))
    p.cast(only=p.z < Z["tail"])
    p.lay(giant.part(giant.wing(0), 0))
    for slot, (mx, my) in enumerate(ENGINES):
        if abs(mx) < SPLIT:
            p.stamp(mx - 4, my - 6, TORN if slot == 2 else DEAD, Z["pod"])
    p.cast(only=p.z < Z["wing"])
    p.glow[:] = -1
    return charred(p)


def halves():
    p = downed()
    line = BACK + np.array(JAG)[(p.X + 40) % len(JAG)]
    stub = SPLIT - 1 - np.array(JAG)[(p.Y + 60) % len(JAG)] // 2
    wing = np.abs(p.X) <= stub
    fore = ragged(p.copy(), (p.Y <= line) & wing, (p.Y <= line - 2) & (np.abs(p.X) <= stub - 2))
    aft = ragged(p.copy(), p.Y > line, p.Y > line + 2)
    return fore, aft


def panel(side, fold=0):
    """An outer panel off the wing, its engine burnt out; folded, the tip is dragged back by the sea it has bitten."""
    p = giant.part(giant.wing(0), side)
    mx, my = ENGINES[0 if side < 0 else 5]
    p.stamp(mx - 4, my - 6, DEAD, Z["pod"])
    stub = SPLIT + 2 + np.array(JAG)[(p.Y + 60) % len(JAG)] // 2
    ragged(p, p.X * side >= stub, p.X * side >= stub + 2)
    p.glow[:] = -1
    if fold:
        p.cx += side * SPLIT
        p = p.shear(side, fold)
        p.cx -= side * SPLIT
    return p


def pitched(p, k, foot=74):
    """The tail half rearing: rows fall away as she stands up, the foot of her stays where it is."""
    out = Plate(p.w, p.h, p.cx, p.cy)
    for y in range(BACK - 4, foot + 1):
        row = foot - int(round((foot - y) * k)) + p.cy
        on = p.ink[y + p.cy] >= 0
        out.ink[row][on] = p.ink[y + p.cy][on]
    return out


def reared(p, beat):
    """Her tail standing out of the sea with the rudders still working: the foot of each fin swings a pixel."""
    out = pitched(p, STANDS)
    swing = SWINGS[beat]
    if swing:
        for side in (-1, 1):
            for y in range(70, 75):
                row = out.ink[y + out.cy]
                x0, x1 = side * 33 - 1 + out.cx, side * 33 + 2 + out.cx
                fin = row[x0:x1].copy()
                row[x0:x1] = -1
                row[x0 + swing:x1 + swing] = fin
    return out


def loose():
    cut = Plate(13, 13, 6, 6).stamp(-4, -6, LOOSE)
    def moved(ink):
        p = Plate(13, 13, 6, 6)
        p.ink = ink.copy()
        return p
    return [moved(cut.ink), moved(cut.ink.T[:, ::-1]), moved(cut.ink[::-1]), moved(cut.ink.T)]


def build():
    fore, aft = halves()
    sheet("giant_fore", [fore.turn(a) for a in TURNS], [100] * len(TURNS), [("turn", 0, len(TURNS) - 1)])
    rears = [pitched(aft, k) for k in PITCHES]
    sheet("giant_aft", [aft.turn(a) for a in TURNS] + rears + [reared(aft, k) for k in range(4)], [100] * (len(TURNS) + len(rears)) + [150] * 4,
          [("turn", 0, len(TURNS) - 1), ("rear", len(TURNS), len(TURNS) + len(rears) - 1), ("up", len(TURNS) + len(rears), len(TURNS) + len(rears) + 3)])
    panels = [panel(side, fold) for side in (-1, 1) for fold in (0, *FOLDS)]
    sheet("giant_panel_loose", panels, [100] * len(panels), [("left", 0, len(FOLDS)), ("right", len(FOLDS) + 1, 2 * len(FOLDS) + 1)])
    sheet("giant_engine_loose", loose(), [70] * 4, [("tumble", 0, 3)])
