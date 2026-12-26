"""ROD's mate, which comes with it the second time: the same sceptre with finial, tusks, flanges and tip forged in black iron."""
from craft import mini_crown as rod

SIZE, CENTRE, INK, POSES, SLICES, PIECES, pivot = rod.SIZE, rod.CENTRE, rod.INK, rod.POSES, rod.SLICES, rod.PIECES, rod.pivot


def model(pose=0, lost=()):
    return rod.model(pose, lost, "iron")


def frames():
    return rod.frames(lambda *a: model(*a))
