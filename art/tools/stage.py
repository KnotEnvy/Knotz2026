"""Sector layouts: the water a gunboat can hold, and the file itself. Layout y runs up the stage: a piece at y is centred on screen row 450 - (y - scrolled)."""
import json

import numpy as np

HULL = 17
ROOM = 6


def lanes(solid, low=45, high=225, step=50):
    """Widest x range in [low, high] where a gunboat hull has clear water, for each stretch of stage."""
    height = solid.shape[0]
    rows = []
    for y in range(0, height, step):
        band = solid[max(0, height - y - step):height - y]
        shut = band.any(0)
        free = [x for x in range(low, high + 1) if not shut[max(0, x - HULL):x + HULL + 1].any()]
        runs, start = [], None
        for x in [*free, None]:
            if start is None:
                start = last = x
            elif x is None or x != last + 1:
                runs.append((start, last))
                start = last = x
            else:
                last = x
        rows.append(max(runs, key=lambda r: r[1] - r[0]) if runs and runs[0][0] is not None else None)
    out, first = [], None
    for k, r in enumerate(rows):
        y, r = k * step, list(r) if r else None
        near = r == first or (r and first and [low, high] not in (r, first) and max(abs(a - b) for a, b in zip(r, first)) <= 12)
        if out and near:
            x = out[-1]["x"]
            out[-1].update(to=y + step, x=[max(x[0], r[0]), min(x[1], r[1])] if r else None)
        else:
            first = r
            out.append({"from": y, "to": y + step, "x": r})
    return out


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
