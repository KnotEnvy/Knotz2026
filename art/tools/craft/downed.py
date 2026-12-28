"""What is left of an aircraft when it is shot down: wings off, cut in two, ditched tail up; the heavies listing and broken."""
import importlib
import inspect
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
    "scout_harbour": {"wing": 5.0, "keel": .4, "waist": .6, "ditch": ((24, .6), (52, 2.3))},
    "wing_harbour": {"wing": 6.4, "keel": .4, "waist": 1.0, "ditch": ((24, .8), (52, 2.6))},
    "ace_harbour": {"wing": 8.4, "keel": .5, "waist": 2.0, "ditch": ((22, .8), (50, 2.8))},
    "scout_crown": {"wing": 5.4, "keel": .4, "waist": .6, "ditch": ((24, .5), (52, 2.0))},
    "wing_crown": {"wing": 6.4, "keel": .4, "waist": 1.0, "ditch": ((24, .6), (52, 2.2))},
    "ace_crown": {"wing": 8.4, "keel": .5, "waist": 2.0, "ditch": ((22, .6), (50, 2.4))},
    "interceptor": {"wing": 5.4, "keel": .4, "waist": 0, "ditch": ((24, .6), (52, 2.4)), "module": "interceptor", "set": {"LIVERY": "interceptor"}},
    "interceptor_forge": {"wing": 5.4, "keel": .4, "waist": 0, "ditch": None, "module": "interceptor", "set": {"LIVERY": "foundry_interceptor"},
                          "far": (.72, .5), "title": "interceptor_downed_forge"},
    "sky_ace": {"wing": 5.6, "keel": .4, "waist": 1.0, "ditch": None, "far": (.72, .5), "title": "sky_ace_downed"},
}
FAR = {"box_bomber": {"headings": (180, 0), "scales": (.86, .72, .58, .46), "title": "box_bomber_far"}}
SMALLER = ("far_a", "far_b")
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


def whole_parts(r, least=6, share=.2):
    """Drop what hangs in the air on its own: a wing lamp, a gun muzzle or a pod whose wing has gone."""
    label, count = ndimage.label(r.ramp != "", structure=np.ones((3, 3)))
    sizes = [(label == n).sum() for n in range(1, count + 1)]
    for n, size in enumerate(sizes, 1):
        if size < max(least, share * max(sizes)):
            r.ramp[label == n] = r.layer[label == n] = ""


def cold(r):
    """A dead engine: the lit pixels of the live frame go dark."""
    lit = (r.layer == "glow") & (r.ramp != "")
    r.ramp[lit], r.level[lit], r.layer[lit] = "steel", 1, "hull"
    return r


def colours(mod):
    if hasattr(mod, "INK"):
        return mod.INK.colours
    if not hasattr(mod, "sky"):
        return FLEET
    names = {n for n, _ in FLEET}
    return FLEET + [c for c in mod.sky.COLOURS + [(f"{ramp} {i}", c) for ramp in ("chrome", "violet") for i, c in enumerate(palette.RAMPS[ramp])] if c[0] not in names]


def rimmed(mod, r):
    """The outline finished the way the craft's own squadron finishes it."""
    navy.tidy(r)
    if hasattr(mod, "INK"):
        mod.INK.edge(r)
    else:
        navy.lift_edges(r)
    return r


def title(name):
    known = {**LIGHT, **FAR}.get(name, {})
    if "title" in known:
        return known["title"]
    base, _, squadron = name.partition("_")
    return f"{base}_downed_{squadron}" if squadron else f"{base}_downed"


def source(name, cuts):
    mod = importlib.import_module(f"craft.{cuts.get('module', name)}")
    for key, value in cuts.get("set", {}).items():
        setattr(mod, key, value)
    return mod


def distant(mod, heading, scale):
    """The craft seen further down: the same model drawn smaller and without its lights."""
    r = forge.render(mod.model(), mod.SIZE, forge.spin(heading=heading) * scale, centre=mod.CENTRE)
    navy.tidy(r)
    whole_parts(r)
    return cold(r)


def piece(mod, whole, k, planes, pitch=0.0, embers=2):
    """One part of the craft at heading k, pixel for pixel the live frame where the frame shows it."""
    model = mod.model()
    for normal, reach in planes:
        model = clip(model, normal, reach)
    cut = forge.render(model, mod.SIZE, forge.spin(heading=k * 22.5, pitch=pitch), centre=mod.CENTRE)
    if pitch:
        rimmed(mod, cut)
        whole_parts(cut)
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
    cuts = LIGHT[name]
    mod = source(name, cuts)
    level = mod.frames()[:16]
    x, keel, waist = cuts["wing"], cuts["keel"], cuts["waist"]
    planes = {
        "clip_l": [((-1, 0, 0), x)], "clip_r": [((1, 0, 0), x)], "tip_l": [((1, 0, 0), -x)], "tip_r": [((-1, 0, 0), -x)],
        "port": [((1, 0, 0), keel)], "starboard": [((-1, 0, 0), keel)], "fore": [((0, 1, 0), waist)], "aft": [((0, -1, 0), -waist)],
    }
    out = []
    for part in PIECES:
        if part.startswith("ditch") and not cuts["ditch"]:
            continue
        for k in range(16):
            if part.startswith("ditch"):
                pitch, sea = cuts["ditch"][part == "ditch_b"]
                up = forge.spin(pitch=pitch).T @ np.array([0, 0, 1.0])
                out.append(piece(mod, level[k], k, [(-up, -sea)], pitch=pitch))
            else:
                out.append(piece(mod, level[k], k, planes[part], embers=1 if part.startswith("tip") else 2))
    for scale in cuts.get("far", ()):
        out += [distant(mod, k * 22.5, scale) for k in range(16)]
    return mod, out


def save(name, mod, frames, tags, slices=(), ms=80):
    stack = lambda keep: [np.where(np.isin(f.layer, ("glow",))[..., None] == keep, f.image(), 0).astype(np.uint8) for f in frames]
    aseio.write(ART / "enemies" / f"{title(name)}.aseprite", mod.SIZE, [("hull", stack(False)), ("glow", stack(True))], [ms] * len(frames), tags, slices, colours(mod))


def small(name):
    mod, frames = light(name)
    parts = [p for p in PIECES if LIGHT[name]["ditch"] or not p.startswith("ditch")] + list(SMALLER[:len(LIGHT[name].get("far", ()))])
    save(name, mod, frames, [(part, n * 16, n * 16 + 15) for n, part in enumerate(parts)])


def far(name):
    """A heavy that has no parts of its own, drawn twice further down for each way it flies."""
    cuts = FAR[name]
    mod = source(name, cuts)
    frames = [distant(mod, heading, scale) for heading in cuts["headings"] for scale in cuts["scales"]]
    count = len(cuts["scales"])
    save(name, mod, frames, [("far" if not n else f"far_{n}", n * count, n * count + count - 1) for n in range(len(cuts["headings"]))])


def spot(mod, x, y, z=5.0):
    """A place given in pixels of the level frame, as a point on the model that faces down the screen."""
    return (mod.CENTRE[0] - x, (mod.CENTRE[1] - y) / np.cos(forge.LEAN), z)


HEAVY = {
    "bomber": {"split": ((0, 1, 0), -1.5), "sink": ((0, 32), (0, -30)), "scorch": ((26, 34, 6), (17, 22, 5), (35, 24, 5)),
               "fires": {"fire_1": (-11.6, -11, 5), "fire_2": (11.6, -11, 5), "fire_3": (0, -18, 5.5), "fire_4": (0, -3, 7), "fire_5": (0, 13, 5)}},
    "carrier": {"split": ((1, 0, 0), 0), "sink": ((-36, 8), (36, 8)), "scorch": ((32, 30, 8), (14, 28, 6), (50, 26, 6)),
                "fires": {"fire_1": (-14.2, 10, 5), "fire_2": (14.2, 10, 5), "fire_3": (0, -2, 3), "fire_4": (-9.5, -18, 5), "fire_5": (9.5, -18, 5)}},
    "bomber_harbour": {"split": ((0, 1, 0), -1.5), "sink": ((0, 32), (0, -30)), "scorch": ((26, 34, 6), (15, 24, 5), (37, 26, 5)),
                       "spots": {"fire_1": (15, 23), "fire_2": (37, 23), "fire_3": (26, 41), "fire_4": (26, 28), "fire_5": (26, 11)}},
    "carrier_harbour": {"split": ((1, 0, 0), 0), "sink": None, "scorch": ((32, 30, 8), (13, 40, 7), (51, 14, 7)),
                        "spots": {"fire_1": (12, 41), "fire_2": (52, 41), "fire_3": (32, 30), "fire_4": (12, 13), "fire_5": (52, 13)}},
    "carrier_crown": {"split": ((1, 0, 0), 0), "sink": ((-36, 8), (36, 8)), "scorch": ((33, 32, 8), (14, 30, 6), (52, 28, 6)),
                      "spots": {"fire_1": (14, 30), "fire_2": (53, 30), "fire_3": (33, 34), "fire_4": (22, 14), "fire_5": (45, 14)}},
}
LISTS = ((11, 4), (22, 10), (-11, 4), (-22, 10))


def detailed(mod, r):
    if len(inspect.signature(mod.details).parameters) > 1:
        mod.details(r, 0)
    else:
        mod.details(r)
    return r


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
    return rimmed(mod, r)


def half(mod, whole, part):
    """One side of the broken craft, pixel for pixel the burnt frame: what was drawn by hand goes with the structure nearest to it."""
    cut = forge.render(part, mod.SIZE, forge.spin(heading=mod.HEADING), centre=mod.CENTRE)
    bare = forge.render(mod.model(), mod.SIZE, forge.spin(heading=mod.HEADING), centre=mod.CENTRE)
    _, (ny, nx) = ndimage.distance_transform_edt(bare.ramp == "", return_indices=True)
    gone = cut.ramp[ny, nx] == ""
    r = navy.clone(whole)
    r.ramp[gone] = r.layer[gone] = ""
    navy.trim(r)
    whole_parts(r, 12)
    torn(r, whole, 4)
    return r


def heavy(name):
    """A bomber or tender on its way down: two frames listing to each side, then each half whole and tipping in."""
    mod, cuts = importlib.import_module(f"craft.{name}"), HEAVY[name]
    frames, turns = [], []
    for n, (bank, pitch) in enumerate(LISTS):
        r = detailed(mod, posed(mod, mod.model(), bank, pitch))
        frames.append(burnt(mod, r, cuts["scorch"], n % 2))
        turns.append(forge.spin(heading=mod.HEADING, bank=bank, pitch=pitch))
    whole = burnt(mod, detailed(mod, mod.render()), cuts["scorch"], 2)
    normal, reach = cuts["split"]
    for n, side in enumerate((1, -1)):
        part = clip(mod.model(), np.array(normal) * side, reach * side)
        r = half(mod, whole, part)
        if cuts["sink"]:
            bank, pitch = cuts["sink"][n]
            frames += [r, cold(posed(mod, part, bank, pitch))]
            turns += [forge.spin(heading=mod.HEADING), forge.spin(heading=mod.HEADING, bank=bank, pitch=pitch)]
        else:
            low = navy.clone(r)
            for x, y, radius in cuts["scorch"]:
                navy.scorch(low, (x, y), radius + 3)
            frames += [r, low]
            turns += [forge.spin(heading=mod.HEADING)] * 2

    def at(point, turn):
        p = turn @ np.array(point, float)
        return int(np.floor(mod.CENTRE[0] + p[0])), int(np.floor(mod.CENTRE[1] + p[1] * np.cos(forge.LEAN) - p[2] * np.sin(forge.LEAN)))

    fires = cuts.get("fires") or {fire: spot(mod, *px) for fire, px in cuts["spots"].items()}
    slices = [(fire, [(k, *at(point, turn)) for k, turn in enumerate(turns)]) for fire, point in fires.items()]
    save(name, mod, frames, [("list_l", 0, 1), ("list_r", 2, 3), ("half_a", 4, 5), ("half_b", 6, 7)], slices, 120)
    return mod, frames


def jobs():
    return {**{title(name): (lambda name=name: small(name)) for name in LIGHT}, **{title(name): (lambda name=name: heavy(name)) for name in HEAVY},
            **{title(name): (lambda name=name: far(name)) for name in FAR}}
