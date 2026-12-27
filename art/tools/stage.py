"""Sector layouts: the water a gunboat can hold, and the file itself. Layout y runs up the stage: a piece at y is centred on screen row 450 - (y - scrolled)."""
import json

import numpy as np

ROOM = 6


def agreed(solid, path):
    """The lanes the gunboats already keep to, held where the ground leaves them room. A boat berths well inside its lane, so its hull shows three beyond."""
    held, height, closed = json.loads(path.read_text())["lanes"], solid.shape[0], []
    for lane in held:
        if lane["x"]:
            low, high = max(0, lane["x"][0] - ROOM), lane["x"][1] + ROOM + 1
            shut = np.flatnonzero(solid[max(0, height - lane["to"]):height - lane["from"], low:high].any(0)) + low
            if len(shut):
                closed.append(f"{lane} by ground at x {shut.min()} to {shut.max()}")
    if closed:
        raise ValueError(f"{path.stem} closes a lane: " + "; ".join(closed))
    return held


def save(layout, path):
    lines = ["{"]
    keys = list(layout)
    for key in keys:
        value, comma = layout[key], "," if key != keys[-1] else ""
        if isinstance(value, list) and value and isinstance(value[0], dict):
            lines.append(f'  "{key}": [')
            lines += [f"    {json.dumps(v)}{',' if i < len(value) - 1 else ''}" for i, v in enumerate(value)]
            lines.append(f"  ]{comma}")
        else:
            lines.append(f'  "{key}": {json.dumps(value)}{comma}')
    path.write_text("\n".join(lines) + "\n}\n")
