"""Pearl Bank at low water: warm sand the ebb has ribbed, creeks still running out of it, pools that keep the sky, mangrove at their
banks and a fishing camp on the one dune that stays dry."""
from functools import lru_cache

import numpy as np
from scipy import ndimage

import flora
import palette
import structures
from chart import EDGE, curve
from forge import Model

BANK = [(-40, 1590), (12, 1598), (36, 1580), (48, 1550), (62, 1512), (73, 1476), (89, 1430), (93, 1384), (97, 1330), (92, 1284), (87, 1230), (84, 1180), (74, 1120), (70, 1066), (57, 1020), (52, 962),
        (34, 912), (4, 884), (-40, 872)]
CREEKS = (
    ([(126, 1236), (108, 1229), (94, 1231), (82, 1243), (70, 1245), (59, 1236), (49, 1240), (44, 1254), (42, 1272), (32, 1286), (18, 1291), (-20, 1290)], 10, 5),
    ([(60, 1236), (54, 1206), (34, 1190), (24, 1160), (2, 1152), (-20, 1160)], 4.6, 2),
    ([(38, 1282), (42, 1312), (26, 1334), (30, 1362), (12, 1384)], 3.6, 1),
    ([(130, 1450), (112, 1446), (100, 1450), (90, 1460), (79, 1459), (69, 1452), (59, 1457), (51, 1467), (38, 1468), (28, 1474), (16, 1484), (-20, 1486)], 8.5, 4),
    ([(70, 1450), (62, 1430), (46, 1424)], 2.8, 1),
    ([(94, 1012), (76, 1018), (64, 1024), (54, 1019), (45, 1016), (36, 1024), (29, 1034), (16, 1033), (4, 1036), (-20, 1046)], 7.5, 3),
    ([(32, 1034), (30, 1062), (44, 1080)], 2.6, 1),
)
POOLS = ((60, 1170, 11, 5, 20), (70, 1148, 5, 3, -10), (50, 1104, 7, 4, 35), (22, 1100, 9, 4, 5), (76, 1296, 8, 4, -30), (44, 1528, 8, 4, -15), (24, 1564, 6, 3, 10), (26, 968, 9, 5, 25), (44, 950, 4, 2.4, 0),
         (56, 1504, 5, 3, 30), (84, 1410, 4, 2.6, 60), (12, 926, 5, 3, 10))
DUNE = [(44, 1326), (72, 1318), (88, 1346), (84, 1392), (66, 1416), (48, 1398), (40, 1362)]
MANGROVE = ([(-40, 1312), (8, 1310), (16, 1336), (18, 1360), (0, 1380), (6, 1430), (22, 1452), (-40, 1460)], [(-40, 1172), (0, 1170), (20, 1186), (26, 1214), (18, 1256), (24, 1276), (-40, 1278)],
            [(-40, 1498), (10, 1500), (28, 1486), (34, 1494), (20, 1524), (4, 1552), (-40, 1560)], [(-40, 1050), (4, 1048), (18, 1056), (12, 1078), (-40, 1096)])
TRACKS = ([(66, 1350), (76, 1336), (84, 1318), (84, 1290), (76, 1268)], [(60, 1346), (56, 1322), (60, 1296), (64, 1270)], [(66, 1392), (76, 1410), (78, 1426)], [(70, 1214), (66, 1190), (50, 1164), (48, 1140)])


def run_out(c, points, mouth, head):
    """Signed distance to a creek that narrows as it climbs."""
    q = curve(points, False, 24)
    wide = np.linspace(mouth, head, len(q))
    out = np.full(c.shape, 999.0)
    col, row = c.at(q[:, 0], q[:, 1])
    r0, r1 = int(row.min()) - 80, int(row.max()) + 80
    rr, cc = np.mgrid[r0:r1, 0:c.w] + .5
    best = np.full(rr.shape, 999.0)
    for x, y, w in zip(col, row, wide):
        best = np.minimum(best, np.hypot(cc - x, rr - y) - w)
    out[r0:r1] = best
    return out


def bank(c):
    wander = (c.fractal(15, 2) - .5) * 5
    sea = c.distance(c.mask(BANK), .4) + wander
    creek = np.minimum.reduce([run_out(c, *k) for k in CREEKS]) + wander * .55
    bars = (sea < 0) & (creek > 0)
    size, _ = ndimage.label(bars)
    bars &= ~np.isin(size, np.nonzero(np.bincount(size.ravel()) < 60)[0])
    c.land |= bars
    c.bank, c.creek = bars, (creek <= 0) & (sea < 6)
    c.bankside = sea < 14
    c.depth = np.where(c.creek, 214 - np.clip(-creek / 6.5, 0, 1) ** .7 * 120, c.depth)
    c.ebb = np.minimum(np.abs(creek), np.abs(sea))
    c.fall = np.where(np.abs(creek) < np.abs(sea), creek, -sea)


def pool(c, x, y, rx, ry, turn):
    a = np.radians(turn)
    u, v = (c.x - x) * np.cos(a) + (c.y - y) * np.sin(a), -(c.x - x) * np.sin(a) + (c.y - y) * np.cos(a)
    return np.hypot(u / rx, v / ry) + (c.pit - .5) * .9


def sand(c):
    fine, drift = c.fractal(5, 2), c.fractal(24, 3)
    dune = np.clip(-c.distance(c.mask(DUNE), .3) / 15, -1, 1.4)
    dry = c.ebb + (drift - .5) * 22 + np.clip(dune, 0, 1) * 20
    tone = 1 + (dry > 4).astype(int) + (dry > 11) + ((dry > 24) & (dune > .1))
    lit = c.relief(ndimage.gaussian_filter(np.clip(dune, 0, 2) * 14 + drift * 10 * (dune > 0), 1.2), 1)
    tone = tone + ((dune > .05) & (lit > .42)) - ((dune > .05) & (lit < -.5))
    c.ground.lay(c.bank, "pearl", tone)
    # ribs left by the ebb: short crescents across its run, each patch combed its own way
    turn = np.radians(24 + (np.round(c.noise(64) * 5) / 5 - .5) * 110)
    phase = (c.x * np.sin(turn) + c.y * np.cos(turn) + (c.noise(22) - .5) * 15 + (c.noise(9) - .5) * 3) / 4.6 % 1
    along = c.noise(9, stretch=1.6)
    flat = c.bank & (dune < 0) & (c.ebb > 6) & (c.fractal(30, 2) > .5) & (along > .36)
    c.ground.shift(flat & (phase < .22), -1)
    c.ground.shift(flat & (phase >= .22) & (phase < .44) & (along > .44), 1)
    # the undercut side of a creek, and the lit lip across from it
    edge = c.bank & (c.ebb < 1.6) & c.bankside
    face = c.relief(-c.fall, 1)
    c.ground.shift(edge & (face < -.2), -1)
    c.ground.shift(edge & (face > .45), 2)
    # pools: a dark rim, the sky, and the low sun lying along the far side
    c.pit = c.noise(9)
    for spot in POOLS:
        r = pool(c, *spot)
        x, y, rx, ry, _ = spot
        inside = (r < 1) & c.bank
        low = ((c.x - x) * .74 - (c.y - y) * .67) / max(rx, ry)
        c.ground.lay((r < 1 + 2.6 / ry) & c.bank, "pearl", 1)
        c.ground.lay(inside, "pool", np.clip(np.floor(1.5 + low * 1.5 + (c.pit - .5) * .8), 0, 2))
        c.ground.lay(inside & (low > .28) & (low < .56) & (r < .82) & (fine > .36), "pool", 3)
    for path in TRACKS:
        q = curve(path, False, 40)
        run = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
        for k, s in enumerate(np.arange(2, run[-1], 4)):
            i = min(len(q) - 2, int(np.searchsorted(run, s)))
            t = q[i + 1] - q[i]
            side = (-1) ** k * 1.1 / (np.hypot(*t) + 1e-6)
            col, row = c.at(q[i, 0] - t[1] * side, q[i, 1] + t[0] * side)
            r, q0 = int(row), int(col)
            if c.bank[r, q0] and c.ground.ramp[r, q0] == c.ground.ramp[r, q0 + 1]:
                c.ground.step[r:r + 2, q0] -= 2
    c.dune = dune


TUFT = ("..1..", "2.2.3", "12132", ".121.", "..0..")


def grass(c):
    """Marram, thick along the crest and thinning down the lee."""
    rng = np.random.default_rng(17)
    rows, cols = np.nonzero((c.dune > .08) & (c.dune < 1.1) & c.bank & (c.over[..., 3] == 0) & (c.noise(15) > .5))
    taken = []
    for k in rng.permutation(len(rows)):
        r, q = rows[k], cols[k]
        if any(np.hypot(r - a, (q - b) * .8) < 4.4 + 5 * abs(np.sin(r * .13 + b * .21)) for a, b in taken) or c.over[r - 4:r + 4, q - 3:q + 4, 3].any() and rng.random() < .8:
            continue
        taken.append((r, q))
    for r, q in sorted(taken):
        flip = 1 if (r + q) % 2 else -1
        for i, line in enumerate(TUFT):
            for j, mark in enumerate(line[::flip]):
                if mark != ".":
                    c.over[r + i - 4, q + j - 2] = (*palette.rgb("scrub", int(mark) + (i < 2)), 255)


@lru_cache(maxsize=None)
def stilts(kind):
    """The arched roots one mangrove stands on."""
    rng = np.random.default_rng(60 + kind)
    image = np.zeros((31, 31, 4), np.uint8)
    for a in np.linspace(0, 2 * np.pi, 11, endpoint=False) + rng.uniform(0, .5):
        reach = rng.uniform(10, 14.5)
        for t in np.linspace(.35, 1, 14):
            x, y = 15 + np.cos(a) * reach * t, 14 + np.sin(a) * reach * .8 * t + 3 * t * t
            r, q = int(round(y)), int(round(x))
            if 0 <= r < 31 and 0 <= q < 31:
                image[r, q] = (*palette.rgb("timber", 2 if np.cos(a) < -.2 and t < .8 else 0 if t > .85 else 1), 255)
    return image


@lru_cache(maxsize=None)
def bush(kind):
    r = (6.5, 8, 9.5, 11)[kind % 4]
    size = int(r * 3) | 1
    return flora.render(flora.crown(1700 + kind, r, height=r * .8, leaf=2.5, tone=(1.9, 2.4, 2.8)[kind % 3]), (size, size)), r


def mangrove(c):
    where = c.mask(*MANGROVE)
    rng = np.random.default_rng(23)
    rows, cols = np.nonzero(where)
    placed = []
    for k in rng.permutation(len(rows))[:6000]:
        r, q, kind = rows[k], cols[k], int(rng.integers(0, 12))
        size = bush(kind)[1]
        if all(np.hypot(q - b, (r - a) * 1.1) > (size + s) * .7 for a, b, s in placed):
            placed.append((r, q, size))
            x, y = q - EDGE, c.top - r
            c.add(stilts(kind % 5), x, y + 3, 0, False)
            c.add(bush(kind)[0], x, y, size * .8)


def ribs():
    """A pearling lugger's bones: stem and stern post standing, one flank still planked, the other open to the sand."""
    m = Model()
    m.slab([(-.8, -30), (.8, -30), (.9, 24), (-.9, 24)], 0, 1.8, "timber", "keel", base=1.6, gain=3)
    m.slab([(-1.3, -36), (1.3, -36), (1.5, -29), (-1.5, -29)], 0, 9, "timber", "stem", base=3.2, gain=3)
    m.slab([(-1.3, 23), (1.3, 23), (1.3, 27), (-1.3, 27)], 0, 7, "timber", "post", base=3.2, gain=3)
    stations = np.linspace(-26, 21, 10)
    beam = [12.4 * np.sin(np.clip((y + 35) / 68, 0, 1) * np.pi) ** .7 for y in stations]
    for k, (y, half) in enumerate(zip(stations, beam)):
        for s in (-1, 1):
            top = (8, 7, 8.6, 8, 7.4, 8)[k % 6] if s < 0 else (7.4, 5, 8, 4, 8.6, 6, 4, 7.6, 6, 5)[k]
            m.slab([(s * 1, y - .8), (s * half * .8, y - .8), (s * half * .8, y + .8), (s * 1, y + .8)][::s], 0, 1.5, "timber", "floor", base=2.4, gain=3)
            m.slab([(s * half - 1.1, y - .9), (s * half + 1, y - .9), (s * half + 1, y + .9), (s * half - 1.1, y + .9)], 0, top, "timber", "rib", base=3.7, gain=2.4)
    for k in range(9):
        if k in (3, 8):
            continue
        a, b = (-beam[k], stations[k]), (-beam[k + 1], stations[k + 1])
        for z0, z1, tone in ((.4, 2.8, 2.2), (3, 5.2, 2.8), (5.5, 7, 3.4))[:3 if k % 3 else 2]:
            m.face([(a[0] + z0 * .3, a[1], z0), (b[0] + z0 * .3, b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], "timber", "plank", base=tone, gain=2)
    m.slab([(4, 26), (18, 33), (17.4, 35), (3.2, 27.6)], 0, 1.6, "timber", "spar", base=3.6, gain=3)
    return m


def picture(model, size, **turn):
    return structures.show(model, size, **turn).image()


def camp(c, palms):
    mangrove(c)
    for x, y, w, d, ramp, heading in ((63, 1374, 20, 14, "sand", 24), (49, 1356, 13, 10, "timber", -35), (76, 1396, 14, 10, "fan", -14)):
        c.add(picture(flora.hut(w, d, ramp=ramp), (int(w * 2) | 1,) * 2, heading=heading), x, y, 8)
    c.add(picture(structures.skiff(), (25, 29), heading=62, roll=16), 78, 1262, 3)
    c.add(picture(structures.skiff(), (25, 29), heading=40, roll=-14), 64, 1263, 3)
    c.add(picture(structures.skiff(), (25, 29), heading=-28, roll=-14), 80, 1430, 3)
    c.add(picture(ribs(), (81, 81), heading=38, roll=-7), 46, 1120, 6)
    palms(c, (84, 1376), (82, 1362), (50, 1392), (60, 1404), (42, 1378), (52, 1334))


def quiet(c):
    """No breakers in a creek: to the sea it is open water."""
    c.shore = np.where(c.creek, np.maximum(c.shore, 15), c.shore)
