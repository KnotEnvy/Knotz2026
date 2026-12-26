"""AURELIA, the foundry over STORM WALL: a blast furnace flying on a yoke, a crucible of melt cradled at each end, bow toward the player."""
import numpy as np

from sculpt import Model, Palette, Pose, Sheet, colour, develop, layers, rasterise, retouch
from sculpt.canvas import blank

W, H = 161, 129
PALETTE = ("fleet", "foundry")
ORDER = ("hull", "markings", "finish", "glow")
PANS = {"pan_l": (-63, 12), "pan_r": (63, 12)}
CROWNS = {"crown_l": (-29, 12), "crown_r": (29, 12)}
CRANES = {"crane_l": (-44, 3), "crane_r": (44, 3)}
TAP = (0, 23)
THROAT = (0, -10)
STACKS = {"stack_1": (-11, -49), "stack_2": (0, -52), "stack_3": (11, -49)}
FANS = {"fan_l": (-27, -38), "fan_r": (27, -38)}
KEY = {**{str(i): f"brass{i}" for i in range(6)}, **{c: f"smoke{i}" for i, c in enumerate("qwert")}, **{c: f"steel{i}" for i, c in enumerate("zcvbnm")},
       **{c: f"fire{i}" for i, c in enumerate("_ROYWPH")}, **{c: f"amber{i}" for i, c in enumerate("asdfg")}, **{c: f"oxblood{i}" for i, c in enumerate("ABCDEF")}}
TOUCH = {0: [], 1: [], 2: []}
TRUSS = [(-58, 9.5), (-52, 8.5), (-45, 10), (-38, 9), (-36.5, 14), (-38, 20), (-44, 21.5), (-51, 20), (-57.5, 21), (-59, 15)]
PIPE = [(-23, -4), (-19.5, -6), (-16, -3.5), (-15.5, .5), (-18.5, 3), (-22.5, 1.5)]
CRACK = [(8, -34.5), (11, -34), (12, -29), (15.5, -26), (14.5, -21), (18.5, -17), (18, -11.5), (22.5, -7), (21.5, -2), (19, -3.5), (19.5, -8), (15, -12),
         (15.5, -17.5), (11.5, -21), (12.5, -26), (9, -29)]
CRATER = [(22, -42), (25.5, -44.5), (30, -43.5), (33, -40), (32.5, -35), (29, -32), (24.5, -32.5), (21.5, -36)]
WOUNDS = {
    1: dict(
        gone=[],
        torn=[("yoke", [(-32, 26), (-31, 20.5), (-28.5, 22), (-27, 19), (-24.5, 21.5), (-23, 26)])],
        holes=[("yoke", TRUSS, 2.4), ("drum", PIPE, 3.0)],
        burnt=[("yoke", [(-62, 2), (-32, 2), (-32, 24), (-62, 24)]), ("drum", [(-27, -10), (-11, -10), (-11, 8), (-27, 8)])],
        ribs=[[(-58, 11), (-53, 19.5), (-48, 11), (-43, 19.5), (-38, 11)], [(-58.5, 10.6), (-37, 10.6)], [(-58.5, 19.8), (-37, 19.8)]],
        wires=[[(-21, -4), (-19, -1.5), (-20, 1)]],
        fires=[]),
    2: dict(
        gone=["stack_3"],
        torn=[("spout", [(-13, 13), (-13, 31), (-8.5, 29), (-6, 24.5), (-8.5, 20), (-6.5, 16), (-9, 13)])],
        holes=[("drum", CRACK, 5.0), ("house block", CRATER, 3.2)],
        burnt=[("drum", [(4, -37), (27, -37), (27, 2), (4, 2)]), ("house", [(18, -47), (35, -47), (35, -29), (18, -29)]),
               ("block", [(3, -57), (18, -57), (18, -40), (3, -40)]), ("spout", [(-12, 13), (0, 13), (0, 34), (-12, 34)])],
        ribs=[[(23, -40), (27.5, -37.5), (31.5, -39.5)], [(27, -43), (27.5, -33)]],
        wires=[[(24, -35.5), (26, -34), (25.5, -32.5)]],
        fires=[]),
}
TORCH = (-22, -1)
SMOKE = {1: {"smoke_1": (-48, 15)}, 2: {"smoke_2": (11, -49), "smoke_3": (27, -38), "smoke_4": (16, -18)}}


def materials(m):
    m.material("plate", "steel", bias=-.45, hi=2)
    m.material("wall", "steel", bias=-.3, hi=3)
    m.material("sooty", "smoke", bias=-.5, hi=2)
    m.material("iron", "steel", bias=-.3, hi=3)
    m.material("trim", "brass", bias=.12, lo=3, keep=True)
    m.material("brass", "brass", bias=-.05, lo=1)
    m.material("dull", "brass", bias=-.3, lo=1, hi=3)
    m.material("deck", "steel", bias=-.8, hi=1)
    m.material("void", "smoke", flat=0)
    m.material("pit", "steel", flat=0)
    m.material("soot", "smoke", flat=1)
    m.material("gut", "steel", bias=-.6, hi=1)
    m.material("scorch", "smoke", bias=-.6, hi=2)
    m.material("rib", "steel", flat=3)
    m.material("wire", "brass", flat=3)
    m.material("hazard", "amber", flat=2)
    m.material("rust", "oxblood", bias=-.2, lo=1, hi=3)


def disc(m, x, y, r):
    return (m.X - x) ** 2 + (m.Y - y) ** 2 < r * r


def gon(x, y, r, n=8, turn=.5):
    return [(x + r * np.sin((k + turn) * 2 * np.pi / n), y - r * np.cos((k + turn) * 2 * np.pi / n)) for k in range(n)]


def sculpt(phase=0):
    m = Model(W, H, density=8, solid=False)
    materials(m)
    X, Y = m.X, m.Y

    yoke = m.poly([(0, 0), (36, 0), (50, 4), (66, 4), (66, 20), (50, 20), (36, 24), (0, 24)], mirror=True)
    for x, y in PANS.values():
        yoke &= ~disc(m, x, y, 13.4)
    m.add("yoke", yoke, 4.2 + m.bevel(yoke, 2.0, 2.4), 1.0, mat="plate", layer="hull")
    m.paint(yoke & ~np.roll(yoke, -int(1.6 * m.d), 0) & (np.abs(X) > 13), "trim", on=["yoke"])
    walk = m.rect(34, 5.6, 50, 8.6, mirror=True)
    m.paint(walk, "deck", on=["yoke"])

    for name, (x, y) in PANS.items():
        ring = m.poly(gon(x, y, 16.2))
        well = disc(m, x, y, 11.8)
        part = m.add(name, ring, 6.4 + m.bevel(ring, 2.2, 2.4), 1.4, mat="wall", layer="hull")
        part.top[well] = 2.6
        m.paint(disc(m, x, y, 13.2), "trim", on=[name])
        m.paint(well, "pit", on=[name])
        for k in range(16):
            a = (k + .5) * np.pi / 8
            if k % 2:
                m.dot(x + 14.6 * np.cos(a), y + 14.6 * np.sin(a), name, "hazard", 2)

    block = m.poly([(0, -57), (17, -57), (17, -47), (35, -47), (35, -30), (26, -26), (0, -26)], mirror=True)
    m.add("block", block, 6.0 + m.bevel(block, 2.0, 2.0), 1.0, mat="sooty", layer="hull")
    house = m.rect(18.5, -46, 34, -30.5, mirror=True)
    m.add("house", house, 7.4 + m.bevel(house, 1.4, 1.6), 3.0, mat="wall", layer="hull")
    for name, (x, y) in FANS.items():
        grille = (np.abs(X - x) < 5.6) & (np.abs(Y - y) < 5.6)
        m.paint(grille, "soot", on=["house"])
        m.paint(grille & (((Y - y + 6) % 2.8) < 1.3), "void", on=["house"])
        m.paint((np.abs(X - x) < 6.8) & (np.abs(Y - y) < 6.8) & ~grille, "dull", on=["house"])
    chute = m.rect(-4, -34, 4, -19)
    m.add("chute", chute, 11.0 + np.interp(Y, [-34, -19], [1.6, 0]), 6.0, mat="iron", layer="hull")

    drum = m.poly(gon(*THROAT, 26.5, 12))
    body = m.add("drum", drum, 8.6 + m.bevel(drum, 3.0, 4.0), 1.0, mat="wall", layer="hull")
    throat = disc(m, *THROAT, 10.4)
    body.top[throat] = 6.0
    m.paint(disc(m, *THROAT, 15.4), "rust", on=["drum"])
    m.paint(disc(m, *THROAT, 13.0), "trim", on=["drum"])
    m.paint(throat, "void", on=["drum"])
    hoop = (np.hypot(X - THROAT[0], Y - THROAT[1]) > 19.2) & (np.hypot(X - THROAT[0], Y - THROAT[1]) < 20.4)
    m.paint(hoop, "dull", on=["drum"])
    for k in range(12):
        a = k * np.pi / 6
        m.line([(THROAT[0] + 14 * np.cos(a), THROAT[1] + 14 * np.sin(a)), (THROAT[0] + 25 * np.cos(a), THROAT[1] + 25 * np.sin(a))], on="drum", tone=-1)
        m.dot(THROAT[0] + 22.6 * np.cos(a + np.pi / 12), THROAT[1] + 22.6 * np.sin(a + np.pi / 12), "drum", "trim", 4)

    for k in range(4):
        a = (k + .5) * np.pi / 2
        x, y = THROAT[0] + 19.8 * np.cos(a), THROAT[1] + 19.8 * np.sin(a)
        m.add(f"tuyere{k}", disc(m, x, y, 2.5), 12.6, 9.0, mat="brass", layer="hull", weight=1.4)
        m.paint(disc(m, x, y, 1.0), "void", on=[f"tuyere{k}"])

    spout = m.poly([(0, 14), (11.5, 14), (9, 33), (5.5, 39.5), (0, 39.5)], mirror=True)
    lip = m.add("spout", spout, 6.2 + m.bevel(spout, 2.0, 2.2), 1.0, mat="wall", layer="hull")
    run = m.rect(-1.6, 30, 1.6, 39.5)
    lip.top[run] = 4.0
    m.paint(run, "void", on=["spout"])
    m.paint(spout & ~np.roll(spout, -int(1.5 * m.d), 0) & (Y > 33), "trim", on=["spout"])

    for name, (x, y) in STACKS.items():
        tube = disc(m, x, y, 5.6)
        part = m.add(name, tube, 16.0 + m.bevel(tube, 1.2, 1.4), 5.0, mat="iron", layer="hull", weight=1.5)
        part.top[disc(m, x, y, 3.2)] = 8.0
        m.paint(disc(m, x, y, 3.2), "void", on=[name])
        m.paint(tube & ~disc(m, x, y, 4.9), "rust", on=[name])
    strap = m.rect(-15.4, -45.6, 15.4, -44.4)
    m.add("strap", strap, 9.0, 8.0, mat="dull", layer="hull")

    for name, (x, y), r, z in (("mount_l", CROWNS["crown_l"], 7.6, 6.6), ("mount_r", CROWNS["crown_r"], 7.6, 6.6), ("mount_t", TAP, 6.6, 7.6),
                                ("foot_l", CRANES["crane_l"], 6.2, 6.2), ("foot_r", CRANES["crane_r"], 6.2, 6.2)):
        ring = disc(m, x, y, r)
        m.add(name, ring, z + m.bevel(ring, .8, 1.0), 0, mat="iron", layer="hull")
        m.paint(disc(m, x, y, r - 2.2), "void", on=[name])

    for side in (-1, 1):
        main = m.poly([(side * 22, .8), (side * 35, .8), (side * 49, 4.8), (side * 49, 7.2), (side * 35, 3.2), (side * 22, 3.2)])
        m.add(f"main{side}", main, 7.2, 5.4, mat="brass", layer="hull", weight=1.3)
        for x in (26, 34):
            m.add(f"flange{side}{x}", m.rect(min(side * x - 1, side * x + 1), .2, max(side * x - 1, side * x + 1), 3.8), 7.8, 5.4, mat="trim", layer="hull")
        hatch = m.rect(min(side * 39, side * 46), 11, max(side * 39, side * 46), 15.4)
        m.paint(hatch, "void", on=["yoke"])
        m.paint(hatch & (((X * side + Y) % 3.2) < 1.6), "hazard", on=["yoke"])
        m.line([(side * 13, 2), (side * 20, 7), (side * 22, 10)], on="yoke", mat="wire", tone=3)
        m.line([(side * 38, 18.5), (side * 47, 18.5)], on="yoke", mat="wire", tone=3)
        m.dot(side * 42, 18.5, "yoke", "trim", 5)
        for x in range(4, 20, 5):
            m.dot(side * x, 21.6, "yoke", "rib", 3)
        m.line([(side * 51, 4.6), (side * 51, 19.4)], on="yoke", tone=-1)
        m.line([(side * 36.4, .6), (side * 36.4, 23.4)], on="yoke", tone=-1)
        for x in range(35, 50, 3):
            m.dot(side * x, 5.2, "yoke", "rib", 3)
    m.line([(-16.4, -52), (16.4, -52)], on="block", tone=-1)
    m.line([(-17, -36), (17, -36)], on="block", tone=-1)
    for level in range(1, phase + 1):
        wreck(m, level)
    m.paint(disc(m, *THROAT, 13.0), "trim", on=["drum"])
    m.paint(throat, "void", on=["drum"])
    if phase >= 1:
        m.paint(disc(m, *PANS["pan_l"], 13.2) & ~disc(m, *PANS["pan_l"], 11.8), "dull", on=["pan_l"])
    if phase >= 2:
        x, y = STACKS["stack_3"]
        stump = m.poly([(x - 5.4, y - 2), (x - 3, y - 5.2), (x + 1, y - 4.2), (x + 4.6, y - 5), (x + 5.6, y + 1), (x + 3, y + 5.4), (x - 2, y + 4.4), (x - 5, y + 3)])
        part = m.add("stump", stump, 8.4 + 2.2 * np.sin(X * 2.1) * np.sin(Y * 1.7), 5.0, mat="scorch", layer="hull")
        part.top[disc(m, x, y, 2.6)] = 6.0
        m.paint(disc(m, x, y, 2.6), "void", on=["stump"])
    return m


def wreck(m, level):
    """One phase of damage: parts shot away, plate opened down to the frames, burnt around."""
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
                m.line(line, on=name, mat="wire", tone=3)


def frames(only=None):
    pal = Palette(*PALETTE)
    out = []
    for phase in (0, 1, 2) if only is None else (only,):
        f = develop(rasterise(sculpt(phase), Pose()), reach=14)
        retouch(f, pal, TOUCH[phase], KEY)
        out.append(f)
    return pal, out


def pixel(x, y):
    return int(np.floor(x + W / 2)), int(np.floor(y + H / 2))


def area(m, shape):
    return m.poly(shape).reshape(m.h, m.d, m.w, m.d).mean((1, 3)) > .5


def glow(pal, lit):
    """Everything that burns by its own light on the hull: slag in the runner, embers in the stacks, and what each wound lets out."""
    from craft.aurelia_parts import melt
    s = Sheet("bosses", "aurelia_glow", W, H, pal)
    fire = pal.ramp("fire")
    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = W // 2, H // 2
    for phase, f in enumerate(lit):
        m = f.model
        gut = f.alpha & (f.mat == f.names.index("gut")) if "gut" in f.names else np.zeros((H, W), bool)
        first = len(s.frames)
        for k in range(4):
            img = blank(W, H)
            run = (np.abs(xx - cx) <= 1) & (yy >= cy + 30) & (yy <= cy + 39) & f.alpha
            img[run] = (*fire[4], 255)
            img[run & ((yy + k) % 4 == 0)] = (*fire[6], 255)
            img[run & ((yy + k) % 4 == 2)] = (*fire[5], 255)
            for name, (x, y) in STACKS.items():
                if name == "stack_3" and phase == 2:
                    continue
                px, py = pixel(x, y)
                img[py - 1:py + 1, px - 1:px + 1] = (*fire[2 + (k + px) % 2], 255)
            if phase >= 1:
                truss = gut & area(m, TRUSS)
                img[truss & ((xx * 3 + yy * 7 + k * 5) % 13 < 2)] = (*fire[3], 255)
                img[truss & ((xx * 5 + yy * 3 + k * 3) % 17 == 0)] = (*fire[5], 255)
                pipe = gut & area(m, PIPE)
                img[pipe] = (*fire[4 + k % 2], 255)
            if phase >= 2:
                crack = gut & area(m, CRACK)
                img[crack] = melt(crack, k, pal)[crack]
                seep = (np.abs(xx - cx - 21 - np.round(np.sin(yy * .9) * .6)) < 1) & (yy >= cy - 2) & (yy <= cy + 2 + k % 2) & f.alpha
                img[seep] = (*fire[4], 255)
                crater = gut & area(m, CRATER)
                img[crater & ((xx + yy * 2 + k) % 5 == 0)] = (*fire[2], 255)
            s.frame({"glow": img}, 110)
        s.tag(f"glow_{phase + 1}", first, first + 3)
    return s


LAMPS = {
    "idle": [((x, -40.4), "amber", 1) for x in (-12, -9, -6, 6, 9, 12)] + [((-78.5, 12), "amber", 0), ((78.5, 12), "amber", 0), ((-17, -56), "danger", 0), ((17, -56), "danger", 0), ((0, 38.6), "amber", 1),
             ((-34.6, -46), "amber", 1), ((34.6, -46), "amber", 1)] + [((s * x, 23), "amber", 1) for s in (-1, 1) for x in (6, 16, 26)],
    "warn_crown": [((s * 29 + dx, 12 + dy), "danger", 0) for s in (-1, 1) for dx, dy in ((-8.6, 0), (8.6, 0), (0, -8.6), (0, 8.6))],
    "warn_tap": [((dx, 23 + dy), "danger", 0) for dx, dy in ((-7.6, 0), (7.6, 0), (-7.6, 1), (7.6, 1))],
}


def lights(pal, lit):
    """Unlit lamps over the hull: sodium work lights, red stack beacons, and the warnings that flash before a gun group fires."""
    s = Sheet("bosses", "aurelia_lights", W, H, pal)
    for phase, f in enumerate(lit):
        for tag, lamps in LAMPS.items():
            first = len(s.frames)
            for bright in (True, False):
                img = blank(W, H)
                for at, ramp, steady in lamps:
                    x, y = pixel(*at)
                    if f.alpha[y, x]:
                        r = pal.ramp(ramp)
                        img[y, x] = (*r[len(r) - 2 if bright or steady else 1], 255)
                s.frame({"glow": img}, 500 if tag == "idle" else 120)
            s.tag(f"{tag}_{phase + 1}", first, first + 1)
    return s


PIECES = {"yoke_l": lambda x, y, z: (x < -17 + z(y)) & ((y > -4 + z(x) * .5) | (x < -36)), "yoke_r": lambda x, y, z: (x > 17 + z(y)) & ((y > -4 + z(x) * .5) | (x > 36)),
          "stern": lambda x, y, z: y < -29 + z(x), "bow": lambda x, y, z: (np.abs(x) <= 17) & (y > 13 + z(x)),
          "drum_l": lambda x, y, z: x < 2 + z(y)}


def edge(cut, whole):
    """Pixels of a piece that lay against hull which is no longer there."""
    torn = np.zeros(cut.shape, bool)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        torn |= np.roll(whole & ~cut, (dy, dx), (0, 1))
    return cut & torn


def piece(pal, name, f, cut):
    """A lump of the hull as it falls: its lit faces as they were, and the torn edge still hot."""
    final = colour(f, pal)
    s = Sheet("bosses", name, W, H, pal)
    torn = edge(cut, f.alpha)
    deep = edge(cut & ~torn, cut)
    body = final * (cut & ~f.glow)[..., None]
    body[deep] = (*pal["steel0"], 255)
    hot = blank(W, H)
    yy, xx = np.mgrid[0:H, 0:W]
    hot[torn] = (*pal["fire3"], 255)
    hot[torn & ((xx + yy) % 3 == 0)] = (*pal["fire5"], 255)
    hot[torn & ((xx * 2 + yy) % 7 == 0)] = (*pal["fire2"], 255)
    s.frame({"hull": body, "glow": hot}, 100)
    ys, xs = np.nonzero(cut)
    s.point("mass", int(xs.mean()), int(ys.mean()))
    return s


def breakup(pal, lit):
    """How it comes apart at the end: the yoke in two with a cradle each, the stacks, the bow, and the furnace split down its crack."""
    x, y = np.meshgrid(np.arange(W) - W // 2, np.arange(H) - H // 2)
    zig = lambda v: np.abs((v % 9) - 4.5) - 2.2
    f = lit[2]
    taken = np.zeros(f.alpha.shape, bool)
    cuts = {}
    for name, cut in PIECES.items():
        cuts[name] = f.alpha & cut(x, y, zig) & ~taken
        taken |= cuts[name]
    cuts["drum_r"] = f.alpha & ~taken
    return [piece(pal, f"aurelia_piece_{name}", f, cut) for name, cut in cuts.items()]


def build():
    pal, lit = frames()
    s = Sheet("bosses", "aurelia", W, H, pal)
    for f in lit:
        s.frame(layers(f, pal, ORDER), 100)
    for name, at in {**PANS, **CROWNS, **CRANES, **STACKS, **FANS, "tap": TAP, "throat": THROAT}.items():
        s.point(name, *pixel(*at))
    for vents in SMOKE.values():
        for name, at in vents.items():
            s.point(name, *pixel(*at))
    s.point("torch", *pixel(*TORCH))
    for i, name in enumerate(("phase1", "phase2", "phase3")):
        s.tag(name, i, i)
    return [s, glow(pal, lit), lights(pal, lit), *breakup(pal, lit)]
