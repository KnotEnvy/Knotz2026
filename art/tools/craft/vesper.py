"""VESPER, strike carrier of the dawn lagoon: a twin-hulled flying boat with an arrow wing, nose toward the player."""
import numpy as np

from sculpt import FLEET, Model, Palette, Pose, Sheet, colour, develop, layers, rasterise, retouch
from sculpt.canvas import blank

W, H = 151, 107
ORDER = ("hull", "markings", "finish", "glow")
GUNS = {"gun_a": (0, 24), "gun_b": (0, 15), "gun_l": (-29, 13), "gun_r": (29, 13)}
CORE = (0, -5)
NOZZLES = {"nozzle_1": (-6, -52), "nozzle_2": (0, -52), "nozzle_3": (6, -52), "nozzle_4": (-31, -47), "nozzle_5": (31, -47),
           "nozzle_6": (-50, -41), "nozzle_7": (50, -41)}
RACKS = {"rack_1": (-46, 8), "rack_2": (46, 8), "rack_3": (-60, -5), "rack_4": (60, -5)}
KEY = {**{str(i): f"copper{i}" for i in range(6)}, **{c: f"steel{i}" for i, c in enumerate("zcvbnm")},
       **{c: f"teal{i}" for i, c in enumerate("jkl")}, **{c: f"fire{i}" for i, c in enumerate("_ROYWP")}, "i": "ivory3", "I": "ivory4"}
FIRES = {1: {"fire_1": (50, -31), "fire_2": (-52, -7)}, 2: {"fire_1": (50, -31), "fire_2": (-52, -7), "fire_3": (0, -40), "fire_4": (40, -6), "fire_5": (-31, -36)}}
DEAD = {1: ("nozzle_7",), 2: ("nozzle_7", "nozzle_2", "nozzle_4")}
TOUCH = {0: [(84, 95, "4")], 1: [(84, 95, "4")], 2: []}
STRIPPED = {
    1: [("wing", [(-61, -13), (-51, -17), (-43, -11), (-44, -2), (-54, 3), (-62, -4)]),
        ("citadel", [(4, -1), (9, -9), (13, -8), (13, 3), (6, 8.5), (1, 6)]),
        ("boat", [(10, -31), (20, -33), (22, -23), (15, -18), (9, -23)])],
    2: [("wing shoulder", [(25, -19), (37, -23), (50, -20), (58, -12), (53, 1), (38, 11), (26, 8), (23, -4)]),
        ("bridge", [(-8.5, -34), (8.5, -34), (8.5, -21), (2, -19), (-8.5, -22)]),
        ("citadel", [(-13, -12), (-6, -18), (3, -18), (-1, -11), (-7, -6), (-6, 3), (-13, 2)]),
        ("boat", [(-22, 2), (-9, 0), (-8, 13), (-14, 19), (-22, 15)])],
}
TORN = {
    1: [("wing", [(-70, -7), (-63, -9), (-59, -4), (-55, -3), (-51, 4), (-55, 9), (-62, 4), (-72, -3)]),
        ("top2", [(44, -46), (56, -46), (56, -25), (44, -25)])],
    2: [("boat", [(7, 53), (7, 39), (11, 41), (13, 37), (16, 40), (19, 36), (23, 39), (23, 53)]),
        ("wing", [(-76, -34), (-63, -34), (-65, -28), (-61, -24), (-64, -19), (-60, -15), (-63, -9), (-76, -6)]),
        ("tip-1", [(-76, -34), (-60, -34), (-60, -6), (-76, -6)]),
        ("top1", [(-37, -51), (-25, -51), (-25, -29), (-37, -29)])],
}
BURNT = {1: [("pod2", [(44, -44), (56, -44), (56, -10), (44, -10)])],
         2: [("stack0 block", [(-4, -53), (4, -53), (4, -30), (-4, -30)]), ("pod1", [(-37, -50), (-25, -50), (-25, -14), (-37, -14)]),
             ("boat", [(7, 28), (23, 28), (23, 41), (7, 41)])]}
RIBS = {"wing": [[(x, -32), (x, 24)] for x in range(-72, 73, 4)] + [[(-74, -22), (-22, -3)], [(22, -3), (74, -22)], [(22, -14), (74, -30)]],
        "shoulder": [[(x, -32), (x, 24)] for x in range(24, 44, 4)] + [[(22, -3), (74, -22)]],
        "citadel": [[(-13, y), (13, y)] for y in (-14, -9, 0, 5)] + [[(x, -18), (x, 9)] for x in (-9, 9)],
        "boat": [[(-22, y), (22, y)] for y in range(-32, 40, 4)] + [[(x, -36), (x, 40)] for x in (-15, 15)],
        "bridge": [[(-8.5, y), (8.5, y)] for y in range(-33, -18, 3)] + [[(x, -36), (x, -18)] for x in (-4, 4)]}
EMBERS = {1: [(-49, -9), (-56, -5), (9, 2), (17, -27)], 2: [(34, -8), (45, -14), (49, -3), (-10, -9), (3, -27), (-5, -30), (-16, 9), (15, 36)]}


def materials(m):
    m.material("plate", "copper", bias=-.3, hi=4)
    m.material("trim", "copper", bias=.15, lo=3)
    m.material("deck", "steel", bias=-.35, hi=3)
    m.material("iron", "steel", bias=-.15, hi=4)
    m.material("void", "steel", flat=0)
    m.material("bone", "ivory", flat=3)
    m.material("lamp", "teal", flat=2)
    m.material("bare", "steel", bias=-.45, hi=2)
    m.material("scorch", "copper", bias=-.35, hi=2)
    m.material("rib", "steel", flat=3)
    m.material("ember", "fire", flat=3)


def barrel(m, name, cx, y0, y1, r, z, h, mat="iron", **kw):
    """A round nacelle lying along y, both sides of the centre line unless cx is 0."""
    X, Y = m.X, m.Y
    mask, top = np.zeros(X.shape, bool), np.zeros(X.shape)
    for c in {-cx, cx}:
        taper = r * np.clip(np.minimum((Y - y0) / 2 + .7, (y1 - Y) / 3 + .5), 0, 1)
        inside = (np.abs(X - c) < taper) & (Y > y0) & (Y < y1)
        arc = np.sqrt(np.clip(1 - ((X - c) / np.maximum(taper, .01)) ** 2, 0, 1))
        top = np.where(inside, z + h * arc, top)
        mask |= inside
    return m.add(name, mask, top, z - 1, mat=mat, layer="hull", **kw)


def disc(m, x, y, r):
    return (m.X - x) ** 2 + (m.Y - y) ** 2 < r * r


def sculpt(phase=0):
    m = Model(W, H, density=8, solid=False)
    materials(m)
    X, Y = m.X, m.Y

    wing = m.poly([(21, 23), (40, 18), (74, -13), (74, -30), (64, -25), (56, -31), (47, -25), (40, -31), (21, -30)], mirror=True)
    m.add("wing", wing, 3.0 + m.bevel(wing, 2.4, 3.0), 2.0, mat="plate", layer="hull")
    m.paint(wing & ~np.roll(wing, -int(2.2 * m.d), 0), "trim", on=["wing"])
    shoulder = m.poly([(21, 20), (38, 15.5), (43, 10), (43, -22), (21, -22)], mirror=True)
    m.add("shoulder", shoulder, 5.0 + m.bevel(shoulder, 1.8, 1.8), 2.0, mat="plate", layer="hull")
    for x0 in (24.5, 28.5, 32.5, 36.5):
        m.paint(m.rect(x0, -20.4, x0 + 2.2, -15.6, mirror=True), "void", on=["shoulder"])
    for x0, y0 in ((60.5, -21), (63.5, -19.4), (66.5, -17.8)):
        m.paint(m.rect(x0, y0, x0 + 1.6, y0 + 5, mirror=True), "void", on=["wing"])
    m.paint(m.poly([(44.6, 4.4), (56, -6), (57.4, -4.4), (46, 6)], mirror=True), "bone", on=["wing"])

    boom = m.poly([(11, -34), (19, -34), (17.6, -51.5), (12.4, -51.5)], mirror=True)
    m.add("boom", boom, 5.0 + m.bevel(boom, 2.0, 2.0), 3.0, mat="plate", layer="hull")
    boat = m.poly([(8, 28), (8.5, 40), (11, 48), (15, 52.5), (19, 48), (21.5, 40), (22, 26), (22, -36), (8, -36)], mirror=True)
    step = np.where(Y > 27, 5.4, np.where(Y > -10, 8.0, 10.2))
    m.add("boat", boat, step - 2.4 * np.clip(1 - m.inside(boat) / 2.4, 0, 1), 0, mat="plate", layer="hull")
    walk = m.rect(12.6, -32, 17.4, 23, mirror=True)
    m.paint(walk & ((Y < -12) | (Y > -7)), "deck", on=["boat"])
    bridge = m.rect(-8.5, -38, 8.5, 33)
    m.add("bridge", bridge, 6.6, 0, mat="deck", layer="hull")
    m.paint(bridge & (Y > 30.2), "void", on=["bridge"])

    block = m.rect(-10, -51, 10, -35)
    m.add("block", block, 6.0 + m.bevel(block, 2.0, 1.5), 0, mat="iron", layer="hull")
    barrel(m, "stack", 6, -52.5, -34, 3.1, 8, 3.4)
    barrel(m, "stack0", 0, -52.5, -32, 3.1, 8, 4.2)
    barrel(m, "pod1", 31, -47.5, -16, 4.3, 4.6, 5.0)
    barrel(m, "pod2", 50, -41.5, -13, 4.0, 4.4, 4.6)
    barrel(m, "top1", 31, -49.5, -31, 3.0, 9.4, 3.6)
    barrel(m, "top2", 50, -43.5, -27, 2.8, 8.8, 3.4)
    for name, y0, y1 in (("stack", -52.5, -34), ("stack0", -52.5, -32), ("pod1", -47.5, -16), ("pod2", -41.5, -13), ("top1", -49.5, -31), ("top2", -43.5, -27)):
        m.paint(Y < y0 + 2.2, "void", on=[name])
        m.paint((Y > y0 + 2.2) & (Y < y0 + 4.2), "trim", on=[name])
        m.paint(Y > y1 - 2.6, "void", on=[name])
        m.paint((Y > y1 - 5.6) & (Y <= y1 - 2.6), "plate", on=[name])

    citadel = m.poly([(-6, -18), (6, -18), (13, -12), (13, 2), (6, 8.5), (-6, 8.5), (-13, 2), (-13, -12)])
    m.add("citadel", citadel, 9.6 + m.bevel(citadel, 2.2, 2.2), 0, mat="plate", layer="hull")
    m.paint(disc(m, *CORE, 8.2), "trim", on=["citadel"])
    m.paint(disc(m, *CORE, 7.0), "void", on=["citadel"])

    for name, (x, y), r, z in (("mount_a", GUNS["gun_a"], 6.6, 7.4), ("mount_b", GUNS["gun_b"], 6.6, 8.8), ("mount_l", GUNS["gun_l"], 6.2, 6.4),
                                ("mount_r", GUNS["gun_r"], 6.2, 6.4)):
        ring = disc(m, x, y, r)
        m.add(name, ring, z + m.bevel(ring, .8, 1.0), 0, mat="iron", layer="hull")
        m.paint(disc(m, x, y, r - 2.2), "void", on=[name])

    for side in (-1, 1):
        tip = m.rect(*sorted((side * 71.4, side * 72.8)), -33, -9) if False else (np.abs(X - side * 72.1) < .7) & (Y > -33) & (Y < -9)
        m.add(f"tip{side}", tip, 5.4 + np.interp(Y, [-33, -30, -14, -9], [5, 7, 7, 1]), 4.0, mat="plate", layer="hull", weight=2)
        fin = (np.abs(X - side * 15) < .7) & (Y > -51.5) & (Y < -36)
        m.add(f"fin{side}", fin, 7.0 + np.interp(Y, [-51.5, -49, -42, -36], [4, 8, 8, 1]), 6.0, mat="plate", layer="hull", weight=2)
        m.paint((tip | fin) & (Y < -29) if False else tip & (Y < -29), "trim", on=[f"tip{side}"])
        m.paint(fin & (Y < -47.5), "trim", on=[f"fin{side}"])

    m.line([(22, -6), (72, -22)], on="wing", tone=-1, mirror=True)
    m.line([(40, -30), (40, 17)], on="wing", tone=-1, mirror=True)
    m.line([(57, -30), (57, 1.5)], on="wing", tone=-1, mirror=True)
    m.line([(8.6, 40), (21.4, 40)], on="boat", tone=-1, mirror=True)
    m.line([(8.6, 10), (21.6, 10)], on="boat", tone=-1, mirror=True)
    m.line([(13.6, -23), (21.6, -23)], on="boat", tone=-1, mirror=True)
    for y in (-33, -29, -25):
        m.line([(0, y), (0, y + 1.6)], on="bridge", mat="bone", tone=3)
    for x in (-4, -2, 0, 2, 4):
        m.dot(x, 7.2, "citadel", "lamp", 2, glow=True)
    for y in (34, 38, 42):
        m.dot(9.6, y, "boat", "lamp", 2, glow=True, mirror=True)
    for level in range(1, phase + 1):
        wreck(m, level)
    return m


def wreck(m, level):
    """One phase of damage: plates burnt, armour stripped down to the ribs, and pieces torn clean away."""
    for names, shape in BURNT[level]:
        m.paint(m.poly(shape), "scorch", on=names.split())
    for names, shape in STRIPPED[level]:
        hole = m.poly(shape)
        for name in names.split():
            part = m.part(name)
            here = hole & part.mask
            part.top[here] = np.maximum(part.top[here] - 1.6, part.bot[here] + .2)
            part.paints.append((hole, "bare"))
            for line in RIBS[name]:
                (x0, y0), (x1, y1) = line
                steps = int(np.hypot(x1 - x0, y1 - y0) * 2) + 1
                xs, ys = np.linspace(x0, x1, steps), np.linspace(y0, y1, steps)
                ix = np.clip(((xs + m.w / 2) * m.d).astype(int), 0, m.w * m.d - 1)
                iy = np.clip(((ys + m.h / 2) * m.d).astype(int), 0, m.h * m.d - 1)
                inside = np.r_[False, here[iy, ix], False]
                starts, ends = np.nonzero(inside[1:] & ~inside[:-1])[0], np.nonzero(~inside[1:] & inside[:-1])[0]
                for a, b in zip(starts, ends):
                    if b - a > 4:
                        m.line([(xs[a], ys[a]), (xs[b - 1], ys[b - 1])], on=name, mat="rib", tone=3)
    for names, shape in TORN[level]:
        gone = m.poly(shape)
        for name in names.split():
            m.part(name).mask &= ~gone
    for x, y in EMBERS[level]:
        for p in m.parts[::-1]:
            if p.mask[int((y + m.h / 2) * m.d), int((x + m.w / 2) * m.d)]:
                m.dot(x, y, p.name, "ember", 3, glow=True)
                m.dot(x + 1, y, p.name, "ember", 4, glow=True)
                break


def frames():
    pal = Palette(*FLEET)
    out = []
    for phase in (0, 1, 2):
        m = sculpt(phase)
        f = develop(rasterise(m, Pose()), reach=12)
        retouch(f, pal, TOUCH[phase], KEY)
        out.append(f)
    return pal, out


def pixel(x, y):
    return int(np.floor(x + W / 2)), int(np.floor(y + H / 2))


LAMPS = {
    "idle": [((-72.1, -31.6), "amber"), ((72.1, -31.6), "amber"), ((-15, -50.4), "amber"), ((15, -50.4), "amber"), ((-15, 50.6), "teal"),
             ((15, 50.6), "teal")],
    "warn_main": [((x, 7.2), "danger") for x in (-4, -2, 0, 2, 4)] + [((s * 7.6, y), "danger") for s in (-1, 1) for y in (15, 16, 24, 25)],
    "warn_side": [((s * 29 + dx, 13 + dy), "danger") for s in (-1, 1) for dx, dy in ((-7.6, 0), (-7.6, 1), (7.6, 0), (7.6, 1), (0, -7.6), (1, -7.6))],
}
PIECES = {"wing_l": lambda x, y, z: x < -27 - z(y), "wing_r": lambda x, y, z: x > 27 + z(y),
          "prow_l": lambda x, y, z: (x < 0) & (x >= -27 - z(y)) & (y > 28 + z(x)), "prow_r": lambda x, y, z: (x >= 0) & (x <= 27 + z(y)) & (y > 28 + z(x)),
          "stern": lambda x, y, z: (np.abs(x) <= 27 + z(y)) & (y < -21 + z(x))}


def lights(pal, lit):
    """Unlit lamps over the hull: running lights, and the two warnings that flash before a gun group fires. One set per phase."""
    s = Sheet("bosses", "vesper_lights", W, H, pal)
    for phase, f in enumerate(lit):
        for tag, lamps in LAMPS.items():
            first = len(s.frames)
            for bright in (True, False):
                img = blank(W, H)
                for at, ramp in lamps:
                    x, y = pixel(*at)
                    if f.alpha[y, x]:
                        r = pal.ramp(ramp)
                        img[y, x] = (*r[(2 if bright else 0) if ramp == "teal" else (len(r) - 2 if bright else 1)], 255)
                s.frame({"glow": img}, 500 if tag == "idle" else 120)
            s.tag(f"{tag}_{phase + 1}", first, first + 1)
    return s


def rim(alpha, reach=1):
    edge = np.zeros(alpha.shape, bool)
    for dx in range(-reach, reach + 1):
        for dy in range(-reach, reach + 1):
            edge |= ~np.roll(alpha, (dy, dx), (0, 1))
    return alpha & edge


def breakup(pal, f):
    """The death: the broken hull cut along jagged lines into five falling pieces and the keel that hits the lagoon."""
    final = colour(f, pal)
    x, y = np.meshgrid(np.arange(W) - W // 2, np.arange(H) - H // 2)
    zig = lambda v: np.abs((v % 8) - 4) - 2
    taken = np.zeros(f.alpha.shape, bool)
    out = []
    cuts = {name: f.alpha & cut(x, y, zig) for name, cut in PIECES.items()}
    for name, cut in cuts.items():
        taken |= cut
    cuts["wreck"] = f.alpha & ~taken
    for name, cut in cuts.items():
        s = Sheet("bosses", "vesper_wreck" if name == "wreck" else f"vesper_piece_{name}", W, H, pal)
        body, glow, line = final * (cut & ~f.glow)[..., None], final * (cut & f.glow)[..., None], blank(W, H)
        line[rim(cut)] = (*pal["steel2"], 255)
        s.frame({"waterline": line, "hull": body, "glow": glow}, 100)
        s.hidden.add("waterline")
        ys, xs = np.nonzero(cut)
        s.point("mass", int(xs.mean()), int(ys.mean()))
        out.append(s)
    return out


def build():
    pal, lit = frames()
    s = Sheet("bosses", "vesper", W, H, pal)
    for f in lit:
        s.frame(layers(f, pal, ORDER), 100)
    for name, at in {**GUNS, "core": CORE, **NOZZLES, **RACKS}.items():
        s.point(name, *pixel(*at))
    for phase, fires in FIRES.items():
        for name, at in fires.items():
            s.point(name, *pixel(*at), frame=phase)
    for i, name in enumerate(("phase1", "phase2", "phase3")):
        s.tag(name, i, i)
    return [s, lights(pal, lit), *breakup(pal, lit[2])]
