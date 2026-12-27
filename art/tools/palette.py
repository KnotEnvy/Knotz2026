"""Named colour ramps, read from art/palettes/*.gpl ("ramp step" is each colour's name). A ramp's name belongs to one palette."""
from pathlib import Path
from types import MappingProxyType

ART = Path(__file__).resolve().parents[1]


def read(path):
    ramps = {}
    for line in path.read_text().splitlines():
        head, _, label = line.partition("\t")
        if not label or not head.split()[0].isdigit():
            continue
        ramp, step = label.rsplit(" ", 1)
        colours = ramps.setdefault(ramp, [])
        assert int(step) == len(colours), f"{path.stem}: {label} is out of order"
        colours.append(tuple(int(v) for v in head.split()))
    return ramps


def gather(palettes):
    """Every ramp of every palette in one table that nothing can write to."""
    owner, ramps = {}, {}
    for name, own in palettes.items():
        for ramp, colours in own.items():
            if ramp in owner:
                raise ValueError(f'the ramp "{ramp}" is in both {owner[ramp]}.gpl and {name}.gpl; give one of them another name')
            owner[ramp], ramps[ramp] = name, tuple(colours)
    return MappingProxyType(ramps)


PALETTES = {path.stem: read(path) for path in sorted((ART / "palettes").glob("*.gpl"))}
RAMPS = gather(PALETTES)
FLEET, SECTOR1, EFFECTS, SECTOR3 = (PALETTES[name] for name in ("fleet", "sector1", "effects", "sector3"))
LOOKUP = {rgb: (ramp, step) for ramp, cols in RAMPS.items() for step, rgb in enumerate(cols)}


def rgb(ramp, step):
    cols = RAMPS[ramp]
    return cols[max(0, min(len(cols) - 1, int(step)))]


def darker(colour, steps=1):
    """The shadow colour of any palette colour: a step down its own ramp, never a blend."""
    ramp, step = LOOKUP[tuple(colour)]
    return rgb(ramp, step - steps)
