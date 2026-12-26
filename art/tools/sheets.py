"""Contact sheets of everything in art/, at 1x and 4x: python art/tools/sheets.py <output folder> [sheet ...]"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

import aseio
import lettering
import sector1
import water
from palette import ART, RAMPS, rgb

WIDTH = 470
SEA, STORM, SAND = rgb("water", 3), rgb("steel", 2), rgb("sand", 3)
def at_sea(*names):
    return [(n, SEA) for n in names]


CHUNKS = tuple(f"world/{n}" for n in sector1.CHUNKS)
SHEETS = {
    "fleet": at_sea("aircraft/kestrel", "enemies/scout", "enemies/bomber", "enemies/gunboat", "enemies/gunboat_north", "enemies/deck_turret"),
    "explosions": at_sea("fx/blast_small", "fx/blast_medium", "fx/blast_large", "fx/smoke", "fx/ember"),
    "ship_loss": at_sea("fx/blast_ship"),
    "spray": at_sea("fx/splash", "fx/plume", "fx/splash_large", "fx/ripple_ring", "fx/oil_small", "fx/oil_medium", "fx/oil_large", "fx/flotsam"),
    "hits": at_sea("fx/hit_spark", "fx/graze_spark", "fx/enemy_muzzle", "fx/debris_oxblood", "fx/debris_steel", "fx/kestrel_shot", "fx/kestrel_muzzle",
                   "fx/kestrel_flame", *(f"fx/bullet_{k}" for k in ("red", "amber", "rose", "magenta", "void", "cyan", "shard", "mirror"))),
    "shields": at_sea("fx/shield_idle", "fx/shield_hit", "fx/reflector_idle", "fx/reflector_hit"),
    "pickups": at_sea(*(f"fx/pickup_{n}" for n in ("power", "escort", "sidewinder", "signature", "shield", "reflector", "bomb", "life"))),
    "lettering": [("ui/font_large", STORM), ("ui/font_small", STORM)],
    "chunks": at_sea(*CHUNKS),
    "props": [(f"world/{n}", SAND) for n in ("palm", "crown", "rock", "hut")],
    "life": at_sea("world/gull", "world/ray", "world/shoal", "world/skiff", "world/skiff_moored", "world/fisher", "world/seaplane"),
    "water": [(f"world/water_{n}", STORM) for n in ("ripple", "swell", "caustic", "foam", "foam_streak", "foam_froth", "gust", "depth_ramp")],
}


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


def build(title, folder):
    rows = [row(*e) for e in SHEETS[title]] if title in SHEETS else [swatches()]
    sheet = Image.new("RGB", (WIDTH, sum(r.height for r in rows)))
    y = 0
    for r in rows:
        sheet.paste(r, (0, y))
        y += r.height
    sheet.save(folder / f"{title}.png")
    sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save(folder / f"{title}@4x.png")


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    titles = sys.argv[2:] or [*SHEETS, "palette"]
    with ProcessPoolExecutor(6) as pool:
        list(pool.map(build, titles, [folder] * len(titles)))
