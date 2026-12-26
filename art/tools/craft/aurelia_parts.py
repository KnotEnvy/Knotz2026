"""AURELIA's moving parts: the crucibles it carries, ring guns, the tap gun, crane heads, the furnace throat and its bell, and steam."""
import numpy as np
from scipy import ndimage

import billow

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


WHITE = ("ivory2", "ivory3", "ivory5", "ivory5")
PALE = ("ivory2", "ivory3", "ivory4", "ivory4")
STEPS = (-.46, -.06, .5)


def cluster(size, lobes, pal, tones=WHITE, fringe=0, seed=0, gone=()):
    """A mass of steam: round lobes, white where the light falls and violet only under their lower right, with small puffs standing off the edge so it ends softly."""
    c, rng = size // 2, np.random.default_rng(seed)
    balls = [(c + x, c + y, r) for n, (x, y, r) in enumerate(lobes) if n not in gone]
    for x, y, r in list(balls)[:fringe * 2]:
        for _ in range(fringe):
            a = rng.uniform(0, 2 * np.pi)
            balls.append((x + np.cos(a) * (r + .6), y + np.sin(a) * (r + .6), rng.uniform(1.3, 2.1)))
    return billow.paint(billow.tones(balls, size, size, STEPS, -1), [pal[t] for t in tones])


def breath(size, pal, tones):
    sets = billow.puff((size, size), (size // 2 - 1, size // 2 + 4), 7, 5, lobes=5, reach=3.8, spread=6.2, rise=6, wind=2.5, part=.5)
    return [billow.paint(billow.tones(balls, size, size, STEPS, -1), [pal[t] for t in tones]) for balls in sets]


def steam(pal):
    """Steam: a white breath that swells, lifts and comes apart; standing billows a wall is built of, three rags of what is left, and the same breath a tone lower."""
    size = 23
    s = Sheet("bosses", "aurelia_steam", size, size, pal)
    for img in breath(size, pal, WHITE):
        s.frame({"art": img}, 90)
    walls = ([(.5, 4, 5.2), (-4.6, 1, 4.6), (4.6, 0, 4.4), (0, -3.6, 5.4), (-2.8, -1.6, 3.6)],
             [(-2.4, 4, 4.8), (4, 3.6, 4.4), (4.4, -1.6, 5.2), (-4, -2.4, 5.2), (0, 0, 4.4)],
             [(0, 4.4, 4.4), (4.8, 1.6, 4.8), (-4.8, 2.4, 4.4), (-1.6, -4, 5.2), (3.2, -3.6, 4.2), (0, 0, 3.8)],
             [(3.2, 4, 5.2), (-4, 3.6, 4.2), (-4.4, -2, 4.8), (2.4, -3.2, 5.4), (0, .4, 3.8)])
    for n, shape in enumerate(walls):
        s.frame({"art": cluster(size, shape, pal, WHITE, 2, n)}, 120)
    for k, shape in enumerate(walls[:3]):
        s.frame({"art": cluster(size, [(x * 1.25, y * 1.25, r * (.62 - k * .08)) for x, y, r in shape], pal, PALE, 0, k, gone=(k, ))}, 120)
    for img in breath(size, pal, PALE):
        s.frame({"art": img}, 90)
    s.tag("rise", 0, 6)
    s.tag("wall", 7, 10)
    s.tag("rag", 11, 13)
    s.tag("drift", 14, 20)
    return s


def curtain(pal):
    """The thin of the steam between its billows: small puffs with the water showing between, thick, then thinner, then the last of it. It tiles down the screen."""
    w, h = 45, 32
    rng = np.random.default_rng(11)
    puffs = [(4 + (n * 17) % (w - 8) + rng.uniform(-2, 2), n * h / 9 + rng.uniform(-2, 2), rng.uniform(3.4, 5)) for n in range(9)]
    s = Sheet("bosses", "aurelia_curtain", w, h, pal)
    for count, slim in ((9, 0), (7, .6), (4, 1.2)):
        balls = [(x + dx, y + dy + h + lap, r - slim) for x, y, r in puffs[:count] for lap in (-h, 0, h) for dx, dy, r in ((0, 0, r), (r * .9, r * .3, r * .7), (-r * .8, r * .5, r * .55))]
        s.frame({"art": billow.paint(billow.tones(balls, w, h * 3, STEPS, -1), [pal[t] for t in PALE])[h:2 * h]}, 200)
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


PAN = [(-14.5, -19.5), (14.5, -19.5), (14.5, 12), (11, 14.5), (9.5, 19.5), (-14.5, 19.5)]
TROUGH = (-11.5, -16.5, 11.5, 16.5)
BARS = (-8.5, 0, 8.5)
SEAMS = [[(-9, -14), (-5, -12), (-3, -13), (1, -11), (5, -12), (9, -10)], [(-8, -5), (-4, -3), (0, -5), (3, -3), (8, -4)],
         [(-9, 4), (-6, 6), (-2, 4), (2, 6), (6, 4), (9, 6)], [(-8, 13), (-3, 11), (1, 13), (5, 12)],
         [(-4, -12), (-5, -9)], [(3, -3), (4, 0)], [(-2, 4), (-1, 8)], [(5, 12), (7, 15)]]


def pan_model():
    m = Model(47, 55, density=16, solid=False)
    materials(m)
    X, Y = m.X, m.Y
    shell = m.poly(PAN)
    trough = m.rect(*TROUGH) & shell
    pan = m.add("pan", shell, 5.2 + m.bevel(shell, 1.8, 2.0), 0, mat="iron", layer="hull")
    pan.top[trough] = 2.2
    m.paint(m.rect(TROUGH[0] - 1.4, TROUGH[1] - 1.4, TROUGH[2] + 1.4, TROUGH[3] + 1.4) & shell & ~trough, "rust", on=["pan"])
    m.add("melt", trough, 3.6, 2.2, mat="pit", layer="hull")
    for n, y in enumerate(BARS):
        bar = m.rect(TROUGH[0] - 1, y - 1.1, TROUGH[2] + 1, y + 1.1) & shell
        m.add(f"bar{n}", bar, 5.0, 3.4, mat="house", layer="hull", weight=1.4)
    for sy in (-13, 6):
        for sx in (-1, 1):
            lug = m.rect(sx * 16 - 2.2, sy - 2, sx * 16 + 2.2, sy + 2)
            m.add(f"lug{sx}{sy}", lug, 6.4 + m.bevel(lug, 1.0, 1.0), 2.6, mat="plate", layer="hull", weight=1.3)
            m.dot(sx * 16.4, sy, f"lug{sx}{sy}", "trim", 2)
    for n, (x0, y0, x1, y1) in enumerate(((-14, -22.5, -11.5, -19), (10, -23.5, 12.5, -19))):
        m.add(f"rod{n}", m.rect(x0, y0, x1, y1), 7.0, 4.0, mat="copper", layer="hull", weight=1.3)
    return m


def spill(pal):
    """The furnace's hearth pan torn out with its charge still in it: brimming white and running over its broken corner, then skinning over from the walls and the firebars, the fire drawing back to the seams, and cold slag in an iron tray."""
    w, h, c = 47, 55, (23, 27)
    pose = Pose(yaw=-11)
    f = develop(rasterise(pan_model(), pose), reach=5)
    names = [p.name for p in f.model.parts]
    melt_at = f.alpha & (f.part == names.index("melt"))
    wall = ndimage.distance_transform_edt(melt_at)
    yy, xx = np.mgrid[0:h, 0:w]
    grain = np.sin(xx * 1.9 + yy * .7) * .5 + np.sin(xx * .6 - yy * 2.3 + 1.1) * .45 + np.sin((xx + yy) * 3.1) * .25
    fire, smoke = pal.ramp("fire"), pal.ramp("smoke")
    seam = np.zeros((h, w), bool)
    for line in SEAMS:
        for (ax, ay), (bx, by) in zip(line, line[1:]):
            for t in np.linspace(0, 1, 24):
                x, y = f.pixel((ax + (bx - ax) * t, ay + (by - ay) * t, 3.6))
                if 0 <= x < w and 0 <= y < h:
                    seam[y, x] = True
    seam &= melt_at
    below = np.roll(seam, (1, 1), (0, 1)) & melt_at & ~seam
    run = []
    for t in np.linspace(0, 1, 16):
        at = f.pixel((9.5 + t * 6.5, 14.5 + t * 6.5, 4.6))
        if at not in run:
            run.append(at)
    lx, ly = run[-1]
    run += [(lx + 1, ly + 1), (lx + 1, ly + 2), (lx + 2, ly + 3)]
    s = Sheet("bosses", "aurelia_spill", w, h, pal)

    def paint(img, mask, rgb):
        img[mask] = (*rgb, 255)

    def body(crust, cold):
        img = layers(f, pal, ORDER)["hull"].copy()
        paint(img, melt_at, pal["steel0"])
        skin = melt_at & crust
        paint(img, skin, smoke[1])
        paint(img, skin & below, smoke[2])
        paint(img, skin & (grain > .62) & ~seam, smoke[2])
        paint(img, skin & seam, smoke[0])
        if cold:
            paint(img, skin & below & (grain > 0), smoke[3])
        return img

    def runnel(img, glow, k, tone):
        for n, (x, y) in enumerate(run):
            on = f.alpha[y, x]
            if tone is None:
                if on:
                    img[y, x] = (*smoke[2 if n % 2 else 1], 255)
                    img[y, x + 1] = (*smoke[1], 255)
                continue
            if not on and (n + k) % 3 == 2:
                continue
            glow[y, x] = (*fire[tone], 255)
            if on:
                glow[y, x + 1] = (*fire[tone - 1], 255)

    for k in range(4):
        glow = blank(w, h)
        tone = np.where(wall > 3.4 + .5 * grain, 6, np.where(wall > 1.6, 5, 4))
        fleck = (np.sin((xx + k * 2) * .9 + yy * .4) + np.sin(yy * 1.3 - k * 1.57 + xx * .2) > 1.45) & (wall > 1.2)
        tone = np.where(fleck, 4, tone)
        glow[melt_at] = np.concatenate([fire[tone[melt_at]], np.full((melt_at.sum(), 1), 255, np.uint8)], 1)
        img = body(np.zeros((h, w), bool), False)
        runnel(img, glow, k, 6)
        s.frame({"hull": img, "glow": glow}, 110)
    stages = ((.9, 5, 4, 3, 4), (2.0, 4, 3, 3, 3), (3.3, 3, 3, 2, None), (4.6, 2, 2, 2, None), (9, None, 2, 1, None), (9, None, None, None, None))
    for k, (reach, core, edge, joint, spout) in enumerate(stages):
        crust = wall < reach + .8 * grain
        glow = blank(w, h)
        open_melt = melt_at & ~crust
        if core is not None:
            paint(glow, open_melt, fire[core])
            paint(glow, open_melt & (wall < reach + 1.6 + .8 * grain), fire[edge])
        if joint is not None:
            lit = melt_at & crust & seam & (wall > (0 if k < 4 else 1.4) + (k - 1) * .35)
            paint(glow, lit, fire[joint])
            if k == 4:
                paint(glow, lit & (grain < 0), fire[1])
        else:
            glow[c[1], c[0]] = (*fire[0], 255)
        img = body(crust, joint is None)
        runnel(img, glow, k, spout)
        s.frame({"hull": img, "glow": glow}, 420)
    s.tag("full", 0, 3)
    s.tag("cool", 4, 9)
    s.point("pivot", *c)
    s.point("mass", *c)
    s.point("lip", lx + 1, ly + 2)
    return s


def build():
    pal = Palette(*PALETTE)
    return [crucible(pal), crown(pal), turret("aurelia_tap", tap_gun, pal, 2.0), crane(pal), throat(pal), steam(pal), curtain(pal), well(pal), spill(pal)]
