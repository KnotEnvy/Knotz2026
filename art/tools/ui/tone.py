"""Palette access for interface art: the shared ramps plus the chart and title ramps."""
import palette

for _name in ("atlas", "title"):
    palette.RAMPS.update(palette.load(_name))
palette.LOOKUP.update({rgb: (ramp, step) for ramp, cols in palette.RAMPS.items() for step, rgb in enumerate(cols)})

SWATCHES = [(f"{r} {i}", c) for r, cols in palette.RAMPS.items() for i, c in enumerate(cols)]


def c(ramp, step):
    return (*palette.rgb(ramp, step), 255)


PAPER, PAPER_HI, PAPER_LO, PAPER_EDGE = c("ivory", 4), c("ivory", 5), c("ivory", 3), c("ivory", 2)
INK, INK_SOFT, INK_FAINT = c("slate", 1), c("slate", 2), c("chart", 0)
RED, RED_DEEP, RED_HOT = c("oxblood", 4), c("oxblood", 3), c("oxblood", 5)
GRAPHITE = c("ivory", 2)
NIGHT, TABLE = c("table", 0), c("table", 1)
CLEAR = (0, 0, 0, 0)
