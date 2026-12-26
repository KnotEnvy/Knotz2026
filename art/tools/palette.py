"""Named colour ramps, read from art/palettes/*.gpl ("ramp step" is each colour's name)."""
from pathlib import Path

ART = Path(__file__).resolve().parents[1]


def load(name):
    ramps = {}
    for line in (ART / "palettes" / f"{name}.gpl").read_text().splitlines():
        head, _, label = line.partition("\t")
        if not label or not head.split()[0].isdigit():
            continue
        ramp, step = label.rsplit(" ", 1)
        colours = ramps.setdefault(ramp, [])
        assert int(step) == len(colours), f"{name}: {label} is out of order"
        colours.append(tuple(int(v) for v in head.split()))
    return ramps


FLEET = load("fleet")
SECTOR1 = load("sector1")
EFFECTS = load("effects")
SECTOR2 = load("sector2")
SECTOR3 = load("sector3")
MONSOON = load("monsoon")
SKYFORGE = load("skyforge")
MERIDIAN = load("meridian")
SECTOR6 = load("sector6")
RAMPS = {**FLEET, **SECTOR1, **EFFECTS, **SECTOR2, **SECTOR3, **MONSOON, **SKYFORGE, **MERIDIAN, **SECTOR6}
LOOKUP = {rgb: (ramp, step) for ramp, cols in RAMPS.items() for step, rgb in enumerate(cols)}


def rgb(ramp, step):
    cols = RAMPS[ramp]
    return cols[max(0, min(len(cols) - 1, int(step)))]


def darker(colour, steps=1):
    """The shadow colour of any palette colour: a step down its own ramp, never a blend."""
    ramp, step = LOOKUP[tuple(colour)]
    return rgb(ramp, step - steps)
