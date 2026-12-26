"""What arrives before a flagship does: VESPER's shadow as she comes up from astern and wheels, the sun on her, the one feather HALCYON lets fall, and the charge AURELIA pours out of the dark."""
import numpy as np
from PIL import Image
from scipy import ndimage

import aseio
import palette
from palette import ART, rgb

PASS_SIZE, PASS_MID, PASS_STEPS, OVER = 185, 92, 9, 6
SHADE = rgb("teal", 0)


def vesper_pass():
    """Her own outline from above, turning from west to south and leaning into the turn; the last is the hull's own shadow. Drawn mirrored it is a turn from the east."""
    hull = aseio.read(ART / "bosses" / "vesper.aseprite")[0][..., 3] > 0
    ys, xs = np.nonzero(hull)
    cy, cx = (ys.min() + ys.max() + 1) / 2, (xs.min() + xs.max() + 1) / 2
    side = PASS_SIZE * OVER
    frames = []
    for step in range(PASS_STEPS):
        heading = 270 - 90 * step / (PASS_STEPS - 1)
        lean = 1 - .22 * np.sin(np.pi * step / (PASS_STEPS - 1))
        yy, xx = (np.mgrid[0:side, 0:side] + .5) / OVER - PASS_MID
        turn = np.radians(heading)
        along = xx * np.sin(turn) - yy * np.cos(turn)
        across = xx * np.cos(turn) + yy * np.sin(turn)
        sx, sy = np.floor(cx - across / lean).astype(int), np.floor(cy + along).astype(int)
        inside = (sx >= 0) & (sx < hull.shape[1]) & (sy >= 0) & (sy < hull.shape[0])
        big = np.zeros((side, side), bool)
        big[inside] = hull[sy[inside], sx[inside]]
        cover = big.reshape(PASS_SIZE, OVER, PASS_SIZE, OVER).mean((1, 3))
        mask = ndimage.binary_closing(cover >= .5, np.ones((2, 2)))
        mask = ndimage.binary_opening(mask, np.ones((2, 2)))
        parts, count = ndimage.label(mask)
        if count > 1:
            sizes = ndimage.sum(mask, parts, range(1, count + 1))
            mask = np.isin(parts, [n + 1 for n, size in enumerate(sizes) if size >= 12])
        if step == PASS_STEPS - 1:
            mask[:] = False
            top, left = PASS_MID - int(cy), PASS_MID - int(cx)
            mask[top:top + hull.shape[0], left:left + hull.shape[1]] = hull
        image = np.zeros((PASS_SIZE, PASS_SIZE, 4), np.uint8)
        image[mask] = (*SHADE, 255)
        frames.append(image)
    aseio.write(ART / "bosses" / "vesper_omen.aseprite", (PASS_SIZE, PASS_SIZE), [("art", frames)], [60] * PASS_STEPS, [("turn", 0, PASS_STEPS - 1)], [("pivot", [(0, PASS_MID, PASS_MID)])],
                [(f"teal {i}", c) for i, c in enumerate(palette.RAMPS["teal"])])


GLINT_SIZE, GLINT_MID = 37, 18
GLINT_ARMS = ((3, 0), (8, 0), (16, 5), (11, 3), (5, 0))


def vesper_glint():
    """The sun caught on her plating: a four-pointed star that opens and shuts, upright arms the longer."""
    frames = []
    for reach, cross in GLINT_ARMS:
        image = np.zeros((GLINT_SIZE, GLINT_SIZE, 4), np.uint8)

        def dot(x, y, colour):
            image[GLINT_MID + y, GLINT_MID + x] = (*colour, 255)

        for d in range(1, reach + 1):
            tone = rgb("ivory", 5) if d <= reach * .4 else rgb("sodium", 4) if d <= reach * .75 else rgb("sodium", 3)
            for dx, dy in ((0, -1), (0, 1), (-1, 0), (1, 0)):
                far = d if dx == 0 else round(d * .72)
                dot(dx * far, dy * far, tone)
                if d <= reach * .3 and reach > 4:
                    for side in (-1, 1):
                        dot(dx * far + dy * side, dy * far + dx * side, rgb("sodium", 4))
        for d in range(1, cross + 1):
            for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
                dot(dx * d, dy * d, rgb("sodium", 4) if d < cross * .6 else rgb("sodium", 3))
        core = 1 if reach > 4 else 0
        for y in range(-core, core + 1):
            for x in range(-core, core + 1):
                dot(x, y, rgb("ivory", 5))
        frames.append(image)
    aseio.write(ART / "bosses" / "vesper_glint.aseprite", (GLINT_SIZE, GLINT_SIZE), [("art", frames)], [50, 50, 70, 60, 50], [("glint", 0, len(frames) - 1)], [("pivot", [(0, GLINT_MID, GLINT_MID)])],
                [(f"{ramp} {i}", c) for ramp in ("ivory", "sodium") for i, c in enumerate(palette.RAMPS[ramp])])


GROWN = 1.35
FEATHER_SIZE, FEATHER_MID = (29, 47), (14, 23)
ROOT, TIP = (9.0, 43.5), (19.0, 3.5)


def vane(u, side):
    """Half the feather's width at u along the shaft: a bare quill, a full vane, a point; the leading side is the narrower and has one split."""
    if u < .1:
        return .5
    full = np.sin(np.clip((u - .1) / .9, 0, 1) ** .62 * np.pi) ** .8
    wide = (3.4 if side < 0 else 4.8) * GROWN
    split = .55 if side > 0 and .6 < u < .68 else 1
    return max(.5, wide * full * split)


def halcyon_feather():
    """One plate of her enamel, shaped as the feather it stands for, turning about its shaft as it falls: lit face, edge, shaded face, edge."""
    w, h = FEATHER_SIZE
    yy, xx = np.mgrid[0:h * OVER, 0:w * OVER]
    yy, xx = (yy + .5) / OVER, (xx + .5) / OVER
    shaft = np.array(TIP) - np.array(ROOT)
    length = np.hypot(*shaft)
    shaft = shaft / length
    u = ((xx - ROOT[0]) * shaft[0] + (yy - ROOT[1]) * shaft[1]) / length
    off = (xx - ROOT[0]) * -shaft[1] + (yy - ROOT[1]) * shaft[0]
    half = np.vectorize(vane)(np.clip(u, 0, 1), np.sign(off))
    frames = []
    for k in range(8):
        face = np.cos(k * np.pi / 4)
        thin = max(abs(face), .14)
        inks = np.full(xx.shape, -1)
        body = (u >= 0) & (u <= 1) & (np.abs(off) < np.maximum(half * thin, .55))
        lit = face > .1
        flat = abs(face) <= .1
        inks[body] = 4 if flat else 5 if lit else 3
        if not flat:
            inks[body & (off > half * thin - 1.3) & (u > .12)] = 4 if lit else 2
            inks[body & (np.abs(off) < .55) & (u < .88)] = 3 if lit else 2
            inks[body & (u > .12) & (((u * length + off * .9) % 6.4) < .8) & (off * face > .9)] = 4 if lit else 2
        else:
            inks[body & (u < .3)] = 2
        inks[body & (u < .1)] = 3 if lit or flat else 2
        won = np.full((h, w), -1)
        blocks = inks.reshape(h, OVER, w, OVER).transpose(0, 2, 1, 3).reshape(h, w, -1)
        for y in range(h):
            for x in range(w):
                cell = blocks[y, x]
                solid = cell[cell >= 0]
                if len(solid) * 2 >= len(cell) or (flat and len(solid) * 3 >= len(cell)):
                    won[y, x] = np.bincount(solid).argmax()
        image = np.zeros((h, w, 4), np.uint8)
        for level in range(6):
            image[won == level] = (*rgb("enamel", level), 255)
        frames.append(image)
    aseio.write(ART / "bosses" / "halcyon_feather.aseprite", FEATHER_SIZE, [("art", frames)], [110] * 8, [("turn", 0, 7)], [("pivot", [(0, *FEATHER_MID)])],
                [(f"enamel {i}", c) for i, c in enumerate(palette.RAMPS["enamel"])])


POUR_SIZE, POUR_FOOT, POUR_FRAMES = (44, 118), (24, 108), 4
BANK_SIZE, BANK_MID = (52, 20), (26, 12)


def aurelia_pour():
    """A charge let go from a tap far above: a heavy uneven run of metal falling almost plumb, thinning as it falls, swelling and necking, beads breaking off its end and beside it, a low crown where it lands."""
    w, h = POUR_SIZE
    fx, fy = POUR_FOOT
    rng = np.random.default_rng(23)
    beads = [(rng.uniform(4, 104), rng.uniform(2.4, 6.5) * rng.choice((-1, 1)), rng.uniform(.7, 1.5)) for _ in range(8)]
    tongues = [(a, rng.uniform(4, 8)) for a in np.radians((-152, -124, -96, -70, -38, -12))]
    yy, xx = (np.mgrid[0:h * OVER, 0:w * OVER] + .5) / OVER
    up = fy - yy
    frames = []
    for k in range(POUR_FRAMES):
        phase = k / POUR_FRAMES
        turn = phase * 2 * np.pi
        sway = (np.sin(up / 13 + turn) * .9 + np.sin(up / 5.5 - turn * 2) * .35) * np.clip(up / 24, 0, 1)
        d = xx - (fx - .1 * up) - sway
        swell = 1 + .28 * np.sin(up / 7.3 + turn) + .2 * np.sin(up / 3.1 - turn * 2 + 1.3) + .16 * np.sin(up / 17 + 2.1)
        wide = (.75 + 2.3 * np.clip(up / fy, 0, 1) ** .8) * swell
        broken = np.clip((30 - up) / 30, 0, 1)
        wide = wide * np.where(up < 30, np.clip(1.25 * np.sin(up / 2.3 + turn * 2) ** 2 + (1 - broken) * 1.1 - broken * .25, 0, 1.3), 1)
        inks = np.full(xx.shape, -1)
        run = (up > 1) & (np.abs(d) < wide) & (wide > .45)
        inks[run] = 4
        inks[run & (d > wide * .45)] = 3
        inks[run & (np.abs(d + wide * .12) < wide * .6)] = 5
        inks[run & (np.abs(d + wide * .2) < wide * .28) & (wide > 1.1)] = 6
        for at, off, size in beads:
            hh = (at - phase * 27) % 104 + 2
            fat = size * (.6 + .5 * hh / 104)
            near = np.hypot((xx - (fx - .1 * hh) - off * (1.3 - hh / 150)), (up - hh) / 1.6)
            inks[near < fat] = 4
            inks[near < fat * .55] = 5
        for n, (a, far) in enumerate(tongues):
            out = far * (.45 + .55 * ((phase + n * .37) % 1))
            tx, ty = fx + np.cos(a) * out * 1.25, fy + np.sin(a) * out * .62
            inks[np.hypot(xx - tx, (yy - ty) * 1.2) < 1.2 - .5 * ((phase + n * .37) % 1)] = 4 if n % 2 else 5
        pool = np.hypot((xx - fx) / (6.4 + np.sin(turn)), (yy - fy) / 2.8)
        inks[pool < 1] = 4
        inks[pool < .72] = 5
        inks[pool < .4] = 6
        won = np.full((h, w), -1)
        blocks = inks.reshape(h, OVER, w, OVER).transpose(0, 2, 1, 3).reshape(h, w, -1)
        for y in range(h):
            for x in range(w):
                solid = blocks[y, x][blocks[y, x] >= 0]
                if len(solid) * 2 >= OVER * OVER:
                    won[y, x] = np.bincount(solid).argmax()
        image = np.zeros((h, w, 4), np.uint8)
        for level in range(3, 7):
            image[won == level] = (*rgb("fire", level), 255)
        frames.append(image)
    aseio.write(ART / "bosses" / "aurelia_pour.aseprite", POUR_SIZE, [("art", frames)], [70] * POUR_FRAMES, [("pour", 0, POUR_FRAMES - 1)], [("pivot", [(0, *POUR_FOOT)])],
                [(f"fire {i}", c) for i, c in enumerate(palette.RAMPS["fire"])])


def aurelia_bank():
    """Steam off the harbour where the charge went in: a low bank lying on the water, lit along its weather edge and dark beneath; then the rain through it; then what the rain leaves."""
    w, h = BANK_SIZE
    yy, xx = np.mgrid[0:h, 0:w]
    frames = []
    for state in range(3):
        for kind in range(3):
            rng = np.random.default_rng(71 + kind * 13)
            mass = np.zeros((h, w), bool)
            for i in range(7):
                cx, cy = 7 + i * 6.3 + rng.uniform(-2, 2), BANK_MID[1] + rng.uniform(-1.5, 2) - 2.2 * np.sin(np.pi * i / 6)
                rx, ry = rng.uniform(5, 8), rng.uniform(2.6, 4.6) * (.75 + .5 * np.sin(np.pi * i / 6))
                mass |= ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1
            if state:
                for _ in range(4 + state * 3):
                    x, lean, wide = rng.integers(5, w - 4), rng.integers(2, 4), 1 + (rng.random() < .3 + state * .25)
                    for y in range(h):
                        mass[y, max(0, x - y // lean):max(0, x - y // lean) + wide] = False
                mass = ndimage.binary_opening(mass, np.ones((2, 2)))
            if state == 2:
                keep = ndimage.zoom(rng.random((3, 7)), (h / 3 + 1, w / 7 + 1), order=1)[:h, :w] > .5
                mass = ndimage.binary_erosion(mass & keep, np.ones((2, 1)))
            image = np.zeros((h, w, 4), np.uint8)
            image[mass] = (*rgb("tin", 2), 255)
            under = mass & ~np.roll(mass, -1, 0)
            image[mass & (under | np.roll(under, 1, 0))] = (*rgb("tin", 1), 255)
            weather = mass & ~(np.roll(mass, 1, 0) & np.roll(mass, 1, 1))
            image[weather] = (*rgb("tin", 3), 255)
            image[weather & ~np.roll(mass, 1, 0) & (yy < BANK_MID[1] - 1)] = (*rgb("tin", 4), 255)
            frames.append(image)
    aseio.write(ART / "bosses" / "aurelia_bank.aseprite", BANK_SIZE, [("art", frames)], [120] * 9, [("thick", 0, 2), ("torn", 3, 5), ("rags", 6, 8)], [("pivot", [(0, *BANK_MID)])],
                [(f"tin {i}", c) for i, c in enumerate(palette.RAMPS["tin"])])


GLIMPSES = (("far", .8, (240, 266), 262), ("near", 1.3, (290, 350), 345))
GLIMPSE_INKS = (rgb("gale", 0), rgb("gale", 7), rgb("spray", 2), rgb("gale", 5))


def leviathan_glimpse(name, scale, size, keel):
    """Her stern as lightning shows it through the rain: the quarterdeck, the block behind it and both hulls running on out of sight, black, with the flash caught on the edges that face it and the rain falling in front. Last frame: the shape alone."""
    parts = [aseio.read(ART / "bosses" / f"leviathan_{part}.aseprite")[0] for part in ("aft", "stern")]
    whole = np.concatenate(parts, 0)
    solid = whole[..., 3] > 0
    light = whole[..., :3].astype(float) @ (.3, .59, .11)
    edge = solid & ~(np.roll(solid, 1, 1) & np.roll(solid, 1, 0))
    bright = solid & (light > np.percentile(light[solid], 93.5))
    bright = ndimage.binary_opening(bright | (edge & (light > np.percentile(light[solid], 60))), np.ones((1, 2)))
    w, h = size
    yy, xx = (np.mgrid[0:h * 4, 0:w * 4] + .5) / 4
    sx, sy = np.floor((xx - w / 2) / scale + whole.shape[1] / 2).astype(int), np.floor((yy - keel) / scale + whole.shape[0]).astype(int)
    inside = (sx >= 0) & (sx < whole.shape[1]) & (sy >= 0) & (sy < whole.shape[0])

    def shrink(mask, share):
        big = np.zeros(xx.shape, bool)
        big[inside] = mask[sy[inside], sx[inside]]
        return big.reshape(h, 4, w, 4).mean((1, 3)) >= share

    shape, rim = shrink(solid, .5), shrink(bright, .34)
    labels, count = ndimage.label(rim & shape, np.ones((3, 3)))
    sizes = ndimage.sum(rim, labels, range(1, count + 1))
    rim = np.isin(labels, [i + 1 for i, n in enumerate(sizes) if n >= 9])
    rng = np.random.default_rng(5 + int(scale * 10))
    runs = ndimage.zoom(rng.random((h // 18 + 2, w // 18 + 2)), 18, order=1)[:h, :w]
    facing = shape & (~np.roll(shape, 1, 1) | ~np.roll(shape, 1, 0))
    facing[0], facing[:, 0] = False, False
    rim |= facing & (runs > .46)
    frames = []
    for k in range(3):
        image = np.zeros((h, w, 4), np.uint8)
        image[shape] = (*GLIMPSE_INKS[0], 255)
        if k < 2:
            image[rim] = (*GLIMPSE_INKS[1], 255)
            image[rim & np.roll(rim, 1, 1) & ~np.roll(rim, -1, 1)] = (*GLIMPSE_INKS[2], 255)
            fall = np.random.default_rng(31 + k * 7 + int(scale * 10))
            for _ in range(w * h // 620):
                x, y, long = fall.integers(4, w - 2), fall.integers(0, h - 9), fall.integers(4, 9)
                for i in range(long):
                    px, py = x - i // 3, y + i
                    if shape[py, px] and not rim[py, px]:
                        image[py, px] = (*GLIMPSE_INKS[3 if i < long - 2 else 1], 255)
        frames.append(image)
    aseio.write(ART / "bosses" / f"leviathan_glimpse_{name}.aseprite", size, [("art", frames)], [60] * 3, [("flash", 0, 1), ("still", 2, 2)], [("pivot", [(0, w // 2, keel)])],
                [(f"ink {i}", c) for i, c in enumerate(GLIMPSE_INKS)])


def jobs():
    glimpses = {f"leviathan_glimpse_{name}": (lambda name=name, scale=scale, size=size, keel=keel: leviathan_glimpse(name, scale, size, keel)) for name, scale, size, keel in GLIMPSES}
    return {"vesper_omen": vesper_pass, "vesper_glint": vesper_glint, "halcyon_feather": halcyon_feather, "aurelia_pour": aurelia_pour, "aurelia_bank": aurelia_bank, **glimpses}
