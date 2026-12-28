"""Full power: the stroke that comes down on the player's aircraft, and the lightning that stays on its wings."""
import numpy as np

from blast import vote
from fireball import colourise
from lightning import absorbed, SS
from marks import arcs, save

WIDE, TALL, FOOT = 128, 456, (64, 440)
AZURE = [("azure", k) for k in (0, 1, 2, 3, 4, 4, 4)]


def wander(a, b, sway, rng, least=7):
    """A line that keeps breaking in the middle: big bends first, small ones on them."""
    a, b = np.array(a, float), np.array(b, float)
    far = np.hypot(*(b - a))
    if far < least:
        return [a, b]
    side = np.array((a[1] - b[1], b[0] - a[0])) / far
    joint = a + (b - a) * rng.uniform(.36, .64) + side * rng.uniform(-1, 1) * sway * far
    return wander(a, joint, sway * .92, rng, least)[:-1] + wander(joint, b, sway * .92, rng, least)


def tree(seed, *bends):
    rng = np.random.default_rng(seed)
    trunk = [np.array(bends[0], float)]
    for a, b in zip(bends, (*bends[1:], FOOT)):
        trunk += wander(a, b, .15, rng)[1:]
    limbs = []
    for at in (.13, .27, .42, .55, .7, .84):
        k = int(at * len(trunk))
        way = -1 if (trunk[k][0] > trunk[k - 2][0]) == (rng.random() < .8) else 1
        reach = rng.uniform(26, 62) * (1.15 - at * .5)
        tip = trunk[k] + np.array((way * reach * .8, reach))
        limb = wander(trunk[k], tip, .22, rng, 5)
        limbs.append(limb)
        half = len(limb) // 2
        limbs.append(wander(limb[half], limb[half] + np.array((way * reach * .1, reach * .55)), .24, rng, 5))
    grips = [wander(FOOT, np.array(FOOT) + np.array((np.cos(a) * r, np.sin(a) * r * .8)), .3, rng, 4)
             for a, r in zip(np.radians((8, 52, 124, 176, 214, 330)), (30, 24, 26, 32, 22, 24))]
    return trunk, limbs, grips


class Heat:
    """How far inside a burning line every fine point lies, in pixels."""

    def __init__(self):
        self.yy, self.xx = (np.mgrid[0:TALL * SS, 0:WIDE * SS] + .5) / SS
        self.deep = np.full(self.xx.shape, -9.0)

    def line(self, points, wide, tip=None, begin=0, end=1, gaps=()):
        n = len(points) - 1
        for i, (a, b) in enumerate(zip(points, points[1:])):
            k = i / n
            if not begin <= k < end or any(lo <= k < hi for lo, hi in gaps):
                continue
            r = (wide if tip is None else wide + (tip - wide) * k) * (.86 + .3 * ((i * 7) % 5) / 4) / 2
            x0, y0 = np.floor((np.minimum(a, b) - r - 4) * SS).astype(int).clip(0)
            x1, y1 = np.ceil((np.maximum(a, b) + r + 4) * SS).astype(int).clip(0)
            xx, yy = self.xx[y0:y1, x0:x1], self.yy[y0:y1, x0:x1]
            d = b - a
            t = (((xx - a[0]) * d[0] + (yy - a[1]) * d[1]) / max(1e-6, d @ d)).clip(0, 1)
            here = r - np.hypot(xx - a[0] - d[0] * t, yy - a[1] - d[1] * t)
            self.deep[y0:y1, x0:x1] = np.maximum(self.deep[y0:y1, x0:x1], here)

    def image(self, halo, band, most):
        colour = np.where(self.deep > -halo, np.clip(np.floor((self.deep + halo) / band), 0, most), -1).astype(int)
        return colourise(absorbed(vote(colour, WIDE, TALL)), AZURE)


def strike():
    """A thin leader feels its way down, the stroke burns twice along different ways and takes hold of the craft, then hangs in pieces."""
    one, two = tree(12, (40, -6), (72, 128), (50, 290)), tree(31, (86, -6), (54, 176), (82, 330))
    images = []
    for f in range(7):
        h = Heat()
        trunk, limbs, grips = two if f == 3 else one
        if f == 0:
            h.line(trunk, 1.2, .8, 0, .72)
            h.line(limbs[0], .8)
            h.line(limbs[4], .8)
            images.append(h.image(.5, .7, 2))
            continue
        if f < 4:
            h.line(trunk, (5.6, 4, 5)[f - 1], (6.6, 5, 6)[f - 1])
            for k, limb in enumerate(limbs):
                h.line(limb, (3 if k % 2 == 0 else 1.6) - (f == 2) * .6, .7)
            for grip in grips:
                h.line(grip, 3.4, .8)
            images.append(h.image(1.7, .85, 4))
        elif f == 4:
            h.line(trunk, 2.6, 3, gaps=((.2, .26), (.5, .6), (.82, .86)))
            for limb in limbs[::4]:
                h.line(limb, 1.2, .8, .3)
            for grip in grips[::2]:
                h.line(grip, 2, .8, .3)
            images.append(h.image(1, .9, 3))
        else:
            h.line(trunk, 1.4, 1.2, gaps=((0, .12), (.2, .44), (.52, .74), (.8, 1)) if f == 5 else ((0, .46), (.51, .75), (.78, 1)))
            images.append(h.image(.6, .8, 1))
    save("fx/strike", images, [("strike", 0, 6)], 60, FOOT)


WIRE = (((1.6, ("azure", 0)), (1.1, ("azure", 2)), (.5, ("azure", 4))), ((2.4, ("azure", 1)), (1.5, ("azure", 3)), (.7, ("azure", 4))))
JOBS = {"dread/strike": strike, "dread/arc": lambda: arcs("fx/dread_arc", WIRE, 29)}
