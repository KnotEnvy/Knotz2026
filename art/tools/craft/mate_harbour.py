"""DROPFORGE's sister, which comes with it the second time: the older hammer, its columns in oxblood, a banded weight, a round ingot on the anvil."""
from craft import mini_harbour as forge_one

SIZE, CENTRE, POSES, SLICES, PIECES, pivot = forge_one.SIZE, forge_one.CENTRE, forge_one.POSES, forge_one.SLICES, forge_one.PIECES, forge_one.pivot


def model(pose, paint):
    return forge_one.model(pose, paint)


def frames():
    return forge_one.frames(model, "oxblood")
