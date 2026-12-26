"""Water thrown up, oil laid down, gun flashes and shields: shapes drawn oversize and voted down to flat palette pixels."""
import numpy as np
from scipy import ndimage

import forge
from blast import noise, vote
from palette import rgb

SCALE = 6
TILT = np.cos(np.radians(24))


class Plate:
    """An oversize canvas of colour indices. Colours are (ramp, step) pairs, painted in order."""

    def __init__(self, width, height, centre=None):
        self.width, self.height = width, height
        cx, cy = centre or (width / 2, height / 2)
        y, x = (np.mgrid[0:height * SCALE, 0:width * SCALE] + .5) / SCALE
        self.x, self.y = x - cx, y - cy
        self.cells = np.full(x.shape, -1)
        self.inks = []

    def paint(self, mask, ink):
        if ink not in self.inks:
            self.inks.append(ink)
        self.cells[mask] = self.inks.index(ink)

    def clear(self, mask):
        self.cells[mask] = -1

    def dot(self, x, y, radius, ink):
        self.paint(np.hypot(self.x - x, self.y - y) < radius, ink)

    def line(self, a, b, wide, ink, tip=None):
        """A stroke that tapers from wide at a to tip at b."""
        tip = wide if tip is None else tip
        dx, dy = b[0] - a[0], b[1] - a[1]
        size = dx * dx + dy * dy + 1e-6
        t = np.clip(((self.x - a[0]) * dx + (self.y - a[1]) * dy) / size, 0, 1)
        away = np.hypot(self.x - a[0] - t * dx, self.y - a[1] - t * dy)
        self.paint(away < wide + (tip - wide) * t, ink)

    def image(self):
        won = vote(self.cells, self.width, self.height, SCALE)
        out = np.zeros((self.height, self.width, 4), np.uint8)
        for k, ink in enumerate(self.inks):
            out[won == k] = (*rgb(*ink), 255)
        return out


def plume(width, height, tall, wide, fingers, frames, seed):
    """Fingers of spray thrown on their own arcs: thick while they climb, beads as they fall, over a patch of foam that opens and tears."""
    rng = np.random.default_rng(seed)
    centre = (width / 2, height - wide * 1.8 - 1)
    jets = []
    for k in range(fingers):
        inner = k < fingers // 3
        a = k * 2.4 + rng.uniform(-.35, .35)
        out = rng.uniform(.05, .3) if inner else rng.uniform(.9, 1.7)
        jets.append(dict(x=np.cos(a) * out, y=np.sin(a) * out, up=(rng.uniform(.82, 1.0) if inner else rng.uniform(.5, .82)),
                         fat=wide * (rng.uniform(.26, .34) if inner else rng.uniform(.17, .26)), bead=rng.uniform(.0, .14, 14)))
    jets.sort(key=lambda j: j["y"])
    big = max(width, height)
    lace = noise(big * SCALE, 2.7 * SCALE * max(1, wide / 8), seed + 3)[:height * SCALE, :width * SCALE]
    images = []
    for f in range(frames):
        t = (f + .7) / frames
        p = Plate(width, height, centre)
        r = np.hypot(p.x, p.y / TILT) / wide
        rim = .6 + 1.1 * (1 - np.exp(-3.2 * t)) + (lace - .5) * .5
        hollow = max(0, t - .22) * 1.9
        patch = (r < rim) & (r > hollow * rim * .8) & (lace > np.clip((t - .25) * 1.05, 0, .82))
        p.paint(patch, ("foam", 0))
        p.paint(patch & (r > rim - .3 * (1 - t)) & (lace > .4 + t * .3), ("foam", 1))
        drops = []
        time = t * 1.12
        for jet in jets:
            for i in range(14):
                q = (.1 + .9 * i / 13) * (1 - jet["bead"][i])
                h = 4 * tall * (q * jet["up"] ** .5 * time - time * time)
                if h < 0:
                    continue
                size = jet["fat"] * (1 - .45 * q) * (1.1 - .5 * time) * (1 + .3 * np.sin(i * 2.4 + jet["fat"] * 9) * time)
                drops.append((jet["y"] * wide * q * time * 1.3, jet["x"] * wide * q * time * 1.5, h, size))
        drops.sort()
        for shade, ink in ((.5, ("water", 6)), (.0, ("foam", 0)), (-.32, ("foam", 2))):
            for y, x, h, size in drops:
                grow = size * (1.0 if shade > -.1 else .62)
                if grow > (.8 if shade == .5 else .3):
                    p.dot(x + shade * size, y * TILT - h + shade * size, max(grow, .62), ink)
        images.append(p.image())
    return [i for i in images if (i[..., 3] > 0).sum() > 4]


def ripple(size, frames, seed=2):
    """Foam thrown out on the water by something small: a few crescents of unequal weight that spread, thin from their ends and part. Never a whole circle."""
    rng = np.random.default_rng(seed)
    arcs = [(.5 + rng.uniform(-.3, .3), 1.15, 1.5, 1), (2.7 + rng.uniform(-.3, .3), .6, 1.1, .86), (4.5 + rng.uniform(-.3, .3), .85, .8, 1.12)]
    out = []
    for f in range(frames):
        t = (f + .5) / frames
        p = Plate(size, size)
        r, turn = np.hypot(p.x, p.y / TILT), np.arctan2(p.y / TILT, p.x)
        for n, (at, half, weight, pace) in enumerate(arcs):
            if t > (.95, .6, .78)[n]:
                continue
            off = np.abs((turn - at + np.pi) % (2 * np.pi) - np.pi)
            along = np.clip(off / (half * (1 - t * .55)), 0, 1)
            thick = weight * (1.35 - t * 1.05) * (1 - along ** 2)
            away = np.abs(r - 1.5 - t * pace * size * .43)
            p.paint((along < 1) & (away < thick), ("foam", 1) if t < .45 else ("foam", 0) if t < .75 else ("water", 6))
            if t < .3:
                p.paint((along < .6) & (away < thick * .4), ("foam", 2))
        out.append(p.image())
    return out


def slick(width, height, seed):
    """Oil lies on the water as a film with nothing dark in it: it shows only where the light breaks on it, in thin bands of colour
    that follow one another round the patch, and not all the way round."""
    size = max(width, height)
    warp, bands = noise(size * SCALE, 7 * SCALE, seed)[:height * SCALE, :width * SCALE], noise(size * SCALE, 11 * SCALE, seed + 1)[:height * SCALE, :width * SCALE]
    p = Plate(width, height)
    edge = np.hypot(p.x / (width * .46), p.y / (height * .46)) + (warp - .5) * .62 + .2
    edge = np.maximum(edge, np.maximum(np.abs(p.x) / (width * .49), np.abs(p.y) / (height * .49)) ** 6)
    wide = .034 * 34 / size + .012
    for level, ink, least in ((.88, ("violet", 1), .38), (.7, ("aqua", 1), .46), (.52, ("violet", 2), .52), (.3, ("aqua", 2), .6)):
        p.paint((np.abs(edge - level) < wide) & (bands > least) & (edge > .22), ink)
    blobs, count = ndimage.label(p.cells >= 0)
    for k in range(1, count + 1):
        if (blobs == k).sum() < 5 * SCALE * SCALE:
            p.clear(blobs == k)
    return p.image()


def puffs(size, reach, lobes, frames, seed):
    """A round of smoke: swells, pales, then comes apart into its own billows, which shrink away."""
    rng = np.random.default_rng(seed)
    parts = [(k * 2.4 + rng.uniform(-.3, .3), 0 if k == 0 else rng.uniform(.5, .8), rng.uniform(.55, .75), rng.uniform(.75, 1.15)) for k in range(lobes)]
    out = []
    for f in range(frames):
        t = f / (frames - 1)
        p = Plate(size, size)
        grow = reach * (.55 + .6 * (1 - np.exp(-4 * t)))
        pale = 1 if t < .25 else 2 if t < .8 else 3
        blobs = []
        for a, far, fat, life in parts:
            left = np.clip(1.25 * life - t * 1.12, 0, 1) ** .6
            blobs.append((np.cos(a) * far * grow * (1 + t * .5), np.sin(a) * far * grow * (1 + t * .5) - t * 2, fat * grow * left))
        for shift, fat, ink in ((0, 1, ("smoke", pale)), (-.2, .74, ("smoke", pale + 1))):
            for x, y, r in blobs:
                if r > .75:
                    p.dot(x + shift * r, y + shift * r, r * fat, ink)
        out.append(p.image())
    return [i for i in out if i[..., 3].any()]


def gun_flash(size=25):
    """Sixteen headings of two frames, north first. The canvas centre sits on the gun's mouth."""
    out = []
    for k in range(16):
        a = k * np.pi / 8
        ux, uy = np.sin(a), -np.cos(a)
        at = lambda along, across: (ux * along - uy * across, uy * along + ux * across)
        for big in (True, False):
            p = Plate(size, size)
            if big:
                for ink, trim in ((("fire", 3), .5), (("fire", 4), 0), (("fire", 6), -.75)):
                    p.line(at(0, 0), at(4.2, 0), 1.5 + trim, ink, 2.6 + trim)
                    p.line(at(4, 0), at(9.5 + trim, 0), 2.4 + trim, ink, max(.1, .5 + trim * .4))
                    if trim > -.5:
                        for s in (-1, 1):
                            p.dot(*at(2.4, s * 3.1), 1.7 + trim, ink)
            else:
                p.line(at(1, 0), at(4.5, 0), 1.0, ("fire", 3), 1.7)
                p.line(at(2, 0), at(4.5, 0), .5, ("fire", 5), .9)
                p.dot(*at(8.5, .8), .8, ("fire", 4))
                p.dot(*at(6, -3.2), .7, ("fire", 3))
                p.dot(*at(5.4, 3.4), .6, ("fire", 3))
            out.append(p.image())
    return out


EIGHT = ("n", "ne", "e", "se", "s", "sw", "w", "nw")


def shell(p, radius, lit, inks, wide=1.0, facets=0):
    """The rim of a bubble, or of a ring of flat mirrors. lit is 0..1 over the canvas: brighter and thicker where it is high."""
    r = np.hypot(p.x, p.y)
    if facets:
        off = (np.arctan2(p.y, p.x) + np.pi / facets) % (2 * np.pi / facets) - np.pi / facets
        r = r * np.cos(off) / np.cos(np.pi / facets)
        lit = lit * (np.abs(off) < np.pi / facets * .8)
    p.paint((np.abs(r - radius) < wide * (.55 + .5 * lit)) & (lit > .12), inks[0])
    p.paint((np.abs(r - radius) < wide * (.35 + .6 * lit)) & (lit > .42), inks[1])
    p.paint((np.abs(r - radius) < wide * (.2 + .7 * lit)) & (lit > .74), inks[2])


def facing(p, toward, facets):
    """How squarely each point's part of the rim faces a direction, 1 to -1; with facets, one value per mirror."""
    a = np.arctan2(p.y, p.x)
    if facets:
        a = np.round(a / (2 * np.pi / facets)) * (2 * np.pi / facets)
    return np.cos(a - toward)


UPPER_LEFT = np.radians(-135)


def shield_idle(size, radius, inks, frames=8, facets=0):
    """A bubble sits in the same light as the craft inside it: bright on the upper left, a thread elsewhere, and one glint going round."""
    out = []
    for f in range(frames):
        p = Plate(size, size)
        glint = np.clip(facing(p, UPPER_LEFT + f * 2 * np.pi / frames, facets) * 6 - 5, 0, 1)
        lit = .2 + .62 * np.clip(facing(p, UPPER_LEFT, facets), 0, 1) ** 1.5 + .5 * glint
        shell(p, radius, np.clip(lit, 0, 1), inks, 1.0 if facets else .9, facets)
        out.append(p.image())
    return out


def shield_hit(size, radius, inks, facets=0):
    """Eight headings of five frames. A bubble flares in a crescent where it is struck and one ring runs across its skin; a mirror lights the
    plate that took the shot and the plates beside it."""
    out = []
    for k in range(8):
        a = k * np.pi / 4
        ux, uy = np.sin(a), -np.cos(a)
        for f in range(5):
            p = Plate(size, size)
            if facets:
                square = facing(p, np.arctan2(uy, ux), facets)
                lit = np.where(square > .95, 1 - f * .12, np.where(square > .6, .7 - f * .15, .3 - f * .07))
            else:
                angle = np.arccos(np.clip((p.x * ux + p.y * uy) / (np.hypot(p.x, p.y) + 1e-6), -1, 1))
                lit = np.clip(1.25 - angle / (.55 + f * .42), 0, 1) * (1 - f * .17)
                inside = np.hypot(p.x, p.y) < radius - .5
                away = np.hypot(p.x - ux * radius, p.y - uy * radius)
                if 0 < f < 4:
                    p.paint(inside & (np.abs(away - 2 - f * 7) < .8) & (away < radius * 1.1), inks[0])
                deep = 5.5 - f * 1.2
                flare = lambda k: inside & (np.hypot(p.x + ux * deep * k, p.y + uy * deep * k) > radius - .5)
                p.paint(flare(1), inks[min(1, 3 - f)] if f > 1 else inks[1])
                if f < 2:
                    p.paint(flare(.5), inks[2])
            shell(p, radius, lit, inks, 1.5 - f * .1, facets)
            if f < 2:
                near = radius * (np.cos(np.pi / 8) if facets else 1)
                p.dot(ux * near, uy * near, 3.4 - f * 1.4, inks[1])
                p.dot(ux * near, uy * near, 2.3 - f * 1.2, inks[2])
            out.append(p.image())
    return out


SCRAP = {"oxblood": ("oxblood", "ivory", "steel"), "harbour": ("slate", "ochre", "steel"), "crown": ("iron", "violet", "ashlar"), "monsoon": ("slate", "fire", "steel"),
         "forge": ("ivory", "smoke", "steel"), "mirror": ("chrome", "cobalt", "steel"), "steel": ("steel", "amber", "steel")}


def scraps(kind):
    """Torn plate, a bent rib and a skin panel in a fleet's own paint: hull colour, its marking, and the bare metal under both."""
    ramp, mark, bare = SCRAP[kind]

    def plate():
        m = forge.Model()
        m.slab([(-4.4, -2), (-1, -3.6), (3.8, -2.2), (2.6, .4), (4.2, 2.4), (-.6, 3.2), (-3.2, 1.6)], -.5, .7, ramp, "plate", base=3, gain=4.2, side_ramp=bare)
        m.paint(forge.rect(-1, -4, .4, 4), mark, "plate", level=3)
        return m

    def rib():
        m = forge.Model()
        m.slab(forge.rect(-5, -1.2, 1, .8), -.8, .8, bare, "rib", base=3.4, gain=4)
        m.slab([(0, -1.4), (4.6, 1.2), (3.6, 3), (-.4, .9)], -.7, .9, ramp, "rib", base=3, gain=4, side_ramp=bare)
        return m

    def shard():
        m = forge.Model()
        m.slab([(-2.6, -1.8), (2.8, -.8), (.4, 2.4)], -.5, .6, ramp, "plate", base=3.2, gain=4.4, side_ramp=bare)
        return m
    return plate, rib, shard


def debris(kind, frames=8):
    out, tags = [], []
    for name, make, size, spin in zip("abc", scraps(kind), (13, 13, 9), ((1, 1), (-1, 1), (1, -1))):
        tags.append((name, len(out), len(out) + frames - 1))
        for f in range(frames):
            t = f / frames * 360
            turn = forge.spin(heading=t * spin[0] + 20, bank=t * spin[1], pitch=25 * np.sin(np.radians(t)))
            image = forge.render(make(), (size, size), turn, centre=(size / 2, size / 2)).image()
            out.append(np.pad(image, (((13 - size) // 2,) * 2, ((13 - size) // 2,) * 2, (0, 0))))
    return out, tags


def flotsam():
    """Four pieces awash, two frames each: the second sits lower, so less of it shows."""
    out, tags = [], []
    for name, make, ramp, turn in (("plate", 0, "oxblood", 24), ("rib", 1, "steel", 70), ("panel", 0, "steel", 200), ("crate", None, "amber", 32)):
        tags.append((name, len(out), len(out) + 1))
        if make is None:
            m = forge.Model()
            m.slab(forge.rect(-3, -2.6, 3, 2.6), -1, 2.2, ramp, "crate", base=2.6, gain=4)
            m.paint(forge.rect(-3, -.5, 3, .5), ramp, "crate", shift=-1)
        else:
            m = scraps(ramp)[make]()
        for low in (0, 1):
            image = forge.render(m, (17, 17), forge.spin(heading=turn, bank=8 - 14 * low, pitch=5), centre=(8.5, 8.5 + low)).image()
            solid = image[..., 3] > 0
            foot = np.zeros_like(solid)
            foot[1:] = solid[:-1]
            foot[:, 1:] |= solid[:, :-1]
            foot[:, :-1] |= solid[:, 1:]
            collar = foot & ~solid
            y, x = np.nonzero(collar)
            keep = (x + 2 * y + low) % 5 != 0
            image[y[keep], x[keep]] = (*rgb("foam", 0), 255)
            out.append(image)
    return out, tags
