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
    shell = disc(m, 0, 0, 12.2)
    if breach:
        shell &= ~m.poly([(-4.2, 14), (-3, 8.6), (-1, 9.6), (.6, 7.6), (2.4, 9.4), (4, 8.2), (4.6, 14)])
    pot = m.add("shell", shell, 4.6 + m.bevel(shell, 2.2, 1.8), 0, mat="iron", layer="hull")
    pool = disc(m, 0, 0, 9.3)
    pot.top[pool] = 2.0
    m.paint(disc(m, 0, 0, 10.6), "trim", on=["shell"])
    m.paint(pool, "pit", on=["shell"])
    m.add("melt", pool & shell, 2.0, 1.0, mat="pit", layer="hull")
    bail = m.rect(-13, -1.7, 13, 1.7)
    m.add("bail", bail, 8.0 + m.bevel(bail, 1.0, 1.0), 6.6, mat="iron", layer="hull", weight=1.5)
    m.paint(np.abs(X) > 10.4, "dull", on=["bail"])
    block = m.poly(gon(0, 0, 3.4))
    m.add("hook", block, 9.6 + m.bevel(block, 1.2, 1.2), 7.0, mat="brass", layer="hull", weight=1.5)
    return m


CRACKS = [[(-9, -7), (-7, -8), (-6, -10)], [(8, 5), (10, 6), (9, 8), (11, 9)], [(-11, 4), (-9, 5), (-10, 7)]]


def crucible(pal):
    """A ladle of melt on its bail, seen from above: whole, cracked and weeping, breached and pouring, and the cold shell."""
    s = Sheet("bosses", "aurelia_crucible", 27, 27, pal)
    whole, broken = (develop(rasterise(crucible_model(b), Pose()), reach=5) for b in (False, True))
    yy, xx = np.mgrid[0:27, 0:27]

    def pool(f):
        return f.alpha & (f.part == [p.name for p in f.model.parts].index("melt"))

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
        dregs = pool(broken) & ~left & ((xx + yy + k) % 5 == 0)
        glow[dregs] = (*pal["fire2"], 255)
        run = (np.abs(xx - 13.2 - .6 * np.sin(yy * 1.3 + k * 1.57)) < 2.2 - (yy - 21) * .12) & (yy >= 21) & (yy < 27)
        glow[run] = (*pal["fire5"], 255)
        glow[run & (np.abs(xx - 13) < 1)] = (*pal["fire6"], 255)
        body["glow"] = glow
        s.frame(body, 90)
    body = dress(broken, 3)
    glow = blank(27, 27)
    glow[pool(broken) & ((xx * 3 + yy * 5) % 11 == 0)] = (*pal["fire2"], 255)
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


def throat(pal):
    """The furnace mouth: fire seen from above, and the two-leaved bell that slides shut over it while the armour cycles."""
    size, c, r = 25, 12, 10.6
    yy, xx = np.mgrid[0:size, 0:size]
    mouth = np.hypot(xx - c, yy - c) < r
    steel, brass = pal.ramp("steel"), pal.ramp("brass")
    s = Sheet("bosses", "aurelia_throat", size, size, pal)

    def frame(k, shut, ms):
        gap = r * (1 - shut)
        open_part = mouth & (np.abs(xx - c) < gap)
        leaf = mouth & ~open_part
        glow, door = melt(open_part, k, pal) if open_part.any() else blank(size, size), blank(size, size)
        door[leaf] = (*steel[2], 255)
        door[leaf & (yy - c < -xx + c - 1)] = (*steel[3], 255)
        door[leaf & (yy - c > -xx + c + 9)] = (*steel[1], 255)
        door[leaf & (np.abs(np.abs(xx - c) - gap) < 1)] = (*brass[3], 255)
        door[leaf & ((yy - c) % 5 == 0) & (np.abs(xx - c) > gap + 2)] = (*steel[1], 255)
        if shut >= 1:
            door[mouth & (xx == c)] = (*brass[4], 255)
            door[mouth & (xx == c + 1)] = (*steel[0], 255)
        s.frame({"hull": door, "glow": glow}, ms)

    for k in range(4):
        frame(k, 0, 110)
    for shut in (.34, .67):
        frame(1, shut, 70)
    frame(0, 1, 200)
    s.tag("fire", 0, 3)
    s.tag("closing", 4, 5)
    s.tag("shut", 6, 6)
    return s


def billow(size, lobes, grow, pal, bites=(), bite=0, dim=0):
    """A puff built of round lobes, each lit from the upper left and falling to violet shade at its lower right."""
    c = size // 2
    yy, xx = np.mgrid[0:size, 0:size]
    img = blank(size, size)
    tones = [pal[f"ivory{5 - dim - i}"] for i in range(4)]
    for dx, dy, r in lobes:
        lx, ly, lr = c + dx * grow, c + dy * grow, r * grow * .78
        here = np.hypot(xx - lx, yy - ly) < lr
        turn = ((xx - lx) + (yy - ly)) / max(lr, 1)
        step = np.digitize(turn, [-.62, .42, 1.02])
        for i, tone in enumerate(tones):
            img[here & (step == i)] = (*tone, 255)
    for dx, dy, r in bites:
        img[np.hypot(xx - c - dx * grow, yy - c - dy * grow) < r * grow * bite] = 0
    return img


def steam(pal):
    """Steam: a breath that swells, lifts and comes apart; four standing billows that make a wall of it; three rags of what is left."""
    size = 23
    lobes = [(0, 0, 1.0), (-.55, .3, .7), (.5, .35, .75), (.1, -.6, .7), (-.3, -.35, .6)]
    bites = ((.15, .1, .5), (-.5, -.25, .32), (.55, -.3, .3), (-.2, .6, .3), (.6, .5, .25))
    s = Sheet("bosses", "aurelia_steam", size, size, pal)
    for grow, bite in ((2.2, 0), (4.0, 0), (5.6, 0), (6.8, 0), (7.6, .5), (8.2, .8), (8.6, 1.05)):
        s.frame({"art": billow(size, lobes, grow, pal, bites, bite)}, 90)
    walls = ([(.1, .5, .8), (-.6, .1, .75), (.6, 0, .7), (0, -.45, .85), (-.35, -.2, .6)],
             [(-.3, .5, .75), (.5, .45, .7), (.55, -.2, .8), (-.5, -.3, .8), (0, 0, .7)],
             [(0, .55, .7), (.6, .2, .75), (-.6, .3, .7), (-.2, -.5, .8), (.4, -.45, .65), (0, 0, .6)],
             [(.4, .5, .8), (-.5, .45, .65), (-.55, -.25, .75), (.3, -.4, .85), (0, .05, .6)])
    for lobes in walls:
        s.frame({"art": billow(size, lobes, 8.2, pal, dim=1)}, 120)
    for k, lobes in enumerate(walls[:3]):
        s.frame({"art": billow(size, lobes, 8.2, pal, [(dx * 1.1, dy * 1.1, r) for dx, dy, r in bites] + [((k - 1) * .3, .2 - k * .2, .42)], .9 + k * .12, dim=1)}, 120)
    s.tag("rise", 0, 6)
    s.tag("wall", 7, 10)
    s.tag("rag", 11, 13)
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


def spill(pal):
    """The furnace's whole charge let go on the water: it spreads white, boils, then skins over in plates with the fire showing in the joints."""
    w, h = 87, 59
    yy, xx = np.mgrid[0:h, 0:w]
    fire = pal.ramp("fire")
    s = Sheet("bosses", "aurelia_spill", w, h, pal)

    def depth(scale):
        d = np.full((h, w), -1.0)
        for cx, cy, rx, ry in POOL:
            d = np.maximum(d, 1 - ((xx - w // 2 - cx * scale) / (rx * scale)) ** 2 - ((yy - h // 2 - cy * scale) / (ry * scale)) ** 2)
        return d

    seeds = [(8 + 11 * i + (5 if j % 2 else 0) + (i * 7 + j * 3) % 4, 5 + 9 * j + (i * 5 + j) % 3) for j in range(7) for i in range(8)]
    far = np.stack([np.hypot(xx - x, (yy - y) * 1.25) for x, y in seeds])
    near, plate = np.sort(far, 0), np.argmin(far, 0)
    joint = near[1] - near[0] < 1.3

    for scale in (.42, .7, .9):
        s.frame({"glow": melt(depth(scale) > 0, 0, pal)}, 80)
    full = depth(1)
    for k in range(4):
        img = melt(full > 0, k, pal)
        img[(full > 0) & (full < .16)] = (*fire[3], 255)
        s.frame({"glow": img}, 110)
    for stage, (skin, core) in enumerate(((.3, 0), (.62, 1), (2, 2), (2, 3))):
        img = melt(full > 0, stage, pal, cool=core)
        crust = (full > 0) & (full < skin)
        img[crust] = (*fire[0], 255)
        img[crust & joint] = (*fire[3 if stage < 2 else 2 if stage == 2 else 1], 255)
        if stage == 2:
            img[crust & joint & (full > .55)] = (*fire[4], 255)
        if stage == 3:
            img[crust & ((plate % 3 != 0) | (full < .2))] = 0
        s.frame({"glow": img}, 450)
    s.tag("spread", 0, 2)
    s.tag("boil", 3, 6)
    s.tag("crust", 7, 10)
    return s


def build():
    pal = Palette(*PALETTE)
    return [crucible(pal), crown(pal), turret("aurelia_tap", tap_gun, pal, 2.0), crane(pal), throat(pal), steam(pal), well(pal), spill(pal)]
