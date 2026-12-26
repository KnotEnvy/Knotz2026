"""AURELIA's moving parts: the crucibles it carries, ring guns, the tap gun, crane heads, the furnace throat and its bell, and steam."""
import numpy as np

from craft.aurelia import PALETTE, disc, gon, materials
from craft.vesper_parts import turret
from sculpt import Model, Palette, Pose, Sheet, colour, develop, layers, rasterise
from sculpt.canvas import blank

ORDER = ("hull", "markings", "finish", "glow")


def melt(shape, k, pal, cool=0, core=None):
    """Liquid metal from above: a bright skin with slow cells drifting on it, white where it is deepest."""
    h, w = shape.shape
    yy, xx = np.mgrid[0:h, 0:w]
    fire = pal.ramp("fire")
    ys, xs = np.nonzero(shape)
    cx, cy = core or (xs.mean(), ys.mean())
    reach = max(1.0, np.hypot(xs - cx, ys - cy).max())
    cells = np.sin(xx * .8 + k * 1.57) + np.sin(yy * .95 - k * 1.57) + np.sin((xx - yy) * .55 + k * 3.14)
    d = np.hypot(xx - cx, yy - cy) / reach
    tone = np.where(cells > 1.3, 6, np.where(cells > -.1, 5, np.where(cells > -1.6, 4, 3)))
    tone = np.where(d > .8, np.minimum(tone, 4), tone)
    tone = np.where(d < .3, np.maximum(tone, 5), tone)
    tone = np.clip(tone - cool, 1, 6)
    img = blank(w, h)
    img[shape] = np.concatenate([fire[tone[shape]], np.full((shape.sum(), 1), 255, np.uint8)], 1)
    return img


def crucible_model(breach=False):
    m = Model(27, 27, density=16, solid=False)
    materials(m)
    X, Y = m.X, m.Y
    shell = m.poly(gon(0, 0, 14.2))
    if breach:
        shell &= ~m.poly([(-4.6, 14), (-3.4, 8.2), (-1.2, 9.8), (.6, 7.4), (2.6, 9.6), (4.2, 8), (5, 14)])
    pot = m.add("shell", shell, 4.6 + m.bevel(shell, 2.0, 2.2), 0, mat="iron", layer="hull")
    lip, pool = m.poly(gon(0, 0, 12.2)), m.poly(gon(0, 0, 10.2))
    pot.top[pool] = 2.0
    m.paint(lip, "copper", on=["shell"])
    m.paint(pool, "pit", on=["shell"])
    m.add("melt", pool & shell, 2.0, 1.0, mat="pit", layer="hull")
    for sx in (-1, 1):
        for sy in (-1, 1):
            lug = m.rect(sx * 8.2 - 1.9, sy * 8.2 - 1.9, sx * 8.2 + 1.9, sy * 8.2 + 1.9) & shell
            m.add(f"lug{sx}{sy}", lug, 7.2, 4.0, mat="house", layer="hull")
        yoke = m.rect(sx * 11.6 - 2.2, -3.4, sx * 11.6 + 2.2, 3.4)
        m.add(f"yoke{sx}", yoke, 8.4 + m.bevel(yoke, 1.0, 1.0), 4.0, mat="iron", layer="hull", weight=1.2)
        m.dot(sx * 11.4, 0, f"yoke{sx}", "trim", 2)
    bail = m.rect(-11, -1.8, 11, 1.8)
    m.add("bail", bail, 8.0 + m.bevel(bail, 1.0, 1.0), 6.6, mat="iron", layer="hull", weight=1.5)
    block = m.poly(gon(0, 0, 3.6))
    m.add("hook", block, 9.6 + m.bevel(block, 1.2, 1.2), 7.0, mat="brass", layer="hull", weight=1.5)
    return m


CRACKS = [[(-10, -6), (-8, -7), (-7, -9), (-5, -10)], [(8, 5), (10, 6), (9, 8), (11, 9)], [(-12, 4), (-10, 5), (-11, 7), (-9, 9)]]


def crucible(pal):
    """A reactor vessel on its bail, seen from above: an iron octagon lined with copper, whole, cracked and weeping, breached and pouring, and the cold shell."""
    s = Sheet("bosses", "aurelia_crucible", 27, 27, pal)
    whole, broken = (develop(rasterise(crucible_model(b), Pose()), reach=5) for b in (False, True))
    yy, xx = np.mgrid[0:27, 0:27]

    def pool(f):
        return f.alpha & (f.part == [p.name for p in f.model.parts].index("melt"))

    def crust(shape):
        wall = broken.alpha & (broken.part == [p.name for p in broken.model.parts].index("shell")) & ~pool(broken)
        rim = np.zeros_like(shape)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            rim |= np.roll(wall, (dy, dx), (0, 1))
        return shape & rim

    def dress(f, cracks):
        body = layers(f, pal, ORDER)
        img = body["hull"]
        for line in CRACKS[:cracks]:
            for x, y in line:
                img[y + 13, x + 13] = (*pal["steel0"], 255)
        return body

    for k in range(4):
        body = dress(whole, 0)
        body["glow"] = melt(pool(whole), k, pal)
        s.frame(body, 140)
    for k in range(4):
        body = dress(whole, 3)
        glow = melt(pool(whole), k, pal, cool=1)
        for x, y, tone in ((-10, 5, 4), (-11, 6, 4), (-11, 7, 3), (9, 6, 4), (10, 7, 3 + k % 2)):
            glow[y + 13, x + 13] = (*pal.rgb("fire", tone), 255)
        body["glow"] = glow
        s.frame(body, 110)
    for k in range(4):
        body = dress(broken, 3)
        left = pool(broken) & (yy > 14 + k)
        glow = melt(left, k, pal, cool=0, core=(13, 21))
        glow[crust(pool(broken) & ~left)] = (*pal["fire2"], 255)
        run = (np.abs(xx - 13.2 - .6 * np.sin(yy * 1.3 + k * 1.57)) < 2.2 - (yy - 21) * .12) & (yy >= 21) & (yy < 27)
        glow[run] = (*pal["fire5"], 255)
        glow[run & (np.abs(xx - 13) < 1)] = (*pal["fire6"], 255)
        body["glow"] = glow
        s.frame(body, 90)
    body = dress(broken, 3)
    glow = blank(27, 27)
    glow[crust(pool(broken))] = (*pal["fire1"], 255)
    glow[crust(pool(broken)) & (yy > 15)] = (*pal["fire2"], 255)
    glow[pool(broken) & (yy > 20)] = (*pal["fire3"], 255)
    body["glow"] = glow
    s.frame(body, 200)
    s.tag("full", 0, 3)
    s.tag("hurt", 4, 7)
    s.tag("pour", 8, 11)
    s.tag("shell", 12, 12)
    return s


def crown_model(dead=False):
    m = Model(19, 19, density=16, solid=False)
    materials(m)
    X, Y = m.X, m.Y
    base = disc(m, 0, 0, 7.4)
    m.add("base", base, 1.6 + m.bevel(base, 1.2, 1.4), 0, mat="scorch" if dead else "iron", layer="hull")
    m.paint(base & ~disc(m, 0, 0, 6.2), "scorch" if dead else "trim", on=["base"])
    tips = []
    for k in range(4):
        a = k * np.pi / 2
        c, s = np.cos(a), np.sin(a)
        along, across = X * c + Y * s, -X * s + Y * c
        if dead and k == 1:
            continue
        stub = (along > 2.4) & (along < 8.9) & (np.abs(across) < 1.7)
        m.add(f"stub{k}", stub, 4.2, 1.4, mat="scorch" if dead else "brass", layer="hull", weight=1.6)
        m.paint(stub & (along > 7.3), "void", on=[f"stub{k}"])
        tips.append((8.0 * c, 8.0 * s, 4.2))
    cap = disc(m, 0, 0, 3.3)
    m.add("cap", cap, 5.0 + 1.6 * np.sqrt(np.clip(1 - (X ** 2 + Y ** 2) / 3.3 ** 2, 0, 1)), 2.0, mat="scorch" if dead else "dull", layer="hull", weight=1.8)
    m.paint(disc(m, 0, 0, 1.2), "void", on=["cap"])
    return m, tips


def crown(pal):
    """A ring gun: four stout nozzles on a brass-rimmed wheel that turns as it throws its rings. Hot at the tips before it fires."""
    s = Sheet("bosses", "aurelia_crown", 19, 19, pal)
    for hot in (False, True):
        m, tips = crown_model()
        cloud = m.cloud()
        for step in range(4):
            f = develop(rasterise(m, Pose(yaw=step * 22.5), cloud=cloud), reach=4)
            body = layers(f, pal, ORDER)
            if hot:
                glow = blank(19, 19)
                for tip in tips:
                    x, y = f.pixel(tip)
                    glow[y, x] = (*pal["fire5"], 255)
                    x, y = f.pixel((tip[0] * .82, tip[1] * .82, tip[2]))
                    glow[y, x] = (*pal["fire3"], 255)
                glow[9, 9] = (*pal["fire4"], 255)
                body["glow"] = glow
            s.frame(body, 90)
    m, _ = crown_model(dead=True)
    s.frame(layers(develop(rasterise(m, Pose(yaw=17)), reach=4), pal, ORDER), 200)
    s.tag("spin", 0, 3)
    s.tag("tell", 4, 7)
    s.tag("dead", 8, 8)
    return s


def tap_gun(recoil=0.0, alarm=False):
    m = Model(21, 21, density=16, solid=False)
    materials(m)
    m.material("alarm", "fire", flat=4)
    X, Y = m.X, m.Y
    slide = m.poly([(-1.7, -2), (-1.7, -7.5 + recoil), (-2.6, -9.6 + recoil), (2.6, -9.6 + recoil), (1.7, -7.5 + recoil), (1.7, -2)])
    m.add("barrel", slide, 2.2 + 1.6 * np.sqrt(np.clip(1 - (X / 2.6) ** 2, 0, 1)), 1.0, mat="brass", layer="hull", weight=1.6)
    m.paint(slide & (Y < -8.7 + recoil), "void", on=["barrel"])
    dome = (X ** 2 + (Y - .4) ** 2) < 4.3 ** 2
    m.add("dome", dome, 1.0 + 3.2 * np.sqrt(np.clip(1 - (X ** 2 + (Y - .4) ** 2) / 4.3 ** 2, 0, 1)), 0, mat="iron", layer="hull")
    m.paint(m.rect(-1.5, 1.0, 1.5, 3.0), "alarm" if alarm else "deck", on=["dome"])
    return m, (0, -10.5, 2.6)


def crane(pal):
    """The head of a deck crane, round so that it needs no turning: machinery house, a brass slewing ring, the jib's foot."""
    m = Model(15, 15, density=16, solid=False)
    materials(m)
    X, Y = m.X, m.Y
    ring = disc(m, 0, 0, 6.4)
    m.add("ring", ring, 1.6 + m.bevel(ring, 1.0, 1.0), 0, mat="dull", layer="hull")
    house = m.poly(gon(0, 0, 4.9))
    m.add("house", house, 4.0 + m.bevel(house, 1.8, 1.8), 1.0, mat="wall", layer="hull")
    m.add("pin", disc(m, 0, 0, 1.7), 7.0, 5.0, mat="trim", layer="hull", weight=1.6)
    s = Sheet("bosses", "aurelia_crane", 15, 15, pal)
    s.frame(layers(develop(rasterise(m, Pose()), reach=4), pal, ORDER), 100)
    return s


CRAZE = [[(3, 6), (5, 9), (4, 12), (7, 15), (6, 18), (9, 20), (12, 19)], [(23, 31), (21, 28), (22, 25), (19, 22), (20, 19), (17, 17), (14, 18)], [(4, 30), (7, 28), (8, 25)], [(22, 5), (19, 8), (20, 11), (18, 13)]]


def throat(pal):
    """The hearth: melt seen from above through its firebars, and the two armoured leaves that slide shut over it while the armour holds. Shut, the fire shows through the louvres; shots craze the leaves in two stages before they give."""
    w, h, cx, cy = 27, 37, 13, 18
    yy, xx = np.mgrid[0:h, 0:w]
    mouth = (np.abs(xx - cx) <= 12) & (np.abs(yy - cy) <= 17)
    bars = mouth & ((yy - cy + 18) % 9 >= 7)
    steel, brass = pal.ramp("steel"), pal.ramp("brass")
    s = Sheet("bosses", "aurelia_throat", w, h, pal)

    def frame(k, shut, ms, cracks=0):
        gap = 12.6 * (1 - shut)
        off = np.abs(xx - cx) - gap
        leaf = mouth & (off >= 0)
        slot = leaf & (off >= 2.5) & (off < 9.5) & ((yy - cy + 17) % 5 == 2)
        split = np.zeros_like(mouth)
        for line in CRAZE[:cracks * 2]:
            for (x0, y0), (x1, y1) in zip(line, line[1:]):
                n = max(abs(x1 - x0), abs(y1 - y0))
                for t in range(n + 1):
                    split[round(y0 + (y1 - y0) * t / n), round(x0 + (x1 - x0) * t / n)] = True
        if cracks > 1:
            split |= (np.hypot(xx - 9, yy - 20) < 2.6) | (np.hypot(xx - 19, yy - 21) < 2.2)
        open_ = slot | (split & leaf)
        fire = mouth & ~(leaf & ~open_)
        glow, door = melt(fire, k, pal, cool=1 if shut >= 1 and not cracks else 0, core=(cx, cy)) if fire.any() else blank(w, h), blank(w, h)
        iron = (leaf & ~open_) | (bars & ~leaf)
        door[iron] = (*steel[2], 255)
        door[bars & ~leaf] = (*steel[1], 255)
        door[bars & ~leaf & ((yy - cy + 18) % 9 == 7)] = (*steel[3], 255)
        plate = leaf & ~open_
        door[plate & ((yy - cy) + (xx - cx) < -12)] = (*steel[3], 255)
        door[plate & ((yy - cy) + (xx - cx) > 14)] = (*steel[1], 255)
        door[plate & (off < 1)] = (*brass[3], 255)
        under = np.zeros_like(slot)
        under[1:] = open_[:-1]
        door[plate & under] = (*steel[0], 255)
        if shut >= 1:
            door[plate & (xx == cx)] = (*brass[4], 255)
            door[plate & (xx == cx + 1)] = (*steel[0], 255)
            for bx, by in ((cx - 9, cy - 15), (cx + 9, cy - 15), (cx - 9, cy + 15), (cx + 9, cy + 15), (cx - 3, cy), (cx + 4, cy)):
                door[by, bx] = (*brass[4], 255)
        near = np.zeros_like(split)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            near |= np.roll(split, (dy, dx), (0, 1))
        door[plate & near & ~split] = (*steel[0], 255)
        glow[bars & ~leaf] = 0
        s.frame({"hull": door, "glow": glow}, ms)

    for k in range(4):
        frame(k, 0, 110)
    for shut in (.34, .67):
        frame(1, shut, 70)
    for cracks in (0, 1, 2):
        for k in range(4):
            frame(k, 1, 130, cracks)
    s.tag("fire", 0, 3)
    s.tag("closing", 4, 5)
    s.tag("shut", 6, 9)
    s.tag("crack_1", 10, 13)
    s.tag("crack_2", 14, 17)
    return s


def billow(size, lobes, grow, pal, bites=(), bite=0, tones=("ivory5", "ivory4", "ivory3", "ivory2"), rim=-.62):
    """A puff built of round lobes, each lit from the upper left and falling to violet shade at its lower right."""
    c = size // 2
    yy, xx = np.mgrid[0:size, 0:size]
    img = blank(size, size)
    for dx, dy, r in lobes:
        lx, ly, lr = c + dx * grow, c + dy * grow, r * grow * .78
        here = np.hypot(xx - lx, yy - ly) < lr
        turn = ((xx - lx) + (yy - ly)) / max(lr, 1)
        step = np.digitize(turn, [rim, .42, 1.02])
        for i, tone in enumerate(tones):
            img[here & (step == i)] = (*pal[tone], 255)
    for dx, dy, r in bites:
        img[np.hypot(xx - c - dx * grow, yy - c - dy * grow) < r * grow * bite] = 0
    return img


DUSK = ("ivory3", "ivory2", "ivory2", "ivory1")


def steam(pal):
    """Steam: a bright breath that swells, lifts and comes apart; standing billows in dusk tones that a wall is built of, three rags of what is left, and the same breath in dusk."""
    size = 23
    lobes = [(0, 0, 1.0), (-.55, .3, .7), (.5, .35, .75), (.1, -.6, .7), (-.3, -.35, .6)]
    bites = ((.15, .1, .5), (-.5, -.25, .32), (.55, -.3, .3), (-.2, .6, .3), (.6, .5, .25))
    breath = ((2.2, 0), (4.0, 0), (5.6, 0), (6.8, 0), (7.6, .5), (8.2, .8), (8.6, 1.05))
    s = Sheet("bosses", "aurelia_steam", size, size, pal)
    for grow, bite in breath:
        s.frame({"art": billow(size, lobes, grow, pal, bites, bite)}, 90)
    walls = ([(.1, .5, .8), (-.6, .1, .75), (.6, 0, .7), (0, -.45, .85), (-.35, -.2, .6)],
             [(-.3, .5, .75), (.5, .45, .7), (.55, -.2, .8), (-.5, -.3, .8), (0, 0, .7)],
             [(0, .55, .7), (.6, .2, .75), (-.6, .3, .7), (-.2, -.5, .8), (.4, -.45, .65), (0, 0, .6)],
             [(.4, .5, .8), (-.5, .45, .65), (-.55, -.25, .75), (.3, -.4, .85), (0, .05, .6)])
    for shape in walls:
        s.frame({"art": billow(size, shape, 8.2, pal, tones=DUSK, rim=-.76)}, 120)
    for k, shape in enumerate(walls[:3]):
        torn = [(dx * 1.1, dy * 1.1, r) for dx, dy, r in bites] + [((k - 1) * .3, .2 - k * .2, .42)]
        s.frame({"art": billow(size, shape, 8.2, pal, torn, .9 + k * .12, tones=DUSK, rim=-.76)}, 120)
    for grow, bite in breath:
        s.frame({"art": billow(size, lobes, grow, pal, bites, bite, tones=DUSK, rim=-.76)}, 90)
    s.tag("rise", 0, 6)
    s.tag("wall", 7, 10)
    s.tag("rag", 11, 13)
    s.tag("drift", 14, 20)
    return s


WISPS = [(9, 3, 8, 2), (31, 7, 10, 3), (16, 13, 7, 2), (36, 18, 8, 2), (8, 22, 9, 3), (25, 27, 10, 2), (40, 30, 5, 2), (20, 20, 5, 1), (3, 12, 4, 1)]


def curtain(pal):
    """The thin of the steam between its billows: flat wisps lying one over another with the water showing between, thick, then thinner, then the last of it."""
    w, h = 45, 32
    yy, xx = np.mgrid[0:h, 0:w]
    s = Sheet("bosses", "aurelia_curtain", w, h, pal)
    for count, slim in ((9, 0), (6, 0), (4, 1)):
        img = blank(w, h)
        for x, y, reach, half in WISPS[:count]:
            dy = (yy - y + h // 2) % h - h // 2
            dx = xx - x
            here = np.abs(dy) / (half - slim * .5 + .5) + (dx / (reach - 2 * slim)) ** 2 < 1
            img[here] = (*pal["ivory1"], 255)
            img[here & (dx < 2) & ~np.roll(here, 1, 0)] = (*pal["ivory2"], 255)
        s.frame({"art": img}, 200)
    s.tag("thick", 0, 0)
    s.tag("thin", 1, 1)
    s.tag("last", 2, 2)
    return s


def well(pal):
    """What is left in a cradle when its crucible has gone: a grate with dregs of melt going out."""
    size, c = 27, 13
    yy, xx = np.mgrid[0:size, 0:size]
    d = np.hypot(xx - c, yy - c)
    s = Sheet("bosses", "aurelia_well", size, size, pal)
    for k in range(2):
        img = blank(size, size)
        img[(d < 11) & (yy % 3 == 0) & ((xx + k) % 2 == 0) & (d > 4)] = (*pal["fire1"], 255)
        img[(d < 11) & (d > 8.6) & (xx + yy > 2 * c + 4 - k)] = (*pal["fire2"], 255)
        img[(d < 10.4) & (d > 9.2) & (xx + yy > 2 * c + 10)] = (*pal["fire3"], 255)
        s.frame({"glow": img}, 260)
    s.tag("embers", 0, 1)
    return s


POOL = [(0, 0, 30, 17), (-18, 6, 17, 11), (20, -5, 18, 10), (8, 10, 19, 9), (-10, -9, 16, 8), (32, 4, 9, 5), (-31, -1, 9, 5), (-4, 17, 9, 5)]


PLATES = [(0, 1), (15, -3), (-16, 5), (7, 11), (-8, -8),
          (26, -7), (27, 4), (-27, 1), (-22, 12), (-3, 14), (4, -13), (-19, -5), (19, -12), (18, 10),
          (35, 3), (36, -3), (33, 9), (-35, -1), (-33, 5), (-30, -6), (-10, -16), (-17, -12), (12, -15), (28, -13),
          (-6, 20), (0, 22), (12, 17), (-29, 16), (-14, 17), (25, 14), (-3, -14), (-37, 3), (40, 5), (-24, -9)]
BIG, MIDDLING = 5, 14


def spill(pal):
    """The furnace's whole charge let go on the water: it spreads white, boils, skins over from its edge, cracks into plates large and small with the fire in the joints, and goes down plate by plate."""
    w, h = 87, 59
    yy, xx = np.mgrid[0:h, 0:w]
    fire = pal.ramp("fire")
    s = Sheet("bosses", "aurelia_spill", w, h, pal)

    def depth(scale):
        d = np.full((h, w), -1.0)
        for cx, cy, rx, ry in POOL:
            d = np.maximum(d, 1 - ((xx - w // 2 - cx * scale) / (rx * scale)) ** 2 - ((yy - h // 2 - cy * scale) / (ry * scale)) ** 2)
        return d

    far = np.stack([np.hypot(xx - w // 2 - x, yy - h // 2 - y) for x, y in PLATES])
    order = np.argsort(far, 0)
    near = np.sort(far, 0)
    plate, next_plate, gap = order[0], order[1], near[1] - near[0]
    wide = (plate < MIDDLING) & (next_plate < MIDDLING)
    crack = gap < np.where(wide, 2.0, 1.0)
    lit = np.zeros_like(crack)
    lit[1:, 1:] = crack[:-1, :-1] & ~crack[1:, 1:]

    for scale in (.42, .7, .9):
        s.frame({"glow": melt(depth(scale) > 0, 0, pal)}, 80)
    full = depth(1)
    pool = full > 0
    for k in range(4):
        img = melt(pool, k, pal)
        img[pool & (full < .16)] = (*fire[3], 255)
        s.frame({"glow": img}, 110)
    stages = ((.22, .08, 0, 4, 3, range(99)), (.45, .22, 1, 4, 3, range(99)), (.8, .45, 1, 4, 3, range(99)),
              (2, 2, 2, 4, 2, range(99)), (2, 2, 3, 2, 1, range(MIDDLING + 6)), (2, 2, 3, 1, 1, (0, 1, 3, 6, 8, 11)))
    for k, (skin, broken, cool, hot, dull, afloat) in enumerate(stages):
        img = melt(pool, k, pal, cool=cool)
        crust = pool & (full < skin)
        img[crust] = (*fire[0], 255)
        img[crust & lit & (plate < MIDDLING)] = (*fire[1], 255)
        open_crack = crust & crack & (full < broken)
        img[open_crack] = (*fire[dull], 255)
        img[open_crack & wide] = (*fire[hot], 255)
        edge = pool & ~crust
        rim = edge & ~(np.roll(edge, 1, 0) & np.roll(edge, -1, 0) & np.roll(edge, 1, 1) & np.roll(edge, -1, 1))
        img[rim] = (*fire[5], 255)
        img[pool & ~np.isin(plate, list(afloat))] = 0
        if k >= 4:
            img[pool & (full < .12 * (k - 3))] = 0
        s.frame({"glow": img}, 380)
    s.tag("spread", 0, 2)
    s.tag("boil", 3, 6)
    s.tag("crust", 7, 12)
    return s


def build():
    pal = Palette(*PALETTE)
    return [crucible(pal), crown(pal), turret("aurelia_tap", tap_gun, pal, 2.0), crane(pal), throat(pal), steam(pal), curtain(pal), well(pal), spill(pal)]
