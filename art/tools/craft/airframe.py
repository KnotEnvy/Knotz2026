"""What the player's three aircraft share: family materials, lofted bodies, and the bank and roll frame sets."""
import numpy as np

from sculpt import FLEET, Palette, Pose, Sheet, develop, layers, rasterise, retouch

ORDER = ("airframe", "canopy", "markings", "finish", "glow")
BANKS = (-48, -32, -16, 0, 16, 32, 48)
ROLLS = (0, 45, 72, 135, 180, 225, 288, 315)
KEY = {**{str(i): f"ivory{i}" for i in range(6)},
       **{c: f"slate{i}" for i, c in enumerate("qwert")},
       **{c: f"amber{i}" for i, c in enumerate("asdfg")},
       **{c: f"steel{i}" for i, c in enumerate("zcvbnm")},
       **{c: f"fire{i}" for i, c in enumerate("_ROY")},
       **{c: f"jade{i}" for i, c in enumerate("hjklu")}}


def family(m):
    m.material("ivory", lo=2)
    m.material("hull", "ivory", lo=2, bias=.1)
    m.material("slate", bias=-.3, lo=1)
    m.material("canopy", "amber", gloss=.93, lo=1)
    m.material("metal", "steel", hi=4, lo=1)
    m.material("duct", "steel", hi=1)
    m.material("nozzle", "steel", hi=2, bias=-.2)
    m.material("belly", "slate", hi=3, bias=-.25, lo=1)
    m.material("underwing", "steel", lo=2, hi=4)


def spine(m, name, ys, hw, ht, keel=.6, flat=.25, base=2.6, **kw):
    """A lofted body along y: half widths and crest heights at stations, a ridged back and a round belly."""
    X, Y = m.X, m.Y
    w, h = np.interp(Y, ys, hw), np.interp(Y, ys, ht)
    body = (np.abs(X) < w) & (Y > ys[0]) & (Y < ys[-1])
    u = np.clip(np.abs(X) / np.maximum(w, .01), 0, 1)
    top = base + (h - base) * np.clip((1 - u) / (1 - flat), 0, 1)
    bot = base - (base - keel) * np.sqrt(1 - u ** 2) * np.clip((h - base) / 3, .3, 1)
    return m.add(name, body, top, bot, **kw)


def pod(m, name, cx, ys, rs, hs, z=3.0, depth=1.6, **kw):
    """Round nacelles either side of the centre line."""
    X, Y = m.X, m.Y
    r, h = np.interp(Y, ys, rs), np.interp(Y, ys, hs)
    mask, top, bot = np.zeros(X.shape, bool), np.zeros(X.shape), np.full(X.shape, z)
    for c in (-cx, cx):
        inside = (np.abs(X - c) < r) & (Y > ys[0]) & (Y < ys[-1])
        arc = np.sqrt(np.clip(1 - ((X - c) / np.maximum(r, .01)) ** 2, 0, 1))
        top = np.where(inside, np.maximum(top, z + h * arc), top)
        bot = np.where(inside, np.minimum(bot, z - depth * arc), bot)
        mask |= inside
    return m.add(name, mask, top, bot, **kw)


def frames(m, banks=BANKS, rolls=ROLLS):
    cloud = m.cloud()
    poses = [Pose(roll=b, swing=.6) for b in banks] + [Pose(roll=r, deep=True) for r in rolls]
    return [develop(rasterise(m, pose, cloud=cloud)) for pose in poses]


def sheet(name, m, marks, touch=None, banks=BANKS, rolls=ROLLS, ms=80):
    pal = Palette(*FLEET)
    s = Sheet("aircraft", name, m.w, m.h, pal)
    for i, f in enumerate(frames(m, banks, rolls)):
        retouch(f, pal, (touch or {}).get(i, ()), KEY)
        s.frame(layers(f, pal, ORDER), ms)
        for point, at in marks.items():
            s.point(point, *f.pixel(at), frame=i)
    s.tag("bank", 0, len(banks) - 1)
    if rolls:
        s.tag("roll", len(banks), len(banks) + len(rolls) - 1)
    return s
