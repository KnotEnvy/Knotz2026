"""The title painting: first light under a storm deck, the wall of the storm to the right, the flight heading into it.
Layers are 880 wide (40 of bleed each side of the widest view) and 600 tall (the sea runs on below 450 for tall phones)."""
import numpy as np

import ase
import forge
import hero
from draw import Art, shift
from palette import ART
from tone import SWATCHES, c

W, H, HORIZON, SUN = 880, 600, 268, 210
YY, XX = np.mgrid[0:H, 0:W]
SIDE = np.array([-.78, -.42, .46])
BELOW = np.array([-.42, .68, .6])
FLASH_AT = (668, 150)


def deck_edge(x):
    return np.interp(x, [0, 100, 200, 300, 380, 440, 470], [174, 168, 155, 137, 116, 97, 84])


def wall_edge(y):
    return np.interp(y, [84, 100, 130, 160, 190, 220, 250, 268], [452, 444, 456, 464, 458, 472, 490, 502])


def lumps(seed):
    """Every billow of the storm, back to front: x, y, radius, darkest step, lightest step, light."""
    rng = np.random.RandomState(seed)
    out = []
    for x in range(-30, W + 80, 74):
        for y in range(-20, 150, 62):
            px, py, r = x + rng.randint(-26, 26), y + rng.randint(-18, 18), rng.randint(48, 86)
            if px < 500:
                r = min(r, deck_edge(min(px, 470)) - 16 - py)
            if r > 14:
                out.append((px, py, r, 0, 1, SIDE))
    for x in range(540, W + 80, 78):
        for y in range(120, 262, 60):
            px, py, r = x + rng.randint(-28, 28), y + rng.randint(-16, 16), rng.randint(50, 88)
            r = min(r, px - wall_edge(py) - 8)
            if r > 14:
                out.append((px, py, r, 0, 1, SIDE))
    for depth, (reach, lo, hi, r0, r1) in enumerate(((74, 0, 2, 26, 44), (42, 1, 3, 20, 34), (15, 2, 5, 14, 27))):
        for y in range(92, 262, 19 - depth * 3):
            out.append((wall_edge(y) + reach + rng.randint(-9, 9), y + rng.randint(-5, 5), rng.randint(r0, r1), lo, hi, SIDE))
    x = -14
    while x < 482:
        glow = np.exp(-((x - SUN) / 240) ** 2)
        r = rng.randint(15, 30)
        out.append((x, deck_edge(x) - r + 4 + rng.randint(-3, 4), r, 1, 2 + int(round(2.4 * glow)), BELOW))
        x += int(r * (1.0 + .5 * rng.rand()))
    x = -8
    while x < 472:
        glow = np.exp(-((x - SUN) / 240) ** 2)
        r = [6, 9, 13, 8, 17, 7, 11][rng.randint(0, 7)]
        out.append((x, deck_edge(x) - r * .5 + rng.randint(-2, 3), r, 1, 3 + int(round(2.2 * glow)), BELOW))
        x += int(r * (1.1 + .9 * rng.rand()))
    for y in range(86, 264, 11):
        out.append((wall_edge(y) + rng.randint(-3, 4), y + rng.randint(-3, 3), rng.randint(9, 17), 2, 7, SIDE))
    for x, y, r in ((444, 90, 22), (460, 124, 14), (462, 156, 25), (456, 190, 13), (474, 216, 21), (494, 246, 16), (468, 238, 8), (447, 172, 7), (436, 108, 8), (482, 258, 9)):
        out.append((x, y, r, 3, 7, SIDE))
    return out


def billow(items, flash=None):
    """Paint spheres in order; each takes its step from its angle to the light. Nothing is blended."""
    step = np.full((H, W), -1)
    for x, y, r, lo, hi, light in items:
        x0, x1, y0, y1 = max(0, int(x - r)), min(W, int(x + r) + 1), max(0, int(y - r)), min(H, int(y + r) + 1)
        if x0 >= x1 or y0 >= y1:
            continue
        nx, ny = (XX[y0:y1, x0:x1] + .5 - x) / r, (YY[y0:y1, x0:x1] + .5 - y) / r
        inside = nx * nx + ny * ny <= 1
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
        if flash is not None:
            fx, fy = flash
            reach = np.hypot(x - fx, y - fy)
            if reach < 190:
                to = np.array([fx - x, fy - y, 60.0])
                to /= np.linalg.norm(to)
                light, lo, hi = to, lo, max(hi, min(7, hi + (4 if reach < 110 else 2)))
        lum = nx * light[0] + ny * light[1] + nz * light[2]
        level = np.digitize(lum, [-.3, 0, .28, .52, .74])
        tone = np.round(lo + level / 5 * (hi - lo)).astype(int)
        block = step[y0:y1, x0:x1]
        block[inside] = tone[inside]
    return step


def sky():
    a = Art(W, H, c("dawn", 0))
    glow = np.exp(-((XX - SUN) / 300) ** 2)
    rise = HORIZON - YY
    wave = np.round(2 * np.sin(XX / 53) + 1.5 * np.sin(XX / 17 + 1.3))
    bands = [(4, 7), (17, 6), (38, 5), (62, 4), (88, 3), (114, 2), (146, 1)]
    for top, step in reversed(bands):
        a.mask((rise < top * (.3 + .7 * glow) + wave * (top > 10)) & (rise > 0), c("dawn", step))
    a.disc(SUN + .5, HORIZON + 1, 9.5, c("dawn", 7))
    bars = [(96, 242, 62, 3), (262, 228, 48, 3), (40, 214, 76, 4), (338, 250, 40, 2), (172, 196, 58, 4), (402, 236, 34, 2), (300, 204, 44, 3), (120, 176, 52, 3),
            (238, 170, 36, 2), (16, 252, 30, 2), (372, 180, 30, 3), (210, 246, 30, 2), (438, 256, 22, 2), (70, 190, 30, 2)]
    for x, y, half, thick in bars:
        lens = (np.abs(XX - x) < half) & (np.abs(YY - y) <= thick * np.sqrt(np.clip(1 - ((XX - x) / half) ** 2, 0, 1)) - .5)
        near = np.exp(-((x - SUN) / 300) ** 2)
        a.mask(lens, c("cloud", 4 if y > 215 else 3))
        a.mask(lens & ~shift(lens, 0, -1) & (np.abs(XX - x) < half * .8), c("dawn", 7 if near > .6 and y > 200 else 6 if near > .35 else 5))
    a.a[HORIZON:] = 0
    return a


def storm(flash=None):
    step = billow(lumps(11), flash)
    bare = step < 0
    step[bare & (XX > wall_edge(YY) + 10) & (YY < HORIZON)] = 1
    step[bare & (XX < 470) & (YY < deck_edge(XX) - 12)] = 1
    a = Art(W, H)
    for k in range(8):
        a.mask(step == k, c("cloud", k))
    a.a[HORIZON:] = 0
    return a, step


def rain():
    """Shafts under the storm base, slanting with the wind: thin strokes in groups, ragged at the top."""
    a = Art(W, H)
    run = XX + (YY - 200) * .45
    for n, (x, width) in enumerate(((512, 34), (566, 20), (604, 46), (668, 28), (716, 54), (790, 30), (836, 40))):
        inside = (run >= x) & (run < x + width)
        stripe = ((run - x) % 5).astype(int)
        top = 206 + ((stripe * 7 + n * 5 + ((run - x) // 5).astype(int) * 11) % 19)
        a.mask(inside & (stripe < 2) & (YY >= top) & (YY < HORIZON), c("cloud", 2))
    a.mask((XX > 506) & (YY >= HORIZON - 1) & (YY < HORIZON), c("cloud", 2))
    return a


SHIPS = [(566, 30, "carrier"), (628, 13, "picket"), (706, 22, "cruiser"), (760, 11, "picket"), (604, 9, "picket")]


def fleet():
    a = Art(W, H)
    glow = Art(W, H)
    for x, length, kind in SHIPS:
        y = HORIZON - 1
        a.rect(x, y - 1, length, 2, c("cloud", 0))
        a.rect(x + 1, y - 2, length - 3, 1, c("cloud", 0))
        if kind == "carrier":
            a.rect(x + 18, y - 5, 5, 3, c("cloud", 0))
            a.rect(x + 20, y - 7, 1, 2, c("cloud", 0))
            glow.px(x + 19, y - 4, c("fire", 4))
        elif kind == "cruiser":
            a.rect(x + 8, y - 4, 6, 2, c("cloud", 0))
            a.rect(x + 10, y - 6, 2, 2, c("cloud", 0))
            glow.px(x + 10, y - 3, c("fire", 4))
        else:
            a.rect(x + length // 2 - 1, y - 3, 3, 1, c("cloud", 0))
    return a, glow


def bolt():
    """One stroke inside the wall, with a branch; drawn bright, the cloud in front hides its root."""
    a = Art(W, H)
    main = [(676, 96), (670, 116), (680, 132), (664, 152), (672, 170), (656, 192), (662, 214), (650, 236)]
    branch = [(664, 152), (646, 164), (640, 182), (628, 190)]
    a.path(main, c("dawn", 6), t=3)
    a.path(branch, c("dawn", 6), t=2)
    a.path(main, c("fire", 6))
    a.path(branch, c("fire", 6))
    return a


def sea(frame=0):
    a = Art(W, H)
    rng = np.random.RandomState(5)
    depth = np.clip((YY - HORIZON) / 182, 0, 2.2)
    rows = [HORIZON + 1 + 182 * ((j + .5) / 30) ** 1.75 for j in range(62)]
    band = np.searchsorted(rows, YY[:, 0])
    jitter = (((band * 37 + 11) % 17) / 16 - .5)[:, None]
    lean = XX + 150 * depth + jitter * (30 + 90 * depth)
    path = np.exp(-((XX - SUN + jitter * 14) / (24 + 120 * depth)) ** 2)
    side = np.clip(1.08 - (lean - 120) / 560, 0, 1)
    value = 1.0 + 3.2 * side * (1 - .4 * np.minimum(depth, 1.3)) + 1.6 * path * (1 - .3 * np.minimum(depth, 1.3))
    crest = np.zeros((H, W))
    foam = np.zeros((H, W), bool)
    for j, y in enumerate(rows):
        if y > H + 8:
            break
        d = (y - HORIZON) / 182
        thick = 1 + 3.4 * d
        period = 12 + 150 * d
        x = -period * rng.rand() - frame * period / 8
        n = 0
        while x < W + period:
            half = period * (.2 + .16 * rng.rand())
            cy = y + (rng.rand() - .5) * thick
            x0, x1, y0, y1 = max(0, int(x - half)), min(W, int(x + half) + 1), max(0, int(cy - thick - 1)), min(H, int(cy + thick * 2 + 2))
            if x1 > x0 and y1 > y0:
                dx = (XX[y0:y1, x0:x1] + .5 - x) / half
                dy = YY[y0:y1, x0:x1] + .5 - cy
                arch = np.sqrt(np.clip(1 - dx * dx, 0, 1))
                top = (np.abs(dx) < 1) & (dy > -thick * arch) & (dy <= 0)
                under = (np.abs(dx) < .9) & (dy > 0) & (dy <= thick * .9 * arch)
                block = crest[y0:y1, x0:x1]
                block[under] = -1
                block[top] = 1
                if d > .5 and n % 3 == j % 3:
                    foam[y0:y1, x0:x1] |= (np.abs(dx) < .55) & (dy > -thick * arch) & (dy <= -thick * arch + 1 + (d > .9))
            x += period * (.8 + .5 * rng.rand())
            n += 1
    step = np.clip(np.round(value + crest * .9), 0, 6).astype(int)
    for k in range(7):
        a.mask(step == k, c("water", k) if k else c("table", 1))
    glint = (crest > 0) & (path > .5 + .3 * np.minimum(depth, 1)) & (depth < 1.2)
    a.mask(glint, c("dawn", 5))
    a.mask(glint & (path > .72 + .2 * np.minimum(depth, 1)), c("dawn", 6))
    a.mask(glint & (path > .8) & (depth < .35), c("dawn", 7))
    a.mask(foam & (step >= 2), c("foam", 1))
    a.mask(foam & (step < 2), c("water", 5))
    a.rect(0, HORIZON, 470, 1, c("dawn", 6))
    a.mask((YY == HORIZON) & (np.abs(XX - SUN) < 120), c("dawn", 7))
    a.a[:HORIZON] = 0
    return a


def scud():
    """Small lit cloud between us and the wall, flat underneath; it crosses faster than the storm."""
    a = Art(W, H)
    for cx, base, radii in ((300, 219, (5, 8, 12, 9, 13, 7, 4)), (398, 163, (4, 7, 10, 6, 4)), (136, 236, (3, 6, 9, 6, 8, 4)), (204, 205, (3, 5, 7, 4))):
        items, x = [], cx - sum(radii) * .7
        for r in radii:
            x += r * .7
            items.append((x, base - r * .55, r, 3, 7, SIDE))
            x += r * .7
        step = billow(items)
        step[base:] = -1
        for k in range(8):
            a.mask(step == k, c("cloud", k))
        a.mask((step >= 0) & (YY >= base - 2), c("cloud", 3))
        a.mask((step >= 0) & (YY == base - 1), c("cloud", 4))
    return a


FLEET = dict(kestrel=(hero.kestrel, 2.4, (190, 150), (95, 80), 30, 14), manta=(hero.manta, 1.5, (130, 100), (65, 52), 30, 10),
             wraith=(hero.wraith, 1.15, (110, 84), (55, 44), 30, 12))
NOZZLES = dict(kestrel=[(-2.8, 25.5, 5), (2.8, 25.5, 5)], manta=[(-3.4, 20, 4.8), (3.4, 20, 4.8)], wraith=[(0, 26, 4)])
TIPS = dict(kestrel=[(-23.5, 8, 2.2), (23.5, 8, 2.2)], manta=[(-27, 11, 2.2), (27, 11, 2.2)], wraith=[(-22, -6, 2.3), (22, -6, 2.3)])
KESTREL_FINISH = []


def aircraft(name):
    """Returns layers hull, canopy, glow frames (three flame states) and the trail layer."""
    make, k, size, centre, heading, bank = FLEET[name]
    r = hero.view(make(), k, size, centre, heading, bank)
    if name == "kestrel":
        gx, gy = hero.point((-.9, -15.5, 10.2), k, centre, heading, bank)
        forge.touch(r, ["YYw", ".Y."], (int(gx) - 1, int(gy)), {"Y": ("amber", 4), "w": ("fire", 6)}, layer="canopy")
        for p0, p1 in (((-.4, -6, 9.1), (-.4, 9, 8.3)),):
            (x0, y0), (x1, y1) = hero.point(p0, k, centre, heading, bank), hero.point(p1, k, centre, heading, bank)
            for t in np.linspace(0, 1, 40):
                px, py = int(x0 + (x1 - x0) * t), int(y0 + (y1 - y0) * t)
                if r.ramp[py, px] == "slate":
                    r.level[py, px] = min(4, r.level[py, px] + 1)
    hull = r.image()
    back = np.array([-np.sin(np.radians(heading)), np.cos(np.radians(heading)) * np.cos(hero.LEAN)])
    back /= np.linalg.norm(back)
    side = np.array([-back[1], back[0]])
    flames = []
    for state, (length, width) in enumerate(((1.0, 1.0), (1.25, .9), (.8, 1.1))):
        g = Art(*size)
        for p in NOZZLES[name]:
            x, y = hero.point(p, k, centre, heading, bank)
            for reach, half, colour in ((12 * k * length, 2.3 * k * width, c("fire", 2)), (9.5 * k * length, 1.8 * k * width, c("fire", 3)),
                                        (6.5 * k * length, 1.3 * k * width, c("fire", 4)), (3.4 * k * length, .8 * k * width, c("fire", 6))):
                tip = np.array([x, y]) + back * reach
                a0, a1 = np.array([x, y]) + side * half, np.array([x, y]) - side * half
                g.poly([tuple(a0), tuple(tip), tuple(a1), tuple(np.array([x, y]) - back * half * .6)], colour)
        g.a[hull[..., 3] > 0] = 0
        flames.append(g.a)
    trail = Art(size[0] + 140, size[1] + 110)
    for p in TIPS[name]:
        x, y = hero.point(p, k, centre, heading, bank)
        for n in range(int(95 * k / 2.4)):
            q = np.array([x, y]) + back * (3 + n * 1.5)
            if n % 9 not in (6, 7) or n < 20:
                trail.px(int(q[0]) + 0, int(q[1]), c("cloud", 7 if n < 14 else 6 if n < 40 else 5))
    return hull, flames, trail.a


def build(save_picture):
    quiet, base = storm()
    lit, flashed = storm(FLASH_AT)
    strike = bolt()
    strike.a[(flashed >= 2) & (XX > 600) & (YY < 120)] = 0
    glow1 = Art(W, H)
    changed = (flashed != base) & (flashed >= 0)
    glow1.a[changed] = lit.a[changed]
    glow1.blit(strike)
    glow2 = Art(W, H)
    faint = changed & (flashed - base >= 2)
    for k in range(8):
        glow2.mask(faint & (flashed - 1 == k), c("cloud", k))
    ships, lamps = fleet()
    empty = np.zeros((H, W, 4), np.uint8)
    seas = [sea(k).a for k in range(4)]
    veil = rain()
    frames = 8
    layers = [("sky", [sky().a] * frames), ("storm", [quiet.a] * frames), ("rain", [veil.a] * frames), ("fleet", [ships.a] * frames),
              ("sea", [seas[k % 4] for k in range(frames)]), ("scud", [scud().a] * frames),
              ("glow", [lamps.a, lamps.a, lamps.a, lamps.a, lamps.a, glow1.a, glow2.a, lamps.a])]
    ase.write(ART / "title/scene.aseprite", (W, H), layers, [220, 220, 220, 220, 900, 60, 110, 1400],
              [("sea", 0, 3), ("strike", 5, 6)],
              [("horizon", [(0, 0, HORIZON, W, 1)], None, None), ("sun", [(0, SUN, HORIZON, 1, 1)], None, None),
               ("wide_view", [(0, 40, 0, 800, 450)], None, None), ("phone_view", [(0, 330, 0, 270, 480)], None, None)], SWATCHES)
    for name in FLEET:
        hull, flames, trail = aircraft(name)
        make, k, size, centre, heading, bank = FLEET[name]
        file = f"hero_{name}" if name == "kestrel" else f"slot_{name}"
        big = (size[0] + 140, size[1] + 110)
        lift = lambda im: np.pad(im, ((0, 110), (140, 0), (0, 0)))
        ase.write(ART / f"title/{file}.aseprite", big, [("trail", [trail] * 3), ("hull", [lift(hull)] * 3), ("glow", [lift(f) for f in flames])], [70, 70, 70],
                  [("burn", 0, 2)], [("pivot", [(0, 140 + centre[0], centre[1], 1, 1)], None, None)], SWATCHES)
    import stills
    save_picture(stills.backdrop(800, 450), "title-scene-wide", (1,))
    save_picture(stills.backdrop(270, 480), "title-scene-phone", (1, 3))
