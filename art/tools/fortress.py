"""Sector 3, the Crown: a drowned caldera and the fortress on its rim.

Up the route: moonlit teeth in open sea, the Gate through the south wall, the Black Water, the Forge's lava coming down to the sea,
the citadel climbing both shores to the north wall and its bridge, then open water where THE CROWN waits.

The ground is drawn by hand in ground3. Here it is laid on the chart with what stands in the water round it (chains, the
drowned forum's porticos, wrecks, lighters, the crane), and the chart is sounded for the sea.
"""
import numpy as np
from scipy import ndimage

import aseio
import crown
import ground3
import palette
import shoal
import stage
import structures
from chart import EDGE, Chart, curve
from palette import ART

COLOURS = [(f"{r} {i}", c) for r, cols in palette.SECTOR3.items() for i, c in enumerate(cols)]

LENGTH, LOOP = 4920, [4860, 5560]
# the lava's way down the forge, for the slag that rides on it
RACE = [[246, 3098], [249, 3074], [230, 3056], [206, 3029], [200, 3003], [220, 2985], [250, 2961], [258, 2935], [238, 2913], [208, 2901], [192, 2864], [200, 2836], [218, 2814], [208, 2779],
        [184, 2761], [154, 2737]]


def chain(c, points):
    """Links let down from the wall into the sea: (x, y, how far under)."""
    q = curve(points, False, 8)
    walked = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q[:, :2], axis=0).T))])
    for k, at in enumerate(np.arange(4, walked[-1], 8.5)):
        x, y, deep = (np.interp(at, walked, q[:, i]) for i in range(3))
        x1, y1 = (np.interp(at + 2, walked, q[:, i]) for i in range(2))
        turn = np.degrees(np.arctan2(x1 - x, y1 - y))
        image = structures.show(crown.link(14 if k % 2 else 12), (19, 19), heading=turn, roll=70 * (k % 2)).image()
        if deep > .2:
            image[..., :3] = image[..., :3] * (1 - deep) + np.array([16, 52, 66]) * deep
            c.wrecks.append((image, int(round(x)), y))
        else:
            c.add(image, x, y, 0, False)


def wreck(c, model, x, y, heading, roll=0, pitch=0, down=6):
    """A ship the water is still deciding about: dry above the line, seen through it below."""
    shot = structures.show(model.moved(dz=-down), (171, 171), heading=heading, roll=roll, pitch=pitch)
    image, up = shot.image(), shot.height
    dry, sunk = image.copy(), image.copy()
    dry[up < .6] = 0
    fathom = np.clip(np.ceil(-up / 6), 0, 3)[..., None] * .16
    sunk[..., :3] = np.where(up[..., None] < .6, sunk[..., :3] * (.5 - fathom * .7) + np.array([16, 48, 62]) * (.5 + fathom * .5), sunk[..., :3])
    c.wrecks.append((sunk, x, y))
    c.add(dry, x, y, 0, False, wet=True)


def raise_(c, model, x, y, z=0, heading=0):
    """Something open enough to see under, set on the chart whole."""
    c.add(structures.show(model.moved(dz=z), (141, 141), heading=heading).image(), x, y, 0, False)


def afloat(c):
    chain(c, [(79, 836, 0), (89, 822, 0), (99, 800, .3), (107, 772, .6), (101, 744, .8)])
    chain(c, [(191, 830, 0), (183, 808, .1), (179, 780, .45), (167, 756, .75)])
    for y, turn in ((1352, 82), (1424, 86), (1562, 80)):
        raise_(c, crown.portico(29), 227 - (y - 1330) // 7, y, 0, turn)
    wreck(c, crown.dreadnought("bow"), 44, 1690, 28, 9, -5, 8)
    wreck(c, crown.dreadnought("stern"), 232, 1800, 158, -16, 7, 9)
    wreck(c, crown.dreadnought("stern"), 18, 2356, 214, 14, 5, 9)
    wreck(c, crown.hulk("bow", 70, 18), 78, 4212, 3, 0, 0, 1)
    wreck(c, crown.hulk("bow", 92, 24), 84, 4398, 3, -4, 0, 2)
    wreck(c, crown.hulk("stern", 84, 26), 226, 3914, 184, 3, 0, 2)
    raise_(c, crown.crane(), 208, 3677, 24)


def soundings(c):
    """Shelves step down from the land into the dark; the swell breaks where the shore faces it."""
    away = ndimage.distance_transform_edt(~c.land)
    shelf = shoal.shelves(away, c.x, c.y, 83)
    c.depth = np.where(c.land, 255, np.array([0, 74, 120, 168, 212])[shelf])
    c.shore = np.minimum(48, away)
    c.wet = (c.cast > 1) & ~c.land
    c.bed.lay((shelf > 0) & (away > 0) & (away < 34), "drown", np.clip(shelf - 1, 0, 3))
    face, *_ = c.facing(away, 8)
    c.surf = np.clip(1.2 - np.abs(away - 5) / 7, 0, 1) * np.clip(face * 1.4 + .3, 0, 1) * (c.fractal(19, 2) * 2.4 - .5).clip(.1, 1)


def build():
    c = Chart(LENGTH, LOOP, seed=83)
    c.wrecks = []
    afloat(c)
    for sunk, x, y in c.wrecks:
        c.sink(sunk, x, y)
    c.stand()
    ground3.lay(c)
    c.land |= c.solid
    soundings(c)
    return c


def coded(c):
    """Packed for the sea: depth, distance to the shore, and shadow with how hard the swell breaks."""
    marks = c.wet * 128 + np.round(np.clip(c.surf, 0, 1) * 7).astype(int) * 8
    return np.dstack([255 - np.where(c.land, 255, np.minimum(c.depth, 249)), np.round(c.shore / 48 * 255), 255 - marks, np.full(c.shape, 255)]).astype(np.uint8)


LIFE = [
    dict(sprite="jelly", x=170, y=290, vx=5, vy=3, count=9, layer="swarm"),
    dict(sprite="petrel", tag="ne", x=20, y=330, vx=44, vy=10, count=5, layer="air"),
    dict(sprite="petrel", tag="nw", x=250, y=1180, vx=-46, vy=8, count=6, layer="air"),
    dict(sprite="jelly", x=90, y=1520, vx=5, vy=3, count=12, layer="swarm"),
    dict(sprite="wreck_bow", x=135, y=2070, radius=112, hulls=4, layer="eye"),
    dict(sprite="jelly", x=80, y=2620, vx=5, vy=3, count=10, layer="swarm"),
    dict(sprite="petrel", tag="ne", x=60, y=3380, vx=40, vy=12, count=5, layer="air"),
    dict(sprite="petrel", tag="nw", x=230, y=3700, vx=-42, vy=6, count=4, layer="air"),
    dict(sprite="petrel", tag="ne", x=30, y=4760, vx=48, vy=8, count=6, layer="air"),
    dict(sprite="jelly", x=60, y=4900, vx=5, vy=3, count=8, layer="swarm"),
    dict(sprite="wreck_bow", x=135, y=5175, layer="hold"),
    dict(sprite="jelly", x=214, y=5440, vx=-4, vy=3, count=9, layer="swarm"),
]


def tiles():
    ground3.write()
    c = build()
    maps, bed, ground, glow, pieces = coded(c), c.floor(), c.picture, c.glowing, []
    for name, x, y, at in c.cells(LOOP[1]):
        h, w = maps[at].shape[:2]
        layers = [("chart", [maps[at]]), ("seabed", [bed[at]]), ("ground", [ground[at]]), ("standing", [c.over[at]])] + ([("glow", [glow[at]])] if glow[at].any() else [])
        aseio.write(ART / f"world/crown_{name}.aseprite", (w, h), layers, [100], (), (), COLOURS, hidden=("chart",))
        pieces.append(dict(chunk=f"crown_{name}", x=int(x), y=int(y)))
    solid = c.land[c.top - LOOP[1]:, EDGE:-EDGE]
    stage.save(dict(sector=3, width=270, length=LENGTH, loop=LOOP, speed=60, pieces=pieces, life=LIFE, fires=c.fires, falls=c.falling, pools=c.pools, sparks=c.sparks, race=RACE,
                    lanes=stage.agreed(solid, ART / "world/sector3.json")), ART / "world/sector3.json")


JOBS = {"world/crown_land": tiles}
