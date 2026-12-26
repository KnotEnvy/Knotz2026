"""THE CROWN, the ring fortress over the maelstrom: an iron band carrying bone towers that grow toward the player, and inside it a second ring set low, an eye that looks down."""
import numpy as np

from craft import cracks
from sculpt import Model, Palette, Pose, Sheet, colour, develop, layers, rasterise, retouch
from sculpt.canvas import blank

W, H = 157, 193
PALETTE = ("fleet", "sector3", "squadrons", "bullets")
ORDER = ("hull", "markings", "finish", "glow")
BAND_IN, BAND_OUT, FOOT = 42.0, 58.0, 55.0
EYE = (0, 12)
IRIS_IN, IRIS_OUT = 17.0, 31.0
JEWELS = {"jewel_l": (-30, 12), "jewel_r": (30, 12)}
BROW = (0, 36)
TOWERS = {0: (39, 13), 36: (31, 12.5), -36: (31, 12.5), 72: (25, 12), -72: (25, 12), 108: (20, 11.5), -108: (20, 11.5), 144: (16, 11), -144: (16, 11), 180: (14, 10.5)}
LANCERS = (-36, 36)
STYLE = {0: "keep", 36: "lancer", -36: "lancer", 72: "plated", -72: "drum", 108: "battery", -108: "ruin", 144: "plated", -144: "drum", 180: "gate"}
GEMS = (18, -18, 126, -126, 162, -162)
STAIRS = (54, -54)
GATES = {"gate_e": 90, "gate_w": -90}
KEY = {**{str(i): f"iron{i}" for i in range(6)}, **{c: f"ashlar{i}" for i, c in enumerate("abcdef")}, **{c: f"lamp{i}" for i, c in enumerate("VWXY")},
       **{c: f"smoke{i}" for i, c in enumerate("qwert")}}
TOUCH = {0: [], 1: [], 2: []}


def at(deg, r):
    a = np.radians(deg)
    return r * np.sin(a), r * np.cos(a)


def name_of(deg):
    return f"tower_{deg % 360}"


BREACH = [at(114, 44.5), at(120, 49), at(117, 53.5), at(124, 53), at(130, 54), at(134, 50.5), at(131, 45), at(124, 46.5), at(119, 44)]
BITE = [at(119, 60), at(121, 55), at(125, 56.5), at(128, 52.5), at(131, 56), at(133, 60)]
SPLIT = [at(-88, 60), at(-86, 55), at(-90.5, 51), at(-87, 47), at(-91, 44), at(-89, 40), at(-93.5, 40), at(-95.5, 44.5), at(-92, 47.5), at(-95.5, 51.5), at(-91.5, 55.5), at(-93.5, 60)]
SCAR = [(-30, 4), (-25, -3), (-19, -1), (-16, 5), (-18, 12), (-24, 17), (-30, 13)]
WOUNDS = {
    1: dict(
        gone=[name_of(144), "strut_r", "strut_r_cap", "gem_126"],
        torn=[("band", BITE)],
        holes=[("band", BREACH, 3.4)],
        burnt=[("band", [at(110, 41), at(110, 59), at(137, 59), at(137, 41)])],
        ribs=[[at(d, 45.5), at(d, 53.5)] for d in (118, 123, 128)],
        wires=[[at(119, 47), at(123, 49.5), at(127, 47.5)]]),
    2: dict(
        gone=[name_of(-108)],
        torn=[("band gate_w", SPLIT)],
        holes=[("iris", SCAR, 2.6)],
        burnt=[("band", [at(-76, 41), at(-76, 59), at(-120, 59), at(-120, 41)]), ("iris", [(-32, 2), (-27, -6), (-18, -4), (-13, 4), (-15, 14), (-22, 20), (-31, 17)])],
        ribs=[[(-28, 3), (-19, 4)], [(-28.5, 9), (-18, 9.5)], [(-27, 14.5), (-20, 14)]],
        wires=[[(-24, 1), (-22.5, 6), (-25, 11)]]),
}
SMOKE = {1: {"smoke_1": at(123, 50), "smoke_2": at(144, 57)}, 2: {"smoke_3": at(-90, 50), "smoke_4": (-23, 8), "smoke_5": at(-108, 55)}}


def materials(m):
    m.material("plate", "iron", bias=-.75, hi=2)
    m.material("wall", "iron", bias=-.5, hi=3)
    m.material("edge", "iron", bias=.25, lo=4, keep=True)
    m.material("bone", "ashlar", bias=.42, lo=2)
    m.material("old", "ashlar", bias=.08, lo=1, hi=4)
    m.material("inlay", "ashlar", flat=5, keep=True)
    m.material("deck", "iron", bias=-.9, hi=1)
    m.material("void", "iron", flat=0)
    m.material("pit", "basalt", flat=0)
    m.material("gut", "iron", bias=-.6, hi=1)
    m.material("scorch", "smoke", bias=-.6, hi=2)
    m.material("rib", "ashlar", flat=3)
    m.material("wire", "lamp", flat=1)
    m.material("seam", "lamp", flat=0)
    m.material("slit", "lamp", flat=1)
    m.material("roof", "iron", bias=-.2, lo=1, hi=3)
    m.material("mortar", "ashlar", flat=1)
    m.material("window", "lamp", flat=2, keep=True)


def disc(m, x, y, r):
    return (m.X - x) ** 2 + (m.Y - y) ** 2 < r * r


def gon(x, y, r, n=8, turn=.5):
    return [(x + r * np.sin((k + turn) * 2 * np.pi / n), y - r * np.cos((k + turn) * 2 * np.pi / n)) for k in range(n)]


def place(base, deg, along, side):
    ux, uy = at(deg, 1)
    return base[0] + ux * along + uy * side, base[1] + uy * along - ux * side


def spire(m, name, base, deg, length, half, style="lancer"):
    """A tower seen from over the ring's centre, thrown outward by its height. No two kinds are the same age: the keep in three galleried stages, the lance towers banded in iron, stone drums under slate roofs, plated towers from the repair, a gun battery with a flat top, a ruin, and the gatehouse at the back."""
    ux, uy = at(deg, 1)
    bx, by = base
    along = (m.X - bx) * ux + (m.Y - by) * uy
    side = (m.X - bx) * uy - (m.Y - by) * ux
    off = np.abs(side)
    step = 4.4
    run = np.clip((along - step) / (length - step), 0, 1)
    stone = style in ("keep", "drum", "ruin", "gate")
    spot = lambda r, k: place(base, deg, step + (length - step) * r, k)
    lit = lambda r, k: m.dot(*spot(r, k), on=name, mat="window", tone=2, glow=True)
    stud = lambda r, k: m.dot(*spot(r, k), on=name, mat="edge", tone=4)
    port = lambda r, k: m.dot(*spot(r, k), on=name, mat="void", tone=0)
    foot_w = half + 1.4

    if style == "gate":
        end = length - 3.0
        mask = (along > -3.5) & (along < end) & (off < half * .92)
        tower = [(end - 1.2, sgn * half * .6) for sgn in (-1, 1)]
        tips = np.zeros(mask.shape, bool)
        for ta, ts in tower:
            mask |= (along - ta) ** 2 + (off - abs(ts)) ** 2 < 4.2 ** 2
            tips |= (along > ta + 1.5) & (along < ta + 8.5) & (np.abs(off - abs(ts)) < 3.6 * (1 - (along - ta - 1.5) / 7.0))
        mask |= tips
        ridge = np.clip(1 - off / (half * .92), 0, 1)
        top = 10.6 + 1.2 * ridge + np.zeros_like(along)
        turret = np.zeros(mask.shape, bool)
        for ta, ts in tower:
            turret |= (along - ta) ** 2 + (off - abs(ts)) ** 2 < 4.2 ** 2
        top = np.where(turret, 13.4 + 1.6 * np.clip(1 - np.hypot(along - (end - 1.2), off - half * .6) / 4.2, 0, 1), top)
        top = np.where(tips & ~turret, 15.0 + .4 * (along - end), top)
        m.add(name, mask, top, 6.0, mat="old", layer="hull", weight=1.3)
        m.paint(tips & ~turret, "bone", on=[name])
        m.paint(tips & (along > end + 5.4), "inlay", on=[name])
        m.paint(mask & ~turret & ~tips & (off > 2.6) & (along > -1.5) & (along < end - 4.5), "roof", on=[name])
        m.paint(mask & ~tips & (off < 2.2) & (along > -1.0), "void", on=[name])
        m.paint(mask & ~tips & (off < 2.2) & (along > end - 2.2), "seam", on=[name])
        m.paint(turret & (np.hypot(along - (end - 1.2), off - half * .6) < 2.0), "roof", on=[name])
        m.paint(mask & ~turret & (along < -2.2), "edge", on=[name])
        for sgn in (-1, 1):
            m.dot(*place(base, deg, 1.6, sgn * 5.0), on=name, mat="window", tone=2, glow=True)
        return

    if style == "keep":
        stage = np.minimum(np.floor(run * 3), 2)
        frac = run * 3 - stage
        gallery = (frac < .17) & (stage > 0)
        shaft = half * (.86 - .2 * stage) * (1 - run) ** .7 + np.where(gallery, 1.2, 0)
        rise = 11.4 + 5.0 * run + np.where(gallery, .8, 0)
    elif style == "lancer":
        stage = np.minimum(np.floor(run * 3), 2)
        frac = run * 3 - stage
        gallery = (frac < .2) & (stage > 0)
        shaft = half * (.86 - .2 * stage) * (1 - run) ** .7 + np.where(gallery, 1.0, 0)
        rise = 11.4 + 5.0 * run + np.where(gallery, .8, 0)
    elif style == "drum":
        gallery = (run > .42) & (run < .5)
        cone = run >= .5
        shaft = np.where(cone, half * .72 * np.clip(1 - (run - .5) / .5, 0, 1) ** .95, half * .74 * (1 - run * .15) + np.where(gallery, 1.3, 0))
        rise = np.where(cone, 14.0 + 3.0 * run, 11.4 + 2.4 * run + np.where(gallery, .9, 0))
    elif style == "plated":
        stage = np.minimum(np.floor(run * 3), 2)
        frac = run * 3 - stage
        gallery = frac < .14
        shaft = half * .8 * (1 - run * .95) + np.where(gallery, .9, 0)
        rise = 11.2 + 4.4 * run + np.where(gallery, .7, 0)
    elif style == "battery":
        gallery = (run > .5) & (run < .6)
        cone = run >= .6
        shaft = np.where(cone, half * .6 * np.clip(1 - (run - .6) / .4, 0, 1), half * .76 * (1 - run * .12) + np.where(gallery, 1.6, 0))
        rise = np.where(cone, 14.0 + 3.0 * run, 11.6 + 1.6 * run + np.where(gallery, 1.0, 0))
    else:
        gallery = np.zeros(along.shape, bool)
        shaft = half * .78 * (1 - run * .22)
        rise = 11.4 + 2.2 * run

    reach = length
    width = np.where(along < step, foot_w, shaft)
    mask = (along > -3.5) & (along < reach) & (off < np.maximum(width, .01))
    if style == "ruin":
        jag = .6 + .09 * np.sin(side * 1.9 + 1.1) + .05 * np.sin(side * 4.3)
        mask &= (along < step) | (run < jag)
    ridge = np.clip(1 - off / np.maximum(width, .4), 0, 1)
    round_ = np.sqrt(np.clip(1 - (1 - ridge) ** 2, 0, 1))
    foot = mask & (along < step)
    body = 3.6 * ridge if style in ("keep", "lancer", "plated") else np.where(run >= .5, 4.4 * ridge, 4.2 * round_) if style == "drum" else np.where(run >= .6, 4.0 * ridge, 4.2 * round_) if style == "battery" else 4.2 * round_
    top = np.where(along < step, 9.8 + 1.0 * ridge, rise + body)
    m.add(name, mask, top, 6.0, mat="wall" if style in ("plated", "battery") else "old" if style in ("drum", "ruin") else "bone", layer="hull", weight=1.3)
    m.paint(foot, "old" if stone else "wall", on=[name])
    m.paint(foot & (along < step - 1.2) & ~np.asarray(stone), "plate", on=[name])
    m.paint(foot & (off < half - 3.4) & (np.abs(along - .6) < .9), "deck", on=[name])
    m.paint(foot & (along > step - 1.2), "bone" if stone else "edge", on=[name])
    shaft_part = mask & ~foot

    if style == "keep":
        m.paint(shaft_part & gallery, "wall", on=[name])
        m.paint(shaft_part & gallery & (frac < .06), "edge", on=[name])
        m.paint(shaft_part & (stage == 0) & (run < .05), "old", on=[name])
        m.paint(mask & (along > length - 2.4), "inlay", on=[name])
        m.line([spot(.05, -half * .62), spot(.14, -half * .2), spot(.22, half * .12), spot(.3, half * .4)], on=name, tone=-1)
        m.line([spot(.42, half * .34), spot(.5, half * .08), spot(.6, -half * .22)], on=name, tone=-1)
        for r, k in ((.12, half * .42), (.2, half * .34), (.26, -half * .4), (.47, -half * .22), (.55, half * .16), (.8, 0)):
            lit(r, k)
        for r in (1 / 3 + .03, 2 / 3 + .03):
            for k in (-.5, 0, .5):
                port(r, k * half * (.6 if r < .5 else .36))
    elif style == "lancer":
        m.paint(shaft_part & gallery, "wall", on=[name])
        m.paint(shaft_part & (stage == 0) & ~gallery & (run < .1), "old", on=[name])
        m.paint(shaft_part & (off < .8) & (stage == 1) & ~gallery & (frac > .35) & (frac < .85), "slit", on=[name])
        m.paint(mask & (along > length - 2.4), "inlay", on=[name])
    elif style == "drum":
        m.paint(shaft_part & gallery, "wall", on=[name])
        m.paint(shaft_part & gallery & (run < .45), "edge", on=[name])
        m.paint(shaft_part & cone, "bone", on=[name])
        m.paint(mask & (along > length - 1.8), "inlay", on=[name])
        for r in (.14, .28):
            m.line([spot(r, -half), spot(r, half)], on=name, tone=-1)
        lit(.2, half * .3)
        lit(.34, -half * .28)
    elif style == "plated":
        m.paint(shaft_part & gallery, "edge", on=[name])
        m.paint(shaft_part & ~gallery & (stage == 1), "plate", on=[name])
        m.paint(shaft_part & (run > .76), "bone", on=[name])
        m.paint(mask & (along > length - 2.0), "inlay", on=[name])
        for r in (.1, .22, .45, .58):
            for sgn in (-1, 1):
                stud(r, sgn * half * .8 * (1 - r) ** .62 * .62)
        lit(.28, 0)
    elif style == "battery":
        m.paint(shaft_part & gallery, "edge", on=[name])
        m.paint(shaft_part & gallery & (run > .53), "plate", on=[name])
        m.paint(shaft_part & (run > .2) & (run < .28), "plate", on=[name])
        m.paint(shaft_part & (run > .82), "bone", on=[name])
        m.paint(mask & (along > length - 1.8), "inlay", on=[name])
        for k in (-.55, 0, .55):
            port(.56, k * half * .76)
        for sgn in (-1, 1):
            stud(.1, sgn * half * .5)
            stud(.38, sgn * half * .5)
        lit(.7, 0)
    else:
        m.paint(shaft_part & (run > jag - .16), "gut", on=[name])
        m.paint(shaft_part & (run > jag - .2) & (run <= jag - .16), "bone", on=[name])
        for r in (.14, .3):
            m.line([spot(r, -half), spot(r, half)], on=name, tone=-1)
        m.line([spot(.05, half * .3), spot(.2, half * .1), spot(.36, half * .36)], on=name, tone=-2)


def sculpt(phase=0, lancers=False):
    m = Model(W, H, density=8, solid=False)
    materials(m)
    X, Y = m.X, m.Y
    R = np.hypot(X, Y)
    A = np.degrees(np.arctan2(X, Y))
    old = X < 0
    arc = lambda deg: np.abs((A - deg + 180) % 360 - 180)

    merlon = ((A + 180) % 12) < 7.4
    fallen = old & ((arc(-126) < 9) | (arc(-63) < 4) | (arc(-157) < 3))
    band = (R < np.where(merlon & ~fallen, BAND_OUT, BAND_OUT - 1.7)) & (R > BAND_IN)
    ring = m.add("band", band, 6.0 + m.bevel(band, 2.4, 2.6), 1.0, mat="plate", layer="hull")
    parapet = band & (R > 54.4)
    walk = band & (R > 50.6) & (R <= 54.4)
    course = band & (R <= 50.6)
    ring.top[parapet] += 1.8
    ring.top[parapet & merlon] += 1.6
    ring.top[walk] -= 1.4
    m.paint(parapet & ~old, "wall", on=["band"])
    m.paint(parapet & ~old & merlon & (R > 56.6), "edge", on=["band"])
    m.paint(parapet & old, "old", on=["band"])
    m.paint(parapet & old & merlon & ~fallen & (R > 56.2), "bone", on=["band"])
    m.paint(parapet & ~merlon, "deck", on=["band"])
    m.paint(walk, "deck", on=["band"])
    m.paint(course & ~old & (R > 44.0) & (R < 46.6) & (((A + 186) // 12) % 2 == 0), "wall", on=["band"])
    m.paint(course & ~old & (np.abs(R - 48.6) < .75), "inlay", on=["band"])
    m.paint(course & ~old & (R < 43.4), "edge", on=["band"])
    m.paint(course & old, "old", on=["band"])
    m.paint(course & old & (R < 43.5), "bone", on=["band"])
    m.paint(course & old & (np.abs(R - 47.2) < .4), "mortar", on=["band"])
    inner_block, outer_block = np.floor((-A) / 9), np.floor((-A - 4.5) / 9)
    for ring_no, block, r0, r1 in ((0, inner_block, 43.5, 46.8), (1, outer_block, 47.6, 50.6)):
        here = course & old & (R >= r0) & (R < r1)
        for k in ((3, 8, 14), (4, 13, 17))[ring_no]:
            m.paint(here & (block == k), "plate", on=["band"])
        for k in ((6, 11), (9, 15))[ring_no]:
            m.paint(here & (block == k), "bone", on=["band"])
    for k in range(1, 20):
        m.line([at(-k * 9, 43.6), at(-k * 9, 46.8)], on="band", tone=-2)
        m.line([at(-k * 9 - 4.5, 47.6), at(-k * 9 - 4.5, 50.4)], on="band", tone=-2)
    for k in range(15):
        m.line([at(k * 12 + 6, 43.8), at(k * 12 + 6, 47.0)], on="band", tone=-2)
        m.dot(*at(k * 12 + 12, 49.9), on="band", mat="edge", tone=4)
    for deg in STAIRS:
        across = arc(deg) * R * np.pi / 180
        flight = course & (across < 1.9) & (R > 43.6)
        steps = np.floor(R - 43.6).astype(int) % 2 == 0
        m.paint(flight, "inlay" if deg < 0 else "edge", on=["band"])
        m.paint(flight & steps, "mortar" if deg < 0 else "plate", on=["band"])
        m.paint(course & (across >= 1.9) & (across < 2.7) & (R > 43.6), "deck", on=["band"])
    for deg in GEMS:
        gx, gy = at(deg, 48.6)
        bezel = disc(m, gx, gy, 3.5)
        m.add(f"gem_{deg % 360}", bezel, 10.4 + m.bevel(bezel, 1.0, 1.4), 6.0, mat="bone", layer="hull")
        m.paint(bezel & ~disc(m, gx, gy, 2.7), "old", on=[f"gem_{deg % 360}"])
        m.paint(disc(m, gx, gy, 1.5), "void", on=[f"gem_{deg % 360}"])
    for name, deg in GATES.items():
        house = (arc(deg) < 8.5) & (R > BAND_IN - 2.2) & (R < BAND_OUT + 1.4)
        stone = deg < 0
        m.add(name, house, 10.8 + m.bevel(house, 1.6, 1.8), 1.0, mat="old" if stone else "wall", layer="hull", weight=1.2)
        across = arc(deg) * R * np.pi / 180
        m.paint(house & (across > 5.6), "bone" if stone else "edge", on=[name])
        m.paint(house & (across > 2.4) & (across <= 5.6) & (R > 44) & (R < 56), "roof", on=[name])
        m.paint(house & (across < 1.9), "void", on=[name])
        m.paint(house & (across < 1.9) & ((R > BAND_OUT - .4) | (R < BAND_IN - .6)), "seam", on=[name])
        for sgn in (-1, 1):
            m.dot(*at(deg + sgn * 5.2, 52.2), on=name, mat="window", tone=2, glow=True)
            m.dot(*at(deg + sgn * 5.6, 46.2), on=name, mat="window", tone=2, glow=True)
    for k, deg in enumerate((-16, -31, -72, -104, -152, -167)):
        across = arc(deg) * R * np.pi / 180
        butt = (across < 2.4) & (R > BAND_IN - 3.6) & (R <= BAND_IN + .6)
        m.add(f"buttress_{k}", butt, 9.4 - (BAND_IN - R) * 1.1, 1.0, mat="bone", layer="hull")
    for k, (deg, wide) in enumerate(((22, 9), (66, 7), (156, 8))):
        bastion = (arc(deg) < wide) & (R > BAND_IN - 3.0) & (R <= BAND_IN + .6)
        m.add(f"bastion_{k}", bastion, 8.8 + m.bevel(bastion, 1.0, 1.0), 1.0, mat="wall", layer="hull")
        m.paint(bastion & (R < BAND_IN - 2.0), "edge", on=[f"bastion_{k}"])
        for off in (-wide * .5, 0, wide * .5):
            m.dot(*at(deg + off, BAND_IN - .9), on=f"bastion_{k}", mat="void", tone=0)
    for block, r0, r1 in ((6, 43.6, 46.8), (7, 43.6, 46.8), (7, 47.4, 50.4)):
        m.paint(course & ~old & (np.floor(A / 9) == block) & (R >= r0) & (R < r1), "old", on=["band"])
    well = disc(m, *EYE, IRIS_IN + .5)
    m.add("well", well, 3.0, 1.0, mat="void", layer="hull")

    for side, name in ((-1, "strut_l"), (1, "strut_r")):
        a, b = (side * 19, -12), (side * 34, -28)
        n = np.hypot(b[0] - a[0], b[1] - a[1])
        nx, ny = (b[1] - a[1]) / n, -(b[0] - a[0]) / n
        bar = m.poly([(a[0] + nx * 4.2, a[1] + ny * 4.2), (b[0] + nx * 4.2, b[1] + ny * 4.2), (b[0] - nx * 4.2, b[1] - ny * 4.2), (a[0] - nx * 4.2, a[1] - ny * 4.2)])
        t = np.clip(((X - a[0]) * (b[0] - a[0]) + (Y - a[1]) * (b[1] - a[1])) / (n * n), 0, 1)
        off = np.abs((X - a[0]) * nx + (Y - a[1]) * ny)
        m.add(name, bar, 8.6 + 3.6 * np.sin(t * np.pi) + 1.6 * np.clip(1 - off / 4.2, 0, 1), 6.0, mat="old" if side < 0 else "wall", layer="hull")
        if side < 0:
            m.paint(bar & (off < 1.2), "bone", on=[name])
            m.paint(bar & (off > 3.3), "mortar", on=[name])
            for k in (.2, .38, .62, .8):
                px, py = a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k
                m.line([(px + nx * 4, py + ny * 4), (px - nx * 4, py - ny * 4)], on=name, tone=-2)
        else:
            m.paint(bar & (off < 1.0), "inlay", on=[name])
            m.paint(bar & (off > 3.2), "edge", on=[name])
            for k in (.18, .34, .66, .82):
                m.dot(a[0] + (b[0] - a[0]) * k + nx * 2.2, a[1] + (b[1] - a[1]) * k + ny * 2.2, on=name, mat="edge", tone=4)
        cx, cy = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        cap = disc(m, cx, cy, 5.2)
        m.add(name + "_cap", cap, 13.4 + m.bevel(cap, 1.2, 1.4), 6.0, mat="bone", layer="hull")
        m.paint(cap & ~disc(m, cx, cy, 4.0), "old", on=[name + "_cap"])
        m.paint(disc(m, cx, cy, 1.6), "void", on=[name + "_cap"])
        clamp = m.rect(min(side * 27, side * 43.5), 6.5, max(side * 27, side * 43.5), 17.5)
        m.add(f"clamp_{'l' if side < 0 else 'r'}", clamp, 9.2 + m.bevel(clamp, 1.2, 1.4), 6.0, mat="wall", layer="hull")
        m.paint(clamp & (np.abs(Y - 12) > 4.2), "edge", on=[f"clamp_{'l' if side < 0 else 'r'}"])
        m.paint(clamp & (np.abs(Y - 12) < 1.4), "deck", on=[f"clamp_{'l' if side < 0 else 'r'}"])

    iris = disc(m, *EYE, IRIS_OUT) & ~disc(m, *EYE, IRIS_IN - 2.2)
    lid = m.add("iris", iris, 10.0 + m.bevel(iris, 2.4, 2.6), 1.0, mat="bone", layer="hull", weight=1.2)
    d = np.hypot(X - EYE[0], Y - EYE[1])
    lid.top[d < IRIS_IN] = 5.0
    m.paint(iris & (d < IRIS_IN), "void", on=["iris"])
    m.paint(iris & (d >= IRIS_IN) & (d < IRIS_IN + 2.6), "wall", on=["iris"])
    m.paint(iris & (np.abs(d - IRIS_IN - 3.3) < .7), "edge", on=["iris"])
    m.paint(iris & (d > IRIS_OUT - 2.4), "wall", on=["iris"])
    m.paint(iris & (d > IRIS_OUT - .9), "edge", on=["iris"])
    for k in range(12):
        ax, ay = at(k * 30 + 4, 21.2)
        bx, by = at(k * 30 + 30, 28.2)
        m.line([(EYE[0] + ax, EYE[1] + ay), (EYE[0] + bx, EYE[1] + by)], on="iris", tone=-2)
    for k in range(8):
        hx, hy = at(k * 45 + 22.5, IRIS_OUT - 1.6)
        m.dot(EYE[0] + hx, EYE[1] + hy, on="iris", mat="inlay", tone=4)
    for name, (x, y) in JEWELS.items():
        seat = disc(m, x, y, 7.6)
        m.add(name, seat, 12.6 + m.bevel(seat, 1.0, 1.2), 6.0, mat="wall", layer="hull")
        m.paint(disc(m, x, y, 5.2), "void", on=[name])
        m.paint(seat & ~disc(m, x, y, 6.6), "edge", on=[name])
    seat = disc(m, *BROW, 5.8)
    m.add("brow", seat, 12.8 + m.bevel(seat, 1.0, 1.2), 6.0, mat="wall", layer="hull")
    m.paint(disc(m, *BROW, 3.4), "void", on=["brow"])
    m.paint(seat & ~disc(m, *BROW, 4.8), "edge", on=["brow"])

    for deg, (length, half) in TOWERS.items():
        foot = at(deg, FOOT)
        if deg in LANCERS and not lancers:
            ux, uy = at(deg, 1)
            along = (X - foot[0]) * ux + (Y - foot[1]) * uy
            off = np.abs((X - foot[0]) * uy - (Y - foot[1]) * ux)
            pad = (along > -3.5) & (along < 4.4) & (off < half + 1.4)
            m.add(f"socket_{deg % 360}", pad, 9.8, 6.0, mat="wall", layer="hull")
            m.paint(pad & (off < half - 2.2) & (along > -1.6) & (along < 3.0), "void", on=[f"socket_{deg % 360}"])
            m.paint(pad & (along > 3.2), "edge", on=[f"socket_{deg % 360}"])
            m.paint(pad & (off < half - 2.2) & (np.abs(along - 3.0) < .6), "seam", on=[f"socket_{deg % 360}"])
            continue
        spire(m, name_of(deg), foot, deg, length, half, STYLE[deg])

    for level in range(1, phase + 1):
        wreck(m, level)
    if phase >= 1:
        stump(m, 144)
    if phase >= 2:
        stump(m, -108)
    return m


def stump(m, deg):
    length, half = TOWERS[deg]
    foot = at(deg, FOOT)
    ux, uy = at(deg, 1)
    px, py = at(deg + 90, 1)
    shape = [(foot[0] + px * a * half + ux * b, foot[1] + py * a * half + uy * b) for a, b in ((-1, -2.5), (-1, 3.2), (-.6, 5.4), (-.3, 3.4), (.1, 6.6), (.45, 4.0), (.7, 5.6), (1, 2.4), (1, -2.5))]
    mask = m.poly(shape)
    m.add(f"stump_{deg % 360}", mask, 9.4 + 1.4 * np.sin(m.X * 2.3) * np.sin(m.Y * 1.9), 6.0, mat="wall", layer="hull")
    along = (m.X - foot[0]) * ux + (m.Y - foot[1]) * uy
    m.paint(mask & (along > 2.6), "old", on=[f"stump_{deg % 360}"])
    m.paint(mask & (along > 2.0) & (along <= 2.6), "scorch", on=[f"stump_{deg % 360}"])


def wreck(m, level):
    """One phase of damage: towers and struts shot away, the band opened to its ribs or split right through, burnt around."""
    w = WOUNDS[level]
    for names, shape in w["burnt"]:
        m.paint(m.poly(shape), "scorch", on=names.split())
    for name in w["gone"]:
        m.part(name).mask[:] = False
    for names, shape in w["torn"]:
        gone = m.poly(shape)
        for name in names.split():
            m.part(name).mask &= ~gone
    for names, shape, depth in w["holes"]:
        hole = m.poly(shape)
        for name in names.split():
            part = m.part(name)
            here = hole & part.mask
            part.top[here] = np.maximum(part.top[here] - depth, part.bot[here] + .2)
            part.paints.append((hole, "gut"))
            for line in w["ribs"]:
                m.line([(x + 1, y + 1) for x, y in line], on=name, mat="void", tone=0)
            for line in w["ribs"]:
                m.line(line, on=name, mat="rib", tone=3)
            for line in w["wires"]:
                m.line(line, on=name, mat="wire", tone=1)


def frames(only=None, lancers=False):
    pal = Palette(*PALETTE)
    out = []
    for phase in (0, 1, 2) if only is None else (only,):
        f = develop(rasterise(sculpt(phase, lancers), Pose()), reach=16)
        retouch(f, pal, TOUCH[phase], KEY)
        out.append(f)
    return pal, out


def pixel(x, y):
    return int(np.floor(x + W / 2)), int(np.floor(y + H / 2))


def area(m, shape):
    return m.poly(shape).reshape(m.h, m.d, m.w, m.d).mean((1, 3)) > .5


def glow(pal, lit):
    """What shines by its own light on the hull: the empty sockets of the lance towers, and what each wound lets out."""
    s = Sheet("bosses", "crown_glow", W, H, pal)
    lamp, orchid = pal.ramp("lamp"), pal.ramp("orchid")
    yy, xx = np.mgrid[0:H, 0:W]
    for phase, f in enumerate(lit):
        m = f.model
        gut = f.alpha & (f.mat == f.names.index("gut")) if "gut" in f.names else np.zeros((H, W), bool)
        first = len(s.frames)
        for k in range(4):
            img = blank(W, H)
            if phase >= 1:
                breach = gut & area(m, BREACH)
                img[breach & ((xx * 3 + yy * 5 + k * 4) % 11 < 2)] = (*lamp[1], 255)
                img[breach & ((xx * 5 + yy * 3 + k * 3) % 17 == 0)] = (*lamp[3], 255)
            if phase >= 2:
                split = area(m, SPLIT) & ~f.alpha
                img[split] = (*lamp[2], 255)
                img[split & ((xx + yy * 2 + k) % 3 == 0)] = (*orchid[4], 255)
                img[split & ((xx * 2 + yy + k) % 5 == 0)] = (*lamp[1], 255)
                scar = gut & area(m, SCAR)
                img[scar & ((xx + yy * 3 + k * 2) % 7 < 2)] = (*lamp[2], 255)
            s.frame({"glow": img}, 120)
        s.tag(f"glow_{phase + 1}", first, first + 3)
    return s


def lamps_round(r, count, turn=0):
    return [at(turn + k * 360 / count, r) for k in range(count)]


def lights(pal, lit):
    """Unlit lamps over the hull: a chain of them chasing round the band, one on every tower's point, and the warnings round each gun before it fires."""
    s = Sheet("bosses", "crown_lights", W, H, pal)
    lamp, danger = pal.ramp("lamp"), pal.ramp("danger")
    chain = [at(deg, 55.6) for deg in (20, 26, 50, 58, 84, 96, 120, 132, 154, 166)] + [at(-deg, 55.6) for deg in (18, 42, 78, 102, 150, 172)]
    for phase, f in enumerate(lit):
        def put(img, where, tone):
            x, y = pixel(*where)
            if f.alpha[y, x]:
                img[y, x] = (*tone, 255)
        first = len(s.frames)
        for k in range(3):
            img = blank(W, H)
            for n, where in enumerate(chain):
                put(img, where, lamp[3] if n % 3 == k else lamp[1])
            for deg, (length, half) in TOWERS.items():
                if f"tower_{deg % 360}" in f.names and STYLE[deg] in ("keep", "drum", "plated", "battery"):
                    put(img, at(deg, FOOT + length - 2.6), lamp[3] if (deg // 36 + k) % 3 else lamp[2])
            for where in lamps_round(IRIS_OUT - 2.6, 12, 15):
                put(img, (EYE[0] + where[0], EYE[1] + where[1]), lamp[1])
            s.frame({"glow": img}, 260)
        s.tag(f"idle_{phase + 1}", first, first + 2)
        for tag, places in (("warn_eye", [(EYE[0] + x, EYE[1] + y) for x, y in lamps_round(IRIS_IN + 3.4, 12)]),
                            ("warn_side", [(jx + x, jy + y) for jx, jy in JEWELS.values() for x, y in lamps_round(8.2, 8, 22.5)]),
                            ("warn_brow", [(BROW[0] + x, BROW[1] + y) for x, y in lamps_round(6.4, 6)])):
            first = len(s.frames)
            for bright in (True, False):
                img = blank(W, H)
                for where in places:
                    put(img, where, danger[3 if bright else 1])
                s.frame({"glow": img}, 120)
            s.tag(f"{tag}_{phase + 1}", first, first + 1)
    return s


ARCS = {"arc_n": (150, 210), "arc_ne": (90, 150), "arc_nw": (210, 270), "arc_e": (30, 90), "arc_w": (270, 330), "arc_s": (330, 390)}


def edge(cut, whole):
    """Pixels of a piece that lay against hull which is no longer there."""
    torn = np.zeros(cut.shape, bool)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        torn |= np.roll(whole & ~cut, (dy, dx), (0, 1))
    return cut & torn


def piece(pal, name, f, cut):
    """A lump of the fortress as it falls: its lit faces as they were, the torn edge still alight."""
    final = colour(f, pal)
    s = Sheet("bosses", name, W, H, pal)
    torn = edge(cut, f.alpha)
    deep = edge(cut & ~torn, cut)
    body = final * (cut & ~f.glow)[..., None]
    body[deep & torn.any()] = (*pal["iron0"], 255)
    hot = blank(W, H)
    yy, xx = np.mgrid[0:H, 0:W]
    hot[torn] = (*pal["lamp2"], 255)
    hot[torn & ((xx + yy) % 3 == 0)] = (*pal["orchid4"], 255)
    hot[torn & ((xx * 2 + yy) % 7 == 0)] = (*pal["lamp1"], 255)
    s.frame({"hull": body, "glow": hot}, 100)
    ys, xs = np.nonzero(cut)
    s.point("mass", int(xs.mean()), int(ys.mean()))
    return s


def breakup(pal, f):
    """How it comes apart at the end: the eye-ring torn out whole, the band in six arcs with whatever towers they still carry."""
    x, y = np.meshgrid(np.arange(W) - W // 2 + .5, np.arange(H) - H // 2 + .5)
    r, a = np.hypot(x, y), np.degrees(np.arctan2(x, y)) % 360
    zig = np.abs(((r * 1.3) % 9) - 4.5) - 2.2
    inner = f.alpha & (np.hypot(x - EYE[0], y - EYE[1]) < IRIS_OUT + .5)
    inner |= f.alpha & (r < BAND_IN - 1) & ~inner & (y < 0)
    cuts = {"iris": inner}
    rest = f.alpha & ~inner
    for name, (a0, a1) in ARCS.items():
        turn = (a + zig - a0) % 360
        cuts[name] = rest & (turn < a1 - a0)
        rest &= ~cuts[name]
    cuts["arc_s"] |= rest
    return [piece(pal, f"crown_piece_{name}", f, cut) for name, cut in cuts.items()]


def build():
    pal, lit = frames()
    s = Sheet("bosses", "crown", W, H, pal)
    for f in lit:
        s.frame(layers(f, pal, ORDER), 100)
    for name, where in {**JEWELS, "eye": EYE, "brow": BROW}.items():
        s.point(name, *pixel(*where))
    for deg, (length, half) in TOWERS.items():
        s.point(f"foot_{deg % 360}", *pixel(*at(deg, FOOT)))
        s.point(f"tip_{deg % 360}", *pixel(*at(deg, FOOT + length - 1)))
    for vents in SMOKE.values():
        for name, where in vents.items():
            s.point(name, *pixel(*where))
    for i, name in enumerate(("phase1", "phase2", "phase3")):
        s.tag(name, i, i)
    whole = develop(rasterise(sculpt(2, True), Pose()), reach=16)
    return [s, glow(pal, lit), lights(pal, lit), *breakup(pal, whole), cracks.sheet(pal, "crown_cracks", lit, pixel, cracks.CROWN)]
