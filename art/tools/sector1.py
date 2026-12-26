"""Sector 1 chunks: a crescent atoll, an islet, a sand bar and a drowned reef."""
import flora
import terrain


def atoll():
    hut = flora.render(flora.hut(14, 11), (25, 25))
    small = flora.render(flora.hut(9, 8, 4, 4), (19, 19))
    pier = flora.render(flora.jetty(36, 5), (45, 13), (4, 6.5), heading=-90)
    return terrain.island(
        (176, 232), seed=7,
        land=[[(28, 40, 20), (44, 70, 27), (40, 112, 26), (30, 150, 24), (52, 182, 17), (84, 198, 10), (106, 196, 5)], [(28, 40, 20), (58, 22, 11), (86, 22, 6)]],
        jungle=[[(24, 44, 13), (36, 74, 18), (30, 112, 17), (22, 148, 15), (42, 178, 8)], [(28, 36, 12), (52, 24, 5)]],
        shelf=[[(40, 40, 36), (76, 84, 38), (74, 130, 40), (70, 176, 34), (112, 192, 22)], [(60, 40, 36), (100, 36, 22), (118, 58, 12)]],
        palms=[(62, 56, 1), (70, 76, 2), (66, 101, 3), (57, 130, 5), (52, 152, 4), (70, 186, 6), (86, 196, 7), (62, 26, 8), (47, 172, 2)],
        rocks=[(92, 24, 10, 8, 7), (101, 29, 6, 5, 4), (106, 193, 8, 6, 5), (68, 120, 6, 5, 4)],
        extras=[(57, 90, hut, 3), (50, 104, small, 2), (82, 96, pier, 2)])


def islet():
    return terrain.island(
        (112, 104), seed=23, land=[[(48, 44, 17), (62, 56, 14)]], jungle=[[(46, 43, 10), (58, 52, 7)]],
        shelf=[[(46, 46, 32), (68, 60, 26)]], palms=[(66, 62, 3), (36, 56, 1), (58, 38, 5)],
        rocks=[(72, 48, 9, 7, 7), (30, 42, 7, 6, 5), (77, 55, 5, 4, 3)])


def sandbar():
    return terrain.island((128, 72), seed=41, land=[[(30, 42, 5), (58, 34, 8), (92, 38, 3)]],
                          shelf=[[(26, 40, 15), (60, 36, 20), (100, 38, 14)]], rocks=[(88, 34, 5, 4, 3)], palms=[(56, 34, 4)])


def reef():
    return terrain.island((112, 112), land=[], shelf=[[(40, 38, 22), (66, 58, 24), (70, 78, 16)]], seed=57, shelf_drop=20)


CHUNKS = dict(atoll=atoll, islet=islet, sandbar=sandbar, reef=reef)


def place(depth, seabed, land, chunk, x, y):
    """Stamp a chunk into the world: depth by lighten, everything else where it is opaque."""
    h, w = chunk.depth.shape
    H, W = depth.shape
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x0 >= x1 or y0 >= y1:
        return
    here, there = (slice(y0, y1), slice(x0, x1)), (slice(y0 - y, y1 - y), slice(x0 - x, x1 - x))
    wins = chunk.depth[there] >= depth[here]
    depth[here] = depth[here].clip(chunk.depth[there])
    for source, target in ((chunk.seabed, seabed), (chunk.ground, land), (chunk.canopy, land)):
        s = source[there]
        on = (s[..., 3] > 0) & (wins if source is chunk.seabed else True)
        target[here][on] = s[on]
