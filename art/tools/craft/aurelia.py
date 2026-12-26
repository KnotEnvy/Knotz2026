"""AURELIA, the foundry over STORM WALL: two reactor hulls flown side by side, the long boiler hull to port and the short coolant hull to starboard, and a blast furnace slung between them over the water."""
import numpy as np
from scipy import ndimage

from sculpt import Model, Palette, Pose, Sheet, colour, develop, layers, rasterise
from sculpt.canvas import blank

PALETTE = ("fleet", "foundry")
ORDER = ("hull", "markings", "finish", "glow")
BOX = {"mid": (-50, -114, 50, 46), "port": (-96, -172, -36, 54), "star": (36, -108, 98, 54)}
BEAM, SEAT = 63, 12
CROWNS = {"crown_l": (-29, 12), "crown_r": (29, 12)}
TAP = (0, 23)
THROAT = (0, -10)
HEARTH = (12.5, 17.5)
STACKS = {"stack_1": (-9, -59), "stack_2": (0, -64), "stack_3": (9, -59)}
TORCH = (-40, -7)
SMOKE = {1: {"smoke_1": (44, 12)}, 2: {"smoke_2": (9, -59), "smoke_3": (25, -108), "smoke_4": (21, -17)}}
PORT = [(-14, -173), (15, -173), (17, -116), (24, -108), (24, -64), (18, -56), (18, -14), (23, 2), (22, 20), (14, 33), (-2, 43), (-11, 35), (-19, 23), (-19, -58), (-15, -68)]
STAR = [(-19, 23), (-11, 35), (-2, 43), (14, 33), (22, 20), (23, 2), (18, -14), (18, -54), (21, -62), (22, -84), (15, -99), (0, -106), (-14, -99), (-19, -86), (-19, -58)]
CRANE = (-5, -17)
FUNNELS = [(8, -51), (8, -35)]
GRATE = (0, -123)
TOWER = (1, -84)
BOILER = [(-3, -47), (1, -50), (5, -46), (4, -40), (7, -35), (3, -29), (-2, -31), (-1, -38)]
SPLIT = [(-3, -52), (0, -50), (2, -45), (1, -40), (3, -35), (0, -31), (-2, -36), (-1, -42), (-3, -46)]
RIFT = [(8, 0), (5, -4), (6, -8), (2, -12), (4, -18), (1, -27), (3, -27), (6, -18), (5, -12), (8, -8), (7, -4), (10, 0)]
GASH = [(8, 9), (12, 3), (17, 6), (20, 1), (26, 0), (26, 21), (21, 25), (18, 20), (13, 22), (10, 18)]
SHARD = [(20, 21), (27, 18), (31, 23), (28, 31), (22, 30)]
BREACH = [(4, 26), (9, 14), (15, 12), (21, 4), (26, 12), (24, 24), (15, 30), (9, 33)]
TRUSS = [(49, 4.5), (45, 3.5), (40.5, 5), (39, 9), (40.5, 15), (45, 16), (49, 14.5)]
PIPE = [(-44, -9.6), (-40.5, -10.6), (-36.5, -9), (-35.5, -5), (-37.5, -2), (-42, -1.4), (-44.5, -4.5)]
CRACK = [(15, -41), (18, -40.5), (19, -35), (22, -31), (21, -25), (24.5, -20), (23.5, -13), (25, -7), (23, -1), (21, -3), (22, -8), (20, -13), (21, -19), (18, -24), (19, -30), (16, -34)]
CRATER = [(4, -72), (8, -73.5), (12, -71), (14, -67), (12, -64), (7, -63), (4, -66)]
KEY = {**{str(i): f"ormolu{i}" for i in range(6)}, **{c: f"smoke{i}" for i, c in enumerate("qwert")}, **{c: f"steel{i}" for i, c in enumerate("zcvbnm")},
       **{c: f"fire{i}" for i, c in enumerate("_ROYWPH")}, **{c: f"amber{i}" for i, c in enumerate("asdfg")}, **{c: f"oxblood{i}" for i, c in enumerate("ABCDEF")}}


def materials(m):
    m.material("plate", "steel", bias=-.6, hi=2)
    m.material("belt", "steel", bias=-.9, hi=1)
    m.material("wall", "steel", bias=-.45, hi=2)
    m.material("house", "steel", bias=-.3, lo=1, hi=3)
    m.material("sooty", "smoke", bias=-.5, hi=2)
    m.material("iron", "steel", bias=-.3, hi=3)
    m.material("trim", "ormolu", bias=.12, lo=3, keep=True)
    m.material("brass", "ormolu", bias=-.05, lo=1)
    m.material("dull", "ormolu", bias=-.3, lo=1, hi=3)
    m.material("copper", "copper", bias=.06, lo=1, gloss=.94)
    m.material("strake", "copper", bias=-.12, lo=2, hi=4)
    m.material("patina", "jade", flat=1)
    m.material("deck", "steel", bias=-.8, hi=1)
    m.material("void", "smoke", flat=0)
    m.material("pit", "steel", flat=0)
    m.material("soot", "smoke", flat=1)
    m.material("gut", "steel", bias=-.6, hi=1)
    m.material("scorch", "smoke", bias=-.6, hi=2)
    m.material("rib", "steel", flat=3)
    m.material("wire", "ormolu", flat=3)
    m.material("hazard", "amber", flat=2)
    m.material("rust", "oxblood", bias=-.2, lo=1, hi=3)


def disc(m, x, y, r):
    return (m.X - x) ** 2 + (m.Y - y) ** 2 < r * r


def gon(x, y, r, n=8, turn=.5):
    return [(x + r * np.sin((k + turn) * 2 * np.pi / n), y - r * np.cos((k + turn) * 2 * np.pi / n)) for k in range(n)]


class Yard:
    """One sheet's model, drawn in the ship's own coordinates wherever its canvas sits."""

    def __init__(self, name):
        x0, y0, x1, y1 = BOX[name]
        self.w, self.h, self.x0, self.y0 = x1 - x0 + 1, y1 - y0 + 1, x0, y0
        self.ox, self.oy = (x0 + x1) / 2, (y0 + y1) / 2
        self.m = Model(self.w, self.h, density=8, solid=False)
        materials(self.m)
        self.X, self.Y = self.m.X + self.ox, self.m.Y + self.oy
        self.add, self.paint, self.bevel, self.part = self.m.add, self.m.paint, self.m.bevel, self.m.part

    def shift(self, pts):
        return [(x - self.ox, y - self.oy) for x, y in pts]

    def poly(self, pts, mirror=False):
        mask = self.m.poly(self.shift(pts))
        return mask | self.m.poly(self.shift([(-x, y) for x, y in pts])) if mirror else mask

    def rect(self, x0, y0, x1, y1):
        return (self.X >= min(x0, x1)) & (self.X < max(x0, x1)) & (self.Y >= y0) & (self.Y < y1)

    def disc(self, x, y, r):
        return (self.X - x) ** 2 + (self.Y - y) ** 2 < r * r

    def line(self, pts, on, **kw):
        self.m.line(self.shift(pts), on, **kw)

    def dot(self, x, y, *a, **kw):
        self.m.dot(x - self.ox, y - self.oy, *a, **kw)

    def pixel(self, x, y):
        return int(np.floor(x - self.x0 + .5)), int(np.floor(y - self.y0 + .5))

    def grid(self):
        return np.meshgrid(np.arange(self.w) + self.x0, np.arange(self.h) + self.y0)

    def area(self, shape):
        return self.poly(shape).reshape(self.h, self.m.d, self.w, self.m.d).mean((1, 3)) > .5


def wreck(yd, w):
    """One round of damage: parts shot away, plate opened down to the frames, burnt around."""
    m = yd.m
    for names, shape in w.get("burnt", []):
        m.paint(yd.poly(shape), "scorch", on=names.split())
    for name in w.get("gone", []):
        m.part(name).mask[:] = False
    for names, shape in w.get("torn", []):
        gone = yd.poly(shape)
        for name in names.split():
            m.part(name).mask &= ~gone
    for names, shape, depth in w.get("holes", []):
        hole = yd.poly(shape)
        for name in names.split():
            part = m.part(name)
            here = hole & part.mask
            part.top[here] = np.maximum(part.top[here] - depth, part.bot[here] + .2)
            part.paints.append((hole, "gut"))
            for line in w.get("ribs", []):
                yd.line([(x + 1, y + 1) for x, y in line], name, mat="void", tone=0)
            for line in w.get("ribs", []):
                yd.line(line, name, mat="rib", tone=3)
            for line in w.get("wires", []):
                yd.line(line, name, mat="wire", tone=3)


def hull(side, state=0):
    """A reactor hull: armoured belt, deck, a copper ram at the bow, the reactor's collar, and behind it whatever that hull is for. State 1 is hurt, 2 is dead."""
    yd = Yard("port" if side < 0 else "star")
    m, X, Y = yd.m, yd.X, yd.Y
    U = side * X - BEAM
    S = lambda pts: [(side * (BEAM + u), y) for u, y in pts]
    at = lambda u, y: (side * (BEAM + u), y)
    band = lambda u0, y0, u1, y1: (U >= u0) & (U < u1) & (Y >= y0) & (Y < y1)
    ring = lambda u, y, r: (U - u) ** 2 + (Y - y) ** 2 < r * r
    port = side < 0
    shape = yd.poly(S(PORT if port else STAR))
    yd.add("belt", shape, 3.0 + yd.bevel(shape, 1.4, 1.6), 0, mat="belt", layer="hull")
    inset = m.inside(shape)
    deck = shape & (inset > 2.4)
    yd.add("deck", deck, 4.6 + yd.bevel(deck, 1.0, 1.4), 2.0, mat="wall", layer="hull")
    yd.paint(deck & (inset < 3.6), "strake", on=["deck"])

    ram = yd.poly(S([(22, 21), (14, 33), (-2, 43), (-11, 35), (-19, 24), (-11, 28), (0, 32), (12, 28)]))
    yd.add("ram", ram, 6.4 + yd.bevel(ram, 1.6, 1.8), 2.0, mat="copper", layer="hull")
    yd.line(S([(-9, 30.5), (0, 34.5), (10, 30.5)]), "ram", tone=-1)
    yd.line(S([(-5, 36), (-1, 38.5), (4, 36)]), "ram", tone=-1)

    cx, cy = at(0, SEAT)
    collar = yd.poly(gon(cx, cy, 18.6))
    well = yd.disc(cx, cy, 11.8)
    pan = yd.add("pan", collar, 6.4 + yd.bevel(collar, 2.2, 2.4), 1.4, mat="house", layer="hull")
    pan.top[well] = 5.8
    yd.paint(yd.disc(cx, cy, 13.2), "trim", on=["pan"])
    yd.paint(well, "pit", on=["pan"])
    for k in range(16):
        a = (k + .5) * np.pi / 8
        if k % 2:
            yd.dot(cx + 15.2 * np.cos(a), cy + 15.2 * np.sin(a), "pan", "hazard", 2)

    foot = ring(*CRANE, 6.2)
    yd.add("foot", foot, 6.2 + yd.bevel(foot, .8, 1.0), 2.0, mat="iron", layer="hull")
    yd.paint(ring(*CRANE, 4.0), "void", on=["foot"])
    hatch = band(7, -21, 14, -12)
    yd.paint(hatch, "void", on=["deck"])
    yd.paint(hatch & (((U + Y) % 3.2) < 1.6), "hazard", on=["deck"])
    for y in range(-166, 0, 13):
        yd.line(S([(-16, y), (22, y)]), "deck", tone=-1)
        for u in (-14, 14):
            yd.dot(*at(u, y + 2), "deck", "rib", 3)

    if port:
        casing = band(-14, -61, 15, -25)
        yd.add("casing", casing, 7.6 + yd.bevel(casing, 1.4, 1.6), 3.0, mat="house", layer="hull")
        for k, (u, y) in enumerate(FUNNELS):
            tube = ring(u, y, 6.2)
            part = yd.add(f"funnel{k}", tube, 15.5 + yd.bevel(tube, 1.2, 1.4), 5.0, mat="iron", layer="hull", weight=1.5)
            part.top[ring(u, y, 3.7)] = 9.0
            yd.paint(ring(u, y, 3.7), "void", on=[f"funnel{k}"])
            yd.paint(tube & ~ring(u, y, 5.4), "rust", on=[f"funnel{k}"])
        drum = band(-12, -59, -4.5, -27) & ((np.abs(Y + 43) < 13) | (((U + 8.25) / 3.75) ** 2 + ((np.abs(Y + 43) - 13) / 3) ** 2 < 1))
        yd.add("drum", drum, 8.4 + 3.4 * np.sqrt(np.clip(1 - ((U + 8.25) / 3.75) ** 2, 0, 1)), 6.0, mat="copper", layer="hull", weight=1.3)
        for y in (-52, -43, -34):
            yd.paint(drum & (np.abs(Y - y) < .7), "dull", on=["drum"])
        for k, y in enumerate((-53, -43, -33)):
            stub = band(14, y - 2.6, 31.5, y + 2.6)
            yd.add(f"stub{k}", stub, 4.4 + 2.8 * np.sqrt(np.clip(1 - ((Y - y) / 2.6) ** 2, 0, 1)), 3.0, mat="copper", layer="hull", weight=1.3)
            yd.add(f"lip{k}", band(29.5, y - 3.4, 32.5, y + 3.4), 7.6, 3.0, mat="iron", layer="hull")
            yd.paint(band(31.4, y - 1.6, 32.5, y + 1.6), "void", on=[f"lip{k}"])
        vent = band(-2.5, -57, 2, -29)
        yd.paint(vent, "soot", on=["casing"])
        yd.paint(vent & (((Y + 57) % 3.5) < 1.5), "void", on=["casing"])
        for u in (-9.2, -5.4):
            pipe = (np.abs(U - u) < 1.25) & (Y >= -103) & (Y < -61)
            yd.add(f"pipe{u}", pipe, 5.4 + 1.6 * np.sqrt(np.clip(1 - ((U - u) / 1.25) ** 2, 0, 1)), 4.4, mat="copper", layer="hull", weight=1.3)
        for y in (-96, -80, -66):
            flange = band(-11.4, y - 1, -3.2, y + 1)
            yd.add(f"flange{y}", flange, 7.6, 5.0, mat="trim", layer="hull")
        cabin = band(1, -97, 13, -82)
        yd.add("cabin", cabin, 7.2 + yd.bevel(cabin, 1.4, 1.4), 3.0, mat="house", layer="hull")
        yd.paint(band(3.5, -94.5, 10.5, -92.5), "void", on=["cabin"])
        walk = band(2, -78, 13, -66)
        yd.paint(walk, "deck", on=["deck"])
        for u in (3, 7, 11):
            yd.dot(*at(u, -72), "deck", "rib", 3)
        for y in (-100, -89, -78):
            yd.paint(band(19.6, y, 21.4, y + 7), "void", on=["deck"])
        bracket = band(-17, -114, -8, -100)
        yd.add("bracket", bracket, 5.6 + yd.bevel(bracket, .8, 1.0), 3.0, mat="house", layer="hull")
        frame = band(-10, -131, 10, -115)
        grate = yd.add("grate", frame, 6.2 + yd.bevel(frame, 1.2, 1.2), 3.0, mat="iron", layer="hull")
        pit = band(-7.5, -128.5, 7.5, -117.5)
        grate.top[pit] = 5.8
        yd.paint(pit, "void", on=["grate"])
        yd.paint(pit & (np.abs(((U + 7.5) % 3.75) - 1.9) < .55), "iron", on=["grate"])
        engine = band(-13, -173, 13, -136)
        yd.add("engine", engine, 7.0 + yd.bevel(engine, 1.4, 1.6), 3.0, mat="house", layer="hull")
        for y in range(-168, -138, 6):
            yd.line(S([(-12, y), (12, y)]), "engine", tone=-1)
    else:
        for y in (-50, -33):
            saddle = band(-15, y - 2, 15, y + 2)
            yd.add(f"saddle{y}", saddle, 5.6, 3.0, mat="iron", layer="hull")
        for k, u in enumerate((-9.5, 0, 9.5)):
            long = (np.abs(Y + 41.5) < 11) | (((U - u) / 4.1) ** 2 + ((np.abs(Y + 41.5) - 11) / 3.4) ** 2 < 1)
            tank = (np.abs(U - u) < 4.1) & long
            yd.add(f"tank{k}", tank, 5.6 + 3.8 * np.sqrt(np.clip(1 - ((U - u) / 4.1) ** 2, 0, 1)), 4.6, mat="copper", layer="hull", weight=1.3)
            for y in (-50, -33):
                yd.paint(tank & (np.abs(Y - y) < .7), "dull", on=[f"tank{k}"])
            yd.paint(tank & (np.abs(Y + 41.5) < 2.2) & (U - u > .6) & (U - u < 2.6), "patina", on=[f"tank{k}"])
            yd.paint(tank & (np.abs(Y + 54) < 1.2) & (U - u > -1) & (U - u < 2.6), "patina", on=[f"tank{k}"])
        tu, ty = TOWER
        skirt = ring(tu, ty, 19.6)
        yd.add("skirt", skirt, 6.0 + yd.bevel(skirt, 1.6, 2.0), 3.0, mat="iron", layer="hull")
        shell = ring(tu, ty, 17.0) & ~ring(tu, ty, 12.4)
        yd.add("tower", shell, 16.0 + yd.bevel(shell, 1.3, 1.3), 3.0, mat="house", layer="hull", weight=1.4)
        yd.paint(shell & ring(tu, ty, 13.6), "strake", on=["tower"])
        yd.add("mist", ring(tu, ty, 12.4), 8.2, 3.0, mat="void", layer="hull")
        for k in range(8):
            a = (k + .5) * np.pi / 4
            yd.dot(*at(tu + 16.2 * np.cos(a), ty + 16.2 * np.sin(a)), "tower", "hazard", 2)
        boom = yd.poly(S([(9.5, -63), (17, -70.5), (34.5, -98.5), (27.5, -103)]))
        yd.add("boom", boom, 8.6 + yd.bevel(boom, 1.2, 1.4), 6.0, mat="iron", layer="hull", weight=1.3)
        for k in range(5):
            yd.line(S([(13 + k * 3.6, -68 - k * 6.4), (19 + k * 3.6, -72.5 - k * 6.4)]), "boom", tone=-1)
        block = ring(31, -101, 3.8)
        yd.add("block", block, 10.4 + yd.bevel(block, 1.0, 1.2), 6.0, mat="brass", layer="hull", weight=1.4)
        post = ring(13, -66, 4.6)
        yd.add("post", post, 10.0 + yd.bevel(post, 1.0, 1.2), 3.0, mat="house", layer="hull")
        yd.paint(ring(13, -66, 2.0), "trim", on=["post"])

    if state >= 1:
        if port:
            wreck(yd, dict(
                burnt=[("casing", S([(-4, -52), (3, -55), (9, -44), (8, -30), (2, -26), (-4, -30)]))],
                torn=[("belt deck", S([(25, -92), (19, -90), (21, -86), (18, -82), (20, -78), (25, -76)]))],
                holes=[("casing", S(BOILER), 1.8)],
                ribs=[S([(-2, -46), (4, -42)]), S([(-1, -39), (5, -35)]), S([(-2, -33), (3, -30)])],
                wires=[S([(4, -47), (5, -44), (4, -42)])]))
        else:
            wreck(yd, dict(
                burnt=[("deck saddle-50 saddle-33", S([(-5, -56), (5, -57), (6, -27), (-5, -26)])), ("tower skirt", S([(6, -104), (23, -102), (24, -78), (12, -80), (8, -90)]))],
                torn=[("tower", S([(9, -103), (12, -96), (10, -93), (14, -90), (13, -86), (17, -84), (20, -86), (24, -92), (20, -102)])),
                      ("belt deck", S([(25, -40), (19, -38), (21, -34), (18, -30), (25, -27)]))],
                holes=[("tank1", S(SPLIT), 2.6)],
                ribs=[], wires=[]))
    if state >= 2:
        wreck(yd, dict(
            burnt=[("pan deck", S([(1, 31), (5, 13), (12, 7), (20, -2), (24, 4), (23, 24), (14, 35), (6, 36)])), ("ram", S([(8, 28), (23, 20), (14, 34)]))],
            torn=[("pan", S(BREACH)), ("pan ram belt deck", S(GASH))],
            holes=[("deck belt", S(BREACH), 1.6)],
            ribs=[S([(7, 29), (12, 21)]), S([(12, 31), (17, 24)]), S([(17, 29), (21, 24)]), S([(9, 5), (13, 0)])],
            wires=[S([(10, 26), (14, 27), (19, 25)])]))
        yd.paint(yd.disc(cx, cy, 13.2), "dull", on=["pan"])
        yd.paint(well, "pit", on=["pan"])
        yd.paint(deck & (inset < 3.6), "sooty", on=["deck"])
        yd.paint(ram, "dull", on=["ram"])
        for k, (u, y) in enumerate(((2, 10), (5, 17), (-3, 16))):
            yd.line(S([(u - 6, y - 3), (u + 4, y + 2)]), "pan", mat="rib", tone=2 - k % 2)
        shard = yd.poly(S(SHARD))
        yd.add("shard", shard, 4.4 + .6 * (U - 19), 3.0, mat="house", layer="hull")
        yd.paint(shard & (U + (Y - 22) * .4 < 22.6), "dull", on=["shard"])
        yd.line(S([(21.5, 30), (20, 25), (22, 21)]), "shard", tone=-1)
        for k, (plate, lean) in enumerate(((S([(-15, -23), (0, -26), (1, -9), (-14, -7)]), -1), (S([(4, -25), (17, -21), (16, -8), (5, -11)]), 1))):
            lifted = yd.poly(plate)
            yd.add(f"buckle{k}", lifted, 6.2 + .42 * lean * (U - 2), 3.0, mat="house", layer="hull")
            yd.line(plate + plate[:1], f"buckle{k}", tone=-1)
        yd.paint(yd.poly(S(RIFT)), "void", on=["deck", "pan", "belt", "buckle0", "buckle1"])
    return yd


def furnace(phase=0):
    """The middle of the ship: the blast furnace with its open hearth, gun bridges and pipe bridges out to the hulls, stack house, coolant main and the aft girder."""
    yd = Yard("mid")
    m, X, Y = yd.m, yd.X, yd.Y

    girder = yd.rect(-50.5, -112, 50.5, -102)
    yd.add("girder", girder, 4.6 + yd.bevel(girder, 1.2, 1.4), 1.0, mat="plate", layer="hull")
    for k, x in enumerate(range(-48, 48, 6)):
        yd.line([(x, -110 if k % 2 else -104), (x + 6, -104 if k % 2 else -110)], "girder", mat="rib", tone=3)
    yd.paint(girder & (np.abs(Y + 107) > 4.2), "iron", on=["girder"])
    spine = yd.rect(-3, -104, 3, -70)
    yd.add("spine", spine, 5.6 + 3.0 * np.sqrt(np.clip(1 - (X / 3) ** 2, 0, 1)), 4.0, mat="copper", layer="hull", weight=1.3)
    for y in (-97, -86, -75):
        yd.add(f"collar{y}", yd.rect(-4, y - 1, 4, y + 1), 9.4, 5.0, mat="trim", layer="hull")

    house = yd.poly([(0, -74), (11, -74), (15, -69), (15, -44), (0, -44)], mirror=True)
    yd.add("house", house, 7.0 + yd.bevel(house, 1.6, 1.8), 2.0, mat="sooty", layer="hull")
    for name, (x, y) in STACKS.items():
        tube = yd.disc(x, y, 4.9)
        part = yd.add(name, tube, 15.0 + yd.bevel(tube, 1.2, 1.4), 5.0, mat="iron", layer="hull", weight=1.5)
        part.top[yd.disc(x, y, 2.7)] = 8.0
        yd.paint(yd.disc(x, y, 2.7), "void", on=[name])
        yd.paint(tube & ~yd.disc(x, y, 4.2), "rust", on=[name])
    yd.add("strap", yd.rect(-13.4, -52.6, 13.4, -51.4), 9.0, 8.0, mat="dull", layer="hull")
    hopper = yd.rect(-5, -51, 5, -45)
    yd.paint(hopper, "void", on=["house"])
    yd.paint(hopper & (((X + 5) % 2.5) < 1.1), "soot", on=["house"])

    for side in (-1, 1):
        brace = yd.poly([(side * 15, -47), (side * 22, -47), (side * 50.5, -70), (side * 50.5, -62), (side * 25, -39)])
        yd.add(f"brace{side}", brace, 4.6 + yd.bevel(brace, 1.0, 1.2), 1.6, mat="plate", layer="hull")
        yd.line([(side * 21, -44.5), (side * 49, -66)], f"brace{side}", mat="rib", tone=3)
        saddle = yd.rect(side * 24, -11, side * 50.5, -1)
        yd.add(f"saddle{side}", saddle, 4.6 + yd.bevel(saddle, .8, 1.0), 1.6, mat="plate", layer="hull")
        duct = yd.rect(side * 24, -9.6, side * 50.5, -2.4)
        yd.add(f"duct{side}", duct, 5.2 + 3.6 * np.sqrt(np.clip(1 - ((Y + 6) / 3.6) ** 2, 0, 1)), 4.6, mat="copper", layer="hull", weight=1.3)
        for x in (30, 45):
            yd.add(f"clamp{side}{x}", yd.rect(side * x - 1, -10.4, side * x + 1, -1.6), 9.6, 4.6, mat="trim", layer="hull")
        bridge = yd.rect(side * 20, 1, side * 50.5, 23)
        yd.add(f"bridge{side}", bridge, 5.0 + yd.bevel(bridge, 1.4, 1.6), 1.0, mat="plate", layer="hull")
        yd.paint(bridge & (Y > 21.4), "trim", on=[f"bridge{side}"])
        yd.paint(yd.rect(side * 36, 2.6, side * 50, 5.4), "deck", on=[f"bridge{side}"])
        gate = yd.rect(side * 40, 9.6, side * 47, 14.4)
        yd.paint(gate, "void", on=[f"bridge{side}"])
        yd.paint(gate & (((X * side + Y) % 3.2) < 1.6), "hazard", on=[f"bridge{side}"])
        for x in range(37, 50, 3):
            yd.dot(side * x, 6.6, f"bridge{side}", "rib", 3)
        yd.line([(side * 37, 18.6), (side * 48, 18.6)], f"bridge{side}", mat="wire", tone=3)

    body = yd.poly([(0, -44), (17, -44), (26, -34), (26, 8), (20, 22), (11, 28), (8, 42), (0, 44)], mirror=True)
    drum = yd.add("drum", body, 8.6 + yd.bevel(body, 3.0, 4.0), 1.0, mat="house", layer="hull")
    hx, hy = HEARTH
    mouth = yd.rect(-hx, THROAT[1] - hy, hx, THROAT[1] + hy)
    drum.top[mouth] = 5.0
    curb = yd.rect(-hx - 4.2, THROAT[1] - hy - 4.2, hx + 4.2, THROAT[1] + hy + 4.2) & ~mouth
    yd.add("curb", curb, 12.4 + yd.bevel(curb, 1.2, 1.4), 9.0, mat="rust", layer="hull")
    yd.paint(yd.rect(-hx - 1.8, THROAT[1] - hy - 1.8, hx + 1.8, THROAT[1] + hy + 1.8), "trim", on=["curb"])
    for sx in (-1, 1):
        for sy in (-1, 1):
            lug = (np.abs(np.abs(X) - hx - 2) < 3.6) & (np.abs(Y - THROAT[1] - sy * (hy + 2)) < 3.6) & (X * sx > 0)
            yd.add(f"lug{sx}{sy}", lug, 13.6 + yd.bevel(lug, 1.0, 1.2), 9.0, mat="iron", layer="hull")
            yd.dot(sx * (hx + 2), THROAT[1] + sy * (hy + 2), f"lug{sx}{sy}", "trim", 4)
    yd.paint(mouth, "void", on=["drum"])
    for y in (-40, 14):
        yd.line([(-20, y), (20, y)], "drum", tone=-1)
    for side in (-1, 1):
        yd.line([(side * 21.6, -36), (side * 21.6, 12)], "drum", tone=-1)
        for y in (-22, 6):
            cheek = yd.rect(side * 19.4, y - 3, side * 26, y + 3)
            yd.add(f"cheek{side}{y}", cheek, 9.6 + yd.bevel(cheek, 1.2, 1.2), 4.0, mat="iron", layer="hull")
    run = yd.rect(-1.6, 30, 1.6, 44)
    drum.top[run] = 4.0
    yd.paint(run, "void", on=["drum"])
    yd.paint(body & ~np.roll(body, -int(1.5 * m.d), 0) & (Y > 33), "trim", on=["drum"])
    for name, (x, y), r, z in (("mount_l", CROWNS["crown_l"], 7.6, 6.6), ("mount_r", CROWNS["crown_r"], 7.6, 6.6), ("mount_t", TAP, 6.6, 9.6)):
        seat = yd.disc(x, y, r)
        yd.add(name, seat, z + yd.bevel(seat, .8, 1.0), 0, mat="iron", layer="hull")
        yd.paint(yd.disc(x, y, r - 2.2), "void", on=[name])

    if phase >= 1:
        wreck(yd, dict(
            burnt=[("bridge1", [(36, 2), (50, 2), (50, 23), (36, 23)]), ("duct-1 saddle-1", [(-48, -11), (-32, -11), (-32, -1), (-48, -1)])],
            torn=[("bridge1", [(39, 24), (38.5, 19.5), (36, 21), (34.5, 18), (32, 20.5), (30.5, 24)]), ("duct-1", PIPE)],
            holes=[("bridge1", TRUSS, 2.4), ("saddle-1", PIPE, 2.0)],
            ribs=[[(49, 6), (46.5, 14.5), (44, 6), (41.5, 14.5)], [(49.5, 5.6), (40, 5.6)], [(49.5, 14.8), (40, 14.8)]],
            wires=[[(-42, -8), (-40, -5.5), (-41, -3)]]))
    if phase >= 2:
        wreck(yd, dict(
            gone=["stack_3"],
            burnt=[("drum", [(13, -43), (27, -43), (27, 2), (13, 2)]), ("house", [(2, -74), (15, -74), (15, -50), (2, -50)]),
                   ("girder", [(14, -113), (40, -113), (40, -101), (14, -101)]), ("saddle1 duct1", [(26, -12), (50, -12), (50, 0), (26, 0)]),
                   ("bridge-1", [(-50, 2), (-36, 2), (-36, 23), (-50, 23)])],
            torn=[("saddle1 duct1 clamp130", [(27, -12), (30, -9), (28, -6), (31, -3), (29, 0), (37, 0), (35, -3), (38, -6), (36, -9), (39, -12)]),
                  ("girder", [(20, -113), (22, -108.5), (25, -110), (27, -107), (30, -109.5), (31, -113)]),
                  ("bridge-1", [(-45, 24), (-44, 19), (-41.5, 21), (-40, 17.5), (-37, 20), (-36, 24)])],
            holes=[("drum", CRACK, 5.0), ("house", CRATER, 3.0)],
            ribs=[[(6, -70), (9, -66.5), (12, -69)]],
            wires=[[(7, -66), (9, -64.5)]]))
        x, y = STACKS["stack_3"]
        stump = yd.poly([(x - 5, y - 2), (x - 3, y - 4.8), (x + 1, y - 4), (x + 4.4, y - 4.6), (x + 5.2, y + 1), (x + 3, y + 5), (x - 2, y + 4.2), (x - 4.8, y + 3)])
        part = yd.add("stump", stump, 8.4 + 2.2 * np.sin(X * 2.1) * np.sin(Y * 1.7), 5.0, mat="scorch", layer="hull")
        part.top[yd.disc(x, y, 2.4)] = 6.0
        yd.paint(yd.disc(x, y, 2.4), "void", on=["stump"])
    return yd


def shoot(yd, reach=14):
    f = develop(rasterise(yd.m, Pose()), reach=reach)
    f.yard = yd
    return f


def sheen(f, pal, side, state):
    """The wet sky on the outer plating: one cool pixel down a hull's outboard edge, brighter to port where the light comes from."""
    xx, yy = f.yard.grid()
    beyond = np.zeros_like(f.alpha)
    if side < 0:
        beyond[:, 1:] = f.alpha[:, :-1]
    else:
        beyond[:, :-1] = f.alpha[:, 1:]
    edge = f.alpha & ~beyond & (side * xx > BEAM + 6) & (yy < 22)
    tone = (4 if side < 0 else 3) - (state > 1)
    for y, x in zip(*np.nonzero(edge)):
        f.touch[(x, y)] = pal[f"slate{tone - ((x + y) % 7 == 0)}"]
    return f


def frames(only=None):
    """The furnace in its three phases and each hull fresh, hurt and dead."""
    pal = Palette(*PALETTE)
    pick = lambda n: (0, 1, 2) if only is None else (only,)
    return (pal, [shoot(furnace(p)) for p in pick(3)], [sheen(shoot(hull(-1, s)), pal, -1, s) for s in pick(3)],
            [sheen(shoot(hull(1, s)), pal, 1, s) for s in pick(3)])


def gutted(f, shape):
    gut = f.alpha & (f.mat == f.names.index("gut")) if "gut" in f.names else np.zeros((f.h, f.w), bool)
    return gut & f.yard.area(shape)


def glow(pal, lit):
    """What burns by its own light on the furnace: slag in the runner, embers in the stacks and the hopper, and what each wound lets out."""
    from craft.aurelia_parts import melt
    yd = lit[0].yard
    s = Sheet("bosses", "aurelia_glow", yd.w, yd.h, pal)
    s.point("pivot", *yd.pixel(0, 0))
    fire = pal.ramp("fire")
    xx, yy = yd.grid()
    for phase, f in enumerate(lit):
        first = len(s.frames)
        for k in range(4):
            img = blank(yd.w, yd.h)
            run = (np.abs(xx) <= 1) & (yy >= 30) & (yy <= 43) & f.alpha
            img[run] = (*fire[4], 255)
            img[run & ((yy + k) % 4 == 0)] = (*fire[6], 255)
            img[run & ((yy + k) % 4 == 2)] = (*fire[5], 255)
            for name, (x, y) in STACKS.items():
                if name == "stack_3" and phase == 2:
                    continue
                px, py = yd.pixel(x, y)
                img[py - 1:py + 1, px - 1:px + 1] = (*fire[2 + (k + px) % 2], 255)
            hop = (np.abs(xx) <= 4) & (yy >= -50) & (yy <= -46) & (xx % 2 == 0) & f.alpha
            img[hop] = (*fire[2], 255)
            img[hop & ((xx // 2 + k) % 3 == 0)] = (*fire[3], 255)
            if phase >= 1:
                truss = gutted(f, TRUSS)
                img[truss & ((xx * 3 + yy * 7 + k * 5) % 13 < 2)] = (*fire[3], 255)
                img[truss & ((xx * 5 + yy * 3 + k * 3) % 17 == 0)] = (*fire[5], 255)
                img[gutted(f, PIPE)] = (*fire[4 + k % 2], 255)
            if phase >= 2:
                crack = gutted(f, CRACK)
                img[crack] = melt(crack, k, pal)[crack]
                seep = (np.abs(xx - 23 - np.round(np.sin(yy * .9) * .6)) < 1) & (yy >= 0) & (yy <= 4 + k % 2) & f.alpha
                img[seep] = (*fire[4], 255)
                img[gutted(f, CRATER) & ((xx + yy * 2 + k) % 5 == 0)] = (*fire[2], 255)
            s.frame({"glow": img}, 110)
        s.tag(f"glow_{phase + 1}", first, first + 3)
    return s


def embers(pal, name, lit, side):
    """A hull's own fires: burners seen through the grate, embers down the funnels, the boiler tubes where the casing is open. A dead hull keeps a last red in its crack and under the torn collar."""
    yd = lit[0].yard
    s = Sheet("bosses", name, yd.w, yd.h, pal)
    s.point("pivot", *yd.pixel(side * BEAM, SEAT))
    fire = pal.ramp("fire")
    xx, yy = yd.grid()
    u = side * xx - BEAM
    S = lambda pts: [(side * (BEAM + a), b) for a, b in pts]
    for state, f in enumerate(lit):
        first = len(s.frames)
        for k in range(4):
            img = blank(yd.w, yd.h)
            if state == 2:
                crack = f.alpha & yd.area(S(RIFT))
                beat = (yy + k * 7) % 28
                img[crack] = (*fire[1], 255)
                img[crack & (beat < 9)] = (*fire[2], 255)
                img[crack & (beat < 3)] = (*fire[4], 255)
                hearth = gutted(f, S(BREACH)) & (yy > 21 - u * .2)
                img[hearth & ((u + yy) % 5 == 0)] = (*fire[1 + (k == 2)], 255)
                for a, b in ((8, 27), (13, 29), (18, 26), (10, 3)):
                    px, py = yd.pixel(side * (BEAM + a), b)
                    img[py, px] = (*fire[3 + (k + a) % 2], 255)
            elif side < 0:
                pit = (np.abs(u - GRATE[0]) <= 7) & (yy >= GRATE[1] - 5) & (yy <= GRATE[1] + 5) & f.alpha & ((u + 7) % 4 != 2)
                img[pit] = (*fire[3], 255)
                img[pit & ((yy + k + u // 4) % 3 == 0)] = (*fire[5], 255)
                img[pit & ((yy * 2 + k + u) % 5 == 0)] = (*fire[2], 255)
                for a, b in FUNNELS:
                    px, py = yd.pixel(side * (BEAM + a), b)
                    img[py - 1:py + 1, px - 1:px + 1] = (*fire[2 + (k + py) % 2], 255)
                if state:
                    tubes = gutted(f, S(BOILER))
                    img[tubes & ((xx + yy) % 2 == 0)] = (*fire[3], 255)
                    img[tubes & ((xx + yy + k) % 6 == 0)] = (*fire[5], 255)
            elif state:
                split = gutted(f, S(SPLIT))
                img[split & ((yy + k) % 4 == 0)] = (*pal["ivory4"], 255)
            s.frame({"glow": img}, 110)
        s.tag(("fresh", "hurt", "dead")[state], first, first + 3)
    return s


LAMPS = {
    "idle": [((x, -53.4), "amber", 1) for x in (-12, 12)] + [((-15, -73), "danger", 0), ((15, -73), "danger", 0), ((0, 43), "amber", 1), ((-50, -107), "amber", 1), ((50, -107), "amber", 1), ((0, -107), "danger", 0)]
            + [((s * x, 22), "amber", 1) for s in (-1, 1) for x in (22, 34, 46)] + [((s * 26, y), "amber", 1) for s in (-1, 1) for y in (-34, 8)],
    "warn_crown": [((s * 29 + dx, 12 + dy), "danger", 0) for s in (-1, 1) for dx, dy in ((-8.6, 0), (8.6, 0), (0, -8.6), (0, 8.6))],
    "warn_tap": [((dx, 23 + dy), "danger", 0) for dx, dy in ((-7.6, 0), (7.6, 0), (-7.6, 1), (7.6, 1))],
}
BEACONS = {
    -1: [((22, y), "amber", 1) for y in (-104, -68, -30, 14)] + [((-2, 42), "danger", 0), ((-17, -40), "amber", 1), ((7, -90), "amber", 1), ((12, -134), "danger", 0), ((-12, -134), "danger", 0)],
    1: [((20, -30), "amber", 1), ((21, 14), "amber", 1), ((-2, 42), "danger", 0), ((-17, -40), "amber", 1), ((1, -102), "danger", 0), ((19, -84), "amber", 1), ((-17, -84), "amber", 1)],
}


def lamp(img, yd, f, at, ramp, steady, bright, pal):
    x, y = yd.pixel(*at)
    if 0 <= x < yd.w and 0 <= y < yd.h and f.alpha[y, x]:
        r = pal.ramp(ramp)
        img[y, x] = (*r[len(r) - 2 if bright or steady else 1], 255)


def lights(pal, lit):
    """Unlit lamps over the furnace: sodium work lights, red stack beacons, and the warnings that flash before a gun group fires."""
    yd = lit[0].yard
    s = Sheet("bosses", "aurelia_lights", yd.w, yd.h, pal)
    s.point("pivot", *yd.pixel(0, 0))
    for phase, f in enumerate(lit):
        for tag, lamps in LAMPS.items():
            first = len(s.frames)
            for bright in (True, False):
                img = blank(yd.w, yd.h)
                for at, ramp, steady in lamps:
                    lamp(img, yd, f, at, ramp, steady, bright, pal)
                s.frame({"glow": img}, 500 if tag == "idle" else 120)
            s.tag(f"{tag}_{phase + 1}", first, first + 1)
    return s


def beacons(pal, name, lit, side):
    """A living hull's lamps, by state."""
    yd = lit[0].yard
    s = Sheet("bosses", name, yd.w, yd.h, pal)
    s.point("pivot", *yd.pixel(side * BEAM, SEAT))
    for state, f in enumerate(lit[:2]):
        first = len(s.frames)
        for bright in (True, False):
            img = blank(yd.w, yd.h)
            for (u, y), ramp, steady in BEACONS[side]:
                lamp(img, yd, f, (side * (BEAM + u), y), ramp, steady, bright, pal)
            s.frame({"glow": img}, 500)
        s.tag(("fresh", "hurt")[state], first, first + 1)
    return s


def edge(cut, whole):
    """Pixels of a piece that lay against hull which is no longer there."""
    torn = np.zeros(cut.shape, bool)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        torn |= np.roll(whole & ~cut, (dy, dx), (0, 1))
    return cut & torn


def piece(pal, name, f, cut, pivot, hearth=False):
    """A lump of the ship as it falls: its lit faces as they were, the torn edge still hot, and the furnace's halves with their firebars still red."""
    yd = f.yard
    final = colour(f, pal)
    s = Sheet("bosses", name, yd.w, yd.h, pal)
    lumps, count = ndimage.label(cut)
    cut = cut & np.isin(lumps, [n for n in range(1, count + 1) if (lumps == n).sum() >= 24])
    torn = edge(cut, f.alpha)
    deep = edge(cut & ~torn, cut)
    body = final * (cut & ~f.glow)[..., None]
    body[deep & torn] = (*pal["steel0"], 255)
    hot = blank(yd.w, yd.h)
    yy, xx = np.mgrid[0:yd.h, 0:yd.w]
    hot[torn] = (*pal["fire3"], 255)
    hot[torn & ((xx + yy) % 3 == 0)] = (*pal["fire5"], 255)
    hot[torn & ((xx * 2 + yy) % 7 == 0)] = (*pal["fire2"], 255)
    x, y = yd.grid()
    hearth = cut & ~torn & (np.abs(x - THROAT[0]) < HEARTH[0] - 1) & (np.abs(y - THROAT[1]) < HEARTH[1] - 1) if hearth else np.zeros_like(cut)
    hot[hearth] = (*pal["fire1"], 255)
    hot[hearth & ((y - THROAT[1]) % 9 == 4)] = (*pal["fire3"], 255)
    hot[hearth & ((y - THROAT[1]) % 9 == 5)] = (*pal["fire2"], 255)
    s.frame({"hull": body, "glow": hot}, 100)
    ys, xs = np.nonzero(cut)
    s.point("mass", int(xs.mean()), int(ys.mean()))
    s.point("pivot", *pivot)
    return s


CUTS = {"stern": lambda x, y, z: y < -45 + z(x), "bow": lambda x, y, z: (np.abs(x) <= 17) & (y > 13 + z(x)), "yoke_l": lambda x, y, z: x < -29 + z(y) * .4, "yoke_r": lambda x, y, z: x > 29 + z(y + 5) * .4,
        "left": lambda x, y, z: x + (y + 10) * .62 < z((y - x) * .6)}


def breakup(pal, mid, port, star):
    """How she comes apart: the stack house and girder, the bow, the bridges torn off either side, the furnace split corner to corner across its hearth, and each hull with its back broken."""
    tooth = lambda v: np.floor(v / 3) * 3
    zig = lambda v: np.round(3.2 * np.sin(tooth(v) * .83 + 1.3) + 2.2 * np.sin(tooth(v) * 2.17) + 1.3 * np.sin(tooth(v) * 4.9 + .7))
    out = []
    f = mid[2]
    x, y = f.yard.grid()
    taken = np.zeros(f.alpha.shape, bool)
    for name, cut in CUTS.items():
        part = f.alpha & cut(x, y, zig) & ~taken
        taken |= part
        out.append(piece(pal, f"aurelia_piece_{name}", f, part, f.yard.pixel(0, 0), name == "left"))
    out.append(piece(pal, "aurelia_piece_right", f, f.alpha & ~taken, f.yard.pixel(0, 0), True))
    for name, f, side in (("port", port[2], -1), ("star", star[2], 1)):
        x, y = f.yard.grid()
        fore = f.alpha & (y > -28 + zig(x))
        out.append(piece(pal, f"aurelia_piece_{name}_fore", f, fore, f.yard.pixel(side * BEAM, SEAT)))
        out.append(piece(pal, f"aurelia_piece_{name}_aft", f, f.alpha & ~fore, f.yard.pixel(side * BEAM, SEAT)))
    return out


def sheet(pal, name, lit, pivot, tags, points=()):
    yd = lit[0].yard
    s = Sheet("bosses", name, yd.w, yd.h, pal)
    for f in lit:
        s.frame(layers(f, pal, ORDER), 100)
    s.point("pivot", *yd.pixel(*pivot))
    for label, at in points:
        s.point(label, *yd.pixel(*at))
    for i, tag in enumerate(tags):
        s.tag(tag, i, i)
    return s


def build():
    pal, mid, port, star = frames()
    spots = [*CROWNS.items(), *STACKS.items(), ("tap", TAP), ("throat", THROAT), ("torch", TORCH), *[(k, v) for vents in SMOKE.values() for k, v in vents.items()]]
    on = lambda side, pts: [(k, (side * (BEAM + u), y)) for k, (u, y) in pts]
    states = ("fresh", "hurt", "dead")
    return [sheet(pal, "aurelia", mid, (0, 0), ("phase1", "phase2", "phase3"), spots), glow(pal, mid), lights(pal, mid),
            sheet(pal, "aurelia_port", port, (-BEAM, SEAT), states, on(-1, [("crane", CRANE), ("funnel_1", FUNNELS[0]), ("funnel_2", FUNNELS[1]), ("grate", GRATE), ("wound", (2, -40)), ("breach", (15, 20))])),
            sheet(pal, "aurelia_star", star, (BEAM, SEAT), states, on(1, [("crane", CRANE), ("tower", TOWER), ("wound", (15, -92)), ("vent", (0, -42)), ("breach", (15, 20))])),
            embers(pal, "aurelia_port_glow", port, -1), embers(pal, "aurelia_star_glow", star, 1),
            beacons(pal, "aurelia_port_lights", port, -1), beacons(pal, "aurelia_star_lights", star, 1),
            *breakup(pal, mid, port, star)]
