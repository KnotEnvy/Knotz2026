"""THE CROWN's moving parts: the two towers that leave it to build the lance, the pupil and its lids, the side jewels, the brow gun, and the lance itself with what it leaves on the sea."""
import numpy as np

from craft import crown_end
from craft.crown import PALETTE, TOWERS, at, materials, spire
from sculpt import Model, Palette, Pose, Sheet, develop, layers, rasterise
from sculpt.canvas import blank

ORDER = ("hull", "markings", "finish", "glow")
TINE = 71
TURNS = (36, 24, 12, 0)


def put(img, mask, tone):
    img[mask] = (*tone, 255)


def lancer(pal):
    """A lance tower off its socket: swinging from the angle it stood at to point straight down the lane, then open along its ridge with the charge in it."""
    length, half = TOWERS[36]
    s = Sheet("bosses", "crown_tine", TINE, TINE, pal)
    lamp, orchid = pal.ramp("lamp"), pal.ramp("orchid")
    yy, xx = np.mgrid[0:TINE, 0:TINE]
    c = TINE // 2

    def frame(deg, core=0, ms=100):
        m = Model(TINE, TINE, density=8, solid=False)
        materials(m)
        spire(m, "tower", (0, 0), deg, length, half)
        f = develop(rasterise(m, Pose()), reach=10)
        cells = layers(f, pal, ORDER)
        glow = blank(TINE, TINE)
        ux, uy = at(deg, 1)
        along = (xx - c + .5) * ux + (yy - c + .5) * uy
        off = np.abs((xx - c + .5) * uy - (yy - c + .5) * ux)
        put(glow, f.alpha & (along < -.6) & (off < half - 3), lamp[2 if core else 1])
        put(glow, f.alpha & (along < -1.6) & (off < half - 5), orchid[4] if core else lamp[2])
        if core:
            ridge = f.alpha & (off < (1.6 if core > 1 else .8)) & (along > 5) & (along < length - 2)
            put(glow, ridge, lamp[3])
            put(glow, ridge & (off < .6), orchid[4])
            put(glow, f.alpha & (along > length - 5), orchid[4] if core > 1 else lamp[3])
        cells["glow"] = glow
        s.frame(cells, ms)

    for side in (-1, 1):
        for deg in TURNS:
            frame(side * deg)
    frame(0, 1, 90)
    frame(0, 2, 90)
    frame(0, 1, 200)
    s.tag("left", 0, 3)
    s.tag("right", 4, 7)
    s.tag("lock", 8, 9)
    s.tag("spent", 10, 10)
    s.point("tip", c, c + int(length) - 1)
    return s


def orb(pal):
    """The pupil: a violet globe with a slit in it. The slit opens round when the eye is about to fire a fan and closes to a hair when the lance is charging."""
    size, c, r = 25, 12, 9.6
    yy, xx = np.mgrid[0:size, 0:size]
    d = np.hypot(xx - c, yy - c)
    lamp, orchid, iron = pal.ramp("lamp"), pal.ramp("orchid"), pal.ramp("iron")
    s = Sheet("bosses", "crown_eye", size, size, pal)

    def frame(k, slit, heat, ms):
        img = blank(size, size)
        ball = d < r
        turn = ((xx - c) + (yy - c)) / r
        swim = np.sin(xx * .9 + k * 1.57) + np.sin(yy * .8 - k * 1.57)
        tone = np.where(turn < -.5, 3, np.where(turn < .5, 2, 1)) + (swim > 1.1) + heat
        tone = np.where(d > r - 1.5, np.minimum(tone, 1 + heat), tone)
        tone = np.clip(tone, 0, 4)
        for t in range(5):
            put(img, ball & (tone == t), lamp[t] if t < 4 else orchid[4])
        pupil = (np.abs(xx - c) / max(slit, .5)) ** 2 + ((yy - c) / 6.4) ** 2 < 1
        put(img, ball & pupil, iron[0])
        put(img, ball & (d < r - 3) & (np.hypot(xx - c + 3.4, yy - c + 3.6) < 1.5), orchid[4])
        s.frame({"glow": img}, ms)

    for k in range(4):
        frame(k, 1.6, 0, 140)
    for k in range(4):
        frame(k, 4.6, 1, 90)
    for k in range(4):
        frame(k, .5, 2 if k % 2 else 1, 70)
    frame(0, 6.6, -1, 200)
    s.tag("idle", 0, 3)
    s.tag("tell", 4, 7)
    s.tag("charge", 8, 11)
    s.tag("dead", 12, 12)
    return s


def lids(pal):
    """Two bone lids that close over the pupil while the armour holds: never quite shut, the light leaks between them."""
    size, c, r = 37, 18, 16.6
    yy, xx = np.mgrid[0:size, 0:size]
    d = np.hypot(xx - c, yy - c)
    ash, iron, lamp, orchid = pal.ramp("ashlar"), pal.ramp("iron"), pal.ramp("lamp"), pal.ramp("orchid")
    s = Sheet("bosses", "crown_lid", size, size, pal)

    def frame(k, shut, ms):
        gap = 1.2 + (r - 1.2) * (1 - shut)
        bow = gap * np.sqrt(np.clip(1 - ((xx - c) / r) ** 2, 0, 1))
        off = np.abs(yy - c) - bow
        lid = (d < r) & (off >= 0)
        img, glow = blank(size, size), blank(size, size)
        put(img, lid, ash[3])
        put(img, lid & (yy < c) & (off > 3), ash[4])
        put(img, lid & (yy > c) & (off > 4), ash[2])
        put(img, lid & (off < 1.2), iron[1])
        put(img, lid & (off >= 1.2) & (off < 2.2), ash[5] if shut >= 1 else ash[4])
        put(img, lid & ((xx - c) % 7 == 3) & (off > 3.2), ash[2] if True else ash[1])
        put(img, lid & (d > r - 1.4), ash[1])
        if shut >= 1:
            seam = (d < r - 1) & (off < 0)
            put(glow, seam, lamp[2])
            put(glow, seam & ((xx + k * 3) % 9 < 4), lamp[3])
            put(glow, seam & ((xx + k * 3) % 9 == 1), orchid[4])
        s.frame({"hull": img, "glow": glow}, ms)

    for shut in (.4, .75):
        frame(0, shut, 70)
    for k in range(3):
        frame(k, 1, 150)
    s.tag("closing", 0, 1)
    s.tag("shut", 2, 4)
    return s


def jewel(pal):
    """A side jewel: a cut stone turning in its seat, eight facets catching the light in turn."""
    size, c, r = 15, 7, 6.2
    yy, xx = np.mgrid[0:size, 0:size]
    d = np.hypot(xx - c, yy - c)
    ang = np.degrees(np.arctan2(yy - c, xx - c))
    lamp, orchid, danger, iron = pal.ramp("lamp"), pal.ramp("orchid"), pal.ramp("danger"), pal.ramp("iron")
    s = Sheet("bosses", "crown_jewel", size, size, pal)

    def frame(k, hot, ms):
        img = blank(size, size)
        facet = np.floor(((ang + k * 11.25) % 360) / 45).astype(int)
        lit = (facet * 45 + 22 - k * 11.25 + 135) % 360
        face = np.where(np.abs(lit - 180) > 120, 3, np.where(np.abs(lit - 180) > 60, 2, 1))
        ramp = danger if hot else lamp
        stone = d < r
        for t in (1, 2, 3):
            put(img, stone & (face == t), ramp[t])
        put(img, stone & (d < 2.6), ramp[3])
        put(img, stone & (d < 1.4), orchid[4] if not hot else danger[4])
        put(img, stone & (d > r - 1.2), ramp[1] if not hot else danger[1])
        s.frame({"glow": img}, ms)

    for k in range(4):
        frame(k, False, 110)
    for k in range(4):
        frame(k, True, 70)
    img = blank(size, size)
    put(img, d < r, iron[1])
    put(img, (d < r) & (xx + yy < 2 * c - 1), iron[2])
    put(img, (d < r) & ((xx - yy) % 5 == 0), iron[0])
    s.frame({"hull": img}, 200)
    s.tag("spin", 0, 3)
    s.tag("tell", 4, 7)
    s.tag("dead", 8, 8)
    return s


def brow(pal):
    """The brow gun: a small red stone that swells before the aimed spread."""
    size, c = 11, 5
    yy, xx = np.mgrid[0:size, 0:size]
    d = np.hypot(xx - c, yy - c)
    danger = pal.ramp("danger")
    s = Sheet("bosses", "crown_brow", size, size, pal)
    for r, core, ms in ((3.2, 1, 300), (3.2, 2, 300), (4.2, 3, 80), (4.8, 4, 80)):
        img = blank(size, size)
        put(img, d < r, danger[max(core - 1, 0)])
        put(img, d < r - 1.2, danger[core])
        put(img, (d < r - 2.4), danger[min(core + 1, 4)])
        s.frame({"glow": img}, ms)
    s.tag("idle", 0, 1)
    s.tag("tell", 2, 3)
    return s


def mote(pal):
    """Light drawn up the lane toward the gate before the lance fires: small splinters of it."""
    w, h = 7, 11
    yy, xx = np.mgrid[0:h, 0:w]
    lamp, orchid = pal.ramp("lamp"), pal.ramp("orchid")
    s = Sheet("bosses", "crown_mote", w, h, pal)
    for reach, hot in ((2, 0), (4, 0), (5, 1)):
        img = blank(w, h)
        body = np.abs(xx - 3) / 2.2 + np.abs(yy - 5) / (reach + .5) < 1
        put(img, body, lamp[2])
        put(img, body & (xx == 3), lamp[3])
        if hot:
            put(img, body & (xx == 3) & (np.abs(yy - 5) < 3), orchid[4])
        s.frame({"glow": img}, 80)
    s.tag("rise", 0, 2)
    return s


def vapour(pal):
    """Sea burnt off by the lance: a small violet-grey breath that lifts and thins."""
    size = 17
    c = size // 2
    yy, xx = np.mgrid[0:size, 0:size]
    ash = pal.ramp("ashlar")
    s = Sheet("bosses", "crown_vapour", size, size, pal)
    lobes = [(0, 0, 1.0), (-.55, .3, .7), (.5, .35, .75), (.1, -.6, .7)]
    for grow, bite in ((2.4, 0), (4.2, 0), (5.6, 0), (6.4, .5), (6.8, .9)):
        img = blank(size, size)
        for dx, dy, r in lobes:
            lx, ly, lr = c + dx * grow, c + dy * grow, r * grow * .78
            here = np.hypot(xx - lx, yy - ly) < lr
            turn = ((xx - lx) + (yy - ly)) / max(lr, 1)
            put(img, here, ash[2])
            put(img, here & (turn < -.7), ash[3])
            put(img, here & (turn > .9), ash[1])
        for dx, dy, r in ((.15, .1, .5), (-.5, -.25, .32), (.55, -.3, .3)):
            img[np.hypot(xx - c - dx * grow, yy - c - dy * grow) < r * grow * bite] = 0
        s.frame({"art": img}, 90)
    s.tag("rise", 0, 4)
    return s


def build():
    pal = Palette(*PALETTE)
    return [lancer(pal), orb(pal), lids(pal), jewel(pal), brow(pal), mote(pal), vapour(pal)] + crown_end.build(Palette(*PALETTE))
