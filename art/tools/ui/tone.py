"""Palette access for interface art, and the ramps it keeps at hand in Aseprite."""
import palette

SETS = ("fleet", "sector1", "effects", "sector2", "sector3", "monsoon", "skyforge", "meridian", "sector6", "atlas", "title")
SWATCHES = [(f"{r} {i}", c) for name in SETS for r, cols in palette.PALETTES[name].items() for i, c in enumerate(cols)]


def c(ramp, step):
    return (*palette.rgb(ramp, step), 255)


PAPER, PAPER_HI, PAPER_LO, PAPER_EDGE = c("ivory", 4), c("ivory", 5), c("ivory", 3), c("ivory", 2)
INK, INK_SOFT, INK_FAINT = c("slate", 1), c("slate", 2), c("chart", 0)
RED, RED_DEEP = c("oxblood", 4), c("oxblood", 3)
GRAPHITE = c("ivory", 2)
NIGHT, TABLE = c("table", 0), c("table", 1)
