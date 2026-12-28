"""What is left of the Act I air wing when it is shot down: wings off, cut in two, ditched tail up; the heavies listing and broken."""
import importlib
from dataclasses import replace

import numpy as np
from scipy import ndimage

import aseio
import forge
import palette
from palette import ART

from craft import navy

FLEET = [(f"{r} {i}", c) for r, cols in palette.FLEET.items() for i, c in enumerate(cols)]
CHAR = "XxXXxX0XXx"
NOTCH = "001000110010000101000"
LIGHT = {
    "scout": {"wing": 5.2, "keel": .4, "waist": 1.0, "ditch": ((24, .6), (52, 2.3))},
    "wing": {"wing": 6.4, "keel": .4, "waist": 1.2, "ditch": ((24, .8), (52, 2.6))},
    "ace": {"wing": 9.4, "keel": .5, "waist": 3.0, "ditch": ((22, .8), (50, 2.8))},
}
PIECES = ("clip_l", "clip_r", "tip_l", "tip_r", "port", "starboard", "fore", "aft", "ditch_a", "ditch_b")


def clip(model, normal, reach):
    """Keep what lies on the near side of a plane: every face is cut where it crosses."""
    normal = np.array(normal, float)
    faces = []
    for f in model.faces:
        side = f.points @ normal - reach
        if (side <= 0).all():
            faces.append(f)
            continue
        if (side > 0).all():
            continue
        kept = []
        for i in range(len(f.points)):
            j = (i + 1) % len(f.points)
            if side[i] <= 0:
                kept.append(f.points[i])
            if (side[i] <= 0) != (side[j] <= 0):
                t = side[i] / (side[i] - side[j])
                kept.append(f.points[i] + (f.points[j] - f.points[i]) * t)
        if len(kept) >= 3:
            faces.append(replace(f, points=np.array(kept)))
    return forge.Model(faces, model.decals)


def torn(r, whole, embers=2):
    """Burn the edge where a part was torn away: an uneven charred lip with an ember or two."""
    h, w = r.ramp.shape
    lost = (whole.ramp != "") & (r.ramp == "")
    lip = lambda: sorted((y, x) for y, x in zip(*np.nonzero(r.ramp != ""))
                         if any(0 <= x + dx < w and 0 <= y + dy < h and lost[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))))
    for n, (y, x) in enumerate(lip()):
        if NOTCH[n % len(NOTCH)] == "1":
            r.ramp[y, x] = r.layer[y, x] = ""
            lost[y, x] = True
    edge = lip()
    for n, (y, x) in enumerate(edge):
        navy.paint(r, x, y, CHAR[n % len(CHAR)], "damage")
    for k in range(min(embers, len(edge) // 4)):
        y, x = edge[(len(edge) * (2 * k + 1)) // (2 * embers)]
        navy.paint(r, x, y, "eE"[k % 2], "glow")


def whole_parts(r, least=6):
    """Drop what hangs in the air on its own: a wing lamp or a gun muzzle whose wing has gone."""
    label, count = ndimage.label(r.ramp != "", structure=np.ones((3, 3)))
    for n in range(1, count + 1):
        if (label == n).sum() < least:
            r.ramp[label == n] = r.layer[label == n] = ""


def cold(r):
    """A dead engine: the lit pixels of the live frame go dark."""
    lit = (r.layer == "glow") & (r.ramp != "")
    r.ramp[lit], r.level[lit], r.layer[lit] = "steel", 1, "hull"
    return r


def piece(mod, whole, k, planes, pitch=0.0, embers=2):
    """One part of the craft at heading k, pixel for pixel the live frame where the frame shows it."""
    model = mod.model()
    for normal, reach in planes:
        model = clip(model, normal, reach)
    cut = forge.render(model, mod.SIZE, forge.spin(heading=k * 22.5, pitch=pitch), centre=mod.CENTRE)
    if pitch:
        navy.tidy(cut)
        navy.lift_edges(cut)
        navy.glint(cut)
        return cut
    r = cold(navy.clone(whole))
    gone = cut.ramp == ""
    r.ramp[gone] = r.layer[gone] = ""
    navy.trim(r)
    whole_parts(r)
    torn(r, whole, embers)
    return r


def light(name):
    """Sixteen headings of every piece of a small aircraft."""
    mod, cuts = importlib.import_module(f"craft.{name}"), LIGHT[name]
    level = mod.frames()[:16]
    x, keel, waist = cuts["wing"], cuts["keel"], cuts["waist"]
    planes = {
        "clip_l": [((-1, 0, 0), x)], "clip_r": [((1, 0, 0), x)], "tip_l": [((1, 0, 0), -x)], "tip_r": [((-1, 0, 0), -x)],
        "port": [((1, 0, 0), keel)], "starboard": [((-1, 0, 0), keel)], "fore": [((0, 1, 0), waist)], "aft": [((0, -1, 0), -waist)],
    }
    out = []
    for part in PIECES:
        for k in range(16):
            if part.startswith("ditch"):
                pitch, sea = cuts["ditch"][part == "ditch_b"]
                up = forge.spin(pitch=pitch).T @ np.array([0, 0, 1.0])
                out.append(piece(mod, level[k], k, [(-up, -sea)], pitch=pitch))
            else:
                out.append(piece(mod, level[k], k, planes[part], embers=1 if part.startswith("tip") else 2))
    return mod, out


def save(name, mod, frames, tags, slices=(), ms=80):
    stack = lambda keep: [np.where(np.isin(f.layer, ("glow",))[..., None] == keep, f.image(), 0).astype(np.uint8) for f in frames]
    aseio.write(ART / "enemies" / f"{name}_downed.aseprite", mod.SIZE, [("hull", stack(False)), ("glow", stack(True))], [ms] * len(frames), tags, slices, FLEET)


def small(name):
    mod, frames = light(name)
    save(name, mod, frames, [(part, n * 16, n * 16 + 15) for n, part in enumerate(PIECES)])


HEAVY = {
    "bomber": {"split": ((0, 1, 0), -1.5), "sink": ((0, 32), (0, -30)), "scorch": ((26, 34, 6), (17, 22, 5), (35, 24, 5)),
               "fires": {"fire_1": (-11.6, -11, 5), "fire_2": (11.6, -11, 5), "fire_3": (0, -18, 5.5), "fire_4": (0, -3, 7), "fire_5": (0, 13, 5)}},
    "carrier": {"split": ((1, 0, 0), 0), "sink": ((-36, 8), (36, 8)), "scorch": ((32, 30, 8), (14, 28, 6), (50, 26, 6)),
                "fires": {"fire_1": (-14.2, 10, 5), "fire_2": (14.2, 10, 5), "fire_3": (0, -2, 3), "fire_4": (-9.5, -18, 5), "fire_5": (9.5, -18, 5)}},
}
LISTS = ((11, 4), (22, 10), (-11, 4), (-22, 10))


def burnt(mod, r, scorch, depth=1):
    """The live damage without its baked flames, then soot: the fires of a falling heavy are drawn by the game."""
    before = navy.clone(r)
    mod.damage(r, 0)
    lit = (r.layer == "glow") & (before.layer != "glow")
    for name in ("ramp", "level", "layer"):
        getattr(r, name)[lit] = getattr(before, name)[lit]
    for x, y, radius in scorch[:depth + 1]:
        navy.scorch(r, (x, y), radius)
    return cold(r)


def posed(mod, model, bank, pitch):
    r = forge.render(model, mod.SIZE, forge.spin(heading=mod.HEADING, bank=bank, pitch=pitch), centre=mod.CENTRE)
    navy.tidy(r)
    navy.lift_edges(r)
    return r


def heavy(name):
    """A bomber or tender on its way down: two frames listing to each side, then each half whole and tipping in."""
    mod, cuts = importlib.import_module(f"craft.{name}"), HEAVY[name]
    frames, turns = [], []
    for n, (bank, pitch) in enumerate(LISTS):
        r = posed(mod, mod.model(), bank, pitch)
        mod.details(r)
        frames.append(burnt(mod, r, cuts["scorch"], n % 2))
        turns.append(forge.spin(heading=mod.HEADING, bank=bank, pitch=pitch))
    whole = mod.render()
    mod.details(whole)
    whole = burnt(mod, whole, cuts["scorch"], 2)
    normal, reach = cuts["split"]
    for side, (bank, pitch) in zip((1, -1), cuts["sink"]):
        part = clip(mod.model(), np.array(normal) * side, reach * side)
        cut = forge.render(part, mod.SIZE, forge.spin(heading=mod.HEADING), centre=mod.CENTRE)
        r = navy.clone(whole)
        gone = cut.ramp == ""
        r.ramp[gone] = r.layer[gone] = ""
        navy.trim(r)
        whole_parts(r, 12)
        torn(r, whole, 4)
        going = posed(mod, part, bank, pitch)
        frames += [r, cold(going)]
        turns += [forge.spin(heading=mod.HEADING), forge.spin(heading=mod.HEADING, bank=bank, pitch=pitch)]

    def at(point, turn):
        p = turn @ np.array(point, float)
        return int(np.floor(mod.CENTRE[0] + p[0])), int(np.floor(mod.CENTRE[1] + p[1] * np.cos(forge.LEAN) - p[2] * np.sin(forge.LEAN)))

    slices = [(fire, [(k, *at(point, turn)) for k, turn in enumerate(turns)]) for fire, point in cuts["fires"].items()]
    save(name, mod, frames, [("list_l", 0, 1), ("list_r", 2, 3), ("half_a", 4, 5), ("half_b", 6, 7)], slices, 120)
    return mod, frames


def jobs():
    return {**{f"{name}_downed": (lambda name=name: small(name)) for name in LIGHT}, **{f"{name}_downed": (lambda name=name: heavy(name)) for name in HEAVY}}
