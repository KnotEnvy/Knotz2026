"""World sources: wildlife and small boats. Jobs are registered in build.py."""
import aseio
import life
import palette
from palette import ART

LAND = [(f"{r} {i}", c) for r, cols in palette.SECTOR1.items() for i, c in enumerate(cols)]


def plain(name, frames, durations=None, tags=(), layer="art"):
    h, w = frames[0].shape[:2]
    aseio.write(ART / f"world/{name}.aseprite", (w, h), [(layer, frames)], durations or [100] * len(frames), tags, (), LAND)


def wildlife():
    gulls, tags = life.gull_frames()
    plain("gull", gulls, [90, 80, 80, 110, 80, 90] * 4, tags)
    plain("wader", *life.waders())
    plain("ray", life.ray_frames(), [140] * 8, [("swim", 0, 7)], "under")
    plain("shoal", life.shoal_frames(), [160] * 8, [("swim", 0, 7)], "under")
    for name, boat in life.BOATS.items():
        boat = dict(boat)
        renders, masks = life.afloat(boat.pop("make"), boat.pop("size"), boat.pop("heading"), **boat)
        names = [n for n in ("hull", "deck", "sail", "canopy") if any((r.layer == n).any() for r in renders)]
        h, w = masks[0].shape[:2]
        aseio.write(ART / f"world/{name}.aseprite", (w, h), [("waterline", masks)] + [(n, [r.image(n) for r in renders]) for n in names],
                    [260, 220, 260, 260, 220, 260], [("rock", 0, 5)], (), LAND + [(f"{r} {i}", c) for r, cols in palette.FLEET.items() for i, c in enumerate(cols)])


JOBS = {"world/life": wildlife}
