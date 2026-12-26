"""Review exports of the aircraft and VESPER, read back from the .aseprite sources: python art/tools/showcase.py <output folder>"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

import keyframe
import palette
import sheets
from craft import vesper
from keyframe import H, W, Scene, frames
from palette import rgb
from sculpt.render import SNAP16

SEA, STORM = rgb("water", 3), rgb("steel", 2)
AIRCRAFT = [(f"aircraft/{n}", g) for n in ("kestrel", "manta", "wraith") for g in (SEA, STORM)] + \
    [(f"aircraft/{n}", SEA) for n in ("escort", "escort_manta", "escort_wraith")] + \
    [(f"fx/{c}_{k}", STORM) for c in ("kestrel", "manta", "wraith") for k in ("flame", "shot", "muzzle")] + [("fx/hit_core", STORM)]
BOSS = [("bosses/vesper", SEA), ("bosses/vesper_turret", SEA), ("bosses/vesper_side_turret", SEA), ("bosses/vesper_core", STORM),
        ("bosses/vesper_charge", STORM), ("bosses/vesper_engine", STORM), ("bosses/vesper_fire", STORM), ("bosses/vesper_lights", STORM),
        ("bosses/vesper_wash", SEA), ("bosses/vesper_wreck", SEA)] + [(f"bosses/vesper_piece_{n}", SEA) for n in vesper.PIECES]
STAGE = {1: dict(boss=(135, 100), player=(128, 372, 3), tell=None, fire=False),
         2: dict(boss=(104, 104), player=(150, 380, 1), tell="main", fire=False),
         3: dict(boss=(170, 100), player=(96, 364, 9), tell="side", fire=True)}


def facing(gun, target):
    angle = np.degrees(np.arctan2(target[0] - gun[0], gun[1] - target[1])) % 360
    return int(np.argmin([min(abs(angle - a), 360 - abs(angle - a)) for a in SNAP16]))


def scene(phase):
    cast = STAGE[phase]
    bx, by = cast["boss"]
    px, py, pose = cast["player"]
    at = lambda point: (bx + point[0], by + point[1])
    s = Scene()
    s.open_water()
    s.chunk("reef", 186, 300)
    s.surface(2.0)
    wash = frames("bosses/vesper_wash")[phase % 4]
    s.put(wash, bx, by + wash.shape[0] // 2 - 60)
    hull, player = frames("bosses/vesper")[phase - 1], frames("aircraft/kestrel")[pose]
    s.shade[:] = 0
    s.shadow(hull, bx + 12, by + 17, 2)
    s.shadow(player, px + 13, py + 18)
    for y, x in zip(*np.nonzero(s.shade)):
        s.image[y, x] = palette.darker(s.image[y, x], int(s.shade[y, x]))
    scout = frames("enemies/scout")[8]
    if phase == 1:
        for rack in vesper.RACKS.values():
            s.put(scout, *at(rack))
    s.put(hull, bx, by)
    engine, fire = frames("bosses/vesper_engine"), frames("bosses/vesper_fire")
    for n, (name, nozzle) in enumerate(vesper.NOZZLES.items()):
        if name not in vesper.DEAD.get(phase - 1, ()):
            flame = engine[n % 3]
            s.put_at(flame, bx + nozzle[0] - 3, by + nozzle[1] - flame.shape[0] + 1)
    s.put(frames("bosses/vesper_core")[0 if phase == 1 else 5 + phase], *at(vesper.CORE))
    guns = {"gun_l": "side", "gun_r": "side", "gun_a": "main", "gun_b": "main"}
    charge = frames("bosses/vesper_charge")
    for gun, group in guns.items():
        sheet = "bosses/vesper_turret" if group == "main" else "bosses/vesper_side_turret"
        way = facing(at(vesper.GUNS[gun]), (px, py))
        telling = cast["tell"] == group
        s.put(frames(sheet)[way + 16 * telling], *at(vesper.GUNS[gun]))
        if telling:
            reach = 10 if group == "main" else 8
            a = np.radians(SNAP16[way])
            s.put(charge[3 if group == "main" else 4], int(bx + vesper.GUNS[gun][0] + np.sin(a) * reach), int(by + vesper.GUNS[gun][1] - np.cos(a) * reach))
    lights = frames("bosses/vesper_lights")
    s.put(lights[(phase - 1) * 6], bx, by)
    if cast["tell"]:
        s.put(lights[(phase - 1) * 6 + (2 if cast["tell"] == "main" else 4)], bx, by)
    for n, point in enumerate(vesper.FIRES.get(phase - 1, {}).values()):
        flame = fire[n % 4]
        s.put_at(flame, bx + point[0] - 4, by + point[1] - 12)
    if cast["fire"]:
        ball = frames("fx/bullet_amber")
        for ring, reach in enumerate((30, 62, 94, 126)):
            for k in range(7):
                a = np.radians(90 + (k - 3) * 15 + ring * 5)
                s.put(ball[ring % 2], int(bx + np.cos(a) * reach), int(by + 24 + np.sin(a) * reach))
    shot, flame, muzzle = frames("fx/kestrel_shot"), frames("fx/kestrel_flame"), frames("fx/kestrel_muzzle")
    points = {"nozzle": [(-5, 25), (4, 25)], "gun": [(-15, -17), (15, -17)]}
    if pose in (0, 1, 2, 3, 4, 5, 6):
        for k in range(5):
            for dx, dy in points["gun"]:
                s.put(shot[k % 2], px + dx, py + dy - 12 - k * 34)
        for dx, dy in points["gun"]:
            s.put(muzzle[0], px + dx, py + dy - 2)
    for dx, dy in points["nozzle"] if pose < 7 else [(0, 25)]:
        s.put_at(flame[1], px + dx - 2, py + dy)
    s.put(player, px, py)
    keyframe.hud(s)
    return s.image


def contact(entries, width=620):
    sheets.WIDTH = width
    rows = [sheets.row(*e) for e in entries]
    sheet = Image.new("RGB", (width, sum(r.height for r in rows)))
    y = 0
    for r in rows:
        sheet.paste(r, (0, y))
        y += r.height
    return sheet


def silhouettes():
    cells = [frames(f"aircraft/{n}")[3] for n in ("kestrel", "manta", "wraith")] + [frames(f"aircraft/{n}")[2] for n in ("escort", "escort_manta", "escort_wraith")]
    cells.append(frames("bosses/vesper")[0])
    out = Image.new("RGB", (sum(c.shape[1] + 6 for c in cells) + 6, max(c.shape[0] for c in cells) + 12), (196, 196, 196))
    x = 6
    for c in cells:
        black = np.zeros_like(c)
        black[..., 3] = c[..., 3]
        black[..., :3] = 12
        image = Image.fromarray(black)
        out.paste(image, (x, out.height - 6 - c.shape[0]), image)
        x += c.shape[1] + 6
    return out


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    wanted = sys.argv[2:] or ["aircraft", "vesper-parts", "silhouettes", "phase1", "phase2", "phase3"]
    for name in wanted:
        if name.startswith("phase"):
            picture = Image.fromarray(scene(int(name[-1])))
            picture.save(folder / f"vesper-{name}.png")
            picture.resize((W * 3, H * 3), Image.NEAREST).save(folder / f"vesper-{name}@3x.png")
            continue
        picture = silhouettes() if name == "silhouettes" else contact(AIRCRAFT if name == "aircraft" else BOSS)
        picture.save(folder / f"{name}.png")
        picture.resize((picture.width * 4, picture.height * 4), Image.NEAREST).save(folder / f"{name}@4x.png")
