"""Contact sheets of everything in art/, at 1x and 4x: python art/tools/sheets.py <output folder>"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

import aseio
import lettering
import water
from palette import ART, RAMPS, rgb

WIDTH = 470
SEA, STORM, SAND = rgb("water", 3), rgb("steel", 2), rgb("sand", 3)
SHEETS = {
    "fleet": [("aircraft/kestrel", SEA), ("aircraft/kestrel", STORM), ("enemies/scout", SEA), ("enemies/scout", STORM), ("enemies/bomber", SEA),
              ("enemies/gunboat", SEA), ("enemies/deck_turret", SEA)],
    "effects": [("fx/blast_medium", SEA), ("fx/kestrel_flame", SEA), ("fx/kestrel_shot", SEA), ("fx/kestrel_muzzle", SEA), ("fx/shot_round", SEA),
                ("fx/shot_needle", SEA), ("fx/pickup_power", SEA), ("ui/font_large", STORM), ("ui/font_small", STORM)],
    "world": [("world/atoll", SEA), ("world/islet", SEA), ("world/sandbar", SEA), ("world/reef", SEA), ("world/palm", SAND), ("world/crown", SAND),
              ("world/rock", SAND), ("world/hut", SAND)],
    "water": [(f"world/water_{n}", STORM) for n in ("ripple", "caustic", "foam", "gust", "shoal", "depth_ramp")],
}


CHUNKS = ("world/atoll", "world/islet", "world/sandbar", "world/reef")


def afloat(name):
    """A chunk is only half a picture without the sea its depth layer describes."""
    depth, seabed, ground, canopy = (aseio.read(ART / f"{name}.aseprite", layer)[0] for layer in ("depth", "seabed", "ground", "canopy"))
    land = np.where(canopy[..., 3:] > 0, canopy, ground)
    dry = land[..., 3] > 0
    level = np.maximum(depth[..., 0].astype(int), 70)
    image = water.sea(level + np.where(dry & (level == 255), 9, 0), 2.0, seabed=seabed)
    image[dry] = land[dry][:, :3]
    return [np.dstack([image, np.full(dry.shape, 255, np.uint8)])]


def row(name, back):
    cells = afloat(name) if name in CHUNKS else aseio.read(ART / f"{name}.aseprite")
    lines, line, x = [], [], 2
    for c in cells:
        if x + c.shape[1] + 2 > WIDTH and line:
            lines.append(line)
            line, x = [], 2
        line.append((x, c))
        x += c.shape[1] + 2
    lines.append(line)
    height = 11 + sum(max(c.shape[0] for _, c in l) + 2 for l in lines)
    out = Image.new("RGB", (WIDTH, height), back)
    label = Image.fromarray(lettering.write(name.split("/")[1].replace("_", " ").upper(), ink=("ivory", 4)))
    out.paste(label, (2, 1), label)
    y = 11
    for l in lines:
        for x, c in l:
            image = Image.fromarray(c)
            out.paste(image, (x, y), image)
        y += max(c.shape[0] for _, c in l) + 2
    return out


def swatches():
    out = Image.new("RGB", (WIDTH, len(RAMPS) * 12 + 2), (20, 18, 30))
    for y, (ramp, colours) in enumerate(RAMPS.items()):
        label = Image.fromarray(lettering.write(ramp.upper(), ink=("ivory", 4)))
        out.paste(label, (2, y * 12 + 3), label)
        for x, c in enumerate(colours):
            out.paste(c, (60 + x * 26, y * 12 + 2, 84 + x * 26, y * 12 + 12))
    return out


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    for title, entries in {**SHEETS, "palette": None}.items():
        rows = [row(*e) for e in entries] if entries else [swatches()]
        sheet = Image.new("RGB", (WIDTH, sum(r.height for r in rows)))
        y = 0
        for r in rows:
            sheet.paste(r, (0, y))
            y += r.height
        sheet.save(folder / f"{title}.png")
        sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save(folder / f"{title}@4x.png")
