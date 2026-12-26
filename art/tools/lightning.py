"""The wraith's special: lightning drawn as crooked, forked strokes that hang for a frame and go."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

from blast import vote
from fireball import colourise

SS, SIZE = 4, 272
VIOLET = [("violet", k) for k in (1, 1, 2, 2, 3, 3, 4)]
around = lambda angle, far: (np.sin(np.radians(angle)) * far, -np.cos(np.radians(angle)) * far)


JAGS = ((0, .9, -.7, .5, -1, .4, 0), (0, -.8, .6, -1, .3, -.5, 0), (0, .5, -1, .7, -.4, .8, 0), (0, -1, .4, -.6, .9, -.3, 0))
STEPS = (0, .16, .3, .5, .66, .84, 1)


def crooked(x0, y0, x1, y1, jag, way):
    a, b = np.array((x0, y0), float), np.array((x1, y1), float)
    side = np.array((a[1] - b[1], b[0] - a[0])) / max(1e-6, np.hypot(*(b - a)))
    return np.array([a + (b - a) * at + side * jag * off for at, off in zip(STEPS, JAGS[int(round(way)) % len(JAGS)])])


def fork(x0, y0, x1, y1, wide, jag, way=0):
    """A stroke of lightning: a crooked line, thick where it starts and drawn out to a point."""
    if wide < .5:
        return None
    points = crooked(x0, y0, x1, y1, jag, way)
    heading = np.gradient(points, axis=0)
    normal = np.stack([-heading[:, 1], heading[:, 0]], 1) / np.maximum(1e-6, np.hypot(heading[:, 0], heading[:, 1]))[:, None]
    half = (wide / 2 * np.maximum(.14, (1 - np.array(STEPS)) ** .7))[:, None]
    return np.concatenate([points + normal * half, (points - normal * half)[::-1]])


def ring(x, y, r):
    a = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    return np.stack([x + r * np.cos(a), y + r * np.sin(a)], 1)


HEAT = ((1, 2.6, 6.9, .8), (3, 2.6, 6.9, .8), (4, 2.4, 6, .8), (6, 2, 4.5, .8))
CORE = ((1, 12), (2, 15), (3, 12), (4, 7))
FLASH = ((0, 0, 9), (-7, -6, 6), (8, -5, 5.5), (5, 8, 6), (-8, 5, 5), (0, -11, 4))


def strikes():
    """Two sets of bolts along different paths, and the strokes of each frame."""
    first = ((14, 130), (88, 104), (150, 124), (222, 132), (296, 110))
    second = ((50, 110), (118, 128), (186, 104), (258, 122), (332, 126))
    drawn = {k: [ring(0, 0, r)] for k, r in CORE}

    def strike(frame, bolts, wide, begin=0, reach=1.0, twigs=True, turn=0):
        for k, (angle, far) in enumerate(bolts):
            a, b = np.array(around(angle, far * begin + 4)), np.array(around(angle, far * reach))
            jag = far * .085 * reach
            strokes = [fork(*a, *b, wide, jag, k + turn)]
            if twigs:
                joint = 2 + k % 2
                start = crooked(*a, *b, jag, k + turn)[joint]
                strokes.append(fork(*start, *(start + np.array(around(angle + (36 if k % 2 else -40), far * .4 * reach))), wide * .6, jag * .6, k + joint + turn))
            drawn.setdefault(frame, []).extend(s for s in strokes if s is not None)

    strike(1, first, 14, reach=.5, twigs=False)
    strike(2, first, 17)
    strike(3, second, 15, turn=1)
    strike(4, first, 13, begin=.22, twigs=False)
    strike(5, second, 11, begin=.5, turn=1, twigs=False)
    strike(6, first, 8, begin=.74, twigs=False, turn=2)
    return drawn


def absorbed(grid):
    cells = grid.tolist()
    out = grid.copy()
    h, w = grid.shape
    for y in range(1, h - 1):
        above, row, below = cells[y - 1], cells[y], cells[y + 1]
        for x in range(1, w - 1):
            v = row[x]
            cross = (above[x], below[x], row[x - 1], row[x + 1])
            if v < 0 or v in cross:
                continue
            count = sum(line[k] == v for line in (above, row, below) for k in (x - 1, x, x + 1))
            if count < 3 or cross.count(cross[0]) >= 3:
                out[y, x] = max(sorted(set(cross)), key=cross.count)
    return out


def shifted(mask, by):
    out = np.zeros_like(mask)
    out[:-by, :-by] = mask[by:, by:]
    return out


def storm():
    drawn, images = strikes(), []
    for t in range(7):
        yy, xx = (np.mgrid[0:SIZE * SS, 0:SIZE * SS] + .5) / SS - SIZE / 2
        colour = np.full(xx.shape, -1)
        if t:
            sheet = Image.new("1", xx.shape)
            pen = ImageDraw.Draw(sheet)
            for outline in drawn[t]:
                pen.polygon([tuple(p) for p in (outline + SIZE / 2) * SS], fill=1)
            burning = np.array(sheet, bool)
            low, high, band = (np.interp(t, [k[0] for k in HEAT], [k[n] for k in HEAT]) for n in (1, 2, 3))
            depth, lean = ndimage.distance_transform_edt(burning) / SS, int(SS * .8)
            depth = np.minimum(depth, np.where(shifted(burning, lean), shifted(depth, lean), 0) + .5)
            colour[burning] = np.clip(np.floor(np.minimum(high, low + depth / band)), 0, 6)[burning]
        else:
            for trim, level in ((0, 4), (1.2, 5), (2.4, 6)):
                for x, y, r in FLASH:
                    colour[np.hypot(xx - x, yy - y) < r - trim] = level
        grid = absorbed(absorbed(vote(colour, SIZE, SIZE)))
        for k, angle in enumerate((25, 55, 84, 110, 142, 175, 206, 236, 266, 296, 325, 355)):
            born = 1 + k % 2
            fresh = (t - born) / (6 - born)
            if not 0 < fresh <= 1:
                continue
            way = np.array(around(angle, 1))
            for back, level in enumerate((5 if fresh < .4 else 4 if fresh < .75 else 3, 4 if fresh < .4 else 3 if fresh < .75 else 2)):
                x, y = np.floor(way * ((120 + (k % 3) * 6) * fresh - back * 1.2) + SIZE / 2).astype(int)
                if 0 <= x < SIZE and 0 <= y < SIZE and grid[y, x] < 0:
                    grid[y, x] = level
        images.append(colourise(grid, VIOLET))
    return images
