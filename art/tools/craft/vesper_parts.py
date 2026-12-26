"""VESPER's moving parts: gun turrets with direction sets and firing tells, the core and its iris, engine exhaust, warning lights, hull fire."""
import numpy as np

from craft.vesper import H, W, materials
from sculpt import FLEET, SECTOR1, SNAP16, Model, Palette, Pose, Sheet, develop, layers, rasterise
from sculpt.canvas import blank, put, stamp

ORDER = ("hull", "markings", "finish", "glow")
COOL = {"0": "teal0", "1": "teal1", "2": "teal2", "3": "glass3", "4": "ivory5"}
HOT = {str(i): f"fire{i}" for i in range(7)}
HOT.update({"s": "smoke1", "S": "smoke2"})


def main_gun(recoil=0.0, alarm=False):
    m = Model(25, 25, density=16, solid=False)
    materials(m)
    m.material("alarm", "danger", flat=3)
    X, Y = m.X, m.Y
    slide = m.rect(-1.6, -11.5 + recoil, 1.6, -2)
    m.add("barrel", slide, 2.0 + 1.7 * np.sqrt(np.clip(1 - (X / 1.6) ** 2, 0, 1)), 1.0, mat="iron", layer="hull", weight=1.5)
    brake = m.rect(-2.4, -11.5 + recoil, 2.4, -9 + recoil)
    m.add("brake", brake, 2.2 + m.bevel(brake, 1.6, 1.0), 1.0, mat="trim", layer="hull", weight=1.5)
    m.paint(brake & (Y < -10.9 + recoil), "void", on=["brake", "barrel"])
    house = m.poly([(-3, -4.6), (3, -4.6), (5.2, -1.6), (5.2, 3), (3.4, 5.2), (-3.4, 5.2), (-5.2, 3), (-5.2, -1.6)])
    m.add("house", house, 3.2 + m.bevel(house, 2.4, 2.0), 0, mat="plate", layer="hull")
    m.paint(m.rect(-2.2, .6, 2.2, 3.6), "deck", on=["house"])
    m.paint(m.rect(-4.4, -1.4, -3, 1.4) | m.rect(3, -1.4, 4.4, 1.4), "alarm" if alarm else "void", on=["house"])
    return m, (0, -12.5, 3)


def side_gun(recoil=0.0, alarm=False):
    m = Model(21, 21, density=16, solid=False)
    materials(m)
    m.material("alarm", "danger", flat=3)
    X, Y = m.X, m.Y
    slide = m.rect(-1.1, -9.5 + recoil, 1.1, -1)
    m.add("barrel", slide, 2.0 + 1.3 * np.sqrt(np.clip(1 - (X / 1.1) ** 2, 0, 1)), 1.0, mat="iron", layer="hull", weight=1.6)
    m.paint(slide & (Y < -8.6 + recoil), "trim", on=["barrel"])
    dome = (X ** 2 + (Y - .4) ** 2) < 4.1 ** 2
    m.add("dome", dome, 1.0 + 3.4 * np.sqrt(np.clip(1 - (X ** 2 + (Y - .4) ** 2) / 4.1 ** 2, 0, 1)), 0, mat="plate", layer="hull")
    m.paint(m.rect(-1.4, 1.2, 1.4, 3), "alarm" if alarm else "deck", on=["dome"])
    return m, (0, -10.5, 2.6)


def turret(name, make, pal, recoil):
    size = make()[0].w
    s = Sheet("bosses", name, size, size, pal)
    for alarm in (False, True):
        m, muzzle = make(recoil if alarm else 0, alarm)
        if alarm:
            for p in m.parts:
                for i, (mask, mat) in enumerate(p.paints):
                    if mat == "alarm":
                        m.add("lamp", mask & p.mask, p.top + .05, p.top - .5, mat="alarm", layer="glow", glow=True, weight=4)
        cloud = m.cloud()
        for angle in SNAP16:
            f = develop(rasterise(m, Pose(yaw=angle), cloud=cloud), reach=5)
            i = s.frame(layers(f, pal, ORDER), 80)
            s.point("muzzle", *f.pixel(muzzle), frame=i)
    s.tag("dir", 0, 15)
    s.tag("tell", 16, 31)
    return s


def core(pal):
    """The reactor under the citadel: a teal sphere behind a six-bladed copper iris."""
    size, c = 19, 9
    yy, xx = np.mgrid[0:size, 0:size]
    d = np.hypot(xx - c, yy - c)
    turn = (np.degrees(np.arctan2(yy - c, xx - c)) + d * 9) % 360
    blade = (turn // 60).astype(int)
    seam = np.zeros(d.shape, bool)
    for dx, dy in ((1, 0), (0, 1)):
        seam |= blade != np.roll(blade, (-dy, -dx), (0, 1))
    copper, teal = pal.ramp("copper"), pal.ramp("teal")
    s = Sheet("bosses", "vesper_core", size, size, pal)

    def frame(aperture, beat, ms):
        orb, iris = blank(size, size), blank(size, size)
        lit = np.hypot(xx - c + 1.6, yy - c + 1.6)
        swell = (0, .5, 1.1, .5)[beat]
        bands = [(7.2, teal[0]), (5.8 + swell * .4, teal[1]), (4.0 + swell, teal[2]), (2.0 + swell, pal["glass3"]), (.8 + swell * .6, pal["ivory5"])]
        for radius, colour in bands:
            orb[(lit < radius) & (d < 7.2)] = (*colour, 255)
        metal = (d < 7.2) & (d >= aperture)
        iris[metal] = (*copper[2], 255)
        iris[metal & (blade % 2 == 0)] = (*copper[3], 255)
        iris[metal & seam] = (*copper[0], 255)
        lip = metal & (d < aperture + 1.05) & (aperture > 0)
        iris[lip & (xx + yy > 2 * c)] = (*copper[4], 255)
        iris[lip & (xx + yy <= 2 * c)] = (*copper[1], 255)
        if aperture == 0:
            orb[:] = 0
            orb[c, c] = (*teal[2], 255)
            iris[c, c] = 0
        s.frame({"iris": iris, "glow": orb}, ms)

    frame(0, 0, 200)
    for aperture in (1.8, 3.4, 5.0, 6.4):
        frame(aperture, 0, 90)
    for beat in range(4):
        frame(7.2, beat, 110)
    s.tag("shut", 0, 0)
    s.tag("open", 1, 4)
    s.tag("pulse", 5, 8)
    return s


EXHAUST = ["""
...0...
...1...
..111..
..121..
..222..
.12321.
.23332.
.23432.
.34443.
.34443.
..444..
""", """
...1...
..111..
..121..
..222..
.12221.
.12321.
.23332.
.23432.
.34443.
.34443.
..444..
""", """
.......
.......
...0...
..111..
..121..
.12221.
.12321.
.23432.
.23432.
.34443.
..444..
"""]

FIRE = ["""
....s....
...sS....
...S1s...
...12....
...232...
..1343...
..2343.1.
..34542..
.134542..
.2455432.
.2456543.
.3566653.
..35665..
""", """
.....s...
....sS...
...s1S...
....21...
...1321..
...2432..
.1.3443..
..23453..
..245431.
.2345542.
.3456542.
.3566653.
..35665..
""", """
...s.....
...Ss....
..s1S....
...21.s..
..1231...
..2342...
..3443.1.
..35432..
.1345432.
.2455542.
.2456643.
.3566653.
..35665..
""", """
....s....
....Ss...
...s1....
...121...
...2321..
..12432..
..23442..
.1.34531.
..245542.
.2345543.
.3456643.
.3566653.
..35665..
"""]


def charge(pal):
    """Half a second at a muzzle before it fires: teal motes fall inward to a bead that turns the colour of the bullets."""
    size, c = 13, 6
    s = Sheet("bosses", "vesper_charge", size, size, pal)
    teal, danger = pal.ramp("teal"), pal.ramp("danger")
    steps = [(5.6, 0, None), (4.4, 0, None), (3.2, 1, teal), (2.2, 1, teal), (0, 2, danger), (0, 3, danger)]
    for k, (radius, bead, ramp) in enumerate(steps):
        img = blank(size, size)
        if radius:
            for a in range(8):
                angle = np.radians(a * 45 + k * 22.5)
                x, y = int(round(c + np.cos(angle) * radius)), int(round(c + np.sin(angle) * radius))
                img[y, x] = (*teal[2 if k else 1], 255)
        if bead:
            hot = pal["glass3"] if ramp is teal else danger[4]
            for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                img[c + dy, c + dx] = (*(ramp[2] if (dx or dy) else hot), 255)
            if bead >= 2:
                for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                    img[c + dy, c + dx] = (*danger[4 if bead == 3 or not (dx or dy) else 3], 255)
                for dx, dy in ((1, 1), (-1, 1), (1, -1), (-1, -1), (2, 0), (-2, 0), (0, 2), (0, -2)):
                    img[c + dy, c + dx] = (*danger[2], 255)
            if bead == 3:
                for dx, dy in ((2, 1), (2, -1), (-2, 1), (-2, -1), (1, 2), (-1, 2), (1, -2), (-1, -2), (3, 0), (-3, 0), (0, 3), (0, -3)):
                    img[c + dy, c + dx] = (*danger[1], 255)
        s.frame({"glow": img}, 85)
    s.tag("charge", 0, 5)
    return s


def wash():
    """What VESPER does to the lagoon: two trenches pressed flat under the hulls, froth thrown off their rims, spray torn loose under the wings."""
    pal = Palette(*SECTOR1)
    w, h, cx, cy = W + 20, H + 70, (W + 20) // 2, 60
    yy, xx = np.mgrid[0:h, 0:w]
    x, y = xx - cx, yy - cy
    s = Sheet("bosses", "vesper_wash", w, h, pal)
    foam, water = pal.ramp("foam"), pal.ramp("water")
    for k in range(4):
        img = blank(w, h)
        rng = np.random.default_rng(7)

        def clump(px, py, length, lean, step):
            for i in range(length):
                qx, qy = int(round(cx + px + i * lean)), int(round(cy + py + i))
                if 0 <= qx < w - 1 and 0 <= qy < h:
                    img[qy, qx:qx + 1 + (i % 3 == 1)] = (*foam[step], 255)

        band = (np.abs(x) < 6 - (y - 30) * .05) & (y > 30) & (y < 96)
        img[band] = (*water[4], 255)
        for side in (-1, 1):
            u, v = (x - side * 15) / 9.0, (y - 16) / 50.0
            inside = u * u + v * v
            img[inside < 1] = (*water[1], 255)
            img[inside < .5] = (*water[0], 255)
            rim = (inside >= 1) & (inside < 1.0 + .2 + .3 * np.clip(v, 0, 1))
            img[rim & (((np.arctan2(v, u) * 9 + k * .8) % 3) < 2.1)] = (*foam[0], 255)
            img[rim & (v > .5)] = (*foam[1], 255)
            img[rim & (v > .8) & (inside < 1.25)] = (*foam[2], 255)
            for n in range(26):
                t = n / 25
                along = 46 + t * 52 + (k * 3 + n * 5) % 7
                out = 24 + (along - 46) * .42 + rng.integers(-2, 3)
                clump(side * out, along, int(7 - t * 4) + rng.integers(0, 3), side * .4, 2 if t < .45 else 1 if t < .8 else 0)
            for n in range(22):
                t = n / 21
                px = side * (30 + t * 42) + rng.integers(-1, 2)
                py = 20 - (np.abs(px) - 26) * .9 + 8 + rng.integers(0, 12) + (k * 2) % 5
                clump(px, py, 3 + rng.integers(0, 3), -side * .5, 1 if rng.random() < .5 else 0)
        for n in range(14):
            clump(rng.integers(-4, 4), 32 + n * 4.4 + (k * 2 + n) % 3, 3 + rng.integers(0, 3), 0, 2 if n < 8 else 1)
        s.frame({"foam": img}, 110)
    s.tag("churn", 0, 3)
    s.point("pivot", cx, cy)
    return s


def strip(group, name, frames, legend, pal, ms, tag, pivot):
    art = [stamp(rows, legend, pal) for rows in frames]
    w, h = max(a.shape[1] for a in art), max(a.shape[0] for a in art)
    s = Sheet(group, name, w, h, pal)
    for a in art:
        s.frame({"glow": put(blank(w, h), a, 0, h - a.shape[0])}, ms)
    s.tag(tag, 0, len(art) - 1)
    s.point("pivot", *pivot(w, h))
    return s


def build():
    pal = Palette(*FLEET)
    return [turret("vesper_turret", main_gun, pal, 2.5), turret("vesper_side_turret", side_gun, pal, 2.0), core(pal), charge(pal), wash(),
            strip("bosses", "vesper_engine", EXHAUST, COOL, pal, 60, "burn", lambda w, h: (w // 2, h - 1)),
            strip("bosses", "vesper_fire", FIRE, HOT, pal, 80, "burn", lambda w, h: (w // 2, h - 1))]
