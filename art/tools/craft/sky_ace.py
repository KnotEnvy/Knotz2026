"""PARAGON sky ace, shaped like a pair of shears: a black needle hull and two ivory blades that sweep forward to points.
Sixteen headings, then seven frames of a full roll, nose down the screen, for its sidestep."""
import numpy as np

from forge import Model, SPINE, rect

from craft import navy, skyforge as sky

SIZE = (41, 41)
CENTRE = (20.5, 20.5)
NOZZLES = {"nozzle_l": (-2.4, 14.6, 1.6), "nozzle_r": (2.4, 14.6, 1.6)}
ANCHORS = {"gun_l": (-3.4, -9.0, 1.4), "gun_r": (3.4, -9.0, 1.4), **NOZZLES}
BLADE = [(2.2, -1.4, 10.6, 1.8, 1.8), (7.6, -1.0, 9.4, 1.8, 1.4), (12.4, -5.4, 4.6, 1.9, 1.1), (16.6, -15.4, -9.0, 2.1, .4)]
ROLL = (40, 72, 128, 180, 232, 288, 320)
MIRROR = {"enamel": ("chrome", 1.0), "smoke": ("chrome", .75), "steel": ("chrome", .8), "fire": ("violet", .67)}
SKIN = "sky_ace"


def model():
    m = Model()
    m.wing(BLADE, "enamel", "blade", crest=.42, base=3.7, gain=4.2)
    m.wing([(x, lead, trail, z - 1.0, -.6) for x, lead, trail, z, _ in BLADE], "smoke", "belly", crest=.42, base=2.0, gain=3)
    m.wing([(1.6, 9.0, 13.4, 2.0, .9), (8.4, 14.0, 17.2, 2.4, .3)], "enamel", "tail", crest=.45, base=3.4, gain=4)
    m.loft([(-16.6, 0, 1.8, 1.3, 1.4), (-12.4, 0, 1.8, 2.2, 2.6), (-6, 0, 1.7, 2.5, 3.0), (3, 0, 1.7, 3.0, 3.4), (10, 0, 1.8, 3.4, 3.0),
            (13.6, 0, 1.8, 3.0, 2.4)], "enamel", "body", profile=SPINE, base=3.6, gain=3.8)
    for s in (1, -1):
        m.loft([(12.6, 2.4 * s, 1.6, 1.7, 2.2), (15.4, 2.4 * s, 1.6, 1.4, 1.7)], "steel", "nozzle", profile=SPINE, base=2.6, gain=2.6)
    m.loft([(-9.8, 0, 4.2, 1.1, .9), (-5.6, 0, 4.8, 2.0, 2.4), (-.4, 0, 4.4, 1.1, .9)], "fire", "canopy", profile=SPINE, base=3.0, gain=2.2,
           layer="canopy", shadow=False, weight=1.6)

    m.paint([(-1.0, -14.5), (1.0, -14.5), (1.8, -11), (-1.8, -11)], "smoke", "body", shift=-2.4)
    m.paint([(-1.5, 1.0), (1.5, 1.0), (1.9, 14), (-1.9, 14)], "smoke", "body", shift=-2.2)
    m.paint([(2.2, 6.8), (7.6, 6.0), (12.4, 1.6), (16.6, -11.4), (17.4, -9.0), (12.8, 5.0), (7.6, 10.4), (2.2, 11.6)],
            "smoke", "bladeR", shift=-1.8)
    m.paint([(-2.2, 6.8), (-7.6, 6.0), (-12.4, 1.6), (-16.6, -11.4), (-17.4, -9.0), (-12.8, 5.0), (-7.6, 10.4), (-2.2, 11.6)],
            "smoke", "bladeL", shift=-1.8)
    m.paint([(6.0, 2.6), (8.8, 1.8), (10.8, .0), (10.2, 2.0), (8.4, 3.6), (6.2, 4.0)], "fire", "bladeR", "bladeL", level=3,
            weight=1.6, mirror=True)
    lead = [(2.2, -1.4), (7.6, -1.0), (12.4, -5.4), (16.6, -15.4), (16.2, -11.0), (12.8, -3.0), (7.8, 1.8), (2.2, 1.6)]
    m.paint(lead, "enamel", "bellyR", level=3, layer="hull")
    m.paint([(-x, y) for x, y in lead], "enamel", "bellyL", level=3, layer="hull")
    m.paint(rect(-8.6, 15.4, -5.4, 17.6), "smoke", "tailR", "tailL", shift=-1.6, mirror=True)
    return m


def draw(heading, bank=0):
    r = sky.render(model(), SIZE, CENTRE, heading=heading, bank=bank)
    navy.trim(r, keep=("enamel", "smoke"))
    sky.glint(r)
    upright = bank < 90 or bank > 270
    for name in NOZZLES:
        x, y = sky.project(NOZZLES[name], heading, CENTRE)
        if not upright:
            continue
        back = np.array([-np.sin(np.radians(heading)), np.cos(np.radians(heading))])
        if 90 < heading < 270:
            sky.paint(r, x, y, "O", "glow")
        else:
            sky.paint(r, x, y, "R", "glow")
            tx, ty = int(np.round(x + back[0])), int(np.round(y + back[1]))
            sky.paint(r, tx, ty, "P", "glow")
    return r


def mirrored(r):
    """The same airframe as sector 6 flies it: every paint turned to mirrored steel, every fire to violet."""
    for ramp, (to, scale) in MIRROR.items():
        on = r.ramp == ramp
        r.level[on] = np.round(r.level[on] * scale).astype(int)
        r.ramp[on] = to
    return r


def frames():
    out = [draw(k * 22.5) for k in range(16)] + [draw(180, b) for b in ROLL] + [draw(k * 22.5, b) for b in navy.BANKS[1:] for k in range(16)]
    return [mirrored(r) for r in out] if SKIN == "mirror_sky_ace" else out
