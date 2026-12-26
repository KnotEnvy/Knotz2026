"""What arrives before a flagship does: VESPER's shadow as she comes up from astern and wheels, the sun on her, the one feather HALCYON lets fall, and the charge AURELIA pours out of the dark."""
import numpy as np
from PIL import Image
from scipy import ndimage

import aseio
import palette
from palette import ART, rgb

PASS_SIZE, PASS_MID, PASS_STEPS, OVER = 185, 92, 9, 6
SHADE = rgb("tarnish", 0)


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
                [(f"tarnish {i}", c) for i, c in enumerate(palette.RAMPS["tarnish"])])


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


POUR_SIZE, POUR_FOOT, POUR_FRAMES = (76, 118), (68, 108), 4


def aurelia_pour():
    """A charge let go from a tap far above: one running thread of metal leaning with the light, necking into beads before it strikes, a low crown where it lands and drops beside it."""
    w, h = POUR_SIZE
    fx, fy = POUR_FOOT
    rng = np.random.default_rng(23)
    drops = [(rng.uniform(8, 100), rng.uniform(2.6, 5.5) * rng.choice((-1, 1)), rng.uniform(.6, 1.1)) for _ in range(9)]
    tongues = [(a, rng.uniform(4, 8)) for a in np.radians((-152, -124, -96, -70, -38, -12))]
    yy, xx = (np.mgrid[0:h * OVER, 0:w * OVER] + .5) / OVER
    up = fy - yy
    frames = []
    for k in range(POUR_FRAMES):
        phase = k / POUR_FRAMES
        sway = np.sin(up / 9 + phase * 2 * np.pi) * .7 * np.clip(up / 30, 0, 1)
        d = (xx - (fx - .62 * up) - sway) * .85
        wide = 1.55 + 1.0 * np.clip(up / fy, 0, 1)
        beads = np.where(up < 26, .7 + .6 * np.sin(up / 2.6 + phase * 2 * np.pi) ** 2 * (1 - up / 60), 1)
        wide = wide * beads
        inks = np.full(xx.shape, -1)
        thread = (up > 1) & (np.abs(d) < wide)
        inks[thread] = 4
        inks[thread & (d > wide * .5)] = 3
        inks[thread & (np.abs(d - wide * -.1) < wide * .62)] = 5
        inks[thread & (np.abs(d - wide * -.15) < wide * .3)] = 6
        for at, off, size in drops:
            hh = (at - phase * 26) % 104 + 2
            near = np.hypot((xx - (fx - .62 * hh) - off) * .9, (up - hh) / 1.5)
            inks[near < size] = 5 if size > .85 else 4
        for n, (a, far) in enumerate(tongues):
            out = far * (.45 + .55 * ((phase + n * .37) % 1))
            tx, ty = fx + np.cos(a) * out * 1.25, fy + np.sin(a) * out * .62
            inks[np.hypot(xx - tx, (yy - ty) * 1.2) < 1.15 - .5 * ((phase + n * .37) % 1)] = 4 if n % 2 else 5
        pool = np.hypot((xx - fx) / (6.2 + np.sin(phase * 2 * np.pi)), (yy - fy) / 2.7)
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


def jobs():
    return {"vesper_omen": vesper_pass, "vesper_glint": vesper_glint, "halcyon_feather": halcyon_feather, "aurelia_pour": aurelia_pour}
