"""What arrives before a flagship does: VESPER's shadow as she comes up from astern and wheels, the sun on her, and the one feather HALCYON lets fall."""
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


def jobs():
    return {"vesper_omen": vesper_pass, "vesper_glint": vesper_glint, "halcyon_feather": halcyon_feather}
