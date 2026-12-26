"""Compose a sector layout into one strip and playfield windows: python art/tools/stage.py <layout.json> <output folder>

Layout y runs up the stage: a piece at y is centred on screen row 450 - (y - scrolled). Pieces merge in list order.
Writes back "lanes": for each stretch of the stage, the x range a gunboat can hold without touching anything solid.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

import keyframe
import sector1
import terrain
from palette import darker

VIEW, HULL = 450, 17


def strip(layout, time=2.0, life=True):
    height, width = layout["loop"][1], layout["width"]
    s = keyframe.Scene(width, height)
    bank = np.vstack(keyframe.frames("world/water_shoal"))[..., 0]
    s.depth = np.tile(bank, (height // bank.shape[0] + 1, 1))[-height:].copy()
    for p in layout["pieces"]:
        parts = [keyframe.frames(f"world/{p['chunk']}", layer)[0] for layer in ("depth", "seabed", "ground", "canopy")]
        h, w = parts[0].shape[:2]
        sector1.place(s.depth, s.seabed, s.land, terrain.Chunk(parts[0][..., 0], *parts[1:]), p["x"] - w // 2, height - p["y"] - h // 2)
    solid = (s.land[..., 3] > 0) | (s.depth >= 250)
    if life:
        for e in layout["life"]:
            if e["layer"] == "under":
                f = keyframe.frames(f"world/{e['sprite']}")
                ys, xs, sy, sx = s.region(f[1], e["x"], height - e["y"])
                wet = s.land[ys, xs, 3] == 0
                s.seabed[ys[wet], xs[wet]] = f[1][sy[wet], sx[wet]]
    hulls = []
    if life:
        for e in layout["life"]:
            if e["layer"] == "sea":
                f = keyframe.frames(f"world/{e['sprite']}")[k_of(e, 6)]
                hulls.append((f, e["x"], height - e["y"]))
                keyframe.moor(s, f, e["x"], height - e["y"], moving="vy" in e)
    s.surface(time)
    for f, x, y in hulls:
        s.put(f, x, y)
    if life:
        flock = [(0, 0), (-13, 9), (12, 13), (-24, 21), (22, 27), (-3, 24)]
        for e in layout["life"]:
            if e["layer"] == "air":
                f = keyframe.frames(f"world/{e['sprite']}")
                first = {"ne": 0, "se": 6, "sw": 12, "nw": 18}[e["tag"]]
                for k, (dx, dy) in enumerate(flock[:e["count"]]):
                    bird, x, y = f[first + (k * 2 + 1) % 6], e["x"] + dx, height - e["y"] + dy
                    for yy, xx in zip(*s.region(bird, x + 9, y + 13)[:2]):
                        s.image[yy, xx] = darker(s.image[yy, xx])
                    s.put(bird, x, y)
    return s.image, solid


def k_of(entry, count):
    return (entry["x"] * 7 + entry["y"]) % count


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


if __name__ == "__main__":
    source, folder = Path(sys.argv[1]), Path(sys.argv[2])
    folder.mkdir(parents=True, exist_ok=True)
    plan = json.loads(source.read_text())
    picture, solid = strip(plan)
    plan["lanes"] = lanes(solid)
    save(plan, source)
    image = Image.fromarray(picture)
    image.save(folder / "stage-strip.png")
    for k, y in enumerate(range(0, plan["loop"][1] - VIEW + 1, VIEW)):
        bottom = image.height - y
        image.crop((0, bottom - VIEW, 270, bottom)).resize((540, 900), Image.NEAREST).save(folder / f"window-{k:02d}@2x.png")
