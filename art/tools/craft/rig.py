"""The living parts of the player's aircraft. A part is moved on the model, or painted on the developed frame, and what then differs
from the airframe at rest is kept, one frame for each bank, so it lies on the sprite pixel for pixel. Where a moved part uncovers
the sky, the airframe is drawn without those pixels (`bare`) and the part at rest puts them back (`<name>_rest`)."""
import copy

import numpy as np
from PIL import Image, ImageDraw

from craft.airframe import BANKS, KEY, ORDER
from sculpt import FLEET, Palette, Pose, Sheet, develop, layers, rasterise, retouch
from sculpt.finish import colour

INKS = {**KEY, "F": "fire4", "H": "fire5", "W": "fire6", "S": "smoke1", "T": "smoke2"}


def posed(m, touch, pal):
    cloud = m.cloud()
    out = []
    for i, bank in enumerate(BANKS):
        f = develop(rasterise(m, Pose(roll=bank, swing=.6), cloud=cloud))
        retouch(f, pal, touch.get(i, ()), KEY)
        out.append(f)
    return out


def clone(f):
    g = copy.copy(f)
    for name in ("alpha", "part", "mat", "tone", "glow", "locked", "marked"):
        setattr(g, name, getattr(f, name).copy())
    g.touch = dict(f.touch)
    return g


def hinge(m, part, region, a, b, way, mats=None, angle=35):
    """Swing what lies behind the line a->b (drawn left to right) about that line, up for way 1 and down for -1, and show it in the lifted or
    the dropped colour so the surface reads at one pixel a strip."""
    p = m.part(part)
    behind = m.edge(a, b)
    flap = region & p.mask & (behind > 0)
    lift = np.where(flap, np.tan(np.radians(angle * way)) * behind, 0)
    p.top += lift
    p.bot += lift
    if mats:
        m.paint(flap, mats[way < 0], on=[part])


def ink(f, pal, x, y, key, glow=False):
    if 0 <= x < f.w and 0 <= y < f.h and f.alpha[y, x]:
        f.touch[(x, y)] = pal[INKS[key]]
        f.glow[y, x] = glow


def stamp(f, pal, at, rows, glow=False, anywhere=False):
    """Hand pixels with their upper left at the model point or pixel `at`; '.' leaves a pixel, upper case of a key is nothing special."""
    x0, y0 = f.pixel(at) if len(at) == 3 else at
    for dy, row in enumerate(rows):
        for dx, ch in enumerate(row):
            if ch == ".":
                continue
            x, y = x0 + dx, y0 + dy
            if anywhere and 0 <= x < f.w and 0 <= y < f.h:
                f.alpha[y, x] = True
            ink(f, pal, x, y, ch, glow)


def region(f, part, outline, under=False):
    """The pixels of one part that a plan outline on it covers in this frame."""
    m = f.model
    p = m.part(part)
    pts = np.array(outline, float)
    z = m.height_at(p, pts[:, 0], pts[:, 1], under)
    scr = f.project(np.column_stack([pts, z]))[:, :2] + [f.w / 2, f.h / 2]
    img = Image.new("1", (f.w * 4, f.h * 4), 0)
    ImageDraw.Draw(img).polygon([(x * 4 - .5, y * 4 - .5) for x, y in scr], fill=1)
    cover = np.array(img, np.uint8).reshape(f.h, 4, f.w, 4).sum((1, 3)) >= 8
    return cover & f.alpha & (f.part == m.parts.index(p))


def shade(f, part, outline, by):
    here = region(f, part, outline) & ~f.glow
    f.tone[here] = np.clip(f.tone[here] + by, 0, 5)
    for x, y in zip(*np.nonzero(here)[::-1]):
        f.touch.pop((x, y), None)


def head(at, dx, dy):
    """The pilot's helmet under the glass, a pixel to either side or back as he looks round."""
    return lambda f, i, pal: stamp(f, pal, (at[0] + dx, at[1] + dy, at[2]), ["sa", "aa"])


def glint(step):
    """A run of light down the canopy."""
    def paint(f, i, pal):
        ys, xs = np.nonzero(f.alpha & (f.part == f.model.parts.index(f.model.part("canopy"))))
        for x, y in zip(xs, ys):
            along = (x - xs.min()) + (y - ys.min()) - step * 3
            if along in (0, 1):
                ink(f, pal, x, y, "g" if along else "5")
    return paint


def pilot(at):
    """The states every aircraft has: the helmet looking ahead, to each side and back over each shoulder, and the canopy's glint."""
    looks = (("n", 0, 0), ("l", -1, 0), ("r", 1, 0), ("bl", -1, 1), ("br", 1, 1))
    return [(f"head.{name}", None, head(at, dx, dy)) for name, dx, dy in looks] + [(f"glint.{k}", None, glint(k)) for k in range(4)]


SPARKS = [["W"], [".W", "WF"], ["F.W", ".Y."]]


def sparks(at):
    """Three beats of a short circuit in the open wound."""
    return [(f"spark.{k}", None, (lambda k: lambda f, i, pal: stamp(f, pal, (at[0] + k, at[1] + k * .8, at[2]), SPARKS[k], glow=True))(k)) for k in range(3)]


def hot(marks, part):
    """The rims of the pipes take the colour of the fire."""
    def paint(f, i, pal):
        for name in ("nozzle_l", "nozzle_r"):
            x, y = f.pixel(marks[name])
            for dx in (-2, -1, 0, 1, 2):
                row = next((y - up for up in (1, 2) if of(f, part)[y - up, x + dx]), None)
                if row is not None:
                    ink(f, pal, x + dx, row, "Y" if abs(dx) == 2 else "F", glow=True)
    return paint


def scars(m):
    """What a hit leaves: soot, grime on the dark paint, a hole and the rib seen through it."""
    m.material("soot", "ivory", lo=1, hi=2, bias=-.55)
    m.material("grime", "slate", lo=0, hi=1, bias=-.6)
    m.material("hole", "steel", hi=1, lo=0, bias=-.4)
    m.material("rib", "steel", flat=3)


def surfaces(m):
    """A control surface is shown in a flat colour of its own, light when it is up and dark when it is down, so it reads at one pixel a strip."""
    m.material("lifted", "slate", flat=4, keep=True)
    m.material("dropped", "slate", flat=1)
    m.material("raised", "ivory", flat=5, keep=True)
    m.material("lowered", "ivory", flat=1)


def of(f, part):
    return f.alpha & (f.part == f.model.parts.index(f.model.part(part)))


def split(f, pal):
    full = colour(f, pal)
    lit = np.where((f.alpha & ~f.glow)[..., None], full, 0).astype(np.uint8)
    glow = np.where((f.alpha & f.glow)[..., None], full, 0).astype(np.uint8)
    return lit, glow


def sheet(name, sculpt, touch, states):
    """states: (tag, options for sculpt or None, painter(frame, bank index, palette) or None). A tag is `group.state`, one frame per bank;
    the states of a group are never shown together, and `group` alone is that group at rest where it has pixels to give back."""
    pal = Palette(*FLEET)
    rest = posed(sculpt(), touch, pal)
    still = [split(f, pal) for f in rest]
    made, gone, owner = [], {}, [np.full(f.alpha.shape, "", object) for f in rest]
    for tag, options, paint in states:
        group = tag.split(".")[0]
        frames = posed(sculpt(**options), touch, pal) if options else [clone(f) for f in rest]
        cells = []
        for i, f in enumerate(frames):
            if paint:
                paint(f, i, pal)
            lit, glow = split(f, pal)
            new = f.alpha & (((lit + glow) != (still[i][0] + still[i][1])).any(-1) | (f.glow != rest[i].glow))
            cut = rest[i].alpha & ~f.alpha
            clash = set(owner[i][cut]) - {"", group}
            assert not clash, f"{name}: {tag} uncovers pixels that {clash} also uncovers in bank {i}"
            owner[i][cut] = group
            gone.setdefault(group, [np.zeros(f.alpha.shape, bool) for f in rest])[i] |= cut
            cells.append((lit, glow, new, cut))
        made.append((tag, group, cells))
    bare = [np.any([cuts[i] for cuts in gone.values()], 0) for i in range(len(rest))]
    s = Sheet("aircraft", f"{name}_parts", rest[0].w, rest[0].h, pal)
    for i, f in enumerate(rest):
        s.frame({n: np.where(bare[i][..., None], 0, image).astype(np.uint8) for n, image in layers(f, pal, ORDER).items()}, 80)
    s.tag("bare", 0, len(BANKS) - 1)

    def strip(tag, cells):
        first = len(s.frames)
        for lit, glow in cells:
            s.frame({"parts": lit, "glow": glow}, 80)
        s.tag(tag, first, len(s.frames) - 1)

    keep = lambda on, image: np.where(on[..., None], image, 0).astype(np.uint8)
    for group, cuts in gone.items():
        if any(c.any() for c in cuts):
            strip(group, [(keep(c, still[i][0]), keep(c, still[i][1])) for i, c in enumerate(cuts)])
    for tag, group, cells in made:
        shown = []
        for i, (lit, glow, new, cut) in enumerate(cells):
            back = gone[group][i] & ~cut
            shown.append((keep(new, lit) + keep(back & ~new, still[i][0]), keep(new, glow) + keep(back & ~new, still[i][1])))
        strip(tag, shown)
    return s
