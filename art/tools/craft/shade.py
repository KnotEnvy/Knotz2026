"""The shades of sector 6: the player's own aircraft as the place remembers them. First the machine in dark violet glass,
dim while it is still coming and edged with light once it is near, then for a moment whole in bare bone, cold and unmanned."""
import numpy as np

from craft import kestrel, manta, wraith
from sculpt import Palette, Pose, Sheet, develop, rasterise
from sculpt.finish import colour, shift

SIZE = 68
HEADINGS = 16
PAL = Palette("fleet", "sector6")
SOURCES = {"kestrel": kestrel, "manta": manta, "wraith": wraith}
DARK = {"metal", "duct", "nozzle", "belly", "underwing"}
PAINT = {"slate", "red", "port", "starboard", "ochre", "armour", "fire", "amber", "accent", "jade"}


def bone(name):
    if name == "canopy":
        return dict(ramp="ivory", flat=0)
    if name in DARK:
        return dict(ramp="ivory", hi=1, lo=0, bias=-.4)
    if name in PAINT:
        return dict(ramp="ivory", hi=2, lo=1, bias=-.3)
    return dict(ramp="ivory", hi=3, lo=1, bias=-.25)


def posed(m, cloud, heading):
    f = develop(rasterise(m, Pose(yaw=heading), size=(SIZE, SIZE), cloud=cloud))
    f.glow[:] = False
    return f


def glass(name, near):
    if name == "canopy" or name in DARK:
        return dict(ramp="nebula", flat=0)
    if name in PAINT:
        return dict(ramp="nebula", hi=1, lo=0, bias=-.3) if near else dict(ramp="nebula", flat=0)
    return dict(ramp="nebula", hi=2, lo=0, bias=-.7) if near else dict(ramp="nebula", hi=1, lo=0, bias=-.5)


def edged(f, near):
    """The glass machine: its own shading kept, and when it is near the edges the light finds, with a point of it in the empty canopy."""
    out = colour(f, PAL)
    if not near:
        return out
    a = f.alpha
    out[a & (~shift(a, 1, 0, False) | ~shift(a, 0, 1, False)), :3] = PAL["nebula3"]
    names = [p.name for p in f.model.parts]
    canopy = a & (f.part == names.index("canopy"))
    out[canopy & ~shift(canopy, 1, 0, False) & ~shift(canopy, 0, 1, False), :3] = PAL["chrome5"]
    return out


def shade(ship):
    m = SOURCES[ship].sculpt()
    cloud = m.cloud()
    sheet = Sheet("aircraft", f"shade_{ship}", SIZE, SIZE, PAL)
    for near in (True, False):
        m.materials = {name: glass(name, near) for name in m.material_names()}
        for k in range(HEADINGS):
            sheet.frame({"airframe": edged(posed(m, cloud, k * 360 / HEADINGS), near)}, 80)
    m.materials = {name: bone(name) for name in m.material_names()}
    for k in range(HEADINGS):
        sheet.frame({"airframe": colour(posed(m, cloud, k * 360 / HEADINGS), PAL)}, 80)
    sheet.tag("dir", 0, HEADINGS - 1)
    sheet.tag("far", HEADINGS, 2 * HEADINGS - 1)
    sheet.tag("whole", 2 * HEADINGS, 3 * HEADINGS - 1)
    return sheet
