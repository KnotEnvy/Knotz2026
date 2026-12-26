"""The shades of sector 6: the player's own aircraft as the place remembers them. First a plate cut out of the night
with the airframe engraved on it in ivory line, then for a moment the whole machine in bare bone, cold and unmanned."""
import numpy as np
from scipy import ndimage

from craft import kestrel, manta, wraith
from sculpt import Palette, Pose, Sheet, develop, rasterise
from sculpt.finish import colour, shift

SIZE = 68
HEADINGS = 16
PAL = Palette("fleet")
SOURCES = {"kestrel": kestrel, "manta": manta, "wraith": wraith}
DARK = {"metal", "duct", "nozzle", "belly", "underwing"}
PAINT = {"slate", "red", "port", "starboard", "ochre", "armour", "fire", "amber", "accent", "jade"}
NIGHT, SEAM, FAR, NEAR = PAL["ivory0"], PAL["ivory1"], PAL["ivory3"], PAL["ivory5"]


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


def plate(f):
    """The silhouette in night, its seams in a low line, the empty canopy ringed, the edge bright where the light finds it."""
    a = f.alpha
    out = np.zeros((SIZE, SIZE, 4), np.uint8)
    out[a] = (*NIGHT, 255)
    seam = np.zeros(a.shape, bool)
    for dx, dy in ((1, 0), (0, 1)):
        part, there, z = shift(f.part, -dx, -dy, -1), shift(a, -dx, -dy, False), shift(f.z, -dx, -dy, -1e9)
        seam |= a & there & (part != f.part) & (f.z < z)
    out[seam, :3] = SEAM
    names = [p.name for p in f.model.parts]
    glass = a & (f.part == names.index("canopy"))
    out[glass, :3] = NIGHT
    out[ndimage.binary_dilation(glass) & a & ~glass, :3] = FAR
    out[a & (~shift(a, -1, 0, False) | ~shift(a, 0, -1, False)), :3] = FAR
    out[a & (~shift(a, 1, 0, False) | ~shift(a, 0, 1, False)), :3] = NEAR
    return out


def shade(ship):
    m = SOURCES[ship].sculpt()
    cloud = m.cloud()
    sheet = Sheet("aircraft", f"shade_{ship}", SIZE, SIZE, PAL)
    for k in range(HEADINGS):
        sheet.frame({"airframe": plate(posed(m, cloud, k * 360 / HEADINGS))}, 80)
    m.materials = {name: bone(name) for name in m.material_names()}
    for k in range(HEADINGS):
        sheet.frame({"airframe": colour(posed(m, cloud, k * 360 / HEADINGS), PAL)}, 80)
    sheet.tag("dir", 0, HEADINGS - 1)
    sheet.tag("whole", HEADINGS, 2 * HEADINGS - 1)
    return sheet
