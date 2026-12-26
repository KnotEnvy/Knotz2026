"""Sources for the storm harbour and the Crown: chunks, the cranes and fires that stand on them, boats, wrecks and wildlife."""
import numpy as np

import aseio
import crown
import forge
import harbour as H
import life
import palette
import sector2
from palette import ART

COLOURS = [(f"{r} {i}", c) for r, cols in palette.RAMPS.items() for i, c in enumerate(cols)]
SWELL = [260, 220, 260, 260, 220, 260]


def write(name, layers, durations=(100,), tags=(), pivots=(), hidden=()):
    h, w = layers[0][1][0].shape[:2]
    used = {tuple(int(v) for v in c) for _, images in layers for i in images for c in np.unique(i[i[..., 3] > 0][:, :3], axis=0)}
    aseio.write(ART / f"world/{name}.aseprite", (w, h), layers, durations, tags, pivots, [c for c in COLOURS if c[1] in used], hidden)


def chunk(name, chunks):
    def job():
        y = chunks[name]()
        depth = np.dstack([y.depth] * 3 + [np.where(y.depth > 0, 255, 0)]).astype(np.uint8)
        layers = [("depth", depth), ("seabed", y.seabed), ("ground", y.ground), ("canopy", y.canopy), ("glow", y.glow)]
        write(name, [(n, [i]) for n, i in layers if i[..., 3].any()], hidden=("depth",))
    return job


def standing(name, model, size, heading, foot):
    r = forge.render(model, size, forge.spin(heading), centre=foot, relief=1.4)
    layers = [(n, [r.image(n)]) for n in ("hull", "markings", "glow") if (r.layer == n).any()]
    write(name, layers, pivots=[("pivot", [(0, int(foot[0]), int(foot[1]))])])


def cranes():
    standing("gantry_east", H.gantry(), (125, 71), 0, (34, 45))
    standing("gantry_west", H.gantry(), (125, 71), 180, (91, 45))
    standing("trolley", H.trolley(), (21, 35), 0, (10, 28))
    standing("hammerhead", H.hammerhead(), (105, 81), 90, (66, 56))


BOATS = {
    "coaster": dict(make=H.coaster, size=(45, 131), heading=0, sway=2),
    "coaster_light": dict(make=lambda: H.coaster(light=True), size=(45, 131), heading=0, sway=2),
    "liner": dict(make=H.liner, size=(55, 235), heading=0, sway=1),
    "tug": dict(make=H.tug, size=(31, 45), heading=0, sway=6),
    "workboat": dict(make=H.workboat, size=(23, 37), heading=0, sway=8),
    "barge": dict(make=H.barge, size=(35, 67), heading=0, sway=3),
    "barge_ore": dict(make=lambda: H.barge(3, "brick"), size=(35, 67), heading=0, sway=3),
    "log_raft": dict(make=H.log_raft, size=(37, 97), heading=2, sway=2),
    "net_boom": dict(make=H.net_boom, size=(97, 19), heading=0, sway=3),
    "buoy_red": dict(make=H.buoy, size=(21, 29), heading=0, sway=16, foot=(10.5, 19)),
    "buoy_green": dict(make=lambda: H.buoy("tarnish"), size=(21, 29), heading=0, sway=16, foot=(10.5, 19)),
}


def boats():
    for name, spec in BOATS.items():
        spec = dict(spec)
        foot = spec.get("foot")
        renders, masks = life.afloat(spec.pop("make"), spec.pop("size"), spec.pop("heading"), **spec)
        names = [n for n in ("hull", "deck", "cargo", "super", "glow") if any((r.layer == n).any() for r in renders)]
        write(name, [("waterline", masks)] + [(n, [r.image(n) for r in renders]) for n in names], SWELL, [("rock", 0, 5)],
              [("pivot", [(0, int(foot[0]), int(foot[1]))])] if foot else ())


def wrecks():
    """Torn hulls in sixteen headings, so the eye can carry them round."""
    for name, part, length in (("wreck_bow", "bow", 46), ("wreck_stern", "stern", 40)):
        renders = [forge.render(crown.hulk(part, length, 16), (59, 59), forge.spin(k * 22.5, 14, 3), relief=1.4) for k in range(16)]
        masks = []
        for r in renders:
            mask = np.zeros((*r.ramp.shape, 4), np.uint8)
            mask[(r.part == "side") & (r.height < 1.6)] = (*palette.rgb("foam", 1), 255)
            masks.append(mask)
        write(name, [("waterline", masks), ("hull", [r.image() for r in renders])], [100] * 16, [("dir", 0, 15)])


def creatures():
    birds, tags = life.gull_frames(crown.petrel, (("ne", 40), ("nw", 320)))
    write("petrel", [("art", birds)], [80, 70, 70, 120, 70, 80] * 2, tags)
    write("beacon_fire", [("glow", [crown.flame(k) for k in range(8)])], [80] * 8, [("burn", 0, 7)], [("pivot", [(0, 7, 18)])])
    for name, size in (("jelly_small", 3), ("jelly", 4), ("jelly_large", 6)):
        write(name, [("glow", crown.jelly(size, seed=size))], [170, 150, 150, 150, 170, 190, 200, 190], [("pulse", 0, 7)])


JOBS = {**{f"yard/{n}": chunk(n, sector2.CHUNKS) for n in sector2.CHUNKS}, "yard/cranes": cranes, "yard/boats": boats,
        "crown/wrecks": wrecks, "crown/creatures": creatures}
